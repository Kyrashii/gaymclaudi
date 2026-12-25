import type { Spur } from '../sim/typen';
import { ding, h, nurZiehen } from './bits';

interface Ruf { gefunden(): void; ruck(): void }
const FARBEN = { schnee: ['#ffffff', '#eaf0fd', '#d5e1f6'], staub: ['#b5a69c', '#a3948b', '#8f8079'], eis: ['#d9f1fb', '#bfe3f5', '#a3d2ec'], russ: ['#4d4452', '#3b3441', '#2b2531'] } as const;
const N = 72, MITTE = N / 2;
const laerm = (x: number, y: number) => { const n = Math.sin(x * 12.9898 + y * 78.233) * 43758.5453; return n - Math.floor(n); };

/** Something under snow, dust, ice or soot. Rubbing with a thumb brings it out. */
export function wischtuch(w: NonNullable<Spur['wisch']>, schon: boolean, o: Ruf) {
  const c = h('canvas', { 'aria-hidden': 'true' }), g = c.getContext('2d')!; c.width = c.height = N;
  const el = h('div.dd-wisch', { role: 'button', tabindex: '0', 'aria-label': 'Freiwischen' }, h('div', null, ding(w.ding, 'gross'), schon ? null : c), schon ? null : h('i.dd-hand', { 'aria-hidden': 'true' }));
  if (schon) return el;
  const F = FARBEN[w.decke];
  for (let y = 0; y < N; y += 2) for (let x = 0; x < N; x += 2) {
    const r = Math.hypot(x + 1 - MITTE, y + 1 - MITTE), a = Math.atan2(y - MITTE, x - MITTE); if (r > 32 + Math.sin(a * 5) * 1.6 + Math.sin(a * 9 + 1) * 1.2) continue;
    const t = Math.sin(x * 0.17 + Math.sin(y * 0.13) * 2) + Math.sin(y * 0.21 + x * 0.05) + laerm(x, y) * 1.1; g.fillStyle = F[t > 1.1 ? 0 : t > -0.1 ? 1 : 2]; g.fillRect(x, y, 2, 2);
  }
  let fertig = false, alt: [number, number] | null = null; const frei = new Set<number>(), kern: number[] = [];
  for (let y = 0; y < N; y += 3) for (let x = 0; x < N; x += 3) if (Math.hypot(x - MITTE, y - MITTE) < 24) kern.push(y * N + x);
  const reib = (x: number, y: number) => {
    for (let j = -9; j <= 9; j++) for (let i = -9; i <= 9; i++) { const r = Math.hypot(i, j); if (r < 6.5 || (r < 9 && laerm(x + i, y + j) > 0.45)) g.clearRect(Math.round(x + i), Math.round(y + j), 1, 1); }
    for (const k of kern) if (Math.hypot((k % N) - x, Math.floor(k / N) - y) < 8) frei.add(k);
    if (!fertig && frei.size > kern.length * 0.74) { fertig = true; el.classList.add('fund'); el.querySelector('.dd-hand')?.remove(); setTimeout(() => c.remove(), 420); o.gefunden(); }
  };
  const strich = (e: PointerEvent) => {
    const b = c.getBoundingClientRect(), x = ((e.clientX - b.left) / b.width) * N, y = ((e.clientY - b.top) / b.height) * N, [ax, ay] = alt ?? [x, y], n = Math.max(1, Math.ceil(Math.hypot(x - ax, y - ay) / 4));
    for (let i = 1; i <= n; i++) reib(ax + ((x - ax) * i) / n, ay + ((y - ay) * i) / n); alt = [x, y]; o.ruck();
  };
  el.addEventListener('pointerdown', (e) => { e.preventDefault(); if (fertig) return; el.querySelector('.dd-hand')?.remove(); try { el.setPointerCapture(e.pointerId); } catch { /* synthetic event */ } alt = null; strich(e); });
  el.addEventListener('pointermove', (e) => { if (alt && !fertig) strich(e); });
  for (const t of ['pointerup', 'pointercancel'] as const) el.addEventListener(t, () => { alt = null; });
  let zeile = 14; el.addEventListener('keydown', (e) => { if ((e.key !== 'Enter' && e.key !== ' ') || fertig) return; e.preventDefault(); for (let x = 8; x < N - 8; x += 5) reib(x, zeile); o.ruck(); zeile = zeile > 58 ? 14 : zeile + 9; });
  return nurZiehen(el);
}

