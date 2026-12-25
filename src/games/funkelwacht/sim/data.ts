/** All numbers of the game. No logic, no drawing. Distances are game pixels, times are seconds. */

export type HeroId = 'fox' | 'rabbit' | 'hedgehog' | 'frog' | 'cat' | 'owl';
export type WeaponId = 'funke' | 'ruebe' | 'stachel' | 'blase' | 'gluehwurm' | 'stern' | 'schein' | 'pilz' | 'wolke' | 'wind' | 'wolle' | 'melodie' | 'flieger';
export type PassiveId = 'kakao' | 'socken' | 'magnet' | 'brille' | 'zucker' | 'klee' | 'schal' | 'honig' | 'kristall' | 'muschel' | 'keks' | 'glocke' | 'feder';
export type StageId = 'garten' | 'moor' | 'gipfel' | 'strand' | 'wolken' | 'mond';
export type StatKey = 'might' | 'area' | 'haste' | 'speed' | 'armor' | 'regen' | 'magnet' | 'luck' | 'lasting' | 'maxHp' | 'xp' | 'nova' | 'dodge';

export const NIGHT = 7 * 60;
export const WEAPON_SLOTS = 5;
export const PASSIVE_SLOTS = 5;
export const TOP_LEVEL = 6;

export interface HeroDef { name: string; line: string; weapon: WeaponId; bonus: Partial<Record<StatKey, number>>; bonusText: string }
export const HEROES: Record<HeroId, HeroDef> = {
  fox: { name: 'Fips', line: 'Neugierig, flink, immer hungrig.', weapon: 'funke', bonus: { haste: 0.1 }, bonusText: 'Leuchtet 10 % öfter' },
  rabbit: { name: 'Mona', line: 'Hat für jeden Notfall eine Rübe.', weapon: 'ruebe', bonus: { speed: 0.12, maxHp: -10 }, bonusText: '12 % schneller, 10 Herzkraft weniger' },
  hedgehog: { name: 'Igor', line: 'Außen spitz, innen Pudding.', weapon: 'stachel', bonus: { armor: 2, maxHp: 20 }, bonusText: 'Dickes Fell und 20 Herzkraft mehr' },
  frog: { name: 'Quentin', line: 'Pustet Seifenblasen gegen Lampenfieber.', weapon: 'blase', bonus: { area: 0.15 }, bonusText: 'Alles leuchtet 15 % weiter' },
  cat: { name: 'Krümel', line: 'Ausnahmsweise wach. Wegen der Wolle.', weapon: 'wolle', bonus: { luck: 0.12, dodge: 0.08 }, bonusText: 'Mehr Glück und schlüpft oft davon' },
  owl: { name: 'Olga', line: 'Kennt jedes Schlaflied auswendig.', weapon: 'melodie', bonus: { nova: 0.3, xp: 0.08 }, bonusText: 'Lädt den Funkelstoß 30 % schneller' },
};

/** Every hero has a light burst of their own. All of them also push back whatever stands close. */
export const NOVAS: Record<HeroId, { name: string; text: string }> = {
  fox: { name: 'Feuerschweif', text: 'Fips saust los und zieht eine glühende Spur.' },
  rabbit: { name: 'Rübenregen', text: 'Riesenrüben fliegen in alle Richtungen und kommen zurück.' },
  hedgehog: { name: 'Stachelkugel', text: 'Igor rollt sich ein und walzt unverwundbar durch alles durch.' },
  frog: { name: 'Riesenblase', text: 'Alle ringsum schweben in einer Blase, bis sie platzt.' },
  cat: { name: 'Knäueljagd', text: 'Drei Riesenknäuel springen von Rand zu Rand.' },
  owl: { name: 'Schlafenszeit', text: 'Alles nickt ein, und im Schlaf wirkt dein Licht stärker.' },
};

export interface WeaponStats {
  dmg: number; cd: number;
  /** Projectiles, orbiting fireflies, stars or chain jumps. */
  n: number;
  area: number; speed: number; pierce: number; lasting: number;
}
export interface WeaponDef { name: string; text: string; pair: PassiveId; evo: { name: string; text: string }; levels: WeaponStats[] }

const grow = (base: WeaponStats, ...steps: Partial<WeaponStats>[]): WeaponStats[] => {
  const out = [base];
  for (const s of steps) out.push({ ...out[out.length - 1], ...s });
  return out;
};

