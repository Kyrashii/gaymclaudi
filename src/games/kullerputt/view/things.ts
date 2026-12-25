import * as THREE from 'three';
import { BALL, flick, knobs, lap, CAR, MILL_AXIS, MILL_BLADES, MILL_LEN, rad, rise, sway, type Course, type Rail, type Thing, type WorldId } from '../sim/course';
import { Brush, mix, star, type V3 } from './brush';
import { K, type Stage } from './gl';
import type { Theme } from './theme';

const { PI, sin, cos, abs, max, min } = Math;
export interface Model { root: THREE.Object3D; update?(t: number, dt: number, flags: number, bags: number): void; /** Something touched it. */ poke?(): void }
export interface Kit { stage: Stage; course: Course; world: WorldId; theme: Theme }

const eyes = (b: Brush, x: number, y: number, z: number, r = 0.04, c = '#33213f') => { for (const s of [-1, 1]) { b.ball(r, c, { at: [x * s, y, z], size: [0.85, 1.3, 0.5], glow: 0.9 }, 8); if (r > 0.03) b.ball(r * 0.36, '#ffffff', { at: [x * s - r * 0.2, y + r * 0.6, z + r * 0.42], glow: 1 }, 6); } };
const cheeks = (b: Brush, x: number, y: number, z: number, c = '#ff9d9d', r = 0.035) => { for (const s of [-1, 1]) b.ball(r, c, { at: [x * s, y, z], size: [1.1, 0.7, 0.4] }, 8); };

