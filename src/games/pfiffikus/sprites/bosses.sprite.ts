import { S, THREE, sheet, star, type Kit, type Rig, type SheetDef } from '@sprites';
import { eyes, inks } from './foes.sprite';

const { sin, cos, PI, abs, max } = Math;
const boss = (name: string, clips: NonNullable<SheetDef['clips']>, build: (k: Kit) => Rig, o: Partial<SheetDef> = {}) => sheet({ name, scale: 20, canvas: 110, pitch: 8, centerY: 1.4, dirs: [32], clips, build, ...o });

/** Röstbert, a chrome toaster with a temper. */
export const toaster = boss('toaster', { idle: { frames: 6, fps: 7 }, duck: { frames: 2, fps: 10 }, hop: { frames: 2, fps: 8 }, glut: { frames: 4, fps: 12 }, leer: { frames: 6, fps: 8 } }, (k) => {
  const m = inks(k), chrome = k.mat('#8fb7c9'), light = k.mat('#e8f3f6'), side = k.mat('#e2674f'), dark = k.mat('#4a3a55'), slot = k.mat('#2b1d33', { flat: true }), hot = k.mat(['#e8622c', '#ff8f3a', '#ffb84f', '#ffe08a', '#fff6cf'], { glow: 1, soft: true }), knob = k.mat('#ffd05a', { weight: 1.4 }), tongue = k.mat('#ff8fa0', { weight: 1.4 });
  const body = k.group([0, 0.2, 0]);
  body.add(k.sdf(S.box(0, 0.78, 0, 0.94, 0.72, 0.62, 0.34), (x, y) => (abs(x) > 0.72 ? side : y > 1.12 && y < 1.22 ? light : y < 0.26 ? dark : chrome), [[-1.2, -0.1, -0.9], [1.2, 1.7, 0.9]], 0.06));
  const slots = [-0.2, 0.2].map((z) => k.box(1.2, 0.06, 0.2, slot, [0, 1.5, z])), glow = [-0.2, 0.2].map((z) => k.box(1.2, 0.09, 0.2, hot, [0, 1.5, z])); body.add(...slots, ...glow);
  const face = eyes(k, m, 0.3, 0.86, 0.6, 0.16, dark, 0.4); body.add(face);
  const spiral = k.group(); for (const s of [-1, 1]) { const t = k.torus(0.13, 0.045, m.eye, [0.3 * s, 0.86, 0.66]); spiral.add(t, k.ball(0.045, m.eye, [0.3 * s, 0.86, 0.68])); } body.add(spiral);
  const mouth = k.group([0, 0.46, 0.62], k.box(0.44, 0.09, 0.08, slot)); for (let i = -1; i <= 1; i++) mouth.add(k.box(0.09, 0.09, 0.05, m.white, [i * 0.15, 0.02, 0.05])); body.add(mouth);
  const tng = k.ball(0.14, tongue, [0.1, 0.36, 0.68], [0.9, 1.3, 0.5]); body.add(tng);
  const lever = k.group([0.98, 0.95, 0.1], k.box(0.2, 0.12, 0.26, knob)); body.add(lever);
  const slices = [-0.2, 0.2].map((z, i) => { const s = k.cookie([[-0.46, -0.4], [0.46, -0.4], [0.5, 0.3], [0.3, 0.42], [-0.3, 0.42], [-0.5, 0.3]], 0.12, k.mat(i ? '#c98645' : '#e0a55c'), [0, 1.4, z]); body.add(s); return s; });
  const feet = [-1, 1].map((s) => k.group([0.55 * s, 0.12, 0.1], k.ball(0.2, dark, [0, 0, 0], [1.2, 0.7, 1.3])));
  return { root: k.group([0, 0, 0], body, ...feet), pose: ({ clip, a, frame }) => {
    const h = clip === 'glut', l = clip === 'leer', q = clip === 'duck' ? 0.78 + frame * 0.04 : clip === 'hop' ? 1.12 : 1 + sin(a) * 0.025;
    body.scale.set(1 / Math.sqrt(q), q, 1 / Math.sqrt(q)); body.position.y = 0.2; body.rotation.z = h ? (frame % 2 ? 0.05 : -0.05) : l ? sin(a) * 0.09 : 0;
    glow.forEach((g) => { g.visible = h || l; }); slots.forEach((s) => { s.visible = !(h || l); }); face.visible = !l; spiral.visible = l; tng.visible = l; mouth.visible = !l;
    slices.forEach((s, i) => { s.visible = !l; s.position.y = 1.42 + (h ? 0.12 : 0) + (i ? 0.08 : 0) + sin(a + i) * 0.03; }); lever.position.y = h ? 0.45 : 1.0;
    feet.forEach((f, i) => { f.position.y = clip === 'hop' ? 0.02 + i * 0.06 : 0.12; f.rotation.x = clip === 'hop' ? 0.5 : 0; });
  } };
});

