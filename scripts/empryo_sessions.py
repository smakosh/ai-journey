import collections, glob, json, os, sqlite3

HOME = os.path.expanduser("~")
dirs = set()
c = sqlite3.connect(f"file:{HOME}/.empryo/threads.db?mode=ro", uri=True)
for (d,) in c.execute("select session_dir from threads"):
    dirs.add(d)
for root in {r for (r,) in c.execute("select path from checkouts")} | {f"{HOME}/Desktop", f"{HOME}/Desktop/work"}:
    dirs |= set(glob.glob(f"{root}/.empryo/sessions/*"))
tools, skills, inner, spawned, sessions, turns = collections.Counter(), collections.Counter(), collections.Counter(), 0, 0, 0
models = collections.Counter()
seen = set()
for d in sorted(dirs):
    p = os.path.join(d, "session.jsonl")
    if not os.path.exists(p):
        continue
    sessions += 1
    for line in open(p, errors="ignore"):
        if '"k":"tool-start"' in line[:60]:
            try:
                e = json.loads(line)
            except ValueError:
                continue
            if e.get("toolCallId") in seen:
                continue
            seen.add(e.get("toolCallId"))
            n, a = e.get("name"), e.get("args") or {}
            tools[n] += 1
            if n == "run_tool":
                n = a.get("name")
                inner[n] += 1
                a = a.get("args") or {}
            if n in ("dispatch", "background_dispatch"):
                t = a.get("tasks")
                if isinstance(t, str):
                    try:
                        t = json.loads(t)
                    except ValueError:
                        t = [1]
                spawned += len(t or [1])
            if n == "skills" and a.get("action") == "load":
                skills[a.get("name")] += 1
        elif '"k":"user"' in line[:60]:
            turns += 1
print("sessions", sessions, "turns", turns, "tool calls", sum(tools.values()), "sub-agents", spawned)
print(tools.most_common(40))
print(inner.most_common(25))
print("skill loads", sum(skills.values()), skills.most_common(25))
