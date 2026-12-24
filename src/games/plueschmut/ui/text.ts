import { isOnce, pickOf, valsOf, type Battle } from '../sim/battle';
import { CARDS } from '../sim/cards';
import type { CardInst, Foe } from '../sim/types';
import { MARKS } from './marks';

const EFFECT_MARK: Record<string, string> = {
  mummweg: 'fies', deckenburg: 'burg', dickesfell: 'kissen', stolz: 'boss', baerenkraft: 'mumm', trotz: 'nadeln', behalten: 'karten', kleckskunst: 'tintenpatrone', tintenfass: 'tintenpatrone', dauerkichern: 'feder', ansteckend: 'kicher', fleissig: 'polster', stichelei: 'nadelkissen', doppelkniff: 'kniff', gleichpuste: 'puste', gleichkarten: 'karten', gleichkissen: 'kissen',
  feinmechanik: 'staerker', federkraft: 'schwung', luftkissen: 'kissen', uhrwerk: 'uhr', gleichschwung: 'schwung', ticktack: 'taschenuhr', perpetuum: 'aufziehschluessel',
  zaehlkunst: 'abakus', sternmuede: 'muede', schaeferstunde: 'uhr', selbstflick: 'naehen', statisch: 'raufbold', nochmal: 'spielkarte', blitzherde: 'schaf', vorlesen: 'album', nachtlicht: 'stern', wut: 'raufbold', zorn: 'raufbold', steigert: 'staerker', igeln: 'polster', teilt: 'raus', druck: 'mumm', sandzeit: 'sanduhr', tickt: 'uhr',
};
export const effectMark = (id: string) => EFFECT_MARK[id] ?? (MARKS.includes(id) ? id : 'frage');

/** Numbers a card shows right now, next to what is printed on it. */
export function numbers(c: CardInst, b?: Battle | null, foe?: Foe | null) {
  const d = CARDS[c.id], base = valsOf(d, c.up);
  const v = b ? b.vals(c) : base;
  const now: Record<string, number> = { ...v };
  if (b) { if ('d' in v) now.d = b.power(v.d, b.hero, foe); if ('k' in v) now.k = b.soft(v.k); if (d.live && 'k' in (d.live(b, base, c) ?? {}) && !('k' in base)) now.k = v.k; }
  return { now, base };
}
export interface Part { text: string; cls?: string }
/** The card's rules text in pieces; numbers that differ from the printed ones carry a class. */
export function cardParts(c: CardInst, b?: Battle | null, foe?: Foe | null): Part[] {
  const d = CARDS[c.id], { now, base } = numbers(c, b, foe), text = c.up && d.text2 ? d.text2 : d.text, out: Part[] = [];
  text.split(/\{(\w+)\}/).forEach((part, i) => {
    if (i % 2 === 0) { if (part) out.push({ text: part }); return; }
    const n = now[part], was = base[part], first = valsOf(d, false)[part];
    out.push({ text: String(n), cls: b && n !== was && !d.live ? (n > was ? 'up' : 'low') : b && d.live ? 'up' : c.up && was !== first ? 'sewn' : '' });
  });
  const tail = [pickOf(d.first, c.up) && 'Startet auf der Hand.', isOnce(c) && 'Einmalig.', d.fleeting && 'Flüchtig.', d.cost === -2 && 'Nicht spielbar.'].filter(Boolean);
  if (tail.length) out.push({ text: ` ${tail.join(' ')}`, cls: 'pm-tail' });
  return out;
}
/** The one or two numbers that matter most, for the small card. */
export function chipsOf(c: CardInst, b?: Battle | null, foe?: Foe | null): { mark: string; text: string }[] {
  const d = CARDS[c.id], { now } = numbers(c, b, foe), out: { mark: string; text: string }[] = [], text = d.text;
  const add = (m: string, t: string | number) => { if (out.length < 2) out.push({ mark: m, text: String(t) }); };
  if ('d' in now && text.includes('{d}')) { const n = /\{n\}-mal/.test(text) ? now.n : /fünfmal/.test(text) ? 5 : /viermal/.test(text) ? 4 : /dreimal/.test(text) ? 3 : /zweimal/.test(text) ? 2 : /für jede/.test(text) ? now.n : 1; add('hieb', n !== 1 ? `${now.d}×${n}` : now.d); }
  if ('k' in now) add('kissen', now.k);
  for (const [k, word, m] of [['n', 'Kitzel', 'kitzel'], ['n', 'Mumm', 'mumm'], ['n', 'Müde', 'muede'], ['n', 'Offene Naht', 'naht'], ['n', 'Flausch', 'flausch'], ['n', 'Polster', 'polster'], ['n', 'Schwung', 'schwung'], ['n', 'Puste', 'puste'], ['n', 'Watte', 'watte'], ['n', 'Imprägniert', 'impraegniert'], ['n', 'Zählkunst', 'zaehlkunst'], ['n', 'Kleckse?', 'tintenpatrone']] as const) if (out.length < 2 && new RegExp(`\\{${k}\\} ${word}`).test(text)) { add(effectMark(m), now[k]); break; }
  if (!out.length && d.cost !== -2) out.push({ mark: /Feder|Schwung/.test(text) ? 'schwung' : /Schäf|spring|Schaf/.test(text) ? 'schaf' : /[Zz]ieh/.test(text) ? 'karten' : /näh/i.test(text) ? 'naehen' : d.type, text: '' });
  return out;
}