export const summsel = boss('summsel', { move: { frames: 4, fps: 20 }, aim: { frames: 2, fps: 16 }, dive: { frames: 2, fps: 16 }, stuck: { frames: 6, fps: 10 } }, (k) => {
  const m = inks(k), y = k.mat('#ffbe2e'), b = k.mat('#55304f'), fluff = k.mat('#fff0c4'), wing = k.mat('#d8efff', { glow: 0.3 }), gold = k.mat('#ffe27a', { glow: 0.35, weight: 1.4 }), red = k.mat('#e8506f', { weight: 1.6 }), blush = k.mat('#ff9486', { weight: 1.5 });
  const body = k.group([0, 1.0, 0]);
  const tail = k.group([0, -0.2, 0], k.sdf(S.melt(0.12, S.egg(0, -0.18, 0, 0.56, 0.5, 0.54), S.limb([0, -0.35, 0], [0, -0.72, 0], 0.4, 0.14)), (_x, yy) => (Math.floor((yy + 3) * 4.6) % 2 ? b : y), [[-0.8, -1, -0.8], [0.8, 0.5, 0.8]], 0.05));
  const sting = k.tube(0.02, 0.1, 0.42, b, [0, -1.2, 0], 10); tail.add(sting); body.add(tail);
  const ruff = k.group([0, 0.22, 0]); for (let i = 0; i < 12; i++) { const a = (i / 12) * PI * 2; ruff.add(k.ball(0.17, fluff, [cos(a) * 0.42, 0, sin(a) * 0.42])); } body.add(ruff);
  const head = k.group([0, 0.62, 0.02], k.sdf(S.egg(0, 0, 0, 0.54, 0.47, 0.48), y, [[-0.7, -0.6, -0.6], [0.7, 0.6, 0.6]], 0.05), eyes(k, m, 0.22, 0.02, 0.43, 0.13, b, 0.3), k.ball(0.09, blush, [-0.38, -0.14, 0.34]), k.ball(0.09, blush, [0.38, -0.14, 0.34]), k.ball(0.05, red, [0, -0.2, 0.47], [1.5, 0.8, 0.6]));
  const crown = k.group([0, 0.42, 0], k.tube(0.27, 0.31, 0.13, gold, [0, 0, 0], 20)); for (let i = 0; i < 6; i++) { const a = (i / 6) * PI * 2; crown.add(k.tube(0.1, 0.01, 0.22, gold, [cos(a) * 0.27, 0.1, sin(a) * 0.27], 9), k.ball(0.045, red, [cos(a) * 0.3, 0.05, sin(a) * 0.3])); } head.add(crown);
  for (const s of [-1, 1]) head.add(k.sdf(S.limb([0.22 * s, 0.36, 0.16], [0.42 * s, 0.7, 0.3], 0.04), b, [[-0.6, 0.2, 0], [0.6, 0.85, 0.5]], 0.035), k.ball(0.08, b, [0.43 * s, 0.72, 0.31])); body.add(head);
  const wings = [-1, 1].map((s) => { const g = k.group([0.3 * s, 0.2, -0.3], k.ball(0.5, wing, [0.46 * s, 0.24, 0], [1.05, 0.6, 0.14]), k.ball(0.32, wing, [0.36 * s, -0.12, 0], [1, 0.55, 0.14])); body.add(g); return g; });
  return { root: k.group([0, 0, 0], body), pose: ({ clip, a, frame }) => {
    wings.forEach((w, i) => { const s = i ? 1 : -1; w.rotation.y = s * (0.2 + sin(a) * 0.7); w.rotation.z = clip === 'dive' ? s * 0.9 : clip === 'stuck' ? s * -0.5 : s * sin(a) * 0.3; });
    body.position.y = clip === 'stuck' ? 0.86 : 1.35 + (clip === 'move' ? cos(a) * 0.04 : 0); body.rotation.z = clip === 'stuck' ? sin(a) * 0.16 : clip === 'aim' ? (frame ? 0.06 : -0.06) : 0; tail.scale.y = clip === 'dive' ? 1.15 : 1; crown.rotation.z = clip === 'stuck' ? 0.4 : 0;
  } };
}, { canvas: 120, centerY: 1.4 });

