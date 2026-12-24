import { Img, staticFile } from "remotion";
import factory from "../data/factory.json";
import { AgentLabel, Calendar, Clock, CostCurve, NeuronDrawing, NeuronPlot, PromptBars, PullRequests, Tally, Week } from "../src/shared/charts";
import { clamp, easeInOut, easeOut, fmt, journey, line } from "../src/shared/data";
import { Handwriting, Line, Sentence } from "../src/shared/ink";
import { train } from "../src/shared/neuron";
import nibs from "./nib.json";
import { Blob, Put, ramp, Say, useT } from "./kit";
import { cue, end, wordEnd } from "./timing";

const PHOTO = 1.0332;
export const INK = { x: 300, y: 375, w: (line.width / 3) * PHOTO };
const PIC = { x: INK.x - nibs.origin[0] * PHOTO, y: INK.y - nibs.origin[1] * PHOTO };
const K = INK.w / line.width;
const last = line.words[17].box;
export const STOP = { x: INK.x + (last[2] - 20) * K, y: INK.y + (last[3] - 34) * K };

const SPOKEN: [number, number][] = [[0, 0], [1, 1], [2, 2], [3, 3], [4, 4], [5, 5], [6, 6], [7, 7], [8, 8], [9, 9], [10, 13], [14, 14], [15, 15], [16, 18], [19, 19], [20, 20], [21, 21], [22, 22]];
const WRITE = SPOKEN.map(([a, b], k) => ({ from: cue("line", a), to: wordEnd("line", b), t: line.words[k].t }));

export function written(t: number) {
  if (t <= WRITE[0].from) return 0;
  for (let k = 0; k < WRITE.length; k++) {
    const w = WRITE[k];
    if (t < w.from) return w.t[0];
    if (t < w.to) return w.t[0] + (w.t[1] - w.t[0]) * clamp((t - w.from) / (w.to - w.from));
  }
  return 1;
}

export function nib(t: number) {
  const p = written(t);
  const n = nibs.nib as [number, number, number][];
  let i = 0;
  while (i + 1 < n.length && n[i + 1][0] <= p) i++;
  return { x: INK.x + n[i][1] * K, y: INK.y + n[i][2] * K };
}

export function Opening() {
  const t = useT();
  const off = ramp(t, cue("line") - 0.75, 0.9, easeInOut);
  const back = cue("still") - 1.2;
  const p = written(t);
  const marks = (k: number) => clamp((t - (cue("still") + 0.15) - k * 0.105) / 0.16);
  return (
    <>
      {t < back ? (
        <>
          <Put x={INK.x} y={INK.y} w={INK.w} o={off}>
            <Line marked={() => 0} color="var(--pencil)" />
          </Put>
          {t < 24 && (
            <Put x={INK.x} y={INK.y} w={INK.w} o={off}>
              <Handwriting progress={p} color="#232c86" />
            </Put>
          )}
          {off < 1 && (
            <Put x={PIC.x} y={PIC.y} w={1568 * PHOTO} o={1 - off}>
              <Img src={staticFile("shots/notebook.webp")} style={{ width: "100%", display: "block" }} />
            </Put>
          )}
          <Put x={300} y={810}>
            <Say size={84} parts={[["Around 2017,", cue("wrote")], ["I wrote one line", cue("wrote", 2)], "br", ["in a notebook.", cue("wrote", 6)]]} style={{ opacity: 1 - ramp(t, cue("line") - 0.5, 0.4) }} />
          </Put>
        </>
      ) : (
        <>
          <Put x={INK.x} y={INK.y - 120} w={INK.w}>
            <Line marked={marks} />
          </Put>
          <Put x={300} y={615}>
            <Say size={104} parts={[["It was a wish.", cue("wish")], "br", ["Now, it’s", cue("wish", 4)], ["a job description.", cue("wish", 6)]]} />
          </Put>
          <Put x={300} y={915} o={ramp(t, end("wish") + 1.1, 0.8)}>
            <p style={{ fontSize: 34, lineHeight: "45px" }}>
              Ismail Ghallou, <b>smakosh.com</b>
            </p>
            <p className="typed" style={{ fontSize: 28, lineHeight: "45px", color: "var(--soft)" }}>smakosh.github.io/ai-journey</p>
          </Put>
        </>
      )}
    </>
  );
}

