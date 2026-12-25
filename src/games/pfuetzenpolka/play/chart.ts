import type { Score, TuneNote } from '../music/arrange';

export type Move = 'pair' | 'hold' | 'slide' | 'flick' | 'roll';
export type Kind = 'tap' | 'hold' | 'slide' | 'flick' | 'roll';
export type Level = 0 | 1 | 2 | 3;
export interface Note {
  id: number; kind: Kind;
  /** Seconds in the recording. `end` is the same as `at` for short notes. */
  at: number; end: number;
  lane: number;
  /** Where a slide has to be at which time, including start and end. */
  path?: { at: number; lane: number }[];
  /** Taps a roll asks for. */
  hits?: number;
  /** The other half of a two-thumb note. */
  twin?: number;
  gold?: boolean;
}
export interface Chart { notes: Note[]; level: Level; /** Shown to the player, 1 to 15. */ rating: number }

export const LANES = 4;
/** Shortest time between two notes. Below that the tune is thinned out, weakest notes first. */
const GAP = [0.46, 0.29, 0.185, 0.115] as const;
const HOLD = [0.85, 0.7, 0.55, 0.5] as const;
const ROLL = [3.5, 5, 6.5, 8] as const;

const hash = (...n: number[]) => { let h = 2166136261; for (const x of n) { h ^= x + 101; h = Math.imul(h, 16777619); h ^= h >>> 13; } return (h >>> 0) / 4294967296; };
const text = (s: string) => [...s].reduce((a, c) => (a * 31 + c.charCodeAt(0)) | 0, 7);

/** How much a note stands out: on the beat, long, or after a leap. */
function weight(n: TuneNote, before: TuneNote | undefined, perBar: number) {
  const p = n.beat % perBar, on = Math.abs(p - Math.round(p)) < 0.02;
  return (p < 0.02 ? 5 : on ? (perBar === 4 && Math.round(p) === 2 ? 4 : 3) : Math.abs((p * 2) % 1) < 0.02 ? 1.4 : 0.6) + Math.min(2, n.beats) * 0.9 + (before && Math.abs(n.midi - before.midi) > 6 ? 0.4 : 0);
}

