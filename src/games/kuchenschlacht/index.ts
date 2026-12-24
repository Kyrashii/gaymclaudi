import { Atlas, Renderer, pixelFont, type AtlasJson, type CreateGame, type Game } from '@kit';
import atlasJson from './art/atlas.json';
import colorUrl from './art/atlas.png?url';
import normalUrl from './art/atlas.n.png?url';
import { FRESH, Progress } from './progress';
import type { Dish } from './sim/daily';
import { Bot } from './sim/bot';
import { COLS, GUESTS, PUDDINGS, ROWS, SPELLS, SPELL_ORDER, TILE, TOWER_ORDER, TWISTS, type GuestId, type SpellId, type TowerId } from './sim/data';
import { MAPS, mapIndex } from './sim/maps';
import { World, type Setup, type SimEvent, type Snapshot } from './sim/world';
import { SONGS, play } from './sound';
import { MODES, Ui } from './ui/ui';
import { View, type Look } from './view/view';

/** While a sheet is open time crawls, so nobody has to read in a hurry. */
const CRAWL = 0.2;
const SHORT = 212;

const create: CreateGame = async (ctx) => {
  const { audio, haptic, input } = ctx;
  const [atlas, font] = await Promise.all([Atlas.load(atlasJson as AtlasJson, colorUrl, normalUrl), pixelFont('Jersey', 13)]);
  const view = new View(new Renderer(ctx.canvas, atlas, font));
  const progress = new Progress(ctx.save('fortschritt', FRESH)), { data } = progress;
  const run = ctx.save<{ game: Snapshot | null }>('partie', { game: null });

  let mode: 'title' | 'play' | 'card' | 'over' = 'title', world!: World, bot = new Bot(), wait = 0, after: (() => void) | null = null, saveIn = 0, aiming = false, dragged = false, debt = 0, danger = 0;
  const look: Look = { pick: null, ghost: null, next: null, aiming: false, inset: { top: 0, right: 0, bottom: 0, left: 0 }, hint: null, hud: false, drag: false, bad: false };

  const ui: Ui = new Ui(ctx.ui, {
    sound: (k) => play(audio, k),
    look: demo,
    start: (map, m) => begin({ map, mode: m, recipes: { ...data.recipes }, kitchen: progress.kitchen }),
    daily: (d) => begin(served(d)), cake: (id) => { data.cake = view.cake = id; progress.write(); },
    resume: () => { const g = run.data.game; if (g) begin(g.setup, g); },
    build: (k) => build(k), ghost: (k) => { look.ghost = k; }, drag,
    upgrade: (path) => { const t = picked(); if (!t) return; if (world.upgrade(t, path)) { haptic(t.level >= 4 ? 'cheer' : 'bump'); select(t.c, t.r); } else nope(); },
    sell: () => { const t = picked(); if (t) { world.sell(t); shut(); } },
    aim: (a) => { const t = picked(); if (t) { t.aim = a; ui.tower(world, t); } },
    spell, wave: () => { if (!world.callWave()) nope(); },
    speed: () => { data.speed = (data.speed % 3) + 1; progress.write(); ui.tick(world, data.speed, aiming); },
    shut, layout,
  }, haptic);
  view.cake = data.cake;
  const served = (d: Dish): Setup => ({ map: d.map, mode: 'tag', recipes: { ...data.recipes }, kitchen: d.kitchen, twists: d.twists, day: d.day, seed: d.seed });
  /** The same order once more, with whatever the player has learned since. */
  const again = (s: Setup): Setup => ({ ...s, recipes: { ...data.recipes }, ...(s.mode === 'tag' ? {} : { kitchen: progress.kitchen, seed: undefined }) });
  ctx.pauseAction('Neu anfangen', () => { if (mode === 'play') begin(again(world.setup)); });
  ctx.pauseAction('Zur Übersicht', () => { if (mode === 'play') { store(); title(); } });

  /* ------------------------------------------------ screen */
  /** Picks the pixel size: on small phones the map fills the width, elsewhere all of it fits. */
  function layout() {
    const stage = ctx.canvas.parentElement!, w = stage.clientWidth, h = stage.clientHeight, dpr = devicePixelRatio || 1, wide = w > h * 1.12;
    if (!w || !h || !world) return;
    ui.setWide(wide);
    const battle = mode !== 'title', L = ROWS * TILE, S = COLS * TILE, pad = getComputedStyle(stage), notch = parseFloat(pad.paddingLeft) + parseFloat(pad.paddingRight);
    const scale = wide ? Math.min((w - notch - (battle ? 214 : 380)) / L, h / (S - 4)) : Math.min(w / SHORT, Math.max((h - 190) / (L - 26), 1.5));
    const px = Math.max(1, Math.floor(scale * dpr)), short = (Math.min(w, h) * dpr) / px - 0.01;
    if (Math.abs(ctx.view.css * dpr - px) > 0.01) { ctx.view.configure({ short }); if (Math.abs(ctx.view.css * dpr - px) < 0.01) return; }
    ctx.ui.style.setProperty('--side', `${Math.round(Math.max(210, Math.min(340, w - notch - (L * px) / dpr)))}px`);
    view.turn(world, wide);
    const c = ui.covered(), k = 1 / ctx.view.css;
    Object.assign(look.inset, { top: c.top * k, right: c.right * k, bottom: c.bottom * k, left: c.left * k });
  }
  const offView = ctx.view.onResize(() => layout());

  function setWorld(w: World) { world = w; bot = new Bot(); view.reset(w); debt = 0; layout(); }
  /** The title screen shows a game that plays itself. */
  function demo(map: string) {
    if (mode !== 'title') return;
    const w = new World({ map, mode: 'normal', recipes: {}, kitchen: [...TOWER_ORDER] }); w.coins += 420;
    for (let i = 0; i < 24; i++) { bot = new Bot(); bot.act(w, 1); }
    w.events = []; setWorld(w); w.callWave();
  }
  function title() {
    mode = 'title'; after = null; aiming = false; look.hud = false; look.pick = look.hint = null; look.ghost = look.next = null;
    ctx.pausable(false);
    progress.award();
    const g = run.data.game; demo(progress.open(data.map) ? data.map : 'w1');
    ui.title(progress, g && { map: g.setup.map, mode: g.setup.mode, wave: (g.state.wave as number) ?? 0 });
    audio.play(SONGS.menu); layout();
  }

  /* ------------------------------------------------ a map */
  function begin(setup: Setup, from?: Snapshot) {
    mode = 'play'; after = null; aiming = false; saveIn = 8; danger = 0;
    look.hud = true; look.pick = look.hint = null; look.ghost = look.next = null;
    input.release(); ui.close(); setWorld(new World(setup, from));
    if (!from) { run.data.game = null; run.write(); }
    const { map } = world;
    ui.hud(world, data.speed); layout(); ctx.pausable(true);
    audio.layer('drums', 0); audio.layer('hot', 0); audio.play(SONGS[map.world]);
    if (!from && setup.mode === 'normal' && progress.unseen) { mode = 'card'; ctx.pausable(false); present(); play(audio, 'won'); } else greet();
  }
  /** A card for each new thing in the kitchen. */
  function present() {
    const thing = progress.unseen;
    if (!thing) { mode = 'play'; ui.close(); ctx.pausable(true); greet(); return; }
    ui.gift(thing, () => { data.known.push(thing); progress.write(); present(); });
  }
  function greet() { const { map, setup } = world; ui.toast([setup.mode === 'normal' ? map.name : setup.twists ? setup.twists.map((t) => TWISTS[t].name).join(' und ') : `${map.name}: ${MODES[setup.mode].name}`], 1.8);
    if (map.id === 'b1' && setup.mode === 'normal' && !progress.won('b1') && world.wave === 0) ui.toast(['Tippe auf den Hebel, dann läuft das Fließband rückwärts.'], 4); if (map.id === 'w1' && !progress.won('w1') && world.wave === 0) data.tour = 0; tour(); }
  function store() { if ((mode === 'play' || mode === 'card') && world.phase === 'play') { run.data.game = world.snapshot(); run.write(); progress.write(); } }
  function finish() {
    mode = 'over'; after = null; shut(); ctx.pausable(false); input.release(); look.hud = false; look.hint = null;
    run.data.game = null; run.write();
    const { setup } = world, r = progress.finish(world);
    const n = world.phase === 'won' && setup.mode === 'normal' ? MAPS[mapIndex(setup.map) + 1]?.id : null;
    ui.over(world, r, { next: n ? () => { data.map = n; progress.write(); begin({ map: n, mode: 'normal', recipes: { ...data.recipes }, kitchen: progress.kitchen }); } : null, again: () => begin(again(setup)), home: title });
    audio.play(SONGS.menu); layout();
  }

  const picked = () => (look.pick ? world.towerAt(look.pick.c, look.pick.r) : null);
  function nope() { play(audio, 'nope'); }
  function shut() { look.pick = null; look.ghost = null; look.next = null; look.drag = look.bad = false; ui.shut(); }
  function select(c: number, r: number) {
    ui.shut(); look.pick = { c, r }; look.ghost = null; look.next = null;
    const t = world.towerAt(c, r);
    if (t) { const u = world.upgrades(t); if (u.length === 1) look.next = world.figures(t.kind, t.level + 1, u[0].path, c, r).range; ui.tower(world, t); } else ui.build(world, c, r);
  }
  function build(kind: TowerId) { const p = look.pick; if (!p) return; if (world.build(kind, p.c, p.r)) { haptic('bump'); shut(); } else nope(); }
  /** A thing from the shelf hangs a little above the finger, so the thumb does not cover its place. */
  function drag(kind: TowerId, x: number, y: number, end: 'no' | 'drop' | 'cancel') {
    if (mode !== 'play') return;
    const box = ctx.canvas.getBoundingClientRect(), k = ctx.view.css, p = view.tileAt((x - box.left) / k, (y - box.top - 42) / k);
    let at = { c: p.c, r: p.r }, best = 20;
    if (!world.canStand(p.c, p.r, kind)) for (const [a, b] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) { const c = p.c + a, r = p.r + b, d = Math.hypot(p.x - (c + 0.5) * TILE, p.y - (r + 0.5) * TILE); if (d < best && world.canStand(c, r, kind)) { best = d; at = { c, r }; } }
    const ok = world.canStand(at.c, at.r, kind) && world.coins >= world.buildPrice(kind);
    if (end === 'no') { look.drag = true; look.bad = !ok; look.ghost = kind; look.pick = at; look.next = null; return; }
    if (end === 'drop' && ok && world.build(kind, at.c, at.r)) haptic('bump'); else nope();
    shut();
  }
  function spell(id: SpellId) {
    if (mode !== 'play' || world.spells[id] > 0) { nope(); return; }
    if (id === 'pfannkuchen') { shut(); aiming = !aiming; play(audio, 'tap'); } else if (world.cast(id)) haptic('bump');
  }

  /* ------------------------------------------------ fingers */
  input.on('down', () => { dragged = false; });
  input.on('move', (t) => {
    if (mode !== 'play') return;
    const dx = t.x - t.startX, dy = t.y - t.startY;
    if (!dragged && Math.hypot(dx, dy) * ctx.view.css < 12) return;
    // The map follows the finger, one step behind the threshold.
    if (dragged) { view.pan.x -= t.x - last.x; view.pan.y -= t.y - last.y; } dragged = true; last = { x: t.x, y: t.y };
  });
  let last = { x: 0, y: 0 };
  input.on('tap', (t) => {
    if (mode !== 'play' || dragged) return;
    const p = view.tileAt(t.x, t.y);
    if (aiming) { if (world.cast('pfannkuchen', p.x, p.y)) aiming = false; return; }
    const at = near(p);
    if (!at || (look.pick?.c === at.c && look.pick.r === at.r)) { if (look.pick || ui.sheetOpen) play(audio, 'back'); shut(); return; }
    if (at.lever) { shut(); if (world.pullLever()) haptic('bump'); else nope(); return; }
    if (at.rock) { shut(); world.clearRock(at.c, at.r); haptic('bump'); return; }
    play(audio, 'tap'); haptic('tick'); select(at.c, at.r);
  });
  /** What a thumb most likely meant: this tile, the tall thing standing below it, or a free one right beside. */
  function near(p: { c: number; r: number; x: number; y: number }) {
    const kind = (c: number, r: number) => { const s = world.board.at(c, r); return world.towerAt(c, r) || world.canStand(c, r) || s === 'stein' || s === 'hebel' ? { c, r, rock: s === 'stein', lever: s === 'hebel' } : null; };
    const here = kind(p.c, p.r); if (here) return here;
    const [dc, dr] = view.flip ? [1, 0] : [0, 1];
    if (world.towerAt(p.c + dc, p.r + dr)) return { c: p.c + dc, r: p.r + dr, rock: false, lever: false };
    // On the road itself a pudding can stand, so there only the very edge counts as the lawn beside it.
    const road = world.allowed('pudding') && world.puddings < PUDDINGS && world.canStand(p.c, p.r, 'pudding');
    let best: ReturnType<typeof kind> = road ? { c: p.c, r: p.r, rock: false, lever: false } : null, d = road ? 4 : 9;
    for (const [c, r] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) { const k = kind(p.c + c, p.r + r), e = c ? (c < 0 ? p.x - p.c * TILE : (p.c + 1) * TILE - p.x) : r < 0 ? p.y - p.r * TILE : (p.r + 1) * TILE - p.y; if (k && e < d) { d = e; best = k; } }
    return best;
  }
  input.on('key', (k) => {
    if (mode !== 'play') return;
    if (k === 'Space') { if (!world.callWave()) nope(); } else if (k === 'KeyF') { data.speed = (data.speed % 3) + 1; progress.write(); } else if (k === 'Backspace') shut();
    else if (/^Digit\d$/.test(k)) ui.press((Number(k[5]) + 9) % 10); else if (k === 'KeyR') world.pullLever(); else { const i = ['KeyQ', 'KeyW', 'KeyE'].indexOf(k); if (i >= 0) spell(SPELL_ORDER[i]); }
  });

  /* ------------------------------------------------ first steps */
  function tour() {
    look.hint = null;
    if (aiming) { ui.tip(SPELLS.pfannkuchen.text); return; }
    if (mode !== 'play' || world.map.id !== 'w1' || world.setup.mode !== 'normal' || data.tour > 5) { ui.tip(null); return; }
    const done = () => { data.tour++; progress.write(); };
    switch (data.tour) {
      case 0: if (world.towers.length) { done(); break; } if (!look.pick) look.hint = { c: 3, r: 4 }; ui.tip(look.pick ? (look.ghost ? 'Der Kreis zeigt, wie weit er wirft. Bau ihn auf!' : 'Tippe auf den Toaster') : 'Tippe auf ein Stück Wiese neben dem Weg'); return;
      case 1: if (world.wave > 0) { done(); break; } if (world.coins >= 60 && world.towers.length < 2 && !look.pick) { ui.tip('Für einen zweiten reicht es noch. Dann ruf die Gäste!', 'go'); return; } ui.tip(look.pick ? null : 'Alles bereit? Dann ruf die Gäste!', look.pick ? null : 'go'); return;
      case 2: if (world.wave > 1) { done(); break; } ui.tip(world.guests.some((g) => g.carry) ? 'Diebe tragen Stücke zurück. Mach sie satt, dann ist das Stück gerettet!' : null); return;
      case 3: if (world.towers.some((t) => t.level > 1)) { done(); break; } { const t = world.towers.find((o) => world.upgrades(o)[0]?.cost <= world.coins); if (t && !look.pick) { look.hint = { c: t.c, r: t.r }; ui.tip('Tippe auf den Toaster, um ihn auszubauen'); } else ui.tip(null); } return;
      case 4: if (world.spells.pfannkuchen > 0) { done(); break; } ui.tip(world.guests.length > 3 && !look.pick ? 'Viele auf einmal? Probier den Riesenpfannkuchen!' : null, 'pfannkuchen'); return;
      case 5: if (world.phase !== 'play') done(); ui.tip(null); return;
    }
  }

  /* ------------------------------------------------ what happened */
  function hear(e: SimEvent) {
    switch (e.t) {
      case 'serve': { const { kind, path } = e.tower; if (kind === 'toaster') play(audio, path === 1 ? 'waffel' : 'toaster'); else if (kind === 'muffin' || kind === 'nuss' || kind === 'tee' || kind === 'popcorn') play(audio, kind); else if (kind === 'eis' && path !== 0) play(audio, 'eis'); break; }
      case 'hit': if (e.combo) { progress.count('combos'); play(audio, 'combo'); } break;
      case 'boing': play(audio, 'boing'); break;
      case 'gone': play(audio, 'gone'); progress.count('pudding'); break;
      case 'set': play(audio, 'set'); break;
      case 'show': play(audio, 'show'); progress.count('films'); break;
      case 'lever': play(audio, 'lever'); progress.count('levers'); break;
      case 'rally': play(audio, 'rally'); break;
      case 'fade': play(audio, 'fade'); break;
      case 'blocked': play(audio, 'clang'); break;
      case 'splash': if (e.kind === 'pfannkuchen') { play(audio, 'land'); haptic('thud'); data.counts.pancake = Math.max(data.counts.pancake ?? 0, e.n ?? 0); } else play(audio, 'splash', e.kind === 'kirsche' ? 5 : 0); break;
      case 'puff': play(audio, e.sneeze ? 'sneeze' : 'pfeffer'); break;
      case 'storm': play(audio, 'storm'); break;
      case 'freeze': play(audio, 'freeze'); break;
      case 'wrap': play(audio, 'wrap'); break;
      case 'full': if (GUESTS[e.guest.kind].boss) { progress.count('bosses'); play(audio, 'bigFull'); haptic('cheer'); ui.toast([`${GUESTS[e.guest.kind].name} ist pappsatt!`], 2.6); audio.play(SONGS[world.map.world]); } else { play(audio, 'full'); play(audio, 'coin'); } break;
      case 'steal': play(audio, 'steal'); haptic('bump'); danger = 6; break;
      case 'lost': play(audio, 'lost'); haptic('thud'); break;
      case 'back': play(audio, 'returned'); break;
      case 'built': play(audio, 'build'); break;
      case 'upgraded': if (e.tower.level === 5) progress.count('masters'); play(audio, e.tower.level === 5 ? 'master' : 'upgrade'); break;
      case 'sold': play(audio, 'sell'); break;
      case 'cleared': play(audio, 'dig'); play(audio, 'sell'); break;
      case 'income': play(audio, 'coin', 4); break;
      case 'wave':
        play(audio, 'wave'); if (e.early > 0) progress.count('early');
        for (const g of new Set(world.plan(e.n - 1).flatMap((x): GuestId[] => (x.kind === 'ente' ? ['ente', 'kueken'] : [x.kind])))) if (!data.met.includes(g)) { data.met.push(g); if (!GUESTS[g].boss && g !== 'kueken') ui.meet(g); progress.write(); }
        if (e.boss) { play(audio, 'boss'); haptic('thud'); audio.play(SONGS.boss); audio.layer('drums', 1); audio.layer('hot', 1); ui.meet(e.boss); }
        store(); break;
      case 'spell': if (e.id !== 'pfannkuchen') play(audio, e.id === 'kaffee' ? 'coffee' : 'dome'); else play(audio, 'fall'); break;
      case 'unplug': play(audio, 'unplug'); break;
      case 'dig': play(audio, 'dig'); break;
      case 'roar': play(audio, 'roar'); haptic('thud'); break;
      case 'smoke': play(audio, 'smoke'); break;
      case 'guard': play(audio, 'clang', -5); break;
      case 'won': play(audio, 'won'); haptic('cheer'); audio.play(null); shut(); ui.tip(null); ctx.pausable(false); wait = 2; after = finish; break;
      case 'over': play(audio, 'over'); haptic('thud'); audio.play(null); shut(); ui.tip(null); ctx.pausable(false); wait = 1.6; after = finish; break;
    }
    if (e.t === 'full' && e.guest.kind === 'raupe' && !data.met.includes('falter')) { data.met.push('falter'); ui.meet('falter'); }
  }
  function drain(loud: boolean) { const list = world.events; world.events = []; for (const e of list) { view.on(e, world); if (loud) hear(e); } }

  title();

  const game: Game & { debug?: unknown } = {
    update(dt) {
      if (mode === 'title') { if (view.freeze > 0) { view.freeze -= dt; return; } bot.act(world, dt); world.step(dt); drain(false); if (world.phase !== 'play') demo(world.map.id); return; }
      if (after) { drain(true); if ((wait -= dt) <= 0) { const f = after; after = null; f(); } return; }
      if (mode !== 'play') return;
      if (view.freeze > 0) { view.freeze -= dt; return; }
      debt += ui.sheetOpen ? CRAWL : data.speed;
      while (debt >= 1 && world.phase === 'play') { debt--; world.step(dt); drain(true); }
      look.aiming = aiming;
      ui.tick(world, data.speed, aiming); tour();
      danger = Math.max(0, danger - dt);
      const boss = world.guests.some((g) => GUESTS[g.kind].boss);
      audio.layer('drums', world.guests.length || boss ? 1 : 0); audio.layer('hot', boss || danger > 0 || world.guests.length > 14 ? 1 : 0);
      if ((saveIn -= dt) < 0) { saveIn = 8; store(); }
    },
    render(alpha, dt) { view.draw(world, after || mode === 'over' || mode === 'card' ? 1 : ui.sheetOpen ? Math.min(1, debt + alpha * CRAWL) : alpha, Math.min(dt, 0.05), look); },
    pause: store,
    destroy() { offView(); view.r.destroy(); },
  };
  if (ctx.debug) Object.assign(game, { debug: { get world() { return world; }, get mode() { return mode; }, begin, title, progress, view, ui, look, finish, select, demo } });
  return game;
};

export default create;
