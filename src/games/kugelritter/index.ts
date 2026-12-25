import { Atlas, Renderer, clamp, pixelFont, type AtlasJson, type CreateGame, type Game, type Touch } from '@kit';
import atlasJson from './art/atlas.json';
import colorUrl from './art/atlas.png?url';
import normalUrl from './art/atlas.n.png?url';
import { FRESH, NO_RUN, Progress } from './progress';
import { Bot } from './sim/bot';
import { BOONS, type BoonId, type Mission } from './sim/data';
import type { TableId } from './sim/table';
import { World, type Setup, type SimEvent, type Snapshot } from './sim/world';
import { SONGS, play } from './sound';
import { Ui } from './ui/ui';
import { View } from './view/view';

/** Smallest height that shows a whole floor and the score board. */
const TALL = 352, WIDE = 208;

const create: CreateGame = async (ctx) => {
  const { audio, haptic, input } = ctx;
  const [atlas, font] = await Promise.all([Atlas.load(atlasJson as AtlasJson, colorUrl, normalUrl), pixelFont('Jersey', 13)]);
  const view = new View(new Renderer(ctx.canvas, atlas, font), ctx.view), progress = new Progress(ctx.save('fortschritt', FRESH)), kept = ctx.save('lauf', NO_RUN);
  let mode: 'title' | 'play' | 'card' = 'title', world!: World, bot = new Bot(0.8), wait = 0, after: (() => void) | null = null, frames = 0, auto = false, demoFor: TableId | null = null, hints = 0;

  const ui = new Ui(ctx.ui, atlas, progress, {
    sound: (k) => play(audio, k),
    start: (t, hard) => start(progress.setup(t, hard)),
    resume: () => { if (kept.data.run) start(kept.data.run.setup, kept.data.run); },
    backdrop: demo, choose, pick,
    daily: () => start(progress.dailySetup()),
  }, haptic);
  ui.onHome = title;

  /* ------------------------------------------------ games */
  function demo(t: TableId) { if (demoFor === t && mode === 'title') return; demoFor = t; mode = 'title'; world = new World({ ...progress.setup(t, false), seed: 5 }); world.choose(world.offers()[0]); bot = new Bot(0.8); view.head = 0; view.reset(world); }
  function title() { mode = 'title'; after = null; ctx.pausable(false); ui.hud(null); demo(progress.data.table); ui.title(kept.data.run); audio.layer('hot', 0); audio.play(SONGS.menu); }
  /** An old game that nobody will finish still pays out. */
  function book(run: Snapshot) { kept.data.run = null; kept.write(); return progress.finish(run); }
  function start(setup: Setup, from?: Snapshot) {
    if (!from && kept.data.run) { book(kept.data.run); setup = setup.day ? progress.dailySetup() : progress.setup(setup.table, setup.hard); }
    demoFor = null; mode = 'play'; after = null; hints = 0;
    world = new World({ ...setup, seed: setup.day ? setup.seed : undefined }, from);
    ui.close(); ui.hud(world); ui.tick(world, 0); measure(); view.reset(world); input.release(); ctx.pausable(true);
    audio.layer('hot', 0); audio.play(world.boss.awake ? SONGS.boss : SONGS[setup.table]);
    drain();
    if (world.phase === 'choose') ui.choose(world);
    keep();
  }
  function choose(o: Mission | 'boss') { ui.close(); input.release(); world.choose(o); drain(); }
  function pick(b: BoonId) { ui.close(); input.release(); world.pick(b); drain(); keep(); }
  function keep() { if (mode !== 'title' && world.phase !== 'over') { kept.data.run = world.snapshot(); kept.write(); } }
  function finish() {
    if (mode !== 'play') return;
    mode = 'card'; ctx.pausable(false); ui.hud(null);
    const run = world.snapshot(), r = book(run); audio.layer('hot', 0); audio.play(SONGS.menu);
    ui.over(run, r, { again: () => start(run.setup.day ? progress.dailySetup() : progress.setup(run.setup.table, run.setup.hard)), tables: () => { title(); ui.tables(); } });
  }
  function crowned(first: boolean) {
    mode = 'card'; ctx.pausable(false);
    ui.won(world, first, {
      on: () => { mode = 'play'; ui.close(); ctx.pausable(true); input.release(); },
      next: () => { mode = 'play'; finish(); },
    });
  }
  ctx.pauseAction('Spiel beenden', () => { if (mode === 'play') { ui.close(); finish(); } });
  function measure() { view.head = mode === 'title' ? 0 : ctx.view.width > ctx.view.height ? 4 : Math.ceil(ui.headHeight / ctx.view.css) - ctx.view.safe.top; }

  /* ------------------------------------------------ thumbs */
  // The left flipper points right, so it is side 1.
  const sides = new Map<Touch, -1 | 1 | 0>(); let spring: Touch | 'key' | null = null, keyLeft = false, keyRight = false;
  const hands = () => { if (auto) return; const on = (s: -1 | 1) => [...sides.values()].some((v) => v === s || v === 0) || (s > 0 ? keyLeft : keyRight); world.press(-1, on(-1)); world.press(1, on(1)); };
  input.on('down', (t) => {
    if (mode !== 'play' || world.phase !== 'play') return;
    if (world.waiting && !spring) { spring = t; world.charge(true); return; }
    sides.set(t, progress.data.oneThumb ? 0 : t.x < ctx.view.width / 2 ? 1 : -1); hands(); drain();
  });
  input.on('up', (t) => { if (t === spring) { spring = null; if (mode === 'play') world.charge(false); drain(); } if (sides.delete(t)) { hands(); drain(); } });
  input.on('swipe', (t) => { if (mode === 'play' && t.dir !== 'down' && !world.waiting) { if (!world.nudge(t.dir === 'left' ? -1 : t.dir === 'right' ? 1 : 0)) play(audio, 'nope'); drain(); } });
  input.on('key', (k) => { if (mode === 'play' && (k === 'KeyQ' || k === 'KeyE' || k === 'KeyW')) { world.nudge(k === 'KeyQ' ? -1 : k === 'KeyE' ? 1 : 0); drain(); } });
  function keyboard() {
    const k = input.keys, both = k.has('Space'), l = both || k.has('ArrowLeft') || k.has('KeyA'), r = both || k.has('ArrowRight') || k.has('KeyD'), pull = both || k.has('ArrowDown') || k.has('KeyS') || k.has('Enter');
    if (pull && world.waiting && !spring) { spring = 'key'; world.charge(true); }
    if (!pull && spring === 'key') { spring = null; world.charge(false); }
    if (l !== keyLeft || r !== keyRight) { keyLeft = l && spring !== 'key'; keyRight = r && spring !== 'key'; hands(); }
  }

  /* ------------------------------------------------ what happened */
  function hear(e: SimEvent) {
    switch (e.t) {
      case 'flip': play(audio, e.on ? 'flip' : 'drop'); if (e.on) haptic('tick'); break;
      case 'bumper': play(audio, e.id.startsWith('mover') ? 'teich' : world.setup.table); haptic('tick'); break;
      case 'sling': play(audio, 'sling'); break; case 'target': play(audio, 'target'); break; case 'drop': play(audio, 'shield'); haptic('tick'); break; case 'bank': play(audio, 'bank'); break;
      case 'lane': play(audio, 'lane'); break; case 'spin': play(audio, 'spin', clamp(e.power / 4, 0, 10)); break; case 'crystal': play(audio, 'crystal'); break; case 'crash': play(audio, 'crash'); break; case 'rad': play(audio, 'rad'); break;
      case 'shot': play(audio, 'shot', Math.min(10, (e.combo - 1) * 2)); break;
      case 'rail': case 'hole': case 'portal': case 'magnet': case 'launch': play(audio, e.t); if (e.t === 'launch') haptic('bump'); break;
      case 'kick': play(audio, 'kick'); haptic('bump'); ui.say('Hoppla, gerettet!'); break; case 'fire': play(audio, 'fire'); haptic('thud'); break;
      case 'item': case 'coin': play(audio, e.t); break; case 'shoo': play(audio, 'shoo'); break;
      case 'say': ui.say(e.text, e.big); break;
      case 'mission':
        play(audio, e.what); audio.layer('hot', e.what === 'start' || e.what === 'step' ? 1 : 0);
        if (e.what === 'done') { haptic('cheer'); ui.say(`${e.mission.name} geschafft!`, true); ui.say(`${world.info.hostName}: ${e.mission.done}`, true, 2.6); keep(); }
        else if (e.what === 'fail') ui.say('Zeit um! Hol dir einen neuen Auftrag'); else if (e.what === 'step') ui.say('Gut! Und weiter:', true, 1);
        break;
      case 'multi': play(audio, 'multi'); haptic('cheer'); ui.say('Deine Schwester rollt mit!', true); break;
      case 'jackpot': play(audio, 'jackpot'); haptic('cheer'); ui.say(`Jackpot! ${e.n.toLocaleString('de-DE')}`, true); break;
      case 'extra': play(audio, 'extra'); haptic('cheer'); break;
      case 'drain': play(audio, e.saved ? 'saved' : 'drop'); if (e.saved) { haptic('bump'); ui.say('Das Netz hält! Weiter geht’s'); } break;
      case 'lost': play(audio, 'drain'); haptic('thud'); if (e.left > 0) ui.say(e.bonus ? `Kugelbonus ${e.bonus.toLocaleString('de-DE')}` : e.left === 1 ? 'Letzte Kugel!' : `Noch ${e.left} Kugeln`, true); keep(); break;
      case 'over': play(audio, 'over'); wait = 1.3; after = finish; break;
      case 'nudge': play(audio, 'nudge'); haptic('bump'); break;
      case 'gift': play(audio, 'gift'); haptic('cheer'); ui.say(`${BOONS[e.id].name}!`, true); break;
      case 'choose': if (mode === 'play') ui.choose(world); break;
      case 'boss':
        if (e.what === 'wake') { play(audio, 'wake'); haptic('thud'); audio.play(SONGS.boss); audio.layer('hot', 0); ui.say(`${world.info.bossName}: ${world.info.bossLine}`, true, 3.4); ui.say(world.info.bossTip, true, 3.2); }
        else if (e.what === 'down') { play(audio, 'down'); haptic('cheer'); audio.play(SONGS[world.setup.table]); const first = !world.setup.day && progress.beat(world.setup.table); keep(); wait = 2.4; after = () => crowned(first); }
        else { play(audio, e.what === 'hurt' ? 'hurt' : e.what === 'pop' ? 'pop' : e.what === 'tock' ? 'tock' : e.what === 'warn' ? 'warn' : 'act'); if (e.what === 'hurt') { haptic('thud'); if (world.boss.angry) audio.layer('hot', 1); } }
        break;
    }
  }
  function drain() { const list = world.events; world.events = []; for (const e of list) { view.on(e, world); if (mode !== 'title') hear(e); } }

  let wide: boolean | null = null, size = '';
  const stage = ctx.canvas.parentElement!, offView = ctx.view.onResize(() => {
    // Upright the width counts, but a whole floor always has to fit the height.
    const w = stage.clientWidth, h = stage.clientHeight, dpr = window.devicePixelRatio || 1, key = `${w}x${h}x${dpr}`;
    if (key !== size) { size = key; wide = w > h; const s = Math.max(1, Math.min(Math.floor((w * dpr) / WIDE), Math.floor((h * dpr) / TALL))); ctx.view.configure({ short: (Math.min(w, h) * dpr) / s - 0.01 }); }
    if (mode === 'play') measure();
  });

  title();

  const game: Game & { debug?: unknown } = {
    update(dt) {
      frames++;
      if (view.freeze > 0) { view.freeze -= dt; return; }
      if (view.slow > 0) { view.slow -= dt; if (frames % 3) return; }
      if (mode === 'title') { bot.step(world, dt); world.step(dt); if (world.phase === 'over') { demoFor = null; demo(world.setup.table); } drain(); return; }
      if (mode !== 'play') return;
      if (after && (wait -= dt) <= 0) { const f = after; after = null; f(); return; }
      if (auto) bot.step(world, dt); else keyboard();
      // After the last hit the fight is over, whatever the balls do.
      if (after && world.stats.bossWon) world.saver = Math.max(world.saver, 3);
      world.step(dt); drain();
      if (world.charging && frames % 6 === 0) play(audio, 'wind', world.power * 14);
      ui.tick(world, dt);
      if (progress.data.hints) teach();
    },
    render(alpha, dt) { view.draw(world, mode === 'card' || view.freeze > 0 || view.slow > 0 || world.phase !== 'play' ? 0 : alpha, Math.min(dt, 0.05)); },
    pause() { keep(); progress.write(); },
    destroy() { offView(); view.r.destroy(); },
  };
  /** Four short lines during the first game. */
  function teach() {
    const at: [number, string][] = [[1.2, progress.data.oneThumb ? 'Tippen hebt beide Flipper' : 'Links und rechts tippen: Flipper'], [9, 'Goldene Pfeile zeigen dir den Weg'], [20, 'Wischen wackelt am Tisch'], [32, 'Halten fängt Rollo auf dem Flipper']];
    if (world.phase === 'play' && !world.waiting && !world.boss.awake && world.time > (at[hints]?.[0] ?? 0)) { if (at[hints]) ui.say(at[hints][1], false, 3.4); if (++hints > at.length) { progress.data.hints = false; progress.write(); } }
  }
  if (ctx.debug) Object.assign(game, { debug: { get world() { return world; }, get mode() { return mode; }, progress, view, ui, kept, start, auto: (on: boolean) => { auto = on; bot = new Bot(0.8); }, get wide() { return wide; } } });
  return game;
};
export default create;
