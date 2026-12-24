import type { CSSProperties, ReactNode } from "react";
import { useCurrentFrame } from "remotion";
import { clamp, easeInOut, easeOut, lerp } from "../src/shared/data";
import { FPS } from "./timing";

export const useT = () => useCurrentFrame() / FPS;
export const ramp = (t: number, at: number, d = 0.5, ease: (v: number) => number = easeOut) => ease(clamp((t - at) / d));
export const quint = (v: number) => {
  const x = clamp(v);
  return x < 0.5 ? 16 * x ** 5 : 1 - (-2 * x + 2) ** 5 / 2;
};

export type Chunk = [text: string, at: number, mark?: boolean] | "br";

export function Say({ parts, size, style }: { parts: Chunk[]; size: number; style?: CSSProperties }) {
  const t = useT();
  return (
    <p className="say" style={{ fontSize: size, lineHeight: `${Math.ceil((size * 1.12) / 15) * 15}px`, ...style }}>
      {parts.map((c, i) => {
        if (c === "br") return <br key={i} />;
        const e = ramp(t, c[1] - 0.06, 0.42);
        return (
          <span key={i} className="chunk">
            <span style={{ transform: `translateY(${(1 - e) * 125}%)` }}>{c[2] ? <span className="marked" style={{ backgroundSize: `${ramp(t, c[1] + 0.3, 0.5) * 100}% 78%` }}>{c[0]}</span> : c[0]}</span>
          </span>
        );
      })}
    </p>
  );
}

export function Region({ x, y, children }: { x: number; y: number; children: ReactNode }) {
  return <div style={{ position: "absolute", left: x, top: y, width: 1920, height: 1080 }}>{children}</div>;
}

export function Put({ x, y, w, o = 1, dx = 0, dy = 0, s = 1, r = 0, children, style }: { x: number; y: number; w?: number; o?: number; dx?: number; dy?: number; s?: number; r?: number; children?: ReactNode; style?: CSSProperties }) {
  return <div style={{ position: "absolute", left: x, top: y, width: w, opacity: o, transform: `translate(${dx}px, ${dy}px) scale(${s}) rotate(${r}deg)`, ...style }}>{children}</div>;
}

export type Shot = { at: number; d: number; x: number; y: number; s: number };

export function camera(shots: Shot[], t: number) {
  let i = 0;
  while (i + 1 < shots.length && t >= shots[i + 1].at) i++;
  const b = shots[i];
  const a = shots[Math.max(0, i - 1)];
  const k = quint((t - b.at) / b.d);
  const rest = t - b.at;
  const s = Math.exp(lerp(Math.log(a.s), Math.log(b.s), k)) * (1 + 0.0022 * Math.min(rest, 12));
  return { x: lerp(a.x, b.x, k) + Math.sin(t * 0.5) * 3, y: lerp(a.y, b.y, k) + Math.cos(t * 0.43) * 3, s };
}

export type Hop = { at: number; d: number; x: number; y: number; r: number; hop?: number };

export function follow(hops: Hop[], t: number) {
  let i = 0;
  while (i + 1 < hops.length && t >= hops[i + 1].at) i++;
  const b = hops[i];
  const a = hops[Math.max(0, i - 1)];
  const v = clamp((t - b.at) / b.d);
  const k = easeInOut(v);
  const land = clamp((t - b.at - b.d) / 0.28);
  const squash = b.hop && v >= 1 ? 0.22 * Math.sin(land * Math.PI) : 0;
  return { x: lerp(a.x, b.x, k), y: lerp(a.y, b.y, k) - Math.sin(v * Math.PI) * (b.hop ?? 0), r: lerp(a.r, b.r, k), squash };
}

export function Sheet({ cam, tone, children }: { cam: { x: number; y: number; s: number }; tone: "paper" | "carbon"; children: ReactNode }) {
  const g = 60 * cam.s;
  const px = 960 - cam.x * cam.s;
  const py = 540 - cam.y * cam.s;
  const w = Math.max(1.2, 1.5 * cam.s);
  const thin = Math.max(1, 1.1 * cam.s);
  return (
    <div className={tone} style={{ position: "absolute", inset: 0, overflow: "hidden" }}>
      <div
        style={{
          position: "absolute",
          inset: 0,
          backgroundImage: `linear-gradient(to right, var(--rule) 0 ${w}px, transparent 0), linear-gradient(to bottom, var(--rule) 0 ${w}px, transparent 0), linear-gradient(to bottom, var(--thin) 0 ${thin}px, transparent 0)`,
          backgroundSize: `${g}px ${g}px, ${g}px ${g}px, ${g}px ${g / 4}px`,
          backgroundPosition: `${px}px ${py}px`,
        }}
      />
      <div style={{ position: "absolute", left: 0, top: 0, transformOrigin: "0 0", transform: `translate(${px}px, ${py}px) scale(${cam.s})` }}>
        {[-1, 0, 1, 2, 3].map((c) => (
          <div key={c} style={{ position: "absolute", left: c * 1920 + 240, top: -2200, width: 3, height: 9000, background: "var(--marge)" }} />
        ))}
        {children}
      </div>
    </div>
  );
}

export function Blob({ x, y, r, squash = 0, color = "var(--ink)" }: { x: number; y: number; r: number; squash?: number; color?: string }) {
  return <div style={{ position: "absolute", left: x - r, top: y - r, width: r * 2, height: r * 2, borderRadius: "50%", background: color, transform: `translateY(${squash * r}px) scale(${1 + squash}, ${1 - squash})` }} />;
}
