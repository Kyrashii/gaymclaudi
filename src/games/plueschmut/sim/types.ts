import type { Battle } from './battle';

export type HeroId = 'bruno' | 'okka' | 'wolke' | 'pim';
/** Hieb = attack, Kniff = skill, Traum = lasting power, Plunder = junk that clogs the deck. */
export type CardType = 'hieb' | 'kniff' | 'traum' | 'plunder';
export type SheepKind = 'woll' | 'bock' | 'traum' | 'schwarz';
export type Pile = 'draw' | 'hand' | 'discard';

/** Everything below that ends up in a save is plain JSON. */
export interface CardInst {
  u: number;
  id: string;
  up: boolean;
  /** Cost for this turn only. */
  now?: number;
  /** Growth of cards that get stronger during a fight. */
  plus?: number;
}
export interface Fighter {
  hp: number; max: number; block: number;
  st: Record<string, number>;
  /** Debuffs from the running foe round; they do not tick down yet. */
  fresh: string[];
}
export interface Foe extends Fighter {
  key: number; id: string; move: string; turns: number; last: string[]; gone: boolean;
  /** Small per-foe memory for behaviour, such as a phase. */
  mem: Record<string, number>;
}
export interface Pick {
  kind: 'verbrauchen' | 'ablegen' | 'naehen' | 'kopieren' | 'holen';
  from: 'hand' | 'draw' | 'discard';
  n: number;
}
export interface BattleState {
  hero: Fighter;
  foes: Foe[];
  puste: number; turn: number;
  phase: 'play' | 'won' | 'lost';
  draw: CardInst[]; hand: CardInst[]; discard: CardInst[]; gone: CardInst[];
  sheep: { k: SheepKind; n: number }[]; slots: number;
  picks: Pick[];
  rng: number; uid: number;
  /** Counters of the running turn. */
  played: number; hiebe: number; kniffe: number;
  shuffles: number;
  kind: 'fight' | 'elite' | 'boss';
}
export interface RelicInst { id: string; n: number }

/** The part of a run a battle touches. */
export interface Party {
  hero: HeroId; hp: number; max: number; knoepfe: number; level: number; act: number;
  deck: CardInst[]; relics: RelicInst[]; candy: (string | null)[];
  battle: BattleState | null;
  /** Odd rules, see `wonders.ts`. */
  wonder?: string | null;
}

export type Vals = Record<string, number>;
export interface CardDef {
  name: string;
  hero: HeroId | 'alle' | 'plunder';
  type: CardType;
  /** 0 starter, 1 common, 2 uncommon, 3 rare, 4 only made by other things */
  rarity: 0 | 1 | 2 | 3 | 4;
  /** [normal, sewn]; -1 is X, -2 cannot be played. */
  cost: number | [number, number];
  /** Needs a foe to aim at. */
  aim?: boolean;
  /** Numbers as [normal, sewn]. `d` is damage and `k` is Kissen: both show what they will really do. */
  v?: Record<string, number | [number, number]>;
  text: string;
  /** Text once sewn, if the wording changes. */
  text2?: string;
  once?: boolean | [boolean, boolean];
  fleeting?: boolean;
  first?: boolean | [boolean, boolean];
  keep?: boolean;
  /** A Hieb that leaves the Schwung alone. */
  smooth?: boolean;
  play?(b: Battle, v: Vals, t: Foe, c: CardInst): void;
  /** Live values that replace numbers while the card is in a fight. */
  live?(b: Battle, v: Vals, c: CardInst): Vals;
  /** In hand when the turn ends. */
  linger?(b: Battle): void;
  onDraw?(b: Battle): void;
}

/** What relics and lasting effects can react to. `n` is the stack or counter; `me` the owner. */
export interface Hooks<Me> {
  start?(b: Battle, me: Me): void;
  turnStart?(b: Battle, me: Me): void;
  turnEnd?(b: Battle, me: Me): void;
  played?(b: Battle, me: Me, c: CardInst, d: CardDef): void;
  /** The hero lost Watte; `by` is the foe if a blow did it. */
  hurt?(b: Battle, me: Me, lost: number, by: Fighter | null): void;
  block?(b: Battle, me: Me, n: number): void;
  used?(b: Battle, me: Me, c: CardInst): void;
  foeDown?(b: Battle, me: Me, f: Foe): void;
  shuffled?(b: Battle, me: Me): void;
  won?(b: Battle, me: Me): void;
  /** Pim's spring went off. */
  sprung?(b: Battle, me: Me): void;
}

export type Who = 'hero' | number;
export interface Face { hp: number; max: number; block: number; st: Record<string, number> }
/** What the screen has to show, in order. `face` is the state of `who` right after it. */
export type Ev =
  | { t: 'turn'; n: number } | { t: 'foeRound' }
  | { t: 'play'; c: CardInst; at: Who | null }
  | { t: 'draw'; c: CardInst } | { t: 'shuffle' } | { t: 'discard' }
  | { t: 'used'; c: CardInst } | { t: 'made'; c: CardInst; to: Pile }
  | { t: 'hit'; who: Who; by: Who | null; n: number; lost: number; face: Face; kind: 'hieb' | 'kitzel' | 'nadeln' | 'bock' | 'effekt' }
  | { t: 'block'; who: Who; n: number; face: Face }
  | { t: 'heal'; who: Who; n: number; face: Face }
  | { t: 'st'; who: Who; id: string; n: number; face: Face; resisted?: boolean }
  | { t: 'act'; who: number; move: string }
  | { t: 'intent'; who: number }
  | { t: 'down'; who: number } | { t: 'join'; who: number } | { t: 'phase'; who: number; say: string }
  | { t: 'sheep'; k: SheepKind } | { t: 'sewn' } | { t: 'boing' } | { t: 'jump'; k: SheepKind; again: boolean } | { t: 'baa'; i: number; k: SheepKind }
  | { t: 'relic'; id: string } | { t: 'puste'; n: number } | { t: 'candy'; id: string }
  | { t: 'sync'; who: Who; face: Face }
  | { t: 'won' } | { t: 'lost' };
