import { S, sheet, type Clip, type Kit, type SheetDef } from '@sprites';
import { DIRS, PI, abs, cos, eyes, flat, limb, max, pair, shut, sin, soft } from './parts';

type P = { clip: string; a: number; t: number; frame: number };
const FULL = { pitch: 32, dirs: DIRS, contrast: 0.92 };

/** Mikado: round, grey, striped and convinced that everything belongs to him. */
function katze(k: Kit) {
  const fur = k.mat('#8f8ba8'), stripe = k.mat('#625d80'), white = k.mat('#fdf4ea'), pink = k.mat('#ff9fae', { weight: 1.4 }), collar = k.mat('#ef4f5f'), bell = k.mat('#ffd04a', { glow: 0.2, weight: 2 });
  const body = k.group([0, 0.72, -0.12]);
  body.add(k.sdf(S.melt(0.2, S.egg(0, 0, -0.3, 0.52, 0.5, 0.72), S.egg(0, 0.06, 0.25, 0.44, 0.44, 0.4)), (x, y, z) => (z > 0.35 && y < 0.2 || y < -0.28 ? white : sin(z * 9.5) > 0.45 && y > -0.05 ? stripe : fur), [[-0.75, -0.7, -1.2], [0.75, 0.7, 0.85]], 0.055));
  const neck = k.torus(0.36, 0.075, collar, [0, 0.22, 0.42]); neck.rotation.x = 1.15; body.add(neck, k.ball(0.11, bell, [0, 0.02, 0.72]));
  const head = k.group([0, 0.56, 0.52]);
  head.add(k.sdf(S.melt(0.12, S.egg(0, 0, 0, 0.58, 0.47, 0.46), S.egg(0, -0.16, 0.34, 0.24, 0.16, 0.18)), (x, y, z) => (y < -0.05 && z > 0.15 && abs(x) < 0.34 ? white : y > 0.18 && sin(x * 15 + PI / 2) > 0.35 ? stripe : abs(x) > 0.42 && sin(y * 16) > 0.3 ? stripe : fur), [[-0.8, -0.65, -0.65], [0.8, 0.65, 0.75]], 0.05));
  for (const s of [-1, 1]) { const ear = k.group([0.36 * s, 0.36, -0.02], k.sdf(S.limb([0, 0, 0], [0.07 * s, 0.3, 0], 0.19, 0.05), fur, [[-0.35, -0.3, -0.3], [0.35, 0.5, 0.3]], 0.045), k.sdf(S.limb([0, 0.02, 0.1], [0.06 * s, 0.22, 0.08], 0.1, 0.03), pink, [[-0.25, -0.2, -0.1], [0.25, 0.4, 0.3]], 0.04)); head.add(ear); }
  const open = eyes(k, 0.24, 0.05, 0.43, 0.1, { white: 1.5 }), closed = shut(k, 0.24, 0.05, 0.44, 0.13); head.add(open, closed, k.ball(0.055, flat(k, '#d9566b'), [0, -0.09, 0.53], [1.2, 0.8, 0.6]), pair(k, pink, 0.08, [0.4, -0.14, 0.34], [1, 0.6, 0.5]));
  body.add(head);
  const legs = [[-0.28, 0.32], [0.28, 0.32], [-0.3, -0.62], [0.3, -0.62]].map(([x, z]) => k.group([x, 0.42, z], limb(k, fur, [0, 0, 0], [0, -0.24, 0.02], 0.16, 0.13), k.ball(0.16, white, [0, -0.3, 0.06], [0.95, 0.7, 1.2])));
  const tail = k.group([0, 0.2, -0.95], limb(k, fur, [0, 0, 0], [0, 0.34, -0.22], 0.12, 0.12)), t2 = k.group([0, 0.34, -0.22], limb(k, stripe, [0, 0, 0], [0, 0.32, -0.05], 0.12, 0.11), limb(k, white, [0, 0.32, -0.05], [0, 0.44, 0.02], 0.12, 0.11)); tail.add(t2); body.add(tail);
  const root = k.group([0, 0, 0], body, ...legs);
  return { root, pose({ clip, a, frame }: P) {
    const s = sin(a), run = clip === 'run', walk = clip === 'walk', sleep = clip === 'sleep';
    root.position.y = 0; root.rotation.set(0, 0, 0); body.position.set(0, 0.72, -0.12); body.rotation.set(0, 0, 0); body.scale.set(1, 1, 1); head.rotation.set(0, 0, 0); head.position.set(0, 0.56, 0.52); tail.rotation.set(0, 0, s * 0.35); t2.rotation.z = s * 0.4;
    legs.forEach((l, i) => { l.visible = true; l.rotation.x = 0; l.position.y = 0.42; });
    if (walk || run) { const v = run ? 0.95 : 0.5; legs.forEach((l, i) => { const q = a + ((i === 0 || i === 3) ? 0 : PI) + (run && i > 1 ? 0.8 : 0); l.rotation.x = -sin(q) * v; l.position.y = 0.42 + max(0, cos(q)) * (run ? 0.14 : 0.08); }); root.position.y = run ? abs(s) * 0.16 : 0; body.rotation.x = run ? s * 0.12 : 0; body.position.y = 0.72 + (walk ? abs(cos(a)) * 0.04 : 0); head.rotation.z = walk ? s * 0.05 : 0; tail.rotation.x = run ? -1 : -0.1; }
    if (clip === 'idle') { head.rotation.z = s * 0.06; body.scale.y = 1 + s * 0.015; }
    if (clip === 'huh') { head.rotation.z = 0.22; head.position.y = 0.64 + frame * 0.03; tail.rotation.x = 0.3; }
    if (sleep) { const b = 1 + s * 0.045; body.position.y = 0.42; body.scale.set(1.06, 0.92 * b, 0.96); head.position.set(0.16, 0.12, 0.66); head.rotation.set(0.2, 0.2, 0.18); legs.forEach((l) => { l.visible = false; }); tail.rotation.set(-1.2, 1.3, 0); }
    open.visible = !sleep; closed.visible = sleep;
  } };
}

