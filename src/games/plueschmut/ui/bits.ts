import alleUrl from '../art/karten-alle.png?url';
import brunoUrl from '../art/karten-bruno.png?url';
import okkaUrl from '../art/karten-okka.png?url';
import wolkeUrl from '../art/karten-wolke.png?url';
import eventUrl from '../art/ereignisse.png?url';
import heldBruno from '../art/held-bruno.png?url';
import heldOkka from '../art/held-okka.png?url';
import heldWolke from '../art/held-wolke.png?url';
import markUrl from '../art/symbole.png?url';
import { valsOf, isOnce, pickOf, type Battle } from '../sim/battle';
import { CARDS } from '../sim/cards';
import { EFFECTS } from '../sim/effects';
import { EVENTS } from '../sim/events';
import type { CardInst, CardType, Foe, HeroId } from '../sim/types';
import { MARKS, cardList } from './marks';

type Kid = Node | string | null | undefined | false;
/** `h('div.a.b', { onclick }, ...)`. Text goes in as text, never as HTML. */
export function h<K extends keyof HTMLElementTagNameMap>(tag: K | `${K}.${string}`, props?: Record<string, unknown> | null, ...kids: (Kid | Kid[])[]): HTMLElementTagNameMap[K] {
  const [name, ...cls] = tag.split('.'), el = document.createElement(name) as HTMLElementTagNameMap[K];
  if (cls.length) el.className = cls.join(' ');
  for (const [k, v] of Object.entries(props ?? {})) {
    if (v === undefined || v === null || v === false) continue;
    if (k.startsWith('--')) el.style.setProperty(k, String(v));
    else if (k.startsWith('on') || k === 'disabled' || k === 'className' || k === 'innerHTML') (el as unknown as Record<string, unknown>)[k] = v;
    else el.setAttribute(k, v === true ? '' : String(v));
  }
  el.append(...kids.flat().filter((x): x is Node | string => x !== null && x !== undefined && x !== false));
  return el;
}
export const button = (label: Kid | Kid[], run: (e: Event) => void, cls = 'key', props: Record<string, unknown> = {}) => { const b = h('button', { type: 'button', onclick: run, ...props }, label); b.className = cls; return b; };

const SIDES: Record<string, string> = { bruno: brunoUrl, okka: okkaUrl, wolke: wolkeUrl, alle: alleUrl, plunder: alleUrl };
export const PORTRAIT: Record<HeroId, string> = { bruno: heldBruno, okka: heldOkka, wolke: heldWolke };
/** Called once: pictures are too big to repeat in every element. */
export function sheetUrls(root: HTMLElement) {
  root.style.setProperty('--marks', `url("${markUrl}")`); root.style.setProperty('--mark-n', String(MARKS.length));
  for (const k of ['bruno', 'okka', 'wolke', 'alle']) root.style.setProperty(`--art-${k}`, `url("${SIDES[k]}")`);
  root.style.setProperty('--events', `url("${eventUrl}")`);
}
export const preload = () => Promise.all([markUrl, ...Object.values(SIDES), eventUrl, ...Object.values(PORTRAIT)].map((u) => new Promise((done) => { const i = new Image(); i.onload = i.onerror = done; i.src = u; })));

export const mark = (id: string, cls = '') => { const i = MARKS.indexOf(id), el = h('i', { '--i': i, 'aria-hidden': 'true' }); el.className = `pm-m ${cls}`; return el; };
export function art(id: string) {
  const d = CARDS[id], side = d.hero === 'plunder' ? 'alle' : d.hero, list = cardList(side);
  return h('i.pm-art', { '--src': `var(--art-${side})`, '--i': list.indexOf(id), '--n': list.length, 'aria-hidden': 'true' });
}
export const eventArt = (id: string) => { const l = Object.keys(EVENTS); return h('i.pm-event-art', { '--i': l.indexOf(id), '--n': l.length, 'aria-hidden': 'true' }); };

export const TYPE_NAME: Record<CardType, string> = { hieb: 'Hieb', kniff: 'Kniff', traum: 'Traum', plunder: 'Plunder' };
export const RARITY_NAME = ['Startkarte', 'häufig', 'ungewöhnlich', 'selten', ''];
const EFFECT_MARK: Record<string, string> = {
  mummweg: 'fies', deckenburg: 'burg', dickesfell: 'kissen', stolz: 'boss', baerenkraft: 'mumm', trotz: 'nadeln', behalten: 'karten', kleckskunst: 'tintenpatrone', tintenfass: 'tintenpatrone', dauerkichern: 'feder', ansteckend: 'kicher', fleissig: 'polster', stichelei: 'nadelkissen', doppelkniff: 'kniff', gleichpuste: 'puste', gleichkarten: 'karten', gleichkissen: 'kissen',
  zaehlkunst: 'abakus', sternmuede: 'muede', schaeferstunde: 'uhr', selbstflick: 'naehen', statisch: 'raufbold', nochmal: 'spielkarte', blitzherde: 'schaf', vorlesen: 'album', nachtlicht: 'stern', wut: 'raufbold', zorn: 'raufbold', steigert: 'staerker', igeln: 'polster', teilt: 'raus', druck: 'mumm', sandzeit: 'sanduhr', tickt: 'uhr',
};
export const effectMark = (id: string) => EFFECT_MARK[id] ?? (MARKS.includes(id) ? id : 'frage');

