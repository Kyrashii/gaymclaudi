import { star } from '@sprites';
import { Mo, S, THREE, mon, sin, cos, PI, abs, hypot, type V } from './mo';
import { bloom, flame, fluff, leaf, swirl, wing } from './bits';

/* ------------------------------------------------ Flauderling and Flederwisch: bats that dust */
const batwing = (o: Mo, a: string, b: string, l: number) => o.sdf(S.cut(S.cut(S.melt(0.08, S.limb([0, 0, 0], [l * 0.55, l * 0.42, 0], 0.07, 0.05), S.limb([l * 0.55, l * 0.42, 0], [l, l * 0.1, 0], 0.05, 0.03), S.egg(l * 0.48, l * 0.06, 0, l * 0.5, l * 0.38, 0.045)), S.ball(l * 0.3, -l * 0.42, 0, l * 0.26)), S.ball(l * 0.78, -l * 0.34, 0, l * 0.26)), (x, y) => (y > l * 0.36 || (x > l * 0.5 && y > l * 0.24) ? o.m(a) : o.m(b)));
const flauderling = mon({ id: 'flauderling', hover: 0.35, build(o) {
  const fur = o.m('#8a78c8'), light = o.m('#cfc4f2'), f = S.melt(0.12, S.egg(0, 0.7, 0, 0.5, 0.48, 0.46), S.egg(0, 0.62, 0.36, 0.2, 0.14, 0.16));
  o.add(o.sdf(f, (x, y, z) => (z > 0.18 && hypot(x, y - 0.52) < 0.34 ? light : fur)));
  o.face(o.root, f, { from: [0, 0.76, 0], x: 0.5, y: 0.1, r: 0.14, iris: '#c94f8c', mouth: 'cat', mouthY: -0.34, mouthR: 0.05 }); o.add(o.ball(0.05, o.m('#4b3270'), [0, 0.68, 0.53]));
  for (const s of [-1, 1]) { const e = o.group([0.28 * s, 1.08, 0], o.sdf(S.limb([0, 0, 0], [0.14 * s, 0.4, 0], 0.18, 0.06), (_x, y, z) => (z > 0.07 && y < 0.36 ? o.m('#f2a5c4') : fur))); o.add(e); o.sway(e, [0.05, 0, 0.12 * s]); }
  o.flap(() => batwing(o, '#5f4fa6', '#a897e0', 0.72), [0.42, 0.72, -0.08], 0.55);
  for (const s of [-1, 1]) { const d = fluff(o, 12, 0.02, 0.13, '#cfc4f2', '#8a78c8', () => true, 0.055); d.position.set(0.2 * s, 0.18, 0); o.add(d); }
} });
const flederwisch = mon({ id: 'flederwisch', size: 1.04, hover: 0.4, build(o) {
  const fur = o.m('#5d4a9c'), light = o.m('#d6caf5'), f = S.melt(0.2, S.egg(0, 0.62, 0, 0.42, 0.5, 0.38), S.egg(0, 1.3, 0.05, 0.54, 0.46, 0.46), S.egg(0, 1.2, 0.42, 0.22, 0.15, 0.16));
  o.add(o.sdf(f, (x, y, z) => (z > 0.16 && y > 1.08 && y < 1.3 && abs(x) < 0.32 ? light : fur)));
  o.face(o.root, f, { from: [0, 1.36, 0], x: 0.52, y: 0.08, r: 0.14, iris: '#ff7bb0', look: 'brave', lid: '#5d4a9c', mouth: 'cat', mouthY: -0.36, mouthR: 0.06 }); o.add(o.ball(0.055, o.m('#34235c'), [0, 1.27, 0.6]));
  // Feather-duster collar and tail.
  const ruff = fluff(o, 34, 0.34, 0.22, '#efe8ff', '#b7a4ea', (d) => abs(d.y) < 0.5, 0.12); ruff.position.y = 0.84; o.add(ruff); o.sway(ruff, [0, 0.2, 0]);
  const tail = o.group([0, 0.3, -0.1], o.sdf(S.limb([0, 0, 0], [0, -0.28, -0.12], 0.06), o.m('#b9834f')), fluff(o, 30, 0.05, 0.24, '#efe8ff', '#b7a4ea', (d) => d.y < 0.3, 0.1)); tail.children[1].position.set(0, -0.32, -0.14); o.add(tail); o.sway(tail, [0.2, 0, 0.35]);
  for (const s of [-1, 1]) { const e = o.group([0.3 * s, 1.62, 0], o.sdf(S.limb([0, 0, 0], [0.2 * s, 0.58, -0.04], 0.2, 0.05), (_x, y, z) => (z > 0.07 && y < 0.5 ? o.m('#f28fbd') : fur))); o.add(e); o.sway(e, [0.05, 0, 0.1 * s]); }
  o.flap(() => batwing(o, '#3d2f78', '#8b75cf', 1.15), [0.4, 0.95, -0.12], 0.45);
} });

