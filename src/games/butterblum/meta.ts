import type { GameMeta } from '@kit/game';

export default {
  title: 'Butterblum',
  tagline: 'Ein Tal, ein Beet und sieben gute Nachbarn',
  shelf: 'gemuetlich', genre: 'Bauernhof',
  about: 'Pip, die kleine Maus, erbt einen verwilderten Hof. Säe, gieße, angle und koche dich durch vier Jahreszeiten, zieh Küken groß, freunde dich mit dem ganzen Dorf an und weck den alten Butterblumenbaum wieder auf.',
  added: '2026-12-23',
  colors: { night: '#2f4a3c', glow: '#ffcf4a' },
  facts: ['Tippen oder ziehen', 'Ein Tag dauert 5 Minuten', 'Speichert von allein'],
  cover: { frames: 6, fps: 6 },
  view: { short: 216 },
} satisfies GameMeta;