export const cardName = (c: { id: string; up?: boolean }) => CARDS[c.id].name + (c.up ? '+' : '');
export const costOf = (c: CardInst, b?: Battle | null) => { const n = b ? b.cost(c) : pickOf(CARDS[c.id].cost, c.up); return n === -1 ? 'X' : n === -2 ? '' : String(n); };

/** Numbers a card shows right now, next to what is printed on it. */
export function numbers(c: CardInst, b?: Battle | null, foe?: Foe | null) {
  const d = CARDS[c.id], base = valsOf(d, c.up);
  const v = b ? b.vals(c) : base;
  const now: Record<string, number> = { ...v };
  if (b) { if ('d' in v) now.d = b.power(v.d, b.hero, foe); if ('k' in v) now.k = b.soft(v.k); if (d.live && 'k' in (d.live(b, base, c) ?? {}) && !('k' in base)) now.k = v.k; }
  return { now, base };
}
/** The card's rules text; changed numbers are coloured. */
export function cardText(c: CardInst, b?: Battle | null, foe?: Foe | null): (Node | string)[] {
  const d = CARDS[c.id], { now, base } = numbers(c, b, foe), text = c.up && d.text2 ? d.text2 : d.text, out: (Node | string)[] = [];
  text.split(/\{(\w+)\}/).forEach((part, i) => {
    if (i % 2 === 0) { if (part) out.push(part); return; }
    const n = now[part], was = base[part], first = valsOf(d, false)[part];
    out.push(h('b', { class: b && n !== was && !d.live ? (n > was ? 'up' : 'low') : b && d.live ? 'up' : c.up && was !== first ? 'sewn' : '' }, String(n)));
  });
  const tail = [pickOf(d.first, c.up) && 'Startet auf der Hand.', isOnce(c) && 'Einmalig.', d.fleeting && 'Flüchtig.', d.cost === -2 && 'Nicht spielbar.'].filter(Boolean);
  if (tail.length) out.push(h('span.pm-tail', null, ` ${tail.join(' ')}`));
  return out;
}

const WORDS: [RegExp, string, string, string][] = [
  [/Kissen/, 'kissen', 'Kissen', 'Fangen Schaden ab. Zu Beginn deiner nächsten Runde sind sie weg.'],
  [/Watte/, 'watte', 'Watte', 'Was in dir steckt. Ist sie alle, ist der Traum vorbei.'],
  [/Puste/, 'puste', 'Puste', 'Karten kosten Puste. Jede Runde hast du wieder volle Puste.'],
  [/Einmalig|erbrauch/, 'raus', 'Einmalig, verbrauchen', 'Die Karte ist für diesen Kampf weg. Im nächsten ist sie wieder da.'],
  [/Flüchtig/, 'traumfeder', 'Flüchtig', 'Bleibt sie auf der Hand liegen, ist sie am Rundenende verbraucht.'],
  [/Klecks/, 'tintenpatrone', 'Klecks', 'Eine Karte, die nichts kostet und 4 Schaden macht. Einmalig.'],
  [/[Nn]äh[et]|genäht/, 'naehen', 'Nähen', 'Eine genähte Karte ist stärker und trägt ein +.'],
  [/Fussel/, 'plunder', 'Fussel', 'Liegt nur im Weg und verschwindet am Rundenende.'],
  [/Wollsch|Woll-/, 'schaf', 'Wollschäfchen', 'Jede Runde 3 Kissen. Springt es, gibt es 6.'],
  [/Bocksch|Bock-/, 'schaf', 'Bockschäfchen', 'Jede Runde 4 Schaden an einem zufälligen Gegner. Springt es, sind es 9.'],
  [/Traumsch/, 'schaf', 'Traumschäfchen', 'Jede Runde 1 Puste mehr. Springt es, gibt es 2.'],
  [/schwarze/, 'schaf', 'Schwarzes Schaf', 'Sammelt jede Runde 6 Schaden. Springt es, trifft es den schwächsten Gegner mit allem auf einmal.'],
  [/springt|springen|Weide/, 'gatter', 'Springen', 'Ein Schäfchen verlässt die Weide mit seiner starken Wirkung. Ist die Weide voll, springt das vorderste von allein.'],
];
const STATES: [string, RegExp, string][] = [
  ['mumm', /Mumm/, 'Jeder Hieb macht pro Mumm 1 Schaden mehr.'], ['flausch', /Flausch/, 'Karten geben pro Flausch 1 Kissen mehr.'], ['naht', /Offene[rn]? N[aä]h?/, 'Hiebe treffen 50 % härter. Die Zahl sagt, wie viele Runden lang.'], ['muede', /Müde/, 'Hiebe sind 25 % schwächer. Die Zahl sagt, wie viele Runden lang.'],
  ['knautsch', /erknautscht/, 'Karten geben 25 % weniger Kissen. Die Zahl sagt, wie viele Runden lang.'], ['kitzel', /Kitzel/, 'Kostet zu Rundenbeginn so viel Watte, wie die Zahl sagt. Danach wird sie um 1 kleiner. Kissen helfen nicht.'], ['nadeln', /Nadeln/, 'Wer zuhaut, bekommt so viel Schaden zurück.'], ['polster', /Polster/, 'Gibt am Ende jeder Runde so viele Kissen.'], ['impraegniert', /Imprägniert/, 'Wehrt die nächste schlechte Wirkung ab.'], ['zaehlkunst', /Zählkunst/, 'Deine Schäfchen wirken pro Punkt um 1 stärker.'],
];
export interface Entry { mark: string; name: string; text: string }
/** Explains every special word in a text. */
export const glossary = (text: string): Entry[] => [...WORDS.filter(([r]) => r.test(text)).map(([, m, name, t]) => ({ mark: m, name, text: t })), ...STATES.filter(([, r]) => r.test(text)).map(([id, , t]) => ({ mark: effectMark(id), name: EFFECTS[id].name, text: t }))];
export const plain = (c: CardInst) => { const d = CARDS[c.id]; return `${c.up && d.text2 ? d.text2 : d.text} ${isOnce(c) ? 'Einmalig.' : ''} ${d.fleeting ? 'Flüchtig.' : ''}`; };

