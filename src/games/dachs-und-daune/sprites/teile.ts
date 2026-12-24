import { S, THREE, type Kit, type Mat } from '@sprites';
import type { Laune } from '../sim/typen';

export const { sin, cos, PI, abs, max, min, hypot, floor } = Math;
export type V = [number, number, number];
export const INK = '#2b1d33';

/** Smooth tube through points: cables, handles, tails. */
export const seil = (k: Kit, pts: V[], r: number, m: Mat, seg = 24) => k.geo(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p))), seg, r, 10), m);
/** Box with soft edges, standing on `at`. */
export const kasten = (k: Kit, w: number, h: number, d: number, m: Mat | ((x: number, y: number, z: number) => Mat), at: V, r = 0.08, cell = 0.08) => k.sdf(S.box(0, 0, 0, w / 2, h / 2, d / 2, r), m, [[-w / 2 - 0.15, -h / 2 - 0.15, -d / 2 - 0.15], [w / 2 + 0.15, h / 2 + 0.15, d / 2 + 0.15]], cell, [at[0], at[1] + h / 2, at[2]]);
/** Same place, turned. */
export const dreh = <T extends THREE.Object3D>(o: T, x = 0, y = 0, z = 0): T => { o.rotation.set(x, y, z); return o; };

/* ------------------------------------------------------------------ faces */


export interface GesichtO {
  x: number; y: number; z: number; r?: number;
  /** Pale rim, for eyes on dark fur. */
  rand?: string;
  braue?: string;
  wange?: string | null;
  /** Middle of the mouth. */
  mund: V; breit?: number;
  schnabel?: { farbe: string; at: V; w: number; h: number; l: number };
  /** Yaw of each eye on the side of the head. */
  dreh?: number;
  wimpern?: boolean;
}
export interface Gesicht { g: THREE.Group; zeig(l: Laune, offen: boolean, blinzeln: boolean): void }

