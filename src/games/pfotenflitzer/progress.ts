import type { GameContext } from '@kit/game';
import type { Save } from '@kit/save';
import { Rng } from '@kit/math';
import { KINDS, missionOf, MISSIONS, CHAPTER, seedOf, type Mission } from './sim/missions';
import { BODIES, BODY_IDS, CLASSES, CLASS_IDS, CUPS, CUP_IDS, HATS, HAT_IDS, POINTS, RACERS, RACER_IDS, SKY_OF, type BodyId, type ClassId, type CupId, type HatId, type RacerId, type Sky } from './sim/data';
import { rivals, type Race, type Setup, type Snapshot } from './sim/race';
import { TRACKS } from './sim/tracks';

export interface Stats { races: number; podiums: number; wins: number; turbos: number; pink: number; starts: number; tricks: number; hits: number; coins: number; clean: number; comeback: number; rich: number; pops: number; drafts: number; daily: number; walkers: number; knock: number; dark: number; duo: number }
export interface Progress {
  taler: number; racers: RacerId[]; bodies: BodyId[]; racer: RacerId; body: BodyId; cls: ClassId;
  /** Bought hats; earned ones follow from the tasks. */
  hats: HatId[]; hat: HatId | '';
  /** Best place in a cup, by `class:cup`. */
  cups: Record<string, number>;
  /** Best race time, by `class:track`. */
  best: Record<string, number>;
  lap: Record<string, number>;
  /** Time trials. */
  trial: Record<string, number>;
  /** Stars and best score by exam. */
  exams: Record<string, number>; marks: Record<string, number>; sky: Sky;
  winners: RacerId[]; driven: string[]; tasks: string[]; stats: Stats;
  daily: { day: string; place: number };
  learned: { steer: boolean; drift: number; item: number };
  two: boolean; assist: boolean;
  /** Bad races in a row; the rivals go easier after two. */
  unlucky: number;
  /** What the two players drove last time. */
  pair: { racer: RacerId; body: BodyId }[];
}
const FRESH: Progress = {
  taler: 0, racers: RACER_IDS.filter((r) => !RACERS[r].cost), bodies: BODY_IDS.filter((b) => !BODIES[b].cost), racer: 'kruemel', body: 'seifenkiste', cls: 'ruhig', hats: [], hat: '', cups: {}, best: {}, lap: {}, trial: {}, exams: {}, marks: {}, sky: 'tag', winners: [], driven: [], tasks: [],
  stats: { races: 0, podiums: 0, wins: 0, turbos: 0, pink: 0, starts: 0, tricks: 0, hits: 0, coins: 0, clean: 0, comeback: 0, rich: 0, pops: 0, drafts: 0, daily: 0, walkers: 0, knock: 0, dark: 0, duo: 0 },
  daily: { day: '', place: 0 }, learned: { steer: false, drift: 0, item: 0 }, two: false, assist: true, unlucky: 0, pair: [],
};

export interface CupRun { cup: CupId; cls: ClassId; round: number; points: number[]; last: number[]; crew: ReturnType<typeof rivals>; racer: RacerId; body: BodyId }
export type Kind = 'cup' | 'single' | 'time' | 'daily' | 'knock' | 'exam' | 'duo';
export interface Running { kind: Kind; race: Snapshot | null; cup: CupRun | null }
export interface Ghost { racer: RacerId; body: BodyId; time: number; /** x, y, z in decimetres and the heading in hundredths, ten times a second. */ path: number[] }

/** Gold for time trials: a very good lap with every drift and all three biscuits. */
const GOLD: Record<string, number> = { butterblume: 72.5, muehlenbach: 83, pilzwald: 80.5, muschelbucht: 85.5, krabbenhafen: 87, leuchtturm: 83, zuckerguss: 82, schokofluss: 90, tortenturm: 80.5, schneekugel: 86, laternenberg: 76.5, sternenbahn: 90, kinderzimmer: 85, korallenriff: 100, drachenberg: 69 };
export const medalTimes = (track: string): [gold: number, silver: number, bronze: number] => { const g = GOLD[track]; return [g, Math.round(g * 10.6) / 10, Math.round(g * 11.5) / 10]; };
/** 1 gold, 2 silver, 3 bronze, 0 nothing yet. */
export const medal = (track: string, time?: number) => { const i = time ? medalTimes(track).findIndex((t) => time <= t) : -1; return i + 1; };

