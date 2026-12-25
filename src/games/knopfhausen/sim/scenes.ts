import { BAU, GOODS, SEASON_NAME, TIERS, isWay, type BauId, type Bundle, type Good, type Plan, type Season } from './data';
import type { GuestKind } from './besuch';
import type { Place } from './maps';
import type { World } from './world';

export interface Goal { text: string; sign: string; n: number; read(w: World): number; /** Building to point at in the menu. */ plan?: Plan; /** Goods that workshops spare until the goal is reached. */ save?: Good }
export type Who = 'trudi' | 'kora';
export interface Chapter { who?: Who; say: string; goals: Goal[]; /** New plans that open with this chapter. */ open?: Plan[]; gift?: { knopf?: number; stock?: Bundle } }
export interface Scene {
  id: string; name: string; sub: string; place: Place; stock: Bundle; knopf: number; season: Season; calm?: boolean; dark?: boolean; weather?: boolean;
  allow: Plan[]; chapters: Chapter[]; bonus: Goal[]; end: string; free?: boolean;
  /** Who drops by, in this order; everybody when left out. */ guests?: GuestKind[]; guestEvery?: number; /** An extra story opens after this chapter instead of the one above it. */ after?: string;
}

/* ------------------------------------------------ kinds of goals */
const build = (id: BauId, n = 1, text?: string): Goal => ({ text: text ?? (n > 1 ? `${BAU[id].name}: ${n} Stück` : `Baue: ${BAU[id].name}`), sign: `bau-${id}`, n, read: (w) => w.count(id), plan: id });
const folk = (n: number): Goal => ({ text: `${n} Wusel im Dorf`, sign: 'wusel', n, read: (w) => w.pop, plan: 'haus' });
const store = (g: Good, n: number): Goal => ({ text: `${n} ${GOODS[g].name} im Lager`, sign: g, n, read: (w) => Math.floor(w.stock(g)), save: g });
const made = (g: Good, n: number): Goal => ({ text: `${n} ${GOODS[g].name} herstellen`, sign: g, n, read: (w) => w.s.made[g] ?? 0 });
const homes = (tier: number, n: number): Goal => ({ text: n > 1 ? `${n} ${TIERS[tier].many}` : TIERS[tier].name, sign: `haus-${tier}`, n, read: (w) => w.homes(tier) });
const glad = (n: number): Goal => ({ text: `Zufriedenheit ${n} %`, sign: 'herz', n, read: (w) => Math.round(w.glad * 100) });
const charm = (n: number): Goal => ({ text: `${n}-mal Schmuck aufstellen`, sign: 'bau-blumen', n, read: (w) => w.s.houses.filter((h) => h.ok && BAU[h.k].kind === 'schmuck').length, plan: 'blumen' });
const road = (n: number): Goal => ({ text: `${n} Felder Weg legen`, sign: 'weg', n, read: (w) => w.ways.reduce((a, k) => a + (k === 1 || k === 2 ? 1 : 0), 0), plan: 'weg' });
const trade = (n: number): Goal => ({ text: `${n} Knöpfe mit Handel verdienen`, sign: 'knopf', n, read: (w) => w.s.stats.verdient ?? 0 });
const deals = (n: number): Goal => ({ text: `${n}-mal mit Kora handeln`, sign: 'kraehe', n, read: (w) => w.s.stats.handel ?? 0 });
const coins = (n: number): Goal => ({ text: `${n} Knöpfe besitzen`, sign: 'knopf', n, read: (w) => Math.floor(w.s.knopf) });
const finds = (n: number): Goal => ({ text: `${n} Fundstücke antippen`, sign: 'fund', n, read: (w) => w.s.stats.fund ?? 0 });
const winter = (n = 1): Goal => ({ text: n > 1 ? `${n} Winter überstehen` : 'Den Winter überstehen', sign: 'schnee', n, read: (w) => w.s.stats.winter ?? 0 });
const plants = (n: number): Goal => ({ text: `${n} Pflanzen nachpflanzen`, sign: 'bau-gaertner', n, read: (w) => w.s.stats.gepflanzt ?? 0, plan: 'gaertner' });

const fest = (n: number): Goal => ({ text: n > 1 ? `${n} Feste feiern` : 'Ein Fest am Lagerfeuer feiern', sign: 'fest', n, read: (w) => w.s.stats.fest ?? 0, plan: 'feuer' });
const guest = (k: GuestKind, n: number, text: string): Goal => ({ text, sign: k, n, read: (w) => w.s.stats[k] ?? 0 });

