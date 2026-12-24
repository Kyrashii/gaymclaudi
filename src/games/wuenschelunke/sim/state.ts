import { NO_SKILLS, type Skills } from './hero';
import type { BossKind, Skill } from './room';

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
}
export const FRESH: State = {
  here: null, lily: { room: 'g3', n: 0 }, hp: 4, hearts: 4, coins: 0, funken: 0, pepper: 0, skills: [], items: [], quests: [], bosses: [], broken: {}, seen: [], buckets: [],
  tads: [], wear: [], slots: 1, talk: {}, bought: [], gifts: 0, time: 0, falls: 0, licked: 0, mirror: false, done: false,
};
export const fresh = (mirror = false): State => ({ ...structuredClone(FRESH), mirror });
export const skillsOf = (s: State): Skills => { const out = { ...NO_SKILLS }; for (const k of s.skills) out[k] = true; return out; };
export const maxHp = (s: State) => s.hearts + (s.wear.includes('polli') ? 2 : 0);
export const need = (s: State) => (s.wear.includes('nimmersatt') ? 3 : 5);
export const wishes = (s: State) => s.items.filter((i) => i.includes('/wish')).length;
