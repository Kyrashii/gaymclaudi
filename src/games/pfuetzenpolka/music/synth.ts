/**
 * Software instruments. Every note is computed sample by sample, so a whole song can be rendered in a
 * worker before it starts: during play the phone only has to run two buffers, and those never drift.
 */
export const RATE = 32000;
const { sin, exp, PI, min, max, tanh } = Math, TAU = PI * 2;

/* ------------------------------------------------ building blocks */

let seed = 1;
const noise = () => { seed = (Math.imul(seed, 1664525) + 1013904223) | 0; return seed / 2147483648; };

const tables = new Map<string, Float32Array>(), SIZE = 2048;
/** One period from harmonic levels, cut off below half the sample rate so high notes stay clean. */
function table(name: string, level: (n: number) => number, hz: number) {
  const most = max(1, min(48, Math.floor(14000 / hz))), key = `${name}/${most}`;
  let t = tables.get(key);
  if (!t) {
    t = new Float32Array(SIZE + 1);
    for (let n = 1; n <= most; n++) { const a = level(n); if (a) for (let i = 0; i <= SIZE; i++) t[i] += a * sin((TAU * n * i) / SIZE); }
    tables.set(key, t);
  }
  return t;
}
const SAW = (n: number) => 1 / n, SQUARE = (n: number) => (n % 2 ? 1 / n : 0), PULSE = (n: number) => sin(PI * n * 0.27) / n;
const REED = (n: number) => (n % 2 ? 1 : 0.55) / n ** 1.05;

interface Vibrato { depth: number; rate?: number; after?: number; scoop?: number }
/** Adds an oscillator to `out`. `scoop` starts that many semitones low and slides up. */
function osc(out: Float32Array, t: Float32Array, hz: number, gain: number, v?: Vibrato, phase = 0) {
  let p = phase * SIZE;
  const step = (hz * SIZE) / RATE, rate = (TAU * (v?.rate ?? 5.4) * 32) / RATE, after = (v?.after ?? 0.18) * RATE;
  let s = step;
  for (let i = 0; i < out.length; i++) {
    if (v && !(i & 31)) {
      const on = min(1, max(0, (i - after) / 6000));
      s = step * (1 + sin((rate * i) / 32) * v.depth * on) * (v.scoop ? 2 ** ((-v.scoop * exp(-i / (0.022 * RATE))) / 12) : 1);
    }
    const k = p | 0, f = p - k;
    out[i] += gain * (t[k] + (t[k + 1] - t[k]) * f);
    p += s; if (p >= SIZE) p -= SIZE;
  }
}
/** Struck bar or bell: decaying partials as [ratio, level, seconds to fade]. */
function struck(out: Float32Array, hz: number, partials: [number, number, number][]) {
  for (const [r, a, d] of partials) {
    const w = (TAU * hz * r) / RATE;
    if (w > 2.9) continue;
    const k = exp(-4.6 / (d * RATE)), c = 2 * Math.cos(w) * k, kk = k * k;
    let y1 = 0, y2 = -a * sin(w) / k;
    for (let i = 0; i < out.length; i++) { const y = c * y1 - kk * y2; y2 = y1; y1 = y; out[i] += y; }
  }
}
/** Plucked string (Karplus-Strong). `bright` 0..1, `fade` is seconds until silence. */
function pluck(out: Float32Array, hz: number, bright: number, fade: number, gain = 1, pick = 0.2) {
  const mix = 0.5 + bright * 0.42, exact = RATE / hz - (1 - mix), n = Math.floor(exact), fr = exact - n, d = new Float32Array(n + 2), loss = exp(-4.6 / (fade * hz));
  let lp = 0, dc = 0;
  for (let i = 0; i < d.length; i++) { lp += (noise() - lp) * (0.25 + bright * 0.75); d[i] = lp; }
  const cut = Math.max(1, Math.floor(n * pick)), copy = d.slice();
  for (let i = 0; i < d.length; i++) { d[i] = copy[i] - copy[(i + cut) % d.length] * 0.7; dc += d[i]; }
  dc /= d.length;
  for (let i = 0; i < d.length; i++) d[i] -= dc;
  let w = 0, last = 0; const L = d.length;
  for (let i = 0; i < out.length; i++) {
    let a = w - n; if (a < 0) a += L; let b = a - 1; if (b < 0) b += L;
    const x = d[a] + (d[b] - d[a]) * fr, y = (x * mix + last * (1 - mix)) * loss;
    last = x; d[w] = y; out[i] += y * gain; if (++w >= L) w = 0;
  }
}
function hiss(out: Float32Array, gain: number, fade = 0) { const k = fade ? exp(-4.6 / (fade * RATE)) : 1; for (let i = 0, g = gain; i < out.length; i++, g *= k) out[i] += noise() * g; }

