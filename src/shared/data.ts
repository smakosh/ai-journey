import journey from "../../data/journey.json";
import line from "../../public/ink/line.json";

export { journey, line };

export const YEARS = [2017, 2018, 2019, 2020, 2021, 2022, 2023, 2024, 2025, 2026] as const;

export const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
export const easeOut = (t: number) => 1 - (1 - clamp(t)) ** 3;
export const easeInOut = (t: number) => {
  const x = clamp(t);
  return x < 0.5 ? 4 * x ** 3 : 1 - (-2 * x + 2) ** 3 / 2;
};
export const span = (p: number, a: number, b: number) => clamp((p - a) / (b - a));
export const fmt = (n: number) => Math.round(n).toLocaleString("en-US");
