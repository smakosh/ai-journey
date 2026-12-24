import { clamp, easeOut, fmt, journey, lerp, span, YEARS } from "./data";
import { FLOWERS, type Step, UNKNOWN } from "./neuron";

const M = 60;
type Chart = { p: number; narrow?: boolean };
const box = (w: number, h: number) => ({ viewBox: `0 0 ${w} ${h}`, style: { display: "block", width: "100%", height: "auto", overflow: "visible" } as const });

export function Dot({ x, y, r = 11, color = "var(--ink)" }: { x: number; y: number; r?: number; color?: string }) {
  return <circle cx={x} cy={y} r={r} fill={color} />;
}

export function NeuronPlot({ step, solved, narrow }: { step: Step; solved: boolean; narrow?: boolean }) {
  const k = 200;
  const W = 12 * M;
  const H = 9.5 * M;
  const X = (v: number) => (v - 4) * k;
  const Y = (v: number) => H - (v - 1.8) * k;
  const at = (x1: number) => -(x1 * step.w1 + step.b) / step.w2;
  const flat = Math.abs(step.w2) < 0.02;
  const [ux, uy] = UNKNOWN;
  const f = narrow ? 1.7 : 1;
  return (
    <svg {...box(W, H + M * f)} role="img" aria-label="Sepal length against sepal width for 46 training flowers, with the line the neuron has learned between the two species">
      <defs>
        <clipPath id="plot">
          <rect x={0} y={0} width={W} height={H} />
        </clipPath>
      </defs>
      <line x1={0} y1={H} x2={W} y2={H} stroke="var(--ink)" strokeWidth={3} />
      <line x1={0} y1={0} x2={0} y2={H} stroke="var(--ink)" strokeWidth={3} />
      <g clipPath="url(#plot)">
        {!flat && <line x1={X(3)} y1={Y(at(3))} x2={X(8.5)} y2={Y(at(8.5))} stroke="var(--ink)" strokeWidth={5} strokeLinecap="round" />}
      </g>
      {FLOWERS.map(([a, b, y], i) =>
        y ? (
          <g key={i} stroke="var(--ink)" strokeWidth={4} strokeLinecap="round">
            <line x1={X(a) - 9} y1={Y(b) - 9} x2={X(a) + 9} y2={Y(b) + 9} />
            <line x1={X(a) - 9} y1={Y(b) + 9} x2={X(a) + 9} y2={Y(b) - 9} />
          </g>
        ) : (
          <circle key={i} cx={X(a)} cy={Y(b)} r={10} fill="none" stroke="var(--ink)" strokeWidth={4} />
        ),
      )}
      <circle cx={X(ux)} cy={Y(uy)} r={25 * (narrow ? 1.25 : 1)} fill={solved ? "var(--hl)" : "var(--bg-hi)"} stroke="var(--ink)" strokeWidth={4} />
      <text x={X(ux)} y={Y(uy) + 10} textAnchor="middle" fontSize={30} className="print" style={{ fill: solved ? "var(--hl-text)" : "var(--ink)" }}>
        {solved ? "×" : "?"}
      </text>
      <text x={W} y={H + 38 * f} textAnchor="end" fontSize={22 * f} className="soft">
        sepal length, 4 to 7.6 cm
      </text>
      {!narrow && (
        <text x={0} y={H + 38} fontSize={22} className="soft">
          one square is 3 mm
        </text>
      )}
    </svg>
  );
}

export function NeuronDrawing({ step, narrow }: { step: Step; narrow?: boolean }) {
  const f = narrow ? 1.25 : 1;
  const thick = (w: number) => clamp(Math.abs(w) * 1.5, 2, 15);
  return (
    <svg {...box(9 * M, 6 * M)} role="img" aria-label="One neuron with two weighted inputs, a bias and one output">
      <line x1={60} y1={60} x2={300} y2={180} stroke="var(--ink)" strokeWidth={thick(step.w1)} />
      <line x1={60} y1={300} x2={300} y2={180} stroke="var(--ink)" strokeWidth={thick(step.w2)} />
      <line x1={300} y1={180} x2={510} y2={180} stroke="var(--ink)" strokeWidth={5} />
      <circle cx={60} cy={60} r={14} fill="var(--ink)" />
      <circle cx={60} cy={300} r={14} fill="var(--ink)" />
      <circle cx={300} cy={180} r={75} fill="var(--bg-hi)" stroke="var(--ink)" strokeWidth={5} />
      <path d="M255 210 C 290 210, 295 206, 300 180 S 312 150, 345 150" fill="none" stroke="var(--ink)" strokeWidth={5} strokeLinecap="round" />
      <circle cx={510} cy={180} r={14} fill="var(--ink)" />
      <text x={90} y={45} fontSize={24 * f}>length</text>
      <text x={90} y={345} fontSize={24 * f}>width</text>
      <text x={180} y={105} fontSize={26 * f} className="typed">{step.w1.toFixed(2)}</text>
      <text x={212} y={300} fontSize={26 * f} textAnchor="middle" className="typed">{step.w2.toFixed(2)}</text>
      <text x={308} y={300} fontSize={24 * f} className="typed soft">bias {step.b.toFixed(2)}</text>
      <text x={545} y={145} fontSize={24 * f} textAnchor="end">which flower</text>
    </svg>
  );
}

