import { Audio } from "@remotion/media";
import { AbsoluteFill, Img, staticFile } from "remotion";
import { clamp, easeInOut, easeOut } from "../src/shared/data";
import { Sketch } from "../src/shared/icons";
import { Merges } from "../src/shared/oss";
import { Blob, camera, follow, type Hop, Put, quint, ramp, Region, Say, Sheet, type Shot, useT } from "./kit";
import { Again, App, Days, Factory, Gap, Hour, Job, JOB, nib, Neuron, Opening, Personas, Please, Prompts, Stage, Stars, STOP, Tools, Tower, TRIES, UNKNOWN_AT, Wrong } from "./scenes";
import { BEAT, cue, DURATION, end } from "./timing";

const C = (cx: number, cy: number) => ({ x: cx * 1920 + 960, y: cy * 1080 + 540 });
const back = cue("still") - 1.2;

export const PAPER: Shot[] = [
  { at: -1, d: 0.1, ...C(0, 0), s: 1 },
  { at: cue("stars") - 1.5, d: 1.3, ...C(0, 1), s: 1 },
  { at: cue("neuron") - 1.25, d: 1.2, ...C(1, 1), s: 1 },
  { at: cue("stage") - 1.2, d: 1.15, ...C(2, 1), s: 1 },
  { at: cue("app") - 1.15, d: 1.1, ...C(2, 2), s: 1 },
  { at: cue("gap") - 1.45, d: 1.3, ...C(1, 2), s: 1 },
  { at: cue("again") - 1.4, d: 1.25, ...C(0, 2), s: 1 },
  { at: cue("tools") + 1, d: 0.2, ...C(0, 3), s: 1 },
  { at: cue("best") - 1.35, d: 1.2, ...C(1, 3), s: 1 },
  { at: cue("days") - 1.35, d: 1.2, ...C(2, 3), s: 1 },
  { at: cue("made") + 1, d: 0.1, ...C(0, 0), s: 1 },
];

export const CARBON: Shot[] = [
  { at: -1, d: 0.1, ...C(0, 0), s: 1 },
  { at: cue("prompts") - 1.0, d: 0.95, ...C(1, 0), s: 1 },
  { at: cue("please") - 1.45, d: 1.2, ...C(2, 0), s: 1 },
  { at: cue("hour") - 1.2, d: 1.1, ...C(2, 1), s: 1 },
  { at: cue("job") - 1.25, d: 1.15, ...C(1, 1), s: 1 },
  { at: cue("factory") - 1.2, d: 1.1, ...C(0, 1), s: 1 },
  { at: cue("personas") - 1.05, d: 1.0, ...C(0, 2), s: 1 },
];

export const SHEET_IN = cue("tools") - 1.45;
export const SHEET_OUT = cue("wrong") - 1.25;
export const MONTAGE = cue("made") - 0.32;

const at = (cx: number, cy: number, x: number, y: number) => ({ x: cx * 1920 + x, y: cy * 1080 + y });
const unknown = at(1, 1, UNKNOWN_AT.x, UNKNOWN_AT.y);

export const HOPS: Hop[] = [
  { at: cue("line"), d: 0.01, ...STOP, r: 8 },
  { at: cue("stars") - 1.45, d: 1.35, ...at(0, 1, 330, 675), r: 17, hop: -60 },
  { at: cue("stars", 10) - 0.05, d: 0.5, ...at(0, 1, 330, 840), r: 17, hop: 70 },
  { at: cue("neuron") - 1.2, d: 1.3, ...unknown, r: 26, hop: 210 },
  { at: cue("stage") - 1.15, d: 1.25, ...at(2, 1, 240, 210), r: 17, hop: 260 },
  { at: cue("app") - 1.1, d: 1.1, ...at(2, 2, 240, 210), r: 17 },
  { at: cue("gap") - 1.4, d: 1.4, ...at(1, 2, 390, 662), r: 14, hop: 120 },
  { at: cue("gap") - 0.05, d: 4.1, ...at(1, 2, 1600, 662), r: 14 },
  { at: cue("again") - 1.35, d: 1.3, ...at(0, 2, 330, 384), r: 17, hop: 180 },
  { at: TRIES[1] - 0.25, d: 0.45, ...at(0, 2, 330, 519), r: 17, hop: 60 },
  { at: TRIES[2] - 0.05, d: 0.45, ...at(0, 2, 330, 654), r: 17, hop: 60 },
  { at: SHEET_OUT, d: 0.1, ...at(0, 3, 240, 180), r: 17 },
  { at: cue("best") - 1.3, d: 1.25, ...at(1, 3, 240, 180), r: 17 },
  { at: cue("days") - 1.3, d: 1.25, ...at(2, 3, 240, 180), r: 17 },
  { at: back - 0.4, d: 0.1, x: STOP.x + 240, y: -420, r: 26 },
  { at: end("wish") - 0.25, d: 0.8, x: STOP.x + 4, y: STOP.y - 120, r: 11, hop: 0.001 },
];

