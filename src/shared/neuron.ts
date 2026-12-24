import flowers from "../../data/flowers.json";

export const FLOWERS = flowers as [number, number, number][];
export const UNKNOWN = [6.5, 2.8] as const;

const sigmoid = (z: number) => 1 / (1 + Math.exp(-z));

export type Step = { n: number; w1: number; w2: number; b: number; cost: number; right: number };

function random(seed: number) {
  let s = seed;
  return () => {
    s = (s + 0x6d2b79f5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function measure(n: number, w1: number, w2: number, b: number): Step {
  let cost = 0;
  let right = 0;
  for (const [x1, x2, y] of FLOWERS) {
    const p = sigmoid(x1 * w1 + x2 * w2 + b);
    cost += (p - y) ** 2;
    if (p > 0.5 === (y === 1)) right++;
  }
  return { n, w1, w2, b, cost: cost / FLOWERS.length, right };
}

export function train(seed = 7, rate = 0.2, total = 20000, frames = 160): Step[] {
  const r = random(seed);
  let w1 = r() * 2 - 1;
  let w2 = r() * 2 - 1;
  let b = r() * 2 - 1;
  const steps = [measure(0, w1, w2, b)];
  let next = 1;
  for (let n = 1; n <= total; n++) {
    const [x1, x2, y] = FLOWERS[Math.floor(r() * FLOWERS.length)];
    const p = sigmoid(x1 * w1 + x2 * w2 + b);
    const slope = 2 * (p - y) * p * (1 - p);
    w1 -= rate * slope * x1;
    w2 -= rate * slope * x2;
    b -= rate * slope;
    if (n >= total ** (next / frames)) {
      steps.push(measure(n, w1, w2, b));
      while (n >= total ** (next / frames)) next++;
    }
  }
  return steps;
}

export const guess = (s: Step, x1: number, x2: number) => sigmoid(x1 * s.w1 + x2 * s.w2 + s.b);