export function thing(t: Thing, i: number, k: Kit): Model | null {
  const { stage, course: c, world, theme } = k, floor = (x: number, y: number) => c.floorAt(x, y);
  const mesh = (paint: (b: Brush) => void) => { const b = new Brush(); paint(b); return new THREE.Mesh(b.geometry(), stage.toy); };
  const at = (o: THREE.Object3D, x: number, y: number, h = floor(x, y)) => { o.position.set(x, h, -y); return o; };
  const group = (...o: THREE.Object3D[]) => { const g = new THREE.Group(); g.add(...o); return g; };
  const bits = theme.bits, tone = bits[i % bits.length];

  switch (t.kind) {
    case 'bumper': {
      const r = t.r ?? 0.42;
      const m = mesh((b) => {
        if (world === 'zucker') { b.lathe([[r, 0], [r * 0.98, 0.1], [r * 0.82, 0.42], [r * 0.6, 0.56], [0.01, 0.6]], (_x, y) => (y > 0.5 ? mix(tone, '#ffffff', 0.4) : tone), { kind: K.shiny }, 18); eyes(b, 0.12, 0.3, r * 0.86, 0.045); cheeks(b, 0.23, 0.22, r * 0.84, mix(tone, '#ff4f7f', 0.45)); b.ball(0.09, '#ffffff', { at: [0, 0.6, 0], size: [1.3, 0.8, 1.3] }); b.ball(0.07, '#e53f55', { at: [0, 0.7, 0], kind: K.shiny }, 9); }
        else if (world === 'spiel') { b.tube(r, r, 0.42, (x, _y, z) => (sin(Math.atan2(z, x) * 7) > 0 ? tone : mix(tone, '#ffffff', 0.35)), {}, 28); for (const y of [0.05, 0.42]) b.torus(r, 0.045, '#ffcf4a', { at: [0, y, 0], turn: [PI / 2, 0, 0] }, 24); b.tube(r * 0.93, r * 0.93, 0.02, '#fff6e4', { at: [0, 0.42, 0] }, 24); eyes(b, 0.12, 0.25, r * 0.98, 0.045); cheeks(b, 0.23, 0.17, r * 0.92, '#ff8f7a', 0.04); }
        else if (world === 'schloss') { b.pad(r * 2, 0.42, r * 2, 0.19, tone, { at: [0, 0.3, 0] }); b.pad(r * 2.02, 0.05, r * 2.02, 0.02, '#ffcf4a', { at: [0, 0.3, 0] }); for (const x of [-1, 1]) for (const z of [-1, 1]) { b.ball(0.075, '#ffcf4a', { at: [x * r * 0.95, 0.3, z * r * 0.95] }, 8); b.tube(0.06, 0.02, 0.13, '#ffe58a', { at: [x * r * 1.02, 0.14, z * r * 1.02] }, 7); } eyes(b, 0.13, 0.36, r * 1.0, 0.045); cheeks(b, 0.23, 0.27, r * 1.0, mix(tone, '#ff4f6f', 0.4), 0.04); b.ball(0.05, '#ffcf4a', { at: [0, 0.52, 0] }, 8); }
        else if (world === 'spuk') { for (let j = 0; j < 8; j++) { const a = (j / 8) * 2 * PI; b.ball(r * 0.56, j % 2 ? '#ff9440' : '#f27f2e', { at: [cos(a) * r * 0.5, 0.26, sin(a) * r * 0.5], size: [0.9, 1.1, 0.9] }, 9); } b.tube(0.06, 0.04, 0.2, '#6c8f45', { at: [0, 0.48, 0], turn: [0, 0, -0.3] }, 7); eyes(b, 0.13, 0.32, r * 0.98, 0.055, '#ffe27a'); for (const x of [-0.1, 0, 0.1]) b.box(0.07, 0.05, 0.04, '#ffe27a', { at: [x, 0.17 + abs(x) * 0.3, r * 1.0], glow: 1 }); }
        else if (world === 'rummel') { b.tube(r, r * 0.92, 0.34, (x, _y, z) => (sin(Math.atan2(z, x) * 8) > 0 ? '#4f66c8' : '#fff0c4'), {}, 32); b.ball(r * 0.98, '#ff6f8f', { at: [0, 0.34, 0], size: [1, 0.42, 1], kind: K.shiny }, 20); for (let j = 0; j < 10; j++) b.ball(0.05, '#ffe27a', { at: [cos(j * 0.628) * r, 0.34, sin(j * 0.628) * r], glow: 1 }, 7); eyes(b, 0.13, 0.42, r * 0.8, 0.045); cheeks(b, 0.24, 0.34, r * 0.82, '#e0406a', 0.04); }
        else {
          const petal = world === 'sterne' ? '#8fb4ff' : tone, mid = petal === '#ffd34f' ? '#c87f3f' : '#ffcf4a';
          b.tube(r * 0.62, r * 0.5, 0.3, world === 'sterne' ? '#8a94c4' : '#6fb552', {}, 12);
          for (let j = 0; j < 8; j++) { const a = (j / 8) * 2 * PI; b.ball(r * 0.4, j % 2 ? petal : mix(petal, '#ffffff', 0.25), { at: [cos(a) * r * 0.72, 0.36, sin(a) * r * 0.72], size: [1, 0.45, 0.8], turn: [0, -a, 0] }, 9); }
          b.ball(r * 0.62, mid, { at: [0, 0.4, 0], size: [1, 0.6, 1] }); eyes(b, 0.08, 0.55, r * 0.36, 0.036); cheeks(b, 0.16, 0.48, r * 0.44, '#ff8f6b', 0.03);
        }
      });
      at(m, ...t.at); let hit = 0, w = i;
      return { root: m, poke() { hit = 1; }, update(_t, dt) { hit = max(0, hit - dt * 2.6); w += dt; const s = sin(hit * 16) * hit * 0.32; m.scale.set(1 + s + sin(w * 2.4) * 0.015, 1 - s * 0.9 + sin(w * 2.4) * 0.025, 1 + s); } };
    }
    case 'post': {
      const r = t.r ?? 0.35;
      return { root: at(mesh((b) => {
        if (world === 'zucker') { ['#ffc3d8', '#c9f0dc', '#ffe3a0'].forEach((col, j) => { b.ball(r, col, { at: [0, 0.12 + j * 0.27, 0], size: [1, 0.42, 1] }); b.tube(r * 0.9, r * 0.9, 0.07, '#fff8ee', { at: [0, 0.2 + j * 0.27, 0] }, 16); }); eyes(b, 0.09, 0.42, r * 0.98, 0.032); cheeks(b, 0.17, 0.36, r * 0.92, '#ff8f9f', 0.028); }
        else if (world === 'spiel') { b.pad(r * 1.7, r * 1.7, r * 1.7, 0.07, '#ffcf4a', { at: [0, r * 0.8, 0], turn: [0, 0.25, 0] }); b.within({ turn: [0, 0.25, 0] }, () => { b.pad(r * 1.3, r * 1.3, 0.03, 0.01, '#fff6e4', { at: [0, r * 0.8, r * 0.85] }); eyes(b, 0.1, r * 0.95, r * 0.88, 0.036); cheeks(b, 0.18, r * 0.65, r * 0.88, '#ff9d8a', 0.03); b.pad(r * 1.3, 0.03, r * 1.3, 0.01, '#fff6e4', { at: [0, r * 1.65, 0] }); b.cookie(star(5, r * 0.42, r * 0.2), 0.02, '#ff7f8f', { at: [0, r * 1.68, 0], turn: [-PI / 2, 0, 0] }, 0); }); }
        else if (world === 'schloss') { b.lathe([[r, 0], [r * 1.02, 0.1], [r * 0.72, 0.18], [r * 0.66, 0.6], [r * 0.9, 0.68], [r * 0.9, 0.82], [0.01, 0.82]], '#fffaf2', {}, 18); for (let j = 0; j < 6; j++) { const a = (j / 6) * 2 * PI; b.pad(0.13, 0.15, 0.13, 0.03, '#fffaf2', { at: [cos(a) * r * 0.74, 0.88, sin(a) * r * 0.74], turn: [0, -a, 0] }); } b.torus(r * 0.72, 0.035, '#ffcf4a', { at: [0, 0.2, 0], turn: [PI / 2, 0, 0] }); eyes(b, 0.08, 0.48, r * 0.68, 0.032); cheeks(b, 0.15, 0.4, r * 0.62, '#ff9db5', 0.028); }
        else if (world === 'rummel') { b.tube(r * 0.95, r * 0.8, 0.14, '#4f66c8', {}, 18); b.tube(r * 0.5, r * 0.5, 0.85, (x, y, z) => (sin(Math.atan2(z, x) + y * 5) > 0 ? '#ff6f8f' : '#fff4dc'), { at: [0, 0.12, 0] }, 20); b.tube(r * 1.15, 0.05, 0.36, (x, _y, z) => (sin(Math.atan2(z, x) * 5) > 0 ? '#ffcf4a' : '#fff4dc'), { at: [0, 0.95, 0] }, 20); b.ball(0.07, '#ffe27a', { at: [0, 1.34, 0], glow: 1 }, 8); eyes(b, 0.075, 0.6, r * 0.5, 0.03); cheeks(b, 0.13, 0.52, r * 0.44, '#ff9db5', 0.026); }
        else if (world === 'frost') { b.ball(r * 1.02, '#ffffff', { at: [0, 0.22, 0], size: [1, 0.9, 1] }); b.ball(r * 0.74, '#ffffff', { at: [0, 0.62, 0] }); b.tube(0.035, 0.004, 0.18, '#ff9440', { at: [0, 0.61, r * 0.7], turn: [PI / 2, 0, 0] }, 7); eyes(b, 0.08, 0.69, r * 0.66, 0.028); b.tube(r * 0.62, r * 0.55, 0.17, tone, { at: [0, 0.78, 0] }, 12); b.ball(0.07, '#ffffff', { at: [0, 1, 0] }, 8); }
        else if (world === 'spuk') { b.pad(r * 1.7, 0.95, r * 1.2, 0.08, '#9298bd', { at: [0, 0.36, 0] }); b.ball(0.05, '#666a92', { at: [0, 0.6, r * 0.6], size: [1, 1, 0.4] }, 8); eyes(b, 0.11, 0.5, r * 0.62, 0.035, '#4a4470'); b.box(0.16, 0.03, 0.03, '#4a4470', { at: [0, 0.36, r * 0.62] }); }
        else if (world === 'sterne') { b.tube(r, r * 0.8, 0.22, '#8a94c4', {}, 12); b.tube(r * 0.62, r * 0.62, 0.5, '#eef1ff', { at: [0, 0.2, 0], kind: K.metal }, 12); b.ball(r * 0.66, '#7fe8ff', { at: [0, 0.74, 0], glow: 0.7 }, 12); }
        else if (world === 'lagune') { b.tube(r * 0.9, r * 0.8, 0.75, '#b57b50', {}, 12); b.tube(r * 0.82, r * 0.82, 0.05, '#e2b27d', { at: [0, 0.73, 0] }, 12); b.torus(r * 0.9, 0.05, '#fff3d8', { at: [0, 0.5, 0], turn: [PI / 2 + 0.1, 0, 0] }); b.torus(r * 0.9, 0.05, '#fff3d8', { at: [0, 0.4, 0], turn: [PI / 2 - 0.05, 0, 0] }); }
        else { b.tube(r, r * 0.86, 0.6, '#a8765a', {}, 13); b.tube(r * 0.84, r * 0.84, 0.03, '#ecc592', { at: [0, 0.6, 0] }, 13); b.torus(r * 0.45, 0.02, '#c98f63', { at: [0, 0.635, 0], turn: [PI / 2, 0, 0] }, 16); eyes(b, 0.09, 0.36, r * 0.96, 0.034); cheeks(b, 0.18, 0.29, r * 0.88, '#ff9d8a', 0.03); b.ball(0.08, '#7ecb5c', { at: [r * 0.7, 0.62, 0], size: [1.4, 0.4, 0.8] }, 8); }
      }), ...t.at) };
    }
    case 'block': {
      const [w, d] = t.size, h = t.tall ?? 0.6, m = mesh((b) => {
        if (world === 'zucker') { b.pad(w, h, d, 0.05, (x, y) => (Math.floor(x * 5) % 2 === 0 || Math.floor(y * 6) % 2 === 0 ? '#e0a468' : '#c98350'), { at: [0, h / 2 - 0.05, 0] }); b.pad(w * 1.02, 0.12, d * 1.06, 0.05, '#ff9fc0', { at: [0, h - 0.04, 0] }); for (let j = 0; j < w * 3; j++) b.ball(0.055, '#ff9fc0', { at: [-w / 2 + 0.16 + j * 0.33, h - 0.12, d / 2 - 0.01], size: [1, 1.2 + (j % 3) * 0.5, 0.6] }, 7); }
        else if (world === 'spuk') { for (let r = 0; r < 2; r++) for (let j = 0; j <= Math.round(w / 0.4); j++) { const x = -w / 2 + (j + (r ? 0 : 0.5)) * 0.4; if (x > w / 2) continue; b.pad(0.38, h / 2 - 0.02, d, 0.05, (j + r) % 2 ? '#8388b0' : '#767ba5', { at: [min(w / 2 - 0.12, max(-w / 2 + 0.12, x)), h * (0.25 + r * 0.5) - 0.02, 0] }); } }
        else if (world === 'spiel') { const n = Math.max(1, Math.round(w / 0.42)); for (let j = 0; j < n; j++) { const x = -w / 2 + ((j + 0.5) * w) / n, c = bits[(i + j) % bits.length]; b.pad(w / n - 0.02, h, d, 0.04, c, { at: [x, h / 2 - 0.05, 0] }); b.tube(0.11, 0.11, 0.09, mix(c, '#ffffff', 0.18), { at: [x, h - 0.06, 0] }, 12); } }
        else if (world === 'schloss') { b.pad(w, h, d, 0.05, '#fff6ee', { at: [0, h / 2 - 0.05, 0] }); b.pad(w + 0.06, 0.08, d + 0.06, 0.03, '#ffcf4a', { at: [0, h - 0.14, 0] }); const n = max(2, Math.round(w / 0.36)); for (let j = 0; j < n; j++) b.pad((w / n) * 0.62, 0.2, d, 0.03, '#fff6ee', { at: [-w / 2 + ((j + 0.5) * w) / n, h + 0.03, 0] }); for (let j = 0; j < w * 2; j++) b.box(0.15, 0.07, 0.02, '#e6cfe0', { at: [-w / 2 + 0.25 + j * 0.45, h * (j % 2 ? 0.25 : 0.5), d / 2 + 0.005] }); }
        else if (world === 'rummel') { const n = max(2, Math.round(w / 0.3)); for (let j = 0; j < n; j++) b.pad(w / n + 0.005, h, d, 0.03, j % 2 ? '#fff4dc' : '#4f9ae0', { at: [-w / 2 + ((j + 0.5) * w) / n, h / 2 - 0.05, 0] }); for (const s of [-1, 1]) b.pad(w + 0.04, 0.09, 0.09, 0.03, '#ffcf4a', { at: [0, h - 0.05, (s * d) / 2] }); for (let j = 0; j < n; j += 2) b.ball(0.045, '#ffe27a', { at: [-w / 2 + ((j + 1) * w) / n, h - 0.05, d / 2 + 0.05], glow: 1 }, 6); }
        else if (world === 'frost') b.pad(w, h, d, 0.08, (_x, y) => (y > h * 0.3 ? '#e6fbff' : '#a9dcf5'), { at: [0, h / 2 - 0.05, 0], kind: K.shiny });
        else { b.pad(w, h, d, 0.1, '#5da552', { at: [0, h / 2 - 0.05, 0] }); for (let j = 0; j < w * 4; j++) b.ball(0.12, j % 2 ? '#7cc45d' : '#6ab556', { at: [-w / 2 + 0.12 + j * 0.25, h - 0.06, (j % 3 - 1) * d * 0.22], size: [1.2, 0.7, 1] }, 8); }
      });
      m.rotation.y = rad(t.turn ?? 0);
      return { root: at(m, ...t.at) };
    }
    case 'slider': return slider(t, i, k, mesh);
    case 'spinner': {
      const arms = t.arms ?? 2, L = t.len, hub = mesh((b) => {
        if (world === 'zucker') { b.tube(0.27, 0.22, 0.5, '#eef1fb', { kind: K.metal }, 14); b.ball(0.22, '#ff7fa5', { at: [0, 0.52, 0], size: [1, 0.7, 1], kind: K.shiny }); eyes(b, 0.08, 0.55, 0.19, 0.03); }
        else if (world === 'spuk') { b.tube(0.27, 0.22, 0.75, '#8a5f74', {}, 10); b.ball(0.17, '#ffcf6b', { at: [0, 0.85, 0], glow: 0.9 }, 10); }
        else if (world === 'frost') { b.tube(0.27, 0.2, 0.6, '#8fd4f2', { kind: K.shiny }, 6); b.tube(0.2, 0.01, 0.35, '#dff6ff', { at: [0, 0.6, 0], kind: K.shiny }, 6); }
        else { b.tube(0.27, 0.23, 0.45, '#8a94c4', { kind: K.metal }, 12); b.ball(0.2, '#ff8f5c', { at: [0, 0.48, 0], glow: 0.5 }, 12); }
      }), blades = mesh((b) => {
        for (let j = 0; j < arms; j++) b.within({ turn: [0, (j / arms) * 2 * PI, 0] }, () => {
          if (world === 'zucker') { for (let s = 0; s < 9; s++) b.tube(0.12, 0.12, L / 9 - 0.005, s % 2 ? '#ffffff' : '#f0506a', { at: [(s * L) / 9 + L / 9, 0.23, 0], turn: [0, 0, PI / 2] }, 10); b.ball(0.13, '#ffffff', { at: [L - 0.12, 0.23, 0] }, 10); }
          else if (world === 'spuk') { b.pad(L - 0.2, 0.62, 0.13, 0.04, '#7c5468', { at: [L / 2 + 0.1, 0.36, 0] }); b.box(L * 0.6, 0.06, 0.15, '#5c3d52', { at: [L / 2 + 0.12, 0.2, 0] }); b.box(L * 0.6, 0.06, 0.15, '#5c3d52', { at: [L / 2 + 0.12, 0.52, 0] }); }
          else if (world === 'frost') { b.tube(0.15, 0.09, L - 0.1, '#bfeaff', { at: [0.1, 0.23, 0], turn: [0, 0, -PI / 2], kind: K.shiny }, 6); b.ball(0.15, '#ffffff', { at: [L - 0.13, 0.23, 0] }, 9); }
          else { b.tube(0.1, 0.1, L - 0.3, '#ff6f91', { at: [0.2, 0.23, 0], turn: [0, 0, -PI / 2], kind: K.laser, glow: 1 }, 8); b.ball(0.14, '#e8ecff', { at: [L - 0.13, 0.23, 0], kind: K.metal }, 9); }
        });
      });
      const g = group(hub, blades);
      return { root: at(g, ...t.at), update(s) { blades.rotation.y = t.speed * s + (t.phase ?? 0) * 2 * PI; } };
    }
    case 'windmill': {
      const gap = t.gap ?? 0.42, tower = mesh((b) => {
        const w = 2 * (gap + 0.75), D = 1.0;
        for (const s of [-1, 1]) b.pad(0.8, 0.95, D, 0.05, '#fdf0d6', { at: [s * (gap + 0.38), 0.42, 0] });
        b.pad(w - 0.02, 0.6, D, 0.05, '#fdf0d6', { at: [0, 1.1, 0] });
        for (let j = 0; j < 5; j++) b.box(0.13, 0.05, 0.03, '#d8a27a', { at: [(j - 2) * 0.42 + 0.06, 1.02 + (j % 2) * 0.22, D / 2 + 0.01] });
        b.torus(gap + 0.03, 0.07, '#b9694c', { at: [0, 0.62, D / 2 - 0.01], size: [1, 0.55, 1] }); for (const s of [-1, 1]) b.box(0.14, 0.66, 0.12, '#b9694c', { at: [s * (gap + 0.03), 0.3, D / 2 - 0.01] });
        b.tube(0.98, 0.08, 1, (_x, y, z) => (Math.floor(y * 7 + 40) % 2 ? '#e8654f' : z > 0 ? '#f27a5e' : '#e8654f'), { at: [0, 1.38, 0], size: [1.15, 1, 0.85] }, 16);
        b.ball(0.14, '#7fd0f0', { at: [0, 1.62, 0.62], size: [1, 1, 0.3], kind: K.shiny }); b.tube(0.05, 0.05, 0.3, '#7d5a4a', { at: [0, MILL_AXIS, 0.6], turn: [PI / 2, 0, 0] }, 8);
      }), wheel = mesh((b) => {
        for (let j = 0; j < MILL_BLADES; j++) b.within({ turn: [0, 0, (j / MILL_BLADES) * 2 * PI] }, () => { b.box(0.07, MILL_LEN, 0.05, '#9a6a51', { at: [0, -MILL_LEN / 2, 0] }); b.box(0.32, MILL_LEN - 0.4, 0.03, '#fff8ec', { at: [0.13, -MILL_LEN / 2 - 0.17, 0] }); for (let s = 0; s < 4; s++) b.box(0.34, 0.035, 0.045, '#d8b58c', { at: [0.12, -0.45 - s * 0.3, 0.005] }); });
        b.ball(0.13, '#ffcf4a', { at: [0, 0, 0.05], kind: K.shiny }, 10);
      });
      wheel.position.set(0, MILL_AXIS, 0.82);
      const g = group(tower, wheel); g.rotation.y = rad((t.dir ?? 90) - 90);
      return { root: at(g, ...t.at), update(s) { wheel.rotation.z = -((s / t.period + (t.phase ?? 0)) / MILL_BLADES) * 2 * PI; } };
    }
    case 'popper': {
      const r = t.r ?? 0.4, body = mesh((b) => {
        if (world === 'spuk') { b.pad(r * 1.8, 1.0, r * 1.1, 0.09, '#a0a5ca', { at: [0, 0.28, 0] }); b.box(0.2, 0.045, 0.03, '#666a92', { at: [0, 0.6, r * 0.56] }); b.box(0.045, 0.2, 0.03, '#666a92', { at: [0, 0.57, r * 0.56] }); eyes(b, 0.12, 0.38, r * 0.57, 0.034, '#4a4470'); cheeks(b, 0.2, 0.3, r * 0.56, '#d59bff', 0.03); }
        else if (world === 'schloss') { b.pad(r * 1.5, 0.5, r * 1.5, 0.05, '#6f7fe0', { at: [0, 0.05, 0] }); b.cookie(star(5, 0.16, 0.075), 0.02, '#ffcf4a', { at: [0, 0.08, r * 0.76] }, 0); for (let q = 0; q < 3; q++) b.torus(0.15, 0.03, '#d8def5', { at: [0, 0.34 + q * 0.06, 0], turn: [PI / 2, 0, 0] }, 14); b.ball(0.23, '#ffe3cb', { at: [0, 0.6, 0] }, 14); eyes(b, 0.08, 0.63, 0.21, 0.035); cheeks(b, 0.14, 0.55, 0.18, '#ff9d9d', 0.035); b.ball(0.035, '#f0588a', { at: [0, 0.58, 0.23] }, 8); for (const s of [-1, 0, 1]) { const col = ['#f0588a', '#ffcf4a', '#7fd8b4'][s + 1]; b.tube(0.12, 0.02, 0.3, col, { at: [s * 0.13, 0.74, 0], turn: [0, 0, -s * 0.9] }, 8); b.ball(0.05, '#ffcf4a', { at: [s * 0.37, 0.74 + (s ? 0.19 : 0.32), 0], kind: K.shiny }, 8); } }
        else if (world === 'frost') { b.ball(r * 0.92, (x, y, z) => (z > 0.2 && Math.hypot(x, y - 0.1) < 0.72 ? '#fffaf0' : '#44538c'), { at: [0, 0.32, 0], size: [1, 1.35, 1] }, 18); b.tube(0.06, 0.005, 0.15, '#ffb03c', { at: [0, 0.44, r * 0.84], turn: [PI / 2, 0, 0] }, 8); eyes(b, 0.12, 0.56, r * 0.76, 0.042); cheeks(b, 0.2, 0.42, r * 0.76, '#ffb0bd'); b.torus(r * 0.86, 0.06, '#ff6f91', { at: [0, 0.22, 0], turn: [PI / 2, 0, 0] }); }
        else { b.ball(r * 0.9, (x, y, z) => (z > 0.35 && y < -0.1 && abs(x) < 0.6 ? '#c79a80' : '#8d6653'), { at: [0, 0.25, 0], size: [1, 1.45, 1] }, 18); b.ball(0.075, '#ff8fa3', { at: [0, 0.42, r * 0.92] }, 9); eyes(b, 0.12, 0.56, r * 0.74, 0.036); cheeks(b, 0.2, 0.42, r * 0.76, '#e88f7f'); for (const s of [-1, 1]) { b.ball(0.09, '#ffb9a8', { at: [s * r * 0.82, 0.24, 0.16], size: [1, 0.7, 1] }, 8); b.ball(0.06, '#8d6653', { at: [s * 0.2, 0.78, 0] }, 8); } b.tube(0.16, 0.13, 0.12, '#ffcf4a', { at: [0, 0.77, 0.02] }, 12); b.ball(0.13, '#ffcf4a', { at: [0, 0.88, 0.02], size: [1, 0.6, 1] }, 10); b.box(0.24, 0.03, 0.12, '#ffcf4a', { at: [0, 0.79, 0.15] }); }
      }), rim = mesh((b) => { const soil = world === 'frost' ? '#ffffff' : world === 'spuk' ? '#55486f' : world === 'schloss' ? '#e8d3f0' : '#9b6d50'; b.tube(r + 0.02, r + 0.02, 0.018, mix(soil, '#2b1d33', 0.45), {}, 18); for (let j = 0; j < 11; j++) { const a = (j / 11) * 2 * PI; b.ball(0.1 + (j % 3) * 0.02, soil, { at: [cos(a) * (r + 0.04), 0.01, sin(a) * (r + 0.04)], size: [1, 0.55, 1] }, 7); } });
      const g = group(body, rim);
      return { root: at(g, ...t.at), update(s) { const u = rise(s, t.period, t.phase, t.up), soon = rise(s + 0.45, t.period, t.phase, t.up); body.visible = u > 0.02 || soon > 0.5; body.position.y = -1.1 + 1.05 * u + (u < 0.02 && soon > 0.5 ? 0.16 + 0.03 * sin(s * 40) : 0); body.scale.y = 1 + 0.1 * sin(min(1, u) * PI); } };
    }
    case 'press': return press(t, k, mesh, at, group);
    case 'pendulum': {
      const len = 2.6, high = 2.95, d = rad(t.dir ?? 0), frame = mesh((b) => { const c1 = world === 'spuk' ? '#5d477f' : '#9a6a51'; for (const s of [-1, 1]) { b.pad(0.2, high, 0.2, 0.04, c1, { at: [s * 1.62, high / 2 - 0.4, 0] }); b.ball(0.14, theme.lamp ?? '#ffcf4a', { at: [s * 1.62, high - 0.32, 0], glow: theme.lamp ? 1 : 0.2 }, 9); } b.pad(3.5, 0.18, 0.2, 0.04, c1, { at: [0, high - 0.45, 0] }); }), arm = mesh((b) => {
        if (world === 'lagune') { for (let j = 0; j < 8; j++) b.torus(0.07, 0.025, '#8b93b5', { at: [0, -0.1 - j * 0.18, 0], turn: [0, (j % 2) * PI / 2, 0], size: [0.8, 1.4, 1] }, 10); b.tube(0.06, 0.06, 0.75, '#6f789e', { at: [0, -2.3, 0], kind: K.metal }, 8); b.hose([[-0.42, -1.98, 0], [-0.28, -2.28, 0], [0, -2.4, 0], [0.28, -2.28, 0], [0.42, -1.98, 0]], 0.075, '#6f789e', { kind: K.metal }, 12); b.box(0.5, 0.08, 0.1, '#b57b50', { at: [0, -1.68, 0] }); }
        else { b.box(0.06, 1.7, 0.05, '#cbb06a', { at: [0, -0.85, 0] }); b.tube(0.4, 0.4, 0.16, '#ffcf5c', { at: [0, -2.1, -0.08], turn: [PI / 2, 0, 0], kind: K.shiny }, 20); b.tube(0.29, 0.29, 0.2, '#fff0c0', { at: [0, -2.1, -0.1], turn: [PI / 2, 0, 0] }, 20); eyes(b, 0.1, -2.05, 0.1, 0.035); b.ball(0.04, '#4a3b6b', { at: [0, -2.18, 0.1], size: [1.5, 0.8, 0.5] }, 8); }
      });
      arm.position.y = high - 0.45; arm.scale.y = (len - 0.12) / 2.6;
      const g = group(frame, arm); g.rotation.y = d;
      return { root: at(g, ...t.at), update(s) { const a = 1.05 * cos(2 * PI * (s / t.period + (t.phase ?? 0))); arm.rotation.z = a; } };
    }
    case 'orbit': {
      const n = t.n ?? 1, r = t.r ?? 0.34, list = Array.from({ length: n }, (_, j) => mesh((b) => {
        if (world === 'lagune') { b.hose([[0, -0.4, 0], [0.04, 0.1, 0], [-0.04, 0.45, 0], [0.12, 0.72, 0], [0.3, 0.74, 0], [0.34, 0.6, 0]], r * 0.6, '#c76bb0', {}, 14); b.ball(r * 0.6, '#c76bb0', { at: [0.34, 0.58, 0] }, 9); for (let q = 0; q < 4; q++) b.ball(0.07, '#ffc3e4', { at: [0.02, 0.1 + q * 0.17, r * 0.56], size: [1, 1, 0.4] }, 8); }
        else if (world === 'zucker') { b.ball(r, (x, _y, z) => (sin(Math.atan2(z, x) * 4) > 0 ? '#ffffff' : bits[(i + j) % bits.length]), { at: [0, r, 0], kind: K.shiny }, 20); }
        else if (world === 'rummel' && c.def.things!.some((q) => q.kind === 'bumper')) {
          // Bumper cars, nose first along the circle.
          const col = ['#4fb8e8', '#ffb347', '#8fd06a'][j % 3]; b.pad(r * 1.5, 0.12, r * 2.15, 0.06, '#33284f', { at: [0, 0.1, 0] }); b.pad(r * 1.25, 0.26, r * 1.9, 0.11, col, { at: [0, 0.26, 0], kind: K.shiny }); b.pad(r * 0.9, 0.24, 0.12, 0.05, '#fff4dc', { at: [0, 0.46, -r * 0.55] }); for (const s of [-1, 1]) b.ball(0.055, '#fff3a8', { at: [s * 0.15, 0.27, r * 0.95], glow: 1 }, 7); b.tube(0.018, 0.018, 0.75, '#d5dcf0', { at: [0, 0.4, -r * 0.7] }, 6); b.ball(0.05, '#ffe27a', { at: [0, 1.17, -r * 0.7], glow: 1 }, 7); b.ball(0.16, ['#f3e7e2', '#9fb4e0', '#f0a65a'][j % 3], { at: [0, 0.55, 0] }, 12); eyes(b, 0.06, 0.6, 0.145, 0.026); for (const s of [-1, 1]) b.ball(0.055, ['#f3e7e2', '#9fb4e0', '#f0a65a'][j % 3], { at: [s * 0.13, 0.67, -0.02] }, 8);
        }
        else if (world === 'rummel') {
          // Wooden horses on golden poles.
          const col = ['#ff8fb8', '#6fd8e8', '#ffcf4a'][j % 3], w = '#fffaf0'; b.tube(0.028, 0.028, 1.5, '#ffcf4a', { kind: K.shiny }, 8); b.ball(0.07, '#ffcf4a', { at: [0, 1.53, 0], glow: 0.4 }, 8); b.ball(0.22, w, { at: [0, 0.5, 0], size: [0.75, 0.8, 1.35] }, 14); b.pad(0.32, 0.07, 0.26, 0.03, col, { at: [0, 0.67, -0.02] }); b.hose([[0, 0.55, 0.2], [0, 0.74, 0.32], [0, 0.86, 0.36]], 0.085, w, {}, 6); b.ball(0.105, w, { at: [0, 0.88, 0.44], size: [0.8, 0.8, 1.35] }, 10); for (let q = 0; q < 4; q++) b.ball(0.06, col, { at: [0, 0.96 - q * 0.1, 0.28 - q * 0.04] }, 7); b.ball(0.08, col, { at: [0, 0.5, -0.34], size: [0.7, 1.5, 0.8] }, 8); for (const s of [-1, 1]) { b.ball(0.024, '#33213f', { at: [s * 0.08, 0.92, 0.45], glow: 0.9 }, 7); for (const z of [-0.17, 0.17]) b.tube(0.045, 0.04, 0.28, w, { at: [s * 0.09, 0.15, z], turn: [z * 2.2, 0, 0] }, 7); }
        }
        else if (world === 'schloss') { const col = j % 2 ? '#6f7fe0' : '#f0588a'; b.lathe([[r * 0.95, 0], [r * 0.8, 0.2], [r * 0.5, 0.45], [r * 0.45, 0.5]], col, {}, 14); b.torus(r * 0.86, 0.035, '#ffcf4a', { at: [0, 0.1, 0], turn: [PI / 2, 0, 0] }, 18); b.ball(r * 0.62, '#ffe3cb', { at: [0, 0.62, 0] }, 12); b.ball(r * 0.66, '#c3cbe0', { at: [0, 0.68, -0.03], size: [1, 0.85, 1], kind: K.metal }, 12); eyes(b, 0.07, 0.6, r * 0.58, 0.03); b.ball(0.06, col, { at: [0, 0.95, -0.02], size: [0.8, 1.5, 0.8] }, 8); }
        else if (world === 'spuk') { b.ball(r * 0.9, '#8ef0b0', { at: [0, 0.34, 0], glow: 0.7 }); b.tube(r * 0.8, 0.02, 0.6, '#8ef0b0', { at: [0, 0.42, 0], glow: 0.7 }, 10); eyes(b, 0.11, 0.36, r * 0.82, 0.042, '#2f5a55'); }
        else { b.ball(r, (x, y, z) => (sin(x * 7 + j) * sin(y * 7) * sin(z * 7 + 1) > 0.2 ? '#8a7aa8' : '#a99bc9'), { at: [0, r, 0] }, 9); b.ball(r * 0.4, '#8a7aa8', { at: [r * 0.6, r * 1.3, r * 0.3] }, 7); eyes(b, 0.09, r * 1.1, r * 0.93, 0.032); }
      }));
      const track = mesh((b) => { b.torus(t.radius, 0.035, mix(theme.felt, '#2b1d33', 0.25), { turn: [PI / 2, 0, 0], size: [1, 1, 0.35] }, 40); });
      track.userData.noShadow = true;
      const g = group(...list, track); const z = floor(...t.at); track.visible = world !== 'lagune';
      const lift = list.map(() => 0);
      return { root: at(g, ...t.at), update(s) { list.forEach((m, j) => { const a = 2 * PI * (s / t.period + (t.phase ?? 0) + j / n), x = cos(a) * t.radius, y = sin(a) * t.radius; lift[j] = c.staticTop(t.at[0] + x, t.at[1] + y); m.position.set(x, (lift[j] === -Infinity ? z : lift[j]) - z + (world === 'spuk' ? 0.08 * sin(s * 3 + j) : 0), -y); if (world === 'rummel') m.position.y += c.def.decks.some((d) => d.pivot) ? 0.1 + 0.1 * sin(s * 2.4 + j * 2.1) : 0; m.rotation.y = world === 'rummel' ? a + PI : world === 'zucker' || world === 'lagune' ? a : 0.25 * sin(s * 2 + j); }); } };
    }
    case 'jump': {
      const r = t.r ?? 0.4;
      if (world === 'lagune') {
        const whale = mesh((b) => { b.ball(r * 1.05, (_x, y) => (y < -0.1 ? '#e6f6ff' : '#5b9be0'), { at: [0, -0.02, 0], size: [1.05, 0.28, 1.1] }, 18); b.tube(0.09, 0.09, 0.02, '#2f5c9c', { at: [0, 0.115, 0] }, 12); eyes(b, 0.3, 0.09, 0.32, 0.04); cheeks(b, 0.2, 0.05, 0.47, '#ffa9b8'); for (const s of [-1, 1]) b.ball(0.16, '#4a88cf', { at: [s * 0.16, 0.05, -r * 1.25], size: [1, 0.3, 0.7], turn: [0, s * 0.5, 0] }, 9); }), jet = mesh((b) => { for (let j = 0; j < 7; j++) b.ball(0.07 + (j % 3) * 0.02, j % 2 ? '#ffffff' : '#a8e6ff', { at: [sin(j * 2.4) * 0.07, 0.15 + j * 0.13, cos(j * 2.4) * 0.07], glow: 0.5 }, 7); });
        let hit = 0; const g = group(whale, jet);
        return { root: at(g, ...t.at), poke() { hit = 1; }, update(s, dt) { hit = max(0, hit - dt * 1.4); jet.scale.set(1 + hit, (0.35 + 0.12 * sin(s * 5)) * (1 + hit * 4), 1 + hit); whale.scale.y = 1 + 0.12 * sin(s * 2.5) + hit * 0.8; } };
      }
      if (world === 'spiel') {
        const cloth = mesh((b) => { b.tube(r, r, 0.03, '#ff8fa3', {}, 24); b.cookie(star(5, r * 0.6, r * 0.28), 0.015, '#fff6e4', { at: [0, 0.036, 0], turn: [-PI / 2, 0, 0] }, 0); }), frame = mesh((b) => { b.torus(r + 0.05, 0.075, '#ffcf4a', { at: [0, 0.06, 0], turn: [PI / 2, 0, 0] }, 28); for (let j = 0; j < 8; j++) { const a = (j / 8) * 2 * PI; b.ball(0.085, '#ef6a5a', { at: [cos(a) * (r + 0.05), 0.07, sin(a) * (r + 0.05)] }, 8); } });
        let hit = 0; const g = group(cloth, frame);
        return { root: at(g, ...t.at), poke() { hit = 1; }, update(_s, dt) { hit = max(0, hit - dt * 1.8); cloth.position.y = 0.06 + sin(hit * 18) * hit * 0.16; } };
      }
      const pad = mesh((b) => { b.tube(r + 0.08, r, 0.07, '#e8ecff', { kind: K.metal }, 20); b.tube(r * 0.8, r * 0.75, 0.05, '#ff8f5c', { at: [0, 0.05, 0], glow: 0.6 }, 20); b.cookie(star(3, r * 0.55, r * 0.28), 0.02, '#fff3c4', { at: [0, 0.115, 0.02], turn: [-PI / 2, 0, 0], glow: 1 }, 0); });
      let hit = 0;
      return { root: at(pad, ...t.at), poke() { hit = 1; }, update(s, dt) { hit = max(0, hit - dt * 2); pad.position.y = floor(...t.at) + hit * 0.25; pad.scale.y = 1 + 0.25 * sin(s * 6) + hit * 2; } };
    }
    case 'well': {
      const h = floor(...t.at), swirl = new THREE.Mesh(new Brush().add(new THREE.CircleGeometry(1, 48).toNonIndexed(), world === 'lagune' ? '#3fb3cf' : t.core ? mix(theme.felt, '#ffffff', 0.12) : '#3b2470', { turn: [-PI / 2, 0, 0], kind: K.swirl, glow: world === 'lagune' ? 0 : 0.35 }).geometry(), stage.toy);
      const uv = swirl.geometry.getAttribute('uv'), p = swirl.geometry.getAttribute('position'); for (let j = 0; j < uv.count; j++) uv.setXY(j, p.getX(j), p.getZ(j));
      swirl.scale.set(t.r, 1, t.r); swirl.userData.noShadow = true;
      const g = group(swirl);
      if (t.core) {
        const planet = mesh((b) => { const r0 = t.core!; b.ball(r0, (x, y, z) => (sin(y * 8 + sin(x * 3 + z * 2) * 0.8) > 0.35 ? '#ffb27a' : '#ff8f7a'), { at: [0, r0 * 0.85, 0] }, 24); b.torus(r0 * 1.45, 0.07, '#ffe3a8', { at: [0, r0 * 0.85, 0], turn: [PI / 2 - 0.3, 0.2, 0], size: [1, 1, 0.4] }, 40); eyes(b, 0.2, r0 * 1.05, r0 * 0.92, 0.07); cheeks(b, 0.38, r0 * 0.8, r0 * 0.86, '#ff6f7f', 0.06); });
        g.add(planet); swirl.position.y = 0.02;
        return { root: at(g, ...t.at), update(s) { planet.position.y = 0.05 * sin(s * 1.6); } };
      }
      const y = c.ground - (world === 'lagune' ? -0.03 : 0.2); swirl.position.y = y - h; swirl.scale.setScalar(world === 'lagune' ? 1.7 : 1.45); swirl.scale.y = 1;
      if (world === 'lagune') { const head = mesh((b) => { b.ball(0.5, '#d880c0', { at: [0, 0.35, 0], size: [1, 1.15, 1] }, 18); eyes(b, 0.17, 0.42, 0.45, 0.075); cheeks(b, 0.33, 0.27, 0.4, '#ff8fb0', 0.06); b.ball(0.05, '#7a3f72', { at: [0, 0.24, 0.49], size: [1.4, 0.9, 0.5] }, 8); b.ball(0.17, '#ffcf4a', { at: [0.12, 0.93, 0], size: [1.4, 0.45, 1.4], turn: [0, 0, -0.2] }, 12); b.tube(0.13, 0.11, 0.17, '#ffcf4a', { at: [0.12, 0.94, 0], turn: [0, 0, -0.2] }, 12); }); head.position.y = y - h; g.add(head); return { root: at(g, ...t.at), update(s) { head.position.y = y - h - 0.12 + 0.08 * sin(s * 1.7); head.rotation.y = 0.3 * sin(s * 0.8); } }; }
      const hole = mesh((b) => { b.ball(0.62, '#120a28', { size: [1, 0.35, 1], glow: 0.9 }, 20); b.torus(0.7, 0.05, '#ffb27a', { turn: [PI / 2, 0, 0], glow: 1 }, 32); }); hole.position.y = y - h; g.add(hole);
      return { root: at(g, ...t.at), update(s) { hole.scale.setScalar(1 + 0.05 * sin(s * 3)); } };
    }
    case 'portal': {
      const col = ['#b77bff', '#4fe0c0', '#ff9d5c'][i % 3], door = () => { const arch = mesh((b) => { const pts: V3[] = [[-0.5, 0, 0], [-0.52, 0.6, 0], [-0.36, 1.05, 0], [0, 1.25, 0], [0.36, 1.05, 0], [0.52, 0.6, 0], [0.5, 0, 0]]; b.hose(pts, 0.1, '#f3d27a', { kind: K.shiny }, 24); b.ball(0.14, col, { at: [0, 1.32, 0], glow: 0.7 }, 10); for (const s of [-1, 1]) b.ball(0.15, '#d9b45c', { at: [s * 0.5, 0.05, 0] }, 9); }); const glass = new THREE.Mesh(new Brush().add(new THREE.CircleGeometry(1, 28).toNonIndexed(), col, { kind: K.swirl, glow: 0.8 }).geometry(), stage.toy); const uv = glass.geometry.getAttribute('uv'), p = glass.geometry.getAttribute('position'); for (let j = 0; j < uv.count; j++) uv.setXY(j, p.getX(j) * 0.72, p.getY(j) * 0.72); glass.scale.set(0.47, 0.62, 1); glass.position.y = 0.6; glass.userData.noShadow = true; const g = group(arch, glass); return g; };
      const a = at(door(), ...t.a), z = at(door(), ...t.b);
      a.position.z -= 0.12; z.position.z -= 0.12;
      return { root: group(a, z) };
    }
    case 'cannon': {
      const dir = Math.atan2(t.to[1] - t.at[1], t.to[0] - t.at[0]), base = mesh((b) => { b.tube(0.55, 0.5, 0.14, world === 'lagune' ? '#9a6a51' : '#ffffff', {}, 16); b.torus(0.42, 0.06, '#ffcf4a', { at: [0, 0.15, 0], turn: [PI / 2, 0, 0] }); }), barrel = mesh((b) => {
        const [c0, c1] = world === 'schloss' ? ['#8f7be8', '#ffcf4a'] : world === 'rummel' ? ['#ff6f8f', '#ffe27a'] : world === 'lagune' ? ['#4a5078', '#ffcf4a'] : world === 'zucker' ? ['#ff7fa5', '#fff4f0'] : ['#e8ecff', '#ff8f5c'];
        b.lathe([[0.02, -0.34], [0.32, -0.3], [0.4, -0.05], [0.38, 0.4], [0.33, 0.85], [0.4, 0.88], [0.4, 1], [0.27, 1], [0.25, 0.5], [0.02, 0.5]], (_x, y) => (y > 0.84 || (y > 0.2 && y < 0.36) ? c1 : y > 0.45 && y < 0.52 ? '#2b1d33' : c0), { kind: K.shiny }, 18); eyes(b, 0.13, 0.62, 0.34, 0.05); cheeks(b, 0.23, 0.52, 0.3, '#ff9d9d', 0.045);
      });
      barrel.position.y = 0.42; barrel.rotation.order = 'YXZ'; barrel.rotation.y = dir + PI / 2; const g = group(base, barrel); let hit = 0;
      return { root: at(g, ...t.at), poke() { hit = 1; }, update(s, dt) { hit = max(0, hit - dt * 1.7); barrel.rotation.x = 0.62; const q = hit > 0 ? sin(hit * 20) * hit * 0.3 : 0.02 * sin(s * 3); barrel.scale.set(1 + q, 1 - q, 1 + q); } };
    }
    case 'bag': {
      const col = { hopp: '#7fd8b4', halt: '#ff9fc8', kurs: '#ffd35c' }[t.give], sack = mesh((b) => {
        b.tube(0.2, 0.27, 0.42, (x, _y, z) => (sin(Math.atan2(z, x) * 7) > 0 ? col : '#fffaf0'), {}, 28); for (let j = 0; j < 9; j++) { const a = (j / 9) * 2 * PI; b.cookie([[-0.1, 0], [0.1, 0], [0, 0.1]], 0.02, j % 2 ? col : '#fffaf0', { at: [cos(a) * 0.265, 0.42, sin(a) * 0.265], turn: [0, PI / 2 - a, 0] }, 0); }
        eyes(b, 0.075, 0.24, 0.235, 0.03); cheeks(b, 0.14, 0.17, 0.2, '#ff8f9f', 0.026);
      }), toy = mesh((b) => {
        if (t.give === 'hopp') { b.hose(Array.from({ length: 17 }, (_, j): V3 => [cos(j * 0.785) * 0.1, j * 0.016, sin(j * 0.785) * 0.1]), 0.022, '#e8ecff', { kind: K.metal }, 40); b.tube(0.15, 0.15, 0.05, col, { at: [0, 0.26, 0], glow: 0.3 }, 16); }
        else if (t.give === 'halt') { b.ball(0.14, col, { at: [0, 0.12, 0], kind: K.shiny }, 14); b.ball(0.09, '#ffc0dc', { at: [0.07, 0.22, 0], kind: K.shiny }, 10); }
        else { b.tube(0.17, 0.17, 0.05, col, { at: [0, 0.16, -0.02], turn: [PI / 2, 0, 0], kind: K.shiny }, 20); b.tube(0.13, 0.13, 0.03, '#fffaf0', { at: [0, 0.16, 0.02], turn: [PI / 2, 0, 0] }, 18); b.cookie([[0, 0.11], [0.045, 0], [0, -0.11], [-0.045, 0]], 0.03, '#ff5f6f', { at: [0, 0.16, 0.06], turn: [0, 0, -0.6] }, 0); }
      }), ring = mesh((b) => b.torus(0.42, 0.03, col, { at: [0, 0.02, 0], turn: [PI / 2, 0, 0], glow: 1 }, 28)), bag = 1 << i, g = group(sack, toy, ring);
      ring.userData.noShadow = true; let k = 1;
      return { root: at(g, ...t.at), update(s, dt, _flags, bags) { k += ((bags & bag ? 0 : 1) - k) * min(1, dt * 14); sack.scale.set(k * 1.2, k * 1.2 * (1 + 0.05 * sin(s * 4)), k * 1.2); sack.visible = toy.visible = k > 0.04; toy.position.y = 0.56 + 0.05 * sin(s * 3); toy.rotation.y = 0.5 * sin(s * 1.7); toy.scale.setScalar(k * 1.4); ring.scale.setScalar(1 + 0.07 * sin(s * 4)); } };
    }
    case 'wheel': {
      // Both rims lean outwards, or a camera high above would only see two lines.
      const rims = [-1, 1].map((s) => mesh((b) => b.within({ turn: [0, PI / 2, 0] }, () => { b.torus(t.r, 0.055, '#fff0c4', {}, 48); b.torus(t.r * 0.45, 0.04, '#4f66c8', {}, 30); for (let j = 0; j < 12; j++) { const a = (j / 12) * 2 * PI; b.tube(0.025, 0.025, t.r, j % 4 ? '#8a7ad0' : '#ffcf4a', { turn: [0, 0, a] }, 6); b.ball(0.075, ['#ffe27a', '#ff8fb8', '#8fe8f5'][j % 3], { at: [-sin(a) * t.r, cos(a) * t.r, 0], glow: 1 }, 8); } b.ball(0.2, '#ff6f8f', { kind: K.shiny }, 14); b.cookie(star(5, 0.16, 0.08), 0.05, '#ffe27a', { at: [0, 0, s * 0.17], glow: 0.6 }, 0.01); }))), sides = rims.map((m, i) => { const g = group(m); g.position.x = i ? 1.7 : -1.7; g.rotation.z = i ? -0.62 : 0.62; return g; }), legs = mesh((b) => { for (const s of [-1, 1]) for (const z of [-1, 1]) { const low = c.ground - 0.5 - t.h; b.hose([[s * 1.7, 0, 0], [s * 1.75, low / 2, z * 0.55], [s * 1.8, low, z * 1.1]], 0.07, '#4f66c8', {}, 6); } });
      return { root: at(group(...sides, legs), t.at[0], t.at[1], t.h), update(s) { for (const m of rims) m.rotation.x = (s / t.period) * 2 * PI; } };
    }
    case 'switch': {
      const r = t.r ?? 0.42, bit = 1 << knobs(c.def.things).indexOf(t), col = bits[(bit === 1 ? 0 : 1) % bits.length], knob = mesh((b) => { b.tube(r * 0.78, r * 0.7, 0.13, col, { kind: K.shiny }, 24); b.cookie(star(5, r * 0.42, r * 0.2), 0.015, '#ffffff', { at: [0, 0.137, 0], turn: [-PI / 2, 0, 0], glow: 0.4 }, 0); }), rim = mesh((b) => { b.tube(r + 0.06, r + 0.02, 0.05, '#fff1d6', {}, 24); b.torus(r, 0.03, '#ffcf4a', { at: [0, 0.05, 0], turn: [PI / 2, 0, 0] }, 24); });
      const lit = mesh((b) => b.torus(r + 0.12, 0.03, '#a8f5c0', { at: [0, 0.03, 0], turn: [PI / 2, 0, 0], glow: 1 }, 28)); lit.userData.noShadow = true;
      return { root: at(group(knob, rim, lit), ...t.at), update(s, dt, flags) { const down = !!(flags & bit); knob.position.y += ((down ? -0.1 : 0.02 + 0.015 * sin(s * 4)) - knob.position.y) * min(1, dt * 16); lit.visible = down; } };
    }
    case 'bell': {
      const bit = 1 << knobs(c.def.things).indexOf(t), frame = mesh((b) => { b.tube(0.3, 0.24, 0.12, '#fffaf2', {}, 16); b.tube(0.05, 0.045, 1.25, '#fffaf2', { at: [0, 0.05, -0.16] }, 9); b.hose([[0, 1.25, -0.16], [0, 1.42, -0.12], [0, 1.44, 0.02]], 0.045, '#fffaf2', {}, 8); }), bell = mesh((b) => { b.lathe([[0.33, -0.62], [0.3, -0.54], [0.22, -0.38], [0.2, -0.18], [0.12, -0.06], [0.01, -0.03]], '#ffcf4a', { kind: K.shiny }, 18); b.torus(0.31, 0.035, '#ffe58a', { at: [0, -0.6, 0], turn: [PI / 2, 0, 0] }, 20); b.ball(0.08, '#d98f3c', { at: [0, -0.66, 0] }, 9); eyes(b, 0.08, -0.3, 0.215, 0.034); cheeks(b, 0.14, -0.4, 0.2, '#ff8f7a', 0.032); }), lit = mesh((b) => b.torus(0.46, 0.035, '#a8f5c0', { at: [0, 0.03, 0], turn: [PI / 2, 0, 0], glow: 1 }, 28)), todo = mesh((b) => b.torus(0.46, 0.03, '#fff1b8', { at: [0, 0.03, 0], turn: [PI / 2, 0, 0], glow: 0.6 }, 28));
      lit.userData.noShadow = todo.userData.noShadow = true; bell.position.set(0, 1.4, 0.02); let hit = 0;
      return { root: at(group(frame, bell, lit, todo), ...t.at), poke() { hit = 1; }, update(s, dt, flags) { hit = max(0, hit - dt * 0.7); bell.rotation.z = sin(hit * 34) * hit * 0.7 + 0.04 * sin(s * 2 + i); lit.visible = !!(flags & bit); todo.visible = !lit.visible; todo.scale.setScalar(1 + 0.06 * sin(s * 4)); } };
    }
    case 'gate': {
      const [w] = t.size, need = t.by.reduce((m, j) => m | (1 << j), 0), posts = mesh((b) => { for (const s of [-1, 1]) { b.tube(0.16, 0.14, 1.15, '#fff1d6', { at: [s * (w / 2 + 0.1), -0.1, 0] }, 12); b.ball(0.17, bits[(need & 1 ? 0 : 1) % bits.length], { at: [s * (w / 2 + 0.1), 1.12, 0], glow: 0.35 }, 12); } }), door = mesh((b) => { const n = Math.round(w / 0.3); for (let j = 0; j < n; j++) { const x = -w / 2 + ((j + 0.5) * w) / n; b.pad(w / n - 0.04, 0.72 + (j % 2) * 0.1, 0.13, 0.04, j % 2 ? bits[(need & 1 ? 0 : 1) % bits.length] : '#fff1d6', { at: [x, 0.36, 0] }); } b.pad(w, 0.1, 0.2, 0.03, '#d6a06a', { at: [0, 0.3, 0.02] }); eyes(b, 0.17, 0.56, 0.09, 0.05); cheeks(b, 0.32, 0.45, 0.09, '#ff8f7a', 0.045); });
      const g = group(posts, door); g.rotation.y = rad(t.turn ?? 0); let k = 0;
      return { root: at(g, ...t.at), update(_s, dt, flags) { const open = (flags & need) === need ? 1 : 0; k += (open - k) * min(1, dt * 5); door.position.y = -1.05 * k; door.visible = k < 0.97; } };
    }
    case 'train': {
      const way = lap(t.pts), n = t.cars ?? 3, cars = Array.from({ length: n }, (_, j) => mesh((b) => {
        const col = bits[(j + 1) % bits.length];
        for (const x of [-0.24, 0.24]) for (const s of [-1, 1]) b.tube(0.1, 0.1, 0.06, '#5a4668', { at: [x, 0.1, s * 0.2 - 0.03], turn: [PI / 2, 0, 0] }, 12);
        b.pad(0.8, 0.12, 0.42, 0.04, '#d6a06a', { at: [0, 0.16, 0] });
        if (!j) { b.tube(0.17, 0.17, 0.46, '#ef6a5a', { at: [0.36, 0.38, 0], turn: [0, 0, PI / 2], kind: K.shiny }, 16); b.pad(0.34, 0.46, 0.4, 0.05, '#ef6a5a', { at: [-0.2, 0.44, 0] }); b.pad(0.42, 0.08, 0.5, 0.03, '#ffcf4a', { at: [-0.2, 0.7, 0] }); b.tube(0.06, 0.1, 0.24, '#5a4668', { at: [0.22, 0.5, 0] }, 10); b.ball(0.06, '#fff3a8', { at: [0.38, 0.4, 0], glow: 1 }, 8); for (const s of [-1, 1]) b.ball(0.035, '#33213f', { at: [0.37, 0.46, s * 0.09], glow: 0.9 }, 7); }
        else { b.pad(0.7, 0.3, 0.42, 0.05, col, { at: [0, 0.36, 0] }); if (j % 2) { for (let q = 0; q < 5; q++) b.ball(0.12, ['#8fd0ff', '#ffcf4a', '#ff9fb8'][q % 3], { at: [-0.22 + q * 0.11, 0.54 + (q % 2) * 0.05, (q % 2 ? -1 : 1) * 0.06] }, 9); } else { b.ball(0.15, '#b5794f', { at: [0, 0.62, 0] }, 12); for (const s of [-1, 1]) b.ball(0.055, '#b5794f', { at: [0, 0.75, s * 0.11] }, 8); } }
      }));
      const track = mesh((b) => { const many = Math.round(way.len / 0.28), p = Array.from({ length: many }, (_, j) => way.at(j / many)); for (const q of p) b.box(0.09, 0.012, 0.44, '#d6a06a', { at: [q.x, floor(q.x, q.y) + 0.012, -q.y], turn: [0, q.turn, 0] }); for (const s of [-1, 1]) b.hose(p.filter((_, j) => j % 2 === 0).map((q): V3 => { const x = q.x - sin(q.turn) * s * 0.15, y = q.y + cos(q.turn) * s * 0.15; return [x, floor(x, y) + 0.02, -y]; }), 0.022, '#a77a8c', {}, 72, true); });
      track.userData.noShadow = true;
      return { root: group(track, ...cars), update(s) { cars.forEach((m, j) => { const p = way.at(s / t.period + (t.phase ?? 0) - (j * CAR) / way.len); m.position.set(p.x, floor(p.x, p.y) + 0.015 * sin(s * 22 + j * 2), -p.y); m.rotation.y = p.turn; }); } };
    }
    case 'flipper': {
      const bat = mesh((b) => { b.tube(0.2, 0.2, 0.3, '#ef6a5a', { kind: K.shiny }, 16); b.pad(t.len + 0.1, 0.24, 0.26, 0.1, '#fff1d6', { at: [t.len / 2, 0.16, 0] }); b.pad(t.len * 0.7, 0.05, 0.14, 0.02, '#ff7f8f', { at: [t.len / 2, 0.29, 0] }); b.tube(0.15, 0.15, 0.26, '#fff1d6', { at: [t.len, 0.03, 0] }, 14); b.cookie(star(5, 0.13, 0.06), 0.03, '#ffcf4a', { at: [0, 0.32, 0], turn: [-PI / 2, 0, 0] }, 0); });
      return { root: at(bat, ...t.at), update(s) { bat.rotation.y = rad(t.turn + t.swing * flick(s, t.period, t.phase)); } };
    }
    case 'loop': case 'pipe': return rail(c.rails.find((r) => r.thing === t)!, k);
  }
}

