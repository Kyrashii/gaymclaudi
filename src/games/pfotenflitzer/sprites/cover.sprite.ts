import { S, THREE, seeded, sheet, star, type Kit } from '@sprites';

const { sin, cos, PI } = Math;

/** One racer in a soapbox. +z is the front. */
function kart(k: Kit, o: { box: string; trim: string; fur: string; belly: string; stripe?: string; ear?: 'cat'; beak?: boolean; scarf: string }) {
  const paint = k.mat(o.box), trim = k.mat(o.trim), wheel = k.mat('#4a3b52'), hub = k.mat('#fff0d0'), fur = k.mat(o.fur), belly = k.mat(o.belly), stripe = k.mat(o.stripe ?? o.fur), dark = k.mat('#2b1d33', { flat: true, weight: 4 }), pink = k.mat('#ff9aa8', { weight: 2 }), scarf = k.mat(o.scarf);
  const car = k.group([0, 0.42, 0]);
  car.add(k.sdf(S.melt(0.25, S.egg(0, 0.18, 0.55, 0.62, 0.42, 0.95), S.egg(0, 0.2, -0.55, 0.78, 0.5, 0.72)), (x, y, z) => (Math.abs(x) < 0.16 && z > 0.1 ? trim : y < -0.02 ? trim : paint), [[-1, -0.5, -1.5], [1, 0.9, 1.7]], 0.06));
  car.add(k.ball(0.13, k.mat('#fff2a8', { glow: 1 }), [0.36, 0.28, 1.28]), k.ball(0.13, k.mat('#fff2a8', { glow: 1 }), [-0.36, 0.28, 1.28]));
  const wheels = ([[0.82, 0.8], [-0.82, 0.8], [0.9, -0.72], [-0.9, -0.72]] as const).map(([x, z]) => { const t = k.tube(0.4, 0.4, 0.3, wheel, [0, -0.15, 0], 18), h = k.tube(0.2, 0.2, 0.36, hub, [0, -0.18, 0], 10), bolt = k.box(0.34, 0.38, 0.1, wheel, [0, 0, 0]), spin = k.group([0, 0, 0], t, h, bolt), g = k.group([x, 0, z], spin); g.rotation.z = PI / 2; car.add(g); return spin; });
  const body = k.group([0, 0.45, -0.35]); car.add(body);
  body.add(k.sdf(S.egg(0, 0.25, 0, 0.46, 0.5, 0.42), (_x, y, z) => (z > 0.18 && y < 0.5 ? belly : fur), [[-0.7, -0.4, -0.7], [0.7, 0.9, 0.7]], 0.06), k.torus(0.36, 0.11, scarf, [0, 0.6, 0]));
  for (const s of [-1, 1]) body.add(k.ball(0.16, belly, [0.34 * s, 0.32, 0.5]));
  const head = k.group([0, 1.12, 0.05]); body.add(head);
  head.add(k.sdf(S.egg(0, 0, 0, 0.76, 0.64, 0.64), (x, y, z) => (o.ear ? (y > 0.02 + Math.abs(x + 0.05) * -0.35 + (Math.abs(x) < 0.16 ? 0.3 : 0) ? (x < 0 ? stripe : fur) : belly) : z > 0.3 && y < -0.08 && Math.abs(x) < 0.42 ? belly : y > 0.3 && Math.abs(Math.abs(x) - 0.2) < 0.07 ? stripe : Math.abs(x) < 0.06 && y > 0.25 ? stripe : fur), [[-0.95, -0.8, -0.8], [0.95, 0.8, 0.85]], 0.055));
  for (const s of [-1, 1]) {
    head.add(k.ball(0.115, dark, [0.29 * s, 0.03, 0.56], [0.9, 1.25, 0.5]), k.ball(0.1, pink, [0.5 * s, -0.17, 0.46], [1, 0.6, 0.4]));
    if (o.ear) { const e = k.group([0.46 * s, 0.5, 0], k.tube(0.26, 0.02, 0.48, s < 0 ? stripe : fur, [0, -0.05, 0], 12), k.tube(0.14, 0.01, 0.34, pink, [0, -0.02, 0.1], 10)); e.rotation.z = -0.32 * s; head.add(e); }
  }
  if (o.beak) head.add(k.ball(0.17, k.mat('#ff9a3c', { weight: 2 }), [0, -0.1, 0.62], [1.1, 0.6, 0.8]), k.ball(0.12, fur, [0, 0.66, 0]), k.ball(0.08, fur, [0.08, 0.78, 0.02]));
  else head.add(k.ball(0.06, k.mat('#d9606e', { weight: 3 }), [0, -0.1, 0.64]));
  const tail = k.group([0, 0.75, -0.6]); const flag = k.cookie([[0, 0], [0.9, 0.12], [0.62, -0.13], [0.9, -0.4], [0, -0.3]], 0.05, scarf); flag.rotation.y = PI / 2; tail.add(flag); body.add(tail);
  return { car, wheels, body, head, tail };
}

