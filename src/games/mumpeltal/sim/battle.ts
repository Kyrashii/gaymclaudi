import { Rng } from '@kit/math';
import { ITEMS, item, type ItemId } from '../data/items';
import { MOVES, STATUS_INFO, move, type Move, type MoveId, type Stat, type Status } from '../data/moves';
import { SPECIES } from '../data/species';
import { effect } from '../data/types';
import { alive, maxHp, nameOf, stat, type Mon } from './mon';

/** How well the player hit the beat: 0 missed, 1 good, 2 perfect. */
export type Beat = 0 | 1 | 2;
export type Who = 'me' | 'foe';
export const other = (w: Who): Who => (w === 'me' ? 'foe' : 'me');
export const MAX_BREATH = 5;
/** From this much affection on a friend may hold on. */
export const CLOSE = 60;

export interface Side {
  team: Mon[]; at: number;
  breath: number;
  stages: Record<Stat, number>;
  shield: number; fresh: boolean;
  /** Turns of sleep or confusion left. */
  daze: number;
  streak: { move: MoveId | null; n: number };
}
export interface BattleState {
  kind: 'wild' | 'trainer';
  me: Side; foe: Side;
  turn: number;
  /** How much a wild creature likes you already. */
  trust: number;
  /** 0..1, how cleverly the other side picks. */
  wit: number;
  potions: number;
  seed: number;
  fought: number[];
  /** Who has already held on out of friendship. */
  held?: number[];
  escapes: number;
  over: null | 'won' | 'lost' | 'fled' | 'caught';
}
export type Action = { t: 'move'; id: MoveId } | { t: 'switch'; to: number } | { t: 'item'; id: ItemId; on: number } | { t: 'throw'; id: ItemId } | { t: 'treat'; id: ItemId } | { t: 'flee' };

export type Event =
  | { t: 'say'; text: string }
  | { t: 'use'; who: Who; move: MoveId }
  | { t: 'hit'; who: Who; dmg: number; eff: number; crit: boolean; beat: Beat; move: MoveId; last: boolean }
  | { t: 'hurt'; who: Who; dmg: number; why: 'brand' | 'recoil' | 'stachel' | 'wirr' }
  | { t: 'heal'; who: Who; n: number }
  | { t: 'miss'; who: Who; why: 'daneben' | 'spuk' }
  | { t: 'stat'; who: Who; stat: Stat; by: number }
  | { t: 'status'; who: Who; id: Status | null }
  | { t: 'shield'; who: Who }
  | { t: 'breath'; who: Who }
  | { t: 'faint'; who: Who }
  | { t: 'enter'; who: Who }
  | { t: 'throw'; id: ItemId; shakes: number; ok: boolean }
  | { t: 'treat'; id: ItemId }
  | { t: 'end' };

const side = (team: Mon[]): Side => ({ team, at: Math.max(0, team.findIndex(alive)), breath: 2, stages: { kraft: 0, schutz: 0, tempo: 0 }, shield: 0, fresh: true, daze: 0, streak: { move: null, n: 0 } });
export const newBattle = (kind: 'wild' | 'trainer', team: Mon[], foes: Mon[], o: { seed: number; wit?: number; potions?: number }): BattleState =>
  ({ kind, me: side(team), foe: side(foes), turn: 0, trust: 0, wit: o.wit ?? 0.2, potions: o.potions ?? 0, seed: o.seed, fought: [], escapes: 0, over: null });

const STEP = [1, 1.4, 1.75, 2.1];
const stage = (n: number) => (n >= 0 ? STEP[n] : 1 / STEP[-n]);
const STAT_NAME: Record<Stat, string> = { kraft: 'Die Kraft', schutz: 'Der Schutz', tempo: 'Das Tempo' };

/**
 * Rules of a fight on plain data, so a fight survives in a save. The caller drives it:
 * order(), then for each side wakes() and, if it can act, strike() with the beat, then endTurn().
 */
