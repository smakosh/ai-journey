import json, math, pathlib

here = pathlib.Path(__file__).parent
BEAT = 60 / 96
words = json.loads((here / "words.json").read_text())
script = json.loads((here / "script.json").read_text())
GAP = {"wrote": 1.25, "line": 0.9, "stars": 3.6, "neuron": 1.6, "stage": 1.6, "app": 1.3, "gap": 1.9, "again": 2.2, "stuck": 0.5, "tools": 2.6, "prompts": 0.9, "please": 2.0, "hour": 1.5, "job": 1.5, "factory": 1.5, "personas": 1.2, "wrong": 1.6, "best": 2.2, "now": 0.9, "days": 2.6, "made": 1.5, "still": 5.0, "wish": 1.3}
t, lines = 0.0, {}
for l in script:
    k = l["id"]
    start = math.ceil((t + GAP[k]) / (BEAT / 2)) * (BEAT / 2)
    lines[k] = {"start": round(start, 4), "end": round(start + words[k]["dur"], 4), "text": l["text"], "words": [[w, None if a is None else round(start + a, 3), None if b is None else round(start + b, 3)] for w, a, b in words[k]["words"]]}
    t = start + words[k]["dur"]
bars = math.ceil((t + 6.5) / (BEAT * 4))
out = {"bpm": 96, "duration": bars * BEAT * 4, "lines": lines}
(here.parent / "timeline.json").write_text(json.dumps(out, indent=1))
print("duration", out["duration"], "bars", bars)
for k, v in lines.items():
    print(f"{k:9s} {v['start']:7.2f} {v['end']:7.2f}")
