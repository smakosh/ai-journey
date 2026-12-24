import os, pathlib, subprocess, sys

import mlx.core as mx
from mlx_vlm import generate, load
from mlx_vlm.prompt_utils import apply_chat_template

here = pathlib.Path(__file__).parent
src, mode = sys.argv[1], sys.argv[2]
ask = {
    "words": "Transcribe the speech exactly as spoken, in English. Output only the transcript.",
    "sound": "Describe the background music and sound effects in one or two sentences: instruments, mood, and whether anything is harsh, distorted, too loud, or makes the narrator hard to understand.",
}[mode]
model, proc = load(os.environ["GEMMA_DIR"])
prompt = apply_chat_template(proc, model.config, ask, num_audios=1, enable_thinking=False)
tmp = here / "_win.wav"
for w in sys.argv[3:]:
    a, b = map(float, w.split("-"))
    subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-ss", str(a), "-t", str(b - a), "-i", src, "-ac", "1", "-ar", "16000", str(tmp)], check=True)
    r = generate(model, proc, prompt, audio=[str(tmp)], max_tokens=140, temperature=0, verbose=False)
    print(f"{a:6.1f}-{b:5.1f} | {r.text.strip()}", flush=True)
    mx.clear_cache()
tmp.unlink(missing_ok=True)