/* ------------------------------------------------ Raupion, Kokolux, Lumotte */
const lamp = (o: Mo, r: number, color: string[]) => o.group([0, 0, 0], o.ball(r, (_x, y) => (abs(((y + 1) * 2.6) % 1) < 0.16 ? o.m(color[0], { glow: 0.7 }) : o.m(color, { glow: 0.9, soft: true })), [0, 0, 0], [1, 0.95, 1]), o.k.tube(r * 0.5, r * 0.5, r * 0.2, o.m('#6b4a63'), [0, r * 0.82, 0], 14), o.k.tube(r * 0.5, r * 0.4, r * 0.2, o.m('#6b4a63'), [0, -r * 1.05, 0], 14));
const WARM = ['#f0843c', '#ffab4a', '#ffcf6b', '#fff0ae', '#ffffff'];
const raupion = mon({ id: 'raupion', build(o) {
  const a = o.m('#a8d86e'), b = o.m('#7fbf5a');
  for (let i = 3; i >= 0; i--) { const s = o.group([0, 0.3, -0.1 - i * 0.34], o.ball(0.33 - i * 0.03, i % 2 ? b : a)); o.add(s); for (const q of [-1, 1]) s.add(o.ball(0.08, o.m('#6b4a63'), [0.18 * q, -0.24, 0])); o.on(({ a: t }) => { s.position.y = 0.32 + sin(t - i * 1.1) * 0.05; }); }
  const f = S.egg(0, 0.72, 0.22, 0.48, 0.45, 0.42); o.add(o.sdf(f, a)); o.face(o.root, f, { from: [0, 0.72, 0.22], x: 0.5, y: 0.04, r: 0.14, iris: '#ffc94a', mouthY: -0.3 });
  const stalk = o.group([0, 1.12, 0.12], o.sdf(S.melt(0.05, S.limb([0, 0, 0], [0, 0.42, -0.1], 0.05), S.limb([0, 0.42, -0.1], [0, 0.42, 0.3], 0.05)), b)), l = lamp(o, 0.22, WARM); l.position.set(0, 0.18, 0.34); stalk.add(l); o.add(stalk); o.sway(stalk, [0.12, 0, 0.1]);
} });
const kokolux = mon({ id: 'kokolux', build(o) {
  const silk = o.m('#efe6d2'), band = o.m('#cdbd9e'), hot = o.m(WARM, { glow: 0.95, soft: true }), f = S.melt(0.2, S.egg(0, 0.85, 0, 0.58, 0.76, 0.55), S.limb([0, 1.5, 0], [0, 1.85, -0.05], 0.2, 0.08));
  o.add(o.sdf(f, (x, y, z) => (abs(sin(y * 7 + x * 2.4 + z)) < 0.2 ? band : (y > 0.3 && y < 1.4 && sin(x * 9 + y * 4) * sin(y * 8 - z * 6) > 0.55) ? hot : silk)));
  o.face(o.root, f, { from: [0, 0.98, 0], x: 0.42, y: 0.02, r: 0.13, iris: '#d98a2e', look: 'sleepy', lid: '#efe6d2', mouth: 'o', mouthR: 0.05, mouthY: -0.24 });
  const l1 = leaf(o, '#7fbf5a', 0.6, 0.2); l1.position.set(0.12, 1.75, 0); l1.rotation.z = -1; const l2 = leaf(o, '#a8d86e', 0.5, 0.17); l2.position.set(-0.1, 1.75, 0); l2.rotation.z = 1.1; o.add(l1, l2); o.sway(l1, [0, 0, 0.1]);
  o.on(({ a, clip }) => { if (clip !== 'act') o.root.rotation.z += sin(a) * 0.05; });
} });
const lumotte = mon({ id: 'lumotte', size: 1.04, hover: 0.35, build(o) {
  const fur = o.m('#fff0d0'), brown = o.m('#b98a5e'), f = S.egg(0, 1.12, 0.08, 0.5, 0.45, 0.44); o.add(o.sdf(f, fur));
  o.face(o.root, f, { from: [0, 1.12, 0.08], x: 0.52, y: 0.04, r: 0.15, iris: '#e08a3a', mouthY: -0.28 });
  const ruff = fluff(o, 40, 0.3, 0.16, '#ffffff', '#f4dcae', (d) => abs(d.y) < 0.55, 0.13); ruff.position.set(0, 0.74, 0); o.add(ruff);
  const tail = lamp(o, 0.36, WARM); tail.position.set(0, 0.28, -0.05); o.add(tail); o.sway(tail, [0.14, 0, 0.14]);
  for (const s of [-1, 1]) { const a = o.group([0.18 * s, 1.5, 0.1], o.sdf(S.limb([0, 0, 0], [0.26 * s, 0.4, 0.08], 0.04), brown)); for (let i = 0; i < 4; i++) a.add(o.ball(0.07, brown, [(0.1 + i * 0.07) * s, 0.14 + i * 0.1, 0.03 + i * 0.02], [1.6, 0.6, 1])); o.add(a); o.sway(a, [0.08, 0, 0.12 * s]); }
  const eye = (x: number, y: number, cx: number, cy: number) => hypot(x - cx, y - cy);
  o.flap(() => o.group([0, 0, 0], o.sdf(S.melt(0.12, S.egg(0.52, 0.34, 0, 0.56, 0.42, 0.05), S.limb([0, 0, 0], [0.8, 0.5, 0], 0.1, 0.06)), (x, y) => { const d = eye(x, y, 0.62, 0.36); return d < 0.1 ? o.m('#4a2f5a') : d < 0.19 ? o.m(WARM, { glow: 0.8 }) : x > 0.86 || y > 0.66 ? brown : o.m('#f3c98a'); }), o.sdf(S.egg(0.36, -0.28, -0.02, 0.36, 0.32, 0.045), (x, y) => (eye(x, y, 0.4, -0.3) < 0.13 ? o.m('#ff9d6b', { glow: 0.5 }) : x > 0.6 || y < -0.5 ? brown : o.m('#ffe1ad')))), [0.16, 0.85, -0.22], 0.35);
} });

