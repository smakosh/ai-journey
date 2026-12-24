import type { ReactNode } from "react";

const draw: Record<string, ReactNode> = {
  tv: (
    <>
      <path d="M12 14h126v78H12zM52 106h46M75 92v14" />
      {[0, 1, 2, 3, 4, 5].map((i) => (
        <path key={i} d={`M${21 + i * 18.5} 66h14v14h-14z`} fill={i === 1 ? "var(--hl)" : "none"} />
      ))}
    </>
  ),
  noise: (
    <>
      <path d="M92 8v100" strokeWidth={8} />
      <path d="M8 58h8l7-34 12 70 12-82 12 88 12-64 9 22" />
      <path d="M106 58h8l5-9 7 18 7-14 5 5h6" stroke="var(--red)" />
    </>
  ),
  light: (
    <>
      <path d="M75 10c-22 0-36 16-36 34 0 15 10 21 14 34h44c4-13 14-19 14-34 0-18-14-34-36-34z" fill="var(--hl)" />
      <path d="M58 90h34M62 102h26M14 44h10M126 44h10M27 14l7 7M123 14l-7 7" />
    </>
  ),
  speaker: (
    <>
      <path d="M46 20c0-7 58-7 58 0v76c0 7-58 7-58 0z" />
      <path d="M46 20c0 7 58 7 58 0" />
      <path d="M46 34c0 7 58 7 58 0" stroke="var(--hl)" strokeWidth={8} />
      <path d="M118 40c9 10 9 28 0 38M32 40c-9 10-9 28 0 38" />
    </>
  ),
  compass: (
    <>
      <circle cx="75" cy="58" r="48" />
      <path d="M96 36 82 66 54 80l14-30z" fill="var(--hl)" />
      <path d="M75 10v9M75 97v9M27 58h9M114 58h9" />
    </>
  ),
  tag: (
    <>
      <path d="M14 34h84l36 25-36 25H14z" />
      <circle cx="106" cy="59" r="6" />
      <path d="M28 52h48" stroke="var(--red)" />
      <path d="M28 68h58" strokeWidth={8} stroke="var(--hl)" />
    </>
  ),
  dish: (
    <>
      <path d="M30 30c0 40 28 64 66 62z" fill="var(--hl)" />
      <path d="M63 61 96 28M70 92l-10 18h50L92 92" />
      <path d="M104 14c10 3 17 10 20 20M110 4c13 4 23 14 27 27" />
    </>
  ),
  pencil: (
    <>
      <path d="M22 96 30 70 94 14l18 18L48 88z" />
      <path d="M30 70l18 18M84 23l18 18" />
      <path d="M62 104c20-10 34 10 54-4 6-4 10-4 16-2" stroke="var(--hl)" strokeWidth={9} />
      <path d="M62 104c20-10 34 10 54-4 6-4 10-4 16-2" />
    </>
  ),
};

export function Sketch({ name }: { name: keyof typeof draw }) {
  return (
    <svg viewBox="0 0 150 116" className="sketch" fill="none" stroke="var(--ink)" strokeWidth={4.5} strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      {draw[name]}
    </svg>
  );
}
