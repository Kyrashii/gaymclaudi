import type { Score } from './arrange';
import { RATE, Sounds } from './synth';

/** Two stereo recordings that start together: the band, and the tune the player is responsible for. */
export interface Recording { rate: number; band: [Float32Array, Float32Array]; lead: [Float32Array, Float32Array] }

const COMBS = [1116, 1188, 1277, 1356, 1422, 1491].map((n) => Math.round((n * RATE) / 44100)), PASSES = [556, 341].map((n) => Math.round((n * RATE) / 44100));
/** Small warm room in the manner of Freeverb. */
function room(send: Float32Array, into: Float32Array, shift: number, size = 0.8, damp = 0.32) {
  const wet = new Float32Array(send.length);
  for (const n of COMBS) {
    const len = n + shift, d = new Float32Array(len); let p = 0, lp = 0;
    for (let i = 0; i < send.length; i++) { const y = d[p]; lp = y * (1 - damp) + lp * damp; d[p] = send[i] + lp * size; if (++p === len) p = 0; wet[i] += y; }
  }
  for (const n of PASSES) {
    const len = n + shift, d = new Float32Array(len); let p = 0;
    for (let i = 0; i < wet.length; i++) { const y = d[p], x = wet[i]; d[p] = x + y * 0.5; wet[i] = y - x * 0.5; if (++p === len) p = 0; }
  }
  for (let i = 0; i < wet.length; i++) into[i] += wet[i] * 0.2;
}

/** `from` and `to` cut out a part in seconds; `loop` folds what rings over the end back to the start. */
export function render(score: Score, o: { from?: number; to?: number; loop?: boolean } = {}): Recording {
  const from = o.from ?? 0, to = o.to ?? score.length, size = Math.ceil((to - from) * RATE), n = size + (o.loop ? RATE * 2 : 0), sounds = new Sounds();
  const make = (): [Float32Array, Float32Array] => [new Float32Array(n), new Float32Array(n)], band = make(), lead = make(), send = new Float32Array(n);
  const mix = (b: Float32Array, [l, r]: [Float32Array, Float32Array], at: number, gain: number, pan: number, wet: number) => {
    const i0 = Math.round((at - from) * RATE), gl = gain * Math.min(1, 1 - pan), gr = gain * Math.min(1, 1 + pan), gs = gain * wet;
    if (i0 < 0 || i0 >= size) return;
    for (let i = 0, k = i0; i < b.length && k < n; i++, k++) { const x = b[i]; l[k] += x * gl; r[k] += x * gr; if (gs) send[k] += x * gs; }
  };
  const heard = (at: number) => at >= from - 1e-6 && at < to - 1e-6;
  for (const e of score.notes) if (heard(e.at)) mix(sounds.note(e.inst, e.midi, e.dur), e.lead ? lead : band, e.at, e.gain, e.pan, e.wet);
  for (const h of score.hits) if (heard(h.at)) mix(sounds.drum(h.drum), band, h.at, h.gain, h.pan, h.drum === 'drip' || h.drum === 'snap' || h.drum === 'ting' ? 0.4 : 0.06);
  room(send, band[0], 0); room(send, band[1], 17);
  if (o.loop) for (const b of [...band, ...lead]) for (let i = size; i < n; i++) b[i - size] += b[i];

  /* The tune sits just below the band in every song, every song is equally loud, and peaks get soft edges. */
  const cell = Math.round(0.4 * RATE);
  // Ears hear little of the bass, so the measurement leans towards the treble. Quiet parts do not count.
  const loud = (parts: [Float32Array, Float32Array][], gains: number[]) => {
    const cells: number[] = [];
    for (let i = 0; i + cell < size; i += cell) { let e = 0; for (const c of [0, 1]) { let p = 0; for (let k = i; k < i + cell; k++) { let x = 0; for (let q = 0; q < parts.length; q++) x += parts[q][c][k] * gains[q]; const y = x - 0.92 * p; p = x; e += y * y; } } cells.push(e / cell / 2); }
    cells.sort((a, b) => a - b); const top = cells.slice(cells.length >> 1); return Math.sqrt(top.reduce((a, b) => a + b, 1e-12) / Math.max(1, top.length));
  };
  const clear = Math.max(0.8, Math.min(1.6, (loud([band], [1]) * 0.9) / loud([lead], [1]))), gain = 0.047 / loud([band, lead], [1, clear]);
  const soft = (b: Float32Array, gain: number) => { for (let i = 0; i < b.length; i++) { const x = b[i] * gain, a = Math.abs(x); b[i] = a < 0.6 ? x : Math.sign(x) * (0.6 + 0.35 * Math.tanh((a - 0.6) / 0.35)); } return o.loop ? b.subarray(0, size) : b; };
  return { rate: RATE, band: [soft(band[0], gain), soft(band[1], gain)], lead: [soft(lead[0], gain * clear), soft(lead[1], gain * clear)] };
}