/** levels[0..5] are levels 1 to 6, levels[6] is the evolved form. */
export const WEAPONS: Record<WeaponId, WeaponDef> = {
  funke: {
    name: 'Funkenwurf', text: 'Wirft Funken auf den nächsten Grummel.', pair: 'brille', evo: { name: 'Sonnenfunke', text: 'Suchende Funken, die durch alles hindurchfliegen.' },
    levels: grow({ dmg: 11, cd: 0.85, n: 1, area: 1, speed: 175, pierce: 1, lasting: 1.1 }, { n: 2 }, { dmg: 15, pierce: 2 }, { n: 3 }, { dmg: 20, cd: 0.72 }, { n: 4, pierce: 3 }, { dmg: 27, n: 6, pierce: 7, cd: 0.6, area: 1.3 }),
  },
  ruebe: {
    name: 'Rübenrang', text: 'Fliegt weit hinaus und kommt immer zurück.', pair: 'muschel', evo: { name: 'Goldrübe', text: 'Riesige Rüben, die beim Rückflug doppelt treffen.' },
    levels: grow({ dmg: 13, cd: 1.7, n: 1, area: 1, speed: 190, pierce: 99, lasting: 1 }, { dmg: 18 }, { n: 2 }, { dmg: 23, area: 1.25 }, { n: 3, cd: 1.5 }, { dmg: 30 }, { dmg: 46, n: 4, area: 1.8, cd: 1.25 }),
  },
  stachel: {
    name: 'Stachelkranz', text: 'Pikst in alle Richtungen zugleich.', pair: 'schal', evo: { name: 'Stachelsturm', text: 'Eine Spirale aus Stacheln, die nie aufhört.' },
    levels: grow({ dmg: 10, cd: 1.5, n: 6, area: 1, speed: 200, pierce: 1, lasting: 0.42 }, { n: 8 }, { dmg: 14, pierce: 2 }, { n: 10, lasting: 0.5 }, { dmg: 18, cd: 1.25 }, { n: 14, pierce: 3 }, { dmg: 24, n: 3, cd: 0.13, pierce: 3, lasting: 0.7 }),
  },
  blase: {
    name: 'Seifenblasen', text: 'Fangen Grummel ein und platzen dann.', pair: 'honig', evo: { name: 'Regenbogenblasen', text: 'Jede Blase platzt in drei neue.' },
    levels: grow({ dmg: 16, cd: 1.6, n: 1, area: 1, speed: 58, pierce: 1, lasting: 3 }, { n: 2 }, { dmg: 22, area: 1.2 }, { n: 3 }, { dmg: 28, cd: 1.35 }, { n: 4, area: 1.4 }, { dmg: 36, n: 5, cd: 1.15, area: 1.55 }),
  },
  gluehwurm: {
    name: 'Glühwürmchen', text: 'Kreisen um dich und stupsen alles weg.', pair: 'zucker', evo: { name: 'Leuchtschwarm', text: 'Zwei Ringe, die gegeneinander tanzen.' },
    levels: grow({ dmg: 8, cd: 0.45, n: 2, area: 1, speed: 2.5, pierce: 99, lasting: 1 }, { n: 3 }, { dmg: 12, area: 1.15 }, { n: 4 }, { dmg: 16, speed: 3 }, { n: 6, area: 1.25 }, { dmg: 22, n: 12, area: 1.4, speed: 3.2 }),
  },
  stern: {
    name: 'Sternenregen', text: 'Lässt Sterne auf Grummel plumpsen.', pair: 'klee', evo: { name: 'Kometenschauer', text: 'Kometen, die brennende Spuren hinterlassen.' },
    levels: grow({ dmg: 22, cd: 1.9, n: 1, area: 1, speed: 1, pierce: 99, lasting: 1 }, { n: 2 }, { dmg: 30, area: 1.2 }, { n: 3 }, { dmg: 38, cd: 1.55 }, { n: 4, area: 1.35 }, { dmg: 52, n: 6, cd: 1.3, area: 1.7 }),
  },
  schein: {
    name: 'Laternenschein', text: 'Dein Licht wird warm und wehrt sich.', pair: 'kakao', evo: { name: 'Sonnenaufgang', text: 'Heller Schein, der dich beim Leuchten heilt.' },
    levels: grow({ dmg: 4, cd: 0.45, n: 1, area: 1, speed: 1, pierce: 99, lasting: 1 }, { dmg: 6 }, { area: 1.2 }, { dmg: 9 }, { area: 1.4, cd: 0.4 }, { dmg: 13 }, { dmg: 20, area: 1.8, cd: 0.33 }),
  },
  pilz: {
    name: 'Pilzpuffer', text: 'Lässt Pilze fallen, die Sporen pusten.', pair: 'magnet', evo: { name: 'Pilzreigen', text: 'Jeder Puff sät zwei neue Pilze.' },
    levels: grow({ dmg: 20, cd: 2.2, n: 1, area: 1, speed: 1, pierce: 99, lasting: 1.6 }, { dmg: 27 }, { n: 2 }, { area: 1.25, lasting: 2.2 }, { dmg: 36, cd: 1.9 }, { n: 3 }, { dmg: 46, n: 3, area: 1.6, cd: 1.6, lasting: 2.8 }),
  },
  wolke: {
    name: 'Donnerwölkchen', text: 'Folgt den Grummeln und blitzt.', pair: 'kristall', evo: { name: 'Gewitterfreunde', text: 'Zwei Wolken, deren Blitze weit springen.' },
    levels: grow({ dmg: 17, cd: 1.35, n: 1, area: 1, speed: 1, pierce: 1, lasting: 1 }, { n: 2 }, { dmg: 24 }, { n: 4 }, { dmg: 30, cd: 1.1 }, { n: 6 }, { dmg: 38, n: 9, cd: 0.8, area: 1.4 }),
  },
  wind: {
    name: 'Pustewind', text: 'Ein Windstoß in Laufrichtung schiebt alles fort.', pair: 'socken', evo: { name: 'Wirbelwind', text: 'Pustet nach vorn, hinten und zu den Seiten.' },
    levels: grow({ dmg: 12, cd: 1.8, n: 1, area: 1, speed: 165, pierce: 99, lasting: 0.75 }, { dmg: 17 }, { area: 1.25 }, { n: 2 }, { dmg: 24, cd: 1.5 }, { area: 1.5 }, { dmg: 32, n: 4, area: 1.75, cd: 1.25 }),
  },
  wolle: {
    name: 'Wollknäuel', text: 'Hüpft von Grummel zu Grummel.', pair: 'keks', evo: { name: 'Riesenknäuel', text: 'Wächst mit jedem Hüpfer und wird nicht müde.' },
    levels: grow({ dmg: 14, cd: 1.5, n: 1, area: 1, speed: 190, pierce: 4, lasting: 2.6 }, { pierce: 6 }, { dmg: 19 }, { n: 2 }, { dmg: 25, cd: 1.3 }, { n: 3, pierce: 8 }, { dmg: 30, n: 3, pierce: 18, area: 1.2, cd: 1.3, lasting: 4 }),
  },
  melodie: {
    name: 'Spieluhr', text: 'Klangwellen machen Grummel schläfrig.', pair: 'glocke', evo: { name: 'Schlaflied', text: 'Drei Wellen hintereinander, bei denen alle einnicken.' },
    levels: grow({ dmg: 12, cd: 2.1, n: 1, area: 1, speed: 105, pierce: 99, lasting: 1 }, { dmg: 17 }, { area: 1.2 }, { n: 2 }, { dmg: 23, cd: 1.8 }, { area: 1.4 }, { dmg: 27, n: 3, area: 1.6, cd: 1.5 }),
  },
  flieger: {
    name: 'Papierflieger', text: 'Segeln in weiten Schleifen um dich herum.', pair: 'feder', evo: { name: 'Fliegerstaffel', text: 'Eine ganze Staffel, die Funken streut.' },
    levels: grow({ dmg: 13, cd: 1.6, n: 1, area: 1, speed: 150, pierce: 5, lasting: 2.2 }, { n: 2 }, { dmg: 18, pierce: 7 }, { n: 3 }, { dmg: 24, cd: 1.35 }, { n: 4, pierce: 10 }, { dmg: 30, n: 6, pierce: 16, cd: 1.2, area: 1.3 }),
  },
};

