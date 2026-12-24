import { GROOVES, type GrooveId } from './grooves';
import type { Drum, Instrument } from './synth';

/**
 * Songs are written in C major or A minor and moved to their key afterwards.
 * Melody: letters with `'` up, `,` down, `#`, `_` (flat) and a number of grid steps; `.` rests, `|` ends a bar.
 * Chords: one per bar, a comma splits a bar.
 */
export interface Section {
  chords: string;
  lead: string;
  /** One letter per bar in a duel: b = the boss plays, p = the player answers. */
  turns?: string;
}
export interface Band { lead: Instrument; second?: Instrument; bass: Instrument; comp: Instrument; arp?: Instrument; pad?: Instrument; boss?: Instrument }
export interface SongSpec {
  id: string; title: string;
  bpm: number;
  /** Semitones above C / A minor. */
  key: number;
  groove: GrooveId;
  /** Melody steps per beat. */
  grid: number;
  band: Band;
  sections: Record<string, Section>;
  /** Section letters with the level 0..3 of the band, `A2`. `A2*` gives the tune to the second lead. */
  form: string;
}

export interface NoteEvent { at: number; dur: number; midi: number; inst: Instrument; gain: number; pan: number; wet: number; lead: boolean }
export interface HitEvent { at: number; drum: Drum; gain: number; pan: number }
/** A note of the tune, which is what the player gets to play. */
export interface TuneNote { at: number; dur: number; beat: number; beats: number; midi: number; bar: number; part: number }
export interface Part { name: string; level: number; at: number; bar: number; bars: number; turns: string | null }
export interface Score {
  spec: SongSpec; notes: NoteEvent[]; hits: HitEvent[];
  tune: TuneNote[]; calls: TuneNote[]; parts: Part[];
  /** Seconds at which every bar starts, one more than there are bars. */
  bars: number[];
  beatsPerBar: number; beat: number; swing: number;
  /** Where the first bar after the count-in starts, and how long the recording is. */
  start: number; length: number;
}

