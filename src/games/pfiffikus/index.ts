import { Atlas, Renderer, pixelFont, type AtlasJson, type CreateGame, type Game } from '@kit';
import atlasJson from './art/atlas.json';
import colorUrl from './art/atlas.png?url';
import normalUrl from './art/atlas.n.png?url';
import { Karte } from './karte';
import { BY_ID, LEVELS } from './levels';
import type { WorldId } from './sim/level';
import { World, type Ev, type Snapshot } from './sim/world';
import { FRESH, Progress, WORLDS } from './progress';
import { SONGS, play } from './sound';
import { Ui } from './ui/ui';
import { Controls } from './view/controls';
import { View } from './view/view';

const INTRO = ['Jeden Morgen weckt Pfiffikus das Frühstücksland mit frischem Tee.', 'Doch heute ist das Teefeuer weg! Graf Espresso hat es gestohlen, denn er duldet nur Kaffee.', 'Ohne Feuer bleibt alles kalt und müde. Also los, kleiner Kessel: Volldampf voraus!'];
const ENDE = ['Das Teefeuer brennt wieder!', 'Graf Espresso gibt es zu: Er war traurig, weil nie jemand mit ihm frühstücken wollte.', 'Ab heute gibt es Tee und Kaffee für alle, an einem langen Tisch. Danke, kleiner Kessel!'];
type Mode = 'title' | 'map' | 'story' | 'level' | 'over';

const create: CreateGame = async (ctx) => {
  const { audio, haptic, input } = ctx;
  const [atlas, font] = await Promise.all([Atlas.load(atlasJson as AtlasJson, colorUrl, normalUrl), pixelFont('Jersey', 13)]);
  const view = new View(new Renderer(ctx.canvas, atlas, font)), progress = new Progress(ctx.save('fortschritt', FRESH));
  /** The level in progress, for a tab that gets killed. `had` are the spoons from earlier visits. */
  const run = ctx.save<{ level: Snapshot | null; had: number[] }>('level', { level: null, had: [] });
  let mode: Mode = 'title', world!: World, had: number[] = [], wait = 0, saveIn = 0, steps = 0;
  const controls = new Controls(input, ctx.view, () => mode === 'level');
  const [w0, n0] = (BY_ID[progress.data.at] ? progress.data.at : 'wiese-1').split('-') as [WorldId, string];
  const karte = new Karte(w0, Number(n0) - 1, progress);

  const ui = new Ui(ctx.ui, {
    sound: (k, pitch) => play(audio, k, pitch), title,
    open: () => { if (progress.data.told.includes('intro')) map(); else { mode = 'story'; ui.story(INTRO, progress.data.skin, 'Volldampf!', () => { progress.data.told.push('intro'); progress.write(); start('wiese-1'); }); } },
    resume: () => { const s = run.data.level; if (s) start(s.level, s); },
    map, start, move, world: (id) => go(id, id === karte.id ? karte.at : firstOpen(id)),
  }, haptic);
  input.on('key', (k) => ui.onKey?.(k));
  input.on('tap', (t) => { if (mode === 'map') { const n = karte.near(t.x + view.camX, t.y + view.camY); if (n >= 0) go(karte.id, n); } });
  input.on('swipe', (t) => { if (mode === 'map') move(t.dir === 'left' ? 1 : t.dir === 'right' ? -1 : 0); });
  ctx.pauseAction('Level neu starten', () => { if (mode === 'level') { bank(); start(world.def.id); } });
  ctx.pauseAction('Zur Karte', () => { if (mode === 'level') { bank(); map(); } });

  function setMap(id: WorldId, node: number) { karte.open(id, node); world = karte.world; view.open(world); }
  const firstOpen = (id: WorldId) => { for (let i = 1; i <= 5; i++) if (!progress.mark(`${id}-${i}`).done) return i - 1; return 0; };
  function calm() { ctx.pausable(false); input.release(); controls.release(); }

  function title() {
    mode = 'title'; calm();
    if (world !== karte.world || !world) setMap(karte.id, karte.at);
    ui.title(progress, run.data.level && BY_ID[run.data.level.level] ? run.data.level.level : null);
    audio.play(SONGS.menu);
  }
  function map() {
    mode = 'map'; calm();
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
    had = from ? run.data.had : [...progress.mark(id).spoons];
    progress.data.at = id; progress.write();
    world = new World(def, { teas: progress.data.cup, easy: progress.data.easy, from, owned: def.boss ? [] : had, seed: 7 + (Date.now() % 1000) });
    mode = 'level'; saveIn = 6; steps = 0; input.release(); controls.release();
    view.open(world); ui.close(); ctx.pausable(true); if (!from) ui.toast(def.name);
    audio.layer('hot', 0); audio.layer('drums', def.dark ? 0 : 1); audio.play(SONGS[def.world]);
    store();
  }
  function store() { if (mode === 'level' && world.phase !== 'won') { run.data.level = world.snapshot(); run.data.had = had; run.write(); } }
  function forget() { run.data.level = null; run.write(); }
  function bank() { progress.bank(world.gotSugar.size); forget(); }

  function finish() {
    mode = 'over'; calm(); forget();
    const r = progress.finish(world, world.gotSugar.size, had), next = progress.after(world.def.id);
    if (next) progress.data.at = next; progress.write();
    const card = () => { ui.result(progress, world, r, next); if (r.news.length) play(audio, 'buy'); };
    if (world.def.id === 'kakao-5' && r.first) { audio.play(SONGS.ende); ui.story(ENDE, progress.data.skin, 'Prost!', card); } else { audio.play(SONGS.menu); card(); }
  }

  function hear(e: Ev) {
    switch (e.t) {
      case 'crumble': play(audio, e.tiles?.length ? 'crash' : 'crumble'); if (e.tiles?.length) haptic('bump'); break;
      case 'back': play(audio, 'back2'); break;
      case 'sugar': play(audio, 'sugar', world.gotSugar.size % 8); break;
      case 'spoon': play(audio, 'spoon'); haptic('cheer'); progress.spoon(world.def.id, e.n ?? 0); store(); break;
      case 'lamp': play(audio, 'lamp'); haptic('bump'); store(); break;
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
      if (mode === 'level') {
        view.mark(world); world.step(dt, controls.read()); drain(true); steps++;
        if (world.phase === 'won') { if ((wait -= dt) <= 0) finish(); } else if ((saveIn -= dt) < 0) { saveIn = 6; store(); }
        return;
      }
      view.mark(world);
      if (world === karte.world) { if (karte.step(dt)) { play(audio, 'land'); view.on({ t: 'land', x: world.hero.x, y: world.hero.y }, world); } } else { world.step(dt, { x: 0, y: 0, jump: false, dash: false }); drain(false); }
    },
    render(alpha, dt) {
      const level = mode === 'level';
      view.draw(world, Math.min(dt, 0.05), { hud: level, controls: level ? controls : null, skin: progress.data.skin, alpha, panel: level ? 0 : ui.covered() / ctx.view.css, nodes: world === karte.world ? karte.nodes() : undefined });
    },
    pause: store,
    destroy() { offView(); controls.destroy(); view.r.destroy(); },
  };
  if (ctx.debug) Object.assign(game, { debug: { get world() { return world; }, get mode() { return mode; }, get steps() { return steps; }, view, controls, progress, karte, start, map, finish, LEVELS, go(id: string, x?: number, y?: number) { start(id); if (x !== undefined) { Object.assign(world.hero, { x: x * 16 + 8, y: y! * 16 }); world.home = { x: world.hero.x, y: world.hero.y }; view.open(world); view.iris = 1; } } } });
  return game;
};
export default create;