export function Stars() {
  const t = useT();
  const rows: [number, string, string, string][] = [
    [cue("stars", 5), "26 Feb 2017", "Phillip", "a bot that learned a fighting game"],
    [cue("stars", 10), "12 Mar 2017", "Flappy Bird Genetic Algorithms", "a game played by evolution"],
  ];
  return (
    <>
      <Put x={300} y={195}>
        <Say size={92} parts={[["The first two AI projects", cue("stars")], "br", ["I starred on GitHub", cue("stars", 5)], "br", ["both played games.", cue("stars", 10)]]} />
      </Put>
      {rows.map(([at, d, n, w], i) => (
        <Put key={n} x={375} y={607 + i * 165} o={ramp(t, at + 0.35, 0.4)} dy={(1 - ramp(t, at + 0.35, 0.5)) * 30}>
          <p className="typed" style={{ fontSize: 28, lineHeight: "38px", color: "var(--soft)" }}>{d}</p>
          <p style={{ font: "800 54px/60px var(--print)", letterSpacing: "-0.02em" }}>
            {n}
            <span style={{ font: "400 36px/60px var(--plain)", letterSpacing: 0, color: "var(--soft)", marginLeft: 30 }}>{w}</span>
          </p>
        </Put>
      ))}
    </>
  );
}

const steps = train(4);
export const UNKNOWN_AT = { x: 300 + (6.5 - 4) * 200 * 1.25, y: 135 + (570 - (2.8 - 1.8) * 200) * 1.25 };

export function Neuron() {
  const t = useT();
  const at = Math.floor((steps.length - 1) * ramp(t, cue("neuron", 6), end("neuron") - cue("neuron", 6) - 0.7, (v) => v));
  const solved = t > cue("neuron", 15);
  return (
    <>
      <Put x={300} y={135} w={900} o={ramp(t, cue("neuron") - 0.7, 0.6)}>
        <NeuronPlot step={steps[at]} solved={solved} narrow />
      </Put>
      <Put x={1275} y={135}>
        <Say size={54} parts={[["That summer", cue("neuron")], "br", ["I built my own.", cue("neuron", 2)]]} />
      </Put>
      <Put x={1275} y={300} w={510} o={ramp(t, cue("neuron", 6) - 0.2, 0.5)}>
        <NeuronDrawing step={steps[at]} narrow />
      </Put>
      <Put x={1275} y={660}>
        <Say size={42} parts={[["One neuron, from scratch.", cue("neuron", 6)], "br", ["Two measurements go in.", cue("neuron", 10)], "br", ["One flower comes out.", cue("neuron", 14), true]]} />
      </Put>
      <Put x={1275} y={840} w={510} o={ramp(t, cue("neuron", 6), 0.5)}>
        <CostCurve steps={steps} upTo={at} />
      </Put>
    </>
  );
}

export function Stage() {
  const t = useT();
  const z = 1.1 - 0.1 * ramp(t, cue("stage") - 0.8, 3.6);
  return (
    <>
      <Put x={300} y={75} w={1230} style={{ height: 660, overflow: "hidden", border: "12px solid var(--bg-hi)" }}>
        <Img src={staticFile("shots/talk.webp")} style={{ width: "100%", transform: `scale(${z})`, transformOrigin: "62% 40%" }} />
      </Put>
      <Put x={300} y={795}>
        <Say size={84} parts={[["Eight months later,", cue("stage")], "br", ["I explained it", cue("stage", 3)], ["on a stage.", cue("stage", 6)]]} />
      </Put>
      <Put x={36} y={102} o={ramp(t, cue("stage") + 0.2, 0.4)}>
        <p style={{ font: "800 30px/36px var(--print)" }}>3 April<br />2018</p>
      </Put>
    </>
  );
}