/* ------------------------------------------------ Zirpel and Fidelzirp: crickets with a fiddle */
const violin = (o: Mo, s: number) => { const g = o.group(), w = o.m('#c8703a'), d = o.m('#5a2f3a', { weight: 2 }); g.add(o.sdf(S.cut(S.melt(0.1, S.egg(0, 0, 0, 0.3, 0.26, 0.09), S.egg(0, 0.36, 0, 0.23, 0.22, 0.09)), S.mirror(S.ball(0.34, 0.2, 0, 0.12))), w), o.k.box(0.07, 0.62, 0.06, d, [0, 0.66, 0.06]), o.ball(0.08, w, [0, 1.0, 0.06])); for (const x of [-0.12, 0.12]) g.add(o.k.box(0.03, 0.16, 0.03, d, [x, 0.12, 0.09])); g.scale.setScalar(s); return g; };
const cricket = (o: Mo, c: { a: string; b: string; belly: string; s: number }) => {
  const { s } = c, a = o.m(c.a), b = o.m(c.b), f = S.egg(0, 1.0 * s, 0.1, 0.52 * s, 0.46 * s, 0.46 * s), body = S.melt(0.15, S.egg(0, 0.5 * s, -0.1, 0.34 * s, 0.4 * s, 0.34 * s), S.limb([0, 0.45 * s, -0.2], [0, 0.4 * s, -0.75 * s], 0.28 * s, 0.1 * s));
  o.add(o.sdf(f, a), o.sdf(body, (_x, y, z) => (z > 0.05 ? o.m(c.belly) : abs(((z + 3) * 5) % 1) < 0.25 ? b : a)));
  for (const q of [-1, 1]) {
    o.add(o.sdf(S.melt(0.06, S.limb([0.26 * s * q, 0.4 * s, -0.25], [0.48 * s * q, 0.85 * s, -0.55 * s], 0.13 * s, 0.09 * s), S.limb([0.48 * s * q, 0.85 * s, -0.55 * s], [0.44 * s * q, 0.08, -0.3 * s], 0.07 * s, 0.05 * s)), b));
    const an = o.group([0.16 * s * q, 1.4 * s, 0.15], o.sdf(S.melt(0.05, S.limb([0, 0, 0], [0.12 * q, 0.36 * s, 0.05], 0.035), S.limb([0.12 * q, 0.36 * s, 0.05], [0.4 * q, 0.5 * s, 0.12], 0.035)), b), o.ball(0.07, b, [0.42 * q, 0.5 * s, 0.12])); o.add(an); o.sway(an, [0.1, 0, 0.12 * q], q);
  }
  o.feet(b, [[0.16 * s, 0.08, 0.14]], 0.12 * s); return f;
};
const zirpel = mon({ id: 'zirpel', build(o) {
  const f = cricket(o, { a: '#b8d957', b: '#7da23c', belly: '#f4f3c2', s: 0.95 }); o.face(o.root, f, { from: [0, 0.95, 0.1], x: 0.55, y: 0.06, r: 0.15, iris: '#ff9d4a', mouthY: -0.3 });
  o.flap(() => { const l = leaf(o, '#dff0a0', 0.75, 0.22); l.rotation.set(-1.9, 0.4, 0); return l; }, [0.14, 0.72, -0.25], 0.12, 2);
} });
const fidelzirp = mon({ id: 'fidelzirp', size: 1.05, build(o) {
  const f = cricket(o, { a: '#6fae5a', b: '#3f7550', belly: '#fbf0d4', s: 1.22 }); o.face(o.root, f, { from: [0, 1.22, 0.1], x: 0.52, y: 0.08, r: 0.16, iris: '#c8703a', look: 'sleepy', lid: '#6fae5a', mouthY: -0.3 });
  const tail = o.m('#3a3158'); o.add(o.sdf(S.cut(S.egg(0, 0.62, -0.12, 0.5, 0.5, 0.46), S.limb([0, 0.2, 0.5], [0, 1, 0.5], 0.36)), tail)); const tie = o.group([0, 0.84, 0.36], o.ball(0.11, o.m('#e0556d', { weight: 1.5 }), [0.11, 0, 0], [1.1, 0.8, 0.6]), o.ball(0.11, o.m('#e0556d', { weight: 1.5 }), [-0.11, 0, 0], [1.1, 0.8, 0.6])); o.add(tie);
  const v = violin(o, 0.82); v.position.set(-0.38, 0.62, 0.5); v.rotation.set(-0.4, -0.3, 0.95); o.add(v);
  const bow = o.group([0.1, 0.72, 0.72], o.k.box(1.0, 0.05, 0.05, o.m('#6b3a3a'), [0, 0, 0]), o.k.box(0.95, 0.03, 0.03, o.m('#fff7e0', { weight: 2 }), [0, -0.07, 0.03])); bow.rotation.z = 0.5; o.add(bow); o.on(({ a }) => { bow.position.x = 0.1 + sin(a) * 0.16; bow.position.y = 0.72 + sin(a) * 0.08; });
} });