/** Rudi: a robot vacuum with one big eye and a sense of duty. */
function robo(k: Kit) {
  const shell = k.mat('#c3cfe3'), dark = k.mat('#4b5673'), teal = k.mat('#35c9b8', { glow: 0.35 }), glass = flat(k, '#22304f', 1.4), eye = k.mat('#7ff5e6', { flat: true, weight: 3, soft: true, glow: 0.8 }), off = flat(k, '#47577d', 3), brush = k.mat('#ffcf4a'), red = k.mat('#ff5f6e', { glow: 0.4, weight: 2.4 });
  const lid = k.group([0, 0, 0], k.lathe([[0, 0.62], [0.7, 0.6], [0.88, 0.5], [0.94, 0.36]], shell), k.lathe([[0.94, 0.37], [0.97, 0.3], [0.94, 0.24]], teal), k.lathe([[0.94, 0.25], [0.88, 0.1], [0.5, 0.06]], dark), k.tube(0.24, 0.2, 0.14, red, [0, 0.6, -0.42]));
  const face = k.sdf(S.egg(0, 0.42, 0.62, 0.56, 0.25, 0.38), glass, [[-0.75, 0.05, 0.1], [0.75, 0.8, 1.15]], 0.05), on = k.group([0, 0, 0], k.ball(0.15, eye, [0.21, 0.47, 0.95], [0.9, 1.15, 0.5]), k.ball(0.15, eye, [-0.21, 0.47, 0.95], [0.9, 1.15, 0.5])), slits = k.group([0, 0, 0], soft(k, 0.2, 0.06, 0.08, off, [0.19, 0.4, 0.96]), soft(k, 0.2, 0.06, 0.08, off, [-0.19, 0.4, 0.96]));
  const spin = [-1, 1].map((s) => k.group([0.72 * s, 0.09, 0.55], ...[0, 1, 2].map((i) => limb(k, brush, [0, 0, 0], [cos(i * 2.1) * 0.34, 0, sin(i * 2.1) * 0.34], 0.055, 0.04))));
  const hat = k.group([0.1, 0.62, 0.05], limb(k, dark, [0, 0, 0], [0, 0.34, 0], 0.045), k.ball(0.1, teal, [0, 0.4, 0]));
  const root = k.group([0, 0, 0], lid, face, on, slits, ...spin, hat);
  return { root, pose({ clip, a, t }: P) { const off = clip === 'aus'; on.visible = !off; slits.visible = off; spin.forEach((s, i) => { s.rotation.y = off ? 0 : (i ? 1 : -1) * t * 2.1; }); root.position.y = off ? -0.05 : abs(sin(a)) * 0.03; root.rotation.z = off ? 0.06 : sin(a) * 0.025; hat.rotation.z = off ? 1.2 : sin(a) * 0.25; on.scale.y = clip === 'huh' ? 1.12 : 1; } };
}

