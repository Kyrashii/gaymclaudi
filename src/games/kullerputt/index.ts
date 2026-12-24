import type { CreateGame, Game, Touch } from '@kit';
import { DAILY, FRESH, Progress, TRAILS, WORLD_NAMES, advance, dailyHoles, runHearts, runPar, startRun, today, unkey, verdict, type Gain, type Key, type Run } from './progress';
import type { P3 } from './sim/course';
import { courseOf, type HoleId } from './sim/holes';
import solutions from './sim/solutions.json';
import type { Shot } from './sim/solve';
import { World, type SimEvent, type State } from './sim/world';
import { SONGS, play, type Sound } from './sound';
import { Ui, runInfo } from './ui/ui';
import { Actor } from './view/actor';
import { Aim } from './view/aim';
import { Camera } from './view/camera';
import { Fx } from './view/fx';
import { Stage } from './view/gl';
import { drawArt } from './view/icons';
import { HoleView } from './view/scene';
import { THEMES } from './view/theme';

type Round = { kind: 'tour'; key: Key } | { kind: 'daily'; key: Key; day: string; scores: number[] } | { kind: 'run'; key: Key; run: Run };
/** Pull length in CSS pixels for a full-power putt, and the part that does nothing. */
const PULL = 118, DEAD = 13;
const PUTTS = solutions as unknown as Record<string, Shot[]>;
const { hypot, min, max, PI } = Math;

