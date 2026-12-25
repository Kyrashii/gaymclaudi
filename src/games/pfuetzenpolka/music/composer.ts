import { chord, type Band, type SongSpec } from './arrange';
import { GROOVES, type GrooveId } from './grooves';

/** Writes a new song from a number. The same number always gives the same song. */

type Style = { groove: GrooveId; bpm: [number, number]; grid: number; minor?: boolean; bands: Band[] };
const STYLES: Style[] = [
  { groove: 'polka', bpm: [104, 122], grid: 2, bands: [{ lead: 'accordion', second: 'clarinet', bass: 'tuba', comp: 'uke', arp: 'xylo' }, { lead: 'trumpet', second: 'accordion', bass: 'tuba', comp: 'accordion' }] },
  { groove: 'walk', bpm: [88, 108], grid: 2, bands: [{ lead: 'marimba', second: 'flute', bass: 'pizz', comp: 'uke', arp: 'box' }, { lead: 'whistle', second: 'clarinet', bass: 'upright', comp: 'guitar', arp: 'box' }] },
  { groove: 'swing', bpm: [112, 138], grid: 2, bands: [{ lead: 'mute', second: 'clarinet', bass: 'upright', comp: 'piano' }, { lead: 'vibes', second: 'sax', bass: 'upright', comp: 'guitar' }] },
  { groove: 'bossa', bpm: [110, 128], grid: 2, minor: true, bands: [{ lead: 'flute', second: 'vibes', bass: 'upright', comp: 'guitar', pad: 'strings' }, { lead: 'sax', second: 'flute', bass: 'upright', comp: 'rhodes' }] },
  { groove: 'ska', bpm: [138, 154], grid: 2, minor: true, bands: [{ lead: 'trumpet', second: 'sax', bass: 'finger', comp: 'organ' }] },
  { groove: 'walzer', bpm: [140, 168], grid: 2, minor: true, bands: [{ lead: 'clarinet', second: 'violin', bass: 'tuba', comp: 'accordion', arp: 'bells' }, { lead: 'violin', second: 'flute', bass: 'pizz', comp: 'guitar', arp: 'box' }] },
  { groove: 'calypso', bpm: [100, 116], grid: 2, bands: [{ lead: 'steel', second: 'trumpet', bass: 'finger', comp: 'uke' }] },
  { groove: 'reggae', bpm: [72, 86], grid: 4, bands: [{ lead: 'whistle', second: 'trombone', bass: 'finger', comp: 'organ' }] },
  { groove: 'neon', bpm: [116, 130], grid: 2, minor: true, bands: [{ lead: 'lead', second: 'chip', bass: 'moog', comp: 'pad', arp: 'pluck' }, { lead: 'chip', second: 'lead', bass: 'moog', comp: 'pad', arp: 'box' }] },
  { groove: 'lofi', bpm: [74, 88], grid: 4, minor: true, bands: [{ lead: 'rhodes', second: 'vibes', bass: 'finger', comp: 'guitar', pad: 'pad', arp: 'box' }] },
  { groove: 'parade', bpm: [112, 126], grid: 2, bands: [{ lead: 'trumpet', second: 'accordion', bass: 'tuba', comp: 'uke', arp: 'bells' }] },
  { groove: 'surf', bpm: [146, 164], grid: 2, minor: true, bands: [{ lead: 'surf', second: 'trumpet', bass: 'finger', comp: 'piano' }] },
];
const MAJOR = ['C Am F G', 'C F C G', 'C G Am F', 'C Em F G', 'C Am Dm G', 'F G C Am'], MAJOR_B = ['F C G Am', 'Am Em F C', 'F G Am C', 'Dm G C Am'], MINOR = ['Am F C G', 'Am G F E7', 'Am Dm G C', 'Am Em F G', 'Am F G Am'], MINOR_B = ['F G Am Am', 'Dm Am E7 Am', 'F C G Am', 'C G F E7'];
/** Rhythms of one bar as note lengths in grid steps; a minus is a rest. */
const RHYTHM: Record<string, number[][]> = {
  '4/2': [[2, 2, 2, 2], [3, 1, 2, 2], [2, 1, 1, 2, 2], [1, 1, 2, 1, 1, 2], [3, 1, 4], [2, 1, 1, 4], [1, 2, 1, 2, 2], [3, 3, 2]],
  '3/2': [[2, 2, 2], [3, 1, 2], [2, 1, 1, 2], [4, 2], [1, 1, 2, 2]],
  '4/4': [[3, 1, 4, 3, 1, 4], [2, 2, 4, 2, 2, 4], [3, 3, 2, 4, 4], [2, 1, 1, 4, 2, 2, 4], [4, 2, 2, 6, 2], [3, 1, 2, 2, 4, 4]],
};
const CLOSE: Record<string, number[]> = { '4/2': [4, -4], '3/2': [4, -2], '4/4': [8, -8] };
const HEAD = ['Tropfen', 'Pfützen', 'Nebel', 'Gummi', 'Schnecken', 'Regen', 'Tümpel', 'Wolken', 'Schilf', 'Kiesel', 'Muschel', 'Moos', 'Laub', 'Kessel', 'Otter', 'Unken'], TAIL: Partial<Record<GrooveId, string>> = { polka: 'polka', walk: 'bummel', swing: 'swing', bossa: 'bossa', ska: 'ska', walzer: 'walzer', calypso: 'calypso', reggae: 'reggae', neon: 'disco', lofi: 'träumerei', parade: 'marsch', surf: 'brandung' };
const NAMES = 'c d e f g a b'.split(' '), PC = [0, 2, 4, 5, 7, 9, 11];

