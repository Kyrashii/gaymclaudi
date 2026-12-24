import { S, sheet, type Kit, type Pose, type SheetDef } from '@sprites';
import { critter, wear, type Look } from './parts';
import type { HelperId, Kind } from '../sim/data';

const { abs } = Math;
/** `friend` dresses the regular of the species. */
export const LOOKS: Record<Exclude<Kind, 'schnecki'>, Look & { friend: Look['wear'] }> = {
  maus: { fur: '#b9aeb8', belly: '#f4ecee', dark: '#e3a7a9', ears: 'round', snout: 'short', tail: 'thin', size: 0.86, friend: (k, b, h) => { wear.cap(k, h, '#4f7fc4', '#2f4f8f'); const bag = k.box(0.34, 0.3, 0.16, k.mat('#a5673f'), [0.36, -0.1, 0.2]); b.add(bag); } },
  hase: { fur: '#e9c9a4', belly: '#fff4e2', dark: '#b98a68', ears: 'long', snout: 'short', tail: 'ball', size: 0.92, friend: (k, b, h) => { wear.scarf(k, b, '#e2604f'); h.add(wear.bow(k, [0, 0.62, 0.2], '#e2604f', 0.8)); } },
  igel: { fur: '#e8bd90', belly: '#fbe8c8', dark: '#8a5a4a', ears: 'none', snout: 'long', spikes: true, size: 0.9, friend: (k, b, h) => { wear.apron(k, b, '#5d9c62', '#3f7b50'); wear.hat(k, h, '#e8c877', '#5d9c62'); } },
  baer: { fur: '#9a6a48', belly: '#e0b98c', dark: '#6b4433', ears: 'round', snout: 'short', tail: 'ball', size: 1.14, round: 1.12, friend: (k, b, h) => { wear.scarf(k, b, '#c77fb0'); wear.glasses(k, h, '#fff0b8'); h.add(k.ball(0.24, k.mat('#e7e0ea'), [0, 0.72, -0.12])); } },
  frosch: { fur: '#7cc364', belly: '#eef7bd', dark: '#559f5b', ears: 'none', snout: 'wide', eyes: 'top', size: 0.88, mask: (_x, y, z, m) => (y < -0.05 && z > 0.12 ? m.belly : m.fur), friend: (k, b, h) => { h.add(k.ball(0.34, k.mat('#463a6b'), [0.06, 0.72, -0.08], [1.2, 0.42, 1.1])); b.add(wear.bow(k, [0, 0.26, 0.38], '#d8486b')); } },
  katze: { fur: '#6f6a86', belly: '#ece6f2', dark: '#4f4a68', ears: 'point', snout: 'short', tail: 'long', size: 0.96, mask: (x, y, z, m) => (y > 0.3 && abs(x) < 0.42 && Math.sin(x * 24) > 0.35 ? m.dark : y < 0.02 && z > 0.2 && abs(x) < 0.36 ? m.belly : null), friend: (k, b, h) => { const p = k.mat('#fff4dc', { weight: 2 }); for (let i = 0; i < 9; i++) { const a = (i / 8 - 0.5) * 2.6; b.add(k.ball(0.075, p, [Math.sin(a) * 0.36, 0.2, Math.cos(a) * 0.38])); } h.add(k.ball(0.2, k.mat('#e86a92'), [0.36, 0.56, 0.22]), k.ball(0.1, k.mat('#ffd76e', { weight: 2 }), [0.38, 0.6, 0.38])); } },
  otter: { fur: '#a87d61', belly: '#ead3b4', dark: '#6b4b40', ears: 'tiny', snout: 'wide', tail: 'long', size: 0.96, mask: (_x, y, z, m) => (y < 0.06 && z > 0.05 ? m.belly : m.fur), friend: (k, b, h) => { wear.cap(k, h, '#fffaf0', '#3a5fa0'); b.add(wear.bow(k, [0, 0.24, 0.38], '#3a5fa0')); } },
  waschbaer: { fur: '#9a97a6', belly: '#f1eef2', dark: '#4d4559', ears: 'round', snout: 'short', tail: 'ring', size: 0.96, mask: (x, y, z, m) => (z > 0.1 && y > -0.03 && y < 0.24 && abs(x) > 0.1 ? m.dark : y >= 0.24 && y < 0.34 && z > 0.1 ? m.belly : null), friend: (k, b, h) => { wear.apron(k, b, '#e9a13b', '#b56a2b'); h.add(k.torus(0.2, 0.06, k.mat('#6fd0c5'), [-0.2, 0.52, 0.34]), k.torus(0.2, 0.06, k.mat('#6fd0c5'), [0.24, 0.52, 0.34])); } },
  eule: { fur: '#a27a58', belly: '#f3dfbd', dark: '#7a563f', ears: 'tuft', snout: 'beak', eyes: 'big', size: 0.94, round: 1.12, friend: (k, b, h) => { wear.glasses(k, h, '#ffd25e'); wear.scarf(k, b, '#4a4c98'); } },
  pinguin: { fur: '#3f4668', belly: '#fbf6ec', dark: '#f0a03c', ears: 'none', snout: 'beak', size: 0.9, round: 1.08, mask: (x, y, z, m) => (z > 0.15 && Math.hypot(abs(x) - 0.2, (y - 0.02) * 0.9) < 0.32 ? m.belly : null), friend: (k, b, h) => { wear.beanie(k, h, '#e2604f', '#fff4e2'); wear.scarf(k, b, '#e2604f'); } },
  schaf: { fur: '#5d5266', belly: '#6d6176', dark: '#4a4054', ears: 'droop', snout: 'short', wool: true, size: 0.98, friend: (k, b, h) => { h.add(wear.bow(k, [0.3, 0.62, 0.36], '#8fb8f0', 1.1)); wear.scarf(k, b, '#8fb8f0'); } },
  dachs: { fur: '#7b7787', belly: '#f4eee6', dark: '#3d3648', ears: 'tiny', snout: 'long', size: 1.02, mask: (x, y, z, m) => (z > -0.2 && abs(x) > 0.13 && abs(x) < 0.4 ? m.dark : z > -0.2 && (abs(x) <= 0.13 || y < 0.1) ? m.belly : null), friend: (k, b, h) => { h.add(k.tube(0.3, 0.3, 0.36, k.mat('#443a55'), [0, 0.56, 0], 20), k.tube(0.5, 0.48, 0.06, k.mat('#443a55'), [0, 0.54, 0], 24)); b.add(wear.bow(k, [0, 0.24, 0.4], '#c33f55')); } },
};
const HELP: Record<HelperId, Look> = {
  kellner: { fur: '#d07a45', belly: '#fde6c6', dark: '#8a4b35', ears: 'point', snout: 'short', tail: 'none', size: 0.92, wear: (k, b) => { wear.apron(k, b, '#46507e', '#ffffff'); b.add(wear.bow(k, [0, 0.26, 0.38], '#e2604f')); b.add(k.sdf(S.melt(0.16, S.limb([0, -0.1, -0.34], [0, 0.3, -0.62], 0.16, 0.26), S.limb([0, 0.3, -0.62], [0, 0.78, -0.5], 0.28, 0.16)), k.mat('#e59a5f'), [[-0.5, -0.5, -1.1], [0.5, 1.2, 0]])); } },
  baecker: { fur: '#c79a6b', belly: '#f6dfbd', dark: '#8d6344', ears: 'round', snout: 'short', size: 1.08, round: 1.12, wear: (k, b, h) => { wear.apron(k, b, '#e58a7b', '#fff7ea', 1.12); wear.chef(k, h); } },
  barista: { fur: '#c98a5c', belly: '#fff0da', dark: '#704a3c', ears: 'droop', snout: 'short', size: 0.94, mask: (x, y, z, m) => (y > 0.3 && z > -0.2 && Math.sin(x * 14) * Math.sin(y * 16 + x * 5) > 0.55 ? m.belly : null), wear: (k, b, h) => { wear.apron(k, b, '#3f7f72', '#2f5f58'); for (const s of [-1, 1]) h.add(k.sdf(S.limb([0.22 * s, 0.55, 0], [0.34 * s, 0.85, 0], 0.07, 0.06), k.mat('#8a5f48'), [[-0.6, 0.4, -0.2], [0.6, 1, 0.2]], 0.04)); } },
  konditor: { fur: '#f3e9ee', belly: '#ffffff', dark: '#e3aeb8', ears: 'long', snout: 'short', tail: 'ball', size: 0.86, wear: (k, b, h) => { wear.apron(k, b, '#e77f9f', '#ffffff'); h.add(k.ball(0.26, k.mat('#e77f9f'), [0, 0.6, 0.02], [1.2, 0.5, 1.1])); } },
  musik: { fur: '#76b7d8', belly: '#fdf3d6', dark: '#f0a03c', ears: 'none', snout: 'beak', size: 0.86, round: 1.1, wear: (k, b, h) => { const y = k.mat('#ffd35e'); h.add(k.ball(0.12, y, [0, 0.72, 0], [0.6, 1.5, 0.6]), k.ball(0.1, y, [0.13, 0.68, 0], [0.6, 1.4, 0.6])); const wood = k.mat('#c0713c'), g = k.group([0.02, -0.02, 0.42], k.ball(0.22, wood, [-0.1, 0, 0], [1, 1, 0.45]), k.ball(0.16, wood, [0.12, 0.05, 0], [1, 1, 0.45]), k.box(0.42, 0.07, 0.07, k.mat('#5f3b33'), [0.42, 0.12, 0]), k.ball(0.07, k.mat('#3a2546', { flat: true }), [-0.02, 0.02, 0.1], [1, 1, 0.3])); g.rotation.z = 0.35; b.add(g); } },
};
export const NELKE: Look = {
  fur: '#f0b36a', belly: '#fff3dd', dark: '#e8a29a', ears: 'round', snout: 'short', tail: 'ball', round: 1.14, size: 1,
  mask: (x, y, z, m) => (y < 0.1 && z > 0 && abs(x) < 0.62 ? m.belly : abs(x) < 0.1 && y > 0.1 && z > 0 ? m.belly : null),
  wear: (k, b, h, m) => { wear.apron(k, b, '#c9573f', '#fff3dd', 1.15); for (const s of [-1, 1]) h.add(k.ball(0.27, m.belly, [0.4 * s, -0.12, 0.24])); wear.chef(k, h, '#fffaf0', '#c9573f'); },
};

