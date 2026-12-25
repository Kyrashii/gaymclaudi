import type { Atlas } from '@kit';
import alleUrl from '../art/karten-alle.png?url';
import brunoUrl from '../art/karten-bruno.png?url';
import okkaUrl from '../art/karten-okka.png?url';
import wolkeUrl from '../art/karten-wolke.png?url';
import pimUrl from '../art/karten-pim.png?url';
import eventUrl from '../art/ereignisse.png?url';
import heldBruno from '../art/held-bruno.png?url';
import heldOkka from '../art/held-okka.png?url';
import heldWolke from '../art/held-wolke.png?url';
import heldPim from '../art/held-pim.png?url';
import markUrl from '../art/symbole.png?url';
import { SHEEP, valsOf, isOnce, pickOf, type Battle } from '../sim/battle';
import { CARDS } from '../sim/cards';
import { EFFECTS } from '../sim/effects';
import { EVENTS } from '../sim/events';
import type { CardInst, CardType, Foe, HeroId } from '../sim/types';
import { MARKS, cardList } from './marks';
import { cardParts, chipsOf, effectMark } from './text';
export { effectMark };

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

const SIDES: Record<string, string> = { bruno: brunoUrl, okka: okkaUrl, wolke: wolkeUrl, pim: pimUrl, alle: alleUrl, plunder: alleUrl };
export const PORTRAIT: Record<HeroId, string> = { bruno: heldBruno, okka: heldOkka, wolke: heldWolke, pim: heldPim };
/** Called once: pictures are too big to repeat in every element. */
export function sheetUrls(root: HTMLElement) {
  root.style.setProperty('--marks', `url("${markUrl}")`); root.style.setProperty('--mark-n', String(MARKS.length));
  for (const k of ['bruno', 'okka', 'wolke', 'pim', 'alle']) root.style.setProperty(`--art-${k}`, `url("${SIDES[k]}")`);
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

export const cardName = (c: { id: string; up?: boolean }) => CARDS[c.id].name + (c.up ? '+' : '');
export const costOf = (c: CardInst, b?: Battle | null) => { const n = b ? b.cost(c) : pickOf(CARDS[c.id].cost, c.up); return n === -1 ? 'X' : n === -2 ? '' : String(n); };

export const cardText = (c: CardInst, b?: Battle | null, foe?: Foe | null) => cardParts(c, b, foe).map((p): Node | string => (p.cls === undefined ? p.text : h(p.cls === 'pm-tail' ? 'span' : 'b', { class: p.cls }, p.text)));
export const chips = (c: CardInst, b?: Battle | null, foe?: Foe | null) => chipsOf(c, b, foe).map((x) => h('span', null, mark(x.mark), x.text));

const WORDS: [RegExp, string, string, string][] = [
  [/Kissen/, 'kissen', 'Kissen', 'Fangen Schaden ab. Zu Beginn deiner nächsten Runde sind sie weg.'],
  [/Watte/, 'watte', 'Watte', 'Was in dir steckt. Ist sie alle, ist der Traum vorbei.'],
  [/Puste/, 'puste', 'Puste', 'Karten kosten Puste. Jede Runde hast du wieder volle Puste.'],
  [/Einmalig|erbrauch/, 'raus', 'Einmalig, verbrauchen', 'Die Karte ist für diesen Kampf weg. Im nächsten ist sie wieder da.'],
  [/Flüchtig/, 'traumfeder', 'Flüchtig', 'Bleibt sie auf der Hand liegen, ist sie am Rundenende verbraucht.'],
  [/Klecks/, 'tintenpatrone', 'Klecks', 'Eine Karte, die nichts kostet und 4 Schaden macht. Einmalig.'],
  [/[Nn]äh[et]|genäht/, 'naehen', 'Nähen', 'Eine genähte Karte ist stärker und trägt ein +.'],
  [/Fussel/, 'plunder', 'Fussel', 'Liegt nur im Weg und verschwindet am Rundenende.'],
  [/Wollsch|Woll-/, 'schaf', 'Wollschäfchen', `Jede Runde ${SHEEP.woll[0]} Kissen. Springt es, gibt es ${SHEEP.woll[1]}.`],
  [/Bocksch|Bock-/, 'schaf', 'Bockschäfchen', `Jede Runde ${SHEEP.bock[0]} Schaden an einem zufälligen Gegner. Springt es, sind es ${SHEEP.bock[1]}.`],
  [/Traumsch/, 'schaf', 'Traumschäfchen', 'Jede Runde 1 Puste mehr. Springt es, gibt es 2.'],
  [/schwarze/, 'schaf', 'Schwarzes Schaf', `Sammelt jede Runde ${SHEEP.schwarz[0]} Schaden. Springt es, trifft es den schwächsten Gegner mit allem auf einmal.`],
  [/Schwung|Feder/, 'schwung', 'Schwung', EFFECTS.schwung.text],
  [/Sch[aä]f.*springt|springen|Weide/, 'gatter', 'Springen', 'Ein Schäfchen verlässt die Weide mit seiner starken Wirkung. Ist die Weide voll, springt das vorderste von allein.'],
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
  el.append(art(c.id), h('span.pm-cost', null, costOf(c, b)), h('span.pm-name', null, d.name), h('span.pm-chips', null, ...chips(c, b, foe)));
  if (d.cost === -2) el.dataset.stuck = '';
  return el;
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
/** One still frame of a figure, for places outside the stage. */
export function still(atlas: Atlas, sheet: string, scale = 2, clip = 'idle') {
  const { frame } = atlas.look(sheet, clip, 0), i = frame * 6, f = atlas.json.frames, w = f[i + 2], hh = f[i + 3], c = h('canvas.pm-sprite', { 'aria-hidden': 'true' });
  c.width = w; c.height = hh; c.style.width = `${w * scale}px`; c.style.height = `${hh * scale}px`;
  c.getContext('2d')!.drawImage(atlas.color, f[i], f[i + 1], w, hh, 0, 0, w, hh);
  return c;
}
