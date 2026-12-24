import { S, THREE, sheet, star, type Kit, type SheetDef } from '@sprites';
import { HATS, type CharmId, type HatId } from '../data';
import { HAT, LANE, box, heart } from './parts';

const { sin, cos, PI, abs, max } = Math;
const glassy = (k: Kit, c: string) => k.mat(c, { glow: 0.55 });

/** The drums the drops land on. Clips: rest, hit. */
const drums = LANE.map((color, i) => sheet({
  name: `drum${i}`, scale: 21, canvas: [64, 40], pitch: 30, centerY: 0.25, clips: { rest: { frames: 1, fps: 1 }, hit: { frames: 4, fps: 16, loop: false } },
  build(k) {
    const skin = k.mat('#fff3d6', { glow: 0.12 }), ring = k.mat(color, { glow: 0.35, weight: 1.6 }), wood = k.mat(color), dark = k.mat('#5a3d56'), gold = k.mat('#ffd35e', { weight: 1.6 });
    const top = k.group([0, 0.5, 0], k.tube(0.86, 0.86, 0.05, skin, [0, 0, 0], 36), k.torus(0.9, 0.09, ring), k.torus(0.42, 0.035, ring, [0, 0, 0]));
    (top.children[1] as THREE.Object3D).rotation.x = PI / 2; const inner = top.children[2] as THREE.Object3D; inner.rotation.x = PI / 2; inner.position.y = 0.06;
    const bowl = k.lathe([[0.9, 0.48], [0.88, 0.3], [0.72, 0.05], [0.5, -0.02], [0, -0.02]], (x, _y, z) => (sin(Math.atan2(z, x) * 9) > 0.55 ? gold : wood)), foot = k.tube(0.4, 0.5, 0.14, dark, [0, -0.12, 0], 24), root = k.group([0, 0, 0], bowl, foot, top);
    return { root, pose: ({ clip, frame }) => { const u = clip === 'hit' ? [1, -0.5, 0.25, 0][frame] : 0; root.scale.set(1 + u * 0.09, 1 - u * 0.22, 1 + u * 0.09); } };
  },
}));

const drop = (k: Kit, color: string) => k.sdf(S.melt(0.12, S.ball(0, 0, 0, 0.42), S.limb([0, 0.1, 0], [0, 0.78, 0], 0.3, 0.02)), glassy(k, color), [[-0.7, -0.6, -0.7], [0.7, 1, 0.7]], 0.04);
const shine = (k: Kit, x = -0.15, y = 0.14, z = 0.38, r = 0.09) => k.ball(r, k.mat('#ffffff', { flat: true, weight: 4, glow: 0.8, soft: true }), [x, y, z], [0.8, 1.4, 0.5]);
const notes = (color: string, name: string): SheetDef[] => [
  sheet({ name: `drop${name}`, scale: 22, canvas: 36, pitch: 0, centerY: 0.12, clips: { fall: { frames: 4, fps: 8 } }, build(k) { const d = k.group([0, 0, 0], drop(k, color), shine(k)); return { root: d, pose: ({ a }) => d.scale.set(1 + sin(a) * 0.07, 1 - sin(a) * 0.07, 1) }; } }),
  // A little fish that wants to be flicked away.
  sheet({ name: `fish${name}`, scale: 22, canvas: [44, 52], pitch: 0, centerY: -0.12, clips: { fall: { frames: 4, fps: 10 } }, build(k) {
    // Seen from the side and swimming up, so the big tail and one eye make it read as a fish.
    const m = glassy(k, color), fin = k.mat('#fff3d6', { glow: 0.5 }), eye = k.mat('#2b1d33', { flat: true, weight: 6 });
    const tail = k.group([0, -0.42, 0], k.sdf(S.cut(S.egg(0, -0.36, 0, 0.46, 0.34, 0.14), S.ball(0, -0.78, 0, 0.3)), fin, box(0.6, -0.8, 0.15), 0.035));
    const body = k.sdf(S.melt(0.12, S.egg(0, 0.12, 0, 0.42, 0.6, 0.34), S.limb([0, -0.3, 0], [0, -0.5, 0], 0.14, 0.09)), (_x, y) => (abs(y + 0.02) < 0.05 || abs(y + 0.24) < 0.04 ? fin : m), box(0.7, -0.7, 0.9), 0.035);
    const back = k.sdf(S.egg(0.36, 0, 0, 0.24, 0.3, 0.1), fin, box(0.7, -0.4, 0.4), 0.035), belly = k.sdf(S.egg(-0.38, -0.02, 0, 0.16, 0.18, 0.1), fin, box(0.7, -0.4, 0.4), 0.035);
    const g = k.group([0, 0, 0], tail, back, belly, body, k.ball(0.15, k.mat('#ffffff', { flat: true, weight: 3, glow: 0.6 }), [-0.13, 0.36, 0.26], [1, 1, 0.5]), k.ball(0.085, eye, [-0.13, 0.39, 0.36]));
    return { root: g, pose: ({ a }) => { tail.rotation.z = sin(a) * 0.5; tail.rotation.y = sin(a) * 0.5; g.rotation.z = -sin(a) * 0.14; } };
  } }),
];
const GOLD = '#ffd23f';

