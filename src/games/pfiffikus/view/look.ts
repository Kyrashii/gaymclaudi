import { rgb, type Rgb } from '@kit';
import type { WorldId } from '../sim/level';

export interface Look {
  /** Sky from top to horizon. */
  sky: string[];
  ambient: Rgb; dark: Rgb; haze: Rgb; vignette: number;
  /** Rock: outline, deep, body dark to light, detail. */
  line: string; deep: string; body: [string, string, string]; mark: string;
  /** Icing on top, dark to light. */
  cap: [string, string, string]; capGlow: number; capThick: number;
  liquid: [string, string, string]; liquidGlow: number;
  /** Far rows: sheets, scroll speed, spacing, haze. */
  far: { sheets: string[]; speed: number; gap: number; lift: number; haze: number; tint: string; ground: string; alpha?: number; /** The ground ends in round cloud heads. */ puffy?: boolean }[];
  tall: string[]; low: string[]; grass: string[]; hang: string[];
  weather: 'pollen' | 'bienen' | 'schnee' | 'glut' | 'streusel';
  ink: string; steam: string;
}

export const LOOKS: Record<WorldId, Look> = {
  wiese: {
    sky: ['#6fb9e8', '#9ad3ec', '#c9e6e4', '#fbe3c0', '#ffd3b0'], ambient: [1, 1, 1], dark: [0.36, 0.34, 0.56], haze: [0.03, 0.025, 0.01], vignette: 0.1,
    line: '#7a4030', deep: '#b87843', body: ['#cf9352', '#e0ab66', '#efc381'], mark: '#a9683c', cap: ['#4fa060', '#79c96c', '#b4e68a'], capGlow: 0, capThick: 6,
    liquid: ['#b3264c', '#e0466a', '#ff9db0'], liquidGlow: 0.1,
    far: [
      { sheets: ['wiese-berg-1', 'wiese-berg-2'], speed: 0.14, gap: 150, lift: 74, haze: 0.62, tint: '#fbe0c4', ground: '#dfe3ae' },
      { sheets: ['wiese-berg-1', 'wiese-milchhaus', 'wiese-baum-2', 'wiese-berg-1', 'wiese-baum-1'], speed: 0.32, gap: 118, lift: 22, haze: 0.36, tint: '#f3eec0', ground: '#bfd993' },
    ],
    tall: ['wiese-baum-1', 'wiese-baum-2', 'wiese-korb'], low: ['wiese-ei-1', 'wiese-ei-2', 'wiese-erdbeere', 'wiese-hoernchen', 'wiese-ei-1'], grass: ['wiese-gras-1', 'wiese-gras-2'], hang: [],
    weather: 'pollen', ink: '#3b2038', steam: '#ffffff',
  },
  honig: {
    sky: ['#153f55', '#1f5a66', '#2f7a76', '#5aa283', '#d8c06a'], ambient: [0.9, 0.9, 0.9], dark: [0.32, 0.34, 0.46], haze: [0.07, 0.045, 0.01], vignette: 0.24,
    line: '#5a2c2c', deep: '#7a4530', body: ['#a8602f', '#c97f36', '#e5a342'], mark: '#8a4c2c', cap: ['#2f8a74', '#52b487', '#a5dd8d'], capGlow: 0, capThick: 5,
    liquid: ['#5b2a78', '#8a49a8', '#d79bf0'], liquidGlow: 0.2,
    far: [
      { sheets: ['honig-stamm-2', 'honig-stamm-1'], speed: 0.14, gap: 84, lift: 60, haze: 0.62, tint: '#5fa38c', ground: '#4f9083' },
      { sheets: ['honig-stamm-1', 'honig-stamm-2'], speed: 0.34, gap: 128, lift: 16, haze: 0.2, tint: '#8fc79c', ground: '#2b6a69' },
    ],
    tall: ['honig-baum-1', 'honig-baum-2', 'honig-wabe'], low: ['honig-topf', 'honig-pilz-1', 'honig-pilz-2', 'honig-farn', 'honig-farn'], grass: ['honig-gras-1', 'honig-gras-1', 'honig-gras-2'], hang: ['honig-stock'],
    weather: 'bienen', ink: '#1c2140', steam: '#fff6dd',
  },
  eis: {
    sky: ['#2b2f6e', '#4553a0', '#7a7fc9', '#c69fd6', '#ffc7cf'], ambient: [0.92, 0.94, 1], dark: [0.3, 0.36, 0.6], haze: [0.03, 0.035, 0.05], vignette: 0.16,
    line: '#3a4c8c', deep: '#6f8fd0', body: ['#86a8e0', '#a3c4ee', '#c4e0f8'], mark: '#7a9ad8', cap: ['#bcd4f2', '#eaf5ff', '#ffffff'], capGlow: 0.08, capThick: 7,
    liquid: ['#2f63b8', '#5a9be6', '#c6ecff'], liquidGlow: 0.25,
    far: [
      { sheets: ['eis-berg-1', 'eis-berg-2'], speed: 0.12, gap: 135, lift: 66, haze: 0.45, tint: '#b9b4e6', ground: '#a9b0e2' },
      { sheets: ['eis-berg-2', 'eis-baum-2', 'eis-baum-1', 'eis-berg-2', 'eis-baum-1'], speed: 0.3, gap: 84, lift: 20, haze: 0.22, tint: '#d3dcfa', ground: '#c1d2f4' },
    ],
    tall: ['eis-baum-1', 'eis-baum-2', 'eis-stange'], low: ['eis-haufen', 'eis-kristall', 'eis-mann', 'eis-haufen'], grass: ['eis-gras-1'], hang: [],
    weather: 'schnee', ink: '#232a5c', steam: '#ffffff',
  },
  kakao: {
    sky: ['#1f1233', '#3a1b40', '#6b2a48', '#b54a48', '#f2925a'], ambient: [0.82, 0.74, 0.8], dark: [0.36, 0.26, 0.4], haze: [0.07, 0.03, 0.01], vignette: 0.3,
    line: '#2e1426', deep: '#4a2434', body: ['#6a3638', '#824841', '#9c5c4a'], mark: '#55292f', cap: ['#c56a35', '#ee9d4a', '#ffd584'], capGlow: 0.12, capThick: 5,
    liquid: ['#a8401f', '#ee7a34', '#ffdd8a'], liquidGlow: 1,
    far: [
      { sheets: ['kakao-vulkan'], speed: 0.1, gap: 330, lift: 58, haze: 0.2, tint: '#a8485a', ground: '#5b2742' },
      { sheets: ['kakao-turm-1', 'kakao-stange-2', 'kakao-turm-2', 'kakao-stange-1'], speed: 0.3, gap: 92, lift: 16, haze: 0.42, tint: '#6b3048', ground: '#432038' },
    ],
    tall: ['kakao-stange-1', 'kakao-stange-2', 'kakao-fackel'], low: ['kakao-anis', 'kakao-brocken', 'kakao-mello', 'kakao-anis'], grass: ['kakao-gras-1'], hang: [],
    weather: 'glut', ink: '#1f1029', steam: '#ffe9d8',
  },
  sahne: {
    sky: ['#8f8fe0', '#b9a4ec', '#e3b4e6', '#ffc6d6', '#ffe6cc'], ambient: [1, 0.98, 1], dark: [0.4, 0.34, 0.6], haze: [0.04, 0.02, 0.04], vignette: 0.1,
    line: '#8a4a78', deep: '#c07aa6', body: ['#eba3bd', '#f6bccb', '#ffd6d8'], mark: '#d487ad', cap: ['#dcc3ea', '#fff3f3', '#ffffff'], capGlow: 0.06, capThick: 9,
    liquid: ['#ef8fb6', '#ffb7cf', '#fff2f6'], liquidGlow: 0.15,
    far: [
      { sheets: ['sahne-torte-1', 'sahne-torte-2'], speed: 0.12, gap: 170, lift: 66, haze: 0.5, tint: '#e9c4ea', ground: '#f3cfe6', puffy: true },
      { sheets: ['wolke-1', 'sahne-becher', 'wolke-2', 'wolke-1', 'wolke-2'], speed: 0.3, gap: 112, lift: 14, haze: 0.4, tint: '#f8d0e4', ground: '#fde6ee', puffy: true },
    ],
    tall: ['sahne-lolli-1', 'sahne-lolli-2', 'sahne-eis', 'sahne-schirm'], low: ['sahne-kirsche', 'sahne-macaron', 'sahne-himbeere', 'sahne-kirsche'], grass: ['sahne-streusel'], hang: [],
    weather: 'streusel', ink: '#4a2a5a', steam: '#ffffff',
  },
};
export const hex = (h: string): [number, number, number] => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
export const C = { white: rgb('#ffffff'), cream: rgb('#fff1dc'), gold: rgb('#ffd35c'), red: rgb('#ff5f78'), pink: rgb('#ff9bb5'), blue: rgb('#8fd0ff'), mint: rgb('#a9f5dd'), ember: rgb('#ffb060'), ink: rgb('#2b1d33'), violet: rgb('#c79bff'), brown: rgb('#c98645') };
