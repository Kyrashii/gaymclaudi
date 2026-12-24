import { S, THREE, sheet, type Clip, type Kit, type Rig } from '@sprites';
import { DIRS, PI, abs, cos, eyes, leafShape, max, sin, squash, stroke } from './parts';

const boss = (name: string, build: (k: Kit) => Rig, clips: Record<string, Clip>, o: { scale?: number; canvas?: number; centerY?: number; dirs?: number[] } = {}) =>
  sheet({ name, scale: o.scale ?? 14, canvas: o.canvas ?? 110, pitch: 30, centerY: o.centerY ?? 1.3, dirs: o.dirs ?? [0], contrast: 0.92, clips, build });

/** A grumpy turnip who thinks the cellar is his kingdom. */
const knurz = boss('knurz', (k) => {
  const skin = k.mat('#e88fb0'), pale = k.mat('#fbe3dc'), leaf = k.mat('#5fae57'), leaf2 = k.mat('#93d468'), gold = k.mat('#ffc94a', { weight: 1.3 }), dark = k.mat('#7a3f5a'), g = k.group([0, 0, 0]);
  g.add(k.sdf(S.melt(0.3, S.egg(0, 1.0, 0, 1.12, 0.95, 1.02), S.limb([0, 0.4, 0], [0, 0.02, 0], 0.6, 0.3)), (x, y, z) => (y < 0.62 + sin(Math.atan2(z, x) * 5) * 0.12 ? pale : skin), [[-1.35, -0.4, -1.3], [1.35, 2.15, 1.3]], 0.07));
  g.add(eyes(k, { x: 0.38, y: 1.1, z: 0.94, r: 0.19, lid: skin, tilt: 0.42, shine: true, weight: 2.5 }));
  const mouth = k.ball(0.22, k.mat('#5b1f3c', { flat: true }), [0, 0.72, 0.98], [1.3, 0.6, 0.4]); g.add(mouth);
  for (const s of [-1, 1]) g.add(k.ball(0.15, k.mat('#ff6f91', { weight: 1.3 }), [0.68 * s, 0.82, 0.8], [1, 0.6, 0.5]), stroke(k, dark, [[0.16 * s, 1.52, 0.8], [0.56 * s, 1.42, 0.8]], 0.06, 0.08));
  const crown = k.group([0, 1.86, 0]); crown.add(k.tube(0.5, 0.56, 0.2, gold, [0, 0, 0], 20)); for (let i = 0; i < 6; i++) crown.add(k.tube(0.15, 0.02, 0.3, gold, [cos(i * PI / 3 + 0.5) * 0.48, 0.16, sin(i * PI / 3 + 0.5) * 0.48], 9)); g.add(crown);
  const tuft = k.group([0, 1.95, 0]);
  const leaves = Array.from({ length: 7 }, (_, i) => { const p = k.group(), l = k.cookie(leafShape(0.62, 0.3), 0.06, (x) => (abs(x) < 0.06 ? leaf2 : leaf), [0, 0.68, 0], 0.03); p.add(l); p.rotation.order = 'YXZ'; p.rotation.y = (i / 7) * PI * 2; tuft.add(p); return p; }); g.add(tuft);
  const arms = [-1, 1].map((s) => { const a = k.group([1.02 * s, 0.85, 0.2], stroke(k, pale, [[0, 0, 0], [0.32 * s, -0.12, 0.18], [0.42 * s, -0.42, 0.34]], 0.13, 0.09)); g.add(a); return a; });
  return { root: k.group([0, 0, 0], g), pose: ({ clip, a, t }) => {
    const spin = clip === 'spin', dizzy = clip === 'dizzy'; g.rotation.set(0, 0, dizzy ? sin(a) * 0.16 : 0); squash(g, clip === 'pop' ? 0.8 + sin(t * PI) * 0.4 : 1 + sin(a * (spin ? 2 : 1)) * 0.035);
    tuft.rotation.y = spin ? a / 7 * 2 : 0; leaves.forEach((l) => (l.rotation.x = spin ? 1.25 : dizzy ? 1.9 : 0.55 + sin(a) * 0.08));
    arms.forEach((m, i) => (m.rotation.z = (i ? 1 : -1) * (spin ? 0.5 + sin(a) * 0.15 : dizzy ? -0.35 : clip === 'pop' ? 1.2 : 0.1 + sin(a) * 0.1))); mouth.scale.setScalar(0.22); mouth.scale.set(0.28, dizzy ? 0.07 : spin ? 0.2 : 0.12, 0.09); } };
}, { spin: { frames: 6, fps: 14 }, dizzy: { frames: 6, fps: 7 }, pop: { frames: 4, fps: 10, loop: false } });

