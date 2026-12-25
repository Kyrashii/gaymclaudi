import * as THREE from 'three';
import { paintBall, SKIN_IDS, type SkinId } from './balls';
import { Brush, star, type V3 } from './brush';
import { K, type Stage } from './gl';

const { PI, sin, cos } = Math;
/** A cup with two handles on a foot. */
function cup(b: Brush, c: string, dark: string, foot: string) {
  b.lathe([[0.05, -0.2], [0.17, -0.12], [0.27, 0.05], [0.3, 0.38], [0.25, 0.38], [0.2, 0.2], [0.001, 0.14]], c, { kind: K.shiny }, 22); b.torus(0.29, 0.03, dark, { at: [0, 0.38, 0], turn: [PI / 2, 0, 0] }, 20);
  for (const s of [-1, 1]) b.torus(0.12, 0.035, dark, { at: [s * 0.33, 0.17, 0], size: [0.85, 1.15, 1] }, 14);
  b.tube(0.05, 0.07, 0.12, dark, { at: [0, -0.3, 0] }, 10); b.pad(0.42, 0.14, 0.3, 0.04, foot, { at: [0, -0.38, 0] });
}
const DRAW = {
  stern(b: Brush) { b.cookie(star(5, 0.42, 0.21), 0.16, '#ffcf4a', { kind: K.shiny }, 0.05); },
  leer(b: Brush) { b.cookie(star(5, 0.42, 0.21), 0.16, '#a58fae', {}, 0.05); },
  knopf(b: Brush) { b.tube(0.42, 0.42, 0.14, '#ffc23c', { at: [0, 0, -0.07], turn: [PI / 2, 0, 0] }, 28); b.torus(0.38, 0.09, '#ffdd7a', {}, 28); for (const [x, y] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) b.ball(0.07, '#a8643f', { at: [x * 0.12, y * 0.12, 0.08], size: [1, 1, 0.5] }); },
  krone(b: Brush) { b.cookie([[-0.36, -0.34], [0.36, -0.34], [0.46, 0.26], [0.2, 0.02], [0, 0.42], [-0.2, 0.02], [-0.46, 0.26]], 0.14, '#ffcf4a', { at: [0, 0, 0] }, 0.04); b.box(0.74, 0.1, 0.1, '#ff9d3c', { at: [0, -0.3, 0.09] }); b.ball(0.08, '#ff6f91', { at: [0, -0.06, 0.12] }, 8); },
  herz(b: Brush) { for (const s of [-1, 1]) { b.ball(0.24, '#ff6b81', { at: [s * 0.17, 0.12, 0], size: [1, 1, 0.7], kind: K.shiny }); b.ball(0.2, '#ff6b81', { at: [s * 0.1, -0.06, 0], size: [1, 1, 0.75] }); } b.tube(0.03, 0.27, 0.36, '#ff6b81', { at: [0, -0.4, 0], size: [1, 1, 0.65] }, 14); },
  schloss(b: Brush) { b.pad(0.56, 0.44, 0.24, 0.08, '#d8b7a0', { at: [0, -0.16, 0] }); b.torus(0.2, 0.055, '#b8a2b8', { at: [0, 0.1, 0], size: [1, 1.2, 1] }); b.ball(0.07, '#5a3f5e', { at: [0, -0.12, 0.13] }); b.box(0.06, 0.16, 0.06, '#5a3f5e', { at: [0, -0.22, 0.12] }); },
  auge(b: Brush) { b.ball(0.42, '#ffffff', { size: [1, 0.72, 0.5] }, 20); b.ball(0.2, '#5bb0e8', { at: [0, 0, 0.18], size: [1, 1, 0.4] }); b.ball(0.11, '#33213f', { at: [0, 0, 0.25], size: [1, 1, 0.4] }); b.ball(0.05, '#ffffff', { at: [-0.07, 0.08, 0.29], glow: 1 }); },
  nochmal(b: Brush) { const p: V3[] = Array.from({ length: 9 }, (_, i) => { const a = 0.9 + i * 0.6; return [cos(a) * 0.28, sin(a) * 0.28, 0]; }); b.hose(p, 0.075, '#ffffff', {}, 26); b.tube(0.19, 0.01, 0.26, '#ffffff', { at: [0.3, -0.24, 0], turn: [0, 0, -0.05] }, 4); },
  tipp(b: Brush) { b.ball(0.3, '#ffe27a', { at: [0, 0.1, 0], glow: 0.7 }, 18); b.tube(0.13, 0.17, 0.16, '#ffe27a', { at: [0, -0.26, 0], glow: 0.6 }); b.tube(0.12, 0.14, 0.16, '#a7adc9', { at: [0, -0.4, 0] }); },
  kalender(b: Brush) { b.pad(0.72, 0.66, 0.14, 0.06, '#fff6e8', { at: [0, -0.05, 0] }); b.pad(0.74, 0.2, 0.17, 0.05, '#ff7f6b', { at: [0, 0.22, 0] }); for (const s of [-1, 1]) b.tube(0.04, 0.04, 0.18, '#8a6f8a', { at: [s * 0.2, 0.24, 0.07] }); b.cookie(star(5, 0.19, 0.09), 0.04, '#ffc23c', { at: [0, -0.12, 0.1] }, 0.01); },
  lauf(b: Brush) { b.cookie([[-0.08, 0.44], [0.2, 0.44], [0.06, 0.1], [0.26, 0.1], [-0.16, -0.46], [-0.02, -0.06], [-0.24, -0.06]], 0.14, '#ffcf4a', { kind: K.shiny }, 0.03); },
  kugel(b: Brush) { b.ball(0.38, (_x, y) => (y > 0.08 ? '#ff7f9f' : y > -0.08 ? '#ffffff' : '#7fd0f0'), { kind: K.shiny }, 24); },
  spiegel(b: Brush) { b.ball(0.36, '#d8f4ff', { at: [0, 0.08, 0], size: [0.8, 1, 0.25], kind: K.shiny }, 20); b.torus(0.34, 0.06, '#ffcf4a', { at: [0, 0.08, 0.02], size: [0.85, 1.05, 1] }); b.tube(0.05, 0.05, 0.2, '#ffcf4a', { at: [0, -0.45, 0] }); },
  trick(b: Brush) { b.tube(0.3, 0.27, 0.5, '#5a4a86', { at: [0, -0.2, 0] }, 20); b.tube(0.28, 0.28, 0.1, '#ff7fa5', { at: [0, -0.16, 0], size: [1.04, 1, 1.04] }, 20); b.tube(0.44, 0.44, 0.06, '#5a4a86', { at: [0, -0.26, 0] }, 24); b.cookie(star(4, 0.17, 0.06), 0.05, '#ffe27a', { at: [0.3, 0.34, 0.1], glow: 0.8 }, 0.01); b.cookie(star(4, 0.11, 0.04), 0.05, '#ffe27a', { at: [-0.32, 0.26, 0.1], glow: 0.8 }, 0.01); },
  gruppe(b: Brush) { b.ball(0.25, '#7fd8b4', { at: [-0.22, 0.08, -0.1], kind: K.shiny }, 18); b.ball(0.25, '#ffcf4a', { at: [0.24, 0.06, -0.1], kind: K.shiny }, 18); b.ball(0.28, '#ff7f9f', { at: [0, -0.14, 0.2], kind: K.shiny }, 18); for (const [x, y, z] of [[-0.22, 0.12, 0.14], [0.24, 0.1, 0.14], [0, -0.1, 0.47]]) for (const s of [-1, 1]) b.ball(0.04, '#33213f', { at: [x + s * 0.08, y, z], size: [0.9, 1.4, 0.6], glow: 1 }, 7); },
  medaille(b: Brush) { for (const s of [-1, 1]) b.cookie([[-0.1, 0], [0.1, 0], [0.1, -0.42], [0, -0.32], [-0.1, -0.42]], 0.05, s < 0 ? '#ff7f9f' : '#e0607f', { at: [s * 0.13, -0.05, -0.05], turn: [0, 0, s * 0.35] }, 0.01); b.tube(0.31, 0.31, 0.12, '#ffcf4a', { at: [0, 0.12, -0.02], turn: [PI / 2, 0, 0], kind: K.shiny }, 24); b.cookie(star(5, 0.19, 0.09), 0.05, '#fff3c4', { at: [0, 0.12, 0.12] }, 0.01); },
  pokal(b: Brush) { cup(b, '#ffcf4a', '#ff9d3c', '#8a5a4a'); b.cookie(star(5, 0.13, 0.06), 0.04, '#fff6d0', { at: [0, 0.14, 0.27], glow: 0.4 }, 0.01); },
  silber(b: Brush) { cup(b, '#d5dcf0', '#a9b4d6', '#7f86ad'); b.cookie(star(5, 0.13, 0.06), 0.04, '#ffffff', { at: [0, 0.14, 0.27], glow: 0.4 }, 0.01); },
  platz(b: Brush) { cup(b, '#cbb4a6', '#bfa598', '#b89c8d'); },
  hammer(b: Brush) { b.tube(0.06, 0.075, 0.72, '#e0a565', { at: [0.27, -0.42, 0], turn: [0, 0, 0.62] }, 10); const n: V3 = [0, 0, 0.62]; b.pad(0.62, 0.3, 0.3, 0.05, '#ff7f6b', { at: [-0.13, 0.17, 0], turn: n }); for (const s of [-1, 1]) b.pad(0.1, 0.36, 0.34, 0.04, '#ffcf4a', { at: [-0.13 + s * 0.31 * cos(0.62), 0.17 + s * 0.31 * sin(0.62), 0], turn: n }); },
  teilen(b: Brush) { const p: V3[] = [[-0.28, 0, 0], [0.24, 0.29, 0], [0.24, -0.29, 0]]; for (const q of [p[1], p[2]]) b.hose([p[0], [(p[0][0] + q[0]) / 2, q[1] / 2, 0], q], 0.05, '#ffffff', {}, 6); p.forEach((q, i) => b.ball(0.15, ['#ff7f9f', '#ffcf4a', '#7fd8b4'][i], { at: q, kind: K.shiny }, 14)); },
  rueck(b: Brush) { const p: V3[] = Array.from({ length: 8 }, (_, i) => { const a = 2.2 - i * 0.5; return [cos(a) * 0.27 + 0.03, sin(a) * 0.27 - 0.04, 0]; }); b.hose(p, 0.07, '#ffffff', {}, 24); b.tube(0.18, 0.01, 0.25, '#ffffff', { at: [-0.13, 0.17, 0], turn: [0, 0, 1.25] }, 4); },
  weg(b: Brush) { b.tube(0.23, 0.28, 0.5, '#b9c7e6', { at: [0, -0.4, 0] }, 16); b.tube(0.33, 0.3, 0.08, '#8fa2cf', { at: [0, 0.12, 0] }, 16); b.torus(0.09, 0.035, '#8fa2cf', { at: [0, 0.24, 0] }, 12); for (const x of [-0.12, 0, 0.12]) b.box(0.035, 0.34, 0.03, '#8fa2cf', { at: [x, -0.14, 0.27] }); },
  brief(b: Brush) { b.pad(0.86, 0.6, 0.1, 0.05, '#fff6e8', {}); b.cookie([[-0.4, 0.27], [0.4, 0.27], [0, -0.06]], 0.05, '#ffd9b0', { at: [0, 0, 0.06] }, 0.01); b.ball(0.11, '#ff6b81', { at: [0, 0, 0.13], size: [1, 1, 0.5], kind: K.shiny }, 12); },
  flink(b: Brush) { for (const x of [-0.2, 0.16]) b.cookie([[-0.14, 0.32], [0.24, 0], [-0.14, -0.32]], 0.12, '#ffffff', { at: [x, 0, 0] }, 0.03); },
  hopp(b: Brush) { const p: V3[] = Array.from({ length: 25 }, (_, i) => { const a = i * 0.785; return [cos(a) * 0.23, -0.36 + i * 0.024, sin(a) * 0.23]; }); b.hose(p, 0.045, '#d5dcf0', { kind: K.metal }, 60); b.tube(0.3, 0.3, 0.08, '#7fd8b4', { at: [0, -0.44, 0], kind: K.shiny }, 20); b.tube(0.3, 0.3, 0.1, '#7fd8b4', { at: [0, 0.26, 0], kind: K.shiny }, 20); },
  halt(b: Brush) { b.ball(0.27, '#ff8fc0', { at: [0, -0.14, 0], size: [1.45, 0.75, 1.1], kind: K.shiny }, 18); b.ball(0.2, '#ffa9d0', { at: [0.06, 0.12, 0.02], kind: K.shiny }, 16); for (const [x, y] of [[-0.33, -0.3], [0.33, -0.31], [0, -0.35]]) b.ball(0.11, '#ff8fc0', { at: [x, y, 0.06], size: [1, 0.8, 1] }, 9); for (const s of [-1, 1]) b.ball(0.035, '#5a2a4a', { at: [s * 0.13, -0.1, 0.29], size: [0.9, 1.4, 0.6], glow: 1 }, 7); },
  kurs(b: Brush) { b.tube(0.41, 0.41, 0.12, '#ffcf4a', { at: [0, 0, -0.08], turn: [PI / 2, 0, 0], kind: K.shiny }, 26); b.tube(0.33, 0.33, 0.04, '#fff8e8', { at: [0, 0, 0.03], turn: [PI / 2, 0, 0] }, 24); b.cookie([[0, 0.28], [0.1, 0], [-0.1, 0]], 0.05, '#ff5f6f', { at: [0, 0, 0.09], turn: [0, 0, -0.6] }, 0.01); b.cookie([[0, -0.28], [-0.1, 0], [0.1, 0]], 0.05, '#5f7fe0', { at: [0, 0, 0.09], turn: [0, 0, -0.6] }, 0.01); },
  zeitlupe(b: Brush) { b.cookie([[-0.22, 0.32], [0.32, 0], [-0.22, -0.32]], 0.14, '#ff7f6b', { kind: K.shiny }, 0.04); for (const x of [-0.36]) b.box(0.08, 0.6, 0.14, '#ff7f6b', { at: [x, 0, 0] }); },
  fahne(b: Brush) { b.tube(0.035, 0.035, 0.9, '#ffffff', { at: [-0.2, -0.44, 0] }); b.cookie([[0, 0], [0.5, 0.18], [0, 0.38]], 0.05, '#ff6b6b', { at: [-0.17, 0.05, 0] }, 0.01); },
  automat(b: Brush) {
    b.pad(0.62, 0.34, 0.5, 0.07, '#ff6b7f', { at: [0, -0.32, 0] }); b.tube(0.24, 0.3, 0.08, '#ffcf4a', { at: [0, -0.16, 0] }, 20); b.ball(0.34, '#e9f8ff', { at: [0, 0.12, -0.03], kind: K.shiny }, 24);
    const c = ['#ff7fa5', '#7fd8c4', '#ffd45e', '#a98bff', '#ff9d5c', '#8fd0ff']; for (let i = 0; i < 13; i++) { const a = i * 2.4, r = 0.06 + (i % 4) * 0.06; b.ball(0.085, c[i % 6], { at: [cos(a) * r, -0.06 + (i % 5) * 0.05, 0.2 + sin(a) * 0.05] }, 9); }
    b.tube(0.2, 0.05, 0.12, '#ff6b7f', { at: [0, 0.38, 0] }, 16); b.ball(0.06, '#ffcf4a', { at: [0, 0.5, 0] }); b.tube(0.1, 0.1, 0.06, '#ffcf4a', { at: [0, -0.28, 0.25], turn: [PI / 2, 0, 0] }, 14); b.box(0.16, 0.05, 0.04, '#fff6e0', { at: [0, -0.28, 0.33], turn: [0, 0, 0.5] }); b.box(0.2, 0.1, 0.04, '#7a3a55', { at: [0, -0.43, 0.25] });
  },
};
export type Icon = keyof typeof DRAW;
export type Art = Record<Icon, string> & { balls: Record<SkinId, string> };

/** Every small picture in the menus, drawn once at the start from the same models as the game. */
export function drawArt(stage: Stage): Art {
  const mesh = (g: THREE.BufferGeometry) => new THREE.Mesh(g, stage.toy), out: Record<string, string> = {};
  for (const [name, f] of Object.entries(DRAW)) { const b = new Brush(); f(b); const m = mesh(b.geometry()); out[name] = stage.portrait(m, name === 'automat' ? 64 : /^(pokal|silber|platz)$/.test(name) ? 40 : 24, name === 'automat' ? 1.3 : 1.1, 0); m.geometry.dispose(); }
  const balls = {} as Art['balls'];
  for (const id of SKIN_IDS) {
    const p = paintBall(id), g = new THREE.Group(); for (const x of [p.body, p.ears, p.open]) if (x) g.add(mesh(x));
    balls[id] = stage.portrait(g, 48, 0.72, 0.05);
    g.children.forEach((c) => (c as THREE.Mesh).geometry.dispose()); p.shut?.dispose();
  }
  return { ...(out as Record<Icon, string>), balls };
}