export class Battle {
  private rng: Rng;
  constructor(public s: BattleState) { this.rng = new Rng(s.seed); }
  mon(w: Who) { const x = this.s[w]; return x.team[x.at]; }
  private roll<T>(f: (r: Rng) => T) { const v = f(this.rng); this.s.seed = this.rng.state; return v; }

  /** Both sides step onto the field. */
  start(): Event[] { return [...this.enter('foe'), ...this.enter('me')]; }

  private enter(w: Who): Event[] {
    const x = this.s[w], m = this.mon(w), t = SPECIES[m.id].trait, ev: Event[] = [{ t: 'enter', who: w }];
    x.stages = { kraft: 0, schutz: 0, tempo: 0 }; x.shield = 0; x.fresh = true; x.daze = m.status === 'schlaf' ? 2 : 0; x.streak = { move: null, n: 0 };
    x.breath = Math.min(MAX_BREATH, 2 + (t === 'langatmig' ? 2 : 0) + (m.charm === 'gloeckchen' ? 1 : 0));
    if (w === 'me') this.meet();
    else if (alive(this.mon('me'))) { this.s.fought = []; this.meet(); }
    if (t === 'leichtfuss') ev.push(...this.shift(w, 'tempo', 1));
    if (t === 'duftwolke' && alive(this.mon(other(w)))) ev.push({ t: 'say', text: `${nameOf(m)} duftet entwaffnend.` }, ...this.shift(other(w), 'kraft', -1));
    return ev;
  }
  private meet() { const u = this.mon('me').uid; if (!this.s.fought.includes(u)) this.s.fought.push(u); }

  value(w: Who, st: Stat) {
    const m = this.mon(w);
    return Math.max(1, stat(m, st) * stage(this.s[w].stages[st]) * (st === 'tempo' && m.status === 'klebrig' ? 0.5 : 1) * (st === 'kraft' && m.status === 'brand' ? 0.7 : 1));
  }
  affordable(w: Who, id: MoveId) { return MOVES[id].cost <= this.s[w].breath; }

  /** Who goes first. Anything that is not an attack happens before the attacks. */
  order(mine: Action, theirs: Action): Who[] {
    const p = (a: Action) => (a.t === 'move' ? (move(a.id).prio ?? 0) : 9), a = p(mine), b = p(theirs);
    if (a !== b) return a > b ? ['me', 'foe'] : ['foe', 'me'];
    const x = this.value('me', 'tempo'), y = this.value('foe', 'tempo');
    return x > y || (x === y && this.roll((r) => r.chance(0.5))) ? ['me', 'foe'] : ['foe', 'me'];
  }

  /** Sleep and confusion. `ok` is false when the turn is lost. */
  wakes(w: Who): { ok: boolean; ev: Event[] } {
    const m = this.mon(w), x = this.s[w], n = nameOf(m);
    if (m.status === 'schlaf') {
      if (--x.daze > 0) return { ok: false, ev: [{ t: 'say', text: `${n} schläft tief und fest.` }] };
      m.status = undefined;
      return { ok: true, ev: [{ t: 'status', who: w, id: null }, { t: 'say', text: `${n} ist aufgewacht!` }] };
    }
    if (m.status === 'wirr') {
      if (--x.daze <= 0) { m.status = undefined; return { ok: true, ev: [{ t: 'status', who: w, id: null }, { t: 'say', text: `${n} sieht wieder klar.` }] }; }
      if (this.roll((r) => r.chance(0.33))) { const d = Math.max(1, Math.floor(maxHp(m) / 12)); m.hp = Math.max(1, m.hp - d); return { ok: false, ev: [{ t: 'say', text: `${n} stolpert über sich selbst.` }, { t: 'hurt', who: w, dmg: d, why: 'wirr' }] }; }
    }
    return { ok: true, ev: [] };
  }

