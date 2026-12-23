import type { AtlasJson } from '@kit';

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
  /** `zoom` is CSS pixels per sprite pixel; `box` centres the sprite in a square of that many CSS pixels. */
  pic(sheet: string, zoom = 2, o: { box?: number; clip?: string; cls?: string } = {}) {
    const f = this.json.frames, i = this.frame(sheet, o.clip), [x, y, w, h] = [f[i], f[i + 1], f[i + 2], f[i + 3]];
    let z = zoom; if (o.box) while (z > 0.5 && Math.max(w, h) * z > o.box) z -= 0.5;
    const e = el('i', `cz-pic ${o.cls ?? ''}`), s = e.style;
    s.width = `${w * z}px`; s.height = `${h * z}px`; s.backgroundImage = `url(${this.url})`; s.backgroundPosition = `${-x * z}px ${-y * z}px`; s.backgroundSize = `${this.json.w * z}px ${this.json.h * z}px`;
    if (!o.box) return e;
    const b = el('span', 'cz-box', e); b.style.width = b.style.height = `${o.box}px`; return b;
  }
}
