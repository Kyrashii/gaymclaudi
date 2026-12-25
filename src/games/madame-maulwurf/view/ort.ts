import { hash2 } from '@kit';
import { naechsterTeil, teilKerzen, type Stand } from '../progress';
import { ORTE } from '../sim/orte';
import type { Bild } from './bild';
import { horizont, LAENDER, maleLand, vorn } from './gelaende';

/** A place of the journey: the wagon, Mathilde, Herr Hirsch and four guests who want to know something. */
export class Ortbild {
  private land!: HTMLCanvasElement; private zeit = 0; froh = -1; private frohT = 0;
  /** Feet of the guests and of the wagon. */ gast: { x: number; y: number }[] = []; wagen = { x: 0, y: 0 }; mathilde = { x: 0, y: 0 };
  constructor(private b: Bild, readonly ort: number, private s: () => Stand, private leer = false) { this.layout(); }
  layout() {
    const { b } = this, { w, h } = b, H = horizont(w, h), unten = h - b.css(this.leer ? 20 : 100) - b.view.safe.bottom / b.s; this.land = maleLand(b, ORTE[this.ort].id, w, h);
    if (b.breit) { const x0 = w * 0.43, x1 = w - 26 - b.view.safe.right / b.s, y = unten - b.css(6); this.gast = [0, 1, 2, 3].map((i) => ({ x: x0 + ((x1 - x0) * i) / 3, y: y - (i % 2 ? 0 : 7) })); this.wagen = { x: w * 0.17 + 14, y: H + (h - H) * 0.62 }; this.mathilde = { x: w * 0.3, y: H + (h - H) * 0.82 }; }
    else { const y2 = unten - b.css(4), y0 = H + Math.min(76, (h - H) * 0.24), y1 = y0 + (y2 - y0) * 0.53; this.gast = [{ x: w * 0.24, y: y1 }, { x: w * 0.76, y: y1 + 5 }, { x: w * 0.27, y: y2 }, { x: w * 0.73, y: y2 + 3 }]; this.wagen = { x: w * 0.36, y: y0 }; this.mathilde = { x: w * 0.68, y: y0 + 8 }; }
    if (this.leer) { this.mathilde = b.breit ? { x: w * 0.7, y: h * 0.86 } : { x: w * 0.68, y: h * 0.7 }; this.wagen = b.breit ? { x: w * 0.52, y: h * 0.78 } : { x: w * 0.36, y: h * 0.67 }; }
  }
  freu(i: number) { this.froh = i; this.frohT = 2.6; }
  update(dt: number) { this.zeit += dt; if (this.frohT > 0 && (this.frohT -= dt) <= 0) this.froh = -1; }
  private schatten(x: number, y: number, r: number) { const { g } = this.b; g.globalAlpha = 0.2; g.fillStyle = '#2a1a4a'; g.beginPath(); g.ellipse(x, y - 1.5, r, r * 0.24, 0, 0, 7); g.fill(); g.globalAlpha = 1; }
  render() {
    const { b, zeit: t, wagen: v, mathilde: m } = this, s = this.s(), { g } = b, o = ORTE[this.ort]; b.anfang(); g.drawImage(this.land, 0, 0);
    const hut = s.hut === 'omas' ? 'mathilde' : `mathilde-${s.hut}`;
    this.schatten(v.x, v.y, 32); b.figur('wagen', 'idle', 0, v.x, v.y); const hx = v.x - (b.breit ? 44 : 46);
    g.strokeStyle = '#8a5a3a'; g.lineWidth = 1.4; g.beginPath(); g.moveTo(hx + 8, v.y - 15); g.quadraticCurveTo(hx + 18, v.y - 8, v.x - 26, v.y - 14); g.stroke();
    this.schatten(hx, v.y + 3, 12); b.figur('g-hirsch', 'idle', t * 0.8, hx, v.y + 3); this.schatten(m.x, m.y, 20); b.figur(hut, this.froh >= 0 ? 'froh' : 'idle', t, m.x, m.y);
    if (!this.leer) for (const i of [0, 1, 2, 3]) {
      const p = this.gast[i], q = o.gaeste[i], teil = naechsterTeil(s, this.ort, i), flip = p.x > b.w / 2;
      [[-1, -4], [1, -2], [1, -21]].forEach(([dx, dy], k) => { if (!teilKerzen(s, this.ort, i, k)) return; const d = `d-${q.teile[k].ding}`, x = p.x + dx * (b.breit ? 20 : 27) * (flip ? -1 : 1), y = p.y + dy - (k === 2 ? 4 : 0); this.schatten(x, y, 9); b.figur(d, 'idle', 0, x, y, { k: 0.75 }); });
      this.schatten(p.x, p.y, 13); b.figur(`g-${q.id}`, this.froh === i || (teil > 2 && (t + i * 1.7) % 7 < 1.2) ? 'froh' : teil < 3 && (t + i * 2.3) % 6 < 2 ? 'frage' : 'idle', t + i * 0.37, p.x, p.y, { flip });
      if (teil < 3) this.blase(p.x + (flip ? -15 : 15), p.y - 62 + Math.sin(t * 2.4 + i) * 1.5);
    }
    this.luft(); vorn(b, o.id, b.w, b.h, this.leer ? 0 : b.css(b.breit ? 0 : 82));
  }
  /** Somebody has a question. */
  private blase(x: number, y: number) { const { g } = this.b, r = (f: string, a: number, c: number, d: number, e: number) => { g.fillStyle = f; g.fillRect(this.b.rund(x + a), this.b.rund(y + c), d, e); }; r('#5a4468', -7, -8, 14, 16); r('#5a4468', -8, -7, 16, 14); r('#fff6e2', -6, -7, 12, 14); r('#fff6e2', -7, -6, 14, 12); r('#5a4468', -1, 7, 3, 3); r('#fff6e2', 0, 6, 1, 3); r('#e0508a', -3, -5, 6, 2); r('#e0508a', 2, -4, 2, 4); r('#e0508a', -1, -1, 4, 2); r('#e0508a', -1, 0, 2, 2); r('#e0508a', -1, 4, 2, 2); r('#e0508a', -4, -4, 2, 2); }
  /** Petals, snow, sparks: something always drifts by. */
  private luft() {
    const { g, w, h } = this.b, a = LAENDER[ORTE[this.ort].id].art, t = this.zeit;
    for (let i = 0; i < 16; i++) {
      const u = hash2(i, 1), v = hash2(i, 2), q = hash2(i, 3);
      if (a === 'schnee') { g.fillStyle = '#ffffff'; g.fillRect(this.b.rund((u * w + Math.sin(t * 0.7 + i) * 8 + w) % w), this.b.rund((v * h + t * (10 + q * 9)) % h), 1 + (i % 2), 1 + (i % 2)); }
      else if (a === 'nacht' || a === 'sterne') { const x = u * w + Math.sin(t * 0.5 + i * 2) * 14, y = h * 0.3 + v * h * 0.6 + Math.cos(t * 0.6 + i) * 9; g.globalAlpha = Math.max(0, Math.sin(t * 1.6 + i * 3)) * 0.9; g.fillStyle = a === 'nacht' ? '#e8ff7a' : '#cfc4ff'; g.fillRect(this.b.rund(x), this.b.rund(y), 2, 2); g.globalAlpha = 1; }
      else if (i < 10) { const f = a === 'fest' ? ['#ff7f9f', '#ffe27a', '#8fe0d0'][i % 3] : a === 'platz' ? '#ffffff' : ['#ffb0d0', '#ffffff', '#fff0a0'][i % 3], x = (u * w + t * (6 + q * 8)) % (w + 10) - 5, y = (v * h + t * (5 + q * 5) + Math.sin(t + i) * 5) % h; g.fillStyle = f; g.fillRect(this.b.rund(x), this.b.rund(y), Math.sin(t * 3 + i) > 0 ? 2 : 1, 1.5); }
    }
  }
}
