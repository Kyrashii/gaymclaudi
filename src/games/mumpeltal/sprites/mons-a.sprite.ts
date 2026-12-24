import { Mo, S, mon, sin, cos, PI, abs, hypot, type V } from './mo';
import { bloom, flame, fluff, foam, leaf, swirl, water, wing } from './bits';

/* ------------------------------------------------ Tulpino: a dormouse that wears a tulip */
const dormouse = (o: Mo, c: { fur: string; belly: string; body: number; head: number; eyes: 'big' | 'sleepy' }) => {
  const fur = o.m(c.fur), belly = o.m(c.belly), dark = o.m('#6d4a5c'), b = c.body, h = c.head;
  const body = S.melt(0.2, S.egg(0, 0.5 * b, 0, 0.5 * b, 0.5 * b, 0.45 * b), S.ball(0, 0.36 * b, 0.05, 0.46 * b));
  o.add(o.sdf(body, (x, y, z) => (z > 0.18 * b && hypot(x, y - 0.42 * b) < 0.4 * b ? belly : fur)));
  const skull = S.melt(0.18, S.egg(0, 0, 0, 0.68 * h, 0.56 * h, 0.58 * h), S.egg(0, -0.14 * h, 0.4 * h, 0.27 * h, 0.18 * h, 0.22 * h));
  const head = o.group([0, 0.92 * b + 0.42 * h, 0.06]); o.add(head);
  head.add(o.sdf(skull, (_x, y, z) => (y < 0.02 && z > 0.24 * h ? belly : fur)));
  o.face(head, skull, { x: 0.58, y: 0.08, r: 0.15 * h, iris: '#7c5bb0', look: c.eyes, lid: c.fur, mouthY: -0.34 });
  head.add(o.ball(0.055, dark, [0, -0.06 * h, 0.62 * h], [1.2, 0.9, 0.7]));
  for (const s of [-1, 1]) { const e = o.group([0.5 * h * s, 0.4 * h, -0.05], o.ball(0.24 * h, fur, [0, 0, 0], [1, 1, 0.5]), o.ball(0.15 * h, o.m('#f2a5ad'), [0, -0.01, 0.09 * h], [1, 1, 0.4])); head.add(e); o.sway(e, [0, 0, 0.05 * s], 1); }
  o.feet(dark, [[0.24 * b, 0.1, 0.14]], 0.16 * b);
  for (const s of [-1, 1]) { const a = o.group([0.4 * b * s, 0.62 * b, 0.2 * b], o.sdf(S.limb([0, 0, 0], [-0.08 * s, -0.14 * b, 0.22 * b], 0.12 * b, 0.1 * b), fur)); o.add(a); o.sway(a, [0.1, 0, 0], s); }
  const tail = o.group([0, 0.3 * b, -0.36 * b], o.sdf(S.melt(0.15, S.limb([0, 0, 0], [0, 0.1, -0.4 * b], 0.1, 0.2 * b), S.limb([0, 0.1, -0.4 * b], [0, 0.6 * b, -0.6 * b], 0.22 * b, 0.13)), fur)); o.add(tail); o.sway(tail, [0, 0.2, 0]);
  return { head, h, b };
};
const tulpino = mon({ id: 'tulpino', build(o) {
  const { head } = dormouse(o, { fur: '#d9a679', belly: '#fff0d8', body: 0.88, head: 1, eyes: 'big' });
  const hat = o.group([0, 0.4, -0.08]); hat.rotation.x = -0.14; head.add(hat);
  hat.add(bloom(o, 6, '#ef6f8e', 0.27, 0.62, -0.02, 0.34, '#ffd36b'), o.sdf(S.egg(0, 0.02, 0, 0.5, 0.14, 0.48), o.m('#6fb55c')));
  const l = leaf(o, '#6fb55c', 0.5, 0.17); l.position.set(0.42, 0.02, 0); l.rotation.z = -1.5; hat.add(l); o.sway(hat, [0.04, 0, 0.05]);
} });
const schlummertulp = mon({ id: 'schlummertulp', size: 1.02, build(o) {
  const { head } = dormouse(o, { fur: '#c98f6b', belly: '#ffeccf', body: 1.08, head: 1.05, eyes: 'sleepy' });
  const hat = o.group([0, 0.36, -0.1]); hat.rotation.x = -0.18; head.add(hat);
  hat.add(bloom(o, 6, '#d95c93', 0.3, 0.7, 0.26, 0.36, '#ffd36b'), bloom(o, 5, '#f38bb0', 0.22, 0.62, -0.08, 0.2));
  // Leaves worn like a cape.
  for (const [x, r] of [[-0.42, 0.5], [0, 0], [0.42, -0.5]] as const) { const l = leaf(o, '#5aa55e', 1.0, 0.3); l.position.set(x, 1.0, -0.3); l.rotation.set(PI + 0.5, 0, -r); o.add(l); o.sway(l, [0.06, 0, 0], x); }
  o.sway(hat, [0.04, 0, 0.05]);
} });
const morphelia = mon({ id: 'morphelia', size: 1.06, build(o) {
  const { head } = dormouse(o, { fur: '#b77a6c', belly: '#ffe9d2', body: 1.2, head: 1.1, eyes: 'sleepy' });
  const crown = o.group([0, 0.42, -0.12]); head.add(crown);
  crown.add(bloom(o, 7, '#8e4fae', 0.28, 0.74, 0.5, 0.36, '#ffcf70'), bloom(o, 6, '#c86ac0', 0.25, 0.66, 0.16, 0.26, '#ffcf70'), bloom(o, 5, '#f29ac6', 0.17, 0.5, -0.1, 0.13)); o.sway(crown, [0.03, 0, 0.04]);
  // A gown of petals and a dozing lamp of pollen.
  const gown = bloom(o, 9, '#d06ab4', 0.34, 0.95, PI - 0.55, 0.34, '#f3a7cf'); gown.position.y = 1.06; o.add(gown);
  const belt = bloom(o, 8, '#5aa55e', 0.2, 0.42, PI - 0.7, 0.42); belt.position.y = 1.12; o.add(belt);
  for (let i = 0; i < 5; i++) { const b = o.ball(0.075, o.glow('#ffe58a', 1)); o.add(b); o.on(({ a }) => b.position.set(cos(a + i * 1.257) * 0.98, 1.5 + sin(a + i * 2.2) * 0.35, sin(a + i * 1.257) * 0.9)); }
} });

