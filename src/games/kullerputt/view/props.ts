import type { WorldId } from '../sim/course';
import { Brush, star, type V3 } from './brush';
import { K } from './gl';

const { PI, sin, cos } = Math;
export interface PropDef { paint(b: Brush): void; /** How often, relative to the others. */ n: number; /** Room it needs, and how tall it is. */ r: number; tall: number; size?: [number, number]; tint?: string[] }

const eyes = (b: Brush, x: number, y: number, z: number, r = 0.03, c = '#33213f') => { for (const s of [-1, 1]) b.ball(r, c, { at: [x * s, y, z], size: [0.85, 1.3, 0.5], glow: 0.9 }, 8); };
const cheeks = (b: Brush, x: number, y: number, z: number, c = '#ff9d9d', r = 0.03) => { for (const s of [-1, 1]) b.ball(r, c, { at: [x * s, y, z], size: [1.1, 0.7, 0.4] }, 8); };
const blob = (b: Brush, list: [number, number, number, number][], c: (y: number) => string, sway = 0.25) => { for (const [x, y, z, r] of list) b.ball(r, (_a, h) => c(h), { at: [x, y, z], sway }, 12); };

const tree = (leaf: string, light: string, bark = '#8a5f4a', fruit?: string): PropDef => ({ n: 2.2, r: 0.75, tall: 2, size: [0.85, 1.25], paint(b) {
  b.tube(0.15, 0.1, 0.8, bark, {}, 9);
  blob(b, [[0, 1.2, 0, 0.62], [-0.42, 1.0, 0.1, 0.4], [0.42, 1.02, 0.06, 0.42], [0.08, 1.62, -0.04, 0.42], [0.05, 0.98, 0.34, 0.36]], (h) => (h > 0.42 ? light : leaf));
  if (fruit) for (const [x, y, z] of [[0.3, 1.24, 0.52], [-0.36, 1.12, 0.46], [0.04, 1.5, 0.42], [-0.02, 0.92, 0.66]] as V3[]) b.ball(0.075, fruit, { at: [x, y, z], sway: 0.25 }, 8);
} });
const pine = (leaf: string, light: string, snow?: string): PropDef => ({ n: 3, r: 0.6, tall: 2, size: [0.75, 1.3], paint(b) {
  b.tube(0.11, 0.09, 0.35, '#7d5a52', {}, 8);
  [[0.62, 0.3, 0.75], [0.5, 0.75, 0.7], [0.36, 1.2, 0.72]].forEach(([r, y, h], i) => { b.tube(r, 0.02, h, i % 2 ? light : leaf, { at: [0, y, 0], sway: 0.1 * i }, 11); if (snow) b.tube(r * 0.74, 0.015, h * 0.76, snow, { at: [0, y + h * 0.27, 0], sway: 0.1 * i }, 11); });
} });
const rock = (c: string, top: string): PropDef => ({ n: 1.6, r: 0.4, tall: 0.4, size: [0.6, 1.3], paint(b) { b.ball(0.32, (_x, y) => (y > 0.55 ? top : c), { at: [0, 0.1, 0], size: [1.2, 0.8, 1] }, 7); b.ball(0.2, (_x, y) => (y > 0.5 ? top : c), { at: [0.3, 0.06, 0.12], size: [1.1, 0.8, 1] }, 6); } });
const tuft = (c: string, light: string): PropDef => ({ n: 7, r: 0.15, tall: 0.2, size: [0.7, 1.2], paint(b) { for (let i = 0; i < 5; i++) b.tube(0.035, 0.004, 0.17 + (i % 2) * 0.07, i % 2 ? light : c, { at: [(i - 2) * 0.05, 0, (i % 3) * 0.04], turn: [0, 0, (2 - i) * 0.2], sway: 0.35 }, 5); } });
const flower = (centre: string): PropDef => ({ n: 7, r: 0.16, tall: 0.3, size: [0.8, 1.25], paint(b) {
  b.tube(0.016, 0.014, 0.2, '#5a9e4a', { sway: 0.3 }, 5);
  for (let i = 0; i < 5; i++) b.ball(0.055, '#ffffff', { at: [cos(i * 1.257) * 0.07, 0.24, sin(i * 1.257) * 0.07], size: [1, 0.5, 1], sway: 0.4 }, 7);
  b.ball(0.045, centre, { at: [0, 0.26, 0], size: [1, 0.7, 1], sway: 0.4 }, 7);
} });
const lamp = (post: string, light: string): PropDef => ({ n: 0.9, r: 0.4, tall: 1.5, paint(b) { b.tube(0.1, 0.05, 1.05, post, {}, 8); b.tube(0.16, 0.16, 0.05, post, { at: [0, 1.02, 0] }, 8); b.ball(0.15, light, { at: [0, 1.2, 0], size: [1, 1.15, 1], glow: 1 }, 10); b.tube(0.19, 0.03, 0.14, post, { at: [0, 1.34, 0] }, 8); } });

