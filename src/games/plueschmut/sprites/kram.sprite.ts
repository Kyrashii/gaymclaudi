import { S, THREE, sheet, type SheetDef } from '@sprites';
import * as D from './dinge';
import { Stage, THING } from './karten.sprite';
import { INK, PI, abs, cos, face, max, sin, squash } from './parts';

/** The sheep on Wolke's meadow; they face the foes. */
const lambs = ['woll', 'bock', 'traum', 'schwarz'].map((kind) => sheet({
  name: `schaf-${kind}`, scale: 13, canvas: 48, pitch: 16, centerY: 0.1, dirs: [20], contrast: 0.92, clips: { idle: { frames: 6, fps: 7 }, baa: { frames: 5, fps: 14, loop: false } },
  build(k) {
    const o = D.lamb(k, kind), g = k.group([0, 0.75, 0], o), { legs, head } = o.userData as { legs: THREE.Object3D[]; head: THREE.Object3D };
    return { root: k.group([0, 0, 0], g), pose({ clip, a, frame }) {
      const u = clip === 'baa' ? [0.4, 1, 0.8, 0.4, 0.1][frame] : 0;
      squash(o, 1 + sin(a) * 0.035 + u * 0.1); g.position.y = 0.75 + u * 0.35; head.rotation.set(-u * 0.5, 0.35, sin(a) * 0.08); legs.forEach((l, i) => (l.rotation.z = u * (i % 2 ? -0.6 : 0.6)));
    } };
  },
}));

/** The mouse who sells things out of a suitcase. */
const kraemer = sheet({
  name: 'kraemer', scale: 30, canvas: 130, pitch: 14, centerY: 0.9, dirs: [-12], contrast: 0.92, clips: { idle: { frames: 8, fps: 7 } },
  build(k) {
    const fur = k.mat('#a89bb8'), pale = k.mat('#e9dff0'), pink = k.mat('#f5a5b8'), coat = k.mat('#4f7f86'), trim = k.mat('#ffc247'), case1 = k.mat('#a8583f'), case2 = k.mat('#c97a50');
    const body = k.sdf(S.melt(0.15, S.egg(0, 0.55, 0, 0.5, 0.55, 0.42), S.egg(0, 0.25, 0, 0.55, 0.3, 0.45)), (x, y, z) => (z > 0.25 && abs(x) < 0.14 ? pale : y > 0.02 && y < 0.12 ? trim : coat), [[-0.8, -0.2, -0.7], [0.8, 1.3, 0.7]], 0.045);
    const head = k.group([0, 1.35, 0.08], k.sdf(S.melt(0.12, S.egg(0, 0, 0, 0.48, 0.42, 0.42), S.egg(0, -0.1, 0.38, 0.2, 0.16, 0.24)), (_x, y, z) => (z > 0.32 && y < 0 ? pale : fur), [[-0.7, -0.6, -0.6], [0.7, 0.6, 0.8]], 0.04), k.ball(0.085, k.mat('#c9506a', { weight: 2 }), [0, -0.06, 0.64]), face(k, { x: 0.2, y: 0.08, z: 0.38, r: 0.09, blush: '#f5a5b8' }));
    const ears = [-1, 1].map((s) => { const e = k.group([0.42 * s, 0.34, -0.05], k.ball(0.31, fur, [0, 0, 0], [1, 1, 0.4]), k.ball(0.21, pink, [0, 0, 0.09], [1, 1, 0.4])); head.add(e); return e; });
    head.add(D.put(THING.hut(k), [0.05, 0.62, -0.02], 0.36, [0, 0, -0.15]));
    // A monocle, for business.
    head.add(k.torus(0.15, 0.03, trim, [0.2, 0.08, 0.46]));
    for (const s of [-1, 1]) for (const y of [-0.12, -0.2]) head.add(D.put(k.box(0.35, 0.02, 0.02, k.mat('#ffffff', { flat: true, weight: 1.6 })), [0.38 * s, y, 0.5], 1, [0, 0, s * (y + 0.16) * 4]));
    const hand = k.group([0.55, 0.75, 0.15], k.sdf(S.limb([0, 0, 0], [0.32, 0.12, 0.2], 0.15, 0.13), coat, [[-0.3, -0.3, -0.3], [0.6, 0.5, 0.5]], 0.045), k.ball(0.13, pale, [0.38, 0.16, 0.24]), D.put(D.buttony(k), [0.42, 0.42, 0.3], 0.22));
    const tail = k.group([-0.35, 0.15, -0.3], k.geo(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([[0, 0, 0], [-0.5, 0, 0], [-0.8, 0.3, 0], [-0.6, 0.6, 0]].map((p) => new THREE.Vector3(...p))), 20, 0.05, 8), pink));
    const box = k.group([-0.9, 0.0, 0.45], k.box(0.95, 0.65, 0.5, (x) => (abs(x) > 0.36 ? trim : case1), [0, 0.33, 0]), D.put(k.box(0.95, 0.5, 0.08, case2, [0, 0.25, 0]), [0, 0.66, -0.25], 1, [-0.35, 0, 0]), D.put(D.sock(k), [-0.2, 0.75, 0], 0.22), D.put(D.marble(k), [0.1, 0.72, 0.05], 0.13), D.put(D.starry(k), [0.3, 0.78, 0], 0.17));
    const upper = k.group([0, 0, 0], body, head, hand);
    return { root: k.group([0, 0.05, 0], upper, tail, box, k.ball(0.17, pink, [0.22, 0.02, 0.35], [1, 0.5, 1.4]), k.ball(0.17, pink, [-0.22, 0.02, 0.35], [1, 0.5, 1.4])), pose({ a }) { upper.scale.y = 1 + sin(a) * 0.02; head.rotation.z = sin(a) * 0.06; hand.rotation.z = max(0, sin(a)) * 0.25; ears.forEach((e, i) => (e.rotation.z = cos(a) * 0.08 * (i ? 1 : -1))); tail.rotation.z = sin(a) * 0.15; } };
  },
});
const kiste = sheet({
  name: 'kiste', scale: 32, canvas: 140, pitch: 18, centerY: 0.7, dirs: [-14], contrast: 0.92, clips: { zu: { frames: 6, fps: 7 }, auf: { frames: 5, fps: 12, loop: false } },
  build(k) { const shut = D.put(D.crate(k, 0), [0, 0.9, 0]), open = [0.25, 0.7, 1.15, 1, 1].map((u) => D.put(D.crate(k, u), [0, 0.9, 0])), root = k.group([0, 0, 0], shut, ...open); return { root, pose({ clip, frame, a }) { shut.visible = clip === 'zu'; shut.rotation.z = clip === 'zu' ? max(0, sin(a)) * 0.05 : 0; open.forEach((o, i) => { o.visible = clip === 'auf' && i === frame; squash(o, [1.1, 1.12, 0.94, 1.03, 1][i]); }); } }; },
});