export const starsOf = (p: Progress, cup?: CupId) => MISSIONS.reduce((n, m) => n + (cup && m.cup !== cup ? 0 : p.exams[m.id] ?? 0), 0);
/** The sky somebody asked for, as far as the track has it. */
export const skyOn = (track: string, want: Sky): Sky => (SKY_OF[TRACKS.find((t) => t.id === track)!.theme].includes(want) ? want : 'tag');
/** Whoever loses a duel joins the crew. */
export const duelOf = (r: RacerId) => MISSIONS.find((m) => m.boss?.racer === r);
export const hatOpen = (p: Progress, h: HatId) => p.hats.includes(h) || (HATS[h].stars !== undefined && starsOf(p) >= HATS[h].stars!) || (!!HATS[h].task && p.tasks.includes(HATS[h].task!));

interface Task { id: string; name: string; line: string; goal: number; pay: number; have(p: Progress): number }
const st = (key: keyof Stats) => (p: Progress) => p.stats[key];
const golds = (p: Progress) => Object.values(p.cups).filter((v) => v === 1).length;
export const TASKS: Task[] = [
  { id: 'erste', name: 'Erste Zielflagge', line: 'Fahr ein Rennen zu Ende', goal: 1, pay: 20, have: st('races') },
  { id: 'podest', name: 'Aufs Treppchen', line: 'Werde Dritter oder besser', goal: 1, pay: 20, have: st('podiums') },
  { id: 'sieg', name: 'Nase vorn', line: 'Gewinne ein Rennen', goal: 1, pay: 30, have: st('wins') },
  { id: 'start', name: 'Raketenstart', line: 'Leg den Daumen genau bei der 1 auf', goal: 5, pay: 30, have: st('starts') },
  { id: 'turbo', name: 'Funkenflug', line: 'Zünde Turbos aus dem Drift', goal: 50, pay: 40, have: st('turbos') },
  { id: 'rosa', name: 'Rosa Wölkchen', line: 'Zünde den größten Turbo', goal: 15, pay: 60, have: st('pink') },
  { id: 'trick', name: 'Luftnummer', line: 'Spring über Rampen', goal: 40, pay: 40, have: st('tricks') },
  { id: 'sog', name: 'Windschatten', line: 'Lass dich vom Vordermann ziehen', goal: 25, pay: 40, have: st('drafts') },
  { id: 'treffer', name: 'Volltreffer', line: 'Triff andere mit Items', goal: 30, pay: 50, have: st('hits') },
  { id: 'plopp', name: 'Plopp', line: 'Lass Treffer an der Seifenblase abprallen', goal: 5, pay: 50, have: st('pops') },
  { id: 'sauber', name: 'Blitzeblank', line: 'Gewinne, ohne getroffen zu werden', goal: 3, pay: 60, have: st('clean') },
  { id: 'reich', name: 'Volle Backen', line: 'Komm mit 10 Talern ins Ziel', goal: 5, pay: 40, have: st('rich') },
  { id: 'sammler', name: 'Sammelfieber', line: 'Sammle Taler auf der Strecke', goal: 300, pay: 80, have: st('coins') },
  { id: 'comeback', name: 'Von hinten durch', line: 'Gewinne, obwohl du in der letzten Runde Fünfter warst', goal: 1, pay: 80, have: st('comeback') },
  { id: 'schlafmuetze', name: 'Tut mir leid!', line: 'Kegle Spaziergänger von der Straße', goal: 10, pay: 40, have: st('walkers') },
  { id: 'alle', name: 'Weltreise', line: 'Fahr auf zwölf verschiedenen Strecken', goal: 12, pay: 80, have: (p) => p.driven.length },
  { id: 'drachen', name: 'Drachenbändiger', line: 'Gewinne den Drachen-Cup', goal: 1, pay: 80, have: (p) => CLASS_IDS.filter((c) => p.cups[`${c}:drachen`] === 1).length },
  { id: 'uebrig', name: 'Übrig geblieben', line: 'Gewinne bei „Letzter fliegt“', goal: 3, pay: 80, have: st('knock') },
  { id: 'huete', name: 'Hutständer', line: 'Sammle Mützen', goal: 6, pay: 60, have: (p) => HAT_IDS.filter((h) => hatOpen(p, h)).length },
  { id: 'crew', name: 'Jeder darf mal', line: 'Gewinne mit verschiedenen Fahrern', goal: 6, pay: 80, have: (p) => p.winners.length },
  { id: 'uhr', name: 'Stoppuhr', line: 'Hol Gold im Zeitfahren', goal: 6, pay: 100, have: (p) => TRACKS.filter((t) => medal(t.id, p.trial[t.id]) === 1).length },
  { id: 'taeglich', name: 'Stammgast', line: 'Fahr das Rennen des Tages', goal: 5, pay: 60, have: st('daily') },
  { id: 'sterne', name: 'Musterschüler', line: 'Sammle Sterne in der Pfotenprüfung', goal: 45, pay: 150, have: (p) => starsOf(p) },
  { id: 'duelle', name: 'Fünf auf einen Streich', line: 'Gewinne jedes Duell der Pfotenprüfung', goal: 5, pay: 150, have: (p) => MISSIONS.filter((m) => m.boss && p.exams[m.id]).length },
  { id: 'zuzweit', name: 'Geteilte Freude', line: 'Fahrt Rennen zu zweit', goal: 5, pay: 60, have: st('duo') },
  { id: 'wetter', name: 'Bei Wind und Wetter', line: 'Gewinne nachts oder im Regen', goal: 5, pay: 60, have: st('dark') },
  { id: 'pokale', name: 'Pokalregal', line: 'Gewinne goldene Pokale', goal: 8, pay: 150, have: golds },
  { id: 'meister', name: 'Pfotenmeister', line: 'Hol acht goldene Pokale auf Rasant oder Spiegel', goal: 8, pay: 300, have: (p) => CUP_IDS.flatMap((c) => [p.cups[`rasant:${c}`], p.cups[`spiegel:${c}`]]).filter((v) => v === 1).length },
];