/** What the workshop offers, in the order of STYLES. */
export const STYLE_NAMES = ['Polka', 'Bummel', 'Swing', 'Bossa', 'Ska', 'Walzer', 'Calypso', 'Reggae', 'Disco', 'Träumerei', 'Marsch', 'Surf'];
export interface Wish { style?: number; /** 0 slow, 1 normal, 2 fast. */ pace?: number; /** Half a minute instead of two. */ short?: boolean }
export function compose(seed: number, wish: Wish = {}): SongSpec {
  let s = (seed * 2654435761) >>> 0 || 1;
  const rnd = () => { s = (s + 0x6d2b79f5) >>> 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  const pick = <T>(a: readonly T[]) => a[Math.floor(rnd() * a.length)];
  const any = pick(STYLES), st = wish.style === undefined ? any : STYLES[wish.style], beats = GROOVES[st.groove].beats, kind = `${beats}/${st.grid}`;
  // Pitches are steps of the white keys counted from C5, so a tune never leaves its scale by accident.
  const midi = (d: number) => PC[((d % 7) + 7) % 7] + 12 * Math.floor(d / 7), spell = (d: number, len: number, sharp: boolean) => `${NAMES[((d % 7) + 7) % 7]}${sharp ? '#' : ''}${d >= 0 ? "'".repeat(Math.floor(d / 7)) : ','.repeat(-Math.floor(d / 7))}${len}`;
  const line = (chords: string[], rhythms: number[][], start: number, arch: number[]) => {
    let at = start; const shape: number[][] = [];
    const bars = chords.map((name, b) => {
      const c = chord(name), tones = c.tones.map((t) => (t + c.root) % 12), fits = (d: number) => tones.includes(((midi(d) % 12) + 12) % 12) || (name === 'E7' && ((d % 7) + 7) % 7 === 4);
      let step = 0; const mine: number[] = [];
      const out = rhythms[b].map((len, k) => {
        if (len < 0) { step += -len; return `.${-len}`; }
        const strong = step % st.grid === 0, goal = arch[b] + (shape[b % 2]?.[k] !== undefined && b >= 2 && b < 4 ? shape[b % 2][k] : Math.round((rnd() - 0.5) * 5));
        let best = at, cost = Infinity;
        for (let d = -3; d <= 11; d++) { const leap = Math.abs(d - at), v = Math.abs(d - goal) * 0.6 + (leap === 0 ? 1.1 : leap === 1 ? 0 : leap === 2 ? 0.4 : leap * 0.55) + (fits(d) ? 0 : strong || len >= st.grid * 2 ? 9 : 1.2) + rnd() * 0.9; if (v < cost) { cost = v; best = d; } }
        at = best; mine.push(best - arch[b]); step += len;
        return spell(best, len, name === 'E7' && ((best % 7) + 7) % 7 === 4);
      });
      shape.push(mine); return out.join(' ');
    });
    return bars;
  };
  const section = (cs: string, home: string, low: number, high: number) => {
    const four = cs.split(' '), chords = [...four, ...four.slice(0, 2), ...(home === 'Am' ? ['E7', 'Am'] : ['G', 'C'])], pool = RHYTHM[kind], r1 = pick(pool), r2 = pick(pool), r3 = pick(pool);
    const rhythms = [r1, r2, r1, CLOSE[kind], r1, r2, r3, CLOSE[kind]], arch = [low, low + 1, high, high - 2, low + 1, high, high, low];
    return { chords: chords.join(' '), lead: line(chords, rhythms, low, arch).join(' | ') };
  };
  const minor = st.minor ?? false, home = minor ? 'Am' : 'C', A = section(pick(minor ? MINOR : MAJOR), home, 2, 6), B = section(pick(minor ? MINOR_B : MAJOR_B), home, 5, 9), first = A.chords.split(' ').slice(0, 2), rest = `.${beats * st.grid}`;
  const bpm = Math.round((st.bpm[0] + rnd() * (st.bpm[1] - st.bpm[0])) * [0.88, 1, 1.14][wish.pace ?? 1]), long = (beats * 60 * 42) / bpm > 105;
  return { id: `los-${seed}${wish.style === undefined ? '' : `-${wish.style}`}`, title: `${pick(HEAD)}${TAIL[st.groove]}`, bpm, key: Math.floor(rnd() * 8) - 2, groove: st.groove, grid: st.grid, band: pick(st.bands), sections: { I: { chords: first.join(' '), lead: `${rest} | ${rest}` }, A, B }, form: wish.short ? ((beats * 60 * 42) / bpm > 72 ? 'I1 A2 B3' : 'I1 A2 B2 A3') : long ? 'I1 A2 B2* A3' : 'I1 A1 A2 B2* A2* B3 A3' };
}
/** The song everybody gets on a given day. */
export const daySeed = (d: Date) => d.getFullYear() * 10000 + (d.getMonth() + 1) * 100 + d.getDate();
