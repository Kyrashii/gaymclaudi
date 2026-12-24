import { clamp, type Rng } from '@kit/math';
import { CUPS, type BodyId, type ClassId, type CupId, type HatId, type RacerId, type Sky } from './data';
import { tierOf, type Kart } from './kart';
import { GAP, TUNNEL, type Track } from './track';

export type MissionKind = 'tore' | 'taler' | 'drift' | 'marmelade' | 'duell';
export interface Mission {
  id: string; kind: MissionKind; cup: CupId; track: string; cls: ClassId; sky?: Sky;
  /** What one, two and three stars take. */
  stars: [number, number, number];
  /** Seconds, for the ones against the clock. */
  limit?: number;
  boss?: { racer: RacerId; body: BodyId; hat?: HatId; skill: number; name: string };
}
export const KINDS: Record<MissionKind, { name: string; line: string; less: boolean; unit(n: number): string }> = {
  tore: { name: 'Slalom', line: 'Fahr durch alle Tore. Ein verpasstes kostet drei Sekunden.', less: true, unit: (n) => `${n.toFixed(1).replace('.', ',')} s` },
  taler: { name: 'Talerjagd', line: 'Sammle, so viel in die Backen passt, und noch mehr.', less: false, unit: (n) => `${n} Taler` },
  drift: { name: 'Driftkür', line: 'Punkte gibt es erst, wenn aus dem Drift ein Turbo wird.', less: false, unit: (n) => `${n} Punkte` },
  marmelade: { name: 'Klebrige Runde', line: 'Alles voller Marmelade. Komm sauber ins Ziel.', less: true, unit: (n) => (n === 1 ? '1 Klecks' : `${n} Kleckse`) },
  duell: { name: 'Duell', line: 'Nur ihr zwei. Komm zuerst an, am besten mit viel Vorsprung.', less: false, unit: (n) => `${n.toFixed(1).replace('.', ',')} s Vorsprung` },
};

const m = (cup: CupId, kind: MissionKind, track: number, cls: ClassId, stars: Mission['stars'], o: Partial<Mission> = {}): Mission => ({ id: `${cup}-${kind}`, kind, cup, track: CUPS[cup].tracks[track], cls, stars, ...o });
export const MISSIONS: Mission[] = [
  m('wiese', 'tore', 0, 'ruhig', [46, 38, 34]), m('wiese', 'taler', 1, 'ruhig', [30, 55, 75], { limit: 45 }), m('wiese', 'drift', 2, 'ruhig', [200, 600, 1100], { limit: 50 }), m('wiese', 'marmelade', 0, 'ruhig', [5, 2, 0]),
  m('wiese', 'duell', 2, 'ruhig', [0, 1.5, 4], { boss: { racer: 'bruno', body: 'wanne', skill: 0.35, hat: 'koch', name: 'Bruno der Brocken' } }),
  m('kueste', 'taler', 0, 'flott', [30, 52, 70], { limit: 45 }), m('kueste', 'tore', 2, 'ruhig', [74, 62, 56]), m('kueste', 'marmelade', 0, 'ruhig', [5, 2, 0], { sky: 'nacht' }), m('kueste', 'drift', 1, 'flott', [350, 900, 1700], { limit: 50, sky: 'regen' }),
  m('kueste', 'duell', 1, 'flott', [0, 1.5, 4], { boss: { racer: 'frack', body: 'sardine', skill: 0.42, hat: 'pirat', name: 'Käpt’n Frack' } }),
  m('naschi', 'drift', 0, 'flott', [200, 550, 1000], { limit: 50 }), m('naschi', 'taler', 1, 'flott', [35, 58, 75], { limit: 45, sky: 'nacht' }), m('naschi', 'tore', 2, 'flott', [66, 54, 47]), m('naschi', 'marmelade', 1, 'flott', [5, 2, 0]),
  m('naschi', 'duell', 0, 'flott', [0, 1.5, 4], { sky: 'regen', boss: { racer: 'wanda', body: 'hoernchen', skill: 0.62, hat: 'propeller', name: 'Wanda Langfinger' } }),
  m('sterne', 'marmelade', 1, 'flott', [5, 2, 0]), m('sterne', 'drift', 0, 'flott', [200, 500, 900], { limit: 50, sky: 'nacht' }), m('sterne', 'taler', 2, 'flott', [32, 54, 70], { limit: 45 }), m('sterne', 'tore', 1, 'flott', [64, 53, 46], { sky: 'regen' }),
  m('sterne', 'duell', 2, 'rasant', [0, 1.5, 4], { boss: { racer: 'woelkchen', body: 'komet', skill: 0.74, hat: 'zauberer', name: 'Wölkchen Nimmerwach' } }),
  m('drachen', 'tore', 0, 'rasant', [52, 40, 34], { sky: 'nacht' }), m('drachen', 'drift', 1, 'rasant', [300, 800, 1400], { limit: 50 }), m('drachen', 'marmelade', 2, 'rasant', [5, 2, 0]), m('drachen', 'taler', 0, 'rasant', [22, 38, 50], { limit: 45 }),
  m('drachen', 'duell', 2, 'rasant', [0, 1.5, 4], { sky: 'nacht', boss: { racer: 'fauch', body: 'komet', skill: 0.88, hat: 'krone', name: 'Fauch von der Glut' } }),
];
/** Stars it takes to get to the next chapter, in the order of the cups. */
export const CHAPTER: Record<CupId, number> = { wiese: 0, kueste: 6, naschi: 15, sterne: 26, drachen: 38 };
/** Every exam looks the same each time, so it can be learned. */
export const seedOf = (id: string) => [...id].reduce((h, c) => (Math.imul(h, 31) + c.charCodeAt(0)) >>> 0, 7);
export const missionOf = (id: string) => MISSIONS.find((x) => x.id === id)!;
export const starsFor = (x: Mission, score: number) => x.stars.filter((n) => (KINDS[x.kind].less ? score <= n : score > n || (x.kind !== 'duell' && score === n))).length;

