import { TAU } from '@kit';
import type { Bild } from './bild';

interface Teil { x: number; y: number; vx: number; vy: number; g: number; t: number; dauer: number; f: string; art: 'punkt' | 'stern' | 'schnipsel' | 'ring'; r: number }
/** Sparks, confetti and little words over everything else. */
export class Fx {
  private teile: Teil[] = [];
  private worte: { x: number; y: number; t: number; text: string; f: string }[] = [];
  constructor(private b: Bild) {}
  leer() { this.teile = []; this.worte = []; }
  funken(x: number, y: number, f: string[], n = 8, kraft = 40) { for (let i = 0; i < n; i++) { const a = Math.random() * TAU, v = kraft * (0.4 + Math.random() * 0.8); this.teile.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 12, g: 70, t: 0, dauer: 0.35 + Math.random() * 0.35, f: f[i % f.length], art: i % 3 ? 'punkt' : 'stern', r: Math.random() * TAU }); } }
  ring(x: number, y: number, f: string) { this.teile.push({ x, y, vx: 0, vy: 0, g: 0, t: 0, dauer: 0.4, f, art: 'ring', r: 0 }); }
  jubel(n = 60) { const f = ['#ff7f9f', '#ffd25a', '#7fd0f0', '#8fe08a', '#c8a0ff']; for (let i = 0; i < n; i++) this.teile.push({ x: Math.random() * this.b.w, y: -5 - Math.random() * 50, vx: (Math.random() - 0.5) * 24, vy: 40 + Math.random() * 40, g: 12, t: 0, dauer: 3.4 + Math.random(), f: f[i % 5], art: 'schnipsel', r: Math.random() * TAU }); }
  wort(x: number, y: number, text: string, f = '#fff6d8') { this.worte.push({ x, y, t: 0, text, f }); if (this.worte.length > 4) this.worte.shift(); }
  update(dt: number) {
    for (const p of this.teile) { p.t += dt; p.vy += p.g * dt; p.x += p.vx * dt; p.y += p.vy * dt; if (p.art !== 'schnipsel') { p.vx *= 0.96; p.vy *= 0.97; } }
    this.teile = this.teile.filter((p) => p.t < p.dauer); for (const w of this.worte) w.t += dt; this.worte = this.worte.filter((w) => w.t < 1.1);
  }
  render() {
    const { g } = this.b;
    for (const p of this.teile) {
      const u = p.t / p.dauer, x = this.b.rund(p.x), y = this.b.rund(p.y); g.fillStyle = p.f; g.globalAlpha = p.art === 'schnipsel' ? Math.min(1, (1 - u) * 4) : 1;
      if (p.art === 'punkt') { const s = u < 0.5 ? 2 : 1; g.fillRect(x, y, s, s); } else if (p.art === 'stern') { if (u < 0.6) { g.fillRect(x - 1, y, 3, 1); g.fillRect(x, y - 1, 1, 3); } else g.fillRect(x, y, 1, 1); } else if (p.art === 'schnipsel') { const s = Math.abs(Math.sin(p.r + p.t * 7)); g.fillRect(x, y, 3, Math.max(1, s * 3)); } else { g.globalAlpha = 1 - u; g.strokeStyle = p.f; g.lineWidth = 1.5 * (1 - u) + 0.5; g.beginPath(); g.arc(x, y, 6 + u * 24, 0, TAU); g.stroke(); }
    }
    g.globalAlpha = 1; g.textAlign = 'center'; g.font = '13px Jersey';
    for (const w of this.worte) { const y = w.y - 14 * (1 - (1 - Math.min(1, w.t * 2)) ** 3); g.globalAlpha = Math.min(1, (1.1 - w.t) * 3); g.fillStyle = '#2a1a48'; for (const [dx, dy] of [[-1, 0], [1, 0], [0, -1], [0, 1], [0, 2]]) g.fillText(w.text, w.x + dx, y + dy); g.fillStyle = w.f; g.fillText(w.text, w.x, y); }
    g.globalAlpha = 1;
  }
}