/** Turns the tune of a song into what the thumbs do. The same section always gives the same steps. */
export function makeChart(score: Score, level: Level, moves: readonly Move[]): Chart {
  const { tune, parts, beatsPerBar, beat } = score, can = (m: Move) => moves.includes(m), gap = GAP[level], seed = text(score.spec.id);
  /* 1. which notes of the tune are played */
  const order = tune.map((n, i) => ({ i, w: weight(n, tune[i - 1], beatsPerBar) })).filter(({ i }) => level > 0 || Math.abs(tune[i].beat - Math.round(tune[i].beat)) < 0.02 || tune[i].beats >= 1);
  order.sort((a, b) => b.w - a.w || a.i - b.i);
  const kept = new Array<boolean>(tune.length).fill(false), times: number[] = [];
  for (const { i } of order) {
    const at = tune[i].at; let lo = 0, hi = times.length;
    while (lo < hi) { const m = (lo + hi) >> 1; if (times[m] < at) lo = m + 1; else hi = m; }
    if ((lo > 0 && at - times[lo - 1] < gap - 1e-4) || (lo < times.length && times[lo] - at < gap - 1e-4)) continue;
    times.splice(lo, 0, at); kept[i] = true;
  }
  const picked = tune.flatMap((n, i) => (kept[i] ? [{ n, i }] : []));

  /* 2. lanes follow the melody up and down */
  const lanes: number[] = [];
  picked.forEach(({ n }, k) => {
    const near = tune.filter((o) => o.part === n.part && Math.abs(o.bar - n.bar) <= 1).map((o) => o.midi), lo = Math.min(...near), hi = Math.max(...near);
    let lane = hi === lo ? 1 + (k % 2) : Math.min(3, Math.floor(((n.midi - lo) / (hi - lo)) * 3.999));
    const last = picked[k - 1], old = lanes[k - 1];
    if (last && n.at - last.n.at < 1.2) {
      const up = Math.sign(n.midi - last.n.midi), quick = n.at - last.n.at;
      if (up && lane === old) lane = old + up > 3 ? 2 : old + up < 0 ? 1 : old + up;
      if (!up && quick > 0.2) lane = old;
      if (lane === old && (quick < 0.2 || (lanes[k - 2] === old && lanes[k - 3] === old))) lane = old < 2 ? old + 1 : old - 1;
    }
    lanes.push(lane);
  });

  /* 3. what kind of touch each note is */
  const notes: Note[] = [], put = (o: Omit<Note, 'id'>) => { const n = { ...o, id: notes.length }; notes.push(n); return n; };
  const rolls = parts.flatMap((p, k) => {
    // A roll sits on the drum fill at the end of a loud part, and never two parts in a row.
    if (!can('roll') || p.level < 2 || p.turns || k === parts.length - 1 || hash(seed, text(p.name), 5) < 0.35 || (parts[k - 1]?.name === p.name)) return [];
    const b = p.bar + p.bars - 1, from = score.bars[b] + (beatsPerBar === 3 ? 1 : 2) * beat, end = score.bars[b + 1] - beat * 0.35;
    return end - from > 0.6 ? [{ from, end }] : [];
  });
  const inRoll = (t: number) => rolls.some((r) => t > r.from - 0.3 && t < r.end + 0.12);
  let skip = -1;
  picked.forEach(({ n, i }, k) => {
    if (k <= skip || inRoll(n.at)) return;
    const p = parts[n.part], key = [seed, text(p.name), n.bar - p.bar, Math.round((n.beat % beatsPerBar) * 12)], next = picked[k + 1]?.n, prev = notes[notes.length - 1], lane = lanes[k];
    const roll = rolls.find((r) => r.from > n.at), limit = Math.min(next?.at ?? Infinity, roll?.from ?? Infinity), room = limit - n.at;
    // Slide: a few connected notes under one finger.
    if (can('slide') && hash(...key, 1) < [0.45, 0.4, 0.26, 0.2][level]) {
      const run = [k]; let stop = n.at + n.dur;
      while (run.length < (level > 1 ? 4 : 3)) { const q = picked[run[run.length - 1] + 1]; if (!q || q.n.part !== n.part || q.n.at - picked[run[run.length - 1]].n.at > 1 || Math.abs(q.n.at - stop) > 0.05 + gap || inRoll(q.n.at)) break; run.push(run[run.length - 1] + 1); stop = q.n.at + q.n.dur; }
      const after = picked[run[run.length - 1] + 1]?.n.at ?? Infinity, end = Math.min(stop - 0.06, after - Math.max(0.2, gap), (roll?.from ?? Infinity) - 0.35), nodes = run.filter((r) => picked[r].n.at < end - 0.12);
      if (nodes.length >= 2 && end - n.at > 0.65 && end - n.at < 3.2) {
        const path: { at: number; lane: number }[] = []; let old = lane;
        for (const r of nodes) { let l = lanes[r]; if (r !== k && l === old) l = old < 2 ? old + 1 : old - 1; l = Math.max(old - 1 - Number(level > 1), Math.min(old + 1 + Number(level > 1), l)); if (r === k) l = lane; path.push({ at: picked[r].n.at, lane: l }); old = l; }
        path.push({ at: end, lane: old });
        put({ kind: 'slide', at: n.at, end, lane, path }); skip = run.findLast((r) => picked[r].n.at < end + 0.1)!;
        return;
      }
    }
    const held = Math.min(n.at + n.dur * 0.88, limit - Math.max(0.2, gap * 0.8));
    if (can('hold') && n.dur >= HOLD[level] && held - n.at > 0.42) {
      put({ kind: 'hold', at: n.at, end: held, lane });
      // The free thumb keeps the beat on the harder levels.
      if (level > 1) for (let b = Math.ceil(n.beat + 0.9), t; (t = score.start + b * beat) < held - 0.1; b += level > 2 ? 1 : 2) put({ kind: 'tap', at: t, end: t, lane: lane < 2 ? 2 + (b % 2) : b % 2 });
      return;
    }
    const free = Math.min(room, prev ? n.at - prev.end : 9);
    if (can('flick') && free > [0.6, 0.42, 0.3, 0.24][level] && ((tune[i + 1]?.at ?? 1e9) - n.at - n.dur > beat * 0.4 || hash(...key, 2) < 0.16)) { put({ kind: 'flick', at: n.at, end: n.at, lane }); return; }
    const note = put({ kind: 'tap', at: n.at, end: n.at, lane });
    if (level && can('pair') && free > [0.8, 0.44, 0.27, 0.2][level] && n.beat % 1 < 0.02 && hash(...key, 3) < [0.14, 0.26, 0.34, 0.42][level] + (p.level === 3 ? 0.12 : 0)) {
      const mate = put({ kind: 'tap', at: n.at, end: n.at, lane: lane < 2 ? (lane + 2) : lane - 2 });
      mate.twin = note.id; note.twin = mate.id;
    }
  });
  /* Where the tune rests, the drums take over. */
  if (level) {
    const quiet = [0, 2.2, 0.8, 0.3][level], solid = notes.slice().sort((a, b) => a.at - b.at), side = Math.max(0.2, GAP[level] * 1.05), beats = [...new Set(score.hits.filter((h) => h.gain > 0.1 && ['snare', 'clap', 'rim', 'snap', 'brush', 'conga', 'tom', 'thump', 'kick'].includes(h.drum)).map((h) => Math.round(h.at * 1000) / 1000))].sort((a, b) => a - b);
    let k = -1, last = score.start - 9, n = 0, busy = -9;
    for (const at of beats) {
      if (at < score.start + beat * (4 - level) || at > score.bars[score.bars.length - 1] - 0.1 || inRoll(at)) continue;
      const part = parts.findLast((p) => p.at <= at + 0.01)!, bar = score.bars.findLastIndex((t) => t <= at + 0.01) - part.bar;
      if (part.turns?.[bar] === 'b') continue;
      while (solid[k + 1] && solid[k + 1].at <= at) { k++; busy = Math.max(busy, solid[k].end); }
      const before = solid[k], to = solid[k + 1]?.at ?? Infinity;
      if (at - Math.max(busy, last) < side || to - at < side || to - busy < quiet) continue;
      const hand = (before?.path?.at(-1)?.lane ?? before?.lane ?? 0) < 2 ? 2 : 0;
      put({ kind: 'tap', at, end: at, lane: n % 2 ? hand + (n % 4 === 1 ? 1 : 0) : 2 - hand + (n % 4 === 0 ? 0 : 1) }); last = at; n++;
    }
  }
  for (const r of rolls) put({ kind: 'roll', at: r.from, end: r.end, lane: 0, hits: Math.max(3, Math.round((r.end - r.from) * ROLL[level])) });
  notes.sort((a, b) => a.at - b.at || a.lane - b.lane);
  const moved = new Map(notes.map((n, i) => [n.id, i]));
  notes.forEach((n, i) => { n.id = i; if (n.twin !== undefined) n.twin = moved.get(n.twin); });

  /* 4. golden phrases feed the rainbow */
  let bar = -1, golden = false;
  for (const n of notes) {
    const b = score.bars.findLastIndex((t) => t <= n.at + 0.01);
    if (b !== bar) { bar = b; golden = b % 4 === 1 || b % 8 === 6; }
    if (golden && n.kind !== 'roll') n.gold = true;
  }
  return { notes, level, rating: rate(notes) };
}

