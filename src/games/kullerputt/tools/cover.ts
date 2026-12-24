import * as THREE from 'three';
import { Brush, star, type V3 } from '../view/brush';
import { paintBall, type SkinId } from '../view/balls';
import { K, Stage } from '../view/gl';
import { PROPS } from '../view/props';
import { THEMES } from '../view/theme';

/** The compartment on the home page: Kuller on the green, friends watch, the mill turns. */
const { sin, cos, PI } = Math, FRAMES = 6;
const stage = new Stage(document.querySelector('canvas')!), T = THEMES.wiese;
stage.resize(128, 128); stage.mood({ ...T.mood, light: [-0.5, 0.75, 0.6] }); stage.pitch = 0.38; stage.zoom = 24; stage.target.set(0, 1.12, 0);
const mesh = (f: (b: Brush) => void, at: V3 = [0, 0, 0], into: THREE.Object3D = stage.scene) => { const b = new Brush(); f(b); const m = new THREE.Mesh(b.geometry(), stage.toy); m.position.set(...at); into.add(m); return m; };
const top = (x: number, z: number) => -(x * x * 0.028 + z * z * 0.02);

mesh((b) => {
  b.ball(1, T.land[1], { at: [0, -3, 0], size: [9, 3, 6.4] }, 40);
  b.ball(1, T.land[0], { at: [-4.2, -1.8, -5], size: [4.4, 2.6, 2] }, 28); b.ball(1, T.land[0], { at: [4.6, -1.8, -5.4], size: [4, 3, 2] }, 28);
  // The green with its curb.
  b.tube(2.75, 2.75, 0.16, (x, _y, z) => (Math.floor(((Math.atan2(z, x) + PI) / PI) * 11) % 2 ? T.curb[0] : T.curb[1]), { at: [0.1, -0.14, 0.9], size: [1, 1, 0.82] }, 44);
  b.tube(2.45, 2.45, 0.06, T.felt, { at: [0.1, 0, 0.9], size: [1, 1, 0.82], kind: K.felt }, 40);
  b.tube(0.42, 0.42, 0.02, '#4a3560', { at: [1.35, 0.055, 1.35], size: [1, 1, 0.8] }, 20);
  b.tube(0.05, 0.05, 2.1, '#fff6e8', { at: [1.35, 0.05, 1.35] }, 8);
});
const flag = mesh((b) => b.cookie([[0, 0], [0.95, -0.32], [0, -0.66]], 0.07, T.flag), [1.4, 2.1, 1.35]);
const mill = new THREE.Group(); mill.position.set(1.9, -0.2, -1.7); mill.rotation.y = -0.22; stage.scene.add(mill);
mesh((b) => {
  b.tube(0.85, 0.58, 2.1, (_x, y) => (y > -0.35 && y < -0.2 ? '#f2cfa6' : '#fff1dc'), {}, 16); b.tube(0.82, 0.03, 0.85, '#e5795f', { at: [0, 2.05, 0] }, 16);
  b.pad(0.5, 0.75, 0.14, 0.06, '#8a5f4a', { at: [0, 0.35, 0.78] }); b.ball(0.15, '#7fd8f0', { at: [0, 1.25, 0.68], size: [1, 1, 0.4], kind: K.shiny });
}, [0, 0, 0], mill);
const wings = mesh((b) => { b.ball(0.15, '#e5795f', { at: [0, 0, 0.08] }); for (let i = 0; i < 4; i++) b.within({ turn: [0, 0, (i * PI) / 2] }, () => { b.box(0.1, 1.35, 0.06, '#8a5f4a', { at: [0, 0.68, 0] }); b.pad(0.42, 0.95, 0.05, 0.02, i % 2 ? '#ffd34f' : '#ff8fb3', { at: [0.18, 0.88, 0.02] }); }); }, [0, 2, 0.9], mill);

const prop = (i: number, x: number, z: number, s: number) => { const m = mesh((b) => PROPS.wiese[i].paint(b), [x, top(x, z), z]); m.scale.setScalar(s); return m; };
prop(1, -2.5, -1.7, 1.45); prop(2, 3.2, -0.4, 1.0); prop(0, -1.05, -2.6, 1.3); prop(4, -2.7, 2.2, 1.6); prop(4, 2.75, 2.1, 1.6); prop(7, -2.55, 1.1, 1.5);
const cloud = (x: number, y: number, s: number) => mesh((b) => { for (const [u, v, r] of [[0, 0, 0.5], [0.5, -0.08, 0.36], [-0.52, -0.1, 0.34], [0.2, 0.22, 0.36]]) b.ball(r, '#ffffff', { at: [u, v, 0], glow: 0.5 }); }, [x, y, -7]).scale.setScalar(s);
cloud(-0.9, 5.7, 0.95); cloud(3.2, 6.4, 0.7);

const ball = (id: SkinId, x: number, z: number, size: number, turn: number) => {
  const p = paintBall(id), g = new THREE.Group(), y = 0.06; g.position.set(x, y, z); stage.scene.add(g);
  const inner = new THREE.Group(); inner.position.y = 0.2; g.add(inner); inner.rotation.set(-0.12, turn, 0);
  const add = (q: THREE.BufferGeometry | null) => { if (!q) return null; const m = new THREE.Mesh(q, stage.toy); inner.add(m); return m; };
  add(p.body); add(p.ears); const open = add(p.open), shut = add(p.shut); g.scale.setScalar(size / 0.2);
  return { g, size, y, set(k: number, wink: boolean) { g.scale.set((size / 0.2) * (1 + k * 0.05), (size / 0.2) * (1 - k * 0.06), (size / 0.2) * (1 + k * 0.05)); if (open) open.visible = !wink || !shut; if (shut) shut.visible = wink; } };
};
const hero = ball('kuller', -0.3, 1.75, 0.92, 0), cat = ball('katze', -1.98, 0.5, 0.55, 0.12), bird = ball('pinguin', 2.18, 0.7, 0.5, -0.2);
const sparks = Array.from({ length: 5 }, (_, i) => ({ m: mesh((b) => b.cookie(star(4, 0.17, 0.06), 0.05, '#fff3a8', { glow: 1 })), a: i * 1.4 }));

(window as unknown as { frames: () => string[] }).frames = () => Array.from({ length: FRAMES }, (_, f) => {
  const a = (f / FRAMES) * PI * 2;
  wings.rotation.z = -(f / FRAMES) * (PI / 2) * 2; flag.rotation.y = -0.15 + sin(a) * 0.35; hero.set(sin(a), false);
  cat.g.position.y = cat.y + Math.max(0, sin(a)) * 0.3; bird.g.position.y = bird.y + Math.max(0, sin(a + PI)) * 0.3; cat.set(-sin(a) * 0.5, f === 4); bird.set(sin(a) * 0.5, f === 1);
  for (const { m, a: b } of sparks) { m.position.set(1.35 + cos(b) * 0.7, 0.45 + ((b / 7 + f / FRAMES) % 1) * 1, 1.5 + sin(b) * 0.4); m.scale.setScalar(0.2 + 0.9 * Math.abs(sin(((b / 7 + f / FRAMES) % 1) * PI))); }
  stage.render(0);
  return stage.gl.domElement.toDataURL();
});