/** Little things that fly about. Every clip is one thing tumbling. */
const BITS: Record<string, [string, number, string?]> = { stern: ['star', 4.6], herz: ['heart', 5], herzklein: ['heart', 3.2, '#ff9ab5'], feder: ['plume', 5, '#ffffff'], kitzel: ['plume', 5.5, '#ff8fc0'], knopf: ['button', 4], spirale: ['feder', 5], funkel: ['spark', 3.4], tropfen: ['drop', 3.6], klecks: ['splat', 6], kissen: ['cushion', 6.4], watte: ['cloud', 5.5], zzz: ['zzz', 5.5], note: ['note', 4.6, '#ffd45e'], faden: ['seam', 5, '#ffd0c0'], blitz: ['bolt', 7], blase: ['bubble', 5], flamme: ['flame', 5], bums: ['bang', 13], karte: ['karten', 7], schwung: ['swoosh', 17] };
const kram = sheet({
  name: 'kram', scale: 10, canvas: 48, pitch: 0, centerY: 0, contrast: 0.95, clips: Object.fromEntries(Object.keys(BITS).map((n) => [n, { frames: ['bums', 'schwung'].includes(n) ? 3 : 4, fps: 10 }])),
  build(k) {
    const root = new THREE.Group(), made = Object.fromEntries(Object.entries(BITS).map(([n, [t, s, c]]) => { const o = D.put(THING[t](k, c), [0, 0, 0], s / 10); root.add(o); return [n, o]; }));
    return { root, pose({ clip, frame, t }) { for (const [n, o] of Object.entries(made)) o.visible = n === clip; const o = made[clip]; o.rotation.set(0, 0, 0); if (clip === 'bums') { o.scale.setScalar([0.8, 1.3, 1.5][frame]); o.rotation.z = frame * 0.4; } else if (clip === 'schwung') o.rotation.z = 1.2 - frame * 0.9; else if (['knopf', 'stern', 'karte', 'kissen'].includes(clip)) o.rotation.y = t * PI; else o.rotation.z = sin(t * PI * 2) * 0.5; } };
  },
});

const cover: SheetDef = sheet({
  name: 'cover', standalone: true, scale: 34, canvas: 128, pitch: 12, centerY: 0, contrast: 0.95, clips: { idle: { frames: 6, fps: 6 } },
  build(k) {
    const s = new Stage(k), night = D.M(k, '#3a2a5c', { flat: true, soft: true }), night2 = D.M(k, '#4a3670', { flat: true, soft: true });
    return { root: s.root, pose({ a, frame }) {
      s.clear();
      s.add(k.geo(new THREE.PlaneGeometry(6, 6, 60, 60), (x, y) => (abs(((x + y) * 0.9 + 20) % 1 - 0.5) < 0.1 || abs(((x - y) * 0.9 + 20) % 1 - 0.5) < 0.1 ? night2 : night), [0, 0, -4]));
      s.t('moon', [-1.3, 1.0, -3], 0.42).t('star', [1.4, 1.0, -3], 0.17 + 0.04 * sin(a)).t('star', [0.75, 0.75, -3], 0.12 - 0.04 * sin(a)).t('star', [-0.55, 0.7, -3], 0.1 + 0.03 * cos(a));
      s.t('blanket', [0, -2.05, 1.4], 2.1, [0, 0, 0.03]);
      for (const [i, x, r, c] of [[0, -0.6, 0.3, '#e0475f'], [1, 0.62, -0.3, '#5d8fe0']] as const) s.t('card', [x, 0.85 + sin(a + i * 2) * 0.06, -1.6], 0.46, [0, 0.2 * sin(a + i), r], c);
      s.hero('okka', 'idle', [-1.15, -0.12, -0.6], 0.78, 0.4, 1, a + 1).hero('wolke', 'idle', [1.15, -0.2, -0.6], 0.8, -0.4, 1, a + 2).hero('bruno', 'idle', [0, 0.02, 0.2], 0.98, 0.05, 1, a);
      s.hero('pim', 'idle', [0.72, -0.72, 1], 0.55, -0.25, 1, a + 3);
      void frame; void INK;
    } };
  },
});
export default [...lambs, kraemer, kiste, kram, cover];
