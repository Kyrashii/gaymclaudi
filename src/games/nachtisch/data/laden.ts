import type { Help } from '../sim/world';

export interface Cap { id: string; name: string; price: number; ramp: string[] }
export const CAPS: Cap[] = [
  { id: 'blau', name: 'Mitternachtsblau', price: 0, ramp: [] },
  { id: 'rot', name: 'Himbeerrot', price: 30, ramp: ['#6b1f3a', '#9e2f48', '#e0485a', '#f57f7f', '#ffb8a8'] },
  { id: 'gruen', name: 'Pistazie', price: 45, ramp: ['#1f4f45', '#2f7a58', '#55b06a', '#8fd488', '#cdf2b0'] },
  { id: 'gelb', name: 'Zitronenfalter', price: 60, ramp: ['#7a4a1f', '#b8752a', '#f0b43a', '#ffd76a', '#fff0b0'] },
  { id: 'lila', name: 'Fliederschaum', price: 80, ramp: ['#432a6b', '#66419e', '#9a68d8', '#c398f0', '#e6cbff'] },
  { id: 'nacht', name: 'Schwarze Katze', price: 110, ramp: ['#17141f', '#26223a', '#3a3554', '#565078', '#8078a5'] },
  { id: 'rosa', name: 'Zuckerwatte', price: 140, ramp: ['#8a3a66', '#bf5a8a', '#ff94bc', '#ffbad4', '#ffe0ec'] },
  { id: 'gold', name: 'Goldbommel', price: 260, ramp: ['#6b3f12', '#a86a1a', '#ffc62e', '#ffe57a', '#fffbd0'] },
];
export const CUPS = [
  { name: 'Omas Lieblingstasse', price: 0 }, { name: 'Dippender Becher', price: 25 }, { name: 'Fingerhut', price: 40 }, { name: 'Blumentopf', price: 55 }, { name: 'Sternenbecher', price: 75 }, { name: 'Krone, umgedreht', price: 150 }, { name: 'Zylinder', price: 120 }, { name: 'Teetasse', price: 90 },
];
export const HELPS: { id: Help; name: string; text: string; price: number }[] = [
  { id: 'nase', name: 'Gute Nase', text: 'Du siehst die Wege der Aufpasser als Punkte auf dem Boden.', price: 35 },
  { id: 'socken', name: 'Wollsocken', text: 'Rennen und knarzende Dielen sind viel leiser.', price: 60 },
  { id: 'murmel', name: 'Murmelbeutel', text: 'Drei Murmeln pro Wohnung. Du spuckst zuerst die Murmeln.', price: 80 },
  { id: 'backen', name: 'Gummibacken', text: 'Volle Backen machen kaum noch langsam und laut.', price: 110 },
  { id: 'knopf', name: 'Glücksknopf', text: 'Wer dich zuerst entdeckt, glaubt seinen Augen nicht.', price: 160 },
];
export const BOONS: { id: Help | 'herz'; name: string; text: string }[] = [
  ...HELPS,
  { id: 'flink', name: 'Flinke Pfoten', text: 'Du rennst ein gutes Stück schneller.' },
  { id: 'schummer', name: 'Müde Augen', text: 'Alle Aufpasser sehen weniger weit.' },
  { id: 'herz', name: 'Warmer Kakao', text: 'Ein Herz mehr für diese Nacht.' },
];
