import { Atlas, Renderer, pixelFont, type AtlasJson, type CreateGame, type Game } from '@kit';
import atlasJson from './art/atlas.json';
import colorUrl from './art/atlas.png?url';
import normalUrl from './art/atlas.n.png?url';
import { Karte } from './karte';
import { BY_ID, LEVELS } from './levels';
import { TISCH, gastOf, seats, spotOf, type Seat } from './levels/gaeste';
import type { WorldId } from './sim/level';
import { Geist, Recorder } from './geist';
import { effects, metres, newClimb, offer, stage, take, up, type Climb, type Extra } from './sim/turm';
import { World, type Ev, type Snapshot } from './sim/world';
import { FEAST, FRESH, Progress, WORLDS, today, type Feast } from './progress';
import { SONGS, play } from './sound';
import { C } from './view/look';
import { Ui, clock, label } from './ui/ui';
import { Controls } from './view/controls';
import { View } from './view/view';

const INTRO = ['Jeden Morgen weckt Pfiffikus das Frühstücksland mit frischem Tee.', 'Doch heute ist das Teefeuer weg! Graf Espresso hat es gestohlen, denn er duldet nur Kaffee.', 'Ohne Feuer bleibt alles kalt und müde. Also los, kleiner Kessel: Volldampf voraus!'];
const ENDE = ['Das Teefeuer brennt wieder!', 'Graf Espresso gibt es zu: Er war traurig, weil nie jemand mit ihm frühstücken wollte.', 'Ab heute gibt es Tee und Kaffee für alle, an einem langen Tisch. Danke, kleiner Kessel!'];
const WOLKEN = ['Der lange Tisch ist gedeckt. Nur der Nachtisch fehlt!', 'Baronin Baiser hat ihn in die Wolken entführt. Keiner hatte daran gedacht, sie einzuladen.', 'Dort oben schießen Spritztüten jeden durch die Luft, der hineinhüpft. Also hoch hinaus, kleiner Kessel!'];
const NACHTISCH = ['Baronin Baiser fällt in sich zusammen und kichert.', 'Pfiffikus schiebt ihr einen Stuhl hin. „Für mich?“, fragt sie, und ihre Kirsche wird noch röter.', 'Jetzt sitzen alle am Tisch, und es gibt Torte bis zum Abend. Schön, dass du dabei bist!'];
const WARNING = 'Von unten kocht es hoch. Kletter nach oben!';
type Mode = 'title' | 'map' | 'story' | 'level' | 'tisch' | 'over';

