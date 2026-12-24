/** What the calf can wear, and how many clovers it takes. `keiner` is the bare head. */
export const HATS = [
  { id: 'bluete', name: 'Blümchen', at: 4 }, { id: 'stroh', name: 'Strohhut', at: 10 }, { id: 'propeller', name: 'Propeller', at: 18 }, { id: 'party', name: 'Partyhut', at: 28 }, { id: 'frosch', name: 'Froschmütze', at: 40 },
  { id: 'zauber', name: 'Zauberhut', at: 52 }, { id: 'pilz', name: 'Pilzhut', at: 66 }, { id: 'krone', name: 'Krone', at: 80 }, { id: 'kapitaen', name: 'Kapitän', at: 95 }, { id: 'glas', name: 'Raumhelm', at: 110 },
] as const;
export type Hat = (typeof HATS)[number]['id'];
