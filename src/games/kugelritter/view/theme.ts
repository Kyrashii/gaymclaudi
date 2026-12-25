import { rgb, type Rgb } from '@kit';
import type { TableId } from '../sim/table';

export type Tone = readonly string[];
export interface Theme {
  /** Floor from dark to light, then specks. */
  floor: Tone; fleck: Tone;
  /** Tops of the walls, their rim and the side that faces the player. */
  top: Tone; rim: [string, string]; side: [string, string];
  wire: [string, string, string]; rubber: [string, string, string];
  /** Flippers: rim, body, bolt. */
  paddle: [string, string, string];
  ambient: Rgb; haze: Rgb; lamp: Rgb; clear: Rgb;
  /** Colour of ordinary arrows, wanted ones are always gold. */
  arrow: Rgb; rail: [string, string, string];
}

export const THEMES: Record<TableId, Theme> = {
  wald: {
    floor: ['#3a6b52', '#467a57', '#54885b', '#66985f'], fleck: ['#8db56a', '#315c4b', '#f2e3a0', '#e79ab0'], top: ['#2a5a4c', '#357055', '#458660', '#62a06a'], rim: ['#a6cf7d', '#1f4643'], side: ['#8a5f4c', '#5f4044'],
    wire: ['#e2c493', '#b58a63', '#6e4c48'], rubber: ['#ffb1a0', '#e0637a', '#8d3a5c'], paddle: ['#e0637a', '#fff0d8', '#8d3a5c'], ambient: [0.84, 0.82, 0.92], haze: [0.05, 0.05, 0.02], lamp: rgb('#ffe0a0'), clear: rgb('#1f4643'), arrow: rgb('#d9f29a'), rail: ['#f0d6a4', '#a87b58', '#7a5548'],
  },
  teich: {
    floor: ['#2f6f96', '#3a80a6', '#4893b4', '#5aa6c0'], fleck: ['#a5dbe2', '#28608a', '#d8f4ee', '#7fc4d2'], top: ['#4c8a62', '#5e9c68', '#79b072', '#9cc77f'], rim: ['#d3e59a', '#2c5f5c'], side: ['#c29a6e', '#86685c'],
    wire: ['#d6e8a8', '#8bb56e', '#3f7058'], rubber: ['#ffd9e6', '#f08fb4', '#9c4d80'], paddle: ['#f08fb4', '#fff6ee', '#9c4d80'], ambient: [0.84, 0.88, 0.98], haze: [0.03, 0.05, 0.06], lamp: rgb('#fff2c0'), clear: rgb('#1d4a55'), arrow: rgb('#c8fff0'), rail: ['#e0fbff', '#8fd0e0', '#4c8fae'],
  },
  uhr: {
    floor: ['#6d4a48', '#7d5750', '#8d6658', '#9c7561'], fleck: ['#d8a860', '#5a3b40', '#f2cf86', '#b98a62'], top: ['#4a4468', '#5a5380', '#6b6496', '#8179ac'], rim: ['#f0c469', '#332d50'], side: ['#c58b4a', '#7f5342'],
    wire: ['#ffe29a', '#d9a04c', '#80533f'], rubber: ['#b5e6e0', '#5fb3b0', '#2f6a78'], paddle: ['#d9a04c', '#fff0cc', '#80533f'], ambient: [0.84, 0.78, 0.86], haze: [0.06, 0.045, 0.02], lamp: rgb('#ffdc94'), clear: rgb('#2a2546'), arrow: rgb('#ffe0a0'), rail: ['#ffe9ac', '#d9a04c', '#8a5a40'],
  },
  spuk: {
    floor: ['#3b3560', '#463f70', '#544c82', '#645b94'], fleck: ['#8f84c4', '#2f2a50', '#c9b8f0', '#e79ac8'], top: ['#565a80', '#666b92', '#7a80a6', '#989dbf'], rim: ['#c3c8e2', '#35365a'], side: ['#6a5a86', '#403862'],
    wire: ['#d6d2f0', '#928bc0', '#4a4478'], rubber: ['#bff5d8', '#63c9a4', '#2f7478'], paddle: ['#8d62c9', '#f4ecff', '#503a88'], ambient: [0.62, 0.62, 0.92], haze: [0.05, 0.03, 0.07], lamp: rgb('#ffc890'), clear: rgb('#262244'), arrow: rgb('#b8ffd8'), rail: ['#e8dcff', '#a08cd8', '#5c4a98'],
  },
  drache: {
    floor: ['#4a3448', '#583d4e', '#674856', '#775560'], fleck: ['#a87068', '#3a2a40', '#ffb060', '#c98a78'], top: ['#6a4a58', '#7c5862', '#91696c', '#ac8478'], rim: ['#e0b08c', '#402c42'], side: ['#8a4a48', '#542f44'],
    wire: ['#ffd0a0', '#d98a5a', '#7a4448'], rubber: ['#ffd79a', '#f29a4a', '#a04a44'], paddle: ['#e8693f', '#ffeccc', '#8f3340'], ambient: [0.74, 0.68, 0.84], haze: [0.08, 0.035, 0.02], lamp: rgb('#ffb870'), clear: rgb('#2c1e34'), arrow: rgb('#ffd8a0'), rail: ['#ffdf9a', '#f08a4a', '#8f3f44'],
  },
  himmel: {
    floor: ['#4a4a8e', '#5a55a0', '#7263b0', '#8f74bc'], fleck: ['#ffe9a8', '#3c3d7c', '#ffffff', '#f2a8cf'], top: ['#dcb6de', '#eccbe4', '#f8dfea', '#fff4f2'], rim: ['#ffffff', '#a585c4'], side: ['#c9a0d8', '#8468ae'],
    wire: ['#fff0b8', '#f0bf62', '#a8688a'], rubber: ['#ffd9ee', '#f58ab8', '#a04c90'], paddle: ['#ffc24f', '#fffaf0', '#b0627c'], ambient: [0.84, 0.8, 0.94], haze: [0.05, 0.03, 0.06], lamp: rgb('#ffe9b8'), clear: rgb('#a585c4'), arrow: rgb('#d5e4ff'), rail: ['#fff0b8', '#ffc24f', '#c07898'],
  },
};
export const GOLD = rgb('#ffd45e'), CREAM = rgb('#fff3d6'), INK = rgb('#1a1230'), ROSE = rgb('#ff7f96'), MINT = rgb('#a5f5d8'), SKY = rgb('#9fdcff'), WHITE = rgb('#ffffff'), VIOLET = rgb('#c79cff'), EMBER = rgb('#ff9040');
