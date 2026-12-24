import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { asset } from "./asset";
import { clamp, line } from "./data";

type Ink = { w: number; h: number; at: Uint32Array; alpha: Uint8Array; time: Float32Array };

let pending: Promise<Ink> | null = null;
let loaded: Ink | null = null;

export function loadInk() {
  pending ??= (async () => {
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.src = asset("ink/line.png");
    await img.decode();
    const c = document.createElement("canvas");
    c.width = img.naturalWidth;
    c.height = img.naturalHeight;
    const g = c.getContext("2d", { willReadFrequently: true })!;
    g.drawImage(img, 0, 0);
    const px = g.getImageData(0, 0, c.width, c.height).data;
    const buckets = new Uint32Array(65537);
    let n = 0;
    for (let i = 0; i < px.length; i += 4) {
      if (px[i + 2]) {
        buckets[((px[i] << 8) | px[i + 1]) + 1]++;
        n++;
      }
    }
    for (let i = 1; i < buckets.length; i++) buckets[i] += buckets[i - 1];
    const at = new Uint32Array(n);
    const alpha = new Uint8Array(n);
    const time = new Float32Array(n);
    for (let i = 0; i < px.length; i += 4) {
      if (px[i + 2]) {
        const t = (px[i] << 8) | px[i + 1];
        const k = buckets[t]++;
        at[k] = i >> 2;
        alpha[k] = px[i + 2];
        time[k] = t / 65535;
      }
    }
    loaded = { w: c.width, h: c.height, at, alpha, time };
    return loaded;
  })();
  return pending;
}

function rgb(hex: string) {
  const v = Number.parseInt(hex.slice(1), 16);
  return [(v >> 16) & 255, (v >> 8) & 255, v & 255] as const;
}

export function Handwriting({ progress, color, onReady, style }: { progress: number; color: string; onReady?: () => void; style?: React.CSSProperties }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const [ink, setInk] = useState<Ink | null>(loaded);
  const ready = useRef(onReady);
  ready.current = onReady;

  useEffect(() => {
    let live = true;
    loadInk().then((d) => {
      if (live) setInk(d);
    });
    return () => {
      live = false;
    };
  }, []);

  useLayoutEffect(() => {
    const c = ref.current;
    if (!c || !ink) return;
    const g = c.getContext("2d")!;
    const frame = g.createImageData(ink.w, ink.h);
    const out = new Uint32Array(frame.data.buffer);
    const [r, gr, b] = rgb(color);
    const base = (b << 16) | (gr << 8) | r;
    const edge = 0.0016;
    const p = progress * (1 + edge);
    for (let i = 0; i < ink.at.length; i++) {
      const lead = p - ink.time[i];
      if (lead <= 0) break;
      out[ink.at[i]] = base | (Math.round(ink.alpha[i] * clamp(lead / edge)) << 24);
    }
    g.putImageData(frame, 0, 0);
    ready.current?.();
  }, [ink, progress, color]);

  return <canvas ref={ref} width={line.width} height={line.height} style={{ display: "block", width: "100%", height: "auto", ...style }} role="img" aria-label="Handwritten: My skills will be about solving real life problems with js/python by making web/mobile apps empowered with Ai." />;
}

const stamps = new Map<number, HTMLImageElement>();

export async function loadWords() {
  await Promise.all(
    line.words.map(async (_, k) => {
      const img = new Image();
      img.src = asset(`ink/w${String(k).padStart(2, "0")}.png`);
      await img.decode();
      stamps.set(k, img);
    }),
  );
}

