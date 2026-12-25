import { Atlas, FloatingStick, Renderer, pixelFont, type AtlasJson, type CreateGame, type Game } from '@kit';
import atlasJson from './art/atlas.json';
import colorUrl from './art/atlas.png?url';
import normalUrl from './art/atlas.n.png?url';
import { FRESH, Progress } from './progress';
import { steer } from './sim/bot';
import { GUESTS, LIGHTS, MOONS, STAGES, TRICKS, type HeroId, type StageId } from './sim/data';
import { NOVA_COST, World, type Offer, type RunSetup, type SimEvent, type Snapshot } from './sim/world';
import { SONGS, play } from './sound';
import { CHAPTERS } from './story';
import { Ui } from './ui/ui';
import { View, type Camp } from './view/view';

const create: CreateGame = async (ctx) => {
  const { audio, haptic, input } = ctx;
  const [atlas, font] = await Promise.all([Atlas.load(atlasJson as AtlasJson, colorUrl, normalUrl), pixelFont('Jersey', 13)]);
  const view = new View(new Renderer(ctx.canvas, atlas, font));
  const progress = new Progress(ctx.save('fortschritt', FRESH));
  const run = ctx.save<{ night: Snapshot | null }>('nacht', { night: null });
  const stick = new FloatingStick(input, ctx.view);

  let mode: 'title' | 'night' | 'card' | 'over' = 'title', world!: World, clock = 0, saveIn = 0, wait = 0, after: (() => void) | null = null, novaTold = false, hintAt = 0, beat = 0;
  const HINTS: [number, string][] = [[0.6, 'Zieh irgendwo, um zu laufen'], [5.5, 'Geleuchtet wird ganz von allein'], [11, 'Sammle Funkel für neue Gaben'], [17, 'Der Pfeil zeigt zur nächsten Laterne']];

  const ui = new Ui(ctx.ui, atlas, {
    sound: (k) => play(audio, k),
    start: (o) => launch(o.daily ? { ...o, perms: o.perms ?? {} } : { ...o, perms: { ...progress.data.perms }, bond: progress.rank(o.hero) }),
    resume: () => { const n = run.data.night; if (n) begin(n.setup, n); },
    look: (hero, stage) => { if (progress.hasHero(hero)) progress.data.hero = hero; if (progress.hasStage(stage)) progress.data.stage = stage; progress.write(); if (world.setup.stage !== stage) backdrop(hero, stage); },
    touch: (x, y) => view.campAt(x / ctx.view.css, y / ctx.view.css),
    buy: (id) => progress.buy(id),
    befriend: (id) => { progress.data.pal = id; progress.write(); play(audio, id ? 'friend' : 'back'); },
    nova, home: title,
  }, haptic);
  input.on('key', (k) => { ui.onKey?.(k); if (k === 'Space' && mode === 'night') nova(); });
  let lastTap = -1;
  input.on('tap', () => { if (mode !== 'night') return; if (clock - lastTap < 0.32) { nova(); lastTap = -1; } else lastTap = clock; });
  ctx.pauseAction('Nacht beenden', () => { if (mode === 'night' || mode === 'card') finish(); });

  function setWorld(w: World) { world = w; w.view = { w: ctx.view.width, h: ctx.view.height }; view.reset(w); }
  function backdrop(hero: HeroId, stage: StageId) { setWorld(new World({ hero, stage, endless: true, perms: {}, seed: 11 })); }

  function title() {
    mode = 'title'; after = null;
    ctx.pausable(false); ui.hud(false);
    backdrop(progress.data.hero, progress.data.stage);
    const n = run.data.night;
    ui.title(progress, n && { time: n.time, hero: n.setup.hero });
    audio.play(SONGS.menu);
  }
  /** Shows what is new of the story, then goes on. */
  function tell(ids: string[], hero: HeroId, next: () => void) {
    const id = ids[0];
    if (!id) { next(); return; }
    ui.story(CHAPTERS[id], hero, () => tell(ids.slice(1), hero, next));
  }
  function launch(setup: RunSetup) { tell(setup.daily ? [] : progress.fresh('start', setup.stage), setup.hero, () => begin(setup)); }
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
      play(audio, o.kind === 'evo' ? 'evo' : o.kind === 'dream' ? 'guestdone' : 'tap'); world.choose(o); ui.close();
      if (o.kind === 'evo') view.on({ t: 'nova' }, world); else if (o.kind === 'dream') view.on({ t: 'level', dream: true }, world);
      if (world.phase === 'choose') offer(); else { mode = 'night'; input.release(); }
    }, () => { world.rerolls--; offer(); });
  }
  function nova() {
    if (mode !== 'night' || view.intro) return;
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
    if (r.friends.length) play(audio, 'friend');
    if (r.bond?.up) play(audio, 'heartUp');
    tell(r.won ? progress.fresh(`${setup.stage}!`) : [], setup.hero, () => ui.over(world, { ...r, hearts: progress.data.bond[setup.hero] ?? 0, opened: r.stage ? `Neuer Ort: ${STAGES[r.stage].name}` : r.moon ? `Neue Mondphase: ${MOONS[r.moon]}` : null }, () => setup.daily ? launch({ ...setup }) : launch({ ...setup, bond: progress.rank(setup.hero), pal: progress.data.pal, stage: r.stage ?? setup.stage, moon: r.stage ? 0 : setup.moon, endless: setup.endless && !r.stage, perms: { ...progress.data.perms }, seed: undefined }), title));
  }

  function hear(e: SimEvent) {
    switch (e.t) {
      case 'hit': play(audio, e.crit ? 'crit' : 'hit'); break;
      case 'sleep': play(audio, 'sleep'); break;
      case 'shoot': if (e.kind !== 'gluehwurm' && e.kind !== 'schein' && e.kind !== 'stern') play(audio, e.kind); break;
      case 'boom': play(audio, e.kind === 'blase' ? 'plopp' : e.kind === 'stern' ? 'stern' : 'puff'); break;
      case 'ouch': play(audio, 'ouch'); haptic('bump'); break;
      case 'pick': if (e.kind === 'funkel') play(audio, 'pick', Math.min(12, (world.xp / world.need()) * 12)); else if (e.kind !== 'truhe' && e.kind !== 'glas') play(audio, e.kind === 'herz' ? 'heart' : e.kind === 'staub' ? 'dust' : 'magnet'); break;
      case 'level': play(audio, e.dream ? 'dream' : 'level'); wait = e.dream ? 0.7 : 0.28; after = offer; break;
      case 'lantern': play(audio, 'lantern'); haptic('cheer'); ui.toast(`${LIGHTS[e.light].name}: ${LIGHTS[e.light].text}`, 3); if (e.n === 6) ui.toast('Alle sechs Laternen brennen!', 3); break;
      case 'guest': play(audio, 'guest'); ui.toast(GUESTS[e.kind].call, 3.4); break;
      case 'guestdone': play(audio, 'guestdone'); haptic('cheer'); ui.toast(GUESTS[e.kind].done); break;
      case 'guestgone': play(audio, 'back'); ui.toast(e.kind === 'stibitz' ? 'Stibitz ist entwischt' : e.kind === 'schnuppe' ? 'Die Sternschnuppe ist verglüht' : e.kind === 'mondkreis' ? 'Der Mondkreis ist verblasst' : 'Die Lichtlein fanden allein heim'); break;
      case 'light': play(audio, 'light', e.n * 2); haptic('tick'); break;
      case 'jar': play(audio, e.bang ? 'bang' : 'jar'); if (e.bang) haptic('bump'); break;
      case 'dodge': play(audio, 'dodge'); break;
      case 'pop': play(audio, 'pop'); break;
      case 'angry': play(audio, 'angry'); haptic('thud'); ui.toast('Jetzt ist der Boss wütend!'); break;
      case 'nova': play(audio, 'nova'); play(audio, ({ fox: 'novaFox', rabbit: 'novaRabbit', hedgehog: 'novaHedgehog', frog: 'novaFrog', cat: 'novaCat', owl: 'novaOwl' } as const)[world.setup.hero]); break;
      case 'leader': play(audio, 'leader'); ui.toast(`Ein Anführer! ${TRICKS[e.trick].name}`, 3); break;
      case 'shell': play(audio, e.gone ? 'plopp' : 'shell'); break;
      case 'skin': play(audio, 'plopp'); haptic('bump'); break;
      case 'gust': play(audio, 'gust'); break;
      case 'ring': play(audio, 'ring'); break;
      case 'dark': play(audio, 'dark'); ui.toast('Sie pustet dein Licht klein!'); break;
      case 'inhale': play(audio, 'inhale'); ui.toast('Schnauf holt tief Luft!'); break;
      case 'pal': if (e.work !== 'throw' && e.work !== 'fetch') play(audio, 'pal'); break;
      case 'beat': play(audio, 'beat'); ui.toast(e.kind === 'ring' ? 'Sie kommen von allen Seiten!' : 'Ein Schwarm zieht vorbei!'); break;
      case 'boss': play(audio, 'boss'); haptic('thud'); audio.play(SONGS.boss); audio.layer('drums', 1); audio.layer('hot', 1); ui.bossName(e.name); ui.intro(e.name); input.release(); break;
      case 'bosscast': play(audio, 'cast'); break;
      case 'land': play(audio, 'land'); haptic('thud'); break;
      case 'bossdown': play(audio, 'won'); haptic('cheer'); audio.play(world.setup.endless ? SONGS[world.setup.stage] : null); break;
      case 'chest': { play(audio, 'chest'); haptic('cheer'); const { gifts } = e; wait = 0.2; const next = after; after = () => { mode = 'card'; input.release(); ui.chest(world, gifts, () => { ui.close(); if (gifts.some((g: Offer) => g.kind === 'evo')) { play(audio, 'evo'); view.on({ t: 'nova' }, world); } if (next) next(); else { mode = 'night'; world.hero.safe = Math.max(world.hero.safe, 0.9); } }); }; break; }
      case 'revive': play(audio, 'lantern'); ui.toast('Das zweite Streichholz zündet!'); break;
      case 'dead': play(audio, 'dead'); haptic('thud'); audio.play(null); wait = 1.5; after = finish; break;
      case 'won': wait = 2.6; after = finish; break;
    }
  }
  function drain() { const list = world.events; world.events = []; for (const e of list) { view.on(e, world); hear(e); } }

  /** Who sits at the fire of the title. */
  function camp(): Camp {
    const d = progress.data, stage = world.setup.stage, calm = d.best.won.includes(stage);
    return { ...ui.fireplace(ctx.view.css), sel: ui.hero, open: d.heroes, pals: progress.friends(), pal: d.pal, boss: calm ? STAGES[stage].boss : null, calm };
  }
  const offView = ctx.view.onResize((v) => { if (world) world.view = { w: v.width, h: v.height }; });
  title();

  const game: Game & { debug?: unknown } = {
    update(dt) {
      clock += dt;
      if (view.freeze > 0) { view.freeze -= dt; return; }
      // The end of a boss plays at a third of the speed.
      if (view.slow > 0) { view.slow -= dt; if (++beat % 3) return; }
      if (mode !== 'night') return;
      // The world holds its breath for a moment before a card or the result shows.
      if (after) { drain(); if ((wait -= dt) <= 0) { const f = after; after = null; f(); } return; }
      const m = stick.read();
      world.step(dt, m.x, m.y); drain();
      ui.tick(world);
      if (progress.data.hints) { const h = HINTS[hintAt]; if (!h) { progress.data.hints = false; progress.write(); } else if (clock > h[0]) { ui.toast(h[1], 4); hintAt++; } }
      if (world.nova >= NOVA_COST && !novaTold) { novaTold = true; play(audio, 'novaReady'); if (progress.data.totals.nights < 3) ui.toast('Funkelstoß bereit: doppelt tippen!', 3.5); } else if (world.nova < NOVA_COST) novaTold = false;
      audio.layer('drums', world.time > 25 || world.boss ? 1 : 0); audio.layer('hot', world.boss || world.foes.length > 70 || world.time > 240 ? 1 : 0);
      if ((saveIn -= dt) < 0) { saveIn = 8; store(); }
    },
    render(alpha, dt) { view.draw(world, mode === 'card' || mode === 'over' || after ? 1 : alpha, Math.min(dt, 0.05), { stick, hud: mode === 'night' || mode === 'card', camp: mode === 'title' ? camp() : undefined }); },
    pause: store,
    destroy() { offView(); stick.destroy(); view.r.destroy(); },
  };
  if (ctx.debug) Object.assign(game, { debug: { get world() { return world; }, get mode() { return mode; }, begin, progress, view, finish, steer, bot: (on: boolean) => { stick.read = on ? () => { if (world.nova >= NOVA_COST) nova(); return steer(world); } : FloatingStick.prototype.read; } } });
  return game;
};
export default create;
