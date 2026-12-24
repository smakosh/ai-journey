import collections, datetime, glob, json, os, re, sqlite3, urllib.parse

HOME = os.path.expanduser("~")
OUT = os.path.join(os.path.dirname(__file__), "..", ".data", "prompts.jsonl")


def db(path, extra="mode=ro"):
    return sqlite3.connect("file:" + urllib.parse.quote(path) + "?" + extra, uri=True)


def iso(seconds):
    return datetime.datetime.fromtimestamp(seconds).isoformat(timespec="seconds")


rows = []

for line in open(f"{HOME}/.claude/history.jsonl"):
    if line.strip():
        d = json.loads(line)
        rows.append(("Claude Code", iso(d["timestamp"] / 1000), d.get("project") or "", d["display"]))


def written_by_agent(entry, project):
    return (
        entry.startswith("Opened by tab:")
        or ".paperclip" in project
        or "paperclip-run" in project
        or (entry.startswith("[/Users/") and ".paperclip" in entry[:160])
    )


agent_written = 0
for entry, project, at in db(f"{HOME}/.empryo/history.db").execute("select entry, project, created_at from history"):
    if written_by_agent(entry, project or ""):
        agent_written += 1
        continue
    t = datetime.datetime.fromisoformat(at).replace(tzinfo=datetime.timezone.utc).timestamp()
    rows.append(("Empryo", iso(t), project or "", entry))

for line in open(f"{HOME}/.codex/history.jsonl"):
    if line.strip():
        d = json.loads(line)
        rows.append(("Codex", iso(d["ts"]), "", d["text"]))

cur = db(f"{HOME}/Library/Application Support/Cursor/User/globalStorage/state.vscdb", "mode=ro&immutable=1")
created = {}
for key, value in cur.execute("select key, value from cursorDiskKV where key like 'composerData:%'"):
    try:
        created[key.split(":")[1]] = json.loads(value).get("createdAt")
    except (TypeError, ValueError):
        pass
cursor_messages = collections.Counter()
for key, value in cur.execute("select key, value from cursorDiskKV where key like 'bubbleId:%'"):
    try:
        d = json.loads(value)
    except (TypeError, ValueError):
        continue
    cursor_messages[d.get("type")] += 1
    text = (d.get("text") or "").strip()
    if d.get("type") == 1 and text:
        at = d.get("createdAt") or created.get(key.split(":")[1])
        if isinstance(at, str):
            at = datetime.datetime.fromisoformat(at.replace("Z", "+00:00")).timestamp() * 1000
        if at:
            rows.append(("Cursor", iso(at / 1000), "", text))

for path, name in ((".local/share/opencode/opencode.db", "opencode"), (".local/share/devpass-code/opencode.db", "DevPass Code"), (".local/share/devpass-code/opencode-local.db", "DevPass Code")):
    c = db(f"{HOME}/{path}")
    for data, at, part in c.execute("select m.data, m.time_created, p.data from message m join part p on p.message_id = m.id"):
        m, p = json.loads(data), json.loads(part)
        if m.get("role") == "user" and p.get("type") == "text" and not p.get("synthetic"):
            rows.append((name, iso(at / 1000), "", p.get("text") or ""))

rows.sort(key=lambda r: r[1])
with open(OUT, "w") as f:
    for a, t, p, x in rows:
        f.write(json.dumps({"agent": a, "at": t, "project": p, "text": x}) + "\n")
print(len(rows), collections.Counter(r[0] for r in rows), "agent-written left out", agent_written, dict(cursor_messages))
