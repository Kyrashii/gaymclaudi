import type { GameMeta } from '@kit/game';

export default {
  title: 'Nachtisch',
  tagline: 'Ein Hamster, zwei Backen, kein Mucks',
  shelf: 'abenteuer', genre: 'Schleichspiel',
  about: 'Hinter der Fußleiste wartet ein Restaurant auf Leckereien, und Hamster Bommel holt sie nachts aus den Wohnungen. Schleich an Kater, Saugroboter und Gespenst vorbei, versteck dich unterm Becher und spuck zur Not etwas aus, damit alle woanders hinschauen.',
  added: '2026-12-25',
  colors: { night: '#241838', glow: '#ffcf6e' },
  facts: ['30 Wohnungen auf sechs Etagen', 'Endlose Nachtschicht', 'Jede Wohnung ist ungesehen schaffbar'],
  cover: { frames: 6, fps: 6 },
  view: { short: 200 },
} satisfies GameMeta;
