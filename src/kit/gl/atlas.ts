export interface AtlasJson {
  w: number; h: number;
  /** x, y, w, h, pivot x, pivot y per frame */
  frames: number[];
  sheets: Record<string, { dirs: number[]; clips: Record<string, { fps: number; loop: boolean; frames: number[][] }> }>;
}

export interface Look { frame: number; flip: boolean }

/** Picks frames by sheet, clip, heading and time. Missing headings are mirrored. */
export class Atlas {
  constructor(readonly json: AtlasJson, readonly color: ImageBitmap, readonly normal: ImageBitmap) {}

  static async load(json: AtlasJson, colorUrl: string, normalUrl: string) {
    const [c, n] = await Promise.all([bitmap(colorUrl), bitmap(normalUrl)]);
    return new Atlas(json, c, n);
  }

  has(sheet: string) { return sheet in this.json.sheets; }

  /** Seconds one pass of a clip takes. */
  duration(sheet: string, clip = 'idle') { const c = this.json.sheets[sheet].clips[clip]; return c.frames[0].length / c.fps; }

  /** `heading` is in radians, 0 = right, π/2 = down (screen axes). */
  look(sheet: string, clip: string, time: number, heading?: number): Look {
    const s = this.json.sheets[sheet];
    if (!s) throw new Error(`No sheet "${sheet}" in the atlas`);
    const c = s.clips[clip] ?? Object.values(s.clips)[0];
    let row = 0, flip = false;
    if (heading !== undefined && s.dirs.length > 1) ({ row, flip } = pickDir(s.dirs, heading));
    const frames = c.frames[row], i = Math.floor(time * c.fps);
    return { frame: frames[c.loop ? ((i % frames.length) + frames.length) % frames.length : Math.min(frames.length - 1, Math.max(0, i))], flip };
  }

  size(frame: number) { const f = this.json.frames, i = frame * 6; return { w: f[i + 2], h: f[i + 3], ox: f[i + 4], oy: f[i + 5] }; }
}

const DEG = 180 / Math.PI;
export function pickDir(dirs: readonly number[], heading: number) {
  // Model yaw: 0 faces the viewer (down), 90 faces right.
  const yaw = (((90 - heading * DEG) % 360) + 360) % 360;
  let row = 0, flip = false, best = Infinity;
  dirs.forEach((d, i) => {
    for (const f of [false, true]) {
      const y = f ? (360 - d) % 360 : d, gap = Math.abs(((yaw - y + 540) % 360) - 180);
      if (gap < best - 1e-6) { best = gap; row = i; flip = f; }
    }
  });
  return { row, flip };
}

async function bitmap(url: string) {
  const r = await fetch(url);
  if (!r.ok) throw new Error(`${url}: ${r.status}`);
  return createImageBitmap(await r.blob(), { premultiplyAlpha: 'none', colorSpaceConversion: 'none' });
}
