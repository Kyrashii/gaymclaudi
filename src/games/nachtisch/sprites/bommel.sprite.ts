import { S, sheet, type Kit, type SheetDef } from '@sprites';
import { DIRS, PI, abs, cos, eyes, flat, limb, max, pair, shut, sin } from './parts';

const CLIPS = {
  idle: { frames: 6, fps: 6 }, sneak: { frames: 6, fps: 8 }, run: { frames: 6, fps: 16 }, spit: { frames: 3, fps: 11, loop: false }, fiep: { frames: 2, fps: 12 }, ouch: { frames: 2, fps: 5 }, cheer: { frames: 6, fps: 11 },
};
/** The colour of the night cap; the game repaints exactly these pixels for the other caps. */
export const CAP = ['#26306b', '#34489e', '#4a68d8', '#6f8df0', '#a5baff'];

/** Bommel: mostly cheeks and a night cap. `full` 0 to 3 says how much is in there. */
export function bommel(k: Kit, full: number) {
  const fur = k.mat('#e8954a'), cream = k.mat('#fff0d6'), stripe = k.mat('#a85a34'), pink = k.mat('#f79a9c', { weight: 1.4 }), nose = flat(k, '#d9566b', 3), cap = k.mat(CAP), trim = k.mat('#fff7ea'), mouth = flat(k, '#8a3048', 2.4), tooth = flat(k, '#ffffff', 3);
  const body = k.group([0, 0.42, 0]), c = [0, 0.13, 0.25, 0.37][full];
  body.add(k.sdf(S.melt(0.18, S.egg(0, 0, -0.05, 0.48, 0.42, 0.5), S.egg(0, 0.1, -0.32, 0.4, 0.36, 0.3)), (x, y, z) => (z > 0.08 && y < 0.18 || y < -0.2 ? cream : abs(x) < 0.09 && y > 0 ? stripe : fur), [[-0.7, -0.6, -0.85], [0.7, 0.65, 0.65]], 0.045));
  const head = k.group([0, 0.42, 0.16]);
  head.add(k.sdf(S.melt(0.14, S.egg(0, 0.12, 0, 0.54, 0.45, 0.46), S.mirror(S.egg(0.32 + c * 0.55, -0.06 - c * 0.12, 0.16, 0.25 + c * 0.8, 0.22 + c * 0.72, 0.24 + c * 0.62))), (x, y, z) => (z > 0.08 && y < 0.06 - abs(x) * 0.1 || (abs(x) > 0.4 && y < 0.05) ? cream : abs(x) < 0.08 && z < 0.2 ? stripe : fur), [[-1.05, -0.75, -0.7], [1.05, 0.75, 0.85]], 0.045));
  const open = eyes(k, 0.22, 0.15, 0.43, 0.115), closed = shut(k, 0.22, 0.17, 0.43, 0.13);
  const snout = k.group([0, 0.02, 0.47], k.ball(0.06, nose, [0, 0.04, 0.03], [1.2, 0.8, 0.7])), teeth = k.group([0, -0.05, 0.47], k.ball(0.05, tooth, [0, 0, 0], [1, 0.9, 0.5])), maw = k.ball(0.12, mouth, [0, -0.08, 0.43], [1, 1.1, 0.6]);
  head.add(open, closed, snout, teeth, maw, pair(k, pink, 0.075, [0.38, 0.0, 0.36], [1, 0.65, 0.5]));
  for (const s of [-1, 1]) head.add(k.group([0.42 * s, 0.48, -0.06], k.ball(0.17, fur, [0, 0, 0], [1, 1.05, 0.5]), k.ball(0.11, pink, [0, -0.01, 0.06], [1, 1, 0.4])));
  // The cap: a rim, a cone that hangs over, and the bobble that gave him his name.
  const hat = k.group([0, 0.46, -0.04]), rim = k.torus(0.33, 0.085, trim, [0, 0, 0]); rim.rotation.x = PI / 2; rim.scale.set(1, 0.92, 1);
  const lower = k.sdf(S.limb([0, 0, 0], [0, 0.24, -0.1], 0.3, 0.2), cap, [[-0.45, -0.1, -0.5], [0.45, 0.6, 0.45]], 0.045);
  const tip = k.group([0, 0.28, -0.12], k.sdf(S.limb([0, 0, 0], [0, 0.06, -0.3], 0.19, 0.09), cap, [[-0.35, -0.3, -0.55], [0.35, 0.4, 0.35]], 0.045), k.ball(0.14, trim, [0, 0.05, -0.42]));
  hat.add(rim, lower, tip); hat.rotation.z = -0.08; head.add(hat);
  body.add(head);
  const arms = [-1, 1].map((s) => k.group([0.3 * s, 0.02, 0.3], limb(k, fur, [0, 0, 0], [0.02 * s, -0.16, 0.1], 0.09, 0.075), k.ball(0.075, pink, [0.02 * s, -0.19, 0.13])));
  const feet = [-1, 1].map((s) => k.group([0.25 * s, 0.1, 0.02], k.ball(0.14, pink, [0, -0.02, 0.06], [0.85, 0.6, 1.25])));
  const tail = k.ball(0.09, pink, [0, -0.08, -0.62]); body.add(...arms, tail);
  const root = k.group([0, 0, 0], body, ...feet);
  const pose = ({ clip, a, frame }: { clip: string; a: number; frame: number }) => {
    const s = sin(a), co = cos(a);
    let y = 0.42, lean = 0, sy = 1, look = true, gape = 0, swing = s * 0.06, roll = 0, up = 0;
    feet.forEach((f, i) => { f.position.set(0.25 * (i ? 1 : -1), 0.1, 0.02); f.rotation.x = 0; }); arms.forEach((m) => m.rotation.set(0, 0, 0)); head.rotation.set(0, 0, 0); root.position.y = 0;
    if (clip === 'idle') { sy = 1 + s * 0.03; look = frame !== 4; head.rotation.y = frame < 3 ? 0.04 : -0.04; }
    if (clip === 'sneak') { y = 0.38 + abs(s) * 0.03; lean = 0.2; sy = 0.93; roll = s * 0.07; swing = -0.2 + s * 0.1; feet.forEach((f, i) => { const q = a + i * PI; f.position.z = sin(q) * 0.2; f.position.y = 0.1 + max(0, cos(q)) * 0.1; }); arms.forEach((m, i) => { m.rotation.x = -0.9 + sin(a + i * PI) * 0.35; }); }
    if (clip === 'run') { const hop = abs(s); up = hop * 0.14; lean = 0.3; sy = 0.94 + hop * 0.12; roll = s * 0.08; swing = 0.5 + co * 0.25; feet.forEach((f, i) => { const q = a + i * PI; f.position.z = sin(q) * 0.32; f.position.y = 0.12 + max(0, cos(q)) * 0.2; f.rotation.x = -cos(q) * 0.7; }); arms.forEach((m, i) => { m.rotation.x = -0.5 + sin(a + i * PI) * 0.9; }); }
    if (clip === 'spit') { gape = [0.2, 1.3, 0.7][frame]; lean = [-0.3, 0.3, 0.15][frame]; sy = [1.06, 0.94, 1][frame]; swing = [-0.3, 0.6, 0.2][frame]; look = frame !== 1; }
    if (clip === 'fiep') { gape = 0.8; look = false; lean = -0.18; sy = 1.04 + frame * 0.03; arms.forEach((m) => { m.rotation.x = -1.4; }); }
    if (clip === 'ouch') { look = false; gape = 0.7; roll = (frame - 0.5) * 0.3; swing = 0.5; arms.forEach((m, i) => { m.rotation.z = (i ? 1 : -1) * 1.5; }); feet.forEach((f, i) => { f.position.y = 0.12 + i * 0.05; }); }
    if (clip === 'cheer') { const hop = abs(s); up = hop * 0.34; sy = 0.93 + hop * 0.12; look = false; gape = 0.7; swing = 0.4 - hop * 0.5; roll = co * 0.1; arms.forEach((m, i) => { m.rotation.x = -2.2; m.rotation.z = (i ? 1 : -1) * (0.5 + s * 0.2); }); }
    open.visible = look; closed.visible = !look; maw.visible = gape > 0; maw.scale.set(0.12 * gape, 0.13 * gape, 0.07); teeth.visible = !gape;
    root.position.y = up; root.rotation.z = roll; body.position.y = y; body.rotation.x = lean; head.rotation.x = -lean * 0.7; body.scale.set(1 / Math.sqrt(sy), sy, 1 / Math.sqrt(sy)); tip.rotation.x = -swing; 
  };
  return { root, pose };
}

export default [
  ...[0, 1, 2, 3].map((n) => sheet({ name: `bommel${n}`, scale: 14.5, canvas: 56, pitch: 32, centerY: 0.65, dirs: DIRS, clips: CLIPS, contrast: 0.92, build: (k) => bommel(k, n) })),
  sheet({ name: 'gross', standalone: true, scale: 44, canvas: 92, pitch: 14, centerY: 0.86, dirs: [22], clips: { idle: CLIPS.idle }, build: (k) => bommel(k, 1) }),
] as SheetDef[];
