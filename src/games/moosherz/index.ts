import { Atlas, FloatingStick, Renderer, pixelFont, type AtlasJson, type CreateGame, type Game } from '@kit';
import { clamp } from '@kit/math';
import atlasJson from './art/atlas.json';
import colorUrl from './art/atlas.png?url';
import normalUrl from './art/atlas.n.png?url';
import { makeArea } from './data/maps';
import { AFTER, DORNLING_END, ENDING, FEAST, GANS_END, INTRO, WAKE, news, talk, type Scene } from './data/talk';
import { RUNS, medal, type RunId } from './data/races';
import { regionAt } from './data/valley';
import { T, type Gift, type ItemId } from './sim/area';
import { EVENING, MORNING, dark } from './sim/day';
import { DREAMS, type DreamId } from './sim/dreams';
import { BOOK, FRESH, GLOW_ALL, SKY, flag, goal, medals, receive, type State } from './sim/state';
import { World, type SimEvent } from './sim/world';
import { SONGS, play, type Tune } from './sound';
import { PATCH, drawDungeon, drawValley, type Mark } from './ui/map';
import { Ui } from './ui/ui';
import { HEALS, View } from './view/view';

const LINDE = { x: 52.5 * T, y: 49 * T };
const FIRST = new Set<Gift>(['nadel', 'ahorn', 'nuss', 'ranke', 'glut', 'big', 'herzblatt', 'herz', 'honig', 'kreisel', 'hut', 'schirm']);

