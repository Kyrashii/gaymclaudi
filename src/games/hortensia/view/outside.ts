import { type Rgb } from '@kit';

export type Season = 'fruehling' | 'sommer' | 'herbst' | 'winter';
export type Phase = 'tag' | 'abend' | 'nacht';
export const seasonOf = (month: number): Season => (['winter', 'winter', 'fruehling', 'fruehling', 'fruehling', 'sommer', 'sommer', 'sommer', 'herbst', 'herbst', 'herbst', 'winter'] as const)[month];
export const phaseOf = (hour: number): Phase => (hour >= 21 || hour < 6 ? 'nacht' : hour >= 18 || hour < 8 ? 'abend' : 'tag');
/** Season and time of day outside, by the clock of the player. */
export const outsideNow = (d = new Date()) => ({ season: seasonOf(d.getMonth()), phase: phaseOf(d.getHours()) });

/** Colours of the valley in the picture of the gate: hills from near to far, sky from the top down. */
const VALLEY = { near: '#5c9e68', mid: '#6fb27c', far: '#86c29a', vine: '#5fae6c', vine2: '#7cc06a', path: '#f0d9a8', high: '#a8dcf5', low: '#c9ecf7', glow: '#ffe9cf', peak: '#a9b9dc', moss: '#7fb87a' };
const LAND: Record<Season, Partial<typeof VALLEY>> = {
  fruehling: { near: '#69ad68', mid: '#83c47c', far: '#a3d49a', vine: '#7cc06a', vine2: '#f5b3d0' },
  sommer: {},
  herbst: { near: '#a8803f', mid: '#c99a4c', far: '#dab66c', vine: '#c9693f', vine2: '#e0a040', moss: '#b8904a', path: '#f3dfb4' },
  winter: { near: '#d3e2f0', mid: '#e3eef8', far: '#c4d6ea', vine: '#7f9fa8', vine2: '#e8f2fa', moss: '#dce8f4', path: '#b9c4dc' },
};
const SKY: Record<Phase, Partial<typeof VALLEY>> = { tag: {}, abend: { high: '#b79ae0', low: '#f5aebc', glow: '#ffd08a', peak: '#a08ac8' }, nacht: { high: '#34408a', low: '#4a57a4', glow: '#6a6cb8', peak: '#6472b4' } };
const num = (s: string) => parseInt(s.slice(1), 16);
/** The light of a night lies on the hills already, so the lamp light in front does not turn them green again. */
const dim = (c: number, k: Rgb) => (Math.round((c >> 16) * k[0]) << 16) | (Math.round(((c >> 8) & 255) * k[1]) << 8) | Math.round((c & 255) * k[2]);
const OPEN = { x0: 146, x1: 350, y0: 66, y1: 209 };

