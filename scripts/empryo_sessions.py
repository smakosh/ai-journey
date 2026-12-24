"""Tool calls and helper agents, from the session files Empryo keeps in each repository."""
import collections, glob, json, os

from common import CUTOFF_MS, HOME, db, save

threads = db(".empryo/threads.db")
dirs = {d for (d,) in threads.execute("select session_dir from threads")}
for root in {r for (r,) in threads.execute("select path from checkouts")} | {f"{HOME}/Desktop", f"{HOME}/Desktop/work"}:
    dirs |= set(glob.glob(f"{root}/.empryo/sessions/*"))

tools, inner, seen = collections.Counter(), collections.Counter(), set()
helpers = sessions = 0
for d in sorted(dirs):
    path = os.path.join(d, "session.jsonl")
    if not os.path.exists(path):
        continue
    sessions += 1
    for line in open(path, errors="ignore"):
        if '"k":"tool-start"' not in line[:60]:
            continue
        try:
            e = json.loads(line)
        except ValueError:
            continue
        if e.get("toolCallId") in seen or (e.get("ts") or 0) > CUTOFF_MS:
            continue
        seen.add(e.get("toolCallId"))
        name, args = e.get("name"), e.get("args") or {}
        tools[name] += 1
        if name == "run_tool":
            name = args.get("name") or ""
            inner[name] += 1
            args = args.get("args") or {}
        if name in ("dispatch", "background_dispatch"):
            tasks = args.get("tasks")
            if isinstance(tasks, str):
                try:
                    tasks = json.loads(tasks)
                except ValueError:
                    tasks = [tasks]
            helpers += len(tasks or [1])

out = {"sessions": sessions, "toolCalls": sum(tools.values()), "helpers": helpers, "computerUse": sum(n for k, n in inner.items() if k.startswith("computer"))}
save("sessions.json", out)
print("sessions:", out)
