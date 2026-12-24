/** What the workshop offers: the letter in a sketch, its name and a sprite to show it. */
export interface Brick { ch: string; name: string; look: [sheet: string, clip: string]; big?: number }
export const BRICKS: Brick[] = [
  { ch: '.', name: 'Wiese', look: ['', ''] }, { ch: '~', name: 'Wasser', look: ['', ''] }, { ch: ' ', name: 'Weg damit', look: ['', ''] },
  { ch: '@', name: 'Kalb', look: ['kalb', 'idle'] }, { ch: 'x', name: 'Pfütze', look: ['pfuetze', 'awake'], big: 1.2 }, { ch: '*', name: 'Mondklee', look: ['klee', 'idle'], big: 1.2 },
  { ch: '1', name: 'Niedrig', look: ['weide-1', 'idle'] }, { ch: '2', name: 'Mittel', look: ['weide-2', 'idle'], big: 0.85 }, { ch: '3', name: 'Hoch', look: ['weide-3', 'idle'], big: 0.65 },
  { ch: 'a', name: 'Kiste', look: ['kiste', 'idle'] }, { ch: 'b', name: 'Kanne', look: ['kanne', 'idle'], big: 0.85 }, { ch: 'f', name: 'Blume', look: ['sonnenblume', 'up'], big: 0.85 },
  { ch: 'o', name: 'Bohne', look: ['bohne', 'h1'] }, { ch: 'c', name: 'Katze', look: ['katze', 'sit'], big: 1.2 }, { ch: '=', name: 'Tor', look: ['tor', 'shut'] },
  { ch: 's', name: 'Sonnenrune', look: ['sonnenrune', 'on'], big: 1.2 }, { ch: 'm', name: 'Mondrune', look: ['mondrune', 'on'], big: 1.2 },
  { ch: 'Z', name: 'Kristall ╱', look: ['kristall-1', 'dim'], big: 1.1 }, { ch: 'N', name: 'Kristall ╲', look: ['kristall-2', 'dim'], big: 1.1 }, { ch: 'h', name: 'Mondloch', look: ['loch-1', 'open'], big: 1.2 },
];
