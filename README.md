# One line in a notebook

Around 2017 I wrote this in a notebook: "My skills will be about solving real life problems with JS/Python by making web/mobile apps empowered with AI."

These are the nine years after it, as slides: **[smakosh.github.io/ai-journey](https://smakosh.github.io/ai-journey/)**

![The cover: the handwritten line on ruled paper](public/og.png)

Use the arrow keys, swipe, or press `o` for the contents and `f` for full screen. On a phone the slides become one long page. Every slide has its own link, for example [`#neuron`](https://smakosh.github.io/ai-journey/#neuron), where a single neuron learns two flowers in your browser.

## How to read it

Blue is me, by hand. Yellow is with AI. Red is what went wrong. The handwriting at the bottom of each slide shows which words of the line were true at that point.

## Where the numbers come from

Most of them are my own count, up to 24 December 2026, 14:28 in Sweden, the moment I asked for these slides. GitHub's contribution calendar only has whole days, so that one stops on 23 December.

| Script | Reads | Gives |
| --- | --- | --- |
| `scripts/github.py` | GitHub's search and GraphQL APIs, with my login | pull requests, reviews, issues, commits per year, contributions, stars |
| `scripts/usage.py` | Empryo's usage log, Codex's session table, the message counts of Cursor, opencode and DevPass Code, Claude Code's statistics and transcripts | tokens, cost, and the days Claude Code has no count for |
| `scripts/empryo_sessions.py` | Empryo's session files | tool calls, helper agents and computer use |
| `scripts/prompts.py` | The local history of Cursor, Claude Code, Codex, opencode, DevPass Code and Empryo | every prompt, kept on my machine |
| `scripts/collect.py` | The files the other four wrote | `data/journey.json` and `data/oss.json`, totals only |

`scripts/count.sh` runs all five. They read my files and my GitHub login, so you can check how I counted, but a run on your machine counts you.

### What comes from elsewhere

- The 484,833 flights are [EUROCONTROL's](https://www.eurocontrol.int/Economics/DailyTrafficVariation-AOs.html).
- The visitors on the marketing slide are PostHog's and stop on 27 September 2026, as published in [the marketing report](https://smakosh.github.io/llmgateway-marketing-report/) (`data/marketing.json`).
- The ten routines were read from my claude.ai schedule on 24 December 2026 (`data/routines.json`).
- My first 18 months, AI Hashtags, LLM Gateway's first year, the 42-hour run, the 50 personas, the airline forecast and the TV are from my articles, linked on their slides.
- The flowers are the training file of [my 2017 perceptron](https://github.com/smakosh/Perceptron-neural-net-from-scratch).

### What is missing or estimated

- Claude Code's token counter has nothing before 26 December 2025, from 18 February to 10 April 2026, from 12 to 21 April, from 11 to 21 June, from 22 to 31 July, on 7 September and from 21 to 28 October. Of my 6,639 prompts to it, 2,313 belong to sessions that began on those days, so the real token total is higher. I typed nothing into it from 21 to 28 October. A few days next to the gaps are only partly there: on 11 April, 22 June and 1 to 3 August it has 13 of the 33 sessions I began.
- The same counter books one answer several times. In the transcripts I still have, 46% of it was real, so the slides use half. The days from 8 to 20 October were counted before Claude Code deleted them, and that one number is written into `usage.py`.
- Cursor starts on 5 June 2025. It kept a token count for 1,504 of its answers, the last one in January 2026.
- Empryo keeps a repeated prompt once, so its prompt count is a floor. Its usage log is complete from September 2026 and its session files start on 24 September, so my first prompts to it, in May and July, have almost no tokens or tool calls.
- opencode and DevPass Code used 12 million tokens. They are in the total, but too few to show.
- 27 prompts came from Cursor's fix button, and another assistant wrote a few dozen in December. They are in the total. "wtf" and "thanks" leave out quotes and pasted text.
- Ten test prompts in Copilot, Cline and oh-my-pi are left out.
- GitHub's search only sees repositories I can still open.

## Run it

```bash
pnpm install
pnpm dev      # slides
pnpm build    # static site in dist/
```

The film is a Remotion project in `film/`. It needs a mix at `public/film/mix.wav`, made by `film/audio/` from [Kokoro](https://github.com/hexgrad/kokoro) speech and [VSCO 2 Community Edition](https://github.com/sgossner/VSCO-2-CE) samples (CC0). Then `pnpm film`.

Fonts: Besley, Schibsted Grotesk and Spline Sans Mono, all under the SIL Open Font License.