const klapp = boss('klapp', (k) => {
  const shell = k.mat('#e8604f'), spot = k.mat('#ffab7a'), pale = k.mat('#ffe0c0'), moss = k.mat('#5fa58a'), wood = k.mat('#a9764a'), iron = k.mat('#5c668c'), g = k.group([0, 0.8, 0]);
  g.add(k.sdf(S.egg(0, 0, 0, 1.2, 0.72, 0.85), (x, y, z) => (y < -0.15 && z > 0.2 ? pale : y > 0.42 && sin(x * 5) * sin(z * 6) > 0.1 ? moss : sin(x * 6 + 1) * sin(z * 7) > 0.6 ? spot : shell), [[-1.4, -0.9, -1.1], [1.4, 0.95, 1.1]], 0.07));
  for (const s of [-1, 1]) { const e = k.group([0.36 * s, 0.5, 0.42], k.tube(0.1, 0.09, 0.45, shell, [0, 0, 0], 10), k.ball(0.25, k.mat('#ffffff', { weight: 1.3 }), [0, 0.55, 0.02]), k.ball(0.13, k.mat('#2b1d33', { flat: true, weight: 3 }), [-0.02 * s, 0.53, 0.24], [0.9, 1.2, 0.5])); const lid = k.box(0.52, 0.2, 0.4, shell, [0, 0.76, 0.1]); lid.rotation.z = 0.35 * s; e.add(lid); g.add(e); }
  g.add(k.ball(0.17, k.mat('#6b2038', { flat: true }), [0, -0.12, 0.84], [1.6, 0.6, 0.4]));
  const claw = (s: number) => { const c = k.group([1.25 * s, 0.05, 0.5], k.sdf(S.cut(S.egg(0, 0.25, 0, 0.42, 0.55, 0.3), S.limb([-0.05 * s, 0.4, 0.1], [-0.05 * s, 1.2, 0.1], 0.08, 0.25)), shell, [[-0.6, -0.5, -0.5], [0.6, 0.95, 0.5]], 0.06), stroke(k, shell, [[0, -0.2, 0], [-0.32 * s, -0.3, -0.2]], 0.15, 0.15)); g.add(c); return c; };
  const claws = [claw(-1), claw(1)];
  // The lid of the old water barrel.
  const lid = k.group([0, 0, 1.05]), disc = k.geo(new THREE.CylinderGeometry(0.82, 0.82, 0.12, 24), (x, _y, z) => (Math.hypot(x, z) > 0.7 ? iron : abs(((x + 2) * 3.2) % 1 - 0.5) > 0.42 ? iron : wood)); disc.rotation.x = PI / 2 - 0.15; lid.add(disc, k.ball(0.14, iron, [0, 0, 0.12])); g.add(lid);
  const legs = [-1, 1].flatMap((s) => [-0.4, 0, 0.3].map((z) => { const l = k.group([0.9 * s, -0.3, z], stroke(k, shell, [[0, 0, 0], [0.45 * s, 0.1, 0], [0.6 * s, -0.48, 0]], 0.12, 0.05)); g.add(l); return l; }));
  return { root: k.group([0, 0, 0], g), pose: ({ clip, a }) => {
    const bare = clip === 'bare'; lid.visible = !bare; g.rotation.z = bare ? sin(a) * 0.08 : sin(a) * 0.03; g.position.y = 0.8 + abs(sin(a)) * 0.07;
    claws.forEach((c, i) => { c.rotation.z = (i ? -1 : 1) * (bare ? -0.4 + sin(a * 2) * 0.3 : clip === 'blow' ? 0.1 : 0.45 + sin(a) * 0.12); c.position.y = bare ? 0.4 : 0.05; }); legs.forEach((l, i) => (l.rotation.z = sin(a + i * 1.7) * 0.3)); lid.position.y = sin(a) * 0.05; } };
}, { move: { frames: 6, fps: 12 }, blow: { frames: 2, fps: 8 }, bare: { frames: 6, fps: 12 } }, { centerY: 1, canvas: 120 });

