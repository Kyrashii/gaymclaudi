import { Atlas, FloatingStick, Renderer, clamp, pixelFont, type AtlasJson, type CreateGame, type Game } from '@kit';
import atlasJson from './art/atlas.json';
import normalUrl from './art/atlas.n.png?url';
import colorUrl from './art/atlas.png?url';
import { FRESH, Progress } from './progress';
import { ISLANDS, PEOPLE, REGIONS, harborOf, island, ofRegion, type Island, type LureId, type PersonId, type RegionId } from './sim/data';
import { Angler, SKILLS } from './sim/bot';
import { Deep, type DeepEvent, type Spot } from './sim/deep';
import { GOLD } from './sim/fight';
import { C } from './view/palette';
import { CHAT, rumour } from './sim/plausch';
import { CUPS, Pokal, lent, water } from './sim/pokal';
import { goalCount, goalSpot, goalText, homeOf, quest, type Quest } from './sim/quests';
import { Sea, type SeaEvent } from './sim/sea';
import { SONGS, play, type SongId, type Sound } from './sound';
import { Pictures } from './ui/dom';
import { Fog } from './ui/map';
import { Ui, type Act, type Room } from './ui/ui';
import './ui/ui.css';
import { DeepView } from './view/deep';
import { HotelView } from './view/hotel';
import { SeaView } from './view/sea';