export const PROPS: Record<WorldId, PropDef[]> = {
  wiese: [
    tree('#5cae50', '#86cf62'), tree('#5cae50', '#86cf62', '#8a5f4a', '#ff6b5e'), tree('#f39bb8', '#ffc3d2'), rock('#a8a3b5', '#c9c6d2'), tuft('#5fae4c', '#7cc85c'),
    { ...flower('#ffb52e'), tint: ['#ff8fb3', '#ffffff', '#ffd95e', '#b9a2ff'] },
    { n: 1.6, r: 0.45, tall: 0.5, paint(b) { blob(b, [[0, 0.22, 0, 0.32], [0.3, 0.16, 0.05, 0.24], [-0.27, 0.15, 0.06, 0.22]], (h) => (h > 0.4 ? '#7fca5c' : '#569f4b')); for (const [x, y, z] of [[0.05, 0.42, 0.25], [-0.25, 0.28, 0.24], [0.34, 0.28, 0.24]] as V3[]) b.ball(0.045, '#ff7f9f', { at: [x, y, z], sway: 0.25 }, 7); } },
    { n: 1, r: 0.3, tall: 0.45, paint(b) { b.tube(0.09, 0.07, 0.25, '#fff1dc', {}, 9); b.ball(0.22, (x, y, z) => (sin(x * 9 + 1) * sin(z * 9) > 0.45 && y > 0.1 ? '#fff6ea' : '#ea5b56'), { at: [0, 0.27, 0], size: [1, 0.72, 1] }, 12); eyes(b, 0.035, 0.14, 0.085, 0.018); } },
    { n: 0.5, r: 0.7, tall: 0.6, paint(b) { for (let i = 0; i < 3; i++) { b.box(0.07, 0.5, 0.07, '#f6e7cb', { at: [(i - 1) * 0.5, 0.25, 0] }); b.tube(0.05, 0.001, 0.08, '#f6e7cb', { at: [(i - 1) * 0.5, 0.5, 0] }, 4); } b.box(1.3, 0.07, 0.04, '#e9d4b0', { at: [0, 0.22, 0.03] }); b.box(1.3, 0.07, 0.04, '#e9d4b0', { at: [0, 0.4, 0.03] }); } },
  ],
  zucker: [
    { n: 2, r: 0.5, tall: 1.7, size: [0.8, 1.2], tint: ['#ffffff'], paint(b) { b.tube(0.045, 0.045, 1.1, '#ffffff', {}, 8); b.tube(0.4, 0.4, 0.13, (x, _y, z) => (sin(Math.atan2(z, x) * 1 + Math.hypot(x, z) * 17) > 0 ? '#ff6f97' : '#fff4f0'), { at: [0, 1.3, -0.065], turn: [PI / 2, 0, 0] }, 22); } },
    { n: 2, r: 0.5, tall: 1.7, size: [0.8, 1.2], paint(b) { b.tube(0.045, 0.045, 1.1, '#ffffff', {}, 8); b.tube(0.4, 0.4, 0.13, (x, _y, z) => (sin(Math.atan2(z, x) * 2 + Math.hypot(x, z) * 15) > 0 ? '#6fd0c0' : '#fffbe8'), { at: [0, 1.3, -0.065], turn: [PI / 2, 0, 0] }, 22); } },
    { n: 1.8, r: 0.5, tall: 1.2, paint(b) { const p: V3[] = [[0, 0, 0], [0, 0.45, 0], [0, 0.85, 0], [0.1, 1.08, 0], [0.28, 1.12, 0], [0.4, 0.95, 0]]; for (let i = 0; i < 5; i++) b.hose([p[i], p[i].map((v, k) => (v + p[i + 1][k]) / 2) as V3, p[i + 1]], 0.075, i % 2 ? '#ffffff' : '#f0506a', {}, 4); } },
    { n: 1.7, r: 0.5, tall: 0.9, tint: ['#ffffff'], paint(b) { b.tube(0.24, 0.34, 0.36, (x, _y, z) => (sin(Math.atan2(z, x) * 11) > 0 ? '#ffb35c' : '#f2924a'), {}, 22); b.ball(0.38, '#ff9fc0', { at: [0, 0.42, 0], size: [1, 0.55, 1] }); b.ball(0.27, '#ffb9d2', { at: [0, 0.6, 0], size: [1, 0.65, 1] }); b.ball(0.09, '#e53f55', { at: [0, 0.82, 0] }, 8); eyes(b, 0.09, 0.22, 0.295, 0.028); cheeks(b, 0.16, 0.16, 0.275, '#ff8f8f'); } },
    { n: 3.4, r: 0.2, tall: 0.22, tint: ['#ff7fa5', '#7fd8c4', '#ffd45e', '#a98bff', '#ff9d5c'], paint(b) { b.ball(0.16, (_x, y) => (y < -0.1 ? '#e8d8e0' : '#ffffff'), { at: [0, 0.09, 0], size: [1.1, 0.8, 1.1] }, 10); } },
    { n: 5, r: 0.12, tall: 0.1, tint: ['#ff7fa5', '#7fd8c4', '#ffffff', '#a98bff'], paint(b) { b.ball(0.045, '#ffffff', { at: [0, 0.03, 0], size: [2, 0.8, 0.8], turn: [0, 0.6, 0] }, 6); } },
    { n: 1.2, r: 0.42, tall: 0.5, tint: ['#ffc3d8', '#c9f0dc', '#ffe3a0', '#d8c4ff'], paint(b) { b.ball(0.3, '#ffffff', { at: [0, 0.13, 0], size: [1, 0.5, 1] }); b.tube(0.27, 0.27, 0.09, '#fff8ee', { at: [0, 0.17, 0] }, 16); b.ball(0.3, '#ffffff', { at: [0, 0.3, 0], size: [1, 0.55, 1] }); } },
    { n: 0.7, r: 0.55, tall: 0.9, paint(b) { b.cookie([[-0.35, 0], [0.35, 0], [0.35, 0.5], [0, 0.82], [-0.35, 0.5]], 0.5, '#c98350'); b.box(0.2, 0.32, 0.06, '#8a5140', { at: [0, 0.16, 0.28] }); for (const s of [-1, 1]) for (let i = 0; i < 5; i++) b.ball(0.055, '#ffffff', { at: [s * (0.42 - i * 0.1), 0.48 + i * 0.09, 0.27] }, 7); b.ball(0.05, '#7fd8c4', { at: [0, 0.5, 0.29] }, 8); } },
  ],
  lagune: [
    { n: 2.6, r: 0.6, tall: 2.1, size: [0.8, 1.2], paint(b) { b.hose([[0, 0, 0], [0.08, 0.5, 0], [0.22, 1, 0], [0.28, 1.45, 0]], 0.09, (_x, y) => (sin(y * 26) > 0.2 ? '#a9764f' : '#c08a5c'), {}, 9); for (let i = 0; i < 7; i++) { const a = i * 0.9; b.ball(0.45, i % 2 ? '#5fbf5e' : '#7fd468', { at: [0.28 + cos(a) * 0.36, 1.44 + (i % 2) * 0.05, sin(a) * 0.36], size: [1, 0.12, 0.32], turn: [0, -a, -0.35], sway: 0.6 }, 9); } for (const a of [0.4, 2.3, 4.2]) b.ball(0.085, '#8a5a44', { at: [0.28 + cos(a) * 0.12, 1.36, sin(a) * 0.12], sway: 0.3 }, 8); } },
    rock('#a3a6b8', '#c6c9d4'), { ...tuft('#6fb85c', '#97d26a'), n: 4 },
    { n: 1.6, r: 0.22, tall: 0.15, tint: ['#ffb3a3', '#ffd9a8', '#ffc3dc'], paint(b) { b.ball(0.15, (x, _y, z) => (sin(Math.atan2(z, x) * 12) > 0 ? '#ffffff' : '#ead3d3'), { at: [0, 0.05, 0], size: [1.1, 0.45, 1] }, 14); } },
    { n: 1.6, r: 0.22, tall: 0.1, tint: ['#ff9b5c', '#ff7f8f', '#ffc94f'], paint(b) { b.cookie(star(5, 0.17, 0.08), 0.04, '#ffffff', { at: [0, 0.04, 0], turn: [-PI / 2, 0, 0] }, 0.025); } },
    { n: 0.7, r: 0.6, tall: 1.4, paint(b) { b.tube(0.025, 0.025, 1.15, '#fff3e0', { turn: [0, 0, 0.12] }, 6); b.tube(0.66, 0.03, 0.32, (x, _y, z) => (Math.floor(((Math.atan2(z, x) + PI) / PI) * 4) % 2 ? '#ff7f6b' : '#fff8ec'), { at: [-0.12, 1, 0], turn: [0, 0, 0.12] }, 16); b.box(0.4, 0.03, 0.8, '#5fc4cf', { at: [0.35, 0.02, 0.2] }); } },
    { n: 0.5, r: 0.45, tall: 0.5, paint(b) { b.box(0.52, 0.3, 0.36, '#b0764b', { at: [0, 0.15, 0] }); b.tube(0.18, 0.18, 0.52, '#c4875a', { at: [-0.26, 0.3, 0], turn: [0, 0, -PI / 2] }, 12); b.box(0.09, 0.14, 0.05, '#ffd34f', { at: [0, 0.26, 0.2], kind: K.shiny }); for (const x of [-0.2, 0.2]) b.box(0.05, 0.32, 0.38, '#7c5140', { at: [x, 0.16, 0] }); } },
  ],
  spuk: [
    { n: 2.4, r: 0.6, tall: 1.9, size: [0.8, 1.25], paint(b) { const c = '#4c3a5e'; b.hose([[0, 0, 0], [0.05, 0.5, 0], [-0.06, 0.95, 0.02], [0.08, 1.4, 0]], 0.1, c, {}, 8); b.hose([[-0.02, 0.75, 0], [-0.28, 1, 0.05], [-0.34, 1.3, 0]], 0.05, c, {}, 6); b.hose([[0.02, 0.95, 0], [0.3, 1.15, 0.03], [0.5, 1.4, 0]], 0.05, c, {}, 6); b.hose([[0.06, 1.35, 0], [-0.1, 1.6, 0], [-0.12, 1.8, 0]], 0.035, c, {}, 5); eyes(b, 0.05, 0.62, 0.1, 0.026, '#ffcf6b'); b.ball(0.035, '#2a1f3a', { at: [0, 0.5, 0.1], size: [1.4, 1, 0.5] }, 8); } },
    { n: 1.9, r: 0.4, tall: 0.5, size: [0.7, 1.2], paint(b) { for (let i = 0; i < 6; i++) { const a = (i / 6) * PI * 2; b.ball(0.18, i % 2 ? '#ff9440' : '#f27f2e', { at: [cos(a) * 0.13, 0.19, sin(a) * 0.13], size: [0.9, 1.05, 0.9] }, 9); } b.tube(0.04, 0.03, 0.15, '#6c8f45', { at: [0, 0.34, 0], turn: [0, 0, -0.3] }, 6); eyes(b, 0.08, 0.23, 0.29, 0.035, '#ffe27a'); b.box(0.16, 0.03, 0.03, '#ffe27a', { at: [0, 0.13, 0.3], glow: 1 }); } },
    { n: 1.7, r: 0.4, tall: 0.6, size: [0.8, 1.15], paint(b) { b.pad(0.42, 0.62, 0.14, 0.06, '#8f94b8', { at: [0, 0.28, 0] }); b.box(0.2, 0.035, 0.02, '#666a92', { at: [0, 0.4, 0.075] }); b.box(0.035, 0.18, 0.02, '#666a92', { at: [0, 0.38, 0.075] }); b.ball(0.2, '#5f7a6f', { at: [0.05, 0, 0.12], size: [1.4, 0.3, 0.6] }, 8); } },
    { ...lamp('#3f3158', '#ffc46b'), n: 1.3 }, tuft('#5b8f80', '#7fb58f'),
    { n: 1.6, r: 0.25, tall: 0.4, tint: ['#8ef0b0', '#b59bff', '#7fd8ff'], paint(b) { b.tube(0.05, 0.04, 0.2, '#e8e0f5', {}, 7); b.ball(0.15, '#ffffff', { at: [0, 0.22, 0], size: [1, 0.6, 1], glow: 0.75 }, 10); b.tube(0.03, 0.025, 0.12, '#e8e0f5', { at: [0.14, 0, 0.06] }, 6); b.ball(0.08, '#ffffff', { at: [0.14, 0.14, 0.06], size: [1, 0.6, 1], glow: 0.75 }, 8); } },
    { n: 0.7, r: 0.3, tall: 0.3, paint(b) { b.ball(0.13, '#f0ead8', { at: [0, 0.12, 0] }, 10); b.box(0.13, 0.08, 0.12, '#e2d9c2', { at: [0, 0.03, 0.03] }); eyes(b, 0.05, 0.13, 0.11, 0.034, '#3a2f52'); } },
  ],
  frost: [
    pine('#4f9a8a', '#6cb89a', '#ffffff'), pine('#5a8fb5', '#7fb0d0', '#ffffff'), { ...rock('#9fb6dc', '#ffffff'), n: 1.4 },
    { n: 1.6, r: 0.35, tall: 0.9, size: [0.6, 1.2], tint: ['#a8e4ff', '#c7d3ff', '#b5f2ec'], paint(b) { b.tube(0.14, 0.005, 0.8, '#ffffff', { turn: [0, 0, 0.08], kind: K.shiny }, 6); b.tube(0.1, 0.004, 0.5, '#dfe9ff', { at: [0.14, 0, 0.05], turn: [0, 0, -0.35], kind: K.shiny }, 6); b.tube(0.08, 0.004, 0.42, '#eef4ff', { at: [-0.13, 0, 0.06], turn: [0.1, 0, 0.4], kind: K.shiny }, 6); } },
    { n: 0.8, r: 0.4, tall: 1, paint(b) { b.ball(0.3, '#ffffff', { at: [0, 0.24, 0] }); b.ball(0.22, '#ffffff', { at: [0, 0.62, 0] }); b.tube(0.035, 0.004, 0.18, '#ff9440', { at: [0, 0.61, 0.2], turn: [PI / 2, 0, 0] }, 7); eyes(b, 0.08, 0.68, 0.19, 0.026); b.torus(0.2, 0.05, '#ff6f91', { at: [0, 0.46, 0], turn: [PI / 2, 0, 0] }, 16); b.box(0.08, 0.2, 0.05, '#ff6f91', { at: [0.12, 0.34, 0.24] }); b.tube(0.17, 0.15, 0.17, '#4b5a96', { at: [0, 0.8, 0] }, 12); b.tube(0.24, 0.24, 0.03, '#4b5a96', { at: [0, 0.79, 0] }, 14); } },
    { n: 5, r: 0.25, tall: 0.12, tint: ['#ffffff'], paint(b) { b.ball(0.24, '#ffffff', { size: [1.3, 0.35, 0.9] }, 9); } },
    { n: 0.6, r: 0.75, tall: 0.6, paint(b) { b.ball(0.55, (x, y) => (sin(y * 14) > 0.75 || (sin(x * 9 + (Math.floor(y * 4.45) % 2) * 1.6) > 0.93) ? '#b4cdf0' : '#f2f8ff'), { size: [1, 0.95, 1] }, 18); b.ball(0.24, '#f2f8ff', { at: [0, 0.05, 0.5], size: [1, 0.95, 1] }, 12); b.ball(0.17, '#4b5a96', { at: [0, 0.05, 0.62], size: [1, 1, 0.8], glow: 0.6 }, 10); } },
  ],
  sterne: [
    { n: 2.2, r: 0.5, tall: 1, size: [0.7, 1.3], tint: ['#7ff0d8', '#ff8fc4', '#8fb4ff', '#ffd76e'], paint(b) { b.tube(0.15, 0.13, 0.55, '#ffffff', { turn: [0, 0, 0.1], kind: K.shiny, glow: 0.35 }, 6); b.tube(0.13, 0.004, 0.25, '#ffffff', { at: [-0.055, 0.55, 0], turn: [0, 0, 0.1], kind: K.shiny, glow: 0.35 }, 6); b.tube(0.1, 0.09, 0.3, '#e4e4ff', { at: [0.2, 0, 0.05], turn: [0, 0, -0.3], kind: K.shiny, glow: 0.35 }, 6); b.tube(0.09, 0.004, 0.16, '#e4e4ff', { at: [0.29, 0.285, 0.05], turn: [0, 0, -0.3], kind: K.shiny, glow: 0.35 }, 6); } },
    { ...rock('#83779f', '#b3a9d2'), n: 2 },
    { n: 3, r: 0.45, tall: 0.1, size: [0.6, 1.3], paint(b) { b.torus(0.3, 0.07, '#b8aed6', { turn: [PI / 2, 0, 0], size: [1, 1, 0.8] }, 18); b.tube(0.27, 0.27, 0.02, '#83779f', {}, 16); } },
    { n: 0.7, r: 0.6, tall: 1.2, paint(b) { b.tube(0.2, 0.12, 0.3, '#8a94c4', {}, 10); b.tube(0.05, 0.05, 0.4, '#c3cbed', { at: [0, 0.25, 0] }, 8); b.lathe([[0.02, 0], [0.25, 0.05], [0.42, 0.17], [0.5, 0.32], [0.46, 0.31], [0.22, 0.1], [0.02, 0.05]], '#eef1ff', { at: [0, 0.6, 0.05], turn: [0.6, 0, 0.3] }, 18); b.ball(0.06, '#ff8f5c', { at: [-0.1, 0.98, 0.28], glow: 0.8 }, 8); } },
    { ...lamp('#5a5f95', '#7fe8ff'), n: 1 },
    { n: 1.8, r: 0.3, tall: 0.6, tint: ['#8ef0b0', '#ff9fd0', '#8fd0ff'], paint(b) { b.hose([[0, 0, 0], [0.03, 0.2, 0], [-0.03, 0.42, 0]], 0.03, '#6fb59f', { sway: 0.4 }, 6); b.ball(0.13, '#ffffff', { at: [-0.03, 0.5, 0], sway: 0.6, glow: 0.4 }, 10); b.ball(0.05, '#5a4a7e', { at: [-0.03, 0.5, 0.115], sway: 0.6, glow: 0.8 }, 8); } },
    { n: 0.45, r: 0.6, tall: 1.6, paint(b) { b.lathe([[0.02, 0.1], [0.24, 0.15], [0.3, 0.6], [0.2, 1.05], [0.02, 1.4]], (_x, y) => (y > 1 ? '#ff7f6b' : '#f4f2ff'), {}, 16); b.ball(0.1, '#6fd8ff', { at: [0, 0.75, 0.24], size: [1, 1, 0.5], kind: K.shiny }, 10); for (let i = 0; i < 3; i++) { const a = i * 2.094 + 0.5; b.box(0.05, 0.4, 0.26, '#ff7f6b', { at: [sin(a) * 0.34, 0.2, cos(a) * 0.34], turn: [0, a, 0] }); } } },
  ],
};

