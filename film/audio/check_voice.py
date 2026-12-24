import json, os, pathlib, subprocess, sys

import mlx.core as mx
from mlx_vlm import generate, load
from mlx_vlm.prompt_utils import apply_chat_template

here = pathlib.Path(__file__).parent
model, proc = load(os.environ["GEMMA_DIR"])
prompt = apply_chat_template(proc, model.config, "Transcribe the speech exactly as spoken, in English. Output only the transcript.", num_audios=1, enable_thinking=False)
tmp = here / "takes" / "_16k.wav"
for line in json.loads((here / "script.json").read_text()):
    if len(sys.argv) > 1 and line["id"] not in sys.argv[1:]:
        continue
    subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-i", str(here / "takes" / f"{line['id']}.wav"), "-ac", "1", "-ar", "16000", str(tmp)], check=True)
    r = generate(model, proc, prompt, audio=[str(tmp)], max_tokens=90, temperature=0, verbose=False)
    print(f"{line['id']:9s} | {r.text.strip()}", flush=True)
    mx.clear_cache()
tmp.unlink(missing_ok=True)