type Mesher = (paint: (b: Brush) => void) => THREE.Mesh;

function slider(t: Extract<Thing, { kind: 'slider' }>, i: number, k: Kit, mesh: Mesher): Model {
  const { world, theme, course } = k, r = t.r ?? 0.36, dx = t.b[0] - t.a[0], dy = t.b[1] - t.a[1], len = Math.hypot(dx, dy) || 1;
  let spin: THREE.Object3D | null = null;
  const m = mesh((b) => {
    if (world === 'frost') return;
    if (world === 'rummel') { b.pad(0.5, 0.1, 0.34, 0.04, '#4f66c8', { at: [0, 0.05, 0] }); b.tube(0.04, 0.04, 0.12, '#d5dcf0', { at: [0, 0.08, 0] }, 8); b.ball(0.27, '#ffd84f', { at: [0, 0.34, 0], size: [1.25, 0.8, 0.95] }, 14); b.ball(0.18, '#ffd84f', { at: [0.17, 0.62, 0] }, 12); b.ball(0.07, '#ff9440', { at: [0.37, 0.6, 0], size: [1.3, 0.5, 1] }, 9); b.ball(0.1, '#ffc93a', { at: [-0.32, 0.45, 0], size: [1, 1.1, 0.8] }, 8); for (const s of [-1, 1]) { b.ball(0.12, '#ffc93a', { at: [-0.05, 0.36, s * 0.24], size: [1.2, 0.75, 0.4] }, 9); b.ball(0.032, '#33213f', { at: [0.25, 0.68, s * 0.14], glow: 0.9 }, 8); } b.tube(0.15, 0.15, 0.03, '#ffffff', { at: [-0.03, 0.4, 0.26], turn: [PI / 2, 0, 0] }, 16); b.tube(0.09, 0.09, 0.03, '#ff5f6f', { at: [-0.03, 0.4, 0.275], turn: [PI / 2, 0, 0] }, 14); return; }
    if (world === 'zucker') { b.tube(r * 0.68, r * 0.95, 0.4, (x, _y, z) => (sin(Math.atan2(z, x) * 11) > 0 ? '#7fd8c4' : '#5fc0ac'), {}, 22); b.ball(r * 1.05, '#fff1f4', { at: [0, 0.45, 0], size: [1, 0.55, 1] }); b.ball(r * 0.7, '#ffd9e4', { at: [0, 0.64, 0], size: [1, 0.65, 1] }); b.ball(0.09, '#e53f55', { at: [0, 0.86, 0], kind: K.shiny }, 8); eyes(b, 0.11, 0.24, r * 0.88, 0.036); cheeks(b, 0.19, 0.17, r * 0.8); }
    else if (world === 'lagune') { b.ball(r, (_x, y) => (y < -0.35 ? '#ffd9b8' : '#ff7a5c'), { at: [0, 0.26, 0], size: [1.05, 0.62, 0.85] }, 16); for (const s of [-1, 1]) { b.tube(0.022, 0.022, 0.2, '#ff7a5c', { at: [s * 0.1, 0.42, 0.1] }, 6); b.ball(0.068, '#ffffff', { at: [s * 0.1, 0.62, 0.11] }, 9); b.ball(0.036, '#33213f', { at: [s * 0.1, 0.63, 0.165], glow: 0.9 }, 7); b.ball(0.14, '#ff8f6b', { at: [s * (r + 0.1), 0.4, 0.14], size: [0.8, 1.1, 0.7] }, 10); b.ball(0.07, '#ffb79c', { at: [s * (r + 0.12), 0.52, 0.16] }, 7); for (let j = 0; j < 3; j++) b.tube(0.03, 0.02, 0.26, '#e8644a', { at: [s * r * 0.75, 0.2, -0.14 + j * 0.13], turn: [0, 0, -s * 2.1] }, 5); } cheeks(b, 0.18, 0.24, r * 0.78, '#ff4f4f'); }
    else if (world === 'spiel') { b.ball(r * 1.05, '#b9b4d0', { at: [0, 0.22, 0], size: [1.15, 0.8, 0.95] }, 16); for (const s of [-1, 1]) { b.ball(0.13, '#b9b4d0', { at: [0.2, 0.52, s * 0.17], size: [0.5, 1, 1] }, 10); b.ball(0.085, '#ffb3c4', { at: [0.25, 0.52, s * 0.17], size: [0.4, 1, 1] }, 9); b.tube(0.1, 0.1, 0.06, '#ef6a5a', { at: [-0.15, 0.08, s * 0.32], turn: [PI / 2, 0, 0] }, 12); b.ball(0.035, '#33213f', { at: [0.36, 0.34, s * 0.12], glow: 0.9 }, 8); } b.ball(0.045, '#ff7f8f', { at: [0.46, 0.22, 0] }, 8); b.hose([[-0.4, 0.2, 0], [-0.6, 0.25, 0.08], [-0.72, 0.4, 0]], 0.03, '#ffb3c4', {}, 8); b.tube(0.025, 0.025, 0.2, '#ffcf4a', { at: [-0.05, 0.48, 0] }, 6); for (const s of [-1, 1]) b.torus(0.06, 0.025, '#ffcf4a', { at: [-0.05 + s * 0.07, 0.72, 0] }, 12); }
    else if (world === 'schloss') {
      // A knight on a hobby horse.
      const cloth = i % 2 ? '#6f9ff0' : '#f0588a';
      b.ball(r * 0.9, cloth, { at: [0, 0.3, 0], size: [1.25, 0.85, 0.85] }, 14); b.torus(r * 0.86, 0.03, '#ffcf4a', { at: [0, 0.16, 0], turn: [PI / 2, 0, 0], size: [1.3, 0.9, 1] }, 20); for (const x of [-0.22, 0.22]) for (const s of [-1, 1]) b.tube(0.055, 0.05, 0.2, '#fffaf2', { at: [x, 0, s * 0.14] }, 7);
      b.hose([[0.26, 0.34, 0], [0.38, 0.56, 0], [0.44, 0.7, 0]], 0.1, '#fffaf2', {}, 6); b.ball(0.13, '#fffaf2', { at: [0.52, 0.72, 0], size: [1.4, 0.85, 0.85], turn: [0, 0, -0.4] }, 10); b.ball(0.05, '#ffb3c0', { at: [0.66, 0.66, 0] }, 7); for (let j = 0; j < 4; j++) b.ball(0.065, '#ffcf4a', { at: [0.3 + j * 0.04, 0.46 + j * 0.12, 0], size: [0.8, 1, 0.8] }, 7); for (const s of [-1, 1]) { b.ball(0.028, '#33213f', { at: [0.53, 0.77, s * 0.1], glow: 0.9 }, 7); b.tube(0.035, 0.005, 0.09, '#fffaf2', { at: [0.44, 0.82, s * 0.06] }, 5); }
      b.tube(0.15, 0.12, 0.26, '#c3cbe0', { at: [-0.06, 0.5, 0], kind: K.metal }, 10); b.ball(0.16, '#d3daec', { at: [-0.05, 0.86, 0], kind: K.metal }, 12); b.box(0.05, 0.045, 0.2, '#4a3a6b', { at: [0.1, 0.87, 0] }); b.ball(0.07, cloth, { at: [-0.1, 1.05, 0], size: [1.5, 1, 0.7] }, 8); b.tube(0.03, 0.012, 0.95, '#ffe58a', { at: [-0.1, 0.62, 0.2], turn: [0, 0, -PI / 2] }, 7);
    }
    else if (world === 'spuk') { b.ball(r, '#f1edff', { at: [0, 0.52, 0], size: [1, 1.15, 1], glow: 0.35 }, 16); b.tube(r * 1.08, r * 0.98, 0.36, '#e4dcff', { at: [0, 0.16, 0], glow: 0.35 }, 14); for (let j = 0; j < 7; j++) b.ball(0.11, '#e4dcff', { at: [cos(j * 0.9) * r * 0.86, 0.15, sin(j * 0.9) * r * 0.86], glow: 0.35 }, 7); eyes(b, 0.12, 0.6, r * 0.94, 0.055, '#4a3b6b'); b.ball(0.05, '#4a3b6b', { at: [0, 0.44, r * 0.98], size: [0.9, 1.2, 0.5] }, 8); cheeks(b, 0.22, 0.48, r * 0.86, '#d3a8ff', 0.045); }
    else if (world === 'sterne') { b.ball(r, '#c3cbed', { at: [0, 0.3, 0], size: [1.25, 0.34, 1.25], kind: K.metal }, 18); b.ball(r * 0.62, '#a8f4ff', { at: [0, 0.42, 0], kind: K.shiny }, 14); for (let j = 0; j < 6; j++) b.ball(0.05, '#ffcf5c', { at: [cos(j * 1.047) * r * 1.12, 0.27, sin(j * 1.047) * r * 1.12], glow: 1 }, 7); b.ball(0.12, '#8ef0b0', { at: [0, 0.46, 0.05] }, 9); eyes(b, 0.05, 0.48, 0.2, 0.024); }
    else { for (let j = 0; j < 7; j++) b.ball(0.13 - j * 0.004, '#f4c98f', { at: [-0.34 + j * 0.12, 0.09, 0], size: [1, 0.7, 1.1] }, 8); b.ball(0.13, '#ffd9a5', { at: [0.42, 0.22, 0] }, 10); for (const s of [-1, 1]) { b.tube(0.02, 0.018, 0.22, '#f4c98f', { at: [0.46, 0.28, s * 0.06], turn: [s * 0.25, 0, -0.2] }, 6); b.ball(0.05, '#ffffff', { at: [0.51, 0.52, s * 0.12] }, 8); b.ball(0.028, '#33213f', { at: [0.55, 0.52, s * 0.12 + 0.015], glow: 0.9 }, 7); } b.ball(0.035, '#ff9d8a', { at: [0.47, 0.18, 0.11] }, 7); const shell = theme.bits[i % 4 === 2 ? 3 : i % 2]; b.tube(0.3, 0.3, 0.26, (x, _y, z) => (sin(Math.atan2(z, x) + Math.hypot(x, z) * 26) > 0 ? shell : mix(shell, '#5a3f6a', 0.3)), { at: [-0.05, 0.38, -0.13], turn: [PI / 2, 0, 0] }, 20); b.ball(0.29, shell, { at: [-0.05, 0.38, 0], size: [1, 1, 0.55] }, 14); }
  });
  let root: THREE.Object3D = m;
  if (world === 'frost') { const ball = mesh((b) => { b.ball(r, (x, y, z) => (sin(x * 6 + y * 4) * sin(z * 6 + y * 5) > 0.45 ? '#cfe2f7' : '#ffffff'), {}, 18); b.ball(0.05, '#7d5a52', { at: [r * 0.7, r * 0.6, 0.2], size: [3, 0.6, 0.6] }, 6); eyes(b, 0.13, 0.12, r * 0.94, 0.05); }); const g = new THREE.Group(); g.add(ball); ball.position.y = r; spin = ball; root = g; }
  let last = t.a[0], lastY = t.a[1];
  return { root, update(s, dt) {
    const q = sway(s, t.period, t.phase), x = t.a[0] + dx * q, y = t.a[1] + dy * q, v = sin(2 * PI * (s / t.period + (t.phase ?? 0)));
    root.position.set(x, course.floorAt(x, y) + (world === 'spuk' || world === 'sterne' ? 0.08 + 0.05 * sin(s * 3 + i) : 0), -y);
    if (spin) { const d = Math.hypot(x - last, y - lastY); spin.rotateOnWorldAxis(new THREE.Vector3(-(y - lastY), 0, -(x - last)).normalize(), d < 1 ? d / r : 0); }
    else if (world === 'wiese' || world === 'spiel' || world === 'schloss' || world === 'rummel') { const want = (v * dx > 0 ? 0 : PI) * (abs(dx) > abs(dy) ? 1 : 0); root.rotation.y += (want - root.rotation.y) * min(1, dt * 7); if (world === 'wiese') root.scale.set(1 + 0.06 * sin(s * 7), 1, 1); else { root.rotation.z = (world === 'spiel' ? 0.05 : 0.09) * sin(s * (world === 'spiel' ? 20 : 11)) * abs(v); if (world === 'schloss') root.position.y += 0.07 * abs(sin(s * 11)) * abs(v); } }
    else if (world === 'lagune') { root.rotation.z = 0.09 * sin(s * 18) * abs(v); root.position.y += abs(sin(s * 18)) * 0.04 * abs(v); }
    else root.rotation.z = -v * 0.14 * (dx / len);
    last = x; lastY = y;
  } };
}

