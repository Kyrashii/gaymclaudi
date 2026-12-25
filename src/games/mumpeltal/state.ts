import type { Save } from '@kit';
import { Rng } from '@kit/math';
import type { Bag, ItemId } from './data/items';
import { PIECES, type PieceId, type Placed } from './data/moebel';
import { SPECIES_IDS, type SpeciesId } from './data/species';
import type { BattleState } from './sim/battle';
import { NO_VISITS, type Place, type Visits } from './sim/gaeste';
import { alive, heal, type Mon } from './sim/mon';
import type { Face, Flags } from './world/builder';
import { maps } from './world/maps';
import type { Pockets } from './world/wishes';

export interface Data {
  started: boolean;
  player: string;
  /** Which of the four figures. */
  look: string;
  team: Mon[];
  /** Everyone else, living on the meadow. */
  meadow: Mon[];
  bag: Bag;
  knoepfe: number;
  flags: Flags;
  at: { map: string; x: number; y: number; face: Face };
  /** Where one wakes up after a lost fight. */
  home: { map: string; x: number; y: number };
  gates: number;
  /** Seconds played; the time of day follows from it. */
  time: number;
  seen: string[];
  caught: string[];
  picked: string[];
  /** Berry bush to the second it is full again. */
  berries: Record<string, number>;
  /** A fight that was cut off, for example by a closed tab. */
  fight: { id: string; state: BattleState } | null;
  rng: number;
  quick: boolean;
  /** Hits land in time by themselves. */
  help: boolean;
  told: string[];
  /** The ball of yarn that rolls along: whoever sleeps inside, and how many steps it still takes. */
  wolle: { id: SpeciesId; lvl: number; gifts: Mon['gifts']; gold: boolean; left: number; all: number; von: string } | null;
  /** Second of play from which on the next one may lie on the meadow. */
  wolleAb: number;
  /** What stands on the meadow, and what still waits in the shed. */
  moebel: Placed[];
  lager: Partial<Record<PieceId, number>>;
  besuch: Visits;
}
export const FRESH: Data = {
  started: false, player: '', look: 'held-a', team: [], meadow: [], bag: {}, knoepfe: 200, flags: {}, at: { map: 'zuhause', x: 3.5, y: 6.2, face: 's' }, home: { map: 'zuhause', x: 5, y: 7 }, gates: 0, time: 0,
  seen: [], caught: [], picked: [], berries: {}, fight: null, rng: 1, quick: false, help: false, told: [], wolle: null, wolleAb: 0, moebel: [], lager: {}, besuch: NO_VISITS,
};
export const TEAM = 4;
export const DAY = 24 * 60;
/** 0 at midnight, 0.5 at noon. A new game starts in the morning. */
export const clock = (time: number) => (time / DAY + 0.33) % 1;
export const isNight = (time: number) => { const c = clock(time); return c < 0.22 || c > 0.8; };

export class State {
  readonly rng: Rng;
  constructor(private save: Save<Data>) {
    this.rng = new Rng(save.data.started ? save.data.rng : undefined);
    // Places can change between versions of the game; nobody may wake up inside a wall.
    const { at } = save.data, m = maps()[at.map];
    if (!m || m.solid[Math.floor(at.y) * m.w + Math.floor(at.x)]) save.data.at = { ...save.data.home, face: 's' };
    for (const id of ['trude', 'krume', 'fee', 'pina', 'hilde']) if (save.data.flags[id]) save.data.flags[`w:${id}`] = 9; // named differently in the first version
    const known = new Set<string>(SPECIES_IDS), ok = (l: Mon[]) => l.filter((x) => known.has(x.id));
    save.data.team = ok(save.data.team); save.data.meadow = ok(save.data.meadow);
    save.data.moebel = save.data.moebel.filter(([id]) => id in PIECES);
  }
  get d() { return this.save.data; }
  write() { if (this.d.started) { this.d.rng = this.rng.state; this.save.write(); } }
  fresh(player: string, look: string) { this.save.reset(); Object.assign(this.d, { started: true, player, look, rng: this.rng.state }); this.write(); }