/** The Admiral on his stand. */
function papagei(k: Kit) {
  const red = k.mat('#ef5350'), blue = k.mat('#3f8fe0'), gold = k.mat('#ffc93f'), white = k.mat('#fff6e8'), beak = k.mat('#4a4058'), wood = k.mat('#a5704a'), brass = k.mat('#e0b050'), navy = k.mat('#2f3f73');
  const stand = k.group([0, 0, 0], k.tube(0.42, 0.34, 0.12, brass), k.tube(0.07, 0.07, 0.9, brass, [0, 0.1, 0]), limb(k, wood, [-0.5, 1.0, 0], [0.5, 1.0, 0], 0.085));
  const bird = k.group([0, 1.42, 0]);
  bird.add(k.sdf(S.melt(0.15, S.egg(0, 0, 0, 0.4, 0.5, 0.38), S.limb([0, -0.3, -0.2], [0, -0.75, -0.5], 0.16, 0.07)), (_x, y, z) => (z > 0.16 && y < 0.1 ? gold : y < -0.45 ? blue : red), [[-0.6, -1, -0.8], [0.6, 0.7, 0.6]], 0.05));
  const wings = [-1, 1].map((s) => { const w = k.group([0.35 * s, 0.16, -0.02], k.sdf(S.egg(0.06 * s, -0.24, 0, 0.13, 0.4, 0.27), (_x, y) => (y < -0.36 ? blue : y < -0.18 ? gold : red), [[-0.3, -0.75, -0.4], [0.3, 0.3, 0.4]], 0.045)); bird.add(w); return w; });
  const head = k.group([0, 0.52, 0.06], k.sdf(S.egg(0, 0.05, 0, 0.42, 0.38, 0.38), (x, y, z) => (z > 0.14 && y < 0.16 && abs(x) > 0.08 ? white : red), [[-0.55, -0.5, -0.5], [0.55, 0.55, 0.5]], 0.045), eyes(k, 0.2, 0.08, 0.34, 0.085));
  const upper = k.sdf(S.limb([0, 0, 0.32], [0, -0.14, 0.52], 0.15, 0.05), beak, [[-0.25, -0.3, 0.1], [0.25, 0.25, 0.7]], 0.04), lower = k.group([0, -0.1, 0.32], k.ball(0.09, beak, [0, 0, 0.04])); head.add(upper, lower);
  const hat = k.group([0, 0.36, -0.02], k.sdf(S.melt(0.05, S.egg(0, 0.02, 0, 0.42, 0.08, 0.3), S.egg(0, 0.14, 0, 0.3, 0.17, 0.2)), navy, [[-0.6, -0.15, -0.5], [0.6, 0.45, 0.5]], 0.04), k.ball(0.075, gold, [0, 0.14, 0.2])); head.add(hat); bird.add(head);
  return { root: k.group([0, 0, 0], stand, bird), pose({ clip, a, frame }: P) { const s = sin(a), cry = clip === 'ruf'; bird.position.y = 1.42 + (cry ? abs(s) * 0.12 : 0); wings.forEach((w, i) => { w.rotation.z = (i ? 1 : -1) * (cry ? 1.0 + s * 0.8 : 0.04 + max(0, s) * 0.05); }); head.rotation.z = clip === 'huh' ? 0.35 : cry ? 0 : s * 0.06; lower.rotation.x = cry ? 0.7 : 0; lower.position.y = cry && frame % 2 ? -0.24 : -0.1; hat.position.y = 0.36 + (cry ? abs(s) * 0.12 : 0); } };
}