/** The crowd around the cup. They hop when the ball drops in. */
export const CROWD: Record<WorldId, (b: Brush) => void> = {
  wiese(b) { b.ball(0.17, '#f3e7e2', { at: [0, 0.16, 0], size: [1, 1.05, 0.9] }); b.ball(0.14, '#fff6f0', { at: [0, 0.36, 0.02] }); for (const s of [-1, 1]) { b.ball(0.04, '#f3e7e2', { at: [0.06 * s, 0.56, 0], size: [0.9, 2.6, 0.6], turn: [0, 0, -s * 0.15] }, 8); b.ball(0.022, '#ffb0bd', { at: [0.06 * s, 0.56, 0.024], size: [0.9, 3.2, 0.4], turn: [0, 0, -s * 0.15] }, 7); } eyes(b, 0.05, 0.38, 0.145, 0.022); cheeks(b, 0.09, 0.33, 0.125, '#ffb0bd', 0.022); },
  zucker(b) { const c = '#c98350'; b.ball(0.16, c, { at: [0, 0.42, 0], size: [1, 1, 0.45] }); b.ball(0.14, c, { at: [0, 0.2, 0], size: [1, 1.1, 0.45] }); for (const s of [-1, 1]) { b.ball(0.06, c, { at: [0.17 * s, 0.25, 0], size: [1.3, 0.8, 0.8] }, 8); b.ball(0.07, c, { at: [0.08 * s, 0.05, 0], size: [0.9, 1.1, 0.8] }, 8); } eyes(b, 0.055, 0.44, 0.07, 0.022, '#ffffff'); b.box(0.09, 0.018, 0.02, '#ffffff', { at: [0, 0.37, 0.072], glow: 0.6 }); b.ball(0.024, '#ff6f97', { at: [0, 0.25, 0.065] }, 7); b.ball(0.024, '#7fd8c4', { at: [0, 0.17, 0.065] }, 7); },
  lagune(b) { b.ball(0.2, '#7ac48a', { at: [0, 0.14, -0.03], size: [1, 0.75, 1.1] }); b.ball(0.18, (x, y, z) => (sin(x * 8) * sin(z * 8) > 0.2 && y > 0 ? '#b57b50' : '#93613f'), { at: [0, 0.2, -0.05], size: [1.05, 0.8, 1.1] }); b.ball(0.12, '#8fd89b', { at: [0, 0.3, 0.16] }); for (const s of [-1, 1]) b.ball(0.065, '#8fd89b', { at: [0.16 * s, 0.05, 0.1], size: [1.2, 0.6, 1] }, 8); eyes(b, 0.05, 0.33, 0.265, 0.022); cheeks(b, 0.085, 0.28, 0.24, '#ff9d8a', 0.02); },
  spuk(b) { b.ball(0.18, '#efeaff', { at: [0, 0.32, 0], size: [1, 1.15, 1], glow: 0.3 }); b.tube(0.2, 0.175, 0.24, '#e4dcff', { at: [0, 0.08, 0], glow: 0.3 }, 12); for (let i = 0; i < 6; i++) b.ball(0.06, '#e4dcff', { at: [cos(i * 1.047) * 0.15, 0.08, sin(i * 1.047) * 0.15], glow: 0.3 }, 7); eyes(b, 0.06, 0.36, 0.17, 0.028, '#4a3b6b'); b.ball(0.022, '#4a3b6b', { at: [0, 0.28, 0.175] }, 7); cheeks(b, 0.105, 0.3, 0.145, '#d3a8ff', 0.024); },
  frost(b) { b.ball(0.19, (x, y, z) => (z > 0.2 && Math.hypot(x, y) < 0.75 ? '#fffaf0' : '#44538c'), { at: [0, 0.2, 0], size: [1, 1.15, 0.9] }, 16); b.ball(0.135, (x, y, z) => (z > 0.35 && y < 0.55 ? '#fffaf0' : '#44538c'), { at: [0, 0.46, 0] }, 14); b.tube(0.03, 0.003, 0.08, '#ffb03c', { at: [0, 0.44, 0.12], turn: [PI / 2, 0, 0] }, 7); eyes(b, 0.048, 0.49, 0.125, 0.021); for (const s of [-1, 1]) { b.ball(0.07, '#3a4678', { at: [0.18 * s, 0.24, 0], size: [0.35, 1.3, 0.7], turn: [0, 0, s * 0.3] }, 8); b.ball(0.05, '#ffb03c', { at: [0.07 * s, 0.02, 0.09], size: [1, 0.5, 1.4] }, 7); } b.torus(0.13, 0.035, '#ff6f91', { at: [0, 0.36, 0], turn: [PI / 2, 0, 0] }, 14); },
  sterne(b) { b.ball(0.17, '#8ef0b0', { at: [0, 0.18, 0], size: [1, 1.1, 0.95] }); b.ball(0.15, '#a4f7c0', { at: [0, 0.4, 0], size: [1.15, 0.95, 1] }); b.ball(0.085, '#ffffff', { at: [0, 0.42, 0.105], glow: 0.8 }, 10); b.ball(0.045, '#4a3b6b', { at: [0, 0.42, 0.175], glow: 0.9 }, 8); for (const s of [-1, 1]) { b.tube(0.01, 0.01, 0.13, '#6fd295', { at: [0.07 * s, 0.5, 0], turn: [0, 0, -s * 0.3] }, 5); b.ball(0.03, '#ff8fc4', { at: [0.11 * s, 0.64, 0], glow: 0.7 }, 7); } },
};