const PLACE_PAY = [22, 16, 12, 9, 7, 5, 4, 3], CUP_PAY = [60, 40, 25];
export interface Outcome { place: number; time: number; record: boolean; bestLap: number; pay: { what: string; n: number }[]; tasks: Task[]; medal: number; opened: string[]; hats: HatId[]; exam?: { mission: Mission; score: number; stars: number; before: number; best: number }; joined?: RacerId; /** Places as they stood when the player crossed the line. */ rows: { id: number; racer: RacerId; time: number }[] }

export class Book {
  readonly save: Save<Progress>; readonly running: Save<Running>; readonly ghosts: Save<Record<string, Ghost>>;
  /** Things done in the race under way. */
  tally = { hit: 0, lastLapPlace: 0 };
  constructor(ctx: Pick<GameContext, 'save'>) {
    this.save = ctx.save('progress', FRESH); this.running = ctx.save<Running>('running', { kind: 'single', race: null, cup: null }); this.ghosts = ctx.save<Record<string, Ghost>>('ghosts', {});
  }
  get p() { return this.save.data; }
  write() { this.save.write(); }

  /* what is open */
  cupOpen(cup: CupId) { const i = CUP_IDS.indexOf(cup); return i === 0 || CLASS_IDS.some((c) => (this.p.cups[`${c}:${CUP_IDS[i - 1]}`] ?? 9) <= 3); }
  classOpen(cls: ClassId) { return cls === 'rasant' ? golds(this.p) >= 2 : cls === 'spiegel' ? CUP_IDS.slice(0, 4).every((c) => this.p.cups[`rasant:${c}`] === 1) : true; }
  classHint(cls: ClassId) { return cls === 'rasant' ? 'Öffnet mit zwei goldenen Pokalen' : 'Öffnet mit Gold in den ersten vier Cups auf Rasant'; }
  trackOpen(track: string) { return this.cupOpen(CUP_IDS.find((c) => CUPS[c].tracks.includes(track))!); }
  chapterOpen(cup: CupId) { return starsOf(this.p) >= CHAPTER[cup]; }
  private opened() { return [...CUP_IDS.filter((c) => this.cupOpen(c)).map((c) => CUPS[c].name), ...CLASS_IDS.filter((c) => this.classOpen(c)).map((c) => `Klasse ${CLASSES[c].name}`), ...CUP_IDS.filter((c) => this.chapterOpen(c)).map((c) => `Prüfungen im ${CUPS[c].name}`)]; }