const AIW = [15, 16, 17];

export function App() {
  const t = useT();
  const lit = cue("app", 18);
  return (
    <>
      <Put x={300} y={135}>
        <Say size={72} parts={[["Then a hackathon idea", cue("app")], "br", ["became an app.", cue("app", 4)]]} />
      </Put>
      <Put x={300} y={405}>
        <Say size={60} parts={[["A photo goes in.", cue("app", 7)], "br", ["Hashtags come out.", cue("app", 11)]]} />
      </Put>
      <Put x={1275} y={120} w={525} o={ramp(t, cue("app") + 0.1, 0.5)} dy={(1 - ramp(t, cue("app") + 0.1, 0.8)) * 120} r={1.5}>
        <Img src={staticFile("shots/hashtags.webp")} style={{ width: "100%", display: "block", border: "10px solid var(--bg-hi)" }} />
      </Put>
      <Put x={300} y={660}>
        <Say size={60} parts={[["For the first time,", cue("app", 14)], ["the whole line was true.", lit]]} />
      </Put>
      <Put x={300} y={795} o={ramp(t, cue("app", 13), 0.6)}>
        <Sentence size={0.168} state={(k) => (k < 5 || (k === 9 || k === 10) || t > lit + k * 0.045 ? (AIW.includes(k) && t > lit + 0.8 + (k - 15) * 0.12 ? "marked" : "ink") : "pencil")} />
      </Put>
    </>
  );
}

export function Gap() {
  const t = useT();
  const off = cue("gap", 11);
  return (
    <>
      <Put x={300} y={120}>
        <Say size={78} parts={[["And then, for five years,", cue("gap")], "br", ["I did everything in that line.", cue("gap", 5)]]} />
      </Put>
      <Put x={300} y={360} w={1500}>
        <Calendar from={2020} to={2024} p={ramp(t, cue("gap") - 0.4, 4.4, (v) => v)} />
      </Put>
      <Put x={300} y={705}>
        <Say size={78} parts={[["Except the last three words.", off]]} />
      </Put>
      <Put x={300} y={840}>
        <Sentence size={0.168} state={(k) => (AIW.includes(k) ? (t > off + 0.35 + (k - 15) * 0.28 ? "pencil" : "marked") : "ink")} />
      </Put>
    </>
  );
}

export const TRIES = [cue("again", 5), cue("again", 11), cue("again", 16)];

export function Again() {
  const t = useT();
  const rows: [string, string][] = [["9 February", "A job board for AI agents"], ["11 March", "Analytics for prompts"], ["12 April", "LLM Gateway"]];
  const slam = ramp(t, cue("stuck") - 0.1, 0.55);
  return (
    <>
      <Put x={300} y={135}>
        <Say size={92} parts={[["In 2025", cue("again")], ["I tried again.", cue("again", 2)]]} />
      </Put>
      {rows.map(([d, n], i) => (
        <Put key={d} x={375} y={315 + i * 135} o={ramp(t, TRIES[i], 0.35)}>
          <p className="typed" style={{ fontSize: 26, lineHeight: "36px", color: "var(--soft)" }}>{d}</p>
          <Say size={54} parts={[[n, TRIES[i], i === 2]]} />
        </Put>
      ))}
      <Put x={300} y={780}>
        <Say size={150} parts={[["That one stuck.", cue("stuck")]]} />
      </Put>
      <Put x={1200} y={300} w={615} o={slam} dy={(1 - slam) * 160} s={1.05 - 0.05 * slam} r={-1.5}>
        <Img src={staticFile("shots/llmgateway.webp")} style={{ width: "100%", display: "block", border: "10px solid var(--bg-hi)" }} />
      </Put>
    </>
  );
}

