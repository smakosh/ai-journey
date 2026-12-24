"""Every prompt still stored on this Mac, one JSON object per line. The file stays local."""
import collections, datetime, json

from common import CUTOFF, HOME, RAW, db, save

BUTTON = "If you propose a fix, please make it concise"
rows, left_out = [], 0


def add(agent, seconds, text):
    if seconds <= CUTOFF.timestamp() + 1:
        rows.append((agent, datetime.datetime.fromtimestamp(seconds).isoformat(timespec="seconds"), text))


def written_by_agent(entry, project):
    return (
        entry.startswith(("Opened by tab:", "<system-reminder>"))
        or ".paperclip" in project
        or "paperclip-run" in project
        or (entry.startswith("[/Users/") and ".paperclip" in entry[:160])
    )


for line in open(f"{HOME}/.claude/history.jsonl"):
    if line.strip():
        d = json.loads(line)
        add("Claude Code", d["timestamp"] / 1000, d["display"])

for entry, project, at in db(".empryo/history.db").execute("select entry, project, created_at from history"):
    seconds = datetime.datetime.fromisoformat(at).replace(tzinfo=datetime.timezone.utc).timestamp()
    if written_by_agent(entry, project or ""):
        left_out += seconds <= CUTOFF.timestamp() + 1
    else:
        add("Empryo", seconds, entry)

for line in open(f"{HOME}/.codex/history.jsonl"):
    if line.strip():
        d = json.loads(line)
        add("Codex", d["ts"], d["text"])

cursor = db("Library/Application Support/Cursor/User/globalStorage/state.vscdb", "mode=ro&immutable=1")
created = {}
for key, value in cursor.execute("select key, value from cursorDiskKV where key like 'composerData:%'"):
    try:
        created[key.split(":")[1]] = json.loads(value).get("createdAt")
    except (TypeError, ValueError):
        pass
for key, value in cursor.execute("select key, value from cursorDiskKV where key like 'bubbleId:%'"):
    try:
        d = json.loads(value)
    except (TypeError, ValueError):
        continue
    text = (d.get("text") or "").strip()
    if d.get("type") == 1 and text:
        at = d.get("createdAt") or created.get(key.split(":")[1])
        if isinstance(at, str):
            at = datetime.datetime.fromisoformat(at.replace("Z", "+00:00")).timestamp() * 1000
        if at:
            add("Cursor", at / 1000, text)

for path, name in ((".local/share/opencode/opencode.db", "opencode"), (".local/share/devpass-code/opencode.db", "DevPass Code"), (".local/share/devpass-code/opencode-local.db", "DevPass Code")):
    for data, at, part in db(path).execute("select m.data, m.time_created, p.data from message m join part p on p.message_id = m.id"):
        m, p = json.loads(data), json.loads(part)
        if m.get("role") == "user" and p.get("type") == "text" and not p.get("synthetic"):
            add(name, at / 1000, p.get("text") or "")

rows.sort(key=lambda r: r[1])
RAW.mkdir(parents=True, exist_ok=True)
(RAW / "prompts.jsonl").write_text("".join(json.dumps({"agent": a, "at": t, "text": x}) + "\n" for a, t, x in rows))
save("prompts-meta.json", {"leftOut": left_out, "cursorFixButton": sum(BUTTON in x for _, _, x in rows)})
print("prompts:", len(rows), dict(collections.Counter(r[0] for r in rows)), "written by agents, left out:", left_out)
