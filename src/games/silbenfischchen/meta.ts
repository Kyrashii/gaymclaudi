import type { GameMeta } from '@kit/game';

export default {
  title: 'Silbenfischchen',
  tagline: 'Tausch einen Buchstaben, und die Welt ist eine andere',
  shelf: 'knobeln', genre: 'Wortspiel',
  about: 'Silbe wohnt in einem alten Aufklappbuch und hat im Schlaf Buchstaben genascht. Jetzt ist die HOSE eine ROSE und die Biene eine Birne. Tausch, steck, schüttel und kleb Buchstaben, bis jedes Satzzeichen bekommt, was es sich wünscht, und finde heraus, was der Esel damit zu tun hat.',
  added: '2026-12-24',
  colors: { night: '#5a3f78', glow: '#ffcb4d' },
  facts: ['96 Seiten in 9 Kapiteln', '320 Dinge zum Entdecken', 'Jeden Tag ein neues Tagesblatt', 'Endlose Wortleiter'],
  cover: { frames: 8, fps: 3 },
  view: { short: 216 },
} satisfies GameMeta;
