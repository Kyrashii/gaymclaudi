/** All numbers of the game. No logic, no drawing. Distances are game pixels, times are seconds. */

export type HeroId = 'fox' | 'rabbit' | 'hedgehog' | 'frog';
export type WeaponId = 'funke' | 'ruebe' | 'stachel' | 'blase' | 'gluehwurm' | 'stern' | 'schein' | 'pilz' | 'wolke' | 'wind';
export type PassiveId = 'kakao' | 'socken' | 'magnet' | 'brille' | 'zucker' | 'klee' | 'schal' | 'honig' | 'kristall' | 'muschel';
export type StageId = 'garten' | 'moor' | 'gipfel';
export type StatKey = 'might' | 'area' | 'haste' | 'speed' | 'armor' | 'regen' | 'magnet' | 'luck' | 'lasting' | 'maxHp' | 'xp';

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
};
export const PASSIVE_TOP = 5;

export type Brain = 'walk' | 'flutter' | 'charge' | 'shoot' | 'ghost' | 'boss';
export interface FoeDef {
  sheet: string; hp: number; speed: number; dmg: number; r: number; brain: Brain;
  /** 1 = pushed normally, 0 = does not budge. */
  push: number;
  xp: 1 | 2 | 3;
  /** Sprite height above ground for flyers. */
  splits?: FoeId; spores?: boolean;
}
export type FoeId = 'grummel' | 'motte' | 'schnarchpilz' | 'kastanie' | 'geist' | 'schnecke' | 'irrlicht' | 'kraehe' | 'schneeling' | 'schneechen' | 'pinguin' | 'zapfen' | 'yeti' | 'mottenkoenigin' | 'moorkoenig' | 'nachtbaer';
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
  mottenkoenigin: { sheet: 'mottenkoenigin', hp: 7500, speed: 34, dmg: 16, r: 20, brain: 'boss', push: 0, xp: 3 },
  moorkoenig: { sheet: 'moorkoenig', hp: 11000, speed: 24, dmg: 19, r: 24, brain: 'boss', push: 0, xp: 3 },
  nachtbaer: { sheet: 'nachtbaer', hp: 16000, speed: 30, dmg: 22, r: 22, brain: 'boss', push: 0, xp: 3 },
};
export const BOSS_NAMES: Partial<Record<FoeId, string>> = { mottenkoenigin: 'Mottenkönigin', moorkoenig: 'Der Moorkönig', nachtbaer: 'Der Nachtbär' };

export interface StageDef {
  name: string; line: string; boss: FoeId;
  /** Foe health and damage compared to the first night. */
  hard: number;
  waves: { from: number; to: number; foe: FoeId; weight: number }[];
  elites: { at: number; foe: FoeId }[];
  /** Extra beats: a ring closing in, or a flock crossing the screen. */
  beats: { at: number; kind: 'ring' | 'flock'; foe: FoeId; n: number }[];
}
const END = 99999;
export const STAGES: Record<StageId, StageDef> = {
  garten: {
    name: 'Mondgarten', line: 'Hier duftet es nach Klee und Mitternacht.', boss: 'mottenkoenigin', hard: 1,
    waves: [{ from: 0, to: END, foe: 'grummel', weight: 10 }, { from: 45, to: END, foe: 'motte', weight: 7 }, { from: 120, to: END, foe: 'schnarchpilz', weight: 3 }, { from: 190, to: END, foe: 'kastanie', weight: 4 }],
    elites: [{ at: 100, foe: 'grummel' }, { at: 210, foe: 'schnarchpilz' }, { at: 330, foe: 'kastanie' }],
    beats: [{ at: 75, kind: 'flock', foe: 'motte', n: 14 }, { at: 150, kind: 'ring', foe: 'grummel', n: 22 }, { at: 240, kind: 'flock', foe: 'motte', n: 26 }, { at: 300, kind: 'ring', foe: 'schnarchpilz', n: 16 }, { at: 370, kind: 'ring', foe: 'grummel', n: 36 }],
  },
  moor: {
    name: 'Nebelmoor', line: 'Wer hier gluckst, ist nicht immer das Wasser.', boss: 'moorkoenig', hard: 1.35,
    waves: [{ from: 0, to: END, foe: 'geist', weight: 9 }, { from: 0, to: 120, foe: 'grummel', weight: 5 }, { from: 50, to: END, foe: 'schnecke', weight: 3 }, { from: 100, to: END, foe: 'irrlicht', weight: 2.5 }, { from: 160, to: END, foe: 'kraehe', weight: 5 }],
    elites: [{ at: 90, foe: 'geist' }, { at: 200, foe: 'schnecke' }, { at: 320, foe: 'irrlicht' }],
    beats: [{ at: 70, kind: 'ring', foe: 'geist', n: 18 }, { at: 140, kind: 'flock', foe: 'kraehe', n: 14 }, { at: 230, kind: 'ring', foe: 'schnecke', n: 18 }, { at: 290, kind: 'flock', foe: 'kraehe', n: 24 }, { at: 365, kind: 'ring', foe: 'geist', n: 36 }],
  },
  gipfel: {
    name: 'Frostgipfel', line: 'So still, dass man die Sterne knistern hört.', boss: 'nachtbaer', hard: 1.75,
    waves: [{ from: 0, to: END, foe: 'schneeling', weight: 8 }, { from: 40, to: END, foe: 'pinguin', weight: 5 }, { from: 110, to: END, foe: 'zapfen', weight: 2.5 }, { from: 180, to: END, foe: 'yeti', weight: 2.5 }, { from: 240, to: END, foe: 'schneechen', weight: 5 }],
    elites: [{ at: 90, foe: 'schneeling' }, { at: 200, foe: 'pinguin' }, { at: 320, foe: 'yeti' }],
    beats: [{ at: 65, kind: 'flock', foe: 'pinguin', n: 10 }, { at: 140, kind: 'ring', foe: 'schneechen', n: 28 }, { at: 225, kind: 'flock', foe: 'pinguin', n: 20 }, { at: 290, kind: 'ring', foe: 'schneeling', n: 24 }, { at: 365, kind: 'ring', foe: 'yeti', n: 14 }],
  },
};
export const STAGE_ORDER: StageId[] = ['garten', 'moor', 'gipfel'];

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

