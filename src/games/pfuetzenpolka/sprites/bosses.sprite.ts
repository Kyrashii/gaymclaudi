import { S, THREE, sheet, type Kit, type Rig, type SheetDef } from '@sprites';
import type { BossId } from '../data';
import { blush, box, eyes } from './parts';

const { sin, cos, PI, abs, max } = Math;

/** Clips: idle, sing (their own phrase), listen (yours), lost (won over, cheering along). */
export const BOSS: Record<BossId, (k: Kit) => Rig> = {
  wurm(k) {
    const skin = k.mat('#e8909a'), band = k.mat('#c9667c'), light = k.mat('#ffc3c0'), brass = k.mat('#f0b93f'), deep = k.mat('#a8683a'), pearl = k.mat('#ffffff', { weight: 2 }), earth = k.mat('#8a5c48'), e = eyes(k, 0.2, 0.1, 0.4, 0.1);
    const segs = Array.from({ length: 9 }, (_, i) => k.ball(0.44 - i * 0.004, i % 3 === 1 ? band : skin, [0, 0, 0], [1, 0.72, 1])), head = k.group([0, 0, 0], k.sdf(S.melt(0.1, S.egg(0, 0.05, 0, 0.5, 0.48, 0.46), S.egg(0, -0.14, 0.22, 0.32, 0.18, 0.26)), (_x, y, z) => (y < -0.05 && z > 0.1 ? light : skin), box(0.8, -0.6, 0.7), 0.04), e.g, blush(k, 0.34, -0.1, 0.36));
    // A lady needs a monocle, a feathered hat and pearls.
    const mono = k.torus(0.15, 0.03, k.mat('#ffd35e', { flat: true, weight: 2 }), [0.2, 0.1, 0.45]), hat = k.group([0, 0.42, -0.02], k.tube(0.6, 0.58, 0.06, k.mat('#7b4f9e'), [0, 0, 0], 26), k.ball(0.36, k.mat('#7b4f9e'), [0, 0.08, 0], [1, 0.8, 1]), k.sdf(S.limb([0.3, 0.1, 0.1], [0.62, 0.6, -0.05], 0.14, 0.05), k.mat('#7fd9c9'), box(0.9, -0.2, 0.9), 0.05)); hat.rotation.z = -0.15; head.add(mono, hat);
    const beads = Array.from({ length: 11 }, (_, i) => { const a = (i / 10 - 0.5) * 2.8; return k.ball(0.075, pearl, [sin(a) * 0.45, 0, cos(a) * 0.45]); }), necklace = k.group([0, 0, 0], ...beads);
    const slide = k.group([0, 0, 0]), rod = (x: number) => { const t = k.tube(0.04, 0.04, 1, brass, [x, 0, 0], 10); t.rotation.x = PI / 2; return t; }; slide.add(rod(-0.1), rod(0.1), k.ball(0.1, brass, [0, 0, 1], [1.4, 0.5, 0.5]));
    const bell = k.lathe([[0.05, 0], [0.09, 0.3], [0.2, 0.5], [0.36, 0.58], [0.3, 0.56], [0.06, 0.35], [0, 0.3]], (x, y, z) => (Math.hypot(x, z) < 0.24 && y > 0.3 ? deep : brass), [0.3, 0.16, 0.1]); bell.rotation.set(PI / 2 - 0.4, 0, -0.2);
    const horn = k.group([0, 0, 0], slide, bell), mound = k.sdf(S.melt(0.2, S.egg(0, 0, 0, 0.95, 0.3, 0.7), S.ball(0.6, 0.05, 0.2, 0.25), S.ball(-0.65, 0.03, 0.1, 0.24)), earth, box(1.3, -0.4, 0.6), 0.07);
    const root = k.group([0, 0, 0], mound, ...segs, head, necklace, horn);
    return { root, pose: (p) => {
      const s = sin(p.a), sing = p.clip === 'sing', lost = p.clip === 'lost', bend = sing ? 0.28 : 0.14; let x = 0;
      segs.forEach((g, i) => { x = sin(p.a - i * 0.45) * bend * (i / 9); g.position.set(x, 0.2 + i * 0.27 * (1 + (sing ? s * 0.05 : 0)), 0); });
      const top = segs[8].position; head.position.set(top.x, top.y + 0.45, 0.04); head.rotation.set(sing ? -0.25 : lost ? -0.1 : 0.05, 0, sin(p.a - 3.6) * (lost ? 0.3 : 0.12)); necklace.position.set(segs[6].position.x, segs[6].position.y + 0.1, 0.02);
      horn.position.set(top.x + 0.05, top.y + (sing ? 0.36 : -0.4), 0.55); horn.rotation.set(sing ? -0.3 : 0.5, 0.5, 0); slide.position.z = sing ? 0.12 + s * 0.22 : 0; e.blink(sing || (p.clip === 'idle' && p.frame === 3) || lost);
    } };
  },
  ratte(k) {
    const fur = k.mat('#8d8798'), light = k.mat('#ddd3d6'), pink = k.mat('#f2a0a6'), coat = k.mat('#3f3a5c'), shirt = k.mat('#ffffff'), dark = k.mat('#2b1d33', { flat: true, weight: 3 }), brass = k.mat('#ffcf4d'), tie = k.mat('#e8604f', { weight: 2 }), gum = k.mat('#ffd23f');
    const body = k.sdf(S.melt(0.15, S.egg(0, 0, 0, 0.44, 0.5, 0.36), S.egg(0, -0.3, 0, 0.5, 0.25, 0.4)), (x, y, z) => (z > 0.2 && abs(x) < 0.16 ? shirt : coat), box(0.75, -0.7, 0.7), 0.04, [0, 0.95, 0]), knot = k.box(0.11, 0.42, 0.06, tie, [0, 0.98, 0.4]);
    const e = eyes(k, 0.22, 0.12, 0.4, 0.09), head = k.group([0, 1.72, 0.04], k.sdf(S.melt(0.14, S.egg(0, 0.06, 0, 0.52, 0.45, 0.46), S.limb([0, -0.06, 0.3], [0, -0.1, 0.66], 0.24, 0.1)), (_x, y, z) => (y < -0.08 && z > 0.2 ? light : fur), box(0.8, -0.6, 0.9), 0.04), k.ball(0.09, pink, [0, -0.06, 0.76]), k.box(0.1, 0.1, 0.04, k.mat('#ffffff', { flat: true, weight: 3 }), [0, -0.24, 0.62]), e.g);
    for (const s of [-1, 1]) head.add(k.ball(0.28, fur, [0.46 * s, 0.42, -0.06], [1, 1, 0.4]), k.ball(0.19, pink, [0.46 * s, 0.42, 0.05], [1, 1, 0.3]));
    const shades = k.group([0, 0.14, 0.44], ...[-1, 1].map((s) => k.box(0.27, 0.18, 0.06, dark, [0.19 * s, 0, 0])), k.box(0.5, 0.05, 0.05, dark, [0, 0.07, 0])); head.add(shades);
    head.add(k.tube(0.56, 0.54, 0.06, coat, [0, 0.42, 0], 24), k.tube(0.34, 0.31, 0.32, (_x, y) => (y < 0.1 ? shirt : coat), [0, 0.45, 0], 22));
    const feet = [-1, 1].map((s) => k.group([0.24 * s, 0.2, 0.04], k.sdf(S.melt(0.08, S.limb([0, 0.25, 0], [0, 0, 0], 0.15), S.egg(0, -0.06, 0.12, 0.16, 0.13, 0.24)), (_x, y) => (y < 0.14 ? dark : coat), box(0.45, -0.3, 0.5), 0.05)));
    const arms = [-1, 1].map((s) => k.group([0.42 * s, 1.15, 0.05], k.sdf(S.limb([0, 0, 0], [0.04 * s, -0.36, 0.26], 0.12, 0.12), (_x, y) => (y < -0.3 ? pink : coat), box(0.5, -0.6, 0.6), 0.04)));
    const sax = k.group([0.08, 1.02, 0.62], k.sdf(S.melt(0.06, S.limb([-0.12, 0.42, -0.1], [0, -0.3, 0], 0.06, 0.1), S.limb([0, -0.3, 0], [0.24, -0.34, 0.06], 0.1, 0.12), S.limb([0.24, -0.34, 0.06], [0.36, 0.06, 0.1], 0.12, 0.2)), brass, [[-0.5, -0.7, -0.4], [0.8, 0.6, 0.5]], 0.04), k.ball(0.15, k.mat('#a8683a'), [0.37, 0.17, 0.16], [1, 0.6, 0.9]), ...[0.1, -0.05, -0.2].map((y, i) => k.ball(0.04, shirt, [-0.05 + i * 0.03, y, 0.1])));
    const tail = k.sdf(S.melt(0.05, S.limb([0, 0, 0], [-0.55, -0.1, -0.1], 0.08, 0.06), S.limb([-0.55, -0.1, -0.1], [-0.85, 0.35, -0.1], 0.06, 0.03)), pink, [[-1.1, -0.4, -0.4], [0.3, 0.6, 0.3]], 0.04, [-0.2, 0.55, -0.3]), can = k.group([0, 0, 0], k.tube(0.85, 0.85, 0.14, k.mat('#6c7a93'), [0, -0.14, 0], 28), k.torus(0.72, 0.05, gum)); (can.children[1] as THREE.Object3D).rotation.x = PI / 2;
    const rig = k.group([0, 0, 0], body, knot, head, ...feet, ...arms, sax, tail), root = k.group([0, 0.1, 0], can, rig);
    return { root, pose: (p) => { const s = sin(p.a), sing = p.clip === 'sing', lost = p.clip === 'lost'; rig.position.y = lost ? abs(s) * 0.25 : sing ? abs(s) * 0.08 : 0; rig.rotation.z = sing ? s * 0.1 : 0; head.rotation.set(sing ? -0.12 : 0.04, 0, lost ? s * 0.2 : -s * 0.06); shades.position.y = lost ? 0.34 : 0.14; sax.rotation.set(sing ? -0.25 : 0, 0, sing ? s * 0.18 : 0.1); arms.forEach((a, i) => { a.rotation.set(0, 0, 0); if (lost) a.rotation.set(-0.3, 0, (i ? 1 : -1) * 2.2); }); sax.visible = !lost; feet[1].rotation.x = p.clip === 'idle' || p.clip === 'listen' ? -max(0, s) * 0.5 : 0; e.blink(lost); } };
  },
  wels(k) {
    const skin = k.mat('#86aebf'), belly = k.mat('#dfe3c9'), dark = k.mat('#4f7390'), vest = k.mat('#9c3b52'), gold = k.mat('#ffd35e', { weight: 2 }), wood = k.mat('#c0713c'), black = k.mat('#3a2e48'), white = k.mat('#fff3d6'), e = eyes(k, 0.42, 0.28, 0.55, 0.1), lid = k.mat('#6d95a9');
    const body = k.sdf(S.melt(0.25, S.egg(0, 0.2, 0, 0.86, 0.72, 0.62), S.egg(0, 0.62, 0.16, 0.92, 0.46, 0.56)), (x, y, z) => (y < 0.42 && z > 0.1 ? (y > -0.05 && abs(x) > 0.2 ? vest : belly) : skin), box(1.3, -0.7, 1.3), 0.06, [0, 0.55, 0]);
    const face = k.group([0, 1.12, 0], e.g, blush(k, 0.62, 0.02, 0.5), k.sdf(S.melt(0.05, S.limb([-0.34, 0, 0.66], [0, -0.06, 0.72], 0.05), S.limb([0.34, 0, 0.66], [0, -0.06, 0.72], 0.05)), dark, [[-0.6, -0.3, 0.4], [0.6, 0.2, 0.95]], 0.04));
    const lids = [-1, 1].map((s) => { const l = k.box(0.28, 0.1, 0.12, lid, [0.42 * s, 0.47, 0.58]); l.rotation.z = -0.12 * s; return l; }); face.add(...lids);
    const beard = [-1, 1].flatMap((s) => [0, 1].map((i) => { const g = k.group([0.5 * s, -0.05 - i * 0.12, 0.6], k.sdf(S.melt(0.05, S.limb([0, 0, 0], [0.45 * s, -0.1 - i * 0.2, 0.08], 0.07, 0.05), S.limb([0.45 * s, -0.1 - i * 0.2, 0.08], [0.72 * s, 0.1 - i * 0.3, 0.05], 0.05, 0.03)), dark, box(0.95, -0.7, 0.5), 0.045)); face.add(g); return g; }));
    const hat = k.group([0, 1.68, 0.04], k.tube(0.72, 0.7, 0.07, black, [0, 0, 0], 28), k.tube(0.42, 0.36, 0.3, (_x, y) => (y < 0.1 ? vest : black), [0, 0.05, 0], 24), k.ball(0.09, k.mat('#ff8fa3', { weight: 2 }), [0.34, 0.16, 0.24])); hat.rotation.z = 0.12;
    const l = k.group([-0.3, 0, 0], k.box(0.26, 0.42, 0.4, wood), k.box(0.1, 0.28, 0.04, gold, [0, 0, 0.21])), r = k.group([0.3, 0, 0], k.box(0.26, 0.42, 0.4, wood), k.box(0.1, 0.28, 0.04, gold, [0, 0, 0.21])), folds = Array.from({ length: 5 }, (_, i) => k.box(0.06, 0.38 - (i % 2) * 0.06, 0.34, i % 2 ? vest : white)), box2 = k.group([0, 0.62, 0.86], l, r, ...folds);
    const fins = [-1, 1].map((s) => k.group([0.8 * s, 0.7, 0.3], k.sdf(S.limb([0, 0, 0], [-0.12 * s, -0.06, 0.42], 0.16, 0.19), skin, box(0.6, -0.4, 0.7), 0.05)));
    const water = k.ball(1.25, k.mat('#7fd9e0', { glow: 0.2 }), [0, 0.06, 0], [1, 0.12, 0.8]), rig = k.group([0, 0, 0], body, face, hat, box2, ...fins), root = k.group([0, 0, 0], water, rig);
    return { root, pose: (p) => { const s = sin(p.a), sing = p.clip === 'sing', lost = p.clip === 'lost', w = 0.3 + (sing ? 0.14 + s * 0.14 : 0); rig.position.y = lost ? abs(s) * 0.2 : s * 0.03; rig.rotation.z = (sing || lost ? 0.09 : 0.02) * s; l.position.x = -w; r.position.x = w; l.rotation.z = sing ? 0.2 : 0; r.rotation.z = sing ? -0.2 : 0; folds.forEach((f, i) => f.position.set(((i - 2) / 2) * (w - 0.12), 0, 0)); fins.forEach((f, i) => { f.position.x = (i ? 1 : -1) * (0.62 + w * 0.5); f.rotation.z = lost ? (i ? 1 : -1) * (0.9 + s * 0.3) : 0; }); beard.forEach((b, i) => { b.rotation.z = sin(p.a + i) * 0.16; }); lids.forEach((q) => { q.position.y = lost ? 0.56 : 0.47; }); e.blink(sing || p.frame === 3 && p.clip === 'idle'); } };
  },
  krake(k) {
    const skin = k.mat('#e07a9c'), light = k.mat('#ffc6d0'), spot = k.mat('#c4567f'), e = eyes(k, 0.3, 0.1, 0.56, 0.12), white = k.mat('#fff9ee'), black = k.mat('#3a2e48'), wood = k.mat('#4f8f9f'), gold = k.mat('#ffd35e', { weight: 2 });
    const head = k.group([0, 1.35, 0], k.sdf(S.melt(0.2, S.egg(0, 0.36, -0.08, 0.78, 0.76, 0.66), S.egg(0, -0.05, 0.05, 0.66, 0.4, 0.58)), (x, y, z) => ([[0.4, 0.75, 0.3], [-0.5, 0.62, 0.2], [-0.2, 0.95, 0.2], [0.62, 0.4, 0.1]].some(([a, b, c]) => Math.hypot(x - a, y - b, z - c) < 0.17) ? spot : skin), box(1, -0.6, 1.3), 0.05), e.g, blush(k, 0.5, -0.08, 0.46, '#ff5f88'), k.torus(0.06, 0.03, black, [0, -0.1, 0.62]));
    head.add(k.torus(0.52, 0.06, gold, [0, 0.5, -0.02])); const band = head.children.at(-1)!; band.scale.set(1.45, 1.35, 1); head.add(k.ball(0.17, gold, [0.74, 0.42, 0.1]), k.ball(0.17, gold, [-0.74, 0.42, 0.1]));
    const keys = k.group([0, 0.72, 0.72], k.box(2.5, 0.3, 0.5, wood, [0, -0.18, 0]), k.box(2.3, 0.06, 0.42, white, [0, 0.02, 0.04]), ...Array.from({ length: 13 }, (_, i) => k.box(0.025, 0.07, 0.42, black, [-1.05 + i * 0.175, 0.025, 0.04])), ...[0, 1, 3, 4, 5, 7, 8, 10, 11].map((i) => k.box(0.1, 0.08, 0.24, black, [-1.05 + i * 0.175, 0.07, -0.06]))), legs = [-1, 1].map((s) => k.tube(0.07, 0.07, 0.6, wood, [1.05 * s, 0, 0.72], 9));
    const arm = (s: number, i: number) => { const x = 0.3 + i * 0.28, g = k.group([0.42 * s, 1.05, 0.1], k.sdf(S.melt(0.08, S.limb([0, 0, 0], [(x + 0.18) * s, 0.12 - i * 0.06, 0.2], 0.16, 0.12), S.limb([(x + 0.18) * s, 0.12 - i * 0.06, 0.2], [x * s, -0.24, 0.62], 0.12, 0.1)), (_a, y, z) => (z > 0.55 && y < -0.14 ? light : skin), box(1.6, -0.6, 0.6), 0.05)); return g; };
    const arms = [-1, 1].flatMap((s) => [0, 1, 2].map((i) => arm(s, i))), feet = [-1, 1].map((s) => k.sdf(S.melt(0.1, S.limb([0.2 * s, 0.7, 0], [0.6 * s, 0.1, 0.1], 0.2, 0.14), S.limb([0.6 * s, 0.1, 0.1], [1 * s, 0.12, 0.2], 0.14, 0.08)), skin, box(1.4, -0.2, 1), 0.06));
    const root = k.group([0, 0, 0], head, keys, ...legs, ...arms, ...feet);
    return { root, pose: (p) => { const s = sin(p.a), sing = p.clip === 'sing', lost = p.clip === 'lost'; head.position.y = 1.35 + (sing ? abs(s) * 0.08 : s * 0.03); head.rotation.z = sing ? s * 0.14 : lost ? s * 0.18 : s * 0.03; arms.forEach((a, i) => { a.rotation.set(sing ? max(0, sin(p.a * 2 + i * 1.7)) * -0.3 : 0, 0, lost && i % 3 !== 0 ? (i < 3 ? -1 : 1) * (0.9 + s * 0.3) : 0); }); e.blink(lost || (sing && p.frame === 1) || (p.clip === 'idle' && p.frame === 3)); } };
  },
  wolke(k) {
    const soft = k.mat(['#4d4a86', '#6b68a8', '#8f8ccb', '#b7b5e6', '#dedcf8'], { soft: true }), e = eyes(k, 0.42, 0.08, 0.86, 0.14), bolt = k.mat(['#e08a2b', '#ffb93f', '#ffe15e', '#fff3a0', '#ffffff'], { glow: 0.9 }), mouthM = k.mat('#3a2e58', { flat: true, weight: 2 }), tongue = k.mat('#ff8fa3', { flat: true }), bow = k.mat('#ffd23f'), rosy = blush(k, 0.72, -0.16, 0.72, '#ff9fc4');
    const cloud = k.sdf(S.melt(0.22, S.ball(0, 0.25, 0, 0.86), S.ball(-0.9, 0.02, 0, 0.62), S.ball(0.92, 0.05, 0, 0.64), S.ball(-0.45, 0.72, -0.05, 0.52), S.ball(0.5, 0.78, -0.05, 0.56), S.ball(-1.4, -0.2, 0, 0.38), S.ball(1.44, -0.18, 0, 0.4), S.egg(0, -0.3, 0, 1.5, 0.36, 0.55)), soft, [[-2, -0.9, -1], [2, 1.6, 1.1]], 0.08);
    const mouth = k.group([0, -0.2, 0.86], k.ball(0.17, mouthM, [0, 0, 0], [1.2, 1, 0.4]), k.ball(0.1, tongue, [0, -0.07, 0.05], [1.2, 0.7, 0.4])), brows = [-1, 1].map((s) => k.box(0.28, 0.07, 0.08, mouthM, [0.42 * s, 0.36, 0.86]));
    const ribbon = k.group([0.72, 1.12, 0.4], ...[-1, 1].map((s) => k.ball(0.22, bow, [0.22 * s, 0.03, 0], [1.1, 0.8, 0.5])), k.ball(0.11, k.mat('#e8904a'), [0, 0, 0.06])); ribbon.rotation.z = -0.3;
    const pts: [number, number][] = [[0.05, 0], [0.3, 0], [0.12, -0.34], [0.32, -0.34], [-0.12, -0.95], [0, -0.48], [-0.18, -0.48]], bolts = [-1, 1].map((s) => k.group([0.95 * s, -0.5, 0.2], k.cookie(pts, 0.12, bolt, [0, 0, 0], 0.04)));
    const body = k.group([0, 0, 0], cloud, e.g, rosy, mouth, ...brows, ribbon), root = k.group([0, 1.35, 0], body, ...bolts);
    return { root, pose: (p) => { const s = sin(p.a), sing = p.clip === 'sing', lost = p.clip === 'lost'; body.scale.set(1 - s * 0.02 + (sing ? 0.04 : 0), 1 + s * 0.03, 1); body.position.y = s * 0.05; body.rotation.z = lost ? s * 0.07 : 0; mouth.scale.set(sing ? 1.2 : lost ? 1.1 : 0.55, sing ? 1.3 + s * 0.3 : lost ? 0.8 : 0.35, 1); brows.forEach((b, i) => { b.rotation.z = (i ? 1 : -1) * (lost ? -0.3 : 0.35); b.position.y = lost ? 0.42 : 0.34; }); bolts.forEach((b, i) => { b.visible = sing; b.position.y = -0.45 - ((p.frame + i * 2) % 4) * 0.08; }); e.blink(lost || (p.clip === 'idle' && p.frame === 3)); } };
  },
};
const clips = { idle: { frames: 4, fps: 4 }, sing: { frames: 4, fps: 8 }, lost: { frames: 4, fps: 8 } };
const def = (id: BossId, scale: number, canvas: [number, number], centerY: number): SheetDef => sheet({ name: id, scale, canvas, pitch: 12, centerY, clips, contrast: 0.95, build: (k) => BOSS[id](k) });
export default [def('wurm', 21, [96, 100], 1.5), def('ratte', 21, [80, 96], 1.3), def('wels', 21, [96, 96], 1.15), def('krake', 21, [104, 96], 1.1), def('wolke', 21, [104, 88], 1.3)];