const widder = (ice: boolean) => boss(ice ? 'widder' : 'widder-nackt', (k) => {
  const wool = k.mat(ice ? ['#5f8fd8', '#86b6ee', '#b4dcfa', '#e2f6ff', '#ffffff'] : '#fff3e4', { glow: ice ? 0.15 : 0 }), face = k.mat('#6b5a86'), horn = k.mat('#e8c27a'), band = k.mat('#b98a4a'), hoof = k.mat('#453a5c'), g = k.group([0, 0.85, 0]);
  const curls = Array.from({ length: 16 }, (_, i) => { const y = 1 - ((i + 0.5) / 16) * 2, q = Math.sqrt(1 - y * y), a = i * 2.4; return S.ball(cos(a) * q * 0.55, y * 0.42, sin(a) * q * 0.7 - 0.15, 0.36); });
  g.add(k.sdf(S.melt(0.06, S.egg(0, 0, -0.15, 0.72, 0.6, 0.85), ...curls), wool, [[-1.1, -0.95, -1.35], [1.1, 1, 1.1]], 0.065));
  if (ice) for (const [x, z, r, h] of [[-0.45, -0.3, 0.5, 0.8], [0.4, -0.5, -0.45, 0.75], [0, -0.7, 0, 0.95], [0.1, 0, -0.1, 0.65]]) { const c = k.tube(0.17, 0.01, h, k.mat(['#3f78d0', '#6fb0f2', '#a8e0fb', '#e8fbff', '#ffffff'], { glow: 0.4 }), [x, 0.45, z], 6); c.rotation.set(-0.35, 0, r); g.add(c); }
  const head = k.group([0, 0.18, 0.78]); head.add(k.sdf(S.melt(0.12, S.egg(0, 0, 0, 0.42, 0.42, 0.4), S.egg(0, -0.18, 0.28, 0.28, 0.24, 0.26)), face, [[-0.6, -0.6, -0.6], [0.6, 0.6, 0.75]]), k.ball(0.38, wool, [0, 0.36, -0.08], [1.1, 0.6, 0.9]));
  head.add(eyes(k, { x: 0.22, y: 0.08, z: 0.36, r: 0.12, color: ice ? '#bff2ff' : '#ffffff', lid: ice ? face : undefined, tilt: 0.45, glow: ice ? 0.8 : 0.1 }));
  if (!ice) head.add(eyes(k, { x: 0.22, y: 0.06, z: 0.42, r: 0.07 }));
  for (const s of [-1, 1]) { const pts = Array.from({ length: 9 }, (_, i) => { const a = -0.6 + i * 0.62, r = 0.42 - i * 0.034; return [(0.42 + i * 0.045) * s, 0.16 + sin(a + 1.6) * r, -0.05 - cos(a + 1.6) * r] as [number, number, number]; }); for (let i = 1; i < pts.length; i++) head.add(stroke(k, i % 2 ? horn : band, [pts[i - 1], pts[i]], 0.18 - i * 0.012, 0.17 - i * 0.012)); }
  g.add(head);
  const legs = [[-0.4, 0.35], [0.4, 0.35], [-0.4, -0.6], [0.4, -0.6]].map(([x, z]) => { const l = k.group([x, -0.45, z], k.tube(0.13, 0.15, 0.4, face, [0, -0.38, 0], 10), k.ball(0.15, hoof, [0, -0.36, 0.03], [1, 0.6, 1.1])); g.add(l); return l; });
  return { root: k.group([0, 0, 0], g), pose: ({ clip, a }) => { const run = clip === 'run', dazed = clip === 'dazed'; legs.forEach((l, i) => (l.rotation.x = run ? sin(a + (i % 3 ? PI : 0)) * 0.8 : 0)); g.position.y = 0.85 + (run ? abs(sin(a)) * 0.14 : 0); head.rotation.set(run ? 0.45 : clip === 'aim' ? 0.55 + sin(a) * 0.12 : dazed ? 0.2 : 0, 0, dazed ? sin(a) * 0.3 : 0); g.rotation.z = dazed ? sin(a) * 0.06 : 0; g.rotation.x = clip === 'aim' ? 0.12 : 0; squash(g, 1); } };
}, { run: { frames: 6, fps: 16 }, aim: { frames: 4, fps: 12 }, dazed: { frames: 6, fps: 6 } }, { dirs: DIRS, scale: 13.5 });

