export type RunId = 'dorf' | 'wald' | 'see' | 'duenen' | 'schnee';
export interface Course {
  name: string; text: string;
  /** Where the runner lines up, then every gate, in tiles. The last one is the finish. */
  start: [number, number]; gates: [number, number][];
  /** Seconds for gold, silver and bronze. */
  par: [number, number, number];
}
const twice = (lap: [number, number][]) => [...lap, ...lap];
/** Five races, one for each corner of the valley, two laps each. */
export const RUNS: Record<RunId, Course> = {
  dorf: { name: 'Dorfrunde', text: 'Zweimal um alle Häuser', start: [50, 83], gates: twice([[44, 82], [42, 88], [45, 95], [52, 93], [58, 94], [56, 88], [60, 83], [52, 82]]), par: [21.5, 26, 34] },
  wald: { name: 'Wurzelweg', text: 'Durch den Flüsterwald und zurück', start: [18, 51], gates: twice([[16, 57], [17, 62], [21, 64], [27, 61], [28, 57], [21, 63], [15, 59], [19, 52]]), par: [21, 25.5, 33] },
  see: { name: 'Mühlensteg', text: 'Über den Steg zur Mühle', start: [77, 67], gates: twice([[81, 69], [87, 66], [87, 59], [89, 55], [87, 60], [86, 70], [78, 70], [75, 63]]), par: [23.5, 28, 36] },
  duenen: { name: 'Heißer Sand', text: 'Zwischen Kakteen und Krabben', start: [88, 95], gates: twice([[83, 93], [77, 92], [76, 87], [79, 93], [86, 91], [91, 87], [93, 92], [89, 96]]), par: [17.5, 21.5, 29] },
  schnee: { name: 'Schlitterbahn', text: 'Quer über das Eis', start: [54, 22], gates: twice([[50, 20], [47, 16], [53, 12], [58, 14], [66, 16], [72, 18], [64, 20], [55, 21]]), par: [28.5, 34, 43] },
};
export const RUN_IDS = Object.keys(RUNS) as RunId[];
/** 3 is gold, 1 bronze, 0 too slow. */
export const medal = (id: RunId, time: number) => 3 - Math.min(3, RUNS[id].par.findIndex((p) => time <= p + 1e-6) < 0 ? 3 : RUNS[id].par.findIndex((p) => time <= p + 1e-6));
