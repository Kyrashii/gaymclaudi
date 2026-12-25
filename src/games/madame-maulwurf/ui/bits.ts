import type { AtlasJson } from '@kit';

type Kid = Node | string | number | null | undefined | false;
/** `h('div.a.b', { onclick }, ...)`. Text goes in as text, never as HTML. */
export function h<K extends keyof HTMLElementTagNameMap>(tag: K | `${K}.${string}`, props?: Record<string, unknown> | null, ...kids: (Kid | Kid[])[]): HTMLElementTagNameMap[K] {
  const [name, ...cls] = tag.split('.'), el = document.createElement(name) as HTMLElementTagNameMap[K];
  if (cls.length) el.className = cls.join(' ');
  for (const [k, v] of Object.entries(props ?? {})) {
    if (v === undefined || v === null || v === false) continue;
    if (k.startsWith('--')) el.style.setProperty(k, String(v)); else if (k.startsWith('on') || k === 'disabled') (el as unknown as Record<string, unknown>)[k] = v; else el.setAttribute(k, v === true ? '' : String(v));
  }
  el.append(...kids.flat().filter((x): x is Node | string | number => x !== null && x !== undefined && x !== false).map((x) => (typeof x === 'number' ? String(x) : x)));
  return el;
}
export const button = (cls: string, label: Kid | Kid[], run: () => void, props: Record<string, unknown> = {}) => { const b = h('button', { type: 'button', onclick: run, ...props }, label); b.className = cls; return b; };

let atlas: AtlasJson;
const live = new Set<{ el: HTMLElement; sheet: string; clip: string }>();
export const useAtlas = (a: AtlasJson, url: string, root: HTMLElement) => { atlas = a; root.style.setProperty('--atlas', `url("${url}")`); root.style.setProperty('--aw', String(a.w)); root.style.setProperty('--ah', String(a.h)); };
function put(el: HTMLElement, sheet: string, clip: string, t: number) {
  const s = atlas.sheets[sheet].clips, c = s[clip] ?? Object.values(s)[0], f = c.frames[0][Math.floor(t * c.fps) % c.frames[0].length] * 6, [x, y, w, hh, , oy] = atlas.frames.slice(f, f + 6);
  for (const [k, v] of [['--x', x], ['--y', y], ['--w', w], ['--h', hh], ['--o', hh - oy]] as const) el.style.setProperty(k, String(v));
}
/** A picture out of the atlas; `z` 1 is 1.85 css pixels per picture pixel, about the grain of the canvas on a phone. */
export function pic(sheet: string, z = 1, clip = '', cls = '') { const el = h('i.mm-pic', { '--z': z, 'aria-hidden': 'true' }); if (cls) el.classList.add(cls); put(el, sheet, clip, 0); if (clip) live.add({ el, sheet, clip }); return el; }
export const setClip = (el: HTMLElement, clip: string) => { for (const l of live) if (l.el === el) l.clip = clip; };
let last = 0;
export function animate(t: number) { if (t - last < 0.07 && t >= last) return; last = t; for (const l of live) if (l.el.isConnected) { put(l.el, l.sheet, l.clip, t); l.el.dataset.seen = '1'; } else if (l.el.dataset.seen) live.delete(l); }

const ICONS: Record<string, string[]> = {
  zurueck: ['....x.......', '...xx.......', '..xxxxxxx...', '.xxxxxxxxx..', '..xxxxxxxxx.', '...xx...xxx.', '....x....xx.', '.........xx.', '........xxx.', '...xxxxxxx..', '...xxxxxx...', '............'],
  tipp: ['...xxxxx....', '..xxxxxxx...', '.xxoxxxxxx..', '.xoxxxxxxx..', '.xxxxxxxxx..', '.xxxxxxxxx..', '..xxxxxxx...', '...xxxxx....', '....ooo.....', '..ooooooo...', '..ooooooo...', '............'],
  tuer: ['............', '.....x......', '....xx......', '...xxx......', '..xxxxxxxxx.', '.xxxxxxxxxx.', '.xxxxxxxxxx.', '..xxxxxxxxx.', '...xxx......', '....xx......', '.....x......', '............'],
  kerze: ['.....x......', '.....xx.....', '....xxx.....', '....xoxx....', '....xox.....', '.....x......', '....yyyy....', '....yyyy....', '....yyyy....', '....yyyy....', '....yyyy....', '...yyyyyy...'],
  schloss: ['....xxxx....', '...xx..xx...', '...x....x...', '...x....x...', '..xxxxxxxx..', '..xxxxxxxx..', '..xxxooxxx..', '..xxxooxxx..', '..xxxxoxxx..', '..xxxxxxxx..', '............', '............'],
  links: ['............', '......xx....', '.....xxx....', '....xxx.....', '...xxx......', '..xxx.......', '..xxx.......', '...xxx......', '....xxx.....', '.....xxx....', '......xx....', '............'],
  rechts: ['............', '....xx......', '....xxx.....', '.....xxx....', '......xxx...', '.......xxx..', '.......xxx..', '......xxx...', '.....xxx....', '....xxx.....', '....xx......', '............'],
  haken: ['............', '..........x.', '.........xx.', '........xxx.', '.......xxx..', '.x....xxx...', '.xx..xxx....', '.xxxxxx.....', '..xxxx......', '...xx.......', '............', '............'],
  kreuz: ['............', '.xx......xx.', '.xxx....xxx.', '..xxx..xxx..', '...xxxxxx...', '....xxxx....', '....xxxx....', '...xxxxxx...', '..xxx..xxx..', '.xxx....xxx.', '.xx......xx.', '............'],
  neu: ['....xxxx....', '..xxxxxxxx..', '.xxx....xxx.', '.xx......x..', 'xx..........', 'xx.......x..', 'xx......xxx.', 'xx.....xxxxx', '.xx......xx.', '.xxx....xxx.', '..xxxxxxxx..', '....xxxx....'],
};
const urls = new Map<string, string>();
/** Small two-tone pixel icon. */
export function icon(name: string, a = '#fff3df', b = '#ffc65c', size = 24, c3 = '#fff3df') {
  const key = name + a + b + c3; let u = urls.get(key);
  if (!u) { const c = document.createElement('canvas'); c.width = c.height = 12; const g = c.getContext('2d')!; ICONS[name].forEach((r, y) => [...r].forEach((ch, x) => { if (ch === '.') return; g.fillStyle = ch === 'o' ? b : ch === 'y' ? c3 : a; g.fillRect(x, y, 1, 1); })); u = c.toDataURL(); urls.set(key, u); }
  return h('i.mm-icon', { '--u': `url(${u})`, '--s': `${size}px`, 'aria-hidden': 'true' });
}
/** Three candles, the earned ones burn. */
export const kerzenReihe = (n: number, size = 18) => h('span.mm-kerzen', { 'aria-label': `${n} von 3 Kerzen` }, [0, 1, 2].map((i) => (i < n ? icon('kerze', '#ff9a3c', '#fff2b8', size, '#ff8fb0') : icon('kerze', '#00000000', '#00000000', size, '#6a5a94'))));
/** A painted canvas as an element; `z` counts like in pic(). */
export function gemaelde(c: HTMLCanvasElement, z = 1, cls = '') { const e = document.createElement('canvas'); e.width = c.width; e.height = c.height; e.getContext('2d')!.drawImage(c, 0, 0); e.className = `mm-bild ${cls}`; e.style.width = `${c.width * z * 1.85}px`; e.style.setProperty('aspect-ratio', `${c.width} / ${c.height}`); return e; }