  /** Average damage before luck, for the computer and for the hint on the buttons. */
  guess(w: Who, id: MoveId, power = move(id).power) {
    const a = this.mon(w), d = this.mon(other(w)), mv = move(id);
    if (!mv.power) return 0;
    const eff = this.against(w, id), stab = SPECIES[a.id].types.includes(mv.type) ? 1.25 : 1, hits = mv.hits ? (mv.hits[0] + mv.hits[1]) / 2 : 1;
    const zest = SPECIES[a.id].trait === 'endspurt' && a.hp * 3 < maxHp(a) ? 1.35 : 1;
    void d;
    return ((((2 * a.lvl) / 5 + 2) * power * this.value(w, 'kraft')) / this.value(other(w), 'schutz') / 44 + 2) * stab * eff * hits * zest;
  }
  against(w: Who, id: MoveId) { const d = SPECIES[this.mon(other(w)).id]; return effect(move(id).type, d.types) * (d.trait === 'feuerfest' && move(id).type === 'glut' ? 0.6 : 1); }

  strike(w: Who, id: MoveId, beat: Beat): Event[] {
    const mv: Move = this.affordable(w, id) ? move(id) : { ...move('pieps'), cost: 0, power: 30 }, a = this.mon(w), d = this.mon(other(w)), x = this.s[w], y = this.s[other(w)], ev: Event[] = [{ t: 'use', who: w, move: id }];
    x.breath = Math.max(0, x.breath - mv.cost);
    if (mv.cost === 0) x.breath = Math.min(MAX_BREATH, x.breath + 1);
    x.streak = x.streak.move === id ? { move: id, n: x.streak.n + 1 } : { move: id, n: 0 };
    ev.push({ t: 'breath', who: w });
    const aimed = mv.power > 0 || (mv.status && !mv.heal) || mv.stat?.who === 'foe';
    if (aimed && !alive(d)) return ev;
    if (aimed && this.roll((r) => !r.chance((mv.acc ?? 100) / 100))) { x.streak.n = 0; return [...ev, { t: 'miss', who: w, why: 'daneben' }]; }
    if (aimed && SPECIES[d.id].trait === 'spuk' && this.roll((r) => r.chance(0.1))) return [...ev, { t: 'miss', who: w, why: 'spuk' }];
    if (mv.power) {
      const n = mv.hits ? this.roll((r) => r.int(mv.hits![0], mv.hits![1])) : 1, eff = this.against(w, id);
      let total = 0;
      for (let i = 0; i < n && alive(d); i++) {
        const luck = SPECIES[a.id].trait === 'glueckspilz' ? 0.16 : 0.055, crit = this.roll((r) => r.chance(luck + (a.charm === 'klee' ? 0.1 : 0)));
        const power = mv.random ? this.roll((r) => [35, 55, 75, 75, 100, 140][r.int(0, 5)]) : mv.power + (mv.grows ?? 0) * Math.min(3, x.streak.n);
        let dmg = (this.guess(w, id, power) / (mv.hits ? (mv.hits[0] + mv.hits[1]) / 2 : 1)) * this.roll((r) => r.range(0.9, 1)) * (crit ? 1.5 : 1);
        dmg *= w === 'me' ? [1, 1.14, 1.28][beat] : [1, 0.86, 0.72][beat];
        if (y.shield) dmg *= 0.5;
        if (y.fresh && SPECIES[d.id].trait === 'dickfell') dmg *= 0.5;
        y.fresh = false;
        let real = Math.min(d.hp, Math.max(1, Math.round(dmg)));
        // A close friend sometimes refuses to go down, once in a fight.
        const holds = w === 'foe' && real === d.hp && d.hp > 1 && d.heart >= CLOSE && !this.s.held?.includes(d.uid) && this.roll((r) => r.chance(d.heart / 200));
        if (holds) { real = d.hp - 1; (this.s.held ??= []).push(d.uid); }
        d.hp -= real; total += real;
        ev.push({ t: 'hit', who: other(w), dmg: real, eff, crit, beat, move: id, last: i === n - 1 || !alive(d) || holds });
        if (holds) { ev.push({ t: 'say', text: `${nameOf(d)} hält durch, dir zuliebe!` }); break; }
      }
      if (y.shield) y.shield--;
      if (eff > 1.05) ev.push({ t: 'say', text: eff > 1.7 ? 'Das sitzt richtig gut!' : 'Das sitzt!' }); else if (eff < 0.95 && alive(d)) ev.push({ t: 'say', text: 'Das kitzelt nur ein bisschen.' });
      if (mv.drain) ev.push(...this.mend(w, Math.max(1, Math.round(total * mv.drain))));
      if (mv.recoil) { const r = Math.max(1, Math.round(total * mv.recoil)); a.hp = Math.max(0, a.hp - r); ev.push({ t: 'hurt', who: w, dmg: r, why: 'recoil' }); }
      if (SPECIES[d.id].trait === 'stachelig' && alive(a)) { const r = Math.max(1, Math.round(maxHp(a) / 16)); a.hp = Math.max(0, a.hp - r); ev.push({ t: 'hurt', who: w, dmg: r, why: 'stachel' }); }
      if (mv.steal && y.breath > 0) { y.breath--; x.breath = Math.min(MAX_BREATH, x.breath + 1); ev.push({ t: 'breath', who: w }, { t: 'breath', who: other(w) }, { t: 'say', text: `${nameOf(a)} mopst eine Puste!` }); }
    }
    if (mv.heal) ev.push(...this.mend(w, Math.round(maxHp(a) * mv.heal)));
    if (mv.cure && a.status) { a.status = undefined; ev.push({ t: 'status', who: w, id: null }); }
    if (mv.shield) { x.shield = 2; ev.push({ t: 'shield', who: w }, { t: 'say', text: `${nameOf(a)} funkelt schützend.` }); }
    if (mv.stat && (mv.stat.who === 'self' || alive(d)) && this.roll((r) => r.chance(mv.stat!.chance ?? 1))) for (const [st, by] of mv.stat.list) ev.push(...this.shift(mv.stat.who === 'self' ? w : other(w), st, by));
    if (mv.status && alive(d) && this.roll((r) => r.chance(mv.status!.chance))) ev.push(...this.afflict(other(w), mv.status.id, !mv.power));
    for (const q of [other(w), w]) if (!alive(this.mon(q))) ev.push({ t: 'faint', who: q });
    return ev;
  }

