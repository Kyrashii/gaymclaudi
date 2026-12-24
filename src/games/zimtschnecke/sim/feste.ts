/** One feast per place: a paid extra day with a rule of its own and three medals. */
import type { FurnitureId, PlaceId } from './data';

export interface Feast {
  name: string; rule: string; about: string;
  /** Guests compared with a normal day. */
  crowd: number; patience: number; eat: number;
  /** Guests per wave; 0 spreads them out. */
  wave: number;
  /** A whole wave wants the same. */
  same?: boolean;
  /** Orders fade from the slips. */
  dark?: boolean;
  flow?: number; kids?: boolean;
  prize: FurnitureId;
}
export const FEASTS: Record<PlaceId, Feast> = {
  wald: { name: 'Pilzmarkt', rule: 'Gäste kommen in großen Gruppen', about: 'Der ganze Wald hat Körbe dabei. Und Hunger.', crowd: 1.75, patience: 0.95, eat: 0.6, wave: 4, prize: 'pokal_wald' },
  bucht: { name: 'Wettschwimmen', rule: 'Alle haben es sehr eilig', about: 'Zwischen zwei Runden passt genau ein Happen.', crowd: 1.75, patience: 0.62, eat: 0.4, wave: 0, prize: 'pokal_bucht' },
  stadt: { name: 'Laternennacht', rule: 'Bestellungen verblassen. Zettel antippen macht Licht', about: 'Für eine Nacht brennen nur die Laternen.', crowd: 1.5, patience: 0.8, eat: 0.6, wave: 0, dark: true, prize: 'pokal_stadt' },
  berg: { name: 'Hüttengaudi', rule: 'Jede Gruppe bestellt genau das Gleiche', about: 'Was der Erste nimmt, nehmen alle.', crowd: 1.7, patience: 0.72, eat: 0.5, wave: 4, same: true, prize: 'pokal_berg' },
  sterne: { name: 'Schnuppennacht', rule: 'Der Zimtzauber lädt dreimal so schnell', about: 'Es regnet Sterne, und jeder will zusehen.', crowd: 2.7, patience: 0.42, eat: 0.4, wave: 0, flow: 3, prize: 'pokal_sterne' },
  blueten: { name: 'Familienfest', rule: 'Nur Schneckenkinder, und jedes isst dreimal', about: 'Zimtas Verwandtschaft kommt vollzählig.', crowd: 0.8, patience: 0.42, eat: 0.35, wave: 0, kids: true, prize: 'pokal_blueten' },
};
export const FEAST_LEVEL = 5, FEAST_LENGTH = 92;
export const feastCost = (level: number) => Math.round((80 + level * level * 6) / 10) * 10;
/** Share of the possible points for bronze, silver and gold. */
export const MEDALS = [0.5, 0.72, 0.9];
export const MEDAL_NAMES = ['Keine Medaille', 'Bronze', 'Silber', 'Gold'];
export const medalOf = (share: number) => MEDALS.filter((m) => share >= m).length;
/** Points won out of all that can still be won, 0 to 1. Every order brings up to four. */
export const feastShare = (s: { points?: number; due?: number }, left: number) => (s.points ?? 0) / (4 * Math.max(1, (s.due ?? 0) + left));