/** One of Zimta's many nieces: no feet, so she glides, and her shell is still a small bun. */
function snailKid(k: Kit, friend: boolean) {
  const skin = k.mat(friend ? '#ffdfc0' : '#f3e2b4'), belly = k.mat('#fff3dd'), bun = k.mat(friend ? '#f28bb0' : '#e8a863'), line = k.mat(friend ? '#b8486f' : '#a3532f', { soft: true }), ice = k.mat('#fff4e2'), eye = k.mat('#2b1d33', { flat: true, weight: 4, soft: true }), shine = k.mat('#ffffff', { flat: true, weight: 9, soft: true }), pink = k.mat('#f58f98', { weight: 1.5 });
  const { sin, cos, PI, hypot, atan2 } = Math;
  const foot = k.sdf(S.melt(0.16, S.egg(0, 0.14, 0.05, 0.36, 0.16, 0.6), S.limb([0, 0.2, 0.3], [0, 0.72, 0.34], 0.24, 0.24)), (_x, y, z) => (y < 0.1 || z > 0.48 ? belly : skin), [[-0.6, -0.1, -0.8], [0.6, 1.1, 0.9]], 0.05);
  const shell = k.group([0, 0.62, -0.2], k.sdf((x, y, z) => hypot(x * 0.95, y, z) - 0.5, (x, y, z) => { const d = hypot(y, z), q = atan2(y, z) / (PI * 2) * (x > 0 ? 1 : -1); return y > 0.24 + sin(atan2(z, x) * 5) * 0.06 ? ice : abs((((d / 0.5) * 2 - q) % 1 + 1) % 1 - 0.5) < 0.14 ? line : bun; }, [[-0.6, -0.6, -0.6], [0.6, 0.6, 0.6]], 0.045));
  const head = k.group([0, 1.02, 0.38], k.ball(0.42, skin, [0, 0, 0], [1.08, 0.94, 0.95]));
  const lids = [-1, 1].map((s) => { const e = k.ball(0.1, eye, [0.19 * s, 0.03, 0.36], [0.9, 1.4, 0.5]); head.add(e, k.ball(0.08, pink, [0.31 * s, -0.12, 0.29], [1, 0.6, 0.5]), k.ball(0.03, shine, [0.19 * s - 0.03, 0.09, 0.42])); return e; });
  const stalks = [-1, 1].map((s) => { const e = k.group([0.18 * s, 0.32, 0], k.sdf(S.limb([0, -0.05, 0], [0.06 * s, 0.34, 0], 0.065, 0.05), skin, [[-0.3, -0.2, -0.2], [0.3, 0.6, 0.2]], 0.035), k.ball(0.1, skin, [0.07 * s, 0.4, 0])); head.add(e); return e; });
  if (friend) head.add(wear.bow(k, [0.02, 0.42, 0.16], '#5fa394', 1.05));
  const inner = k.group([0, 0, 0], foot, shell, head), root = k.group([0, 0, 0], inner); root.scale.setScalar(0.94);
  const pose = ({ a, clip, frame }: Pose) => {
    const s = sin(a), c = cos(a); inner.position.y = 0; inner.scale.set(1, 1, 1); shell.rotation.set(0, 0, 0); head.position.set(0, 1.02, 0.38); head.rotation.set(0, 0, 0);
    stalks.forEach((e, i) => { e.rotation.z = (i ? -1 : 1) * (0.06 + sin(a + i) * 0.14); }); lids.forEach((l) => { l.scale.y = 0.14; });
    if (clip === 'walk') { inner.scale.set(1 - s * 0.04, 1 - s * 0.05, 1 + s * 0.1); head.position.z = 0.38 + s * 0.06; shell.rotation.z = c * 0.07; return; }
    inner.position.y = 0.16;
    if (clip === 'sit') { head.position.y = 1.02 + s * 0.03; head.rotation.z = c * 0.05; if (frame === 3) lids.forEach((l) => { l.scale.y = 0.025; }); }
    if (clip === 'eat') { head.rotation.x = 0.2 + s * 0.2; head.position.y = 0.98 + s * 0.04; if (frame % 2) lids.forEach((l) => { l.scale.y = 0.025; }); }
    if (clip === 'joy') { inner.position.y = 0.16 + abs(s) * 0.2; inner.scale.y = 1 + abs(s) * 0.08; head.rotation.z = s * 0.2; shell.rotation.z = -s * 0.15; lids.forEach((l) => { l.scale.y = 0.025; }); }
  };
  return { root, pose };
}

