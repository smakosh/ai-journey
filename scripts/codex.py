import collections, glob, json, os, subprocess

HOME = os.path.expanduser("~")
files = glob.glob(f"{HOME}/.codex/sessions/**/*.jsonl", recursive=True) + glob.glob(f"{HOME}/.codex/archived_sessions/*.jsonl*")
seen, month, models = set(), collections.defaultdict(collections.Counter), collections.Counter()
for path in files:
    text = subprocess.run(["zstd", "-dc", path], capture_output=True).stdout.decode(errors="ignore") if path.endswith(".zst") else open(path, errors="ignore").read()
    for line in text.splitlines():
        if '"token_usage_record"' not in line:
            continue
        try:
            d = json.loads(line)
        except ValueError:
            continue
        p = d.get("payload") or {}
        if d.get("type") != "token_usage_record" or p.get("response_id") in seen:
            continue
        seen.add(p.get("response_id"))
        u = p["usage"]
        c = month[d["timestamp"][:7]]
        c["calls"] += 1
        c["tokens"] += u["input_tokens"] + u["output_tokens"]
        c["cached"] += u.get("cached_input_tokens", 0)
        c["output"] += u["output_tokens"]
        models[p.get("model")] += u["input_tokens"] + u["output_tokens"]
print(len(files), {k: dict(v) for k, v in sorted(month.items())}, models.most_common())
