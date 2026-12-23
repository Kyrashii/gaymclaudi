import type { Biome } from './builder';

export const WIESE: Biome = { look: 'wiese', song: 'weg', trees: ['baum-a', 'baum-a', 'baum-b', 'birke'], tall: 'gras', flowers: ['blume-rot', 'blume-gelb', 'blume-weiss', 'blume-blau'] };
export const DORF: Biome = { ...WIESE, song: 'dorf', trees: ['baum-a', 'baum-b', 'baum-rosa', 'baum-a'] };
export const HANG: Biome = { ...WIESE, trees: ['baum-herbst', 'baum-herbst', 'birke', 'baum-b'], tint: [1.04, 0.98, 0.9] };
export const WALD: Biome = { look: 'wald', song: 'wald', trees: ['baum-wald', 'baum-wald', 'tanne', 'baum-wald'], tall: 'gras-farn', flowers: ['blume-blau', 'blume-weiss'], tint: [0.78, 0.92, 0.88] };
export const STRAND: Biome = { look: 'strand', song: 'meer', trees: ['palme', 'baum-b', 'palme'], tall: 'gras-strand', flowers: ['blume-gelb', 'blume-weiss'], tint: [1.04, 1.02, 0.96] };
export const HOEHLE: Biome = { look: 'hoehle', song: 'hoehle', trees: ['stalagmit'], tall: 'gras-kristall', flowers: ['kristall'], indoor: true, dark: true };
export const GLUT: Biome = { look: 'glut', song: 'stadt', trees: ['tanne', 'baum-herbst', 'fels-glut'], tall: 'gras-glut', flowers: ['blume-rot', 'blume-gelb'], tint: [1.05, 0.95, 0.88] };
export const SCHNEE: Biome = { look: 'schnee', song: 'gipfel', trees: ['tanne-schnee', 'tanne-schnee', 'fels-schnee'], tall: 'gras-schnee', flowers: ['blume-blau'], tint: [0.95, 1, 1.08] };
export const MOOR: Biome = { look: 'moor', song: 'moor', trees: ['kahlbaum', 'baum-grau', 'kahlbaum'], tall: 'gras-moor', flowers: ['fels-kahl'], tint: [0.8, 0.8, 0.92] };
export const STERN: Biome = { look: 'stern', song: 'gipfel', trees: ['baum-rosa', 'baum-b', 'birke'], tall: 'gras-stern', flowers: ['blume-blau', 'blume-weiss'], tint: [0.72, 0.76, 1.05] };
export const INNEN: Biome = { look: 'innen', song: 'haus', trees: [], tall: 'gras', flowers: [], indoor: true };
export const GILDE: Biome = { ...INNEN, song: 'gilde' };
export const TURM: Biome = { ...INNEN, song: 'turm', tint: [0.86, 0.82, 1] };