const ball = sheet({ name: 'roll', scale: 21, canvas: [96, 56], pitch: 8, centerY: 0.1, clips: { idle: { frames: 4, fps: 8 }, hit: { frames: 2, fps: 18 } }, build(k) {
  const c = k.mat(['#7f8fc9', '#a5b4e2', '#cfd9f6', '#eef3ff', '#ffffff'], { glow: 0.3 }), eye = k.mat('#2b1d33', { flat: true, weight: 4 }), pink = k.mat('#ff9fb4', { soft: true });
  const cloud = k.sdf(S.melt(0.18, S.ball(0, 0.18, 0, 0.62), S.ball(-0.72, 0, 0, 0.46), S.ball(0.72, 0.02, 0, 0.48), S.ball(-1.22, -0.12, 0, 0.3), S.ball(1.24, -0.12, 0, 0.3), S.egg(0, -0.22, 0, 1.3, 0.3, 0.42)), c, [[-1.8, -0.8, -0.8], [1.8, 1.1, 0.9]], 0.06);
  const e = [-1, 1].map((s) => k.ball(0.09, eye, [0.24 * s, 0.1, 0.6], [1, 1.4, 0.5])), hail = [-0.8, -0.3, 0.3, 0.8].map((x) => k.ball(0.09, k.mat('#ffffff', { glow: 0.7 }), [x, -0.6, 0.3])), g = k.group([0, 0, 0], cloud, ...e, ...[-1, 1].map((s) => k.ball(0.11, pink, [0.44 * s, -0.05, 0.58], [1.2, 0.6, 0.4])), k.ball(0.07, eye, [0, -0.06, 0.63], [1, 0.8, 0.4]), ...hail);
  return { root: g, pose: ({ clip, a, frame }) => { const u = clip === 'hit' ? (frame ? -0.08 : 0.12) : sin(a) * 0.03; g.scale.set(1 + u, 1 - u, 1); hail.forEach((h, i) => { h.position.y = -0.5 - ((frame / 4 + i * 0.37) % 1) * 0.35; }); } };
} });

