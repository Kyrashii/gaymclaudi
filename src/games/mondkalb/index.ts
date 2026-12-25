import { Atlas, type AtlasJson, type CreateGame, type Game } from '@kit';
import atlasJson from './art/atlas.json';
import colorUrl from './art/atlas.png?url';
import normalUrl from './art/atlas.n.png?url';
import { today } from './levels/daily';
import { Gardener } from './gardener';
import { OWN, WORLDS, levelId, lookOf, sketchOf, type LevelRef } from './levels/index';
import { FRESH, Progress, type RunData } from './progress';
import { look, move, next, path, won, type Dir, type Level, type Move, type State } from './sim/rules';
import { parse, read } from './sim/parse';
import { replay, solve } from './sim/solver';
import { JUKEBOX, TUNES, play, tune, type Sound } from './sound';
import { Ui } from './ui/ui';
import { LOOK_COUNT, blank, decode, encode, put, setCurrent, toSketch, type Board } from './workshop';
import { CH, CW, Stage } from './view/gl';
import { Scene, WARP } from './view/scene';
import { LOOKS } from './view/worlds';

const HISTORY = 400;

const create: CreateGame = async (ctx) => {
  const { audio, haptic, input, view } = ctx;
  const atlas = await Atlas.load(atlasJson as AtlasJson, colorUrl, normalUrl), scene = new Scene(new Stage(ctx.canvas, atlas));
  const progress = new Progress(ctx.save('fortschritt', FRESH)), run = ctx.save<RunData>('lauf', { ref: null, map: '', history: [], turns: [] }), shop = ctx.save<{ boards: string[] }>('werkstatt', { boards: [] });
  const sound = (k: Sound, pitch = 0) => play(audio, k, pitch);

  let mode: 'title' | 'menu' | 'letter' | 'garden' | 'build' | 'play' | 'leave' | 'done' = 'title', ref: LevelRef = { world: 0, n: 0 }, level!: Level, state!: State, par = 1, turns = 0;
  /** Every state so far with the sun count, for undo. */
  let past: { s: State; turns: number }[] = [];
  let queue: Move[] = [], wait = 0, hint: { at: number; dir: number | null } | null = null, demo: Move[] = [], demoWait = 0, dragged = 0, idle = 0;

  const ui = new Ui(ctx.ui, {
    sound: (k) => sound(k), play: open, home: title, worlds, calendar, hats, garden, workshop, build, letter: (w) => ui.letter(w, null),
    furnish: (id) => gardener?.toggle(id), tryBoard, share, drop: (i) => { shop.data.boards.splice(i, 1); shop.write(); workshop(); }, scenery: () => { board = { ...board, look: (board.look + 1) % LOOK_COUNT }; rebuild(); },
    wear: (h) => { progress.data.hat = scene.hat = h; progress.write(); sound('hat'); },
    turn: (by) => { if (mode === 'build') { if (by) { board = { ...board, sun: 'nesw'[('nesw'.indexOf(board.sun) + by + 4) % 4] as Board['sun'] }; rebuild(); } return; } queue = [{ t: 'turn', by }]; }, undo, restart, hint: showHint, drag,
  }, haptic);
  const pausing = [ctx.pauseAction('Rätsel neu beginnen', () => { if (mode === 'play') restart(); }), ctx.pauseAction('Rätsel verlassen', () => leave())];
  scene.hat = progress.data.hat;

  /* ------------------------------------------------ screens */
  function title() { mode = 'title'; ctx.pausable(false); ui.title(progress); attract(); tune(audio, 'menu'); }
  function menu() { if (mode === 'play') store(); mode = 'menu'; ctx.pausable(false); tune(audio, 'menu'); }
  function worlds(world?: number) { menu(); if (world === undefined) ui.map(progress); else ui.world(progress, world); }
  function calendar(day = today()) { menu(); ui.calendar(progress, today(), day); }
  function hats() { menu(); ui.hats(progress); }
  /* the calf's own island */
  let gardener: Gardener | null = null;
  function garden() {
    if (mode === 'play') store(); mode = 'garden'; ctx.pausable(false); ui.close(); tune(audio, 'mond');
    const { data } = progress; let song = 0;
    gardener = new Gardener(scene, data.garden, { mama: data.ended, sister: progress.sister(), save: () => progress.write(), sound: (k) => sound(k), music: () => tune(audio, JUKEBOX[song++ % JUKEBOX.length]), changed: () => ui.shelf(progress) });
    level = scene.level; state = scene.state; ui.garden(progress); ui.night(true); fit(); input.release();
  }

  /* building puzzles */
  let board = blank(), slot = -1, checked: { ok: boolean; par: number } | null = null, checkIn = 0;
  function workshop() { menu(); ui.workshop(shop.data.boards); }
  /** Opens a saved board, or a new one for -1. */
  function build(i: number) {
    board = (i >= 0 && decode(shop.data.boards[i])) || blank(); slot = i; if (i < 0) { shop.data.boards.push(encode(board)); slot = shop.data.boards.length - 1; shop.write(); }
    mode = 'build'; ctx.pausable(false); ui.close(); ui.build(); tune(audio, 'dorf'); rebuild(); fit(); input.release();
  }
  function rebuild() {
    const sketch = toSketch(board); level = read(sketch); state = level.start; scene.load(level, state, board.look, 5, false); scene.grid = true; ui.night(!!LOOKS[board.look].night);
    // A board with a single hole can be looked at but not be saved as a link.
    const code = encode(board); if (decode(code)) { shop.data.boards[slot] = code; shop.write(); }
    checked = null; checkIn = 0.35; ui.verdict('wait');
  }
  function check() {
    const f = look(level, state);
    if (!decode(encode(board))) return ui.verdict('hole');
    if (!f.shade[state.hero]) return ui.verdict('bright');
    const s = solve(level, state, { cheap: true, limit: 9000 }); checked = { ok: !!s, par: s?.turns ?? 0 }; ui.verdict(s ? 'ok' : 'stuck', checked.par);
  }
  function brush(px: number, py: number, fresh: boolean) {
    const c = scene.cellAt(px, py); if (c < 0 || (!fresh && c === brushed)) return; brushed = c;
    const old = board.cells[c], ch = ui.brick; if (!fresh && old === ch) return;
    const to = put(board, c, ch); if (to === board) return; board = to; rebuild(); const [x, y] = [(c % level.w) + 0.5, Math.floor(c / level.w) + 0.5]; scene.dust(x, y); sound('place'); haptic('tick');
  }
  let brushed = -1;
  function tryBoard() { if (checkIn > 0) { checkIn = 0; check(); } if (!checked?.ok) return; setCurrent(board, 'Eigenes Rätsel', checked.par); open({ world: OWN, n: 0 }); }
  async function share() {
    if (checkIn > 0) { checkIn = 0; check(); } if (!checked?.ok) return;
    const url = `${location.origin}${location.pathname}#r=${encode(board)}`;
    try { if (navigator.share && matchMedia('(pointer: coarse)').matches) await navigator.share({ title: 'Mondkalb', text: 'Ich habe ein Mondkalb-Rätsel für dich gebaut:', url }); else { await navigator.clipboard.writeText(url); ui.toast('Link kopiert'); } } catch (e) { if ((e as Error).name !== 'AbortError') ui.toast('Teilen klappt hier leider nicht'); }
  }
  /** A link with a puzzle in it opens straight away, but only if it can be solved. */
  function visitor() {
    const b = decode(new URLSearchParams(location.hash.slice(1)).get('r') ?? ''); if (!location.hash) return false;
    history.replaceState(null, '', location.pathname + location.search); if (!b) return false;
    try { const l = parse(toSketch(b)), s = solve(l, l.start, { cheap: true, limit: 60000 }); if (!s) return false; setCurrent(b, 'Rätsel für dich', s.turns); open({ world: OWN, n: 0 }); return true; } catch { return false; }
  }

  /** Back to the list this level came from. */
  function leave() { if (ref.world === OWN) workshop(); else if (ref.world < 0) calendar(ref.n); else worlds(ref.world); }
  /** Behind the title the calf solves puzzles on its own. */
  function attract() {
    const doors = WORLDS.flatMap((_, i) => (progress.open(i) ? [i] : [])), w = doors[Math.floor(Math.random() * doors.length)], n = Math.floor(Math.random() * 5);
    level = parse(WORLDS[w].levels[n]); state = level.start;
    const s = solve(level, state, { cheap: true, limit: 8000 }); demo = s ? replay(level, state, s) : []; demoWait = 1.2;
    scene.load(level, state, w, w * 40 + n); ui.night(!!LOOKS[w].night); fit();
  }
  function open(r: LevelRef) {
    ref = r; const sketch = sketchOf(r), place = lookOf(r);
    level = parse(sketch); state = level.start; par = sketch.par; turns = 0; past = []; queue = []; hint = null; idle = 0; mode = 'play';
    const d = run.data;
    if (d.ref && levelId(d.ref) === levelId(r) && d.history.length && d.map === sketch.map) { past = d.history.map((s, i) => ({ s, turns: d.turns[i] })); const last = past.pop()!; state = last.s; turns = last.turns; }
    const news = r.world >= 0 && !(progress.data.letters & (1 << r.world));
    if (r.world >= 0) { progress.data.at = r; progress.data.letters |= 1 << r.world; progress.write(); }
    ui.close(); ui.hud({ ref: r, name: sketch.name, par, dusk: level.dusk, tip: sketch.tip });
    scene.load(level, state, place, place * 40 + r.n, !past.length); ui.night(!!LOOKS[place].night); fit(); input.release(); ctx.pausable(true); tune(audio, TUNES[place]);
    if (news) { mode = 'letter'; ctx.pausable(false); sound('letter'); ui.letter(r.world, () => { mode = 'play'; ctx.pausable(true); }); }
  }
  function store() { if (ref.world === OWN) return; const keep = [...past, { s: state, turns }].slice(-HISTORY); run.data.ref = past.length ? ref : null; run.data.map = sketchOf(ref).map; run.data.history = past.length ? keep.map((p) => p.s) : []; run.data.turns = past.length ? keep.map((p) => p.turns) : []; run.write(); }

  /** Picks the largest whole pixel size that fits the board, then centres it. */
  function fit() {
    if (!level) return;
    const dpr = window.devicePixelRatio || 1, a = ui.area(), W = level.w * CW + 14, H = level.h * CH + 44, full = Math.min(ctx.ui.clientWidth, ctx.ui.clientHeight) * dpr;
    const k = Math.max(1, Math.min(Math.floor((a.w * dpr) / W), Math.floor((a.h * dpr) / H), Math.ceil(full / 150)));
    const short = Math.floor(full / k);
    if (Math.abs(short - shortNow) > 0.5) { shortNow = short; view.configure({ short }); }
    const c = view.css; scene.ceiling = a.y / c;
    scene.stage.origin = [Math.round((a.x + a.w / 2) / c - (level.w * CW) / 2), Math.round((a.y + a.h / 2) / c - (level.h * CH) / 2 + (H > a.h / c ? 0 : 5))];
  }
  let shortNow = 216;

  /* ------------------------------------------------ playing */
  function act(m: Move) {
    const f = scene.field, to = move(level, state, m, f);
    if (hint || idle > 45) ui.point();
    hint = null; idle = 0;
    if (typeof to === 'string') {
      queue = []; dragged = 0;
      scene.refuse(to, m.t === 'step' ? m.dir : undefined, m.t === 'turn' ? m.by : undefined); haptic('bump'); sound(to === 'bright' ? 'bright' : 'blocked');
      if (m.t === 'turn') { scene.nudge = m.by * 0.42; recoil = 0.24; }
      if (to === 'bright' && !progress.data.told) { ui.toast(m.t === 'turn' ? (state.pal === undefined ? 'Dann stünde das Kalb in der Sonne' : 'Dann stünde einer von beiden in der Sonne') : 'Da scheint die Sonne hin'); if (++scares > 3) { progress.data.told = true; progress.write(); } }
      return false;
    }
    past.push({ s: state, turns }); if (past.length > HISTORY) past.shift();
    const old = state, was = f; state = to; if (m.t === 'turn') turns++;
    scene.play(to, m); hear(old, m, was); wait = m.t === 'turn' ? 0.2 : warped(old, m) ? 0.13 + WARP : 0.125;
    if (won(level, to)) { queue = []; mode = 'leave'; wait = 0.2; }
    return true;
  }
  /** The step ended at the other end of a moon hole. */
  const warped = (old: State, m: Move) => m.t === 'step' && level.twin[next(level, old.hero, m.dir)] === state.hero;
  let scares = 0, recoil = 0;
  function hear(old: State, m: Move, was: ReturnType<typeof look>) {
    const f = scene.field;
    if (m.t === 'turn') { sound('turn', [0, 2, 4, 7][state.sun] - (state.low ? 5 : 0)); haptic('tick'); }
    else if (state.filled.length > old.filled.length) { sound('splash'); haptic('thud'); } else if (state.crates.some((c, i) => c !== old.crates[i])) { sound('push'); haptic('tick'); } else if (warped(old, m)) { sound('warp'); haptic('thud'); } else sound('step');
    if (m.t === 'step' && state.pal !== old.pal) sound('patter');
    if (f.beam.some((b, c) => b && !was.beam[c])) sound('beam');
    if (state.star && !old.star) { sound('clover'); haptic('cheer'); }
    if (state.cats.some((c, i) => c !== old.cats[i])) sound('meow');
    if (state.beans.some((b, i) => b !== old.beans[i])) sound('grow');
    if (state.clouds.some((c, i) => c !== old.clouds[i])) sound('puff');
    if (level.flower.some((q, c) => q && f.shade[c] !== was.shade[c])) sound('bloom');
    if (f.open !== was.open) sound('gate'); else if (level.runes.some((c) => f.shade[c] !== was.shade[c])) sound('rune');
  }
  function undo() { if (mode !== 'play' || !past.length) return; const p = past.pop()!; state = p.s; turns = p.turns; queue = []; hint = null; ui.point(); scene.show(state); sound('undo'); }
  function restart() { if (!past.length) return; past = []; state = level.start; turns = 0; queue = []; hint = null; scene.show(state); sound('undo'); store(); }

  /** Asks the solver from where the calf stands now, so a hint is never wrong. */
  function showHint() {
    if (mode !== 'play') return;
    const s = solve(level, state, { limit: 60000 }) ?? solve(level, state, { cheap: true, limit: 60000 });
    if (!s) { sound('blocked'); ui.toast('Hier geht es nicht mehr weiter. Nimm ein paar Züge zurück.', 3.5); return; }
    const { at, move: m } = s.steps[0];
    sound('hint'); ui.point(m?.t === 'turn' ? m.by : undefined); hint = { at, dir: m?.t === 'step' ? m.dir : null };
    const how = m?.t === 'turn' ? (m.by === 0 ? (state.low ? 'hebe die Sonne' : 'senke die Sonne') : m.by > 0 ? 'dreh die Sonne nach rechts' : 'dreh die Sonne nach links') : m ? 'schieb in Pfeilrichtung' : 'spring in die Mondpfütze';
    if (state.pal !== undefined && m?.t === 'step') { ui.toast('Geh in Pfeilrichtung', 2.5); return; }
    ui.toast(at === state.hero ? how[0].toUpperCase() + how.slice(1) : `Geh zum Ring, dann ${how}`, 4);
  }

  /** The finger holds the sun: it follows freely and clicks over once it is past the middle. */
  function drag(q: number | null) {
    if (mode !== 'play') return;
    if (q === null) { scene.nudge = 0; dragged = 0; return; }
    const rest = q - dragged;
    if (Math.abs(rest) > 0.55 && !wait && !queue.length) { const by = rest > 0 ? 1 : -1; if (move(level, state, { t: 'turn', by }, scene.field) !== 'bright') { const d = dragged; act({ t: 'turn', by }); dragged = d + by; } else if (scene.nudge * by < 0.4) { sound('bright'); haptic('bump'); scene.refuse('bright'); if (!progress.data.told) ui.toast('Dann stünde das Kalb in der Sonne'); } }
    const left = q - dragged; scene.nudge = Math.sign(left) * 0.45 * (1 - Math.exp(-Math.abs(left) * 2));
  }

  /* fingers and keys on the board */
  let grip: { id: number; x: number; y: number; used: boolean } | null = null;
  const onBoard = (t: { x: number; y: number }): [number, number] => [(t.x - scene.stage.origin[0]) / CW, (t.y - scene.stage.origin[1]) / CH];
  const offs = [
    input.on('down', (t) => { if (mode === 'garden') gardener!.down(...onBoard(t)); else if (mode === 'build') brush(t.x, t.y, true); grip ??= { id: t.id, x: t.x, y: t.y, used: false }; }),
    input.on('move', (t) => {
      if (mode === 'garden' && grip?.id === t.id) gardener!.move(...onBoard(t)); else if (mode === 'build' && grip?.id === t.id) brush(t.x, t.y, false);
      if (mode !== 'play' || grip?.id !== t.id) return;
      const far = 26 / view.css; let dx = t.x - grip.x, dy = t.y - grip.y;
      while (Math.max(Math.abs(dx), Math.abs(dy)) > far) {
        const dir = (Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 1 : 3) : dy > 0 ? 2 : 0) as Dir;
        if (queue.length < 3) queue.push({ t: 'step', dir });
        grip.used = true; if (dir % 2) { grip.x += Math.sign(dx) * far; grip.y = t.y; } else { grip.y += Math.sign(dy) * far; grip.x = t.x; }
        dx = t.x - grip.x; dy = t.y - grip.y;
      }
    }),
    input.on('up', (t) => { if (grip?.id === t.id && mode === 'garden' && gardener!.up(...onBoard(t))) grip.used = true; if (grip?.id === t.id) setTimeout(() => { grip = null; }); }),
    input.on('tap', (t) => { if (mode === 'garden' && !grip?.used) gardener!.tap(...onBoard(t)); if (mode === 'play' && !grip?.used) tapped(scene.cellAt(t.x, t.y)); }),
    input.on('key', (k) => {
      if (mode === 'done' && (k === 'Enter' || k === 'Space')) return;
      if (mode !== 'play') return;
      if (k === 'KeyQ' || k === 'Comma') queue = [{ t: 'turn', by: -1 }]; else if (k === 'KeyE' || k === 'Period') queue = [{ t: 'turn', by: 1 }]; else if (k === 'KeyF' && level.dusk) queue = [{ t: 'turn', by: 0 }];
      else if (k === 'KeyZ' || k === 'KeyU' || k === 'Backspace') undo(); else if (k === 'KeyR') restart(); else if (k === 'KeyH') showHint();
      else { const dir = { ArrowUp: 0, KeyW: 0, ArrowRight: 1, KeyD: 1, ArrowDown: 2, KeyS: 2, ArrowLeft: 3, KeyA: 3 }[k]; if (dir !== undefined && queue.length < 2) queue.push({ t: 'step', dir: dir as Dir }); }
    }),
  ];
  function tapped(c: number) {
    if (c < 0 || c === state.hero) return;
    // A step onto a moon hole ends at its twin.
    const way = path(level, state, c, scene.field) ?? (level.twin[c] >= 0 && level.twin[c] !== state.hero ? path(level, state, level.twin[c], scene.field) : null);
    if (way) { queue = way.map((dir) => ({ t: 'step', dir })); return; }
    for (const dir of [0, 1, 2, 3] as Dir[]) if (next(level, state.hero, dir) === c) { queue = [{ t: 'step', dir }]; return; }
    // A crate further away: walk to the near side when only one side is in reach.
    const sides = ([0, 1, 2, 3] as Dir[]).map((dir) => ({ dir, way: next(level, c, (dir + 2) % 4) >= 0 ? path(level, state, next(level, c, (dir + 2) % 4), scene.field) : null })).filter((s) => s.way);
    if (state.crates.some((k) => k >> 2 === c) && sides.length) { queue = sides.sort((a, b) => a.way!.length - b.way!.length)[0].way!.map((dir) => ({ t: 'step', dir })); return; }
    if (!scene.field.shade[c] && !scene.field.block[c]) { sound('bright'); scene.refuse('bright'); if (!progress.data.told) ui.toast('Da scheint die Sonne hin'); } else sound('blocked');
  }

  function finish() {
    mode = 'done'; ctx.pausable(false);
    const r = progress.finish(ref, turns, par, state.star), after = ref.world < 0 ? null : progress.after(ref);
    run.data.ref = null; run.data.history = []; run.data.turns = []; run.write();
    sound(r.moon ? 'moon' : 'won'); haptic('cheer'); for (let i = 0; i < 3; i++) if (r.fresh & (1 << i)) setTimeout(() => sound('mark', i * 3), 420 + i * 180);
    ui.done({ ...r, turns, par, best: progress.best(ref)!, next: after, clovers: progress.clovers(), own: ref.world === OWN, streak: ref.world === -1 ? progress.streak(today()) : 0 }, { again: () => open(ref), leave, next: () => { if (r.full) ui.ending(title); else open(after!); } });
  }

  addEventListener('hashchange', visitor);
  const offView = view.onResize(() => fit());
  title(); visitor();

  const game: Game & { debug?: unknown } = {
    update(dt) {
      wait = Math.max(0, wait - dt);
      if (recoil > 0 && (recoil -= dt) <= 0) scene.nudge = 0;
      if (mode === 'title' || mode === 'menu') {
        if ((demoWait -= dt) > 0) return;
        const m = demo.shift();
        if (m) { const to = move(level, state, m); if (typeof to !== 'string') { state = to; scene.play(to, m); } demoWait = m.t === 'turn' ? 1 : 0.17; if (demo[0]?.t === 'turn') demoWait += 0.45; if (!demo.length) demoWait = 0.5; }
        else if (!scene.gone) { scene.dive(); demoWait = 1.6; } else attract();
        return;
      }
      if (mode === 'garden') { gardener!.update(dt); state = scene.state; return; }
      if (mode === 'build') { if (checkIn > 0 && (checkIn -= dt) <= 0) check(); return; }
      if (mode === 'leave') { if (wait <= 0) { if (!scene.gone) { scene.dive(); sound('dive'); wait = 1.05; } else finish(); } return; }
      if (mode !== 'play') return;
      if ((idle += dt) > 45) ui.nudgeHint();
      if (wait <= 0 && queue.length) act(queue.shift()!);
      ui.tick({ sunAt: scene.sunAt, low: state.low, turns, par, canUndo: past.length > 0 });
    },
    render(_a, dt) { scene.draw(Math.min(dt, 0.05), { dots: mode === 'play', hint }); },
    pause() { if (mode === 'play') store(); },
    destroy() { removeEventListener('hashchange', visitor); offs.forEach((f) => f()); pausing.forEach((f) => f()); offView(); scene.stage.destroy(); },
  };
  if (ctx.debug) Object.assign(game, { debug: { scene, progress, open, act: (m: Move) => act(m), garden, build, get gardener() { return gardener; }, get board() { return encode(board); }, get mode() { return mode; }, get level() { return level; }, get state() { return state; }, get turns() { return turns; }, solve: (star?: boolean) => { const s = solve(level, state, { cheap: true, star }); return s && replay(level, state, s); } } });
  return game;
};
export default create;