export interface PassiveDef { name: string; text: string; stat: StatKey; per: number }
export const PASSIVES: Record<PassiveId, PassiveDef> = {
  kakao: { name: 'Heißer Kakao', text: '+15 Herzkraft', stat: 'maxHp', per: 15 },
  socken: { name: 'Flauschsocken', text: '7 % schneller laufen', stat: 'speed', per: 0.07 },
  magnet: { name: 'Magnetchen', text: 'Funkel aus 30 % mehr Entfernung', stat: 'magnet', per: 0.3 },
  brille: { name: 'Eulenbrille', text: 'Alles leuchtet 9 % weiter', stat: 'area', per: 0.09 },
  zucker: { name: 'Zuckerwürfel', text: 'Alles leuchtet 7 % öfter', stat: 'haste', per: 0.07 },
  klee: { name: 'Glücksklee', text: 'Mehr Glückstreffer und Fundstücke', stat: 'luck', per: 0.08 },
  schal: { name: 'Wollschal', text: 'Jeder Stupser tut 1 weniger weh', stat: 'armor', per: 1 },
  honig: { name: 'Honigglas', text: 'Heilt 0,3 pro Sekunde', stat: 'regen', per: 0.3 },
  kristall: { name: 'Kristallsplitter', text: '10 % mehr Schaden', stat: 'might', per: 0.1 },
  muschel: { name: 'Echomuschel', text: 'Alles hält 12 % länger', stat: 'lasting', per: 0.12 },
  keks: { name: 'Keksdose', text: '8 % mehr aus jedem Funkel', stat: 'xp', per: 0.08 },
  glocke: { name: 'Glöckchen', text: 'Funkelstoß lädt 18 % schneller', stat: 'nova', per: 0.18 },
  feder: { name: 'Glücksfeder', text: '5 % Chance, einem Stupser zu entwischen', stat: 'dodge', per: 0.05 },
};
export const PASSIVE_TOP = 5;

export type DreamId = 'echo' | 'kissen' | 'glutpfoten' | 'ruhe' | 'rausch' | 'wunsch' | 'seifenhaut' | 'snack' | 'riese' | 'nachhall' | 'augen' | 'glaeser' | 'gaehnen' | 'hand' | 'trotz' | 'kerze' | 'freund' | 'volltreffer';
/** Dreams bend a rule instead of raising a number. Every second lantern brings one; `icon` borrows the picture of a gift. */
export const DREAMS: Record<DreamId, { name: string; text: string; icon: string }> = {
  echo: { name: 'Echo', text: 'Jede dritte Gabe leuchtet gleich noch einmal.', icon: 'glocke' },
  kissen: { name: 'Kissenschlacht', text: 'Wer einschläft, stößt oft auch seine Nachbarn um.', icon: 'feder' },
  glutpfoten: { name: 'Heiße Pfoten', text: 'Wo du läufst, glüht der Boden nach.', icon: 'funke' },
  ruhe: { name: 'Stiller Moment', text: 'Stehst du still, tust du 70 % mehr Schaden.', icon: 'mond' },
  rausch: { name: 'Laufrausch', text: 'Je länger du läufst, desto schneller leuchtet alles.', icon: 'socken' },
  wunsch: { name: 'Wunschfunkel', text: 'Alle 15 Funkel fallen drei Sterne vom Himmel.', icon: 'stern' },
  seifenhaut: { name: 'Seifenhaut', text: 'Eine Blase fängt alle 12 Sekunden einen Stupser ab.', icon: 'blase' },
  snack: { name: 'Mitternachtssnack', text: 'Alle 40 Schläfer heilen dich um 8.', icon: 'keks' },
  riese: { name: 'Große Träume', text: 'Alles leuchtet 40 % weiter, aber du läufst 8 % langsamer.', icon: 'brille' },
  nachhall: { name: 'Nachhall', text: 'Nach dem Funkelstoß ist er gleich wieder halb voll.', icon: 'schein' },
  augen: { name: 'Müde Augen', text: 'Wer fast eingeschlafen ist, nickt sofort ein.', icon: 'buch' },
  glaeser: { name: 'Gläserne Nacht', text: 'Dreimal so viele Gläser stehen herum.', icon: 'honig' },
  gaehnen: { name: 'Gähnen steckt an', text: 'Jeder zehnte Treffer macht für einen Moment schläfrig.', icon: 'melodie' },
  hand: { name: 'Glückshand', text: 'Viermal neu würfeln, und in Truhen liegt mehr.', icon: 'wuerfel' },
  trotz: { name: 'Trotzkopf', text: 'Wirst du gestupst, wirfst du alle ringsum zurück.', icon: 'stachel' },
  kerze: { name: 'Kerze an zwei Enden', text: '60 % mehr Schaden, aber nur noch halb so viel Herzkraft.', icon: 'schal' },
  freund: { name: 'Beste Freunde', text: 'Dein Freund hilft doppelt so oft und doppelt so stark.', icon: 'herz' },
  volltreffer: { name: 'Volltreffer', text: 'Glückstreffer kommen öfter und zählen vierfach.', icon: 'klee' },
};