/* ------------------------------------------------ what a village can already do */
const START: Plan[] = ['haus', 'beerler', 'zweigler', 'brunnen'];
const WOOD: Plan[] = [...START, 'spitzer', 'weg', 'lager', 'blumen'];
const BREAD: Plan[] = [...WOOD, 'kiesler', 'hafer', 'muehle', 'toaster', 'spieluhr', 'domino', 'laterne'];
const SHORE: Plan[] = [...BREAD, 'feuer', 'steg', 'angler', 'ente'];
const WOOL: Plan[] = [...SHORE, 'puster', 'spule', 'strick', 'gaertner', 'knopfweg', 'kreisel'];
const TEA: Plan[] = [...WOOL, 'minze', 'teestube', 'badetasse', 'zwerg'];
const POST: Plan[] = [...TEA, 'post', 'murmeln'];
const BEES: Plan[] = [...POST, 'hummeln', 'glas'];
const LIGHT: Plan[] = [...BEES, 'kerzler'];
export const ALL: Plan[] = [...LIGHT, 'papierer', 'tinte', 'buecherei', 'leuchtturm', 'ballon', 'lichterbaum'];

/** Whether a chapter may be played with these stars. */
export const isOpen = (i: number, stars: Record<string, number>): boolean => { const s = SCENES[i], q = s.after ?? SCENES[i - 1]?.id; return !q || !!((stars[s.id] ?? 0) & 1) || !!((stars[q] ?? 0) & 1); };
export const SCENES: Scene[] = [
  {
    id: 'stiefel', name: 'Der alte Stiefel', sub: 'Aller Anfang ist klein', season: 'fruehling', calm: true, weather: false, guests: [], knopf: 40, stock: { zweige: 26, beeren: 14, tau: 12 },
    place: { size: 32, seed: 11, lakes: [[25, 8, 3.4]], groups: [['beere', 3, 6, 5, 8], ['busch', 4, 6, 5, 10], ['fund', 4, 1, 6, 12], ['blume', 3, 4, 7, 12]] },
    allow: ['beerler'],
    chapters: [
      { say: 'Huhu! Ich bin Trudi. Wir sechs Wusel wohnen jetzt in diesem alten Stiefel. Schön hier! Aber der Magen knurrt. Baust du uns ein Beerenkörbchen neben die Erdbeeren?', goals: [build('beerler')] },
      { say: 'Lecker! Und jetzt etwas zu trinken. Ein Fingerhut fängt morgens herrlichen Tau auf.', open: ['brunnen'], goals: [build('brunnen')] },
      { say: 'In dem Stiefel wird es eng, und er riecht ein bisschen. Leere Eicheln wären gemütlicher. Zweige holen wir von den Farnen.', open: ['haus', 'zweigler'], goals: [build('haus', 2), build('zweigler')] },
      { say: 'Schau, es zieht schon jemand ein! Zufriedene Wusel erzählen es weiter. Wer frei hat, trägt Sachen und baut. Wo viele laufen, trampeln sie von allein einen Weg.', open: ['spitzer'], goals: [folk(12), build('spitzer')] },
      { say: 'Aus Zweigen werden Bretter, riechst du das? Jetzt noch ein Lager aus einer Streichholzschachtel. Je näher es an der Arbeit steht, desto weniger müssen wir schleppen.', open: ['lager', 'weg', 'blumen'], goals: [build('lager'), folk(18)] },
    ],
    bonus: [charm(4), finds(4)], end: 'Aus einem Stiefel ist ein Dorf geworden! Wir nennen es Knopfhausen, weil hier überall Knöpfe herumliegen.',
  },
  {
    id: 'toast', name: 'Toast am Morgen', sub: 'Vom Halm zur knusprigen Scheibe', season: 'sommer', calm: true, knopf: 60, stock: { zweige: 34, bretter: 10, beeren: 18, tau: 16 },
    place: { size: 36, seed: 23, lakes: [[8, 27, 4]], soil: [[24, 13, 4.2], [12, 11, 3]], groups: [['beere', 3, 6, 5, 9], ['busch', 5, 6, 5, 12], ['fels', 2, 4, 7, 11], ['fund', 5, 1, 6, 14], ['blume', 3, 4, 7, 13]] },
    allow: [...WOOD, 'kiesler'],
    chapters: [
      { say: 'Neuer Ort, neues Glück. Und schau, was hier im Gras lag: ein Toaster! Dafür brauchen wir erst einmal Kiesel. Das Sandeimerchen muss dicht an einem Kieselhaufen stehen.', goals: [build('kiesler'), build('spitzer'), folk(12)] },
      { say: 'Hafer mag dunkle Erde, darauf wächst er doppelt so gut. Das Windrad mahlt ihn zu Mehl, und bei Wind geht es noch schneller.', open: ['hafer', 'muehle'], goals: [build('hafer'), build('muehle')] },
      { say: 'Jetzt der große Moment. Mehl und Tau hinein, Hebel runter ...', open: ['toaster'], goals: [build('toaster'), made('brot', 10)] },
      { say: 'Pling! Mit Toast und Musik wollen die Wusel schönere Häuser. Tipp ein zufriedenes Eichelhaus an und lass es zum Pilzhaus wachsen.', open: ['spieluhr', 'domino', 'laterne'], goals: [build('spieluhr'), homes(2, 3)] },
      { say: 'Es duftet durchs ganze Dorf! Das müssen wir feiern. Ein Lagerfeuer, etwas zu essen, und dann wird getanzt. Nach einem Fest sind alle eine Weile glücklicher, und das spricht sich herum.', open: ['feuer'], goals: [fest(1), folk(32), homes(2, 6)] },
    ],
    bonus: [glad(96), store('brot', 30)], end: 'Jeden Morgen macht es jetzt Pling, und ganz Knopfhausen steht auf.',
  },
  {
    id: 'inseln', name: 'Die Pfützeninseln', sub: 'Stege aus Eisstielen', season: 'sommer', calm: true, knopf: 70, stock: { zweige: 30, bretter: 22, beeren: 14, tau: 14, kiesel: 6 },
    place: { size: 42, seed: 37, base: 'wasser', start: [14, 19], land: [[15.5, 20, 7.2], [30, 12, 5.8], [31, 28, 6.4], [13, 34, 4.2], [14, 7, 4.2]], soil: [[31.5, 28.5, 4]], groups: [['busch', 2, 5, 4, 6], ['beere', 1, 5, 4, 6], ['fels', 4, 4, 12, 18], ['busch', 4, 6, 12, 19], ['beere', 3, 5, 12, 19], ['fund', 6, 1, 4, 19]] },
    allow: [...WOOD, 'steg', 'angler'],
    chapters: [
      { say: 'Nach dem großen Regen steht alles unter Wasser. Nur ein paar Inseln schauen heraus. In der Sardinenbüchse am Ufer kann man prima angeln.', goals: [build('angler'), folk(12)] },
      { say: 'Wir brauchen mehr Platz. Aus Eisstielen lassen sich Stege bauen: auswählen und mit dem Finger übers Wasser ziehen.', open: ['kiesler'], goals: [{ text: '6 Felder Steg bauen', sign: 'steg', n: 6, read: (w) => w.ways.reduce((a, k) => a + (k === 3 ? 1 : 0), 0), plan: 'steg' }, build('kiesler')] },
      { say: 'Auf der Insel im Osten ist die Erde ganz dunkel. Ein Lager auf jeder Insel spart nasse Füße.', open: ['hafer', 'muehle', 'toaster', 'spieluhr', 'domino', 'laterne', 'feuer'], goals: [build('lager', 2), build('toaster'), folk(24)] },
      { say: 'Das ist ja fast schon Urlaub hier. Fehlt nur noch eine Ente.', open: ['ente'], goals: [build('ente'), homes(2, 6), folk(36)] },
    ],
    bonus: [store('fisch', 40), glad(96)], end: 'Fünf Inseln, ein Dorf. Und die Ente hat alles im Blick.',
  },
  {
    id: 'schnee', name: 'Der erste Schnee', sub: 'Mützen für alle', season: 'sommer', knopf: 90, stock: { zweige: 40, bretter: 20, beeren: 24, tau: 18, kiesel: 12 },
    place: { size: 40, seed: 41, lakes: [[32, 31, 4.6]], soil: [[13, 26, 4], [27, 13, 3.2]], groups: [['beere', 3, 6, 5, 9], ['busch', 7, 6, 5, 15], ['fels', 2, 4, 7, 11], ['puste', 4, 5, 6, 13], ['fund', 5, 1, 6, 16], ['blume', 3, 4, 8, 15]] },
    allow: SHORE,
    chapters: [
      { say: 'Meine Schnurrhaare kribbeln. Das heißt: Bald wird es Winter! Dann ruhen die Felder und die Beeren, und jedes Haus braucht Zweige für den Ofen. Leg Vorräte an!', goals: [store('zweige', 40), store('beeren', 30), folk(16)] },
      { say: 'Und erst die kalten Ohren! Unter dem Cocktailschirmchen zupfen wir Flausch, die Garnrolle spinnt ihn, und in der Bommelstube wird gestrickt.', open: ['puster', 'spule', 'strick'], goals: [build('spule'), build('strick'), made('muetzen', 8)] },
      { say: 'Falls die Farne nicht reichen: Der Gärtner im Blumentopf pflanzt nach, was du dir wünschst.', open: ['gaertner', 'knopfweg', 'kreisel'], goals: [winter(), folk(30)] },
    ],
    bonus: [store('muetzen', 15), homes(2, 8)], end: 'Die ersten Blumen gucken aus dem Schnee. Alle da, alle warm, alle mit Bommel.',
  },
  {
    id: 'tee', name: 'Die Teegesellschaft', sub: 'Bitte die Pfötchen waschen', season: 'fruehling', knopf: 110, stock: { zweige: 40, bretter: 26, beeren: 24, tau: 20, kiesel: 16 },
    place: { size: 42, seed: 59, lakes: [[10, 12, 4], [33, 25, 3.4]], soil: [[29, 13, 4.2], [12, 28, 4.2]], groups: [['beere', 4, 6, 5, 11], ['busch', 7, 6, 5, 16], ['fels', 3, 4, 7, 13], ['puste', 4, 5, 6, 14], ['fund', 6, 1, 6, 17], ['blume', 4, 4, 8, 16]] },
    allow: WOOL,
    chapters: [
      { say: 'Tante Zwirn kommt zu Besuch! Und sie trinkt nur Minztee, aus echtem Porzellan. Zuerst muss das Dorf aber laufen.', goals: [folk(18), build('toaster'), build('spieluhr')] },
      { say: 'Das Minzbeet mag dunkle Erde, genau wie der Hafer. In der Teestube wird aufgegossen.', open: ['minze', 'teestube'], goals: [build('teestube'), made('tee', 16)] },
      { say: 'Tante Zwirn rümpft die Nase. Vielleicht sollten wir vorher baden? Die Badetasse braucht nur Tau und Schaum.', open: ['badetasse', 'zwerg'], goals: [build('badetasse'), build('strick')] },
      { say: 'Mützen, Tee und Baden: Jetzt kann aus einem Pilzhaus ein Teekannenhaus werden. Da wird Tante Zwirn Augen machen!', goals: [homes(3, 4), folk(45)] },
    ],
    bonus: [glad(94), charm(12)], end: '„Vorzüglich“, sagt Tante Zwirn. Und bleibt gleich für immer.',
  },
  {
    id: 'sand', name: 'Im Sandkasten', sub: 'Handeln mit Krähe Kora', season: 'sommer', calm: true, knopf: 160, stock: { zweige: 50, bretter: 40, beeren: 40, tau: 30, kiesel: 24 },
    place: { size: 40, seed: 67, base: 'sand', grass: [[11, 12, 5], [29, 28, 5.4], [30, 10, 3.6]], lakes: [[11, 29, 4.4]], soil: [[29.5, 28.5, 3.4]], groups: [['fels', 5, 5, 6, 15], ['beere', 2, 6, 9, 13], ['busch', 3, 6, 9, 14], ['puste', 2, 5, 9, 14], ['fund', 10, 1, 5, 17]] },
    allow: [...TEA, 'post'],
    chapters: [
      { say: 'Sand, Sand, Sand. Hier wächst fast nichts, dafür liegen überall Kiesel und verlorene Sachen. Am Wasser gibt es wenigstens Fisch.', goals: [build('angler'), build('kiesler'), finds(5)] },
      { who: 'kora', say: 'Krah! Kora mein Name. Ich kaufe, ich verkaufe, ich fliege wieder weg. Bau mir eine Landestange, dann komme ich regelmäßig vorbei.', goals: [build('post'), deals(2)] },
      { who: 'kora', say: 'Dein Dorf hat Kiesel, ich habe Kunden. Was dir fehlt, bringe ich mit. So macht man das, Kleiner.', open: ['murmeln'], goals: [trade(150), folk(28)] },
      { who: 'kora', say: 'Nicht schlecht für jemanden ohne Flügel. Und jetzt mach mal was Schönes draus. Krah!', goals: [homes(2, 6), build('murmeln'), folk(40)] },
    ],
    bonus: [coins(500), finds(10)], end: 'Kora hat jetzt einen Lieblingskunden. Sie würde es nur nie zugeben.',
  },
  {
    id: 'hummel', name: 'Der Hummelsommer', sub: 'Süßes und Kerzenschein', season: 'fruehling', knopf: 160, stock: { zweige: 50, bretter: 34, beeren: 30, tau: 26, kiesel: 24 },
    place: { size: 44, seed: 73, lakes: [[34, 12, 4.4], [9, 33, 3.6]], soil: [[13, 14, 4.4], [31, 30, 4.4]], groups: [['blume', 7, 6, 6, 15], ['beere', 5, 6, 5, 13], ['busch', 7, 6, 5, 17], ['fels', 3, 4, 7, 14], ['puste', 4, 5, 6, 15], ['fund', 6, 1, 6, 18]] },
    allow: POST,
    chapters: [
      { say: 'Hörst du das Brummen? Die Hummeln suchen ein Zuhause, und auf dieser Wiese blüht alles. Erst das Dorf, dann der Honig!', goals: [folk(20), build('toaster')] },
      { say: 'Stell den Hummelkorb mitten zwischen die Gänseblümchen. Im Marmeladenglas kochen wir Honig und Beeren zusammen.', open: ['hummeln', 'glas'], goals: [build('hummeln'), made('marmelade', 16)] },
      { say: 'Aus dem Wachs ziehen wir Kerzen. Brennt eine, wird jeder Abend gemütlich.', open: ['kerzler'], goals: [made('kerzen', 16), homes(3, 4)] },
      { say: 'Die Hummeln sind so brav. Eine heißt jetzt Gisela.', goals: [folk(55), homes(3, 8)] },
    ],
    bonus: [store('marmelade', 30), glad(94)], end: 'Gisela hat Kinder bekommen. Es sind 200.',
  },
  {
    id: 'rhabarber', name: 'Unterm Rhabarber', sub: 'Wo nur Glühwürmchen leuchten', season: 'sommer', calm: true, dark: true, weather: false, knopf: 200, stock: { zweige: 60, bretter: 40, beeren: 40, tau: 30, kiesel: 30 },
    place: { size: 44, seed: 83, lakes: [[33, 14, 4], [10, 30, 4.4]], soil: [[14, 13, 4.2], [31, 31, 4]], groups: [['busch', 7, 6, 4, 16], ['beere', 5, 6, 4, 14], ['fels', 4, 4, 6, 15], ['puste', 4, 5, 6, 15], ['blume', 6, 6, 7, 16], ['fund', 10, 1, 7, 19]] },
    allow: LIGHT,
    chapters: [
      { say: 'Uiuiui, ist das dunkel unter den großen Blättern. Bauen können wir nur, wo Licht ist. Ein Glühwürmchenglas vertreibt die Dunkelheit ringsum.', goals: [build('laterne', 4), folk(16)] },
      { say: 'Schon viel heimeliger. Von Glas zu Glas kommen wir überallhin. Im Dunkeln liegen bestimmt noch Schätze.', goals: [finds(5), build('toaster'), folk(30)] },
      { say: 'Kerzen! Damit traut sich niemand mehr, sich zu fürchten.', goals: [made('kerzen', 16), homes(3, 5)] },
      { say: 'Man sieht unser Dorf jetzt schon von oben, sagt Kora. Wie ein Sternenhimmel, nur unten.', open: ['leuchtturm'], goals: [build('leuchtturm')] },
    ],
    bonus: [build('laterne', 20, '20 Glühwürmchengläser'), folk(60)], end: 'Die Taschenlampe leuchtet bis hinter die Pfütze. Und unterm Rhabarber hat niemand mehr Angst.',
  },
  {
    id: 'buch', name: 'Das vergessene Buch', sub: 'Es war einmal ein Wusel', season: 'herbst', knopf: 220, stock: { zweige: 60, bretter: 40, beeren: 40, tau: 30, kiesel: 30, muetzen: 6 },
    place: { size: 46, seed: 97, lakes: [[23, 8, 4], [36, 34, 4.4]], soil: [[12, 17, 4.4], [34, 19, 4.4]], groups: [['busch', 10, 6, 5, 18], ['beere', 5, 6, 5, 14], ['fels', 4, 4, 7, 15], ['puste', 5, 5, 6, 15], ['blume', 6, 6, 7, 16], ['fund', 7, 1, 7, 19]] },
    allow: LIGHT,
    chapters: [
      { say: 'Jemand hat ein Buch im Gras vergessen. Lauter Geschichten! Aber der Winter steht vor der Tür, also erst Vorräte, dann Vorlesen.', goals: [folk(24), store('zweige', 50), store('beeren', 40)] },
      { say: 'Papier schöpfen wir im Papierschiffchen, und im Tintenfass werden eigene Bücher daraus.', open: ['papierer', 'tinte'], goals: [made('papier', 20), made('buecher', 6)] },
      { say: 'Bauen wir das große Buch zur Bücherei um! Jeden Abend eine Gutenachtgeschichte.', open: ['buecherei', 'ballon'], goals: [build('buecherei'), homes(3, 8)] },
      { say: 'Und weißt du, was in dem Buch steht? Wusel, die in einer Kuckucksuhr wohnen!', goals: [homes(4, 3), folk(65)] },
    ],
    bonus: [build('ballon'), glad(96)], end: 'Das letzte Kapitel war leer. Wir haben es selbst geschrieben.',
  },
  {
    id: 'lichter', name: 'Der Lichterbaum', sub: 'Das größte Fest von allen', season: 'sommer', knopf: 260, stock: { zweige: 70, bretter: 50, beeren: 50, tau: 40, kiesel: 40 },
    place: { size: 50, seed: 113, lakes: [[38, 14, 4.6], [11, 36, 4.6], [24, 43, 3]], soil: [[13, 15, 4.6], [36, 33, 4.6]], groups: [['busch', 11, 6, 5, 20], ['beere', 6, 6, 5, 15], ['fels', 5, 4, 7, 16], ['puste', 6, 5, 6, 16], ['blume', 7, 6, 7, 17], ['fund', 8, 1, 7, 21]] },
    allow: ALL.filter((p) => p !== 'lichterbaum'),
    chapters: [
      { say: 'Dieses Jahr feiern wir das Lichterfest! Alle sollen kommen: Tante Zwirn, Kora, sogar Gisela mit Familie. Dafür brauchen wir ein richtiges Städtchen.', goals: [folk(40), homes(3, 4)] },
      { say: 'Ein Baum voller Kerzen und Bommeln! Fang früh an zu ziehen und zu stricken, das werden viele.', goals: [store('kerzen', 24), store('muetzen', 12)] },
      { say: 'Hier ist der schönste Tannenzweig weit und breit. Such ihm einen Platz in der Mitte!', open: ['lichterbaum'], goals: [build('lichterbaum')] },
      { say: 'Schau dir das an ... Und jetzt laden wir alle ein, die noch draußen im Gras wohnen.', goals: [folk(80), homes(4, 5)] },
    ],
    bonus: [glad(95), { text: 'Alle drei Wunderwerke', sign: 'stern', n: 3, read: (w) => w.count('leuchtturm') + w.count('ballon') + w.count('lichterbaum') }], end: 'Frohes Lichterfest, Knopfhausen! Und danke, dass du immer auf uns aufgepasst hast.',
  },
  {
    id: 'kater', name: 'Krümel kommt', sub: 'Ein sehr, sehr großer Besuch', season: 'sommer', calm: true, knopf: 150, stock: { zweige: 50, bretter: 34, beeren: 34, tau: 26, kiesel: 24 }, guests: ['kater', 'kater', 'schnecke'], guestEvery: 110, after: 'sand',
    place: { size: 46, seed: 131, lakes: [[36, 13, 4.2], [10, 35, 3.8]], soil: [[13, 14, 4.4], [33, 31, 4.4]], groups: [['busch', 9, 6, 6, 17], ['beere', 5, 6, 6, 14], ['fels', 4, 4, 8, 15], ['puste', 7, 6, 7, 16], ['blume', 5, 5, 8, 16], ['fund', 8, 1, 6, 18]] },
    allow: POST,
    chapters: [
      { say: 'Hast du das gespürt? Der Boden wackelt! Flöckchen sagt, da schläft ein Berg, und der Berg schnurrt.', goals: [folk(18), build('toaster')] },
      { say: 'Das ist kein Berg. Das ist Krümel! Streich ihm mit dem Finger übers Fell, wenn er sich hinlegt. Er ist riesig, aber sehr vorsichtig mit den Pfoten.', goals: [guest('kater', 2, 'Krümel 2-mal kraulen')] },
      { say: 'Krümel liebt Garn. Wir spinnen ihm das größte Knäuel der Welt! Er darf es nur nicht durchs Dorf rollen.', goals: [made('garn', 40), homes(3, 3)] },
      { say: 'Er kommt jetzt immer wieder, und alle schlafen am liebsten an seinem Bauch. Lass uns das Dorf richtig schön für ihn machen.', goals: [guest('kater', 5, 'Krümel 5-mal kraulen'), folk(50)] },
    ],
    bonus: [guest('schnecke', 1, 'Selma 6-mal anstupsen'), glad(97)], end: 'Krümel hat sich das Dorf als Kissen ausgesucht. Größeres Lob gibt es nicht.',
  },
  {
    id: 'igel', name: 'Igelwinter', sub: 'Ein Gast mit großem Hunger', season: 'herbst', knopf: 180, stock: { zweige: 60, bretter: 40, beeren: 40, tau: 30, kiesel: 30, muetzen: 6 }, guests: ['igel', 'igel', 'kater'], guestEvery: 100, after: 'hummel',
    place: { size: 46, seed: 149, lakes: [[12, 11, 4.2], [35, 34, 4.2]], soil: [[32, 13, 4.4], [13, 33, 4.4]], groups: [['busch', 11, 6, 5, 18], ['beere', 4, 5, 6, 14], ['fels', 4, 4, 7, 15], ['puste', 6, 5, 6, 16], ['blume', 6, 6, 8, 17], ['fund', 7, 1, 7, 19]] },
    allow: BEES,
    chapters: [
      { say: 'Im Laub raschelt es. Und es schmatzt! Das ist Ignaz. Ein Igel muss sich vor dem Winter richtig satt essen, sonst kann er nicht schlafen.', goals: [folk(22), guest('igel', 1, 'Ignaz füttern')] },
      { say: 'Er sagt, das war die Vorspeise. Zum Dank hat er Beeren gepflanzt. Heb gut Vorräte auf, für uns und für ihn.', goals: [store('beeren', 45), build('strick'), guest('igel', 3, 'Ignaz 3-mal füttern')] },
      { say: 'Es schneit! Jetzt halten wir alle warm, und wenn Krümel vorbeikommt, heizt er mit.', goals: [winter(), homes(3, 4), folk(45)] },
    ],
    bonus: [guest('igel', 6, 'Ignaz 6-mal füttern'), store('marmelade', 25)], end: 'Ignaz schläft jetzt unterm Laub neben der Bäckerei. Man hört ihn bis zum Frühling schnarchen.',
  },
  {
    id: 'fest', name: 'Die lange Nacht', sub: 'Drei Feste und alle Gäste', season: 'fruehling', knopf: 240, stock: { zweige: 70, bretter: 50, beeren: 60, tau: 40, kiesel: 40 }, guestEvery: 110, after: 'buch',
    place: { size: 50, seed: 167, lakes: [[12, 13, 4.4], [39, 36, 4.4], [38, 10, 3.2]], soil: [[27, 9, 4.4], [13, 35, 4.6]], groups: [['busch', 11, 6, 5, 20], ['beere', 7, 6, 5, 16], ['fels', 5, 4, 7, 16], ['puste', 6, 5, 6, 17], ['blume', 7, 6, 7, 18], ['fund', 12, 1, 6, 21]] },
    allow: ALL,
    chapters: [
      { say: 'Ich habe geträumt, dass alle zusammen feiern, Große und Kleine. Fangen wir mit einem Feuer an!', goals: [folk(25), fest(1)] },
      { who: 'kora', say: 'Krah, ein Fest ohne Einladung? Ich sage allen Bescheid. Aber dann müsst ihr auch alle bewirten!', goals: [guest('kater', 1, 'Krümel kraulen'), guest('igel', 1, 'Ignaz füttern'), guest('schnecke', 1, 'Selma 6-mal anstupsen')] },
      { say: 'Jetzt wird aufgedreht. Kerzen, Marmelade, Musik! Die Nacht soll gar nicht mehr aufhören.', goals: [made('kerzen', 30), made('marmelade', 30), fest(3)] },
      { say: 'Schau, wie viele wir geworden sind. Weißt du noch, der Stiefel?', goals: [folk(85), homes(4, 2)] },
    ],
    bonus: [fest(6), glad(98)], end: 'Und wenn man ganz leise ist, hört man sie noch singen. Danke für das Dorf.',
  },
];