/* ------------------------------------------------ Quäkchen and Quakkord */
const frog = (o: Mo, c: { a: string; b: string; belly: string; s: number; throat: number }) => {
  const { s } = c, a = o.m(c.a), belly = o.m(c.belly), f = S.melt(0.2, S.egg(0, 0.46 * s, -0.05, 0.56 * s, 0.44 * s, 0.5 * s), S.egg(0, 0.74 * s, 0.08, 0.6 * s, 0.36 * s, 0.46 * s));
  o.add(o.sdf(f, (x, y, z) => (z > 0.1 && y < 0.72 * s ? belly : sin(x * 8 + 1) * sin(z * 7) > 0.7 ? o.m(c.b) : a)));
  for (const q of [-1, 1]) {
    const e = o.group([0.36 * s * q, 1.08 * s, 0.14]); o.add(e); const lid = S.ball(0, 0, 0, 0.23 * s); e.add(o.sdf(lid, a));
    const p = o.stick(lid, [0, 0, 0], [0.12 * q, 0.05, 1]); p.add(o.ball(0.17 * s, o.m('#ffffff', { soft: true }), [0, 0, -0.04], [1, 1, 0.5]), o.ball(0.115 * s, o.m('#2b1d33', { flat: true, soft: true, weight: 3 }), [0, 0, 0.05], [0.9, 1.2, 0.4]), o.ball(0.045 * s, o.m('#ffffff', { flat: true, soft: true, weight: 7 }), [-0.03, 0.06, 0.1])); e.add(p);
    o.on(({ clip, frame }) => { e.scale.y = clip === 'idle' && frame === 4 ? 0.5 : 1; });
    o.add(o.sdf(S.melt(0.1, S.limb([0.42 * s * q, 0.34 * s, -0.15], [0.62 * s * q, 0.16 * s, 0.18], 0.2 * s, 0.13 * s)), a));
    const ck = o.stick(f, [0, 0.74 * s, 0.08], [0.95 * q, -0.1, 1]); ck.add(o.ball(0.1 * s, o.m('#f58fa0', { soft: true, weight: 1.6 }), [0, 0, 0], [1.1, 0.7, 0.2])); o.add(ck);
  }
  const m = o.stick(f, [0, 0.76 * s, 0.08], [0, -0.02, 1]), dark = o.m('#2b1d33', { flat: true, soft: true, weight: 3 }), arc = o.k.geo(new THREE.TorusGeometry(0.3 * s, 0.026, 6, 20, PI), dark, [0, 0.2 * s, -0.03]); arc.rotation.z = PI; arc.scale.y = 0.62; m.add(arc); o.add(m);
  const th = o.group([0, 0.52 * s, 0.4 * s], o.ball(c.throat, o.m('#fff2b0', { soft: true }))); o.add(th); o.on(({ a: t }, act) => { const k = 0.75 + 0.22 * sin(t) + act * 0.75; th.scale.set(k, k, k); });
  o.feet(a, [[0.4 * s, 0.09, 0.34 * s]], 0.16 * s, [1.2, 0.55, 1.3]);
};
const quaekchen = mon({ id: 'quaekchen', build(o) { frog(o, { a: '#5fc7a0', b: '#3f9f8a', belly: '#eefbd2', s: 0.98, throat: 0.24 }); } });
const quakkord = mon({ id: 'quakkord', size: 1.05, build(o) {
  frog(o, { a: '#3f9fb0', b: '#2c7494', belly: '#fff3cf', s: 1.35, throat: 0.42 });
  // An accordion on each side of the back.
  const red = o.m('#d9506a'), white = o.m('#fff0dc'), g = o.group([0, 1.0, -0.6]); for (let i = -3; i <= 3; i++) { const b = o.group([i * 0.15, 0, 0], o.sdf(S.box(0, 0, 0, 0.075, 0.4 + (i % 2 ? 0 : 0.06), 0.26, 0.04), i % 2 ? white : red)); g.add(b); o.on(({ a }, act) => { b.position.x = i * (0.15 + 0.025 * sin(a) + act * 0.04); }); } for (const s of [-1, 1]) { const e = o.group([0.6 * s, 0, 0], o.sdf(S.box(0, 0, 0, 0.09, 0.5, 0.32, 0.06), o.m('#7a3350')), ...[0.25, 0, -0.25].map((y) => o.ball(0.07, white, [0.1 * s, y, 0.1]))); g.add(e); o.on(({ a }, act) => { e.position.x = s * (0.6 + 0.08 * sin(a) + act * 0.14); }); } g.rotation.x = -0.3; o.add(g);
  const top = o.group([0, 1.5, 0.05], swirl(o, '#ffd05a', 0.16, 0.05)); o.add(top); o.sway(top, [0, 0.3, 0.2]);
} });