/** Grummel who have been put to bed often enough come along as a friend. */
export type PalWork = 'bump' | 'fetch' | 'doze' | 'dig' | 'scare' | 'stomp' | 'throw' | 'heal' | 'steal' | 'zap';
export const FRIENDS: Partial<Record<FoeId, { name: string; text: string; need: number; work: PalWork; every: number }>> = {
  grummel: { name: 'Knuff', text: 'Rempelt den nächsten Grummel an.', need: 300, work: 'bump', every: 1.7 },
  motte: { name: 'Flora', text: 'Holt Funkel, die weit weg liegen.', need: 250, work: 'fetch', every: 0.35 },
  schnarchpilz: { name: 'Schnorch', text: 'Schnarcht so ansteckend, dass alle ringsum einnicken.', need: 120, work: 'doze', every: 5.5 },
  maulwurf: { name: 'Buddel', text: 'Gräbt immer wieder etwas Schönes aus.', need: 80, work: 'dig', every: 16 },
  geist: { name: 'Huhu', text: 'Erschreckt alle, die dir zu nahe kommen.', need: 300, work: 'scare', every: 4.5 },
  unke: { name: 'Platsch', text: 'Hüpft mitten ins Getümmel.', need: 150, work: 'stomp', every: 3 },
  schneeling: { name: 'Flocke', text: 'Wirft Schneebälle.', need: 250, work: 'throw', every: 1.3 },
  qualle: { name: 'Glibber', text: 'Leuchtet dich alle paar Sekunden ein bisschen gesund.', need: 200, work: 'heal', every: 7 },
  stibitz: { name: 'Mops', text: 'Findet überall Sternenstaub. Frag nicht, wo.', need: 5, work: 'steal', every: 12 },
  schaefchen: { name: 'Bommel', text: 'Hüpft herum. Wer mitzählt, schläft ein.', need: 250, work: 'doze', every: 4.5 },
  schuechterling: { name: 'Zipfel', text: 'Traut sich nur bei dir: Zupft an Decken, bis alle umfallen.', need: 200, work: 'bump', every: 1.1 },
  blitzling: { name: 'Zapp', text: 'Hat Schluckauf, und der blitzt.', need: 100, work: 'zap', every: 2.6 },
};

/** What a leader can do besides being big. */
export type TrickId = 'ruf' | 'blase' | 'stampf' | 'sturm';
export const TRICKS: Record<TrickId, { name: string; color: string }> = {
  ruf: { name: 'Er ruft seine Freunde!', color: '#ffc14f' }, blase: { name: 'Er steckt in einer Blase!', color: '#86d0ff' }, stampf: { name: 'Er stampft gern!', color: '#ff7f7a' }, sturm: { name: 'Er nimmt Anlauf!', color: '#92f59b' },
};

