import type { Atlas } from '@kit';

type Kid = Node | string | null | undefined | false;
/** `h('div.a.b', { onclick }, ...)`. Text goes in as text, never as HTML. */
export function h<K extends keyof HTMLElementTagNameMap>(tag: K | `${K}.${string}`, props?: Record<string, unknown> | null, ...kids: (Kid | Kid[])[]): HTMLElementTagNameMap[K] {
  const [name, ...cls] = tag.split('.'), el = document.createElement(name) as HTMLElementTagNameMap[K];
  if (cls.length) el.className = cls.join(' ');
  for (const [k, v] of Object.entries(props ?? {})) {
    if (v === undefined || v === null || v === false) continue;
    if (k.startsWith('--')) el.style.setProperty(k, String(v));
    else if (k.startsWith('on') || k === 'disabled') (el as unknown as Record<string, unknown>)[k] = v;
    else el.setAttribute(k, v === true ? '' : String(v));
  }
  el.append(...kids.flat().filter((x): x is Node | string => !!x || x === ''));
  return el;
}

/** Cuts pictures out of the atlas for the menus. */
export class Pictures {
  private made = new Map<string, string>();
  constructor(private atlas: Atlas) {}
  /** One frame as an element, `zoom` CSS pixels per art pixel. Several sheets with one pivot are stacked. */
  of(sheets: string | string[], zoom = 1, clip = 'idle', cls = '') {
    const list = [sheets].flat(), frames = list.map((s) => this.atlas.look(s, clip, 0).frame), key = frames.join();
    const sizes = frames.map((f) => this.atlas.size(f)), l = Math.max(...sizes.map((s) => s.ox)), t = Math.max(...sizes.map((s) => s.oy)), w = l + Math.max(...sizes.map((s) => s.w - s.ox)), ht = t + Math.max(...sizes.map((s) => s.h - s.oy));
    let url = this.made.get(key);
    if (!url) {
      const c = document.createElement('canvas'), g = c.getContext('2d')!; c.width = w; c.height = ht;
      frames.forEach((f, i) => { const j = this.atlas.json.frames, s = sizes[i]; g.drawImage(this.atlas.color, j[f * 6], j[f * 6 + 1], s.w, s.h, l - s.ox, t - s.oy, s.w, s.h); });
      this.made.set(key, (url = c.toDataURL()));
    }
    return h(`img.pp-pic${cls ? `.${cls}` : ''}`, { src: url, alt: '', width: Math.round(w * zoom), height: Math.round(ht * zoom), draggable: 'false' });
  }
}