function Word({ k, color, style }: { k: number; color: string; style: React.CSSProperties }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const img = stamps.get(k);
  useLayoutEffect(() => {
    const c = ref.current;
    if (!c || !img) return;
    const g = c.getContext("2d")!;
    g.globalCompositeOperation = "source-over";
    g.clearRect(0, 0, c.width, c.height);
    g.drawImage(img, 0, 0);
    g.globalCompositeOperation = "source-in";
    g.fillStyle = getComputedStyle(c).color;
    g.fillRect(0, 0, c.width, c.height);
  }, [img, color]);
  if (img) return <canvas ref={ref} width={img.naturalWidth} height={img.naturalHeight} style={{ ...style, color }} />;
  const url = `url("${asset(`ink/w${String(k).padStart(2, "0")}.png`)}")`;
  return <span className="word" style={{ ...style, background: color, transition: "background-color 500ms", maskImage: url, WebkitMaskImage: url }} />;
}

const BASE = [
  { at: 210, slope: 0.0168 },
  { at: 470, slope: 0.0192 },
  { at: 745, slope: 0.01 },
];

const baseline = (k: number) => {
  const w = line.words[k];
  const r = BASE[w.row];
  return r.at + r.slope * ((w.box[0] + w.box[2]) / 2);
};

export type WordState = "ink" | "pencil" | "marked";

export function Sentence({ state, size, gap = 62, wrap = false }: { state: (k: number) => WordState; size: number; gap?: number; wrap?: boolean }) {
  const above = 200;
  const below = 110;
  return (
    <span aria-hidden style={{ display: "flex", flexWrap: wrap ? "wrap" : "nowrap", alignItems: "flex-start" }}>
      {line.words.map((w, k) => {
        const [x0, y0, x1, y1] = w.box;
        const s = state(k);
        const u = (n: number) => `calc(var(--u) * ${(n * size).toFixed(3)})`;
        return (
          <span key={k} style={{ position: "relative", display: "block", width: u(x1 - x0), height: u(above + below), marginRight: u(gap) }}>
            <span
              style={{
                position: "absolute",
                left: u(-gap / 2 - 2),
                right: u(-gap / 2 - 2),
                top: u(above - 150),
                height: u(200),
                background: "var(--hl)",
                transform: `scaleX(${s === "marked" ? 1 : 0})`,
                transformOrigin: "left",
                transition: "transform 420ms cubic-bezier(.6,0,.2,1)",
              }}
            />
            <Word
              k={k}
              color={s === "pencil" ? "var(--pencil)" : s === "marked" ? "var(--hl-text)" : "var(--ink)"}
              style={{ position: "absolute", left: 0, top: u(above - (baseline(k) - y0)), width: u(x1 - x0), height: u(y1 - y0) }}
            />
          </span>
        );
      })}
    </span>
  );
}

export function Line({ marked, color = "var(--ink)" }: { marked: (k: number) => number; color?: string }) {
  const pc = (v: number, of: number) => `${((v / of) * 100).toFixed(3)}%`;
  return (
    <span role="img" aria-label="My skills will be about solving real life problems with js/python by making web/mobile apps empowered with Ai." style={{ position: "relative", display: "block", width: "100%", aspectRatio: `${line.width} / ${line.height}` }}>
      {line.words.map((w, k) => {
        const b = baseline(k);
        const p = marked(k);
        const x0 = w.box[0] - 26;
        const x1 = Math.max(w.box[2] + 26, line.words[k + 1]?.row === w.row ? line.words[k + 1].box[0] + 4 : 0);
        return p > 0 ? <span key={k} style={{ position: "absolute", left: pc(x0, line.width), width: pc((x1 - x0) * p, line.width), top: pc(b - 128, line.height), height: pc(170, line.height), background: "var(--hl)" }} /> : null;
      })}
      {line.words.map((w, k) => {
        const [x0, y0, x1, y1] = w.box;
        return <Word key={k} k={k} color={marked(k) > 0.5 ? "var(--hl-text)" : color} style={{ position: "absolute", left: pc(x0, line.width), top: pc(y0, line.height), width: pc(x1 - x0, line.width), height: pc(y1 - y0, line.height) }} />;
      })}
    </span>
  );
}
