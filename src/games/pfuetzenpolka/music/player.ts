import type { Audio } from '@kit/audio';
import { arrange, type Score, type SongSpec } from './arrange';
import { RATE, Sounds, type Instrument } from './synth';
import type { Done, Job } from './worker';

export interface Tape { score: Score; band: AudioBuffer | null; lead: AudioBuffer | null }
/** What the player measured on this phone, in seconds, on top of what the browser reports. */
export interface Tuning { sound: number; picture: number }
export const TUNING: Tuning = { sound: 0.02, picture: 0.03 };

/**
 * Renders songs in a worker and plays them. The two clocks of the game live here: `heard` is what
 * reaches the ears now, `drawn` is what the picture has to show so both arrive together.
 */
export class Player {
  private worker: Worker | null = null;
  private jobs = new Map<number, { ok: (d: Done) => void; fail: (e: unknown) => void }>();
  private next = 1;
  private live: { band: AudioBufferSourceNode; lead: AudioBufferSourceNode; duck: GainNode; out: GainNode; at: number } | null = null;
  private loop: { source: AudioBufferSourceNode; lead: AudioBufferSourceNode; out: GainNode; key: string; at: number; length: number } | null = null;
  private wanted = '';
  private loops = new Map<string, Tape>();
  /** Where the running song started, on the clock of performance.now(). Used until the audio clock answers. */
  private wall = 0; private skew: number | null = null; private delay = 0; private ducked = false;

  constructor(private audio: Audio, public tuning: Tuning) {}

  private ask(job: Omit<Job, 'id'>) {
    if (!this.worker) {
      this.worker = new Worker(new URL('./worker.ts', import.meta.url), { type: 'module' });
      this.worker.onmessage = ({ data }: MessageEvent<Done>) => { const j = this.jobs.get(data.id); this.jobs.delete(data.id); if (data.error) j?.fail(new Error(data.error)); else j?.ok(data); };
      this.worker.onerror = (e) => { for (const j of this.jobs.values()) j.fail(e); this.jobs.clear(); this.worker?.terminate(); this.worker = null; };
    }
    const id = this.next++;
    return new Promise<Done>((ok, fail) => { this.jobs.set(id, { ok, fail }); this.worker!.postMessage({ ...job, id } satisfies Job); });
  }

  /** Records a song. Takes a second or two on a phone. */
  async record(spec: SongSpec, tempo = 1, cut?: { from: number; to: number }): Promise<Tape> {
    const score = arrange(spec, tempo), out = this.audio.open();
    if (!out) return { score, band: null, lead: null };
    const { recording: r } = await this.ask({ spec, tempo, cut });
    const fill = ([l, rr]: [Float32Array, Float32Array]) => { const b = out.context.createBuffer(2, l.length, r!.rate); b.copyToChannel(l as Float32Array<ArrayBuffer>, 0); b.copyToChannel(rr as Float32Array<ArrayBuffer>, 1); return b; };
    return { score, band: fill(r!.band), lead: fill(r!.lead) };
  }

  /* ---------------------------------------- menus: a loop */

  /** Fades to a loop of the song. Without `part` the whole song repeats, otherwise its first section of that name. */
  async background(spec: SongSpec | null, part?: string) {
    const key = spec ? `${spec.id}/${part ?? ''}` : '';
    if (key === this.wanted) return;
    this.wanted = key;
    if (!spec) { this.endLoop(); return; }
    try {
      let tape = this.loops.get(key);
      if (!tape) {
        const s = arrange(spec), p = part ? (s.parts.find((x) => x.name === part && x.level > 1) ?? s.parts.find((x) => x.name === part))! : null;
        tape = await this.record(spec, 1, p ? { from: p.at, to: s.bars[p.bar + p.bars] } : { from: s.start, to: s.bars[s.bars.length - 1] });
        // A few short loops are kept, so flicking through the songs stays quick.
        this.loops.set(key, tape); if (this.loops.size > 4) this.loops.delete(this.loops.keys().next().value!);
      }
      if (this.wanted !== key || !tape.band) return;
      const { context: c, music } = this.audio.open()!;
      this.endLoop();
      const out = c.createGain(), start = (b: AudioBuffer) => { const n = c.createBufferSource(); n.buffer = b; n.loop = true; n.connect(out); n.start(c.currentTime + 0.05); return n; };
      out.gain.setValueAtTime(0, c.currentTime); out.gain.linearRampToValueAtTime(0.8, c.currentTime + 0.5); out.connect(music);
      this.loop = { out, key, at: c.currentTime + 0.05, length: tape.band.duration, source: start(tape.band), lead: start(tape.lead!) };
    } catch (e) { console.warn('No background music:', e); }
  }
  private endLoop() {
    const l = this.loop; this.loop = null;
    if (!l) return;
    const t = l.out.context.currentTime;
    l.out.gain.cancelScheduledValues(t); l.out.gain.setTargetAtTime(0, t, 0.12);
    for (const n of [l.source, l.lead]) n.stop(t + 0.7);
  }
  /** Seconds into the loop, so the band behind the menus can move in time. */
  loopTime() { return this.loop ? Math.max(0, this.loop.out.context.currentTime - this.loop.at) % this.loop.length : null; }

