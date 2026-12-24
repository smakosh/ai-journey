import difflib, json, os, pathlib, re, sys

import numpy as np
import soundfile as sf
from kokoro_onnx import Kokoro

here = pathlib.Path(__file__).parent
kit = pathlib.Path(os.environ["KOKORO_DIR"])
engine = Kokoro(str(kit / "kokoro.onnx"), str(kit / "voices.bin"))
voice = engine.get_voice_style("am_michael") * 0.62 + engine.get_voice_style("am_fenrir") * 0.38
SAY = {"Empryo": "Em-pree-oh", "GitHub": "Git Hub", "LLM": "L L M", "JS": "J S", "AI": "AI", "WTF": "W T F"}
takes = here / "takes"
takes.mkdir(exist_ok=True)
out = here / "words.json"
words = json.loads(out.read_text()) if out.exists() else {}
strip = lambda p: re.sub(r"[\sˈˌ.,!?;:—…\"()“”]", "", p)

for line in json.loads((here / "script.json").read_text()):
    if len(sys.argv) > 1 and line["id"] not in sys.argv[1:]:
        continue
    say = line["text"]
    for a, b in SAY.items():
        say = say.replace(a, b)
    audio, rate, spoken = engine.create_timed(say, voice=voice, speed=line.get("speed", 1.04), lang="en-us", sentence_pause=0.34, clause_pause=0.12)
    loud = np.where(np.abs(audio) > 0.008)[0]
    a, b = max(loud[0] - 900, 0), min(loud[-1] + 2600, len(audio))
    audio = audio[a:b]
    audio = audio / np.max(np.abs(audio)) * 0.88
    sf.write(takes / f"{line['id']}.wav", audio, rate, subtype="PCM_24")
    chars = [(c, t) for t in spoken for c in strip(t.phoneme)]
    full = "".join(c for c, _ in chars)
    tokens = say.split()
    parts = [strip(engine.tokenizer.phonemize(t.strip(".,:"), "en-us")) for t in tokens]
    joined = "".join(parts)
    table = {}
    for block in difflib.SequenceMatcher(None, joined, full, autojunk=False).get_matching_blocks():
        for k in range(block.size):
            table[block.a + k] = block.b + k
    at, rows = 0, []
    for tok, p in zip(tokens, parts):
        idx = [table[i] for i in range(at, at + len(p)) if i in table]
        at += len(p)
        if idx:
            rows.append([tok, round(float(chars[min(idx)][1].start - a / rate), 3), round(float(chars[max(idx)][1].end - a / rate), 3)])
        else:
            rows.append([tok, None, None])
    words[line["id"]] = {"dur": round(len(audio) / rate, 3), "words": rows}
    print(line["id"], words[line["id"]]["dur"], " ".join(f"{w}@{s}" for w, s, _ in rows), flush=True)
out.write_text(json.dumps(words, indent=1))
print("speech", round(sum(w["dur"] for w in words.values()), 1))