  private mend(w: Who, n: number): Event[] {
    const m = this.mon(w), real = Math.min(maxHp(m) - m.hp, n);
    if (real <= 0 || !alive(m)) return [];
    m.hp += real;
    return [{ t: 'heal', who: w, n: real }];
  }
  private shift(w: Who, st: Stat, by: number): Event[] {
    const s = this.s[w].stages, to = Math.max(-3, Math.min(3, s[st] + by)), real = to - s[st];
    if (!real) return [{ t: 'say', text: `${STAT_NAME[st]} von ${nameOf(this.mon(w))} geht nicht weiter ${by > 0 ? 'hoch' : 'runter'}.` }];
    s[st] = to;
    return [{ t: 'stat', who: w, stat: st, by: real }];
  }
  private afflict(w: Who, id: Status, loud: boolean): Event[] {
    const m = this.mon(w), t = SPECIES[m.id].trait, no = (t === 'hellwach' && (id === 'schlaf' || id === 'wirr')) || (t === 'feuerfest' && id === 'brand') || (id === 'brand' && SPECIES[m.id].types[0] === 'glut');
    if (m.status || no) return loud ? [{ t: 'say', text: no ? `${nameOf(m)} lässt das völlig kalt.` : 'Es passiert nichts.' }] : [];
    m.status = id; this.s[w].daze = id === 'schlaf' ? this.roll((r) => r.int(2, 3)) : id === 'wirr' ? this.roll((r) => r.int(3, 5)) : 0;
    return [{ t: 'status', who: w, id }, { t: 'say', text: `${nameOf(m)} ${STATUS_INFO[id].got}!` }];
  }