const TYPED: [string, string, string, number, number][] = [
  ["Cursor", "5 June 2025", "Implement the business logic for the chatbot...", cue("tools", 4), 0.8],
  ["Claude Code", "22 October 2025", "In apps/playground: Something is causing an API route...", cue("tools", 6), 0.9],
  ["Codex", "19 March 2026", "Hi", cue("tools", 9), 0.2],
  ["Empryo", "7 May 2026", "Hello", cue("tools", 11), 0.35],
];

export function Tools() {
  const t = useT();
  return (
    <>
      <Put x={36} y={96} w={190}>
        <p style={{ font: "800 30px/36px var(--print)" }}>First words</p>
      </Put>
      {TYPED.map(([who, when, what, at, d], i) => {
        const n = Math.round(what.length * ramp(t, at + 0.2, d, (v) => v));
        return (
          <Put key={who} x={300} y={105 + i * 225}>
            <Say size={78} parts={[[who, at]]} />
            <p className="typed" style={{ fontSize: 38, lineHeight: "60px", color: "var(--hl)", height: 60, whiteSpace: "pre" }}>
              {what.slice(0, n)}
              <span style={{ opacity: t > at && (n < what.length || t % 0.9 < 0.5) ? 1 : 0 }}>▍</span>
            </p>
            <p className="typed" style={{ position: "absolute", left: 1140, top: 18, width: 360, textAlign: "right", fontSize: 28, lineHeight: "45px", color: "var(--soft)", opacity: ramp(t, at + 0.2, 0.4), whiteSpace: "nowrap" }}>
              {when}
            </p>
          </Put>
        );
      })}
    </>
  );
}

export function Prompts() {
  const t = useT();
  const p = ramp(t, cue("prompts") - 0.5, 3.4, (v) => v);
  const n = journey.prompts.total * easeOut(clamp(p / 0.78));
  return (
    <>
      <Put x={300} y={75}>
        <p className="say" style={{ fontSize: 190, lineHeight: "180px"}}>{fmt(n)}</p>
        <Say size={78} parts={[["prompts.", cue("prompts", 7)]]} style={{ marginTop: 15 }} />
      </Put>
      <Put x={300} y={270} w={1500}>
        <PromptBars p={p} />
      </Put>
      <Put x={300} y={405} o={ramp(t, cue("prompts") + 0.6, 0.5)}>
        <AgentLabel agent="Cursor">Cursor</AgentLabel>
        <AgentLabel agent="Claude Code">Claude Code</AgentLabel>
        <AgentLabel agent="Codex">Codex</AgentLabel>
        <AgentLabel agent="opencode">opencode, DevPass Code</AgentLabel>
        <AgentLabel agent="Empryo">Empryo</AgentLabel>
      </Put>
    </>
  );
}

export function Said() {
  const t = useT();
  const { wtf, thanks } = journey.prompts.said;
  const a = ramp(t, cue("said", 5) - 0.1, 1.25, (v) => v);
  return (
    <>
      <Put x={300} y={105}>
        <Say size={104} parts={[["I typed wtf", cue("said")], "br", [`${Math.max(1, Math.round(wtf * a))} times.`, cue("said", 5)]]} />
      </Put>
      <Put x={300} y={375} w={1440}>
        <Tally n={wtf} p={a} size={66} color="var(--red)" />
      </Put>
      <Put x={300} y={615}>
        <Say size={104} parts={[["And thanks...", cue("said", 8)], ["once.", cue("said", 10), true]]} />
      </Put>
      <Put x={300} y={780}>
        <Tally n={thanks} p={t > cue("said", 10) ? 1 : 0} size={66} />
      </Put>
    </>
  );
}

