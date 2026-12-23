import { Atlas, Renderer, pixelFont, type AtlasJson, type CreateGame, type Game, type Touch } from '@kit';
import atlasJson from './art/atlas.json';
import normalUrl from './art/atlas.n.png?url';
import colorUrl from './art/atlas.png?url';
import { FRESH, Progress } from './progress';
import { Bot, SKILLS } from './sim/bot';
import { EVENTS, FRIENDS, PLACES, dish, furniture, type FurnitureId, type PlaceId } from './sim/data';
import { CUP_LINE, Day, type DayEvent, type DaySetup, type DayState } from './sim/day';
import { freeSpot, placeable, type Placed } from './sim/room';
import { SONGS, play, type Sound } from './sound';
import { Pictures } from './ui/dom';
import { Ui, type Page } from './ui/ui';
import { inside, mid, type Box } from './view/layout';
import { View } from './view/view';

const create: CreateGame = async (ctx) => {
  const { audio, haptic, input } = ctx;
  const [atlas, font] = await Promise.all([Atlas.load(atlasJson as AtlasJson, colorUrl, normalUrl), pixelFont('Jersey', 14.5)]);
  const view = new View(new Renderer(ctx.canvas, atlas, font)), progress = new Progress(ctx.save('cafe', FRESH));
  const run = ctx.save<{ day: { setup: DaySetup; state: DayState } | null }>('tag', { day: null });
  const sound = (s: Sound, pitch = 0) => play(audio, s, pitch);

  let mode: 'title' | 'hub' | 'page' | 'edit' | 'play' | 'talk' = 'title', day!: Day, place: PlaceId = progress.data.place, purse = 0, saveIn = 0, wait = 0, after: (() => void) | null = null;
  let grip: { touch: Touch; what: 'cup' | 'bowl' | 'plate' | 'room' | 'item' | 'button'; i: number; angle: number; t: number; dx: number; dy: number } | null = null, pressed: string | null = null;
  let edit: { item: Placed; ok: boolean; skip: number } | null = null;

  const ui = new Ui(ctx.ui, {
    sound: (s) => sound(s), tick: () => haptic('tick'),
    enter() { const r = run.data.day; if (r) start(new Day(r.setup, r.state)); else if (!progress.data.seen.includes('intro')) intro(); else hub(); },
    open() { start(new Day(progress.setup())); },
    page, travel, changed: showRoom,
    reset() { progress.reset(); run.reset(); location.reload(); },
    edit: { pick, drop, store: stash, turn() { if (edit) { edit.item.flip = !edit.item.flip; check(); } }, cancel: stash },
  }, new Pictures(atlasJson as AtlasJson, colorUrl));

  /* ------------------------------------------------ rooms and menus */
  /** Outside opening hours a fresh, empty day stands in, so the view always has a room to draw. */
  function showRoom() { const s = progress.setup(); day = new Day({ ...s, day: 2, team: [] }); day.s.plan = []; place = progress.data.place; view.reset(); view.resize(ctx.view, day); }
  function title() { mode = 'title'; ctx.pausable(false); ui.hud(false); showRoom(); ui.title(progress, !!run.data.day); audio.play(SONGS.abend); }
  function intro() {
    mode = 'talk'; showRoom();
    ui.talk([{ who: 'nelke', text: 'Guten Morgen, Zimta! Hast du gut geschlafen? Die Tische stehen noch gerade.' }, { who: 'zimta', text: 'Mmmh. Ich habe von Zimt geträumt. Wohin kriechen wir heute?' }, { who: 'nelke', text: 'Erst mal nirgendwohin. Heute machen wir auf! Ein Café auf einem Schneckenrücken, das wird man uns nie glauben.' }, { who: 'zimta', text: 'Dann koch du den Kaffee. Ich halte still. Darin bin ich sehr gut.' }],
      () => { progress.data.seen.push('intro'); progress.write(); start(new Day(progress.setup())); });
  }
  function hub() { mode = 'hub'; edit = null; ctx.pausable(false); ui.hud(false); showRoom(); progress.keepGoals(); ui.hub(progress); audio.layer('voll', 0); audio.play(SONGS.abend); }
  function page(p: Page | null) {
    if (!p) return hub();
    mode = p === 'einrichten' ? 'edit' : 'page';
    if (p === 'einrichten') ui.shop(progress, null); else ui[p](progress);
  }
  function travel(to: PlaceId) {
    const fresh = progress.next === to;
    if (!progress.travel(to)) return;
    mode = 'talk'; place = to; sound('crawl');
    ui.crawl(to, () => { sound('won'); showRoom(); ui.talk(fresh ? [{ who: 'nelke', text: PLACES[to].arrival }, { who: 'zimta', text: to === 'sterne' ? 'Hier wollte ich immer hin. Danke, dass du mitgekommen bist.' : 'Hier riecht es nach neuen Rezepten.' }] : [{ who: 'zimta', text: 'Den Weg kenne ich noch. Da vorn ist meine alte Schleimspur.' }], hub); });
  }

  /* ------------------------------------------------ furnishing */
  function check() { if (edit) edit.ok = placeable(progress.data.room, edit.item) === 'ok'; }
  function pick(id: FurnitureId) {
    const { room, store } = progress.data;
    store[id] = Math.max(0, (store[id] ?? 1) - 1);
    edit = { item: freeSpot(room, id) ?? { id, x: 0, y: 0 }, ok: true, skip: -1 }; check(); sound('lift'); ui.shop(progress, id);
  }
  function lift(i: number) { const { room } = progress.data, item = room.items[i]; room.items.splice(i, 1); edit = { item: { ...item }, ok: true, skip: -1 }; showRoom(); check(); sound('lift'); haptic('tick'); ui.shop(progress, item.id); }
  function drop() {
    if (!edit?.ok) return false;
    progress.data.room.items.push(edit.item); edit = null; progress.keepGoals(); progress.write(); sound('place'); haptic('bump'); showRoom(); ui.shop(progress, null); return true;
  }
  function stash() { if (!edit) return; const { store } = progress.data, { id } = edit.item; store[id] = (store[id] ?? 0) + 1; edit = null; progress.write(); showRoom(); ui.shop(progress, null); }
  /** A lifted chair must never get lost, even when the tab is closed right now. */
  function rescue() { if (!edit) return; const d = progress.data; d.store[edit.item.id] = (d.store[edit.item.id] ?? 0) + 1; progress.write(); d.store[edit.item.id]!--; }

  /* ------------------------------------------------ a day */
  function start(d: Day) {
    day = d; place = d.setup.place; mode = 'play'; after = null; saveIn = 5; purse = Math.round(d.s.stats.sales + d.s.stats.tips) - d.s.coins.reduce((a, b) => a + b, 0) - d.s.guests.reduce((n, g) => n + g.pays, 0);
    view.reset(); view.resize(ctx.view, day); ui.close(); ui.hud(true); ctx.pausable(true); input.release();
    audio.layer('voll', 0); audio.play(SONGS[place]);
    if (d.s.time === 0) { sound('bell'); ui.toast(d.setup.day === 1 ? 'Der allererste Tag!' : EVENTS[d.setup.event].name); }
    store();
  }
  function store() { if (mode === 'play' && !day.s.over) { run.data.day = { setup: day.setup, state: day.snapshot() }; run.write(); } else if (mode === 'edit') rescue(); }
  function evening() {
    const { setup, s } = day, r = progress.finish(s.stats);
    run.data.day = null; run.write(); mode = 'talk'; ctx.pausable(false); ui.hud(false); input.release(); audio.layer('voll', 0); audio.play(SONGS.abend); sound(r.level > r.levelBefore ? 'level' : 'won');
    const steps: ((next: () => void) => void)[] = [];
    for (const h of r.hearts) {
      steps.push((next) => { sound('heart'); ui.talk([{ who: h.kind, text: FRIENDS[h.kind].lines[h.heart - 1] }], next); });
      if (h.gift) { const g = h.gift; steps.push((next) => { sound('won'); ui.gift(g, FRIENDS[h.kind].name, next); }); }
    }
    if (setup.day === 1) steps.push((next) => ui.talk([{ who: 'nelke', text: 'Geschafft! Unsere ersten Gäste sind satt. Von den Talern können wir das Café größer und schöner machen.' }, { who: 'zimta', text: 'Und wenn hier alle glücklich sind, kriechen wir weiter. Ich kenne da einen Strand.' }], next));
    if (place === 'sterne' && !progress.data.ended && progress.goals().every((g) => g.done)) { progress.data.ended = true; progress.write(); steps.push((next) => ui.talk([{ who: 'zimta', text: 'Weißt du noch, unser erster Kaffee? Er war ein bisschen übergelaufen.' }, { who: 'nelke', text: 'Und jetzt sitzt die halbe Welt bei uns und kleckert auf den Teppich.' }, { who: 'zimta', text: 'Ich glaube, ich bin angekommen. Aber mach ruhig morgen wieder auf. Ich halte still.' }], next)); }
    ui.result(progress, setup, s.stats, r, () => { showRoom(); const go = () => { const f = steps.shift(); if (f) f(go); else hub(); }; go(); });
  }
  ctx.pauseAction('Tag beenden', () => { if (mode === 'play' && !day.s.over) { day.s.plan = []; day.s.guests = []; day.s.coins.fill(0); day.s.over = true; evening(); } });

  function hear(e: DayEvent) {
    switch (e.t) {
      case 'door': sound('bell'); break;
      case 'order': sound('order'); break;
      case 'start': sound(e.st === 'eisen' ? 'sizzle' : e.st === 'tasse' ? 'pour' : 'dough'); break;
      case 'done': sound(e.plate.q === 3 ? 'perfect' : 'ok', e.plate.q === 3 ? Math.min(7, day.s.streak % 8) : 0); if (!e.by && e.plate.q === 3) haptic('bump'); break;
      case 'golden': sound('golden'); break;
      case 'flip': sound('flip'); haptic('tick'); break;
      case 'burnt': sound('burnt'); break;
      case 'spill': sound('spill'); haptic('thud'); break;
      case 'top': sound('top'); break;
      case 'serve': sound('serve'); break;
      case 'served': sound('yum', e.mood * 2 - 4); break;
      case 'collect': purse += e.coins; sound('coin'); break;
      case 'angry': sound('angry'); haptic('thud'); break;
      case 'magicReady': sound('ready'); break;
      case 'magic': sound('magic'); haptic('cheer'); break;
      case 'closing': sound('close'); ui.toast('Tür zu! Noch die letzten Gäste'); break;
      case 'over': wait = 0.9; after = evening; break;
      case 'toss': sound('toss'); break;
      case 'nope': sound('nope'); if (e.why === 'tray') ui.toast('Die Theke ist voll'); else if (e.why === 'match' && !day.s.tray.includes(null)) ui.toast('Teller gedrückt halten, um ihn wegzuräumen'); break;
    }
  }
  function drain() { const list = day.events; day.events = []; for (const e of list) { view.on(e, day); if (mode === 'play') hear(e); } }

  /* ------------------------------------------------ thumb */
  const angleTo = (t: Touch, b: Box) => { const m = mid(b); return Math.atan2((t.y - m.y) * 1.5, t.x - m.x); };
  const hold = (touch: Touch, what: NonNullable<typeof grip>['what'], i = 0, o: Partial<NonNullable<typeof grip>> = {}) => { touch.owner = 'cafe'; grip = { touch, what, i, angle: 0, t: 0, dx: 0, dy: 0, ...o }; };
  function sweep(x: number, y: number) { const c = view.seatNear(x, y, day, (i) => day.s.coins[i] > 0); return c >= 0 && day.collect(c); }

  const offs = [
    input.on('down', (t) => {
      if (mode === 'edit') {
        const at = view.toTile(t.x, t.y);
        if (edit) { hold(t, 'item', 0, { dx: edit.item.x - at.x, dy: edit.item.y - at.y }); return; }
        const { items } = progress.data.room, hit = (p: Placed) => { const f = furniture(p.id); return f.at === 'wall' ? at.y < 0 && at.y > -2.6 && at.x >= p.x && at.x < p.x + f.w : at.x >= p.x && at.x < p.x + f.w && at.y >= p.y - (f.at === 'floor' ? 0.7 : 0) && at.y < p.y + f.d; };
        const order = items.map((p, i) => ({ p, i })).filter((x) => hit(x.p)).sort((a, b) => Number(furniture(b.p.id).at === 'floor') - Number(furniture(a.p.id).at === 'floor') || b.p.y - a.p.y)[0];
        if (order) lift(order.i);
        return;
      }
      if (mode !== 'play' || day.s.over || (grip && input.touches.has(grip.touch.id))) return quick(t);
      const { l } = view, { s } = day;
      for (const st of ['tasse', 'ofen', 'eisen', 'schuessel'] as const) {
        const a = l.stations[st];
        if (!inside(a.box, t.x, t.y, 1)) continue;
        const chip = a.chips.find((c) => inside(c.box, t.x, t.y, 2));
        if (chip) {
          pressed = `chip-${chip.id}`; haptic('tick');
          const ok = day.press(chip.id);
          hold(t, ok && st === 'tasse' ? 'cup' : ok && st === 'schuessel' ? 'bowl' : 'button', 0, { angle: angleTo(t, a.machine) });
        } else if (st === 'tasse') { if (s.cup) { day.hold(); hold(t, 'cup'); } }
        else if (st === 'schuessel') { if (s.bowl) { if (s.bowl.turns >= s.bowl.need) day.finishBowl(); else hold(t, 'bowl', 0, { angle: angleTo(t, a.machine) }); } }
        else machine(st, t.x);
        return;
      }
      if (inside(l.chef, t.x, t.y)) { hold(t, 'button'); if (s.flow >= 1) day.castMagic(); else ui.toast('Perfekte Teller füllen Nelkes Zimtzauber'); return; }
      if (quick(t)) return;
      const plate = l.plates.findIndex((b) => inside(b, t.x, t.y, 1));
      if (plate >= 0) { if (s.tray[plate]) hold(t, 'plate', plate); return; }
      if (t.y < l.kitchen.y || (!l.portrait && t.x < l.kitchen.x)) { hold(t, 'room'); room(t); }
    }),
    input.on('move', (t) => {
      if (!grip || grip.touch !== t) return;
      if (grip.what === 'bowl') { const a = angleTo(t, view.l.stations.schuessel.machine), d = Math.atan2(Math.sin(a - grip.angle), Math.cos(a - grip.angle)); grip.angle = a; if (day.s.bowl) { day.stir(d / (Math.PI * 2)); sound('stir'); } }
      else if (grip.what === 'room') sweep(t.x, t.y);
      else if (grip.what === 'item' && edit) {
        const at = view.toTile(t.x, t.y), f = furniture(edit.item.id), { room: r } = progress.data, x = Math.round(Math.max(0, Math.min(r.w - f.w, at.x + grip.dx))), y = f.at === 'wall' ? 0 : Math.round(Math.max(0, Math.min(r.d - f.d, at.y + grip.dy)));
        if (x !== edit.item.x || y !== edit.item.y) { edit.item.x = x; edit.item.y = y; check(); haptic('tick'); }
      }
    }),
    input.on('up', (t) => {
      if (!grip || grip.touch !== t) return;
      const g = grip; grip = null; pressed = null;
      if (g.what === 'cup') day.release();
      if (g.what === 'plate' && g.t < 0.5 && mode === 'play') day.serve(g.i);
    }),
    input.on('key', (k) => {
      if (k === 'Escape') return void ui.onBack?.();
      if (mode !== 'play') return;
      if (k === 'Space') day.castMagic();
      const n = k.startsWith('Digit') ? Number(k.slice(5)) - 1 : -1;
      if (day.s.tray[n]) day.serve(n);
    }),
  ];
  /** Things a second thumb may do while the first one pours or stirs. */
  function quick(t: Touch): boolean {
    if (mode !== 'play' || day.s.over) return false;
    const { l } = view, jar = l.jars.find((j) => inside(j.box, t.x, t.y));
    if (jar) { pressed = `jar-${jar.id}`; day.top(jar.id); haptic('tick'); if (!grip) hold(t, 'button'); return true; }
    const slip = view.slips_.find((x) => inside(x.box, t.x, t.y));
    if (slip) { day.serveGuest(slip.id); return true; }
    if (grip) { const p = l.plates.findIndex((b) => inside(b, t.x, t.y, 1)); if (p >= 0) return day.serve(p); for (const st of ['ofen', 'eisen'] as const) if (inside(l.stations[st].machine, t.x, t.y)) { machine(st, t.x); return true; } if (t.y < l.kitchen.y) { room(t); return true; } }
    return false;
  }
  /** Takes what is ready, preferring the slot under the thumb. Raw dough only answers when nothing is done. */
  function machine(st: 'ofen' | 'eisen', x: number) {
    const row = st === 'ofen' ? day.s.oven : day.s.iron, near = row.map((o, i) => ({ o, i, d: Math.abs(view.slotAt(st, i, day).x - x) })).filter((q) => q.o).sort((a, b) => a.d - b.d);
    const best = near.find((q) => day.done(q.o!, st) !== null) ?? near[0];
    if (best) (st === 'ofen' ? day.tapOven(best.i) : day.tapIron(best.i));
  }
  function room(t: Touch) {
    if (sweep(t.x, t.y)) return;
    const seat = view.seatNear(t.x, t.y, day, (i) => day.s.guests.some((g) => g.seat === i && g.phase === 'wait'), 22), g = day.s.guests.find((q) => q.seat === seat && q.phase === 'wait');
    if (seat >= 0 && g) day.serveGuest(g.id);
  }

  /* ------------------------------------------------ lessons */
  /** One thing at a time: what a new player should do right now, and where. */
  function lesson(): { text: string; at: { x: number; y: number } | null } | null {
    const { s, setup } = day, { l } = view, seen = progress.data.seen, first = setup.day === 1, know = (k: string) => seen.includes(k);
    const at = (b: Box | undefined) => (b ? mid(b) : null), chip = (id: string) => at(Object.values(l.stations).flatMap((a) => a.chips).find((c) => c.id === id)?.box);
    if (s.cup && (first || !know('cup'))) return s.cup.fill >= CUP_LINE ? { text: 'Loslassen!', at: null } : { text: s.cup.held ? 'Halten bis zum grünen Strich …' : 'Noch mal halten', at: s.cup.held ? null : chip(s.cup.dish) };
    const iron = s.iron.findIndex((o) => o && day.done(o, 'eisen') !== null); if (iron >= 0 && !know('eisen')) return { text: s.iron[iron]!.side ? 'Fertig! Herausholen' : 'Jetzt wenden', at: view.slotAt('eisen', iron, day) };
    if (s.bowl && !know('bowl')) return { text: 'Mit dem Daumen im Kreis rühren', at: null };
    if (first) { const o = s.oven.findIndex((x) => x && day.done(x, 'ofen') !== null); if (o >= 0) return { text: 'Goldbraun! Schnell antippen', at: view.slotAt('ofen', o, day) }; }
    for (const [i, g] of day.assignment()) { const p = s.tray[i]!, t = g.tops.find((x) => !p.tops.includes(x)); if (t && !know('top')) return { text: 'Da fehlt noch etwas obendrauf', at: at(l.jars.find((j) => j.id === t)?.box) }; if (!t && first) return { text: 'Teller antippen zum Servieren', at: mid(l.plates[i]) }; }
    if (first) { const c = s.coins.findIndex((n) => n > 0); if (c >= 0) { const q = view.tile(day.seats[c].px, day.seats[c].py); return { text: 'Taler einsammeln, dann ist der Platz frei', at: { x: q.x, y: q.y - 8 } }; } }
    if (s.flow >= 1 && !know('zauber')) return { text: 'Zimtzauber bereit! Nelke antippen', at: mid(l.chef) };
    for (const g of day.waiting()) if (day.missing(g.dish)) { const st = dish(g.dish).station; if (first && !(st === 'ofen' && s.oven.some(Boolean))) return { text: st === 'tasse' ? 'Kaffee: gedrückt halten' : 'Ab in den Ofen: antippen', at: chip(g.dish) }; if (st === 'eisen' && !know('eisen') || st === 'schuessel' && !know('bowl')) return { text: st === 'eisen' ? 'Neu: das Waffeleisen' : 'Neu: die Rührschüssel', at: chip(g.dish) }; }
    return first && s.oven.some(Boolean) ? { text: 'Gleich ist es goldbraun …', at: null } : null;
  }
  function learned() {
    const { stats } = day.s, add = (k: string, ok: boolean) => { if (ok && !progress.data.seen.includes(k)) progress.data.seen.push(k); }, n = (st: string) => Object.entries(stats.dishes).reduce((a, [d, c]) => a + (dish(d as keyof typeof stats.dishes).station === st ? c! : 0), 0);
    add('cup', n('tasse') > 2); add('eisen', n('eisen') > 1); add('bowl', n('schuessel') > 1); add('top', stats.tops > 2); add('zauber', stats.magic > 0);
  }

  // Room and kitchen need about 372 pixels of height when stacked, so a squat tablet shows more of them.
  let short = 210;
  const offView = ctx.view.onResize((v) => {
    const { clientWidth: w, clientHeight: h } = ctx.ui, want = h >= w * 1.05 ? Math.max(210, Math.round((372 * w) / h)) : 210;
    if (want !== short) { short = want; return v.configure({ short }); }
    if (day) view.resize(v, day);
  });
  view.onCoin = () => ui.bump();
  let bot: Bot | null = null, hint: { x: number; y: number } | null = null, pourIn = 0;
  title();

  const game: Game & { debug?: unknown } = {
    update(dt) {
      if (mode !== 'play') return;
      if (grip) { grip.t += dt; if (grip.what === 'plate' && grip.t > 0.55) { day.toss(grip.i); grip = null; } }
      bot?.step(day, dt); day.step(dt);
      if (day.s.cup?.held && (pourIn -= dt) < 0) { pourIn = 0.1; sound('pour', day.s.cup.fill * 14); }
      drain(); learned();
      if (after && (wait -= dt) <= 0) { const f = after; after = null; f(); return; }
      const tip = day.s.over ? null : lesson(); hint = tip?.at ?? null; ui.tip(tip?.text ?? null, Math.round((view.l.H - view.l.kitchen.y + 8) * ctx.view.css));
      ui.tick(purse, day.s.time / day.s.length, day.setup.day);
      audio.layer('voll', day.s.guests.length > 2 || day.s.magic > 0 ? 1 : 0);
      if ((saveIn -= dt) < 0) { saveIn = 5; store(); }
    },
    render(_alpha, dt) {
      const covered = mode === 'hub' || mode === 'edit' ? (view.l.portrait ? ui.board / ctx.view.css : 0) : mode === 'talk' && view.l.portrait ? 150 / ctx.view.css : mode === 'title' ? view.l.H * 0.2 : 0;
      view.draw({ day, place, mode: mode === 'play' ? 'play' : mode === 'title' || ctx.ui.querySelector('.cz-crawl') ? 'world' : 'room', covered, edit, pressed, hold: grip?.what === 'plate' && grip.t > 0.15 ? { plate: grip.i, t: grip.t } : null, hint: mode === 'play' ? hint : null }, Math.min(dt, 0.05));
    },
    pause: store,
    destroy() { offView(); offs.forEach((f) => f()); view.r.destroy(); },
  };
  if (ctx.debug) Object.assign(game, { debug: { progress, view, ui, get day() { return day; }, get mode() { return mode; }, hub, page, start, evening, travel, lesson, bot: (on: boolean, skill: keyof typeof SKILLS = 'casual') => { bot = on ? new Bot(SKILLS[skill]) : null; } } });
  return game;
};
export default create;
