import timeline from "./timeline.json";

export const FPS = 60;
export const DURATION = timeline.duration;
export const BEAT = 60 / timeline.bpm;

type Id = keyof typeof timeline.lines;
const lines = timeline.lines as unknown as Record<Id, { start: number; end: number; words: [string, number | null, number | null][] }>;

export function cue(id: Id, word?: number): number {
  const l = lines[id];
  if (word === undefined) return l.start;
  for (let i = word; i < l.words.length; i++) {
    const at = l.words[i][1];
    if (at !== null) return at;
  }
  return l.end;
}

export const end = (id: Id) => lines[id].end;
export const wordEnd = (id: Id, word: number) => lines[id].words[word][2] ?? lines[id].end;
