/**
 * Points for bronze, silver and gold. They come from the bot: silver is about its average, gold needs
 * what it is bad at (flying close, bursting foam into thick patterns). See balance.test.ts.
 */
export const MEDALS: Record<string, [number, number, number]> = {
  'staub-1': [36000, 72000, 120000],
  'staub-2': [34000, 68000, 110000],
  'staub-3': [54000, 110000, 180000],
  'staub-4': [36000, 72000, 120000],
  'milch-1': [24000, 48000, 79000],
  'milch-2': [33000, 66000, 110000],
  'milch-3': [45000, 90000, 150000],
  'milch-4': [48000, 97000, 160000],
  'rost-1': [23000, 47000, 77000],
  'rost-2': [34000, 69000, 110000],
  'rost-3': [51000, 100000, 170000],
  'rost-4': [110000, 250000, 350000],
  'tinte-1': [26000, 53000, 87000],
  'tinte-2': [40000, 81000, 130000],
  'tinte-3': [50000, 100000, 170000],
  'tinte-4': [72000, 140000, 250000],
  'kalk-1': [30000, 60000, 99000],
  'kalk-2': [91000, 180000, 300000],
  'kalk-3': [76000, 150000, 250000],
  'kalk-4': [89000, 180000, 300000],
  'loch-1': [77000, 150000, 250000],
  'loch-2': [110000, 200000, 350000],
  'loch-3': [140000, 250000, 450000],
  'loch-4': [170000, 350000, 550000],
};
/** The hard round pays more, so it asks for more. */
export const HARD = 2;
export const medalsOf = (id: string, hard: boolean) => MEDALS[id].map((n) => n * (hard ? HARD : 1)) as [number, number, number];
export const medalFor = (id: string, hard: boolean, score: number) => medalsOf(id, hard).filter((n) => score >= n).length;
