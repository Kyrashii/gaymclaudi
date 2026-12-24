import { sheet, type SheetDef } from '@sprites';
import { HATS, MEMBERS, type HatId } from '../data';
import { HAT, member } from './parts';

const common = { scale: 17.5, canvas: [76, 84] as [number, number], pitch: 14, centerY: 1.25, contrast: 0.95 };
const clips = { idle: { frames: 4, fps: 4 }, play: { frames: 4, fps: 14, loop: false }, long: { frames: 4, fps: 8 }, sad: { frames: 2, fps: 5 }, cheer: { frames: 4, fps: 9 } };

export default MEMBERS.flatMap(({ id }): SheetDef[] => [
  sheet({ ...common, name: id, clips, build: (k) => member(k, id) }),
  // The same rig with everything but the hat hidden: hat frames line up with the body frames.
  ...(Object.keys(HATS) as HatId[]).map((hat) => sheet({ ...common, name: `${id}-${hat}`, clips, build(k) {
    const m = member(k, id), h = HAT[hat](k), at = k.group(m.hatAt, h); at.scale.setScalar(m.hatSize); m.head.add(at);
    const hide = m.root.children.slice(); hide.forEach((o) => o.traverse((x) => { if ((x as { isMesh?: boolean }).isMesh) x.layers.set(5); })); at.traverse((x) => x.layers.set(0));
    return m;
  } })),
]);