/** Scraps of paper that want to be a page again. Every scrap snaps in where it belongs. */
export function schnipsel(r: NonNullable<Spur['riss']>, schon: boolean, o: Ruf) {
  const W = 228, H = 150, S = 3, Z = 2, tisch = h('div.dd-blattganz', { style: `width:${W}px;height:${H}px` }), el = h('div.dd-riss', { role: 'button', tabindex: '0', 'aria-label': 'Schnipsel zusammensetzen' }, tisch);
  const seite = h('canvas', null), g = seite.getContext('2d')!; seite.width = W * 2; seite.height = H * 2;
  let schrift = 'sans-serif';
  const male = () => {
    g.setTransform(2, 0, 0, 2, 0, 0); g.fillStyle = '#fff6e2'; g.fillRect(0, 0, W, H); g.fillStyle = '#eadbb9'; for (let y = 24; y < H; y += 24) g.fillRect(8, y + 6, W - 16, 1);
    g.fillStyle = '#4a3548'; g.textAlign = 'center'; g.textBaseline = 'middle'; const n = r.zeilen.length;
    r.zeilen.forEach((z, i) => { let px = 25; do g.font = `${px--}px ${schrift}`; while (g.measureText(z).width > W - 18 && px > 12); g.fillText(z, W / 2, H / 2 + (i - (n - 1) / 2) * Math.min(32, (H - 20) / n)); });
  };
  // The page knows its own font only once it is part of the document.
  const lesbar = (dann: () => void) => requestAnimationFrame(() => { schrift = getComputedStyle(el).fontFamily || schrift; void (document.fonts?.load(`20px ${schrift}`) ?? Promise.resolve()).then(() => { male(); dann(); }); });
  male();
  if (schon) { lesbar(() => {}); seite.style.cssText = `width:${W}px;height:${H}px`; tisch.append(seite); el.classList.add('ganz'); return el; }
  // Torn edges are shared by neighbours, so the scraps fit exactly.
  const zack = (ax: number, ay: number, bx: number, by: number, s: number) => Array.from({ length: 7 }, (_, i): [number, number] => { const t = i / 6, q = i && i < 6 ? (laerm(s * 7.3 + i, s) - 0.5) * 15 : 0, l = Math.hypot(bx - ax, by - ay); return [ax + (bx - ax) * t - ((by - ay) / l) * q, ay + (by - ay) * t + ((bx - ax) / l) * q]; });
  const cw = W / S, ch = H / Z, senk = (i: number, j: number) => (i === 0 || i === S ? [[i * cw, j * ch], [i * cw, (j + 1) * ch]] : zack(i * cw, j * ch, i * cw, (j + 1) * ch, 3 + i * 5 + j)) as [number, number][], waag = (i: number, j: number) => (j === 0 || j === Z ? [[i * cw, j * ch], [(i + 1) * cw, j * ch]] : zack(i * cw, j * ch, (i + 1) * cw, j * ch, 40 + i * 3 + j)) as [number, number][];
  const plaetze = [4, 3, 1, 5, 0, 2], teile = Array.from({ length: S * Z }, (_, n) => {
    const i = n % S, j = Math.floor(n / S), pfad = [...waag(i, j), ...senk(i + 1, j), ...[...waag(i, j + 1)].reverse(), ...[...senk(i, j)].reverse()], c = h('canvas', null), k = c.getContext('2d')!, p = plaetze[n], rand = 12;
    c.width = (cw + rand * 2) * 2; c.height = (ch + rand * 2) * 2; c.style.cssText = `width:${cw + rand * 2}px;height:${ch + rand * 2}px;left:${i * cw - rand}px;top:${j * ch - rand}px`;
    const mal = () => { k.setTransform(2, 0, 0, 2, 0, 0); k.clearRect(0, 0, c.width, c.height); k.save(); k.translate(rand - i * cw, rand - j * ch); k.beginPath(); pfad.forEach(([x, y]) => k.lineTo(x, y)); k.closePath(); k.clip(); k.drawImage(seite, 0, 0, W, H); k.restore(); k.save(); k.translate(rand - i * cw, rand - j * ch); k.strokeStyle = '#c9ab7c'; k.lineWidth = 1.2; k.stroke(); k.restore(); };
    mal(); tisch.append(c); return { c, mal, hx: (i + 0.5) * cw, hy: (j + 0.5) * ch, sx: p % S, sy: Math.floor(p / S), x: 0, y: 0, w: (laerm(n, 5) - 0.5) * 34, da: false };
  });
  lesbar(() => teile.forEach((t) => t.mal()));
  const setz = (t: (typeof teile)[number]) => { t.c.style.transform = `translate(${t.x}px, ${t.y}px) rotate(${t.w}deg)`; t.c.dataset.x = String(t.hx + t.x); t.c.dataset.y = String(t.hy + t.y); t.c.dataset.hx = String(t.hx); t.c.dataset.hy = String(t.hy); t.c.classList.toggle('da', t.da); };
  /** How much bigger the page is shown on a large screen. */
  let mass = 1;
  const streu = () => { const b = el.getBoundingClientRect(); if (!b.width) return void requestAnimationFrame(streu); mass = Math.max(1, Math.min(2.2, b.width / (W * 1.75), b.height / (H * 2.3))); tisch.style.transform = `scale(${mass})`; const lx = Math.min(b.width / mass / 2 - 58, W * 0.62), ly = Math.min(b.height / mass / 2 - 54, H * 0.62); for (const t of teile) { t.x = W / 2 + (t.sx - 1) * lx - t.hx; t.y = H / 2 + (t.sy - 0.5) * 2 * ly * 0.92 + (t.sx === 1 ? (t.sy ? 6 : -6) : 0) - t.hy; setz(t); } };
  requestAnimationFrame(streu);
  let hand: (typeof teile)[number] | null = null, start = { x: 0, y: 0 }, oben = 1;
  const pruef = (t: (typeof teile)[number], weit = 24) => { if (Math.hypot(t.x, t.y) > weit) return; t.x = t.y = t.w = 0; t.da = true; t.c.style.zIndex = '0'; setz(t); o.ruck(); if (teile.every((q) => q.da)) { el.classList.add('ganz'); setTimeout(() => o.gefunden(), 260); } };
  el.addEventListener('pointerdown', (e) => {
    e.preventDefault(); const b = tisch.getBoundingClientRect(), x = (e.clientX - b.left) / mass, y = (e.clientY - b.top) / mass;
    const nah = teile.filter((t) => !t.da).map((t) => ({ t, d: Math.hypot(t.hx + t.x - x, t.hy + t.y - y) - Number(t.c.style.zIndex || 0) * 0.01 })).sort((p, q) => p.d - q.d)[0]; if (!nah || nah.d > 58) return;
    hand = nah.t; hand.w = 0; hand.c.style.zIndex = String(++oben); hand.c.classList.add('hand'); start = { x: e.clientX / mass - hand.x, y: e.clientY / mass - hand.y }; try { el.setPointerCapture(e.pointerId); } catch { /* synthetic event */ } setz(hand);
  });
  el.addEventListener('pointermove', (e) => { if (!hand) return; hand.x = e.clientX / mass - start.x; hand.y = e.clientY / mass - start.y; setz(hand); });
  for (const t of ['pointerup', 'pointercancel'] as const) el.addEventListener(t, () => { if (!hand) return; const q = hand; hand = null; q.c.classList.remove('hand'); pruef(q); });
  el.addEventListener('keydown', (e) => { if (e.key !== 'Enter' && e.key !== ' ') return; const t = teile.find((q) => !q.da); if (t) { e.preventDefault(); pruef(t, 9999); } });
  return nurZiehen(el);
}
