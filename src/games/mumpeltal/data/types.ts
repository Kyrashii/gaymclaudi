/** The eight elements. Whatever an element beats also shrugs off weakly what it is beaten by, so there is one rule to learn. */
export const TYPES = ['bluete', 'glut', 'welle', 'wind', 'stein', 'nacht', 'glanz', 'klang'] as const;
export type Type = (typeof TYPES)[number];

export const TYPE_INFO: Record<Type, { name: string; color: string; dark: string; beats: Type[] }> = {
  bluete: { name: 'Blüte', color: '#6fbf6a', dark: '#2f6f4a', beats: ['welle', 'stein'] },
  glut: { name: 'Glut', color: '#f0764a', dark: '#8f2f3f', beats: ['bluete', 'nacht'] },
  welle: { name: 'Welle', color: '#5a9ee8', dark: '#2f4f9a', beats: ['glut', 'stein'] },
  wind: { name: 'Wind', color: '#6fc8c0', dark: '#2f6f7a', beats: ['bluete', 'glut'] },
  stein: { name: 'Stein', color: '#b8987a', dark: '#6a4a40', beats: ['wind', 'glanz'] },
  nacht: { name: 'Nacht', color: '#8a72d0', dark: '#3f3278', beats: ['glanz', 'klang'] },
  glanz: { name: 'Glanz', color: '#f0bc48', dark: '#96621f', beats: ['nacht', 'welle'] },
  klang: { name: 'Klang', color: '#e07ab4', dark: '#8a3468', beats: ['wind', 'klang'] },
};

const one = (a: Type, d: Type) => (TYPE_INFO[a].beats.includes(d) ? 1.6 : TYPE_INFO[d].beats.includes(a) ? 0.6 : 1);
/** Factor of an attack against one or two elements, kept within 0.4 and 2.2. */
export const effect = (a: Type, defender: readonly Type[]) => Math.min(2.2, Math.max(0.4, defender.reduce((k, d) => k * one(a, d), 1)));