  buy(kind: 'racer' | 'body' | 'hat', id: RacerId | BodyId | HatId) {
    const cost = kind === 'racer' ? RACERS[id as RacerId].cost : kind === 'body' ? BODIES[id as BodyId].cost : HATS[id as HatId].cost ?? Infinity, own: string[] = kind === 'racer' ? this.p.racers : kind === 'body' ? this.p.bodies : this.p.hats;
    if (own.includes(id)) return true;
    if (this.p.taler < cost) return false;
    this.p.taler -= cost; own.push(id); this.write();
    return true;
  }

  /** 0 to 2: how much the rivals hold back. */
  get ease() { return Math.min(2, Math.max(0, this.p.unlucky - 1)); }

  /* races */
  daily(day = new Date().toLocaleDateString('sv')): Setup & { day: string } {
    const rng = new Rng([...day].reduce((h, c) => (Math.imul(h, 31) + c.charCodeAt(0)) >>> 0, 7));
    const s = { day, track: rng.pick(TRACKS).id, cls: rng.pick(['ruhig', 'flott', 'flott'] as ClassId[]), racer: rng.pick(RACER_IDS), body: rng.pick(BODY_IDS), mode: 'race' as const, seed: rng.int(1, 1e6) };
    return { ...s, sky: skyOn(s.track, rng.pick(['tag', 'nacht', 'regen'] as Sky[])) };
  }
  examSetup(id: string): Setup { const m = missionOf(id); return { track: m.track, cls: m.cls, sky: m.sky, racer: this.p.racer, body: this.p.body, mode: 'exam', mission: id, seed: seedOf(id), assist: this.p.assist }; }
  startCup(cup: CupId, cls: ClassId): CupRun { return { cup, cls, round: 0, points: Array(8).fill(0), last: [], crew: rivals(this.p.racer, cls, new Rng()), racer: this.p.racer, body: this.p.body }; }
  cupSetup(run: CupRun): Setup {
    // Whoever leads starts at the back, so every race has something to overtake.
    const rank = run.points.map((n, id) => ({ id, n })).sort((a, b) => a.n - b.n), grid: number[] = [];
    if (run.round) rank.forEach((r, i) => { grid[r.id] = i; });
    // The faster classes also race through rain and at night.
    const track = CUPS[run.cup].tracks[run.round], sky = skyOn(track, run.cls === 'spiegel' ? 'nacht' : run.cls === 'rasant' && run.round === 1 ? 'regen' : 'tag');
    return { track, sky, cls: run.cls, racer: run.racer, body: run.body, mode: 'race', rivals: run.crew, grid: run.round ? grid : undefined, assist: this.p.assist, ease: this.ease };
  }

  store(kind: Kind, race: Race | null, cup: CupRun | null) { Object.assign(this.running.data, { kind, race: race && race.me.finish === 0 ? race.snapshot() : null, cup }); this.running.write(); }
  clear() { this.store('single', null, null); }