/** Wurst the dachshund. Mostly nose, then a lot of dog. */
function dackel(k: Kit) {
  const fur = k.mat('#a8623a'), tan = k.mat('#e8ab6a'), ear = k.mat('#7a4229'), nose = flat(k, '#2b1d33', 3), collar = k.mat('#46b3a5'), pink = k.mat('#ff8f9d', { weight: 1.6 });
  const body = k.group([0, 0.5, 0], k.sdf(S.limb([0, 0, -0.72], [0, 0.04, 0.42], 0.31, 0.33), (_x, y) => (y < -0.16 ? tan : fur), [[-0.5, -0.5, -1.2], [0.5, 0.5, 0.95]], 0.055));
  const ring = k.torus(0.27, 0.07, collar, [0, 0.18, 0.56]); ring.rotation.x = 0.9; body.add(ring);
  const head = k.group([0, 0.42, 0.68], k.sdf(S.melt(0.14, S.egg(0, 0.05, 0, 0.36, 0.34, 0.34), S.limb([0, -0.05, 0.2], [0, -0.1, 0.6], 0.19, 0.13)), (x, y, z) => (y < -0.04 && z > 0.05 ? tan : z > 0.2 && y > 0.18 && abs(abs(x) - 0.16) < 0.06 ? tan : fur), [[-0.55, -0.5, -0.5], [0.55, 0.6, 0.9]], 0.045), k.ball(0.105, nose, [0, -0.03, 0.72], [1.15, 0.9, 0.8]));
  const open = eyes(k, 0.17, 0.12, 0.3, 0.08), closed = shut(k, 0.17, 0.13, 0.32, 0.1), tongue = k.ball(0.09, pink, [0, -0.22, 0.56], [0.9, 0.4, 1.3]); head.add(open, closed, tongue);
  const ears = [-1, 1].map((s) => { const e = k.group([0.3 * s, 0.2, -0.02], k.sdf(S.egg(0.05 * s, -0.24, 0, 0.1, 0.3, 0.18), ear, [[-0.25, -0.65, -0.3], [0.25, 0.2, 0.3]], 0.045)); head.add(e); return e; }); body.add(head);
  const tail = k.group([0, 0.14, -1.0], limb(k, fur, [0, 0, 0], [0, 0.34, -0.26], 0.085, 0.05)); body.add(tail);
  const legs = [[-0.22, 0.4], [0.22, 0.4], [-0.22, -0.68], [0.22, -0.68]].map(([x, z]) => k.group([x, 0.3, z], limb(k, fur, [0, 0, 0], [0, -0.14, 0], 0.12, 0.11), k.ball(0.125, tan, [0, -0.2, 0.05], [0.95, 0.7, 1.2])));
  const root = k.group([0, 0, 0], body, ...legs);
  return { root, pose({ clip, a, frame }: P) {
    const s = sin(a), go = clip === 'walk' || clip === 'spur', run = clip === 'run', sleep = clip === 'sleep';
    root.position.y = run ? abs(s) * 0.14 : 0; body.position.y = 0.5; body.rotation.set(run ? s * 0.12 : 0, 0, go ? s * 0.05 : 0); body.scale.set(1, 1, 1); head.position.set(0, 0.42, 0.68); head.rotation.set(0, 0, 0); tail.rotation.set(0, 0, s * (go ? 0.5 : 0.8)); ears.forEach((e, i) => { e.rotation.z = (i ? 1 : -1) * (run ? 0.6 + abs(s) * 0.8 : 0.08 + abs(s) * 0.08); });
    legs.forEach((l, i) => { l.visible = !sleep; const q = a + ((i === 0 || i === 3) ? 0 : PI); l.rotation.x = go || run ? -sin(q) * (run ? 1 : 0.6) : 0; l.position.y = 0.3 + (go || run ? max(0, cos(q)) * 0.08 : 0); });
    tongue.visible = run || clip === 'idle';
    if (clip === 'spur') { head.position.set(s * 0.12, 0.02, 0.8); head.rotation.x = 0.35 + (frame % 2) * 0.08; tail.rotation.z = s * 1.0; }
    if (clip === 'huh') { head.rotation.z = 0.3; head.position.y = 0.5; ears.forEach((e, i) => { e.rotation.z = (i ? 1 : -1) * 0.5; }); }
    if (sleep) { body.position.y = 0.3; body.scale.y = 0.94 + s * 0.04; head.position.set(0, 0.04, 0.78); }
    open.visible = !sleep; closed.visible = sleep;
  } };
}