/** State variable filter. The cutoff may move; it is updated every 16 samples. */
function filter(b: Float32Array, kind: 'low' | 'high' | 'band', cut: number | ((sec: number) => number), q = 0.7) {
  let a = 0, c = 0, g = 0, h = 0; const r = 1 / q;
  for (let i = 0; i < b.length; i++) {
    if (!(i & 15) && (i === 0 || typeof cut === 'function')) { const f = typeof cut === 'function' ? cut(i / RATE) : cut; g = Math.tan(PI * min(0.45, max(20, f) / RATE)); h = 1 / (1 + g * (g + r)); }
    const x = b[i], hp = (x - (r + g) * a - c) * h, bp = g * hp + a, lp = g * bp + c;
    a = g * hp + bp; c = g * bp + lp;
    b[i] = kind === 'low' ? lp : kind === 'high' ? hp : bp;
  }
  return b;
}
/** Attack, fall to `hold`, release after `dur`. Times in seconds. */
function shape(b: Float32Array, dur: number, attack: number, fall: number, hold: number, release: number) {
  const A = max(1, attack * RATE), D = min(b.length, dur * RATE), k = exp(-1 / (max(0.001, fall) * RATE)), r = exp(-4.6 / (release * RATE));
  let e = 1, out = 1;
  for (let i = 0; i < b.length; i++) {
    if (i > A) e = hold + (e - hold) * k;
    if (i > D) out *= r;
    b[i] *= (i < A ? i / A : e) * out;
  }
  return b;
}
const each = (b: Float32Array, f: (x: number, t: number) => number) => { for (let i = 0; i < b.length; i++) b[i] = f(b[i], i / RATE); return b; };
const cents = (c: number) => 2 ** (c / 1200);

/* ------------------------------------------------ instruments */

type Make = (hz: number, dur: number) => Float32Array;
const buf = (sec: number) => new Float32Array(Math.ceil(sec * RATE));
const formant = (hz: number, peaks: [number, number, number][]) => (n: number) => { const f = n * hz; let a = 0; for (const [at, width, level] of peaks) a += level * exp(-(((f - at) / width) ** 2)); return (a + 0.02) / n ** 0.35; };

function reeds(hz: number, dur: number, name: string, h: (n: number) => number, spread: number, cut: number, high = 0.22) {
  const b = buf(dur + 0.09), t = table(name, h, hz);
  osc(b, t, hz, 0.5); osc(b, t, hz * cents(spread), 0.42, undefined, 0.3); osc(b, t, hz * cents(-spread * 0.8), 0.38, undefined, 0.7);
  if (high) osc(b, table(name, h, hz * 2), hz * 2 * cents(3), high, undefined, 0.1);
  filter(b, 'low', cut);
  each(b, (x, s) => x * (0.94 + 0.06 * sin(s * TAU * 5.2)));
  return shape(b, dur, 0.012, 0.25, 0.82, 0.08);
}
function brass(hz: number, dur: number, o: { low: number; high: number; scoop: number; fall?: number; vib?: number; q?: number }) {
  const b = buf(dur + 0.1), t = table('saw', SAW, hz);
  osc(b, t, hz, 0.7, { depth: o.vib ?? 0.0045, scoop: o.scoop, after: 0.22 }); osc(b, t, hz * cents(4), 0.3, { depth: 0.004, scoop: o.scoop, after: 0.25 }, 0.4);
  filter(b, 'low', (s) => o.low + (o.high - o.low) * min(1, s / 0.025) * (0.6 + 0.4 * exp(-s / 0.16)), o.q ?? 0.9);
  return shape(b, dur, 0.012, o.fall ?? 0.3, 0.75, 0.08);
}