export type Brain = 'walk' | 'flutter' | 'charge' | 'shoot' | 'ghost' | 'dig' | 'hop' | 'roll' | 'crab' | 'puff' | 'thief' | 'zap' | 'shy' | 'ring' | 'boss';
export interface FoeDef {
  sheet: string; hp: number; speed: number; dmg: number; r: number; brain: Brain;
  /** 1 = pushed normally, 0 = does not budge. */
  push: number;
  xp: 1 | 2 | 3;
  /** Sprite height above ground for flyers. */
  splits?: FoeId; spores?: boolean;
}
export type FoeId = 'grummel' | 'motte' | 'schnarchpilz' | 'kastanie' | 'geist' | 'schnecke' | 'irrlicht' | 'kraehe' | 'schneeling' | 'schneechen' | 'pinguin' | 'zapfen' | 'yeti' | 'mottenkoenigin' | 'moorkoenig' | 'nachtbaer' | 'maulwurf' | 'unke' | 'lawinchen' | 'stibitz' | 'krabbe' | 'qualle' | 'seestern' | 'kugelfisch' | 'flutkrake' | 'schaefchen' | 'drachling' | 'blitzling' | 'wolkenwal' | 'wolkendrache' | 'sternling' | 'schuechterling' | 'weckerling' | 'kaeserad' | 'langenacht';
export const FOES: Record<FoeId, FoeDef> = {
  grummel: { sheet: 'grummel', hp: 14, speed: 27, dmg: 7, r: 8, brain: 'walk', push: 1, xp: 1 },
  motte: { sheet: 'motte', hp: 9, speed: 43, dmg: 5, r: 7, brain: 'flutter', push: 1.3, xp: 1 },
  schnarchpilz: { sheet: 'schnarchpilz', hp: 58, speed: 17, dmg: 11, r: 10, brain: 'walk', push: 0.35, xp: 2, spores: true },
  kastanie: { sheet: 'kastanie', hp: 30, speed: 30, dmg: 11, r: 9, brain: 'charge', push: 0.7, xp: 2 },
  geist: { sheet: 'geist', hp: 24, speed: 32, dmg: 8, r: 8, brain: 'ghost', push: 0.9, xp: 1 },
  schnecke: { sheet: 'schnecke', hp: 78, speed: 16, dmg: 10, r: 10, brain: 'walk', push: 0.15, xp: 2 },
  irrlicht: { sheet: 'irrlicht', hp: 22, speed: 34, dmg: 8, r: 7, brain: 'shoot', push: 1, xp: 2 },
  kraehe: { sheet: 'kraehe', hp: 26, speed: 46, dmg: 10, r: 8, brain: 'charge', push: 1, xp: 1 },
  schneeling: { sheet: 'schneeling', hp: 40, speed: 27, dmg: 10, r: 9, brain: 'walk', push: 0.7, xp: 1, splits: 'schneechen' },
  schneechen: { sheet: 'schneechen', hp: 14, speed: 42, dmg: 6, r: 6, brain: 'walk', push: 1.3, xp: 1 },
  pinguin: { sheet: 'pinguin', hp: 38, speed: 32, dmg: 12, r: 8, brain: 'charge', push: 0.8, xp: 2 },
  zapfen: { sheet: 'zapfen', hp: 32, speed: 30, dmg: 10, r: 8, brain: 'shoot', push: 0.8, xp: 2 },
  yeti: { sheet: 'yeti', hp: 130, speed: 21, dmg: 15, r: 12, brain: 'walk', push: 0.15, xp: 3 },
  maulwurf: { sheet: 'maulwurf', hp: 34, speed: 58, dmg: 11, r: 9, brain: 'dig', push: 0.6, xp: 2 },
  unke: { sheet: 'unke', hp: 30, speed: 92, dmg: 10, r: 9, brain: 'hop', push: 0.9, xp: 1 },
  lawinchen: { sheet: 'lawinchen', hp: 46, speed: 26, dmg: 13, r: 9, brain: 'roll', push: 0.4, xp: 2 },
  stibitz: { sheet: 'stibitz', hp: 150, speed: 61, dmg: 0, r: 9, brain: 'thief', push: 0.1, xp: 3 },
  krabbe: { sheet: 'krabbe', hp: 30, speed: 38, dmg: 11, r: 10, brain: 'crab', push: 0.6, xp: 1 },
  qualle: { sheet: 'qualle', hp: 20, speed: 33, dmg: 9, r: 8, brain: 'flutter', push: 1.2, xp: 1 },
  seestern: { sheet: 'seestern', hp: 44, speed: 28, dmg: 12, r: 8, brain: 'roll', push: 0.6, xp: 2 },
  kugelfisch: { sheet: 'kugelfisch', hp: 60, speed: 24, dmg: 11, r: 9, brain: 'puff', push: 0.5, xp: 2 },
  schaefchen: { sheet: 'schaefchen', hp: 34, speed: 31, dmg: 11, r: 9, brain: 'walk', push: 0.9, xp: 1 },
  drachling: { sheet: 'drachling', hp: 28, speed: 40, dmg: 12, r: 8, brain: 'charge', push: 1.2, xp: 1 },
  blitzling: { sheet: 'blitzling', hp: 36, speed: 30, dmg: 13, r: 9, brain: 'zap', push: 0.9, xp: 2 },
  wolkenwal: { sheet: 'wolkenwal', hp: 150, speed: 20, dmg: 15, r: 14, brain: 'puff', push: 0.12, xp: 3 },
  sternling: { sheet: 'sternling', hp: 30, speed: 38, dmg: 12, r: 8, brain: 'flutter', push: 1.1, xp: 1 },
  schuechterling: { sheet: 'schuechterling', hp: 40, speed: 37, dmg: 14, r: 8, brain: 'shy', push: 0.9, xp: 1 },
  weckerling: { sheet: 'weckerling', hp: 44, speed: 30, dmg: 12, r: 8, brain: 'ring', push: 0.8, xp: 2 },
  kaeserad: { sheet: 'kaeserad', hp: 110, speed: 24, dmg: 16, r: 11, brain: 'roll', push: 0.25, xp: 3 },
  langenacht: { sheet: 'langenacht', hp: 26000, speed: 26, dmg: 25, r: 25, brain: 'boss', push: 0, xp: 3 },
  wolkendrache: { sheet: 'wolkendrache', hp: 25000, speed: 28, dmg: 24, r: 24, brain: 'boss', push: 0, xp: 3 },
  flutkrake: { sheet: 'flutkrake', hp: 17500, speed: 26, dmg: 23, r: 24, brain: 'boss', push: 0, xp: 3 },
  mottenkoenigin: { sheet: 'mottenkoenigin', hp: 12500, speed: 34, dmg: 16, r: 20, brain: 'boss', push: 0, xp: 3 },
  moorkoenig: { sheet: 'moorkoenig', hp: 15500, speed: 24, dmg: 19, r: 24, brain: 'boss', push: 0, xp: 3 },
  nachtbaer: { sheet: 'nachtbaer', hp: 22000, speed: 30, dmg: 22, r: 22, brain: 'boss', push: 0, xp: 3 },
};
export const BOSS_NAMES: Partial<Record<FoeId, string>> = { mottenkoenigin: 'Mottenkönigin', moorkoenig: 'Der Moorkönig', nachtbaer: 'Der Nachtbär', flutkrake: 'Käpt’n Flutkrake', wolkendrache: 'Drache Schnauf', langenacht: 'Die Lange Nacht' };
/** What the dream book says about them. */
export const LORE: Record<FoeId, [name: string, text: string]> = {
  grummel: ['Grummel', 'Wollte nur kurz raus und fand das Bett nicht mehr.'],
  motte: ['Mottchen', 'Verliebt in jede Laterne. In jede.'],
  schnarchpilz: ['Schnarchpilz', 'Niest Sporen, wenn man ihn weckt.'],
  kastanie: ['Rempelkastanie', 'Nimmt Anlauf, bereut es sofort.'],
  maulwurf: ['Herr Schaufel', 'Trägt eine Lampe, weil er sich im Dunkeln fürchtet.'],
  geist: ['Hauch', 'Wird durchsichtig, wenn ihm etwas peinlich ist.'],
  schnecke: ['Moosschnecke', 'Ist seit letztem Dienstag unterwegs.'],
  irrlicht: ['Irrlicht', 'Zeigt gern den Weg. Leider den falschen.'],
  kraehe: ['Zeterkrähe', 'Hat immer das letzte Wort.'],
  unke: ['Hüpfunke', 'Unkt, dass es morgen regnet.'],
  schneeling: ['Schneeling', 'In jedem stecken zwei kleinere.'],
  schneechen: ['Schneechen', 'Will auch schon mitgrummeln.'],
  pinguin: ['Rutschpinguin', 'Bremsen hat ihm keiner gezeigt.'],
  zapfen: ['Klirrzapfen', 'Bekommt bei Wärme kalte Füße.'],
  yeti: ['Yeti', 'Sammelt heimlich Schneekugeln.'],
  lawinchen: ['Lawinchen', 'Kam ins Rollen und fand es prima.'],
  krabbe: ['Seitkrabbe', 'Geht jedem Streit seitlich entgegen.'],
  qualle: ['Traumqualle', 'Leuchtet, sobald sie an Musik denkt.'],
  seestern: ['Radstern', 'Schlägt Räder bis zum Umfallen.'],
  kugelfisch: ['Pusteblase', 'Bläst sich auf und meint es nicht so.'],
  stibitz: ['Stibitz', 'Leiht sich Sternenstaub. Auf unbestimmte Zeit.'],
  schaefchen: ['Schäfchenwolke', 'Zählt abends Menschen, um einzuschlafen.'],
  drachling: ['Papierdrachen', 'Hat seine Schnur verloren und sucht sie überall.'],
  blitzling: ['Hickser', 'Einmal kalten Tee getrunken, seitdem blitzt es.'],
  wolkenwal: ['Wolkenwal', 'Für einen Wal ist er wirklich winzig.'],
  sternling: ['Sternling', 'Sollte längst am Himmel hängen.'],
  schuechterling: ['Schüchterling', 'Schau hin, und er bleibt stehen. Schau weg, und er schleicht.'],
  weckerling: ['Weckerling', 'Klingelt alle wach, am liebsten kurz vor dem Einschlafen.'],
  kaeserad: ['Käserad', 'Ein Stück Mond, das ins Rollen kam.'],
  mottenkoenigin: ['Mottenkönigin', 'Regiert von Sonnenuntergang bis Sonnenaufgang.'],
  moorkoenig: ['Der Moorkönig', 'Seine Krone fand er in einer Pfütze.'],
  nachtbaer: ['Der Nachtbär', 'Sucht seit dem Winter sein Kopfkissen.'],
  flutkrake: ['Käpt’n Flutkrake', 'Acht Arme, und keiner findet den Wecker.'],
  wolkendrache: ['Drache Schnauf', 'Hütet einen Schatz aus Kissen.'],
  langenacht: ['Die Lange Nacht', 'War noch nie im Bett. Es hat sie nie jemand gefragt.'],
};

