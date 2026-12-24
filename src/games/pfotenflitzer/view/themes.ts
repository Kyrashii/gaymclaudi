import { SKY_OF, type Sky } from '../sim/data';
import type { ThemeId } from '../sim/track';
import { mixHex } from './clay';
import type { MoreMark } from './adventure';

export interface Theme {
  /** Sky from the top down to the horizon. */
  sky: [string, string, string];
  sun: [number, number, number]; light: string; shade: string; bounce: string;
  fog: string; fogNear: number; fogFar: number;
  /** Ground from low to high, plus what steep places look like. */
  ground: [string, string, string]; cliff: string; shore: string;
  road: string; road2: string; line: string; curb: [string, string];
  /** 0 smooth, 1 planks, 2 waffle, 3 frosted, 4 light */
  style: number;
  plank: [string, string];
  water: [deep: string, shallow: string, foam: string] | null;
  stars?: boolean; clouds: string; cloudShade: string;
  /** Floats in the air around the player. */
  air: 'petal' | 'firefly' | 'none' | 'gull' | 'sprinkle' | 'snow' | 'glitter' | 'bubble' | 'ember';
  airColors: string[];
  /** Two stripes and the rim of tunnels, and the light in them. */
  tunnel?: [string, string, string, light: string];
  /** Light dances over the ground, as it does under water. */
  wet?: boolean;
  /** Headlights are on and lanterns hang from the fences. */
  dark?: boolean;
  /** Drops in the air, puddles on the road. */
  rain?: boolean;
}

