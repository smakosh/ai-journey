"""Token counters: Empryo's usage log, Codex's session table, Cursor's message counts and Claude Code's statistics."""
import collections, datetime, glob, json

from common import CUTOFF, CUTOFF_MS, HOME, db, save

GAP = {"tokens": 276_000_000, "days": "8 to 20 October 2026", "note": "counted on 20 October 2026, before Claude Code deleted those transcripts"}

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

threads, codex = db(".codex/state_5.sqlite").execute("select count(*), sum(tokens_used) from threads where created_at <= ?", (int(CUTOFF.timestamp()),)).fetchone()

cursor = turns = 0
for (value,) in db("Library/Application Support/Cursor/User/globalStorage/state.vscdb", "mode=ro&immutable=1").execute("select value from cursorDiskKV where key like 'bubbleId:%'"):
    try:
        c = json.loads(value).get("tokenCount") or {}
    except (TypeError, ValueError):
        continue
    n = (c.get("inputTokens") or 0) + (c.get("outputTokens") or 0)
    cursor += n
    turns += n > 0

stats = json.load(open(f"{HOME}/.claude/stats-cache.json"))
page = sum(m[k] for m in stats["modelUsage"].values() for k in ("inputTokens", "outputTokens", "cacheReadInputTokens", "cacheCreationInputTokens"))
per_line = per_answer = 0
seen = set()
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
        if m.get("id") not in seen:
            seen.add(m.get("id"))
            per_answer += n

out = {
    "empryo": {"total": total, "months": months, "models": models},
    "codex": {"threads": threads, "tokens": codex},
    "cursor": {"tokens": cursor, "turns": turns},
    "claude": {"statsPage": page, "statsPageUntil": stats["lastComputedDate"], "gap": GAP, "transcripts": per_line, "counter": page + GAP["tokens"] + per_line, "onceShare": round(per_answer / per_line, 3) if per_line else None},
}
save("usage.json", out)
print("usage:", json.dumps({k: v["total"] if k == "empryo" else v for k, v in out.items()}))