export function CostCurve({ steps, upTo }: { steps: Step[]; upTo: number }) {
  const W = 9 * M;
  const H = 3 * M;
  const pts = steps.slice(0, upTo + 1).map((s, i) => `${((i / (steps.length - 1)) * W).toFixed(1)},${(H - clamp(s.cost / 0.6) * H).toFixed(1)}`);
  return (
    <svg {...box(W, H)} role="img" aria-label="The error falling while the neuron trains">
      <line x1={0} y1={H} x2={W} y2={H} stroke="var(--ink)" strokeWidth={3} />
      <polyline points={pts.join(" ")} fill="none" stroke="var(--red)" strokeWidth={5} strokeLinejoin="round" strokeLinecap="round" />
    </svg>
  );
}

const CELL = 7.5;

export function PullRequests({ p, narrow, grow }: Chart & { grow?: (i: number) => number }) {
  const year = journey.github.prYear as Record<string, { opened: number; merged: number }>;
  const per = 16;
  const colW = narrow ? 126 : 156;
  const rows = Math.ceil(year[2026].opened / per);
  const H = rows * CELL;
  const top = 60;
  const W = colW * YEARS.length;
  return (
    <svg {...box(W, H + top + 60)} role="img" aria-label={`Pull requests opened per year: ${YEARS.map((y) => `${y}, ${year[y].opened}`).join("; ")}`}>
      {YEARS.map((y, i) => {
        const n = Math.round(year[y].opened * (grow ? grow(i) : easeOut(span(p, i * 0.05, 0.5 + i * 0.05))));
        const full = Math.floor(n / per);
        const rest = n % per;
        const x = i * colW;
        const ai = y >= 2025;
        const base = top + H;
        const id = ai ? "sq-ai" : "sq";
        return (
          <g key={y}>
            {full > 0 && <rect x={x} y={base - full * CELL} width={per * CELL} height={full * CELL} fill={`url(#${id})`} />}
            {rest > 0 && <rect x={x} y={base - (full + 1) * CELL} width={rest * CELL} height={CELL} fill={`url(#${id})`} />}
            {ai && n > 0 && <path d={`M${x} ${base}V${base - (full + (rest ? 1 : 0)) * CELL}H${x + (rest || per) * CELL}V${base - full * CELL}H${x + (full ? per : rest) * CELL}V${base}`} fill="none" stroke="var(--ink)" strokeWidth={2.5} />}
            <text opacity={n ? 1 : 0} x={x} y={base - (Math.ceil(n / per) || 0) * CELL - 14} fontSize={y === 2026 ? 60 : narrow ? 38 : 30} className="print">
              {fmt(n)}
            </text>
            <text x={x} y={base + 45} fontSize={narrow ? 34 : 26} className="soft">
              {y}
            </text>
          </g>
        );
      })}
      <line x1={0} y1={top + H} x2={W} y2={top + H} stroke="var(--ink)" strokeWidth={3} />
      <defs>
        <pattern id="sq" width={CELL} height={CELL} patternUnits="userSpaceOnUse" y={(top + H) % CELL}>
          <rect width={CELL - 1.6} height={CELL - 1.6} fill="var(--ink)" />
        </pattern>
        <pattern id="sq-ai" width={CELL} height={CELL} patternUnits="userSpaceOnUse" y={(top + H) % CELL}>
          <rect width={CELL} height={CELL} fill="var(--hl)" />
          <path d={`M0 0H${CELL}M0 0V${CELL}`} stroke="var(--ink)" strokeWidth={1.1} opacity={0.62} />
        </pattern>
      </defs>
    </svg>
  );
}