/* The audience, seen from behind: round heads with ears that bob. */
const HEADS: [string, (k: Kit, m: ReturnType<Kit['mat']>) => THREE.Object3D[]][] = [
  ['#c99a6b', (k, m) => [-1, 1].map((s) => k.ball(0.2, m, [0.36 * s, 0.42, 0]))],
  ['#eadfe6', (k, m) => [-1, 1].map((s) => { const e = k.ball(0.15, m, [0.2 * s, 0.72, 0], [0.8, 2.3, 0.7]); e.rotation.z = -0.14 * s; return e; })],
  ['#7d7a96', (k, m) => [-1, 1].map((s) => { const e = k.tube(0.2, 0.02, 0.36, m, [0.3 * s, 0.32, 0], 10); e.rotation.z = -0.3 * s; return e; })],
  ['#8fcf7c', (k, m) => [-1, 1].map((s) => k.ball(0.2, m, [0.28 * s, 0.4, 0.05]))],
  ['#8a5a4a', (k) => { const q = k.mat('#b98466'); return Array.from({ length: 30 }, (_, i) => { const y = 1 - (i / 30) * 1.3, a = i * 2.4, r = Math.sqrt(max(0, 1 - y * y)), t = k.tube(0.09, 0.01, 0.26, q, [cos(a) * r * 0.5, y * 0.46, sin(a) * r * 0.4], 7); t.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), new THREE.Vector3(cos(a) * r, y + 0.2, sin(a) * r).normalize()); return t; }); }],
  ['#f2b84d', (k) => { const m = k.mat('#ff8f5a'); return [k.ball(0.1, m, [0, 0.55, 0], [0.7, 1.7, 0.7]), k.ball(0.09, m, [0.12, 0.5, 0], [0.7, 1.5, 0.7])]; }],
];
const crowd = HEADS.map(([c, ears], i) => sheet({ name: `gast${i}`, scale: 19, canvas: 40, pitch: 12, centerY: 0.25, dirs: [180], clips: { idle: { frames: 1, fps: 1 }, wave: { frames: 2, fps: 4 } }, contrast: 0.9, build(k) {
  const m = k.mat(c), coat = k.mat(['#5d72c9', '#e8604f', '#f2c53d', '#5fb7b0', '#9b7be0', '#ff8fc0'][i]), arms = [-1, 1].map((s) => k.group([0.4 * s, -0.4, 0], k.ball(0.13, m, [0.12 * s, 0.5, 0]), k.sdf(S.limb([0, 0, 0], [0.12 * s, 0.42, 0], 0.12, 0.11), coat, box(0.4, -0.3, 0.7), 0.05)));
  const g = k.group([0, 0, 0], k.ball(0.52, m, [0, 0, 0], [1.06, 0.92, 0.9]), ...ears(k, m), k.ball(0.5, coat, [0, -0.66, 0], [1.05, 0.8, 0.8]), ...arms);
  return { root: g, pose: ({ clip, frame }) => arms.forEach((a, j) => { a.visible = clip === 'wave'; a.rotation.z = (j ? -1 : 1) * (frame ? 0.25 : -0.2); }) };
} }));