/** A garden gnome with a whistle. */
function zwerg(k: Kit) {
  const stone = k.mat('#a5a0b5'), coat = k.mat('#4f8fd0'), skin = k.mat('#ffcfa8'), beard = k.mat('#fff8ec'), hat = k.mat('#e84f4f'), belt = k.mat('#4a3040'), gold = k.mat('#ffd04a', { weight: 2, glow: 0.2 }), boot = k.mat('#6b4a3a');
  const man = k.group([0, 0.18, 0], k.sdf(S.egg(0, 0.5, 0, 0.45, 0.5, 0.4), (_x, y) => (abs(y - 0.36) < 0.06 ? belt : coat), [[-0.6, -0.1, -0.55], [0.6, 1.1, 0.55]], 0.05), pair(k, boot, 0.18, [0.2, 0.07, 0.12], [1, 0.8, 1.3]), k.ball(0.09, gold, [0, 0.36, 0.4]));
  const head = k.group([0, 1.05, 0.03], k.ball(0.37, skin), eyes(k, 0.15, 0.06, 0.32, 0.075), k.ball(0.1, skin, [0, -0.04, 0.4]), pair(k, k.mat('#ff9f9f', { weight: 1.5 }), 0.07, [0.27, -0.04, 0.28], [1, 0.7, 0.5]), k.sdf(S.melt(0.1, S.egg(0, -0.28, 0.22, 0.34, 0.34, 0.2), S.ball(0, -0.55, 0.26, 0.12)), beard, [[-0.55, -0.85, -0.1], [0.55, 0.15, 0.6]], 0.045), k.sdf(S.limb([0, 0.18, 0], [0, 0.85, -0.12], 0.38, 0.05), hat, [[-0.6, -0.3, -0.6], [0.6, 1.1, 0.6]], 0.05), k.ball(0.1, gold, [0.08, -0.12, 0.45])); man.add(head);
  const base = k.tube(0.56, 0.5, 0.18, stone), arms = [-1, 1].map((s) => { const g = k.group([0.38 * s, 0.7, 0.05], limb(k, coat, [0, 0, 0], [0.08 * s, -0.22, 0.2], 0.12, 0.1), k.ball(0.11, skin, [0.08 * s, -0.24, 0.26])); man.add(g); return g; });
  return { root: k.group([0, 0, 0], base, man), pose({ clip, a, frame }: P) { const cry = clip === 'ruf'; man.position.y = 0.18 + (cry ? abs(sin(a)) * 0.12 : 0); arms.forEach((m, i) => { m.rotation.x = cry ? -1.9 + (i ? 1 : -1) * sin(a) * 0.4 : 0; }); head.rotation.z = cry ? sin(a) * 0.14 : clip === 'huh' ? 0.16 : 0; head.scale.y = cry && frame % 2 ? 1.06 : 1; } };
}

