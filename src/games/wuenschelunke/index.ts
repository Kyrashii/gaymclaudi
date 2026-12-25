import { Atlas, Renderer, pixelFont, type AtlasJson, type CreateGame, type Game } from '@kit';
import atlasJson from './art/atlas.json';
import colorUrl from './art/atlas.png?url';
import normalUrl from './art/atlas.n.png?url';
import { world as allRooms } from './data/rooms';
import { FINALE, GIFTS, INTRO, NAMES, QUESTS, SHOP, hint, isQuest } from './data/talk';
import { STILL, hookFor, newHero } from './sim/hero';
import { LOST_AT } from './sim/lost';
import { FRESH, TADS, VILLAGE, fresh, maxHp, wishes, type State } from './sim/state';
import { World, type Ev, type Near } from './sim/world';
import { SONGS, play } from './sound';
import { PARADE, Ui, watch } from './ui/ui';
import { Controls } from './view/controls';
import { C } from './view/look';
import { View } from './view/view';

type Mode = 'title' | 'play' | 'card';
const PROMPT: Record<Near['t'], string> = { folk: 'Reden', lily: 'Ausruhen', bucket: 'Eimer', sign: '' };

const create: CreateGame = async (ctx) => {
  const { audio, haptic, input } = ctx;
  const [atlas, font] = await Promise.all([Atlas.load(atlasJson as AtlasJson, colorUrl, normalUrl), pixelFont('Jersey', 13)]);
  const view = new View(new Renderer(ctx.canvas, atlas, font)), save = ctx.save<State>('brunnen', FRESH);
  let mode: Mode = 'title', world = new World(save.data, 7 + (Date.now() % 1000)), saveIn = 10, steps = 0, resting = 0, upWas = false, tongueWas = false, later: (() => void) | null = null, wait = 0, ending = 0, quiet = 0;
  /** The dream of all bosses runs on a copy of the save, so nothing in it can be lost or won. */
  let dream: { n: number; hp: number } | null = null;
  const controls = new Controls(input, ctx.view, () => mode === 'play');
  const store = () => save.write(), s = () => save.data;

  const ui: Ui = new Ui(ctx.ui, {
    sound: (k, pitch) => play(audio, k === 'back' ? 'back_' : k, pitch),
    go: () => { if (s().seen.length && (s().talk.start ?? 0)) run(); else begin(); },
    fresh: (mirror) => { const best = s().dream; save.data = { ...fresh(mirror), dream: best }; world = new World(save.data, 7 + (Date.now() % 1000)); view.forget(); begin(); },
    ride: (id) => { ui.close(); world.ride(id); run(); },
    buy: (id) => { const g = SHOP.find((q) => q.id === id)!, d = s(); if (d.coins < g.price || d.bought.includes(id)) return false; d.coins -= g.price; d.bought.push(id); if (id === 'heart') world.heart(); else if (id === 'pepper') d.pepper++; else world.tad(id as 'flitz' | 'schnueffel'); store(); return true; },
    wear: (t) => { const w = s().wear, i = w.indexOf(t); if (i >= 0) { w.splice(i, 1); s().hp = Math.min(s().hp, s().hearts + (w.includes('polli') ? 2 : 0)); store(); return 'aus'; } if (w.length >= s().slots) { if (s().slots > 1) return 'voll'; w.length = 0; } w.push(t); if (t === 'polli') s().hp += 2; store(); return 'an'; },
    back: () => run(),
  }, haptic);

  /* ------------------------------------------------------------ screens */
  function calm(m: Mode) { mode = m; ctx.pausable(false); input.release(); controls.release(); }
  function run() { ui.close(); mode = 'play'; input.release(); controls.release(); ctx.pausable(true); quiet = 0.25; upWas = tongueWas = true; tune(); }
  function title() { calm('title'); ui.title(s()); tune(); }
  function begin() { calm('card'); ui.story(INTRO, 'Hinab!', () => { s().talk.start = 1; store(); run(); view.forget(); view.enter(world); }); }
  function tune() { const b = world.boss?.awake && !world.boss.dead; audio.layer('hot', 0); audio.play(b ? SONGS[world.boss!.kind === 'storch' ? 'adebar' : 'boss'] : SONGS[s().done && world.room.id === 'h7' ? 'ende' : world.room.zone]); }
  const card = (f: () => void) => { calm('card'); f(); };
  const target = () => ((s().talk.gustav ?? 0) > 0 ? hint(s()).room : null);
  /* ------------------------------------------------------------ the dream */
  function sleep() { const d = structuredClone(s()); d.bosses = []; d.hp = maxHp(d); d.time = 0; d.funken = 0; world = new World(d, 5 + (Date.now() % 1000)); dream = { n: 0, hp: d.hp }; next(); run(); }
  function next() { const r = [...allRooms(s().mirror).rooms.values()].find((q) => q.boss?.kind === PARADE[dream!.n])!; world.gone.clear(); world.enter(r, newHero(r.boss!.x - 114, 192)); world.inv = 1; drain(); }
  function wakeUp(won: boolean) {
    const n = dream!.n, time = world.s.time, best = s().dream; dream = null; later = null;
    const record = won && (!best.best || time < best.best); if (record) best.best = time; best.far = Math.max(best.far, n);
    world = new World(s(), 7 + (Date.now() % 1000)); world.events = []; view.enter(world, true); tune(); store(); play(audio, won ? 'skill' : 'back'); haptic('cheer'); card(() => ui.woke({ won, n, time, record }, sleep));
  }
  const asleep = () => { if (dream) ui.toast('Das geht nur im Wachen'); return !!dream; };
  function chart() { if (mode !== 'play' || world.dead || asleep()) return; play(audio, 'map'); card(() => ui.map(s(), target())); }
  ctx.pauseAction('Karte', chart);
  ctx.pauseAction('Fundbuch', () => { if (mode !== 'play' || world.dead || asleep()) return; card(() => ui.book(s())); });
  ctx.pauseAction('Zurück zur Seerose', () => { if (mode !== 'play' || world.dead) return; if (dream) { wakeUp(false); return; } world.wake(); play(audio, 'back'); drain(); tune(); store(); });
  ctx.pauseAction('Zum Titel', () => { if (mode === 'play') { if (dream) { dream = null; later = null; world = new World(s(), 9); world.events = []; view.enter(world, true); } store(); title(); } });

  /* ------------------------------------------------------------ people and places */
  function use(n: Near) {
    const d = s(), r = world.room;
    if (n.t === 'lily') {
      const again = d.lily.room === r.id && d.lily.n === n.n && resting > 0;
      if (again && d.tads.length) { card(() => ui.pond(d)); return; }
      world.rest(n.n); resting = 9; store(); return;
    }
    if (n.t === 'bucket') { if (d.buckets.length < 2) ui.toast('Der Eimer kennt noch keinen anderen Halt'); else card(() => ui.bucket(d, r.id)); return; }
    if (n.t !== 'folk') return;
    const who = world.folk[n.n].who, k = d.talk[who] ?? 0, set = (v: number) => { d.talk[who] = v; store(); };
    calm('card');
    if (who === 'gustav') { const h = hint(d); ui.talk(who, k ? h.lines : ['Ulla! Du bist ja schon wach. Ich bin zu alt zum Klettern, aber ich kenne jeden Stein in diesem Brunnen.', ...h.lines, ...(h.room ? ['Ich mache dir einen Kreis auf die Karte. Frag mich, wenn du nicht weiterweißt.'] : [])], d.done ? () => ui.dream(d, sleep) : undefined); set(k + 1); }
    else if (who === 'krämer') { const open = () => ui.shop(d); if (k) open(); else ui.talk(who, ['Willkommen, willkommen! Ein Glücksgroschen hier, ein Glücksgroschen da, und schon gehört es dir.'], open); set(1); }
    else if (who === 'teich') { if (d.tads.length) ui.pond(d); else ui.talk(who, ['Blubb. Der Teich ist leer. Früher schwammen hier zehn kleine Kaulquappen, und jede konnte etwas Besonderes.']); }
    else if (who === 'baum') { const give = () => { const g = GIFTS[d.gifts], open = () => ui.tree(d); if (!g || wishes(d) < g.at) { open(); return; } d.gifts++; if (g.what === 'slot') d.slots++; else if (g.what === 'tad') world.tad('polli'); else if (g.what === 'pepper') d.pepper++; else if (g.what === 'heart') world.heart(); store(); play(audio, 'item'); haptic('cheer'); ui.found({ icon: ({ slot: 'slot', tad: 'polli', pepper: 'pfeffer', heart: 'herzblatt', crown: 'krone' } as const)[g.what], over: `Danke für ${g.at} Wünsche`, name: 'Ein Geschenk vom Baum', text: `${g.text}.`, how: g.what === 'tad' ? TADS.polli.text : undefined }, give); }; if (k) give(); else ui.talk(who, ['Ich … war einmal … ganz hell.', 'Bring mir die verlorenen Wünsche, kleine Unke. Ich hebe sie auf, bis der Weg nach oben frei ist.'], give); set(1); }
    else if (isQuest(who)) {
      const q = QUESTS[who];
      if (k > 1) ui.talk(who, r.id === VILLAGE ? [...q.home] : [...q.after]);
      else if (d.quests.includes(q.item)) ui.talk(who, [...(k ? [] : [q.ask[0]]), ...q.thanks], () => {
        set(2); play(audio, 'item'); haptic('cheer');
        if ('tad' in q) { world.tad(q.tad); ui.found({ icon: q.tad as 'kuller', over: 'Neue Kaulquappe', name: TADS[q.tad].name, text: TADS[q.tad].text, how: 'Wer mitschwimmt, wählst du auf jeder Seerose' }); } else { world.heart(); ui.found({ icon: 'herzblatt', name: 'Herzblatt', text: 'Du hast jetzt ein Herz mehr, für immer.' }); }
        store(); ui.toast(`${NAMES[who]} zieht zum Unkenplatz`, 4);
      });
      else { ui.talk(who, [...q.ask]); set(1); }
    } else run();
  }
  function finale() {
    ending = 0.01; calm('card'); Object.assign(world.hero, { x: 116, y: 192, vx: 0, vy: 0, face: 1 }); view.enter(world, true); audio.play(SONGS.ende); const first = !s().done; s().done = true; store();
    ui.story(FINALE, 'Quak!', () => { play(audio, 'skill'); if (first) store(); ui.end(s(), () => { run(); }); });
  }

  /* ------------------------------------------------------------ what happened */
  function hear(e: Ev) {
    switch (e.t) {
      case 'room': tune(); store(); resting = 0; break;
      case 'item': { const i = e.item!; play(audio, i.kind === 'skill' ? 'skill' : 'item'); haptic('cheer'); store(); later = () => card(() => ui.item(i, s())); wait = i.kind === 'skill' ? 1.1 : 0.55; break; }
      case 'coin': play(audio, 'coin', (e.n ?? 1) > 1 ? 4 : 0); break;
      case 'hit': case 'gulp': case 'burst': case 'pot': play(audio, e.t); haptic('tick'); break;
      case 'quak': case 'thud': case 'shatter': case 'fling': case 'spring': play(audio, e.t); haptic('bump'); break;
      case 'ouch': case 'thorn': play(audio, 'ouch'); haptic('thud'); break;
      case 'dead': play(audio, 'dead'); haptic('thud'); audio.play(null); break;
      case 'back': if (dream && !world.thornT && !world.boss) { wakeUp(false); break; } play(audio, 'back'); if (!world.thornT) tune(); break;
      case 'rest': play(audio, 'rest'); haptic('cheer'); view.note('Ausgeruht', e.x, e.y - 34, C.pink); break;
      case 'bosswake': play(audio, 'bosswake'); haptic('thud'); tune(); break;
      case 'bosshit': play(audio, 'bosshit'); haptic('bump'); audio.layer('hot', world.boss && world.boss.hp < world.boss.max / 2 ? 1 : 0); break;
      case 'bossland': case 'splashbig': play(audio, e.t); haptic('bump'); break;
      case 'lost': { play(audio, 'item'); haptic('cheer'); store(); const n = s().lost.length, all = Object.keys(LOST_AT).length; ui.toast(n === all ? 'Fundbuch voll! Du hast alles gefunden' : `Neu im Fundbuch: ${n} von ${all}`, 3); break; }
      case 'bossdown': if (dream) dream.hp = world.s.hp; play(audio, 'bossdown'); haptic('cheer'); audio.play(null); break;
      case 'bossend': if (dream) { dream.n++; world.s.hp = Math.min(maxHp(world.s), dream.hp + 2); later = dream.n < PARADE.length ? next : () => wakeUp(true); wait = 1.1; break; } store(); tune(); if (e.kind === 'storch') { later = finale; wait = 1.4; } else ui.toast('Ein schwerer Seufzer löst sich auf'); break;
      case 'crack': break;
      default: play(audio, e.t);
    }
  }
  function drain(loud = true) { const list = world.events; world.events = []; for (const e of list) { view.on(e, world); if (loud) hear(e); } }

  view.onTitle = (a, b) => { if (mode === 'play') ui.headline(a, b); };
  let short = 240;
  const offView = ctx.view.onResize((v) => {
    const want = v.width > v.height ? 225 : 192; if (want !== short) { short = want; ctx.view.configure({ short }); return; }
    view.safeTop = v.safe.top; view.safeLeft = v.safe.left; view.safeRight = v.safe.right; view.css = v.css;
  });
  input.on('key', (k) => { if (ui.busy) ui.onKey?.(k); else if (k === 'KeyM' || k === 'Tab') chart(); });
  // The little map in the corner opens the big one.
  input.on('tap', (t) => { if (mode === 'play' && t.x > ctx.view.width - view.safeRight - 56 / view.css - 56 && t.x < ctx.view.width - view.safeRight - 50 / view.css && t.y < view.safeTop + 48) chart(); });
  drain(false); title();

  const game: Game & { debug?: unknown } = {
    update(dt) {
      if (mode !== 'play') { world.hero.lash = 0; return; }
      if (view.freeze > 0) { view.freeze -= dt; return; }
      const near = world.near, pad = quiet > 0 ? { ...STILL } : controls.read(), up = pad.y < 0, h = world.hero; quiet -= dt;
      if (near && near.t !== 'sign' && ((up && !upWas) || (pad.tongue && !tongueWas && !(world.skills.hook && hookFor(h, pad, world.terrain) >= 0)))) { upWas = up; tongueWas = true; use(near); return; }
      upWas = up; tongueWas = pad.tongue;
      if (resting > 0 && (pad.x || pad.jump)) resting = 0;
      view.mark(world); world.step(dt, resting > 0 ? { ...STILL } : pad); steps++; drain();
      if (later && (wait -= dt) <= 0) { const f = later; later = null; f(); return; }
      if ((saveIn -= dt) < 0) { saveIn = 10; store(); }
    },
    render(alpha, dt) {
      dt = Math.min(dt, 0.05); if (ending) ending = Math.min(1, ending + dt * 0.4); if (ending && mode === 'play' && world.room.id !== 'h7') ending = 0;
      const on = mode === 'play', near = on ? world.near : null, d = s(), prompt = near ? (near.t === 'lily' && resting > 0 ? (d.tads.length ? 'Kaulquappen' : null) : PROMPT[near.t] || null) : null;
      view.draw(world, dt, { alpha: on ? alpha : 1, hud: on, controls: on ? controls : null, panel: on ? 0 : ui.covered() / ctx.view.css, prompt, free: mode === 'title', pose: ending && !on ? 'cheer' : resting > 0 || mode === 'title' ? 'rest' : null, ending, note: dream && on ? `${Math.min(6, dream.n + 1)}/6   ${watch(world.s.time)}` : undefined });
    },
    pause: store,
    destroy() { offView(); controls.destroy(); view.destroy(); },
  };
  if (ctx.debug) Object.assign(game, { debug: { get world() { return world; }, get mode() { return mode; }, get steps() { return steps; }, get state() { return save.data; }, view, controls, ui, run, chart, finale, use, tune, sleep, get dream() { return dream; },
    /** Straight into a room, at a tile, with everything needed to look around. */
    go(id: string, x?: number, y?: number, more: Partial<State> = {}) { Object.assign(save.data, more); world = new World(save.data, 3); const r = allRooms(save.data.mirror).rooms.get(id)!, p = r.lilies[0] ?? r.start ?? { x: 40, y: r.h * 16 - 32 }; world.enter(r, newHero(x === undefined ? p.x : x * 16 + 8, y === undefined ? p.y : y * 16)); world.events = []; run(); view.enter(world, true); } } });
  return game;
};
export default create;