/** Difficulty from the busiest ten seconds, with extra for moves that need care. */
function rate(notes: Note[]) {
  const cost = { tap: 1, hold: 1.3, slide: 1.9, flick: 1.4, roll: 3 };
  let best = 0, sum = 0, a = 0;
  for (const n of notes) { sum += cost[n.kind]; while (notes[a].at < n.at - 10) sum -= cost[notes[a++].kind]; best = Math.max(best, sum); }
  return Math.max(1, Math.min(15, Math.round((best / 10) * 2.1 - 0.6)));
}

/** Swaps left and right. */
export const mirrored = (c: Chart): Chart => ({ ...c, notes: c.notes.map((n) => ({ ...n, lane: LANES - 1 - n.lane, path: n.path?.map((p) => ({ ...p, lane: LANES - 1 - p.lane })) })) });

/** Position of a slide or hold at a time, as a lane with fractions. */
export function laneAt(n: Note, t: number) {
  if (!n.path) return n.lane;
  const p = n.path;
  if (t <= p[0].at) return p[0].lane;
  for (let i = 1; i < p.length; i++) if (t < p[i].at) {
    // Rest on each step, then glide to the next one.
    const f = (t - p[i - 1].at) / (p[i].at - p[i - 1].at), g = Math.max(0, (f - 0.4) / 0.6);
    return p[i - 1].lane + (p[i].lane - p[i - 1].lane) * g * g * (3 - 2 * g);
  }
  return p[p.length - 1].lane;
}
