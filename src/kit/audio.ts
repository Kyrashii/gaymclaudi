import { settings } from './settings';

/** A synthesised sound effect. Every field but `from` is optional. */
export interface Sfx {
  wave?: OscillatorType | 'noise';
  /** Start frequency in Hz (for noise: filter frequency). */
  from: number;
  to?: number;
  time?: number;
  gain?: number;
  attack?: number;
  /** Semitone steps played one after the other within `time`. */
  arp?: number[];
  /** Low-pass in Hz. */
  soft?: number;
  vibrato?: number;
  /** Send to the echo, 0..1. */
  echo?: number;
  /** Shortest gap in seconds between two plays, so crowds do not clip. */
  gap?: number;
  /** Random detune in semitones. */
  vary?: number;
  /** Played on top. */
  and?: Sfx;
}

export interface Track {
  /** 'kick' | 'hat' | 'snare' or an oscillator shape. */
  voice: OscillatorType | 'kick' | 'hat' | 'snare';
  /** Steps separated by spaces: `C4`, chords `C4+E4+G4`, `.` rest, `-` hold. Bar lines `|` are ignored. */
  notes: string;
  gain?: number;
  /** Fraction of the note length that sounds. */
  length?: number;
  soft?: number;
  echo?: number;
  attack?: number;
  /** Tracks of a named layer fade in and out through `layer()`. */
  layer?: string;
  /** Steps per beat, default 4. */
  steps?: number;
}
export interface Song { bpm: number; swing?: number; tracks: Track[] }