/* ------------------------------------------------ Munkel and Schattenschnurr */
const cat = (o: Mo, c: { a: string; b: string; s: number; look: 'big' | 'brave'; mask: string; iris: string; tail: number }) => {
  const { s } = c, a = o.m(c.a), b = o.m(c.b), body = S.melt(0.2, S.egg(0, 0.5 * s, -0.2, 0.36 * s, 0.38 * s, 0.52 * s), S.ball(0, 0.6 * s, 0.15, 0.34 * s)); o.add(o.sdf(body, (_x, y, z) => (z > 0.32 * s && y < 0.72 * s ? b : a)));
  const head = o.group([0, 1.05 * s, 0.32 * s]), sk = S.melt(0.12, S.egg(0, 0, 0, 0.55 * s, 0.44 * s, 0.43 * s), S.egg(0, -0.12 * s, 0.32 * s, 0.22 * s, 0.13 * s, 0.14 * s)); o.add(head); head.add(o.sdf(sk, (x, y, z) => (z > 0.16 * s && hypot(abs(x) - 0.17 * s, (y - 0.0) * 1.1) < 0.27 * s ? o.m(c.mask) : a)));
  for (const q of [-1, 1]) { const e = o.group([0.32 * s * q, 0.32 * s, -0.02], o.sdf(S.limb([0, 0, 0], [0.12 * s * q, 0.36 * s, 0], 0.18 * s, 0.03), (_x, y, z) => (z > 0.07 && y < 0.26 * s ? b : a))); head.add(e); o.sway(e, [0, 0, 0.07 * q]); }
  o.face(head, sk, { x: 0.58, y: 0.08, r: 0.15 * s, iris: c.iris, look: c.look, lid: c.a, mouth: 'cat', mouthY: -0.42, mouthR: 0.06, blush: '#f58fc0' }); head.add(o.ball(0.045 * s, b, [0, -0.05 * s, 0.47 * s]));
  o.feet(b, [[0.2 * s, 0.1, 0.24 * s], [0.2 * s, 0.1, -0.44 * s]], 0.14 * s);
  for (let i = 0; i < c.tail; i++) { const q = c.tail === 1 ? 0 : i * 2 - 1, t = o.group([0.08 * q, 0.6 * s, -0.62 * s], o.sdf(S.melt(0.1, S.limb([0, 0, 0], [0.12 * q, 0.42 * s, -0.3 * s], 0.09 * s, 0.1 * s), S.limb([0.12 * q, 0.42 * s, -0.3 * s], [0.3 * q + 0.06, 0.85 * s, -0.12 * s], 0.11 * s, 0.05)), (_x, y) => (y > 0.7 * s ? b : a))); o.add(t); o.sway(t, [0, 0.25, 0.22], i * 2); }
  return head;
};
const munkel = mon({ id: 'munkel', build(o) { const h = cat(o, { a: '#4a4178', b: '#8f7fd0', s: 0.98, look: 'big', mask: '#b9aae8', iris: '#ffc83d', tail: 1 }); const m = o.k.geo(new THREE.TorusGeometry(0.13, 0.05, 8, 16, PI * 1.15), o.m('#ffe06a', { glow: 0.8, weight: 3 }), [0, 0.27, 0.36]); m.rotation.set(-0.5, 0, 2.6); h.add(m); } });
const schattenschnurr = mon({ id: 'schattenschnurr', size: 1.05, build(o) {
  const h = cat(o, { a: '#332c60', b: '#7a62c4', s: 1.32, look: 'brave', mask: '#9b85dc', iris: '#ff7ac8', tail: 2 });
  const m = o.k.geo(new THREE.TorusGeometry(0.2, 0.065, 8, 18, PI * 1.2), o.m('#ffd6f2', { glow: 0.9, weight: 2.5 }), [0, 0.36, 0.44]); m.rotation.set(-0.5, 0, 2.6); h.add(m);
  const mist = o.m(['#2a2352', '#4a3d88', '#7a62c4', '#a992ec', '#d9ccff'], { glow: 0.35, soft: true }); for (let i = 0; i < 7; i++) { const b = o.ball(0.2, mist); o.add(b); o.on(({ a }) => { b.position.set(cos(i * 0.9) * 0.72, 0.12 + 0.06 * sin(a + i * 2), -0.15 + sin(i * 0.9) * 0.85); b.scale.setScalar(0.2 + 0.04 * sin(a + i)); }); }
  const col = o.k.torus(0.42, 0.09, o.m('#e0556d'), [0, 0.92, 0.26]); col.rotation.x = PI / 2 + 0.3; o.add(col, o.ball(0.12, o.glow('#ffd76e', 0.7), [0, 0.78, 0.7]));
} });

