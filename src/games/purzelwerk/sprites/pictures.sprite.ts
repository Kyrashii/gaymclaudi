import { S, THREE, sheet, star, type Kit, type SheetDef } from '@sprites';
import { DRESS } from '../models/dress';
import { curled, oma, sitting, trinket } from '../models/purzel';
import * as M from '../models/things';
import { TRAY } from '../ui/icons';

const { PI, sin, cos } = Math;
/** Several still pictures in one strip, one per frame. */
const strip = (name: string, size: number, scale: number, makers: ((k: Kit) => THREE.Object3D)[], o: Partial<SheetDef> = {}) => sheet({
  name, standalone: true, canvas: size, scale, pitch: 16, centerY: 0, clips: { idle: { frames: makers.length, fps: 1 } }, ...o,
  build(k) { const all = makers.map((m) => { const g = k.group([0, 0, 0], m(k)); return g; }), root = k.group([0, 0, 0], ...all); return { root, pose: ({ frame }) => all.forEach((g, i) => { g.visible = i === frame; }) }; },
});
const at = (o: THREE.Object3D, s: number, x = 0, y = 0, z = 0) => { o.scale.setScalar(s); o.position.set(x, y, z); return o; };
const tilt = (o: THREE.Object3D, a: number) => { o.rotation.z = a; return o; };

/** The drawer, in the order of ui/icons.ts. */
const teile: Record<(typeof TRAY)[number], (k: Kit) => THREE.Object3D> = {
  brett: (k) => tilt(at(M.plank(k, 3), 0.72), -0.3), leiste: (k) => tilt(at(M.plank(k, 1.8), 0.85), -0.3), pilz: (k) => at(M.mushroom(k).root, 1.05, 0, 0.24), kiste: (k) => at(M.crate(k), 1.3), wippe: (k) => { const s = M.seesaw(k); s.board.rotation.z = 0.35; return at(k.group([0, 0, 0], s.board, s.post), 0.56, 0, 0.12); },
  kekse: (k) => { const g = k.group(); [-0.62, 0, 0.62].forEach((x, i) => { const b = M.biscuit(k); b.position.x = x; b.rotation.z = i === 0 ? -0.35 : 0; g.add(b); }); return at(g, 0.95); }, raupe: (k) => at(M.caterpillar(k).root, 0.66), frosch: (k) => at(M.frog(k).root, 1.05, 0, 0.08), blase: (k) => at(M.bubble(k), 1.6), puste: (k) => at(M.puffer(k).root, 1.12), loch: (k) => { const m = M.molehill(k); m.mole.position.y = 0.12; return at(m.root, 0.88, 0, -0.2); }, nuss: (k) => at(M.walnut(k), 1.6),
  rad: (k) => { const w = M.wheel(k); w.wheel.rotation.z = 0.35; return at(k.group([0, 0, 0], w.wheel), 0.72); }, kuckuck: (k) => { const c = M.cuckoo(k); c.bird.position.set(0.75, 0.08, 0); return at(k.group([0, 0, 0], c.house, c.bird, c.swing), 0.95, -0.25, 0.08); },
  eis: (k) => tilt(at(M.plank(k, 3, 'eis'), 0.72), -0.3), honig: (k) => tilt(at(M.plank(k, 3, 'honig'), 0.72), -0.3), mauer: (k) => at(M.beam(k, 3, 0.5, 0), 0.72), knopf: (k) => at(M.button(k, 0).root, 1.5), tor: (k) => at(M.gate(k, 3, 0), 0.52), pfuetze: (k) => at(M.puddle(k, 2), 0.7), haenger: (k) => at(k.group([0, 0, 0], M.crate(k), k.tube(0.04, 0.04, 0.8, k.mat('#fff6e0'), [0, 0.5, 0])), 0.95, 0, -0.35), schwebe: (k) => { const b = M.balloon(k); b.position.y = 1.25; return at(k.group([0, 0, 0], M.crate(k), b), 0.72, 0, -0.45); },
  start: (k) => { const l = M.ledge(k, 1); return at(l, 0.95, 0, -0.35); }, nest: (k) => at(M.nest(k).root, 0.9, 0, -0.2), beere: (k) => at(M.berry(k), 3),
};