const MAKE = {
  accordion: (hz, d) => reeds(hz, d, 'reed', REED, 9, 3800),
  bandoneon: (hz, d) => reeds(hz, d, 'reed', REED, 3, 2600, 0.3),
  clarinet: (hz, d) => { const b = buf(d + 0.1); osc(b, table('clar', (n) => (n % 2 ? 1 / n ** 1.15 : 0.05 / n), hz), hz, 0.8, { depth: 0.004, after: 0.25, scoop: 0.4 }); hiss(b, 0.012); filter(b, 'low', 3600); return shape(b, d, 0.016, 0.3, 0.85, 0.07); },
  flute: (hz, d) => { const b = buf(d + 0.12), n = buf(d + 0.12); osc(b, table('flute', (k) => [0, 1, 0.34, 0.1, 0.03][k] ?? 0, hz), hz, 0.8, { depth: 0.006, after: 0.2, scoop: 0.3 }); hiss(n, 0.35, 0.25); filter(n, 'band', hz * 2, 3); each(b, (x, s) => x * (1 + 0.1 * sin(s * TAU * 5.4))); for (let i = 0; i < b.length; i++) b[i] += n[i] * 0.3; return shape(b, d, 0.014, 0.3, 0.85, 0.09); },
  whistle: (hz, d) => { const b = buf(d + 0.1); osc(b, table('sine', (k) => (k === 1 ? 1 : k === 2 ? 0.04 : 0), hz), hz, 0.8, { depth: 0.009, after: 0.12, scoop: 1.2 }); hiss(b, 0.015); filter(b, 'low', 6000); return shape(b, d, 0.018, 0.3, 0.85, 0.07); },
  trumpet: (hz, d) => brass(hz, d, { low: 700, high: 5200, scoop: 0.35 }),
  mute: (hz, d) => { const b = brass(hz, d, { low: 900, high: 5000, scoop: 0.6, vib: 0.007 }), c = b.slice(); filter(b, 'band', 1500, 1.8); for (let i = 0; i < b.length; i++) b[i] = b[i] * 1.6 + c[i] * 0.18; return b; },
  trombone: (hz, d) => brass(hz, d, { low: 350, high: 2300, scoop: 1.1, vib: 0.005 }),
  tuba: (hz, d) => { const b = brass(hz, d, { low: 150, high: 900, scoop: 0.5, fall: 0.2, vib: 0 }), s = buf(d + 0.1); osc(s, table('sine', (k) => (k === 1 ? 1 : 0), hz), hz, 0.5); shape(s, d, 0.01, 0.2, 0.7, 0.07); for (let i = 0; i < b.length; i++) b[i] += s[i]; return b; },
  sax: (hz, d) => { const b = buf(d + 0.1); osc(b, table('sax', (n) => [0, 0.8, 1, 0.75, 0.5, 0.42, 0.3, 0.26, 0.2, 0.12, 0.1][n] ?? 0.6 / n, hz), hz, 0.5, { depth: 0.008, after: 0.2, scoop: 0.8 }); hiss(b, 0.05, 0.12); filter(b, 'low', (s) => 1400 + 2200 * exp(-s / 0.2)); each(b, (x) => tanh(x * 1.6)); return shape(b, d, 0.014, 0.35, 0.8, 0.08); },
  violin: (hz, d) => { const b = buf(d + 0.12); osc(b, table('saw', SAW, hz), hz, 0.6, { depth: 0.0065, after: 0.1, rate: 5.8, scoop: 0.25 }); osc(b, table('saw', SAW, hz), hz * cents(5), 0.3, { depth: 0.005, after: 0.14 }, 0.5); hiss(b, 0.05, 0.08); const c = b.slice(); filter(b, 'low', 3300); filter(c, 'band', 2600, 1.6); for (let i = 0; i < b.length; i++) b[i] += c[i] * 0.4; return shape(b, d, 0.02, 0.3, 0.88, 0.1); },
  marimba: (hz, d) => { const l = 1.1 * (260 / hz) ** 0.45, b = buf(max(d, l)); struck(b, hz, [[1, 1, l], [3.98, 0.28, l * 0.25], [9.9, 0.12, 0.05]]); hiss(b, 0.12, 0.012); return b; },
  xylo: (hz, d) => { const l = 0.55 * (520 / hz) ** 0.4, b = buf(max(d * 0.5, l)); struck(b, hz, [[1, 1, l], [3, 0.4, l * 0.4], [6.1, 0.2, 0.06]]); hiss(b, 0.2, 0.01); return b; },
  bells: (hz) => { const b = buf(1.5); struck(b, hz, [[1, 1, 1.4], [2.76, 0.4, 0.6], [5.4, 0.22, 0.25], [8.9, 0.1, 0.08]]); return b; },
  box: (hz) => { const b = buf(1); struck(b, hz, [[1, 1, 0.95], [2.01, 0.18, 0.6], [4.1, 0.26, 0.22], [7.2, 0.14, 0.05]]); return b; },
  vibes: (hz, d) => { const b = buf(max(1.4, d + 0.3)); struck(b, hz, [[1, 1, 1.9], [4, 0.2, 0.5], [10, 0.05, 0.05]]); return shape(each(b, (x, s) => x * (0.82 + 0.18 * sin(s * TAU * 5))), max(d, 0.5), 0.002, 9, 1, 0.5); },
  steel: (hz) => { const b = buf(0.95); struck(b, hz, [[1, 1, 0.9], [2.003, 0.62, 0.6], [2.99, 0.3, 0.32], [4.02, 0.16, 0.18], [1.006, 0.4, 0.7]]); return each(b, (x) => tanh(x * 1.1)); },
  guitar: (hz, d) => { const b = buf(d + 0.12); pluck(b, hz, 0.45, 1.8, 1, 0.22); return shape(b, d, 0.001, 9, 1, 0.1); },
  uke: (hz, d) => { const b = buf(d + 0.1); pluck(b, hz, 0.6, 0.75, 1, 0.14); return shape(b, d, 0.001, 9, 1, 0.08); },
  pizz: (hz) => { const b = buf(0.45); pluck(b, hz, 0.3, 0.34, 1, 0.3); return b; },
  surf: (hz, d) => { const b = buf(d + 0.14); pluck(b, hz, 0.9, 1.6, 1.2, 0.1); each(b, (x, s) => tanh(x * 2.2) * (0.78 + 0.22 * sin(s * TAU * 7.5))); filter(b, 'high', 180); return shape(b, d, 0.001, 9, 1, 0.12); },
  upright: (hz, d) => { const b = buf(d + 0.1); pluck(b, hz, 0.28, 1.3, 1.1, 0.35); osc(b, table('sine', (k) => (k === 1 ? 1 : 0), hz), hz, 0.35, { depth: 0, scoop: 0.6 }); filter(b, 'low', 1500); return shape(b, d, 0.002, 0.45, 0.35, 0.07); },
  finger: (hz, d) => { const b = buf(d + 0.06); osc(b, table('saw', SAW, hz), hz, 0.5, { depth: 0, scoop: 0.3 }); osc(b, table('sine', (k) => (k === 1 ? 1 : 0), hz), hz, 0.6); filter(b, 'low', (s) => 260 + 1100 * exp(-s / 0.07), 1.2); return shape(b, d, 0.003, 0.4, 0.6, 0.05); },
  moog: (hz, d) => { const b = buf(d + 0.06); osc(b, table('saw', SAW, hz), hz, 0.5); osc(b, table('sq', SQUARE, hz), hz * cents(6), 0.4, undefined, 0.3); osc(b, table('sine', (k) => (k === 1 ? 1 : 0), hz / 2), hz / 2, 0.35); filter(b, 'low', (s) => 180 + 1900 * exp(-s / 0.09), 2.2); return shape(b, d, 0.003, 0.3, 0.7, 0.04); },
  rhodes: (hz, d) => {
    const b = buf(d + 0.25), w = (TAU * hz) / RATE, f = 1.5 * (260 / hz) ** 0.3;
    for (let i = 0; i < b.length; i++) { const s = i / RATE; b[i] = sin(w * i + 1.1 * exp(-s / 0.35) * sin(w * i) + 0.16 * exp(-s / 0.04) * sin(w * 14 * i)) * exp((-4.6 * s) / (f * 2.4)) * (0.9 + 0.1 * sin(s * TAU * 4.6)); }
    return shape(b, d, 0.002, 9, 1, 0.2);
  },
  piano: (hz, d) => { const b = buf(d + 0.18), l = 2.2 * (260 / hz) ** 0.4; struck(b, hz, [1, 2, 3, 4, 5, 6, 7].map((n) => [n * (1 + 0.0004 * n * n), [0, 1, 0.55, 0.34, 0.2, 0.12, 0.08, 0.05][n], l / n ** 0.75])); struck(b, hz * cents(6), [[1, 0.5, l], [2, 0.3, l * 0.6], [3, 0.16, l * 0.4]]); hiss(b, 0.1, 0.01); return shape(b, d, 0.001, 9, 1, 0.14); },
  organ: (hz, d) => { const b = buf(d + 0.06); osc(b, table('organ', (n) => ({ 1: 0.7, 2: 1, 3: 0.75, 4: 0.6, 6: 0.32, 8: 0.35 })[n] ?? 0, hz / 2), hz / 2, 0.4, { depth: 0.004, rate: 6.6, after: 0 }); hiss(b, 0.25, 0.006); each(b, (x, s) => tanh(x * 1.3) * (0.86 + 0.14 * sin(s * TAU * 6.6))); return shape(b, d, 0.004, 1, 1, 0.05); },
  lead: (hz, d) => { const b = buf(d + 0.12), t = table('saw', SAW, hz); [-13, -5, 0, 6, 12].forEach((c, i) => osc(b, t, hz * cents(c), 0.24, undefined, i * 0.21)); filter(b, 'low', (s) => 2200 + 2600 * exp(-s / 0.18), 0.9); return shape(b, d, 0.005, 0.4, 0.75, 0.1); },
  chip: (hz, d) => { const b = buf(d + 0.05); osc(b, table('pulse', PULSE, hz), hz, 0.6, { depth: 0.006, after: 0.14, rate: 6 }); filter(b, 'low', 6500); return shape(b, d, 0.003, 0.2, 0.65, 0.05); },
  pluck: (hz, d) => { const b = buf(max(0.35, d) + 0.1), t = table('saw', SAW, hz); osc(b, t, hz, 0.4); osc(b, t, hz * cents(9), 0.4, undefined, 0.4); filter(b, 'low', (s) => 400 + 3600 * exp(-s / 0.07), 1.1); return shape(b, d, 0.002, 0.16, 0.12, 0.09); },
  pad: (hz, d) => { const b = buf(d + 0.5), t = table('saw', SAW, hz); [-9, 0, 8].forEach((c, i) => osc(b, t, hz * cents(c), 0.3, undefined, i * 0.33)); filter(b, 'low', 1100, 0.6); return shape(b, d, 0.18, 1, 1, 0.5); },
  strings: (hz, d) => { const b = buf(d + 0.35), t = table('saw', SAW, hz); [-8, -2, 7].forEach((c, i) => osc(b, t, hz * cents(c), 0.3, { depth: 0.004, rate: 5 + i * 0.4, after: 0.1 }, i * 0.29)); filter(b, 'low', 2400, 0.6); return shape(b, d, 0.06, 1, 0.95, 0.32); },
  choir: (hz, d) => { const b = buf(d + 0.3), h = formant(hz, [[620, 170, 1], [1050, 160, 0.6], [2700, 350, 0.22]]), t = table(`choir${Math.round(hz)}`, h, hz); [-10, 0, 9].forEach((c, i) => osc(b, t, hz * cents(c), 0.3, { depth: 0.006, rate: 4.8 + i * 0.5, after: 0.05 }, i * 0.31)); return shape(b, d, 0.045, 1, 0.95, 0.28); },
} satisfies Record<string, Make>;
export type Instrument = keyof typeof MAKE;