/* ------------------------------------------------ icons, 24 px, for menus */
const icon = (name: string, build: SheetDef['build'], o: Partial<SheetDef> = {}) => sheet({ name: `i-${name}`, scale: 16, canvas: 34, pitch: 16, centerY: 0.5, build, ...o });
const CHARM_ART: Record<CharmId, SheetDef['build']> = {
  schirm(k) { const a = k.mat('#e8604f'), b = k.mat('#fff3d6'), w = k.mat('#8a5648'); const g = k.group([0, 0.4, 0], k.sdf(S.cut(S.egg(0, 0, 0, 0.82, 0.62, 0.82), S.box(0, -0.6, 0, 1, 0.6, 1)), (x, _y, z) => (sin(Math.atan2(z, x) * 4 + 0.4) > 0 ? a : b), box(1, -0.2, 0.8), 0.05), k.tube(0.05, 0.05, 1, w, [0, -0.8, 0], 9), k.ball(0.08, w, [0, 0.66, 0]), k.ball(0.1, w, [0.1, -0.8, 0])); g.rotation.z = -0.3; return { root: g }; },
  ente(k) { const y = k.mat('#ffd23f'), o = k.mat('#ff8a3a', { weight: 2 }), e = k.mat('#2b1d33', { flat: true, weight: 4 }); const g = k.group([0, 0.3, 0], k.sdf(S.melt(0.15, S.egg(0, 0, 0, 0.62, 0.4, 0.42), S.ball(0.3, 0.52, 0, 0.36), S.limb([-0.4, 0, 0], [-0.72, 0.36, 0], 0.2, 0.05)), y, box(1.1, -0.6, 1.1), 0.05), k.ball(0.15, o, [0.66, 0.46, 0.05], [1.2, 0.6, 1]), k.ball(0.07, e, [0.42, 0.62, 0.3]), k.ball(0.22, k.mat('#f2b02f'), [-0.15, 0.02, 0.36], [1.3, 0.8, 0.4])); return { root: g }; },
  schnecke(k) { const b = k.mat('#e8c79a'), s = k.mat('#c9794f'), d = k.mat('#8a4a3f'), e = k.mat('#2b1d33', { flat: true, weight: 4 }); return { root: k.group([0, 0, 0], k.sdf(S.melt(0.12, S.limb([-0.65, 0.1, 0], [0.5, 0.1, 0], 0.13, 0.18), S.limb([0.5, 0.1, 0], [0.62, 0.62, 0], 0.17, 0.2)), b, [[-1, -0.2, -0.4], [1, 1, 0.4]], 0.05), k.ball(0.48, (x, y) => (sin(Math.hypot(x, y) * 17 - Math.atan2(y, x)) > 0.35 ? d : s), [-0.14, 0.56, 0], [1, 1, 0.65]), k.ball(0.06, e, [0.56, 0.68, 0.2]), ...[0, 0.18].map((x) => k.ball(0.07, b, [0.56 + x, 0.95, 0]))) }; },
  espresso(k) { const w = k.mat('#fff3d6'), c = k.mat('#7a4632', { flat: true }), r = k.mat('#e8604f'); const h = k.torus(0.2, 0.06, w, [0.56, 0.42, 0]); return { root: k.group([0, 0, 0], k.tube(0.78, 0.72, 0.07, r, [0, 0, 0], 28), k.lathe([[0, 0.08], [0.3, 0.08], [0.46, 0.3], [0.5, 0.7], [0.44, 0.7], [0.4, 0.5]], w), k.tube(0.42, 0.42, 0.03, c, [0, 0.6, 0], 24), h, ...[0, 1].map((i) => k.ball(0.07, k.mat('#ffffff', { glow: 0.4 }), [i * 0.22 - 0.1, 1 + i * 0.12, 0], [0.7, 1.9, 0.5]))) }; },
  spiegel(k) { const f = k.mat('#ff8fc0'), g = k.mat('#bfe8f2', { glow: 0.2 }), w = k.mat('#ffffff', { flat: true, weight: 2 }); const r = k.torus(0.48, 0.1, f, [0, 0.8, 0]); const o = k.group([0, 0, 0], r, k.ball(0.45, g, [0, 0.8, 0], [1, 1, 0.1]), k.box(0.08, 0.42, 0.03, w, [-0.12, 0.85, 0.08]), k.tube(0.09, 0.11, 0.5, f, [0, -0.15, 0], 12)); o.rotation.z = -0.3; return { root: o }; },
  alles(k) { const w = k.mat('#a9714f'), d = k.mat('#6d4a3e'), b = k.mat('#6fc3ff', { glow: 0.2 }); const g = k.group([0, 0.3, 0], k.ball(0.9, b, [0, -0.3, 0], [1, 0.16, 0.8]), ...[-0.55, -0.18, 0.2, 0.6].map((x, i) => { const p = k.box(0.3, 0.1, 0.8, w, [x, 0.36 + [0, 0.06, -0.12, 0.05][i], 0]); p.rotation.z = [0.05, -0.1, 0.35, -0.08][i]; return p; }), ...[-0.55, 0.6].map((x) => k.tube(0.07, 0.07, 0.8, d, [x, -0.3, 0.3], 9))); return { root: g }; },
};
const icons = [
  icon('perle', (k) => { const s = k.mat('#ffb7cf'), t = k.mat('#e88aae'); const shell = (r: number) => { const g = k.sdf(S.cut(S.egg(0, 0, 0, 0.72, 0.3, 0.62), S.box(0, 0.5, 0, 1, 0.5, 1)), (x, _y, z) => (sin(Math.atan2(x, z + 0.7) * 16) > 0.4 ? t : s), [[-0.9, -0.5, -0.8], [0.9, 0.3, 0.8]], 0.05); g.rotation.x = r; return g; }; const top = k.group([0, 0.4, -0.45], shell(0)); top.rotation.x = 1.5 + PI; top.children[0].position.z = -0.5; return { root: k.group([0, 0, 0], k.group([0, 0.32, 0], shell(0.1)), top, k.ball(0.27, k.mat(['#c9a8c9', '#ead3e6', '#fff3fa', '#ffffff', '#ffffff'], { glow: 0.2 }), [0, 0.5, 0.12])) }; }),
  icon('stern', (k) => ({ root: k.cookie(star(5, 0.75, 0.38), 0.2, k.mat(['#d9822b', '#f2a83a', '#ffd23f', '#ffe98a', '#fff8d0']), [0, 0.5, 0], 0.09) }), { pitch: 0 }),
  icon('stern-leer', (k) => ({ root: k.cookie(star(5, 0.75, 0.38), 0.2, k.mat('#b9b4cf'), [0, 0.5, 0], 0.09) }), { pitch: 0 }),
  icon('krone', (k) => { const h = HAT.krone(k); h.scale.setScalar(1.5); return { root: k.group([0, 0.1, 0], h) }; }),
  icon('schloss', (k) => { const g = k.mat('#ffd35e'), d = k.mat('#8a93b5'), e = k.mat('#4a3350', { flat: true }); return { root: k.group([0, 0, 0], k.torus(0.28, 0.08, d, [0, 0.72, 0]), k.sdf(S.box(0, 0.32, 0, 0.44, 0.36, 0.22, 0.12), g, box(0.6, -0.2, 0.8), 0.05), k.ball(0.1, e, [0, 0.36, 0.24], [1, 1, 0.4]), k.box(0.07, 0.2, 0.06, e, [0, 0.24, 0.24])) }; }, { pitch: 8 }),
  icon('noten', (k) => { const c = k.mat('#e8604f'), g = k.group([0, 0, 0], k.ball(0.24, c, [-0.4, 0.05, 0], [1.2, 0.9, 0.7]), k.ball(0.24, c, [0.38, 0.18, 0], [1.2, 0.9, 0.7]), k.box(0.09, 0.95, 0.12, c, [-0.18, 0.55, 0]), k.box(0.09, 0.95, 0.12, c, [0.6, 0.68, 0])); const b = k.box(0.86, 0.22, 0.12, c, [0.21, 1.06, 0]); b.rotation.z = 0.16; g.add(b); return { root: g }; }, { pitch: 0 }),
  icon('tag', (k) => { const w = k.mat('#fff3d6'), r = k.mat('#e8604f'), y = k.mat('#ffd23f', { weight: 2 }); return { root: k.group([0, 0, 0], k.sdf(S.box(0, 0.5, 0, 0.62, 0.62, 0.12, 0.08), (_x, y1) => (y1 > 0.78 ? r : w), box(0.8, -0.3, 1.3), 0.05), k.cookie(star(5, 0.3, 0.14), 0.06, y, [0, 0.36, 0.16]), ...[-0.3, 0.3].map((x) => k.box(0.09, 0.24, 0.1, k.mat('#8a5648'), [x, 1.1, 0.05]))) }; }, { pitch: 0 }),
  icon('hut', (k) => { const h = HAT.suedwester(k); h.scale.setScalar(1.35); return { root: k.group([0, 0.35, 0], h) }; }),
  icon('wunsch', (k) => { const e = k.mat('#ffe3b8'), s = k.mat('#e8604f', { weight: 2 }), d = k.mat('#d9a86c'); return { root: k.group([0, 0, 0], k.sdf(S.box(0, 0.5, 0, 0.78, 0.52, 0.1, 0.06), (x, y) => (abs(y - 0.45 - abs(x) * 0.62) < 0.05 ? d : e), box(0.95, -0.2, 1.2), 0.04), k.cookie(heart(0.2), 0.08, s, [0, 0.44, 0.14])) }; }, { pitch: 0 }),
  icon('takt', (k) => { const w = k.mat('#a9714f'), d = k.mat('#6d4a3e'), y = k.mat('#ffd23f', { weight: 1.6 }); const p = k.box(0.05, 0.95, 0.05, y, [0, 0.45, 0]), pen = k.group([0, 0.2, 0.36], p, k.ball(0.12, y, [0, 0.62, 0])); pen.rotation.z = -0.4; return { root: k.group([0, 0, 0], k.tube(0.75, 0.34, 1.25, (_x, h) => (h < 0.18 ? d : w), [0, 0, 0], 4), pen) }; }, { pitch: 8 }),
  icon('wuerfel', (k) => { const w = k.mat('#6fc3ff'), d = k.mat('#ffffff', { flat: true, weight: 2 }); const c = k.sdf(S.box(0, 0, 0, 0.48, 0.48, 0.48, 0.1), w, box(0.6, -0.6, 0.6), 0.05), g = k.group([0, 0.5, 0], c, k.ball(0.11, d, [0, 0, 0.48], [1, 1, 0.3]), ...[[-0.2, 0.2], [0.2, -0.2]].map(([a, b]) => k.ball(0.1, d, [a, b, 0.48], [1, 1, 0.3])), ...[[-0.18, 0], [0.18, 0]].map(([a, b]) => k.ball(0.1, d, [a, 0.48, b], [1, 0.3, 1]))); g.rotation.set(0.35, 0.6, 0); return { root: g }; }),
  icon('box', (k) => { const w = k.mat('#a9714f'), d = k.mat('#6d4a3e'); return { root: k.group([0, 0, 0], k.sdf(S.box(0, 0.45, 0, 0.75, 0.5, 0.5, 0.06), (x, y) => (abs(y - 0.6) < 0.05 || abs(abs(x) - 0.62) < 0.05 ? d : w), box(0.95, -0.2, 1.1), 0.05)) }; }),
  ...(Object.keys(CHARM_ART) as CharmId[]).map((c) => icon(c, CHARM_ART[c])),
  ...(Object.keys(HATS) as HatId[]).map((h) => icon(`hut-${h}`, (k) => { const o = HAT[h](k); o.scale.setScalar(1.25); return { root: k.group([0, 0.35, 0], o) }; })),
];
const lucky = sheet({ name: 'herz', scale: 14, canvas: 20, pitch: 0, centerY: 0, build: (k) => ({ root: k.cookie(heart(0.36), 0.12, k.mat('#ff6f91', { glow: 0.5 }), [0, 0, 0], 0.05) }) });
const note = sheet({ name: 'note', scale: 12, canvas: 24, pitch: 0, centerY: 0.4, build: (k) => { const c = k.mat('#ffffff', { flat: true, glow: 0.8 }); return { root: k.group([0, 0, 0], k.ball(0.24, c, [-0.1, 0, 0], [1.2, 0.9, 0.7]), k.box(0.12, 0.95, 0.12, c, [0.12, 0.5, 0]), k.box(0.32, 0.16, 0.12, c, [0.26, 0.88, 0])) }; } });

export default [...drums, ...LANE.flatMap((c, i) => notes(c, String(i))), ...notes(GOLD, 'g'), ball, ...crowd, ...icons, lucky, note];
