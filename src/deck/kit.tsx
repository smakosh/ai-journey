import { createContext, type ReactNode, useContext, useEffect, useState } from "react";
import { easeInOut } from "../shared/data";

type Stage = { active: boolean; narrow: boolean; still: boolean };
export const StageContext = createContext<Stage>({ active: false, narrow: false, still: false });
export const useStage = () => useContext(StageContext);

export function useProgress(ms: number, delay = 0) {
  const { active, still } = useStage();
  const [p, set] = useState(0);
  useEffect(() => {
    if (!active) return;
    if (still) {
      set(1);
      return;
    }
    let id = 0;
    const start = performance.now() + delay;
    const tick = (now: number) => {
      const v = Math.min(1, Math.max(0, (now - start) / ms));
      set(v);
      if (v < 1) id = requestAnimationFrame(tick);
    };
    id = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(id);
  }, [active, still, ms, delay]);
  return p;
}

export const useEased = (ms: number, delay = 0) => easeInOut(useProgress(ms, delay));

export function At({ x, y, w, h, up, className = "", children }: { x: number; y: number; w?: number; h?: number; up?: boolean; className?: string; children: ReactNode }) {
  const m = (n: number) => `calc(var(--m) * ${n})`;
  return (
    <div className={`at ${className}`} style={{ left: m(x), [up ? "bottom" : "top"]: m(up ? 18 - y : y), width: w ? m(w) : undefined, height: h ? m(h) : undefined }}>
      {children}
    </div>
  );
}

export function Title({ children, y = 3.5, w = 26, small }: { children: ReactNode; y?: number; w?: number; small?: boolean }) {
  return (
    <At x={5} y={y} w={w} up className="title-at">
      <h2 className={small ? "small" : ""}>{children}</h2>
    </At>
  );
}

export function Mark({ children }: { children: ReactNode }) {
  return <mark>{children}</mark>;
}

export function Margin({ when, children }: { when: string; children?: ReactNode }) {
  return (
    <aside className="margin">
      <p className="when">{when}</p>
      {children && <div className="note">{children}</div>}
    </aside>
  );
}

export function Source({ children }: { children: ReactNode }) {
  return <p className="source">{children}</p>;
}

export function Figure({ n, children }: { n: ReactNode; children: ReactNode }) {
  return (
    <div className="figure">
      <b>{n}</b>
      <span>{children}</span>
    </div>
  );
}

export function Shot({ src, alt, ratio = "16 / 10", tilt = 0 }: { src: string; alt: string; ratio?: string; tilt?: number }) {
  return (
    <span className="shot" style={{ aspectRatio: ratio, rotate: `${tilt}deg` }}>
      <img src={`${import.meta.env.BASE_URL}shots/${src}.webp`} alt={alt} loading="lazy" decoding="async" />
    </span>
  );
}