const SEMI: Record<string, number> = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
export function noteToHz(n: string) {
  const m = /^([A-G])([#b]?)(-?\d)$/.exec(n);
  if (!m) throw new Error(`Not a note: ${n}`);
  return 440 * 2 ** ((SEMI[m[1]] + (m[2] === '#' ? 1 : m[2] === 'b' ? -1 : 0) + (Number(m[3]) - 4) * 12 - 9) / 12);
}

interface Step { hz: number[]; len: number }
export function parseNotes(notes: string): (Step | null)[] {
  const out: (Step | null)[] = [];
  for (const s of notes.trim().split(/\s+/)) {
    if (s === '|') continue;
    if (s === '-') { for (let i = out.length - 1; i >= 0; i--) if (out[i]) { out[i]!.len++; break; } out.push(null); }
    else if (s === '.') out.push(null);
    else out.push({ hz: s === 'x' ? [0] : s.split('+').map(noteToHz), len: 1 });
  }
  return out;
}

export class Audio {
  private ctx: AudioContext | null = null;
  private fx!: GainNode; private mus!: GainNode; private echo!: GainNode; private musicEcho!: GainNode; private noise!: AudioBuffer;
  private last = new Map<Sfx, number>();
  private song: { song: Song; tracks: { t: Track; steps: (Step | null)[]; next: number; i: number }[]; layers: Map<string, GainNode>; out: GainNode } | null = null;
  private wanted: Song | null = null;
  private levels = new Map<string, number>();
  private timer = 0;
  private paused = false;
  private stop = new AbortController();
  private unwatch: () => void;

  constructor() {
    // Browsers only start audio inside a gesture; iOS also needs another one after an interruption.
    for (const e of ['pointerup', 'touchend', 'keydown', 'click']) window.addEventListener(e, () => this.unlock(), { signal: this.stop.signal, capture: true });
    this.unwatch = settings.watch(() => this.mix());
  }

  private unlock() {
    if (!this.ctx) this.build();
    if (this.ctx && this.ctx.state !== 'running' && !this.paused) void this.ctx.resume().catch(() => {});
    if (this.wanted && !this.song) this.play(this.wanted);
  }

  /**
   * The context and both buses, for games that make or time their own sound. The buses follow the
   * sound settings, and the context stops during a pause. null where the browser has no Web Audio.
   */
  open(): { context: AudioContext; music: AudioNode; effects: AudioNode } | null {
    if (!this.ctx) this.build();
    return this.ctx && { context: this.ctx, music: this.mus, effects: this.fx };
  }

  private build() {
    const AC = window.AudioContext ?? (window as any).webkitAudioContext;
    if (!AC) return;
    const c: AudioContext = (this.ctx = new AC({ latencyHint: 'interactive' }));
    const limit = c.createDynamicsCompressor();
    limit.threshold.value = -14; limit.ratio.value = 6; limit.connect(c.destination);
    this.fx = c.createGain(); this.mus = c.createGain(); this.fx.connect(limit); this.mus.connect(limit);
    const loop = (into: GainNode) => {
      const send = c.createGain(), d = c.createDelay(1), fb = c.createGain(), lp = c.createBiquadFilter();
      d.delayTime.value = 0.27; fb.gain.value = 0.36; lp.type = 'lowpass'; lp.frequency.value = 2400;
      send.connect(d); d.connect(lp); lp.connect(fb); fb.connect(d); lp.connect(into);
      return send;
    };
    this.echo = loop(this.fx); this.musicEcho = loop(this.mus);
    this.noise = c.createBuffer(1, c.sampleRate, c.sampleRate);
    const n = this.noise.getChannelData(0);
    for (let i = 0; i < n.length; i++) n[i] = Math.random() * 2 - 1;
    this.mix(true);
  }

  private mix(now = false) {
    if (!this.ctx) return;
    const s = settings.get(), t = this.ctx.currentTime, k = now ? 0.001 : 0.06;
    this.fx.gain.setTargetAtTime(s.sound ? 0.9 : 0, t, k);
    this.mus.gain.setTargetAtTime(s.music ? 0.5 : 0, t, k);
  }

  sfx(s: Sfx, pitch = 0) {
    const c = this.ctx;
    if (!c || c.state !== 'running' || !settings.get().sound) return;
    const t = c.currentTime;
    if (t - (this.last.get(s) ?? -1) < (s.gap ?? 0.035)) return;
    this.last.set(s, t);
    const time = s.time ?? 0.12, bend = 2 ** ((pitch + (Math.random() - 0.5) * 2 * (s.vary ?? 0)) / 12);
    this.voice(s.wave ?? 'square', s.from * bend, (s.to ?? s.from) * bend, t, time, s.gain ?? 0.2, s.attack ?? 0.004, s.soft, this.fx, s.echo ? this.echo : null, s.echo, s.arp, s.vibrato);
    if (s.and) this.sfx(s.and, pitch);
  }

  private voice(wave: OscillatorType | 'noise', f0: number, f1: number, t: number, time: number, gain: number, attack: number, soft: number | undefined, out: AudioNode, send: AudioNode | null, sendGain = 0, arp?: number[], vibrato?: number) {
    const c = this.ctx!, g = c.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(gain, t + attack);
    g.gain.exponentialRampToValueAtTime(0.0006, t + Math.max(time, attack + 0.01));
    let src: AudioScheduledSourceNode, tail: AudioNode;
    if (wave === 'noise') {
      const n = c.createBufferSource(), bp = c.createBiquadFilter();
      n.buffer = this.noise; n.loop = true; bp.type = 'bandpass'; bp.Q.value = 0.8;
      bp.frequency.setValueAtTime(f0, t); bp.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + time);
      n.connect(bp); tail = bp; src = n;
    } else {
      const o = c.createOscillator();
      o.type = wave;
      if (arp) arp.forEach((st, i) => o.frequency.setValueAtTime(f0 * 2 ** (st / 12), t + (time * i) / (arp.length + 0.6)));
      else { o.frequency.setValueAtTime(f0, t); if (f1 !== f0) o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + time); }
      if (vibrato) { const v = c.createOscillator(), vg = c.createGain(); v.frequency.value = 6; vg.gain.value = f0 * vibrato; v.connect(vg); vg.connect(o.frequency); v.start(t); v.stop(t + time + 0.05); }
      tail = o; src = o;
    }
    if (soft) { const lp = c.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = soft; tail.connect(lp); tail = lp; }
    tail.connect(g); g.connect(out);
    if (send && sendGain) { const s = c.createGain(); s.gain.value = sendGain; g.connect(s); s.connect(send); }
    src.start(t); src.stop(t + time + 0.05);
  }

  /** Starts a looping song; the old one fades out. `null` stops the music. */
  play(song: Song | null) {
    if (song && this.song?.song === song) return;
    this.wanted = song;
    const c = this.ctx;
    if (!c) return;
    if (this.song) {
      const { out } = this.song;
      out.gain.setTargetAtTime(0, c.currentTime, 0.25);
      setTimeout(() => out.disconnect(), 1500);
      this.song = null;
    }
    clearInterval(this.timer);
    if (!song) return;
    const out = c.createGain(), t0 = c.currentTime + 0.12;
    out.connect(this.mus);
    this.song = { song, out, layers: new Map(), tracks: song.tracks.map((t) => ({ t, steps: parseNotes(t.notes), next: t0, i: 0 })) };
    this.timer = window.setInterval(() => this.schedule(), 60);
    this.schedule();
  }

  /** Fades a named layer of the current song, 0..1. */
  layer(name: string, level: number) {
    if (this.levels.get(name) === level) return;
    this.levels.set(name, level);
    const g = this.song?.layers.get(name);
    if (g && this.ctx) g.gain.setTargetAtTime(level, this.ctx.currentTime, 0.6);
  }

  private bus(name?: string): GainNode {
    const s = this.song!;
    if (!name) return s.out;
    let g = s.layers.get(name);
    if (!g) { g = this.ctx!.createGain(); g.gain.value = this.levels.get(name) ?? 0; g.connect(s.out); s.layers.set(name, g); }
    return g;
  }

  private schedule() {
    const c = this.ctx, s = this.song;
    if (!c || !s || c.state !== 'running') return;
    for (const tr of s.tracks) {
      const step = 60 / s.song.bpm / (tr.t.steps ?? 4);
      if (tr.next < c.currentTime - 0.5) { const skip = Math.ceil((c.currentTime - tr.next) / step); tr.next += skip * step; tr.i += skip; }
      while (tr.next < c.currentTime + 0.22) {
        const n = tr.steps[tr.i % tr.steps.length], swing = tr.i % 2 ? (s.song.swing ?? 0) * step : 0;
        if (n) this.note(tr.t, n, tr.next + swing, step);
        tr.i++; tr.next += step;
      }
    }
  }

  private note(t: Track, n: Step, at: number, step: number) {
    const out = this.bus(t.layer), g = t.gain ?? 0.15;
    if (t.voice === 'kick') return this.voice('sine', 140, 42, at, 0.2, g, 0.002, undefined, out, null);
    if (t.voice === 'hat') return this.voice('noise', 8500, 9500, at, 0.045, g, 0.001, undefined, out, null);
    if (t.voice === 'snare') return this.voice('noise', 1900, 900, at, 0.13, g, 0.001, undefined, out, null);
    for (const hz of n.hz) this.voice(t.voice, hz, hz, at, Math.max(0.05, n.len * step * (t.length ?? 0.9)), g / Math.sqrt(n.hz.length), t.attack ?? 0.008, t.soft, out, t.echo ? this.musicEcho : null, t.echo);
  }

  pause() { this.paused = true; void this.ctx?.suspend().catch(() => {}); }
  resume() { this.paused = false; void this.ctx?.resume().catch(() => {}); }
  destroy() { this.stop.abort(); this.unwatch(); clearInterval(this.timer); void this.ctx?.close().catch(() => {}); this.ctx = null; }
}