const create: CreateGame = async (ctx) => {
  const { audio, haptic, input } = ctx;
  const [atlas, font] = await Promise.all([Atlas.load(atlasJson as AtlasJson, colorUrl, normalUrl), pixelFont('Jersey', 13)]);
  const view = new View(new Renderer(ctx.canvas, atlas, font)), progress = new Progress(ctx.save('fortschritt', FRESH));
  /** The level in progress, for a tab that gets killed. `had` are the spoons from earlier visits. */
  const run = ctx.save<{ level: Snapshot | null; had: number[] }>('level', { level: null, had: [] });
  /** The best visit of every level, written down. */
  const traces = ctx.save<Record<string, string>>('geister', {});
  let geist: Geist | null = null, recorder: Recorder | null = null, climb: Climb | null = null, feast: Feast | null = null, beaten = false, hotNow = false;
  let mode: Mode = 'title', world!: World, had: number[] = [], wait = 0, saveIn = 0, steps = 0;
  const controls = new Controls(input, ctx.view, () => mode === 'level' || mode === 'tisch');
  const [w0, n0] = (BY_ID[progress.data.at] ? progress.data.at : 'wiese-1').split('-') as [WorldId, string];
  const karte = new Karte(w0, Number(n0) - 1, progress);

  const ui = new Ui(ctx.ui, {
    sound: (k, pitch) => play(audio, k, pitch), title,
    open: () => { if (progress.data.told.includes('intro')) map(); else { mode = 'story'; ui.story(INTRO, progress.data.skin, 'Volldampf!', () => { progress.data.told.push('intro'); progress.write(); start('wiese-1'); }); } },
    resume: () => { const s = run.data.level; if (s) start(s.level, s); },
    map, start: (id) => { if (id === 'sahne-1' && !progress.data.told.includes('wolken')) { mode = 'story'; calm(); ui.story(WOLKEN, progress.data.skin, 'Ab in die Wolken!', () => { progress.data.told.push('wolken'); progress.write(); start(id); }); } else start(id); }, move, world: (id) => go(id, id === karte.id ? karte.at : firstOpen(id)),
    climb: (fresh) => { const t = progress.turmDay(); if (fresh || !t.climb) t.climb = newClimb(today(), progress.data.easy); climb = t.climb; beaten = false; progress.write(); if (climb.offer) brew(); else ascend(); },
    choose: (e: Extra) => { if (!climb) return; take(climb, e, progress.data.easy); progress.write(); ascend(); },
    reroll, table,
    feast: (fresh) => { const t = progress.data.torte; if (fresh || !t.run) t.run = { stage: 0, hp: 9, time: 0, hits: 0 }; serve(t.run); },
  }, haptic);
  input.on('key', (k) => ui.onKey?.(k));
  input.on('tap', (t) => { if (mode === 'map') { const n = karte.near(t.x + view.camX, t.y + view.camY); if (n >= 0) go(karte.id, n); } });
  input.on('swipe', (t) => { if (mode === 'map') move(t.dir === 'left' ? 1 : t.dir === 'right' ? -1 : 0); });
  ctx.pauseAction('Level neu starten', () => { if (mode !== 'level') return; if (feast) { progress.data.torte.run = { stage: 0, hp: 9, time: 0, hits: 0 }; serve(progress.data.torte.run); } else if (climb) { progress.data.turm.climb = climb = newClimb(today(), progress.data.easy); beaten = false; progress.write(); ascend(); } else { bank(); start(world.def.id); } });
  ctx.pauseAction('Zur Karte', () => { if (mode === 'tisch') map(); else if (mode === 'level') { if (feast) store(); else if (!climb) bank(); map(); } });

  function setMap(id: WorldId, node: number) { karte.open(id, node); world = karte.world; view.open(world); }
  const firstOpen = (id: WorldId) => { for (let i = 1; i <= 5; i++) if (!progress.mark(`${id}-${i}`).done) return i - 1; return 0; };
  function calm() { ctx.pausable(false); input.release(); controls.release(); }

  function title() {
    mode = 'title'; climb = null; feast = null; calm();
    if (world !== karte.world || !world) setMap(karte.id, karte.at);
    ui.title(progress, run.data.level && BY_ID[run.data.level.level] ? run.data.level.level : null);
    audio.play(SONGS.menu);
  }
  function map() {
    mode = 'map'; climb = null; feast = null; calm();
    if (world !== karte.world) { const [w, n] = progress.data.at.split('-') as [WorldId, string]; setMap(w, Number(n) - 1); }
    ui.map(progress, karte.level); audio.play(SONGS.menu);
  }
  function go(id: WorldId, node: number) {
    if (id !== karte.id) { setMap(id, node); play(audio, 'brew'); } else if (karte.go(node)) play(audio, 'hop'); else return;
    progress.data.at = karte.level; progress.write(); haptic('tick'); ui.map(progress, karte.level);
  }
  function move(by: number) {
    if (!by) return;
    const i = WORLDS.findIndex((w) => w.id === karte.id), n = karte.at + by, other = n < 0 || n > 5 ? WORLDS[i + by] : null;
    if (n >= 0 && n <= 5) go(karte.id, n);
    else if (other && progress.worldOpen(other.id)) go(other.id, by > 0 ? 0 : 5);
    else { play(audio, 'nope'); if (other) ui.toast(progress.shut(`${other.id}-1`)!); }
  }

  function start(id: string, from: Snapshot | null = null) {
    const def = BY_ID[id];
    climb = null; feast = null;
    const guest = gastOf(id);
    had = from ? run.data.had : [...progress.mark(id).spoons];
    progress.data.at = id; progress.write();
    world = new World(def, { teas: progress.data.cup, easy: progress.data.easy, from, guest: guest && !progress.data.guests.includes(id) ? spotOf(guest) : null, owned: def.boss ? [] : had, seed: 7 + (Date.now() % 1000) });
    // Only a visit from the very start can be compared with an earlier one.
    geist = !def.boss && traces.data[id] ? new Geist(traces.data[id]) : null; recorder = def.boss || from ? null : new Recorder();
    mode = 'level'; saveIn = 6; steps = 0; input.release(); controls.release();
    view.open(world); ui.close(); ctx.pausable(true); if (!from) ui.toast(def.name);
    audio.layer('hot', 0); audio.layer('drums', def.dark ? 0 : 1); audio.play(SONGS[def.world]);
    store();
  }
  function store() {
    if (feast && mode === 'level' && world.phase !== 'won') { Object.assign(feast, { hp: Math.max(1, world.hp), time: world.time, hits: world.hits }); progress.write(); return; }
    if (mode === 'level' && !climb && world.phase !== 'won') { run.data.level = world.snapshot(); run.data.had = had; run.write(); }
  }
  function forget() { run.data.level = null; run.write(); }
  function bank() { progress.bank(world.sugar); forget(); }

  /** The long table, to walk along and to chat. */
  let party: Seat[] = [];
  function table() {
    climb = null; feast = null; geist = null; recorder = null;
    party = seats(progress.data.guests, (id) => progress.mark(id).done, label);
    world = new World(TISCH, { easy: true }); world.safe = 0;
    mode = 'tisch'; input.release(); controls.release(); view.open(world); ui.close(); ctx.pausable(true);
    ui.toast(`${progress.party()} von ${party.length} sind da`, 1.4); audio.layer('hot', 0); audio.layer('drums', 1); audio.play(SONGS.ende);
  }

  /* ------------------------------------------------------------ all bosses in a row */
  /** The next boss, right at the door of the arena. */
  function serve(f: Feast) {
    const def = BY_ID[FEAST[f.stage]], none = { sugar: [], spoons: [], keys: [] };
    climb = null; geist = null; recorder = null; feast = f;
    world = new World(def, { teas: progress.data.cup, easy: progress.data.easy, from: { level: def.id, lamp: 0, time: f.time, hits: f.hits, ...none }, seed: 7 + (Date.now() % 1000) });
    // The last lamp stands just before the arena.
    world.lamp = world.level.lamps.length - 1; world.respawn(); world.hp = f.hp = Math.min(world.maxHp, f.hp);
    mode = 'level'; steps = 0; saveIn = 6; input.release(); controls.release(); progress.write();
    view.open(world); ui.close(); ctx.pausable(true); ui.toast(`${f.stage + 1}. Gang: ${def.name}`);
    audio.layer('hot', 0); audio.layer('drums', 1); audio.play(SONGS[def.world]);
  }
  function served() {
    const f = feast!;
    Object.assign(f, { stage: f.stage + 1, hp: Math.min(world.maxHp, world.hp + 1), time: world.time, hits: world.hits });
    if (f.stage < FEAST.length) { serve(f); return; }
    mode = 'over'; calm(); feast = null;
    const r = progress.feasted(f.time); ui.feasted(progress, f, r); audio.play(SONGS.ende); play(audio, r.record ? 'rekord' : 'buy');
  }
  function burnt() {
    const f = feast!, time = world.time;
    mode = 'over'; calm(); feast = null; progress.data.torte.run = null; progress.write();
    ui.burnt(progress, f.stage, FEAST[f.stage], time); audio.play(SONGS.menu);
  }

  /* ------------------------------------------------------------ steam tower */
  const PRICE = 15;
  function ascend() {
    const c = climb!, easy = progress.data.easy, fx = effects(c, easy);
    geist = null; recorder = null;
    world = new World(stage(c.seed, c.stage), { teas: fx.teas, dashes: fx.dashes, tower: fx.tower, seed: c.seed + c.stage });
    mode = 'level'; steps = 0; hotNow = false; input.release(); controls.release();
    view.open(world); ui.close(); ctx.pausable(true); ui.toast(c.stage ? world.def.name : WARNING, c.stage ? 1.8 : 3);
    audio.layer('hot', 0); audio.layer('drums', 1); audio.play(SONGS[world.def.world]);
  }
  const height = () => climb!.metres + up(world.def, world.level.h, world.hero.y);
  let highest = 0;
  function watch() {
    const c = climb!, now = world.phase === 'play' && world.hero.ground ? height() : 0, best = progress.data.turm.best;
    if (now > highest || steps < 2) highest = Math.max(now, c.metres);
    if (!beaten && best > 0 && highest > best) { beaten = true; play(audio, 'rekord'); haptic('cheer'); view.note('Neuer Rekord!', world.hero.x, world.hero.y - 24, C.gold); }
    const hot = world.terrain.flood - world.hero.y < 110;
    if (hot !== hotNow) { hotNow = hot; audio.layer('hot', hot ? 1 : 0); }
  }
  function brew() { const c = climb!; mode = 'over'; calm(); ui.brew(progress, c, PRICE * (c.rolls + 1)); audio.play(SONGS.menu); }
  function reroll() {
    const c = climb; if (!c?.offer) return;
    const price = PRICE * (c.rolls + 1), d = progress.data;
    if (d.sugar + c.sugar < price) { play(audio, 'nope'); ui.toast(`Dir fehlen ${price - d.sugar - c.sugar} Zuckerstücke`); return; }
    // Pays with what the climb brought in first.
    const own = Math.min(c.sugar, price); c.sugar -= own; d.sugar -= price - own;
    c.rolls++; c.offer = offer(c, d.easy); progress.write(); play(audio, 'brew'); brew();
  }
  function stageDone() {
    const c = climb!, easy = progress.data.easy;
    c.sugar += world.sugar * effects(c, easy).worth; c.metres += metres(world.def); c.hp = world.hp; c.stage++; c.rolls = 0; c.offer = offer(c, easy);
    progress.write(); brew();
  }
  function fallen() {
    const c = climb!, sugar = c.sugar + world.sugar * effects(c, progress.data.easy).worth, m = Math.max(c.metres, highest);
    mode = 'over'; calm();
    const r = progress.fall(m, sugar);
    climb = null; ui.fallen(progress, m, sugar, r); audio.play(SONGS.menu); if (r.record || r.news.length) play(audio, 'buy');
  }

  function finish() {
    mode = 'over'; calm(); forget();
    const id = world.def.id;
    if (recorder && (!progress.mark(id).best || world.time < progress.mark(id).best || !traces.data[id])) { traces.data[id] = recorder.text(); traces.write(); }
    const r = progress.finish(world, world.sugar, had), next = progress.after(world.def.id);
    if (next) progress.data.at = next; progress.write();
    const card = () => { ui.result(progress, world, r, next); if (r.news.length) play(audio, 'buy'); };
    if (world.def.id === 'kakao-5' && r.first) { audio.play(SONGS.ende); ui.story(ENDE, progress.data.skin, 'Prost!', card); }
    else if (id === 'sahne-5' && r.first) { audio.play(SONGS.ende); ui.story(NACHTISCH, progress.data.skin, 'Guten Appetit!', card); }
    else { audio.play(SONGS.menu); card(); }
  }

  function hear(e: Ev) {
    switch (e.t) {
      case 'crumble': play(audio, e.tiles?.length ? 'crash' : 'crumble'); if (e.tiles?.length) haptic('bump'); break;
      case 'back': play(audio, 'back2'); break;
      case 'sugar': play(audio, 'sugar', world.gotSugar.size % 8); break;
      case 'spoon': play(audio, 'spoon'); haptic('cheer'); progress.spoon(world.def.id, e.n ?? 0); store(); break;
      case 'chain': play(audio, 'sugar', (e.n ?? 2) + 2); haptic('bump'); break;
      case 'gast': play(audio, 'gast'); haptic('cheer'); progress.guest(world.def.id); store(); ui.toast(`${gastOf(world.def.id)!.name} gefunden!`); break;
      case 'lamp': {
        play(audio, 'lamp'); haptic('bump'); store();
        const was = geist?.lap(world.lamp) ?? 0; recorder?.lap(world.lamp, world.time);
        if (was && recorder) { const d = world.time - was; view.note(`${d < 0 ? '−' : '+'}${Math.abs(d).toFixed(1).replace('.', ',')} s`, e.x, e.y - 30, d < 0 ? C.mint : C.pink); }
        break;
      }
      case 'load': play(audio, 'load'); haptic('tick'); break;
      case 'cannon': play(audio, 'cannon'); haptic('bump'); break;
      case 'thud': play(audio, 'thud'); haptic('bump'); break;
      case 'pop': play(audio, 'pop'); haptic('tick'); break;
      case 'ouch': play(audio, 'ouch'); haptic('thud'); break;
      case 'poof': play(audio, 'poof'); haptic('thud'); break;
      case 'beat': if (world.level.cells.includes(10)) play(audio, 'beat', e.n ? 5 : 0); break;
      case 'bosswake': play(audio, 'bosswake'); haptic('thud'); audio.layer('hot', 0); audio.layer('drums', 1); audio.play(SONGS.boss); break;
      case 'bosshit': play(audio, 'bosshit'); haptic('cheer'); audio.layer('hot', world.boss && world.boss.rage > 0 ? 1 : 0); break;
      case 'bossland': play(audio, 'bossland'); haptic('bump'); break;
      case 'bossdown': play(audio, 'bossdown'); haptic('cheer'); audio.play(null); break;
      case 'won': if (!world.def.boss) play(audio, 'won'); haptic('cheer'); audio.play(null); wait = world.def.boss ? 0.9 : 1.5; break;
      default: play(audio, e.t);
    }
  }
  function drain(loud: boolean) { const list = world.events; world.events = []; for (const e of list) { view.on(e, world); if (loud) hear(e); } }

  let fitted = 240;
  const offView = ctx.view.onResize((v) => {
    // Lying down a phone is low, so the picture comes a little closer.
    const short = v.width > v.height ? 225 : 240;
    if (short !== fitted) { fitted = short; ctx.view.configure({ short }); return; }
    view.safeTop = v.safe.top; view.safeLeft = v.safe.left;
  });
  title();

  const game: Game & { debug?: unknown } = {
    update(dt) {
      if (view.freeze > 0) { view.freeze -= dt; return; }
      if (mode === 'tisch') { view.mark(world); world.step(dt, controls.read()); drain(true); if (world.phase === 'won') { play(audio, 'won'); map(); } return; }
      if (mode === 'level') {
        view.mark(world); world.step(dt, controls.read()); drain(true); steps++; recorder?.add(world, view.pose(world)); if (climb) watch();
        if (feast && world.phase === 'dead') { if (world.since > 1) burnt(); }
        else if (climb && world.phase === 'dead') { if (world.since > 1.1) fallen(); } else if (world.phase === 'won') { if ((wait -= dt) <= 0) { if (feast) served(); else if (climb) stageDone(); else finish(); } } else if ((saveIn -= dt) < 0) { saveIn = 6; store(); }
        return;
      }
      view.mark(world);
      if (world === karte.world) { if (karte.step(dt)) { play(audio, 'land'); view.on({ t: 'land', x: world.hero.x, y: world.hero.y }, world); } } else { world.step(dt, { x: 0, y: 0, jump: false, dash: false }); drain(false); }
    },
    render(alpha, dt) {
      const level = mode === 'level';
      view.draw(world, Math.min(dt, 0.05), { hud: level, party: mode === 'tisch' ? party : undefined, guest: level ? gastOf(world.def.id)?.look : undefined, note: feast && level ? `${feast.stage + 1}/${FEAST.length}  ${clock(world.time)}` : null, controls: level || mode === 'tisch' ? controls : null, skin: progress.data.skin, steam: progress.data.steam, alpha, shade: level && world.phase !== 'won' ? geist?.at(world.time) : null, tower: climb && level ? { metres: Math.max(climb.metres, highest), best: progress.data.turm.best, base: climb.metres } : null, panel: level || mode === 'tisch' ? 0 : ui.covered() / ctx.view.css, nodes: world === karte.world ? karte.nodes() : undefined });
    },
    pause: store,
    destroy() { offView(); controls.destroy(); view.r.destroy(); },
  };
  if (ctx.debug) Object.assign(game, { debug: { get world() { return world; }, get mode() { return mode; }, get steps() { return steps; }, view, controls, progress, karte, start, map, table, finish, ascend, get climb() { return climb; }, get feast() { return feast; }, get party() { return party; }, serve, traces, LEVELS, go(id: string, x?: number, y?: number) { start(id); if (x !== undefined) { Object.assign(world.hero, { x: x * 16 + 8, y: y! * 16 }); world.home = { x: world.hero.x, y: world.hero.y }; view.open(world); view.iris = 1; } } } });
  return game;
};
export default create;
