import type { GameMeta } from '@kit/game';

export default {
  title: 'Kugelritter',
  tagline: 'Ein Flipper-Abenteuer mit einer Assel in Rüstung',
  about: 'Fünf Bosse haben die Krone in fünf Stücke gerissen. Ritter Rollo ist eine Assel, rollt sich zusammen und holt sie zurück! Schieß ihn mit den Flippern durch fünf dreistöckige Tische, erledige 30 Aufträge, befrei seine Geschwister und klopf bei Baron Buddel, Tante Quakula und Lotte, dem Drachen, an.',
  added: '2026-12-24',
  colors: { night: '#2b2148', glow: '#ffd45e' },
  facts: ['Zwei Daumen oder nur einer', '5 Tische, 30 Aufträge, 5 Bosse', 'Rüstungen, Schmiede und 40 Wappen'],
  cover: { frames: 6, fps: 7 },
  view: { short: 208 },
} satisfies GameMeta;
