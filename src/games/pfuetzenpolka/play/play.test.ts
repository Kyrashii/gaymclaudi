import { describe, expect, it } from 'vitest';
import { trackOf } from '../data';
import { arrange, type SongSpec } from '../music/arrange';
import { levelOf, newRun, offer, onward, rainbowTime, rulesOf, seedOf, take, tempoOf } from './endless';
import { compose } from '../music/composer';
import { render } from '../music/render';
import { SONGS, type SongId } from '../music/songs';
import { RATE } from '../music/synth';
import { Bot } from './bot';
import { LANES, laneAt, makeChart, mirrored, type Chart, type Level, type Move } from './chart';
import { RULES, Stage } from './stage';

const LEVELS: Level[] = [0, 1, 2, 3], ALL: Move[] = ['pair', 'hold', 'slide', 'flick', 'roll'];
const perform = (chart: Chart, length: number, error = 0, miss = 0, rules = RULES) => { const stage = new Stage(chart, rules), bot = new Bot(stage, error, miss); for (let t = 0; t < length; t += 1 / 60) { bot.step(t); stage.step(t); } return stage; };

/** What two thumbs cannot do: three things at once, or one thumb hammering faster than people can. */
function trouble(c: Chart, length: number) {
  const out: string[] = [];
  if (!c.notes.length) return ['empty'];
  if (c.notes[0].at < 1.5) out.push('starts before the player is ready');
  if (c.notes.at(-1)!.end > length) out.push('goes on after the song');
  c.notes.forEach((n, i) => {
    if (n.lane < 0 || n.lane >= LANES || n.end < n.at) out.push(`broken note at ${n.at}`);
    const busy = c.notes.filter((o) => o.kind !== 'roll' && o.at <= n.at + 0.01 && (o.end > n.at + 0.01 || Math.abs(o.at - n.at) < 0.01));
    if (busy.length > 2) out.push(`${busy.length} fingers at ${n.at.toFixed(2)}`);
    if (busy.length === 2 && Math.abs(laneAt(busy[0], n.at) - laneAt(busy[1], n.at)) < 0.5) out.push(`two notes on one lane at ${n.at.toFixed(2)}`);
    if (n.kind === 'roll' && c.notes.some((o) => o !== n && o.end > n.at && o.at < n.end)) out.push(`something else during the roll at ${n.at.toFixed(2)}`);
    const jack = c.notes.slice(i + 1).find((o) => o.lane === n.lane && o.kind !== 'roll');
    if (n.kind !== 'roll' && jack && jack.at - n.end < 0.11) out.push(`lane ${n.lane} twice within ${(jack.at - n.end).toFixed(2)} s at ${n.at.toFixed(2)}`);
  });
  return out;
}

describe.each(Object.keys(SONGS) as SongId[])('%s', (id) => {
  const score = arrange(SONGS[id] as SongSpec), charts = LEVELS.map((l) => makeChart(score, l, trackOf(id).moves));
  it('can be played with two thumbs on every level', () => {
    for (const c of charts) { expect(trouble(c, score.length)).toEqual([]); expect(perform(c, score.length).accuracy).toBeGreaterThan(0.985); expect(perform(mirrored(c), score.length).finished).toBe(true); }
  });
  it('gets busier from level to level and never leaves the player waiting', () => {
    const n = charts.map((c) => c.notes.length);
    for (const l of [1, 2, 3]) expect(n[l]).toBeGreaterThan(n[l - 1]);
    expect(n[0] / score.length).toBeLessThan(1.6); expect(n[3] / score.length).toBeLessThan(7);
    expect(charts[0].rating).toBeLessThan(charts[3].rating);
    for (const c of charts) for (let i = 1; i < c.notes.length; i++) if (!score.parts.some((p) => p.turns && p.at < c.notes[i].at + 6 && p.at + 30 > c.notes[i].at)) expect(c.notes[i].at - c.notes[i - 1].end).toBeLessThan(6);
  });
});

it('notes sit on the sound: the tune gets louder right when a note is due', () => {
  // One bar rest, then single notes far apart, for instruments with a soft and a hard start.
  for (const lead of ['clarinet', 'accordion', 'marimba', 'violin', 'trumpet'] as const) {
    const score = arrange({ ...SONGS.tropfen, band: { ...SONGS.tropfen.band, lead }, sections: { A: { chords: 'C C', lead: '.4 c .3 | .2 e .3 g .' } }, form: 'A1' }), { lead: [l] } = render(score);
    const loud = (a: number, b: number) => { let s = 0; for (let i = Math.round(a * RATE); i < b * RATE; i++) s += l[i] ** 2; return Math.sqrt(s / ((b - a) * RATE)); };
    for (const n of score.tune) { expect(loud(n.at - 0.02, n.at), lead).toBeLessThan(0.01); expect(loud(n.at + 0.004, n.at + 0.03), lead).toBeGreaterThan(0.03); }
  }
});

