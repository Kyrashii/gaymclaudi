import { ITEMS, RACERS } from '../sim/data';
import { tierOf } from '../sim/kart';
import { starsFor } from '../sim/missions';
import type { Race } from '../sim/race';
import type { Controls } from '../control';
import type { Pane } from '../pane';
import { clock } from '../progress';
import type { Pictures } from './ui';
import { mapShape, type MapShape } from './map';

export const star = '<svg class="pf-star" viewBox="0 0 16 16"><path d="M8 1.200l2.100 4.500 4.900.600-3.600 3.400 1 4.900L8 12.200l-4.400 2.400 1-4.900L1 6.300l4.900-.600z"/></svg>';
/** Three stars, the first `n` of them lit. */
export const stars = (n: number, more = '') => `<span class="pf-stars ${more}" aria-label="${n} von 3 Sternen">${[0, 1, 2].map((i) => star.replace('pf-star', `pf-star${i < n ? ' on' : ''}" style="--i:${i}`)).join('')}</span>`;

/** Everything one player reads while driving. */
export class Hud {
  private hud = document.createElement('div');
  private el: Record<string, HTMLElement> = {}; private last: Record<string, unknown> = {};
  private shape: MapShape | null = null; private paper: HTMLCanvasElement | null = null; private g!: CanvasRenderingContext2D; private beat = 0;
  constructor(parent: HTMLElement, private controls: Controls, private pics: () => Pictures) {
    parent.append(this.hud); this.hud.className = 'pf-hud'; this.hud.hidden = true;
    this.hud.innerHTML = `<div class="pf-place" data-h="place"></div><div class="pf-lap" data-h="lap"></div><div class="pf-coins" data-h="coins"></div><div class="pf-clock" data-h="clock"></div><div class="pf-fuse" data-h="fuse"></div><div class="pf-aim" data-h="aim"></div>
      <div class="pf-slot" data-h="slot"><img alt=""><b></b></div><canvas class="pf-map" data-h="map" width="192" height="192"></canvas>
      <div class="pf-say" data-h="say"></div><div class="pf-shout" data-h="shout"></div><div class="pf-toast" data-h="toast"></div><div class="pf-tip" data-h="tip"></div><div class="pf-wash" data-h="wash"></div>
      <div class="pf-stick" data-h="stick"><i></i></div><button class="pf-b pf-drift" data-h="drift" aria-label="Drift"><span>Drift</span></button><button class="pf-b pf-throw" data-h="throw" aria-label="Item"><img alt=""><b></b></button>`;
    this.hud.querySelectorAll<HTMLElement>('[data-h]').forEach((e) => { this.el[e.dataset.h!] = e; });
    this.g = (this.el.map as HTMLCanvasElement).getContext('2d')!;
    const hold = (el: HTMLElement, down: () => void, up?: () => void) => { el.addEventListener('pointerdown', (e) => { e.preventDefault(); try { el.setPointerCapture(e.pointerId); } catch { /* synthetic */ } el.classList.add('on'); down(); }); for (const n of ['pointerup', 'pointercancel', 'lostpointercapture']) el.addEventListener(n, () => { el.classList.remove('on'); up?.(); }); };
    hold(this.el.drift, () => { this.controls.drift = true; }, () => { this.controls.drift = false; }); hold(this.el.throw, () => this.controls.use(false));
  }
  private set(key: string, value: string | number, f: (e: HTMLElement) => void) { if (this.last[key] !== value) { this.last[key] = value; f(this.el[key.split('.')[0]]); } }
  get on() { return !this.hud.hidden; }
  start(race: Race) {
    this.hud.hidden = false; this.last = {}; this.hud.classList.toggle('two', this.controls.two); this.hud.classList.toggle('solo', race.solo); this.hud.classList.toggle('knock', race.knock); this.hud.classList.toggle('exam', !!race.job); this.el.aim.innerHTML = ''; this.el.toast.textContent = this.el.shout.textContent = this.el.tip.textContent = ''; this.el.shout.className = 'pf-shout'; this.el.say.className = 'pf-say';
    this.shape = mapShape(race.track, 192, 192, 18); const c = (this.paper = document.createElement('canvas')); c.width = c.height = 192; this.shape.paint(c.getContext('2d')!, '#fff6e6', '#2b1d3399', 9);
  }
  stop() { this.hud.hidden = true; }
  /** Null is the whole screen. */
  fit(p: Pane | null) {
    const s = this.hud.style, c = this.hud.classList; c.toggle('duo', !!p); c.toggle('flip', !!p?.flip); c.toggle('up', !!p && p.w === 1); c.toggle('second', !!p && this.controls.id === 1);
    s.inset = p ? `${p.y * 100}% ${(1 - p.x - p.w) * 100}% ${(1 - p.y - p.h) * 100}% ${p.x * 100}%` : '';
  }
  shout(text: string, kind = '') { const e = this.el.shout; e.className = 'pf-shout'; void e.offsetWidth; e.textContent = text; e.className = `pf-shout go ${kind}`; }
  toast(text: string, kind = '') { const e = this.el.toast; e.className = 'pf-toast'; void e.offsetWidth; e.textContent = text; e.className = `pf-toast go ${kind}`; }
  /** Somebody next to you has something to say. */
  say(face: string, name: string, text: string) { const e = this.el.say; e.className = 'pf-say'; void e.offsetWidth; e.innerHTML = `<img src="${face}" alt=""><span><b>${name}</b>${text}</span>`; e.className = 'pf-say go'; }
  tip(text: string) { this.set('tip.text', text, (e) => { e.innerHTML = text; e.classList.toggle('go', !!text); }); }
  draw(race: Race, time: number) {
    const k = race.karts[this.controls.id], last = race.laps, lapNow = Math.min(last, k.laps.length + 1);
    if (!race.solo) this.set('place.n', k.place, (e) => { e.innerHTML = `${k.place}<small>.</small>`; e.dataset.n = String(Math.min(4, k.place)); e.classList.remove('hop'); void e.offsetWidth; e.classList.add('hop'); });
    if (race.knock) {
      const left = race.left, over = left < 2 || k.finish > 0, me = !over && k.place === left;
      this.set('lap.n', left, (e) => { e.innerHTML = `Noch <b>${left}</b> dabei`; });
      this.set('fuse.n', over ? -1 : Math.ceil(race.fuse) + (me ? 100 : 0), (e) => { e.innerHTML = over ? '' : `${me ? 'Du fliegst' : 'Letzter fliegt'} in <b>${Math.ceil(race.fuse)}</b>`; e.classList.toggle('me', me); });
    } else if (race.job && race.job.mission.kind !== 'duell') {
      const j = race.job, x = j.mission, left = j.left(race.time), text = { tore: `Tor <b>${Math.min(j.next + 1, j.gates.length)}</b>/${j.gates.length}${j.missed ? ` <em>+${j.missed * 3} s</em>` : ''}`, taler: `<b>${j.coins}</b> Taler`, drift: `<b>${j.points}</b> Punkte${j.pending > 40 ? ` <em>+${Math.round(j.pending / 10) * 10}</em>` : ''}`, marmelade: `<b>${j.hits}</b> ${j.hits === 1 ? 'Klecks' : 'Kleckse'}`, duell: '' }[x.kind];
      this.set('lap.n', text, (e) => { e.innerHTML = text; });
      this.set('aim.n', starsFor(x, j.score(k.finish || Math.max(0, race.time), 0)), (e) => { const n = this.last['aim.n'] as number, first = !e.innerHTML; e.innerHTML = stars(n); if (!first) { e.classList.remove('hop'); void e.offsetWidth; e.classList.add('hop'); } });
      if (left !== null) this.set('clock.n', Math.ceil(left * 10), (e) => { e.textContent = left.toFixed(1).replace('.', ','); e.classList.toggle('low', left < 8); });
    } else this.set('lap.n', lapNow, (e) => { e.innerHTML = `Runde <b>${lapNow}</b>/${last}`; });
    this.set('coins.n', k.coins, (e) => { e.innerHTML = `<img src="${this.pics().coin}" alt="Taler">${k.coins}`; });
    if (race.solo && !race.job?.mission.limit) this.set('clock.n', Math.floor(Math.max(0, k.finish || race.time) * 10), (e) => { e.textContent = clock(Math.max(0, k.finish || race.time)); });
    const spin = k.roll > 0, shown = spin ? Object.keys(ITEMS)[Math.floor(time * 13) % 9] : k.item ?? '';
    for (const key of ['slot', 'throw']) this.set(`${key}.i`, `${shown}${spin}${k.count}`, (e) => { const img = e.querySelector('img')!; if (shown) img.src = this.pics().item[shown as keyof Pictures['item']]; img.hidden = !shown; e.querySelector('b')!.textContent = !spin && k.item && k.count > 1 ? `×${k.count}` : ''; e.classList.toggle('full', !spin && !!k.item); e.classList.toggle('spin', spin); });
    this.set('drift.t', tierOf(k.charge) + (k.drift ? 10 : 0), (e) => { e.dataset.t = k.drift ? String(tierOf(k.charge)) : ''; });
    const b = this.controls.base, st = this.el.stick;
    this.set('stick.on', b ? 1 : 0, () => { st.classList.toggle('on', !!b); });
    if (b) { st.style.transform = `translate(${b.x.toFixed(1)}px,${b.y.toFixed(1)}px)`; (st.firstElementChild as HTMLElement).style.transform = `translate(${Math.max(-70, Math.min(70, b.k)).toFixed(1)}px,0)`; this.set('stick.t', k.drift ? tierOf(k.charge) + 1 : 0, () => { st.dataset.t = k.drift ? String(tierOf(k.charge)) : ''; }); }
    this.set('wash.on', k.small > 0 ? 'rain' : k.boost > 0 && k.rocket <= 0 ? 'fast' : k.star > 0 ? 'star' : '', (e) => { e.dataset.on = String(this.last['wash.on']); });
    if (this.beat++ % 3 === 0 && this.shape && this.paper) {
      const { g, shape: s } = this; g.clearRect(0, 0, 192, 192); g.drawImage(this.paper, 0, 0);
      const dot = (x: number, z: number, r: number, c: string, edge: string) => { g.beginPath(); g.arc(s.x + x * s.k, s.z + z * s.k, r, 0, 7); g.fillStyle = c; g.fill(); g.lineWidth = 3; g.strokeStyle = edge; g.stroke(); };
      if (race.job) for (const [i, q] of race.job.gates.entries()) if (!q.state) { const at = race.track.main.place(q.s, q.lat); dot(at.x, at.z, i === race.job.next ? 7 : 3.5, i === race.job.next ? '#ff8a4a' : '#cfe6f8', '#2b1d33'); }
      for (let i = race.order.length - 1; i >= 0; i--) { const o = race.order[i]; if (o !== k && !o.gone) dot(o.x, o.z, 7, RACERS[o.racer].color, '#2b1d33'); } dot(k.x, k.z, 10, '#ffd35c', '#3a2546');
    }
  }
}