/** The small sulking tree inside all the armour. Also used once it is happy. */
export function sapling(k: Kit, happy: boolean) {
  const bark = k.mat('#a9764f'), leaf = k.mat(happy ? '#7fd05f' : '#8a6fa8'), leaf2 = k.mat(happy ? '#c4f07f' : '#b795cf'), g = k.group();
  g.add(k.sdf(S.melt(0.16, S.egg(0, 0.48, 0, 0.36, 0.44, 0.34), S.limb([0, 0.8, 0], [0, 1.05, 0], 0.17, 0.1), S.ball(-0.22, 0.08, 0.06, 0.15), S.ball(0.22, 0.08, 0.06, 0.15)), bark, [[-0.6, -0.15, -0.55], [0.6, 1.25, 0.55]]));
  g.add(eyes(k, { x: 0.16, y: 0.54, z: 0.31, r: 0.105, shine: true, lid: happy ? undefined : bark, tilt: -0.35 }), k.ball(0.07, k.mat('#ff9d8a', { weight: 1.5 }), [0.27, 0.4, 0.27]), k.ball(0.07, k.mat('#ff9d8a', { weight: 1.5 }), [-0.27, 0.4, 0.27]));
  const crown = k.group([0, 1.15, 0]); for (let i = 0; i < 6; i++) { const p = k.group(), l = k.cookie(leafShape(0.3, 0.17), 0.05, (x) => (abs(x) < 0.04 ? leaf2 : leaf), [0, 0.3, 0], 0.03); p.add(l); p.rotation.order = 'YXZ'; p.rotation.set(i === 0 ? 0 : 0.95, i * PI * 0.4, 0); crown.add(p); } g.add(crown);
  return { g, crown };
}
const dornling = boss('dornling', (k) => {
  const { g, crown } = sapling(k, false), vine = k.mat('#5b3a62'), thorn = k.mat('#f3dcae'), rose = k.mat('#e0406a'), nut = k.mat('#7a4a3a'), nut2 = k.mat('#a06a4a');
  const armour = k.group([0, 0.75, 0]);
  for (let i = 0; i < 6; i++) { const r = k.torus(0.92 - (i % 3) * 0.06, 0.11, vine); r.rotation.set(i * 1.05, i * 0.7, i * 0.4); armour.add(r); }
  for (let i = 0; i < 34; i++) { const y = 1 - ((i + 0.5) / 34) * 2, q = Math.sqrt(1 - y * y), d = new THREE.Vector3(cos(i * 2.4) * q, y, sin(i * 2.4) * q), c = k.tube(0.1, 0.01, 0.34, thorn, [d.x * 0.92, d.y * 0.92, d.z * 0.92], 9); c.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d); if (!(d.z > 0.75)) armour.add(c); }
  for (const [x, y, z] of [[-0.6, 0.65, 0.4], [0.72, 0.1, 0.5], [0.1, 0.95, 0.1]]) armour.add(k.ball(0.18, rose, [x, y, z]));
  const petals = k.group([0, 0.75, 0]), blades = Array.from({ length: 6 }, (_, i) => { const p = k.group(), l = k.cookie(leafShape(0.62, 0.3), 0.06, (x) => (abs(x) < 0.05 ? thorn : rose), [0, 0.95, 0], 0.03); p.add(l); p.rotation.z = (i / 6) * PI * 2; petals.add(p); return p; });
  const nutshell = k.group([0, 0.75, 0], k.sdf(S.egg(0, 0, 0, 0.92, 0.95, 0.92), (x, y, z) => ((Math.floor((Math.atan2(z, x) / PI) * 8 + 20) + Math.floor(y * 6 + 9)) % 2 ? nut : nut2), [[-1.1, -1.1, -1.1], [1.1, 1.1, 1.1]], 0.07)); nutshell.add(eyes(k, { x: 0.28, y: 0.12, z: 0.84, r: 0.15, color: '#ffe27a', glow: 0.8, lid: nut, tilt: 0.5 }));
  return { root: k.group([0, 0, 0], g, armour, petals, nutshell), pose: ({ clip, a }) => {
    armour.visible = clip === 'dorn'; petals.visible = clip === 'flug'; nutshell.visible = clip === 'nuss'; g.visible = clip !== 'nuss';
    armour.rotation.y = sin(a) * 0.25; armour.scale.setScalar(1 + sin(a) * 0.03); blades.forEach((b, i) => (b.rotation.z = (i / 6) * PI * 2 + a / 6)); petals.rotation.x = -0.9;
    nutshell.rotation.z = sin(a) * 0.12; squash(g, clip === 'offen' ? 1 + sin(a) * 0.05 : 1); g.rotation.z = clip === 'offen' ? sin(a) * 0.1 : 0; crown.rotation.z = cos(a) * 0.1; g.position.y = max(0, clip === 'flug' ? 0.05 : 0); } };
}, { dorn: { frames: 6, fps: 8 }, flug: { frames: 6, fps: 14 }, nuss: { frames: 6, fps: 10 }, offen: { frames: 6, fps: 8 } }, { centerY: 0.9 });