  /** Counts what the player does while it happens. */
  note(e: Race['events'][number], race: Race) {
    const s = this.p.stats, me = 'k' in e && e.k === 0;
    if (e.t === 'hit' && !me && e.by === 0) s.hits++;
    if (!me) return;
    if (e.t === 'turbo') { s.turbos++; if (e.n === 3) s.pink++; this.p.learned.drift++; }
    else if (e.t === 'trick') s.tricks++; else if (e.t === 'draft') s.drafts++; else if (e.t === 'coin') s.coins++; else if (e.t === 'pop') s.pops++; else if (e.t === 'rocketstart') s.starts++; else if (e.t === 'use') this.p.learned.item++;
    else if (e.t === 'hit') { this.tally.hit++; if (e.what === 'walker') s.walkers++; }
    else if (e.t === 'lap' && e.n === race.laps - 1) this.tally.lastLapPlace = race.me.place;
  }

  finish(race: Race, kind: Kind, cup: CupRun | null): Outcome {
    const p = this.p, me = race.me, { track, cls } = race.setup, before = this.opened(), rows = race.results().map(({ k, time }) => ({ id: k.id, racer: k.racer, time })), out: Outcome = { rows, place: rows.findIndex((r) => r.id === 0) + 1, time: me.finish, record: false, bestLap: Math.min(...me.laps), pay: [], tasks: [], medal: 0, opened: [], hats: [] }, s = p.stats, wet = race.track.wet ? ':regen' : '';
    if (kind === 'exam') return this.graded(race, out, before);
    if (!p.driven.includes(track)) p.driven.push(track);
    if (kind !== 'knock' && out.bestLap < (p.lap[`${cls}:${track}${wet}`] ?? 1e9)) p.lap[`${cls}:${track}${wet}`] = out.bestLap;
    if (kind === 'time') {
      const old = p.trial[track]; out.medal = medal(track, out.time); out.record = !old || out.time < old;
      const was = medal(track, old), rank = (m: number) => (m ? 4 - m : 0), gain = [0, 10, 20, 40].slice(rank(was) + 1, rank(out.medal) + 1).reduce((a, b) => a + b, 0);
      if (out.record) p.trial[track] = out.time;
      out.pay.push({ what: 'Mitgefahren', n: 5 }); if (gain) out.pay.push({ what: ['', 'Goldmedaille', 'Silbermedaille', 'Bronzemedaille'][out.medal], n: gain });
    } else {
      const key = `${cls}:${track}${wet}`, k = CLASSES[cls].pay;
      s.races++; if (out.place <= 3) s.podiums++; if (me.coins >= 10) s.rich++;
      if (out.place === 1) { s.wins++; if (race.setup.sky && race.setup.sky !== 'tag') s.dark++; if (kind === 'knock') s.knock++; if (!p.winners.includes(me.racer)) p.winners.push(me.racer); if (!this.tally.hit) s.clean++; if (this.tally.lastLapPlace >= 5) s.comeback++; }
      if (kind !== 'knock') { out.record = out.time < (p.best[key] ?? 1e9); if (out.record) p.best[key] = out.time; }
      if (kind === 'cup' || kind === 'single') p.unlucky = out.place >= 5 ? Math.min(3, p.unlucky + 1) : out.place <= 3 ? 0 : p.unlucky;
      out.pay.push({ what: `Platz ${out.place}`, n: Math.round(PLACE_PAY[out.place - 1] * k) }); if (me.coins) out.pay.push({ what: 'Gesammelt', n: me.coins });
      if (kind === 'daily') { const day = this.daily().day; if (p.daily.day !== day) { s.daily++; p.daily = { day, place: out.place }; out.pay.push({ what: 'Rennen des Tages', n: 30 }); } else p.daily.place = Math.min(p.daily.place, out.place); }
      if (cup) {
        cup.last = Array(8).fill(0); rows.forEach((r, i) => { cup.points[r.id] += POINTS[i]; cup.last[r.id] = POINTS[i]; }); cup.round++;
        if (cup.round >= 3) { const place = cupPlace(cup), old = p.cups[`${cls}:${cup.cup}`] ?? 9; if (place < old) p.cups[`${cls}:${cup.cup}`] = place; if (place <= 3) out.pay.push({ what: 'Pokal', n: Math.round(CUP_PAY[place - 1] * k) }); }
      }
    }
    this.settle(out, before);
    if (cup && cup.round < 3) this.store('cup', null, cup); else if (kind !== 'time') this.clear();
    return out;
  }

