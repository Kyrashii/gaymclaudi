import { S, sheet, type Kit, type SheetDef } from '@sprites';

const { sin, cos, PI, abs, max } = Math;
const CLIPS = {
  idle: { frames: 10, fps: 7 }, run: { frames: 8, fps: 16 }, jump: { frames: 2, fps: 10 }, fall: { frames: 2, fps: 10 }, lick: { frames: 1, fps: 1 }, lickup: { frames: 1, fps: 1 }, lickdown: { frames: 1, fps: 1 }, zip: { frames: 1, fps: 1 },
  puff: { frames: 2, fps: 14 }, quak: { frames: 2, fps: 16 }, wall: { frames: 2, fps: 3 }, flat: { frames: 6, fps: 10 }, swim: { frames: 6, fps: 8 }, pound: { frames: 2, fps: 16 }, ouch: { frames: 1, fps: 1 }, rest: { frames: 6, fps: 4 }, cheer: { frames: 8, fps: 11 },
};

export function ulla(k: Kit) {
  const skin = k.mat(['#2f5d4a', '#43815a', '#69ab62', '#8fcb74', '#bfe695']), wart = k.mat('#4c8a5a'), belly = k.mat(['#d98a1f', '#f3ab2e', '#ffcb45', '#ffe07a', '#fff2b8'], { glow: 0.12 }), blot = k.mat('#3f6f56');
  const white = k.mat('#fff8ec', { flat: true, weight: 1.6, soft: true }), pupil = k.mat('#2b1d33', { flat: true, weight: 4, soft: true }), shine = k.mat('#ffffff', { flat: true, weight: 9, soft: true, glow: 0.4 }), cheek = k.mat('#ff9d8c', { weight: 1.6, soft: true });
  const mouth = k.mat('#7a2f48', { flat: true, weight: 2.4, soft: true }), scarf = k.mat('#ea4a4f'), scarf2 = k.mat('#ffd9a8', { weight: 1.4 }), toe = k.mat('#8fcb74');
  const body = k.group([0, 0.44, 0]);
  body.add(k.sdf(S.egg(0, 0, 0, 0.42, 0.4, 0.38), (x, y, z) => {
    if (z < 0.1 || y > 0.2) return sin(x * 13) * sin(y * 12 + 2) * sin(z * 11) > 0.5 ? wart : skin;
    return sin(x * 9 + 1) * sin(y * 13 + 0.5) > 0.72 ? blot : belly;
  }, [[-0.55, -0.55, -0.5], [0.55, 0.55, 0.5]], 0.035));
  const head = k.group([0, 0.42, 0.03]);
  head.add(k.sdf(S.melt(0.12, S.egg(0, 0.08, 0, 0.56, 0.36, 0.45), S.ball(-0.3, 0.34, 0.08, 0.2), S.ball(0.3, 0.34, 0.08, 0.2)), (x, y, z) => (y < -0.06 && z > 0 ? belly : sin(x * 12 + 1) * sin(y * 12) * sin(z * 12) > 0.55 ? wart : skin), [[-0.75, -0.4, -0.6], [0.75, 0.7, 0.6]], 0.035));
  const eyes = k.group(), shut = k.group();
  for (const s of [-1, 1]) {
    eyes.add(k.ball(0.185, white, [0.3 * s, 0.37, 0.15], [0.95, 1.05, 0.9]), k.ball(0.115, pupil, [0.29 * s, 0.37, 0.28], [0.9, 1.2, 0.6]), k.ball(0.042, shine, [0.25 * s, 0.45, 0.35]));
    head.add(k.ball(0.085, cheek, [0.42 * s, 0.05, 0.32], [1, 0.65, 0.5]));
    for (let i = -2; i <= 2; i++) shut.add(k.ball(0.036, pupil, [0.3 * s + i * 0.055, 0.31 + i * i * 0.014, 0.29 - abs(i) * 0.012]));
  }
  head.add(eyes, shut);
  const smile = k.group(); for (let i = -4; i <= 4; i++) smile.add(k.ball(0.036, mouth, [i * 0.055, -0.02 + (i * i) * 0.0042, 0.455 - abs(i) * 0.012], [1.2, 0.8, 0.6])); head.add(smile);
  const open = k.ball(0.17, mouth, [0, -0.02, 0.37], [1.25, 0.9, 0.7]); head.add(open);
  const pouch = k.ball(0.3, belly, [0, -0.2, 0.26], [1.1, 0.9, 0.9]); head.add(pouch);
  body.add(head);
  const neck = k.torus(0.33, 0.085, (x) => (abs(x) > 0.3 ? scarf : scarf), [0, 0.2, 0.02]); neck.rotation.x = PI / 2; body.add(neck);
  const tail = k.group([0, 0.2, -0.33]), t1 = k.group([0, 0, 0], k.sdf(S.limb([0, 0, 0], [0, -0.04, -0.3], 0.075, 0.12), scarf, [[-0.2, -0.25, -0.5], [0.2, 0.2, 0.15]], 0.035)), t2 = k.group([0, -0.04, -0.3], k.sdf(S.limb([0, 0, 0], [0, -0.02, -0.24], 0.12, 0.13), (_x, _y, z) => (z < -0.2 ? scarf2 : scarf), [[-0.2, -0.25, -0.5], [0.2, 0.2, 0.2]], 0.035)); t1.add(t2); tail.add(t1); body.add(tail);
  const arms = [-1, 1].map((s) => k.group([0.36 * s, 0.08, 0.1], k.sdf(S.melt(0.05, S.limb([0, 0, 0], [0.09 * s, -0.24, 0.12], 0.085, 0.065), S.ball(0.1 * s, -0.27, 0.15, 0.09)), (_x, y) => (y < -0.24 ? toe : skin), [[-0.35, -0.45, -0.2], [0.35, 0.2, 0.4]], 0.035)));
  const legs = [-1, 1].map((s) => k.group([0.27 * s, 0.24, -0.02], k.sdf(S.egg(0.06 * s, 0, 0, 0.17, 0.2, 0.25), skin, [[-0.35, -0.35, -0.4], [0.35, 0.35, 0.4]], 0.035), k.sdf(S.melt(0.05, S.egg(0.08 * s, -0.17, 0.14, 0.13, 0.065, 0.2), S.ball(0.0, -0.18, 0.32, 0.065), S.ball(0.09 * s, -0.18, 0.35, 0.065), S.ball(0.17 * s, -0.18, 0.3, 0.06)), toe, [[-0.4, -0.3, -0.2], [0.4, 0, 0.5]], 0.03)));
  body.add(...arms); const root = k.group([0, 0, 0], body, ...legs), sway = k.group([0, 0, 0], root);
  const pose = ({ clip, a, frame }: { clip: string; a: number; frame: number }) => {
    const s = sin(a), c = cos(a);
    let sy = 1, y = 0.44, lean = 0, nod = 0, tailUp = -0.25 + s * 0.08, look = 1, gape = 0, blow = 0, armX = 0, smiling = true;
    root.position.set(0, 0, 0); root.rotation.set(0, 0, 0); eyes.scale.set(1, 1, 1); shut.visible = false; eyes.visible = true;
    legs.forEach((l, i) => { l.position.set(0.27 * (i ? 1 : -1), 0.24, -0.02); l.rotation.set(0, 0, 0); l.scale.set(1, 1, 1); });
    arms.forEach((m) => m.rotation.set(0, 0, 0));
    if (clip === 'idle') { sy = 1 + s * 0.025; nod = s * 0.02; blow = max(0, sin(a * 2)) * 0.35; if (frame === 6) look = 0; }
    if (clip === 'run') { const hop = abs(s); y = 0.46 + hop * 0.12; lean = 0.18; sy = 0.95 + hop * 0.1; tailUp = 0.45 + c * 0.2; legs.forEach((l, i) => { const q = a + i * PI; l.position.z = sin(q) * 0.26; l.position.y = 0.24 + max(0, cos(q)) * 0.2; l.rotation.x = -cos(q) * 0.55; }); arms.forEach((m, i) => { m.rotation.x = -sin(a + i * PI) * 0.8; }); }
    if (clip === 'jump') { sy = 1.12; y = 0.52; lean = -0.1; tailUp = -0.8; legs.forEach((l, i) => { l.position.y = 0.16; l.position.z = -0.12 - i * 0.05; l.rotation.x = 0.9; l.scale.set(0.9, 0.9, 1.25); }); arms.forEach((m) => { m.rotation.x = -1.5; }); }
    if (clip === 'fall') { sy = 1.03; y = 0.52; tailUp = 0.95 + frame * 0.15; legs.forEach((l, i) => { l.position.y = 0.22; l.position.z = 0.06 + i * 0.06; l.rotation.x = -0.4; }); arms.forEach((m, i) => { m.rotation.z = (i ? 1 : -1) * (1.5 + frame * 0.25); }); }
    if (clip === 'lick') { gape = 1; lean = 0.22; nod = -0.12; look = 1.1; tailUp = 0.3; armX = 0.5; }
    if (clip === 'lickup' || clip === 'zip') { gape = 1; lean = -0.1; nod = -0.75; sy = 1.06; y = 0.48; tailUp = -0.7; if (clip === 'zip') { legs.forEach((l) => { l.position.y = 0.1; l.position.z = -0.2; l.rotation.x = 1.1; }); arms.forEach((m) => { m.rotation.x = 0.6; }); } }
    if (clip === 'lickdown') { gape = 1; lean = 0.7; nod = 0.5; y = 0.6; tailUp = 1; legs.forEach((l, i) => { l.position.y = 0.34; l.position.z = -0.3 - i * 0.1; l.rotation.x = 1; }); }
    if (clip === 'puff') { blow = 1.25 + frame * 0.1; sy = 1.05; look = 0.65; tailUp = 0.1; root.position.x = (frame - 0.5) * 0.03; smiling = false; }
    if (clip === 'quak') { gape = 1.9; lean = 0.1; nod = -0.25; sy = 0.92 + frame * 0.05; look = 0; tailUp = 1; arms.forEach((m, i) => { m.rotation.z = (i ? 1 : -1) * 1.3; }); }
    if (clip === 'wall') { lean = -0.12; y = 0.5 + frame * 0.01; tailUp = -0.9; arms.forEach((m) => { m.rotation.x = -1.35; m.position.z = 0.16; }); legs.forEach((l, i) => { l.position.z = 0.24; l.position.y = 0.2 + i * 0.12; l.rotation.x = -1.35; }); }
    arms.forEach((m) => { if (clip !== 'wall') m.position.z = 0.1; });
    if (clip === 'flat') { sy = 0.42; y = 0.2; look = 0.9; tailUp = 0.05 + s * 0.1; legs.forEach((l, i) => { l.position.y = 0.2; l.position.x = 0.44 * (i ? 1 : -1); l.position.z = sin(a + i * PI) * 0.16; l.scale.set(1.1, 0.75, 1); }); }
    if (clip === 'swim') { lean = 1.0; y = 0.46 + s * 0.03; nod = -0.75; tailUp = 0.2 + s * 0.2; const q = 0.5 + 0.5 * c; legs.forEach((l, i) => { l.position.set((0.2 + q * 0.2) * (i ? 1 : -1), 0.34 + q * 0.06, -0.62 + q * 0.32); l.rotation.x = 1.5 - q * 0.6; l.scale.set(0.9, 0.9, 1.15); }); arms.forEach((m, i) => { m.rotation.x = -0.6 - q; m.rotation.z = (i ? 1 : -1) * (1 - q) * 0.9; }); }
    if (clip === 'pound') { sy = 0.95; y = 0.5; blow = 1; look = 0; tailUp = 1.2; legs.forEach((l) => { l.position.y = 0.34; }); arms.forEach((m, i) => { m.rotation.z = (i ? 1 : -1) * (2 + frame * 0.2); }); }
    if (clip === 'ouch') { lean = -0.4; look = 0; gape = 0.7; tailUp = 0.8; legs.forEach((l, i) => { l.position.z = 0.2 + i * 0.1; l.rotation.x = -0.7; }); arms.forEach((m, i) => { m.rotation.z = (i ? 1 : -1) * 1.6; }); }
    if (clip === 'rest') { sy = 0.86 + s * 0.03; y = 0.37; look = 0; blow = 0.35 + max(0, s) * 0.5; tailUp = -0.5; }
    if (clip === 'cheer') { const hop = abs(s); root.position.y = hop * 0.4; sy = 0.94 + hop * 0.12; look = 0; gape = 0.8; tailUp = 0.6; root.rotation.z = c * 0.12; arms.forEach((m, i) => { m.rotation.z = (i ? 1 : -1) * (2.2 + s * 0.3); }); legs.forEach((l) => { l.position.y = 0.24 - hop * 0.05; }); }
    if (look <= 0) { eyes.visible = false; shut.visible = true; } else eyes.scale.set(1, look, 1);
    open.visible = gape > 0; open.scale.set(0.17 * 1.25 * gape, 0.17 * 0.95 * gape, 0.17 * 0.8); smile.visible = !gape && smiling;
    pouch.visible = blow > 0.05; pouch.scale.set(0.33 * blow, 0.27 * blow, 0.27 * blow); pouch.position.y = -0.14 - blow * 0.08;
    body.position.y = y; body.scale.set(1 / Math.sqrt(sy), sy, 1 / Math.sqrt(sy)); body.rotation.x = lean; head.rotation.x = nod;
    if (armX) arms.forEach((m) => { m.rotation.x = armX; });
    tail.rotation.x = tailUp; t2.rotation.x = -tailUp * 0.3 + s * 0.15;
  };
  return { root: sway, pose };
}

export default [
  sheet({ name: 'ulla', scale: 17.5, canvas: 64, pitch: 8, centerY: 0.8, dirs: [48], clips: CLIPS, contrast: 0.9, build: ulla }),
  sheet({ name: 'ulla-gross', standalone: true, scale: 42, canvas: 72, pitch: 8, centerY: 0.62, dirs: [24], clips: { idle: CLIPS.idle }, build: ulla }),
] as SheetDef[];
