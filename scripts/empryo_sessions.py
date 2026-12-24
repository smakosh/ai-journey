"""Tool calls, helper agents and computer use, from the session files Empryo keeps in each repository.

A call sits in a "tool-start" line, in the answer it belongs to, or in both. Files from before 19 October only have the answers, so both are read and every call id counts once."""
import collections, datetime, glob, json, os, re

from common import CUTOFF_MS, HOME, db, save

CALL = re.compile(r"toolu_|srvtoolu_|call|chatcmpl-tool-|hidden-")
BROKEN = re.compile(r"\[Dispatch failed\]|.{0,40}is not an object|\S*Error: |dispatch: tasks: Invalid")
LISTING = ("computer_targets", "computer_permissions")

threads = db(".empryo/threads.db")
dirs = {d for (d,) in threads.execute("select session_dir from threads")}
for root in {r for (r,) in threads.execute("select path from checkouts")} | {f"{HOME}/Desktop", f"{HOME}/Desktop/work"}:
    dirs |= set(glob.glob(f"{root}/.empryo/sessions/*"))

calls, results, sessions = {}, {}, 0


def add(key, at, name, args):
    if CALL.match(key or "") and at and at <= CUTOFF_MS:
        calls.setdefault(key, (at, name, args if isinstance(args, dict) else {}))


for d in sorted(dirs):
    path = os.path.join(d, "session.jsonl")
    if not os.path.exists(path):
        continue
    sessions += 1
    for line in open(path, errors="ignore"):
        if '"tool-start"' not in line[:60] and '"tool-end"' not in line[:60] and '"toolCalls"' not in line:
            continue
        try:
            e = json.loads(line)
        except ValueError:
            continue
        if e["k"] == "tool-start":
            add(e.get("toolCallId"), e.get("ts"), e.get("name"), e.get("args"))
        elif e["k"] == "tool-end":
            out = e.get("output")
            out = out if isinstance(out, dict) else {"value": out}
            results.setdefault(e.get("toolCallId"), (out.get("type") != "error-text", str(out.get("value"))))
        else:
            shown = e.get("ui")
            for answer in shown if isinstance(shown, list) else [shown]:
                for c in (answer.get("toolCalls") or []) if isinstance(answer, dict) else []:
                    add(c.get("id"), c.get("startedAt") or answer.get("timestamp") or e.get("ts"), c.get("name"), c.get("args"))
                    if r := c.get("result"):
                        results[c.get("id")] = (r.get("success") is not False, str(r.get("output") or r.get("error")))

helpers, months, computer = 0, collections.Counter(), collections.Counter()
for key, (at, name, args) in calls.items():
    months[datetime.datetime.fromtimestamp(at / 1000).strftime("%Y-%m")] += 1
    if name == "run_tool":
        if args.get("args") is None:
            continue
        name, args = args.get("name") or "", args["args"] if isinstance(args["args"], dict) else {}
    done, text = results.get(key, (False, ""))
    if not done or BROKEN.match(text):
        continue
    if name == "background_dispatch":
        started = re.match(r"Spawned (\d+)", text)
        helpers += int(started.group(1)) if started else 0
    elif name == "dispatch":
        tasks = args.get("tasks")
        tasks = json.loads(tasks) if isinstance(tasks, str) and tasks.startswith("[") else tasks
        helpers += len(tasks) if isinstance(tasks, list) else int(bool(args.get("task") or args.get("prompt")))
    elif name.startswith("computer_") and name not in LISTING:
        computer[name] += 1

out = {
    "sessions": sessions, "since": datetime.datetime.fromtimestamp(min(at for at, _, _ in calls.values()) / 1000).date().isoformat(),
    "toolCalls": len(calls), "helpers": helpers, "computerUse": sum(computer.values()),
}
save("sessions.json", out)
print("sessions:", out, dict(sorted(months.items())), dict(computer))
