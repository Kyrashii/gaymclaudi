import type { CreateGame, Game } from '@kit';
import { FRESH, Progress } from './progress';
import { INFO, turned, H, TALL, W, type Item, type Kind, type Level } from './sim/kinds';
import { DAILY, DAYS, GIANT, GIANTS, LEVELS, OWN, PER_WORLD, WORLD_COUNT, dayOf, giantAt, id, today, type Ref } from './sim/levels';
import { Machine, Room, type Event } from './sim/machine';
import { blank, decode, encode, toLevel, type Board } from './sim/share';
import { NOTCH } from './sim/trig';
import { TUNES, play as sfx, tune, type Sound } from './sound';
import { TRAY, type Ware } from './ui/icons';
import { Ui, WARE_NAME, type Drawer } from './ui/ui';
import { CHEER } from './ui/words';
import { Scene } from './view/scene';
import { WORLDS } from './view/worlds';

/** What the finger holds or has chosen: a piece by its place in `placed`, or a thing only the workshop can move. */
type Pick = { t: 'item'; i: number } | { t: 'start' } | { t: 'nest' } | { t: 'berry'; i: number };
type Own = Item & { own?: boolean };
const half = (v: number) => Math.round(v * 2) / 2, within = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v));
const SIZE: Partial<Record<Kind, Partial<Item>>> = { mauer: { w: 3, h: 0.5 }, tor: { h: 3, g: 0 }, knopf: { g: 0 }, pfuetze: { w: 3 }, haenger: { h: 3 } };

