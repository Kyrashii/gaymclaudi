import { T, type LevelDef, type Spot, type WorldId } from '../sim/level';

/** Someone who got lost on the way to breakfast. `spot`: the tile they sleep on; the level test proves that it can be reached. */
export interface Gast { level: string; look: string; name: string; line: string; spot: [number, number] }
export const GAESTE: Gast[] = [
  { level: 'wiese-1', look: 'ei', name: 'Eike', line: 'Ich bin genau viereinhalb Minuten weich. Bitte nicht klopfen!', spot: [62, 5] },
  { level: 'wiese-2', look: 'butter', name: 'Buttrud', line: 'Hach, neben dir wird mir immer ganz warm. Und weich. Oh nein!', spot: [77, 3] },
  { level: 'wiese-3', look: 'hoernchen', name: 'Hörnchen Horst', line: 'Im Brotlaib war es so gemütlich, da bin ich eingenickt.', spot: [53, 8] },
  { level: 'wiese-4', look: 'radieschen', name: 'Radi', line: 'Ich bin nicht scharf. Ich bin nur sehr aufgeregt!', spot: [38, 4] },
  { level: 'wiese-6', look: 'milch', name: 'Milla', line: 'Tee mit einem Schuss Milch? Ich sage nur: Freundschaft!', spot: [45, 7] },
  { level: 'honig-1', look: 'honig', name: 'Goldine', line: 'Ich bleibe. Also wirklich, ich klebe am Stuhl.', spot: [89, 5] },
  { level: 'honig-2', look: 'pilz', name: 'Herr Hutmann', line: 'Verzeihung, den Hut kann ich leider nicht abnehmen.', spot: [26, 25] },
  { level: 'honig-3', look: 'waffel', name: 'Waffelina', line: 'Labyrinthe mag ich. Ich bin ja selbst eins!', spot: [13, 5] },
  { level: 'honig-4', look: 'beere', name: 'Blau-Beeke', line: 'Einmal gelacht und schon ist die Tischdecke blau.', spot: [40, 4] },
  { level: 'honig-6', look: 'nuss', name: 'Knut', line: 'Harte Schale, aber bei Musik muss ich weinen.', spot: [9, 5] },
  { level: 'eis-1', look: 'joghurt', name: 'Jola', line: 'Endlich jemand, der meine Kultur zu schätzen weiß.', spot: [69, 4] },
  { level: 'eis-2', look: 'saft', name: 'Orlando', line: 'Frisch gepresst und trotzdem entspannt.', spot: [165, 7] },
  { level: 'eis-3', look: 'muesli', name: 'Müslinde', line: 'Ich war mal zwölf Leute. Jetzt sind wir eine Schüssel.', spot: [120, 7] },
  { level: 'eis-4', look: 'zimtstern', name: 'Stella', line: 'Eigentlich habe ich nur im Dezember Dienst.', spot: [31, 5] },
  { level: 'eis-6', look: 'kaese', name: 'Käthe', line: 'Die Löcher? Da bewahre ich Geheimnisse auf.', spot: [53, 8] },
  { level: 'kakao-1', look: 'brezel', name: 'Bruno Brezel', line: 'Beim Yoga bin ich eingeschlafen. Seitdem sehe ich so aus.', spot: [23, 3] },
  { level: 'kakao-2', look: 'marmelade', name: 'Marlene', line: 'Mein Deckel klemmt nur, wenn mich jemand anstarrt.', spot: [83, 3] },
  { level: 'kakao-3', look: 'spiegelei', name: 'Sunny', line: 'Am Vulkan wollte ich nur kurz in die Sonne.', spot: [3, 9] },
  { level: 'kakao-4', look: 'praline', name: 'Pralinchen', line: 'Was in mir steckt? Finde es bitte nicht heraus.', spot: [39, 6] },
  { level: 'kakao-6', look: 'muffin', name: 'Muffi', line: 'Ich bin kein Kuchen! Ich bin ein Frühstück mit Hut.', spot: [124, 3] },
  { level: 'sahne-1', look: 'gugel', name: 'Oma Gugel', line: 'Kind, du bist ja ganz dünn um die Tülle! Setz dich.', spot: [98, 9] },
  { level: 'sahne-2', look: 'windbeutel', name: 'Windbert', line: 'Bei Gegenwind trage ich Steine in den Taschen.', spot: [89, 4] },
  { level: 'sahne-3', look: 'watte', name: 'Wattilde', line: 'Regen? Welcher Regen? Bitte sag, dass es nicht regnet.', spot: [133, 9] },
  { level: 'sahne-4', look: 'toertchen', name: 'Prinz Törtchen', line: 'Das Schloss war hübsch, aber hier gibt es Tee.', spot: [68, 9] },
  { level: 'sahne-6', look: 'donut', name: 'Dörte', line: 'Mir fehlt etwas in der Mitte. Ach nein, das gehört so.', spot: [72, 4] },
];
/** The bosses come too, once they have lost. */
const BOSSE: Record<WorldId, { look: string; name: string; line: string }> = {
  wiese: { look: 'toaster', name: 'Röstbert', line: 'Ich toaste jetzt nur noch auf Bestellung. Hell oder dunkel?' },
  honig: { look: 'summsel', name: 'Königin Summsel', line: 'Wir sind amüsiert. Reicht uns den Honig!' },
  eis: { look: 'gustl-3', name: 'Gletscher-Gustl', line: 'Darf ich neben dem Eisfach sitzen? Danke.' },
  kakao: { look: 'espresso', name: 'Graf Espresso', line: 'Na gut. Eine Tasse Tee. Aber eine kleine!' },
  sahne: { look: 'baiser', name: 'Baronin Baiser', line: 'Diesmal war ich eingeladen. Ich habe sogar geübt, pünktlich zu sein.' },
};
export const gastOf = (level: string) => GAESTE.find((g) => g.level === level);
export const spotOf = (g: Gast): Spot => ({ x: g.spot[0] * T + 8, y: g.spot[1] * T + 16 });

