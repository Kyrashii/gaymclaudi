import { sheet, type Kit, type Pose } from '@sprites';
import { S, THREE, abs, cos, flag, mod, PI, seeded, sin, turn } from './parts';

/** Visitors from the big world. All look to the left. */
function cat(k: Kit) {
  const fur = k.mat('#f4dfc4'), patch = k.mat('#d98f58'), dark = k.mat('#80504a'), pink = k.mat('#f5929c', { weight: 1.5 }), line = k.mat('#4a2a38', { flat: true, weight: 4, soft: true }), eye = k.mat('#4a2a38', { flat: true, weight: 4, soft: true }), iris = k.mat('#8fca5a', { flat: true, weight: 2 }), shine = k.mat('#ffffff', { flat: true, weight: 6 }), collar = k.mat('#e2574f', { weight: 1.3 }), bell = k.mat('#ffcf5a', { weight: 1.5 });
  const spot = (x: number, y: number, z: number) => { const q = sin(x * 2.5 + 1.2) + cos(y * 3.2 + 0.4) + sin(z * 2.6 + x * 1.2); return q > 1.45 ? dark : q > 0.75 ? patch : fur; };
  const box: [[number, number, number], [number, number, number]] = [[-1.9, -1, -1.05], [1.9, 1.1, 1.05]];
  const lying = k.group([0.35, 0, 0], k.sdf(S.melt(0.32, S.egg(0, 0.66, 0, 1.4, 0.72, 0.78), S.egg(0.85, 0.56, 0.14, 0.72, 0.6, 0.68)), spot, [[-1.8, -0.2, -1.1], [2, 1.7, 1.15]], 0.06), k.ball(0.24, fur, [-0.95, 0.18, 0.86], [1.7, 0.75, 1]), k.ball(0.24, fur, [0.55, 0.17, 0.92], [1.6, 0.72, 0.9]));
  const standing = k.group([0.3, 1.32, 0], k.sdf(S.melt(0.3, S.egg(-0.1, 0, 0, 1.25, 0.58, 0.58), S.egg(-0.9, 0.12, 0, 0.55, 0.55, 0.52), S.egg(0.85, -0.02, 0, 0.55, 0.55, 0.55)), spot, box, 0.06));
  const leg = (x: number, z: number, m = fur) => { const g = k.group([x, 1.2, z], k.sdf(S.melt(0.1, S.limb([0, 0.05, 0], [0, -0.95, 0], 0.27, 0.17), S.egg(-0.08, -1.05, 0, 0.27, 0.15, 0.22)), (_x, y) => (y < -0.75 ? fur : m), [[-0.5, -1.35, -0.4], [0.5, 0.4, 0.4]], 0.05)); return g; }, legs = [leg(-0.75, 0.32, patch), leg(-0.55, -0.3), leg(1.05, 0.34), leg(1.2, -0.28, dark)];
  const head = k.group([-1.45, 1, 0.35], k.sdf(S.melt(0.12, S.egg(0, 0, 0, 0.76, 0.62, 0.6), S.limb([-0.4, 0.36, 0], [-0.56, 0.8, 0], 0.25, 0.05), S.limb([0.4, 0.36, 0], [0.56, 0.8, 0], 0.25, 0.05), S.egg(0, -0.2, 0.45, 0.3, 0.2, 0.18)), (x, y, z) => (y > 0.62 ? dark : x > 0.14 && y > 0.02 && z > -0.3 ? patch : x < -0.4 && y > 0.25 ? patch : fur), [[-1.1, -0.9, -0.8], [1.1, 1.1, 0.8]], 0.05));
  const open: THREE.Object3D[] = [], shut: THREE.Object3D[] = [];
  for (const s of [-1, 1]) {
    const arc = k.geo(new THREE.TorusGeometry(0.14, 0.035, 6, 14, PI), line, [0.31 * s, 0.0, 0.58]); shut.push(arc); const o = k.group([0.31 * s, 0.05, 0.53], k.ball(0.16, iris, [0, 0, 0], [0.95, 1.15, 0.4]), k.ball(0.115, eye, [-0.01, 0, 0.06], [0.85, 1.25, 0.4]), k.ball(0.04, shine, [-0.05, 0.08, 0.12])); open.push(o); head.add(arc, o, k.ball(0.11, pink, [0.52 * s, -0.18, 0.44], [1.1, 0.55, 0.4]));
    for (const q of [-0.05, 0.07]) head.add(k.sdf(S.limb([0.4 * s, -0.2 + q, 0.5], [0.92 * s, -0.22 + q * 2.4, 0.42], 0.03), line, [[Math.min(0.4 * s, 0.95 * s) - 0.05, -0.5, 0.3], [Math.max(0.4 * s, 0.95 * s) + 0.05, 0.1, 0.6]], 0.03));
  }
  head.add(k.ball(0.075, pink, [0, -0.11, 0.65], [1.2, 0.8, 0.6])); const neck = k.group([0, 0, 0], turn(k.torus(0.42, 0.08, collar), 1.2, 0, 0), k.ball(0.14, bell, [0, -0.2, 0.42]));
  const tail = Array.from({ length: 12 }, (_, i) => k.ball(0.2 - i * 0.006, i > 8 ? dark : i % 3 === 1 ? patch : fur));
  return {
    root: k.group([0, 0, 0], lying, standing, head, neck, ...legs, ...tail),
    pose({ clip, a, frame }: Pose) {
      const walk = clip === 'walk', happy = clip === 'purr', b = sin(a) * 0.03; lying.visible = !walk; standing.visible = walk; legs.forEach((g, i) => { g.visible = walk; const q = a + [0, PI, PI, 0][i]; g.rotation.z = sin(q) * 0.42; g.position.y = 1.2 + Math.max(0, cos(q)) * 0.12; });
      lying.scale.set(1, 1 + b, 1); standing.position.y = 1.32 + abs(sin(a)) * 0.05;
      head.position.set(walk ? -1.4 : -1.32, walk ? 1.98 + abs(sin(a)) * 0.07 : happy ? 1.42 + b * 2 : 0.66 + b, walk ? 0.2 : happy ? 0.35 : 0.62); head.rotation.z = happy ? sin(a) * 0.09 : walk ? sin(a) * 0.03 : 0.12; neck.position.set(head.position.x + 0.12, head.position.y - (walk || happy ? 0.52 : 0.34), head.position.z - 0.06); neck.visible = walk || happy;
      for (const o of open) o.visible = walk && frame !== 4; for (const s of shut) { s.visible = !walk || frame === 4; s.rotation.z = happy ? 0 : PI; }
      tail.forEach((o, i) => { const u = i / 11; if (walk) o.position.set(1.62 + sin(u * 1.7) * 0.45, 1.45 + u * 1.35, sin(a + u * 3) * 0.12); else o.position.set(1.95 - u * u * 1.5 + sin(u * 3) * 0.5, 0.2 + (happy ? Math.max(0, u - 0.7) * (0.35 + sin(a) * 0.35) : 0), 0.35 + sin(u * 2.4) * 0.75); });
    },
  };
}
function hedgehog(k: Kit) {
  const f = k.mat('#f6dcb8'), q = k.mat('#8f6550'), q2 = k.mat('#c79a72'), e = k.mat('#2b1d33', { flat: true, weight: 4 }), pink = k.mat('#ff9a9a', { weight: 1.5 }), w = k.mat('#ffffff', { flat: true, weight: 6 }), r = seeded(4);
  const body = k.group([0, 0.66, 0], k.sdf(S.melt(0.14, S.egg(0.15, 0.02, 0, 0.85, 0.66, 0.62), S.limb([-0.5, -0.08, 0.05], [-1.08, -0.18, 0.08], 0.38, 0.08), S.ball(-0.42, 0.42, 0.42, 0.14), S.ball(-0.42, 0.42, -0.32, 0.14)), (x) => (x > -0.2 ? q : f), [[-1.4, -0.8, -0.9], [1.2, 0.9, 0.9]], 0.05), k.ball(0.11, e, [-1.15, -0.16, 0.1]), k.ball(0.13, e, [-0.68, 0.08, 0.38], [0.8, 1.2, 0.6]), k.ball(0.045, w, [-0.73, 0.14, 0.47]), k.ball(0.09, pink, [-0.6, -0.12, 0.42], [1, 0.6, 0.6]));
  for (let i = 0; i < 95; i++) { const u = r() * 2 - 1, t = r() * PI * 2, s = Math.sqrt(1 - u * u), n = new THREE.Vector3(u, s * sin(t), s * cos(t)); if (n.x < -0.36 || n.y < -0.35) continue; const c = k.tube(0.012, 0.075, 0.36, i % 3 ? q : q2, [0, 0, 0], 6), g = k.group([0.15 + n.x * 0.8, 0.02 + n.y * 0.62, n.z * 0.58], c); g.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), n.clone().add(new THREE.Vector3(0.45, 0.1, 0)).normalize()); body.add(g); }
  const feet = [[-0.45, 0.32], [0.55, 0.34], [-0.4, -0.3], [0.6, -0.3]].map(([x, z]) => k.ball(0.15, f, [x, 0.1, z], [1.3, 0.7, 1]));
  return { root: k.group([0, 0, 0], body, ...feet), pose({ clip, a }: Pose) { const go = clip === 'walk', eat = clip === 'eat'; body.position.y = 0.66 + (go ? abs(sin(a)) * 0.06 : sin(a) * 0.015); body.rotation.z = eat ? 0.08 + sin(a) * 0.1 : go ? sin(a) * 0.04 : 0; feet.forEach((o, i) => { const p = a + (i === 0 || i === 3 ? 0 : PI); o.position.y = 0.1 + (go ? Math.max(0, cos(p)) * 0.12 : 0); o.position.x = [-0.45, 0.55, -0.4, 0.6][i] - (go ? sin(p) * 0.14 : 0); }); } };
}
function snail(k: Kit) {
  const f = k.mat('#ffe6c4'), f2 = k.mat('#f2c69a'), a = k.mat('#f0a0b4'), b = k.mat('#d2708e'), e = k.mat('#2b1d33', { flat: true, weight: 4 }), w = k.mat('#ffffff', { flat: true, weight: 6 }), pink = k.mat('#ff9a9a', { weight: 1.5 }), cu = k.mat('#6fc3e8'), gold = k.mat('#ffcf5a');
  const foot = k.sdf(S.melt(0.12, S.limb([1.5, 0.08, 0], [-0.7, 0.2, 0], 0.08, 0.28), S.egg(0, 0.14, 0, 1.1, 0.16, 0.36)), (_x, y) => (y < 0.09 ? f2 : f), [[-1.2, -0.1, -0.5], [1.7, 0.6, 0.5]], 0.05);
  const head = k.group([-0.85, 0.3, 0], k.sdf(S.melt(0.12, S.limb([0.1, 0, 0], [-0.18, 0.55, 0.02], 0.28, 0.27)), f, [[-0.6, -0.4, -0.5], [0.5, 1, 0.5]], 0.05), k.ball(0.09, pink, [-0.12, 0.42, 0.27], [1, 0.6, 0.6]), k.sdf(S.melt(0.02, S.limb([-0.42, 0.47, 0.2], [-0.35, 0.4, 0.24], 0.03), S.limb([-0.35, 0.4, 0.24], [-0.26, 0.45, 0.27], 0.03)), e, [[-0.6, 0.3, 0], [-0.1, 0.6, 0.4]], 0.03)), stalks = [-1, 1].map((s) => k.group([-0.2 + 0.2 * s, 0.75, 0.1 * s], k.tube(0.05, 0.06, 0.4, f, [0, 0, 0], 9), k.ball(0.19, w, [0, 0.48, 0]), k.ball(0.12, e, [-0.05, 0.48, 0.12], [0.85, 1.15, 0.8]), k.ball(0.04, w, [-0.09, 0.55, 0.22]))); head.add(...stalks);
  const shell = k.group([0.22, 0.98, 0], k.sdf(S.melt(0.05, S.egg(0, 0, 0, 0.92, 0.88, 0.55), S.egg(0.02, 0, 0.3, 0.5, 0.48, 0.42)), (x, y, z) => (z > -0.5 && mod(Math.hypot(x, y) * 2.3 + Math.atan2(y, x) / (PI * 2)) < 0.24 ? b : a), [[-1.1, -1.1, -0.8], [1.1, 1.1, 0.9]], 0.045));
  const saddle = k.group([0.2, 1.86, 0], k.sdf(S.box(0, 0, 0, 0.42, 0.09, 0.36, 0.08), (x) => (abs(x) > 0.32 ? gold : cu), [[-0.6, -0.2, -0.5], [0.6, 0.2, 0.5]], 0.04), flag(k, 0.38, 0.05, -0.2, '#e2574f', 0.7));
  return { root: k.group([0, 0, 0], foot, shell, head, saddle), pose({ clip, a: q }: Pose) { const hide = clip === 'hide'; head.visible = !hide; foot.scale.set(hide ? 0.7 : 1 + sin(q) * 0.05, 1, 1); shell.rotation.z = saddle.rotation.z = hide ? 0 : sin(q) * 0.04; shell.position.y = hide ? 0.86 : 0.98; saddle.position.y = hide ? 1.74 : 1.86; stalks.forEach((s, i) => { s.rotation.z = (i ? -0.12 : 0.22) + sin(q + i * 2) * 0.12; }); head.position.x = -0.85 + sin(q) * 0.05; } };
}
export default [
  sheet({ name: 'kater', scale: 30, canvas: [196, 140], pitch: 20, centerY: 1.5, contrast: 0.9, clips: { walk: { frames: 6, fps: 7 }, sleep: { frames: 4, fps: 2 }, purr: { frames: 6, fps: 6 } }, build: cat }),
  sheet({ name: 'igel', scale: 21, canvas: [96, 70], pitch: 22, centerY: 0.7, contrast: 0.92, clips: { idle: { frames: 4, fps: 3 }, walk: { frames: 6, fps: 9 }, eat: { frames: 4, fps: 8 } }, build: hedgehog }),
  sheet({ name: 'schnecke', scale: 22, canvas: [116, 96], pitch: 22, centerY: 1.1, contrast: 0.92, clips: { walk: { frames: 6, fps: 5 }, hide: { frames: 2, fps: 2 } }, build: snail }),
];