export function Calendar({ p, from = 2017, to = 2026, narrow }: Chart & { from?: number; to?: number }) {
  const cal = journey.github.calendar as Record<string, number[]>;
  const active = journey.github.activeDays as Record<string, number>;
  const years = YEARS.filter((y) => y >= from && y <= to);
  const left = narrow ? 130 : 105;
  const right = narrow ? 250 : 210;
  const W = narrow ? 1100 : 26 * M;
  const step = (W - left - right) / 366;
  const f = narrow ? 1.7 : 1;
  return (
    <svg {...box(W, years.length * M)} role="img" aria-label={`GitHub contributions per day. Active days: ${years.map((y) => `${y}, ${active[y]}`).join("; ")}`}>
      {years.map((y, r) => {
        const days = cal[y];
        const shown = Math.floor(days.length * span(p, r * 0.05, 0.55 + r * 0.05));
        const ai = y >= 2025;
        return (
          <g key={y} transform={`translate(0 ${r * M})`}>
            <text x={0} y={45} fontSize={28 * f} className="print">
              {y}
            </text>
            {days.slice(0, shown).map((n, d) =>
              n ? <rect key={d} x={left + d * step} y={8} width={step * 0.82} height={44} fill={ai ? "var(--day, #cfca1f)" : "var(--ink)"} opacity={clamp(0.26 + Math.sqrt(n) / 5.2, 0.26, 1)} /> : null,
            )}
            <text x={W} y={45} textAnchor="end" fontSize={28 * f} className="typed" opacity={span(p, 0.5 + r * 0.05, 0.55 + r * 0.05)}>
              {active[y]} days
            </text>
          </g>
        );
      })}
    </svg>
  );
}

export const AGENTS = ["Cursor", "Claude Code", "Codex", "opencode", "Empryo"] as const;
const FILL: Record<(typeof AGENTS)[number], string> = { Cursor: "url(#hatch)", "Claude Code": "var(--ink)", Codex: "url(#dots)", opencode: "var(--pencil)", Empryo: "var(--hl)" };

export function PromptBars({ p, narrow }: Chart) {
  const { months, byAgent } = journey.prompts;
  const step = 78;
  const barW = 60;
  const H = 10.5 * M;
  const k = M / 100;
  const W = months.length * step - (step - barW);
  const f = narrow ? 1.8 : 1;
  const names = ["J", "F", "M", "A", "M", "J", "J", "A", "S", "O", "N", "D"];
  return (
    <svg {...box(W, H + 80 * f)} role="img" aria-label="Prompts typed per month, June 2025 to December 2026, stacked by coding agent">
      <defs>
        <pattern id="hatch" width={12} height={12} patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
          <rect width={12} height={12} fill="var(--bg-hi)" />
          <rect width={5} height={12} fill="var(--ink)" />
        </pattern>
        <pattern id="dots" width={12} height={12} patternUnits="userSpaceOnUse">
          <rect width={12} height={12} fill="var(--bg-hi)" />
          <circle cx={6} cy={6} r={3.4} fill="var(--ink)" />
        </pattern>
      </defs>
      {months.map((m, i) => {
        const grow = easeOut(span(p, i * 0.032, 0.36 + i * 0.032));
        let y = H;
        return (
          <g key={m}>
            {AGENTS.map((a) => {
              const h = byAgent[a][i] * k * grow;
              y -= h;
              return h > 0.5 ? <rect key={a} x={i * step} y={y} width={barW} height={h} fill={FILL[a]} stroke="var(--ink)" strokeWidth={2.5} /> : null;
            })}
            {(!narrow || i % 2 === 0) && (
              <text x={i * step + barW / 2} y={H + 36 * f} textAnchor="middle" fontSize={24 * f} className={m.endsWith("-01") ? "" : "soft"} fontWeight={m.endsWith("-01") ? 800 : 400}>
                {names[Number(m.slice(5)) - 1]}
              </text>
            )}
          </g>
        );
      })}
      <text x={barW / 2} y={H + 70 * f} textAnchor="middle" fontSize={22 * f} className="soft">2025</text>
      <text x={7 * step + barW / 2} y={H + 70 * f} textAnchor="middle" fontSize={22 * f} fontWeight={800}>2026</text>
      <line x1={0} y1={H} x2={W} y2={H} stroke="var(--ink)" strokeWidth={3} />
    </svg>
  );
}