export interface StageDef {
  name: string; line: string; boss: FoeId;
  /** Foe health and damage compared to the first night. */
  hard: number;
  waves: { from: number; to: number; foe: FoeId; weight: number }[];
  elites: { at: number; foe: FoeId }[];
  /** Extra beats: a ring closing in, or a flock crossing the screen. */
  beats: { at: number; kind: 'ring' | 'flock'; foe: FoeId; n: number }[];
  /** Wind that carries everyone along for a few seconds. */
  gusts?: boolean;
}
const END = 99999;
export const STAGES: Record<StageId, StageDef> = {
  garten: {
    name: 'Mondgarten', line: 'Hier duftet es nach Klee und Mitternacht.', boss: 'mottenkoenigin', hard: 1,
    waves: [{ from: 0, to: END, foe: 'grummel', weight: 10 }, { from: 45, to: END, foe: 'motte', weight: 7 }, { from: 120, to: END, foe: 'schnarchpilz', weight: 3 }, { from: 190, to: END, foe: 'kastanie', weight: 4 }, { from: 230, to: END, foe: 'maulwurf', weight: 3 }],
    elites: [{ at: 100, foe: 'grummel' }, { at: 210, foe: 'schnarchpilz' }, { at: 330, foe: 'kastanie' }],
    beats: [{ at: 75, kind: 'flock', foe: 'motte', n: 14 }, { at: 150, kind: 'ring', foe: 'grummel', n: 22 }, { at: 240, kind: 'flock', foe: 'motte', n: 26 }, { at: 300, kind: 'ring', foe: 'schnarchpilz', n: 16 }, { at: 370, kind: 'ring', foe: 'grummel', n: 36 }],
  },
  moor: {
    name: 'Nebelmoor', line: 'Wer hier gluckst, ist nicht immer das Wasser.', boss: 'moorkoenig', hard: 1.28,
    waves: [{ from: 0, to: END, foe: 'geist', weight: 9 }, { from: 0, to: 120, foe: 'grummel', weight: 5 }, { from: 50, to: END, foe: 'schnecke', weight: 3 }, { from: 100, to: END, foe: 'irrlicht', weight: 2.5 }, { from: 160, to: END, foe: 'kraehe', weight: 5 }, { from: 205, to: END, foe: 'unke', weight: 5 }],
    elites: [{ at: 90, foe: 'geist' }, { at: 200, foe: 'schnecke' }, { at: 320, foe: 'irrlicht' }],
    beats: [{ at: 70, kind: 'ring', foe: 'geist', n: 18 }, { at: 140, kind: 'flock', foe: 'kraehe', n: 14 }, { at: 230, kind: 'ring', foe: 'schnecke', n: 18 }, { at: 290, kind: 'flock', foe: 'kraehe', n: 24 }, { at: 365, kind: 'ring', foe: 'geist', n: 36 }],
  },
  gipfel: {
    name: 'Frostgipfel', line: 'So still, dass man die Sterne knistern hört.', boss: 'nachtbaer', hard: 1.5,
    waves: [{ from: 0, to: END, foe: 'schneeling', weight: 8 }, { from: 40, to: END, foe: 'pinguin', weight: 5 }, { from: 110, to: END, foe: 'zapfen', weight: 2.5 }, { from: 180, to: END, foe: 'yeti', weight: 2.5 }, { from: 240, to: END, foe: 'schneechen', weight: 5 }, { from: 75, to: END, foe: 'lawinchen', weight: 2.5 }],
    elites: [{ at: 90, foe: 'schneeling' }, { at: 200, foe: 'pinguin' }, { at: 320, foe: 'yeti' }],
    beats: [{ at: 65, kind: 'flock', foe: 'pinguin', n: 10 }, { at: 140, kind: 'ring', foe: 'schneechen', n: 28 }, { at: 225, kind: 'flock', foe: 'pinguin', n: 20 }, { at: 290, kind: 'ring', foe: 'schneeling', n: 24 }, { at: 365, kind: 'ring', foe: 'yeti', n: 14 }],
  },
  strand: {
    name: 'Sternenstrand', line: 'Die Flut bringt Muscheln, Träume und Besuch.', boss: 'flutkrake', hard: 1.68,
    waves: [{ from: 0, to: END, foe: 'krabbe', weight: 8 }, { from: 0, to: END, foe: 'qualle', weight: 5 }, { from: 60, to: END, foe: 'seestern', weight: 3 }, { from: 130, to: END, foe: 'kugelfisch', weight: 2.5 }],
    elites: [{ at: 80, foe: 'krabbe' }, { at: 190, foe: 'qualle' }, { at: 310, foe: 'kugelfisch' }],
    beats: [{ at: 65, kind: 'flock', foe: 'qualle', n: 14 }, { at: 140, kind: 'ring', foe: 'krabbe', n: 26 }, { at: 225, kind: 'flock', foe: 'seestern', n: 16 }, { at: 290, kind: 'ring', foe: 'qualle', n: 30 }, { at: 365, kind: 'ring', foe: 'kugelfisch', n: 18 }],
  },
  wolken: {
    name: 'Wolkenreich', line: 'Hier oben ist der Boden weich und der Wind frech.', boss: 'wolkendrache', hard: 2.05, gusts: true,
    waves: [{ from: 0, to: END, foe: 'schaefchen', weight: 9 }, { from: 35, to: END, foe: 'drachling', weight: 5 }, { from: 100, to: END, foe: 'blitzling', weight: 2.2 }, { from: 180, to: END, foe: 'wolkenwal', weight: 1.3 }],
    elites: [{ at: 80, foe: 'schaefchen' }, { at: 190, foe: 'drachling' }, { at: 310, foe: 'wolkenwal' }],
    beats: [{ at: 65, kind: 'flock', foe: 'schaefchen', n: 14 }, { at: 140, kind: 'ring', foe: 'schaefchen', n: 26 }, { at: 225, kind: 'flock', foe: 'drachling', n: 20 }, { at: 290, kind: 'ring', foe: 'schaefchen', n: 34 }, { at: 365, kind: 'ring', foe: 'wolkenwal', n: 12 }],
  },
  mond: {
    name: 'Hinterm Mond', line: 'Hier liegen alle Träume, die noch keiner geträumt hat.', boss: 'langenacht', hard: 2.1,
    waves: [{ from: 0, to: END, foe: 'sternling', weight: 9 }, { from: 40, to: END, foe: 'schuechterling', weight: 4 }, { from: 95, to: END, foe: 'weckerling', weight: 2 }, { from: 170, to: END, foe: 'kaeserad', weight: 1.8 }],
    elites: [{ at: 80, foe: 'sternling' }, { at: 190, foe: 'schuechterling' }, { at: 310, foe: 'kaeserad' }],
    beats: [{ at: 70, kind: 'flock', foe: 'sternling', n: 13 }, { at: 140, kind: 'ring', foe: 'schuechterling', n: 22 }, { at: 225, kind: 'flock', foe: 'kaeserad', n: 9 }, { at: 290, kind: 'ring', foe: 'sternling', n: 34 }, { at: 365, kind: 'ring', foe: 'schuechterling', n: 32 }],
  },
};
export const STAGE_ORDER: StageId[] = ['garten', 'moor', 'gipfel', 'strand', 'wolken', 'mond'];

