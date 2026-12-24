import { S, THREE, seeded, sheet } from '@sprites';
import animals from './animals.sprite';
import houses from './houses.sprite';
import people from './people.sprite';
import plants from './plants.sprite';

const { sin, cos, PI, abs } = Math;
const by = (name: string) => [...people, ...animals, ...houses, ...plants].find((d) => d.name === name)!;

/** The compartment on the home page: Pip between the beds on a bright morning. */
export default sheet({
  name: 'cover', standalone: true, scale: 18.5, canvas: 128, pitch: 24, centerY: 1.7, clips: { idle: { frames: 6, fps: 6 } }, outline: 'none', light: [0.45, 0.72, 0.52],
  build(k) {
    k.mat('#a79fb5'); // The houses take their mortar from the first material.
    const root = k.group(), rnd = seeded(9), flat = (c: string) => k.mat(c, { flat: true, soft: true });
    const [sky, sky2, sky3, cloud, sun, sun2] = ['#6cc3ea', '#8fd6f2', '#bdeaf5', '#ffffff', '#fff0a8', '#ffe27a'].map(flat);
    const grass = k.mat(['#4f9a46', '#6bb552', '#86ca60', '#a4dc72', '#c6ee90'], { soft: true }), far = k.mat(['#4a9a72', '#5fb07e', '#7cc48c', '#9ad69c', '#b8e6ae'], { soft: true }), soil = k.mat('#a06a45', { soft: true }), soil2 = k.mat('#85553a', { soft: true });
    root.add(k.geo(new THREE.PlaneGeometry(20, 20, 80, 80), (_x, y) => (y > 1.9 ? sky : y > 0.9 ? sky2 : sky3), [0, 1, -9]));
    root.add(k.ball(0.8, sun, [2.35, 1.95, -7], [1, 1, 0.1]), k.ball(1.02, sun2, [2.35, 1.95, -7.4], [1, 1, 0.1]));
    const clouds = [[0.35, 2.5, 0.34], [-2.6, 2.75, 0.26]].map(([x, y, s]) => { const g = k.group([x, y, -6.5], k.ball(s, cloud, [0, 0, 0], [1.3, 0.9, 0.2]), k.ball(s * 0.8, cloud, [s * 1.1, -s * 0.15, 0], [1.1, 0.8, 0.2]), k.ball(s * 0.75, cloud, [-s * 1.1, -s * 0.2, 0], [1.1, 0.75, 0.2])); root.add(g); return g; });
    root.add(k.sdf(S.melt(0.6, S.egg(-3.4, -2, -5, 3.6, 2.7, 2), S.egg(3, -2.1, -5.2, 4, 2.5, 2)), far, [[-7.2, -4.8, -7.4], [7.2, 1, -2.8]], 0.12));
    root.add(k.sdf(S.egg(0, -2.05, 0, 7, 2.05, 4.6), (x, _y, z) => (z > 0.55 && z < 3.4 && abs(x) < 3.6 ? (abs((((z - 0.55) * 1.05) % 1) - 0.5) < 0.34 ? soil : soil2) : grass), [[-7.4, -4.4, -4.9], [7.4, 0.3, 4.9]], 0.1));
    const put = (name: string, x: number, z: number, s = 1, yaw = 0, frame = 0, y = -0.03 - x * x * 0.021 - z * z * 0.05) => { const r = by(name).build(k), b = k.group([x, y, z], r.root); b.rotation.y = yaw; b.scale.setScalar(s); r.pose?.({ frame, t: 0, a: 0, clip: 'idle', dir: 0 } as never); root.add(b); return { r, b }; };
    put('hof', -2.0, -2.9, 0.8, 0.35); put('baum-0-sommer', 2.75, -2.1, 0.86); put('baum-2-fruehling', 4, -2.9, 0.9);
    for (const [n, x, z, s] of [['sonnenblume', -2.75, 1, 1.25], ['sonnenblume', -1.95, 0.75, 1.1], ['kuerbis', 2.05, 2.15, 1.35], ['tomate', 2.75, 0.95, 1.2], ['erdbeere', -1.35, 2.15, 1.25], ['erdbeere', -2.35, 2.2, 1.2], ['kuerbis', 0.95, 2.5, 1.1], ['tulpe', 3.3, 2, 1.1]] as const) put(`beet-${n}`, x, z, s, 0, 2);
    const bloom = [k.mat('#ffffff', { weight: 2 }), k.mat('#ffcf4a', { weight: 2 }), k.mat('#ff9dbd', { weight: 2 })];
    for (let i = 0; i < 20; i++) { const x = rnd() * 6.6 - 3.3, z = rnd() * 2.2 - 2; root.add(k.ball(0.075, bloom[i % 3], [x, 0.05 - x * x * 0.021 - z * z * 0.05, z])); }
    const pip = put('pip', 0, 0.8, 1.62, 0.12), hen = put('huhn', 1.95, 0.2, 1.15, -0.7), chick = put('huhn-klein', 1.35, 1.35, 1, -0.3), chick2 = put('huhn-klein', -1.25, 1.3, 0.95, 0.6);
    const wing = k.mat('#ff8fae', { flat: true, weight: 2, soft: true }), fly = k.group([-1.15, 2.05, 1], k.ball(0.13, wing, [-0.1, 0, 0], [1, 1.2, 0.2]), k.ball(0.13, wing, [0.1, 0, 0], [1, 1.2, 0.2])); root.add(fly);
    return {
      root,
      pose(p) {
        pip.r.pose?.({ ...p, clip: 'idle', frame: p.frame % 4 }); hen.r.pose?.({ ...p, clip: 'idle' });
        [chick, chick2].forEach((c, i) => c.r.pose?.({ ...p, clip: 'happy', a: p.a + i * PI }));
        fly.position.set(-1.15 + cos(p.a) * 0.16, 2.0 + sin(p.a) * 0.14, 1); fly.children.forEach((c, i) => (c.rotation.y = (i ? 1 : -1) * (p.frame % 2 ? 1.1 : 0.2)));
        clouds.forEach((c, i) => c.position.setX([0.35, -2.6][i] + sin(p.a) * 0.05));
      },
    };
  },
});