/* ------------------------------------------------ Glühmster: embers in the cheeks */
const hamster = (o: Mo, c: { fur: string; back: string; belly: string; b: number; stage: number }) => {
  const { b } = c, fur = o.m(c.fur), back = o.m(c.back), belly = o.m(c.belly), ember = o.m(['#e2572b', '#ff8a34', '#ffb347', '#ffe07a', '#fff6c8'], { glow: 0.85, weight: 1.5, soft: true });
  const f = S.melt(0.22, S.egg(0, 0.62 * b, 0, 0.66 * b, 0.62 * b, 0.56 * b), S.egg(0, 0.98 * b, 0.05, 0.62 * b, 0.46 * b, 0.52 * b));
  const cheeks = S.mirror(S.ball(0.46 * b, 0.82 * b, 0.32 * b, 0.27 * b)), all = S.melt(0.12, f, cheeks);
  o.add(o.sdf(all, (x, y, z) => (cheeks(x, y, z) < 0.03 && z > 0.36 * b ? ember : z > 0.2 * b && y < 0.86 * b && abs(x) < 0.45 * b ? belly : z < 0.05 * b || y > 1.24 * b + abs(x) * 0.3 ? back : fur)));
  o.face(o.root, all, { from: [0, 1.0 * b, 0], x: 0.4, y: 0.16, r: 0.14 * b, iris: '#ff9a3a', blush: null, mouth: 'cat', mouthY: -0.2, mouthR: 0.06, look: c.stage > 1 ? 'brave' : 'big', lid: c.fur });
  o.add(o.ball(0.06 * b, o.m('#5b2c33'), [0, 1.0 * b, 0.56 * b], [1.2, 0.9, 0.7]));
  for (const s of [-1, 1]) { const e = o.group([0.44 * b * s, 1.36 * b, -0.02], o.ball(0.19 * b, back, [0, 0, 0], [1, 1, 0.55]), o.ball(0.11 * b, o.m('#f2a08f'), [0, 0, 0.08 * b], [1, 1, 0.5])); o.add(e); o.sway(e, [0, 0, 0.08 * s]); }
  o.feet(o.m('#7a3f38'), [[0.3 * b, 0.1, 0.2 * b]], 0.17 * b);
  for (const s of [-1, 1]) { const a = o.group([0.5 * b * s, 0.66 * b, 0.32 * b], o.sdf(S.limb([0, 0, 0], [-0.16 * b * s, -0.04, 0.2 * b], 0.11 * b, 0.1 * b), o.m('#7a3f38'))); o.add(a); o.sway(a, [0.12, 0, 0], s); }
  return { ember, back, b };
};
const gluehmster = mon({ id: 'gluehmster', build(o) {
  hamster(o, { fur: '#f3a657', back: '#c8643c', belly: '#fff0d6', b: 0.98, stage: 1 });
  const t = o.group([0, 0.4, -0.55], flame(o, 0.42, 0.15)); t.rotation.x = -0.5; o.add(t); o.sway(t, [0.2, 0.3, 0.2]);
} });
const schmorster = mon({ id: 'schmorster', size: 1.02, build(o) {
  const { b } = hamster(o, { fur: '#ee8f45', back: '#a8483a', belly: '#ffe8c4', b: 1.2, stage: 2 });
  for (const [x, h, z] of [[0, 0.75, 0], [-0.26, 0.5, -0.05], [0.26, 0.5, -0.05]] as V[]) { const t = o.group([x, 1.32 * b, z - 0.06], flame(o, h, 0.16)); t.rotation.set(-0.35, 0, -x * 1.2); o.add(t); o.sway(t, [0.12, 0, 0.12], x * 6); }
  const t = o.group([0, 0.45, -0.66], flame(o, 0.7, 0.2)); t.rotation.x = -0.6; o.add(t); o.sway(t, [0.2, 0.3, 0.2]);
} });
const kaminster = mon({ id: 'kaminster', size: 1.04, build(o) {
  const { b } = hamster(o, { fur: '#e27a3c', back: '#83373b', belly: '#ffdcae', b: 1.42, stage: 3 });
  // A chimney of bricks on the back and a grate for a belly.
  const brick = o.m('#a5504a'), mortar = o.m('#e3b494'), hot = o.m(['#c9452a', '#ff7f33', '#ffb13f', '#ffe27a', '#fff6c8'], { glow: 1, soft: true });
  const wall = (x: number, y: number, z: number) => (((y + 1) * 4.2) % 1 < 0.2 || ((x + z) * 2.6 + (Math.floor((y + 1) * 4.2) % 2) * 0.5 + 9) % 1 < 0.13 ? mortar : brick);
  const st = o.group([0, 1.05 * b, -0.52 * b], o.sdf(S.box(0, 0.35, 0, 0.31, 0.58, 0.28, 0.03), wall), o.k.box(0.8, 0.17, 0.74, o.m('#6d3b44'), [0, 0.98, 0])); st.rotation.x = -0.16; o.add(st);
  const fl = o.group([0, 1.02, 0], flame(o, 0.85, 0.27)); st.add(fl); o.sway(fl, [0.1, 0.4, 0.14]);
  const grate = o.group([0, 0.5 * b, 0.5 * b], o.ball(0.34, hot, [0, 0, 0], [1.1, 0.9, 0.3])); for (const x of [-0.2, 0, 0.2]) grate.add(o.k.box(0.055, 0.56, 0.08, o.m('#4b2a38', { weight: 2 }), [x, 0, 0.1])); o.add(grate);
} });