type P = [number, number][];
const flat = (k: Kit, c: string) => k.mat([c, c, c, c, c], { flat: true });
const line = (k: Kit, m: ReturnType<Kit['mat']>, pts: P, r = 0.1) => k.group([0, 0, 0], ...pts.slice(1).map((q, i) => k.sdf(S.limb([pts[i][0], pts[i][1], 0], [q[0], q[1], 0], r), m, [[-1.1, -1.1, -0.2], [1.1, 1.1, 0.2]], 0.05)));
const curve = (r: number, a0: number, a1: number): P => Array.from({ length: 14 }, (_, i) => [cos(a0 + ((a1 - a0) * i) / 13) * r, sin(a0 + ((a1 - a0) * i) / 13) * r]);
const cream = '#fff3df';
const icons: ((k: Kit) => THREE.Object3D)[] = [
  (k) => at(M.berry(k), 3), // beere
  (k) => k.group([0, 0, 0], k.sdf(S.box(0, -0.25, 0, 0.62, 0.45, 0.2, 0.12), k.mat('#ffc83d'), [[-0.8, -0.8, -0.3], [0.8, 0.3, 0.3]], 0.05), line(k, k.mat('#cfc6e0'), curve(0.36, 0, PI).map(([x, y]) => [x, y + 0.2]), 0.1), k.ball(0.13, flat(k, '#6a4a2a'), [0, -0.22, 0.2])), // schloss
  (k) => k.group([0, 0, 0], k.ball(0.55, k.mat('#ffd84f'), [0, 0.2, 0]), k.tube(0.28, 0.28, 0.35, k.mat('#a89ac0'), [0, -0.68, 0]), k.ball(0.14, flat(k, '#ffffff'), [-0.2, 0.42, 0.48])), // tipp
  (k) => k.group([0, 0, 0], line(k, flat(k, cream), curve(0.55, PI * 0.95, -PI * 0.55), 0.13), k.cookie([[-0.95, 0.12], [-0.15, 0.12], [-0.55, -0.4]], 0.1, flat(k, cream))), // links
  (k) => k.group([0, 0, 0], line(k, flat(k, cream), curve(0.55, PI * 0.05, PI * 1.55), 0.13), k.cookie([[0.95, 0.12], [0.55, -0.4], [0.15, 0.12]], 0.1, flat(k, cream))), // rechts
  (k) => k.group([0, 0, 0], k.sdf(S.box(0, -0.18, 0, 0.48, 0.55, 0.3, 0.1), k.mat('#e8708a'), [[-0.7, -0.9, -0.5], [0.7, 0.5, 0.5]], 0.05), k.sdf(S.box(0, 0.5, 0, 0.66, 0.1, 0.35, 0.06), k.mat('#ff9ab0'), [[-0.8, 0.3, -0.5], [0.8, 0.7, 0.5]], 0.05), k.sdf(S.box(0, 0.68, 0, 0.2, 0.1, 0.15, 0.05), k.mat('#ff9ab0'), [[-0.4, 0.5, -0.3], [0.4, 0.9, 0.3]], 0.05), ...[-0.2, 0.2].map((x) => k.box(0.09, 0.65, 0.05, flat(k, '#a83a58'), [x, -0.2, 0.31]))), // weg
  (k) => k.cookie([[-0.45, -0.7], [0.7, 0], [-0.45, 0.7]], 0.2, k.mat(cream), [0, 0, 0], 0.08), // vor
  (k) => k.group([0, 0, 0], line(k, flat(k, cream), [[0.65, -0.45], [0.65, 0.05], [0.4, 0.3], [-0.5, 0.3]], 0.13), k.cookie([[-0.95, 0.3], [-0.35, 0.8], [-0.35, -0.2]], 0.1, flat(k, cream))), // zurueck
  (k) => k.group([0, 0, 0], ...[[-0.4, 0.4, '#7cc25a'], [0.4, 0.4, '#f59ab0'], [-0.4, -0.4, '#6fbdf0'], [0.4, -0.4, '#ffc83d']].map(([x, y, c]) => k.sdf(S.box(x as number, y as number, 0, 0.32, 0.32, 0.15, 0.1), k.mat(c as string), [[-0.8, -0.8, -0.25], [0.8, 0.8, 0.25]], 0.05))), // karte
  (k) => at(trinket(k, 'schleife'), 2.6), // schmuck
  (k) => k.group([0, 0, 0], tilt(k.group([0, 0, 0], k.sdf(S.box(0, -0.25, 0, 0.12, 0.65, 0.12, 0.06), k.mat('#d99a5b'), [[-0.3, -1, -0.3], [0.3, 0.5, 0.3]], 0.05), k.sdf(S.box(0, 0.52, 0, 0.48, 0.22, 0.2, 0.08), k.mat('#a89ac0'), [[-0.6, 0.2, -0.3], [0.6, 0.85, 0.3]], 0.05)), -0.6)), // bauen
  (k) => k.group([0, 0, 0], k.sdf(S.box(0, -0.05, 0, 0.7, 0.66, 0.12, 0.1), (_x, y) => (y > 0.3 ? red(k) : pale(k)), [[-0.85, -0.85, -0.25], [0.85, 0.75, 0.25]], 0.05), k.cookie(star(5, 0.32, 0.15), 0.06, flat(k, '#f0a83a'), [0, -0.18, 0.16])), // tag
  (k) => k.group([0, 0, 0], line(k, flat(k, cream), [[0, -0.2], [0, 0.6]], 0.12), k.cookie([[-0.42, 0.42], [0.42, 0.42], [0, 0.95]], 0.1, flat(k, cream)), line(k, flat(k, cream), [[-0.35, 0.05], [-0.6, 0.05], [-0.6, -0.7], [0.6, -0.7], [0.6, 0.05], [0.35, 0.05]], 0.11)), // teilen
  (k) => k.group([0, 0, 0], k.cookie([[-0.8, -0.55], [0, 0], [-0.8, 0.55]], 0.15, k.mat(cream)), k.cookie([[0, -0.55], [0.8, 0], [0, 0.55]], 0.15, k.mat(cream))), // schnell
  (k) => k.group([0, 0, 0], k.sdf(S.box(0, 0, 0, 0.75, 0.5, 0.2, 0.08), k.mat('#d99a5b'), [[-0.9, -0.7, -0.3], [0.9, 0.7, 0.3]], 0.05), k.sdf(S.box(0, 0, 0.2, 0.55, 0.3, 0.06, 0.05), k.mat('#b87541'), [[-0.7, -0.5, 0], [0.7, 0.5, 0.4]], 0.05), k.ball(0.14, k.mat('#ffd84f'), [0, 0, 0.3])), // lade
  (k) => k.group([0, 0, 0], line(k, flat(k, cream), [[-0.55, 0], [-0.15, -0.42], [0.6, 0.45]], 0.16)), // ok
  (k) => at(k.group([0, 0, 0], curled(k)), 1.35), // purzel
  (k) => { const w = M.wheel(k); w.wheel.rotation.z = 0.5; return at(k.group([0, 0, 0], w.wheel), 0.62); }, // riese
];
const memo = new WeakMap<Kit, Record<string, ReturnType<Kit['mat']>>>(), kept = (k: Kit, n: string, c: string) => { const m = memo.get(k) ?? {}; memo.set(k, m); return (m[n] ??= k.mat(c)); }, red = (k: Kit) => kept(k, 'r', '#e8584a'), pale = (k: Kit) => kept(k, 'p', '#fff3df');

export default [
  strip('teile', 48, 19, TRAY.map((t) => teile[t])),
  strip('icons', 24, 11, icons, { pitch: 0 }),
  strip('schmuck', 56, 30, DRESS.map((d) => (k: Kit) => { const p = sitting(k), t = trinket(k, d.id); t.position.set(0.05, 0.42, 0.05); t.scale.setScalar(1.15); p.head.add(t); return k.group([0, -0.72, 0], p.root); }), { pitch: 6 }),
  sheet({ name: 'oma', standalone: true, canvas: 72, scale: 46, pitch: 6, centerY: 0.62, clips: { idle: { frames: 4, fps: 3 } }, build(k) { const p = oma(k); return { root: p.root, pose: ({ a, frame }) => { p.body.scale.set(1, 1 + sin(a) * 0.02, 1); p.head.rotation.z = sin(a) * 0.05; p.awake.visible = frame !== 3; p.shut.visible = frame === 3; } }; } }),
];