/* ------------------------------------------------ free play */
export type Ground = 'wiese' | 'inseln' | 'sand' | 'dunkel';
export const GROUNDS: Record<Ground, { name: string; text: string }> = {
  wiese: { name: 'Blumenwiese', text: 'Viel Platz und von allem etwas.' }, inseln: { name: 'Inselreich', text: 'Viele Inseln, viele Stege.' },
  sand: { name: 'Sandkasten', text: 'Wenig Grün, viel Handel.' }, dunkel: { name: 'Rhabarberwald', text: 'Bauen nur im Lampenschein.' },
};
export interface FreePick { ground: Ground; seed: number; calm: boolean }
const CROSS = [[0, -1], [1, 0], [0, 1], [-1, 0], [0.75, -0.75], [0.75, 0.75], [-0.75, 0.75], [-0.75, -0.75]];
function freePlace({ ground, seed }: FreePick): Place {
  const n = 52, m = n / 2, at = (i: number, d: number, r: number): [number, number, number] => { const k = (i * 3 + seed) % 8, w = 0.86 + (((seed >> (i % 7)) & 3) / 3) * 0.28; return [m + CROSS[k][0] * d * w, m + CROSS[k][1] * d * w, r]; };
  const groups: Place['groups'] = [['busch', 11, 6, 5, 21], ['beere', 7, 6, 5, 17], ['fels', 5, 4, 7, 17], ['puste', 6, 5, 6, 18], ['blume', 7, 6, 7, 19], ['fund', 10, 1, 7, 22]];
  if (ground === 'inseln') return { size: n, seed, base: 'wasser', land: [[m, m, 8.5], ...[0, 1, 2, 3, 4, 5].map((i) => at(i, 17, 5.6 + ((seed >> i) & 1)))], soil: [at(1, 17, 4), at(4, 17, 4)], groups: [['busch', 2, 5, 5, 7], ['beere', 2, 5, 5, 7], ['busch', 9, 6, 13, 21], ['beere', 5, 5, 13, 21], ['fels', 5, 4, 12, 20], ['puste', 6, 5, 13, 21], ['blume', 6, 6, 13, 21], ['fund', 10, 1, 7, 21]] };
  if (ground === 'sand') return { size: n, seed, base: 'sand', grass: [0, 1, 2, 3, 4].map((i) => at(i, 14, 5.4)), lakes: [at(5, 15, 4.4)], soil: [at(1, 14, 3.4), at(3, 14, 3.4)], groups: [['fels', 6, 5, 6, 18], ['beere', 4, 6, 9, 18], ['busch', 6, 6, 9, 18], ['puste', 3, 5, 9, 18], ['blume', 3, 5, 9, 18], ['fund', 16, 1, 5, 22]] };
  return { size: n, seed, lakes: [at(0, 16, 4.6), at(5, 17, 4)], soil: [at(2, 13, 4.4), at(6, 14, 4.4)], groups };
}
export const RANKS = ['Lagerplatz', 'Weiler', 'Dörfchen', 'Dorf', 'Marktflecken', 'Städtchen', 'Stadt', 'Knopfstadt'];
export function freeScene(p: FreePick): Scene {
  const shore: Plan[] = p.ground === 'inseln' || p.ground === 'sand' ? ['steg', 'angler', 'kiesler', 'laterne'] : p.ground === 'dunkel' ? ['laterne'] : [];
  return {
    id: 'frei', name: GROUNDS[p.ground].name, sub: p.calm ? 'Immer Sommer' : 'Mit allen Jahreszeiten', free: true, place: freePlace(p), season: p.calm ? 'sommer' : 'fruehling', calm: p.calm, dark: p.ground === 'dunkel', weather: p.ground !== 'dunkel', knopf: 120,
    stock: { zweige: 44, bretter: 22, beeren: 24, tau: 20, kiesel: 10 }, allow: [...WOOD, ...shore, 'kiesler', 'domino'],
    chapters: [
      { say: 'Ein freies Fleckchen, nur für uns! Hier gibt es keine Eile. Je mehr Wusel einziehen, desto mehr können wir bauen.', goals: [folk(10)] },
      { say: `Wir sind jetzt ein ${RANKS[1]}! Zeit für Toast und Musik.`, open: ['hafer', 'muehle', 'toaster', 'spieluhr', 'laterne', 'steg', 'angler', 'feuer'], gift: { knopf: 30 }, goals: [folk(18), build('toaster')] },
      { say: `Ein ${RANKS[2]}, wie im Bilderbuch. Kora hat schon gefragt, ob sie landen darf.`, open: ['post', 'gaertner', 'ente', 'knopfweg', 'puster', 'spule', 'strick'], gift: { knopf: 40 }, goals: [folk(28), homes(2, 4), build('strick')] },
      { say: `Ab heute sind wir ein richtiges ${RANKS[3]}. Ein bisschen Kultur wäre fein: Tee und ein heißes Bad.`, open: ['minze', 'teestube', 'badetasse', 'kreisel', 'zwerg'], gift: { knopf: 60 }, goals: [folk(42), homes(3, 2)] },
      { say: `${RANKS[4]}! Hörst du die Hummeln?`, open: ['hummeln', 'glas', 'kerzler', 'murmeln'], gift: { knopf: 80 }, goals: [folk(56), made('marmelade', 20), made('kerzen', 20)] },
      { say: `Ein ${RANKS[5]} braucht Geschichten. Und ein Wunderwerk!`, open: ['papierer', 'tinte', 'buecherei', 'leuchtturm'], gift: { knopf: 100 }, goals: [folk(72), homes(4, 2)] },
      { say: `Eine ${RANKS[6]}! Mir ist ganz schwindelig. Was kommt denn jetzt noch?`, open: ['ballon', 'lichterbaum'], gift: { knopf: 150 }, goals: [folk(95), homes(4, 6)] },
      { say: `${RANKS[7]}. So eine große gab es noch nie. Bau weiter, so lange du magst!`, gift: { knopf: 200 }, goals: [{ text: 'Alle drei Wunderwerke', sign: 'stern', n: 3, read: (w) => w.count('leuchtturm') + w.count('ballon') + w.count('lichterbaum') }] },
    ],
    bonus: [], end: 'Mehr Wunder passen nicht auf eine Wiese. Knopfstadt gehört ganz dir.',
  };
}

export const TAB_NAME = { wohnen: 'Wohnen', sammeln: 'Sammeln', handwerk: 'Handwerk', freude: 'Freude', schmuck: 'Schmuck', wege: 'Wege' } as const;
export const planName = (p: Plan) => (isWay(p) ? { weg: 'Kieselweg', knopfweg: 'Knopfpflaster', steg: 'Eisstielsteg' }[p] : BAU[p].name);
export const seasonName = (s: Season) => SEASON_NAME[s];
