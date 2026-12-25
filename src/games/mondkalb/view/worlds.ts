import type { Rgb } from '@kit';

export interface Look {
  /** Prefix of the scenery sprites, `<id>-1` to `<id>-3`. */
  id: string;
  /** Two tones for the checker of cells, then fleck light and dark. */
  ground: [string, string, string, string];
  pattern: 'gras' | 'stroh' | 'pflaster' | 'schnee' | 'sand' | 'mond';
  cliff: [string, string, string];
  water: [string, string];
  sky: [string, string];
  shade: string;
  /** Dark sky with stars; texts above the board turn light. */
  night?: boolean;
  /** Tints of the butterflies, if any live here. */
  wings?: string[];
}

export const LOOKS: Look[] = [
  { id: 'weide', ground: ['#8fd06a', '#84c764', '#b4e681', '#6db45b'], pattern: 'gras', cliff: ['#b98058', '#9c6650', '#7c4f4b'], water: ['#62bfe6', '#8fdcf2'], sky: ['#8fd6f5', '#d9f3ee'], shade: '#5a62b8', wings: ['#ffffff', '#ffdf6e', '#ffb0cb'] },
  { id: 'hof', ground: ['#e3c878', '#d9bb6c', '#f3e09a', '#c09f58'], pattern: 'stroh', cliff: ['#c07f55', '#a2654e', '#814f4b'], water: ['#5fb6dc', '#8fd8ee'], sky: ['#9bd3ee', '#ffeec9'], shade: '#6a62b4', wings: ['#ffffff', '#ffb35c'] },
  { id: 'feld', ground: ['#a5d670', '#98cd69', '#c9eb8c', '#7fb85e'], pattern: 'gras', cliff: ['#a86f58', '#8d5750', '#6d454c'], water: ['#62bfe6', '#8fdcf2'], sky: ['#a7c9f7', '#ffe3e6'], shade: '#5d5fba', wings: ['#ffffff', '#ffb35c', '#c9a6ff'] },
  { id: 'stein', ground: ['#9cc795', '#90bc8d', '#bddcab', '#77a57f'], pattern: 'gras', cliff: ['#968fb0', '#7a7299', '#5e5780'], water: ['#5fb3d4', '#8ad6e6'], sky: ['#a9b8ee', '#e3e5fb'], shade: '#5257ab', wings: ['#c9e6ff', '#ffffff'] },
  { id: 'dorf', ground: ['#f0dcc2', '#e6cfb4', '#fbeeda', '#cfb29a'], pattern: 'pflaster', cliff: ['#d3936f', '#b27561', '#8d5b59'], water: ['#62bfe6', '#9be2f4'], sky: ['#9fd8f2', '#ffeadb'], shade: '#6b68bd', wings: ['#ffb0cb', '#ffffff'] },
  { id: 'garten', ground: ['#7cc172', '#71b56b', '#a5dd84', '#5a9d5f'], pattern: 'gras', cliff: ['#8d5f50', '#744a49', '#5a3b45'], water: ['#58b8d8', '#8adcec'], sky: ['#98dfe0', '#eafbd9'], shade: '#4c58a8', wings: ['#ffdf6e', '#ffb0cb', '#ffffff'] },
  { id: 'berg', ground: ['#e4eefb', '#d7e4f6', '#ffffff', '#b9cbe8'], pattern: 'schnee', cliff: ['#8c9bca', '#7180b3', '#586499'], water: ['#6cc0ea', '#a4e4f8'], sky: ['#7fb9f0', '#e6f3ff'], shade: '#6a77cf' },
  { id: 'abend', ground: ['#f0b58c', '#e6a682', '#ffd3a4', '#c98472'], pattern: 'sand', cliff: ['#b9627c', '#964d72', '#713d65'], water: ['#7f8fe0', '#a9b7f5'], sky: ['#8f7be0', '#ffc0a8'], shade: '#6a4fae' },
  { id: 'see', ground: ['#b5e3d6', '#a6d9cf', '#dcf7ea', '#83bdb9'], pattern: 'sand', cliff: ['#7e9cc4', '#6580ad', '#4e6391'], water: ['#4fb3dc', '#8fe0f0'], sky: ['#7fd4e6', '#ffe9dc'], shade: '#4d6ab8', wings: ['#ffb0cb', '#bfe4ff'] },
  { id: 'mond', ground: ['#d3cce8', '#c8c0e0', '#ebe6f8', '#a79dc9'], pattern: 'mond', cliff: ['#9a90c2', '#7c72a8', '#5f568c'], water: ['#5f7fd6', '#8fb4f0'], sky: ['#1c1a45', '#6a5bb0'], shade: '#4a47a0', night: true },
  { id: 'watte', ground: ['#ffdbe8', '#f8cfe0', '#fff1f5', '#e2a9cb'], pattern: 'schnee', cliff: ['#c9a6e6', '#ab8bd2', '#8a6fb8'], water: ['#7fc4ee', '#b4e6fa'], sky: ['#b9b4f4', '#ffe3ea'], shade: '#6f62bf', wings: ['#ffffff', '#ffdf6e', '#bfe4ff'] },
];
/** The light follows the side the sun stands on: midnight sun, morning, noon, evening. */
export const HOURS: Rgb[] = [[0.98, 0.97, 1.05], [1.05, 0.99, 0.97], [1.03, 1.02, 0.97], [1.07, 0.97, 0.87]];
