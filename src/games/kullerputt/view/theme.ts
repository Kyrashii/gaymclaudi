import type { WorldId } from '../sim/course';
import type { Mood } from './gl';

export interface Theme {
  mood: Mood;
  felt: string; ice: string; sand: string; cream: string; wood: string;
  curb: [string, string]; skirt: string;
  land: [string, string]; rock: string[]; water: string;
  flag: string;
  /** Colours for flowers, sprinkles, lamps and the like. */
  bits: string[];
  lamp?: string;
  /** Pipes are open tracks, and curbs carry small lights. */
  coaster?: boolean;
}

const base = { ice: '#b9e6f5', sand: '#f0d9a0', cream: '#fff3ea', wood: '#c9925f', water: '#5cc7e0' };
export const THEMES: Record<WorldId, Theme> = {
  wiese: {
    ...base, felt: '#7ccb5f', curb: ['#f6e7cb', '#e5795f'], skirt: '#a9714f', land: ['#a5d66a', '#8cc75f'], rock: ['#b98358', '#9a6a51', '#7d5550', '#5f4350'], flag: '#ff6b6b', bits: ['#ff8fb3', '#ffd34f', '#ffffff', '#b79bff'],
    mood: { sky: ['#8fd8f2', '#d9f4ec'], cloud: '#ffffff', stars: 0, sun: '#ffffff', half: '#e0e8de', shade: '#8397bb', outline: '#5a4a6e', light: [-0.55, 0.78, 0.42] },
  },
  zucker: {
    ...base, felt: '#ffb7cd', sand: '#e6b37a', wood: '#d79a5e', curb: ['#fff6ee', '#f2708f'], skirt: '#d98c5a', land: ['#ffe9c9', '#ffdcb5'], rock: ['#fff1df', '#c97b52', '#ffe3c2', '#a85d48'], water: '#a8643f', flag: '#7fd8c4', bits: ['#7fd8c4', '#ffd45e', '#ff7fa5', '#a98bff', '#ff9d5c'],
    mood: { sky: ['#f9b6d3', '#fff0d6'], cloud: '#ffffff', stars: 0, sun: '#ffffff', half: '#f3e0e6', shade: '#b48dbb', outline: '#8a4668', light: [-0.5, 0.8, 0.45] },
  },
  lagune: {
    ...base, felt: '#8fd672', wood: '#dba56a', curb: ['#fff3d8', '#3fa7b8'], skirt: '#b57b50', land: ['#f8e2ab', '#f0d495'], rock: ['#d9b57c'], water: '#3fbfd6', flag: '#ff8a4c', bits: ['#ff9d8a', '#ffffff', '#ffcf5c', '#ff7fb0'],
    mood: { sky: ['#3fbfd6', '#3fbfd6'], cloud: '#ffffff', stars: 0, sun: '#ffffff', half: '#e6e9d8', shade: '#8aa0c4', outline: '#4a4f7c', light: [0.5, 0.8, 0.4] },
  },
  spuk: {
    ...base, felt: '#7a78c9', ice: '#a9b8f0', sand: '#8d7aa0', wood: '#9a6f7e', curb: ['#cfc3ee', '#6b4d94'], skirt: '#5d477f', land: ['#5f7a8f', '#536c86'], rock: ['#5a4a7a', '#4a3d6b', '#3b315a', '#2e2749'], water: '#6fd48f', flag: '#ffb347', bits: ['#ff9d4c', '#8ef0b0', '#d59bff'], lamp: '#ff9d3c',
    mood: { sky: ['#251f4d', '#51407f'], cloud: '#6a569a', stars: 0.9, sun: '#cdd3ff', half: '#a3a6e2', shade: '#6d6ab2', outline: '#2c2350', light: [0.45, 0.78, 0.45] },
  },
  frost: {
    ...base, felt: '#a3dcc8', ice: '#9fdcf2', sand: '#ffffff', wood: '#b98566', curb: ['#ffffff', '#6fa3dc'], skirt: '#7f9fd0', land: ['#fbfdff', '#e9f3fc'], rock: ['#cfe2f5', '#9fbbe2', '#7d97cc', '#6179b3'], water: '#5fb4e0', flag: '#ff6f91', bits: ['#ff6f91', '#ffd34f', '#7fd0ff'],
    mood: { sky: ['#8bb9ee', '#e8dcf7'], cloud: '#ffffff', stars: 0, sun: '#ffffff', half: '#dfe8fa', shade: '#93a6da', outline: '#4b5a96', light: [-0.5, 0.74, 0.5] },
  },
  sterne: {
    ...base, felt: '#52aca4', ice: '#8fd8f0', sand: '#b8a8d8', wood: '#8a94c4', curb: ['#e8ecff', '#ff8f5c'], skirt: '#6a6aa8', land: ['#a79cc9', '#978cbd'], rock: ['#83779f', '#6b608c', '#554c78', '#403a63'], water: '#7fe0d0', flag: '#7ff0d8', bits: ['#7ff0d8', '#ffcf5c', '#ff8fc4', '#8fb4ff'], lamp: '#6fd8ff',
    mood: { sky: ['#16143a', '#3c2a68'], cloud: '#553a86', stars: 1, sun: '#eef0ff', half: '#bcbfee', shade: '#7776b8', outline: '#241d4c', light: [0.5, 0.76, 0.45] },
  },
  spiel: {
    ...base, felt: '#7db4ec', ice: '#c4ecf7', sand: '#ecd3a4', wood: '#d6a06a', curb: ['#fff1d6', '#ef6a5a'], skirt: '#c98a5c', land: ['#f9d189', '#f4c474'], rock: ['#e0695c', '#4d9ccb', '#f0bd52', '#66b98a'], water: '#6fd0e8', flag: '#ffcf4a', bits: ['#ff7f8f', '#5fc9a8', '#ffcf4a', '#a88bf0', '#ff9d5c'],
    mood: { sky: ['#f7a987', '#ffe6bf'], cloud: '#ffd3a6', stars: 0, sun: '#fffaf0', half: '#f3dfd6', shade: '#b18db0', outline: '#6b3f5e', light: [-0.5, 0.78, 0.45] },
  },
  schloss: {
    ...base, felt: '#c39be8', ice: '#cfeaff', sand: '#f3dcb4', wood: '#cf9a6c', curb: ['#fffaf0', '#f2b84e'], skirt: '#b48bc9', land: ['#fff7fb', '#fbe6f3'], rock: ['#ffe6f3', '#f2cdea', '#d8b5ec', '#b7a2e6'], water: '#7cc8f0', flag: '#f0588a', bits: ['#f0588a', '#ffcf4a', '#6fb8f5', '#7fd8b4'],
    mood: { sky: ['#93aef5', '#ffd3e4'], cloud: '#fff4fa', stars: 0.12, sun: '#fffdf8', half: '#efe0f2', shade: '#a78fd0', outline: '#5f4488', light: [-0.5, 0.78, 0.45] },
  },
  rummel: {
    ...base, felt: '#dc5f78', ice: '#a9d4f5', sand: '#e8c08a', wood: '#c98a62', curb: ['#fff0c4', '#4f66c8'], skirt: '#5a4a9a', land: ['#7a6bb0', '#6e60a4'], rock: ['#5f5096', '#504383', '#42376f', '#352c5b'], water: '#5fb8e0', flag: '#ffcf4a', bits: ['#ffcf4a', '#6fd8e8', '#ff8fb8', '#8fe0a0'], lamp: '#ffb85c', coaster: true,
    mood: { sky: ['#2a2460', '#e0709a'], cloud: '#a85a9a', stars: 0.7, sun: '#fff2e0', half: '#cbb6dc', shade: '#8a74b8', outline: '#2c1f4e', light: [-0.5, 0.76, 0.45] },
  },
};
