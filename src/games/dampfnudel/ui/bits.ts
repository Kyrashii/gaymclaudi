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
/** A picture out of the atlas; `z` counts in game pixels, so everything keeps the same grain. */
export function pic(sheet: string, z = 1, clip = '', cls = '') { const el = h('i.dn-pic', { '--z': z, 'aria-hidden': 'true' }); if (cls) el.classList.add(cls); put(el, sheet, clip, 0); if (clip) live.add({ el, sheet, clip }); return el; }
export const setClip = (el: HTMLElement, clip: string) => { for (const l of live) if (l.el === el) l.clip = clip; };
let last = 0;
export function animate(t: number) { if (t - last < 0.07 && t >= last) return; last = t; for (const l of live) if (l.el.isConnected) { put(l.el, l.sheet, l.clip, t); l.el.dataset.seen = '1'; } else if (l.el.dataset.seen) live.delete(l); }

const ICONS: Record<string, string[]> = {
  zurueck: ['....x.......', '...xx.......', '..xxxxxxx...', '.xxxxxxxxx..', '..xxxxxxxxx.', '...xx...xxx.', '....x....xx.', '.........xx.', '........xxx.', '...xxxxxxx..', '...xxxxxx...', '............'],
  besen: ['.........xx.', '........xx..', '.......xx...', '......xx....', '....oxx.....', '...oooo.....', '..xxoooo....', '.xxxxoo.....', '.xxxxxx.....', 'xxxxxx......', 'xx.xx.......', '............'],
  tipp: ['...xxxxx....', '..xxxxxxx...', '.xxoxxxxxx..', '.xoxxxxxxx..', '.xxxxxxxxx..', '.xxxxxxxxx..', '..xxxxxxx...', '...xxxxx....', '....ooo.....', '....ooo.....', '.....o......', '............'],
  karte: ['............', '.....x......', '....xx......', '...xxx......', '..xxxxxxxxx.', '.xxxxxxxxxx.', '.xxxxxxxxxx.', '..xxxxxxxxx.', '...xxx......', '....xx......', '.....x......', '............'],
  stern: ['.....xx.....', '.....xx.....', '....xxxx....', 'xxxxxxxxxxxx', 'xxxooxxxxxxx', '.xxoxxxxxxx.', '..xxxxxxxx..', '..xxxxxxxx..', '.xxxxxxxxxx.', '.xxxxxxxxxx.', '.xxxx..xxxx.', '.xx......xx.'],
  herz: ['............', '..xx...xx...', '.xxxx.xxxx..', 'xxoxxxxxxxx.', 'xoxxxxxxxxx.', 'xxxxxxxxxxx.', '.xxxxxxxxx..', '..xxxxxxx...', '...xxxxx....', '....xxx.....', '.....x......', '............'],
  tropfen: ['.....x......', '.....xx.....', '....xxx.....', '...xxxxx....', '...xxxxx....', '..xxxxxxx...', '..xoxxxxx...', '..xoxxxxx...', '..xxooxxx...', '...xxxxx....', '............', '............'],
  schloss: ['....xxxx....', '...xx..xx...', '...x....x...', '...x....x...', '..xxxxxxxx..', '..xxxxxxxx..', '..xxxooxxx..', '..xxxooxxx..', '..xxxxoxxx..', '..xxxxxxxx..', '............', '............'],
  pfeil: ['............', '...xx.......', '...xxxx.....', '...xxxxxx...', '...xxxxxxxx.', '...xxxxxxxx.', '...xxxxxx...', '...xxxx.....', '...xx.......', '............', '............', '............'],
  finger: ['....xx......', '...xooxx....', '...xoox.....', '...xoox.....', '...xooxxx...', '...xooxoxxx.', '.xxxoooooox.', 'xooxooooooox', 'xoooooooooox', '.xooooooooox', '..xoooooooox', '...xxxxxxxx.'],
};
const urls = new Map<string, string>();
/** Small two-tone pixel icon. */
export function icon(name: string, a = '#fff3df', b = '#ffc65c', size = 24) {
  const key = name + a + b; let u = urls.get(key);
  if (!u) { const c = document.createElement('canvas'); c.width = c.height = 12; const g = c.getContext('2d')!; ICONS[name].forEach((r, y) => [...r].forEach((ch, x) => { if (ch === '.') return; g.fillStyle = ch === 'o' ? b : a; g.fillRect(x, y, 1, 1); })); u = c.toDataURL(); urls.set(key, u); }
  return h('i.dn-icon', { '--u': `url(${u})`, '--s': `${size}px`, 'aria-hidden': 'true' });
}
/** Three stamps, the earned ones in gold. */
export const sterne = (b: number, size = 18) => h('span.dn-sterne', null, [1, 2, 4].map((k) => icon('stern', b & k ? '#ffc23d' : '#00000038', b & k ? '#fff2b8' : '#00000038', size)));