/* ------------------------------------------------ Pfützli: a hippo with a bath on its back */
const hippo = (o: Mo, c: { skin: string; belly: string; b: number; look: 'big' | 'brave' }) => {
  const { b } = c, skin = o.m(c.skin), belly = o.m(c.belly), f = S.melt(0.25, S.egg(0, 0.62 * b, -0.12 * b, 0.62 * b, 0.5 * b, 0.72 * b), S.ball(0, 0.6 * b, 0.2 * b, 0.45 * b));
  o.add(o.sdf(f, (_x, y) => (y < 0.42 * b ? belly : skin)));
  const head = o.group([0, 0.98 * b, 0.5 * b]); o.add(head);
  const sk = S.melt(0.2, S.egg(0, 0.1 * b, 0, 0.5 * b, 0.42 * b, 0.42 * b), S.egg(0, -0.12 * b, 0.36 * b, 0.46 * b, 0.27 * b, 0.32 * b));
  head.add(o.sdf(sk, (_x, y, z) => (z > 0.24 * b && y < 0.1 * b ? belly : skin)));
  o.face(head, sk, { from: [0, 0.2 * b, 0], x: 0.62, y: 0.16, r: 0.135 * b, iris: '#3f78c9', mouth: 'smile', mouthY: -0.62, mouthR: 0.13 * b, cheekX: 0.95, cheekY: 0.5, look: c.look, lid: c.skin });
  for (const s of [-1, 1]) {
    head.add(o.ball(0.045 * b, o.m('#31507f', { weight: 3 }), [0.16 * b * s, 0.02 * b, 0.66 * b]));
    const e = o.group([0.36 * b * s, 0.46 * b, -0.08], o.ball(0.14 * b, skin, [0, 0, 0], [0.9, 1.1, 0.6]), o.ball(0.08 * b, o.m('#f4a3b5'), [0, 0, 0.07 * b], [0.9, 1.1, 0.5])); head.add(e); o.sway(e, [0, 0, 0.18 * s], 0.5);
  }
  o.on(({ a, clip }, act) => { head.rotation.x = (clip === 'walk' ? 0.05 : 0.03) * sin(a) - act * 0.25; });
  o.feet(skin, [[0.36 * b, 0.17 * b, 0.32 * b], [0.36 * b, 0.17 * b, -0.45 * b]], 0.21 * b, [1, 1, 1.05]);
  const t = o.group([0, 0.75 * b, -0.8 * b], o.sdf(S.limb([0, 0, 0], [0, 0.12, -0.14], 0.07, 0.05), skin)); o.add(t); o.sway(t, [0, 0.6, 0]);
  return { head, b };
};
const pfuetzli = mon({ id: 'pfuetzli', build(o) {
  const { head } = hippo(o, { skin: '#74a9e6', belly: '#cfe6fb', b: 1.02, look: 'big' });
  const cap = foam(o, [[0, 0, 0, 0.21], [0.2, -0.04, 0.02, 0.15], [-0.2, -0.04, 0, 0.16], [0.05, 0.18, -0.04, 0.13], [-0.06, 0.02, 0.17, 0.13]]); cap.position.set(0, 0.56, -0.04); head.add(cap); o.sway(cap, [0.05, 0, 0.06]);
  o.add(o.ball(0.36, water(o), [0, 1.07, -0.28], [1, 0.25, 1.05]));
} });
const tuempelo = mon({ id: 'tuempelo', size: 1.02, build(o) {
  const { head } = hippo(o, { skin: '#5c8fdc', belly: '#bfe0f8', b: 1.24, look: 'big' });
  const ring = o.k.torus(0.46, 0.13, o.m('#7db7f0'), [0, 1.32, -0.34]); ring.rotation.x = PI / 2; o.add(ring, o.ball(0.44, water(o), [0, 1.34, -0.34], [1, 0.22, 1]));
  const pad = o.group([0.1, 1.46, -0.42], o.sdf(S.cut(S.egg(0, 0, 0, 0.27, 0.05, 0.27), S.limb([0, 0, 0], [0.4, 0, 0.3], 0.03, 0.14)), o.m('#6cc06a')), bloom(o, 6, '#ffb3cf', 0.08, 0.24, 0.5, 0.03)); o.add(pad); o.on(({ a }) => { pad.position.x = 0.08 * sin(a); });
  const cap = foam(o, [[0, 0, 0, 0.23], [0.24, -0.05, 0, 0.17], [-0.24, -0.05, 0, 0.17], [0, 0.2, 0, 0.15]]); cap.position.set(0, 0.64, -0.06); head.add(cap);
} });
const flutpotam = mon({ id: 'flutpotam', size: 1.06, build(o) {
  const { head, b } = hippo(o, { skin: '#4a73c6', belly: '#a9d6f5', b: 1.46, look: 'brave' });
  const st = o.m('#9fb0cf'), rim = o.k.torus(0.62, 0.15, st, [0, 1.52, -0.4]); rim.rotation.x = PI / 2; o.add(rim, o.ball(0.58, water(o), [0, 1.56, -0.4], [1, 0.2, 1]));
  // A fountain that never stops.
  const jet = o.group([0, 1.6, -0.4], o.sdf(S.melt(0.1, S.limb([0, 0, 0], [0, 0.85, 0], 0.1, 0.12), S.egg(0, 0.95, 0, 0.34, 0.13, 0.34)), water(o))); o.add(jet); o.on(({ a }) => jet.scale.set(1, 1 + 0.1 * sin(a), 1));
  for (let i = 0; i < 8; i++) { const d = o.ball(0.085, water(o)); jet.add(d); o.on(({ t }) => { const q = (t + i / 8) % 1, r = 0.22 + q * 0.42; d.position.set(cos(i * 0.785) * r, 1 + 0.35 * q - 1.35 * q * q, sin(i * 0.785) * r); }); }
  const crown = o.group([0, 0.44 * b, -0.02], o.k.tube(0.3, 0.36, 0.2, o.m('#ffd05a', { weight: 1.4 }), [0, 0, 0], 20)); for (let i = 0; i < 6; i++) crown.add(o.k.tube(0.1, 0.01, 0.2, o.m('#ffd05a', { weight: 1.4 }), [cos(i * 1.047) * 0.3, 0.18, sin(i * 1.047) * 0.3], 8), o.ball(0.055, o.m('#7be0f5', { weight: 3 }), [cos(i * 1.047) * 0.3, 0.42, sin(i * 1.047) * 0.3])); head.add(crown);
} });