const HOPS_CARBON: Hop[] = [
  { at: -1, d: 0.1, ...at(0, 0, 240, 147), r: 17 },
  { at: cue("tools", 6) - 0.2, d: 0.4, ...at(0, 0, 240, 372), r: 17 },
  { at: cue("tools", 9) - 0.2, d: 0.4, ...at(0, 0, 240, 597), r: 17 },
  { at: cue("tools", 11) - 0.2, d: 0.4, ...at(0, 0, 240, 822), r: 17 },
  { at: cue("prompts") - 0.95, d: 1.0, ...at(1, 0, 240, 165), r: 17, hop: 90 },
  { at: cue("please") - 1.4, d: 1.25, ...at(2, 0, 240, 165), r: 17, hop: 90 },
  { at: cue("hour") - 1.15, d: 1.1, ...at(2, 1, 682, 540), r: 34 },
  { at: cue("job") - 1.2, d: 1.2, ...at(1, 1, JOB.x[0], JOB.y), r: 24, hop: 90 },
  { at: JOB.at[1] - 0.25, d: 0.5, ...at(1, 1, JOB.x[1], JOB.y), r: 24 },
  { at: JOB.at[2] - 0.25, d: 0.5, ...at(1, 1, JOB.x[2], JOB.y), r: 24 },
  { at: JOB.at[3] - 0.25, d: 0.5, ...at(1, 1, JOB.x[3], JOB.y), r: 24 },
  { at: cue("factory") - 1.15, d: 1.15, ...at(0, 1, 240, 165), r: 17, hop: 120 },
  { at: cue("personas") - 1.0, d: 1.0, ...at(0, 2, 240, 165), r: 17 },
];

const see = (t: number, a: number, b: number) => t > a && t < b;

function World() {
  const t = useT();
  const cam = camera(PAPER, t);
  const writing = t < cue("stars") - 1.45;
  const pen = nib(t);
  const d = writing ? { ...pen, r: 8, squash: 0 } : follow(HOPS, t);
  const lean = ramp(t, cue("line") - 0.9, 1.6, easeInOut) * (1 - ramp(t, end("line") + 0.2, 1.2, easeInOut));
  const zoom = writing ? { x: 960 + lean * (40 + (pen.x - 960) * 0.12), y: 540 - lean * 10, s: cam.s * (1.03 - 0.03 * ramp(t, 0, 5)) * (1 + 0.14 * lean) } : cam;
  return (
    <Sheet cam={zoom} tone="paper">
      {(t < cue("neuron") || t > back - 0.5) && <Region x={0} y={0}><Opening /></Region>}
      {see(t, cue("stars") - 1.6, cue("neuron") + 0.2) && <Region x={0} y={1080}><Stars /></Region>}
      {see(t, cue("neuron") - 1.4, cue("stage") + 0.1) && <Region x={1920} y={1080}><Neuron /></Region>}
      {see(t, cue("stage") - 1.4, cue("app") + 0.1) && <Region x={3840} y={1080}><Stage /></Region>}
      {see(t, cue("app") - 1.4, cue("gap")) && <Region x={3840} y={2160}><App /></Region>}
      {see(t, cue("gap") - 1.6, cue("again")) && <Region x={1920} y={2160}><Gap /></Region>}
      {see(t, cue("again") - 1.6, cue("tools")) && <Region x={0} y={2160}><Again /></Region>}
      {see(t, SHEET_OUT - 0.1, cue("best")) && <Region x={0} y={3240}><Wrong /></Region>}
      {see(t, cue("best") - 1.5, cue("days")) && <Region x={1920} y={3240}><Tower /></Region>}
      {see(t, cue("days") - 1.5, cue("made") + 0.2) && <Region x={3840} y={3240}><Days /></Region>}
      {(t < cue("line") - 0.4 || (t >= cue("line") - 0.4 && t < cue("again") + 14) || t > SHEET_OUT) && t > cue("line") - 0.35 && !(t > MONTAGE && t < end("wish") - 0.3) && !see(t, cue("neuron") + 0.12, cue("stage") - 1.1) && <Blob x={d.x} y={d.y} r={d.r} squash={d.squash} />}
    </Sheet>
  );
}

function Night() {
  const t = useT();
  const cam = camera(CARBON, t);
  const d = follow(HOPS_CARBON, t);
  return (
    <Sheet cam={cam} tone="carbon">
      {t < cue("prompts") && <Region x={0} y={0}><Tools /></Region>}
      {see(t, cue("prompts") - 1.2, cue("please")) && <Region x={1920} y={0}><Prompts /></Region>}
      {see(t, cue("please") - 1.6, cue("hour") + 0.1) && <Region x={3840} y={0}><Please /></Region>}
      {see(t, cue("hour") - 1.4, cue("job") + 0.1) && <Region x={3840} y={1080}><Hour /></Region>}
      {see(t, cue("job") - 1.4, cue("factory") + 0.1) && <Region x={1920} y={1080}><Job /></Region>}
      {see(t, cue("factory") - 1.4, cue("personas") + 0.1) && <Region x={0} y={1080}><Factory /></Region>}
      {t > cue("personas") - 1.2 && <Region x={0} y={2160}><Personas /></Region>}
      <Blob x={d.x} y={d.y} r={d.r} squash={d.squash} color="var(--hl)" />
    </Sheet>
  );
}

