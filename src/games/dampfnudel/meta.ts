import type { GameMeta } from '@kit/game';

// The shelves come with the new home page; spread in, they do no harm before that.
const shelf = { shelf: 'knobeln', genre: 'Gleispuzzle' };

export default {
  ...shelf,
  title: 'Dampfnudel',
  tagline: 'Sieben Jahre Verspätung, aber jetzt geht es los',
  about: 'Lokführerin Schlummer ist eine Siebenschläferin und hat sieben Jahre verschlafen. Zieh mit dem Finger Gleise, sammle alle Wartenden ein und bring sie vor ihre Haustür. 120 Stationen in acht Landschaften, jeden Tag eine neue Fahrt, ein Stellwerk mit Weichen und ein eigenes Tal zum Bauen.',
  added: '2026-12-25',
  colors: { night: '#4a3a66', glow: '#ffb45c' },
  facts: ['Mit einem Finger', 'Kein Zeitdruck auf der Strecke', 'Eigenes Eisenbahntal'],
  cover: { frames: 6, fps: 6 },
  view: { short: 216 },
} satisfies GameMeta;