export function Hour() {
  const t = useT();
  return (
    <>
      <Put x={262} y={120} w={840}>
        <Clock p={ramp(t, cue("hour") - 0.6, 1.9, (v) => v)} narrow />
      </Put>
      <Put x={1140} y={150}>
        <Say size={66} parts={[["My busiest hour", cue("hour")], "br", ["is ten in the evening.", cue("hour", 3), true]]} />
      </Put>
      <Put x={1140} y={345}>
        <Say size={66} parts={[["My busiest day", cue("hour", 8)], "br", ["is Sunday.", cue("hour", 11), true]]} />
      </Put>
      <Put x={1140} y={540} w={660}>
        <Week p={ramp(t, cue("hour", 8) - 0.6, 1.8, (v) => v)} />
      </Put>
    </>
  );
}

export const JOB = { y: 420, x: [300, 660, 1035, 1545], at: [cue("job", 1), cue("job", 3), cue("job", 6), cue("job", 15)] };

export function Job() {
  const t = useT();
  const { y, x, at } = JOB;
  const bars = [210, 270, 150, 240, 180];
  const typedText = "/goal finish it";
  return (
    <>
      <div style={{ position: "absolute", left: x[0], top: y - 2, height: 5, width: (x[3] - x[0]) * ramp(t, at[0], at[3] - at[0] + 0.4, (v) => v), background: "var(--ink)" }} />
      <Put x={x[0]} y={225} o={ramp(t, at[0], 0.3)}>
        <p className="typed" style={{ fontSize: 32, color: "var(--hl)", whiteSpace: "pre" }}>{typedText.slice(0, Math.round(typedText.length * ramp(t, at[0] + 0.1, 0.6, (v) => v)))}</p>
      </Put>
      {[1, 2].map((c) => (
        <Put key={c} x={x[c]} y={150}>
          {bars.map((w, i) => {
            const e = ramp(t, at[c] + 0.15 + i * 0.13, 0.3);
            const bad = c === 2 && i === 2;
            const fixed = bad && t > cue("job", 13);
            return <div key={i} style={{ width: w * e, height: 18, marginBottom: 21, marginLeft: i % 2 ? 36 : 0, background: bad && !fixed ? "var(--red)" : c === 1 ? "var(--ink)" : fixed ? "var(--hl)" : "var(--ink)", opacity: c === 2 && !bad ? 0.55 : 1 }} />;
          })}
        </Put>
      ))}
      <Put x={x[3]} y={165} o={ramp(t, at[3], 0.3)}>
        <svg width={210} height={180} viewBox="0 0 210 180" fill="none" stroke="var(--hl)" strokeWidth={14} strokeLinecap="round" strokeLinejoin="round">
          <path d="M18 98 78 156 192 24" pathLength={1} strokeDasharray={1} strokeDashoffset={1 - ramp(t, cue("job", 17), 0.45)} />
        </svg>
      </Put>
      {(
        [
          [[["Today,", cue("job")], "br", ["I ask.", at[0]]], 0],
          [[["One agent", at[1]], "br", ["builds.", cue("job", 5)]], 1],
          [[["Another one,", at[2]], "br", ["that never saw", cue("job", 8)], "br", ["the work,", cue("job", 11)], "br", ["reviews it.", cue("job", 13), true]], 2],
          [[["And", at[3]], "br", ["I decide.", cue("job", 16)]], 3],
        ] as [React.ComponentProps<typeof Say>["parts"], number][]
      ).map(([parts, i]) => (
        <Put key={i} x={x[i]} y={495}>
          <Say size={57} parts={parts} />
        </Put>
      ))}
    </>
  );
}

