import { Atlas, clamp, FloatingStick, Renderer, pixelFont, type AtlasJson, type CreateGame, type Game } from '@kit';
import atlasJson from './art/atlas.json';
import colorUrl from './art/atlas.webp?url';
import normalUrl from './art/atlas.n.webp?url';
import { piece } from './data/moebel';
import { Director } from './director';
import { Scene } from './fight/scene';
import meta from './meta';
import { SONGS, play } from './sound';
import { FRESH, State, clock } from './state';
import { Pictures } from './ui/dom';
import { HomeUi } from './ui/heim';
import { Ui } from './ui/ui';
import { Build } from './world/build';
import { WorldView, daylight } from './world/view';
import { World, type Target } from './world/world';

const LABEL = (t: Target, st: State) => (t.t === 'npc' ? (t.a.npc.trainer ? 'Ansprechen' : 'Reden') : t.t === 'thing' ? t.o.label ?? 'Ansehen' : t.t === 'pickup' ? (t.p.chest ? 'Öffnen' : 'Aufheben') : t.t === 'berry' ? 'Pflücken' : t.t === 'guest' ? 'Begrüßen' : t.t === 'piece' ? piece(st.d.moebel[t.i][0]).verb! : 'Streicheln');

const create: CreateGame = async (ctx) => {
  const { audio, input, haptic } = ctx;
  const [atlas, font] = await Promise.all([Atlas.load(atlasJson as AtlasJson, colorUrl, normalUrl), pixelFont('Jersey', 13)]);
  const renderer = new Renderer(ctx.canvas, atlas, font), st = new State(ctx.save('stand', FRESH)), view = new WorldView(renderer), scene = new Scene(renderer), stick = new FloatingStick(input, ctx.view);
  let mode: 'title' | 'play' = 'title', hints = 0, near = 0;

  const world = new World(st, {
    exit: (e) => void story.exit(e), spot: (s) => void story.run(() => s.run(story)), wild: (r) => void story.wild(r), trainer: (a) => void story.run(() => story.trainer(a, true)), use: (t) => void story.use(t),
    step: (k) => play(audio, k === 'eis' || k.startsWith('strom') ? 'rutsch' : world.map.tall[Math.floor(world.y / 16) * world.map.w + Math.floor(world.x / 16)] ? 'rascheln' : k === 'steg' || k === 'holz' ? 'planke' : 'schritt'),
    gold: (b) => void story.gold(b), hatch: () => void story.hatch(), visits: (live) => story.visits(live), fetched: (m, x, y) => story.fetched(m, x, y), bounce: () => play(audio, 'ball'),
    burnt: () => { play(audio, 'zisch'); haptic('thud'); view.shake = 3; view.puff(world.x, world.y - 8, 'fx-staub', 8); ui.toast('Heiß, heiß, heiß!'); },
  });
  const ui = new Ui(ctx, st, new Pictures(atlas), {
    sound: (n) => play(audio, n),
    start: (name, look) => { st.fresh(name, look); begin(true); },
    resume: () => begin(false),
    menu: (open) => { world.busy = open; input.release(); ui.showHud(!open); if (!open) story.save(); },
    act: () => { if (playful()) throwBall(); else if (world.target && !world.busy) { play(audio, 'tap'); void story.use(world.target); } },
    changed: () => { story.save(); if (world.home) world.graze(); },
    evolve: (m) => story.evolveNow(m), travel: (to) => void story.fly(to), guests: (back) => home.book(back),
  });
  const build = new Build(st, world, { changed: () => home.bar(), sound: (n) => play(audio, n) });
  const home = new HomeUi(ui, build, ctx.ui, { sound: (n) => play(audio, n), begin: () => { play(audio, 'open'); furnish(); }, done: () => { build.stop(); home.bar(false); story.calm(); }, save: () => story.save() });
  const story = new Director(ctx, st, world, view, scene, ui); story.home = home; story.furnish = (id) => { furnish(); build.take(id); }; view.ring = (n) => play(audio, 'klimper', n);
  function furnish() { world.busy = true; world.route = []; input.release(); ui.showHud(false); build.start(); home.bar(); }

  const playful = () => mode === 'play' && !world.busy && !world.target && !world.ball && world.home && !!st.lead, throwBall = () => { play(audio, 'wurf'); haptic('tick'); world.throwBall(); };
  function place() { const { at } = st.d; world.load(at.map, at.x, at.y, at.face); view.enter(world); }
  function title() {
    mode = 'title'; ctx.pausable(false); world.busy = true;
    // Behind the title one looks at the place where one left off, or at the village.
    if (st.d.started) place(); else { world.load('knoepfingen', 18, 22, 's'); view.enter(world); }
    view.fade = 0; audio.play(SONGS.titel); ui.title();
  }
  function begin(fresh: boolean) {
    mode = 'play'; hints = 0; ctx.pausable(true); view.fade = 1; place(); world.busy = false; view.forget(); view.enter(world);
    void (async () => { await story.run(async () => { story.song(); await story.fade(false); if (fresh) await world.map.onEnter?.(story); else ui.place(world.map.name); }); if (!fresh) { if (st.d.flags.heim && (st.d.besuch.post.length || st.d.besuch.here.some((g) => !g.met))) ui.toast('Auf der Mumpelwiese ist Besuch!', 'gast'); await story.resume(); } })();
  }
  input.on('down', () => hit());
  const at = (t: { x: number; y: number }): [number, number, number, number] => [t.x, t.y, t.x + renderer.camX, t.y + renderer.camY];
  input.on('down', (t) => { if (build.on && !ui.open) build.down(...at(t)); }); input.on('move', (t) => { if (build.on) build.move(...at(t)); }); input.on('up', () => { if (build.on) build.up(); });
  input.on('tap', (t) => { if (build.on) { if (!ui.open) build.tap(t.x + renderer.camX, t.y + renderer.camY); return; } if (mode === 'play' && !world.busy && !scene.on) world.tap(t.x + renderer.camX, t.y + renderer.camY); });
  input.on('key', (k) => { if (k === 'Space' || k === 'Enter') { if (hit()) return; if (playful()) throwBall(); else if (mode === 'play' && !world.busy && world.target) void story.use(world.target); } if (k === 'KeyM' && mode === 'play' && !world.busy) ui.menu(); });
  // During a fight a tap counts wherever it lands, on the text as well.
  const anywhere = () => hit(); ctx.ui.addEventListener('pointerdown', anywhere);
  function hit() { if (!scene.ringing) return false; const b = scene.tap(); if (b === 0) play(audio, 'daneben'); return b !== null; }
  const offView = ctx.view.onResize(() => { if (world.map) view.enter(world); });

  const HINTS: [string, () => boolean, string][] = [
    ['laufen', () => true, 'Zieh irgendwo, um zu laufen. Oder tippe auf einen Ort.'],
    ['gras', () => world.map.wild.length > 0, 'Im hohen Gras leben wilde Mumpel. Lauf eins an!'],
    ['streicheln', () => st.d.team.length > 0 && !world.map.biome.indoor && st.d.time > 240, 'Tippe auf dein Mumpel, um es zu streicheln.'],
    ['wunsch', () => !!st.d.flags.rivale1 && st.d.time > 90, 'Wer eine Herzblase über dem Kopf hat, wünscht sich etwas von dir.'],
    ['heim', () => !!st.d.flags.note1 && !st.d.flags.heim, 'Oma Masche auf der Mumpelwiese, gleich bei Knöpfingen, hat etwas für dich.'],
    ['menue', () => st.d.team.length > 1, 'Im Menü oben siehst du dein Team und dein nächstes Ziel.'],
  ];
  title();

  const game: Game & { debug?: unknown } = {
    update(dt) {
      if (scene.on) { scene.step(dt); world.t += dt; return; }
      const m = mode === 'play' ? stick.read() : { x: 0, y: 0 }; world.step(dt, m.x, m.y);
      home.show(mode === 'play' && !world.busy && world.home && !!st.d.flags.heim);
      if (mode !== 'play' || world.busy) { ui.setAct(null); return; }
      ui.setAct(world.target ? LABEL(world.target, st) : playful() ? 'Ball werfen' : null);
      if ((hints += dt) > 6) { hints = 0; const h = HINTS.find(([k, when]) => !st.d.told.includes(k) && when()); if (h) { st.d.told.push(h[0]); ui.toast(h[2]); } }
    },
    render(_alpha, dt) {
      // Small rooms move closer to the camera, fights always use the full stage.
      const { map } = world, short = scene.on ? meta.view!.short! : clamp((ctx.canvas.width < ctx.canvas.height ? map.w : map.h) * 16 + 4, 140, meta.view!.short!);
      if (short !== near) { near = short; ctx.view.configure({ short }); }
      const d = Math.min(dt, 0.05), z = scene.on && scene.cam.z > 0.004 ? scene.cam.z : 0, move = z ? `scale(${(1 + z).toFixed(3)})` : '';
      if (ctx.canvas.style.transform !== move) ctx.canvas.style.transform = move;
      if (z) ctx.canvas.style.transformOrigin = `${(scene.cam.x * ctx.view.css).toFixed(1)}px ${(scene.cam.y * ctx.view.css).toFixed(1)}px`;
      if (scene.on) { const { biome } = world.map, l = biome.indoor ? (biome.dark ? ([0.8, 0.78, 0.95] as const) : ([0.98, 0.95, 0.95] as const)) : daylight(clock(st.d.time)); scene.draw([0.3 + l[0] * 0.7, 0.3 + l[1] * 0.7, 0.35 + l[2] * 0.65], biome.look === 'innen' || biome.look === 'hoehle' ? [] : [0, 1, 2, 3, 4, 5, 6].map((i) => biome.trees[i % biome.trees.length]), biome.indoor ? [] : [...biome.flowers, biome.tall, biome.tall], (w, h) => view.weather(biome.look, d, w, h, biome.indoor ? 0 : clamp((0.95 - (l[0] + l[1]) / 2) * 1.9))); }
      else view.draw(world, d, { build: build.on ? build : null, stick: mode === 'play' && !world.busy && Math.hypot(stick.x, stick.y) > 0 ? stick.base : null });
    },
    pause: () => { if (mode === 'play' && !scene.on && !world.busy) story.save(); /* A scene is saved as a whole, a fight after every turn. */ },
    resume: () => { if (mode === 'play' && !scene.on && !world.busy) story.song(); },
    destroy() { ctx.canvas.style.transform = ''; offView(); stick.destroy(); renderer.destroy(); ctx.ui.removeEventListener('pointerdown', anywhere); },
  };
  if (ctx.debug) Object.assign(game, { debug: { st, world, view, scene, ui, story, get mode() { return mode; } } });
  return game;
};
export default create;
