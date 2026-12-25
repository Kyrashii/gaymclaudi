import type { ItemId } from '../data/items';
import type { SpeciesId } from '../data/species';
import type { Icon } from '../ui/icons';
import type { Mon } from '../sim/mon';
import type { Face, Flags, TrainerDef } from './builder';

/** What a script on the map may do. Every call waits until the player has seen it. */
export interface Story {
  flags: Flags;
  player: string;
  team: Mon[];
  /** Lines of one speaker. `who` is a figure with a picture, or null for the narrator. */
  say(who: string | null, name: string, ...lines: string[]): Promise<void>;
  read(...lines: string[]): Promise<void>;
  ask(question: string, options: string[]): Promise<number>;
  give(item: ItemId | 'knoepfe', n?: number): Promise<void>;
  /** Shows something that is not for the bag. */
  find(icon: Icon, title: string, text: string): Promise<void>;
  /** Moves a wish on: 1 heard of it, 2 ready to tell, 9 granted. */
  wish(id: string, step: 1 | 2 | 9): Promise<void>;
  /** Lets yarn appear on the meadow, picks it up, or gets the very first one. */
  yarn(what: 'look' | 'take' | 'first' | 'gold'): Promise<boolean>;
  /** Opens the meadow for furnishing and guests, with a first piece in the hand. */
  heim(): Promise<void>;
  /** Empties the letter box of the guests. */
  post(): Promise<void>;
  take(item: ItemId, n?: number): boolean;
  count(item: ItemId): number;
  has(id: SpeciesId): boolean;
  receive(id: SpeciesId, lvl: number): Promise<void>;
  /** True when the player won. A lost fight never returns. */
  fight(id: string, name: string, who: string, t: TrainerDef): Promise<boolean>;
  meet(id: SpeciesId, lvl: number, text: string): Promise<'won' | 'caught' | 'fled'>;
  heal(): Promise<void>;
  shop(stock: ItemId[]): Promise<void>;
  /** Moves a figure of the map (`null` is the player) to a tile. */
  walk(id: string | null, x: number, y: number): Promise<void>;
  face(id: string | null, f: Face): void;
  /** Shows or hides figures after flags changed. */
  refresh(): void;
  wait(seconds: number): Promise<void>;
  fade(on: boolean): Promise<void>;
  go(map: string, x: number, y: number, face?: Face): Promise<void>;
  sound(name: string): void;
  shake(power: number): void;
  look(x: number, y: number): Promise<void>;
  toggleGates(): Promise<void>;
  starter(): Promise<SpeciesId>;
  note(n: number, name: string): Promise<void>;
  credits(): Promise<void>;
  tower(): Promise<void>;
  travel(): Promise<void>;
  save(): void;
}