export function AgentLabel({ agent, children }: { agent: (typeof AGENTS)[number]; children: React.ReactNode }) {
  const pat: Record<string, string> = {
    Cursor: "repeating-linear-gradient(45deg, var(--ink) 0 calc(var(--u)*5), var(--bg-hi) 0 calc(var(--u)*12))",
    "Claude Code": "var(--ink)",
    Codex: "radial-gradient(circle, var(--ink) 32%, var(--bg-hi) 36%) 0 0 / calc(var(--u)*12) calc(var(--u)*12)",
    opencode: "var(--pencil)",
    Empryo: "var(--hl)",
  };
  return (
    <span className="agent-label">
      <i style={{ background: pat[agent] }} />
      {children}
    </span>
  );
}

export function Clock({ p, narrow }: Chart) {
  const h = journey.prompts.hours;
  const max = Math.max(...h);
  const S = 13 * M;
  const c = S / 2;
  const r0 = 105;
  const r1 = 330;
  const f = narrow ? 1.35 : 1;
  const wedge = (i: number, r: number) => {
    const a = ((i - 0.44) / 24) * Math.PI * 2 - Math.PI / 2;
    const b = ((i + 0.44) / 24) * Math.PI * 2 - Math.PI / 2;
    const q = (t: number, R: number) => `${(c + Math.cos(t) * R).toFixed(2)} ${(c + Math.sin(t) * R).toFixed(2)}`;
    return `M${q(a, r0)} L${q(a, r)} A${r} ${r} 0 0 1 ${q(b, r)} L${q(b, r0)} A${r0} ${r0} 0 0 0 ${q(a, r0)}Z`;
  };
  return (
    <svg {...box(S, S)} role="img" aria-label={`Prompts by hour of the day. Busiest hour 22:00 with ${fmt(h[22])}`}>
      {[0.25, 0.5, 0.75, 1].map((g) => (
        <circle key={g} cx={c} cy={c} r={lerp(r0, r1, g)} fill="none" stroke="var(--rule)" strokeWidth={1.5} />
      ))}
      {h.map((n, i) => {
        const e = easeOut(span(p, i * 0.02, 0.4 + i * 0.02));
        return <path key={i} d={wedge(i, lerp(r0, r1, (n / max) * e) + 1)} fill={i === 22 ? "var(--hl)" : "var(--ink)"} stroke={i === 22 ? "var(--ink)" : "none"} strokeWidth={3} />;
      })}
      {[0, 3, 6, 9, 12, 15, 18, 21].map((i) => {
        const a = (i / 24) * Math.PI * 2 - Math.PI / 2;
        return (
          <text key={i} x={c + Math.cos(a) * 366} y={c + Math.sin(a) * 366 + 9} textAnchor="middle" fontSize={26 * f} className="typed soft">
            {String(i).padStart(2, "0")}
          </text>
        );
      })}
    </svg>
  );
}

export function Week({ p, narrow }: Chart) {
  const d = journey.prompts.week;
  const names = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];
  const max = Math.max(...d);
  const W = 11 * M;
  const left = narrow ? 210 : 180;
  return (
    <svg {...box(W, 7 * M)} role="img" aria-label={`Prompts by weekday: ${names.map((n, i) => `${n} ${d[i]}`).join(", ")}`}>
      {d.map((n, i) => {
        const w = (n / max) * (W - left - 120) * easeOut(span(p, 0.2 + i * 0.06, 0.6 + i * 0.06));
        return (
          <g key={i} transform={`translate(0 ${i * M})`}>
            <text x={0} y={45} fontSize={narrow ? 36 : 28}>{names[i]}</text>
            <rect x={left} y={15} width={w} height={36} fill={i === 6 ? "var(--hl)" : "var(--ink)"} stroke="var(--ink)" strokeWidth={i === 6 ? 3 : 0} />
            <text x={left + w + 14} y={45} fontSize={narrow ? 32 : 26} className="typed">{fmt(n)}</text>
          </g>
        );
      })}
    </svg>
  );
}

export function TokenField({ p, narrow }: Chart) {
  const total = 313;
  const cols = narrow ? 16 : 24;
  const cell = 30;
  const rows = Math.ceil(total / cols);
  const last = total - 1;
  const shown = Math.floor(total * easeOut(p / 0.85));
  return (
    <svg {...box(cols * cell, rows * cell)} role="img" aria-label="313 squares, one for each token. 305 are context read again from cache, 7 are new input, 1 is written by the model.">
      {Array.from({ length: shown }, (_, i) => {
        const x = (i % cols) * cell;
        const y = Math.floor(i / cols) * cell;
        const kind = i === last ? "out" : i >= 305 ? "new" : "cache";
        return <rect key={i} x={x + 3} y={y + 3} width={24} height={24} fill={kind === "out" ? "var(--hl)" : kind === "new" ? "var(--ink)" : "none"} stroke="var(--ink)" strokeWidth={kind === "out" ? 3 : 2} opacity={kind === "cache" ? 0.62 : 1} />;
      })}
      <text x={42} y={rows * cell - 6} fontSize={narrow ? 26 : 22} opacity={span(p, 0.85, 1)}>
        the model writing
      </text>
    </svg>
  );
}