const create: CreateGame = (ctx) => {
  const { audio, haptic, input, view } = ctx, scene = new Scene(ctx.canvas), progress = new Progress(ctx.save('fortschritt', FRESH)), shop = ctx.save<{ boards: string[]; at: number }>('bastelzimmer', { boards: [], at: -1 });
  const sound = (k: Sound, pitch = 0) => sfx(audio, k, pitch);
  let mode: 'title' | 'menu' | 'edit' | 'run' | 'after' | 'done' = 'title', ref: Ref = { world: 0, n: 0 }, level!: Level, look = 0, placed: Own[] = [], machine: Machine | null = null;
  let board: Board | null = null, slot = -1, guest: Board | null = null, chosen: Pick | null = null, wait = 0, fast = false, tries = 0, closest = 99, hinted: Item | null = null, touring = 0, paused = false;

  const ui = new Ui(ctx.ui, {
    sound: (k) => sound(k), home: title, giants, worlds: (w) => { menu(); ui.worlds(progress, w); }, play: open, dresses: () => { menu(); ui.dresses(progress); }, wear: (d) => { progress.data.dress = d; progress.write(); scene.wear(d); sound('dress'); },
    calendar: (d) => { menu(); ui.calendar(progress, d ?? today()); }, workshop, build, drop: (i) => { shop.data.boards.splice(i, 1); shop.write(); workshop(); },
    grab, go, stop, fast: (on) => { fast = on; }, turn, bin, done: () => choose(null), hint, own: () => { const p = item(); if (p) { p.own = !p.own; sound('turn'); changed(); } }, scenery: () => { if (board) { board.world = (board.world + 1) % WORLDS.length; look = board.world; tune(audio, TUNES[look]); rebuild(); changed(false); } }, share, back: leave,
    tint: () => { const p = item(); if (p) { p.g = ((p.g ?? 0) + 1) % 4; sound('turn'); rebuild(); changed(); } },
  }, haptic);
  const pausing = [ctx.pauseAction('Alles abhängen', () => { if (mode === 'run' || mode === 'after') stop(); if (mode === 'edit') { placed = []; chosen = null; rebuild(); changed(); } }), ctx.pauseAction('Zurück zur Auswahl', () => leave())];
  scene.wear(progress.data.dress);

  /* ------------------------------------------------ screens */
  function title() { mode = 'title'; board = null; ctx.pausable(false); ui.title(progress); tune(audio, 'menu'); tour(); }
  function giants() { menu(); ui.giants(progress); }
  function menu() { store(); mode = 'menu'; board = null; machine = null; ctx.pausable(false); tune(audio, 'menu'); audio.layer('los', 0); }
  /** Behind the title the machines run on their own. */
  function tour() {
    let most = 0; for (let i = 0; i < WORLD_COUNT; i++) if (progress.open(i)) most = i;
    const big = GIANTS.map((_, n) => n).filter((n) => progress.giant(n)), n = big.length && Math.random() < 0.4 ? big[Math.floor(Math.random() * big.length)] : -1, w = n < 0 ? Math.floor(Math.random() * (most + 1)) : giantAt(n).world, l = n < 0 ? LEVELS[w][Math.floor(Math.random() * PER_WORLD)] : GIANTS[n]; level = l; look = w; placed = (l.way ?? []).map((i) => ({ ...i })); chosen = null; scene.hint(null); scene.load(l, w); for (const i of placed) scene.add(i).pop = 1; machine = new Machine(l, placed); touring = 1.4; fit(); if (l.h) scene.glide(l.start.y, -9);
  }
  function leave() { const { world, n } = ref, own = !!board || world === OWN; store(); if (own) workshop(); else if (world === GIANT) giants(); else if (world === DAILY) { menu(); ui.calendar(progress, n); } else { menu(); ui.worlds(progress, world); } }
  function store() {
    if (mode !== 'edit' && mode !== 'run' && mode !== 'after') return;
    if (board) { board.items = placed; shop.data.boards[slot] = encode(board); shop.write(); } else if (ref.world !== OWN) { progress.data.built[id(ref)] = placed.map((i) => ({ ...i })); progress.write(); }
  }
  const levelOf = (r: Ref) => (r.world === OWN ? toLevel(guest!, 'Maschine für dich') : r.world === GIANT ? GIANTS[r.n] : r.world === DAILY ? dayOf(r.n).level : LEVELS[r.world][r.n]);

  function open(r: Ref) {
    ref = r; board = null; level = levelOf(r); look = r.world === OWN ? guest!.world : r.world === GIANT ? giantAt(r.n).world : r.world === DAILY ? dayOf(r.n).world : r.world; tries = 0; hinted = null; chosen = null; mode = 'edit'; machine = null;
    placed = []; if (r.world !== OWN) for (const i of progress.data.built[id(r)] ?? []) if (left(i.k) > 0 && room(-1).fits(i)) placed.push({ ...i }); // A puzzle may have changed since.
    if (r.world >= 0) { progress.data.at = r; progress.write(); }
    ui.close(); const name = r.world >= 0 ? `${r.world + 1}-${r.n + 1} ${level.name}` : r.world === DAILY ? 'Tagesmaschine' : r.world === GIANT ? `Riese ${r.n + 1}: ${level.name}` : level.name; ui.play(name, progress.got(r), progress.got(r) || placed.length ? undefined : level.tip, false); begin();
    if (r.world >= 0 && !(progress.data.letters & (1 << r.world))) { progress.data.letters |= 1 << r.world; progress.write(); ctx.pausable(false); paused = true; sound('letter'); ui.letter(r.world, () => { paused = false; ctx.pausable(true); }); }
  }
  function begin() { ctx.pausable(true); input.release(); rebuild(); fit(); tune(audio, level.h ? 'riesen' : TUNES[look]); tower(); audio.layer('los', 0); drawer(); if (level.h) scene.pan(level.start.y - H / 2); note(); if (level.h) { scene.pan(-TALL); scene.glide(level.start.y, 0.7); } }
  function tower() { const h = level.h; ui.tower(h ? [[level.nest.y / h, 'nest'], ...level.berries.map((b): [number, string] => [b[1] / h, 'berry']), [level.start.y / h, 'start']] : null); }
  /** Grandma's note keeps clear of Purzel, the nest and the pieces. */
  function note() { const css = view.css, u = scene.stage.view.u * css, at = (x: number, y: number, w: number, h: number, weight: number) => { const [px, py] = scene.px(x, y); return [px * css, py * css, w * u, h * u, weight]; }; ui.placeTip([at(level.start.x, level.start.y + 0.6, 0.8, 1.2, 4), at(level.nest.x, level.nest.y + 0.4, 1, 0.7, 4), ...level.berries.map(([x, y]) => at(x, y, 0.3, 0.3, 1)), ...level.items.map((i) => at(i.x, i.y, 1, i.k === 'mauer' || i.k === 'tor' ? (i.h ?? 1) / 2 : 0.6, 1.5))]); }
  function workshop() { menu(); shop.data.at = -1; shop.write(); ui.workshop(shop.data.boards.map(decode)); }
  function build(i: number, tall = false) {
    board = (i >= 0 && decode(shop.data.boards[i])) || blank(tall); slot = i; if (i < 0) { shop.data.boards.push(encode(board)); slot = shop.data.boards.length - 1; shop.write(); }
    ref = { world: OWN, n: 0 }; look = board.world; placed = board.items; tries = 0; hinted = null; chosen = null; mode = 'edit'; machine = null; ui.close(); ui.play(`Maschine ${slot + 1}`, 0, board.items.length ? undefined : 'Zieh Teile auf die Wand. Start und Nest kannst du auch verschieben. Wenn Purzel heimkommt, darfst du die Maschine teilen.', true); ctx.ui.querySelector('.pw-hud')?.classList.add('pw-build'); begin();
  }
  /** The workshop's puzzle is whatever hangs there now. */
  const plan = (b: Board): Level => ({ name: '', ...(b.tall ? { h: TALL } : {}), start: b.start, nest: b.nest, items: [], tray: {}, berries: b.berries });
  function rebuild() { if (board) level = plan(board); scene.load(level, look); for (const i of placed) scene.add(i).pop = 1; if (hinted) scene.hint(hinted); paint(); peek(); }
  /** Lets him fly ahead to the first thing he touches, and a moment on. */
  function peek() {
    if (mode !== 'edit') return; const m = new Machine(level, placed), path: number[] = []; m.go(); let left = 0.45, met = false;
    while (!m.over && m.time < 3 && left > 0) { m.step(); if (m.hog.on) path.push(m.hog.x, m.hog.y); met ||= m.mode !== 'roll' || m.p.hits.some((h) => (h.a.body === m.hog && h.b.body.tag !== 'start') || (h.b.body === m.hog && h.a.body.tag !== 'start')) || m.events.some((e) => e.t === 'shove'); if (met) left -= 1 / 60; }
    scene.peek = path;
  }
  function paint() { const base = level.items.length; scene.toys.forEach((t, n) => { const want = chosen?.t === 'item' && n === base + chosen.i ? 'chosen' : 'plain'; if (t.look !== want) scene.paintToy(t, want); }); }
  /** Something moved in the machine. */
  function changed(still = true) { if (board && still) board.done = false; if (hinted && placed.some((p) => same(p, hinted!))) { hinted = null; scene.hint(null); } store(); drawer(); peek(); }

  function fit() { const a = ui.area(), c = view.css; scene.fit(view.width, view.height, { x: a.x / c, y: a.y / c, w: a.w / c, h: a.h / c }); }

  /* ------------------------------------------------ the drawer */
  const left = (k: Kind) => (level.tray[k] ?? 0) - placed.filter((p) => p.k === k).length, item = (): Own | null => (chosen?.t === 'item' ? placed[chosen.i] : null);
  const same = (a: Item, b: Item) => a.k === b.k && Math.abs(a.x - b.x) < 0.1 && Math.abs(a.y - b.y) < 0.1 && (a.a ?? 0) === (b.a ?? 0);
  function drawer() {
    if (mode !== 'edit' && mode !== 'run' && mode !== 'after') return; const p = item(), info = p && INFO[p.k];
    const wares: Drawer['wares'] = board ? TRAY.map((w) => ({ w, n: w === 'start' || w === 'nest' ? 0 : w === 'beere' ? 3 - board!.berries.length : placed.length < 36 ? 1 : 0 })).filter(({ w }) => w !== 'start' && w !== 'nest') : TRAY.filter((w) => level.tray[w as Kind]).map((w) => ({ w, n: left(w as Kind) }));
    ui.drawer({ wares, running: mode !== 'edit', build: !!board, proven: !!board?.done, ready: !board && placed.length > 0 && wares.every((w) => !w.n), chosen: !chosen || mode !== 'edit' ? null : p && info ? { ware: p.k as Ware, turn: info.turn > 0 || !!info.flip, flip: !!info.flip, bin: true, ...(board ? { own: !!p.own } : {}), ...(p.k === 'knopf' || p.k === 'tor' ? { tint: true } : {}) } : { ware: chosen.t === 'berry' ? 'beere' : chosen.t === 'start' ? 'start' : 'nest', turn: chosen.t === 'start', flip: true, bin: chosen.t === 'berry' } });
  }
  function choose(p: Pick | null) { chosen = p; paint(); drawer(); }
  /** Everything a piece must keep clear of, without the piece itself. */
  const room = (without: number) => new Room(level, placed.filter((_, n) => n !== without));

  function snap(i: Item, x: number, y: number): Item {
    const a = i.a ?? 0, o = { ...i, x: half(within(x, 0, W)), y: half(within(y, 0, scene.top)) };
    if (i.k === 'knopf') { if (a === 0) o.y += 0.14; else if (a === 6) o.x -= 0.14; else if (a === -6) o.x += 0.14; else o.y -= 0.14; } else if (i.k === 'pfuetze') o.y = 0.14;
    return o;
  }
  /* ------------------------------------------------ carrying */
  interface Carry { pick: Pick; fresh: boolean; dx: number; dy: number; sx: number; sy: number; moved: boolean; ok: boolean; home: { x: number; y: number }; over: boolean; /** Where the finger is, and whether it has left the drawer's edge. */ px: number; py: number; free: boolean }
  let carry: Carry | null = null;
  const spot = (p: Pick) => (p.t === 'item' ? placed[p.i] : p.t === 'start' ? level.start : p.t === 'nest' ? level.nest : { x: level.berries[p.i][0], y: level.berries[p.i][1] });
  const toyOf = (p: Pick) => (p.t === 'item' ? scene.toys[level.items.length + p.i] : undefined);
  function find(x: number, y: number): Pick | null {
    let best: Pick | null = null, d = 0.75;
    const near = (p: Pick, bx: number, by: number, a: number, hw: number, hh: number) => { const c = Math.cos(a), s = Math.sin(a), rx = x - bx, ry = y - by, u = Math.max(0, Math.abs(c * rx + s * ry) - hw), v = Math.max(0, Math.abs(-s * rx + c * ry) - hh), e = Math.hypot(u, v); if (e < d) { d = e; best = p; } };
    placed.forEach((i, n) => { const long = i.k === 'brett' || i.k === 'eis' || i.k === 'honig' ? 1.5 : i.k === 'leiste' ? 0.9 : i.k === 'wippe' ? 2 : i.k === 'raupe' ? 1.5 : i.k === 'kekse' ? 1 : i.k === 'mauer' || i.k === 'pfuetze' ? (i.w ?? 2) / 2 : i.k === 'pilz' ? 0.7 : i.k === 'rad' ? 1 : 0.35, tall = i.k === 'tor' ? (i.h ?? 3) / 2 : i.k === 'kekse' ? 0.6 : 0.12; near({ t: 'item', i: n }, i.x, i.k === 'haenger' ? i.y - (i.h ?? 3) - 0.5 : i.y, INFO[i.k].flip ? 0 : (i.a ?? 0) * NOTCH, long, tall); });
    if (board) { near({ t: 'start' }, level.start.x, level.start.y + 0.4, 0, 0.5, 0.4); near({ t: 'nest' }, level.nest.x, level.nest.y + 0.2, 0, 0.7, 0.3); level.berries.forEach(([bx, by], i) => near({ t: 'berry', i }, bx, by, 0, 0.1, 0.1)); }
    return best;
  }
  function lift(pick: Pick, px: number, py: number, fresh: boolean) { const [x, y] = scene.at(px, py), at = spot(pick); carry = { pick, fresh, dx: at.x - x, dy: at.y - y, sx: px, sy: py, moved: fresh, ok: true, home: { x: at.x, y: at.y }, over: false, px, py, free: !fresh }; if (fresh) { carry.dx = 0; carry.dy = 58 / view.css / scene.stage.view.u; } }
  function drag(px: number, py: number) {
    const c = carry; if (!c) return; c.px = px; c.py = py; if (!c.moved) { if (Math.hypot(px - c.sx, py - c.sy) * view.css < 9) return; c.moved = true; sound('lift'); ui.hideTip(); if (chosen && JSON.stringify(chosen) !== JSON.stringify(c.pick)) { chosen = null; paint(); drawer(); } }
    scene.grid = 1; const [x, y] = scene.at(px, py), tx = x + c.dx, ty = y + c.dy, was = spot(c.pick), ox = was.x, oy = was.y, box = ui.trayTop(), r = ctx.canvas.getBoundingClientRect(), cx = r.left + px * view.css, cy = r.top + py * view.css; c.over = cx > box.left && cx < box.right && cy > box.top + 6;
    if (c.pick.t === 'item') {
      const i = placed[c.pick.i], to = snap(i, tx, ty), t = toyOf(c.pick)!; c.ok = room(c.pick.i).fits(to); if (to.x !== ox || to.y !== oy) { scene.change(t, to); Object.assign(i, to); sound('slide'); if (c.ok && !c.over) peek(); } const want = c.over || !c.ok ? 'bad' : 'chosen'; if (t.look !== want) scene.paintToy(t, want);
    } else if (board) {
      const nx = half(within(tx, 1, W - 1)), ny = c.pick.t === 'nest' ? Math.max(0, half(ty)) + 0.25 : c.pick.t === 'start' ? half(within(ty, 1, scene.top - 1)) : half(within(ty, 0.5, scene.top - 0.5)); if (nx === ox && ny === oy) return; sound('slide');
      if (c.pick.t === 'start') board.start = { ...board.start, x: nx, y: ny }; else if (c.pick.t === 'nest') board.nest = { x: nx, y: ny }; else board.berries[c.pick.i] = [nx, ny];
      const bare = new Room({ items: [], start: board.start, nest: board.nest, berries: board.berries, h: level.h }); c.ok = placed.every((i) => bare.fits(i)) && Math.hypot(board.start.x - board.nest.x, board.start.y - board.nest.y) > 2; rebuild();
    }
  }
  /** Near the upper or lower end the wall of a giant runs along with the piece. */
  function edge(dt: number) {
    const c = carry!; if (!c.moved) return; const [, low] = scene.px(0, scene.seen[0]), [, high] = scene.px(0, scene.seen[1]), up = high + (low - high) * 0.2 - c.py, down = c.py - (low - (low - high) * 0.14); if (down < 0) c.free = true;
    const by = up > 0 ? Math.min(1, up / 60) : down > 0 && c.free && !c.over ? -Math.min(1, down / 40) : 0; if (by) { const was = scene.seen[0]; scene.shove(by * 13 * dt); if (scene.seen[0] !== was) drag(c.px, c.py); }
  }
  function release(cancelled = false) {
    const c = carry; carry = null; scene.grid = 0; if (!c) return;
    if (!c.moved) { choose(c.pick); sound('tap'); haptic('tick'); return; }
    if (c.pick.t === 'item') {
      const n = c.pick.i, i = placed[n], t = toyOf(c.pick)!;
      if ((c.over || cancelled || !c.ok) && (c.fresh || c.over)) { scene.remove(t); placed.splice(n, 1); chosen = null; sound(c.over || cancelled ? 'bin' : 'no'); if (!c.over && !cancelled) ui.toast('Da ist kein Platz'); paint(); changed(); return; }
      if (!c.ok || cancelled) { scene.change(t, { ...i, ...c.home }); Object.assign(i, c.home); sound('no'); ui.toast('Da ist kein Platz'); } else { sound('hang'); haptic('thud'); t.pop = 0.6; const [x, y] = [i.x, i.y]; scene.fx.dust(x, y, 3, WORLDS[look].dust); }
      choose(INFO[i.k].turn || INFO[i.k].flip || board ? c.pick : null); changed();
    } else if (board) { if (!c.ok || cancelled) { if (c.pick.t === 'start') board.start = { ...board.start, ...c.home }; else if (c.pick.t === 'nest') board.nest = c.home; else board.berries[c.pick.i] = [c.home.x, c.home.y]; rebuild(); sound('no'); } else sound('hang'); if (c.over && c.pick.t === 'berry') { chosen = c.pick; bin(); return; } choose(c.pick); changed(); }
  }
  /** Half way up what is on screen. */
  const mid = () => half((scene.seen[0] + scene.seen[1]) / 2);
  /** A finger takes a piece out of the drawer; it keeps going on the window, because the drawer is not part of the canvas. */
  function grab(w: Ware, e: PointerEvent) {
    if (mode !== 'edit' || carry || (e.pointerType === 'mouse' && e.button)) return; const stop = new AbortController(), { signal } = stop, x0 = e.clientX, y0 = e.clientY; let out = false;
    const px = (q: PointerEvent): [number, number] => { const r = ctx.canvas.getBoundingClientRect(); return [(q.clientX - r.left) / view.css, (q.clientY - r.top) / view.css]; };
    const take = (x: number, y: number): boolean => {
      if (w === 'beere') { if (!board || board.berries.length >= 3) return false; board.berries.push([half(within(x, 1, W - 1)), half(within(y, 1, scene.top - 1))]); rebuild(); lift({ t: 'berry', i: board.berries.length - 1 }, 0, 0, true); return true; }
      const k = w as Kind, i: Own = { k, x: 6, y: 8, ...SIZE[k], ...(INFO[k].turn || INFO[k].flip ? { a: 0 } : {}), ...(board && INFO[k].tray ? { own: false } : {}) }; Object.assign(i, snap(i, x, y)); placed.push(i); scene.add(i).pop = 1; lift({ t: 'item', i: placed.length - 1 }, 0, 0, true); return true;
    };
    ui.hideTip();
    addEventListener('pointermove', (q) => { if (q.pointerId !== e.pointerId) return; const [x, y] = px(q); if (!out) { if (Math.hypot(q.clientX - x0, q.clientY - y0) < 10) return; const at = scene.at(x, y); if (!take(at[0], at[1])) { stop.abort(); return; } out = true; sound('lift'); haptic('tick'); } drag(x, y); }, { signal });
    const end = (cancelled: boolean) => (q: PointerEvent) => {
      if (q.pointerId !== e.pointerId) return; stop.abort(); if (out) { release(cancelled); return; } if (cancelled) return;
      // A plain tap hangs the piece on the next free place around the middle.
      const r = room(-1); let best: Item | null = null, d = 99; if (w === 'beere') { take(6, mid()); carry = null; choose({ t: 'berry', i: board!.berries.length - 1 }); changed(); return; }
      for (let x = 1; x < W; x += 0.5) for (let y = Math.max(1, Math.ceil(mid()) - 7); y < Math.min(scene.top - 1, mid() + 7); y += 0.5) { const i = snap({ k: w as Kind, x, y, a: 0, ...SIZE[w as Kind] }, x, y), e2 = Math.hypot(x - 6, y - mid()); if (e2 < d && r.fits(i)) { d = e2; best = i; } }
      if (best && take(best.x, best.y)) { carry = null; sound('hang'); haptic('thud'); choose({ t: 'item', i: placed.length - 1 }); changed(); }
    };
    addEventListener('pointerup', end(false), { signal }); addEventListener('pointercancel', end(true), { signal });
  }
  function turn(by: 1 | -1) {
    if (mode !== 'edit') return; if (chosen?.t === 'start' && board) { board.start = { ...board.start, dir: board.start.dir === 1 ? -1 : 1 }; sound('turn'); rebuild(); changed(); return; }
    const i = item(); if (!i || chosen?.t !== 'item') return; const n = chosen.i, r = room(n); let a = i.a ?? 0;
    for (let k = 0; k < 24; k++) { a = turned(i.k, a, by); const to = { ...i, a, ...(i.k === 'knopf' ? (({ x, y }) => ({ x, y }))(snap({ ...i, a }, i.x, i.y)) : {}) }; if (a === (i.a ?? 0)) break; if (!r.fits(to)) continue; scene.change(toyOf(chosen)!, to); Object.assign(i, to); sound('turn', a * 0.4); haptic('tick'); changed(); return; }
    sound('no');
  }
  function bin() {
    if (!chosen) return; if (chosen.t === 'berry' && board) { board.berries.splice(chosen.i, 1); chosen = null; rebuild(); } else if (chosen.t === 'item') { scene.remove(toyOf(chosen)!); placed.splice(chosen.i, 1); chosen = null; paint(); } sound('bin'); changed();
  }
  function hint() {
    if (mode !== 'edit' || !level.way) return; const next = level.way.find((w) => !placed.some((p) => same(p, w))); choose(null); ui.nudgeHint(false); ui.hideTip();
    if (!next) { ui.toast('Alles hängt richtig. Drück auf Los!'); sound('hint'); return; }
    hinted = next; scene.hint(next); scene.glide(next.y); sound('hint'); ui.toast(left(next.k) > 0 ? `Häng hier das Teil „${INFO[next.k].name}“ hin` : `Dein Teil „${INFO[next.k].name}“ gehört hierhin`, 4);
  }
  async function share() {
    if (!board) return; if (!board.done) { sound('no'); ui.toast('Erst muss Purzel mit dieser Maschine heimkommen'); return; }
    const url = `${location.origin}${location.pathname}#m=${encode({ ...board, items: placed })}`;
    try { if (navigator.share && matchMedia('(pointer: coarse)').matches) await navigator.share({ title: 'Purzelwerk', text: 'Bring Purzel in meiner Maschine nach Hause:', url }); else { await navigator.clipboard.writeText(url); ui.toast('Link kopiert'); } } catch (e) { if ((e as Error).name !== 'AbortError') ui.toast('Teilen klappt hier leider nicht'); }
  }
  /** Somebody opened a link with a machine in it. */
  function visitor() {
    const code = new URLSearchParams(location.hash.slice(1)).get('m'); if (!code) return; const b = decode(code); history.replaceState(null, '', location.pathname + location.search); if (!b) { ui.toast('Dieser Link ist leider kaputt'); return; }
    guest = b; open({ world: OWN, n: 0 });
  }

  /* ------------------------------------------------ running */
  function go() {
    if (mode !== 'edit' || paused) return; if (carry) release(true); choose(null); store(); hinted = null; scene.hint(null); ui.hideTip(); ui.hush(); scene.reset(); machine = new Machine(level, placed); mode = 'run'; fast = false; closest = 99; scene.trail = []; machine.go(); audio.layer('los', 1); sound('go'); haptic('thud'); drawer();
  }
  function stop() { if (mode !== 'run' && mode !== 'after') return; machine = null; mode = 'edit'; fast = false; scene.reset(); audio.layer('los', 0); ui.berries(progress.got(ref)); drawer(); peek(); }
  function hear(e: Event) {
    const { fx } = scene;
    switch (e.t) {
      case 'knock': { const tags = e.a + e.b; if (tags.includes('pilz')) return; const p = Math.min(5, e.speed * 0.3); sound(tags.includes('keks') ? 'keks' : tags.includes('kasten') ? 'floor' : 'wood', p - 2); if (tags.includes('igel')) { scene.flinch(); if (e.speed > 6) haptic('tick'); } if (e.speed > 3.5) fx.dust(e.x, e.y, e.speed, WORLDS[look].dust); break; }
      case 'bounce': scene.bump(e.item); sound('boing'); haptic('bump'); fx.ring(e.x, e.y, 0xffe0c0, 0.8); break;
      case 'swallow': sound('gulp'); haptic('tick'); break;
      case 'spit': { const i = machine!.items[e.item], a = (i.a ?? 0) * NOTCH; scene.bump(e.item); sound('spit'); haptic('thud'); fx.puff(e.x, e.y, -Math.sin(a), Math.cos(a), 0xd8f8c8); break; }
      case 'dive': case 'rise': sound(e.t); fx.dust(e.x, e.y, 9, 0xa8734a); break;
      case 'press': sound('press'); haptic('thud'); fx.spark(e.x, e.y); break;
      case 'gate': sound('gate'); break; case 'snip': sound('snip'); fx.spark(e.x, e.y); break;
      case 'shove': scene.bump(e.item); sound('kuckuck'); haptic('bump'); fx.puff(e.x, e.y, machine!.items[e.item].a ? -1 : 1, 0.2, 0xd8f0ff); break;
      case 'pop': sound('pop'); haptic('bump'); fx.shreds(e.x, e.y); break;
      case 'bubble': sound('bubble'); break; case 'burst': sound('burst'); fx.ring(e.x, e.y, 0xc4eeff, 1.4); break;
      case 'berry': scene.eat(e.n); sound('berry', e.n * 2); haptic('tick'); fx.spark(e.x, e.y, 0xff8a9a); if (mode === 'run' && ref.world !== OWN) ui.berries(progress.got(ref) | machine!.got); break;
      case 'home': sound('home'); fx.leaves(e.x, e.y); break;
      case 'wet': sound('wet'); haptic('bump'); fx.splash(e.x, e.y); break; case 'stuck': sound('stuck'); break;
    }
  }
  function tick() {
    const m = machine!; if (!m.over) { m.step(); if (Math.round(m.time * 60) % 4 === 0 && m.hog.on) scene.trail.push(m.hog.x, m.hog.y); closest = Math.min(closest, Math.hypot(m.hog.x - level.nest.x, m.hog.y - level.nest.y)); }
    const list = m.events; m.events = []; if (mode === 'run') list.forEach(hear); else for (const e of list) if (e.t === 'berry') scene.eat(e.n); else if (e.t === 'home') scene.fx.leaves(e.x, e.y); else if (e.t === 'bounce' || e.t === 'spit' || e.t === 'shove') scene.bump(e.item); else if (e.t === 'pop') scene.fx.shreds(e.x, e.y);
  }
  function finish() {
    const m = machine!; if (m.mode !== 'home') { stop(); tries++; if (tries >= 3) ui.nudgeHint(true); ui.toast(closest < 2.2 ? CHEER[0] : tries === 1 ? CHEER[2] : CHEER[1 + (tries % (CHEER.length - 1))]); return; }
    if (board) { board.done = true; store(); stop(); ui.toast('Die Maschine läuft! Jetzt kannst du sie teilen.', 3.5); drawer(); return; }
    store(); mode = 'done'; ctx.pausable(false); audio.layer('los', 0); const own = ref.world === OWN, r = own ? { fresh: 0, all: 0, dress: null, world: 0, giant: false, ending: false, first: true } : progress.finish(ref, m.got); sound('won'); haptic('cheer'); ui.leaveHud();
    ui.done({ ...r, ref, run: m.got, up: scene.px(0, level.nest.y)[1] > view.height / 2, next: own ? null : progress.after(ref), streak: ref.world === DAILY ? progress.streak(today()) : 0 }, { again: () => open(ref), next: () => open(progress.after(ref)!), list: leave }); for (let i = 0; i < 3; i++) if (r.fresh & (1 << i)) setTimeout(() => sound('berry', i * 3), 300 + i * 180);
  }

  /* ------------------------------------------------ fingers and keys */
  let finger = -1, panning: { y: number; at: number; speed: number } | null = null;
  const offs = [
    input.on('down', (t) => {
      if (mode === 'run') { fast = true; finger = t.id; return; } if (mode !== 'edit' || carry || paused) return; ui.hideTip(); const p = find(...scene.at(t.x, t.y)); finger = t.id; if (p) lift(p, t.x, t.y, false); else { if (chosen) { choose(null); sound('back'); } if (level.h) panning = { y: t.y, at: performance.now(), speed: 0 }; }
    }),
    input.on('move', (t) => { if (t.id !== finger) return; if (carry) drag(t.x, t.y); else if (panning) { const by = (t.y - panning.y) / scene.stage.view.u, now = performance.now(), v = by / Math.max(0.008, (now - panning.at) / 1000); panning = { y: t.y, at: now, speed: panning.speed * 0.6 + v * 0.4 }; scene.shove(by); } }), input.on('up', (t) => { if (t.id !== finger) return; finger = -1; fast = false; if (carry) release(); else if (panning) { if (performance.now() - panning.at < 80) scene.shove(0, within(panning.speed, -45, 45)); panning = null; } }),
    input.on('key', (k) => {
      if (paused || (mode !== 'edit' && mode !== 'run')) return;
      if (k === 'Space' || k === 'Enter') { if (mode === 'edit') go(); else stop(); } else if (mode !== 'edit') return; else if (k === 'KeyQ') turn(-1); else if (k === 'KeyE') turn(1); else if (k === 'Delete' || k === 'Backspace') bin(); else if (k === 'KeyH') hint(); else if (k === 'Escape') choose(null);
    }),
  ];
  addEventListener('hashchange', visitor); const offView = view.onResize(() => { if (level) fit(); });
  title(); visitor();

  const game: Game & { debug?: unknown } = {
    update(dt) {
      if (mode !== 'title' && mode !== 'menu' && level?.h) ui.scrolled(scene.seen[0] / level.h, scene.seen[1] / level.h);
      if (carry && level.h) edge(dt);
      if (mode === 'title') { if (!machine) return; if (machine.mode === 'sit') { if ((touring -= dt) <= 0) { machine.go(); touring = 2.2; } } else { tick(); if (machine.over && (touring -= dt) <= 0) tour(); } return; }
      if (mode === 'run') { for (let i = fast ? 3 : 1; i > 0 && mode === 'run'; i--) { tick(); if (machine!.over) { mode = 'after'; wait = machine!.mode === 'home' ? 1.35 : 1; if (machine!.mode === 'home') scene.fx.party(level.nest.x, level.nest.y); } } return; }
      if (mode === 'after' && (wait -= dt) <= 0) finish();
    },
    render(alpha, dt) { if (mode === 'menu') return; scene.draw(Math.min(dt, 0.05), machine, machine && !machine.over && mode !== 'after' ? alpha : 1); },
    pause() { if (carry) release(true); store(); },
    destroy() { removeEventListener('hashchange', visitor); offs.forEach((f) => f()); pausing.forEach((f) => f()); offView(); scene.stage.destroy(); },
  };
  if (ctx.debug) Object.assign(game, { debug: { scene, progress, open, build, go, stop, days: DAYS.length, names: WARE_NAME, solve() { placed = level.way!.map((i) => ({ ...i })); rebuild(); changed(); }, get mode() { return mode; }, get level() { return level; }, get placed() { return placed; }, get machine() { return machine; }, get chosen() { return chosen; }, get board() { return board; }, code: () => board && encode({ ...board, items: placed }) } });
  return game;
};
export default create;
