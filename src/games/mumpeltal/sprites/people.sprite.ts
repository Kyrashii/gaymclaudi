import { S, THREE, sheet, type SheetDef } from '@sprites';
import { Mo, sin, cos, PI, abs, hypot, type V } from './mo';

interface Person {
  id: string;
  skin?: string; hair: string; top: string; legs?: string; shoes?: string; eyes?: string;
  style: 'short' | 'bob' | 'tails' | 'bun' | 'curly' | 'long' | 'bald' | 'spiky';
  hat?: 'cap' | 'beanie' | 'straw' | 'captain' | 'muffs' | 'wizard' | 'nightcap' | 'headband' | 'flowers';
  hatColor?: string;
  dress?: boolean; size?: number; beard?: boolean; glasses?: boolean; scarf?: string; apron?: string; slippers?: boolean; bag?: string; coat?: string;
  /** Has a picture for dialogues. */
  look?: 'happy' | 'calm' | 'stern' | 'tired';
}

/** Small people with large heads. The same model gives the walking figure and the picture in dialogues. */
const person = (p: Person): SheetDef[] => [false, true].map((big) => sheet({
  ...(big ? { name: `p-${p.id}`, scale: 30, canvas: [64, 60] as [number, number], pitch: 8, centerY: 1.32, dirs: [0], clips: { idle: { frames: 1, fps: 1 } }, standalone: false }
    : { name: p.id, scale: 11.4 * (p.size ?? 1), canvas: 64, pitch: 25, centerY: 1, dirs: [0, 45, 90, 135, 180], clips: { idle: { frames: 2, fps: 2 }, walk: { frames: 6, fps: 10 } }, contrast: 0.92 }),
  build(k) {
    const o = new Mo(k, false), skin = o.m(p.skin ?? '#ffd9b8'), hair = o.m(p.hair), top = o.m(p.top), legs = o.m(p.legs ?? '#5a5f94'), shoes = o.m(p.shoes ?? '#6b4550'), dark = o.m('#2b1d33', { flat: true, soft: true, weight: big ? 3 : 4 }), shine = o.m('#ffffff', { flat: true, soft: true, weight: 8 });
    const cell = big ? 0.05 : 0.07, sd = (f: Parameters<Mo['sdf']>[0], paint: Parameters<Mo['sdf']>[1], at: V = [0, 0, 0]) => o.sdf(f, paint, at, cell);
    const body = k.group([0, 0.62, 0]), coat = p.coat ? o.m(p.coat) : top, trunk = p.dress ? S.melt(0.15, S.limb([0, 0.2, 0], [0, -0.22, 0], 0.27, 0.4), S.ball(0, 0.22, 0, 0.26)) : S.melt(0.15, S.egg(0, 0.05, 0, 0.33, 0.34, 0.27), S.ball(0, 0.22, 0, 0.26));
    body.add(sd(trunk, (x, y, z) => (p.apron && z > 0.1 && abs(x) < 0.22 && y < 0.2 ? o.m(p.apron) : p.coat && !(z > 0.12 && abs(x) < 0.12) ? coat : !p.dress && y < -0.16 ? legs : top)));
    if (p.scarf) { const s = k.torus(0.25, 0.1, o.m(p.scarf, { weight: 1.5 }), [0, 0.34, 0.02]); s.rotation.x = PI / 2; body.add(s, sd(S.limb([0.12, 0.3, 0.22], [0.18, 0.02, 0.32], 0.09, 0.09), o.m(p.scarf, { weight: 1.5 }))); }
    if (p.bag) body.add(sd(S.box(0, 0.08, -0.34, 0.26, 0.26, 0.14, 0.1), o.m(p.bag)), sd(S.box(0, 0.0, -0.48, 0.15, 0.12, 0.06, 0.04), o.m('#fff0d8')));
    const head = k.group([0, 1.32, 0.02]), skull = S.egg(0, 0, 0, 0.55, 0.49, 0.5); head.add(sd(skull, skin));
    for (const s of [-1, 1]) {
      const e = o.stick(skull, [0, 0, 0], [(big ? 0.38 : 0.46) * s, -0.06, 1]); const r = big ? 0.085 : 0.1;
      e.add(k.ball(r, dark, [0, 0, 0], [0.85, 1.35, 0.35])); if (big) e.add(k.ball(r * 0.65, o.m(p.eyes ?? '#7a5a4a', { flat: true, soft: true, weight: 3 }), [0, -r * 0.5, 0.02], [0.9, 0.8, 0.3]), k.ball(r * 0.36, shine, [-0.02, r * 0.55, 0.035]));
      if (p.look === 'stern' || p.look === 'tired') { const b = k.box(0.22, 0.05, 0.05, big ? hair : dark, [0, 0.16, 0.02]); b.rotation.z = s * (p.look === 'stern' ? 0.32 : -0.2); if (big) e.add(b); }
      if (big && p.look === 'tired') e.add(k.ball(0.09, o.m('#b59ab8', { soft: true }), [0, -0.14, -0.01], [1, 0.35, 0.2]));
      if (p.glasses && big) { const g = k.torus(0.145, 0.022, o.m('#6b4a3a', { weight: 3 }), [0, 0, 0.05]); e.add(g); }
      head.add(e); const c = o.stick(skull, [0, 0, 0], [0.62 * s, -0.3, 1]); c.add(k.ball(0.085, o.m('#ff9d94', { soft: true, weight: 1.5 }), [0, 0, 0], [1.2, 0.7, 0.2])); head.add(c);
      head.add(k.ball(0.1, skin, [0.54 * s, -0.05, -0.02], [0.6, 1, 0.8]));
    }
    if (big) { const m = o.stick(skull, [0, 0, 0], [0, -0.38, 1]), a = k.geo(new THREE.TorusGeometry(0.075, 0.018, 6, 12, PI), dark, [0, 0.03, 0]); a.rotation.z = p.look === 'stern' || p.look === 'tired' ? 0 : PI; if (p.look === 'stern' || p.look === 'tired') a.position.y = -0.04; m.add(a); head.add(m, k.ball(0.04, o.m('#f2b592', { soft: true }), [0, -0.08, 0.5])); }
    /* hair */
    const cap = S.cut(S.egg(0, 0.07, -0.04, 0.61, 0.54, 0.57), S.melt(0.1, S.egg(0, -0.2, 0.44, 0.52, 0.45, 0.5), S.box(0, -0.55, 0.2, 1, 0.3, 0.6, 0.05)));
    if (p.style !== 'bald') {
      head.add(sd(cap, hair)); const covered = p.hat && !['headband', 'flowers', 'muffs', 'straw'].includes(p.hat), fringe = S.melt(0.05, S.limb([-0.3, 0.38, 0.36], [-0.42, 0.14, 0.4], 0.14, 0.05), S.limb([-0.05, 0.42, 0.42], [-0.14, 0.2, 0.52], 0.14, 0.05), S.limb([0.2, 0.4, 0.4], [0.32, 0.18, 0.44], 0.15, 0.05)); if (!covered) head.add(sd(fringe, hair));
      if (p.style === 'bob') head.add(sd(S.mirror(S.limb([0.5, 0.1, 0], [0.5, -0.3, 0.05], 0.16, 0.14)), hair), sd(S.egg(0, -0.12, -0.35, 0.5, 0.36, 0.24), hair));
      if (p.style === 'long') head.add(sd(S.melt(0.1, S.limb([0, 0, -0.38], [0, -0.75, -0.36], 0.4, 0.26), S.mirror(S.limb([0.5, 0.1, 0], [0.42, -0.55, 0.02], 0.14, 0.08))), hair));
      if (p.style === 'tails') for (const s of [-1, 1]) { const t = k.group([0.52 * s, 0.14, -0.1], sd(S.melt(0.08, S.ball(0.08 * s, 0, 0, 0.13), S.limb([0.14 * s, -0.08, 0], [0.26 * s, -0.5, 0], 0.16, 0.05)), hair), k.ball(0.09, o.m(p.hatColor ?? '#e0556d'), [0.02 * s, 0.02, 0])); head.add(t); o.sway(t, [0.12, 0, 0.12 * s], s, 2); }
      if (p.style === 'bun') head.add(k.ball(0.24, hair, [0, 0.6, -0.16]), k.ball(0.1, o.m(p.hatColor ?? '#e0556d'), [0.16, 0.56, 0.02]));
      if (p.style === 'curly') head.add(sd(S.melt(0.05, ...Array.from({ length: 16 }, (_, i) => S.ball(cos(i * 2.4) * 0.46, 0.16 + (i % 4) * 0.13, sin(i * 2.4) * 0.42 - 0.12, 0.2))), hair));
      if (p.style === 'spiky') head.add(sd(S.melt(0.04, ...[[-0.3, 0.4], [0, 0.5], [0.3, 0.4], [-0.15, 0.46], [0.18, 0.48]].map(([x, y], i) => S.limb([x, y - 0.1, -0.05 * i], [x * 1.4, y + 0.26, -0.12 * i + 0.1], 0.17, 0.02))), hair));
    }
    if (p.beard) head.add(sd(S.melt(0.08, S.egg(0, -0.34, 0.26, 0.36, 0.26, 0.24), S.mirror(S.ball(0.4, -0.16, 0.18, 0.14)), S.mirror(S.limb([0.02, -0.17, 0.52], [0.2, -0.2, 0.46], 0.06, 0.03))), hair));
    /* hats */
    const hc = o.m(p.hatColor ?? '#e0556d');
    if (p.hat === 'cap') head.add(sd(S.cut(S.egg(0, 0.14, -0.02, 0.64, 0.56, 0.61), S.box(0, -0.5, 0, 1, 0.68, 1, 0.03)), (x, _y, z) => (z > 0.3 && abs(x) < 0.24 ? o.m('#fff3df') : hc)), sd(S.egg(0, 0.23, 0.58, 0.36, 0.06, 0.28), hc));
    if (p.hat === 'beanie') head.add(sd(S.cut(S.egg(0, 0.12, -0.03, 0.65, 0.66, 0.63), S.box(0, -0.5, 0, 1, 0.66, 1, 0.03)), (_x, y) => (y < 0.32 ? o.m('#fff3df') : hc)), k.ball(0.16, o.m('#fff3df'), [0, 0.82, -0.03]));
    if (p.hat === 'straw') head.add(k.lathe([[0.02, 0.62], [0.36, 0.58], [0.5, 0.26], [0.92, 0.2], [0.94, 0.15], [0.5, 0.18]], (_x, y) => (y > 0.27 && y < 0.4 ? o.m(p.scarf ?? '#e0556d') : o.m('#f0d083')), [0, 0, 0]));
    if (p.hat === 'captain') head.add(k.lathe([[0.02, 0.62], [0.62, 0.6], [0.7, 0.48], [0.56, 0.3], [0.56, 0.18]], (_x, y) => (y < 0.34 ? o.m('#2f3f73') : o.m('#ffffff')), [0, 0, 0]), sd(S.egg(0, 0.18, 0.5, 0.4, 0.05, 0.24), o.m('#22294f')), k.ball(0.09, o.m('#ffcf4a', { weight: 3 }), [0, 0.3, 0.58]));
    if (p.hat === 'muffs') { for (const s of [-1, 1]) head.add(k.ball(0.2, hc, [0.58 * s, -0.02, 0], [0.6, 1.1, 1.1])); const t = k.geo(new THREE.TorusGeometry(0.62, 0.05, 8, 24, PI), o.m('#4b4568'), [0, 0, 0]); head.add(t); }
    if (p.hat === 'wizard') { head.add(k.lathe([[0.9, 0.2], [0.88, 0.25], [0.54, 0.3], [0.34, 0.72], [0.1, 1.2], [0.01, 1.3]], (x, y, z) => (sin(x * 14) * sin(y * 13) * sin(z * 14 + 1) > 0.5 ? o.m('#ffe27a', { weight: 2.5, glow: 0.4 }) : hc), [0, 0, 0])); }
    if (p.hat === 'nightcap') { head.add(sd(S.cut(S.egg(0, 0.12, -0.03, 0.65, 0.6, 0.63), S.box(0, -0.5, 0, 1, 0.66, 1, 0.03)), (_x, y) => (y < 0.3 ? o.m('#fff3df') : hc)), sd(S.melt(0.1, S.limb([0, 0.55, 0], [0.42, 0.72, -0.08], 0.32, 0.17), S.limb([0.42, 0.72, -0.08], [0.72, 0.28, 0], 0.17, 0.07)), hc), k.ball(0.14, o.m('#fff3df'), [0.74, 0.18, 0])); }
    if (p.hat === 'headband') { const b = k.torus(0.575, 0.06, hc, [0, 0.2, -0.03]); b.rotation.x = PI / 2 + 0.12; head.add(b); }
    if (p.hat === 'flowers') for (let i = 0; i < 9; i++) { const a = (i / 9) * PI * 2; head.add(k.ball(0.12, o.m(['#ff9dbd', '#fff4b8', '#c9bfff'][i % 3], { weight: 1.6 }), [cos(a) * 0.52, 0.36, sin(a) * 0.48]), k.ball(0.07, o.m('#6fb55c'), [cos(a + 0.35) * 0.56, 0.32, sin(a + 0.35) * 0.52])); }
    /* limbs */
    const feet = [-1, 1].map((s) => k.group([0.15 * s, 0.13, 0], k.ball(0.145, p.slippers ? o.m('#f3a5bd') : shoes, [0, 0, 0.05], [0.95, 0.85, 1.3]), ...(p.dress ? [] : [sd(S.limb([0, 0.05, 0], [0, 0.24, 0], 0.115), legs)]), ...(p.slippers ? [k.ball(0.075, o.m('#ffffff'), [0, 0.09, 0.16])] : [])));
    const arms = [-1, 1].map((s) => k.group([0.29 * s, 0.82, 0], sd(S.limb([0, 0, 0], [0.12 * s, -0.26, 0.04], 0.11, 0.1), coat), k.ball(0.1, skin, [0.14 * s, -0.33, 0.06])));
    const root = k.group([0, 0, 0], body, head, ...feet, ...arms); o.add(root);
    return { root: k.group([0, 0, 0], o.root), pose(q) {
      const w = q.clip === 'walk', s = sin(q.a), c = cos(q.a); root.position.y = w ? abs(s) * 0.07 : 0; head.position.y = 1.32 + (w ? -abs(c) * 0.03 : s * 0.02 - (q.frame ? 0.03 : 0)); head.rotation.z = w ? s * 0.04 : 0;
      feet.forEach((f, i) => { const a = q.a + i * PI; f.position.z = w ? sin(a) * 0.22 : 0; f.position.y = 0.13 + (w ? Math.max(0, cos(a)) * 0.13 : 0); });
      arms.forEach((f, i) => { f.rotation.x = w ? -sin(q.a + i * PI) * 0.7 : 0; f.rotation.z = big ? (i ? 0.1 : -0.1) : 0; });
      o.pose({ ...q, clip: 'none' }, 0);
    } };
  },
}));

