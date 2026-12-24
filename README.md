# One line in a notebook

Around 2017 I wrote this in a notebook: "My skills will be about solving real life problems with JS/Python by making web/mobile apps empowered with AI."

These are the nine years after it, as slides: **[smakosh.github.io/ai-journey](https://smakosh.github.io/ai-journey/)**

![The cover: the handwritten line on ruled paper](public/og.png)

Use the arrow keys, swipe, or press `o` for the contents and `f` for full screen. On a phone the slides become one long page. Every slide has its own link, for example [`#neuron`](https://smakosh.github.io/ai-journey/#neuron), where a single neuron learns two flowers in your browser.

## How to read it

Blue is me, by hand. Yellow is with AI. Red is what went wrong. The handwriting at the bottom of each slide shows which words of the line were true at that point.

## Where the numbers come from

Everything is counted up to 24 December 2026, 14:28 in Sweden, the moment I asked for these slides. GitHub's contribution calendar only has whole days, so that one stops on 23 December.

| Script | Reads | Gives |
| --- | --- | --- |
| `scripts/github.py` | GitHub's search and GraphQL APIs, with my login | pull requests, reviews, issues, commits per year, contributions, stars |
| `scripts/usage.py` | Empryo's usage log, Codex's session table, Cursor's message counts, Claude Code's statistics and transcripts | tokens and cost |
| `scripts/empryo_sessions.py` | Empryo's session files | tool calls and helper agents |
| `scripts/prompts.py` | The local history of Cursor, Claude Code, Codex, opencode, DevPass Code and Empryo | every prompt, kept on my machine |
| `scripts/collect.py` | The files the other four wrote | `data/journey.json` and `data/oss.json`, totals only |

`scripts/count.sh` runs all five. They read my files and my GitHub login, so you can check how I counted, but a run on your machine counts you. Five things to know:

- Claude Code's counter books one answer several times. In the transcripts I still have, 46% of it was real, so the slides use half. The days from 8 to 20 October were counted before Claude Code deleted them, and that one number is written into `usage.py`. 21 to 28 October, March 2026 and everything before 26 December 2025 are missing.
- Empryo keeps a repeated prompt once, so its prompt count is a floor.
- 27 prompts came from Cursor's fix button, and a few dozen in December were written for me by another assistant. They are in the total. "wtf" and "thanks" leave out quotes and pasted text.
- The ten routines were read from my claude.ai schedule on 24 December 2026 (`data/routines.json`). The marketing numbers are visitors from [the public report](https://smakosh.github.io/llmgateway-marketing-report/) (`data/marketing.json`).
- Figures from my own articles (LLM Gateway's first year, the 42-hour run, the 50 personas, the airline forecast, the TV) are linked on their slides. The flowers are the training file of [my 2017 perceptron](https://github.com/smakosh/Perceptron-neural-net-from-scratch).

## Run it

```bash
pnpm install
pnpm dev      # slides
pnpm build    # static site in dist/
```

The film is a Remotion project in `film/`. It needs a mix at `public/film/mix.wav`, made by `film/audio/` from [Kokoro](https://github.com/hexgrad/kokoro) speech and [VSCO 2 Community Edition](https://github.com/sgossner/VSCO-2-CE) samples (CC0). Then `pnpm film`.

Fonts: Besley, Schibsted Grotesk and Spline Sans Mono, all under the SIL Open Font License.