  /** A race with a friend pays a little and leaves cups and records alone. */
  together(race: Race): Outcome {
    const before = this.opened(), rows = race.results().map(({ k, time }) => ({ id: k.id, racer: k.racer, time })), out: Outcome = { rows, place: rows.findIndex((r) => r.id === 0) + 1, time: race.me.finish, record: false, bestLap: 0, pay: [{ what: 'Zu zweit gefahren', n: 10 }], tasks: [], medal: 0, opened: [], hats: [] };
    this.p.stats.duo++; this.settle(out, before);
    return out;
  }

  private graded(race: Race, out: Outcome, before: string[]) {
    const p = this.p, mission = race.job!.mission, { score, stars } = race.grade(), had = p.exams[mission.id] ?? 0, old = p.marks[mission.id], less = KINDS[mission.kind].less, first = old === undefined, hats = HAT_IDS.filter((h) => hatOpen(p, h));
    out.record = first || (less ? score < old : score > old);
    if (out.record) p.marks[mission.id] = score;
    if (stars > had) { p.exams[mission.id] = stars; out.pay.push({ what: stars - had > 1 ? `${stars - had} neue Sterne` : 'Neuer Stern', n: (stars - had) * 12 }); } else out.pay.push({ what: 'Geübt', n: 2 });
    out.exam = { mission, score, stars, before: had, best: p.marks[mission.id] };
    const who = mission.boss?.racer; if (who && stars && !p.racers.includes(who)) { p.racers.push(who); out.joined = who; }
    this.settle(out, before); out.hats = HAT_IDS.filter((h) => hatOpen(p, h) && !hats.includes(h));
    return out;
  }

  /** Tasks, pay and everything that opens afterwards. */
  private settle(out: Outcome, before: string[]) {
    const p = this.p;
    for (const t of TASKS) if (!p.tasks.includes(t.id) && t.have(p) >= t.goal) { p.tasks.push(t.id); out.tasks.push(t); out.pay.push({ what: t.name, n: t.pay }); }
    out.hats = HAT_IDS.filter((h) => out.tasks.some((t) => t.id === HATS[h].task));
    p.taler += out.pay.reduce((a, b) => a + b.n, 0);
    out.opened = this.opened().filter((o) => !before.includes(o));
    this.tally = { hit: 0, lastLapPlace: 0 };
    this.write();
  }
}
/** Ties go to whoever did better in the last race. */
export const cupOrder = (c: CupRun) => c.points.map((n, id) => ({ id, n, last: c.last[id] ?? 0 })).sort((a, b) => b.n - a.n || b.last - a.last || a.id - b.id);
export const cupPlace = (c: CupRun) => cupOrder(c).findIndex((r) => r.id === 0) + 1;
export const clock = (time: number) => { const t = Math.floor(time * 100 + 1e-6) / 100, m = Math.floor(t / 60), r = t - m * 60; return `${m}:${r.toFixed(2).padStart(5, '0').replace('.', ',')}`; };
/** Writes down a time trial and plays it back. */
export class Tape {
  path: number[] = []; private wait = 0;
  add(x: number, y: number, z: number, a: number, dt: number) { this.wait -= dt; if (this.wait <= 0) { this.wait += 0.1; this.path.push(Math.round(x * 10), Math.round(y * 10), Math.round(z * 10), Math.round(a * 100)); } }
  static at(path: number[], t: number) {
    const n = path.length / 4, u = Math.max(0, t * 10), i = Math.floor(u), f = u - i;
    if (i + 1 >= n) return null;
    const g = (k: number) => path[i * 4 + k] + (path[i * 4 + 4 + k] - path[i * 4 + k]) * f, a0 = path[i * 4 + 3] / 100, a1 = path[i * 4 + 7] / 100, d = a1 - a0;
    return { x: g(0) / 10, y: g(1) / 10, z: g(2) / 10, a: a0 + (d - Math.PI * 2 * Math.round(d / (Math.PI * 2))) * f };
  }
}