  count(id: ItemId) { return this.d.bag[id] ?? 0; }
  add(id: ItemId, n: number) { const v = this.count(id) + n; if (v > 0) this.d.bag[id] = v; else delete this.d.bag[id]; }
  spend(n: number) { if (this.d.knoepfe < n) return false; this.d.knoepfe -= n; return true; }
  see(id: SpeciesId) { if (!this.d.seen.includes(id)) this.d.seen.push(id); }
  own(id: SpeciesId) { this.see(id); this.d.flags[`hab:${id}`] = 1; if (this.d.caught.includes(id)) return false; this.d.caught.push(id); return true; }
  /** A new friend joins the team, or the meadow when the team is full. */
  join(m: Mon) { this.own(m.id); const room = this.d.team.length < TEAM; (room ? this.d.team : this.d.meadow).push(m); return room; }
  /** What the people of the valley may look at. */
  readonly pockets: Pockets = ((s: State) => ({ get flags() { return s.d.flags; }, has: (id: SpeciesId) => s.d.caught.includes(id), count: (id: ItemId) => s.count(id) }))(this);
  /** What guests of the meadow look at before they come. */
  get place(): Place {
    const { d } = this, wild: Place['wild'] = { zwirp: 9, pusteling: 9, kuller: 5 }; for (const m of Object.values(maps())) if (d.flags[`ort:${m.id}`] && !m.town) for (const [id, w] of m.wild) wild[id] = Math.max(wild[id] ?? 0, w);
    return { pieces: d.moebel, wild, level: d.team.length ? d.team.reduce((s, m) => s + m.lvl, 0) / d.team.length : 5 };
  }
  healAll() { this.d.team.forEach(heal); this.d.meadow.forEach(heal); }
  get fit() { return this.d.team.some(alive); }
  get lead() { return this.d.team.find(alive) ?? this.d.team[0]; }
}

/** What to do next, in one line. */
/** What to do next, and where that is on the map, in percent. */
export function goal(f: Flags): { text: string; at: [number, number] } {
  const steps: [boolean, string, [number, number]][] = [
    [!f.starter, 'Besuch Tante Fenja in ihrem Labor, dem Haus mit dem grünen Dach.', [34, 86]],
    [!f.muehle, 'Geh über den Klatschmohnweg nach Butterbach und sieh nach der Mühle.', [43, 66]],
    [!f.note1, 'Fordere Rosalie in der Gilde der Blüte heraus.', [30, 68]],
    [!f['dornen-1'], 'Schneide die Dornen nördlich von Butterbach durch.', [29, 62]],
    [!f.rivale2 && !f.horn, 'Durch den Raschelwald und an der Küste entlang nach Möwenmund.', [72, 60]],
    [!f.horn, 'Befreie das Nebelhorn am Ende des Stegs.', [84, 61]],
    [!f.note2, 'Fordere Kapitän Priel in der Gilde der Welle heraus.', [72, 60]],
    [!f.pscht1, 'Mit der Sturmlaterne durch die Brummhöhle, nördlich von Möwenmund.', [68, 47]],
    [!f.note3, 'Fordere Schmiedin Esse in Glimmstein heraus.', [62, 38]],
    [!f.riss, 'Zerschlag den rissigen Fels nördlich von Glimmstein.', [61, 32]],
    [!f.rivale3, 'Über den Windkamm hinauf nach Flockenau.', [38, 24]],
    [!f.note4, 'Fordere Lunor in der Gilde der Nacht heraus.', [38, 24]],
    [!f.pscht2, 'Durch das Stillmoor zum Spielturm und hinauf.', [56, 12]],
    [!f.walzer, 'Stell Direktorin Leise in der Klangkammer.', [56, 12]],
    [!f.leiter, 'Kletter auf der Festwiese die Sternenleiter hinauf.', [24, 84]],
  ];
  const [, text, at] = steps.find(([x]) => x) ?? [true, 'Mach das Mumpelbuch voll. Auf der Sternenwiese leben die Seltensten.', [80, 14] as [number, number]];
  return { text, at };
}