  /** Everything but attacks. The bag itself is the caller's business. */
  act(w: Who, a: Exclude<Action, { t: 'move' }>): Event[] {
    const m = this.mon(w), wild = this.mon('foe');
    switch (a.t) {
      case 'switch': this.s[w].at = a.to; return this.enter(w);
      case 'item': return this.feed(w, a.id, a.on);
      case 'treat': { const t = item(a.id).trust ?? 0; this.s.trust = Math.min(1.6, this.s.trust + t); return [{ t: 'treat', id: a.id }, { t: 'say', text: `${nameOf(wild)} ${t > 0.5 ? 'strahlt dich an!' : 'schmatzt zufrieden.'}` }]; }
      case 'throw': {
        const p = this.chance(a.id) ** (1 / 3); let shakes = 0;
        while (shakes < 3 && this.roll((r) => r.chance(p))) shakes++;
        const ok = shakes === 3;
        if (ok) this.s.over = 'caught'; else this.s.trust = Math.min(1.6, this.s.trust + 0.12);
        return [{ t: 'throw', id: a.id, shakes, ok }];
      }
      case 'flee': {
        const p = m.status === 'klebrig' ? 0.3 : 0.55 + (this.value('me', 'tempo') / this.value('foe', 'tempo') - 0.6) * 0.5 + this.s.escapes * 0.25;
        this.s.escapes++;
        if (this.roll((r) => r.chance(p))) { this.s.over = 'fled'; return [{ t: 'say', text: 'Nichts wie weg!' }]; }
        return [{ t: 'say', text: 'Es lässt dich nicht vorbei!' }];
      }
    }
  }
  feed(w: Who, id: ItemId, on: number): Event[] {
    const x = this.s[w], m = x.team[on], it = item(id), here = on === x.at;
    const ev: Event[] = [];
    if (it.revive && !alive(m)) { m.hp = Math.ceil(maxHp(m) * it.revive); ev.push({ t: 'say', text: `${nameOf(m)} ist wieder munter!` }); }
    else if (it.heal && alive(m)) { const n = Math.min(maxHp(m) - m.hp, it.heal); m.hp += n; ev.push(here ? { t: 'heal', who: w, n } : { t: 'say', text: `${nameOf(m)} erholt sich.` }); }
    if (it.cure && m.status) { m.status = undefined; if (here) ev.push({ t: 'status', who: w, id: null }); ev.push({ t: 'say', text: `${nameOf(m)} geht es besser.` }); }
    return ev;
  }

  /** Chance that a ribbon holds, 0..1. */
  chance(id: ItemId) {
    const w = this.mon('foe'), hp = w.hp / maxHp(w), st = w.status === 'schlaf' ? 1.6 : w.status === 'klebrig' ? 1.5 : w.status ? 1.2 : 1;
    return Math.min(1, (SPECIES[w.id].easy / 255) * (ITEMS[id] as { hold: number }).hold * (1 - 0.62 * hp) * st * (1 + this.s.trust) * (w.lvl < 8 ? 1.25 : 1));
  }

  endTurn(): Event[] {
    const ev: Event[] = [];
    for (const w of ['me', 'foe'] as Who[]) {
      const m = this.mon(w);
      if (!alive(m)) continue;
      if (m.status === 'brand') { const d = Math.max(1, Math.floor(maxHp(m) / 14)); m.hp = Math.max(0, m.hp - d); ev.push({ t: 'hurt', who: w, dmg: d, why: 'brand' }); if (!alive(m)) { ev.push({ t: 'faint', who: w }); continue; } }
      const mend = (SPECIES[m.id].trait === 'moosig' ? 1 : 0) + (m.charm === 'muschel' ? 1 : 0);
      if (mend) ev.push(...this.mend(w, Math.max(1, Math.floor((maxHp(m) / 16) * mend))));
      this.s[w].breath = Math.min(MAX_BREATH, this.s[w].breath + 1);
      ev.push({ t: 'breath', who: w });
    }
    this.s.turn++;
    this.check();
    return ev;
  }
  /** Settles the result once one side has nobody left. */
  check() {
    if (this.s.over) return this.s.over;
    if (!this.s.me.team.some(alive)) this.s.over = 'lost';
    else if (!this.s.foe.team.some(alive)) this.s.over = 'won';
    return this.s.over;
  }

