import type { GameMeta } from '@kit/game';

export default {
  title: 'Sternputzer',
  tagline: 'Ein Waschbär schrubbt den Himmel sauber',
  shelf: 'flink', genre: 'Weltraumflug',
  about: 'Der Nachthimmel ist völlig verdreckt! Flieg mit Wanda Waschbär im Waschzuber durch Staubgürtel, Milchstraße und Tintennebel, spritz Wollmäuse und Rostkrabben blitzblank und mach aus Dreckhagel lauter Sterne. 24 handgebaute Flüge, sechs Bosse und fünf Putzer, die sich alle anders fliegen.',
  added: '2026-12-24',
  colors: { night: '#1b1f45', glow: '#7fe3e0' },
  facts: ['Ein Daumen reicht', '24 Flüge, 6 Bosse, 5 Putzer', 'Jeden Tag ein neuer Tagesflug'],
  cover: { frames: 6, fps: 7 },
  view: { short: 212 },
} satisfies GameMeta;
