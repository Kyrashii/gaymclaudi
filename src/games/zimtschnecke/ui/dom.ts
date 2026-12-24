import type { AtlasJson } from '@kit';
import { FORMS, look, type House } from '../sim/haus';

export type Kid = Node | string | number | null | false | undefined;
export function el<K extends keyof HTMLElementTagNameMap>(tag: K, cls = '', ...kids: Kid[]): HTMLElementTagNameMap[K] {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  e.append(...kids.filter((k) => k !== null && k !== undefined && k !== false).map((k) => (typeof k === 'number' ? String(k) : (k as Node | string))));
  return e;
}
/** Shows sprites from the game's atlas in HTML, so menus need no pictures of their own. */
export class Pictures {
  constructor(private json: AtlasJson, private url: string) {}
  frame(sheet: string, clip?: string, row = 0, n = 0) { const s = this.json.sheets[sheet], c = clip ? s.clips[clip] : Object.values(s.clips)[0]; return c.frames[row][n] * 6; }
  /** Body and crown of a house cake, stacked the way the kitchen draws them. */
  house(h: Pick<House, 'form' | 'glaze' | 'deco'>, zoom: number, small = false): HTMLElement {
    const f = this.json.frames, z = small ? 'm' : 'd', unit = small ? 11 : 19, layers = [[`${z}h-${h.form}-${h.glaze}`, 0], [`${z}k-${h.deco}`, FORMS[h.form].top * 0.83 * unit]].map(([name, up]) => { const i = this.frame(name as string); return { name: name as string, x: -f[i + 4], y: -f[i + 5] - Math.round(up as number), w: f[i + 2], h: f[i + 3] }; });
    const x0 = Math.min(...layers.map((l) => l.x)), y0 = Math.min(...layers.map((l) => l.y)), w = Math.max(...layers.map((l) => l.x + l.w)) - x0, t = Math.max(...layers.map((l) => l.y + l.h)) - y0;
    const box = el('i', 'cz-cake', ...layers.map((l) => { const p = this.pic(l.name, zoom); p.style.left = `${(l.x - x0) * zoom}px`; p.style.top = `${(l.y - y0) * zoom}px`; return p; }));
    box.style.width = `${w * zoom}px`; box.style.height = `${t * zoom}px`; return box;
  }
  /** `zoom` is CSS pixels per sprite pixel; `box` centres the sprite in a square of that many CSS pixels. */
  pic(sheet: string, zoom = 2, o: { box?: number; clip?: string; cls?: string } = {}) {
    if (sheet === 'd-haus' || sheet === 'm-haus') {
      const make = (n: number) => this.house(look, n, sheet[0] === 'm'); let z = zoom, e = make(z);
      if (!o.box) return e;
      while (z > 0.5 && Math.max(parseFloat(e.style.width), parseFloat(e.style.height)) > o.box) e = make((z -= 0.5));
      if (o.cls) e.className += ` ${o.cls}`;
      const b = el('span', 'cz-box', e); b.style.width = b.style.height = `${o.box}px`; return b;
    }
    const f = this.json.frames, i = this.frame(sheet, o.clip), [x, y, w, h] = [f[i], f[i + 1], f[i + 2], f[i + 3]];
    let z = zoom; if (o.box) while (z > 0.5 && Math.max(w, h) * z > o.box) z -= 0.5;
    const e = el('i', `cz-pic ${o.cls ?? ''}`), s = e.style;
    s.width = `${w * z}px`; s.height = `${h * z}px`; s.backgroundImage = `url(${this.url})`; s.backgroundPosition = `${-x * z}px ${-y * z}px`; s.backgroundSize = `${this.json.w * z}px ${this.json.h * z}px`;
    if (!o.box) return e;
    const b = el('span', 'cz-box', e); b.style.width = b.style.height = `${o.box}px`; return b;
  }
}