export const THEMES: Record<ThemeId, Theme> = {
  wiese: {
    sky: ['#58b6ec', '#9bdcf5', '#e9f7e4'], sun: [0.5, 0.78, 0.32], light: '#fff7e2', shade: '#a7a9dd', bounce: '#2e3a1c', fog: '#d3efe6', fogNear: 70, fogFar: 270,
    ground: ['#8fd16a', '#7cc65e', '#a6dc78'], cliff: '#c9a06a', shore: '#e6d39a', road: '#d9b98c', road2: '#cfab7c', line: '#fff3d6', curb: ['#ff7f6e', '#fff6e6'], style: 0, plank: ['#c18a58', '#a97446'],
    water: ['#3fa3d8', '#7fd6e6', '#f3fffb'], clouds: '#ffffff', cloudShade: '#cfe0f5', air: 'petal', airColors: ['#ffffff', '#ffe08a', '#ffc3d4'],
  },
  wald: {
    sky: ['#6a5fb4', '#f0937e', '#ffd79a'], sun: [-0.62, 0.5, 0.42], light: '#ffe6bd', shade: '#8a7cc0', bounce: '#3d2a34', fog: '#f3b795', fogNear: 55, fogFar: 230,
    ground: ['#6da85c', '#5b9a58', '#8abb62'], cliff: '#9a6d58', shore: '#c9ad7c', road: '#b98a6a', road2: '#a97a5e', line: '#ffe3b4', curb: ['#8a5a44', '#e6b98a'], style: 0, plank: ['#a8744f', '#8f5f41'],
    water: ['#4a6fb0', '#8fa8d8', '#ffe9d0'], clouds: '#ffd9c0', cloudShade: '#d98f9a', air: 'firefly', airColors: ['#fff2a0', '#ffd76e'], tunnel: ['#7a5240', '#a8744f', '#c99a68', '#ffc070'],
  },
  strand: {
    sky: ['#2f9fe0', '#7fd4f2', '#fdf3d6'], sun: [0.35, 0.86, 0.3], light: '#fff8e4', shade: '#a3b0e0', bounce: '#3c3a26', fog: '#d4f1f2', fogNear: 80, fogFar: 300,
    ground: ['#f7e3ae', '#f3d998', '#a9d977'], cliff: '#e0ad7c', shore: '#f3dca2', road: '#e9c98e', road2: '#dfba7c', line: '#fffaf0', curb: ['#46b6cf', '#fffaf0'], style: 0, plank: ['#d3a673', '#bb8c5b'],
    water: ['#1f9fd0', '#6fe0df', '#ffffff'], clouds: '#ffffff', cloudShade: '#cbe3f7', air: 'none', airColors: [],
  },
  hafen: {
    sky: ['#5a5fc0', '#f58f8f', '#ffdc9a'], sun: [-0.4, 0.55, -0.55], light: '#ffe9c6', shade: '#9382c8', bounce: '#43303a', fog: '#fbb899', fogNear: 80, fogFar: 300,
    ground: ['#e9c999', '#d9b98c', '#9cc47a'], cliff: '#b98a78', shore: '#e6c592', road: '#c9a58c', road2: '#bd977e', line: '#fff0d6', curb: ['#e8604e', '#fff0dc'], style: 0, plank: ['#bd8459', '#a36d49'],
    water: ['#4a6fc4', '#e79aa0', '#fff1dc'], clouds: '#ffe0c8', cloudShade: '#e08fa0', air: 'none', airColors: [],
  },
  naschi: {
    sky: ['#8fb8f8', '#f9c4e4', '#fff0d8'], sun: [0.45, 0.8, 0.4], light: '#fffaf0', shade: '#b9a2dc', bounce: '#44303a', fog: '#fbdcea', fogNear: 75, fogFar: 270,
    ground: ['#f9b3d0', '#f6a3c6', '#fff0f4'], cliff: '#c98a5a', shore: '#f8d8b0', road: '#eec07e', road2: '#dba862', line: '#fffaf2', curb: ['#f2607f', '#fffaf2'], style: 2, plank: ['#dca064', '#c98a4e'],
    water: ['#6b3f2c', '#8d583b', '#c98f66'], clouds: '#ffffff', cloudShade: '#f3c3e2', air: 'sprinkle', airColors: ['#ff8fb4', '#8fd8f0', '#ffe08a', '#b9f0b0'],
  },
  schnee: {
    sky: ['#6fa4ea', '#b7dbf8', '#f8f2ff'], sun: [-0.45, 0.68, 0.45], light: '#fffaf2', shade: '#9fb2ea', bounce: '#3a4560', fog: '#dcebfb', fogNear: 60, fogFar: 235,
    ground: ['#eef5ff', '#e2edfc', '#ffffff'], cliff: '#a9b8dc', shore: '#d8e8fb', road: '#c3d6ee', road2: '#b4cae8', line: '#ffffff', curb: ['#ee6a78', '#ffffff'], style: 3, plank: ['#b98f74', '#9f775f'],
    water: ['#8fc6ee', '#bfe6fa', '#ffffff'], clouds: '#ffffff', cloudShade: '#c6d4f4', air: 'snow', airColors: ['#ffffff'], tunnel: ['#a9c6ee', '#c9ddf8', '#ffffff', '#9fd0ff'],
  },
  laternen: {
    sky: ['#1c1c4e', '#3b3580', '#8a5aa6'], sun: [-0.4, 0.75, -0.3], light: '#cfd0ff', shade: '#5a55a0', bounce: '#3a2848', fog: '#4a3f86', fogNear: 60, fogFar: 240,
    ground: ['#4f8a80', '#457c7a', '#6aa287'], cliff: '#6d5a86', shore: '#8a7f9a', road: '#9088b4', road2: '#827aa8', line: '#ffe3b0', curb: ['#e2566a', '#ffe9c4'], style: 0, plank: ['#8f5f6a', '#784d5e'],
    water: ['#2c3b86', '#5a66b8', '#cfc8ff'], stars: true, dark: true, clouds: '#6a5aa8', cloudShade: '#463f86', air: 'firefly', airColors: ['#ffd88a', '#ffb37a'],
  },
  sterne: {
    sky: ['#171243', '#4a2f8a', '#e07ab4'], sun: [0.4, 0.8, 0.3], light: '#ffeaff', shade: '#8a7fd0', bounce: '#4a3470', fog: '#8d55a8', fogNear: 90, fogFar: 330,
    ground: ['#b9a2f0', '#a58ce6', '#d3c3ff'], cliff: '#7f68c0', shore: '#d3c3ff', road: '#7a6ad8', road2: '#6857c8', line: '#fff6c0', curb: ['#ffd76e', '#ff9fd0'], style: 4, plank: ['#7a6ad8', '#6857c8'],
    water: null, stars: true, clouds: '#f3c6f0', cloudShade: '#a57fd0', air: 'glitter', airColors: ['#fff6c0', '#ffc3e8', '#c3e4ff'],
  },
  zimmer: {
    sky: ['#74c8cf', '#bfe9de', '#fff5da'], sun: [0.4, 0.8, 0.45], light: '#fffaf0', shade: '#b3a2d8', bounce: '#44363c', fog: '#e2f0dc', fogNear: 75, fogFar: 270,
    ground: ['#8db9ea', '#7fade3', '#a6cef3'], cliff: '#f0d2a0', shore: '#cfe4f8', road: '#efcb96', road2: '#e6bd84', line: '#fffaf0', curb: ['#ff6f61', '#ffd760'], style: 0, plank: ['#e8bd84', '#d6a56a'],
    water: ['#5fa8e0', '#a8dcf5', '#ffffff'], clouds: '#ffffff', cloudShade: '#bfe4e6', air: 'sprinkle', airColors: ['#fff6d8', '#ffffff', '#ffe0ec'], tunnel: ['#c99a68', '#dcb282', '#f3d9ae', '#ffd9a0'],
  },
  riff: {
    sky: ['#0f5aa8', '#2fa3d0', '#9ce8dc'], sun: [0.25, 0.92, 0.3], light: '#f4fff6', shade: '#7f9fdc', bounce: '#24405a', fog: '#58c0d4', fogNear: 38, fogFar: 200,
    ground: ['#eed9b2', '#e2cba6', '#f3b3b0'], cliff: '#8a78c0', shore: '#f3dca2', road: '#d3c0ec', road2: '#c4aee2', line: '#fffaf4', curb: ['#ff8a86', '#fff6ea'], style: 0, plank: ['#b98f8a', '#a07a80'],
    water: ['#1f9fd0', '#6fe0df', '#ffffff'], clouds: '#bdf2ea', cloudShade: '#58bcd2', air: 'bubble', airColors: ['#ffffff', '#d8fbff'], tunnel: ['#b86fb0', '#e08fb8', '#ffb38a', '#9ff0e0'], wet: true,
  },
  vulkan: {
    sky: ['#33245e', '#a84a78', '#ffb878'], sun: [-0.5, 0.62, 0.4], light: '#ffe2c0', shade: '#8264a6', bounce: '#5e2a20', fog: '#c0688a', fogNear: 65, fogFar: 260,
    ground: ['#6f5a86', '#5f4c78', '#8a6d9a'], cliff: '#4e3856', shore: '#e8843e', road: '#a596bd', road2: '#9686b0', line: '#ffe6b4', curb: ['#ff8a3c', '#54405c'], style: 0, plank: ['#9a6656', '#815348'],
    water: ['#f2562a', '#ffa436', '#fff0a0'], clouds: '#a86a80', cloudShade: '#6a4268', air: 'ember', airColors: ['#ffb340', '#ff7a3c', '#ffe08a'], tunnel: ['#5a4462', '#6e5474', '#ff9a4a', '#ff9040'],
  },
};

