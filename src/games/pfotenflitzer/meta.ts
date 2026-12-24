import type { GameMeta } from '@kit/game';

export default {
  title: 'Pfotenflitzer',
  tagline: 'Acht Pfoten, acht Kisten, ein Pokal',
  about: 'Ein Kartrennen in 3D mit Krümel und seinen Freunden. Drifte durch fünfzehn Strecken von der Schafwiese bis zum Drachenberg, wirf mit Wollknäueln und Marmelade, sammle Mützen und hol dir alle Pokale. Ein Daumen reicht.',
  added: '2026-12-23',
  colors: { night: '#24406b', glow: '#ffd35c' },
  facts: ['Ein oder zwei Daumen', '15 Strecken, 5 Cups', 'Rennen dauern 2 Minuten'],
  cover: { frames: 6, fps: 8 },
  view: { pixel: false },
} satisfies GameMeta;