it('keeps the picture and the recording together at another speed', () => {
  const slow = arrange(SONGS.dachrinne as SongSpec, 0.8), plain = arrange(SONGS.dachrinne as SongSpec);
  expect(slow.tune.length).toBe(plain.tune.length);
  expect((slow.tune[40].at - slow.start) / (plain.tune[40].at - plain.start)).toBeCloseTo(1.25, 5);
});

it('writes playable songs for any day', () => {
  for (let seed = 20261220; seed < 20261280; seed++) {
    const score = arrange(compose(seed));
    expect(score.length).toBeGreaterThan(50); expect(score.length).toBeLessThan(170);
    for (const l of LEVELS) expect(trouble(makeChart(score, l, ALL), score.length), `${seed} level ${l}`).toEqual([]);
  }
});

describe('judging', () => {
  const chart = makeChart(arrange(SONGS.welstango as SongSpec), 1, ALL), length = 100;
  it('rewards precision', () => {
    const [exact, loose, sleepy] = [perform(chart, length), perform(chart, length, 0.11), perform(chart, length, 0.03, 0.3)];
    expect(exact.misses).toBe(0); expect(loose.accuracy).toBeLessThan(0.93); expect(loose.accuracy).toBeGreaterThan(0.55); expect(sleepy.accuracy).toBeLessThan(0.8);
    expect(exact.score).toBeGreaterThan(loose.score * 1.1); expect(loose.score).toBeGreaterThan(sleepy.score);
  });
  it('nobody gets far by drumming blindly', () => {
    const s = new Stage(chart); let k = 0;
    for (let t = 0; t < length; t += 1 / 60) { if (k++ % 6 === 0) { const f = k; s.down(f, (k / 6) % 4 | 0, t); s.up(f); } s.step(t); }
    expect(s.accuracy).toBeLessThan(0.5);
  });
  it('lets a finger come back to a hold, but not let go for good', () => {
    const hold: Chart = { level: 1, rating: 1, notes: [{ id: 0, kind: 'hold', at: 1, end: 3, lane: 1 }] };
    const run = (off: number, on: number) => { const s = new Stage(hold); for (let t = 0; t < 4; t += 1 / 60) { if (Math.abs(t - 1) < 0.008) s.down(1, 1, 1); if (Math.abs(t - off) < 0.008) s.up(1); if (Math.abs(t - on) < 0.008) s.down(2, 1, t); s.step(t); } return s; };
    expect(run(9, 9).accuracy).toBe(1); expect(run(2, 2.15).accuracy).toBe(1); expect(run(1.3, 9).accuracy).toBeLessThan(0.6);
  });
  it('forgives with the umbrella and stops on the wobbly pier', () => {
    const notes = [1, 2, 3].map((at, id) => ({ id, kind: 'tap' as const, at, end: at, lane: 0 })), c: Chart = { level: 1, rating: 1, notes };
    const skipSecond = (rules: typeof RULES) => { const s = new Stage(c, rules); for (let t = 0; t < 4; t += 1 / 60) { for (const at of [1, 3]) if (Math.abs(t - at) < 0.008) s.down(at, 0, at); s.step(t); } return s; };
    expect(skipSecond(RULES).best).toBe(1); expect(skipSecond({ ...RULES, umbrella: 1 }).best).toBe(2); expect(skipSecond({ ...RULES, sudden: true }).over).toBe(true);
  });
});

describe('endless rain', () => {
  const survive = (error: number, miss: number, most: number) => {
    const run = newRun(1234567, 1);
    while (run.round < most) {
      const score = arrange(compose(seedOf(run), { short: true }), tempoOf(run)), stage = new Stage(makeChart(score, levelOf(run), ['pair', 'hold', 'slide', 'flick', 'roll']), rulesOf(run), rainbowTime(run), run.carry), bot = new Bot(stage, error, miss, 77 + run.round);
      for (let t = 0; t < score.length && !stage.over; t += 1 / 60) { bot.step(t); stage.step(t); }
      if (stage.over) break;
      onward(run, stage); take(run, offer(run)[0]);
    }
    return run;
  };
  it('lets a steady player get far and stops a careless one', () => {
    const steady = survive(0.03, 0.005, 10), careless = survive(0.13, 0.1, 10);
    expect(steady.round).toBe(10);
    expect(careless.round).toBeLessThan(4);
    expect(steady.carry.score).toBeGreaterThan(careless.carry.score);
  });
});
