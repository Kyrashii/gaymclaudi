import { Atlas, FloatingStick, Renderer, pixelFont, type AtlasJson, type CreateGame, type Game } from '@kit';
import atlasJson from './art/atlas.json';
import colorUrl from './art/atlas.png?url';
import normalUrl from './art/atlas.n.png?url';
import { FRESH, Progress } from './progress';
import { pick, steer } from './sim/bot';
import { STAGES, type HeroId, type StageId } from './sim/data';
import { NOVA_COST, World, type Offer, type RunSetup, type SimEvent, type Snapshot } from './sim/world';
import { SONGS, play } from './sound';
import { Ui } from './ui/ui';
import { View } from './view/view';

const create: CreateGame = async (ctx) => {
  const { audio, haptic, input } = ctx;
  const [atlas, font] = await Promise.all([Atlas.load(atlasJson as AtlasJson, colorUrl, normalUrl), pixelFont('Jersey', 13)]);
  const view = new View(new Renderer(ctx.canvas, atlas, font));
  const progress = new Progress(ctx.save('fortschritt', FRESH));
  const run = ctx.save<{ night: Snapshot | null }>('nacht', { night: null });
  const stick = new FloatingStick(input, ctx.view);

  let mode: 'title' | 'night' | 'card' | 'over' = 'title', world!: World, clock = 0, saveIn = 0, wait = 0, after: (() => void) | null = null, demo = { x: 0, y: 0 }, novaTold = false, hintAt = 0;
  const HINTS: [number, string][] = [[0.6, 'Zieh irgendwo, um zu laufen'], [5.5, 'Geleuchtet wird ganz von allein'], [11, 'Sammle Funkel für neue Gaben'], [17, 'Der Pfeil zeigt zur nächsten Laterne']];

  const ui = new Ui(ctx.ui, {
    sound: (k) => play(audio, k),
    start: (o) => begin({ ...o, perms: { ...progress.data.perms } }),
    resume: () => { const n = run.data.night; if (n) begin(n.setup, n); },
    look: (hero, stage) => { progress.data.hero = hero; progress.data.stage = stage; progress.write(); backdrop(hero, stage); },
    buy: (id) => progress.buy(id),
    nova, home: title,
  }, haptic);
  input.on('key', (k) => { ui.onKey?.(k); if (k === 'Space' && mode === 'night') nova(); });
  let lastTap = -1;
  input.on('tap', () => { if (mode !== 'night') return; if (clock - lastTap < 0.32) { nova(); lastTap = -1; } else lastTap = clock; });
  ctx.pauseAction('Nacht beenden', () => { if (mode === 'night' || mode === 'card') finish(); });

  function setWorld(w: World) { world = w; w.view = { w: ctx.view.width, h: ctx.view.height }; view.reset(w); }
  function backdrop(hero: HeroId, stage: StageId) { setWorld(new World({ hero, stage, endless: true, perms: { kraft: 3 } })); }

  function title() {
    mode = 'title'; after = null;
    ctx.pausable(false); ui.hud(false);
    backdrop(progress.data.hero, progress.data.stage);
    const n = run.data.night;
    ui.title(progress, n && { time: n.time, hero: n.setup.hero });
    audio.play(SONGS.menu);
  }
  function begin(setup: RunSetup, from?: Snapshot) {
    setWorld(new World(setup, from));
    mode = 'night'; clock = 0; saveIn = 8; hintAt = 0; novaTold = false; after = null;
    if (!from) { run.data.night = null; run.write(); }
    ui.close(); ui.hud(true); ui.toast(STAGES[setup.stage].name); ctx.pausable(true); input.release();
    audio.layer('drums', 0); audio.layer('hot', 0); audio.play(SONGS[setup.stage]);
    if (world.phase === 'choose') offer();
  }
  function store() { if ((mode === 'night' || mode === 'card') && (world.phase === 'play' || world.phase === 'choose')) { run.data.night = world.snapshot(); run.write(); } }

  function offer() {
    mode = 'card'; input.release();
    const offers = world.offers(3);
    ui.choose(world, offers, (o) => {
      play(audio, o.kind === 'evo' ? 'evo' : 'tap'); world.choose(o); ui.close();
      if (o.kind === 'evo') view.on({ t: 'nova' }, world);
      if (world.phase === 'choose') offer(); else { mode = 'night'; input.release(); }
    }, () => { world.rerolls--; offer(); });
  }
  function nova() {
    if (mode !== 'night') return;
    if (!world.releaseNova()) { if (world.nova < NOVA_COST) play(audio, 'nope'); return; }
    haptic('thud');
  }
  function finish() {
    if (mode === 'over') return;
    mode = 'over'; after = null; ctx.pausable(false); input.release(); ui.hud(false);
    run.data.night = null; run.write();
    const { setup } = world, r = progress.finish(world);
    if (r.quests.length) play(audio, 'chest');
    audio.play(SONGS.menu);
    ui.over(world, { ...r, opened: r.stage ? `Neuer Ort: ${STAGES[r.stage].name}` : null }, () => begin({ ...setup, stage: r.stage ?? setup.stage, endless: setup.endless && !r.stage, perms: { ...progress.data.perms }, seed: undefined }), title);
  }

  function hear(e: SimEvent) {
    switch (e.t) {
      case 'hit': play(audio, e.crit ? 'crit' : 'hit'); break;
      case 'sleep': play(audio, 'sleep'); break;
      case 'shoot': if (e.kind !== 'gluehwurm' && e.kind !== 'schein' && e.kind !== 'stern') play(audio, e.kind); break;
      case 'boom': play(audio, e.kind === 'blase' ? 'plopp' : e.kind === 'stern' ? 'stern' : 'puff'); break;
      case 'ouch': play(audio, 'ouch'); haptic('bump'); break;
      case 'pick': if (e.kind === 'funkel') play(audio, 'pick', Math.min(12, (world.xp / world.need()) * 12)); else if (e.kind !== 'truhe') play(audio, e.kind === 'herz' ? 'heart' : e.kind === 'staub' ? 'dust' : 'magnet'); break;
      case 'level': play(audio, 'level'); wait = 0.28; after = offer; break;
      case 'lantern': play(audio, 'lantern'); haptic('cheer'); ui.toast(e.n < 6 ? `Laterne ${e.n} von 6 brennt` : 'Alle Laternen brennen!'); break;
      case 'nova': play(audio, 'nova'); break;
      case 'beat': play(audio, 'beat'); ui.toast(e.kind === 'ring' ? 'Sie kommen von allen Seiten!' : 'Ein Schwarm zieht vorbei!'); break;
      case 'boss': play(audio, 'boss'); haptic('thud'); audio.play(SONGS.boss); audio.layer('drums', 1); audio.layer('hot', 1); ui.bossName(e.name); ui.toast(`${e.name} ist aufgewacht!`, 3.2); break;
      case 'bosscast': play(audio, 'cast'); break;
      case 'land': play(audio, 'land'); haptic('thud'); break;
      case 'bossdown': play(audio, 'won'); haptic('cheer'); audio.play(world.setup.endless ? SONGS[world.setup.stage] : null); break;
      case 'chest': { play(audio, 'chest'); haptic('cheer'); const { gifts } = e; wait = 0.2; const next = after; after = () => { mode = 'card'; input.release(); ui.chest(world, gifts, () => { ui.close(); if (gifts.some((g: Offer) => g.kind === 'evo')) { play(audio, 'evo'); view.on({ t: 'nova' }, world); } if (next) next(); else { mode = 'night'; world.hero.safe = Math.max(world.hero.safe, 0.9); } }); }; break; }
      case 'revive': play(audio, 'lantern'); ui.toast('Das zweite Streichholz zündet!'); break;
      case 'dead': play(audio, 'dead'); haptic('thud'); audio.play(null); wait = 1.5; after = finish; break;
      case 'won': wait = 2.6; after = finish; break;
    }
  }
  function drain(loud: boolean) { const list = world.events; world.events = []; for (const e of list) { view.on(e, world); if (loud) hear(e); } }

  const offView = ctx.view.onResize((v) => { if (world) world.view = { w: v.width, h: v.height }; });
  title();

  const game: Game & { debug?: unknown } = {
    update(dt) {
      clock += dt;
      if (view.freeze > 0) { view.freeze -= dt; return; }
      if (mode === 'title') {
        // Behind the title the game plays itself.
        if (world.phase === 'choose') world.choose(pick(world, world.offers()));
        if (world.phase === 'dead') backdrop(world.setup.hero, world.setup.stage);
        if (Math.floor(clock * 8) !== Math.floor((clock - dt) * 8)) demo = steer(world);
        world.step(dt, demo.x, demo.y); drain(false);
        return;
      }
      if (mode !== 'night') return;
      // The world holds its breath for a moment before a card or the result shows.
      if (after) { drain(true); if ((wait -= dt) <= 0) { const f = after; after = null; f(); } return; }
      const m = stick.read();
      world.step(dt, m.x, m.y); drain(true);
      ui.tick(world);
      if (progress.data.hints) { const h = HINTS[hintAt]; if (!h) { progress.data.hints = false; progress.write(); } else if (clock > h[0]) { ui.toast(h[1], 4); hintAt++; } }
      if (world.nova >= NOVA_COST && !novaTold) { novaTold = true; play(audio, 'novaReady'); if (progress.data.totals.nights < 3) ui.toast('Funkelstoß bereit: doppelt tippen!', 3.5); } else if (world.nova < NOVA_COST) novaTold = false;
      audio.layer('drums', world.time > 25 || world.boss ? 1 : 0); audio.layer('hot', world.boss || world.foes.length > 70 || world.time > 240 ? 1 : 0);
      if ((saveIn -= dt) < 0) { saveIn = 8; store(); }
    },
    render(alpha, dt) { view.draw(world, mode === 'card' || mode === 'over' || after ? 1 : alpha, Math.min(dt, 0.05), { stick, hud: mode === 'night' || mode === 'card', lift: mode === 'title' ? ui.portraitLift(ctx.view.css) : undefined }); },
    pause: store,
    destroy() { offView(); stick.destroy(); view.r.destroy(); },
  };
  if (ctx.debug) Object.assign(game, { debug: { get world() { return world; }, get mode() { return mode; }, begin, progress, view, finish, steer, bot: (on: boolean) => { stick.read = on ? () => { if (world.nova >= NOVA_COST) nova(); return steer(world); } : FloatingStick.prototype.read; } } });
  return game;
};
export default create;