/* ------------------------------------------------ Kohlibri and Kolibrand */
const hummer = (o: Mo, c: { a: string; b: string; throat: string[]; s: number }) => {
  const { s } = c, a = o.m(c.a), f = S.melt(0.15, S.egg(0, 0.92 * s, 0.06, 0.44 * s, 0.42 * s, 0.42 * s), S.egg(0, 0.45 * s, -0.08, 0.33 * s, 0.4 * s, 0.33 * s));
  o.add(o.sdf(f, (x, y, z) => (z > 0.1 && y < 0.72 * s && abs(x) < 0.28 * s ? o.m(c.throat, { glow: 0.8, soft: true }) : a)));
  o.face(o.root, f, { from: [0, 0.94 * s, 0.05], x: 0.62, y: 0.12, r: 0.13 * s, iris: '#ff9a3a', mouth: 'none', blush: '#ff8a5a', cheekY: 0.3 });
  const beak = o.k.tube(0.07 * s, 0.015, 0.55 * s, o.m('#584a5e', { weight: 1.6 }), [0, 0.9 * s, 0.42 * s], 12); beak.rotation.x = PI / 2 - 0.12; o.add(beak);
};
const kohlibri = mon({ id: 'kohlibri', hover: 0.3, build(o) {
  hummer(o, { a: '#5a5068', b: '#3d3650', throat: ['#c9452a', '#ff7f33', '#ffb13f', '#ffe27a', '#fff6c8'], s: 0.98 });
  o.flap(() => wing(o, '#8a7f9c', '#ff9a4a', 0.6, 0.13), [0.3, 0.62, -0.12], 0.7); const c = o.group([0, 1.3, 0], flame(o, 0.36, 0.12)); c.rotation.x = -0.4; o.add(c); o.sway(c, [0.1, 0.3, 0.15]);
  const t = o.group([0, 0.2, -0.3], ...[-0.3, 0, 0.3].map((r) => { const l = leaf(o, '#3d3650', 0.42, 0.09); l.rotation.set(-2.3, 0, r); return l; })); o.add(t); o.sway(t, [0.15, 0, 0]);
} });
const kolibrand = mon({ id: 'kolibrand', size: 1.04, hover: 0.36, build(o) {
  hummer(o, { a: '#c23f4a', b: '#7a2b48', throat: ['#ff8a34', '#ffb347', '#ffe07a', '#fff6c8', '#ffffff'], s: 1.25 });
  o.flap(() => o.group([0, 0, 0], wing(o, '#e8603f', '#ffb347', 1.05, 0.2), wing(o, '#ffb347', '#ffe58a', 0.78, 0.12)), [0.36, 0.86, -0.15], 0.6);
  for (const [x, h] of [[-0.18, 0.5], [0, 0.72], [0.18, 0.5]]) { const c = o.group([x, 1.64, -0.04], flame(o, h, 0.13)); c.rotation.set(-0.5, 0, -x * 2); o.add(c); o.sway(c, [0.1, 0.2, 0.12], x * 9); }
  for (const r of [-0.45, 0, 0.45]) { const t = o.group([0, 0.22, -0.32], o.sdf(S.limb([0, 0, 0], [r * 0.6, -0.5, -0.35], 0.07, 0.04), o.m('#7a2b48')), (() => { const f = flame(o, 0.42, 0.13); f.position.set(r * 0.6, -0.6, -0.38); return f; })()); o.add(t); o.sway(t, [0.16, 0, 0.1], r * 4); }
} });