/** The compartment on the home page: Krümel drifts around the bend, Pips right behind. */
export default sheet({
  name: 'cover', standalone: true, scale: 17.5, canvas: 128, pitch: 26, centerY: 1.75, clips: { idle: { frames: 6, fps: 8 } }, outline: 'none', light: [0.45, 0.72, 0.52],
  build(k) {
    const root = k.group(), rnd = seeded(9);
    const sky = k.mat('#6cc7ee', { flat: true, soft: true }), sky2 = k.mat('#9adcf3', { flat: true, soft: true }), sky3 = k.mat('#cdeff2', { flat: true, soft: true }), ray = k.mat('#ffe58c', { flat: true, soft: true }), white = k.mat(['#c9def3', '#e4effa', '#ffffff', '#ffffff', '#ffffff'], { soft: true });
    root.add(k.geo(new THREE.PlaneGeometry(22, 20, 90, 90), (_x, y) => (y > 2.2 ? sky : y > 1.3 ? sky2 : sky3), [0, 1, -9]));
    root.add(k.ball(0.8, ray, [2.1, 1.75, -7], [1, 1, 0.2]));
    const clouds = ([[-2.3, 2.35, 0.8], [0.6, 2.75, 0.55]] as const).map(([x, y, s]) => { const g = k.group([x, y, -6.5], k.sdf(S.melt(0.15, S.ball(0, 0, 0, 0.55), S.ball(0.65, -0.1, 0, 0.4), S.ball(-0.65, -0.12, 0, 0.42)), white, [[-1.3, -0.7, -0.7], [1.3, 0.7, 0.7]], 0.07)); g.scale.setScalar(s); root.add(g); return g; });
    const grass = k.mat(['#4a9a5a', '#62b45f', '#7fcb66', '#9bdc72', '#bdea8a'], { soft: true }), hill = k.mat(['#4fa589', '#62b993', '#7fcfa0', '#97dcab', '#b4e8bb'], { soft: true }), road = k.mat(['#a98a7a', '#c4a287', '#dcbf98', '#ead2ac', '#f4e2c0'], { soft: true }), red = k.mat('#ff6f6a', { soft: true }), cream = k.mat('#fff3da', { soft: true }), line = k.mat('#fff3da', { soft: true });
    root.add(k.sdf(S.melt(0.6, S.egg(-3.2, -1.4, -5, 3.2, 2.6, 2), S.egg(1.2, -1.7, -5.4, 3, 2.5, 2), S.egg(4.4, -1.6, -5, 2.4, 2.8, 2)), hill, [[-6.6, -4, -7.4], [6.8, 1.4, -2.8]], 0.14));
    // The road bends around a centre far to the right.
    const paint = (x: number, _y: number, z: number) => { const r = Math.hypot(x - 7.2, z + 2.6), a = Math.atan2(z + 2.6, x - 7.2), d = r - 7.1, e = Math.abs(d); return e < 1.75 ? (e < 0.1 && ((a * 7) % 1 + 1) % 1 < 0.5 ? line : road) : e < 2.12 ? (((a * 9) % 1 + 1) % 1 < 0.5 ? red : cream) : grass; };
    root.add(k.sdf(S.egg(0, -2.6, 0, 9, 2.6, 7), paint, [[-6.6, -4.4, -5], [6.6, 0.3, 5]], 0.075));
    const bark = k.mat('#8a5f4a'), leaf = k.mat('#4fae62'), leaf2 = k.mat('#8fd573');
    for (const [x, z, s] of [[-3.4, -3, 1.05], [3.3, -3.4, 0.95], [4.2, -1.2, 1.1]]) {
      const t = k.group([x, -0.3, z], k.tube(0.16, 0.2, 1, bark)), puffs = Array.from({ length: 7 }, () => S.ball((rnd() - 0.5) * 1.1, 1.35 + rnd() * 0.8, (rnd() - 0.5) * 0.9, 0.4 + rnd() * 0.15));
      t.add(k.sdf(S.melt(0.12, ...puffs), (a, b, c) => (sin(a * 8) * sin(b * 9) * sin(c * 8) > 0.35 ? leaf2 : leaf), [[-1.4, 0.6, -1.3], [1.4, 3, 1.3]], 0.08)); t.scale.setScalar(s); root.add(t);
    }
    const bloom = [k.mat('#ffffff', { weight: 2 }), k.mat('#ff9dbd', { weight: 2 }), k.mat('#ffe27a', { weight: 2 })];
    for (let i = 0; i < 30; i++) { const x = rnd() * 7 - 3.5, z = rnd() * 6 - 3; if (paint(x, 0, z) !== grass) continue; root.add(k.ball(0.09, bloom[i % 3], [x, -2.6 + 2.6 * Math.sqrt(Math.max(0, 1 - (x / 9) ** 2 - (z / 7) ** 2)) + 0.08, z])); }

    const cat = kart(k, { box: '#ff7f6e', trim: '#fff0d0', fur: '#f39a4e', belly: '#fff3df', stripe: '#8a5a48', ear: 'cat', scarf: '#3fb8a8' }), chick = kart(k, { box: '#58b4e8', trim: '#fff0d0', fur: '#ffd95e', belly: '#ffe998', beak: true, scarf: '#ff7f9e' });
    cat.car.position.set(0.1, 0.38, 1.15); cat.car.rotation.y = 0.62; cat.car.scale.setScalar(1.22); chick.car.position.set(-1.75, 0.22, -1.5); chick.car.rotation.y = 0.35; chick.car.scale.setScalar(0.88); root.add(cat.car, chick.car);
    const spark = [k.mat('#6fd4ff', { flat: true, glow: 1, soft: true }), k.mat('#ffffff', { flat: true, glow: 1, soft: true }), k.mat('#ffd35c', { flat: true, glow: 1, soft: true })];
    const sparks = Array.from({ length: 12 }, (_, i) => { const m = i % 3 ? k.ball(0.1, spark[i % 3], [0, 0, 0]) : k.cookie(star(4, 0.2, 0.08), 0.05, spark[0]); root.add(m); return { m, s: i % 2 ? 1 : -1, o: i / 12 }; });
    const dust = Array.from({ length: 8 }, (_, i) => { const m = k.ball(0.26, white, [0, 0, 0]); root.add(m); return { m, o: i / 8 }; });
    const coin = k.group([1.95, 0.75, 1.7], k.tube(0.3, 0.3, 0.1, k.mat('#ffc93c'), [0, -0.05, 0], 18)); coin.children[0].rotation.x = PI / 2; root.add(coin);
    return {
      root,
      pose({ a, t }) {
        for (const [c, o] of [[cat, 0], [chick, 2]] as const) { c.wheels.forEach((w) => { w.rotation.y = a / 2 + o; }); c.car.position.y = (c === cat ? 0.38 : 0.22) + Math.abs(sin(a + o)) * 0.05; c.car.rotation.z = c === cat ? -0.09 : 0; c.body.rotation.z = sin(a + o) * 0.05 + (c === cat ? 0.1 : 0); c.head.rotation.y = c === cat ? -0.32 : -0.1; c.head.rotation.z = sin(a + o + 1) * 0.06; c.tail.rotation.y = sin(a * 1 + o) * 0.35; }
        const back = (s: number) => { const y = 0.62; return new THREE.Vector3(0.1 + (-0.9 * sin(y) + 0.95 * s * cos(y)) * 1.22, 0.1, 1.15 + (-0.9 * cos(y) - 0.95 * s * sin(y)) * 1.22); };
        sparks.forEach(({ m, s, o }, i) => { const u = (t + o) % 1, p = back(s); m.position.set(p.x - u * 1.1 + sin(i * 9) * 0.35, 0.15 + sin(u * PI) * (0.6 + (i % 4) * 0.18), p.z - u * 0.7 + cos(i * 7) * 0.3); m.scale.setScalar((1.15 - u) * (i % 3 ? 0.1 : 1)); });
        dust.forEach(({ m, o }, i) => { const u = (t + o) % 1, p = back(i % 2 ? 1 : -1); m.position.set(p.x - 0.4 - u * 1.5, 0.12 + u * 0.45, p.z - 0.4 - u * 0.9 + sin(i * 5) * 0.2); m.scale.setScalar(((0.45 + u) * (1 - u) * 1.6 + 0.02) * 0.34); });
        clouds.forEach((c, i) => { c.position.y = [2.35, 2.75][i] + sin(a + i) * 0.04; }); coin.rotation.y = a / 2;
      },
    };
  },
});
