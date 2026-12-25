import { Atlas, Renderer, hash2, pixelFont, type AtlasJson, type CreateGame, type Game } from '@kit';
import atlasJson from './art/atlas.json';
import colorUrl from './art/atlas.png?url';
import normalUrl from './art/atlas.n.png?url';
import { BOONS, CAPS, CUPS, HELPS } from './data/laden';
import { TREAT, isTreat } from './data/leckereien';
import { LEVELS } from './data/levels';
import { STUBE } from './data/stube';
import { AFTER, BEFORE, CHAT, FINALE, NAMES, type Who } from './data/talk';
import { mirrored, type LevelDef } from './sim/level';
import { World, type Ev, type Help } from './sim/world';
import { SONGS, play as sing } from './sound';
import { ALL, FRESH, QUICK, UNSEEN, goal, isOpen, today, type State } from './state';
import { useArt } from './ui/bits';
import { INGREDIENTS, Ui } from './ui/ui';
import './ui/ui.css';
import { Controls } from './view/controls';
import { View, type Extra } from './view/view';

type Mode = 'den' | 'play' | 'card';
type Night = LevelDef & { tier: number; time: number };
const S = Math.PI / 2;
/** Who sits where in the restaurant. */
const GUESTS: Extra[] = [{ sheet: 'webel', x: 78, y: 45 }, { sheet: 'flusi', x: 62, y: 106, phase: 0.4 }, { sheet: 'ohrwin', x: 152, y: 108, phase: 0.2 }, { sheet: 'lumi', x: 145, y: 158, phase: 0.7 }];
const PARTY: Extra[] = [
  { sheet: 'nachtisch', x: 97, y: 172 }, { sheet: 'katze', x: 60, y: 194, heading: 0.4 }, { sheet: 'robo', x: 126, y: 212, heading: -S }, { sheet: 'dackel', x: 156, y: 196, heading: Math.PI }, { sheet: 'papagei', x: 180, y: 128, heading: S }, { sheet: 'geist', x: 34, y: 140, heading: 0, phase: 0.5 }, { sheet: 'zwerg', x: 184, y: 182, heading: S },
];