const people: Person[] = [
  // Four looks for the player.
  { id: 'held-a', hair: '#7a4a3a', top: '#e0556d', style: 'short', hat: 'cap', hatColor: '#e0556d', bag: '#f0b04a', legs: '#4f5f94', eyes: '#5a8a4a' },
  { id: 'held-b', hair: '#e8a24a', top: '#3f9f9a', style: 'tails', hatColor: '#3f9f9a', bag: '#b0608a', legs: '#5a4a7a', eyes: '#4a7ac0', scarf: '#ffd05a' },
  { id: 'held-c', hair: '#2f2a45', top: '#f0b04a', style: 'curly', skin: '#b87a56', hat: 'headband', hatColor: '#4f9ac0', bag: '#4f9ac0', legs: '#6a5a4a', eyes: '#5a3a2a' },
  { id: 'held-d', hair: '#c9a0e8', top: '#6a5ac0', style: 'bob', hat: 'beanie', hatColor: '#6a5ac0', bag: '#6fae5a', legs: '#3f3a5a', eyes: '#8a5ac0', skin: '#f7cba8' },
  { id: 'jonte', hair: '#f0803a', top: '#5a9ad0', style: 'spiky', scarf: '#6fae5a', legs: '#6a4a4a', eyes: '#3f8f6a', bag: '#7a5a4a', look: 'happy' },
  { id: 'fenja', hair: '#d9c9d9', top: '#7ab06a', style: 'bun', hatColor: '#e0803a', dress: true, glasses: true, apron: '#fff0d8', eyes: '#5a7ab0', look: 'happy' },
  { id: 'rosalie', hair: '#5a8a4a', top: '#f08ab0', style: 'long', hat: 'flowers', dress: true, eyes: '#c0508a', look: 'calm' },
  { id: 'priel', hair: '#ffffff', top: '#fff3df', style: 'short', hat: 'captain', beard: true, coat: '#2f4f93', eyes: '#3f6fb0', size: 1.06, look: 'calm' },
  { id: 'esse', hair: '#c0392f', top: '#e8a24a', style: 'bun', hatColor: '#ffcf4a', skin: '#9a5f45', apron: '#6a4a4a', hat: 'headband', legs: '#4a3a4a', eyes: '#ff9a3a', size: 1.04, look: 'happy' },
  { id: 'lunor', hair: '#e6e2f7', top: '#3f3a80', style: 'long', hat: 'wizard', hatColor: '#3f3a80', dress: true, eyes: '#8a7bf0', look: 'calm' },
  { id: 'leise', hair: '#4a4660', top: '#8a86a8', style: 'bun', hatColor: '#c9bfe8', coat: '#5f5a80', dress: true, eyes: '#9a8ad0', look: 'tired', skin: '#f0dcd8', slippers: true, size: 1.05 },
  { id: 'pscht', hair: '#6a6480', top: '#d9d4ea', style: 'short', coat: '#6f6a92', hat: 'muffs', hatColor: '#b06a9a', glasses: true, legs: '#4b4568', look: 'stern', slippers: true },
  { id: 'treter-a', hair: '#8a7a6a', top: '#9d98b8', style: 'short', hat: 'muffs', hatColor: '#8a86c8', legs: '#5f5a7a', slippers: true, look: 'stern' },
  { id: 'treter-b', hair: '#5a3f5a', top: '#9d98b8', style: 'bob', hat: 'muffs', hatColor: '#c88aa8', legs: '#5f5a7a', slippers: true, look: 'stern' },
  { id: 'oma', hair: '#ece4ee', top: '#b06a9a', style: 'bun', hatColor: '#7a5ac0', dress: true, glasses: true, apron: '#fff0d8', look: 'happy', size: 0.96 },
  { id: 'opa', hair: '#e8e4e0', top: '#8a6a4a', style: 'bald', beard: true, legs: '#5a5a6a', hat: 'cap', hatColor: '#6a7a5a', size: 0.96, look: 'happy' },
  { id: 'kind-a', hair: '#e8b04a', top: '#6fc0a0', style: 'spiky', size: 0.84, legs: '#c06a4a', look: 'happy' },
  { id: 'kind-b', hair: '#5a3a2f', top: '#ffcf5a', style: 'tails', hatColor: '#ff8aa0', size: 0.84, dress: true, skin: '#c98a62', look: 'happy' },
  { id: 'bauer', hair: '#a86a3a', top: '#e8d0a0', style: 'short', hat: 'straw', coat: '#5a7ab0', legs: '#5a7ab0', beard: true, look: 'happy' },
  { id: 'wander', hair: '#3a2f2f', top: '#c8603f', style: 'bob', hat: 'beanie', hatColor: '#c8603f', bag: '#6a7a4a', legs: '#6a5a4a', skin: '#e0b088', look: 'calm' },
  { id: 'matrose', hair: '#caa05a', top: '#eaf2ff', style: 'short', scarf: '#d9484f', legs: '#2f4f93', look: 'happy' },
  { id: 'dame', hair: '#8a3f5a', top: '#5fa0b0', style: 'bob', dress: true, hat: 'straw', scarf: '#5fa0b0', look: 'calm' },
  { id: 'schwester', hair: '#f0a0b8', top: '#fff3f0', style: 'bob', apron: '#f08a9a', dress: true, hat: 'headband', hatColor: '#f08a9a', eyes: '#c0608a', look: 'happy' },
  { id: 'kraemer', hair: '#4a3a5a', top: '#f0b85a', style: 'curly', apron: '#5a8a7a', glasses: true, look: 'happy', skin: '#a86f50' },
  { id: 'forscher', hair: '#7a6a5a', top: '#f3efe6', style: 'curly', coat: '#d9e2ea', glasses: true, legs: '#5a5a7a', look: 'calm' },
];
void hypot;
export default people.flatMap(person);
export const PEOPLE = people.map((p) => p.id);