const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
const claude = journey.tokens.claudeDays;

function missingDays(short = false) {
  const name = (m: number) => MONTHS[m - 1].slice(0, short ? 3 : undefined);
  return claude.missing.map(([a, b], i) => {
    const [, m1, d1] = a.split("-").map(Number);
    const [, m2, d2] = b.split("-").map(Number);
    if (i === 0) return `before ${d2 + 1} ${name(m2)} 2025`;
    if (a === b) return `${d1} ${MONTHS[m1 - 1]}`;
    return m1 === m2 ? `${d1} to ${d2} ${MONTHS[m1 - 1]}` : `${d1} ${name(m1)} to ${d2} ${name(m2)}`;
  });
}

const inWords = (days: string[]) => new Intl.ListFormat("en-GB").format(days);
const partly = claude.partly.reduce<number[][]>((runs, [iso]) => {
  const [, m, d] = String(iso).split("-").map(Number);
  const run = runs.at(-1);
  return run && run[0] === m && run.at(-1) === d - 1 ? [...runs.slice(0, -1), [...run, d]] : [...runs, [m, d]];
}, []);

export const MISSING = inWords(missingDays());
export const PARTLY = inWords(partly.map(([m, ...d]) => `${d.length > 1 ? `${d[0]} ${d.length > 2 ? "to" : "and"} ${d.at(-1)}` : d[0]} ${MONTHS[m - 1]}`));

export function ClaudeDays({ p, narrow }: Chart) {
  const { from, kept, lost, missing } = claude;
  const W = 26 * M;
  const H = narrow ? 360 : 75;
  const step = W / kept.length;
  const max = Math.max(...kept.map((n, i) => n + lost[i]));
  const grow = (H / max) * easeOut(p);
  const x = (iso: string) => ((Date.parse(iso) - Date.parse(from)) / 864e5) * step;
  const labels = missingDays(true);
  return (
    <svg {...box(W, H + (narrow ? 24 : 39))} role="img" aria-label={`My prompts to Claude Code per day. Its token counter has nothing for these days: ${MISSING}. It has only part of ${PARTLY}.`}>
      {kept.map((n, i) => (n + lost[i] ? <rect key={i} x={i * step} y={H - (n + lost[i]) * grow} width={step * 0.85} height={(n + lost[i]) * grow} fill={lost[i] > n ? "var(--red)" : "var(--ink)"} /> : null))}
      <line x1={0} y1={H} x2={W} y2={H} stroke="var(--ink)" strokeWidth={narrow ? 8 : 3} />
      {missing.map(([a, b], i) => (
        <g key={a} fill="var(--red)">
          <rect x={x(a)} y={H - (narrow ? 4 : 1.5)} width={Math.max(6, x(b) + step - x(a))} height={narrow ? 24 : 9} />
          {!narrow && (
            <text x={x(a)} y={H + 33} fontSize={20} style={{ fill: "inherit" }}>
              {labels[i]}
            </text>
          )}
        </g>
      ))}
    </svg>
  );
}

export function Tally({ n, p = 1, size = 45, color = "var(--ink)" }: { n: number; p?: number; size?: number; color?: string }) {
  const shown = Math.round(n * clamp(p));
  const groups = Math.ceil(n / 5);
  return (
    <span className="tally" role="img" aria-label={String(n)}>
      {Array.from({ length: groups }, (_, g) => {
        const k = clamp(shown - g * 5, 0, 5);
        return (
          <svg key={g} viewBox="0 0 45 45" style={{ width: `calc(var(--u) * ${size})`, height: `calc(var(--u) * ${size})` }} stroke={color} strokeWidth={3.6} strokeLinecap="round" fill="none">
            {[0, 1, 2, 3].map((i) => (i < k ? <path key={i} d={`M${8 + i * 8 + ((g * 7 + i * 3) % 3)} ${6 + ((g + i) % 3)} l${((g * 3 + i) % 3) - 1} 34`} /> : null))}
            {k === 5 && <path d={`M2 ${34 - (g % 3)} L40 ${11 + (g % 2)}`} />}
          </svg>
        );
      })}
    </span>
  );
}