/** Frau Uhl from above, seen against the garden. */
function eule(k: Kit) {
  const brown = k.mat('#8a6a5a'), light = k.mat('#e8cfa8'), dark = k.mat('#5f4640'), beak = k.mat('#ffb63f', { weight: 2 }), gold = k.mat('#ffd84a', { flat: true, weight: 2, glow: 0.4 }), pupil = flat(k, '#2b1d33', 4);
  const body = k.group([0, 0.5, 0], k.sdf(S.egg(0, 0, -0.1, 0.42, 0.36, 0.58), (x, y, z) => (y < -0.05 || z > 0.2 ? light : sin(x * 14) * sin(z * 14) > 0.4 ? dark : brown), [[-0.6, -0.5, -0.85], [0.6, 0.5, 0.65]], 0.05));
  const head = k.group([0, 0.18, 0.45], k.ball(0.38, brown, [0, 0, 0], [1.1, 0.9, 0.9]), pair(k, light, 0.21, [0.17, 0.05, 0.22], [1, 1, 0.6]), pair(k, gold, 0.14, [0.17, 0.08, 0.32], [1, 1, 0.5]), pair(k, pupil, 0.075, [0.17, 0.09, 0.38]), k.sdf(S.limb([0, -0.02, 0.32], [0, -0.14, 0.42], 0.08, 0.03), beak, [[-0.2, -0.3, 0.1], [0.2, 0.2, 0.6]], 0.03), limb(k, dark, [0.2, 0.25, 0], [0.34, 0.46, -0.03], 0.09, 0.03), limb(k, dark, [-0.2, 0.25, 0], [-0.34, 0.46, -0.03], 0.09, 0.03)); body.add(head);
  const wings = [-1, 1].map((s) => { const w = k.group([0.3 * s, 0.06, 0], k.sdf(S.melt(0.1, S.egg(0.45 * s, 0, 0, 0.5, 0.08, 0.34), S.egg(0.85 * s, 0, -0.12, 0.35, 0.06, 0.2)), (x, _y, z) => (z < -0.16 ? dark : sin(x * 13) > 0.5 ? light : brown), [[-1.35, -0.2, -0.55], [1.35, 0.2, 0.5]], 0.05)); body.add(w); return w; });
  body.add(k.cookie([[-0.22, 0], [0.22, 0], [0.32, 0.4], [-0.32, 0.4]], 0.06, dark, [0, 0, -0.6])); body.children.at(-1)!.rotation.x = -PI / 2;
  return { root: k.group([0, 0, 0], body), pose({ clip, a }: P) { const s = sin(a), dive = clip === 'run'; body.rotation.x = dive ? 0.5 : 0.1; body.position.y = 0.5 + s * -0.07; wings.forEach((w, i) => { w.rotation.z = (i ? 1 : -1) * (dive ? 0.9 : s * 0.55); }); } };
}