/* ------------------------------------------------------------ the long table */
export interface Seat { x: number; world: WorldId; look: string; boss: boolean; here: boolean; text: string }
export interface Table { x: number; w: number; world: WorldId }
/** Height of the table top. */
export const TOP = 9 * T;
const WORLD: WorldId[] = ['wiese', 'honig', 'eis', 'kakao', 'sahne'], TABLE = 16, STEP = 18, FIRST = 6;
export const TABLES: Table[] = WORLD.map((world, i) => ({ x: (FIRST + i * STEP) * T, w: TABLE * T, world }));

const WIDTH = FIRST * 2 + STEP * 5 - 2;
const line = (paint: (x: number) => string) => Array.from({ length: WIDTH }, (_, x) => paint(x)).join('');
const onTable = (x: number) => x >= FIRST && x < WIDTH - FIRST && (x - FIRST) % STEP < TABLE;
export const TISCH: LevelDef = {
  id: 'tisch', world: 'wiese', name: 'Der lange Tisch', par: 0,
  maps: [`\n${[...Array.from({ length: 9 }, () => line(() => '.')), line((x) => (onTable(x) ? '=' : '.')), line(() => '.'), line((x) => (x === 2 ? 'S' : x === WIDTH - 3 ? 'E' : '.')), line(() => '#'), line(() => '#')].join('\n')}`],
};
/** Who sits where. `label` names a level the way the map does. */
export function seats(found: string[], beaten: (level: string) => boolean, label: (level: string) => string): Seat[] {
  return TABLES.flatMap((t) => {
    const own = GAESTE.filter((g) => g.level.startsWith(t.world)), boss = BOSSE[t.world], there = beaten(`${t.world}-5`);
    return [
      ...own.map((g, i): Seat => { const here = found.includes(g.level); return { x: t.x + 22 + i * 38, world: t.world, look: `gast-${g.look}`, boss: false, here, text: here ? `${g.name}: ${g.line}` : `Hier ist noch frei. Jemand hat sich in ${label(g.level)} verlaufen.` }; }),
      { x: t.x + t.w - 32, world: t.world, look: boss.look, boss: true, here: there, text: there ? `${boss.name}: ${boss.line}` : 'Dieser große Stuhl ist noch frei.' },
    ];
  });
}
