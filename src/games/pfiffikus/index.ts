import { Atlas, Renderer, pixelFont, type AtlasJson, type CreateGame } from '@kit';
import atlasJson from './art/atlas.json';
import colorUrl from './art/atlas.png?url';
import normalUrl from './art/atlas.n.png?url';
import { LEVELS } from './levels';
import { World } from './sim/world';
import { Controls } from './view/controls';
import { View } from './view/view';

const create: CreateGame = async (ctx) => {
  const [atlas, font] = await Promise.all([Atlas.load(atlasJson as AtlasJson, colorUrl, normalUrl), pixelFont('Jersey', 13)]);
  const view = new View(new Renderer(ctx.canvas, atlas, font)), controls = new Controls(ctx.input, ctx.view, () => true);
  let world = new World(LEVELS[0]); view.open(world);
  const pads: any[] = [];
  return {
    update(dt: number) { if (view.freeze > 0) { view.freeze -= dt; return; } view.mark(world); world.step(dt, pads.shift() ?? controls.read()); for (const e of world.events) view.on(e, world); world.events = []; },
    render(alpha: number, dt: number) { view.draw(world, dt, { hud: true, controls, skin: 'rot', alpha }); },
    debug: { get world() { return world; }, view, pads, go(id: string, x?: number, y?: number) { world = new World(LEVELS.find((l) => l.id === id)!); if (x !== undefined) { world.hero.x = x * 16 + 8; world.hero.y = y! * 16; world.home = { x: world.hero.x, y: world.hero.y }; } view.open(world); } },
  } as any;
};
export default create;
