import marketing from "../../data/marketing.json";
import routines from "../../data/routines.json";
import { easeOut, fmt, span } from "./data";

export { marketing, routines };

const DAYS = Array.from({ length: 31 }, (_, i) => i + 1);
const MONDAYS = [4, 11, 18, 25];

function runs(every: string, day: number) {
  if (every === "2h") return 12;
  if (every === "day") return 1;
  if (every === "monday") return MONDAYS.includes(day) ? 1 : 0;
  return every.split(",").includes(String(day)) ? 1 : 0;
}

export const JANUARY = routines.reduce((n, r) => n + DAYS.reduce((m, d) => m + runs(r.every, d), 0), 0);

export function Routines({ p }: { p: number }) {
  const left = 690;
  const pitch = 28;
  const row = 52.5;
  const H = 45 + routines.length * row;
  return (
    <svg viewBox={`0 0 1560 ${H}`} style={{ display: "block", width: "100%", height: "auto", overflow: "visible" }} role="img" aria-label={`Ten routines and the days they run in January 2027, ${JANUARY} runs in total`}>
      {[1, 8, 15, 22, 29].map((d) => (
        <text key={d} x={left + (d - 1) * pitch} y={24} fontSize={22} className="typed soft">
          {d}
        </text>
      ))}
      {routines.map((r, i) => (
        <g key={r.name} transform={`translate(0 ${45 + i * row})`}>
          <text x={0} y={33} fontSize={28} fontWeight={700}>
            {r.name}
          </text>
          <text x={375} y={33} fontSize={24} className="soft">
            {r.does}
          </text>
          {DAYS.map((d) => {
            const n = runs(r.every, d);
            const e = easeOut(span(p, (d / 31) * 0.7 + i * 0.015, (d / 31) * 0.7 + i * 0.015 + 0.12));
            const x = left + (d - 1) * pitch;
            if (n === 12) return Array.from({ length: 12 }, (_, h) => <rect key={`${d}-${h}`} x={x + h * 1.9} y={6 + (h % 2) * 17} width={3.2} height={14 * e} fill="var(--hl)" />);
            return <rect key={d} x={x} y={6 + 32 * (1 - (n ? e : 1))} width={22} height={n ? 32 * e : 0} fill="var(--hl)" />;
          })}
        </g>
      ))}
    </svg>
  );
}

export function Google({ p, narrow }: { p: number; narrow?: boolean }) {
  const H = 510;
  const f = narrow ? 1.5 : 1;
  return (
    <svg viewBox={`0 0 840 ${H + 50 * f}`} style={{ display: "block", width: "100%", height: "auto", overflow: "visible" }} role="img" aria-label={`People arriving from Google per quarter: ${marketing.google.map(([q, n]) => `${q}, ${n}`).join("; ")}`}>
      {(marketing.google as [string, number][]).map(([q, n], i) => {
        const e = easeOut(span(p, i * 0.14, 0.44 + i * 0.14));
        const h = (n / 5000) * 60 * e;
        return (
          <g key={q}>
            <rect x={i * 180} y={H - h} width={120} height={h} fill="var(--hl)" />
            <text x={i * 180} y={H - h - 14} fontSize={34 * (narrow ? 1.15 : 1)} className="print">
              {fmt(n * e)}
            </text>
            <text x={i * 180} y={H + 36 * f} fontSize={24 * f} className="soft">
              {q}
            </text>
          </g>
        );
      })}
      <line x1={0} y1={H} x2={840} y2={H} stroke="var(--ink)" strokeWidth={3} />
    </svg>
  );
}