export function gesicht(k: Kit, o: GesichtO): Gesicht {
  const g = k.group(), r = o.r ?? 0.105, one = { flat: true, soft: true } as const;
  const ink = k.mat(INK, { ...one, weight: 4 }), shine = k.mat('#ffffff', { ...one, weight: 7 }), white = k.mat('#fffaf0', { ...one, weight: 3 }), rim = k.mat(o.rand ?? '#ffffff', { ...one, weight: 1.6 }), brow = k.mat(o.braue ?? INK, { ...one, weight: 3 });
  const red = k.mat(o.wange ?? '#f2929b', { ...one, weight: 1.4 }), hot = k.mat('#f0647c', { ...one, weight: 1.6 }), maul = k.mat('#7a2f45', { ...one, weight: 3 }), zunge = k.mat('#f08a94', { ...one, weight: 3 }), drop = k.mat('#9fdcff', { ...one, weight: 4 });
  const arc = (R: number, t: number, a = PI, m = ink) => k.geo(new THREE.TorusGeometry(R, t, 8, 18, a), m);
  const augen = ([-1, 1] as const).map((s) => {
    const e = k.group([o.x * s, o.y, o.z]); e.rotation.y = s * (o.dreh ?? 0.22); g.add(e);
    if (o.rand) e.add(k.ball(r * 1.45, rim, [0, 0, -r * 0.25], [1, 1.15, 0.4]));
    const punkt = k.group([0, 0, 0], k.ball(r, ink, [0, 0, 0], [0.88, 1.2, 0.45]), k.ball(r * 0.34, shine, [-r * 0.3, r * 0.45, r * 0.4]), k.ball(r * 0.16, shine, [r * 0.3, -r * 0.45, r * 0.42]));
    const bogen = k.group([0, -r * 0.35, r * 0.25], arc(r * 0.85, r * 0.24)), strich = k.group([0, -r * 0.1, r * 0.25], dreh(arc(r * 0.8, r * 0.2), 0, 0, PI)); strich.scale.y = 0.45;
    const gross = k.group([0, 0, 0], k.ball(r * 1.3, white, [0, 0, 0], [0.95, 1.15, 0.45]), k.ball(r * 0.5, ink, [0, 0, r * 0.5], [1, 1.15, 0.5]));
    const lid = k.group([0, r * 0.75, r * 0.35], k.box(r * 2.2, r * 0.28, r * 0.5, ink)), wimper = k.group([s * r * 0.8, r * 0.75, r * 0.1], dreh(k.box(r * 0.95, r * 0.26, r * 0.3, ink), 0, 0, s * 0.6), dreh(k.box(r * 0.85, r * 0.24, r * 0.3, ink, [s * r * 0.1, -r * 0.4, 0]), 0, 0, s * 0.15));
    const braue = k.group([0, r * 2.05, r * 0.05], k.sdf(S.limb([-r * 0.8, 0, 0], [r * 0.8, 0, 0], r * 0.21), brow, [[-r * 1.4, -r * 0.5, -r * 0.5], [r * 1.4, r * 0.5, r * 0.5]], r * 0.16));
    e.add(punkt, bogen, strich, gross, lid, wimper, braue);
    const w = k.group([o.x * s * 1.62, o.y - r * 1.75, o.z - r * 1.1]); w.rotation.y = s * 0.5;
    const w1 = k.ball(r * 0.85, red, [0, 0, 0], [1.15, 0.62, 0.4]), w2 = k.ball(r * 1.1, hot, [0, 0, 0.01], [1.15, 0.62, 0.4]); w.add(w1, w2); g.add(w);
    return { s, punkt, bogen, strich, gross, lid, wimper, braue, w1, w2 };
  });
  const m = k.group(o.mund), b = (o.breit ?? 1) * r; g.add(m);
  const sweat = k.group([o.x + r * 2.6, o.y + r * 2.2, o.z - r * 1.2], k.ball(r * 0.45, drop, [0, 0, 0], [0.9, 1.1, 0.5]), dreh(k.tube(r * 0.36, 0.005, r * 0.8, drop, [0, r * 0.2, 0], 10))); g.add(sweat);
  let zu: Record<Laune, THREE.Object3D> | null = null, auf: Record<string, THREE.Object3D> | null = null, unten: THREE.Object3D | null = null;
  if (o.schnabel) {
    const q = o.schnabel, c = k.mat(q.farbe), box: [V, V] = [[-q.w - 0.1, -q.h - 0.1, -0.15], [q.w + 0.1, q.h + 0.12, q.l + 0.15]];
    const oben = k.sdf(S.melt(0.04, S.egg(0, 0, q.l * 0.3, q.w, q.h, q.l * 0.72), S.egg(0, q.h * 0.25, 0, q.w * 0.6, q.h * 0.8, q.l * 0.5)), c, box, 0.03); oben.position.set(...q.at);
    unten = k.group([q.at[0], q.at[1] - q.h * 0.45, q.at[2]], k.sdf(S.egg(0, 0, q.l * 0.24, q.w * 0.82, q.h * 0.55, q.l * 0.6), k.mat(q.farbe, { weight: 1.2 }), box, 0.03), k.ball(q.w * 0.5, maul, [0, q.h * 0.32, q.l * 0.26], [1.2, 0.35, 1.05])); g.add(oben, unten);
  } else {
    const smile = dreh(arc(b * 0.62, b * 0.17), 0, 0, PI), frown = arc(b * 0.55, b * 0.17), flat = dreh(k.box(b * 1.2, b * 0.3, b * 0.3, ink), 0, 0, 0.16), o_ = k.ball(b * 0.42, maul, [0, -b * 0.2, 0], [1, 1.2, 0.5]);
    const wide = k.group([0, 0, 0], k.ball(b * 0.92, maul, [0, -b * 0.25, 0], [1.15, 0.85, 0.4]), k.ball(b * 0.5, zunge, [0, -b * 0.6, b * 0.18], [1.15, 0.6, 0.4])), wave = k.group([0, 0, 0], dreh(arc(b * 0.33, b * 0.16), 0, 0, PI), arc(b * 0.33, b * 0.16)); wave.children[0].position.x = -b * 0.33; wave.children[1].position.x = b * 0.33;
    const talk = k.group([0, 0, 0], k.ball(b * 0.62, maul, [0, -b * 0.25, 0], [1.1, 0.95, 0.45]), k.ball(b * 0.36, zunge, [0, -b * 0.55, b * 0.16], [1.1, 0.6, 0.4]));
    m.add(smile, frown, flat, o_, wide, wave, talk);
    zu = { ruhig: smile, froh: wide, schreck: o_, traurig: frown, denkt: flat, verlegen: wave }; auf = { talk, wide, o_ };
  }
  return {
    g,
    zeig(l, offen, blinzeln) {
      for (const e of augen) {
        const happy = l === 'froh', shock = l === 'schreck', closed = blinzeln && !happy;
        e.punkt.visible = !happy && !shock && !closed; e.bogen.visible = happy; e.gross.visible = shock && !closed; e.strich.visible = closed; e.lid.visible = l === 'denkt' && !closed; e.wimper.visible = !!o.wimpern && !happy;
        e.punkt.position.x = l === 'verlegen' ? r * 0.3 : 0; e.braue.visible = l !== 'ruhig' && !happy;
        e.braue.rotation.z = l === 'traurig' || l === 'verlegen' ? -e.s * 0.45 : l === 'denkt' ? (e.s > 0 ? 0.25 : 0.1) : 0; e.braue.position.y = r * (shock ? 2.5 : l === 'denkt' ? (e.s > 0 ? 2.3 : 1.55) : 2.0);
        e.w1.visible = o.wange !== null && l !== 'verlegen'; e.w2.visible = l === 'verlegen';
      }
      sweat.visible = l === 'verlegen' || l === 'schreck';
      if (zu && auf) { for (const x of [...Object.values(zu), ...Object.values(auf)]) x.visible = false; (offen ? (l === 'froh' ? auf.wide : l === 'schreck' ? auf.wide : auf.talk) : zu[l]).visible = true; if (offen && l === 'froh') auf.wide.scale.setScalar(1.18); else auf.wide.scale.setScalar(1); }
      if (unten) unten.rotation.x = offen ? 0.75 : l === 'froh' ? 0.45 : l === 'schreck' ? 0.7 : 0.02;
    },
  };
}
