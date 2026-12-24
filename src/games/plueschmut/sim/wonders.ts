import type { Battle } from './battle';
import { CARDS, POOL } from './cards';
import type { NodeKind } from './map';
import type { Run } from './run';

/** A dream with odd rules. It is always played without Albtraum, and how far you get earns a medal. */
export interface Wonder {
  name: string; text: string; mark: string;
  /** Factors for the foes. */
  foeHp?: number; foeHit?: number;
  /** Added to every turn. */
  puste?: number; draw?: number;
  /** Every card found is sewn, or may belong to any hero. */
  sewn?: boolean; mixed?: boolean;
  /** Fights bring no Knöpfe. */
  poor?: boolean;
  start?(r: Run): void;
  fight?(b: Battle): void;
  node?(k: NodeKind): NodeKind;
}
const watte = (r: Run, k: number) => { r.s.max = Math.round(r.s.max * k); r.s.hp = r.s.max; };

export const WONDERS: Record<string, Wonder> = {
  goldfaden: { name: 'Goldfaden', mark: 'naehen', text: 'Alle Karten sind genäht. Du hast nur halb so viel Watte.', sewn: true, start: (r) => { for (const c of r.s.deck) c.up = CARDS[c.id].type !== 'plunder'; watte(r, 0.5); } },
  riesen: { name: 'Riesenkrümel', mark: 'staerker', text: 'Gegner haben 50 % mehr Watte. Du hast jede Runde 1 Puste und 1 Karte mehr.', foeHp: 1.5, puste: 1, draw: 1 },
  zwerge: { name: 'Zwergenaufstand', mark: 'raufbold', text: 'Gegner haben nur halb so viel Watte, hauen aber 60 % kräftiger.', foeHp: 0.5, foeHit: 1.6 },
  kuddelmuddel: { name: 'Kuddelmuddel', mark: 'plunder', text: 'Du findest Karten von allen Kuscheltieren.', mixed: true },
  wuehltisch: { name: 'Wühltisch', mark: 'kiste', text: 'Du beginnst mit 15 zufälligen Karten statt mit deinem Deck.', start: (r) => { const rng = r.luckRng; r.s.deck = []; for (let i = 0; i < 15; i++) r.add(rng.pick(POOL(r.s.hero).filter((id) => CARDS[id].rarity <= (i < 9 ? 1 : 2) && (i % 3 !== 0 || CARDS[id].type === 'hieb')))); } },
  schatzkammer: { name: 'Schatzkammer', mark: 'laden', text: 'Du beginnst mit 5 Fundstücken und 40 % weniger Watte.', start: (r) => { watte(r, 0.6); for (let i = 0; i < 5; i++) r.gain(r.relic()); } },
  nadelwald: { name: 'Nadelwald', mark: 'nadeln', text: 'Wer zuhaut, piekst sich: Du und alle Gegner haben 2 Nadeln.', fight: (b) => { for (const f of [b.hero, ...b.alive]) b.add(f, 'nadeln', 2); } },
  kissenburg: { name: 'Luftschloss', mark: 'burg', text: 'Deine Kissen bleiben liegen. Gegner hauen 25 % kräftiger.', foeHit: 1.25, fight: (b) => b.add(b.hero, 'deckenburg', 1) },
  handgepaeck: { name: 'Handgepäck', mark: 'karten', text: 'Dein Deck hat nur 5 Karten. Du ziehst jede Runde 1 Karte weniger.', draw: -1, start: (r) => { const seen = new Map<string, number>(); r.s.deck = r.s.deck.filter((c) => { const n = (seen.get(c.id) ?? 0) + 1; seen.set(c.id, n); return n === 1 || (n === 2 && CARDS[c.id].type === 'hieb' && r.s.deck.filter((x) => x.id === c.id).length > 2); }).slice(0, 5); } },
  raufnacht: { name: 'Lange Raufnacht', mark: 'boss', text: 'Statt Zufällen warten Raufbolde. Du beginnst mit 3 Fundstücken.', start: (r) => { for (let i = 0; i < 3; i++) r.gain(r.relic()); }, node: (k) => (k === 'event' ? 'elite' : k) },
  taschengeld: { name: 'Taschengeld', mark: 'knopf', text: 'Du beginnst mit 600 Knöpfen. Kämpfe bringen keine mehr.', poor: true, start: (r) => { r.s.knoepfe = 600; } },
  kaffeeklatsch: { name: 'Zu viel Kakao', mark: 'kakaotasse', text: 'Du hast jede Runde 2 Puste mehr, ziehst aber 1 Karte weniger.', puste: 2, draw: -1 },
};
export const MEDALS = ['Noch keine Medaille', 'Bronze', 'Silber', 'Gold'];
