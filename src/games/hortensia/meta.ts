import type { GameMeta } from '@kit/game';

export default {
  title: 'Hortensia',
  tagline: 'Eine kleine Drachin hortet, was andere verlieren',
  shelf: 'gemuetlich', genre: 'Zusammenlegen',
  about: 'Hortensia mag kein Gold. Sie sammelt Socken, Teetassen und Glühwürmchenlampen. Leg gleiche Fundsachen zusammen, zünde lange Kettengluten und erfüll die Wünsche von vierzehn Besuchern. Richte acht Höhlenzimmer ein, brüte zwölf Drachenkinder aus und knack die Rätselkiste.',
  added: '2026-12-24',
  colors: { night: '#33264a', glow: '#ffb35c' },
  facts: ['Alles mit dem Daumen', 'Wartet nie auf dich, drängelt nie', 'Drachenkinder sammeln weiter, wenn du weg bist'],
  cover: { frames: 6, fps: 6 },
  view: { short: 210 },
} satisfies GameMeta;
