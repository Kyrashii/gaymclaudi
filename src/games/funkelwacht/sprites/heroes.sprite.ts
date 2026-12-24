import { S, THREE, sheet, type Kit, type Mat, type Pose, type SheetDef } from '@sprites';

const DIRS = [0, 45, 90, 135, 180];
const clips = { idle: { frames: 6, fps: 7 }, run: { frames: 8, fps: 14 } };

interface Look {
  name: string;
  fur: string; belly: string; scarf: string;
  paws?: string;
  /** Adds ears, tail and whatever else makes the animal. */
  dress(k: Kit, m: { fur: Mat; belly: Mat; dark: Mat; pink: Mat; scarf: Mat }, head: THREE.Group, body: THREE.Group): ((p: Pose) => void) | void;
  /** The animal brings its own eyes. */
  plain?: boolean;
  /** Fur pattern on the head, in head space. */
  mask?(x: number, y: number, z: number, m: { fur: Mat; belly: Mat; dark: Mat }): Mat;
}

type V = [number, number, number];

/** `portrait` renders the same model larger, for the menus. */
function hero(look: Look, portrait = false): SheetDef {
  return sheet({
    ...(portrait
      ? { name: `held-${look.name}`, scale: 26, canvas: 72, pitch: 12, centerY: 1.08, dirs: [0], clips: { idle: clips.idle }, standalone: true }
      : { name: look.name, scale: 14.5, canvas: 72, pitch: 28, centerY: 0.95, dirs: DIRS, clips, contrast: 0.9 }),
    build(k) {
      const m = {
        fur: k.mat(look.fur), belly: k.mat(look.belly), dark: k.mat(look.paws ?? '#5b3a3f'), pink: k.mat('#f2929b', { weight: 1.4 }), scarf: k.mat(look.scarf, { weight: 1.6 }),
      };
      const eye = k.mat('#2b1d33', { flat: true, weight: 3, soft: true }), shine = k.mat('#ffffff', { flat: true, weight: 9, glow: 0.35, soft: true });
      const metal = k.mat('#8a6a4f'), flame = k.mat(['#ff9b3d', '#ffc14f', '#ffe27a', '#fff3b8', '#ffffff'], { glow: 1, weight: 1.6, soft: true });

      const body = k.group([0, 0.52, 0]);
      body.add(k.sdf(S.melt(0.2, S.egg(0, 0, 0, 0.4, 0.42, 0.36), S.ball(0, -0.12, 0.04, 0.38)), (_x, y, z) => (z > 0.2 && y < 0.22 ? m.belly : m.fur), [[-0.6, -0.6, -0.6], [0.6, 0.6, 0.6]]));
      const collar = k.torus(0.33, 0.13, m.scarf, [0, 0.24, 0.05]); collar.rotation.x = Math.PI / 2; body.add(collar);
      const tie = k.group([-0.1, 0.27, -0.28], k.sdf(S.limb([0, 0, 0], [-0.05, -0.1, -0.42], 0.1, 0.13), m.scarf, [[-0.3, -0.35, -0.65], [0.3, 0.2, 0.2]])); body.add(tie);

      const head = k.group([0, 1.1, 0.03]);
      head.add(k.sdf(
        S.melt(0.16, S.egg(0, 0.1, 0, 0.66, 0.56, 0.56), S.egg(0, -0.1, 0.36, 0.26, 0.17, 0.24)),
        (x, y, z) => look.mask?.(x, y, z, m) ?? (y < 0.02 && z > 0.18 ? m.belly : m.fur),
        [[-0.85, -0.65, -0.75], [0.85, 0.85, 0.85]]));
      for (const s of [-1, 1]) {
        if (!look.plain) head.add(k.ball(0.125, eye, [0.27 * s, 0.08, 0.47], [0.85, 1.4, 0.4]));
        if (!look.plain) head.add(k.ball(0.026, shine, [0.27 * s - 0.04, 0.17, 0.52]));
        head.add(k.ball(0.085, m.pink, [0.45 * s, -0.09, 0.37], [1, 0.6, 0.5]));
      }
      if (!look.plain) head.add(k.ball(0.055, eye, [0, 0.0, 0.59], [1.1, 0.8, 0.6]));

      const foot = (s: number) => k.group([0.19 * s, 0.16, 0.02], k.ball(0.17, m.dark, [0, -0.02, 0.05], [0.95, 0.85, 1.25]));
      const feet = [foot(-1), foot(1)];
      const arm = (s: number) => k.group([0.36 * s, 0.68, 0.08], k.sdf(S.limb([0, 0, 0], [0.1 * s, -0.24, 0.1], 0.12, 0.13), (_x, y) => (y < -0.2 ? m.dark : m.fur), [[-0.4, -0.5, -0.3], [0.4, 0.3, 0.4]]));
      const arms = [arm(-1), arm(1)];

      // The lantern hangs from the right paw and swings behind every step.
      const lantern = k.group([0.13, -0.27, 0.16]);
      lantern.add(k.tube(0.13, 0.13, 0.05, metal, [0, -0.38, 0], 12), k.ball(0.15, flame, [0, -0.22, 0], [1, 1.05, 1]), k.tube(0.16, 0.04, 0.11, metal, [0, -0.09, 0], 12));
      arms[1].add(lantern);

      const root = k.group([0, 0, 0], body, head, ...feet, ...arms);
      const extra = look.dress(k, m, head, body);
      return {
        root,
        pose(p) {
          const { a, clip } = p, run = clip === 'run', s = Math.sin(a), c = Math.cos(a);
          const hop = run ? Math.abs(Math.sin(a)) * 0.13 : 0, breathe = run ? 0 : s * 0.018;
          root.position.y = hop;
          root.rotation.set(run ? 0.13 : 0, 0, run ? s * 0.05 : 0);
          body.scale.set(1 - breathe, 1 + breathe, 1 - breathe);
          head.position.y = 1.1 + (run ? Math.abs(Math.cos(a)) * -0.05 : breathe * 2.2);
          head.rotation.set(run ? -0.06 : 0, 0, run ? -s * 0.06 : c * 0.02);
          feet.forEach((f, i) => {
            const q = a + i * Math.PI;
            f.position.z = run ? Math.sin(q) * 0.27 : 0.02;
            f.position.y = 0.16 + (run ? Math.max(0, Math.cos(q)) * 0.2 - hop : 0);
            f.rotation.x = run ? -Math.cos(q) * 0.5 : 0;
          });
          arms[0].rotation.set(run ? -Math.sin(a) * 0.8 : 0, 0, run ? -0.2 : breathe * 2);
          arms[1].rotation.set(run ? -0.55 + s * 0.25 : -0.45 + breathe, 0, 0.12);
          lantern.rotation.set(run ? 0.55 - Math.sin(a - 0.8) * 0.45 : 0.45, 0, run ? Math.cos(a) * 0.2 : s * 0.12);
          tie.rotation.set(run ? 0.35 + Math.sin(a * 2) * 0.22 : -0.5, run ? s * 0.3 : 0, 0);
          extra?.(p);
        },
      };
    },
  });
}