const create: CreateGame = async (ctx) => {
  const { audio, haptic, input } = ctx;
  const [atlas, font] = await Promise.all([Atlas.load(atlasJson as AtlasJson, colorUrl, normalUrl), pixelFont('Jersey', 14.5)]);
  const r = new Renderer(ctx.canvas, atlas, font), seaView = new SeaView(r), deepView = new DeepView(r), hotelView = new HotelView(r);
  const p = new Progress(ctx.save('logbuch', FRESH)), fog = new Fog(p.data.map), sea = new Sea(p.data.sea, { speed: () => p.gear('segel'), has: (g) => p.data.gates.includes(g), wanted: () => p.lairs });
  const stick = new FloatingStick(input, ctx.view, { radius: 44, accepts: () => mode === 'sea' || mode === 'deep' });
  const sound = (s: Sound, pitch = 0) => play(audio, s, pitch);

  let mode: 'title' | 'sea' | 'deep' | 'menu' | 'hotel' = 'title', deep: Deep | null = null, spot: (Spot & { x: number; y: number }) | null = null, here: Island | null = null, floor: RegionId = 'heimat';
  let cup: Pokal | null = null, golden = false, offer: Act | null = null, saveIn = 8, busy = false, shown = false, sailed = 0, idle = 0, reelIn = 0, chats = 0, bot: Angler | null = null; const told = new Set<string>();

  const ui = new Ui(ctx.ui, {
    sound, tick: () => haptic('tick'), start, act, again, sail, reel: () => deep?.reelIn(), talk, room, sleep, fly,
    map: () => menu(() => ui.map(fog, sea.s, target(), sail)), book: () => menu(() => ui.book(sea.region, sail)), quests: () => menu(() => ui.quests(mode === 'deep' ? () => ui.close() : sail)),
    lure(id: LureId) { p.data.lure = id; p.write(); if (deep) deep.refit(kit(deep.spot)); if (deep?.phase === 'sink') deep.reelIn(); sound('plop'); },
    floor(to) { floor = to; enter(to); ui.hotel(to, harbour); },
    furnish(slot, id) { if (!p.furnish(floor, slot, id)) return false; hotelView.furnish(p.floor(floor)); done(); return true; },
    places: () => [0, 1, 2, 3, 4].map((i) => { const at = hotelView.place(i); return { x: at.x * ctx.view.css, y: at.y * ctx.view.css }; }),
    cup: startCup,
    tips() { const n = p.takeTips(); if (n) { sound('buy'); haptic('cheer'); ui.toast(`${n.toLocaleString('de')} Perlen Trinkgeld`, 'perle'); } ui.hotel(floor, harbour); },
    gift() { const n = p.takeStarGift(); if (n) { sound('chest'); haptic('cheer'); ui.toast(`Prämie: ${n.toLocaleString('de')} Perlen`, 'stern'); } harbour(); },
    reset() { p.reset(); location.reload(); },
  }, new Pictures(atlasJson as AtlasJson, colorUrl), p);
  const enter = (to: RegionId) => hotelView.enter(to, p.data.guests, !!p.data.log[guardian(to)], p.floor(to));
  const guardian = (q: RegionId) => ofRegion(q).find((c) => c.rarity === 4)!.id;

  /* ------------------------------------------------ music follows the place */
  function music(id: SongId, land = 0, tief = 0, kampf = 0) { audio.layer('land', land); audio.layer('tief', tief); audio.layer('kampf', kampf); audio.play(SONGS[id]); }
  const seaMusic = () => music(sea.region, 1);

  /* ------------------------------------------------ on the water */
  function title() { mode = 'title'; ctx.pausable(false); seaView.snap(sea); seaView.prepare(0, 0, true); ui.title(p.data.open.length > 0); music('hafen', 1); }
  function start() {
    if (p.data.open.includes('h1')) return ui.wave(() => { seaView.prepare(sea.s.x, sea.s.y, true); seaView.snap(sea); sail(); });
    ui.close(); mode = 'menu'; here = island('ottersruh');
    ui.talk(quest('h1').start, () => { p.accept(quest('h1')); here = null; sail(); });
  }
  /** Back to the tiller, from wherever. */
  function sail() {
    const from = mode; ui.close(); here = null; deep = null; spot = null; offer = null; idle = 0;
    const go = () => { mode = 'sea'; ui.hud('sea'); ctx.pausable(true); input.release(); seaMusic(); signs(); store(); };
    if (from === 'deep') { busy = true; ui.wave(() => { busy = false; go(); }); } else go();
  }
  function menu(open: () => void) { if (busy) return; if (mode === 'sea') { mode = 'menu'; ui.hud(null); ctx.pausable(false); input.release(); } open(); }
  function signs() { const out: typeof seaView.signs = {}; for (const who of Object.keys(PEOPLE) as PersonId[]) { const t = p.talk(who, sea.region); if (t) out[who] = t.part === 'end' ? 'fertig' : 'neu'; } seaView.signs = out; }
  function store() { p.data.map = fog.text(); p.write(); }

  /** Where the arrow at the boat points. */
  function target(): { x: number; y: number } | null {
    const q = p.story ?? p.active[0]; if (!q) return null;
    if (!p.data.open.includes(q.id) || p.ready(q)) return homeOf(q);
    const g = q.goal;
    if (g.t === 'gear') return p.cost('schnur')! <= p.data.pearls ? harborOf(sea.region) : null;
    if (g.t === 'guests') return p.data.bucket.length ? harborOf(sea.region) : null;
    if (g.t === 'islands') { const { x, y } = sea.s; return ISLANDS.filter((i) => i.region === g.r && !p.data.islands.includes(i.id)).sort((a, b) => Math.hypot(a.x - x, a.y - y) - Math.hypot(b.x - x, b.y - y))[0] ?? null; }
    const at = goalSpot(g); return at && g.t !== 'guardian' && g.t !== 'land' && Math.hypot(at.x - sea.s.x, at.y - sea.s.y) < 700 ? null : at;
  }
  function goalLine() {
    const q = p.story ?? p.active[0]; if (!q) return ui.goal(null, '', '');
    const to = target(), d = to ? Math.round(Math.hypot(to.x - sea.s.x, to.y - sea.s.y) / 80) * 10 : 0, way = d > 10 ? `${d} m` : '', all = goalCount(q.goal);
    if (!p.data.open.includes(q.id) || p.ready(q)) ui.goal(q.name, `Zu ${PEOPLE[q.who].name}`, way); else ui.goal(q.name, goalText(q.goal), all > 1 ? `${p.have(q.goal)}/${all}` : way);
  }
  /** Says once when a task is done, wherever that happens. */
  function done() { for (const q of p.active) if (p.ready(q) && !told.has(q.id)) { told.add(q.id); if (q.goal.t !== 'land') { sound('quest'); haptic('cheer'); ui.toast(`Aufgabe fertig: ${q.name}`, 'stern', 3.6); } signs(); } }

  function act() {
    if (busy) return;
    if (mode === 'deep') { deep?.reelIn(); sound('reel'); return; }
    if (mode !== 'sea') return;
    if (offer === 'angeln' && sea.near) dive(sea.near); else if (offer === 'anlegen' && sea.berth) land(sea.berth);
  }
  function dive(at: Spot & { x: number; y: number }) {
    spot = at; busy = true; input.release(); sound('cast'); ui.hud(null);
    ui.wave(() => { busy = false; mode = 'deep'; idle = 0; deep = new Deep(at, kit(at), sea.when, p.wanted); deepView.enter(deep); ui.hud('deep'); ctx.pausable(true); music(at.kind === 'waechter' ? 'waechter' : at.region, at.kind === 'waechter' ? 1 : 0, 1); });
  }
  const kit = (at: Spot) => ({ ...p.kit, tries: p.data.tries[guardian(at.region)] });
  function again() { if (!deep) return; ui.close(); deep.refit(kit(deep.spot)); deep.again(); shown = false; input.release(); ui.hud('deep'); ctx.pausable(true); sound('cast'); audio.layer('kampf', 0); }

  /* ------------------------------------------------ ashore */
  function land(i: Island) {
    mode = 'menu'; here = i; ui.hud(null); ctx.pausable(false); input.release(); sea.vx = sea.vy = 0;
    const fresh = p.land(i.id) ? p.noteGift(i.id) : 0; if (fresh) p.earn(fresh); done(); store(); sound(fresh ? 'fresh' : 'land'); haptic('bump'); if (i.harbor) music('hafen', 1);
    ui.harbor(i, { fresh, region: i.region });
  }
  function harbour() { if (!here) return sail(); mode = 'menu'; signs(); ui.harbor(here, { fresh: 0, region: here.region }); }
  function talk(who: PersonId) {
    const region = here?.region ?? sea.region, t = p.talk(who, region);
    if (!t) {
      // Every other chat carries a tip about somebody who is still missing in the logbook.
      const missing = ofRegion(region).filter((c) => c.rarity < 4 && !p.data.log[c.id]), chat = CHAT[who], text = chats++ % 2 && missing.length ? rumour(missing[Math.floor(Math.random() * missing.length)].id) : chat[Math.floor(Math.random() * chat.length)];
      sound('hello'); return ui.talk([[who, text]], harbour);
    }
    const { quest: q } = t; sound('hello');
    if (t.part === 'start') return ui.talk(q.start, () => { p.accept(q); if (p.ready(q)) { told.add(q.id); return talk(who); } sound('page'); ui.toast(goalText(q.goal), 'i-buch'); harbour(); });
    ui.talk(q.end, () => finish(q, who));
  }
  function finish(q: Quest, who: PersonId) {
    p.finish(q); done(); signs(); store(); haptic('cheer'); sound(q.id === 's3' ? 'whale' : q.goal.t === 'guardian' ? 'shell' : 'quest'); if (q.id === 's3') music('mondlied', 1, 1);
    const next = p.story, go = () => {
      // Somebody sends Pelle on, so the farewell belongs right here.
      if (q.main && next?.goal.t === 'land') return ui.talk(next.start, harbour);
      const t = p.talk(who, here?.region ?? sea.region); if (t?.quest.main) talk(who); else harbour();
    };
    ui.reward(q, q.id === 's3' ? () => ui.ending(go) : go);
  }
  function room(to: Room) {
    if (to === 'hafen') return harbour();
    const who = to === 'hotel' ? 'kropf' : to === 'werkstatt' ? 'flint' : null, t = who && p.talk(who, here!.region);
    if (who && t && !(to === 'hotel' && t.part === 'start' && t.quest.id !== 'h2')) { const { bucket } = p.data; if (!(to === 'hotel' && bucket.length && t.part === 'end')) return talk(who); }
    if (to === 'werkstatt') { sound('bell'); return ui.workshop(() => { done(); harbour(); }); }
    if (to === 'schlafen') return ui.bed(sea.s.clock, harbour);
    if (to === 'pokal') return ui.cup(here!.region, harbour);
    if (to === 'post') return ui.post(here!.region, harbour);
    sound('bell'); const { bucket } = p.data, last = bucket[bucket.length - 1], open = () => { mode = 'hotel'; floor = last ? ofRegionOf(last.id) : here!.region; enter(floor); ui.hotel(floor, harbour); done(); };
    if (!bucket.length) return open();
    const list = [...bucket], { sum, fresh } = p.checkIn(); done(); ui.checkin(list, sum, fresh, () => { ui.close(); const q = p.talk('kropf', here!.region); if (q?.part === 'end') talk('kropf'); else open(); });
  }
  /* ------------------------------------------------ the fishing cup */
  function startCup() {
    if (busy || !here) return; const { region } = here; busy = true; ui.close(); input.release(); sound('bell');
    ui.wave(() => { busy = false; mode = 'deep'; cup = new Pokal(region); golden = false; const at = water(region, Math.floor(Math.random() * 1e9)); deep = new Deep(at, lent(region), sea.when); deepView.enter(deep); ui.hud('pokal'); ctx.pausable(true); music(region, 1, 1, 1); ui.banner(CUPS[region].name, `Schlage ${PEOPLE[CUPS[region].rivals[Math.min(2, p.data.cups[region]?.medal ?? 0)][0]].name}!`); });
  }
  function endCup() {
    const c = cup!; cup = null; deep = null; mode = 'menu'; ui.hud(null); ctx.pausable(false); input.release(); const o = p.noteCup(c.region, c.points, c.medal); done(); store(); sound(c.medal === 3 ? 'fresh' : c.medal ? 'quest' : 'miss'); haptic('cheer');
    music('hafen', 1); ui.cupEnd(c, o, harbour);
  }
  /** One step of the cup; true when it is over. */
  function runCup(c: Pokal, d: Deep, dt: number) {
    c.tick(dt, d); ui.cupHud(c); ui.tip(c.left > 68 ? 'Los! Der goldene Fisch zählt doppelt' : null, true);
    if (d.phase === 'leap' && d.t > 0.95) { if (c.over) { endCup(); return true; } d.again(); sound('cast'); }
    if (c.over && d.phase !== 'fight' && d.phase !== 'leap') { endCup(); return true; }
    return false;
  }
  const ofRegionOf = (id: string) => (Object.keys(REGIONS) as RegionId[]).find((q) => ofRegion(q).some((c) => c.id === id))!;
  function sleep(days: number) { sound('sleep'); ui.wave(() => { sea.s.clock += days; sea.tick(0); sea.events = []; for (const k in sea.s.empty) if (sea.s.empty[k] < sea.s.clock) delete sea.s.empty[k]; store(); harbour(); ui.toast(`${sea.part}. ${sea.rain ? 'Es regnet.' : 'Klarer Himmel.'}`, sky()); }, true); }
  function fly(to: RegionId) { sound('gull'); ui.wave(() => { const h = harborOf(to); Object.assign(sea.s, { x: h.x, y: h.y + 132, heading: Math.PI / 2 }); sea.region = to; seaView.prepare(h.x, h.y, true); seaView.snap(sea); fog.mark(h.x, h.y); here = h; harbour(); }); }
  const sky = () => (sea.rain ? 'i-regen' : sea.dark > 0.75 ? 'i-mond' : sea.part === 'Tag' ? 'i-sonne' : 'i-abend');

  /* ------------------------------------------------ what happens out there */
  function hearSea(e: SeaEvent) {
    const { s } = sea;
    switch (e.t) {
      case 'region': seaMusic(); signs(); sound('region'); ui.banner(REGIONS[e.r].name, REGIONS[e.r].tag); break;
      case 'gate': sound('gate'); haptic('bump'); ui.toast(REGIONS[e.r].gate!.text); break;
      case 'bump': sound('bump'); haptic('thud'); seaView.shake = Math.min(5, e.power * 0.05); seaView.splash(s.x + Math.cos(s.heading) * 14, s.y + Math.sin(s.heading) * 10, 6); break;
      case 'float': {
        seaView.splash(e.x, e.y, 5);
        if (e.kind === 'boe') { sound('wind'); haptic('bump'); seaView.text('Rückenwind!', s.x, s.y - 40); break; }
        const n = Math.round(REGIONS[sea.region].worth * (e.kind === 'kiste' ? 7 : e.kind === 'fass' ? 12 : 9) * (0.8 + Math.random() * 0.5)); p.earn(n); sound('coin'); haptic('tick'); seaView.spark(e.x, e.y); seaView.text(`+${n}`, e.x, e.y - 18);
        if (e.kind === 'flasche') { const missing = ofRegion(sea.region).filter((c) => c.rarity < 4 && !p.data.log[c.id]); ui.toast(missing.length ? rumour(missing[Math.floor(Math.random() * missing.length)].id).replace('Hast du schon einmal', 'Flaschenpost:').replace(' gesehen?', '.') : 'Flaschenpost: „Alles gefunden? Angeber.“', 'flasche', 6); }
        break;
      }
      case 'rain': ui.toast(e.on ? 'Regen! Jetzt steigen seltene Tiere auf' : 'Der Regen zieht weiter', e.on ? 'i-regen' : sky()); break;
      case 'part': if (sea.region !== 'stern') ui.toast({ Morgen: 'Ein neuer Morgen', Tag: 'Der Tag ist da', Abend: 'Es wird Abend', Nacht: 'Die Nacht bricht an' }[e.name] ?? e.name, sky()); signs(); break;
    }
  }
  function hearDeep(e: DeepEvent, d: Deep) {
    deepView.on(e, d);
    switch (e.t) {
      case 'splash': sound('plop'); haptic('tick'); break;
      case 'floor': sound('floor'); haptic('tick'); break;
      case 'notice': sound('notice'); break;
      case 'nibble': sound('nibble'); haptic('tick'); break;
      case 'bite': sound('bite'); haptic('cheer'); break;
      case 'hook': golden = !!cup && e.fish.id === cup.gold; break;
      case 'set': sound('set'); haptic('thud'); audio.layer('kampf', 1); break;
      case 'miss': sound('miss'); break;
      case 'flee': sound('flee'); break;
      case 'pearl': if (!cup) p.earn(e.worth); sound('pearl'); haptic('tick'); break;
      case 'grab': sound('floor'); haptic('thud'); break;
      case 'warn': sound('warn'); haptic('bump'); break;
      case 'dash': sound('dash'); break;
      case 'gold': sound('gold'); break;
      case 'tired': sound('tired'); haptic('bump'); break;
      case 'zap': sound('zap'); haptic('thud'); break;
      case 'special': sound('special'); haptic('thud'); break;
      case 'lost': sound(e.how === 'snapped' ? 'snap' : 'slip'); haptic('thud'); if (cup) cup.lose(); else audio.layer('kampf', 0); if (d.spot.kind === 'waechter') { const id = guardian(d.spot.region); p.data.tries[id] = (p.data.tries[id] ?? 0) + 1; d.refit(kit(d.spot)); } break;
      case 'landed':
        sound('splash'); haptic('cheer'); shown = false; if (!cup) { audio.layer('kampf', 0); break; }
        if (e.catch) { const n = cup.land(e.catch, golden); p.see(e.catch); deepView.text(`+${n}`, d.hook.x + 26, -64, golden ? C.gold : C.white, 1.3); sound('star', Math.min(4, cup.combo) * 2); } break;
      case 'end': if (d.spot.charge <= 0 && spot) { sea.drain(spot.key); ui.toast('Hier ist erst mal Ruhe'); sail(); } else { d.again(); sound('cast'); } break;
    }
  }
  /** The leap is over: write it down and show it. */
  function present(d: Deep) {
    shown = true; ui.hud(null); ctx.pausable(false); input.release();
    if (d.result) {
      const boss = d.on?.c.rarity === 4, room = !p.full, res = p.note(d.result); sound(res.fresh || boss ? 'fresh' : 'caught'); if (d.result.id === 'luma') sound('whale');
      if (d.spot.charge <= 0 && spot && !boss) sea.drain(spot.key);
      ui.card(d.result, res, { full: p.full, more: d.spot.charge > 0, aboard: room }); done(); store();
    } else { const n = Math.round(REGIONS[d.spot.region].worth * (42 + Math.random() * 30)); p.data.chests++; p.earn(n); if (spot) sea.drain(spot.key); sound('chest'); ui.chest(n, false); done(); store(); }
  }

  /* ------------------------------------------------ thumb */
  const offs = [
    input.on('down', (t) => { if (mode === 'deep' && deep?.biting) deep.strike(); if (mode === 'hotel') { const id = hotelView.poke(t.x, t.y); if (id) { const c = ofRegion(floor).find((q) => q.id === id)!; sound('hello', c.size[1] > 60 ? -7 : 3); haptic('tick'); ui.toast(`${c.name}: ${c.text}`, undefined, 4); } } }),
    input.on('up', () => { if (mode === 'deep' && deep?.biting) deep.strike(); }),
    input.on('key', (k) => {
      if (k === 'Escape') return void ui.onBack?.();
      if (k === 'Space' || k === 'Enter') { if (ui.busy) return void (mode !== 'title' && ui.onBack && ctx.ui.querySelector('.og-talk') && ui.onBack()); if (mode === 'deep' && deep?.biting) deep.strike(); else if (mode === 'sea') act(); }
      if (mode === 'sea' && k === 'KeyM') menu(() => ui.map(fog, sea.s, target(), sail)); if (mode === 'sea' && k === 'KeyL') menu(() => ui.book(sea.region, sail));
    }),
  ];
  /** One hint at a time, and only until it has sunk in. */
  function lesson(): string | null {
    const n = p.have({ t: 'catches', n: 1 }), d = deep;
    if (mode === 'sea') {
      if (p.data.chests + n === 0 && sailed < 60) return 'Daumen auflegen und ziehen, um zu segeln';
      if (n === 0) return offer === 'angeln' ? 'Fischschwarm! Tippe auf Angeln' : 'Fahr zu den kreisenden Schatten';
      return p.full ? null : idle > 14 && p.data.done.length < 3 && target() ? 'Der gelbe Pfeil zeigt zur nächsten Aufgabe' : null;
    }
    if (mode !== 'deep' || !d) return null; const f = d.fight, boss = d.spot.kind === 'waechter';
    if (d.biting && n < 6) return 'Jetzt tippen!';
    if (d.phase === 'sink') { if (n > 3) return d.t > 9 && idle > 9 ? 'Köder näher zu einem Fisch lenken' : null; const near = d.fish.find((q) => q.mood === 'curious' || q.mood === 'nibble'); return near ? 'Er schnuppert … warte auf das Ausrufezeichen' : d.spot.kind === 'glitzer' && d.t > 3 ? 'Da unten glitzert etwas' : 'Köder mit dem Daumen zu einem Fisch lenken'; }
    if (d.phase === 'fight' && f) { if (n > 4 && !(boss && f.act === 0 && f.time < 12)) return null; if (f.tension > GOLD[1]) return 'Loslassen, sonst reißt die Schnur!'; if (f.phase === 'warn' || f.phase === 'rush') return f.dir ? 'Halten und gegenlenken, den Pfeilen nach' : 'Er taucht ab! Kurz lockerlassen'; if (f.phase === 'tired') return 'Er ist müde: jetzt durchziehen!'; return 'Gedrückt halten zum Einholen'; }
    return null;
  }

  ctx.pauseAction('Zurück zum Titel', () => { if (mode === 'sea' || mode === 'deep') { ui.hud(null); deep = null; cup = null; store(); ui.wave(title); } });
  title();

  const game: Game & { debug?: unknown } = {
    update(dt) {
      if (busy || mode === 'title' || mode === 'menu' || mode === 'hotel') return;
      const axis = stick.read(); idle += dt;
      if (mode === 'sea') {
        const bx = sea.s.x, by = sea.s.y; sea.step(dt, axis); sailed += Math.hypot(sea.s.x - bx, sea.s.y - by);
        const list = sea.events; sea.events = []; list.forEach(hearSea);
        fog.mark(sea.s.x, sea.s.y); offer = sea.near ? 'angeln' : sea.berth ? 'anlegen' : null; ui.action(offer);
        goalLine(); ui.tip(lesson());
        if ((saveIn -= dt) < 0) { saveIn = 8; store(); }
      } else if (deep) {
        const d = deep, held = stick.base !== null || input.keys.has('Space'); sea.tick(dt); sea.events = [];
        if (ui.busy) return; // a card or the bait box is open
        const before = d.phase; bot?.step(d, dt); d.step(dt, bot?.stick ?? axis, bot?.held ?? held); if (axis.x || axis.y) idle = 0;
        const list = d.events; d.events = []; for (const e of list) { hearDeep(e, d); if (deep !== d) return; }
        if (before === 'sink' && d.phase === 'up') sound('reel');
        const f = d.fight; if (f && d.phase === 'fight') { if (held && f.phase !== 'rush' && (reelIn -= dt) < 0) { reelIn = f.phase === 'tired' ? 0.055 : 0.09; sound('reel', f.tension * 7); } if (f.strain > 0) { sound('strain', f.strain * 8); } }
        if (cup) { if (!runCup(cup, d, dt)) { ui.action(null); if (axis.x || axis.y) idle = 0; } return; }
        if (d.phase === 'leap' && d.t > 1.3 && !shown) return present(d);
        ui.deep({ m: Math.max(0, Math.round(d.hook.y / 8)), line: Math.round(d.reach / 8), lure: p.data.lure, calm: d.phase === 'sink' }); ui.action(d.phase === 'sink' ? 'einholen' : null); ui.tip(lesson(), true);
      }
      ui.values({ pearls: p.data.pearls, tub: p.data.bucket.length, room: p.gear('eimer'), icon: sky(), part: sea.part });
    },
    render(_alpha, frame) {
      const dt = Math.min(frame, 0.05), { css } = ctx.view, H = ctx.view.height; ui.tick(dt);
      if (mode === 'deep' && deep) return deepView.draw(deep, dt, { tier: tier(), light: cup ? 100 : p.gear('laterne'), lure: cup ? 'krume' : p.data.lure, known: (id) => !!p.data.log[id], dark: sea.dark, dusk: clamp(1 - Math.abs(sea.dark - 0.4) / 0.4) * (sea.region === 'stern' ? 0 : 1), rain: sea.rain, gold: cup?.gold ?? null, lean: stick.read().x, stick: stick.base, css });
      const wide = ctx.view.width > ctx.view.height;
      if (mode === 'hotel') { const desk = ctx.ui.querySelector<HTMLElement>('.og-desk'); return hotelView.draw(dt, ctx.view.safe.top + 54 / css, wide ? 0 : (desk?.offsetHeight ?? 0) / css, wide ? (desk?.offsetWidth ?? 0) / css : 0); }
      seaView.draw(sea, dt, { tier: tier(), light: p.gear('laterne'), target: mode === 'sea' ? target() : null, covered: wide ? 0 : clamp(ui.covered / css / H, 0, 0.7), zoomTo: mode === 'title' ? island('ottersruh') : here, stick: mode === 'sea' ? stick.base : null, css });
    },
    pause: store,
    destroy() { offs.forEach((f) => f()); stick.destroy(); r.destroy(); },
  };
  const tier = () => (p.data.gear.segel >= 3 ? 2 : p.data.gear.segel >= 1 ? 1 : 0);
  if (ctx.debug) Object.assign(game, { debug: { p, sea, ui, fog, stick, seaView, deepView, get deep() { return deep; }, get mode() { return mode; }, get cup() { return cup; }, get offer() { return offer; }, bot: (on: boolean) => { bot = on ? new Angler(SKILLS.geuebt) : null; }, dive, land, sail, finish, title, fly, target, room, floor: (to: RegionId) => { mode = 'hotel'; floor = to; enter(to); ui.hotel(to, harbour); } } });
  return game;
};
export default create;
