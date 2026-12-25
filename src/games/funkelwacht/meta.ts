import type { GameMeta } from '@kit/game';

export default {
  title: 'Funkelwacht',
  tagline: 'Eine kleine Laterne gegen die lange Nacht',
  shelf: 'flink', genre: 'Überleben',
  about: 'Die Lichter sind aus und die Grummel sind los. Lauf mit einem Daumen durch sechs verzauberte Orte, zünde Laternen an, sammle die Zeilen eines Schlaflieds, such dir Träume aus und bau dir aus Funken, Rüben und Glühwürmchen dein eigenes Leuchten. Wer oft genug eingeschlafen ist, wird dein Freund und kommt mit.',
  added: '2026-12-23',
  colors: { night: '#1d1a38', glow: '#ffc14f' },
  facts: ['Ein Daumen reicht', '8 Minuten pro Nacht', 'Merkt sich deinen Lauf'],
  cover: { frames: 6, fps: 6 },
  view: { short: 216 },
} satisfies GameMeta;
