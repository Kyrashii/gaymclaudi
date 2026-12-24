import type { Battle } from './battle';
import type { Foe } from './types';

export interface CandyDef {
  name: string; text: string; aim?: boolean;
  /** Can also be eaten on the map. */
  anytime?: boolean;
  eat?(b: Battle, t: Foe): void;
}
export const CANDY: Record<string, CandyDef> = {
  himbeer: { name: 'Himbeerbonbon', text: '20 Schaden an einem Gegner.', aim: true, eat: (b, t) => b.bump(t, 20) },
  karamell: { name: 'Karamellkissen', text: '14 Kissen.', eat: (b) => b.shield(b.hero, 14) },
  minze: { name: 'Pfefferminz', text: '2 Puste.', eat: (b) => b.puste(2) },
  lakritz: { name: 'Lakritzschnecke', text: 'Ziehe 3 Karten.', eat: (b) => b.draw(3) },
  brause: { name: 'Brausepulver', text: '11 Schaden an allen Gegnern.', eat: (b) => b.bumpAll(11) },
  chili: { name: 'Chilidrops', text: '2 Mumm.', eat: (b) => b.give(b.hero, 'mumm', 2) },
  zuckerwatte: { name: 'Zuckerwatte', text: '2 Flausch.', eat: (b) => b.give(b.hero, 'flausch', 2) },
  kaugummi: { name: 'Kaugummi', text: '2 Imprägniert.', eat: (b) => b.give(b.hero, 'impraegniert', 2) },
  sauer: { name: 'Saure Zunge', text: '3 Müde für einen Gegner.', aim: true, eat: (b, t) => b.give(t, 'muede', 3) },
  knall: { name: 'Knallbonbon', text: '2 Offene Naht für alle Gegner.', eat: (b) => b.giveAll('naht', 2) },
  lolli: { name: 'Riesenlolli', text: 'Heile 20 % deiner Watte.', anytime: true },
  praline: { name: 'Traumpraline', text: 'Ein zufälliger Traum kommt auf die Hand. Er kostet nichts.', eat: (b) => { b.make(b.random((d) => d.hero === b.party.hero && d.type === 'traum'), 'hand', false, { now: 0 }); } },
  kicher: { name: 'Kichererbse', text: '7 Kitzel für einen Gegner.', aim: true, eat: (b, t) => b.give(t, 'kitzel', 7) },
  notkeks: { name: 'Notfallkeks', text: 'Geht dir die Watte aus, füllt er dich von allein zu 30 % auf.' },
};

export function eat(b: Battle, slot: number, target?: number) {
  const id = b.party.candy[slot], d = id ? CANDY[id] : null;
  if (!d || !id || b.over || b.s.picks.length || (!d.eat && !d.anytime)) return false;
  const t = target === undefined ? (b.alive.length === 1 ? b.alive[0] : undefined) : b.foe(target);
  if (d.aim && (!t || t.gone)) return false;
  b.party.candy[slot] = null;
  b.ev.push({ t: 'candy', id });
  if (id === 'lolli') b.heal(Math.ceil(b.hero.max * 0.2)); else d.eat!(b, t!);
  b.after();
  return true;
}
