import type { GameMeta } from '@kit/game';

export default {
  title: 'Madame Maulwurf',
  tagline: 'Sie sieht fast nichts, aber die Zukunft sehr genau',
  shelf: 'gemuetlich', genre: 'Karten-Solitär',
  about: 'Mathilde Maulwurf fährt mit Omas Wagen durchs Land und legt den Leuten die Karten. Räum den Tisch in langen Ketten ab, back Glückskekse und finde heraus, was aus Golfball Golfi wird. Mit 104 Legungen an acht Orten, einer Tageskarte samt Horoskop, der Langen Nacht und sechs Klassikern im Salon.',
  added: '2026-12-25',
  colors: { night: '#2f2456', glow: '#ffcf5a' },
  facts: ['Mit einem Finger', 'Ohne Zeitdruck', 'Jede Legung geht auf'],
  cover: { frames: 6, fps: 6 },
  view: { pixel: false },
} satisfies GameMeta;