const SCALE = 11.6, base = { scale: SCALE, canvas: 56, pitch: 24, centerY: 1, contrast: 0.9 } as const;
const walk = { frames: 6, fps: 11 };
const guest = (name: string, look: Look) => family(name, (k) => critter(k, look));
const family = (name: string, build: SheetDef['build']): SheetDef[] => [
  sheet({ ...base, name, dirs: [0, 60, 180], clips: { walk }, build }),
  sheet({ ...base, name: `${name}-s`, dirs: [0, 55], clips: { sit: { frames: 4, fps: 3 }, eat: { frames: 4, fps: 7 }, joy: { frames: 4, fps: 9 } }, build }),
];

export default [
  ...(Object.keys(LOOKS) as (keyof typeof LOOKS)[]).flatMap((kind) => { const { friend, ...l } = LOOKS[kind]; return [...guest(kind, l), ...guest(`${kind}-f`, { ...l, wear: friend })]; }),
  ...[false, true].flatMap((f) => family(`schnecki${f ? '-f' : ''}`, (k) => snailKid(k, f))),
  sheet({ ...base, name: 'kellner', dirs: [0, 60, 180], clips: { walk, idle: { frames: 4, fps: 3 } }, build: (k) => critter(k, HELP.kellner) }),
  ...(['baecker', 'barista', 'konditor', 'musik'] as const).map((id) => sheet({ ...base, name: id, clips: { idle: { frames: 4, fps: 3 }, work: { frames: 4, fps: 8 } }, build: (k) => critter(k, HELP[id]) })),
  sheet({ ...base, name: 'nelke', scale: 14.5, canvas: 64, clips: { idle: { frames: 4, fps: 3 }, work: { frames: 4, fps: 9 }, joy: { frames: 4, fps: 9 } }, build: (k) => critter(k, NELKE) }),
];
