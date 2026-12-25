import { NO_SKILLS, type Skills } from './hero';
import type { Lost } from './lost';
import { T, type BossKind, type Room, type Skill } from './room';

export const TADS = {
  muck: { name: 'Muck', text: 'Groschen kullern von weit her zu dir.' },
  flitz: { name: 'Flitz', text: 'Du läufst und schwimmst schneller.' },
  schlacks: { name: 'Schlacks', text: 'Deine Zunge reicht viel weiter.' },
  echo: { name: 'Echo', text: 'Der Quak lädt schneller und trifft doppelt.' },
  polli: { name: 'Polli', text: 'Zwei Herzen mehr, solange Polli mitschwimmt.' },
  schnueffel: { name: 'Schnüffel', text: 'Zeigt auf der Karte, wo noch etwas versteckt ist.' },
  kuller: { name: 'Kuller', text: 'Jeder Seufzer lässt mehr Groschen fallen.' },
  zack: { name: 'Zack', text: 'Die Zunge schnalzt viel schneller.' },
  nimmersatt: { name: 'Nimmersatt', text: 'Drei Funken reichen für ein neues Herz.' },
  igel: { name: 'Igel', text: 'Wer dich anstupst, tut sich selbst weh.' },
} as const;
export type Tad = keyof typeof TADS;

export interface State {
  /** Where Ulla is, so that a closed tab goes on right there. */
  here: { room: string; x: number; y: number } | null;
  /** The last lily she rested on. */
  lily: { room: string; n: number };
  hp: number; hearts: number; coins: number; funken: number; pepper: number;
  skills: Skill[]; items: string[]; quests: string[]; bosses: BossKind[];
  /** Broken walls per room, as tile numbers. */
  broken: Record<string, number[]>;
  seen: number[]; buckets: string[];
  tads: Tad[]; wear: Tad[]; slots: number;
  /** How far the talk with somebody has come. */
  talk: Record<string, number>;
  bought: string[]; gifts: number;
  time: number; falls: number; licked: number; mirror: boolean; done: boolean;
  /** Lost things she has looked at. */
  lost: Lost[];
  /** All bosses in a row: best time in seconds, and how many she got in her best try. */
  dream: { best: number; far: number };
}
export const FRESH: State = {
  here: null, lily: { room: 'g3', n: 0 }, hp: 4, hearts: 4, coins: 0, funken: 0, pepper: 0, skills: [], items: [], quests: [], bosses: [], broken: {}, seen: [], buckets: [],
  tads: [], wear: [], slots: 1, talk: {}, bought: [], gifts: 0, time: 0, falls: 0, licked: 0, mirror: false, done: false, lost: [], dream: { best: 0, far: 0 },
};
export const fresh = (mirror = false): State => ({ ...structuredClone(FRESH), mirror });
export const skillsOf = (s: State): Skills => { const out = { ...NO_SKILLS }; for (const k of s.skills) out[k] = true; return out; };
export const maxHp = (s: State) => s.hearts + (s.wear.includes('polli') ? 2 : 0);
export const need = (s: State) => (s.wear.includes('nimmersatt') ? 3 : 5);
export const wishes = (s: State) => s.items.filter((i) => i.includes('/wish')).length;

/** Whoever was helped moves to the village: who, and at which tile. */
const HOMES: Record<string, number> = { ringel: 4, schraub: 23, fledi: 28, luzi: 45, quacki: 54 };
export const VILLAGE = 'g3';
/** Who stands in a room right now. */
export function folkOf(r: Room, s: State): Room['folk'] {
  const moved = (who: string) => who in HOMES && (s.talk[who] ?? 0) > 1;
  if (r.id !== VILLAGE) return r.folk.filter((f) => !moved(f.who));
  return [...r.folk, ...Object.keys(HOMES).filter(moved).map((who) => { const x = HOMES[who] * T + T / 2; return { who, x: s.mirror ? r.w * T - x : x, y: 12 * T }; })];
}
