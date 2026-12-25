import type { GameMeta } from '@kit/game';

export default {
  title: 'Café Zimtschnecke',
  tagline: 'Ein Café auf dem Rücken einer Riesenschnecke',
  shelf: 'gemuetlich', genre: 'Café führen',
  about: 'Nelke backt, Zimta kriecht, und überall warten hungrige Gäste. Gieß Kaffee bis zum Strich, wende Waffeln, rühr Pudding und richte dein Café so ein, wie es dir gefällt. Fang ausgebüxte Küken, rette die Taler vor der Elster und kurier Zimtas Schluckauf. Hilf sechs Schneckenkindern, ihr eigenes kleines Café zu tragen. Erfinde deine eigene Haustorte und feiere an jedem Ort ein Fest. Und um Mitternacht kommen alle, die nicht schlafen können: Runde um Runde, bis keiner mehr kann. Sechs Orte, 30 Rezepte und 13 Stammgäste mit eigenen Geschichten.',
  added: '2026-12-23',
  colors: { night: '#4a2f3f', glow: '#ff9f7a' },
  facts: ['Alles mit dem Daumen', '2 bis 3 Minuten pro Tag', 'Merkt sich jeden Teller'],
  cover: { frames: 6, fps: 6 },
  view: { short: 210 },
} satisfies GameMeta;
