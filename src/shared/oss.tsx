import merges from "../../data/oss.json";
import { easeOut, span } from "./data";

const LABELS: Record<string, [string, number, "start" | "middle" | "end"]> = {
  "gatsbyjs/gatsby": ["Gatsby", 90, "start"],
  "testing-library/native-testing-library": ["Testing Library", 150, "middle"],
  "vercel/next.js": ["Next.js", 105, "end"],
  "dopedao/dope-monorepo": ["Dope DAO", 420, "middle"],
  "formspree/formspree-js": ["Formspree", 135, "start"],
  "astraly-labs/Pragma": ["Pragma", 165, "end"],
  "anomalyco/models.dev": ["models.dev", 192, "end"],
  "fuma-nama/fumadocs": ["Fumadocs", 327, "end"],
  "TanStack/ai": ["TanStack AI", 282, "end"],
  "anomalyco/opencode": ["opencode", 237, "end"],
};
const PITCH = 12.5;

export function Merges({ p, narrow }: { p: number; narrow?: boolean }) {
  const W = narrow ? 1100 : 1560;
  const H = 480;
  const from = 2018;
  const quarters = 9 * 4;
  const step = W / quarters;
  const stack: Record<number, number> = {};
  const seen = new Set<string>();
  const f = narrow ? 1.7 : 1;
  const dots = (merges as [string, string][]).map(([at, repo], i) => {
    const y = Number(at.slice(0, 4));
    const q = (y - from) * 4 + Math.floor((Number(at.slice(5, 7)) - 1) / 3);
    stack[q] = (stack[q] ?? 0) + 1;
    const first = LABELS[repo] && !seen.has(repo) ? LABELS[repo] : null;
    if (first) seen.add(repo);
    return { q, n: stack[q], ai: y >= 2025, first, i };
  });
  const labels = dots.filter((d) => d.first);
  return (
    <svg viewBox={`0 0 ${W} ${H + 50 * f}`} style={{ display: "block", width: "100%", height: "auto", overflow: "visible" }} role="img" aria-label="126 merged pull requests in 44 public projects owned by other people, by quarter, 2018 to 2026">
      {dots.map((d) => {
        const e = easeOut(span(p, (d.i / dots.length) * 0.75, (d.i / dots.length) * 0.75 + 0.2));
        return <circle key={d.i} cx={d.q * step + step / 2} cy={H - 9 - (d.n - 1) * PITCH} r={5.4 * e} fill={d.ai ? "var(--hl)" : "var(--ink)"} stroke="var(--ink)" strokeWidth={d.ai ? 1.8 : 0} />;
      })}
      {!narrow &&
        labels.map((d, k) => {
          const tallest = stack[d.q];
          const x = d.q * step + step / 2;
          const tip = H - 9 - (tallest - 1) * PITCH;
          const [name, up, anchor] = d.first!;
          const y = H - up;
          const dx = anchor === "end" ? 8 : anchor === "start" ? -8 : 0;
          return (
            <g key={d.i} opacity={span(p, 0.7 + k * 0.02, 0.8 + k * 0.02)}>
              <line x1={x} y1={y + 8} x2={x} y2={tip - 10} stroke="var(--ink)" strokeWidth={1.5} />
              <text x={x + dx} y={y} textAnchor={anchor} fontSize={24} fontWeight={600}>
                {name}
              </text>
            </g>
          );
        })}
      <line x1={0} y1={H} x2={W} y2={H} stroke="var(--ink)" strokeWidth={3} />
      {Array.from({ length: 9 }, (_, i) => (
        <text key={i} x={i * 4 * step + 4} y={H + 36 * f} fontSize={24 * f} className="soft">
          {narrow && i % 2 ? "" : from + i}
        </text>
      ))}
    </svg>
  );
}