/* ------------------------------------------------ drums */

const sweep = (sec: number, from: number, to: number, bend: number, fade: number, click = 0.2) => { const b = buf(sec); let p = 0; for (let i = 0; i < b.length; i++) { const s = i / RATE; p += (to + (from - to) * exp(-s / bend)) / RATE; b[i] = sin(TAU * p) * exp(-s / fade); } if (click) { const c = buf(0.02); hiss(c, click, 0.01); for (let i = 0; i < c.length; i++) b[i] += c[i]; } return b; };
const puff = (sec: number, kind: 'high' | 'band', cut: number, fade: number, q = 0.8) => { const b = buf(sec); hiss(b, 1, fade); return filter(b, kind, cut, q); };
const add = (a: Float32Array, b: Float32Array, g: number, at = 0) => { const o = Math.round(at * RATE); for (let i = 0; i < b.length && i + o < a.length; i++) a[i + o] += b[i] * g; return a; };
const DRUM = {
  kick: () => sweep(0.32, 150, 48, 0.028, 0.1, 0.25),
  thump: () => sweep(0.35, 190, 52, 0.02, 0.13, 0.5),
  snare: () => add(add(buf(0.24), puff(0.24, 'band', 2600, 0.2, 0.6), 1), sweep(0.14, 260, 180, 0.02, 0.05, 0), 0.6),
  brush: () => { const b = buf(0.2); hiss(b, 1, 0.22); filter(b, 'band', 3400, 0.5); return each(b, (x, s) => x * min(1, s / 0.012)); },
  rim: () => { const b = buf(0.08); struck(b, 1750, [[1, 1, 0.045], [1.52, 0.6, 0.03]]); hiss(b, 0.3, 0.006); return b; },
  clap: () => { const b = buf(0.22); for (const [t, g] of [[0, 0.7], [0.011, 0.8], [0.022, 1]]) add(b, puff(0.19, 'band', 1500, t < 0.02 ? 0.02 : 0.17, 1.1), g, t); return b; },
  hat: () => puff(0.07, 'high', 7600, 0.055),
  open: () => puff(0.32, 'high', 7000, 0.34),
  shaker: () => { const b = buf(0.1); hiss(b, 1, 0.12); filter(b, 'band', 6200, 1); return each(b, (x, s) => x * min(1, s / 0.014)); },
  tamb: () => { const b = puff(0.2, 'high', 8000, 0.17); struck(b, 5200, [[1, 0.18, 0.15], [1.37, 0.14, 0.12]]); return b; },
  tom: () => sweep(0.36, 210, 112, 0.05, 0.14, 0.2),
  floor: () => sweep(0.45, 140, 72, 0.06, 0.18, 0.2),
  conga: () => sweep(0.24, 330, 250, 0.02, 0.09, 0.25),
  tumba: () => sweep(0.3, 220, 168, 0.02, 0.11, 0.25),
  block: () => { const b = buf(0.12); struck(b, 960, [[1, 1, 0.07], [2.4, 0.4, 0.03]]); return b; },
  bell: () => { const b = buf(0.3); struck(b, 587, [[1, 1, 0.22], [1.48, 0.8, 0.2], [2.9, 0.25, 0.08]]); return each(b, (x) => tanh(x * 1.6)); },
  ting: () => { const b = buf(1.1); struck(b, 4100, [[1, 0.8, 0.9], [1.51, 0.4, 0.5]]); return b; },
  snap: () => add(puff(0.12, 'band', 2300, 0.07, 2.4), puff(0.05, 'band', 1200, 0.02, 2), 0.7),
  stick: () => { const b = buf(0.09); struck(b, 2350, [[1, 1, 0.05], [1.31, 0.5, 0.04]]); return b; },
  drip: () => { const b = buf(0.16); let p = 0; for (let i = 0; i < b.length; i++) { const s = i / RATE; p += (620 + 900 * (s / 0.1) ** 1.6) / RATE; b[i] = sin(TAU * p) * exp(-s / 0.035) * min(1, s / 0.002); } return b; },
  crash: () => { const b = puff(1.5, 'high', 4200, 1.5, 0.6); struck(b, 3170, [[1, 0.05, 0.9], [1.34, 0.05, 0.8], [1.71, 0.04, 0.6]]); return b; },
  thunder: () => { const b = buf(2.6); hiss(b, 1, 2.8); filter(b, 'low', (s) => 60 + 380 * exp(-s / 0.35), 0.8); return each(b, (x, s) => x * (0.6 + 0.4 * sin(s * 23) * sin(s * 9.1)) * min(1, s / 0.01)); },
} satisfies Record<string, () => Float32Array>;
export type Drum = keyof typeof DRUM;

