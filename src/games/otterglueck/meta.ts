import type { GameMeta } from '@kit/game';

export default {
  title: 'Otterglück',
  tagline: 'Angeln, segeln, Inseln finden',
  shelf: 'abenteuer', genre: 'Angeln und Segeln',
  about: 'Pelle erbt Omas Nussschale und ein halb leeres Logbuch. Segle durch sechs Meere, locke 72 Kreaturen an den Haken, bring sie ins Fischhotel und finde heraus, warum der Mondwal nicht mehr singt.',
  added: '2026-12-24',
  colors: { night: '#1d3557', glow: '#ff9466' },
  facts: ['Alles mit einem Daumen', '72 Kreaturen fürs Logbuch', 'Weiter, wann du willst'],
  cover: { frames: 6, fps: 6 },
  view: { short: 208 },
} satisfies GameMeta;
