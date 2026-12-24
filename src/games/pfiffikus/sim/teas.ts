/** Teas from the shelf. Two of them fit into the kettle at once. */
export const TEAS = {
  hagebutte: { name: 'Hagebutte', text: 'Ein Herz mehr', price: 60 },
  honigbusch: { name: 'Honigbusch', text: 'Zucker kommt von allein zu dir', price: 80 },
  lavendel: { name: 'Lavendel', text: 'Sprung halten: sanft herabsegeln', price: 140 },
  salbei: { name: 'Salbei', text: 'Abstürze kosten kein Herz', price: 160 },
  ingwer: { name: 'Ingwer', text: 'Der Plumps schickt eine heiße Welle los', price: 220 },
  minze: { name: 'Pfefferminze', text: 'Zwei Dampfstöße in der Luft', price: 400 },
} as const;
export type TeaId = keyof typeof TEAS;
