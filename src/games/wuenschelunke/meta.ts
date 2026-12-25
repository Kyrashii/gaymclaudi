import type { GameMeta } from '@kit/game';

export default {
  title: 'Wünschelunke',
  tagline: 'Ganz unten im Wunschbrunnen',
  shelf: 'abenteuer', genre: 'Metroidvania',
  about: 'Am Grund des Wunschbrunnens stapeln sich Wünsche, die nie erfüllt wurden. Die kleine Unke Ulla will sie nach oben bringen. Eine große, zusammenhängende Welt mit sieben Gebieten: Mit jeder neuen Fähigkeit, von der Schnalzzunge bis zum Leuchtbauch, öffnen sich Wege, an denen du längst vorbeigekommen bist.',
  added: '2026-12-24',
  colors: { night: '#16283a', glow: '#ffc64a' },
  facts: ['Eine große Welt, 6 Bosse', 'Zwei Daumen, hoch oder quer', 'Speichert überall'],
  cover: { frames: 8, fps: 8 },
  view: { short: 240 },
} satisfies GameMeta;
