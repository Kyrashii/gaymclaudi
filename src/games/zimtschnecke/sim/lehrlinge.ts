/**
 * Six young snails who want to carry a café like Zimta. One lives at every place the journey has
 * left behind; coins turn an empty shell into a tent, a hut and a real café, and each step helps at home.
 */
import type { PlaceId } from './data';

export const STAGES = ['Zelt', 'Bude', 'Café'] as const;
export type Perk = 'flow' | 'patience' | 'tips' | 'glow' | 'magic' | 'post';
export interface Pupil {
  name: string; about: string; costs: [number, number, number];
  perk: Perk; step: number; perkText(n: number): string;
  hello: string; says: [string, string, string];
}
const pct = (n: number, step: number) => `${Math.round(n * step * 100)} %`;
export const PUPILS: Record<PlaceId, Pupil> = {
  wald: { name: 'Moosi', about: 'Klein, grün und sehr entschlossen', costs: [250, 1800, 8000], perk: 'flow', step: 0.05, perkText: (n) => `Zimtzauber lädt ${pct(n, 0.05)} schneller`,
    hello: 'Tante Zimta? Ich bin Moosi. Wenn ich groß bin, will ich auch ein Café tragen!', says: ['Ein Zelt! Auf meinem Rücken! Es passt genau ein Gast rein. Er heißt Käfer.', 'Eine richtige Bude! Heute hatte ich eine Schlange. Drei Ameisen lang!', 'Ich bin jetzt ein Café. Ein echtes. Ich habe vor Freude fünf Zentimeter geschafft!'] },
  bucht: { name: 'Perla', about: 'Riecht immer ein bisschen nach Algen', costs: [600, 2800, 11000], perk: 'patience', step: 0.04, perkText: (n) => `Gäste warten ${pct(n, 0.04)} länger`,
    hello: 'Ich bin Perla. Kann ein Café auch schwimmen? Ich frage nur für mich.', says: ['Das Zelt ist aus altem Segel. Bei Wind bin ich schneller als eine Möwe!', 'Die Möwen klauen Kekse, aber sie sagen jetzt Bitte.', 'Mein Café hat Meerblick. Auf allen vier Seiten. Ich stand bei Ebbe zu weit draußen.'] },
  stadt: { name: 'Funzel', about: 'Schläft mit Licht, bäckt mit Licht', costs: [1200, 4500, 15000], perk: 'tips', step: 0.05, perkText: (n) => `${pct(n, 0.05)} mehr Trinkgeld`,
    hello: 'Pst, ich bin Funzel. In der Stadt ist es laut. Aber wenn es nach Zimt riecht, werden alle leise.', says: ['Mein Zelt leuchtet von innen! Die Motten sind meine ersten Stammgäste.', 'Jetzt steht mein Name an der Laterne. Falsch geschrieben, aber er leuchtet.', 'Gestern hat ein ganzes Orchester bei mir gegessen. Danach haben sie für mich gespielt.'] },
  berg: { name: 'Flöckchen', about: 'Friert nie, behauptet sie', costs: [2500, 7000, 19000], perk: 'glow', step: 0.08, perkText: (n) => `Gebäck bleibt ${pct(n, 0.08)} länger goldbraun`,
    hello: 'Ich bin Flöckchen und mir ist gar nicht kalt. Ich zittere nur aus Vorfreude.', says: ['Ein Zelt mit Ofen! Jetzt zittere ich nur noch montags.', 'Die Pinguine rutschen bis vor meine Tür. Manchmal auch hindurch.', 'Ganz oben auf dem Berg brennt Licht. Das bin ich!'] },
  sterne: { name: 'Schnuppi', about: 'Ist vermutlich vom Himmel gefallen', costs: [6000, 12000, 25000], perk: 'magic', step: 1, perkText: (n) => `Zimtzauber hält ${n} ${n > 1 ? 'Sekunden' : 'Sekunde'} länger`,
    hello: 'Hallo. Ich heiße Schnuppi. Ich habe euch von oben kommen sehen. Hier ist eigentlich alles oben.', says: ['Durch das Loch im Zelt sehe ich vier Sterne. Ich habe es extra nicht geflickt.', 'Meine Bude schwebt ein kleines bisschen. Der Tee auch.', 'Doktor Uhuru hat mein Café als neuen Stern eingetragen. Es hat jetzt eine Nummer!'] },
  blueten: { name: 'Knospe', about: 'Zimtas kleinste Nichte', costs: [9000, 16000, 32000], perk: 'post', step: 0.1, perkText: (n) => `Postpakete bringen ${pct(n, 0.1)} mehr`,
    hello: 'Tante Zimta! Ich habe den Brief geschrieben! Darf ich jetzt auch? Bitte, bitte?', says: ['Mein Zelt blüht! Mama sagt, das soll so sein.', 'Alle Hummeln kennen meine Bude. Sie bringen den Honig gleich selbst mit.', 'Tante, schau! Ich trage ein Café. Genau wie du!'] },
};
export type Pupils = Partial<Record<PlaceId, number>>;
/** What they send home every evening: a share of what went into them. */
export const pocketMoney = (p: Pupils) => (Object.entries(p) as [PlaceId, number][]).reduce((sum, [id, n]) => sum + Math.round(PUPILS[id].costs.slice(0, n).reduce((a, b) => a + b, 0) * 0.008), 0);
export const perkOf = (p: Pupils | undefined, perk: Perk) => (Object.keys(PUPILS) as PlaceId[]).reduce((n, id) => n + (PUPILS[id].perk === perk ? (p?.[id] ?? 0) * PUPILS[id].step : 0), 0);