/** One sheet for each number of scoops that is left. */
export const gustl = [3, 2, 1].map((n) => boss(`gustl-${n}`, { idle: { frames: 6, fps: 7 }, cast: { frames: 2, fps: 10 }, roll: { frames: 8, fps: 18 }, dizzy: { frames: 6, fps: 9 } }, (k) => {
  const m = inks(k), cols = [k.mat('#ff9fbd'), k.mat('#8fd9c4'), k.mat('#fff1cf')], cone = k.mat('#d99a55'), grid = k.mat('#b57238'), choc = k.mat('#6b3a35'), sprinkle = [k.mat('#ffd84f', { weight: 2 }), k.mat('#6fb8ff', { weight: 2 }), k.mat('#ff6f91', { weight: 2 })], cherry = k.mat('#e23b4f', { weight: 1.4 }), lid = k.mat('#4a6a92');
  const all = k.group([0, 0, 0]), parts: THREE.Object3D[] = [];
  const base = k.group([0, 0.2, 0], k.lathe([[0.52, 0], [0.62, 0.36], [0.7, 0.42], [0.66, 0.5]], (x, y, z) => (Math.floor((Math.atan2(x, z) * 4 + y * 5) / 0.8) % 2 === 0 !== (Math.floor((Math.atan2(x, z) * 4 - y * 5) / 0.8) % 2 === 0) ? grid : cone))); all.add(base);
  for (let i = 0; i < n; i++) {
    const r = 0.72 - i * 0.05, c = cols[(3 - n + i) % 3], g = k.group([0, 0.98 + i * 0.75, 0]);
    const drips = Array.from({ length: 9 }, (_, j) => { const a = (j / 9) * PI * 2 + i; return S.ball(cos(a) * r * 0.86, -0.28 - (j % 3) * 0.05, sin(a) * r * 0.86, 0.17); });
    g.add(k.sdf(S.melt(0.1, S.ball(0, 0, 0, r), ...drips), c, [[-1, -0.7, -1], [1, 0.9, 1]], 0.06));
    parts.push(g); all.add(g);
  }
  const top = parts[n - 1], R = 0.72 - (n - 1) * 0.05;
  top.add(k.sdf(S.melt(0.08, S.egg(0, R * 0.42, 0, R * 0.86, R * 0.66, R * 0.86), ...Array.from({ length: 7 }, (_, j) => S.ball(cos(j * 0.9) * R * 0.78, R * 0.3 - (j % 2) * 0.12, sin(j * 0.9) * R * 0.78, 0.14))), (_x, y) => (y > -1 ? choc : choc), [[-1, -0.3, -1], [1, 1.1, 1]], 0.06), k.ball(0.17, cherry, [0, R * 1.18, 0]));
  for (let j = 0; j < 9; j++) { const a = j * 2.4, q = 0.35 + (j % 3) * 0.17; const b = k.box(0.14, 0.05, 0.05, sprinkle[j % 3], [cos(a) * q * R * 1.05, R * 0.42 + Math.sqrt(max(0.02, 1 - q * q)) * R * 0.68, sin(a) * q * R * 1.05]); b.rotation.set(a, a * 2, 0); top.add(b); }
  const face = eyes(k, m, 0.22, -0.12, R * 0.93, 0.12, lid, 0.42); top.add(face);
  const spiral = k.group(); for (const s of [-1, 1]) spiral.add(k.torus(0.1, 0.04, m.eye, [0.22 * s, -0.1, R * 0.97])); top.add(spiral);
  const arms = [-1, 1].map((s) => { const g = k.group([0.62 * s, 0.95 + (n > 1 ? 0.35 : 0), 0.1], k.sdf(S.limb([0, 0, 0], [0.42 * s, -0.12, 0.2], 0.09), cone, [[-0.7, -0.4, -0.2], [0.7, 0.3, 0.5]], 0.04), k.ball(0.17, cols[2], [0.48 * s, -0.12, 0.24])); all.add(g); return g; });
  return { root: k.group([0, 0, 0], all), pose: ({ clip, a, frame }) => {
    const roll = clip === 'roll', dz = clip === 'dizzy', H = (0.8 + n * 0.75) / 2;
    all.rotation.set(0, 0, roll ? -a : 0); all.position.set(roll ? sin(-a) * H : 0, roll ? H - cos(a) * H + (n > 1 ? 0.1 : 0) : 0, 0); if (roll) { const c = Math.min(1, 1.5 / (0.8 + n * 0.75)); all.scale.setScalar(max(0.72, c)); } else all.scale.set(1, clip === 'cast' ? 0.92 + frame * 0.1 : 1 + sin(a) * 0.02, 1);
    parts.forEach((p, i) => { p.position.x = roll ? 0 : sin(a + i * 0.9) * (dz ? 0.12 : 0.03) * (i + 1); });
    face.visible = !dz; spiral.visible = dz; arms.forEach((g, i) => { g.rotation.z = (i ? 1 : -1) * (clip === 'cast' ? 1.1 : dz ? -0.4 : sin(a) * 0.15); });
  } };
}, { canvas: 120, centerY: 1.6 }));