type Cut = { beats: number; shot?: string; name?: string; what?: string; icon?: string; oss?: boolean; tone?: "paper" | "carbon" };
export const CUTS: Cut[] = [
  { beats: 1, shot: "llmgateway", name: "LLM Gateway" },
  { beats: 1, shot: "devpass", name: "DevPass" },
  { beats: 1, shot: "lounge", name: "Lounge" },
  { beats: 1, shot: "zeus", name: "ZeusQA" },
  { beats: 2, icon: "tv", name: "A home screen for my TV", tone: "carbon" },
  { beats: 1, icon: "noise", name: "The neighbour’s bass, measured", tone: "carbon" },
  { beats: 1, icon: "light", name: "The lights at home", tone: "carbon" },
  { beats: 1, icon: "speaker", name: "An Echo that is just a speaker", tone: "carbon" },
  { beats: 1, shot: "roomkit", name: "Roomkit" },
  { beats: 1, shot: "clanker", name: "Clanker Support" },
  { beats: 1, shot: "waypoint", name: "Waypoint" },
  { beats: 1, shot: "starlink", name: "Starlink Prices" },
  { beats: 3, oss: true, name: "126 merges into other people’s projects" },
];
export const CUT_AT = CUTS.reduce<number[]>((a, c) => [...a, a[a.length - 1] + c.beats * BEAT], [MONTAGE]);

function Montage() {
  const t = useT();
  const i = Math.max(0, CUT_AT.findIndex((_, k) => t < (CUT_AT[k + 1] ?? 1e9)));
  const c = CUTS[Math.min(i, CUTS.length - 1)];
  const s = CUT_AT[i];
  const e = quint(clamp((t - s) / 0.34) * 0.5 + 0.5);
  const dir = i % 4;
  const off = (1 - e) * 2;
  const from = [
    [260, 0],
    [0, 220],
    [-260, 0],
    [0, -220],
  ][dir];
  const cam = { x: 960 + (i % 3) * 1920, y: 540 + i * 1080, s: 1 };
  const rest = (t - s) * 0.03;
  return (
    <Sheet cam={cam} tone={c.tone ?? "paper"}>
      <div style={{ position: "absolute", left: cam.x - 960, top: cam.y - 540, width: 1920, height: 1080 }}>
        {c.shot && (
          <Put x={330} y={90} w={1260} dx={from[0] * off} dy={from[1] * off} s={1 + rest} r={[-1.4, 1, 1.6, -0.8][dir]}>
            <Img src={staticFile(`shots/${c.shot}.webp`)} style={{ width: "100%", height: 760, objectFit: "cover", objectPosition: "top", display: "block", border: "14px solid var(--bg-hi)" }} />
          </Put>
        )}
        {c.icon && (
          <Put x={510} y={120} w={900} dx={from[0] * off} dy={from[1] * off} s={1 + rest}>
            <div className="big-sketch">
              <Sketch name={c.icon} />
            </div>
          </Put>
        )}
        {c.oss && (
          <Put x={300} y={150} w={1500}>
            <Merges p={clamp((t - s) / 1.3)} />
          </Put>
        )}
        <Put x={300} y={890}>
          <Say size={c.oss ? 72 : 84} parts={[[c.name!, s - 0.12]]} />
        </Put>
      </div>
    </Sheet>
  );
}

export function Film() {
  const t = useT();
  const down = easeInOut(clamp((t - SHEET_IN) / 0.75));
  const up = easeInOut(clamp((t - SHEET_OUT) / 0.75));
  const night = t > SHEET_IN && t < SHEET_OUT + 0.8;
  const montage = t >= MONTAGE && t < back;
  const fade = 1 - easeOut(clamp((t - (DURATION - 0.7)) / 0.65));
  return (
    <AbsoluteFill className="film" style={{ background: "#ece7f3" }}>
      {!montage && !(t > SHEET_IN + 0.8 && t < SHEET_OUT) && <World />}
      {night && (
        <AbsoluteFill style={{ transform: `translateY(${(-(1 - down) - up) * 100}%)`, boxShadow: "0 24px 60px rgb(20 22 60 / 0.45)" }}>
          <Night />
        </AbsoluteFill>
      )}
      {montage && <Montage />}
      <AbsoluteFill style={{ background: "#ece7f3", opacity: 1 - fade }} />
      <Audio src={staticFile("film/mix.wav")} />
    </AbsoluteFill>
  );
}