const PITCH: Record<string, number> = { c: 0, d: 2, e: 4, f: 5, g: 7, a: 9, b: 11 };
const QUALITY: Record<string, number[]> = { '': [0, 4, 7], m: [0, 3, 7], 7: [0, 4, 7, 10], m7: [0, 3, 7, 10], M7: [0, 4, 7, 11], 6: [0, 4, 7, 9], m6: [0, 3, 7, 9], dim: [0, 3, 6], sus: [0, 5, 7], 9: [0, 4, 10, 14] };
export interface Chord { root: number; tones: number[]; bass: number }
export function chord(s: string): Chord {
  const m = /^([A-G])([#b]?)(dim|sus|m7|m6|M7|m|7|6|9)?(?:\/([A-G])([#b]?))?$/.exec(s);
  if (!m) throw new Error(`Not a chord: ${s}`);
  const pc = (l: string, a: string) => (PITCH[l.toLowerCase()] + (a === '#' ? 1 : a === 'b' ? 11 : 0)) % 12, root = pc(m[1], m[2]);
  return { root, tones: QUALITY[m[3] ?? ''], bass: m[4] ? pc(m[4], m[5]) : root };
}

export interface TunePitch { step: number; len: number; midi: number }
/** Reads a melody and insists that every bar is exactly full. */
export function melody(text: string, perBar: number, name = ''): TunePitch[][] {
  return text.split('|').map((bar, n) => {
    let step = 0; const out: TunePitch[] = [];
    for (const tok of bar.trim().split(/\s+/)) {
      const r = /^\.(\d*)$/.exec(tok), m = /^([a-g])([#_]?)([',]*)(\d*)$/.exec(tok);
      if (r) { step += Number(r[1] || 1); continue; }
      if (!m) throw new Error(`${name} bar ${n + 1}: "${tok}"`);
      const len = Number(m[4] || 1);
      out.push({ step, len, midi: 72 + PITCH[m[1]] + (m[2] === '#' ? 1 : m[2] === '_' ? -1 : 0) + [...m[3]].reduce((s, c) => s + (c === "'" ? 12 : -12), 0) });
      step += len;
    }
    if (step !== perBar) throw new Error(`${name} bar ${n + 1} has ${step} of ${perBar} steps: ${bar.trim()}`);
    return out;
  });
}

/** Puts a chord close to the one before, so the accompaniment moves in small steps. */
function voicing(c: Chord, key: number, before: number[] | null): number[] {
  const pcs = c.tones.map((t) => (c.root + t + key + 120) % 12), out: number[][] = [];
  for (let low = 52; low < 64; low++) if (pcs.includes(low % 12)) { const v = [low]; for (let m = low + 1; v.length < pcs.length; m++) if (pcs.includes(m % 12)) v.push(m); out.push(v); }
  const mid = (v: number[]) => v.reduce((a, b) => a + b, 0) / v.length, want = before ? mid(before) : 62;
  return out.reduce((a, b) => (Math.abs(mid(a) - want) + Math.abs(mid(a) - 62) * 0.3 <= Math.abs(mid(b) - want) + Math.abs(mid(b) - 62) * 0.3 ? a : b));
}
const near = (pc: number, lo: number) => lo + ((((pc - lo) % 12) + 12) % 12);
const WARM: Partial<Record<Instrument, number>> = { bells: 0.9, box: 0.95, vibes: 1, violin: 0.9, chip: 0.72, whistle: 0.9, xylo: 1, mute: 0.85, sax: 0.95 };
const VELO: Record<string, number> = { x: 1, X: 1.2, o: 0.65, g: 0.4 };

/** `tempo` scales the speed of the whole song, 1 is as written. */
export function arrange(spec: SongSpec, tempo = 1): Score {
  const g = GROOVES[spec.groove], beat = 60 / (spec.bpm * tempo), per = g.per, perBar = g.beats * per, sw = g.swing ?? 0.5, band = spec.band;
  // Off-beats move late in a swinging song; everything in the song runs through this one clock.
  const warp = (b: number) => { const w = Math.floor(b + 1e-6), f = b - w; return w + (per === 3 || spec.grid === 3 || sw === 0.5 ? f : f < 0.5 ? f * 2 * sw : sw + (f - 0.5) * 2 * (1 - sw)); };
  const start = 0.5 + g.beats * beat, time = (b: number) => start + warp(b) * beat;
  const notes: NoteEvent[] = [], hits: HitEvent[] = [], tune: TuneNote[] = [], calls: TuneNote[] = [], parts: Part[] = [], bars: number[] = [];
  for (let i = 0; i < g.beats; i++) hits.push({ at: 0.5 + i * beat, drum: 'stick', gain: i ? 0.26 : 0.36, pan: 0 });

  const cache = new Map<string, TunePitch[][]>();
  let bar = 0, last: number[] | null = null;
  const form = spec.form.trim().split(/\s+/);
  form.forEach((token, part) => {
    const m = /^([A-Za-z]+)([0-3])(\*?)$/.exec(token), sec = m && spec.sections[m[1]];
    if (!m || !sec) throw new Error(`${spec.id}: no section "${token}"`);
    const level = Number(m[2]), chords = sec.chords.trim().split(/\s+/).map((c) => c.split(',').map(chord));
    if (!cache.has(m[1])) cache.set(m[1], melody(sec.lead, g.beats * spec.grid, `${spec.id}/${m[1]}`));
    const lead = cache.get(m[1])!;
    if (lead.length !== chords.length || (sec.turns && sec.turns.length !== chords.length)) throw new Error(`${spec.id}/${m[1]}: ${lead.length} bars of tune, ${chords.length} of chords`);
    const final = part === form.length - 1, next = form[part + 1] && spec.sections[form[part + 1].replace(/[0-3]\*?$/, '')];
    const nextChord = next ? chord(next.chords.trim().split(/[\s,]+/)[0]) : null;
    parts.push({ name: m[1], level, at: time(bar * g.beats), bar, bars: chords.length, turns: sec.turns ?? null });
    if (level === 3 || (level === 2 && part && Number(form[part - 1][1]) < 2)) hits.push({ at: time(bar * g.beats), drum: 'crash', gain: 0.13, pan: 0.2 });

    chords.forEach((cs, n) => {
      const b0 = (bar + n) * g.beats, at = (step: number) => time(b0 + step / per), chordAt = (step: number) => cs[Math.min(cs.length - 1, Math.floor((step / perBar) * cs.length))];
      const after = (chords[n + 1] ?? [nextChord])[0];
      bars.push(time(b0));
      const filling = level >= 2 && n === chords.length - 1 && !final;
      /* drums */
      const beatIt = (drum: Drum, pattern: string, gain: number, pan = 0) => { for (let i = 0; i < perBar; i++) { const v = VELO[pattern[i]]; if (v) hits.push({ at: at(i), drum, gain: gain * v, pan }); } };
      if (filling) for (const [d, p, v] of g.fill) beatIt(d, p, v);
      else for (const [l, d, p, v, pan] of g.drums) if (level >= l) beatIt(d, p, v, pan);
      /* bass */
      const line = level < 2 && g.bassLow ? g.bassLow : g.bass;
      for (let i = 0; i < perBar; i++) {
        const ch = line[i]; if (ch === '.' || ch === '-') continue;
        let len = 1; while (line[i + len] === '-') len++;
        const c = chordAt(i), root = near(c.bass + spec.key, 33);
        let midi = root;
        if (ch === '3') midi = near(c.root + c.tones[1] + spec.key, root); else if (ch === '5') midi = root >= 40 ? near(c.root + c.tones[2] + spec.key, root - 12) : root + ((c.tones[2] ?? 7) + c.root - c.bass + 12) % 12; else if (ch === '7') midi = root + 10; else if (ch === '8') midi = root + 12;
        else if (ch === 'a') { const goal = near((after ?? c).bass + spec.key, 33); midi = goal + (goal > root ? -1 : goal < root ? 1 : 7); }
        notes.push({ at: at(i), dur: (len / per) * beat * 0.92, midi, inst: band.bass, gain: 0.46, pan: 0, wet: 0.02, lead: false });
      }
      /* chords */
      const chop = level < 2 && g.compLow ? g.compLow : g.comp;
      for (let i = 0; i < perBar; i++) {
        const ch = chop[i]; if (ch !== 'x' && ch !== 'X') continue;
        let len = 1; while (chop[i + len] === '-') len++;
        const v = (last = voicing(chordAt(i), spec.key, last)), wide = len > 1;
        v.forEach((midi, k) => notes.push({ at: at(i) + (wide ? k * 0.008 : 0), dur: (len / per) * beat * (wide ? 0.96 : 0.7), midi, inst: band.comp, gain: (ch === 'X' ? 0.2 : 0.17) / Math.sqrt(v.length / 3), pan: -0.28 + k * 0.05, wet: 0.14, lead: false }));
      }
      if (band.pad && level !== 1) cs.forEach((c, k) => voicing(c, spec.key, last).forEach((midi) => notes.push({ at: at((k * perBar) / cs.length), dur: (g.beats * beat) / cs.length, midi, inst: band.pad!, gain: level === 3 ? 0.075 : 0.09, pan: midi % 2 ? 0.35 : -0.35, wet: 0.3, lead: false })));
      if (band.arp && g.arp && level >= 2) for (let i = 0; i < perBar; i++) {
        const k = Number(g.arp[i]); if (Number.isNaN(k)) continue;
        const c = chordAt(i), pcs = c.tones, midi = near(c.root + spec.key, 60) + pcs[k % pcs.length] + 12 * Math.floor(k / pcs.length);
        notes.push({ at: at(i), dur: (beat / per) * 0.9, midi, inst: band.arp, gain: level === 3 ? 0.085 : 0.07, pan: 0.4, wet: 0.28, lead: false });
      }
      /* tune */
      const boss = sec.turns?.[n] === 'b', inst = boss ? (band.boss ?? band.lead) : m[3] && band.second ? band.second : band.lead;
      for (const t of lead[n]) {
        const b = b0 + t.step / spec.grid, dur = time(b + t.len / spec.grid) - time(b), midi = t.midi + spec.key, note: TuneNote = { at: time(b), dur, beat: b, beats: t.len / spec.grid, midi, bar: bar + n, part };
        (boss ? calls : tune).push(note);
        notes.push({ at: note.at, dur: dur * 0.93, midi, inst, gain: 0.4 * (WARM[inst] ?? 1) * (t.step % spec.grid ? 0.92 : 1), pan: boss ? 0.15 : 0, wet: boss ? 0.3 : 0.2, lead: !boss });
        // At full level a second voice joins below, always on a chord tone.
        if (!boss && level === 3) {
          const c = chordAt(Math.floor((t.step / spec.grid) * per)), pcs = c.tones.map((x) => (x + c.root + spec.key) % 12);
          let h = midi - 3; while (!pcs.includes(((h % 12) + 12) % 12)) h--;
          notes.push({ at: note.at, dur: dur * 0.93, midi: h, inst: m[3] ? band.lead : (band.second ?? band.lead), gain: 0.17, pan: 0.25, wet: 0.24, lead: true });
        }
      }
    });
    bar += chords.length;
  });
  /* one last chord to land on */
  const end = time(bar * g.beats), home = chord(spec.sections[form[form.length - 1].replace(/[0-3]\*?$/, '')].chords.trim().split(/[\s,]+/).at(-1)!), tonic = home.tones[2] === 7 && home.tones.length === 4 && home.root === 4 ? chord('Am') : home.root === 7 ? chord('C') : home;
  bars.push(end);
  notes.push({ at: end, dur: beat * 3, midi: near(tonic.root + spec.key, 33), inst: band.bass, gain: 0.5, pan: 0, wet: 0.05, lead: false });
  voicing(tonic, spec.key, last).forEach((midi) => { notes.push({ at: end, dur: beat * 3, midi, inst: band.comp, gain: 0.2, pan: -0.2, wet: 0.3, lead: false }); });
  hits.push({ at: end, drum: 'crash', gain: 0.16, pan: 0.1 }, { at: end, drum: 'kick', gain: 0.55, pan: 0 });
  return { spec, notes, hits, tune, calls, parts, bars, beatsPerBar: g.beats, beat, swing: sw, start, length: end + beat * 3 + 1.2 };
}