/* ------------------------------------------------ Schnecksel and Kristallux */
const crystal = (o: Mo, r: number, h: number, ramp: string[], glow = 0.4) => { const m = o.m(ramp, { glow }), g = o.group([0, 0, 0], o.k.tube(r * 0.8, r, h * 0.6, m, [0, 0, 0], 6), o.k.tube(r, 0.01, h * 0.4, m, [0, h * 0.6, 0], 6)); return g; };
const ICE = ['#4a62b8', '#6f97e2', '#9fd0f7', '#d6f4ff', '#ffffff'], ROSE = ['#8a3f9c', '#c765c4', '#f29ad8', '#ffd3f0', '#ffffff'];
const snail = (o: Mo, s: number, skin: string, dark: string) => {
  const a = o.m(skin), f = S.melt(0.2, S.limb([0, 0.16 * s, -0.9 * s], [0, 0.22 * s, 0.4 * s], 0.13 * s, 0.26 * s), S.limb([0, 0.25 * s, 0.35 * s], [0, 0.72 * s, 0.6 * s], 0.24 * s, 0.24 * s), S.egg(0, 0.86 * s, 0.62 * s, 0.38 * s, 0.33 * s, 0.33 * s)); o.add(o.sdf(f, (_x, y) => (y < 0.12 * s ? o.m(dark) : a)));
  o.face(o.root, f, { from: [0, 0.86 * s, 0.6 * s], x: 0.6, y: 0.02, r: 0.125 * s, iris: '#6a6fd0', mouthY: -0.32, mouthR: 0.06 });
  for (const q of [-1, 1]) { const e = o.group([0.18 * s * q, 1.1 * s, 0.6 * s], o.sdf(S.limb([0, 0, 0], [0.12 * q, 0.34 * s, 0.06], 0.06, 0.045), a), o.ball(0.1 * s, a, [0.12 * q, 0.38 * s, 0.07])); o.add(e); o.sway(e, [0.12, 0, 0.14 * q], q); }
};
const schnecksel = mon({ id: 'schnecksel', build(o) {
  snail(o, 0.98, '#f2d9c0', '#c9a08a'); const shell = o.m('#8c86a8'), line = o.m('#c9c3dd');
  o.add(o.sdf(S.egg(0, 0.72, -0.28, 0.4, 0.55, 0.55), (_x, y, z) => { const dy = y - 0.68, dz = z + 0.28, r = hypot(dy, dz), a = Math.atan2(dy, dz); return ((r * 7 - a / (2 * PI) + 9) % 1) < 0.24 ? line : shell; }));
  for (const [x, y, z, rx, rz] of [[0.1, 1.15, -0.2, 0.2, -0.2], [-0.12, 1.12, -0.5, -0.5, 0.3]]) { const c = crystal(o, 0.12, 0.42, ICE); c.position.set(x, y, z); c.rotation.set(rx, 0, rz); o.add(c); }
} });
const kristallux = mon({ id: 'kristallux', size: 1.05, build(o) {
  snail(o, 1.28, '#dfe3ff', '#9a9fd6'); o.add(o.sdf(S.egg(0, 0.72, -0.4, 0.5, 0.55, 0.62), o.m('#6d6aa8')));
  const list: [number, number, number, number, number, number, number][] = [[0, 0.9, -0.4, 0.3, 1.35, -0.12, 0], [0.32, 0.85, -0.3, 0.2, 0.95, 0.05, -0.55], [-0.32, 0.85, -0.3, 0.2, 0.95, 0.05, 0.55], [0.12, 0.85, 0.02, 0.17, 0.78, 0.5, -0.2], [-0.18, 0.8, -0.8, 0.22, 0.95, -0.75, 0.2], [0.24, 0.7, -0.85, 0.16, 0.7, -0.9, -0.4]];
  list.forEach(([x, y, z, r, h, rx, rz], i) => { const c = crystal(o, r, h, i % 2 ? ROSE : ICE, 0.55); c.position.set(x, y, z); c.rotation.set(rx, i, rz); o.add(c); });
} });