/** A goose with a storm for a coat. */
export function goose(k: Kit) {
  const down = k.mat(['#a4acdc', '#cbd2f2', '#eef0ff', '#ffffff', '#ffffff']), grey = k.mat('#8d92cc'), beak = k.mat('#ff9d3f', { weight: 1.3 }), g = k.group([0, 0, 0]);
  const fluff = Array.from({ length: 18 }, (_, i) => { const y = 1 - ((i + 0.5) / 18) * 2, q = Math.sqrt(1 - y * y), a = i * 2.4; return S.ball(cos(a) * q * 0.72, 0.78 + y * 0.46, sin(a) * q * 0.66 - 0.05, 0.36); });
  const body = k.sdf(S.melt(0.07, S.egg(0, 0.78, -0.05, 0.86, 0.66, 0.8), ...fluff), down, [[-1.35, -0.1, -1.3], [1.35, 1.75, 1.2]], 0.07); g.add(body);
  const neck = k.group([0, 1.15, 0.42]); neck.add(k.sdf(S.melt(0.14, S.limb([0, 0, 0], [0, 0.72, 0.18], 0.3, 0.2), S.egg(0, 0.92, 0.22, 0.34, 0.31, 0.34)), down, [[-0.55, -0.4, -0.45], [0.55, 1.4, 0.75]], 0.05));
  neck.add(k.sdf(S.melt(0.05, S.egg(0, 0.82, 0.62, 0.17, 0.08, 0.24)), beak, [[-0.3, 0.65, 0.3], [0.3, 1, 0.95]], 0.035));
  for (let i = 0; i < 3; i++) { const t = k.tube(0.07, 0.02, 0.34 - i * 0.05, grey, [(i - 1) * 0.1, 1.18, 0.12], 9); t.rotation.z = -(i - 1) * 0.5; neck.add(t); }
  const awake = eyes(k, { x: 0.17, y: 0.98, z: 0.51, r: 0.085, lid: down, tilt: 0.4 }), sleepy = k.group([0, 0, 0], ...[-1, 1].map((s) => stroke(k, k.mat('#4a3566', { flat: true, weight: 3 }), [[0.1 * s, 0.97, 0.52], [0.18 * s, 0.93, 0.52], [0.26 * s, 0.97, 0.48]], 0.03))); neck.add(awake, sleepy);
  for (const s of [-1, 1]) neck.add(k.ball(0.07, k.mat('#ffa5bd', { weight: 1.5 }), [0.27 * s, 0.85, 0.45], [1, 0.7, 0.5])); g.add(neck);
  const wings = [-1, 1].map((s) => { const w = k.group([0.78 * s, 1.05, 0]), m = k.sdf(S.melt(0.07, S.egg(0.5 * s, 0, 0, 0.62, 0.3, 0.16), ...[0, 1, 2, 3].map((i) => S.limb([(0.5 + i * 0.16) * s, -0.05, 0], [(0.62 + i * 0.24) * s, -0.52 + i * 0.12, 0], 0.17, 0.1))), (x, y) => (y < -0.25 || abs(x) > 1.18 ? grey : down), [[-1.7, -0.8, -0.35], [1.7, 0.5, 0.35]], 0.06); w.add(m); g.add(w); return w; });
  const feet = [-1, 1].map((s) => { const f = k.ball(0.18, beak, [0.3 * s, 0.05, 0.4], [1, 0.4, 1.4]); g.add(f); return f; });
  return { g, body, neck, wings, feet, awake, sleepy };
}
const gans = boss('gans', (k) => {
  const { g, neck, wings, feet, awake, sleepy } = goose(k);
  return { root: k.group([0, 0, 0], g), pose: ({ clip, a }) => {
    const sit = clip === 'sitz', storm = clip === 'sturm', dive = clip === 'fall';
    wings.forEach((w, i) => { const s = i ? 1 : -1; w.rotation.set(0, sit ? s * 0.9 : storm ? -s * (0.5 + sin(a) * 0.5) : 0, s * (sit ? -0.75 + sin(a) * 0.05 : dive ? 1.05 + sin(a * 2) * 0.05 : storm ? 0.25 + sin(a) * 0.3 : 0.15 + sin(a) * 0.65)); w.scale.setScalar(sit ? 0.72 : 1); });
    neck.rotation.set(sit ? 0.35 + sin(a) * 0.12 : dive ? 0.7 : storm ? 0.35 : 0, 0, sit ? sin(a) * 0.1 : 0); awake.visible = !sit; sleepy.visible = sit; feet.forEach((f) => (f.visible = !sit)); squash(g, dive ? 0.92 : 1 + sin(a) * (sit ? 0.05 : 0.02)); g.position.y = sit || dive ? 0 : -sin(a) * 0.07; } };
}, { flug: { frames: 6, fps: 9 }, sturm: { frames: 6, fps: 16 }, fall: { frames: 2, fps: 14 }, sitz: { frames: 6, fps: 6 } }, { canvas: 130, scale: 13, centerY: 1.1 });

export default [gans, knurz, klapp, widder(true), widder(false), dornling];
