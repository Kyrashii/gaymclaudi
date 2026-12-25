import { Atlas, Renderer, clamp, pixelFont, type AtlasJson, type CreateGame, type Game, type Touch } from '@kit';
import atlasJson from './art/atlas.json';
import colorUrl from './art/atlas.png?url';
import normalUrl from './art/atlas.n.png?url';
import { FRESH, NO_TRIP, Progress, type Mode, type Trip } from './progress';
import { PROPS } from './sim/ground';
import { PERKS } from './sim/perks';
import { Bot } from './sim/bot';
import { SHIPS, WORLDS, WORLD_RANK, type WorldId } from './sim/data';
import { STAGES, daily, daySeed, endless, parade, stageOf } from './sim/stages';
import { World, type SimEvent, type Snapshot, type Stage } from './sim/world';
import { SONGS, play } from './sound';
import { Ui } from './ui/ui';
import { View } from './view/view';

const GAIN = 1.3, DRAG_TIME = 0.1, SLOW = 0.1;
const HINTS: [number, string][] = [[0.4, 'Zieh irgendwo, dein Putzer folgt dem Daumen'], [5, 'Geputzt wird ganz von allein'], [10.5, 'Nur der helle Punkt in der Mitte ist empfindlich'], [17, 'Knapp vorbei füllt deinen Schaum'], [24, 'Doppelt tippen oder der Schaumknopf: Dreck wird zu Sternen'], [33, 'Daumen hoch: Die Zeit läuft zäh, aber dein Glanz sinkt']];

