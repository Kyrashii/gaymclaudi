import type { GameMeta } from '@kit/game';

export default {
  title: 'Pfiffikus',
  tagline: 'Ein kleiner Teekessel macht Dampf',
  shelf: 'flink', genre: 'Hüpfspiel',
  about: 'Graf Espresso hat das Teefeuer gestohlen! Renn, hüpf und dampf mit Pfiffikus durch Krümelwiese, Honigwald, Zuckergletscher und Kakaovulkan bis hinauf in die Sahnewolken. Mit 30 Leveln, Goldlöffeln in geheimen Ecken, 25 verschlafenen Frühstücksgästen, fünf Bossen und einem Regal voller Teesorten.',
  added: '2026-12-23',
  colors: { night: '#3b2038', glow: '#ff8f86' },
  facts: ['30 Level, 5 Bosse', 'Zwei Daumen, hoch oder quer', 'Jeden Tag ein neuer Turm'],
  cover: { frames: 8, fps: 8 },
  view: { short: 240 },
} satisfies GameMeta;
