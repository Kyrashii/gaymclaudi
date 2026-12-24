import { describe, expect, it } from 'vitest';
import { BY_ID } from '../levels';
import { stepHero, type Hero, type Pad } from './hero';
import { World } from './world';

const TRY: Pad[] = [-1, 0, 1].flatMap((x) => [{ x, y: 0, jump: false, dash: false }, { x, y: 0, jump: true, dash: false }, { x, y: 0, jump: false, dash: true }, { x, y: -1, jump: false, dash: true }]);

/** The nearest piping bag: Baronin Baiser has to be shot down. */
const bag = (w: World) => w.level.guns.map((g) => g.x).filter((x) => x > w.boss!.arena.x0).reduce((a, x) => (Math.abs(x - w.hero.x) < Math.abs(a - w.hero.x) ? x : a), Infinity);

/** Looks half a second ahead with every simple move and takes the one that gets hurt least and stays close to the goal. */
function think(w: World): Pad {
  const b = w.boss!, a = b.arena, mid = (a.x0 + a.x1) / 2, ahead = 34;
  let best = TRY[0], cost = Infinity;
  for (const p of TRY) {
    const h: Hero = { ...w.hero }, t = w.terrain.clone(); t.flood = w.terrain.flood;
    if (p.dash && h.dashes < 1) continue;
    h.jumpWas = p.jump && (h.ground || h.wall !== 0) ? false : h.jumpWas; h.dashWas = false;
    let bad = 0, hit = 0;
    for (let i = 1; i <= ahead && !bad; i++) {
      t.step(1 / 60); stepHero(h, { ...p, dash: p.dash && i < 3 }, t, w.skills, 1 / 60, () => {});
      h.x = Math.max(a.x0, Math.min(a.x1, h.x));
      const s = i / 60, soon = 1 + (ahead - i) / 6;
      for (const q of w.shots) if (!q.mine && s > q.wait) { const u = s - q.wait, x = q.x + q.vx * u, y = q.y + q.vy * u + (q.g * u * u) / 2 - (q.kind === 'welle' ? 6 : 0); if (Math.abs(h.x - x) < q.r + 8 && Math.abs(h.y - 7 - y) < q.r + 10) bad = soon; }
      for (const j of w.jets) if (j.t + s > j.warn - 0.03 && j.t + s < j.warn + j.blow + 0.03 && Math.abs(h.x - j.x) < j.w / 2 + 6) bad = soon;
      for (const f of w.foes) if (!f.gone && Math.abs(h.x - f.x) < 18 && Math.abs(h.y - f.y) < 20 && !(h.vy > 40 && h.y < f.y - 5)) bad = soon;
      if (h.y > t.flood - 2 || (t.flood < Infinity && h.y > a.floor - 30)) bad = soon * 0.6;
      const bx = b.x + b.vx * s, by = b.y + Math.min(0, b.vy) * s, on = Math.abs(h.x - bx) < b.w + 8, high = h.y < by - b.tall + 14;
      if (b.open && on && h.y > by - b.tall && ((high && h.vy > 30) || (p.dash && i < 12))) hit = 1;
      if (!b.open && on && h.y > by - b.tall - 2 && !(high && h.vy > 30)) bad = soon;
    }
    const goal = b.open ? b.x : b.mode === 'lockt' ? bag(w) : b.x > mid ? a.x0 + 46 : a.x1 - 46, c = bad * 1000 - hit * 600 + Math.abs(h.x - goal) * (b.open || b.mode === 'lockt' ? 3 : 0.5) + (b.open && p.jump ? -20 : 0) + (b.mode === 'lockt' && p.jump && Math.abs(w.hero.x - bag(w)) < 12 ? -60 : 0) + (!b.open && p.dash ? 60 : 0) + (p.jump && !b.open ? 8 : 0);
    if (c < cost) { cost = c; best = p; }
  }
  return best;
}

/** One fight; null when the kettle fell. */
function fight(id: string, seed: number, easy: boolean) {
  const w = new World(BY_ID[id], { seed, easy });
  w.hero.x = w.boss!.arena.x0 + 30; w.hero.y = w.boss!.arena.floor;
  let pad = TRY[0], hits = 0;
  for (let i = 0; i < 60 * 240; i++) {
    if (i % 4 === 0) { pad = think(w); if (pad.jump && w.hero.jumpWas && (w.hero.ground || w.boss!.open)) pad = { ...pad, jump: false }; }
    w.step(1 / 60, pad);
    hits += w.events.filter((e) => e.t === 'ouch' || e.t === 'poof').length; w.events = [];
    if (w.phase === 'won') return { time: w.time, hits };
    if (w.phase === 'dead') return null;
  }
  return null;
}

describe('bosses', () => {
  it.each(['wiese-5', 'honig-5', 'eis-5', 'kakao-5', 'sahne-5'])('%s can be beaten with the basic kettle, but not in passing', (id) => {
    let won: ReturnType<typeof fight> = null;
    for (let seed = 1; seed <= 4 && !won; seed++) won = fight(id, seed, true);
    expect(won).not.toBeNull();
    expect(won!.time).toBeGreaterThan(20);
  }, 60000);
});