  /* ---------------------------------------- on stage: one song */

  private box = new Sounds(); private plucked = new Map<string, AudioBuffer>();
  /** One note of a real instrument, for tapping the band in the menus. */
  pluck(inst: Instrument, midi: number) {
    const out = this.audio.open(), key = `${inst}/${midi}`; if (!out) return;
    let b = this.plucked.get(key);
    if (!b) { const d = this.box.note(inst, midi, 0.5); b = out.context.createBuffer(1, d.length, RATE); b.copyToChannel(d as Float32Array<ArrayBuffer>, 0); this.plucked.set(key, b); }
    const n = out.context.createBufferSource(), g = out.context.createGain(); n.buffer = b; g.gain.value = 0.5; n.connect(g); g.connect(out.effects); n.start();
  }

  start(tape: Tape, from = 0) {
    this.stop(); this.wanted = ''; this.endLoop();
    const out = this.audio.open();
    this.skew = null; this.ducked = false; this.wall = performance.now() - from * 1000 + 120;
    if (!out || !tape.band || !tape.lead) return;
    const c = out.context, gain = c.createGain(), duck = c.createGain(), at = c.currentTime + 0.12;
    gain.gain.setValueAtTime(0, at); gain.gain.linearRampToValueAtTime(1, at + (from > 0.6 ? 0.5 : 0.01));
    duck.connect(gain); gain.connect(out.music);
    const run = (b: AudioBuffer, to: AudioNode) => { const n = c.createBufferSource(); n.buffer = b; n.connect(to); n.start(at, from); return n; };
    this.live = { band: run(tape.band, gain), lead: run(tape.lead, duck), duck, out: gain, at: at - from };
    if (c.state !== 'running') void c.resume().catch(() => {});
    this.delay = this.reported(c);
  }
  /** `fade` in seconds. */
  stop(fade = 0.05) {
    const l = this.live; this.live = null;
    if (!l) return;
    const t = l.out.context.currentTime;
    l.out.gain.cancelScheduledValues(t); l.out.gain.setTargetAtTime(0, t, fade / 3);
    for (const n of [l.band, l.lead]) try { n.stop(t + fade * 2); } catch { /* not started */ }
  }
  private reported(c: AudioContext) { const d = c.outputLatency || c.baseLatency || 0; return d > 0 && d < 0.6 ? d : 0; }

  /** Lowers the tune after a miss; the next hit brings it back. */
  duck(on: boolean) {
    if (on === this.ducked || !this.live) return;
    this.ducked = on;
    this.live.duck.gain.setTargetAtTime(on ? 0.12 : 1, this.live.duck.context.currentTime, on ? 0.02 : 0.008);
  }

  /** Call once per frame. The audio clock moves in blocks; its upper edge against the page clock is the truth. */
  sync() {
    if (!this.live) return;
    const c = this.live.out.context as AudioContext;
    if (c.state !== 'running') { this.skew = null; return; }
    const raw = c.currentTime - performance.now() / 1000;
    if (this.skew === null || Math.abs(raw - this.skew) > 0.08) this.skew = raw;
    else this.skew = Math.max(this.skew - 0.00002, raw);
    this.delay += (this.reported(c) - this.delay) * 0.05;
  }
  /** False while the phone holds the sound back, for example during a call. */
  get running() { return !this.live || (this.live.out.context as AudioContext).state === 'running'; }
  /** Position that leaves the speaker at a moment of performance.now(). */
  heard(now = performance.now()) {
    if (!this.live) return (now - this.wall) / 1000 - this.tuning.sound;
    return (this.skew === null ? this.live.out.context.currentTime : now / 1000 + this.skew) - this.live.at - this.delay - this.tuning.sound;
  }
  drawn(now = performance.now()) { return this.heard(now) + this.tuning.picture; }
  /** Milliseconds between the program and the ear, as far as the browser knows. */
  get lag() { return this.delay + this.tuning.sound; }

  destroy() { this.stop(); this.endLoop(); this.worker?.terminate(); this.worker = null; }
}