const create: CreateGame = async (ctx) => {
  const { audio, haptic, input } = ctx;
  const [atlas, font] = await Promise.all([Atlas.load(atlasJson as AtlasJson, colorUrl, normalUrl), pixelFont('Jersey', 13)]);
  const view = new View(new Renderer(ctx.canvas, atlas, font), ctx.view), progress = new Progress(ctx.save('fortschritt', FRESH)), kept = ctx.save('flug', NO_TRIP);
  let mode: 'title' | 'flight' | 'end' = 'title', world!: World, trip: Trip | null = null, clock = 0, wait = 0, after: (() => void) | null = null, hint = 0, frames = 0, sky: WorldId | null = null, bot = new Bot(), auto = false;

  const ui = new Ui(ctx.ui, atlas, progress, {
    sound: (k) => play(audio, k),
    fly: (o) => fly(o),
    resume: () => { const { trip: t, at } = kept.data; if (t && at) begin(t, at); },
    backdrop: (w) => { if (world.stage.theme !== w) demo(w); },
    special,
  }, haptic);
  ui.onHome = title;

  /* ------------------------------------------------ the thumb */
  let finger: Touch | null = null, fx = 0, fy = 0, dx = 0, dy = 0, idle = 0, pace = 1, keys = true, lastDown = -1, lastX = 0, lastY = 0;
  input.on('down', (t) => {
    if (mode !== 'flight') return;
    keys = false;
    const quick = clock - lastDown < 0.32 && Math.hypot(t.x - lastX, t.y - lastY) * ctx.view.css < 70;
    // A second finger, or a quick second tap, is the foam.
    if (finger || quick) { special(); lastDown = -1; } else { lastDown = clock; lastX = t.x; lastY = t.y; }
    if (!finger) { finger = t; fx = t.x; fy = t.y; }
  });
  input.on('move', (t) => { if (t !== finger) return; dx += (t.x - fx) * GAIN; dy += (t.y - fy) * GAIN; fx = t.x; fy = t.y; });
  input.on('up', (t) => { if (t === finger) { finger = [...input.touches.values()][0] ?? null; if (finger) { fx = finger.x; fy = finger.y; } } });
  input.on('key', (k) => { if (mode === 'flight') { keys = true; if (k === 'Space' || k === 'KeyX') special(); } });
  function special() { if (mode !== 'flight' || after) return; if (!world.releaseSpecial()) play(audio, 'nope'); }

  /* ------------------------------------------------ flights */
  function setWorld(w: World) { world = w; view.reset(w); dx = dy = 0; }
  function demo(id: WorldId) { const s = STAGES.find((x) => x.world === id)!; setWorld(new World({ theme: id, sections: s.sections }, { ship: progress.data.ship, scent: 'keiner', shelf: { seife: 2 }, rank: WORLD_RANK[id], seed: 7 })); world.hp = world.maxHp = 999; }
  function title() {
    mode = 'title'; after = null; pace = 1;
    ctx.pausable(false); ui.hud(false);
    demo(progress.next?.world ?? progress.data.world);
    const { trip: t, at } = kept.data;
    ui.title(t && at && STAGES.some((s) => s.id === t.stage) ? t : null);
    audio.play(SONGS.menu);
  }
  function stageFor(t: Trip): { stage: Stage; rank: number } {
    if (t.mode === 'flug') { const s = stageOf(t.stage); return { stage: { theme: s.world, sections: s.sections }, rank: WORLD_RANK[s.world] + (t.hard ? 1 : 0) }; }
    return t.mode === 'tag' ? { stage: daily(t.seed), rank: 0.4 } : t.mode === 'parade' ? { stage: parade(), rank: 0.4 } : { stage: endless(t.seed), rank: 0 };
  }
  function fly(o: { mode: Mode; stage?: string; hard?: boolean }) {
    const d = progress.data, day = daySeed();
    // Everybody flies the same flight of the day: ship and luck come from the date, scents stay at home.
    const seed = o.mode === 'tag' ? day : (Math.random() * 2 ** 31) | 0;
    begin({ mode: o.mode, stage: o.stage ?? 'staub-1', hard: !!o.hard, seed, ship: o.mode === 'tag' ? (Object.keys(SHIPS) as Trip['ship'][])[day % 5] : d.ship, scent: o.mode === 'tag' ? 'keiner' : d.scent, patched: false });
  }
  function begin(t: Trip, from?: Snapshot) {
    const { stage, rank } = stageFor(t);
    // An endless flight builds the sections before the restored one, so its counter fits.
    if (stage.more && from) for (let i = stage.sections.length; i < from.section; i++) stage.sections.push(stage.more(i));
    trip = t;
    setWorld(new World(stage, { ship: t.ship, scent: t.scent, shelf: t.mode === 'tag' ? {} : { ...progress.data.shelf }, rank, seed: t.seed }, from));
    mode = 'flight'; clock = 0; after = null; hint = 0; lastDown = -1; idle = 0; pace = 1; keys = true; finger = null;
    ui.close(); ui.hud(true, world); ctx.pausable(true); input.release();
    ui.toast(t.mode === 'flug' ? stageOf(t.stage).name : t.mode === 'tag' ? `Tagesflug mit ${SHIPS[t.ship].name}` : ui.tripName(t));
    if (!progress.data.hints) hint = HINTS.length;
    play(audio, 'start'); audio.layer('drums', 1); audio.layer('hot', 0); sky = world.theme; audio.play(SONGS[sky]);
  }
  function forget() { kept.data.trip = null; kept.data.at = null; kept.write(); }
  function finish() {
    if (mode === 'end' || !trip) return;
    mode = 'end'; after = null; ctx.pausable(false); ui.hud(false); forget();
    const t = trip, r = progress.finish(world, t), next = t.mode === 'flug' && world.phase === 'won' ? STAGES[STAGES.findIndex((s) => s.id === t.stage) + 1] ?? null : null;
    audio.play(SONGS.menu);
    ui.over(world, t, r, { again: () => begin({ ...t, patched: false, seed: t.mode === 'tag' ? t.seed : (Math.random() * 2 ** 31) | 0 }), next: next && progress.open(next) ? next : null, go: (s) => fly({ mode: 'flug', stage: s.id, hard: t.hard && progress.log(s.id).done }), leave: () => leave(t) });
  }
  function leave(t: Trip) { title(); if (t.mode === 'flug') ui.map(stageOf(t.stage).world, t.stage); }
  function lost() {
    const t = trip!, back = world.retry();
    // Endless flights and the parade are about one go.
    if (t.mode === 'dauer') return finish();
    mode = 'end'; after = null; ctx.pausable(false); ui.hud(false); audio.play(SONGS.menu);
    // Stars and star pieces are kept whatever happens next.
    const book = () => { forget(); return progress.finish(world, t); };
    ui.lost(world, { canRetry: !!back, retry: () => { const gold = [...world.gold]; const at = { ...back!, gold }; begin({ ...t, patched: true }, at); }, again: () => { book(); begin({ ...t, patched: false }); }, leave: () => { const r = book(); if (r.news.length) ui.toast(r.news[0], 3); leave(t); } });
  }
  ctx.pauseAction('Flug abbrechen', () => { if (mode !== 'flight') return; const t = trip!; forget(); progress.finish(world, t); leave(t); });

  function hear(e: SimEvent) {
    switch (e.t) {
      case 'shoot': play(audio, world.setup.ship); break;
      case 'hit': play(audio, 'hit'); break;
      case 'pop': play(audio, e.big ? 'bigpop' : 'pop'); if (e.big) haptic('thud'); progress.meet(e.kind); break;
      case 'group': play(audio, 'group'); break;
      case 'graze': play(audio, 'graze', Math.min(7, world.shine)); break;
      case 'pick': if (e.kind === 'stern') play(audio, 'star', Math.min(12, Math.floor(world.shine * 1.2))); else { play(audio, e.kind === 'gold' ? 'gold' : e.kind === 'herz' ? 'heart' : 'soap'); haptic(e.kind === 'gold' ? 'cheer' : 'tick'); } break;
      case 'ouch': play(audio, 'ouch'); haptic('bump'); break;
      case 'dead': play(audio, 'dead'); haptic('thud'); audio.play(null); wait = 1.5; after = lost; break;
      case 'special': play(audio, 'swipe'); haptic('thud'); break;
      case 'swap': play(audio, 'swap', Math.min(16, e.n / 5)); break;
      case 'ready': play(audio, 'ready'); break;
      case 'boss': play(audio, 'boss'); haptic('thud'); audio.play(e.id === 'schmuddel' ? SONGS.finale : SONGS.boss); audio.layer('hot', 0); ui.bossIntro(e.id); break;
      case 'cast': play(audio, 'cast'); break;
      case 'phase': play(audio, 'phase'); haptic('thud'); if (e.n > 1) audio.layer('hot', 1); break;
      case 'bossdown': play(audio, 'bigpop'); play(audio, 'phase'); haptic('cheer'); progress.meet(e.id); ui.bye(e.id); audio.play(SONGS[world.theme]); break;
      case 'section': if (world.checkpoint && trip) { kept.data.trip = trip; kept.data.at = world.checkpoint; kept.write(); } audio.layer('hot', e.n >= world.stage.sections.length - 1 || (world.stage.more && e.n > 8) ? 1 : 0); if (world.stage.more && e.n && sky !== world.theme) { sky = world.theme; audio.play(SONGS[sky]); ui.toast(`Abschnitt ${e.n + 1}: ${WORLDS[sky].name}`, 3); } break;
      case 'choose': play(audio, 'find'); haptic('tick'); finger = null; input.release(); ui.choose(world, (id) => { world.choose(id); drain(true); }); break;
      case 'perk': ui.close(); play(audio, 'soap'); lastDown = -1; ui.toast(PERKS[e.id].name); break;
      case 'prop': if (!progress.data.seen.includes(e.kind)) { progress.data.seen.push(e.kind); ui.tell(PROPS[e.kind].text); } break;
      case 'burst': play(audio, e.kind === 'eis' ? 'crack' : 'fluff', Math.min(12, e.n)); break;
      case 'won': play(audio, 'won'); haptic('cheer'); audio.play(null); wait = 1.7; after = finish; break;
    }
  }
  function drain(loud: boolean) { const list = world.events; world.events = []; for (const e of list) { view.on(e, world); if (loud) hear(e); } }

  // Upright the width counts, on its side the whole field has to fit the height.
  let wide: boolean | null = null;
  const offView = ctx.view.onResize((v) => { const now = v.width > v.height; if (now !== wide) { wide = now; ctx.view.configure({ short: now ? 380 : 212 }); } });

  title();

  const game: Game & { debug?: unknown } = {
    update(dt) {
      clock += dt; frames++;
      if (view.freeze > 0) { view.freeze -= dt; return; }
      if (view.slow > 0) { view.slow -= dt; if (frames % 3) return; }
      if (mode === 'title') {
        const [x, y] = bot.move(world, dt); world.step(dt, x, y); drain(false);
        if (world.phase !== 'play' && world.y < -200) demo(world.stage.theme);
        return;
      }
      if (mode !== 'flight') return;
      if (after) { const f = after; pace = 1; world.step(dt, 0, 0); drain(true); if ((wait -= dt) <= 0 && after === f) { after = null; f(); } return; }
      if (world.choice && !auto) { dx = dy = 0; return; }
      if (auto) { const [x, y] = bot.move(world, dt); dx += x; dy += y; keys = true; }
      const a = auto ? { x: 0, y: 0 } : input.axis(), run = input.keys.has('ShiftLeft') || input.keys.has('ShiftRight') ? 95 : 215;
      if (a.x || a.y) { keys = true; dx += a.x * run * dt; dy += a.y * run * dt; }
      idle = finger || keys ? 0 : idle + dt;
      const resting = idle > DRAG_TIME;
      pace = clamp(pace + (resting ? -dt * 5 : dt * 9), SLOW, 1);
      if (resting) world.dull(dt);
      world.step(dt * pace, dx, dy); dx = dy = 0;
      drain(true);
      ui.tick(world, resting && idle > 0.5);
      if (progress.data.hints && hint < HINTS.length && world.time > HINTS[hint][0]) { ui.tell(HINTS[hint][1]); if (++hint === HINTS.length) { progress.data.hints = false; progress.write(); } }
    },
    render(alpha, dt) { view.draw(world, mode === 'end' || view.freeze > 0 || view.slow > 0 ? 0 : alpha, Math.min(dt, 0.05), { hud: mode === 'flight', still: mode === 'flight' ? pace : 1 }); },
    pause() { progress.write(); },
    destroy() { offView(); view.r.destroy(); },
  };
  if (ctx.debug) Object.assign(game, { debug: { get world() { return world; }, get mode() { return mode; }, get pace() { return pace; }, progress, fly, begin, view, ui, kept, auto: (on: boolean) => { auto = on; }, WORLDS } });
  return game;
};
export default create;