function press(t: Extract<Thing, { kind: 'press' }>, k: Kit, mesh: Mesher, at: (o: THREE.Object3D, x: number, y: number) => THREE.Object3D, group: (...o: THREE.Object3D[]) => THREE.Group): Model {
  const { world, theme } = k, [w, d] = t.size;
  if (world === 'sterne') {
    const posts = mesh((b) => { for (const s of [-1, 1]) { b.pad(0.26, 1.1, 0.34, 0.06, '#e8ecff', { at: [s * (w / 2 + 0.06), 0.4, 0], kind: K.metal }); b.ball(0.12, '#ff6f91', { at: [s * (w / 2 + 0.06), 1, 0], glow: 0.8 }, 9); } }), beams = mesh((b) => { for (let j = 0; j < 4; j++) b.box(w, 0.055, 0.055, '#ff5f8a', { at: [0, 0.14 + j * 0.2, 0], kind: K.laser, glow: 1 }); });
    beams.userData.noShadow = true;
    return { root: at(group(posts, beams), ...t.at), update(s) { const u = rise(s, t.period, t.phase, t.up, 0.14), soon = rise(s + 0.35, t.period, t.phase, t.up, 0.14); beams.visible = u > 0.4 || (soon > 0.5 && sin(s * 60) > 0.3); beams.scale.y = u > 0.4 ? 1 : 0.4; } };
  }
  if (world === 'frost') {
    const spikes = mesh((b) => { const n = Math.round(w / 0.42); for (let j = 0; j < n; j++) { const x = -w / 2 + (j + 0.5) * (w / n), h = 1.1 + (j % 2) * 0.25; b.tube(0.2, 0.01, h, (_x, y) => (y < 0 ? '#e9fbff' : '#a9e0f7'), { at: [x, h - (j % 2) * 0.1, 0], turn: [PI, 0, 0], kind: K.shiny }, 7); } b.pad(w, 0.2, d * 0.6, 0.06, '#ffffff', { at: [0, 1.2, 0] }); }), mark = mesh((b) => { for (let j = 0; j < 5; j++) b.box(w / 5 - 0.12, 0.012, d * 0.7, '#7fb6e6', { at: [(j - 2) * (w / 5), 0.012, 0] }); });
    mark.userData.noShadow = true;
    return { root: at(group(spikes, mark), ...t.at), update(s) { const u = rise(s, t.period, t.phase, t.up, 0.14), soon = rise(s + 0.45, t.period, t.phase, t.up, 0.14); spikes.position.y = (1 - u) * 2.3 + (u < 0.05 && soon > 0.3 ? 0.05 * sin(s * 70) : 0); } };
  }
  const head = mesh((b) => { b.pad(w - 0.1, 0.55, d - 0.06, 0.1, '#ff8fb0', { at: [0, 0.32, 0], kind: K.shiny }); b.pad(w - 0.02, 0.12, d + 0.02, 0.04, '#eef1fb', { at: [0, 0.06, 0], kind: K.metal }); b.tube(0.16, 0.16, 1.5, '#eef1fb', { at: [0, 0.55, 0], kind: K.metal }, 12); eyes(b, 0.17, 0.38, d / 2 - 0.02, 0.055); cheeks(b, 0.33, 0.28, d / 2 - 0.02, '#ff5f8a', 0.05); }), mark = mesh((b) => { b.cookie(star(5, 0.36, 0.17), 0.012, mix(theme.felt, '#c2557f', 0.5), { at: [0, 0.014, 0], turn: [-PI / 2, 0, 0] }, 0); });
  mark.userData.noShadow = true;
  return { root: at(group(head, mark), ...t.at), update(s) { const u = rise(s, t.period, t.phase, t.up, 0.14), soon = rise(s + 0.45, t.period, t.phase, t.up, 0.14); head.position.y = (1 - u) * 2.1 - (soon > 0.3 && u < 0.05 ? -0.12 : 0); head.scale.y = 1 - 0.12 * sin(u * PI); } };
}