const create: CreateGame = async (ctx) => {
  const { audio, haptic, input } = ctx;
  const [atlas, font] = await Promise.all([Atlas.load(atlasJson as AtlasJson, colorUrl, normalUrl), pixelFont('Jersey', 13), document.fonts.load('600 20px "Pixelify Sans Variable"').catch(() => null)]);
  await useArt(atlas, ctx.ui);
  const view = new View(new Renderer(ctx.canvas, atlas, font), atlas), save = ctx.save<State>('bommel', FRESH), s = () => save.data, store = () => save.write();
  const den = new World(STUBE); Object.assign(den.hero, { x: 97, y: 134, px: 97, py: 134, h: S });
  let mode: Mode = 'den', world = den, talking = false, saveIn = 6, over = 0, slow = 1, steps = 0, curtain = 1, nights: Night[] | null = null, spoken = 0;
  let last: (() => void) | null = null;
  const night = () => mode !== 'den' && !LEVELS.includes(world.def);
  const controls = new Controls(input, ctx.view, () => mode === 'play' && !over);
  const sound = (k: string, pitch?: number) => sing(audio, k, pitch);

  const ui: Ui = new Ui(ctx.ui, {
    sound, tick: () => haptic('tick'), play: (l) => begin(l), night: (day) => { s().run = { seed: day ? today() * 97 + 31 : 1 + Math.floor(Math.random() * 1e6), day: day ? today() : -1, n: 0, hearts: 3, score: 0, helps: [], pick: null }; store(); void nightOn(); },
    nightOn: () => void nightOn(), giveUp: () => dawn(), boon: (id) => { const r = s().run!; if (id === 'herz') r.hearts++; else r.helps.push(id as Help); r.pick = null; store(); void nightOn(); },
    title: () => title(), home: () => ui.house(), again: () => resume(),
    buy: (what, id) => { const d = s(), price = what === 'cap' ? CAPS.find((c) => c.id === id)!.price : what === 'cup' ? CUPS[Number(id)].price : HELPS.find((q) => q.id === id)!.price; if (d.crumbs < price) return false; d.crumbs -= price; if (what === 'cap') d.caps.push(id); else if (what === 'cup') d.cups.push(Number(id)); else d.helps.push(id as Help); haptic('cheer'); store(); return true; },
    wear: (what, id) => { const d = s(); if (what === 'cap') d.cap = id!; else if (what === 'cup') d.cup = Number(id); else d.help = id as Help | null; dress(); store(); },
  }, s);
  const dress = () => { view.held.wear(s().cap); view.cup = s().cup; };
  controls.bindCup(ui.cup); controls.bindSpit(ui.spit); ui.leave.onclick = () => { if (mode === 'play' && !over && world.atHome && world.served) finish(); };

  /* ------------------------------------------------------------ places */
  function calm(m: Mode) { mode = m; over = 0; ctx.pausable(false); input.release(); controls.release(); ui.play(false); }
  function room(w: World, look?: number) { world = w; w.events = []; view.enter(w, look); curtain = 1; }
  function toDen() { calm('den'); if (world !== den) room(den, 6); tune(); }
  function title() { toDen(); ui.title(s().open ? LEVELS.find((l) => l.id === s().open!.id)?.name ?? null : null); }
  function run() { mode = 'play'; over = 0; slow = 1; input.release(); controls.release(); ui.play(true); ctx.pausable(true); tune(); }
  function tune() { audio.layer('huh', 0); audio.layer('jagd', 0); audio.play(SONGS[mode === 'den' ? 6 : world.def.floor]); }
  const say = (key: string, lines: [Who, string][] | undefined, then: () => void) => { if (!lines || s().talks.includes(key)) { then(); return; } toDen(); talking = true; ui.talk(lines, () => { talking = false; s().talks.push(key); store(); then(); }); };

  /* ------------------------------------------------------------ flats of the story */
  function begin(l: LevelDef) {
    s().open = null;
    say(`v-${l.id}`, BEFORE[l.id], () => { room(new World(l, s().help ? [s().help!] : [])); run(); ui.toast(l.name, 2); keep(); });
  }
  function resume() {
    const o = s().open, l = o && LEVELS.find((q) => q.id === o.id);
    if (!l) { title(); return; }
    try { room(new World(l, o.help ? [o.help] : []).restore(o.world)); } catch { begin(l); return; }
    run(); ui.toast(l.name, 1.6);
  }
  function keep() { if (mode === 'play' && !over && !night()) s().open = { id: world.def.id, help: world.helps[0] ?? null, world: structuredClone(world.plain()) }; store(); }

  /** Everybody waves for a moment, then the slip with the stars. */
  function finish() { over = 1.15; ctx.pausable(false); controls.release(); input.release(); sound('feier'); haptic('cheer'); audio.layer('huh', 0); audio.layer('jagd', 0); ui.tip(''); }
  function finished() {
    const w = world, d = s(), got = w.treats.filter((t) => t.state === 'zuhause').map((t) => t.id); let worth = 0;
    for (const id of got) if (isTreat(id)) { d.book[id] = (d.book[id] ?? 0) + 1; worth += TREAT[id][2]; }
    if (night()) { nightDone(got.length); return; }
    const id = w.def.id, old = d.done[id], bits = (w.cleared ? ALL : 0) | (w.seen ? 0 : UNSEEN) | (w.time <= goal(id) ? QUICK : 0), fresh = [1, 2, 4].filter((b) => bits & b && !((old?.s ?? 0) & b)).length;
    const crumbs = (old ? Math.ceil(worth / 3) : worth) + fresh * 5, record = !!old && w.time < old.best;
    d.done[id] = { s: (old?.s ?? 0) | bits, best: Math.min(old?.best ?? 1e9, w.time) }; d.crumbs += crumbs; d.open = null; store();
    calm('card'); ui.result({ def: w.def, stars: bits, before: old?.s ?? 0, time: w.time, crumbs, seen: w.seen, caught: w.caught, left: w.treats.filter((t) => t.state !== 'zuhause').length, items: got, record }, () => after(w.def));
  }
  /** The guests have something to say, an ingredient goes on the shelf, and on it goes. */
  function after(l: LevelDef) {
    const d = s(), i = LEVELS.indexOf(l), done = `n-${l.id}`, first = !d.talks.includes(done);
    const on = () => { const q = LEVELS[i + 1]; toDen(); if (q && l.id[1] !== '5' && isOpen(d, i + 1)) ui.brief(q); else title(); };
    const shelf = () => { if (l.id[1] !== '5' || !first) { on(); return; } toDen(); d.talks.push(done); store(); ui.found(INGREDIENTS[l.floor], l.floor + 1, l.id === 'f5' ? () => { d.ended = true; toDen(); say('finale', FINALE, party); } : on); };
    say(`h-${l.id}`, AFTER[l.id], shelf);
  }
  function party() { title(); sound('feier'); haptic('cheer'); for (let k = 0; k < 6; k++) view.on({ t: k % 2 ? 'knopf' : 'lochraus', x: 50 + k * 22, y: 110 + (k % 3) * 24 }); ui.toast('Alles Gute zum Hundertsten, Oma Webel!', 6); }

  /* ------------------------------------------------------------ night shift */
  const tier = (n: number) => Math.min(4, Math.floor(n / 2));
  async function nightOn() {
    const r = s().run; if (!r) { title(); return; }
    nights ??= (await import('./data/naechte.json')).default as unknown as Night[];
    if (r.pick) { offer(0); return; }
    const own = nights.filter((q) => q.tier === tier(r.n)), pick = own[(Math.floor(hash2(r.seed, 3) * own.length) + r.n * 7) % own.length], def = hash2(r.seed, r.n, 5) > 0.5 ? mirrored(pick) : pick;
    room(new World({ ...def, id: `nacht${r.n}`, name: `Wohnung ${r.n + 1}` }, r.helps)); run(); ui.toast(`Wohnung ${r.n + 1}`, 2);
  }
  const nightGoal = () => Math.ceil(((world.def as Night).time ?? 40) * 1.5 + 12);
  function nightDone(got: number) {
    const r = s().run!, spare = Math.max(0, Math.min(40, Math.round((nightGoal() - world.time) / 2))), gain = 50 + tier(r.n) * 30 + got * 10 + (world.seen ? 0 : 40) + spare;
    r.score += gain; r.n++;
    const pool = BOONS.filter((b) => (b.id === 'herz' ? r.hearts < 5 : !r.helps.includes(b.id))).map((b, i) => ({ id: b.id, k: hash2(r.seed, r.n * 13 + i, 8) })).sort((a, b) => a.k - b.k);
    r.pick = pool.slice(0, 3).map((b) => b.id); if (!r.pick.length) r.pick = null;
    store(); if (r.pick) offer(gain); else void nightOn();
  }
  function offer(gain: number) { const r = s().run!; calm('card'); ui.boons(r.pick!, { n: r.n, score: r.score, gain, hearts: r.hearts }); }
  function dawn() {
    const d = s(), r = d.run; if (!r) { title(); return; }
    const q = d.night, record = r.score > q.best, crumbs = Math.round(r.score / 25);
    q.best = Math.max(q.best, r.score); q.far = Math.max(q.far, r.n); if (r.day >= 0) { q.dayBest = q.day === r.day ? Math.max(q.dayBest, r.score) : r.score; q.day = r.day; }
    d.crumbs += crumbs; d.run = null; store(); toDen(); sound(record ? 'feier' : 'abladen');
    ui.dawn({ n: r.n, score: r.score, record: record && r.score > 0, crumbs, day: r.day >= 0 }, title, () => ui.night());
  }

  ctx.pauseAction('Von vorn', () => { if (mode !== 'play' || over) return; if (night()) { ui.toast('In der Nachtschicht gibt es kein Zurück'); return; } begin(world.def); });
  ctx.pauseAction('Zum Restaurant', () => { if (mode !== 'play' || over) return; keep(); title(); });

  /* ------------------------------------------------------------ what happened */
  /** Hints keep to the half of the screen where Bommel is not. */
  const high = () => world.hero.y - view.camY < ctx.view.height * 0.5;
  function hear(e: Ev) {
    switch (e.t) {
      case 'tipp!': ui.tip(e.id!, 7, high()); sound('count'); break;
      case 'mampf': sound('mampf', Math.min(7, e.n ?? 1)); haptic('tick'); break;
      case 'laut': case 'becher': case 'becherweg': if (e.t !== 'laut') { sound(e.t); haptic('tick'); } break;
      case 'abladen': sound('abladen'); haptic('cheer'); if (world.served && !world.cleared) ui.tip('Bestellung fertig! Du kannst Feierabend machen oder noch den Rest holen.', 5, high()); keep(); break;
      case 'gesehen': sound('gesehen'); haptic('bump'); if (e.k === 'katze') sound('miau'); break;
      case 'erwischt': sound('erwischt'); haptic('thud'); if (night() && s().run) { s().run!.hearts--; store(); } break;
      case 'zurueck': sound('zurueck'); if (night() && s().run && s().run!.hearts <= 0) last = dawn; else if (world.caught === 1) ui.tip('Erwischt und vor die Tür gesetzt. Was in den Backen war, liegt wieder an seinem Platz.', 5, high()); break;
      case 'knopf': case 'tuer': case 'klick': case 'sturz': sound(e.t); haptic('bump'); break;
      default: sound(e.t);
    }
  }
  function drain() { const list = world.events; world.events = []; for (const e of list) { view.on(e); hear(e); } }

  const guests = (): Extra[] => { const d = s(), list = d.ended ? [...GUESTS, ...PARTY] : [...GUESTS]; Object.assign(den.hero, d.ended ? { x: 114, y: 184 } : { x: 97, y: 134 }); INGREDIENTS.forEach((id, i) => { if (d.talks.includes(`n-${'abcdef'[i]}5`) && !d.ended) list.push({ sheet: 'lecker', treat: id, x: 58 + i * 13, y: 57 }); }); return list; };
  let extras = guests();
  input.on('tap', (t) => {
    if (mode !== 'den' || talking || !ctx.ui.querySelector('.nt-title')) return;
    const x = t.x + view.camX, y = t.y + view.camY, g = extras.filter((e) => CHAT[e.sheet] && Math.hypot(e.x - x, e.y - 14 - y) < 24).sort((a, b) => Math.hypot(a.x - x, a.y - 14 - y) - Math.hypot(b.x - x, b.y - 14 - y))[0];
    if (!g) { if (Math.hypot(den.hero.x - x, den.hero.y - 10 - y) < 22) { sound('fiep'); view.on({ t: 'fiep', x: den.hero.x, y: den.hero.y }); } return; }
    const l = CHAT[g.sheet]; ui.toast(`${NAMES[g.sheet as Who]}: ${l[spoken++ % l.length]}`, 4.5); sound('talk', g.sheet === 'webel' ? -3 : 5); haptic('tick');
  });
  input.on('key', (k) => { if (ui.onKey) ui.onKey(k); else if (k === 'Enter' && !ui.leave.hidden) ui.leave.click(); });
  const offView = ctx.view.onResize((v) => { view.safe = { top: v.safe.top, right: v.safe.right, bottom: v.safe.bottom, left: v.safe.left }; view.css = v.css; });
  dress(); view.enter(den, 6); title();

  const game: Game & { debug?: unknown } = {
    update(dt) {
      if (over > 0) { over -= dt; if (over <= 0) { over = 0; finished(); } return; }
      if (mode !== 'play') return;
      const aiming = controls.pull && (controls.pull.x ** 2 + controls.pull.y ** 2 > 200) && (world.hero.cheeks.length > 0 || world.marbles > 0);
      slow += ((aiming ? 0.35 : 1) - slow) * Math.min(1, dt * 12); if (slow > 0.99) slow = 1;
      world.step(dt * slow, controls.read(world.hero)); steps++; drain();
      if (last) { const f = last; last = null; f(); return; }
      let huh = 0, hunt = 0; for (const g of world.guards) { if (g.mood === 'jagt' || g.mood === 'ruft') hunt = 1; else if (g.mood !== 'ruhig' && g.mood !== 'aus') huh = 1; }
      audio.layer('huh', hunt || huh); audio.layer('jagd', hunt);
      if (world.cleared && !world.hero.grabbed) { finish(); return; }
      if ((saveIn -= dt) < 0) { saveIn = 6; keep(); }
    },
    render(alpha, dt) {
      dt = Math.min(dt, 0.05); ui.frame(dt); curtain = Math.max(0, curtain - dt * 3.2);
      const on = mode === 'play', w = world, h = w.hero;
      ctx.ui.classList.toggle('aim', !!controls.pull);
      // A page covers everything, so nothing needs drawing behind it.
      if (!on && ctx.ui.querySelector('.nt-page')) return;
      if (on) {
        const floor = LEVELS.indexOf(w.def);
        ui.state({ treats: w.treats, cheeks: h.cheeks.map((n) => w.treats[n].id), marbles: w.marbles, cup: h.cup, cupArt: s().cup, home: w.atHome, served: w.served && !over, time: w.time, seen: w.seen > 0, quick: night() ? nightGoal() : goal(w.def.id), hearts: night() ? s().run?.hearts ?? 0 : undefined, canCup: night() || floor >= 2 });
      } else extras = guests();
      const p = on && !over && controls.pull && (h.cheeks.length || w.marbles) && !h.grabbed ? controls.aimed() : null, aim = p && (p.x || p.y ? { x: h.x + p.x, y: h.y + p.y } : { x: h.x + Math.cos(h.h) * 66, y: h.y + Math.sin(h.h) * 66 });
      view.draw(w, dt, on && !over ? alpha : 1, on ? { hud: !over, aim, stick: over ? null : controls.base, pose: over ? 'cheer' : null, fade: curtain } : { hud: false, aim: null, focus: { x: 104, y: 121, above: ui.above }, extras, below: ui.height, pose: 'idle', fade: curtain });
    },
    pause: keep,
    destroy() { offView(); controls.destroy(); view.destroy(); },
  };
  if (ctx.debug) Object.assign(game, { debug: { get world() { return world; }, get mode() { return mode; }, get state() { return save.data; }, get steps() { return steps; }, get over() { return over; }, view, controls, ui, begin, title, after, finish, dawn, nightOn, store, go(id: string) { s().talks.push(`v-${id}`); begin(LEVELS.find((l) => l.id === id)!); } } });
  return game;
};
export default create;
