import { rgb, type Rgb } from '@kit';
import type { Zone } from '../sim/room';

export interface Look {
  /** Light that is always there. Lanterns, plants and Ulla do the rest. */
  ambient: Rgb; haze: Rgb; vignette: number;
  /** Rock: outline, depth, body from dark to light, joints. */
  line: string; deep: string; body: [string, string, string]; mark: string;
  /** What grows on top, dark to light, how thick, how much it hangs over, and its own glow. */
  cap: [string, string, string]; thick: number; drip: number; capGlow: number;
  /** The cave behind: far to near. */
  back: [string, string, string]; shape: 'saeulen' | 'wurzeln' | 'spitzen' | 'kacheln' | 'rohre' | 'pilze' | 'nacht';
  water: [string, string, string];
  lamp: Rgb; plants: Rgb; ink: string;
  weather: 'funken' | 'pollen' | 'glitzer' | 'blasen' | 'dampf' | 'sporen' | 'wind';
}

export const LOOKS: Record<Zone, Look> = {
  grund: {
    ambient: [0.66, 0.74, 0.84], haze: [0.01, 0.03, 0.035], vignette: 0.24, line: '#132436', deep: '#1c3247', body: ['#3a5670', '#4b6b85', '#64879c'], mark: '#2b4359',
    cap: ['#2c6a52', '#4f9f5f', '#a4d97c'], thick: 5, drip: 1, capGlow: 0, back: ['#1b3b4f', '#24505f', '#183243'], shape: 'saeulen', water: ['#1f6a8c', '#3fa3b8', '#c0f4ee'],
    lamp: rgb('#ffcf7a'), plants: rgb('#a9f5c8'), ink: '#0f1c2b', weather: 'funken',
  },
  wurzel: {
    ambient: [0.78, 0.78, 0.7], haze: [0.035, 0.03, 0.01], vignette: 0.2, line: '#2e1a22', deep: '#4a2c2c', body: ['#7a4a38', '#935c42', '#ad7450'], mark: '#5f3830',
    cap: ['#3a7f3f', '#69b04c', '#c3e873'], thick: 6, drip: 1.15, capGlow: 0, back: ['#4a4a3a', '#5f6242', '#37342f'], shape: 'wurzeln', water: ['#2b7a7a', '#4fb59a', '#d0f7d6'],
    lamp: rgb('#ffd98a'), plants: rgb('#ffd98a'), ink: '#1f1420', weather: 'pollen',
  },
  klunker: {
    ambient: [0.66, 0.6, 0.86], haze: [0.03, 0.01, 0.045], vignette: 0.28, line: '#1e1238', deep: '#33205a', body: ['#553a86', '#6b4aa0', '#8662ba'], mark: '#432c6e',
    cap: ['#8a5fd0', '#c79bff', '#f3e2ff'], thick: 3, drip: 0.5, capGlow: 0.25, back: ['#2f2458', '#443074', '#231a44'], shape: 'spitzen', water: ['#4a3fa8', '#7a6fe0', '#e0d8ff'],
    lamp: rgb('#ffb0e0'), plants: rgb('#e0a8ff'), ink: '#150c2a', weather: 'glitzer',
  },
  bad: {
    ambient: [0.84, 0.9, 0.95], haze: [0.03, 0.04, 0.045], vignette: 0.14, line: '#1f4a5f', deep: '#2f6a7c', body: ['#7fc4c4', '#a2dcd6', '#c9f0e6'], mark: '#5aa3a8',
    cap: ['#e07a9c', '#ffb3c6', '#fff0f4'], thick: 5, drip: 0, capGlow: 0, back: ['#4f94a4', '#66acb4', '#3b7a8c'], shape: 'kacheln', water: ['#2f86c4', '#62bfe8', '#e2faff'],
    lamp: rgb('#fff0c0'), plants: rgb('#d8f4ff'), ink: '#163445', weather: 'blasen',
  },
  pumpe: {
    ambient: [0.72, 0.64, 0.66], haze: [0.05, 0.025, 0.01], vignette: 0.26, line: '#1f1a30', deep: '#352a40', body: ['#5f4a5c', '#76596a', '#8f6c76'], mark: '#463646',
    cap: ['#a35a38', '#e09a5a', '#ffd8a0'], thick: 4, drip: 0, capGlow: 0, back: ['#3a2c42', '#523c4c', '#2a2036'], shape: 'rohre', water: ['#7a5a3a', '#b88a4a', '#f7dca0'],
    lamp: rgb('#ffb060'), plants: rgb('#ffb060'), ink: '#170f22', weather: 'dampf',
  },
  tiefe: {
    ambient: [0.3, 0.38, 0.6], haze: [0, 0.02, 0.04], vignette: 0.42, line: '#0a1230', deep: '#111c42', body: ['#26366a', '#33467e', '#445a94'], mark: '#1c2a58',
    cap: ['#1f7a8a', '#3cc4bc', '#b0fff0'], thick: 4, drip: 1.1, capGlow: 0.5, back: ['#101c44', '#1a2c5c', '#0b1434'], shape: 'pilze', water: ['#1b3a88', '#3f74c8', '#a8f0ff'],
    lamp: rgb('#ffd98a'), plants: rgb('#6ff0dc'), ink: '#060b20', weather: 'sporen',
  },
  himmel: {
    ambient: [0.74, 0.76, 0.98], haze: [0.02, 0.02, 0.05], vignette: 0.2, line: '#241f42', deep: '#3a3460', body: ['#6a6490', '#847da8', '#a39bc2'], mark: '#544e7a',
    cap: ['#2a7060', '#58ac74', '#cdf0a0'], thick: 6, drip: 1.3, capGlow: 0, back: ['#2a2f6a', '#4a4a92', '#1d2150'], shape: 'nacht', water: ['#3a5ab0', '#6a92e0', '#e0ecff'],
    lamp: rgb('#ffe0a0'), plants: rgb('#ffc0d8'), ink: '#141230', weather: 'wind',
  },
};
export const hex = (h: string): [number, number, number] => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
export const C = { white: rgb('#ffffff'), cream: rgb('#fff1dc'), gold: rgb('#ffd35c'), red: rgb('#ff5f73'), pink: rgb('#ff9bb5'), blue: rgb('#8fd0ff'), mint: rgb('#a9f5dd'), ember: rgb('#ffb060'), ink: rgb('#16182c'), violet: rgb('#c79bff'), brown: rgb('#b8855a'), tongue: rgb('#ff7f95'), tongueDark: rgb('#c23f66'), glow: rgb('#ffe28a') };
