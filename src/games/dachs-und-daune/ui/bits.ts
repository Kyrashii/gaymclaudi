import { DINGE, type Ding } from '../sim/dinge';
import { LAUNEN, type Laune, type Tier } from '../sim/typen';
import { bild } from '../view/bilder';

type Kid = Node | string | null | undefined | false;
/** `h('div.a.b', { onclick }, ...)`. Text goes in as text, never as HTML. */
export function h<K extends keyof HTMLElementTagNameMap>(tag: K | `${K}.${string}`, props?: Record<string, unknown> | null, ...kids: (Kid | Kid[])[]): HTMLElementTagNameMap[K] {
  const [name, ...cls] = tag.split('.'), el = document.createElement(name) as HTMLElementTagNameMap[K];
  if (cls.length) el.className = cls.join(' ');
  for (const [k, v] of Object.entries(props ?? {})) {
    if (v === undefined || v === null || v === false) continue;
    if (k.startsWith('--')) el.style.setProperty(k, String(v));
    else if (k.startsWith('on') || k === 'disabled' || k === 'className') (el as unknown as Record<string, unknown>)[k] = v;
    else el.setAttribute(k, v === true ? '' : String(v));
  }
  el.append(...kids.flat().filter((x): x is Node | string => x !== null && x !== undefined && x !== false));
  return el;
}
export const knopf = (label: Kid | Kid[], run: (e: Event) => void, cls = 'key', props: Record<string, unknown> = {}) => { const b = h('button', { type: 'button', onclick: run, ...props }, label); b.className = cls; return b; };
export const ding = (d: Ding, cls = '') => { const e = h('i', { '--i': DINGE.indexOf(d), 'aria-hidden': 'true' }); e.className = `dd-ding ${cls}`; return e; };
/** A face. `zeige` changes mood, mouth and eyes. */
export function kopf(t: Tier, laune: Laune = 'ruhig', cls = '') {
  const e = h('i', { 'aria-hidden': 'true' }); e.className = `dd-kopf ${cls}`;
  let wer: Tier | null = null;
  const zeige = (w: Tier, l: Laune, bild3 = 0) => { if (w !== wer) { wer = w; e.style.backgroundImage = `url("${bild.kopf(w)}")`; } e.style.setProperty('--i', String(LAUNEN.indexOf(l) * 3 + bild3)); };
  zeige(t, laune); return Object.assign(e, { zeige });
}
export const kekse = (n: number, von: number) => h('span.dd-kekse', { 'aria-label': `${n} von ${von} Keksen` }, ...Array.from({ length: von }, (_, i) => { const k = ding('keks'); if (i >= n) k.classList.add('weg'); return k; }));
export const pfoten = (n: number, cls = '') => { const e = h('span', { 'aria-label': `${n} von 3 Pfoten` }, ...[0, 1, 2].map((i) => h(i < n ? 'i.an' : 'i', null))); e.className = `dd-pfoten ${cls}`; return e; };

/** For things that are rubbed or dragged. Without it Chrome takes the end of a quick stroke for a scroll with momentum and swallows the next tap, wherever it lands. */
export const nurZiehen = <T extends HTMLElement>(el: T) => { el.addEventListener('touchstart', (e) => e.preventDefault(), { passive: false }); return el; };