/** How an exam is going. */
export class Job {
  gates: { s: number; lat: number; state: 0 | 1 | 2 }[] = [];
  next = 0; missed = 0; coins = 0; points = 0; pending = 0; hits = 0;
  constructor(readonly mission: Mission, track: Track, rng: Rng) {
    const p = track.main;
    if (mission.kind === 'tore') {
      let side = (rng.chance(0.5) ? 1 : -1);
      for (let s = 55; s < p.len - 12; s += rng.range(27, 35)) { if ([-8, 0, 8].some((d) => p.flag(s + d) & (GAP | TUNNEL)) || p.ramps.some((r) => s > r.s - 8 && s < r.s + 30)) continue; this.gates.push({ s, lat: side * (p.sample(p.half, s) - GATE) * rng.range(0.55, 0.95), state: 0 }); side = -side; }
    }
    if (mission.kind === 'taler') {
      track.coins = []; let side = (rng.chance(0.5) ? 1 : -1);
      for (let s = 40; s < p.len - 24; s += 34) { const lat = side * (p.sample(p.half, s) - 1.8) * rng.range(0.4, 1); side = -side; for (let i = 0; i < 5; i++) if (!([-3, 0, 3].some((d) => p.flag(s + i * 4 + d) & GAP))) track.coins.push({ path: 0, s: s + i * 4, lat }); }
    }
  }
  /** Seconds left, or null when there is no hurry. */
  left(time: number) { return this.mission.limit ? Math.max(0, this.mission.limit - time) : null; }
  drift(k: Kart, dt: number, turbo: boolean, wall: boolean) {
    if (turbo) { const n = Math.round(this.pending); this.points += n; this.pending = 0; return n; }
    if (wall) this.pending *= 0.5;
    if (k.drift) this.pending += dt * (60 + 60 * tierOf(k.charge)); else this.pending = 0;
    return 0;
  }
  score(time: number, lead: number) {
    switch (this.mission.kind) {
      case 'tore': return Math.round((time + this.missed * 3) * 10) / 10;
      case 'taler': return this.coins;
      case 'drift': return this.points;
      case 'marmelade': return this.hits;
      case 'duell': return Math.round(lead * 10) / 10;
    }
  }
}
/** Half the width of a gate. */
export const GATE = 2.3;
/** Rows of glue with a way through, a little different each time around. */
export function puddles(track: Track, rng: Rng) {
  const p = track.main, out: { s: number; lat: number }[] = []; let way = 0;
  for (let s = 45; s < p.len - 30; s += rng.range(17, 23)) {
    if ([-5, 0, 5].some((d) => p.flag(s + d) & GAP) || p.ramps.some((r) => s > r.s - 4 && s < r.s + 26)) continue;
    const room = p.sample(p.half, s) - 1.2; way = clamp(way + rng.range(-4, 4), -room, room);
    for (let lat = -room; lat <= room; lat += 2.9) if (Math.abs(lat - way) > 3.2) out.push({ s, lat: lat + rng.range(-0.3, 0.3) });
  }
  return out;
}
