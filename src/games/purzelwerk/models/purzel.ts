import { S, THREE, star, type Kit } from '@sprites';
import type { Dress } from './dress';
import { eyes } from './things';

const { PI, sin, cos } = Math;

/** Something that got stuck on his spines. */
export function trinket(k: Kit, id: Dress): THREE.Object3D {
  const g = k.group(), m = (c: string) => k.mat(c, { weight: 1.5 });
  switch (id) {
    case 'gans': for (let i = 0; i < 7; i++) g.add(k.ball(0.09, m('#ffffff'), [cos(i * 0.9) * 0.14, sin(i * 0.9) * 0.14, 0], [1, 1, 0.5])); g.add(k.ball(0.09, m('#ffc83d'), [0, 0, 0.04])); break;
    case 'blatt': g.add(k.cookie(star(5, 0.3, 0.14), 0.05, m('#f0602c')), k.box(0.04, 0.26, 0.05, m('#9a4a28'), [0, -0.2, 0])); break;
    case 'bonbon': g.add(k.ball(0.15, m('#ff7fae')), k.cookie([[0.1, 0], [0.32, 0.14], [0.32, -0.14]], 0.05, m('#ffd0e2')), k.cookie([[-0.1, 0], [-0.32, -0.14], [-0.32, 0.14]], 0.05, m('#ffd0e2'))); break;
    case 'schirm': { const a = m('#5fc8f0'), b = m('#fff4e0'); g.add(k.lathe([[0.001, 0.32], [0.18, 0.24], [0.34, 0.08], [0.3, 0.08], [0.001, 0.26]], (x, _y, z) => (Math.floor((Math.atan2(z, x) + PI) / (PI / 4)) % 2 ? a : b)), k.box(0.035, 0.5, 0.035, m('#d99a5b'), [0, 0, 0])); break; }
    case 'stern': g.add(k.cookie(star(5, 0.28, 0.15), 0.08, m('#f0b45a')), k.ball(0.05, m('#ffffff'), [0, 0.04, 0.09]), k.ball(0.04, m('#ffffff'), [0.09, -0.05, 0.08])); break;
    case 'schleife': g.add(k.ball(0.16, m('#ff5f7f'), [-0.17, 0, 0], [1.1, 0.8, 0.5]), k.ball(0.16, m('#ff5f7f'), [0.17, 0, 0], [1.1, 0.8, 0.5]), k.ball(0.08, m('#ffc0cc'), [0, 0, 0.06])); break;
    case 'fliegen': g.add(k.ball(0.22, m('#e8483f'), [0, 0.1, 0], [1, 0.65, 1]), k.tube(0.08, 0.07, 0.2, m('#fff0d8'), [0, -0.1, 0]), k.ball(0.05, m('#ffffff'), [0.06, 0.2, 0.12]), k.ball(0.05, m('#ffffff'), [-0.1, 0.13, 0.16])); break;
    case 'kerze': g.add(k.tube(0.07, 0.07, 0.3, m('#fff0f5'), [0, -0.08, 0]), k.ball(0.075, k.mat('#ffc83d', { flat: true }), [0, 0.31, 0], [0.8, 1.4, 0.8])); break;
    case 'herz': g.add(k.sdf(S.melt(0.06, S.mirror(S.limb([0.1, 0.08, 0], [0, -0.14, 0], 0.13, 0.05))), m('#ff6f91'), [[-0.32, -0.3, -0.2], [0.32, 0.3, 0.2]], 0.04)); break;
    case 'krone': g.add(k.lathe([[0.17, 0], [0.2, 0.2], [0.17, 0.2], [0.14, 0]], m('#ffc83d'))); for (let i = 0; i < 5; i++) g.add(k.ball(0.06, m(i % 2 ? '#ff6f91' : '#ffe27a'), [cos(i * 1.257) * 0.19, 0.24, sin(i * 1.257) * 0.19])); break;
    case 'laterne': g.add(k.lathe([[0.001, 0.26], [0.13, 0.22], [0.19, 0.08], [0.13, -0.08], [0.001, -0.1]], k.mat('#ffb03a')), k.tube(0.09, 0.09, 0.05, m('#e8584a'), [0, 0.23, 0]), k.tube(0.09, 0.09, 0.05, m('#e8584a'), [0, -0.12, 0]), k.box(0.03, 0.12, 0.03, m('#7a5240'), [0, 0.32, 0])); break;
    case 'feder': { const b = m('#5fb8f0'), s = k.sdf(S.limb([0, -0.16, 0], [0.1, 0.32, 0], 0.05, 0.13), b, [[-0.25, -0.3, -0.2], [0.3, 0.5, 0.2]], 0.04); s.scale.z = 0.4; g.add(s, k.box(0.03, 0.5, 0.04, m('#ffffff'), [0.04, 0.05, 0.06])); break; }
    case 'mond': { const p: [number, number][] = []; for (let i = 0; i <= 10; i++) { const a = PI / 2 + (i / 10) * PI; p.push([cos(a) * 0.27, sin(a) * 0.27]); } for (let i = 10; i >= 0; i--) { const a = PI / 2 + (i / 10) * PI; p.push([cos(a) * 0.13, sin(a) * 0.27]); } g.add(k.cookie(p, 0.09, m('#ffe27a')), k.cookie(star(5, 0.1, 0.05), 0.05, m('#ffffff'), [0.12, 0.05, 0.02])); break; }
    case 'schnee': for (let i = 0; i < 3; i++) { const b = k.box(0.5, 0.055, 0.05, m('#dff4ff')); b.rotation.z = (i * PI) / 3; g.add(b); } g.add(k.ball(0.07, m('#ffffff'), [0, 0, 0.03])); break;
  }
  return g;
}

