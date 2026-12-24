import type { Atlas } from '@kit';
import { MOVES, STATUS_INFO, type MoveId } from '../data/moves';
import { SPECIES } from '../data/species';
import { TYPE_INFO, type Type } from '../data/types';
import { maxHp, nameOf, xpFor, type Mon } from '../sim/mon';
import { ICONS, type Icon } from './icons';

type Kid = Node | string | null | false | undefined;
export function el<K extends keyof HTMLElementTagNameMap>(tag: K, cls = '', ...kids: Kid[]): HTMLElementTagNameMap[K] {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  e.append(...kids.filter((k): k is Node | string => !!k));
  return e;
}
export const icon = (name: Icon, size = 1.5) => { const i = el('i', 'mt-icon'); i.style.setProperty('--i', String(ICONS.indexOf(name))); i.style.setProperty('--z', String(size)); return i; };
export const button = (cls: string, run: () => void, ...kids: Kid[]) => { const b = el('button', cls, ...kids); b.type = 'button'; b.onclick = run; return b; };
export const chip = (t: Type) => { const c = el('span', 'mt-type', icon(t, 0.9), TYPE_INFO[t].name); c.style.setProperty('--c', TYPE_INFO[t].dark); return c; };
export const bar = (k: number, cls = '') => { const b = el('div', `mt-bar ${cls}`, el('i')); (b.firstChild as HTMLElement).style.width = `${Math.max(0, Math.min(1, k)) * 100}%`; b.dataset.low = k < 0.22 ? '2' : k < 0.5 ? '1' : '0'; return b; };
export const pips = (n: number, cost = false) => el('span', `mt-pips${cost ? ' cost' : ''}`, ...Array.from({ length: n }, () => el('i')));
export const wait = (s: number) => new Promise<void>((r) => setTimeout(r, s * 1000));

/** Pictures from the game's atlas for the menus. */
export class Pictures {
  constructor(readonly atlas: Atlas) {}
  /** A canvas with one frame, cropped to it. `zoom` is CSS pixels per picture pixel. */
  shot(sheet: string, o: { zoom?: number; clip?: string; heading?: number; gold?: boolean; dark?: boolean; time?: number; box?: number } = {}) {
    const c = el('canvas', `mt-shot${o.gold ? ' gold' : ''}${o.dark ? ' dark' : ''}`), look = this.atlas.look(sheet, o.clip ?? 'idle', o.time ?? 0, o.heading), f = look.frame * 6, j = this.atlas.json.frames, s = this.atlas.size(look.frame), z = o.zoom ?? 2;
    c.width = s.w; c.height = s.h;
    const g = c.getContext('2d')!; if (look.flip) { g.translate(s.w, 0); g.scale(-1, 1); }
    g.drawImage(this.atlas.color, j[f], j[f + 1], s.w, s.h, 0, 0, s.w, s.h);
    const k = o.box ? Math.min(z, o.box / Math.max(s.w, s.h)) : z; c.style.width = `${s.w * k}px`; c.style.height = `${s.h * k}px`;
    return c;
  }
  mon(m: Pick<Mon, 'id' | 'gold'>, box = 64, dark = false) { return this.shot(`m-${m.id}`, { zoom: 2, box, gold: !!m.gold, dark }); }
  mini(m: Pick<Mon, 'id' | 'gold'>, dark = false) { return this.shot(`w-${m.id}`, { zoom: 2, clip: 'walk', heading: Math.PI / 2, gold: !!m.gold, dark, box: 54 }); }
  face(who: string) { return this.shot(`p-${who}`, { zoom: 2 }); }
}
/** One line of a list with a creature: picture, name, level, strength. */
export function row(pics: Pictures, m: Mon, ...extra: Kid[]) {
  const k = m.hp / maxHp(m);
  return [el('span', 'mt-pic', pics.mini(m)), el('span', 'mt-text', el('span', 'mt-line', el('strong', '', nameOf(m)), el('span', 'mt-lvl', `Stufe ${m.lvl}`)), bar(k), el('span', 'mt-line small', el('span', '', m.hp ? `${m.hp} / ${maxHp(m)}` : 'erschöpft'), m.status ? el('span', 'mt-status', icon(m.status, 0.9), STATUS_INFO[m.status].name) : null)), ...extra];
}
export const xpPart = (m: Mon) => { const a = xpFor(m.lvl), b = xpFor(m.lvl + 1); return (m.xp - a) / (b - a); };
export function moveCard(id: MoveId, cls = 'mt-move', run?: () => void, ...extra: Kid[]) {
  const mv = MOVES[id], info = TYPE_INFO[mv.type], kids = [el('span', 'mt-line', el('strong', '', mv.name), icon(mv.type, 1)), el('small', '', mv.text), el('span', 'mt-line small', mv.power ? el('span', '', `Stärke ${mv.power}${mv.hits ? ` × ${mv.hits[0] === mv.hits[1] ? mv.hits[0] : mv.hits.join('–')}` : ''}`) : el('span', '', 'Wirkung'), mv.cost ? pips(mv.cost, true) : el('span', '', '+1 Puste')), ...extra];
  const c = run ? button(cls, run, ...kids) : el('div', cls, ...kids); c.style.setProperty('--c', info.color); c.style.setProperty('--d', info.dark); return c;
}
export const typesOf = (m: Pick<Mon, 'id'>) => el('span', 'mt-types', ...SPECIES[m.id].types.map(chip));
