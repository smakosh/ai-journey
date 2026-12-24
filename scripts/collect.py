"""Turns the raw counts into data/journey.json and data/oss.json. Only counts and dates leave the raw folder."""
import collections, datetime, json, os, pathlib, re

from common import CUTOFF, LAST_FULL_DAY, RAW, ROOT, load

OUT = pathlib.Path(os.environ.get("JOURNEY_OUT", ROOT / "data"))
OWN = {"smakosh", "theopenco"}
GROUP = {"DevPass Code": "opencode"}

prompts = [json.loads(line) for line in (RAW / "prompts.jsonl").read_text().splitlines()]
meta, usage, sessions = load("prompts-meta.json"), load("usage.json"), load("sessions.json")
prs, issues, reviews = load("gh/prs.json"), load("gh/issues.json"), load("gh/reviews.json")
calendar, commits, repos = load("gh/calendar.json"), load("gh/commits.json"), load("gh/repos.json")

months = [f"{y}-{m:02d}" for y in (2025, 2026) for m in range(1, 13) if (y, m) >= (2025, 6)]
by_month = {a: [0] * len(months) for a in ("Cursor", "Claude Code", "Codex", "opencode", "Empryo")}
for p in prompts:
    by_month[GROUP.get(p["agent"], p["agent"])][months.index(p["at"][:7])] += 1

texts = [p["text"].strip() for p in prompts]
low = [t.lower() for t in texts]
command = re.compile(r"/(?!goal\b)[a-z][\w-]*(\s.*)?|/goal(\s+(clear|resume))?|exit|", re.S)
asks = sorted(len(re.sub(r"^/goal\s+", "", t).split()) for t in texts if not command.fullmatch(t))
days = sorted({p["at"][:10] for p in prompts})
date = datetime.date.fromisoformat
run, best = [days[0]], []
for a, b in zip(days, days[1:]):
    run = run + [b] if (date(b) - date(a)).days == 1 else [b]
    best = max(best, run, key=len)
said = {
    "wtf": sum(bool(re.search(r"(?<![\w/+])wtf(?![\w/+])", t)) for t in low),
    "pushed?": low.count("pushed?"),
    "did u push?": low.count("did u push?"),
    "thanks": sum(bool(re.match(r"(thanks|thank you|thx)\b", t)) for t in low),
    "exit": low.count("exit") + low.count("/exit"),
    "goals": sum(bool(re.match(r"/goal\s", t)) and not command.fullmatch(t) for t in low),
}

days_of_claude = usage["claudeDays"]
assert sum(days_of_claude["kept"]) + sum(days_of_claude["lost"]) == sum(p["agent"] == "Claude Code" for p in prompts)

state = lambda rows: sum(p["state"] == "MERGED" for p in rows)
repo = lambda p: p["repository"]["nameWithOwner"]
years = {y: [p for p in prs if p["createdAt"].startswith(str(y))] for y in range(2017, 2027)}
oss = sorted((p for p in prs if p["repository"]["owner"]["login"] not in OWN and not p["repository"]["isPrivate"] and p["state"] == "MERGED"), key=lambda p: p["mergedAt"])
gateway = [p for p in prs if repo(p) == "theopenco/llmgateway"]
own = [r for r in repos["own"] if not r["fork"]]
empryo = usage["empryo"]["total"]

journey = {
    "countedUntil": CUTOFF.isoformat(),
    "calendarUntil": LAST_FULL_DAY,
    "prompts": {
        "total": len(prompts), "leftOut": meta["leftOut"], "cursorFixButton": meta["cursorFixButton"],
        "perTool": dict(collections.Counter(p["agent"] for p in prompts)), "months": months, "byAgent": by_month,
        "hours": [sum(int(p["at"][11:13]) == h for p in prompts) for h in range(24)],
        "week": [sum(date(p["at"][:10]).weekday() == d for p in prompts) for d in range(7)],
        "streak": {"days": len(best), "from": best[0], "to": best[-1]},
        "asks": {"total": len(asks), "median": asks[len(asks) // 2], "tenOrFewer": round(sum(n <= 10 for n in asks) / len(asks), 3)},
        "said": said,
    },
    "tokens": {
        "empryo": empryo["tokens"], "empryoOutput": empryo["output"], "empryoCacheRead": empryo["cacheRead"], "empryoCacheWrite": empryo["cacheWrite"], "empryoCalls": empryo["calls"],
        "empryoCost": round(empryo["cost"], 2), "empryoCostNoCache": round(empryo["costNoCache"], 2),
        "codex": usage["codex"]["tokens"], "cursor": usage["cursor"]["tokens"], "opencode": usage["opencode"]["tokens"], "claudeCounter": usage["claude"]["counter"], "claudeOnceShare": usage["claude"]["onceShare"],
        "claudeDays": days_of_claude,
    },
    "sessions": sessions,
    "github": {
        "calendar": calendar, "contributions": sum(map(sum, calendar.values())), "activeDays": {y: sum(n > 0 for n in d) for y, d in calendar.items()}, "commits": commits,
        "prs": len(prs), "merged": state(prs), "repos": len({repo(p) for p in prs}),
        "prYear": {y: {"opened": len(rows), "merged": state(rows)} for y, rows in years.items()},
        "issues": len(issues), "reviewed": len(reviews),
        "gateway": {"opened": len(gateway), "merged": state(gateway), "stars": repos["gatewayStars"]},
        "oss": {"merged": len(oss), "repos": len({repo(p) for p in oss})},
        "own": {"repos": len(own), "stars": sum(r["stars"] for r in own), "from2020to2024": sum("2020" <= r["created"][:4] <= "2024" for r in own)},
    },
}
OUT.mkdir(parents=True, exist_ok=True)
(OUT / "journey.json").write_text(json.dumps(journey, indent=1))
(OUT / "oss.json").write_text(json.dumps([[p["mergedAt"][:10], repo(p)] for p in oss]))
g = journey["github"]
print("journey:", json.dumps({**{k: v for k, v in journey["prompts"].items() if k not in ("months", "byAgent", "hours")}, **{k: v for k, v in journey["tokens"].items() if k != "claudeDays"}, **{k: v for k, v in g.items() if k != "calendar"}}))