/** Spines all over a ball, but not where the face is. */
function spines(k: Kit, r: number, free: (v: THREE.Vector3) => boolean, n = 90, long = 0.17) {
  const a = k.mat('#7a5240'), b = k.mat('#a87650'), tip = k.mat('#f3d9b0'), g = k.group(), up = new THREE.Vector3(0, 1, 0);
  for (let i = 0; i < n; i++) { const y = 1 - (2 * (i + 0.5)) / n, q = Math.sqrt(1 - y * y), t = i * 2.39996, v = new THREE.Vector3(cos(t) * q, y, sin(t) * q); if (free(v)) continue; const c = k.tube(0.115, 0.014, long, i % 4 ? a : b, [0, 0, 0], 6), h = k.group([0, 0, 0], c, ...(i % 3 ? [] : [k.tube(0.05, 0.005, long * 0.45, tip, [0, long * 0.6, 0], 6)])); h.position.copy(v).multiplyScalar(r - 0.02); h.quaternion.setFromUnitVectors(up, v); g.add(h); }
  return g;
}

/** Curled up: a ball of spines with a sleepy happy face. */
export function curled(k: Kit) {
  const back = k.mat('#8a5f48'), cream = k.mat('#ffe3bd'), nose = k.mat('#3a2030', { flat: true, weight: 3 }), pink = k.mat('#ff9aa0', { flat: true, weight: 2 }), g = k.group();
  g.add(k.ball(0.44, back), spines(k, 0.43, (v) => v.z > 0.5), k.ball(0.37, cream, [0, 0, 0.2], [1.02, 0.96, 0.86]), eyes(k, 0.15, 0.08, 0.5, 0.08, true), k.ball(0.075, nose, [0, -0.04, 0.55]), k.ball(0.07, pink, [-0.25, -0.06, 0.44], [1.2, 0.8, 0.5]), k.ball(0.07, pink, [0.25, -0.06, 0.44], [1.2, 0.8, 0.5]));
  return g;
}

