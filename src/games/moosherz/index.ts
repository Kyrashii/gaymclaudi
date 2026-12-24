import { Atlas, FloatingStick, Renderer, pixelFont, type AtlasJson, type CreateGame, type Game } from '@kit';
import { clamp } from '@kit/math';
import atlasJson from './art/atlas.json';
import colorUrl from './art/atlas.png?url';
import normalUrl from './art/atlas.n.png?url';
import { makeArea } from './data/maps';
import { AFTER, DORNLING_END, ENDING, INTRO, WAKE, news, talk, type Scene } from './data/talk';
import { regionAt } from './data/valley';
import { T, type Gift, type ItemId } from './sim/area';
import { FRESH, flag, goal, type State } from './sim/state';
import { World, type SimEvent } from './sim/world';
import { SONGS, play, type Tune } from './sound';
import { PATCH, drawDungeon, drawValley, type Mark } from './ui/map';
import { Ui } from './ui/ui';
import { HEALS, View } from './view/view';

const LINDE = { x: 52.5 * T, y: 49 * T };
const FIRST = new Set<Gift>(['nadel', 'ahorn', 'nuss', 'ranke', 'glut', 'big', 'herzblatt', 'herz', 'honig', 'kreisel', 'hut']);

const create: CreateGame = async (ctx) => {
  const { audio, haptic, input } = ctx;
  const [atlas, font] = await Promise.all([Atlas.load(atlasJson as AtlasJson, colorUrl, normalUrl), pixelFont('Jersey', 13)]);
  const view = new View(new Renderer(ctx.canvas, atlas, font));
  const save = ctx.save<State>('spielstand', FRESH), prefs = ctx.save('knoepfe', { left: false });
  const stick = new FloatingStick(input, ctx.view);
  const big = makeArea('welt');

  let world = new World(save.data, makeArea);
  /** 'play' runs the rules, everything else holds them. */
  let mode: 'title' | 'play' | 'talk' | 'menu' | 'fade' = 'title', clock = 0, held = false, region = '', saveIn = 5, hints = 0;
  let curtain: { t: number; close: boolean; run: (() => void) | null } | null = null, wait: { t: number; run: () => void } | null = null;
  /** The picture shows this place instead of Mirle. */
  let stage: { x: number; y: number } | null = null, blink = 0;

  /** A press that came a moment too early, during a swing or a hop. It counts as soon as Mirle is free. */
  let early: { run: () => void; t: number } | null = null;
  const swing = () => { if (world.hero.act === 'free' || world.hero.act === 'hold') world.attack(); else early = { run: () => world.attack(), t: 0.25 }; };

  const ui = new Ui(ctx.ui, {
    sound: (k) => play(audio, k),
    attack: () => { if (mode !== 'play') return; held = true; swing(); },
    release: () => { held = false; if (mode === 'play') world.release(); },
    item: (id: ItemId) => { if (mode !== 'play' || !save.data.items[id] || world.item(id)) return; if (world.rest[id] > 0.3) play(audio, 'nope'); else early = { run: () => void world.item(id), t: 0.35 }; },
    bag: () => { if (mode === 'play') bag(); },
  }, haptic);
  ui.swap(prefs.data.left);

  input.on('key', (k) => { if (ui.key(k)) return; if (mode !== 'play') return; if (k === 'Space' || k === 'KeyJ') swing(); else if (k === 'KeyM' || k === 'Tab') bag(); });
  input.on('tap', (t) => { if (mode === 'play' && (!t.owner || t.owner === stick)) swing(); });
  ctx.pauseAction('Zum Titelbild', () => { if (mode !== 'title') { store(); title(); } });

  ctx.pauseAction('Zurück zum Eingang', () => { if (mode !== 'play') return; const id = world.area.id; change(() => { if (id === 'welt' || id === 'innen') enter('welt', { link: 'innen:o' }); else enter(id, { link: id }); store(); }); });

  /* ------------------------------------------------ places */
  function store() {
    const s = save.data, h = world.hero;
    if (mode === 'title' || !s.begun) return;
    if (world.outdoors && h.act === 'free' && !world.area.pit(Math.floor(h.x / T), Math.floor(h.y / T))) { s.x = h.x; s.y = h.y; }
    save.write();
  }
  function tune(): Tune {
    const { area } = world;
    if (world.boss) return 'boss';
    if (area.id === 'welt') { const r = regionAt(Math.floor(world.hero.x / T), Math.floor(world.hero.y / T)); return r === 'Schneegipfel' ? 'schnee' : r === 'Haselgrund' ? (flag(save.data, 'ende') ? 'fest' : 'dorf') : 'tal'; }
    if (area.id === 'd4') return 'dorn';
    if (area.id !== 'innen') return 'tief';
    return world.roomDef?.theme === 'hoehle' ? 'tief' : 'dorf';
  }
  let song: Tune | null = null;
  function music(t: Tune | null) { if (t !== song) { song = t; audio.play(t && SONGS[t]); } }

  function enter(id: string, at: { link: string } | { x: number; y: number }) { world.enter(id, at); world.events = world.events.filter((e) => e.t !== 'area'); view.enter(world); region = ''; }
  /** Closes the curtain, runs `run` in the dark and opens it again. */
  function change(run: () => void) { mode = 'fade'; held = false; early = null; input.release(); curtain = { t: 0, close: true, run }; }
  function resume() { mode = 'play'; ctx.pausable(true); world.hero.safe = Math.max(world.hero.safe, 0.6); if (world.hero.act === 'hold') world.hero.act = 'free'; }

  /* ------------------------------------------------ scenes */
  function scene(s: Scene, done: () => void) {
    mode = 'talk'; held = false; input.release();
    const lines = s.say.map((l) => (typeof l === 'string' ? { who: s.who, text: l } : { who: l[0], text: l[1] }));
    const end = () => {
      s.then?.(save.data);
      if (s.tea && save.data.hp < save.data.max) { save.data.hp = save.data.max; play(audio, 'honey'); view.on({ t: 'honey' }, world); }
      if (s.shop) shop(done); else if (s.give) give(s.give, done); else done();
    };
    ui.say(lines, end, s.ask?.map((c) => ({ label: c.label, cost: c.cost, run: () => { ui.close(); if (c.cost) { save.data.coins -= c.cost; play(audio, 'buy'); } if (c.scene) scene(c.scene, done); else done(); } })), save.data.coins);
  }
  let after: (() => void) | null = null;
  /** Mirle holds it up, the card explains it, then `done`. */
  function give(g: Gift, done: () => void) { ui.close(); after = done; mode = 'play'; world.give(g, 'talk'); }
  function gift(g: Gift) {
    const done = after ?? (() => {}); after = null;
    if (g.startsWith('taler')) ui.toast(`${g.slice(6)} Samentaler`); else if (g === 'key') ui.toast('Ein kleiner Schlüssel'); else if (g === 'map') ui.toast('Eine Karte! Schau in die Tasche.');
    const card = FIRST.has(g); play(audio, card ? 'gift' : 'small'); haptic('cheer');
    wait = { t: card ? 0.7 : 0.95, run: () => { if (!card) { resume(); done(); return; } mode = 'talk'; ui.gift(g, save.data, () => { resume(); done(); }); } };
    store();
  }
  function shop(done: () => void) {
    ctx.pausable(false);
    ui.shop(save.data, (g) => { save.data.coins -= g.cost; g.buy?.(save.data); if (g.gift) { if (g.gift === 'herzblatt') { give(g.gift, done); return; } save.data.honey = Math.min(3, save.data.honey + 1); } store(); }, done);
  }
  function bossDone(id: string) {
    const s = save.data;
    if (id === 'd4') {
      const q = world.roomRect(); view.guests = [{ sheet: 'dornling', clip: 'offen', x: (q.x0 + q.x1) / 2, y: (q.y0 + q.y1) / 2 }];
      scene(DORNLING_END, () => give('herz', () => change(() => {
        s.flags.ende = 1; view.guests = []; enter('welt', { link: 'd4' }); stage = LINDE; music('linde');
        after = null; wait = { t: 0.9, run: () => scene(ENDING, () => { mode = 'menu'; ui.hud(false); ctx.pausable(false); music('fest'); let left = 0; for (const a of ['welt', 'innen', 'd1', 'd2', 'd3', 'd4']) for (const t of makeArea(a).things) if ((t.k === 'leaf' || (t.s.k === 'chest' && t.s.gives === 'herzblatt')) && !flag(s, t.id)) left++; ui.credits(s, left, () => { stage = null; ui.hud(true); ctx.pausable(true); resume(); store(); }); }) };
      })));
      return;
    }
    give('herz', () => scene(AFTER[id], () => change(() => { enter('welt', { link: id }); play(audio, 'won'); const names = Object.keys(HEALS).filter((r) => HEALS[r] === id); wait = { t: 0.8, run: () => { ui.toast(`${names.join(' und ')}: Die Farben sind zurück!`, 3.6); store(); } }; })));
  }

  /* ------------------------------------------------ menus */
  function title() {
    mode = 'title'; curtain = wait = null; after = null; view.iris = 1; held = false; ctx.pausable(false); ui.hud(false); input.release();
    // A look over the village, with a throwaway world so the save stays as it is.
    world = new World(structuredClone(save.data), makeArea); world.enter('welt', { link: 'innen:o' }); world.events = []; world.foes = []; view.enter(world); stage = { x: 50 * T, y: 85 * T };
    music('linde');
    ui.title(save.data, () => begin(), () => { save.reset(); begin(); });
  }
  function begin() {
    ui.close(); const s = save.data; hints = 0;
    if (s.begun) { change(() => { world = new World(s, makeArea); stage = null; try { enter(s.area, { x: s.x, y: s.y }); } catch { enter('innen', { link: 'innen:o' }); } if (world.room < 0) enter('innen', { link: 'innen:o' }); ready(); }); return; }
    change(() => {
      world = new World(s, makeArea); world.enter('welt', { link: 'd4' }); world.events = []; view.enter(world); stage = LINDE; music('linde');
      wait = { t: 0.8, run: () => scene(INTRO, () => change(() => { s.begun = true; stage = null; enter('innen', { link: 'innen:o' }); world.hero.y -= 40; world.hero.py = world.hero.y; view.enter(world); ready(); wait = { t: 0.5, run: () => scene(WAKE, () => { resume(); store(); }) }; })) };
    });
  }
  function ready() { ui.hud(true); ctx.pausable(true); }

  const linkAt = (link: string) => big.things.find((t) => t.k === 'portal' && (t.s as { link: string }).link === link);
  function target() { const g = goal(save.data); const p = g.link ? linkAt(g.link) : null; return p ? { x: p.x, y: p.y } : null; }
  function bag() {
    mode = 'menu'; ctx.pausable(false); held = false; input.release(); play(audio, 'tap');
    const s = save.data, map = document.createElement('canvas'), { area } = world, inside = area.id !== 'welt' && area.id !== 'innen';
    let where = world.area.name, draw: () => void;
    if (inside) { const boss = area.rooms.findIndex((_, i) => area.things.some((t) => t.k === 'boss' && t.room === i)); draw = () => drawDungeon(map, area, s, world.room, boss, blink % 0.8 < 0.55); }
    else {
      const at = area.id === 'welt' ? { x: world.hero.x, y: world.hero.y } : linkAt(`innen:${area.rooms[world.room].key}`) ?? { x: s.x, y: s.y }, marks: Mark[] = [], t = target();
      where = area.id === 'welt' ? regionAt(Math.floor(at.x / T), Math.floor(at.y / T)) : world.roomDef?.name ?? where;
      for (const o of big.things) {
        if (o.k === 'portal') { const l = (o.s as { link: string }).link; marks.push({ x: o.tx, y: o.ty, kind: l.startsWith('innen') ? 'house' : 'dungeon' }); }
        else if (o.k === 'hole' && flag(s, o.id)) marks.push({ x: o.tx, y: o.ty, kind: 'hole' });
        else if (flag(s, 'moosbrille') && (o.k === 'moos' || ('moos' in o.s && o.s.moos)) && !flag(s, o.id)) marks.push({ x: o.tx, y: o.ty, kind: 'moos' });
      }
      if (t) marks.push({ x: t.x / T, y: t.y / T, kind: 'goal' });
      marks.push({ x: at.x / T, y: at.y / T, kind: 'hero' });
      draw = () => drawValley(map, big, s, marks, blink % 0.8 < 0.55);
    }
    ui.bag(s, map, where, draw, resume, () => { prefs.data.left = !prefs.data.left; prefs.write(); ui.swap(prefs.data.left); ui.toast(prefs.data.left ? 'Knöpfe sind jetzt links' : 'Knöpfe sind jetzt rechts'); });
  }
  function holes(name: string) {
    const known = world.area.things.filter((t) => t.k === 'hole' && flag(save.data, t.id));
    if (known.length < 2) { scene({ who: 'schild', say: ['Ein Reiseloch von Maulwurf Buddel. Sobald du ein zweites entdeckst, kannst du hindurchrutschen.'] }, resume); store(); return; }
    mode = 'menu'; ctx.pausable(false); input.release(); store();
    ui.travel(known.map((t) => ({ name: (t.s as { name: string }).name, here: (t.s as { name: string }).name === name, run: () => { ui.close(); play(audio, 'slide'); change(() => enter('welt', { x: t.x, y: t.y + 15 })); } })), resume);
  }

  /* ------------------------------------------------ what happened */
  function hear(e: SimEvent) {
    switch (e.t) {
      case 'slash': case 'spin': case 'throw': case 'glut': case 'charge': case 'fall': case 'honey': case 'clink': case 'stun': case 'cut': case 'smash': case 'burn': case 'fire': case 'melt': case 'freeze': case 'target': case 'switch': case 'plate': case 'hooked': case 'plop': case 'dash': case 'thud': case 'rumble': case 'land': case 'lid': case 'sleep': play(audio, e.t); if (e.t === 'land') haptic('thud'); if (e.t === 'honey') { haptic('cheer'); ui.toast('Der Honig hilft dir auf!'); } break;
      case 'hookshot': play(audio, 'hook'); break;
      case 'blub': play(audio, 'plop', -5); break;
      case 'pushed': play(audio, 'push'); break;
      case 'hit': play(audio, 'hit'); haptic('tick'); break;
      case 'boom': play(audio, 'boom'); haptic('thud'); break;
      case 'ouch': play(audio, 'ouch'); haptic('bump'); break;
      case 'pick': play(audio, e.kind === 'herz' ? 'heart' : 'coin', e.kind === 'taler5' ? 4 : 0); break;
      case 'solved': play(audio, 'solved'); haptic('cheer'); store(); break;
      case 'door': play(audio, 'door'); store(); break;
      case 'nokey': play(audio, 'nope'); ui.toast(e.big ? 'Hier passt nur der Herzschlüssel.' : 'Verschlossen. Irgendwo liegt ein Schlüssel.'); break;
      case 'moos': play(audio, 'moos'); haptic('cheer'); ui.toast(save.data.moos === 1 && !flag(save.data, 'moosmutter') ? 'Ein Moosmännchen! Es läuft heim in den Flüsterwald.' : `Moosmännchen gefunden: ${save.data.moos}`); store(); break;
      case 'bell': play(audio, 'bell'); wait = { t: 0.7, run: () => { ui.toast('Die Brücke ist wieder da!'); store(); } }; break;
      case 'gift': if (e.from === 'chest') play(audio, 'chest'); gift(e.gift); break;
      case 'talk': scene(talk(e.who, save.data), () => { resume(); store(); }); break;
      case 'read': scene({ who: 'schild', say: [e.text] }, resume); break;
      case 'hole': holes(e.name); break;
      case 'leave': {
        play(audio, 'leave');
        const from = world.area.id, link = e.link, to = from === 'welt' ? link.split(':')[0] : 'welt';
        change(() => { enter(to, { link }); store(); if (to !== 'welt' && to !== 'innen') ui.banner(world.area.name); else if (to === 'innen') ui.banner(world.roomDef?.name ?? ''); }); break;
      }
      case 'room': if (!world.outdoors) store(); break;
      case 'boss': play(audio, 'boss'); haptic('thud'); ui.banner(e.name); break;
      case 'bossdown': play(audio, 'won'); haptic('cheer'); music(null); { const { id } = e; wait = { t: 1.7, run: () => bossDone(id) }; } break;
      case 'dead': play(audio, 'dead'); haptic('thud'); music(null); wait = { t: 1.9, run: nap }; break;
    }
  }
  function nap() {
    mode = 'menu'; ui.hud(false); ctx.pausable(false);
    const down = world.area.id !== 'welt' && world.area.id !== 'innen';
    ui.nap(down ? 'Du wachst am Eingang wieder auf. Alles, was du gefunden hast, ist noch da.' : 'Oma Hasel hat dich gefunden und ins Bett gebracht. Deine Taschen hat sie nicht angerührt.', () => change(() => { world.wakeUp(); if (down) enter(world.area.id, { link: world.area.id }); else enter('innen', { link: 'innen:o' }); ready(); store(); }));
  }
  function drain() { const list = world.events; world.events = []; for (const e of list) { view.on(e, world); hear(e); } }

  const HINTS: [test: (s: State) => boolean, text: string][] = [
    [(s) => !s.items.nadel, 'Zieh irgendwo auf dem Bild, um zu laufen'],
    [(s) => s.items.nadel && !flag(s, 'h1'), 'Der große Knopf schwingt die Nadel. Antippen geht auch überall.'],
    [(s) => s.items.ahorn && !flag(s, 'h2'), 'Items liegen rund um den Nadelknopf'],
  ];
  function hint() { if (hints >= HINTS.length || wait) return; const s = save.data; for (let i = hints; i < HINTS.length; i++) if (HINTS[i][0](s)) { hints = i + 1; if (i) s.flags[`h${i}`] = 1; ui.toast(HINTS[i][1], 4); return; } }

  function explore() {
    const s = save.data, h = world.hero, name = regionAt(Math.floor(h.x / T), Math.floor(h.y / T)), px = Math.floor(h.x / T), py = Math.floor(h.y / T);
    for (let y = py - 9; y <= py + 9; y += 3) for (let x = px - 6; x <= px + 6; x += 3) if (x >= 0 && y >= 0) s.flags[`fog:${Math.floor(x / PATCH)},${Math.floor(y / PATCH)}`] = 1;
    if (name !== region) { region = name; ui.banner(name); }
  }

  title();
  const game: Game & { debug?: unknown } = {
    update(dt) {
      clock += dt; blink += dt;
      if (curtain) {
        const c = curtain; c.t += dt; const k = clamp(c.t / 0.32); view.iris = c.close ? 1 - k * k : k * k;
        if (k >= 1) { if (c.close) { c.run?.(); curtain = { t: -0.06, close: false, run: null }; view.iris = 0; } else { curtain = null; view.iris = 1; if (mode === 'fade') resume(); } }
      }
      if (wait && !curtain) { if ((wait.t -= dt) <= 0) { const f = wait.run; wait = null; f(); } }
      if (mode === 'menu' && ui.redraw && Math.floor(blink * 4) !== Math.floor((blink - dt) * 4)) ui.redraw();
      if (mode === 'title' && stage && !curtain) { stage.x = (50 + Math.sin(clock * 0.09) * 9) * T; stage.y = (85 + Math.sin(clock * 0.13) * 3) * T; }
      if (view.freeze > 0) { view.freeze -= dt; return; }
      if (mode !== 'play' || stage) return;
      if (early) { if ((early.t -= dt) < 0) early = null; else if (world.hero.act === 'free') { const { run } = early; early = null; run(); } }
      const m = stick.read(), spaced = input.keys.has('Space') || input.keys.has('KeyJ');
      if (!spaced && !held && world.hero.charge > 0) world.release();
      world.step(dt, { x: m.x, y: m.y, held: held || spaced }); drain();
      if (mode !== 'play') return;
      ui.tick(world);
      if (Math.floor(clock * 4) !== Math.floor((clock - dt) * 4)) { if (world.outdoors) explore(); if (world.hero.act !== 'dead' && !(wait && !world.boss && song === null)) music(tune()); }
      if (Math.floor(clock / 3) !== Math.floor((clock - dt) / 3)) hint();
      if ((saveIn -= dt) < 0) { saveIn = 5; if (world.outdoors) store(); }
    },
    render(alpha, dt) {
      const s = save.data, still = mode !== 'play' || !!stage;
      view.draw(world, still ? 1 : alpha, Math.min(dt, 0.05), { stick, hud: mode === 'play' && !stage, at: stage ?? undefined, goal: world.outdoors ? target() : null, news: (who) => mode !== 'title' && news(who, s) });
    },
    pause: store,
    destroy() { stick.destroy(); view.r.destroy(); },
  };
  if (ctx.debug) Object.assign(game, { debug: { get world() { return world; }, get mode() { return mode; }, get state() { return save.data; }, enter: (id: string, at: { link: string } | { x: number; y: number }) => { curtain = wait = null; ui.close(); view.iris = 1; save.data.begun = true; if (world.state !== save.data) world = new World(save.data, makeArea); stage = null; enter(id, at); ready(); resume(); }, view, stick, input, bossDone, store } });
  return game;
};
export default create;