/* ------------------------------------------------ Pusteling and Löwenzahm */
const pusteling = mon({ id: 'pusteling', hover: 0.12, build(o) {
  const skin = o.m('#fff3cf'), f = S.egg(0, 0.75, 0, 0.52, 0.5, 0.48);
  o.add(o.sdf(f, (_x, y) => (y < 0.42 ? o.m('#9ccf6e') : skin)));
  o.face(o.root, f, { from: [0, 0.75, 0], x: 0.45, y: 0.04, r: 0.13, iris: '#c78a2e', mouth: 'o', mouthR: 0.06, mouthY: -0.22 });
  const h = fluff(o, 60, 0.5, 0.26, '#ffffff', '#e9e2c0', (d) => d.y > -0.1 && !(d.z > 0.42 && d.y < 0.62), 0.105); h.position.y = 0.78; o.add(h); o.sway(h, [0.03, 0, 0.06]);
  o.feet(o.m('#7fae55'), [[0.2, 0.14, 0.05]], 0.13);
  for (const s of [-1, 1]) { const l = leaf(o, '#7fc05f', 0.5, 0.15); l.position.set(0.42 * s, 0.6, 0.05); l.rotation.z = -1.9 * s; o.add(l); o.sway(l, [0, 0, 0.3 * s]); }
} });
const loewenzahm = mon({ id: 'loewenzahm', size: 1.05, build(o) {
  const fur = o.m('#eec06a'), belly = o.m('#fff0cc'), body = S.melt(0.25, S.egg(0, 0.82, -0.3, 0.46, 0.42, 0.7), S.ball(0, 0.88, 0.25, 0.46));
  o.add(o.sdf(body, (_x, y) => (y < 0.62 ? belly : fur)));
  for (const [x, z] of [[0.27, 0.35], [0.27, -0.72]] as const) for (const s of [-1, 1]) o.add(o.sdf(S.limb([x * s, 0.75, z], [x * s, 0.2, z], 0.17, 0.14), fur));
  o.feet(belly, [[0.27, 0.12, 0.42], [0.27, 0.12, -0.66]], 0.18);
  const head = o.group([0, 1.5, 0.52]); o.add(head);
  const sk = S.melt(0.15, S.egg(0, 0, 0, 0.5, 0.44, 0.42), S.mirror(S.ball(0.11, -0.14, 0.36, 0.14))); head.add(o.sdf(sk, (x, y, z) => (z > 0.3 && y < 0 && abs(x) < 0.28 ? belly : fur)));
  o.face(head, sk, { x: 0.6, y: 0.14, r: 0.12, iris: '#5e9a3a', mouth: 'cat', mouthY: -0.42, mouthR: 0.07, look: 'brave', lid: '#eec06a' }); head.add(o.ball(0.08, o.m('#8a4a3a'), [0, -0.03, 0.48], [1.2, 0.8, 0.7]));
  // The mane is a dandelion: yellow rays, white seeds behind.
  const rays = o.group(); for (let r = 0; r < 2; r++) for (let i = 0; i < 18; i++) { const p = o.sdf(S.egg(0, 0.62 - r * 0.06, 0, 0.1, 0.32, 0.06), o.m(r ? '#ffd23f' : '#f7a92b')); p.rotation.set(0, 0, ((i + r * 0.5) / 18) * PI * 2); const w = o.group([0, 0, -0.12 + r * 0.12], p); rays.add(w); } head.add(rays); o.on(({ a }) => { rays.rotation.z = sin(a) * 0.04; rays.scale.setScalar(1 + 0.02 * sin(a)); });
  const seeds = fluff(o, 40, 0.62, 0.34, '#ffffff', '#efe6c4', (d) => d.z < -0.15, 0.1); head.add(seeds);
  const tail = o.group([0, 1.0, -0.95], o.sdf(S.limb([0, 0, 0], [0, 0.42, -0.42], 0.08, 0.06), o.m('#8fbf5e')), fluff(o, 26, 0.02, 0.24, '#ffffff', '#efe6c4', () => true, 0.09)); tail.children[1].position.set(0, 0.5, -0.5); o.add(tail); o.sway(tail, [0, 0.35, 0]);
} });