/** Sitting up, seen from the front. `mood` moves the face. */
export function sitting(k: Kit) {
  const back = k.mat('#8a5f48'), cream = k.mat('#ffe3bd'), nose = k.mat('#3a2030', { flat: true, weight: 3 }), pink = k.mat('#ff9aa0', { flat: true, weight: 2 }), paw = k.mat('#f0b98a'), root = k.group(), body = k.group(), scarf = k.mat('#4fb0c8'), scarf2 = k.mat('#fff0d8');
  body.add(k.ball(0.47, back, [0, 0.5, -0.08], [1, 1.12, 0.9]), (() => { const s = spines(k, 0.47, (v) => v.z > 0.3 || v.y < -0.75, 90, 0.22); s.position.set(0, 0.52, -0.08); s.scale.y = 1.1; return s; })());
  body.add(k.ball(0.32, cream, [0, 0.34, 0.2], [1, 1, 0.75]));
  const head = k.group([0, 0.76, 0.24], k.sdf(S.melt(0.12, S.egg(0, 0, 0, 0.4, 0.33, 0.3), S.limb([0, -0.05, 0.22], [0, -0.05, 0.36], 0.12, 0.07)), cream, [[-0.45, -0.4, -0.4], [0.45, 0.4, 0.55]], 0.04), k.ball(0.07, nose, [0, -0.03, 0.44]), k.ball(0.07, pink, [-0.28, -0.08, 0.23], [1.2, 0.8, 0.5]), k.ball(0.07, pink, [0.28, -0.08, 0.23], [1.2, 0.8, 0.5]));
  for (const s of [-1, 1]) head.add(k.ball(0.1, back, [s * 0.33, 0.24, 0], [1, 1, 0.6]), k.ball(0.055, pink, [s * 0.33, 0.23, 0.06], [1, 1, 0.5]));
  const awake = eyes(k, 0.17, 0.08, 0.28, 0.08), shut = eyes(k, 0.17, 0.06, 0.29, 0.08, true); shut.visible = false; head.add(awake, shut);
  const ring = k.geo(new THREE.TorusGeometry(0.27, 0.085, 8, 20), (x, _y, z) => (Math.floor((Math.atan2(z, x) + 7) * 2.2) % 2 ? scarf : scarf2), [0, 0.5, 0.16]); ring.rotation.x = PI / 2; body.add(ring, k.box(0.13, 0.26, 0.06, scarf, [0.16, 0.34, 0.46]));
  const arms = [-1, 1].map((s) => { const a = k.group([s * 0.27, 0.45, 0.25], k.sdf(S.limb([0, 0, 0], [s * 0.1, -0.16, 0.08], 0.08, 0.075), paw, [[-0.3, -0.35, -0.15], [0.3, 0.15, 0.25]], 0.04)); body.add(a); return a; });
  for (const s of [-1, 1]) body.add(k.ball(0.11, paw, [s * 0.17, 0.07, 0.36], [1, 0.7, 1.3]));
  body.add(head); root.add(body); return { root, body, head, arms, awake, shut };
}

/** Oma Distel: older, greyer, with glasses and a tool belt of a bun. */
export function oma(k: Kit) {
  const p = sitting(k), gold = k.mat('#e8a83a', { weight: 2 }), grey = k.mat('#d9d3e0'), shawl = k.mat('#a86fc4');
  for (const s of [-1, 1]) p.head.add(k.geo(new THREE.TorusGeometry(0.13, 0.025, 6, 18), gold, [s * 0.17, 0.07, 0.36])); p.head.add(k.box(0.06, 0.025, 0.03, gold, [0, 0.06, 0.34]), k.ball(0.16, grey, [0, 0.33, -0.05]), k.ball(0.26, grey, [0, 0.17, -0.08], [1.25, 0.6, 1]));
  p.body.add(k.sdf(S.cut(S.egg(0, 0.34, 0.06, 0.5, 0.26, 0.42), S.box(0, 0.05, 0, 1, 0.12, 1, 0.02)), shawl, [[-0.6, 0, -0.5], [0.6, 0.65, 0.6]], 0.05)); return p;
}