const create: CreateGame = (ctx) => {
  const { audio, haptic, input } = ctx, stage = new Stage(ctx.canvas), art = drawArt(stage), progress = new Progress(ctx.save('fortschritt', FRESH)), open = ctx.save<{ round: Round | null; state: State | null; tick: number }>('runde', { round: null, state: null, tick: 0 });
  const camera = new Camera(stage), fx = new Fx(), aim = new Aim(stage), actor = new Actor(stage, progress.data.skin);
  let world!: World, view: HoleView | null = null, key: Key = 'wiese/0', mode: 'title' | 'look' | 'play' | 'done' = 'title', round: Round | null = null, wait = 0, after: (() => void) | null = null, trail = 0, trailN = 0, tipOn = false, demo: { shots: Shot[]; i: number; hold: number; waited: number } | null = null, notch = 0;
  let pull: { touch: Touch | null; angle: number; power: number } | null = null, path: P3[] = [], pathFor = '', keyAim = { on: false, angle: PI / 2, power: 0.4 };
  const sound = (s: Sound, pitch = 0) => play(audio, s, pitch);

  const ui = new Ui(ctx.ui, art, progress, {
    sound, play: (k) => { round = { kind: 'tour', key: k }; begin(k); }, resume, look: (k) => { if (k !== key || mode !== 'look') show(k); }, daily, run: runMenu,
    wear: (s) => { progress.data.skin = s; progress.write(); actor.wear(s); actor.happy = 1.2; }, trail: (t) => { progress.data.trail = t; progress.write(); },
    again: () => { if (mode === 'play' && round && !after) begin(key); }, tip: showTip, overview: (on) => { camera.overview = on; },
  }, haptic);

  /* ------------------------------------------------ putting a hole on the table */
  function build(k: Key, state?: State) {
    const u = unkey(k), course = courseOf(u.id);
    if (!view || key !== k) { view?.dispose(); view = new HoleView(stage, course, u.world, [...u.id].reduce((s, c) => s * 31 + c.charCodeAt(0), 7) >>> 0); stage.scene.add(view.root); }
    key = k; world = new World(course, state);
    view.root.scale.x = u.mirror ? -1 : 1; stage.uniforms.uSide.value = u.mirror ? -1 : 1; view.root.add(actor.root, fx.points, aim.root);
    const { ball } = world; actor.place(ball.x, ball.y, ball.h); actor.happy = 0; fx.clear(); view.showCoins(world.s.coins); camera.mirror = u.mirror; drop();
  }
  /** Room the menus take. A phone held sideways has them on the right instead of below. */
  function frame(low: number, high: number, side = 0) { const wide = side > 0 && ctx.view.width > ctx.view.height; camera.low = wide ? 0.05 : low; camera.high = high; camera.side = wide && ctx.view.height * ctx.view.css <= 560 ? side : 0; if (wide && !camera.side) camera.low = low; }
  /** Behind menus: the hole plays itself with the stored solution. */
  function show(k: Key) { mode = 'look'; build(k); camera.idle = true; frame(0.42, 0.12, 0.54); camera.start(world, false); startDemo(); audio.play(SONGS[unkey(k).world]); }
  function startDemo() { const s = PUTTS[unkey(key).id]; demo = s ? { shots: s, i: 0, hold: 60, waited: 0 } : null; }
  function menus() { mode = 'title'; after = null; round = null; ctx.pausable(false); ui.hud(null); ui.hush(); tipOn = false; }

  function title() {
    menus();
    const r = open.data.round, k = r?.key ?? progress.next(); build(k); camera.idle = true; frame(0.27, 0.2); camera.start(world, false); startDemo(); audio.play(SONGS.menu);
    ui.title({ resume: r ? (r.kind === 'daily' ? `Tagesrunde ${r.scores.length + 1}/${DAILY}` : r.kind === 'run' ? `Dauerlauf ${r.run.n + 1}` : `${WORLD_NAMES[unkey(r.key).world]} ${unkey(r.key).index + 1}`) : null, dailyDone: progress.data.daily.day === today() && progress.data.daily.paid });
  }
  function begin(k: Key, state?: State) {
    demo = null; after = null; tipOn = false; build(k, state); mode = 'play'; camera.idle = false; frame(0.05, 0.13);
    const u = unkey(k), again = !!state; camera.start(world, !again && !(ctx.debug && location.hash === '#fast'));
    ui.close(); ui.hush(); ui.hud(round?.kind === 'run' ? runInfo(round.run) : { title: u.def.name, sub: `Par ${u.def.par}` }); counts(); ctx.pausable(true); input.release();
    ui.toast(round?.kind === 'daily' ? `Bahn ${round.scores.length + 1} von ${DAILY}` : round?.kind === 'run' ? `Bahn ${round.run.n + 1}` : `${WORLD_NAMES[u.world]} ${u.index + 1}`, 1.7); audio.play(SONGS[u.world]); store();
  }
  function counts() { ui.strokes(world.s.strokes, world.s.coins, round?.kind === 'run' ? max(0, runHearts(round.run, world.s.strokes)) : undefined); }
  function store() { if (mode !== 'play' || !round || after || world.s.mode === 'cup') return; open.data.round = round; if (world.ready) open.data.state = structuredClone(world.s); else if (!open.data.state || open.data.state.strokes > world.s.strokes) open.data.state = null; open.write(); }
  /** A putt counts the moment it is made, so closing the tab does not undo it. */
  function storePutt(before: State) { if (!round) return; open.data.round = round; open.data.state = { ...before, strokes: world.s.strokes }; open.write(); }
  function forget() { open.data.round = null; open.data.state = null; open.write(); }
  function resume() { const r = open.data.round, s = open.data.state; if (!r) return; round = r; begin(r.key, s ?? undefined); }

  /* ------------------------------------------------ rounds */
  function daily() {
    const day = today(), keys = dailyHoles(day, progress), { data } = progress, best = data.daily.day === day && data.daily.strokes ? data.daily.strokes : null, was = open.data.round;
    if (was?.kind === 'daily' && was.day === day) { resume(); return; }
    ui.dailyCard(keys, [], best, () => { round = { kind: 'daily', key: keys[0], day, scores: [] }; begin(keys[0]); }, title);
  }
  function runMenu() { const was = open.data.round; if (was?.kind === 'run') { resume(); return; } ui.runCard(progress.data.run, () => { const run = startRun(progress); round = { kind: 'run', run, key: run.key }; begin(run.key); }, title); }
  function runEnd(n: number) {
    const record = n > progress.data.run, gain = n; progress.data.run = max(progress.data.run, n); progress.data.buttons += gain; const skins = progress.goals(); progress.write(); forget(); menus(); sound(record ? 'good' : 'sad');
    ui.runOver(n, record, gain, skins, () => { const run = startRun(progress); round = { kind: 'run', run, key: run.key }; begin(run.key); }, title);
  }

  /** The ball is in. */
  function holed() {
    const { strokes, coins } = world.s, r = round!, u = unkey(key), par = r.kind === 'run' ? runPar(r.run) : u.def.par, ace = strokes === 1;
    ui.toast(verdict(par, strokes), 1.6, true); sound(ace ? 'ace' : strokes <= par ? 'good' : 'star'); haptic('cheer'); view!.cheer();
    const [x, y] = world.c.def.cup, h = world.c.floorAt(x, y); fx.burst(x, y, h + 0.2, { n: ace ? 110 : strokes <= par ? 60 : 24, colors: ['#ff7fa5', '#7fd8c4', '#ffd45e', '#a98bff', '#ffffff'], speed: 2.6, up: 6.5, life: 1.5, size: 4, end: 2, fall: 9, drag: 0.8 });
    progress.data.seen = true;
    wait = ace ? 1.8 : 1.35;
    if (r.kind === 'tour') { const g = progress.finish(key, strokes, coins); forget(); after = () => result(g); return; }
    const t = progress.data.totals; t.holes++; t.strokes += strokes; if (ace) t.aces++;
    if (r.kind === 'daily') {
      const scores = [...r.scores, strokes], keys = dailyHoles(r.day, progress), done = scores.length >= DAILY;
      if (done) { const sum = scores.reduce((a, b) => a + b, 0), d = progress.data.daily, same = d.day === r.day; if (!same || !d.paid) { progress.data.buttons += 10; t.daily++; } progress.data.daily = { day: r.day, strokes: same && d.strokes ? min(d.strokes, sum) : sum, paid: true }; progress.goals(); forget(); }
      else { open.data.round = { ...r, key: keys[scores.length], scores }; open.data.state = null; open.write(); }
      progress.write();
      after = () => { if (done) menus(); else mode = 'done'; ctx.pausable(false); ui.hud(null); ui.dailyCard(keys, scores, null, () => { round = done ? { kind: 'daily', key: keys[0], day: r.day, scores: [] } : { ...r, key: keys[scores.length], scores }; begin(round.key); }, title); };
      return;
    }
    const n = advance(progress, r.run, strokes); progress.data.run = max(progress.data.run, n.n); progress.write();
    open.data.round = { kind: 'run', run: n, key: n.key }; open.data.state = null; open.write();
    after = () => { mode = 'done'; ctx.pausable(false); const d = n.hearts - r.run.hearts; ui.between(`${n.n} geschafft`, d > 0 ? `Ein Herz dazu, jetzt ${n.hearts}.` : d < 0 ? `Noch ${n.hearts} ${n.hearts === 1 ? 'Herz' : 'Herzen'}.` : 'Kein Herz verloren.', () => { round = { kind: 'run', run: n, key: n.key }; begin(n.key); }); };
  }
  function result(g: Gain) {
    mode = 'done'; ctx.pausable(false); ui.hud(null); frame(0.36, 0.13, 0.4);
    const next = progress.after(key), map = () => { const u = unkey(next ?? key); menus(); ui.worlds(u.world, u.mirror, title); }, go = () => { round = { kind: 'tour', key: next! }; begin(next!); };
    const cont = g.skins.length ? (f: () => void) => () => { const list = [...g.skins], one = () => { const s = list.shift(); if (s) ui.reveal(s, one); else f(); }; one(); } : (f: () => void) => f;
    ui.result(g, { next: next ? (unkey(next).world !== unkey(key).world ? WORLD_NAMES[unkey(next).world] : 'Nächste Bahn') : null, go: cont(go), again: cont(() => { round = { kind: 'tour', key }; begin(key); }), home: cont(map) });
  }
  const offs = [ctx.pauseAction('Bahn neu beginnen', () => { if (mode === 'play' && round && !after && round.kind !== 'run') begin(key); }), ctx.pauseAction('Zum Titel', () => { if (mode === 'play') { if (!after) store(); title(); } })];

  /* ------------------------------------------------ aiming */
  const mirrored = () => unkey(key).mirror;
  function drop() { pull = null; path = []; pathFor = ''; actor.pull = 0; keyAim.on = false; camera.lead = { x: 0, y: 0 }; }
  input.on('down', (t) => {
    if (mode !== 'play' || after) return;
    if (camera.flying) { camera.skip(); }
    if (input.touches.size > 1) { drop(); pinchFrom = null; return; }
    ui.coach(false); ui.lookEnd(); pull = { touch: t, angle: 0, power: 0 }; notch = 0; keyAim.on = false;
  });
  let pinchFrom: { d: number; x: number; y: number; px: number; py: number; zoom: number } | null = null;
  input.on('move', () => {
    if (mode !== 'play') return;
    const [a, b] = [...input.touches.values()];
    if (a && b) {
      const d = hypot(a.x - b.x, a.y - b.y), x = (a.x + b.x) / 2, y = (a.y + b.y) / 2;
      if (!pinchFrom) pinchFrom = { d, x, y, px: camera.px, py: camera.py, zoom: camera.pinch };
      const g = stage.ground((x - pinchFrom.x) / stage.scale / stage.zoom, (y - pinchFrom.y) / stage.scale / stage.zoom);
      camera.px = pinchFrom.px - g.x * (mirrored() ? -1 : 1); camera.py = pinchFrom.py + g.z; camera.pinch = min(1.8, max(0.55, (pinchFrom.zoom * d) / pinchFrom.d));
      return;
    }
    if (!pull?.touch) return;
    const t = pull.touch, css = ctx.view.css, dx = (t.startX - t.x) * css, dy = (t.startY - t.y) * css, l = hypot(dx, dy), g = stage.ground(dx, dy);
    pull.power = l < DEAD ? 0 : min(1, (l - DEAD) / (PULL - DEAD)); pull.angle = Math.atan2(-g.z, g.x * (mirrored() ? -1 : 1));
    const n = Math.floor(pull.power * 10); if (n !== notch) { if (n > notch) { sound('stretch', n * 1.6); haptic('tick'); } notch = n; }
  });
  input.on('up', (t) => {
    if (input.touches.size < 2) pinchFrom = null;
    if (!pull || pull.touch !== t) return;
    const { angle, power } = pull; drop();
    if (mode === 'play' && !after && power > 0.02) putt(angle, power);
  });
  function putt(angle: number, power: number) {
    if (!world.ready) return;
    const before = structuredClone(world.s);
    if (!world.shoot(angle, max(0.05, power))) return;
    tipOn = false; camera.free(); ui.tipButton(false); actor.bump(3 + power * 6); camera.punch(power * 0.55, -Math.cos(angle) * (mirrored() ? -1 : 1), -Math.sin(angle)); counts(); if (mode === 'play') storePutt(before);
  }
  input.on('key', (k) => {
    ui.onKey?.(k);
    if (mode !== 'play' || after) return;
    if (k === 'KeyR') begin(key);
    if (k === 'Space' || k === 'Enter') { if (camera.flying) camera.skip(); else if (keyAim.on) { const { angle, power } = keyAim; drop(); putt(angle, power); } else { keyAim.on = true; const [cx, cy] = world.c.def.cup; keyAim.angle = Math.atan2(cy - world.ball.y, cx - world.ball.x); } }
  });
  function showTip() { begin(key); camera.skip(); tipOn = true; ui.toast('So könnte es gehen', 2); }

  /* ------------------------------------------------ what happens on the course */
  function hear(e: SimEvent, loud: boolean) {
    const b = world.ball, s = (n: Sound, p = 0) => { if (loud) sound(n, p); }, T = THEMES[unkey(key).world];
    const idx = 'thing' in e ? world.c.def.things!.indexOf(e.thing) : -1;
    switch (e.t) {
      case 'putt': s('putt', e.power * 5 - 2); if (e.power > 0.5) s('swing'); fx.burst(b.x, b.y, b.h - 0.12, { n: 5 + e.power * 14, colors: ['#ffffff', T.felt], speed: 1 + e.power * 2.4, up: 1.6, life: 0.45, size: 4, fall: 6, drag: 3 }); if (loud) haptic(e.power > 0.6 ? 'bump' : 'tick'); break;
      case 'wall': s('wall', min(9, e.speed * 1.2) - 3); actor.bump(min(7, e.speed)); if (e.speed > 2) fx.burst(e.x, e.y, e.h, { n: min(14, 2 + e.speed * 1.5), colors: [T.curb[0], T.curb[1], '#ffffff'], speed: 1.5, up: 2, life: 0.4, size: 3, drag: 2 }); if (e.speed > 5) { camera.punch(0.35); if (loud) haptic('tick'); } break;
      case 'land': s('land', 3 - e.speed * 0.5); actor.bump(e.speed * 1.2); fx.burst(b.x, b.y, b.h - 0.15, { n: 9, colors: ['#ffffff', T.felt], speed: 1.8, up: 1, life: 0.4, size: 4, drag: 4 }); break;
      case 'bump': s('boing', (idx % 4) * 2); view!.poke(idx); actor.bump(9); actor.shine(); camera.punch(0.4); if (loud) { haptic('bump'); progress.data.totals.bumps++; } fx.burst(b.x, b.y, e.h, { n: 14, colors: [...T.bits, '#ffffff'], speed: 2.6, up: 3, life: 0.55, size: 4 }); break;
      case 'hit': s('bonk', min(6, e.speed)); actor.bump(6); camera.punch(0.3); fx.burst(b.x, b.y, b.h + 0.1, { n: 8, colors: ['#ffe27a', '#ffffff'], speed: 2, up: 2.4, life: 0.4, size: 4 }); if (loud) haptic('bump'); break;
      case 'boost': s('boost'); fx.burst(b.x, b.y, b.h, { n: 12, colors: ['#ffcf4a', '#ff9d4a', '#fff6c4'], speed: 1.4, up: 1, life: 0.5, size: 4, drag: 2 }); break;
      case 'jump': s('jump'); view!.poke(idx); actor.bump(-10); fx.burst(b.x, b.y, b.h, { n: 22, colors: unkey(key).world === 'lagune' ? ['#ffffff', '#a8e6ff', '#6fc8f0'] : ['#ffcf4a', '#ffffff'], speed: 1.2, up: 6, life: 0.8, size: 4 }); if (loud) haptic('bump'); break;
      case 'portal': s('portal'); for (const [x, y, h] of [e.from, e.to]) fx.burst(x, y, h + 0.2, { n: 22, colors: ['#b77bff', '#4fe0c0', '#ffffff'], speed: 2, up: 2, life: 0.6, size: 4, fall: 0, drag: 2.5 }); actor.shine(); if (loud) haptic('bump'); break;
      case 'rail': s('rail'); break;
      case 'load': s('load'); break;
      case 'boom': s('boom'); view!.poke(idx); camera.punch(0.95); actor.bump(-9); fx.burst(b.x, b.y, b.h + 0.5, { n: 34, colors: ['#ffffff', '#ffe27a', '#ffb04c', '#c9c2d8'], speed: 2.4, up: 3.4, life: 0.8, size: 6, end: 2, fall: 2, drag: 2.4 }); if (loud) haptic('thud'); break;
      case 'coin': s('coin', e.i * 2); view!.takeCoin(e.i); fx.burst(e.x, e.y, e.h, { n: 14, colors: ['#ffcf4a', '#ffe9a0', '#ffffff'], speed: 1.8, up: 2.8, life: 0.6, size: 4 }); if (loud) { haptic('tick'); counts(); } break;
      case 'lip': s('lip'); if (loud) ui.toast('Zu viel Schwung!', 1.2); break;
      case 'cup': s('cup'); if (mode === 'play') holed(); else view!.cheer(); break;
      case 'out': s(e.water ? 'splash' : 'fall'); fx.burst(e.x, e.y, e.h + 0.1, e.water ? { n: 34, colors: ['#ffffff', '#bff0ff', '#6fd0ec'], speed: 1.8, up: 5.5, life: 0.8, size: 5, end: 2, fall: 12 } : { n: 16, colors: ['#ffffff', '#d9d2e4'], speed: 1.5, up: 1.5, life: 0.6, size: 6, end: 1, fall: 1, drag: 3 }); if (loud) { haptic('thud'); progress.data.totals.lost++; ui.toast(e.water ? 'Platsch!' : 'Huch, daneben!', 1.3); } break;
      case 'back': s('back2'); actor.place(b.x, b.y, b.h); fx.burst(b.x, b.y, b.h, { n: 10, colors: ['#ffffff'], speed: 1.4, up: 1, life: 0.4, size: 4, fall: 0, drag: 3 }); break;
      case 'rest': if (mode === 'play') rested(); break;
    }
  }
  function rested() {
    store();
    if (round?.kind === 'run' && runHearts(round.run, world.s.strokes + 1) < 1 && world.s.strokes >= 1) { const n = round.run.n; ui.toast('Puste aus!', 1.4, true); sound('sad'); wait = 1.4; after = () => runEnd(n); return; }
    if (round?.kind === 'tour' && world.s.strokes > unkey(key).def.par && PUTTS[unkey(key).id]) ui.tipButton(true);
  }

  const offView = ctx.view.onResize((v) => stage.resize(v.width, v.height));
  title();

  const game: Game & { debug?: unknown } = {
    update(dt) {
      if (demo && (mode === 'title' || mode === 'look')) {
        // The course stands still for a moment first: the stored putts are timed from its very first tick.
        if (demo.hold > 0) { demo.hold--; return; }
        const shot = demo.shots[demo.i];
        if ((world.s.mode === 'cup' && world.s.timer > 150) || (!shot && world.ready)) { build(key); startDemo(); return; }
        if (shot && world.ready) { if (demo.waited < shot[0]) demo.waited++; else { world.shoot(shot[1], shot[2]); demo.i++; demo.waited = 0; } }
      }
      world.step();
      const list = world.events; world.events = []; for (const e of list) hear(e, mode === 'play');
      if (after && (wait -= dt) <= 0) { const f = after; after = null; f(); }
      if (keyAim.on) { const k = input.axis(); keyAim.angle -= k.x * dt * 1.5 * (mirrored() ? -1 : 1); keyAim.power = min(1, max(0.05, keyAim.power - k.y * dt * 0.6)); }
      // Sparkles behind a rolling ball.
      const b = world.ball, v = world.speed, T = TRAILS[progress.data.trail];
      if (v > 1 && (world.s.mode === 'play' || world.s.mode === 'rail') && (trail += v * dt) > (T.colors.length ? 0.16 : 0.5)) { trail = 0; trailN++; const plain = !T.colors.length; fx.burst(b.x, b.y, b.h - 0.1, { n: 1, colors: plain ? ['#ffffff'] : [T.colors[trailN % T.colors.length]], speed: 0.25, up: plain ? 0.3 : 0.7, life: plain ? 0.35 : 0.9, size: plain ? 3 : 5, end: 1, fall: progress.data.trail === 'blasen' || progress.data.trail === 'glut' ? -1 : 0.6, drag: 1.5, spread: 0.05 }); }
      if (mode === 'play' && !progress.data.seen && world.s.strokes === 0 && !pull && !camera.flying && world.ready) ui.coach(true);
    },
    render(alpha, dt) {
      const d = min(dt, 0.05), b = world.ball, active = keyAim.on ? keyAim : pull, ready = mode === 'play' && !after && world.ready && !camera.flying;
      path = [];
      if (ready && active && active.power > 0.02) { const id = `${active.angle.toFixed(3)},${active.power.toFixed(3)},${world.s.tick}`; if (id !== pathFor) { pathFor = id; cached = world.preview(active.angle, max(0.05, active.power)); } path = cached; actor.pull = active.power; actor.aim = active.angle; camera.lead = { x: Math.cos(active.angle) * active.power * 1.3, y: Math.sin(active.angle) * active.power * 1.6 }; }
      else { actor.pull = 0; if (tipOn && ready) { const [, a, p] = PUTTS[unkey(key).id][0]; if (!tipPath.length || tipFor !== key) { tipFor = key; tipPath = world.preview(a, p, 9); } path = tipPath; } }
      view!.update(world, d, alpha); actor.update(world, d, alpha, 0); fx.update(d);
      aim.update(d, [b.x, b.y, b.h], { ready, path, power: active?.power ?? 0.3, angle: active?.angle ?? 0, tip: !active });
      camera.update(world, d); stage.render(d);
    },
    pause() { store(); progress.write(); },
    destroy() { offView(); offs.forEach((f) => f()); view?.dispose(); actor.dispose(); stage.dispose(); },
  };
  let cached: P3[] = [], tipPath: P3[] = [], tipFor = '';
  if (ctx.debug) Object.assign(game, { debug: { get world() { return world; }, get mode() { return mode; }, get round() { return round; }, progress, camera, stage, ui, putt, open: (id: HoleId | Key) => { round = { kind: 'tour', key: id }; begin(id); }, solve: () => PUTTS[unkey(key).id], title } });
  return game;
};
export default create;
