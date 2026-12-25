import type { GameMeta } from '@kit/game';

export default {
  title: 'Kugelritter',
  tagline: 'Ein Flipper-Abenteuer mit einer Assel in Rüstung',
  shelf: 'flink', genre: 'Flipper',
  about: 'Fünf Bosse haben die Krone in fünf Stücke gerissen. Ritter Rollo ist eine Assel, rollt sich zusammen und holt sie zurück! Schieß ihn mit den Flippern durch sechs dreistöckige Tische, erledige 36 Aufträge, such dir Gaben aus, befrei seine Geschwister und klopf bei Baron Buddel, Tante Quakula und Lotte, dem Drachen, an.',
  added: '2026-12-24',
  colors: { night: '#2b2148', glow: '#ffd45e' },
  facts: ['Zwei Daumen oder nur einer', '6 Tische, 36 Aufträge, 6 Bosse', '14 Gaben, Schmiede, 48 Wappen und jeden Tag eine neue Tagesrolle'],
  cover: { frames: 6, fps: 7 },
  view: { short: 208 },
} satisfies GameMeta;