  /** What the other side does. `w` lets the same head play for the player in tests. */
  think(w: Who = 'foe'): Action {
    const x = this.s[w], m = this.mon(w), d = this.mon(other(w)), wit = w === 'me' ? 0.9 : this.s.wit;
    if (w === 'foe' && this.s.potions > 0 && m.hp / maxHp(m) < 0.3 && this.roll((r) => r.chance(0.75))) { this.s.potions--; return { t: 'item', id: m.lvl > 20 ? 'torte' : 'kuchen', on: x.at }; }
    const list = m.moves.filter((id) => this.affordable(w, id));
    if (!list.length) return { t: 'move', id: m.moves[0] };
    const score = (id: MoveId) => {
      const mv = move(id), g = this.guess(w, id) * ((mv.acc ?? 100) / 100);
      let v = Math.min(g, d.hp * 1.05) / maxHp(d);
      if (g >= d.hp) v += 0.6 + (mv.prio ?? 0) * 0.2 - mv.cost * 0.05;
      // Saving breath for a big one is worth a little.
      v -= mv.cost * 0.035;
      if (mv.heal) v += m.hp / maxHp(m) < 0.45 ? 0.55 : -1;
      if (mv.status && !d.status && !(SPECIES[d.id].trait === 'hellwach' && mv.status.id !== 'brand')) v += { schlaf: 0.42, brand: 0.24, klebrig: 0.12, wirr: 0.24 }[mv.status.id] * mv.status.chance * (d.hp / maxHp(d) > 0.4 ? 1 : 0.3);
      if (mv.stat && !(mv.stat.chance && mv.stat.chance < 1)) for (const [st, by] of mv.stat.list) { const now = this.s[mv.stat.who === 'self' ? w : other(w)].stages[st]; if (Math.abs(now + by) <= 3 && Math.abs(now) < 2) v += 0.13 * Math.abs(by) * (m.hp / maxHp(m) > 0.6 ? 1 : 0.2) * (this.s.turn < 3 ? 1.2 : 0.6); }
      if (mv.shield) v += x.shield ? -1 : 0.16;
      return v;
    };
    return this.roll((r) => (r.chance(wit) ? { t: 'move', id: list.map((id) => [score(id) + r.range(0, 0.06), id] as const).sort((a, b) => b[0] - a[0])[0][1] } : { t: 'move', id: r.pick(list.filter((id) => move(id).power > 0).length && r.chance(0.7) ? list.filter((id) => move(id).power > 0) : list) }));
  }
  /** The next creature the other side sends: the one that fares best. */
  nextFoe() {
    const { foe } = this.s, me = SPECIES[this.mon('me').id], all = foe.team.map((m, i) => ({ m, i })).filter((q) => alive(q.m));
    if (this.s.wit < 0.5) return all[0].i;
    return all.sort((a, b) => Math.max(...SPECIES[b.m.id].types.map((t) => effect(t, me.types))) - Math.max(...SPECIES[a.m.id].types.map((t) => effect(t, me.types))))[0].i;
  }
}

/** Experience for one beaten creature. */
export function reward(foe: Mon, mine: Mon, trainer: boolean, fought: boolean) {
  const b = SPECIES[foe.id].base, sum = b[0] + b[1] + b[2] + b[3], gap = ((foe.lvl + 6) / (mine.lvl + 6)) ** 1.8;
  return Math.max(1, Math.floor((sum / 4) * (foe.lvl / 3) * (trainer ? 1.45 : 1) * Math.min(1.7, gap) * (fought ? 1 : 0.65) * (mine.charm === 'lupe' ? 1.5 : 1)));
}
