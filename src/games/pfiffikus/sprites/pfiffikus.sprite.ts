import { S, THREE, sheet, type Kit, type Mat, type SheetDef } from '@sprites';
import { SKINS } from '../ui/skins';

const { sin, cos, PI, abs, max } = Math;
export const HERO_CLIPS = {
  idle: { frames: 8, fps: 8 }, run: { frames: 8, fps: 15 }, jump: { frames: 2, fps: 10 }, fall: { frames: 2, fps: 10 },
  dash: { frames: 2, fps: 16 }, updash: { frames: 2, fps: 16 }, pound: { frames: 2, fps: 16 }, slide: { frames: 2, fps: 8 }, ouch: { frames: 1, fps: 1 }, cheer: { frames: 8, fps: 12 },
};

export function kettle(k: Kit, skin: (typeof SKINS)[number]) {
  const body = k.mat(skin.body), dot = k.mat(skin.dot, { weight: 1.3 }), trim = k.mat(skin.trim, { weight: 1.3 }), knob = k.mat(skin.knob, { weight: 1.5 });
  const eye = k.mat('#2b1d33', { flat: true, weight: 4, soft: true }), shine = k.mat('#ffffff', { flat: true, weight: 9, soft: true, glow: 0.4 }), cheek = k.mat(skin.cheek, { weight: 1.6, soft: true });
  const ember = k.mat(['#e8622c', '#ff8f3a', '#ffb84f', '#ffe08a', '#fff6cf'], { glow: 1, weight: 1.4, soft: true }), shoe = k.mat(skin.shoe);
  const dots = (x: number, y: number, z: number): Mat => {
    if (y < -0.36) return trim;
    if (skin.plain) return y > 0.2 && y < 0.26 ? dot : body;
    for (const [a, b] of [[-1.3, 0.14], [-1.75, -0.12], [-1.12, -0.2], [-2.2, 0.15], [1.35, 0.12], [2.0, -0.1], [2.8, 0.14], [1.2, -0.22]] as const) { const q = Math.atan2(x, z), d = Math.atan2(sin(q - a), cos(q - a)); if (Math.hypot(d * 0.5, y - b) < 0.105) return dot; }
    return body;
  };
  const pot = k.group([0, 0.62, 0]);
  pot.add(k.sdf(S.melt(0.12, S.egg(0, 0, 0, 0.56, 0.48, 0.56), S.egg(0, -0.26, 0, 0.5, 0.2, 0.5)), dots, [[-0.75, -0.65, -0.75], [0.75, 0.65, 0.75]], 0.04));
  // Spout, a little trunk between the eyes.
  pot.add(k.sdf(S.melt(0.09, S.limb([0, -0.14, 0.42], [0, -0.12, 0.72], 0.14, 0.1), S.limb([0, -0.12, 0.72], [0, 0.13, 0.9], 0.1, 0.085)), (_x, y, z) => (y > 0.09 && z > 0.7 ? trim : body), [[-0.3, -0.4, 0.2], [0.3, 0.5, 1.1]], 0.035));
  const eyes = k.group();
  for (const s of [-1, 1]) {
    eyes.add(k.ball(0.115, eye, [0.23 * s, 0.13, 0.48], [0.85, 1.5, 0.5]), k.ball(0.028, shine, [0.21 * s, 0.22, 0.55]));
    if (s < 0) pot.add(k.ball(0.085, cheek, [0.42 * s, -0.09, 0.36], [1, 0.65, 0.5]));
  }
  pot.add(eyes);
  const shut = k.group();
  for (const s of [-1, 1]) for (const r of [-1, 1]) { const b = k.box(0.17, 0.055, 0.06, eye, [0.23 * s, 0.13 + r * 0.05, 0.54]); b.rotation.z = r * 0.6 * s; shut.add(b); }
  pot.add(shut);
  const lid = k.group([0, 0.36, 0]);
  lid.add(k.lathe([[0.32, 0], [0.34, 0.04], [0.26, 0.1], [0.12, 0.14], [0.01, 0.15]], (_x, y) => (y < 0.055 ? trim : body)), k.ball(0.1, knob, [0, 0.21, 0]));
  pot.add(lid);
  const handle = k.group([0, 0.16, 0]), arc = k.geo(new THREE.TorusGeometry(0.5, 0.055, 10, 28, PI), trim); arc.rotation.y = PI / 2; arc.scale.y = 1.5; handle.add(arc); pot.add(handle);
  const fire = k.ball(0.3, ember, [0, -0.44, 0], [1.25, 0.36, 1.25]); pot.add(fire);
  const feet = [-1, 1].map((s) => k.group([0.2 * s, 0.12, 0], k.ball(0.15, shoe, [0, -0.01, 0.05], [0.95, 0.8, 1.35])));
  const root = k.group([0, 0, 0], pot, ...feet);
  const pose = ({ clip, a, t, frame }: { clip: string; a: number; t: number; frame: number }) => {
    const s = sin(a), run = clip === 'run';
    let sy = 1, y = 0.62, lean = 0, lift = 0, tilt = 0, happy = false;
    shut.visible = false; eyes.scale.set(1, 1, 1); handle.rotation.set(0, 0, 0); root.rotation.set(0, 0, 0);
    feet.forEach((f, i) => { f.position.set(0.2 * (i ? 1 : -1), 0.12, 0); f.rotation.set(0, 0, 0); });
    if (clip === 'idle') { sy = 1 + s * 0.03; y = 0.62 + s * 0.012; lift = max(0, sin(a * 2 - 1)) * 0.03; if (frame === 5) eyes.scale.set(1, 0.25, 1); }
    if (run || clip === 'cheer') {
      const hop = abs(sin(a)); y = 0.63 + hop * 0.09; lean = run ? 0.2 : 0; lift = abs(cos(a)) * 0.06; sy = 1 - abs(cos(a)) * 0.06; tilt = s * 0.05;
      feet.forEach((f, i) => { const q = a + i * PI; f.position.z = run ? sin(q) * 0.3 : 0; f.position.y = 0.12 + max(0, cos(q)) * (run ? 0.2 : 0.1); f.rotation.x = run ? -cos(q) * 0.6 : 0; });
      if (clip === 'cheer') { happy = true; root.position.y = hop * 0.35; tilt = s * 0.2; lift = 0.1 + hop * 0.2; } else root.position.y = 0;
    } else root.position.y = 0;
    if (clip === 'jump') { sy = 1.1; y = 0.7; lean = -0.12; lift = 0; feet[0].position.z = 0.16; feet[0].position.y = 0.2; feet[1].position.z = -0.12; feet[1].position.y = 0.12 + frame * 0.03; feet[1].rotation.x = 0.7; }
    if (clip === 'fall') { sy = 1.04; y = 0.68; lift = 0.1 + frame * 0.05; lean = 0.06; tilt = frame ? 0.04 : -0.04; feet.forEach((f, i) => { f.position.y = 0.1; f.position.z = i ? 0.14 : -0.1; f.rotation.x = -0.35; }); }
    if (clip === 'dash') { sy = 0.86; y = 0.62; lean = 0.5; lift = 0.02; happy = true; feet.forEach((f, i) => { f.position.z = -0.34 - i * 0.08; f.position.y = 0.2 + i * 0.05 + frame * 0.03; f.rotation.x = 1.1; }); }
    if (clip === 'updash') { sy = 1.2; y = 0.75; lean = -0.35; happy = true; feet.forEach((f, i) => { f.position.y = 0.06 + frame * 0.03; f.position.z = i * 0.1 - 0.05; f.rotation.x = 0.6; }); }
    if (clip === 'pound') { sy = 0.9; y = 0.62; lean = 0; lift = 0.14 + frame * 0.05; happy = true; feet.forEach((f) => { f.position.y = 0.2; }); }
    if (clip === 'slide') { sy = 1.02; y = 0.64; lean = -0.22; lift = 0.06 + frame * 0.03; feet.forEach((f, i) => { f.position.z = 0.32; f.position.y = 0.16 + i * 0.28; f.rotation.x = -1.2; }); }
    if (clip === 'ouch') { happy = true; lean = -0.35; lift = 0.14; tilt = 0.2; feet.forEach((f, i) => { f.position.z = 0.2 + i * 0.1; f.rotation.x = -0.6; }); }
    if (happy) { eyes.scale.setScalar(0.001); shut.visible = true; }
    pot.position.y = y; pot.scale.set(1 / Math.sqrt(sy), sy, 1 / Math.sqrt(sy)); pot.rotation.set(lean, 0, tilt);
    lid.position.y = 0.36 + lift; lid.rotation.z = lift > 0.05 ? sin(a + 1) * 0.15 + tilt : 0;
    fire.scale.y = 0.3 * (0.36 + (t * 4 % 1 > 0.5 ? 0.06 : 0));
  };
  return { root, pose };
}

export default SKINS.flatMap((skin): SheetDef[] => [
  sheet({ name: `held-${skin.id}`, scale: 15, canvas: 60, pitch: 8, centerY: 0.8, dirs: [40], clips: HERO_CLIPS, contrast: 0.95, build: (k) => kettle(k, skin) }),
  sheet({ name: `kanne-${skin.id}`, standalone: true, scale: 32, canvas: 64, pitch: 10, centerY: 0.82, dirs: [32], clips: { idle: HERO_CLIPS.idle }, build: (k) => kettle(k, skin) }),
]);