export function Factory() {
  const t = useT();
  const hours = factory as number[];
  const a = cue("factory", 4);
  const now = 42.1 * ramp(t, a, cue("factory", 11) - a + 0.9, easeInOut);
  const W = 1470;
  const merged = hours.filter((h) => h <= now).length;
  return (
    <>
      <Put x={300} y={105}>
        <Say size={92} parts={[["Once, I let them run", cue("factory")], "br", ["for forty-two hours.", cue("factory", 5)]]} />
      </Put>
      <Put x={300} y={465} w={W}>
        <div style={{ position: "relative", height: 210 }}>
          <div style={{ position: "absolute", left: 0, top: 150, height: 5, width: (W * now) / 42.1, background: "var(--ink)" }} />
          {hours.map((h, i) => {
            const near = hours.slice(0, i).filter((o) => h - o < 1.35).length;
            const e = clamp((now - h) / 1.1);
            return <div key={h} style={{ position: "absolute", left: (W * h) / 42.1 - 21, top: 99 - near * 48, width: 42, height: 42, background: "var(--hl)", transform: `scale(${e > 0 ? 1 + 0.7 * (1 - easeOut(e)) : 0})`, opacity: e > 0 ? 1 : 0 }} />;
          })}
          <p className="typed" style={{ position: "absolute", left: (W * now) / 42.1 - 60, top: 168, width: 120, textAlign: "center", fontSize: 30, color: "var(--soft)" }}>{now.toFixed(0)} h</p>
        </div>
      </Put>
      <Put x={300} y={765}>
        <Say size={92} parts={[["They merged", cue("factory", 9)], [`${Math.max(1, merged)} pull requests.`, cue("factory", 11), true]]} />
      </Put>
    </>
  );
}

export function Personas() {
  const t = useT();
  const found = cue("personas", 9);
  return (
    <>
      <Put x={300} y={105}>
        <Say size={92} parts={[["Fifty AI personas", cue("personas")], "br", ["used my product,", cue("personas", 3)]]} />
      </Put>
      {Array.from({ length: 50 }, (_, i) => {
        const e = ramp(t, cue("personas") + (i % 10) * 0.03 + Math.floor(i / 10) * 0.06, 0.7);
        const gx = 330 + (i % 10) * 156;
        const gy = 405 + Math.floor(i / 10) * 75;
        const w = 1 - ramp(t, found - 0.5, 0.5);
        const x = gx + Math.sin(t * (1.1 + (i % 7) * 0.17) + i * 2.1) * 48 * w;
        const y = gy + Math.cos(t * (0.9 + (i % 5) * 0.23) + i * 1.3) * 27 * w + (1 - e) * 420;
        const it = i === 37;
        const hit = it ? ramp(t, found, 0.35) : 0;
        return <Blob key={i} x={x} y={y} r={13 + hit * 14} color={it && t > found ? "var(--red)" : "var(--hl)"} />;
      })}
      <Put x={300} y={765}>
        <Say size={92} parts={[["and found a bug", cue("personas", 6)], "br", ["I had never seen.", cue("personas", 10)]]} />
      </Put>
    </>
  );
}

