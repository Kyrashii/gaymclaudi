import { hash2 } from '@kit/math';
import type { Biome } from '../world/builder';
import { skin } from '../world/ground';
import type { GameMap } from '../world/builder';

type C = [number, number, number];
const hex = (h: string): C => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
interface Set { sky: string[]; far: string; mid: string; floor: string[]; spot: string }
const SETS: Record<Biome['look'], Set> = {
  wiese: { sky: ['#6fb7ea', '#93cdf0', '#bfe3f2', '#f3ecd0'], far: '#8fc4b0', mid: '#6cb482', floor: ['#6fbf6d', '#82cb72', '#94d67c'], spot: '#a9e08a' },
  wald: { sky: ['#4f9a94', '#6fb39f', '#98cbaa', '#cfe3b2'], far: '#3f8276', mid: '#2f6c60', floor: ['#458a66', '#539a6b', '#65aa72'], spot: '#7cbd7c' },
  strand: { sky: ['#57b4ea', '#86ccf2', '#bfe6f5', '#fdf1d0'], far: '#4aa6dc', mid: '#3b93cf', floor: ['#ecd09a', '#f4dca8', '#fae7b9'], spot: '#fff2cf' },
  hoehle: { sky: ['#241f42', '#2c2650', '#372f60', '#433a70'], far: '#3c3466', mid: '#4a4078', floor: ['#5f5488', '#6b6096', '#786da4'], spot: '#8a7fb6' },
  glut: { sky: ['#e58a6a', '#f0a878', '#f7c78c', '#fde4ae'], far: '#b57a72', mid: '#9a645f', floor: ['#a87f66', '#b88f70', '#c79f7c'], spot: '#d8b28c' },
  schnee: { sky: ['#7fb0e4', '#a3c8ee', '#c9e0f6', '#f0f4fb'], far: '#a4bfe0', mid: '#bcd0ea', floor: ['#d0e0f4', '#e0ecf9', '#f0f7ff'], spot: '#ffffff' },
  moor: { sky: ['#5c6280', '#757a94', '#9092a6', '#b0adb8'], far: '#6b6c84', mid: '#5a5d72', floor: ['#5f6d6b', '#6c7976', '#7a8682'], spot: '#8f9a94' },
  stern: { sky: ['#1f1c4c', '#2d2868', '#443a8c', '#6d58b4'], far: '#3c3580', mid: '#4b46a0', floor: ['#5762ae', '#6672bc', '#7884ca'], spot: '#96a2e0' },
  innen: { sky: ['#e8cfa8', '#efd9b4', '#efd9b4', '#e8cfa8'], far: '#a8704f', mid: '#a8704f', floor: ['#bb8558', '#c78f62', '#d39b6d'], spot: '#c4576a' },
};
const ROOMS: Record<string, Set> = {
  innen: SETS.innen,
  bluete: { sky: ['#cfe6b0', '#dcecc0', '#dcecc0', '#cfe6b0'], far: '#5f9a5c', mid: '#5f9a5c', floor: ['#7fc06c', '#90cc76', '#a2d882'], spot: '#c4eaa0' },
  welle: { sky: ['#a9d2ea', '#bfe0f0', '#bfe0f0', '#a9d2ea'], far: '#4a7fb8', mid: '#4a7fb8', floor: ['#cfe3ea', '#dcedf3', '#e9f6fa'], spot: '#8fd0ee' },
  glut: { sky: ['#c4805f', '#d6956f', '#d6956f', '#c4805f'], far: '#7a4244', mid: '#7a4244', floor: ['#8b6a66', '#9a7770', '#a9847b'], spot: '#e08a55' },
  nacht: { sky: ['#5a50a0', '#7168b6', '#7168b6', '#5a50a0'], far: '#3f3678', mid: '#3f3678', floor: ['#6e67ae', '#7a73ba', '#8780c6'], spot: '#b8b2ec' },
  turm: { sky: ['#8f78a4', '#a48db6', '#a48db6', '#8f78a4'], far: '#5f4672', mid: '#5f4672', floor: ['#9c8aac', '#a998b8', '#b7a7c5'], spot: '#e4c878' },
};
const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];

/** Paints the place of a fight: sky or wall, hills, and a floor with a lighter patch under each side. */
export function paintStage(map: GameMap, W: number, H: number, horizon: number, spots: [number, number, number][]): ImageData {
  const { look, indoor } = map.biome, room = look === 'innen', s = room ? ROOMS[skin(map)] : SETS[look], img = new ImageData(W, H), d = img.data, sky = s.sky.map(hex), floor = s.floor.map(hex), far = hex(s.far), mid = hex(s.mid), spot = hex(s.spot);
  const hill = (x: number, a: number, seed: number) => Math.sin(x / 31 + seed) * a + Math.sin(x / 13 + seed * 2.3) * a * 0.35 + Math.sin(x / 67 + seed * 0.7) * a;
  let i = 0;
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++, i += 4) {
    const b = BAYER[(x & 3) + (y & 3) * 4] / 16; let c: C, k = 1;
    if (y < horizon) {
      const t = (y / horizon) * 3; c = sky[Math.min(3, Math.floor(t + b * 0.9))];
      if (room) { if (x % 22 < 11) k = 0.96; if (y > horizon - 14) { c = mid; k = x % 11 === 0 ? 0.8 : 1; } if (y === horizon - 15) { c = mid; k = 1.35; } if (y > horizon - 3) k *= 0.7; }
      else {
        if (look === 'strand') { if (y > horizon - 26) { c = y > horizon - 12 ? mid : far; if (hash2(x >> 3, y, 3) > 0.94) c = [255, 255, 255]; } }
        else { if (y > horizon - 24 + hill(x, 7, 1.7)) c = far; if (y > horizon - 9 + hill(x, 4, 4.2)) c = mid; }
        if (look === 'hoehle' && y < 18 + hill(x, 9, 0.4)) c = hex('#191530');
        if (look === 'stern' && y < horizon - 34 && hash2(x, y, 5) > 0.9965) c = [255, 250, 220];
        if (!indoor && look !== 'stern' && look !== 'moor' && look !== 'wald') for (const [cx, cy, r] of [[W * 0.22, horizon * 0.34, 11], [W * 0.29, horizon * 0.37, 15], [W * 0.38, horizon * 0.4, 9], [W * 0.8, horizon * 0.2, 9], [W * 0.88, horizon * 0.23, 12]]) if (Math.hypot(x - cx, (y - cy) * 1.5) < r && y < cy + r * 0.35) c = [255, 252, 246];
      }
    } else {
      const t = ((y - horizon) / (H - horizon)) * 2.6; c = floor[Math.min(2, Math.floor(t + b * 0.9))];
      if (room) { const q = Math.floor((x - W / 2) / (10 + (y - horizon) * 0.14)); if ((q + Math.floor(Math.sqrt(y - horizon) * 0.9)) & 1) k = 0.95; }
      else if (hash2(x, y, 9) > 0.985) k = 1.08; else if (hash2(x >> 1, y, 10) > 0.985) k = 0.9;
      if (y < horizon + 2) k *= 0.88;
      for (const [cx, cy, r] of spots) { const q = Math.hypot((x - cx) / r, (y - cy) / (r * 0.34)); if (q < 1) { c = q > 0.9 ? floor[0] : spot; k = q > 0.9 ? 0.92 : q > 0.8 && b > 0.5 ? 0.95 : 1; } }
    }
    d[i] = c[0] * k; d[i + 1] = c[1] * k; d[i + 2] = c[2] * k; d[i + 3] = 255;
  }
  return img;
}