const looks: Look[] = [
  {
    name: 'fox', fur: '#ee7f3b', belly: '#fff0d8', scarf: '#3f8f8a', paws: '#6b3a3a',
    dress(k, m, head, body) {
      for (const s of [-1, 1]) {
        const ear = k.group([0.33 * s, 0.5, -0.02],
          k.sdf(S.limb([0, 0, 0], [0.13 * s, 0.46, 0], 0.21, 0.05), (_x, y, z) => (y > 0.33 ? m.dark : z > 0.09 ? m.belly : m.fur), [[-0.5, -0.3, -0.4], [0.5, 0.6, 0.4]], 0.04));
        head.add(ear);
      }
      const tail = k.group([0, -0.16, -0.3], k.sdf(S.melt(0.16, S.limb([0, 0, 0], [0, 0.12, -0.36], 0.11, 0.24), S.limb([0, 0.12, -0.36], [0, 0.46, -0.6], 0.25, 0.07)), (_x, y) => (y > 0.27 ? m.belly : m.fur), [[-0.5, -0.4, -1], [0.5, 0.8, 0.3]]));
      body.add(tail);
      return ({ a, clip }) => tail.rotation.set(clip === 'run' ? -0.35 + Math.sin(a * 2) * 0.12 : 0.05, Math.sin(a) * (clip === 'run' ? 0.45 : 0.22), 0);
    },
  },
  {
    name: 'rabbit', fur: '#f4e6ea', belly: '#ffffff', scarf: '#e0556d', paws: '#e9b9c2',
    dress(k, m, head, body) {
      const ears = [-1, 1].map((s) => {
        const e = k.group([0.2 * s, 0.52, -0.06],
          k.sdf(S.melt(0.1, S.limb([0, 0, 0], [0.05 * s, 0.42, 0], 0.13, 0.17), S.limb([0.05 * s, 0.42, 0], [0.1 * s, 0.78, -0.02], 0.17, 0.08)), (x, y, z) => (z > 0.07 && y > 0.06 && Math.abs(x - 0.05 * s) < 0.1 ? m.pink : m.fur), [[-0.4, -0.25, -0.3], [0.4, 1.05, 0.3]], 0.04));
        head.add(e);
        return e;
      });
      body.add(k.ball(0.18, m.belly, [0, -0.1, -0.4]));
      return ({ a, clip }) => ears.forEach((e, i) => {
        const s = i ? 1 : -1;
        e.rotation.set(clip === 'run' ? -0.45 + Math.sin(a * 2) * 0.22 : -0.08 + Math.sin(a + i) * 0.05, 0, -s * (clip === 'run' ? 0.06 : 0.1 + (i ? Math.max(0, Math.sin(a)) * 0.25 : 0)));
      });
    },
  },
  {
    name: 'hedgehog', fur: '#e8b98a', belly: '#fbe6c4', scarf: '#5c8fe0', paws: '#8a5a4a',
    dress(k, m, head, body) {
      const quill = k.mat('#7a4a48'), tip = k.mat('#b98466');
      const spikes = (r: V, n: number, len: number) => {
        const g = k.group();
        for (let i = 0; i < n; i++) {
          const y = 1 - ((i + 0.5) / n) * 2, a = i * 2.39996, q = Math.sqrt(1 - y * y), d = new THREE.Vector3(Math.cos(a) * q, y, Math.sin(a) * q);
          if (d.z > 0.2 || (d.z > -0.15 && d.y < 0.35) || d.y < -0.75) continue;
          const c = k.tube(0.14, 0.02, len, (_x, h) => (h > len * 0.62 ? tip : quill), [d.x * r[0], d.y * r[1], d.z * r[2]], 9);
          c.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.clone().add(new THREE.Vector3(0, 0.1, -0.35)).normalize());
          g.add(c);
        }
        return g;
      };
      const hood = spikes([0.6, 0.55, 0.52], 90, 0.34), back = spikes([0.36, 0.38, 0.3], 50, 0.28);
      hood.position.y = 0.1; head.add(hood); body.add(back);
      head.add(k.ball(0.62, quill, [0, 0.13, -0.09], [1.02, 0.92, 0.9]));
      for (const s of [-1, 1]) head.add(k.ball(0.14, m.fur, [0.5 * s, 0.42, 0.18], [1, 1, 0.6]));
      return ({ a, clip }) => { if (clip === 'run') hood.scale.setScalar(1 + Math.sin(a * 2) * 0.03); };
    },
  },
  {
    name: 'frog', fur: '#6fbf59', belly: '#e9f5b8', scarf: '#f0a637', paws: '#4d9a58',
    mask: (_x, y, z, m) => (y < -0.06 && z > 0.1 ? m.belly : m.fur),
    dress(k, m, head) {
      const eye = k.mat('#2b1d33', { flat: true, weight: 3, soft: true }), white = k.mat('#ffffff', { weight: 1.5 }), shine = k.mat('#ffffff', { flat: true, weight: 9, soft: true });
      const lids = [-1, 1].map((s) => {
        const e = k.group([0.36 * s, 0.5, 0.1], k.ball(0.25, m.fur), k.ball(0.2, white, [0, 0.02, 0.1]), k.ball(0.115, eye, [0, 0.02, 0.25], [0.9, 1.25, 0.5]), k.ball(0.024, shine, [-0.04, 0.1, 0.32]));
        head.add(e);
        return e;
      });
      head.add(k.ball(0.09, m.fur, [0.3, 0.28, -0.52]), k.ball(0.07, m.dark, [-0.2, 0.42, -0.45]));
      return ({ frame, clip }) => lids.forEach((l) => l.scale.set(1, clip === 'idle' && frame === 4 ? 0.55 : 1, 1));
    },
    plain: true,
  },
  {
    // The typecase's own cat, awake for once.
    name: 'cat', fur: '#f0d9bd', belly: '#fff4e4', scarf: '#8a6fd0', paws: '#c9814f',
    mask: (x, y, z, m) => (y < 0.0 && z > 0.2 && Math.abs(x) < 0.36 ? m.belly : Math.hypot(x - 0.42, y - 0.36, z - 0.1) < 0.4 || Math.hypot(x + 0.3, y - 0.2, z + 0.5) < 0.42 ? m.dark : m.fur),
    dress(k, m, head, body) {
      for (const s of [-1, 1]) head.add(k.group([0.34 * s, 0.5, -0.02], k.sdf(S.limb([0, 0, 0], [0.09 * s, 0.32, 0], 0.22, 0.05), (_x, y, z) => (z > 0.1 && y < 0.24 ? m.pink : m.dark), [[-0.45, -0.3, -0.35], [0.45, 0.5, 0.35]], 0.04)));
      const tail = k.group([0, -0.2, -0.3], k.sdf(S.melt(0.1, S.limb([0, 0, 0], [0.12, 0.18, -0.42], 0.1, 0.1), S.limb([0.12, 0.18, -0.42], [0.02, 0.72, -0.48], 0.1, 0.12)), (_x, y) => (y > 0.5 || (y > 0.12 && y < 0.3) ? m.dark : m.fur), [[-0.4, -0.3, -0.8], [0.45, 1, 0.25]], 0.045));
      body.add(tail);
      return ({ a, clip }) => tail.rotation.set(clip === 'run' ? -0.3 : 0, Math.sin(a) * 0.3, Math.sin(a) * (clip === 'run' ? 0.3 : 0.18));
    },
  },
  {
    name: 'owl', fur: '#a9765a', belly: '#ffe9c9', scarf: '#6a7fd6', paws: '#f0a637',
    plain: true,
    mask: (x, y, z, m) => (z > 0.24 && Math.hypot(Math.abs(x) - 0.25, y - 0.1) < 0.3 ? m.belly : m.fur),
    dress(k, m, head, body) {
      const eye = k.mat('#2b1d33', { flat: true, weight: 3, soft: true }), gold = k.mat('#ffc94f', { weight: 1.6 }), shine = k.mat('#ffffff', { flat: true, weight: 9, soft: true }), beak = k.mat('#f0a637', { weight: 2 }), wing = k.mat('#7d5248');
      const lids = [-1, 1].map((s) => { const e = k.group([0.25 * s, 0.1, 0.46], k.ball(0.19, gold, [0, 0, 0], [1, 1, 0.45]), k.ball(0.125, eye, [0, 0, 0.07], [1, 1.1, 0.4]), k.ball(0.03, shine, [-0.04, 0.07, 0.13])); head.add(e); return e; });
      const b = k.tube(0.09, 0.01, 0.2, beak, [0, -0.04, 0.58], 9); b.rotation.x = Math.PI * 0.86; head.add(b);
      for (const s of [-1, 1]) head.add(k.sdf(S.limb([0.3 * s, 0.5, 0], [0.56 * s, 0.86, -0.05], 0.17, 0.03), (_x, y) => (y > 0.68 ? wing : m.fur), [[-0.8, 0.2, -0.3], [0.8, 1, 0.3]], 0.045));
      const wings = [-1, 1].map((s) => { const w = k.group([0.34 * s, 0.12, -0.08], k.ball(0.32, wing, [0.06 * s, -0.16, 0], [0.4, 1.05, 0.75])); body.add(w); return w; });
      body.add(k.ball(0.2, wing, [0, -0.2, -0.38], [1, 0.4, 1.2]));
      return ({ a, frame, clip }) => { lids.forEach((l) => l.scale.set(1, clip === 'idle' && frame === 4 ? 0.2 : 1, 1)); wings.forEach((w, i) => (w.rotation.z = (i ? 1 : -1) * (clip === 'run' ? 0.55 + Math.sin(a * 2) * 0.4 : 0.12))); };
    },
  },
];

export default looks.flatMap((l) => [hero(l), hero(l, true)]);
