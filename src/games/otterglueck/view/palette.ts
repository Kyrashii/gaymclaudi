import { rgb, type Rgb } from '@kit';
import type { RegionId } from '../sim/data';

export interface Look {
  /** Open water, waves on it, shallow water. */
  sea: string; wave: string; shoal: [string, string]; sand: [string, string, string];
  top: [string, string, string]; cliff: [string, string]; path: string;
  /** Colour of the light at noon and what floats in front of a closed border. */
  day: Rgb; mist: string;
  /** Under water: from the surface to the floor, then ground colours. */
  deep: [string, string, string, string]; wall: string; floor: [string, string, string]; sky: [string, string, string];
}
export const LOOK: Record<RegionId, Look> = {
  heimat: { sea: '#2f8fc4', wave: '#9fe0f5', shoal: ['#4fb6d6', '#7fd8dc'], sand: ['#f6dfa8', '#e6c488', '#cfa872'], top: ['#7cc265', '#66b05c', '#a0d876'], cliff: ['#a8764f', '#7f5645'], path: '#ecd29a', day: [1, 1, 0.98], mist: '#e8f6ff', deep: ['#4fb4d8', '#2f86b8', '#2a6298', '#2a4a80'], wall: '#2f6a94', floor: ['#dcc08c', '#c0a074', '#98805f'], sky: ['#8fd4f2', '#c0eaf6', '#fff0d8'] },
  koralle: { sea: '#22a6b8', wave: '#b0f5e8', shoal: ['#4fd0c8', '#9af0d8'], sand: ['#fff0c4', '#f5d8a0', '#e0b886'], top: ['#8fce5f', '#74bc58', '#b8e07a'], cliff: ['#d89a68', '#b07452'], path: '#ffe8b0', day: [1.02, 1, 0.95], mist: '#d8fff4', deep: ['#5fdcd8', '#2fb0c0', '#2888a8', '#30608c'], wall: '#2f94a4', floor: ['#ffe2b0', '#f0c48c', '#c89a78'], sky: ['#7fdcf0', '#c8f4ee', '#ffe4c8'] },
  nebel: { sea: '#4a7480', wave: '#a8ccc4', shoal: ['#648f8c', '#86ac9c'], sand: ['#b8ab8a', '#9c8f74', '#7d725f'], top: ['#6f9068', '#5f7f60', '#8aa878'], cliff: ['#6a5a5a', '#514650'], path: '#a89c7c', day: [0.86, 0.9, 0.92], mist: '#c8d4d8', deep: ['#6f9c98', '#4a7478', '#3a5664', '#363f58'], wall: '#3f6068', floor: ['#8f8468', '#746a58', '#58504c'], sky: ['#a8bcc4', '#c4d0cc', '#dcdcc8'] },
  eis: { sea: '#3f78b8', wave: '#d0ecff', shoal: ['#6fa8d8', '#a5d4f0'], sand: ['#e4eefa', '#c4d6ec', '#9fb8d8'], top: ['#f6fbff', '#e2eefa', '#ffffff'], cliff: ['#a0c0e4', '#7a9cc8'], path: '#d4e2f2', day: [0.98, 1, 1.04], mist: '#f4faff', deep: ['#8fc8f0', '#4f8cc8', '#3a64a4', '#354880'], wall: '#4a80b8', floor: ['#cfe0f2', '#a8c0de', '#8098c0'], sky: ['#b0d4f4', '#d8ecfa', '#fbeef0'] },
  glut: { sea: '#3f5f8f', wave: '#ffb890', shoal: ['#6a6f94', '#a8808a'], sand: ['#8a7078', '#705a66', '#574656'], top: ['#7d6a6c', '#6b595f', '#94807a'], cliff: ['#5a4654', '#43343f'], path: '#a08478', day: [1.03, 0.92, 0.88], mist: '#d8b0a4', deep: ['#8a7f9c', '#5a5480', '#453c68', '#3a2c50'], wall: '#544a74', floor: ['#6f5a66', '#594854', '#443744'], sky: ['#d09a94', '#eab89c', '#ffdca8'] },
  stern: { sea: '#2f2f78', wave: '#c0b8ff', shoal: ['#4a4a9e', '#7a78cc'], sand: ['#b0a8e0', '#918ac8', '#726cac'], top: ['#6a68b8', '#5a58a4', '#8a88d8'], cliff: ['#4a4690', '#38356f'], path: '#a8a0dc', day: [0.9, 0.88, 1.05], mist: '#8a80d8', deep: ['#5a58b0', '#3a3a88', '#2c2c6c', '#242050'], wall: '#3c3c88', floor: ['#6a64b0', '#544f94', '#403c78'], sky: ['#1f1f58', '#35307a', '#6a4f9a'] },
};
export const mix = (a: Rgb, b: Rgb, t: number): Rgb => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
export const C = Object.fromEntries(Object.entries({ white: '#ffffff', cream: '#fff3df', ink: '#2b2350', gold: '#ffd04a', red: '#ff5a5f', pink: '#ff9ab8', green: '#8ff0a0', dark: '#16244a', foam: '#eaffff', orange: '#ffa04a', rain: '#c8e4ff' }).map(([k, v]) => [k, rgb(v)])) as Record<string, Rgb>;
export const NIGHT: Rgb = [0.4, 0.44, 0.8], DUSK: Rgb = [1.02, 0.78, 0.72];
/** 4 by 4 ordered dither, 0..1. */
export const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map((v) => (v + 0.5) / 16);
export const bytes = (hex: string) => { const n = parseInt(hex.slice(1), 16); return [n >> 16, (n >> 8) & 255, n & 255] as const; };