/** Huibert has haunted the attic since 1903 and is still nervous about it. */
function geist(k: Kit) {
  const sheet = k.mat(['#7f8fd0', '#a5b5ea', '#cfdcff', '#e9f0ff', '#ffffff'], { glow: 0.45 }), pink = k.mat('#ffb0c9', { weight: 1.6, glow: 0.4 }), mouth = flat(k, '#5f5a90', 2.6), bow = k.mat('#7a5fd0', { glow: 0.2 });
  const waist = k.group([0, 0.3, 0]);
  const parts = [k.sdf(S.melt(0.18, S.egg(0, 0.62, 0, 0.52, 0.52, 0.46), S.egg(0, 0.25, 0, 0.5, 0.4, 0.42)), sheet, [[-0.7, -0.35, -0.65], [0.7, 1.3, 0.65]], 0.05)];
  const hem = Array.from({ length: 6 }, (_, i) => k.ball(0.2, sheet, [cos((i * PI) / 3) * 0.32, -0.08, sin((i * PI) / 3) * 0.27], [0.9, 1.3, 0.9]));
  const arms = [-1, 1].map((s) => k.group([0.46 * s, 0.5, 0.1], limb(k, sheet, [0, 0, 0], [0.18 * s, -0.08, 0.16], 0.14, 0.1)));
  const open = eyes(k, 0.19, 0.68, 0.42, 0.095), o = k.ball(0.08, mouth, [0, 0.47, 0.46], [1, 1.2, 0.5]);
  waist.add(...parts, ...hem, ...arms, open, o, pair(k, pink, 0.08, [0.34, 0.52, 0.36], [1, 0.6, 0.5]), k.ball(0.11, bow, [0.14, 0.22, 0.42], [1.1, 0.8, 0.6]), k.ball(0.11, bow, [-0.14, 0.22, 0.42], [1.1, 0.8, 0.6]), k.ball(0.07, bow, [0, 0.22, 0.46]));
  return { root: k.group([0, 0, 0], waist), pose({ clip, a }: P) { const s = sin(a), boo = clip === 'run', shy = clip === 'huh'; waist.position.y = 0.36 + s * 0.09; waist.rotation.x = boo ? 0.22 : 0; hem.forEach((h, i) => { h.position.y = -0.08 + sin(a + i * 2.1) * 0.08; }); arms.forEach((m, i) => { m.rotation.z = (i ? 1 : -1) * (boo ? 1.0 + s * 0.2 : s * 0.12); m.rotation.y = shy ? (i ? -1 : 1) * 0.9 : 0; }); o.scale.set(0.08 * (boo ? 1.7 : 1), 0.1 * (boo ? 1.8 : 1), 0.05); } };
}

const walker: Record<string, Clip> = { idle: { frames: 4, fps: 4 }, walk: { frames: 6, fps: 8 }, run: { frames: 6, fps: 13 }, huh: { frames: 2, fps: 4 }, sleep: { frames: 4, fps: 2.4 } };
const one = (name: string, scale: number, canvas: number, centerY: number, clips: Record<string, Clip>, build: SheetDef['build'], more: Partial<SheetDef> = {}) => sheet({ ...FULL, name, scale, canvas, centerY, clips, build, ...more });
const PORTRAIT = (name: string, build: (k: Kit) => ReturnType<typeof katze>, scale: number, centerY: number) => sheet({ name: `kopf-${name}`, scale, canvas: 52, pitch: 12, centerY, dirs: [18], clips: { idle: { frames: 1, fps: 1 } }, build: (k) => { const r = build(k); return { root: r.root, pose: (p) => r.pose({ ...p, clip: 'idle' }) }; } });
export default [
  one('katze', 15, 72, 0.75, walker, katze),
  one('robo', 12.5, 48, 0.4, { idle: { frames: 4, fps: 10 }, huh: { frames: 2, fps: 6 }, aus: { frames: 1, fps: 1 } }, robo),
  one('papagei', 14.5, 60, 1.1, { idle: { frames: 4, fps: 4 }, huh: { frames: 1, fps: 1 }, ruf: { frames: 4, fps: 12 } }, papagei),
  one('dackel', 15.5, 64, 0.5, { ...walker, spur: { frames: 6, fps: 11 } }, dackel),
  one('zwerg', 14, 56, 0.9, { idle: { frames: 1, fps: 1 }, huh: { frames: 1, fps: 1 }, ruf: { frames: 4, fps: 12 } }, zwerg),
  one('eule', 18, 72, 0.5, { idle: { frames: 6, fps: 8 }, run: { frames: 1, fps: 1 } }, eule, { pitch: 55 }),
  one('geist', 16.5, 52, 0.75, { idle: { frames: 6, fps: 6 }, run: { frames: 4, fps: 9 }, huh: { frames: 2, fps: 4 } }, geist),
  PORTRAIT('katze', katze, 26, 1.0), PORTRAIT('robo', robo as any, 23, 0.5), PORTRAIT('papagei', papagei as any, 23, 1.5), PORTRAIT('dackel', dackel as any, 27, 0.75), PORTRAIT('zwerg', zwerg as any, 23, 1.05), PORTRAIT('eule', eule as any, 27, 0.6), PORTRAIT('geist', geist as any, 27, 0.8),
] as SheetDef[];
