import type { AtlasJson } from '@kit';

export type Kid = Node | string | number | null | false | undefined;
export function el<K extends keyof HTMLElementTagNameMap>(tag: K, cls = '', ...kids: Kid[]): HTMLElementTagNameMap[K] {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  e.append(...kids.filter((k) => k !== null && k !== undefined && k !== false).map((k) => (typeof k === 'number' ? k.toLocaleString('de') : (k as Node | string))));
  return e;
}
interface Live { box: HTMLElement; inner: HTMLElement; frames: number[]; fps: number; zoom: number; n: number }
/** Shows sprites from the game's atlas in HTML, so menus need no pictures of their own. */
export class Pictures {
  private live: Live[] = []; private time = 0;
  constructor(private json: AtlasJson, private url: string) {}
  private frames(sheet: string, clip?: string) { const s = this.json.sheets[sheet], c = clip ? s.clips[clip] : Object.values(s.clips)[0]; return { list: c.frames[0], fps: c.fps }; }
  private paint(e: HTMLElement, frame: number, z: number) {
    const f = this.json.frames, i = frame * 6, s = e.style;
    s.width = `${f[i + 2] * z}px`; s.height = `${f[i + 3] * z}px`; s.backgroundImage = `url(${this.url})`; s.backgroundPosition = `${-f[i] * z}px ${-f[i + 1] * z}px`; s.backgroundSize = `${this.json.w * z}px ${this.json.h * z}px`;
  }
  /** `zoom` is CSS pixels per sprite pixel; `box` centres the sprite in a square of that many CSS pixels and shrinks it until it fits. */
  pic(sheet: string, zoom = 2, o: { box?: number; clip?: string; cls?: string } = {}) {
    const f = this.json.frames, i = this.frames(sheet, o.clip).list[0], [w, h] = [f[i * 6 + 2], f[i * 6 + 3]]; let z = zoom;
    if (o.box) while (z > 0.5 && Math.max(w, h) * z > o.box) z -= 0.5;
    const e = el('i', `og-pic ${o.cls ?? ''}`); this.paint(e, i, z); if (!o.box) return e;
    const b = el('span', 'og-box', e); b.style.width = b.style.height = `${o.box}px`; return b;
  }
  /** The same, but alive: the frames play as long as the element is on the page. */
  anim(sheet: string, zoom: number, o: { clip?: string; max?: number; cls?: string } = {}) {
    const f = this.json.frames, { list, fps } = this.frames(sheet, o.clip), all = list.map((n) => f.slice(n * 6, n * 6 + 6)), x0 = Math.min(...all.map((q) => -q[4])), y0 = Math.min(...all.map((q) => -q[5])), w = Math.max(...all.map((q) => q[2] - q[4])) - x0, h = Math.max(...all.map((q) => q[3] - q[5])) - y0; let z = zoom;
    if (o.max) while (z > 0.5 && Math.max(w, h) * z > o.max) z -= 0.5;
    const inner = el('i', 'og-pic'), box = el('span', `og-live ${o.cls ?? ''}`, inner); box.style.width = `${w * z}px`; box.style.height = `${h * z}px`; box.dataset.x = String(x0); box.dataset.y = String(y0);
    const l: Live = { box, inner, frames: list, fps, zoom: z, n: -1 }; this.live.push(l); this.show(l); return box;
  }
  private show(l: Live) {
    const n = Math.floor(this.time * l.fps) % l.frames.length; if (n === l.n) return; l.n = n;
    const f = this.json.frames, i = l.frames[n] * 6; this.paint(l.inner, l.frames[n], l.zoom); l.inner.style.left = `${(-f[i + 4] - Number(l.box.dataset.x)) * l.zoom}px`; l.inner.style.top = `${(-f[i + 5] - Number(l.box.dataset.y)) * l.zoom}px`;
  }
  tick(dt: number) { this.time += dt; if (!this.live.length) return; this.live = this.live.filter((l) => l.box.isConnected || l.n < 0); for (const l of this.live) this.show(l); }
}
