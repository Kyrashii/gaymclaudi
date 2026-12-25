import { Atlas, Renderer, pixelFont, type AtlasJson, type CreateGame, type Game, type Touch } from '@kit';
import { clamp } from '@kit/math';
import atlasJson from './art/atlas.json';
import normalUrl from './art/atlas.n.png?url';
import colorUrl from './art/atlas.png?url';
import { GUESTS, startFest, touch } from './sim/besuch';
import { DAY, NODES, bau, isWay, type BauId, type Plan, type WayId } from './sim/data';
import { PAGES, gifts, turnUp } from './sim/funde';
import { RANKS, SCENES, freeScene, isOpen, type FreePick, type Scene } from './sim/scenes';
import { World, type Ev, type House, type State, type Wusel } from './sim/world';
import { SONGS, play, type Sound } from './sound';
import { postcard } from './ui/karte';
import { Ui, type Menu, type Slot } from './ui/ui';
import { TILE } from './view/ground';
import { View } from './view/view';

/** How much of the meadow the short side of the screen shows, from close to far. */
const NEAR = 118, FAR = 330;

const create: CreateGame = async (ctx) => {
  const { audio, haptic, input } = ctx, sound = (n: Sound, pitch = 0) => play(audio, n, pitch);
  const [atlas, font, demo] = await Promise.all([Atlas.load(atlasJson as AtlasJson, colorUrl, normalUrl), pixelFont('Jersey', 14.5), import('./sim/demo.json')]);
  const view = new View(new Renderer(ctx.canvas, atlas, font));
  const book = ctx.save('buch', { stars: {} as Record<string, number>, saved: [] as string[], slots: [null, null, null] as (Slot | null)[], last: null as string | null, seen: [] as string[], short: 0, tips: [] as string[], found: [] as string[] });
  const files = new Map<string, ReturnType<typeof ctx.save<{ state: State | null }>>>(), file = (id: string) => { let f = files.get(id); if (!f) files.set(id, (f = ctx.save(`dorf-${id}`, { state: null as State | null }))); return f; };
  const demoScene = SCENES.find((s) => s.id === 'hummel')!;

  let mode: 'title' | 'play' = 'title', world = new World(demoScene, demo.default as unknown as State), slot = '', stopped = false, speed = 1, short = clamp(book.data.short || (Math.min(innerWidth, innerHeight) > 700 ? 300 : 216), NEAR, FAR), saveIn = 12, clock = 0;
  let sel: House | null = null, who: Wusel | null = null, ghost: { p: BauId; x: number; y: number; ok: boolean; id: number } | null = null, brush: WayId | 'radierer' | null = null;
  const seen = new Set<string>(book.data.seen);
  ctx.view.configure({ short });

  const ui: Ui = new Ui(ctx.ui, {
    world: () => world, sound, haptic, seen, build, brush: paintWith, confirm: put, cancel, select, goTo: (x, y) => view.goTo(x, y), follow,
    speed: () => speed, setSpeed(n) { speed = n; if (n === 0) ui.toast('Pause. Bauen geht trotzdem.', 'hammer', 2); },
    move(h) { ghost = { p: h.k, x: h.x, y: h.y, ok: true, id: h.id }; sel = null; ui.placing(h.k, true); check(); },
    remove(h) { select(null); world.remove(h); sound('remove'); haptic('thud'); },
    upgrade(h) { if (world.upgrade(h)) { sound('place'); haptic('bump'); } else sound('nope'); },
    paused(on) { stopped = on; input.release(); }, leave: title, found: () => book.data.found, feast(h) { if (startFest(world, h)) { select(null); view.goTo(h.x + 1, h.y + 1); } },
    snap() { view.draw(0, { sel: null, who: null, ghost: null, brush: false, quiet: true }); return postcard(ctx.canvas, world.scene.name, `Tag ${Math.floor(world.s.t / DAY) + 1}, ${world.pop} Wusel`); },
  });

  /* ------------------------------------------------ villages */
  const menu: Menu = {
    get stars() { return book.data.stars; }, get slots() { return book.data.slots; }, get last() { return book.data.last; },
    saved: (id) => !!file(id).data.state,
    play(id, fresh) { start(id, SCENES.find((s) => s.id === id)!, fresh ? null : file(id).data.state); },
    free(i, pick) { if (pick) { const s = freeScene(pick); book.data.slots[i] = { pick, name: s.name, pop: 6, rank: 0 }; start(`frei${i}`, s, null); } else start(`frei${i}`, freeScene(book.data.slots[i]!.pick), file(`frei${i}`).data.state); },
    drop(i) { book.data.slots[i] = null; if (book.data.last === `frei${i}`) book.data.last = null; book.write(); const f = file(`frei${i}`); f.data.state = null; f.write(); },
  };
  function title() {
    if (mode === 'play') store(); mode = 'title'; clear(); later = null; ui.close(); ui.hush(); ui.hud.remove(); ctx.pausable(false); slot = ''; stopped = false; speed = 1;
    world = new World(demoScene, demo.default as unknown as State); view.open(world); view.y += 1; ui.title(menu); audio.play(SONGS.titel);
  }
  function start(id: string, scene: Scene, state: State | null) {
    clear(); later = null; slot = id; world = new World(scene, state); world.unlock(gifts(book.data.found)); mode = 'play'; stopped = false; speed = 1; view.open(world); ui.show(null); ctx.ui.prepend(ui.hud); ctx.pausable(true); ui.idle(); ui.tick(9, null);
    book.data.last = id; store(); tune(); if (!state || (!world.s.won && world.s.step === 0 && world.s.t < 20)) chapter();
  }
  function store() {
    if (mode !== 'play' || !slot) return; const f = file(slot); f.data.state = world.snapshot(); f.write(); saveIn = 12;
    const i = slot.startsWith('frei') ? Number(slot.slice(4)) : -1, s = book.data.slots[i]; if (s) { s.pop = world.pop; s.rank = Math.min(RANKS.length - 1, world.s.step); } book.data.seen = [...seen]; book.data.short = short; book.write();
  }
  const bits = () => (world.s.won ? 1 : 0) + (world.s.bonus[0] ? 2 : 0) + (world.s.bonus[1] ? 4 : 0);
  function star() { if (world.scene.free) return; const old = book.data.stars[slot] ?? 0, now = bits(); if (now & 1 || old & 1) book.data.stars[slot] = old | now; }
  function chapter() {
    const c = world.chapter, old = world.s.step ? world.scene.allow.concat(world.scene.chapters.slice(0, world.s.step).flatMap((q) => q.open ?? [])) : [], fresh = (c.open ?? (world.s.step ? [] : world.scene.allow)).filter((p) => !old.includes(p) && !seen.has(p));
    ui.talk(c.who ?? 'trudi', c.say, c.goals, fresh.slice(0, 7), () => { if (ui.low_ === 'keys') ui.idle(); if (slot === 'stiefel' && world.s.step === 0) tip('bauen', 'Tipp unten rechts auf Bauen.', 'hammer'); if (slot === 'stiefel' && world.s.step === 1) tip('karte', 'Zieh, um dich umzusehen. Zwei Finger zoomen.', 'hand'); });
  }
  function tip(id: string, text: string, sign: string) { if (book.data.tips.includes(id)) return; book.data.tips.push(id); ui.toast(text, sign, 5); }
  function tune() { audio.play(SONGS[world.s.fest ? 'fest' : world.scene.dark ? 'dunkel' : world.hour > 0.74 && world.hour < 0.95 ? 'nacht' : world.season === 'winter' ? 'winter' : world.season === 'herbst' ? 'herbst' : 'dorf']); }

  /* ------------------------------------------------ building */
  function clear() { sel = null; who = null; ghost = null; brush = null; paint = null; grab = null; pet = null; }
  function cancel() { clear(); ui.idle(); }
  function select(h: House | null) { clear(); sel = h; if (h) { ui.house(h); lift(h.x + bau(h.k).w / 2, h.y + bau(h.k).h / 2); } else ui.idle(); }
  function follow(w: Wusel | null) { clear(); who = w; if (w) { ui.wusel(w); sound('wusel'); } else ui.idle(); }
  /** Moves the picture up a little when a card would cover the place. */
  function lift(x: number, y: number) { const [, sy] = view.toScreen(x, y); if (sy > view.h * 0.5 && view.h > view.w) view.goTo(view.x, view.y + (sy - view.h * 0.38) / TILE); }
  function build(p: Plan) {
    if (isWay(p)) { paintWith(p); return; }
    if (!world.affordable(p)) { sound('nope'); ui.toast(`Dafür brauchst du ${bau(p).knopf} Knöpfe.`, 'knopf'); return; }
    if (bau(p).kind === 'wunder' && world.count(p, false)) { sound('nope'); ui.toast('Davon gibt es nur eins.', 'stern'); return; }
    clear(); ui.hush(); const b = bau(p), [x, y] = spot(p, view.x - b.w / 2, view.y - b.h / 2 - (view.h > view.w ? 1 : 0)); ghost = { p, x, y, ok: false, id: 0 }; ui.placing(p, false); check(); const mx = x + b.w / 2, my = y + b.h / 2; if (!view.sees(mx, my, -3)) view.goTo(mx, my);
    tip('schieben', 'Schieb es zurecht, dann auf den Haken.', 'hand');
  }
  /** Nearest place where a plan fits, so the first tap is often already right. */
  function spot(p: BauId, cx: number, cy: number): [number, number] {
    let best: [number, number] = [Math.round(cx), Math.round(cy)], far = Infinity; const b = bau(p);
    for (let y = 1; y < world.size - b.h; y++) for (let x = 1; x < world.size - b.w; x++) {
      const d = Math.hypot(x - cx, y - cy); if (d > 16 || d >= far + 13 || world.blocked(p, x, y)) continue;
      // Leaves plants alone and prefers a hut in the middle of what it gathers.
      let q = d; for (let j = 0; j < b.h; j++) for (let i = 0; i < b.w; i++) if (world.nodes.has((y + j) * world.size + x + i)) q += 2.5; if (b.node) q -= Math.min(8, world.nodesNear(b.node, x + b.w / 2, y + b.h / 2, b.radius!).length) * 1.6; if (b.kind === 'feld') q -= world.soilOf(x, y) * 7;
      for (let i = 0; i < b.w; i++) if (world.occ[(y + b.h) * world.size + x + i] || world.occ[(y - 1) * world.size + x + i]) q += 3; else if (y + b.h + 1 < world.size && world.occ[(y + b.h + 1) * world.size + x + i]) q += 1.5;
      if (q < far) { far = q; best = [x, y]; }
    }
    return best;
  }
  function check() { if (!ghost) return; const g = ghost, why = world.blocked(g.p, g.x, g.y, g.id) ?? (!g.id && !world.affordable(g.p) ? 'Es fehlen Knöpfe.' : null); g.ok = !why; ui.reason(why); }
  function shift(x: number, y: number) { if (!ghost) return; const b = bau(ghost.p), nx = clamp(Math.round(x - b.w / 2), 0, world.size - b.w), ny = clamp(Math.round(y - b.h / 2), 0, world.size - b.h); if (nx === ghost.x && ny === ghost.y) return; ghost.x = nx; ghost.y = ny; sound('hop'); check(); }
  function put() {
    if (!ghost) return; check(); if (!ghost.ok) { sound('nope'); haptic('tick'); return; }
    const { p, id, x, y } = ghost;
    if (id) { const h = world.house(id); if (h) world.move(h, x, y); sound('place'); haptic('bump'); cancel(); return; }
    world.place(p, x, y); ui.hush(); sound('place'); haptic('bump'); if (Object.keys(bau(p).cost).some((g) => world.stock(g as never) < 1)) tip('material', 'Fehlt noch Material? Die Wusel bringen es, sobald es da ist.', 'zweige');
    if (bau(p).kind === 'schmuck' && world.affordable(p)) { const [a, b] = spot(p, x + 1, y); ghost.x = a; ghost.y = b; check(); } else cancel();
  }
  function paintWith(p: WayId | 'radierer' | null) { if (!p) { cancel(); return; } clear(); ui.hush(); brush = p; ui.brushing(p); }
  let paint: { x: number; y: number } | null = null, grab: { touch: Touch; dx: number; dy: number } | null = null, short_ = 0, pet: { touch: Touch; x: number; y: number; way: number } | null = null;
  function stroke(x: number, y: number) {
    const a = paint ?? { x, y }, n = Math.max(1, Math.ceil(Math.hypot(x - a.x, y - a.y) * 2));
    for (let i = 1; i <= n; i++) {
      const tx = Math.floor(a.x + ((x - a.x) * i) / n), ty = Math.floor(a.y + ((y - a.y) * i) / n); if (!world.inside(tx, ty)) continue;
      if (brush === 'radierer') { if (world.erase(tx, ty)) { sound('stone', -4); haptic('tick'); } }
      else if (brush && !world.blocked(brush, tx, ty)) { if (world.paint(brush, tx, ty)) { sound('stone'); haptic('tick'); } else if (clock - short_ > 2) { short_ = clock; sound('nope'); ui.toast(brush === 'steg' ? 'Es fehlen Bretter.' : brush === 'knopfweg' && world.stock('kiesel') >= 1 ? 'Es fehlen Knöpfe.' : 'Es fehlen Kiesel.', brush === 'steg' ? 'bretter' : 'kiesel'); } }
    }
    paint = { x, y };
  }

  /* ------------------------------------------------ fingers */
  let pinch: { d: number; short: number; wx: number; wy: number } | null = null, pan: { touch: Touch; x: number; y: number; far: boolean; vx: number; vy: number } | null = null, slide = { x: 0, y: 0 };
  /** Whole pixels only, so zooming goes in steps; the picture grows into the new size. */
  function zoom(want: number, x: number, y: number, wx: number, wy: number) {
    want = clamp(want, NEAR, FAR); const old = ctx.view.css, px = x * old, py = y * old; ctx.view.configure({ short: want }); const now = ctx.view.css; short = want;
    if (now !== old) { for (const t of input.touches.values()) { const k = old / now; t.x *= k; t.y *= k; t.startX *= k; t.startY *= k; } ctx.canvas.animate([{ transform: `scale(${old / now})`, transformOrigin: `${px}px ${py}px` }, { transform: 'none', transformOrigin: `${px}px ${py}px` }], { duration: 130, easing: 'ease-out' }); }
    view.x = wx + (view.w / 2 - px / now) / TILE; view.y = wy + (view.h / 2 - py / now) / TILE; view.keepIn();
  }
  const two = () => { const [a, b] = [...input.touches.values()]; return { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2, d: Math.hypot(a.x - b.x, a.y - b.y) * ctx.view.css }; };
  const wheel = (e: WheelEvent) => { if (mode !== 'play' || stopped) return; e.preventDefault(); const r = ctx.canvas.getBoundingClientRect(), x = (e.clientX - r.left) / ctx.view.css, y = (e.clientY - r.top) / ctx.view.css, [wx, wy] = view.toWorld(x, y); view.hold(); zoom(short * Math.exp(clamp(e.deltaY, -60, 60) * 0.0045), x, y, wx, wy); };
  ctx.canvas.addEventListener('wheel', wheel, { passive: false });
  const live = () => mode === 'play' && !stopped;

  function tapped(x: number, y: number) {
    if (ghost) { const b = bau(ghost.p); if (x >= ghost.x && y >= ghost.y - 1 && x < ghost.x + b.w && y < ghost.y + b.h) put(); else { const j = spot(ghost.p, x - b.w / 2, y - b.h / 2); shift(x, y); if (!ghost.ok && Math.hypot(j[0] + b.w / 2 - x, j[1] + b.h / 2 - y) < 1.8) { [ghost.x, ghost.y] = j; check(); } } return; }
    if (brush || ui.low_ === 'foto') return; const big = world.s.guest;
    const s = world.size; let fund = -1, d = 1.15; for (const [t, n] of world.nodes) if (n.k === 'fund') { const q = Math.hypot((t % s) + 0.5 - x, Math.floor(t / s) + 0.5 - y); if (q < d) { d = q; fund = t; } }
    if (fund >= 0) { world.collect(fund); return; }
    if (big && big.phase !== 'geht' && view.onGuest(big, x, y)) { if (sel || who || ui.low_ !== 'keys') cancel(); if (big.k === 'igel') { sound('tap'); ui.hungry(); } else if (!touch(world) && big.phase === 'da' && big.k === 'kater') { sound('schnurr'); view.on({ t: 'guest', g: big, what: 'hand' }); } return; }
    let near: Wusel | null = null; d = 0.75; for (const w of world.s.folk) { if (view.hidden(w)) continue; const q = Math.hypot(w.x - x, w.y - 0.45 - y); if (q < d) { d = q; near = w; } }
    if (near && world.s.wish?.who === near.id) { ui.wish(); return; }
    const at = (a: number, b: number) => (world.inside(a, b) && world.occ[world.at(a, b)] ? world.house(world.occ[world.at(a, b)]) ?? null : null), h = at(x, y) ?? at(x, y + 0.9);
    if (near && (!h || d < 0.4)) { follow(near); return; }
    if (h) { sound(h.k === 'ente' && h.ok ? 'quak' : 'tap'); haptic('tick'); if (h.k === 'post' && world.s.crow.here) ui.trade(); else select(h); return; }
    const n = world.inside(x, y) ? world.nodes.get(world.at(x, y)) : undefined; if (sel || who || ui.low_ !== 'keys') { cancel(); return; }
    if (n) ui.toast(n.k === 'fels' ? 'Kieselhaufen: Hier schaufelt das Sandeimerchen.' : `${NODES[n.k].name}: ${n.n > 0 ? 'bereit zum Sammeln' : world.winter ? 'schläft bis zum Frühling' : 'wächst nach'}`, NODES[n.k].good ?? 'fund', 1.8);
  }

  const offs = [
    input.on('down', (t) => {
      if (!live()) return; view.hold(); slide = { x: 0, y: 0 }; const [x, y] = view.toWorld(t.x, t.y);
      if (input.touches.size === 2) { const q = two(), [wx, wy] = view.toWorld(q.x, q.y); pinch = { d: q.d, short, wx, wy }; pan = null; grab = null; paint = null; pet = null; return; }
      if (input.touches.size > 2) return;
      if (ghost) { const b = bau(ghost.p); if (x > ghost.x - 0.9 && y > ghost.y - 1.6 && x < ghost.x + b.w + 0.9 && y < ghost.y + b.h + 0.9) { grab = { touch: t, dx: ghost.x + b.w / 2 - x, dy: ghost.y + b.h / 2 - y }; return; } }
      if (brush) { paint = null; return; }
      const big = world.s.guest; if (big?.k === 'kater' && big.phase === 'da' && !big.done && ui.low_ !== 'foto' && view.onGuest(big, x, y)) { pet = { touch: t, x: t.x, y: t.y, way: 0 }; return; }
      pan = { touch: t, x: t.x, y: t.y, far: false, vx: 0, vy: 0 };
    }),
    input.on('move', (t) => {
      if (!live()) return;
      if (pinch && input.touches.size >= 2) { const q = two(); zoom((pinch.short * pinch.d) / Math.max(20, q.d), q.x, q.y, pinch.wx, pinch.wy); return; }
      const [x, y] = view.toWorld(t.x, t.y);
      if (grab?.touch === t) { shift(x + grab.dx, y + grab.dy); return; }
      if (pet?.touch === t) { pet.way += Math.hypot(t.x - pet.x, t.y - pet.y) * ctx.view.css; pet.x = t.x; pet.y = t.y; if (pet.way > 95) { pet.way = 0; touch(world); } return; }
      if (brush && !pinch) { if (paint || Math.hypot(t.x - t.startX, t.y - t.startY) * ctx.view.css > 5) { if (!paint) { const [sx, sy] = view.toWorld(t.startX, t.startY); paint = { x: sx, y: sy }; } stroke(x, y); } return; }
      if (pan?.touch === t) { if (!pan.far && Math.hypot(t.x - t.startX, t.y - t.startY) * ctx.view.css < 8) return; pan.far = true; const dx = t.x - pan.x, dy = t.y - pan.y; pan.x = t.x; pan.y = t.y; view.x -= dx / TILE; view.y -= dy / TILE; view.keepIn(); pan.vx = pan.vx * 0.6 - dx * 0.4; pan.vy = pan.vy * 0.6 - dy * 0.4; }
    }),
    input.on('up', (t) => { if (input.touches.size < 2 && pinch) { pinch = null; pan = null; grab = null; } if (grab?.touch === t) grab = null; if (pet?.touch === t) pet = null; if (pan?.touch === t) { if (pan.far) slide = { x: pan.vx * 60, y: pan.vy * 60 }; pan = null; } if (!input.touches.size) paint = null; }),
    input.on('tap', (t) => { if (!live() || pinch) return; const [x, y] = view.toWorld(t.x, t.y); if (brush) { paint = null; stroke(x, y); paint = null; } else tapped(x, y); }),
    input.on('key', (k) => {
      if (mode !== 'play') return; if (stopped) { if (k === 'Backspace') ui.close(); return; }
      if (k === 'Space') { speed = speed ? 0 : 1; ui.tick(9, sel); } if (k === 'Enter') put(); if (k === 'Backspace') cancel(); if (k === 'KeyB') ui.drawer(); if (k === 'KeyN') ui.book('dorf');
      if (k === 'Equal' || k === 'Minus' || k === 'NumpadAdd' || k === 'NumpadSubtract') zoom(short * (k.includes('Mi') || k.includes('Sub') ? 1.3 : 0.77), view.w / 2, view.h / 2, view.x, view.y);
    }),
    ctx.view.onResize((v) => { view.w = v.width; view.h = v.height; }),
    ctx.pauseAction('Zum Titelbild', title),
  ];

  /* ------------------------------------------------ what happens */
  function hear(e: Ev) {
    const seenAt = (h: House) => view.sees(h.x + 1, h.y + 1, 1);
    switch (e.t) {
      case 'built': if (bau(e.b.k).kind === 'wunder') { sound('wonder'); haptic('cheer'); view.goTo(e.b.x + 1.5, e.b.y); ui.toast(`${bau(e.b.k).name} ist fertig!`, 'stern', 5); } else { sound('built'); haptic('bump'); } if (sel === e.b) ui.house(e.b); break;
      case 'up': sound('up'); haptic('cheer'); ui.toast(`Ein neues ${world.name(e.b)}!`.replace('neues Kuckucksuhr', 'neue Kuckucksuhr'), `haus-${e.b.tier}`); break;
      case 'stage': sound('built'); break;
      case 'hammer': if (view.sees(e.x, e.y)) sound('hammer'); break;
      case 'made': if (e.b.k === 'toaster' && seenAt(e.b)) sound('pling'); break;
      case 'born': sound('born'); break;
      case 'left': sound('traurig'); ui.toast(`${e.w.name} ist weggezogen. Es fehlte an zu vielem.`, 'herz', 4); break;
      case 'fund': sound('knopf'); haptic('bump'); if (!e.by) find(); break;
      case 'guest': {
        const { g } = e, name = GUESTS[g.k].name;
        if (e.what === 'kommt') { sound(g.k === 'kater' ? 'stapf' : 'plopp'); ui.toast({ kater: 'Der Boden wackelt … Kater Krümel kommt!', igel: 'Im Gras schnauft es. Igel Ignaz kommt!', schnecke: 'Schnecke Selma kriecht vorbei. Aufsitzen!' }[g.k], g.k, 4); if (g.k === 'schnecke') tip('schnecke', 'Stups Selma an, dann purzeln Knöpfe.', 'hand'); }
        if (e.what === 'da' && g.k === 'kater') { ui.hush(); sound('miau'); tip('kater', 'Streich Krümel mit dem Finger übers Fell.', 'hand'); }
        if (e.what === 'hand') { sound(g.k === 'kater' ? 'schnurr' : 'plopp'); haptic('tick'); }
        if (e.what === 'froh') { sound(g.k === 'igel' ? 'schmatz' : 'erfuellt'); haptic('cheer'); ui.toast({ kater: 'Krümel schnurrt! Da liegt etwas im Gras.', igel: 'Ignaz ist satt und pflanzt Beeren!', schnecke: `${name} kichert. Da liegt was im Gras!` }[g.k], g.k, 5); }
        break;
      }
      case 'fest': if (e.on) { sound('ziel'); haptic('cheer'); ui.hush(); ui.toast('Das Fest beginnt!', 'fest', 2.5); } else { sound('erfuellt'); ui.toast('Was für ein Fest! Alle sind jetzt eine Weile glücklicher.', 'herz', 5); store(); } tune(); break;
      case 'season': sound('saison'); tune(); ui.toast({ fruehling: 'Der Frühling ist da!', sommer: 'Der Sommer ist da!', herbst: 'Es wird Herbst. Zeit für Vorräte!', winter: 'Es schneit! Häuser brauchen jetzt Zweige zum Heizen.' }[e.s], { fruehling: 'bluete', sommer: 'sonne', herbst: 'blatt', winter: 'schnee' }[e.s], 4.5); break;
      case 'crow': if (e.here) { sound('krah'); ui.toast('Kora ist gelandet. Sie will handeln.', 'kraehe'); } break;
      case 'wish': if (e.done) { sound('erfuellt'); haptic('cheer'); ui.toast(`${e.wish.name} strahlt! +${e.wish.pay} Knöpfe`, 'knopf'); } else { sound('wunsch'); tip('wunsch', `${e.wish.name} hat einen Wunsch. Tipp auf die Sprechblase.`, 'wunsch'); } break;
      case 'chapter': sound('ziel'); haptic('cheer'); star(); later = () => { chapter(); store(); }; break;
      case 'bonus': sound('stern'); haptic('cheer'); star(); ui.toast(`Stern: ${e.g.text}`, 'stern', 4); break;
      case 'won': { sound('sieg'); haptic('cheer'); star(); const i = SCENES.findIndex((s) => s.id === slot), n = SCENES[i + 1]; later = () => { store(); ui.won(world, bits(), n && i >= 0 && isOpen(i + 1, book.data.stars) ? () => menu.play(n.id, !menu.saved(n.id)) : null); }; break; }
    }
  }
  /** Something for the collection. Full pages open a plan for every village. */
  function find() {
    const l = book.data.found, f = turnUp(l, Math.random); if (l.includes(f.id)) return; const had = gifts(l).length; l.push(f.id); ui.toast(`Neu im Fundbuch: ${f.name}`, 'buch', 3.5);
    const now = gifts(l); if (now.length > had) { const p = PAGES.find((q) => now.includes(q.gift) && q.list.some((x) => x.id === f.id))!; world.unlock(now); later ??= () => { sound('stern'); haptic('cheer'); ui.toast(`Seite voll! ${bau(p.gift).name} gibt es jetzt unter Schmuck.`, `bau-${p.gift}`, 5); }; delay = 1.6; } store();
  }
  /** Talks wait a moment, so the last hammer blow can still be seen. */
  let later: (() => void) | null = null, delay = 0;
  function drain() { const l = world.events; world.events = []; for (const e of l) { view.on(e); if (mode === 'play') { const had = later; hear(e); if (later !== had) delay = 1.1; } } }
  function ambience(dt: number) {
    const often = (n: number) => Math.random() < dt * n, night = world.hour > 0.74, big = world.s.guest;
    if (big && speed) { if (big.k === 'kater' && big.phase !== 'da' && view.sees(big.x, big.y, 6) && Math.floor(clock / 0.43) !== Math.floor((clock - dt) / 0.43)) sound('stapf'); if (big.k === 'igel' && big.busy > 0 && often(6)) sound('schmatz'); if (big.k === 'kater' && big.phase === 'da' && big.done && view.sees(big.x, big.y) && often(0.7)) sound('schnurr'); }
    if (world.scene.dark) { if (often(0.6)) sound('grille'); return; }
    if (world.s.weather === 'regen' && !world.winter) { if (often(14)) sound('regen'); } else if (!world.winter) { if (!night && often(0.22)) sound('vogel'); if (night && often(0.8)) sound('grille'); } if (world.s.weather === 'wind' && often(0.3)) sound('wind');
  }

  view.boom = () => { if (mode === 'play') sound('rakete'); };
  title();
  const game: Game & { debug?: unknown } = {
    update(dt) {
      clock += dt;
      if (mode === 'title') { const a = clock * 0.06; view.x = world.boot.x + 1.5 + Math.cos(a) * 7; view.y = world.boot.y + 2 + Math.sin(a * 1.7) * 4; world.step(dt); drain(); return; }
      if (stopped) return;
      const ax = input.axis(); if (ax.x || ax.y) { view.hold(); view.x += (ax.x * dt * view.w * 0.9) / TILE; view.y += (ax.y * dt * view.w * 0.9) / TILE; view.keepIn(); }
      if (Math.abs(slide.x) + Math.abs(slide.y) > 4) { view.x += (slide.x * dt) / TILE; view.y += (slide.y * dt) / TILE; const k = Math.exp(-6 * dt); slide.x *= k; slide.y *= k; view.keepIn(); }
      if (grab) { const t = grab.touch, m = 34 / ctx.view.css, dx = t.x < m ? -1 : t.x > view.w - m ? 1 : 0, dy = t.y < m * 2 ? -1 : t.y > view.h - m * 4 ? 1 : 0; if (dx || dy) { view.x += dx * dt * 7; view.y += dy * dt * 7; view.keepIn(); const [x, y] = view.toWorld(t.x, t.y); shift(x + grab.dx, y + grab.dy); } }
      world.step(dt * speed); drain(); if (ghost && Math.floor(clock * 4) !== Math.floor((clock - dt) * 4)) check();
      if (sel && !world.house(sel.id)) select(null); if (who && !world.s.folk.includes(who)) follow(null);
      ui.tick(dt, sel); ambience(dt); if (Math.floor(clock) !== Math.floor(clock - dt)) tune();
      if (later && (delay -= dt) <= 0) { const f = later; later = null; if (ghost || brush || ui.low_ === 'drawer' || ui.low_ === 'foto') cancel(); f(); }
      if ((saveIn -= dt) < 0) store();
    },
    render(_alpha, dt) { if (who && !stopped) { view.x += (who.x - view.x) * Math.min(1, dt * 3); view.y += (who.y + (view.h > view.w ? 3 : 0) - view.y) * Math.min(1, dt * 3); } view.draw(Math.min(dt, 0.05), { sel, who, ghost, brush: !!brush, quiet: mode === 'title' || ui.low_ === 'foto' }); },
    pause: store,
    destroy() { store(); offs.forEach((f) => f()); ctx.canvas.removeEventListener('wheel', wheel); view.r.destroy(); },
  };
  if (ctx.debug) Object.assign(game, { debug: { get world() { return world; }, get mode() { return mode; }, get ghost() { return ghost; }, get speed() { return speed; }, view, ui, menu, build, put, select, follow, cancel, title, store, zoom } });
  return game;
};
export default create;