/** Every lantern gives something else, so the way through the night is a choice. */
export type LightId = 'gold' | 'rot' | 'blau' | 'lila' | 'gruen' | 'rosa';
export const LIGHTS: Record<LightId, { name: string; text: string; stat: StatKey; per: number; color: string }> = {
  gold: { name: 'Goldlicht', text: '10 % mehr Schaden', stat: 'might', per: 0.1, color: '#ffc14f' },
  rot: { name: 'Herzlicht', text: '25 Herzkraft mehr', stat: 'maxHp', per: 25, color: '#ff7f7a' },
  blau: { name: 'Flinklicht', text: 'alles leuchtet 8 % öfter', stat: 'haste', per: 0.08, color: '#79bfff' },
  lila: { name: 'Weitlicht', text: 'alles leuchtet 10 % weiter', stat: 'area', per: 0.1, color: '#c795ff' },
  gruen: { name: 'Lauflicht', text: '8 % schneller laufen', stat: 'speed', per: 0.08, color: '#8df08f' },
  rosa: { name: 'Lernlicht', text: '12 % mehr aus jedem Funkel', stat: 'xp', per: 0.12, color: '#ff9bdc' },
};

/** Moon phases make a place that is already calm harder again. Each adds to the ones before. */
export const MOONS = ['Neumond', 'Schmale Sichel', 'Halbmond', 'Dicker Mond', 'Vollmond', 'Blauer Mond'];
export const MOON_RULES = ['Eine Nacht wie immer', 'Grummel sind zäher', 'Grummel sind flinker', 'Anführer kommen zu zweit', 'Herzen sind selten', 'Der Boss ist von Anfang an wütend'];

/** Small things that happen in a night, besides lanterns and Grummel. */
export type GuestKind = 'schnuppe' | 'lichtlein' | 'mondkreis' | 'stibitz';
export const GUESTS: Record<GuestKind, { call: string; done: string; time: number; color: string }> = {
  schnuppe: { call: 'Eine Sternschnuppe! Lauf hin!', done: 'Wunsch erfüllt!', time: 24, color: '#9fb4ff' },
  lichtlein: { call: 'Fünf Lichtlein haben sich verlaufen', done: 'Alle Lichtlein sind beisammen!', time: 55, color: '#ffe27a' },
  mondkreis: { call: 'Ein Mondkreis! Bleib darin stehen', done: 'Der Mond schenkt dir etwas!', time: 50, color: '#d9c4ff' },
  stibitz: { call: 'Stibitz hat Sternenstaub! Hinterher!', done: 'Stibitz lässt alles fallen!', time: 32, color: '#ffc14f' },
};

/** Permanent upgrades bought with stardust. */
export interface PermDef { name: string; text: string; icon: string; costs: number[]; stat?: StatKey; per?: number }
export type PermId = 'kraft' | 'herz' | 'fell' | 'pfoten' | 'weite' | 'eile' | 'finder' | 'lernen' | 'glueck' | 'wuerfel' | 'nochmal';
export const PERMS: Record<PermId, PermDef> = {
  kraft: { name: 'Hellerer Docht', text: '+5 % Schaden', icon: 'schein', costs: [40, 90, 170, 280, 420], stat: 'might', per: 0.05 },
  herz: { name: 'Warmes Herz', text: '+10 Herzkraft', icon: 'herz', costs: [30, 70, 140, 240, 380], stat: 'maxHp', per: 10 },
  fell: { name: 'Dickes Fell', text: 'Stupser tun 1 weniger weh', icon: 'schal', costs: [80, 200, 420], stat: 'armor', per: 1 },
  pfoten: { name: 'Leise Pfoten', text: '3 % schneller', icon: 'socken', costs: [50, 120, 230, 380], stat: 'speed', per: 0.03 },
  weite: { name: 'Klares Glas', text: '4 % weiter leuchten', icon: 'brille', costs: [50, 120, 230, 380], stat: 'area', per: 0.04 },
  eile: { name: 'Zunder', text: '4 % öfter leuchten', icon: 'zucker', costs: [60, 140, 260, 420], stat: 'haste', per: 0.04 },
  finder: { name: 'Spürnase', text: '+20 % Sammelweite', icon: 'magnet', costs: [30, 80, 160], stat: 'magnet', per: 0.2 },
  lernen: { name: 'Gute-Nacht-Buch', text: '+6 % Funkel', icon: 'kristall', costs: [50, 120, 230, 380], stat: 'xp', per: 0.06 },
  glueck: { name: 'Sternschnuppe', text: 'Etwas mehr Glück', icon: 'klee', costs: [60, 150, 300], stat: 'luck', per: 0.06 },
  wuerfel: { name: 'Schüttelwürfel', text: 'Einmal mehr neu würfeln', icon: 'wuerfel', costs: [70, 180, 350] },
  nochmal: { name: 'Zweites Streichholz', text: 'Einmal pro Nacht wieder aufstehen', icon: 'funke', costs: [500] },
};