const skies = new Map<string, Theme>();
/** The same place at another time of day, or the plain one where that would not fit. */
export function themeOf(id: ThemeId, sky: Sky = 'tag'): Theme {
  const t = THEMES[id]; if (sky === 'tag' || !SKY_OF[id].includes(sky)) return t;
  const key = id + sky, old = skies.get(key); if (old) return old;
  const all = <T extends readonly string[]>(l: T, to: string, k: number) => l.map((c) => mixHex(c, to, k)) as unknown as T;
  const made: Theme = sky === 'nacht' ? {
    ...t, dark: true, stars: true, sky: [mixHex(t.sky[0], '#0c1036', 0.86), mixHex(t.sky[1], '#262a72', 0.8), mixHex(t.sky[2], '#6d58ae', 0.72)], sun: [-t.sun[0], Math.min(0.62, t.sun[1]), t.sun[2]],
    light: mixHex(t.light, '#93a2f2', 0.82), shade: mixHex(t.shade, '#363b86', 0.8), bounce: mixHex(t.bounce, '#1c1c40', 0.5), fog: mixHex(t.fog, '#343a86', 0.8), water: t.water && (id === 'vulkan' ? t.water : all(t.water, '#27307e', 0.5)),
    clouds: mixHex(t.clouds, '#4c4f9c', 0.78), cloudShade: mixHex(t.cloudShade, '#2c2f74', 0.8), ...(t.air === 'none' || t.air === 'petal' ? { air: 'firefly' as const, airColors: ['#fff2a0', '#ffd76e'] } : {}),
  } : {
    ...t, rain: true, sky: id === 'laternen' ? ['#1a1c44', '#363670', '#6d5a94'] : [mixHex(t.sky[0], '#5f7396', 0.75), mixHex(t.sky[1], '#93a6c2', 0.75), mixHex(t.sky[2], '#c9d3de', 0.7)],
    light: mixHex(t.light, '#ccd6ea', 0.55), shade: mixHex(t.shade, '#7d88b8', 0.5), fog: mixHex(t.fog, id === 'laternen' ? '#474684' : '#a9b9cc', 0.7), fogNear: t.fogNear * 0.75, fogFar: t.fogFar * 0.88,
    ground: all(t.ground, '#3f6a72', 0.16), water: t.water && all(t.water, '#5f7ea6', 0.3), clouds: mixHex(t.clouds, '#a9b4ca', 0.7), cloudShade: mixHex(t.cloudShade, '#75819f', 0.75), air: 'none', airColors: [],
  };
  skies.set(key, made); return made;
}

