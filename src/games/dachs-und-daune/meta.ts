import type { GameMeta } from '@kit/game';

export default {
  title: 'Dachs & Daune',
  tagline: 'Kleine Ente löst große Fälle',
  shelf: 'abenteuer', genre: 'Detektivspiel',
  about: 'Wer hat den Mond angebissen? Und warum singt es unter der Bühne? Such mit der kleinen Daune und Herrn Dachs nach Spuren, dreh Beweise um, befrag die Leute von Unterlaub und merk, wenn jemand flunkert.',
  added: '2026-12-24',
  colors: { night: '#1d1a2e', glow: '#f2b45a' },
  facts: ['14 Fälle in zwei Bänden', 'Drei neue Knobelfälle jeden Tag', 'Ohne Zeitdruck, jederzeit unterbrechbar'],
  cover: { frames: 6, fps: 5 },
  view: { short: 216 },
} satisfies GameMeta;
