"""Token counters: Empryo's usage log, Codex's session files, the message counts of Cursor, opencode and DevPass Code, and Claude Code's statistics.

Codex's session table is not used for tokens: a forked session starts with the total of the one it came from, so one of them counts 451 million tokens twice.

Claude Code books a session on the day it began. A day is missing when its statistics have no entry for it and its transcripts are gone. Gaps shorter than a week only count when a session began in them. Some days have an entry, but fewer sessions than I began. A session counts as begun when I typed more than a command, and stayed at least five seconds for the answer."""
import collections, datetime, glob, itertools, json, re, subprocess

from common import CUTOFF, CUTOFF_MS, CUTOFF_UTC, HOME, db, save

GAP = {"tokens": 276_000_000, "from": "2026-10-08", "to": "2026-10-20", "note": "counted on 20 October 2026, before Claude Code deleted those transcripts"}
day = datetime.date.fromisoformat

months, models, total = collections.defaultdict(collections.Counter), collections.defaultdict(collections.Counter), collections.Counter()
for path in sorted(glob.glob(f"{HOME}/.empryo/usage/*.jsonl")):
    for line in open(path):
        try:
            d = json.loads(line)
        except ValueError:
            continue
        if d["ts"] > CUTOFF_MS:
            continue
        month = datetime.datetime.fromtimestamp(d["ts"] / 1000).strftime("%Y-%m")
        for c in (months[month], models[d.get("modelId", "").split("/")[-1]], total):
            c["calls"] += 1
            c["tokens"] += (d.get("input") or 0) + (d.get("output") or 0)
            c["output"] += d.get("output") or 0
            c["cacheRead"] += d.get("cacheRead") or 0
            c["cacheWrite"] += d.get("cacheWrite") or 0
            c["cost"] += d.get("cost") or 0
            c["costNoCache"] += d.get("costNoCache") or 0

(threads,) = db(".codex/state_5.sqlite").execute("select count(*) from threads where created_at <= ?", (int(CUTOFF.timestamp()),)).fetchone()
answers = {}
for path in glob.glob(f"{HOME}/.codex/sessions/**/*.jsonl*", recursive=True) + glob.glob(f"{HOME}/.codex/archived_sessions/*"):
    text = subprocess.run(["zstd", "-dc", path], capture_output=True, check=True).stdout.decode(errors="ignore") if path.endswith(".zst") else open(path, errors="ignore").read()
    for line in text.splitlines():
        if '"token_usage_record"' not in line:
            continue
        d = json.loads(line)
        if d["type"] == "token_usage_record" and d["timestamp"][:19] <= CUTOFF_UTC[:19]:
            answers[d["payload"]["response_id"]] = d["payload"]["usage"]["input_tokens"] + d["payload"]["usage"]["output_tokens"]
codex = sum(answers.values())

cursor = turns = 0
for (value,) in db("Library/Application Support/Cursor/User/globalStorage/state.vscdb", "mode=ro&immutable=1").execute("select value from cursorDiskKV where key like 'bubbleId:%'"):
    try:
        c = json.loads(value).get("tokenCount") or {}
    except (TypeError, ValueError):
        continue
    n = (c.get("inputTokens") or 0) + (c.get("outputTokens") or 0)
    cursor += n
    turns += n > 0

opencode = 0
for path in (".local/share/opencode/opencode.db", ".local/share/devpass-code/opencode.db", ".local/share/devpass-code/opencode-local.db"):
    for (value,) in db(path).execute("select data from message where time_created <= ?", (CUTOFF_MS,)):
        c = json.loads(value).get("tokens") or {}
        opencode += sum(c.get(k) or 0 for k in ("input", "output", "reasoning")) + sum((c.get("cache") or {}).get(k) or 0 for k in ("read", "write"))

stats = json.load(open(f"{HOME}/.claude/stats-cache.json"))
page = sum(m[k] for m in stats["modelUsage"].values() for k in ("inputTokens", "outputTokens", "cacheReadInputTokens", "cacheCreationInputTokens"))
per_line = per_answer = 0
seen, kept_from = set(), CUTOFF.date()
for path in glob.glob(f"{HOME}/.claude/projects/**/*.jsonl", recursive=True):
    for line in open(path, errors="ignore"):
        try:
            d = json.loads(line)
        except ValueError:
            continue
        if d.get("type") != "assistant" or (d.get("timestamp") or "")[:10] <= stats["lastComputedDate"]:
            continue
        m = d.get("message") or {}
        u = m.get("usage") or {}
        n = sum(u.get(k) or 0 for k in ("input_tokens", "output_tokens", "cache_read_input_tokens", "cache_creation_input_tokens"))
        per_line += n
        kept_from = min(kept_from, day(d["timestamp"][:10]))
        if m.get("id") not in seen:
            seen.add(m.get("id"))
            per_answer += n

typed = [d for d in map(json.loads, filter(str.strip, open(f"{HOME}/.claude/history.jsonl"))) if d["timestamp"] <= CUTOFF_MS + 1000]
session = lambda d: d.get("sessionId") or d["timestamp"]
began = {}
for d in typed:
    booked = datetime.datetime.fromtimestamp(d["timestamp"] / 1000, datetime.timezone.utc).date()
    began[session(d)] = min(began.get(session(d), booked), booked)
first = min(began.values())
span = [first + datetime.timedelta(n) for n in range((CUTOFF.date() - first).days + 1)]
counted = {day(d["date"]) for d in stats["dailyActivity"]} | {d for d in span if day(GAP["from"]) <= d <= day(GAP["to"]) or d >= kept_from}
runs = [list(g) for missing, g in itertools.groupby(span, lambda d: d not in counted) if missing]
missing = [[str(r[0]), str(r[-1])] for r in runs if len(r) >= 7 or set(r) & set(began.values())]
said = collections.defaultdict(list)
for d in sorted(typed, key=lambda d: d["timestamp"]):
    said[session(d)].append((d["timestamp"] / 1000, d["display"].strip()))
command = re.compile(r"/[\w:-]*|exit|")
left = lambda rows, i: i + 1 < len(rows) and rows[i + 1][1] in ("exit", "/exit") and rows[i + 1][0] - rows[i][0] < 5
asked = collections.Counter(began[k] for k, rows in said.items() if any(not command.fullmatch(text) and not left(rows, i) for i, (_, text) in enumerate(rows)))
partly = [[d["date"], d["sessionCount"], asked[day(d["date"])]] for d in stats["dailyActivity"] if asked[day(d["date"])] > d["sessionCount"]]
kept, lost = [0] * len(span), [0] * len(span)
for d in typed:
    at = (datetime.datetime.fromtimestamp(d["timestamp"] / 1000).date() - first).days
    (kept if began[session(d)] in counted else lost)[at] += 1

out = {
    "empryo": {"total": total, "months": months, "models": models},
    "codex": {"threads": threads, "tokens": codex},
    "cursor": {"tokens": cursor, "turns": turns},
    "opencode": {"tokens": opencode},
    "claude": {"statsPage": page, "statsPageUntil": stats["lastComputedDate"], "gap": GAP, "transcripts": per_line, "counter": page + GAP["tokens"] + per_line, "onceShare": round(per_answer / per_line, 3) if per_line else None},
    "claudeDays": {"from": str(first), "kept": kept, "lost": lost, "missing": missing, "partly": partly},
}
save("usage.json", out)
print("usage:", json.dumps({k: v["total"] if k == "empryo" else v for k, v in out.items() if k != "claudeDays"}), "missing:", missing, sum(lost), "prompts, partly:", partly)