export const espresso = boss('espresso', { idle: { frames: 6, fps: 8 }, cast: { frames: 4, fps: 14 }, offen: { frames: 6, fps: 9 } }, (k) => {
  const m = inks(k), plum = k.mat('#b0628e'), gold = k.mat('#ffc95a', { weight: 1.2 }), dark = k.mat('#3b2747'), steel = k.mat('#cfd3e8'), fire = k.mat(['#e8622c', '#ff8f3a', '#ffb84f', '#ffe08a', '#fff6cf'], { glow: 1, soft: true }), hair = k.mat('#fff1dc', { weight: 1.8 }), glass = k.mat('#fff6df', { glow: 0.4 }), red = k.mat('#e8506f', { weight: 1.5 }), cup = k.mat('#fff4e6');
  const body = k.group([0, 0.12, 0]);
  body.add(k.sdf(S.box(0, 0.42, 0, 1.12, 0.42, 0.72, 0.16), (_x, y) => (y > 0.7 ? gold : dark), [[-1.3, -0.1, -0.9], [1.3, 1, 0.9]], 0.06), k.sdf(S.box(0, 1.52, -0.05, 1.0, 0.76, 0.62, 0.3), (x, y) => (y > 2.02 && y < 2.12 ? gold : abs(x) > 0.84 ? gold : plum), [[-1.2, 0.6, -0.9], [1.2, 2.5, 0.8]], 0.06));
  body.add(k.lathe([[0.62, 0], [0.66, 0.06], [0.5, 0.3], [0.2, 0.46], [0.02, 0.5]], (_x, y) => (y < 0.09 ? gold : plum), [0, 2.24, -0.05]), k.ball(0.14, gold, [0, 2.8, -0.05]));
  const eagle = k.cookie(star(5, 0.17, 0.08), 0.06, gold, [0, 2.42, 0.42]); body.add(eagle);
  const face = eyes(k, m, 0.36, 1.78, 0.55, 0.15, dark, 0.45); for (const q of [-1, 1]) body.add(k.ball(0.21, cup, [0.36 * q, 1.78, 0.5], [1, 1.1, 0.5]));
  face.position.z = 0.06; body.add(face);
  const mono = k.torus(0.23, 0.035, gold, [0.36, 1.78, 0.6]); body.add(mono);
  const stache = k.group([0, 1.42, 0.62]); for (const s of [-1, 1]) stache.add(k.sdf(S.melt(0.05, S.limb([0.05 * s, 0, 0], [0.36 * s, -0.03, 0], 0.11, 0.09), S.limb([0.36 * s, -0.03, 0], [0.58 * s, 0.15, -0.03], 0.09, 0.03)), hair, [[-0.8, -0.3, -0.25], [0.8, 0.35, 0.25]], 0.04)); body.add(stache);
  const door = k.group([0, 1.02, 0.6], k.box(0.72, 0.34, 0.1, steel), k.ball(0.07, red, [0.22, 0, 0.08])), core = k.group([0, 1.02, 0.55], k.box(0.7, 0.36, 0.08, fire)); body.add(door, core);
  const pipes = [-1, 1].map((s) => { const g = k.group([1.04 * s, 1.3, 0.2], k.sdf(S.melt(0.05, S.limb([0, 0, 0], [0.22 * s, 0.08, 0.1], 0.09), S.limb([0.22 * s, 0.08, 0.1], [0.28 * s, -0.42, 0.2], 0.08, 0.06)), steel, [[-0.6, -0.7, -0.2], [0.6, 0.4, 0.5]], 0.04)); body.add(g); return g; });
  body.add(k.lathe([[0.1, 0], [0.18, 0.02], [0.22, 0.24]], cup, [0.52, 0.8, 0.42]), k.lathe([[0.1, 0], [0.18, 0.02], [0.22, 0.24]], cup, [-0.52, 0.8, 0.42]), k.ball(0.17, glass, [-0.7, 2.0, 0.42], [1, 1, 0.4]));
  const wheels = [-0.7, 0.7].map((x) => k.group([x, 0.14, 0.4], k.ball(0.2, dark), k.ball(0.09, gold, [0, 0, 0.17])));
  return { root: k.group([0, 0, 0], body, ...wheels), pose: ({ clip, a, frame }) => {
    const open = clip === 'offen', c = clip === 'cast', q = 1 + sin(a) * 0.015 + (c ? (frame % 2) * 0.03 : 0);
    body.scale.set(1, q, 1); body.rotation.z = c ? (frame % 2 ? 0.03 : -0.03) : open ? sin(a) * 0.05 : 0; door.visible = !open; core.visible = open; stache.rotation.z = sin(a) * 0.08; stache.position.y = 1.42 + (open ? sin(a * 2) * 0.03 : 0); face.scale.y = open ? 0.6 : 1; face.position.y = open ? 0.7 : 0;
    pipes.forEach((p, i) => { p.rotation.z = (i ? 1 : -1) * (c ? 0.4 : sin(a) * 0.06); });
  } };
}, { canvas: 120, centerY: 1.5 });

