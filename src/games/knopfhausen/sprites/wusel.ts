import type { Kit, Pose } from '@sprites';
import { S, abs, cos, leaf, PI, sin, turn } from './parts';

export const FURS = ['#ffb07a', '#f6e2c4', '#b98be0', '#8fd3c4', '#ff9db5', '#a9785a'];
/** A ball of fluff on two feet. Clips: idle, walk, work, dance, sit. */
export function wusel(k: Kit, fur: string, big = false) {
  const f = k.mat(fur), b = k.mat('#fff3e0'), d = k.mat('#7a4a44'), pink = k.mat('#ff8a94', { weight: 1.5 }), e = k.mat('#2b1d33', { flat: true, weight: 3.6, soft: true }), w = k.mat('#ffffff', { flat: true, weight: 9 });
  const body = k.group([0, 0.52, 0]), lids: ReturnType<Kit['group']>[] = [];
  const tufts = big ? [0, 1, 2, 3, 4, 5, 6, 7, 8, 9].map((i) => S.ball(cos(i * 0.63 - 0.35) * 0.5, sin(i * 0.63 - 0.35) * 0.4 - 0.02, 0, 0.12)) : [];
  body.add(k.sdf(S.melt(big ? 0.05 : 0.1, S.egg(0, 0, 0, 0.52, 0.47, 0.45), S.egg(-0.34, 0.42, 0, 0.14, 0.2, 0.1), S.egg(0.34, 0.42, 0, 0.14, 0.2, 0.1), S.limb([0, 0.42, 0], [0.05, 0.62, 0.02], 0.09, 0.03), ...tufts), (x, y, z) => (z > 0.2 && Math.hypot(x, y + 0.2) < 0.27 ? b : f), [[-0.8, -0.7, -0.65], [0.8, 0.85, 0.65]], 0.04));
  for (const s of [-1, 1]) { const g = k.group([0.19 * s, 0.05, 0.4], k.ball(0.085, e, [0, 0, 0], [0.85, 1.35, 0.5]), k.ball(big ? 0.03 : 0.018, w, [-0.02, 0.05, 0.05])); lids.push(g); body.add(g, k.ball(0.075, pink, [0.33 * s, -0.09, 0.31], [1, 0.6, 0.6]), k.ball(0.07, pink, [0.34 * s, 0.45, 0.07], [0.8, 1.2, 0.5])); }
  body.add(k.ball(0.04, d, [0, -0.06, 0.45], [1.2, 0.8, 0.6]));
  const tail = k.ball(0.17, b, [0, -0.15, -0.46]); body.add(tail);
  const foot = (s: number) => k.ball(0.14, d, [0.2 * s, 0.09, 0.08], [1, 0.75, 1.25]), feet = [foot(-1), foot(1)];
  const arm = (s: number) => k.group([0.46 * s, 0.5, 0.12], k.sdf(S.limb([0, 0, 0], [0.09 * s, -0.17, 0.08], 0.1, 0.1), f, [[-0.3, -0.4, -0.2], [0.3, 0.2, 0.3]], 0.04)), arms = [arm(-1), arm(1)];
  const tool = k.group([0.06, -0.16, 0.12], k.tube(0.04, 0.04, 0.55, k.mat('#a8683f', { weight: 1.5 }), [0, -0.1, 0], 8), k.box(0.32, 0.18, 0.18, k.mat('#9aa6bd', { weight: 1.5 }), [0, 0.44, 0])); arms[1].add(tool);
  const root = k.group([0, 0, 0], body, ...feet, ...arms), outer = k.group([0, 0, 0], root);
  return {
    root: outer, body, arms, lids,
    pose({ clip, a, frame }: Pose) {
      const s = sin(a), go = clip === 'walk', da = clip === 'dance', sit = clip === 'sit';
      root.position.y = go ? abs(s) * 0.12 : da ? abs(s) * 0.2 : sit ? -0.08 : 0; root.rotation.z = go ? s * 0.09 : da ? s * 0.2 : 0;
      const br = go || da ? 0 : s * 0.025; body.scale.set(1 - br, 1 + br, 1); tool.visible = clip === 'work';
      feet.forEach((o, i) => { const q = a + i * PI; o.position.set((i ? 0.2 : -0.2), (go ? Math.max(0, cos(q)) * 0.14 : 0) + 0.09, sit ? 0.42 : 0.08 + (go ? sin(q) * 0.22 : 0)); });
      arms[0].rotation.set(go ? -s * 0.8 : 0, 0, da ? -2 - s * 0.5 : 0); arms[1].rotation.set(clip === 'work' ? [-2.2, -1.2, 0.3, -1][frame % 4] : go ? s * 0.8 : 0, 0, da ? 2 - s * 0.5 : 0);
      for (const l of lids) l.scale.set(1, clip === 'idle' && frame === 3 ? 0.25 : 1, 1);
    },
  };
}
/** Hats tell what somebody does. All sit on the same head. */
export const HATS = ['sammler', 'helm', 'koch', 'matrose', 'krempe', 'bleistift', 'bommel', 'trudi'] as const;
export function hat(k: Kit, id: (typeof HATS)[number]) {
  const m = (c: string, w = 1) => k.mat(c, { weight: w }), at = (...o: Parameters<Kit['group']>[1][]) => { const g = k.group([0, 0.52 + 0.38, 0]); for (const x of o) g.add(x); return g; };
  switch (id) {
    case 'sammler': return at(k.lathe([[0.36, 0], [0.34, 0.1], [0.2, 0.24], [0.02, 0.29]], m('#8a5a3c')), k.tube(0.05, 0.04, 0.17, m('#6b4330', 1.6), [0, 0.26, 0], 8), turn(leaf(k, m('#8fd35a', 1.5), 0.32, 0.12), 0.2, 0, -1));
    case 'helm': return at(k.lathe([[0.45, 0], [0.45, 0.04], [0.33, 0.06], [0.3, 0.2], [0.02, 0.32]], m('#ffc83c')), k.box(0.09, 0.1, 0.55, m('#e89a2a'), [0, 0.26, 0]));
    case 'koch': return at(k.lathe([[0.27, 0], [0.27, 0.18]], m('#ffffff')), k.sdf(S.melt(0.08, S.egg(0, 0.28, 0, 0.36, 0.16, 0.32), S.ball(-0.18, 0.34, 0, 0.16), S.ball(0.18, 0.34, 0, 0.16)), m('#ffffff'), [[-0.6, 0, -0.5], [0.6, 0.6, 0.5]], 0.04));
    case 'matrose': { const w = m('#ffffff'), b = m('#3f7fc8'); return at(k.lathe([[0.36, 0], [0.42, 0.1], [0.36, 0.14], [0.3, 0.1], [0.26, 0.2], [0.02, 0.27]], (_x, y) => (y < 0.05 ? b : w))); }
    case 'krempe': return at(k.lathe([[0.58, 0.02], [0.56, 0.07], [0.3, 0.08], [0.27, 0.24], [0.02, 0.29]], (() => { const y = m('#f5d67a'), r = m('#e2574f'); return (_x: number, q: number, z: number) => (q > 0.07 && q < 0.14 && abs(z) < 2 ? r : y); })()));
    case 'bleistift': { const a = m('#6cc0a4'), b = m('#ffc83c', 1.8); return at(k.lathe([[0.34, 0], [0.34, 0.08], [0.26, 0.2], [0.02, 0.24]], a), k.box(0.4, 0.05, 0.25, a, [0, 0.03, 0.34]), turn(k.tube(0.05, 0.05, 0.42, b, [0.36, 0.02, 0.05], 8), 0.5, 0, 0.2)); }
    case 'bommel': { const a = m('#f0567f'), w = m('#fff2e4'); return at(k.lathe([[0.42, -0.03], [0.43, 0.09], [0.36, 0.11], [0.3, 0.26], [0.02, 0.35]], (_x, y) => (y < 0.1 ? w : a)), k.ball(0.13, w, [0, 0.42, 0])); }
    case 'trudi': { const a = m('#e2574f'), w = m('#fff2e4', 1.5), g = at(k.lathe([[0.4, 0], [0.42, 0.06], [0.32, 0.24], [0.02, 0.34]], a)); for (const [x, y, z] of [[0, 0.2, 0.3], [-0.26, 0.12, 0.26], [0.27, 0.13, 0.25], [0.12, 0.31, 0.08], [-0.15, 0.29, 0.12]]) g.add(k.ball(0.07, w, [x, y, z])); return g; }
  }
}