export interface Totals { sleep: number; lanterns: number; dust: number; bosses: number; nights: number; chests: number }
export interface QuestDef { text: string; goal: number; dust: number; hero?: HeroId; read(t: Totals, best: Best): number }
export interface Best { minutes: number; level: number; sleep: number; lanterns: number; evos: number; won: StageId[]; endless: number }
export const QUESTS: Record<string, QuestDef> = {
  laterne: { text: 'Zünde 3 Laternen an', goal: 3, dust: 30, hero: 'rabbit', read: (t) => t.lanterns },
  schlaf300: { text: 'Bring 500 Grummel ins Bett', goal: 500, dust: 40, hero: 'hedgehog', read: (t) => t.sleep },
  level18: { text: 'Erreiche Stufe 18 in einer Nacht', goal: 18, dust: 50, hero: 'frog', read: (_t, b) => b.level },
  fuenf: { text: 'Halte 5 Minuten durch', goal: 5, dust: 40, read: (_t, b) => b.minutes },
  garten: { text: 'Beruhige die Mottenkönigin', goal: 1, dust: 100, read: (_t, b) => Number(b.won.includes('garten')) },
  alle: { text: 'Zünde alle 6 Laternen einer Nacht an', goal: 6, dust: 80, read: (_t, b) => b.lanterns },
  erleuchtet: { text: 'Lass eine Gabe erstrahlen', goal: 1, dust: 60, read: (_t, b) => b.evos },
  truhen: { text: 'Öffne 10 Truhen', goal: 10, dust: 60, read: (t) => t.chests },
  moor: { text: 'Beruhige den Moorkönig', goal: 1, dust: 160, read: (_t, b) => Number(b.won.includes('moor')) },
  schlaf800: { text: '800 Grummel in einer Nacht', goal: 800, dust: 100, read: (_t, b) => b.sleep },
  drei: { text: 'Drei erstrahlte Gaben in einer Nacht', goal: 3, dust: 150, read: (_t, b) => b.evos },
  gipfel: { text: 'Beruhige den Nachtbären', goal: 1, dust: 250, read: (_t, b) => Number(b.won.includes('gipfel')) },
  laternen60: { text: 'Zünde insgesamt 60 Laternen an', goal: 60, dust: 200, read: (t) => t.lanterns },
  schlaf10k: { text: 'Bring 10.000 Grummel ins Bett', goal: 10000, dust: 300, read: (t) => t.sleep },
  endlos: { text: 'Wache 15 Minuten in einer endlosen Nacht', goal: 15, dust: 400, read: (_t, b) => b.endless },
};