export interface Totals { sleep: number; lanterns: number; dust: number; bosses: number; nights: number; chests: number; guests: number; thieves: number; dailies: number }
export interface QuestDef { text: string; goal: number; dust: number; hero?: HeroId; read(t: Totals, best: Best): number }
export interface Best { minutes: number; level: number; sleep: number; lanterns: number; evos: number; won: StageId[]; endless: number; moon: number; met: number; friends: number; dreams: number; bond: number }
export const QUESTS: Record<string, QuestDef> = {
  laterne: { text: 'Zünde 3 Laternen an', goal: 3, dust: 30, hero: 'rabbit', read: (t) => t.lanterns },
  schlaf300: { text: 'Bring 500 Grummel ins Bett', goal: 500, dust: 40, hero: 'hedgehog', read: (t) => t.sleep },
  level18: { text: 'Erreiche Stufe 18 in einer Nacht', goal: 18, dust: 50, hero: 'frog', read: (_t, b) => b.level },
  fuenf: { text: 'Halte 5 Minuten durch', goal: 5, dust: 40, read: (_t, b) => b.minutes },
  garten: { text: 'Beruhige die Mottenkönigin', goal: 1, dust: 100, read: (_t, b) => Number(b.won.includes('garten')) },
  alle: { text: 'Zünde alle 6 Laternen einer Nacht an', goal: 6, dust: 80, read: (_t, b) => b.lanterns },
  erleuchtet: { text: 'Lass eine Gabe erstrahlen', goal: 1, dust: 60, read: (_t, b) => b.evos },
  truhen: { text: 'Öffne 10 Truhen', goal: 10, dust: 60, read: (t) => t.chests },
  moor: { text: 'Beruhige den Moorkönig', goal: 1, dust: 160, read: (_t, b) => Number(b.won.includes('moor')), hero: 'owl' },
  gaeste: { text: 'Erlebe 3 Begebenheiten in der Nacht', goal: 3, dust: 40, hero: 'cat', read: (t) => t.guests },
  schlaf800: { text: '800 Grummel in einer Nacht', goal: 800, dust: 100, read: (_t, b) => b.sleep },
  drei: { text: 'Drei erstrahlte Gaben in einer Nacht', goal: 3, dust: 150, read: (_t, b) => b.evos },
  gipfel: { text: 'Beruhige den Nachtbären', goal: 1, dust: 250, read: (_t, b) => Number(b.won.includes('gipfel')) },
  strand: { text: 'Beruhige Käpt’n Flutkrake', goal: 1, dust: 350, read: (_t, b) => Number(b.won.includes('strand')) },
  wolken: { text: 'Beruhige Drache Schnauf', goal: 1, dust: 450, read: (_t, b) => Number(b.won.includes('wolken')) },
  mond: { text: 'Bring die Lange Nacht ins Bett', goal: 1, dust: 600, read: (_t, b) => Number(b.won.includes('mond')) },
  herzen: { text: 'Werde mit einer Figur unzertrennlich', goal: 4, dust: 250, read: (_t, b) => b.bond },
  freund: { text: 'Freunde dich mit einem Grummel an', goal: 1, dust: 60, read: (_t, b) => b.friends },
  freunde: { text: 'Finde 8 Freunde', goal: 8, dust: 250, read: (_t, b) => b.friends },
  traeume: { text: 'Träum 3 Träume in einer Nacht', goal: 3, dust: 60, read: (_t, b) => b.dreams },
  tage: { text: 'Spiel an 5 Tagen die Nacht des Tages', goal: 5, dust: 200, read: (t) => t.dailies },
  stibitz: { text: 'Erwische Stibitz fünfmal', goal: 5, dust: 120, read: (t) => t.thieves },
  buch: { text: 'Triff 20 verschiedene Grummel', goal: 20, dust: 150, read: (_t, b) => b.met },
  halbmond: { text: 'Gewinne eine Nacht bei Halbmond', goal: 2, dust: 200, read: (_t, b) => b.moon },
  blaumond: { text: 'Gewinne eine Nacht bei Blauem Mond', goal: 5, dust: 600, read: (_t, b) => b.moon },
  laternen60: { text: 'Zünde insgesamt 60 Laternen an', goal: 60, dust: 200, read: (t) => t.lanterns },
  schlaf10k: { text: 'Bring 10.000 Grummel ins Bett', goal: 10000, dust: 300, read: (t) => t.sleep },
  endlos: { text: 'Wache 15 Minuten in einer endlosen Nacht', goal: 15, dust: 400, read: (_t, b) => b.endless },
};

/** The more nights somebody watches, the closer you get. Points come from minutes, lanterns and won nights. */
export const BONDS: { need: number; name: string; text: string }[] = [
  { need: 10, name: 'Bekannt', text: '5 % mehr Schaden' },
  { need: 28, name: 'Vertraut', text: 'Die eigene Gabe beginnt auf Stufe 2' },
  { need: 55, name: 'Befreundet', text: 'Jede Nacht beginnt mit einem Geschenk' },
  { need: 95, name: 'Unzertrennlich', text: 'Der Funkelstoß ist von Anfang an bereit' },
  { need: 150, name: 'Ein Herz und eine Funzel', text: 'Goldene Spuren, und jede Nacht beginnt mit einem Traum' },
];
