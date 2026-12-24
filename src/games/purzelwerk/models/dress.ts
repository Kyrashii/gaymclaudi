/** What Purzel can wear on his spines, and how many berries it takes. */
export const DRESS = [
  { id: 'gans', name: 'Gänseblümchen', at: 0 }, { id: 'blatt', name: 'Ahornblatt', at: 10 }, { id: 'bonbon', name: 'Bonbon', at: 25 }, { id: 'schirm', name: 'Eisschirmchen', at: 45 }, { id: 'stern', name: 'Keksstern', at: 70 },
  { id: 'schleife', name: 'Schleife', at: 100 }, { id: 'fliegen', name: 'Glückspilz', at: 130 }, { id: 'kerze', name: 'Kerzchen', at: 160 }, { id: 'herz', name: 'Herzkissen', at: 195 }, { id: 'krone', name: 'Goldkrone', at: 225 }, { id: 'schnee', name: 'Schneeflocke', at: 250 },
] as const;
export type Dress = (typeof DRESS)[number]['id'];