/** Loops are open ribbons, pipes are glass straws with coloured rings. */
function rail(r: Rail, { stage, theme, course }: Kit): Model {
  const b = new Brush(), at = (i: number): V3 => [r.pts[i * 3], r.pts[i * 3 + 2], -r.pts[i * 3 + 1]];
  if (r.kind === 'loop') {
    const t = r.thing as Extract<Thing, { kind: 'loop' }>, [cx, cy] = [t.at[0], t.at[1]], side: V3 = [r.dir[1], 0, r.dir[0]], n = 44, w = 0.42;
    const first = Math.floor(r.n * 0.12), last = r.n - first, mid = at(Math.floor(r.n / 2)), base = at(first)[1], centre = (base + mid[1]) / 2;
    let prev: { l: V3; r: V3; n: V3 } | null = null;
    for (let i = 0; i <= n; i++) {
      const p = at(Math.round(first + ((last - first) * i) / n)), f = (p[0] - cx) * r.dir[0] + (-p[2] - cy) * r.dir[1], up = p[1] - centre, l = Math.hypot(f, up) || 1, nn: V3 = [(-f / l) * r.dir[0], -up / l, (f / l) * r.dir[1]];
      const o = p.map((v, q) => v - nn[q] * BALL) as V3, L = o.map((v, q) => v - side[q] * w) as V3, R = o.map((v, q) => v + side[q] * w) as V3;
      if (prev) {
        const c = i % 4 < 2 ? theme.curb[0] : theme.curb[1], out = nn.map((v) => -v) as V3, d = 0.07, sh = (v: V3, m: V3) => v.map((x, q) => x - m[q] * d) as V3;
        b.quad(prev.l, prev.r, R, L, theme.felt, [prev.n, prev.n, nn, nn]); b.quad(sh(prev.r, prev.n), sh(prev.l, prev.n), sh(L, nn), sh(R, nn), c, out);
        for (const [a, z, s] of [[prev.l, L, -1], [prev.r, R, 1]] as const) { const pn = prev.n, lip = (v: V3, m: V3, k: number, e: number) => v.map((x, q) => x + m[q] * k + side[q] * s * e) as V3; const A = lip(a, pn, 0.09, 0), B = lip(z, nn, 0.09, 0), C = lip(z, nn, 0.09, 0.09), D = lip(a, pn, 0.09, 0.09), E = lip(a, pn, -d, 0.09), F = lip(z, nn, -d, 0.09), sn = side.map((v) => v * s) as V3, isn = sn.map((v) => -v) as V3; const q4 = (p1: V3, p2: V3, p3: V3, p4: V3, nor: V3) => { b.quad(p1, p2, p3, p4, c, nor); b.quad(p4, p3, p2, p1, c, nor); }; q4(A, B, C, D, nn); q4(D, C, F, E, sn); q4(a, z, B, A, isn); }
      }
      prev = { l: L, r: R, n: nn };
    }
    const m = new THREE.Mesh(b.geometry(), stage.toy);
    return { root: m };
  }
  if (r.kind === 'pipe' && theme.coaster) {
    // An open track on stilts instead of a glass straw.
    const m = Math.round(r.len / 0.3), pts = Array.from({ length: m + 1 }, (_, i) => { const j = Math.round((r.n * i) / m), a = at(max(0, j - 2)), c = at(min(r.n, j + 2)), l = Math.hypot(c[0] - a[0], c[2] - a[2]) || 1; return { p: at(j), side: [-(c[2] - a[2]) / l, (c[0] - a[0]) / l], turn: Math.atan2(-(c[2] - a[2]), c[0] - a[0]) }; });
    for (const s of [-1, 1]) b.hose(pts.map(({ p, side }): V3 => [p[0] + side[0] * s * 0.2, p[1] - 0.15, p[2] + side[1] * s * 0.2]), 0.045, '#ff6f8f', { kind: K.shiny }, m * 2);
    pts.forEach(({ p, turn }, i) => {
      b.box(0.09, 0.05, 0.46, i % 2 ? '#fff0c4' : '#4f66c8', { at: [p[0], p[1] - 0.22, p[2]], turn: [0, turn, 0] });
      const floor = course.staticTop(p[0], -p[2]), low = floor === -Infinity ? course.ground - 0.3 : floor;
      if (i % 5 === 2 && p[1] - low > 0.5) { b.tube(0.05, 0.05, p[1] - 0.24 - low, '#fff0c4', { at: [p[0], low, p[2]] }, 8); b.ball(0.07, '#ffe27a', { at: [p[0], p[1] - 0.3, p[2]], glow: 1 }, 7); }
    });
    return { root: new THREE.Mesh(b.geometry(), stage.toy) };
  }
  const n = Math.max(10, Math.round(r.len / 0.16)), R = 0.31, seg = 10, ring: V3[][] = [], nor: V3[][] = [];
  const hue = theme.bits[Math.abs(Math.round(r.entry[0] * 3)) % theme.bits.length];
  for (let i = 0; i <= n; i++) {
    const j = Math.round((r.n * i) / n), a = at(max(0, j - 2)), c = at(min(r.n, j + 2)), t = new THREE.Vector3(c[0] - a[0], c[1] - a[1], c[2] - a[2]).normalize(), s = new THREE.Vector3().crossVectors(t, abs(t.y) > 0.95 ? new THREE.Vector3(1, 0, 0) : new THREE.Vector3(0, 1, 0)).normalize(), u = new THREE.Vector3().crossVectors(s, t), p = at(j);
    ring.push([]); nor.push([]);
    for (let q = 0; q < seg; q++) { const g = (q / seg) * 2 * PI, v = s.clone().multiplyScalar(cos(g)).addScaledVector(u, sin(g)); nor[i].push([v.x, v.y, v.z]); ring[i].push([p[0] + v.x * R, p[1] + v.y * R, p[2] + v.z * R]); }
  }
  for (let i = 0; i < n; i++) for (let q = 0; q < seg; q++) { const z = (q + 1) % seg, band = i % 6 === 0 || i === n - 1; const g = band ? 1.12 : 1, fat = (v: V3, m: V3) => v.map((x, e) => x + m[e] * R * (g - 1)) as V3; b.quad(fat(ring[i][q], nor[i][q]), fat(ring[i][z], nor[i][z]), fat(ring[i + 1][z], nor[i + 1][z]), fat(ring[i + 1][q], nor[i + 1][q]), band ? '#ffffff' : i % 12 < 6 ? hue : mix(hue, '#ffffff', 0.35), [nor[i][q], nor[i][z], nor[i + 1][z], nor[i + 1][q]], band ? K.shiny : K.glass); }
  const e = at(0); b.torus(0.4, 0.1, hue, { at: [e[0], e[1] - BALL + 0.05, e[2]], turn: [PI / 2, 0, 0], kind: K.shiny }, 20);
  const m = new THREE.Mesh(b.geometry(), stage.toy);
  return { root: m };
}