const create: CreateGame = async (ctx) => {
  const { audio, haptic, input } = ctx;
  const [atlas, font] = await Promise.all([Atlas.load(atlasJson as AtlasJson, colorUrl, normalUrl), pixelFont('Jersey', 13)]);
  const view = new View(new Renderer(ctx.canvas, atlas, font));
  const save = ctx.save<State>('spielstand', FRESH), prefs = ctx.save('knoepfe', { left: false });
  const stick = new FloatingStick(input, ctx.view);
  const big = makeArea('welt');

  let world = new World(save.data, makeArea);
  /** 'play' runs the rules, everything else holds them. */
  let mode: 'title' | 'play' | 'talk' | 'menu' | 'fade' = 'title', clock = 0, held = false, region = '', saveIn = 5;
  const hints = new Set<string>();
  let curtain: { t: number; close: boolean; run: (() => void) | null } | null = null, wait: { t: number; run: () => void } | null = null;
  /** The picture shows this place instead of Mirle. */
  let stage: { x: number; y: number } | null = null, blink = 0;

  /** A press that came a moment too early, during a swing or a hop. It counts as soon as Mirle is free. */
  let early: { run: () => void; t: number; ready?: () => boolean } | null = null;
  const swing = () => { if (world.hero.act === 'free' || world.hero.act === 'hold') world.attack(); else early = { run: () => world.attack(), t: 0.25 }; };

  const roll = () => { if (mode === 'play' && save.data.items.nadel && !world.roll()) early = { run: () => void world.roll(), t: 0.3, ready: () => world.rollRest <= 0 }; };

  const ui = new Ui(ctx.ui, {
    sound: (k) => play(audio, k),
    attack: () => { if (mode !== 'play') return; held = true; swing(); },
    release: () => { held = false; if (mode === 'play') world.release(); },
    item: (id: ItemId) => { if (mode !== 'play' || !save.data.items[id] || world.item(id)) return; if (world.rest[id] > 0.3) play(audio, 'nope'); else early = { run: () => void world.item(id), t: 0.35 }; },
    bag: () => { if (mode === 'play') bag(); },
    roll,
    picture: (sheet) => {
      const c = document.createElement('canvas'), f = atlas.look(sheet, sheet === 'dornling' ? 'offen' : sheet === 'gans' ? 'sitz' : 'move', 0.15, Math.PI / 2 - 0.5).frame, { w, h } = atlas.size(f), j = atlas.json.frames; c.width = w; c.height = h;
      c.getContext('2d')!.drawImage(atlas.color, j[f * 6], j[f * 6 + 1], w, h, 0, 0, w, h); return c;
    },
  }, haptic);
  ui.swap(prefs.data.left);

  input.on('key', (k) => { if (ui.key(k)) return; if (mode !== 'play') return; if (k === 'Space' || k === 'KeyJ') swing(); else if (k.startsWith('Shift') || k === 'KeyH') roll(); else if (k === 'KeyM' || k === 'Tab') bag(); });
  input.on('tap', (t) => { if (mode === 'play' && (!t.owner || t.owner === stick)) swing(); });
  ctx.pauseAction('Zum Titelbild', () => { if (mode !== 'title') { endDream(); store(); title(); } });

  ctx.pauseAction('Zurück zum Eingang', () => { if (mode !== 'play') return; if (world.dream) { wake(false); return; } const id = world.area.id; change(() => { if (id === 'welt' || id === 'innen') enter('welt', { link: 'innen:o' }); else enter(id, { link: id }); store(); }); });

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
    if (world.dream) return 'traum';
    if (world.race) return 'rennen';
    if (area.id === 'welt' && dark(save.data.tod) > 0.6) return 'nacht';
    if (area.id === 'welt') { const r = regionAt(Math.floor(world.hero.x / T), Math.floor(world.hero.y / T)); return r === 'Schneegipfel' ? 'schnee' : r === 'Haselgrund' ? (flag(save.data, 'ende') ? 'fest' : 'dorf') : 'tal'; }
    if (area.id === 'd4') return 'dorn';
    if (area.id === 'd5') return 'wolke';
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
      if (s.sleep !== undefined) { const { sleep } = s; change(() => { save.data.tod = sleep; save.data.hp = save.data.max; wait = { t: 0.3, run: () => ui.toast(sleep === EVENING ? 'Draußen gehen die Laternen an.' : 'Guten Morgen, Mirle!') }; store(); }); }
      else if (s.feast) feast();
      else if (s.shop) shop(done); else if (s.dream) dreams(done); else if (s.give) give(s.give, done); else done();
    };
    ui.say(lines, end, s.ask?.map((c) => ({ label: c.label, cost: c.cost, run: () => { ui.close(); if (c.cost) { save.data.coins -= c.cost; play(audio, 'buy'); } if (c.scene) scene(c.scene, done); else done(); } })), save.data.coins);
  }
  /** Everybody comes to the well, and the lanterns go up. */
  function feast() {
    const s = save.data, x = 52 * T + 8, y = 84 * T;
    change(() => {
      s.tod = 0.8; enter('welt', { x, y: y + 34 }); stage = { x, y: y + 10 }; view.party = true; music('fest');
      view.guests = [['igelin', -26, 20], ['stups', -10, 34], ['oma', 26, 20], ['meister', 48, 2], ['buddel', -48, 2], ['uhu', 40, -26], ['schneck', -44, -28], ['frosch', 10, 40], ['biene', 62, 26], ['moosmutter', -64, 28], ...(flag(s, 'ende') ? [['dornkind', 28, 48] as const] : []), ...(flag(s, 'gossel') ? [['gossel', -30, 50] as const] : [])].map(([sheet, dx, dy]) => ({ sheet: sheet as string, clip: 'idle', x: x + (dx as number), y: y + (dy as number) }));
      wait = { t: 2.2, run: () => scene(FEAST, () => change(() => { stage = null; view.guests = []; s.flags.lichterfest = 1; wait = { t: 0.7, run: () => give('pin:mond', () => { resume(); store(); wait = { t: 9, run: () => { view.party = false; } }; }) }; })) };
    });
  }

  /* ------------------------------------------------ races */
  function course(id: RunId, run: { time: number; record: boolean; prize: boolean } | null = null, done = resume) {
    mode = 'menu'; held = false; input.release(); ctx.pausable(false);
    ui.course(id, save.data.runs[id], run, () => { resume(); world.startRace(id); }, done);
  }
  function finished(id: RunId, time: number) {
    const s = save.data, old = s.runs[id], had = old !== undefined && medal(id, old) > 0, record = old === undefined || time < old, m = medal(id, time);
    if (record) s.runs[id] = time;
    if (m && !had) s.coins = Math.min(999, s.coins + 15);
    const pin = medals(s) >= 3 && !flag(s, 'pin:pfote'), gold = medals(s, 3) >= 5 && !flag(s, 'goldpfote');
    play(audio, m ? 'won' : 'solved'); haptic('cheer'); store();
    // The prizes come after the card, one at a time.
    const prizes = () => {
      if (m && !had) { play(audio, 'coin'); ui.toast('Erste Medaille hier: 15 Samentaler'); }
      if (pin) { give('pin:pfote', () => { resume(); store(); }); return; }
      if (gold) { s.flags.goldpfote = 1; s.coins = Math.min(999, s.coins + 100); play(audio, 'gift'); ui.toast('Fünfmal Gold! 100 Samentaler, und deine Rollen glitzern jetzt.', 4); }
      resume(); store();
    };
    mode = 'menu'; wait = { t: 0.9, run: () => course(id, { time, record, prize: pin || gold }, prizes) };
  }

  let after: (() => void) | null = null;
  /** Mirle holds it up, the card explains it, then `done`. */
  function give(g: Gift, done: () => void) { ui.close(); after = done; mode = 'play'; world.give(g, 'talk'); }
  function gift(g: Gift) {
    const done = after ?? (() => {}); after = null;
    if (g.startsWith('taler')) ui.toast(`${g.slice(6)} Samentaler`); else if (g === 'key') ui.toast('Ein kleiner Schlüssel'); else if (g === 'map') ui.toast('Eine Karte! Schau in die Tasche.');
    const card = FIRST.has(g) || g.startsWith('pin:'); play(audio, card ? 'gift' : 'small'); haptic('cheer');
    wait = { t: card ? 0.7 : 0.95, run: () => { if (!card) { resume(); done(); return; } mode = 'talk'; ui.gift(g, save.data, () => { resume(); done(); }); } };
    store();
  }
  function shop(done: () => void) {
    ctx.pausable(false);
    ui.shop(save.data, (g) => { save.data.coins -= g.cost; g.buy?.(save.data); if (g.gift) { if (g.gift !== 'honig') { give(g.gift, done); return; } save.data.honey = Math.min(3, save.data.honey + 1); } store(); }, done);
  }
  function bossDone(id: string) {
    const s = save.data;
    if (id === 'd4') {
      const q = world.roomRect(); view.guests = [{ sheet: 'dornling', clip: 'offen', x: (q.x0 + q.x1) / 2, y: (q.y0 + q.y1) / 2 }];
      scene(DORNLING_END, () => give('herz', () => change(() => {
        s.flags.ende = 1; s.tod = MORNING; view.guests = []; enter('welt', { link: 'd4' }); stage = LINDE; music('linde');
        after = null; wait = { t: 0.9, run: () => scene(ENDING, () => { mode = 'menu'; ui.hud(false); ctx.pausable(false); music('fest'); let left = 0; for (const a of ['welt', 'innen', 'd1', 'd2', 'd3', 'd4']) for (const t of makeArea(a).things) if ((t.k === 'leaf' || (t.s.k === 'chest' && t.s.gives === 'herzblatt')) && !flag(s, t.id)) left++; ui.credits(s, left, () => { stage = null; ui.hud(true); ctx.pausable(true); resume(); store(); }); }) };
      })));
      return;
    }
    // The goose keeps her nest, the egg hatches, and somebody follows Mirle home.
    if (id === 'd5') {
      const q = world.roomRect(), x = q.x0 + 104, y = q.y0 + 112; view.guests = [{ sheet: 'gans', clip: 'sitz', x, y: y + 8 }, { sheet: 'gossel', clip: 'idle', x: x - 20, y: y + 15 }];
      scene(GANS_END, () => give('herz', () => change(() => { view.guests = []; enter('welt', { link: 'd4' }); stage = LINDE; music('linde'); wait = { t: 0.8, run: () => scene(AFTER.d5, () => change(() => { stage = null; enter('welt', { link: 'd5' }); play(audio, 'won'); wait = { t: 0.8, run: () => { ui.toast('Der Regen ist zurück! Und im Dorf piept jemand nach dir.', 3.6); store(); } }; })) }; })));
      return;
    }
    give('herz', () => scene(AFTER[id], () => change(() => { save.data.tod = MORNING; enter('welt', { link: id }); play(audio, 'won'); const names = Object.keys(HEALS).filter((r) => HEALS[r] === id); wait = { t: 0.8, run: () => { ui.toast(`${names.join(' und ')}: Die Farben sind zurück!`, 3.6); store(); } }; })));
  }

  /* ------------------------------------------------ dreams */
  /** Hearts Mirle had before she lay down. Nothing in a dream costs or heals anything. */
  let awake = 0;
  function dreams(done: () => void) {
    const s = save.data; mode = 'menu'; ctx.pausable(false);
    ui.pick('Wovon träumst du?', (Object.keys(DREAMS) as DreamId[]).map((id) => {
      const d = DREAMS[id], open = d.open(s), won = flag(s, `traum:${id}`) > 0;
      return { icon: d.prize ?? 'pin:funke', name: open ? d.name : '???', text: open ? d.text : d.locked, note: !open ? '' : id === 'endlos' ? (s.dream ? `Rekord: ${s.dream}` : '') : won ? 'Geschafft' : '', off: !open, run: () => { ui.close(); play(audio, 'slide'); change(() => { awake = s.hp; s.hp = s.max; world.sleepIn(id); world.events = []; view.enter(world); ui.banner(d.name); }); } };
    }), done);
  }
  function endDream() { if (!world.dream) return; world.dream = null; save.data.hp = Math.max(1, awake); enter('innen', { link: 'innen:u' }); }
  /** Back under the telescope, with whatever the dream brought. */
  function wake(won: boolean) {
    const s = save.data, d = world.dream!, def = DREAMS[d.id], first = won && !flag(s, `traum:${d.id}`), done = won ? d.n : d.n - 1; let text = won ? 'Du hast den ganzen Traum geschafft.' : 'Nur ein Traum. Dir fehlt kein einziges Herz.';
    if (won) s.flags[`traum:${d.id}`] = 1;
    if (d.id === 'endlos' && done > 0) { text = done > s.dream ? `${done} ${done === 1 ? 'Welle' : 'Wellen'}. Das ist dein neuer Rekord!` : `${done} ${done === 1 ? 'Welle' : 'Wellen'}. Dein Rekord steht bei ${s.dream}.`; s.dream = Math.max(s.dream, done); }
    mode = 'menu'; held = false; input.release(); ui.hud(false); ctx.pausable(false);
    ui.nap(text, () => change(() => { endDream(); ready(); store(); if (first && def.prize) { const { prize } = def; wait = { t: 0.7, run: () => give(prize, () => { resume(); store(); }) }; } }), won ? 'Süß geträumt' : 'Aufgewacht');
  }

  /** Older saves opened chests that hold a badge by now. */
  function catchUp(s: State) {
    if (flag(s, 'nachgereicht')) return;
    for (const a of ['welt', 'innen', 'd2', 'd3', 'd4']) for (const t of a === 'welt' ? big.things : makeArea(a).things) if (t.s.k === 'chest' && t.s.gives.startsWith('pin:') && flag(s, t.id) && !flag(s, t.s.gives)) receive(s, t.s.gives, 'welt');
    if (flag(s, 'moos6') && !flag(s, 'pin:glocke')) receive(s, 'pin:glocke', 'welt');
    s.flags.nachgereicht = 1;
  }

  /* ------------------------------------------------ menus */
  function title() {
    mode = 'title'; curtain = wait = null; view.party = false; view.guests = []; after = null; view.iris = 1; held = false; ctx.pausable(false); ui.hud(false); input.release();
    // A look over the village, with a throwaway world so the save stays as it is.
    world = new World(structuredClone(save.data), makeArea); world.enter('welt', { link: 'innen:o' }); world.events = []; world.foes = []; view.enter(world); stage = { x: 50 * T, y: 85 * T };
    music('linde');
    ui.title(save.data, () => begin(), () => { save.reset(); begin(); });
  }
  function begin() {
    ui.close(); const s = save.data; hints.clear(); catchUp(s); if (s.hp <= 0) s.hp = s.max;
    if (s.begun) { change(() => { world = new World(s, makeArea); stage = null; try { enter(s.area, { x: s.x, y: s.y }); } catch { enter('innen', { link: 'innen:o' }); } if (world.room < 0) enter('innen', { link: 'innen:o' }); ready(); }); return; }
    change(() => {
      world = new World(s, makeArea); world.enter('welt', { link: 'd4' }); world.events = []; view.enter(world); stage = LINDE; music('linde');
      wait = { t: 0.8, run: () => scene(INTRO, () => change(() => { s.begun = true; stage = null; enter('innen', { link: 'innen:o' }); world.hero.y -= 40; world.hero.py = world.hero.y; view.enter(world); ready(); wait = { t: 0.5, run: () => scene(WAKE, () => { resume(); store(); }) }; })) };
    });
  }
  function ready() { ui.hud(true); ctx.pausable(true); }

  const linkAt = (link: string) => big.things.find((t) => t.k === 'portal' && (t.s as { link: string }).link === link);
  function target() { const g = goal(save.data); const p = g.link ? linkAt(g.link) : null; return p ? { x: p.x, y: p.y } : null; }
  function gate() { const r = world.race!, [x, y] = RUNS[r.id].gates[r.n]; return { x: x * T + 8, y: y * T + 8 }; }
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
    ui.bag(s, map, where, draw, resume, () => { world.shell &&= world.wears('muschel'); store(); }, () => { prefs.data.left = !prefs.data.left; prefs.write(); ui.swap(prefs.data.left); ui.toast(prefs.data.left ? 'Knöpfe sind jetzt links' : 'Knöpfe sind jetzt rechts'); });
  }
  function holes(name: string) {
    const known = world.area.things.filter((t) => t.k === 'hole' && flag(save.data, t.id));
    if (known.length < 2) { scene({ who: 'schild', say: ['Ein Reiseloch von Maulwurf Buddel. Sobald du ein zweites entdeckst, kannst du hindurchrutschen.'] }, resume); store(); return; }
    mode = 'menu'; ctx.pausable(false); input.release(); store();
    ui.pick('Wohin rutschen?', known.map((t) => ({ icon: 'loch', name: (t.s as { name: string }).name, off: (t.s as { name: string }).name === name, note: (t.s as { name: string }).name === name ? 'Hier bist du' : '', run: () => { ui.close(); play(audio, 'slide'); change(() => enter('welt', { x: t.x, y: t.y + 15 })); } })), resume);
  }

  /* ------------------------------------------------ what happened */
  function hear(e: SimEvent) {
    switch (e.t) {
      case 'slash': case 'spin': case 'throw': case 'glut': case 'charge': case 'fall': case 'honey': case 'clink': case 'stun': case 'cut': case 'smash': case 'burn': case 'fire': case 'melt': case 'freeze': case 'target': case 'switch': case 'plate': case 'hooked': case 'plop': case 'dash': case 'thud': case 'rumble': case 'land': case 'lid': case 'sleep': case 'roll': case 'smite': case 'comb': case 'shield': case 'chime': case 'glide': case 'gust': case 'flap': case 'zap': case 'crumble': case 'splash': case 'sprout': play(audio, e.t === 'thud' && world.area.theme === 'wolke' ? 'zap' : e.t); if (e.t === 'sprout') haptic('cheer'); if (e.t === 'shield') haptic('bump'); if (e.t === 'sleep' && flag(save.data, `foe:${e.foe.kind}`) === 1 && ([...BOOK, ...SKY] as readonly string[]).includes(e.foe.kind) && !world.dream) ui.toast(`Neu im Käferbuch: ${e.foe.def.name}`); if (e.t === 'land') haptic('thud'); if (e.t === 'honey') { haptic('cheer'); ui.toast('Der Honig hilft dir auf!'); } break;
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
      case 'talk': scene(talk(e.who, save.data), () => { resume(); world.sprout(); world.adopt(); store(); }); break;
      case 'glow': play(audio, 'glow'); haptic('cheer'); ui.toast(save.data.glow === 1 && !flag(save.data, 'lichter') ? 'Ein Glühwürmchen! Im Dorf sucht jemand danach.' : save.data.glow >= GLOW_ALL ? 'Alle zwölf Glühwürmchen! Ab zu Frau Stachelbeer.' : `Glühwürmchen: ${save.data.glow} von ${GLOW_ALL}`); store(); break;
      case 'start': play(audio, 'tap'); course(e.run); break;
      case 'count': play(audio, e.n > 0 ? 'tick' : 'go'); ui.banner(e.n > 0 ? String(e.n) : 'Los!', true); break;
      case 'gate': play(audio, 'gate', RUNS[world.race?.id ?? 'dorf'].gates.length - e.left > 8 ? 3 : 0); haptic('tick'); break;
      case 'finish': finished(e.run, e.time); break;
      case 'lost': play(audio, 'nope'); ui.toast('Zu langsam. Der Startpfosten wartet auf dich.'); break;
      case 'read': scene({ who: 'schild', say: [e.text] }, resume); break;
      case 'hole': holes(e.name); break;
      case 'leave': {
        play(audio, 'leave');
        const from = world.area.id, link = e.link, to = from === 'welt' ? link.split(':')[0] : 'welt';
        change(() => { enter(to, { link }); store(); if (to !== 'welt' && to !== 'innen') ui.banner(world.area.name); else if (to === 'innen') ui.banner(world.roomDef?.name ?? ''); }); break;
      }
      case 'room': if (!world.outdoors) store(); break;
      case 'boss': play(audio, 'boss'); haptic('thud'); break;
      case 'wave': if (e.n > 1 || e.of !== 1) play(audio, 'wave'); if (!world.boss) ui.banner(e.of ? `Welle ${e.n} von ${e.of}` : `Welle ${e.n}`); break;
      case 'dreamwon': play(audio, 'won'); haptic('cheer'); music(null); wait = { t: 1.6, run: () => wake(true) }; break;
      case 'bossdown': if (world.dream) { play(audio, 'solved'); haptic('cheer'); break; } play(audio, 'won'); haptic('cheer'); music(null); { const { id } = e; wait = { t: 1.7, run: () => bossDone(id) }; } break;
      case 'dead': play(audio, 'dead'); haptic('thud'); music(null); wait = { t: 1.9, run: () => (world.dream ? wake(false) : nap()) }; break;
    }
  }
  function nap() {
    mode = 'menu'; ui.hud(false); ctx.pausable(false);
    const down = world.area.id !== 'welt' && world.area.id !== 'innen';
    ui.nap(down ? 'Du wachst am Eingang wieder auf. Alles, was du gefunden hast, ist noch da.' : 'Oma Hasel hat dich gefunden und ins Bett gebracht. Deine Taschen hat sie nicht angerührt.', () => change(() => { world.wakeUp(); if (down) enter(world.area.id, { link: world.area.id }); else enter('innen', { link: 'innen:o' }); ready(); store(); }));
  }
  function drain() { const list = world.events; world.events = []; for (const e of list) { view.on(e, world); hear(e); } }

  /** Shown once each, the first one whenever the needle is still missing. */
  const HINTS: [key: string, test: (s: State) => boolean, text: string][] = [
    ['h0', (s) => !s.items.nadel, 'Zieh irgendwo auf dem Bild, um zu laufen'],
    ['h1', (s) => s.items.nadel, 'Der große Knopf schwingt die Nadel. Antippen geht auch überall.'],
    ['h3', (s) => s.items.nadel, 'Der Pfotenknopf rollt dich unter jedem Angriff durch'],
    ['h2', (s) => s.items.ahorn, 'Items liegen rund um den Nadelknopf'],
    ['h4', (s) => flag(s, 'boss:d1') > 0, 'Drei Hiebe hintereinander: der dritte trifft am härtesten'],
    ['h7', (s) => world.outdoors && dark(s.tod) > 0.8 && s.glow < GLOW_ALL, 'Es ist Nacht. Siehst du es leuchten? Lauf hin und fang das Glühwürmchen!'],
    ['h5', (s) => flag(s, 'schirm') > 0, 'Rolle über die Kante: die Pusteblume trägt dich drei Felder weit'],
    ['h6', (s) => flag(s, 'seen:d5:F') > 0, 'Im Wind kannst du jederzeit zur Seite abspringen: mit dem Pfotenknopf'],
  ];
  function hint() { if (wait || world.dream || world.race) return; const s = save.data, h = HINTS.find(([k, test]) => !hints.has(k) && !(k !== 'h0' && flag(s, k)) && test(s)); if (!h) return; hints.add(h[0]); if (h[0] !== 'h0') s.flags[h[0]] = 1; ui.toast(h[2], 4); }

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
      if (early) { if ((early.t -= dt) < 0) early = null; else if (world.hero.act === 'free' && early.ready?.() !== false) { const { run } = early; early = null; run(); } }
      const m = stick.read(), spaced = input.keys.has('Space') || input.keys.has('KeyJ');
      if (!spaced && !held && world.hero.charge > 0) world.release();
      world.step(dt, { x: m.x, y: m.y, held: held || spaced }); drain();
      if (mode !== 'play') return;
      ui.tick(world);
      if (Math.floor(clock * 4) !== Math.floor((clock - dt) * 4)) { if (world.outdoors && !world.race) explore(); if (world.hero.act !== 'dead' && !(wait && !world.boss && song === null)) music(tune()); }
      if (Math.floor(clock / 3) !== Math.floor((clock - dt) / 3)) hint();
      if ((saveIn -= dt) < 0) { saveIn = 5; if (world.outdoors) store(); }
    },
    render(alpha, dt) {
      const s = save.data, still = mode !== 'play' || !!stage;
      view.draw(world, still ? 1 : alpha, Math.min(dt, 0.05), { stick, hud: mode === 'play' && !stage, at: stage ?? undefined, goal: world.race ? gate() : world.outdoors ? target() : null, news: (who) => mode !== 'title' && news(who, s) });
    },
    pause: store,
    destroy() { stick.destroy(); view.r.destroy(); },
  };
  if (ctx.debug) Object.assign(game, { debug: { get world() { return world; }, get mode() { return mode; }, get state() { return save.data; }, enter: (id: string, at: { link: string } | { x: number; y: number }) => { curtain = wait = null; ui.close(); view.iris = 1; save.data.begun = true; if (world.state !== save.data) world = new World(save.data, makeArea); stage = null; enter(id, at); ready(); resume(); }, view, stick, input, bossDone, store, dream: (id: DreamId) => { awake = save.data.hp; world.sleepIn(id); world.events = []; view.enter(world); } } });
  return game;
};
export default create;