/** Baronin Baiser, a meringue with a cherry hat and a very small fan. */
export const baiser = boss('baiser', { move: { frames: 6, fps: 7 }, cast: { frames: 4, fps: 12 }, fall: { frames: 2, fps: 14 }, stuck: { frames: 6, fps: 9 } }, (k) => {
  const m = inks(k), white = k.mat('#fff6f2'), rose = k.mat('#ffc4d6'), deep = k.mat('#f08fb2'), gold = k.mat('#ffcf5c', { weight: 1.3 }), cherry = k.mat('#e23b57', { weight: 1.3 }), lid = k.mat('#c58ae0', { weight: 1.3 }), lips = k.mat('#d8344f', { weight: 1.8 }), blush = k.mat('#ff94ad', { weight: 1.5 }), fanA = k.mat('#8fd3e8'), fanB = k.mat('#fff1dc'), leaf = k.mat('#6fb35c');
  const swirl = (r: number, h: number, y: number) => k.lathe([[r * 0.55, 0], [r * 0.95, h * 0.12], [r, h * 0.42], [r * 0.82, h * 0.8], [r * 0.6, h]], (x, yy, z) => { const q = sin(Math.atan2(z, x) * 9 + (yy / h) * 1.8 + y * 3); return q > 0.72 ? deep : q > 0.2 ? rose : white; }, [0, y, 0], 60);
  const body = k.group([0, 0.12, 0]), skirt = k.group([0, 0, 0], swirl(1.0, 0.62, 0), swirl(0.8, 0.5, 0.5)); body.add(skirt);
  const pearls = k.group([0, 0.98, 0]); for (let i = 0; i < 14; i++) { const a = (i / 14) * PI * 2; pearls.add(k.ball(0.075, gold, [cos(a) * 0.52, 0, sin(a) * 0.52])); } body.add(pearls);
  const head = k.group([0, 1.4, 0], k.sdf(S.egg(0, 0, 0, 0.55, 0.47, 0.5), white, [[-0.7, -0.6, -0.6], [0.7, 0.6, 0.6]], 0.05)), face = eyes(k, m, 0.21, 0.02, 0.45, 0.12, lid, 0.12);
  head.add(face, k.ball(0.09, blush, [-0.38, -0.14, 0.34]), k.ball(0.09, blush, [0.38, -0.14, 0.34]), k.ball(0.055, lips, [0, -0.19, 0.48], [1.5, 0.9, 0.6]));
  const spiral = k.group(); for (const s of [-1, 1]) spiral.add(k.torus(0.1, 0.035, m.eye, [0.21 * s, 0.03, 0.49])); head.add(spiral);
  const hair = k.group([0, 0.3, -0.05], swirl(0.5, 0.4, 0), swirl(0.36, 0.36, 0.32), swirl(0.2, 0.32, 0.6)); hair.rotation.z = -0.12; const c = k.group([0.0, 1.0, 0], k.ball(0.19, cherry), k.ball(0.09, leaf, [0.17, 0.15, 0], [1.6, 0.5, 0.8])); hair.add(c); head.add(hair); body.add(head);
  const arm = (s: number) => { const g = k.group([0.62 * s, 0.82, 0.15], k.sdf(S.limb([0, 0, 0], [0.34 * s, -0.08, 0.2], 0.1, 0.08), white, [[-0.6, -0.3, -0.2], [0.6, 0.3, 0.5]], 0.04)); body.add(g); return g; };
  const left = arm(-1), right = arm(1), fan = k.group([0.38, -0.04, 0.24]); for (let i = -3; i <= 3; i++) { const p = k.box(0.1, 0.5, 0.03, i % 2 ? fanA : fanB, [0, 0.27, 0]), q = k.group([0, 0, i * 0.004], p); q.rotation.z = -i * 0.24; fan.add(q); } fan.add(k.ball(0.06, gold)); right.add(fan);
  return { root: k.group([0, 0, 0], body), pose: ({ clip, a, frame }) => {
    const st = clip === 'stuck', c2 = clip === 'cast', fl = clip === 'fall';
    body.position.y = st ? 0.02 : 0.2 + sin(a) * 0.04; body.rotation.z = st ? sin(a) * 0.13 : fl ? (frame ? 0.25 : -0.25) : sin(a) * 0.04; skirt.rotation.y = c2 ? a : a / 9;
    skirt.scale.y = st ? 0.72 : 1; head.position.y = st ? 1.14 : 1.4; pearls.position.y = st ? 0.74 : 0.98; hair.rotation.z = st ? 0.3 + sin(a) * 0.1 : -0.12 + sin(a) * 0.04;
    face.visible = !st; spiral.visible = st; left.rotation.z = st ? 0.3 : c2 ? -1 : fl ? -1.4 : sin(a) * 0.12; right.rotation.z = st ? -0.3 : c2 ? 0.7 + (frame % 2) * 0.5 : fl ? 1.4 : 0.15 + sin(a) * 0.2; left.position.y = right.position.y = st ? 0.6 : 0.82;
  } };
}, { canvas: 120, centerY: 1.4 });

export default [toaster, summsel, ...gustl, espresso, baiser];