/** Small card: picture, name, cost and its key numbers. */
export function mini(c: CardInst, b?: Battle | null, foe?: Foe | null) {
  const d = CARDS[c.id], el = h('div.pm-card', { 'data-type': d.type, 'data-rarity': d.rarity, 'data-sewn': c.up || null, 'data-u': c.u, 'data-long': d.name.length > 13 || null });
  el.append(art(c.id), h('span.pm-cost', null, costOf(c, b)), h('span.pm-name', null, cardName(c)), h('span.pm-chips', null, ...chips(c, b, foe)));
  if (d.cost === -2) el.dataset.stuck = '';
  return el;
}
/** The one or two numbers that matter most, for the small card. */
export function chips(c: CardInst, b?: Battle | null, foe?: Foe | null): Node[] {
  const d = CARDS[c.id], { now } = numbers(c, b, foe), out: Node[] = [], text = d.text;
  const add = (m: string, t: string | number) => { if (out.length < 2) out.push(h('span', null, mark(m), String(t))); };
  if ('d' in now && text.includes('{d}')) { const n = /\{n\}-mal/.test(text) ? now.n : /zweimal/.test(text) ? 2 : /für jede/.test(text) ? now.n : 1; add('hieb', n !== 1 ? `${now.d}×${n}` : now.d); }
  if ('k' in now) add('kissen', now.k);
  for (const [k, word, m] of [['n', 'Kitzel', 'kitzel'], ['n', 'Mumm', 'mumm'], ['n', 'Müde', 'muede'], ['n', 'Offene Naht', 'naht'], ['n', 'Flausch', 'flausch'], ['n', 'Polster', 'polster'], ['n', 'Puste', 'puste'], ['n', 'Watte', 'watte'], ['n', 'Imprägniert', 'impraegniert'], ['n', 'Zählkunst', 'zaehlkunst'], ['n', 'Kleckse?', 'tintenpatrone']] as const) if (out.length < 2 && new RegExp(`\\{${k}\\} ${word}`).test(text)) { add(effectMark(m), now[k]); break; }
  if (!out.length && d.cost !== -2) out.push(mark(/Schäf|spring|Schaf/.test(text) ? 'schaf' : /[Zz]ieh/.test(text) ? 'karten' : /näh/i.test(text) ? 'naehen' : d.type));
  return out;
}
/** Wide card with everything on it. */
export function wide(c: CardInst, b?: Battle | null) {
  const d = CARDS[c.id];
  return h('div.pm-wide', { 'data-type': d.type, 'data-rarity': d.rarity, 'data-sewn': c.up || null }, h('div.pm-pic', null, art(c.id), h('span.pm-cost', null, costOf(c, b))), h('div.pm-body', null, h('strong', null, cardName(c)), h('small', null, [TYPE_NAME[d.type], RARITY_NAME[d.rarity]].filter(Boolean).join(' · ')), h('p', null, ...cardText(c, b))));
}
export const entry = (e: Entry) => h('li.pm-entry', null, mark(e.mark), h('div', null, h('strong', null, e.name), h('span', null, e.text)));
/** Counts a number up or down inside an element. */
export function tally(el: HTMLElement, from: number, to: number, ms = 700, step?: (n: number) => void) {
  const t0 = performance.now(); let last = from;
  const run = (t: number) => { const k = Math.min(1, (t - t0) / ms), n = Math.round(from + (to - from) * (1 - (1 - k) ** 2)); if (n !== last) { last = n; step?.(n); } el.textContent = String(n); if (k < 1 && el.isConnected) requestAnimationFrame(run); else el.textContent = String(to); };
  requestAnimationFrame(run);
}