/* ------------------------------------------------ Schirmel and Quallerina */
const jelly = (o: Mo, s: number, top: string, dot: string, under: string) => {
  const f = S.cut(S.egg(0, 0.95 * s, 0, 0.62 * s, 0.6 * s, 0.6 * s), S.box(0, 0.35 * s, 0, 2, 0.42 * s, 2, 0.02)); o.add(o.sdf(f, (x, y, z) => (y < 0.9 * s ? o.m(under) : sin(Math.atan2(z, x) * 5) * sin(y * 6) > 0.55 ? o.m(dot) : o.m(top))));
  o.face(o.root, f, { from: [0, 1.02 * s, 0], x: 0.42, y: 0.02, r: 0.13 * s, iris: '#e06a9a', mouthY: -0.2, mouthR: 0.06 });
};
const schirmel = mon({ id: 'schirmel', hover: 0.2, build(o) {
  jelly(o, 1, '#f5a3c4', '#ffd3e4', '#ffe9f1'); for (let i = 0; i < 6; i++) { const a = i * 1.047, t = o.group([cos(a) * 0.34, 0.72, sin(a) * 0.34], o.sdf(S.limb([0, 0, 0], [0, -0.42, 0], 0.09, 0.04), o.m('#ffd3e4'))); o.add(t); o.sway(t, [0.25, 0, 0.25], i); }
  const h = o.group([0, 1.5, 0], o.k.tube(0.05, 0.04, 0.2, o.m('#d0608a'), [0, 0, 0], 8), o.ball(0.08, o.m('#d0608a'), [0, 0.24, 0])); o.add(h);
} });
const quallerina = mon({ id: 'quallerina', size: 1.05, hover: 0.25, build(o) {
  const skin = o.m('#ffe3ee'), f = S.egg(0, 1.52, 0.05, 0.4, 0.37, 0.36); o.add(o.sdf(f, skin)); o.face(o.root, f, { from: [0, 1.45, 0.05], x: 0.5, y: 0, r: 0.14, iris: '#8a7bf0', look: 'big', mouthY: -0.3, mouthR: 0.05 });
  o.add(o.sdf(S.cut(S.egg(0, 1.74, -0.06, 0.62, 0.52, 0.56), S.box(0, 1.24, 0.2, 2, 0.56, 2, 0.05)), (x, y, z) => (sin(Math.atan2(z, x) * 6) > 0.5 && y < 2.0 ? o.m('#ffc3da') : o.m('#e87bab'))));
  o.add(o.sdf(S.melt(0.1, S.limb([0, 1.2, 0], [0, 0.85, 0], 0.13, 0.2)), o.m('#e87bab')));
  // The tutu spins.
  const tutu = o.group([0, 0.88, 0]); for (const [n, w, l, c, y] of [[12, 0.2, 0.72, '#fff1f7', 0], [12, 0.18, 0.58, '#ffb7d3', 0.08]] as const) { const b = bloom(o, n, c, w, l, PI / 2 + 0.22, 0.12); b.position.y = y; tutu.add(b); } o.add(tutu); o.on(({ a }) => { tutu.rotation.y = a / 12; tutu.rotation.z = sin(a) * 0.07; });
  for (const s of [-1, 1]) { const t = o.group([0.1 * s, 0.75, 0], o.sdf(S.limb([0, 0, 0], [0.05 * s, -0.7, s * 0.05], 0.085, 0.035), o.m('#ffc3da'))); o.add(t); o.sway(t, [0.14, 0, 0.1], s); const arm = o.group([0.14 * s, 1.1, 0], o.sdf(S.melt(0.08, S.limb([0, 0, 0], [0.42 * s, 0.12, 0.1], 0.06), S.limb([0.42 * s, 0.12, 0.1], [0.5 * s, 0.6, 0.05], 0.055, 0.035)), skin)); o.add(arm); o.sway(arm, [0, 0, 0.16 * s]); }
  const st = o.k.cookie(star(5, 0.13, 0.06), 0.05, o.glow('#ffe27a', 0.6), [0, 2.1, 0.38]); o.add(st);
} });
export default [flauderling, flederwisch, raupion, kokolux, lumotte, zirpel, fidelzirp, quaekchen, quakkord, munkel, schattenschnurr, kohlibri, kolibrand, schnecksel, kristallux, schirmel, quallerina].flat();