export function Wrong() {
  const t = useT();
  const fill = ramp(t, cue("wrong", 8), cue("wrong", 15) - cue("wrong", 8), (v) => v);
  const strike = ramp(t, cue("wrong", 22), 0.7, easeInOut);
  const n = 484833 * easeInOut(fill);
  const gone = t > cue("wrong", 25);
  return (
    <>
      <Put x={300} y={90}>
        <Say size={92} parts={[["They also get things wrong.", cue("wrong")], "br", ["So do I.", cue("wrong", 5)]]} style={{ color: "var(--red)" }} />
      </Put>
      <Put x={300} y={345} w={1500} o={gone ? 1 - 0.72 * ramp(t, cue("wrong", 25), 0.5) : 1}>
        <svg viewBox="0 0 1500 390" width={1500} height={390} style={{ display: "block" }}>
          <defs>
            <pattern id="flights" width={15} height={15} patternUnits="userSpaceOnUse">
              <path d="M2.500 10 7.500 3l5 7" fill="none" stroke="var(--ink)" strokeWidth={2.2} strokeLinecap="round" />
            </pattern>
          </defs>
          {Array.from({ length: 26 }, (_, r) => {
            const w = clamp(easeInOut(fill) * 26 - r) * 1500;
            return w > 0 ? <rect key={r} x={0} y={r * 15} width={Math.floor(w / 15) * 15} height={15} fill="url(#flights)" /> : null;
          })}
        </svg>
      </Put>
      <svg viewBox="0 0 1920 1080" style={{ position: "absolute", inset: 0 }}>
        <path d="M285 640 C 620 560, 980 660, 1815 420" fill="none" stroke="var(--red)" strokeWidth={12} strokeLinecap="round" pathLength={1} strokeDasharray={1} strokeDashoffset={1 - strike} opacity={strike > 0 ? 1 : 0} />
      </svg>
      <Put x={300} y={780} o={ramp(t, cue("wrong", 8), 0.3)}>
        <p className="say" style={{ fontSize: 84, lineHeight: "90px"}}>{fmt(n)} flights</p>
        <p style={{ fontSize: 36, lineHeight: "45px", marginTop: 9, color: "var(--soft)" }}>
          recorded by EUROCONTROL,
          <br />
          used to predict an airline’s earnings
        </p>
      </Put>
      <Put x={1215} y={780}>
        <Say size={60} parts={[["Without them:", cue("wrong", 22)], "br", ["the same answer.", cue("wrong", 26), true]]} />
      </Put>
    </>
  );
}

const YEARS_AT = (t: number, i: number) => {
  if (i < 8) return easeOut(clamp((t - (cue("best") - 0.5) - i * 0.17) / 0.7));
  if (i === 8) return easeOut(clamp((t - (cue("now") - 0.45)) / 0.5));
  return easeInOut(clamp((t - cue("now", 2)) / 2.05));
};

export function Tower() {
  const t = useT();
  return (
    <>
      <Put x={300} y={105}>
        <Say size={78} parts={[["My best year by hand", cue("best")], "br", ["was 113 pull requests.", cue("best", 5)]]} />
      </Put>
      <Put x={300} y={330}>
        <Say size={78} parts={[["This year:", cue("now")]]} />
      </Put>
      <Put x={300} y={435} o={ramp(t, cue("now", 2) - 0.1, 0.2)}>
        <p className="say" style={{ fontSize: 210, lineHeight: "210px" }}>{fmt(1220 * YEARS_AT(t, 9))}</p>
      </Put>
      <Put x={300} y={225} w={1500}>
        <PullRequests p={1} grow={(i) => YEARS_AT(t, i)} />
      </Put>
    </>
  );
}

export function Days() {
  const t = useT();
  const g = journey.github;
  const cal = g.calendar as Record<string, number[]>;
  return (
    <>
      <Put x={300} y={135}>
        <Say size={92} parts={[["On about as many days", cue("days")], "br", ["as in 2018.", cue("days", 5)]]} />
      </Put>
      {[2018, 2026].map((y, r) => {
        const p = ramp(t, cue("days") - 0.7 + r * 0.35, 2.0, (v) => v);
        const days = cal[y];
        const active = days.slice(0, Math.floor(366 * p)).filter(Boolean).length;
        return (
          <Put key={y} x={300} y={450 + r * 240} w={1500}>
            <svg viewBox="0 0 1500 105" width={1500} height={105} style={{ display: "block" }}>
              {days.map((n, d) => (n && d < 366 * p ? <rect key={d} x={d * 4.1} y={0} width={3.4} height={105} fill={r ? "#cfca1f" : "var(--ink)"} opacity={clamp(0.28 + Math.sqrt(n) / 5.2, 0.28, 1)} /> : null))}
            </svg>
            <p style={{ font: "800 54px/75px var(--print)", display: "flex", justifyContent: "space-between" }}>
              <span>{y}</span>
              <span>{active} days</span>
            </p>
          </Put>
        );
      })}
    </>
  );
}
