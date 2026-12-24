import collections, datetime, glob, json, os

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..")
D = os.path.join(ROOT, ".data")
HOME = os.path.expanduser("~")
OWN = {"smakosh", "theopenco"}

prompts = [json.loads(l) for l in open(f"{D}/prompts.jsonl")]
prs = json.load(open(f"{D}/gh/prs.json"))
issues = json.load(open(f"{D}/gh/issues.json"))
reviews = json.load(open(f"{D}/gh/reviews.json"))
empryo = json.load(open(f"{D}/empryo-usage.json"))
stats = json.load(open(f"{HOME}/.claude/stats-cache.json"))

months = []
y, m = 2025, 6
while (y, m) <= (2026, 12):
    months.append(f"{y}-{m:02d}")
    y, m = (y + 1, 1) if m == 12 else (y, m + 1)
group = {"Cursor": "Cursor", "Claude Code": "Claude Code", "Codex": "Codex", "Empryo": "Empryo", "opencode": "opencode", "DevPass Code": "opencode"}
by_month = {a: [0] * len(months) for a in ("Cursor", "Claude Code", "Codex", "opencode", "Empryo")}
for p in prompts:
    by_month[group[p["agent"]]][months.index(p["at"][:7])] += 1

calendar = {}
for year in range(2016, 2027):
    c = json.load(open(f"{D}/gh/cal-{year}.json"))["data"]["viewer"]["contributionsCollection"]["contributionCalendar"]
    calendar[year] = [d["contributionCount"] for w in c["weeks"] for d in w["contributionDays"] if d["date"].startswith(str(year)) and d["date"] <= "2026-12-24"]

pr_month = collections.Counter(p["createdAt"][:7] for p in prs)
pr_year = {y: {"opened": 0, "merged": 0, "repos": set()} for y in range(2017, 2027)}
for p in prs:
    r = pr_year[int(p["createdAt"][:4])]
    r["opened"] += 1
    r["merged"] += p["state"] == "MERGED"
    r["repos"].add(p["repository"]["nameWithOwner"])
oss = [p for p in prs if p["repository"]["owner"]["login"] not in OWN and not p["repository"]["isPrivate"]]
oss_merged = [p for p in oss if p["state"] == "MERGED"]
best_day = collections.Counter(p["createdAt"][:10] for p in prs).most_common(1)[0]

texts = [p["text"].strip().lower() for p in prompts]
words = sorted(len(t.split()) for t in texts)
hours = collections.Counter(int(p["at"][11:13]) for p in prompts)
week = collections.Counter(datetime.date.fromisoformat(p["at"][:10]).weekday() for p in prompts)
days = sorted({p["at"][:10] for p in prompts})
run = best = 1
for a, b in zip(days, days[1:]):
    run = run + 1 if (datetime.date.fromisoformat(b) - datetime.date.fromisoformat(a)).days == 1 else 1
    best = max(best, run)

import re

count = lambda pattern: sum(1 for t in texts if re.search(pattern, t))
claude = sum(v[k] for v in stats["modelUsage"].values() for k in ("inputTokens", "outputTokens", "cacheReadInputTokens", "cacheCreationInputTokens")) + 276e6 + 3.47e9 + 0.05e9
out = {
    "asOf": "2026-12-24",
    "prompts": {
        "total": len(prompts), "months": months, "byAgent": by_month,
        "hours": [hours[h] for h in range(24)], "week": [week[d] for d in range(7)],
        "activeDays": len(days), "span": (datetime.date.fromisoformat(days[-1]) - datetime.date.fromisoformat(days[0])).days + 1, "streak": best,
        "medianWords": words[len(words) // 2], "threeOrFewer": sum(w <= 3 for w in words),
        "said": {"exit": sum(t in ("/exit", "exit") for t in texts), "goal": count(r"^/goal"), "wtf": count(r"\bwtf\b"), "please": count(r"\b(please|pls|plz)\b"), "thanks": count(r"\b(thanks?|thx)\b"), "pushed": sum(t in ("pushed?", "did u push?", "did you push?") for t in texts), "createPr": sum(t.startswith("create a pr") and len(t) < 40 for t in texts), "status": count(r"how'?s? (is )?it going|^status\??$|^what'?s going")},
    },
    "tokens": {"claudeCodeCounter": claude, "empryo": empryo["total"]["tok"], "codex": 4912154965, "cursor": 138e6, "empryoOutput": empryo["total"]["out"], "empryoCalls": empryo["total"]["calls"], "empryoCost": empryo["total"]["cost"], "empryoNoCache": empryo["total"]["nocache"], "empryoMonths": {k: v["tok"] for k, v in empryo["month"].items()}},
    "models": sorted(({"id": k, "tokens": v["tok"], "calls": v["calls"]} for k, v in empryo["model"].items()), key=lambda r: -r["tokens"])[:12],
    "github": {
        "calendar": calendar, "contributions": sum(sum(v) for v in calendar.values()), "activeDays": {y: sum(1 for d in v if d) for y, v in calendar.items()}, "perYear": {y: sum(v) for y, v in calendar.items()},
        "prs": len(prs), "merged": sum(p["state"] == "MERGED" for p in prs), "repos": len({p["repository"]["nameWithOwner"] for p in prs}), "owners": len({p["repository"]["owner"]["login"] for p in prs}),
        "prYear": {y: {"opened": r["opened"], "merged": r["merged"], "repos": len(r["repos"])} for y, r in pr_year.items()}, "prMonth": {k: pr_month[k] for k in sorted(pr_month)}, "bestDay": best_day,
        "issues": len(issues), "reviewed": len(reviews), "reviewYear": dict(sorted(collections.Counter(p["createdAt"][:4] for p in reviews).items())),
        "commits": {"2016": 3, "2017": 251, "2018": 996, "2019": 1430, "2020": 986, "2021": 1220, "2022": 354, "2023": 173, "2024": 251, "2025": 1328, "2026": 3984},
        "ossMerged": len(oss_merged), "ossRepos": len({p["repository"]["nameWithOwner"] for p in oss_merged}),
    },
}
json.dump(out, open(f"{ROOT}/data/journey.json", "w"), indent=1)
o = {k: v for k, v in out.items() if k not in ("github",)}
print(json.dumps(o)[:3200])
g = out["github"]
print({k: v for k, v in g.items() if k not in ("calendar", "prMonth")})
