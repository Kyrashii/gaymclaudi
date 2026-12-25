import type { GameMeta } from '@kit/game';

export default {
  title: 'Kuchenschlacht',
  tagline: 'Finger weg von der Torte!',
  shelf: 'taktik', genre: 'Tower Defense',
  about: 'Alle wollen ein Stück von der Torte, und keiner ist eingeladen. Stell Toaster, Honigtöpfe und Nussknacker an den Weg und mach Ameisen, Möwen und Bären satt, bevor sie sich bedienen. 25 Karten, 10 Küchengeräte mit je zwei Meisterwegen, 3 Köche, die du selbst losschickst, 5 Bosse, ein Endlosmodus mit 21 Geheimzutaten und jeden Tag ein neues Tagesgericht. Auf der Tortentour fährst du mit dem Kuchenmobil durchs Land, sammelst Mitbringsel und stellst dir unterwegs eine Küche zusammen, jedes Mal eine andere.',
  added: '2026-12-23',
  colors: { night: '#4a2138', glow: '#ff9fb4' },
  facts: ['Tower Defense', '25 Karten', 'Tortentour, jedes Mal anders', 'Jeden Tag ein Tagesgericht'],
  cover: { frames: 6, fps: 7 },
  view: { short: 212 },
} satisfies GameMeta;