/** Evens out how loud the instruments are, so mix levels in the songs mean the same for all of them. */
function level(b: Float32Array, target: number) {
  const n = Math.round(0.04 * RATE); let best = 1e-9;
  for (let i = 0; i < b.length; i += n) { let s = 0; const e = min(b.length, i + n); for (let j = i; j < e; j++) s += b[j] * b[j]; best = max(best, s / n); }
  const g = target / Math.sqrt(best);
  // No click at the very end.
  const tail = min(b.length, 160);
  for (let i = 0; i < b.length; i++) b[i] *= g * (i > b.length - tail ? (b.length - i) / tail : 1);
  return b;
}

/** Renders each sound once and keeps it; a song repeats its notes a lot. */
export class Sounds {
  private kept = new Map<string, Float32Array>();
  note(name: Instrument, midi: number, dur: number) {
    const d = Math.round(max(0.05, dur) * 50) / 50, key = `${name}/${midi}/${d}`;
    let b = this.kept.get(key);
    if (!b) { seed = midi * 7919 + 1; this.kept.set(key, (b = level(MAKE[name](440 * 2 ** ((midi - 69) / 12), d), 0.2))); }
    return b;
  }
  drum(name: Drum) {
    let b = this.kept.get(name);
    if (!b) { seed = 77; this.kept.set(name, (b = level(DRUM[name](), 0.2))); }
    return b;
  }
}
export const INSTRUMENTS = Object.keys(MAKE) as Instrument[], DRUMS = Object.keys(DRUM) as Drum[];