/** What makes a place that place: where water runs and what stands around. Coordinates as in tracks.ts. */
export interface Place {
  /** Water level in metres. */
  water?: number;
  /** Natural height far from the road. */
  low?: number;
  /** Rivers: width and points. */
  rivers?: { width: number; points: [number, number][] }[];
  /** Ground sinks into the sea behind this line: [x, z, direction x, direction z]. */
  sea?: [number, number, number, number][];
  hills: number;
  /** [what, x, z, turn, size] */
  marks: [Mark, number, number, number, number][];
}
export type Mark = 'muehle' | 'hof' | 'ballon' | 'baumhaus' | 'riesenpilz' | 'leuchtturm' | 'schiff' | 'burg' | 'haeuser' | 'kran' | 'torte' | 'eis' | 'karussell' | 'kugel' | 'iglu' | 'schneemann' | 'pagode' | 'tor' | 'mond' | 'planet' | 'insel' | 'wal' | MoreMark;

export const PLACES: Record<string, Place> = {
  butterblume: { hills: 9, marks: [['hof', 52, 30, 0.6, 1], ['ballon', 60, -40, 0, 1], ['ballon', 190, 60, 0, 1.2], ['ballon', -70, 90, 1, 0.9], ['muehle', 168, -60, -1.2, 1]] },
  muehlenbach: { water: -0.4, hills: 8, rivers: [{ width: 9, points: [[-40, 160], [-36, 60], [-33.5, 2], [-24, -28], [-8, -48], [12, -74], [22, -130], [10, -240]] }, { width: 8, points: [[-36, 60], [30, 50], [48, 40], [41, 2], [40, -26], [14, -36], [-20, -32]] }], marks: [['muehle', 122, -36, 2.6, 1.15], ['hof', -92, -62, 0.4, 1], ['ballon', -30, -160, 0, 1.1], ['ballon', 190, -120, 0, 0.9]] },
  pilzwald: { hills: 11, marks: [['baumhaus', 38, -34, 0.3, 1.1], ['riesenpilz', 40, 62, 0, 1.3], ['riesenpilz', 150, -36, 1, 1], ['riesenpilz', 214, 90, 1, 1.4], ['riesenpilz', -58, 34, 2, 1.1], ['riesenpilz', 70, 158, 2, 1.2]] },
  muschelbucht: { water: 0.55, low: 3, hills: 5, sea: [[0, 34, 0, 1], [-190, 0, -1, 0.2]], marks: [['burg', 20, 26, 2.8, 1.1], ['schiff', 40, 95, 0.5, 1.2], ['schiff', -120, 80, 1.8, 1], ['wal', 130, 80, -0.6, 1], ['burg', 118, -90, 0.4, 1.3]], rivers: [{ width: 34, points: [[-98, -84], [-98, -60], [-96, -36]] }] },
  krabbenhafen: { water: 0.6, low: -4, hills: 0, marks: [['haeuser', -32, -20, 1.57, 1], ['haeuser', -32, 60, 1.57, 1.1], ['haeuser', 246, 70, -2.3, 1], ['kran', 40, -6, -0.4, 1.1], ['schiff', 60, -70, 0.9, 1.1], ['schiff', 150, -110, 2.2, 1.3], ['schiff', 130, 100, 1, 1.1], ['wal', 200, -140, 0.6, 1.2], ['leuchtturm', 280, 0, 0, 0.9]] },
  leuchtturm: { water: 0.5, low: -4, hills: 0, marks: [['leuchtturm', -72, -66, 0, 1.4], ['burg', 24, 92, 0.6, 1], ['schiff', 110, -70, 0.4, 1.3], ['schiff', -230, 20, 1.4, 1.1], ['wal', 60, 190, 2, 1.1], ['ballon', 40, -110, 0, 1]] },
  zuckerguss: { hills: 13, marks: [['torte', 92, 74, 0, 1.1], ['eis', -90, 68, 0.4, 1.2], ['karussell', 10, 38, 0, 1.1], ['eis', 190, 70, 0, 1.4], ['ballon', -40, -60, 0, 1.1], ['ballon', 100, 190, 0, 1]] },
  schokofluss: { water: 0, low: 2.5, hills: 7, rivers: [{ width: 9, points: [[-150, 220], [-90, 120], [-62, 50], [-50, 8], [-90, -8], [-108, 12]] }, { width: 13, points: [[-62, 50], [-20, 80], [40, 90], [110, 110], [142, 62], [152, 36], [190, 20], [260, 30]] }], marks: [['torte', -96, 24, 0.5, 1], ['karussell', 62, 14, 0, 1], ['eis', 30, -80, 0, 1.4], ['eis', -190, 60, 0.6, 1.2], ['ballon', -60, -120, 0, 1.1]] },
  tortenturm: { hills: 7, marks: [['torte', 22, 6, 0, 1.7], ['eis', 150, 66, 0, 1.3], ['karussell', 118, 66, 0, 1], ['eis', -120, 40, 0, 1.4], ['ballon', 220, -30, 0, 1.2], ['ballon', -60, 130, 0, 1]] },
  schneekugel: { water: 0.3, hills: 12, marks: [['kugel', 66, 60, 0, 1.6], ['iglu', 52, 86, 2.8, 1], ['schneemann', 40, 4, 0.9, 1.3], ['schneemann', 176, 90, -1.4, 1.5], ['iglu', 60, -84, 0.2, 1.2], ['ballon', -60, -70, 0, 1]] },
  laternenberg: { water: -1, low: 1, hills: 12, rivers: [{ width: 22, points: [[20, 34], [46, 42], [66, 40]] }], marks: [['pagode', 92, -104, 0.4, 1], ['pagode', 60, -24, 0, 1.2], ['tor', 0, 0, -1.67, 1], ['mond', -120, -260, 0, 1.6], ['pagode', -100, -50, 0.5, 1.3], ['pagode', 210, 20, 0.5, 1.2]] },
  sternenbahn: { hills: 0, marks: [['planet', 62, -80, 0, 1.3], ['planet', 240, -60, 0, 2], ['planet', -90, 200, 0, 1.7], ['mond', -110, -150, 0, 1.6], ['insel', 60, -10, 0, 1], ['insel', 140, 86, 1, 1.1], ['insel', -50, 50, 2, 1.2], ['insel', -60, -90, 3, 1], ['insel', 200, 10, 4, 1.2], ['planet', 100, 200, 0, 1.2]] },
  kinderzimmer: { hills: 5, marks: [['riesenteddy', 58, 66, 2.6, 1], ['klotzburg', 50, -46, 0.3, 1], ['rakete', 160, 26, 0, 1.2], ['buecher', 6, -84, 0.4, 0.9], ['ballon', -50, 60, 0, 1], ['buecher', -60, 96, 1, 1.3], ['rakete', -120, -40, 0, 1.4], ['riesenteddy', 176, 104, -2.3, 1.4]] },
  korallenriff: { hills: 13, marks: [['wrack', 34, -138, 0.7, 1.1], ['riffbogen', 128, -96, 0.5, 0.9], ['qualle', -30, -66, 0, 1], ['qualle', 130, 0, 0, 1.2], ['qualle', -170, -40, 0, 1.5], ['schildkroete', 60, -90, 0.8, 1], ['schildkroete', -60, 50, 2, 1.3], ['riffbogen', -70, -56, 1.2, 0.9], ['wal', 200, 40, 2, 1]] },
  drachenberg: { water: 0, low: 3, hills: 11, rivers: [{ width: 34, points: [[-112, 40], [-104, 58]] }, { width: 12, points: [[-112, 50], [-115, 98], [-118, 220]] }], marks: [['vulkan', 74, -50, 0, 1], ['drache', -28, -84, 0.6, 1], ['vulkan', -210, -90, 2, 1.7], ['vulkan', 60, 150, 1, 1.3]] },
};
