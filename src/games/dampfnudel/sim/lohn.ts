/** What stamps unlock, in order. Nothing is ever spent. */
export type Art = 'lack' | 'hut' | 'rauch' | 'pfiff' | 'deko';
export interface Lohn { art: Art; id: string; name: string }
export interface Lack { name: string; body: string; trim: string; wagon: string }
export const LACKE: Record<string, Lack> = {
  himbeer: { name: 'Himbeere', body: '#e8607a', trim: '#ffd27a', wagon: '#4fa3dc' }, minze: { name: 'Minze', body: '#4fbf9f', trim: '#fff0d0', wagon: '#ff9f8a' }, blaubeer: { name: 'Blaubeere', body: '#5f7fe0', trim: '#ffd86a', wagon: '#f0708f' },
  zitrone: { name: 'Zitrone', body: '#f7cf4a', trim: '#7fcf8a', wagon: '#6fb0f0' }, pflaume: { name: 'Pflaume', body: '#9a68cc', trim: '#ffc4dc', wagon: '#5fbfae' }, moehre: { name: 'Möhre', body: '#f58a45', trim: '#8fd06a', wagon: '#f7c85a' },
  vanille: { name: 'Vanille', body: '#f3e2bf', trim: '#e88a6a', wagon: '#d9a070' }, zuckerwatte: { name: 'Zuckerwatte', body: '#ff9ccb', trim: '#a8e4ff', wagon: '#c3a4f5' }, lakritz: { name: 'Lakritz', body: '#565070', trim: '#ff8fb0', wagon: '#7a749a' },
  kirsch: { name: 'Kirschkern', body: '#c23a50', trim: '#fff0e0', wagon: '#4f8a5a' }, eisbonbon: { name: 'Eisbonbon', body: '#8fd4f0', trim: '#ffffff', wagon: '#7f9cf0' }, gold: { name: 'Sonntagsgold', body: '#ecb43c', trim: '#fff2b8', wagon: '#e8607a' },
};
export const HUETE: Record<string, string> = { schleife: 'Schleife', kirsche: 'Sahnehaube', blumen: 'Blumenkranz', muetze: 'Zipfelmütze', zylinder: 'Zylinder', ohren: 'Hasenohren', propeller: 'Propellermütze', krone: 'Krone', einhorn: 'Einhorn', stern: 'Sternspitze' };
export const RAUCH: Record<string, string> = { wolke: 'Wölkchen', herz: 'Herzen', blase: 'Seifenblasen', blume: 'Blüten', note: 'Noten', stern: 'Sterne', bunt: 'Regenbogen' };
export const PFIFFE: Record<string, string> = { tuut: 'Tuut', kuckuck: 'Kuckuck', quak: 'Quak', spieluhr: 'Spieluhr', miau: 'Miau', fanfare: 'Fanfare' };
export const DEKO: Record<string, string> = {
  baum: 'Baum', busch: 'Blumenbusch', bank: 'Bank', teich: 'Teich', 'h-0': 'Hasenhaus', bluete: 'Blütenbaum', heu: 'Heuballen', kuh: 'Kuh', 'h-1': 'Froschhaus', tanne: 'Tanne', pilz: 'Pilze', stumpf: 'Baumstumpf', 'h-2': 'Kükenhaus', apfel: 'Apfelbaum', farn: 'Farn', brunnen: 'Brunnen',
  fels: 'Fels', enzian: 'Enzian', huette: 'Almhütte', 'h-3': 'Pinguinhaus', windrad: 'Windmühle', schneetanne: 'Schneetanne', schneemann: 'Schneemann', eis: 'Eiszapfen', iglu: 'Iglu', 'h-4': 'Fuchshaus', palme: 'Palme', burg: 'Sandburg', faesser: 'Fässer', boot: 'Boot', leuchtturm: 'Leuchtturm',
  kaktus: 'Kaktus', tafel: 'Tafelberg', knochen: 'Alter Schädel', karussell: 'Karussell', 'h-5': 'Fledermausturm', herbst: 'Herbstbaum', morchel: 'Morcheln', kuerbis: 'Kürbis', schilf: 'Schilf', 'h-6': 'Miefs Haus', laterne: 'Laterne', kristall: 'Kristall', sternbaum: 'Sternenbaum', mond: 'Mond', ballon: 'Heißluftballon',
  watte: 'Wattebaum', schaf: 'Wolkenschaf', bett: 'Himmelbett', sternblume: 'Sternblume', bogen: 'Regenbogen',
};
/** Free from the start. */
export const ANFANG = ['baum', 'busch', 'bank', 'teich', 'h-0'];
export const STUFE = 5;
const deko = Object.keys(DEKO).filter((d) => !ANFANG.includes(d)).map((id): Lohn => ({ art: 'deko', id, name: DEKO[id] })), of = (art: Art, o: Record<string, string | { name: string }>) => Object.entries(o).slice(art === 'hut' ? 0 : 1).map(([id, n]): Lohn => ({ art, id, name: typeof n === 'string' ? n : n.name }));
/** For the train and for the valley by turns. */
export const LOEHNE: Lohn[] = (() => {
  const lack = of('lack', LACKE), hut = of('hut', HUETE), rauch = of('rauch', RAUCH), pfiff = of('pfiff', PFIFFE), zug: Lohn[] = [], out: Lohn[] = [], d = [...deko];
  while (lack.length || hut.length || rauch.length || pfiff.length) for (const l of [hut, lack, rauch, hut, lack, pfiff]) { const x = l.shift(); if (x) zug.push(x); }
  // Two pieces of scenery come together, so the valley fills up faster.
  while (zug.length || d.length) { const z = zug.shift(); if (z) out.push(z); const x = d.shift(); if (x) out.push(x); }
  return out;
})();
export const offen = (stamps: number) => LOEHNE.slice(0, Math.floor(stamps / STUFE));