/* ------------------------------------------------ Zwirp and Orkauz */
const zwirp = mon({ id: 'zwirp', build(o) {
  const f = S.melt(0.2, S.egg(0, 0.72, 0, 0.6, 0.58, 0.54), S.limb([0, 0.55, -0.4], [0, 0.68, -0.72], 0.18, 0.08)), top = o.m('#7ec4c1'), belly = o.m('#f7fbe9');
  o.add(o.sdf(f, (x, y, z) => (z > 0.02 && hypot(x * 0.95, y - 0.55) < 0.48 ? belly : top)));
  o.face(o.root, f, { from: [0, 0.8, 0], x: 0.42, y: 0.16, r: 0.14, iris: '#2f8f8a', mouth: 'none', cheekY: 0.3 });
  const beak = o.k.tube(0.1, 0.01, 0.2, o.m('#ffb347', { weight: 2 }), [0, 0.8, 0.5], 12); beak.rotation.x = PI / 2 + 0.15; o.add(beak); o.on((_p, act) => beak.scale.set(1 + act * 0.5, 1, 1 + act * 0.5));
  const c = o.group([0, 1.44, 0.05], swirl(o, '#3f9a9c', 0.2)); o.add(c); o.sway(c, [0, 0.2, 0.2]);
  o.flap(() => wing(o, '#5fb0b0', '#3a8791', 0.5, 0.17), [0.5, 0.76, -0.02], 0.35);
  o.feet(o.m('#f29a3f'), [[0.2, 0.08, 0.1]], 0.12, [0.9, 0.5, 1.4]);
} });
const orkauz = mon({ id: 'orkauz', size: 1.04, build(o) {
  const top = o.m('#5a7fae'), belly = o.m('#eaf1f7'), dark = o.m('#3f5787'), f = S.melt(0.25, S.egg(0, 0.92, 0, 0.72, 0.86, 0.62), S.egg(0, 1.6, 0.04, 0.76, 0.56, 0.6));
  o.add(o.sdf(f, (x, y, z) => (z > 0.1 && y < 1.12 ? (sin(x * 13) + sin(y * 15 + abs(x) * 6) > 0.9 ? top : belly) : z > 0.2 && hypot(abs(x) - 0.31, y - 1.62) < 0.36 ? belly : y > 1.9 - abs(x) * 0.3 ? dark : top)));
  o.face(o.root, f, { from: [0, 1.62, 0], x: 0.5, y: 0.02, r: 0.19, iris: '#ffc14f', mouth: 'none', blush: null, look: 'brave', lid: '#3f5787' });
  const beak = o.k.tube(0.12, 0.01, 0.26, o.m('#ffb347', { weight: 2 }), [0, 1.52, 0.56], 12); beak.rotation.x = PI - 0.7; o.add(beak);
  for (const s of [-1, 1]) { const e = o.group([0.5 * s, 2.02, 0], o.sdf(S.melt(0.1, S.limb([0, 0, 0], [0.2 * s, 0.4, -0.05], 0.18, 0.04), S.limb([0, 0, 0], [0.4 * s, 0.22, -0.1], 0.14, 0.04)), dark)); o.add(e); o.sway(e, [0.05, 0, 0.1 * s]); const w = o.group([0.62 * s, 1.2, 0.02], swirl(o, '#bfe3ff', 0.2, 0.05)); w.rotation.y = s * 1.2; o.add(w); }
  o.flap(() => wing(o, '#5a7fae', '#33497a', 1.0, 0.27), [0.62, 1.15, -0.08], 0.3);
  o.feet(o.m('#f29a3f'), [[0.27, 0.1, 0.18]], 0.17, [1, 0.6, 1.4]);
  const t = o.group([0, 0.5, -0.5], o.sdf(S.limb([0, 0, 0], [0, -0.1, -0.5], 0.26, 0.14), dark)); o.add(t); o.sway(t, [0.1, 0.1, 0]);
} });