/** The picture of the gate with another valley behind it. Only pixels inside the opening change. */
export function dress(gate: ImageData, season: Season, phase: Phase): ImageData {
  const out = new ImageData(new Uint8ClampedArray(gate.data), gate.width, gate.height), d = out.data, map = new Map<number, number>(), to = { ...VALLEY, ...LAND[season], ...SKY[phase] }, night: Rgb = phase === 'nacht' ? [0.6, 0.7, 1] : phase === 'abend' ? [0.98, 0.86, 0.86] : [1, 1, 1], air = new Set(['high', 'low', 'glow', 'peak']);
  for (const k of Object.keys(VALLEY) as (keyof typeof VALLEY)[]) map.set(num(VALLEY[k]), air.has(k) ? num(to[k]) : dim(num(to[k]), night));
  // Snow, clouds and the little houses; at night somebody is still up.
  map.set(num('#f7fbff'), phase === 'nacht' ? num('#a9b4e0') : phase === 'abend' ? num('#ffdfe4') : num('#f7fbff'));
  if (phase === 'nacht') { map.set(num('#ffffff'), num('#5a649c')); map.set(num('#cac8dd'), num('#ffd98a')); map.set(num('#b44e5f'), num('#5a3560')); map.set(num('#fff3bd'), num('#fff3bd')); }
  if (season === 'winter') map.set(num('#b44e5f'), phase === 'nacht' ? num('#a9b4e0') : num('#f7fbff'));
  for (let y = OPEN.y0; y < OPEN.y1; y++) for (let x = OPEN.x0; x < OPEN.x1; x++) { const i = (y * gate.width + x) * 4, c = map.get((d[i] << 16) | (d[i + 1] << 8) | d[i + 2]); if (c !== undefined) { d[i] = c >> 16; d[i + 1] = (c >> 8) & 255; d[i + 2] = c & 255; } }
  if (phase === 'nacht') {
    const sky = [num(to.high), num(to.low), num(to.glow)], at = (x: number, y: number) => { const i = (y * gate.width + x) * 4; return (d[i] << 16) | (d[i + 1] << 8) | d[i + 2]; }, set = (x: number, y: number, c: number) => { if (!sky.includes(at(x, y))) return; const i = (y * gate.width + x) * 4; d[i] = c >> 16; d[i + 1] = (c >> 8) & 255; d[i + 2] = c & 255; };
    for (let n = 0; n < 46; n++) set(OPEN.x0 + ((n * 67 + 13) % 200), OPEN.y0 + 6 + ((n * 41 + 7) % 70), n % 4 ? num('#aab4f0') : num('#fff6d8'));
    for (let y = -9; y <= 9; y++) for (let x = -9; x <= 9; x++) if (Math.hypot(x, y) < 8.5 && Math.hypot(x - 4, y + 2.5) > 7.2) set(226 + x, 103 + y, num('#fff3bd'));
  }
  return out;
}

interface Flake { x: number; y: number; v: number; w: number; c: number }
const DRIFT: Record<Season, { n: number; colors: string[]; fall: number; sway: number }> = {
  fruehling: { n: 16, colors: ['#ffc4dc', '#ffe0ec', '#ffffff'], fall: 9, sway: 14 }, sommer: { n: 0, colors: ['#e8ff8a', '#fff3a0'], fall: 0, sway: 6 },
  herbst: { n: 15, colors: ['#e0703a', '#f0a83c', '#c94f3a'], fall: 13, sway: 18 }, winter: { n: 42, colors: ['#ffffff', '#dceaff'], fall: 15, sway: 6 },
};
/** What falls or flies outside the gate. Positions are pixels of the picture. */
export class Weather {
  private bits: Flake[]; private colors: Rgb[];
  constructor(private season: Season, private phase: Phase) {
    const d = DRIFT[season], flies = season === 'sommer' && phase !== 'tag'; this.colors = d.colors.map((c) => { const n = num(c); return [(n >> 16) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255]; });
    this.bits = Array.from({ length: flies ? 14 : d.n }, (_, i) => ({ x: Math.random(), y: Math.random(), v: 0.7 + Math.random() * 0.6, w: Math.random() * 7, c: i }));
  }
  /** Calls back for every speck that lies inside the opening. */
  each(t: number, run: (x: number, y: number, size: number, c: Rgb, alpha: number) => void) {
    const d = DRIFT[this.season], w = OPEN.x1 - OPEN.x0, h = OPEN.y1 - OPEN.y0;
    for (const b of this.bits) {
      const fly = this.season === 'sommer', y = fly ? OPEN.y0 + h * (0.55 + 0.4 * b.y) + Math.sin(t * 0.9 * b.v + b.w) * 6 : OPEN.y0 + ((b.y * h + t * d.fall * b.v) % h), x = OPEN.x0 + ((((b.x * w + Math.sin(t * 0.6 * b.v + b.w) * d.sway + (fly ? Math.sin(t * 0.23 + b.w) * 16 : t * 2)) % w) + w) % w);
      // The opening is round at the top.
      if (Math.hypot((x - 247) / 92, Math.min(0, y - 170) / 92) > 0.96 || Math.abs(x - 247) > 90) continue;
      const a = fly ? Math.max(0, Math.sin(t * 1.7 * b.v + b.w)) : this.phase === 'nacht' ? 0.6 : 0.95;
      if (a > 0.05) run(x, y, this.season === 'winter' ? (b.c % 3 ? 1 : 2) : 2, this.colors[b.c % this.colors.length], a);
    }
  }
}
