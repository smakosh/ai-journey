# One line in a notebook

Around 2017 I wrote this in a notebook: "My skills will be about solving real life problems with JS/Python by making web/mobile apps empowered with AI."

These are the nine years after it, as slides: **[smakosh.github.io/ai-journey](https://smakosh.github.io/ai-journey/)**

![The cover: the handwritten line on ruled paper](public/og.png)

Use the arrow keys, swipe, or press `o` for the contents and `f` for full screen. On a phone the slides become one long page. Every slide has its own link, for example [`#neuron`](https://smakosh.github.io/ai-journey/#neuron), where a single neuron learns two flowers in your browser.

## How to read it

Blue is me, by hand. Yellow is with AI. Red is what went wrong. The handwriting at the bottom of each slide shows which words of the line were true at that point.

## Where the numbers come from

| Data | Source |
| --- | --- |
| Pull requests, reviews, issues, commits, contributions | GitHub search and GraphQL APIs |
| Prompts | Local history files of Cursor, Claude Code, Codex, opencode, DevPass Code and Empryo on one Mac |
| Tokens and cost | Empryo's usage log, Codex's session counters, Claude Code's statistics (halved, because it counts one answer several times) |
| Flowers | The training file from [my 2017 perceptron](https://github.com/smakosh/Perceptron-neural-net-from-scratch) |

Counted on 24 December 2026. `data/` holds totals only. The prompts themselves stay on my machine. The scripts that count are in `scripts/`.

## Run it

```bash
pnpm install
pnpm dev      # slides
pnpm build    # static site in dist/
```

The film is a Remotion project in `film/`. It needs a mix at `public/film/mix.wav`, made by `film/audio/` from [Kokoro](https://github.com/hexgrad/kokoro) speech and [VSCO 2 Community Edition](https://github.com/sgossner/VSCO-2-CE) samples (CC0). Then `pnpm film`.

Fonts: Besley, Schibsted Grotesk and Spline Sans Mono, all under the SIL Open Font License.