/* ------------------------------------------------ Kuller and Gerölltier */
const kuller = mon({ id: 'kuller', build(o) {
  const skin = o.m('#e8c7a0'), rock = o.m('#9a93a8'), moss = o.m('#84ad63');
  const f = S.melt(0.2, S.egg(0, 0.48, 0, 0.5, 0.42, 0.55), S.egg(0, 0.52, 0.5, 0.36, 0.32, 0.32), S.limb([0, 0.45, 0.7], [0, 0.42, 0.92], 0.13, 0.08)); o.add(o.sdf(f, skin));
  o.face(o.root, f, { from: [0, 0.55, 0.45], x: 0.8, y: 0.26, r: 0.115, iris: '#6b6f9c', mouthY: -0.35, mouthR: 0.06, mouth: 'smile', cheekX: 1.1, cheekY: 0.4 });
  o.add(o.ball(0.06, o.m('#7a4b55'), [0, 0.45, 1.0]));
  for (let i = 0; i < 4; i++) { const y = 0.56, z = 0.36 - i * 0.29, r = 0.62 - abs(i - 1.3) * 0.055, b = o.sdf(S.cut(S.egg(0, 0, 0, r, r * 0.92, 0.2), S.box(0, -0.62, 0, 1.2, 0.5, 1, 0.02)), (x, yy) => (yy > r * 0.72 && x < 0.12 && i !== 2 ? moss : rock), [0, y, z]); o.add(b); }
  for (const s of [-1, 1]) { const e = o.group([0.24 * s, 0.84, 0.52], o.ball(0.13, skin, [0, 0.06, 0], [0.8, 1.2, 0.5]), o.ball(0.07, o.m('#f0a0a0'), [0, 0.06, 0.06], [0.8, 1.2, 0.5])); o.add(e); o.sway(e, [0, 0, 0.12 * s]); }
  o.feet(o.m('#c39a7e'), [[0.3, 0.1, 0.36], [0.3, 0.1, -0.3]], 0.14);
  const t = o.group([0, 0.42, -0.6], o.sdf(S.limb([0, 0, 0], [0, -0.12, -0.4], 0.12, 0.05), rock)); o.add(t); o.sway(t, [0, 0.3, 0]);
} });
const geroelltier = mon({ id: 'geroelltier', size: 1.06, build(o) {
  const skin = o.m('#d6ab86'), rock = o.m('#7f7d9b'), top = o.m('#6fa35c'), f = S.melt(0.25, S.egg(0, 0.75, -0.1, 0.72, 0.6, 0.85), S.egg(0, 0.82, 0.78, 0.46, 0.4, 0.4), S.limb([0, 0.72, 1.0], [0, 0.66, 1.3], 0.2, 0.13)); o.add(o.sdf(f, skin));
  o.face(o.root, f, { from: [0, 0.88, 0.72], x: 0.85, y: 0.28, r: 0.13, iris: '#5f6aa8', look: 'brave', lid: '#d6ab86', mouthY: -0.4, cheekX: 1.15, cheekY: 0.45 }); o.add(o.ball(0.09, o.m('#6d4250'), [0, 0.7, 1.42]));
  const boulders: V[] = [[0, 1.42, 0.2], [0.45, 1.2, 0.32], [-0.45, 1.2, 0.3], [0, 1.5, -0.32], [0.52, 1.18, -0.2], [-0.52, 1.18, -0.24], [0.3, 1.2, -0.75], [-0.3, 1.2, -0.75], [0.72, 0.8, 0.1], [-0.72, 0.8, 0.1], [0.68, 0.78, -0.45], [-0.68, 0.78, -0.45], [0, 0.9, -1.0]];
  boulders.forEach(([x, y, z], i) => { const r = 0.3 + ((i * 7) % 5) * 0.03, b = o.sdf(S.box(0, 0, 0, r, r * 0.8, r, 0.13), (_x, yy) => (yy > r * 0.62 && i < 7 ? top : rock), [x, y, z]); b.rotation.set(i, i * 1.7, i * 0.6); if (i < 7) b.rotation.set(z * -0.5, 0, x * -0.9); o.add(b); });
  const fl = bloom(o, 5, '#ffd9e6', 0.08, 0.2, 0.9, 0.02); fl.position.set(0.12, 1.72, 0.25); o.add(fl);
  for (const s of [-1, 1]) { const e = o.group([0.34 * s, 1.2, 0.82], o.ball(0.17, skin, [0, 0.05, 0], [0.8, 1.2, 0.5])); o.add(e); o.sway(e, [0, 0, 0.12 * s]); }
  o.feet(o.m('#b0836c'), [[0.46, 0.18, 0.55], [0.46, 0.18, -0.55]], 0.24, [1, 1, 1.1]);
} });

export default [tulpino, schlummertulp, morphelia, gluehmster, schmorster, kaminster, pfuetzli, tuempelo, flutpotam, pusteling, loewenzahm, zwirp, orkauz, kuller, geroelltier].flat();
