import { RICHTUNGEN, type Drehding } from '../sim/dinge';
import { bild } from '../view/bilder';
import { h, nurZiehen } from './bits';

/** A thing to turn round with the thumb. `gefunden` fires once the secret side has been looked at for a moment. */
export function drehteller(ding: Drehding, seite: number, schon: boolean, o: { gefunden(): void; ruck(): void }) {
  let lage = schon ? seite : 0, fest = 0, gemeldet = schon, start: { x: number; lage: number } | null = null, vel = 0, raf = 0, letzt = 0, bewegt = false;
  const b = h('i.dd-dreh', { 'aria-hidden': 'true', style: `background-image: url("${bild.dreh(ding)}")` }), hand = h('i.dd-hand', { 'aria-hidden': 'true' }), el = h('div.dd-teller', { role: 'slider', tabindex: '0', 'aria-label': 'Drehen', 'aria-valuemin': 0, 'aria-valuemax': RICHTUNGEN - 1, 'aria-valuenow': 0 }, h('i.dd-scheibe', { 'aria-hidden': 'true' }), b, schon ? null : hand);
  const rund = (n: number) => ((Math.round(n) % RICHTUNGEN) + RICHTUNGEN) % RICHTUNGEN, nah = () => { const d = Math.abs(rund(lage) - seite); return Math.min(d, RICHTUNGEN - d) <= 1; };
  let alt = -1;
  const mal = () => { const i = rund(lage); if (i !== alt) { if (alt >= 0) o.ruck(); alt = i; b.style.setProperty('--i', String(i)); el.setAttribute('aria-valuenow', String(i)); } el.classList.toggle('nah', nah() && !gemeldet); };
  const lauf = (t: number) => {
    const dt = Math.min(0.05, (t - (letzt || t)) / 1000); letzt = t;
    if (!start && Math.abs(vel) > 0.4) { lage += vel * dt; vel *= Math.exp(-4 * dt); }
    if (nah() && bewegt) fest += dt; else fest = 0;
    if (!gemeldet && fest > 0.32) { gemeldet = true; vel = 0; lage = seite; start = null; el.classList.add('fund'); o.gefunden(); }
    mal(); if (el.isConnected || !letzt) raf = requestAnimationFrame(lauf);
  };
  const an = (e: PointerEvent) => { e.preventDefault(); start = { x: e.clientX, lage }; vel = 0; hand.remove(); try { el.setPointerCapture(e.pointerId); } catch { /* synthetic event */ } };
  const zieh = (e: PointerEvent) => { if (!start) return; const neu = start.lage + (e.clientX - start.x) / 17; if (Math.abs(neu - lage) > 0.01) bewegt = true; vel = vel * 0.6 + (neu - lage) * 60 * 0.4; lage = neu; mal(); };
  const aus = () => { if (start) vel = Math.max(-26, Math.min(26, vel)); start = null; };
  el.addEventListener('pointerdown', an); el.addEventListener('pointermove', zieh); el.addEventListener('pointerup', aus); el.addEventListener('pointercancel', aus);
  el.addEventListener('keydown', (e) => { const d = e.key === 'ArrowLeft' ? -1 : e.key === 'ArrowRight' ? 1 : 0; if (d) { bewegt = true; lage += d; hand.remove(); mal(); } });
  mal(); raf = requestAnimationFrame(lauf); void raf; return nurZiehen(el);
}
