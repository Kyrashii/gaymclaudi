import { Atlas, Renderer, pixelFont, type AtlasJson, type CreateGame, type Game, type Touch } from '@kit';
import { fitScale } from '@kit/viewport';
import atlasJson from './art/atlas.json';
import normalUrl from './art/atlas.n.png?url';
import colorUrl from './art/atlas.png?url';
import { FRESH, Progress } from './progress';
import { Bot, SKILLS } from './sim/bot';
import { wishHave, wishText } from './sim/album';
import { EVENTS, FRIENDS, PLACES, PLACE_ORDER, dish, furniture, type FurnitureId, type PlaceId } from './sim/data';
import { CUP_LINE, Day, type DayEvent, type DaySetup, type DayState } from './sim/day';
import { freeSpot, placeable, type Placed } from './sim/room';
import { nextTale, TALES, type Line } from './sim/geschichten';
import { roundPlan, twistOf, type CharmId } from './sim/nacht';
import { feastShare } from './sim/feste';
import { PUPILS } from './sim/lehrlinge';
import { FUN } from './sim/trubel';
import { SONGS, play, type Sound } from './sound';
import { Pictures } from './ui/dom';
import { Ui, type Page } from './ui/ui';
import { KITCHEN_MIN, inside, mid, roomNeeds, type Box } from './view/layout';
import { View } from './view/view';

const ZIMTA = ['Mmmh. Weiter links bitte.', 'Das kitzelt an den Fühlern!', 'Schnurren kann ich nicht. Aber innerlich.', 'Heute bin ich vier Zentimeter gekrochen. Rekord!', 'Riecht das nach Zimt, oder bin ich das?', 'Ich trage euch gern. Ihr seid gar nicht schwer.'];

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
    feast() { const s = progress.invite(); if (s) start(new Day(s)); },
    midnight() { start(new Day(progress.midnight())); },
    tale(id) { mode = 'talk'; showRoom(); ui.talk(TALES.find((t) => t.id === id)!.lines, () => page('gaeste')); },
    teach,
    page, travel, changed: showRoom,
    glue(id) { const r = progress.glue(id); if (r) { sound('glue'); haptic('bump'); } return r; },
    reset() { progress.reset(); run.reset(); location.reload(); },
    edit: { pick, drop, store: stash, turn() { if (edit) { edit.item.flip = !edit.item.flip; check(); } }, cancel: stash },
  }, new Pictures(atlasJson as AtlasJson, colorUrl));

  /* ------------------------------------------------ rooms and menus */
  /** Outside opening hours a fresh, empty day stands in, so the view always has a room to draw. */
  function showRoom() { const s = progress.setup(); day = new Day({ ...s, day: 2, team: [] }); day.s.plan = []; place = progress.data.place; view.reset(); fit(); view.resize(ctx.view, day); }
  function title() { mode = 'title'; ctx.pausable(false); ui.hud(false); showRoom(); ui.title(progress, !!run.data.day); audio.play(SONGS.abend); }
  function intro() {
    mode = 'talk'; showRoom();
    ui.talk([{ who: 'nelke', text: 'Guten Morgen, Zimta! Hast du gut geschlafen? Die Tische stehen noch gerade.' }, { who: 'zimta', text: 'Mmmh. Ich habe von Zimt geträumt. Wohin kriechen wir heute?' }, { who: 'nelke', text: 'Erst mal nirgendwohin. Heute machen wir auf! Ein Café auf einem Schneckenrücken, das wird man uns nie glauben.' }, { who: 'zimta', text: 'Dann koch du den Kaffee. Ich halte still. Darin bin ich sehr gut.' }],
      () => { progress.data.seen.push('intro'); progress.write(); start(new Day(progress.setup())); });
  }
  /** After closing time a few regulars stay for a cup. */
  function company() {
    const pool = progress.regulars, seats = day.seats.map((_, i) => i), n = Math.min(3, pool.length, seats.length);
    for (let i = 0; i < n; i++) { const kind = pool.splice(Math.floor(Math.random() * pool.length), 1)[0], seat = seats.splice(Math.floor(Math.random() * seats.length), 1)[0], { x, y } = day.seats[seat]; day.s.guests.push({ id: 9000 + i, kind, friend: true, critic: false, seat, phase: 'served', t: 0, x, y, step: 0, heading: 0, dish: FRIENDS[kind].loves, tops: [], left: 1, max: 1, rounds: 0, mood: 3, q: 3, pays: 0 }); }
  }
  /** A finger on the room when no plate is waiting: Zimta, a guest or a piece of furniture. */
  function poke(t: Touch): boolean {
    const z = view.zimta, at = view.toTile(t.x, t.y);
    if (Math.hypot(t.x - z.x, t.y - z.y + 4) < 24) { view.stroke(); sound('hello', -7); haptic('tick'); if (mode === 'hub') ui.toast(ZIMTA[Math.floor(Math.random() * ZIMTA.length)]); return true; }
    if (mode !== 'hub') return false;
    const seat = view.seatNear(t.x, t.y, day, (i) => day.s.guests.some((g) => g.seat === i), 20), g = day.s.guests.find((q) => q.seat === seat);
    if (seat >= 0 && g) { const F = FRIENDS[g.kind], n = progress.hearts(g.kind); view.on({ t: 'greet', guest: g.id }, day); sound('hello'); haptic('tick'); ui.toast(`${F.name}: ${F.lines[Math.floor(Math.random() * n)]}`, 3.4); return true; }
    const { items } = progress.data.room, i = items.findIndex((p) => { const f = furniture(p.id); return f.at === 'floor' ? at.x >= p.x && at.x < p.x + f.w && at.y >= p.y - 0.7 && at.y < p.y + f.d : f.at === 'wall' && at.y < 0 && at.y > -2.6 && at.x >= p.x && at.x < p.x + f.w; });
    if (i < 0) return false;
    view.poke(i, t); sound('top'); haptic('tick'); return true;
  }
  function hub() {
    // Once the star island is done, the family writes.
    if (progress.next === 'blueten' && !progress.data.seen.includes('brief')) { progress.data.seen.push('brief'); progress.write(); mode = 'talk'; edit = null; ui.hud(false); ctx.pausable(false); showRoom(); audio.play(SONGS.abend); sound('coo'); return ui.talk([{ who: 'nelke', text: 'Zimta, da ist Post für dich! Der Umschlag klebt ein bisschen.' }, { who: 'zimta', text: 'Das ist aus dem Blütental. Dort bin ich geschlüpft! Meine kleinste Nichte schreibt: „Komm heim, Tante. Bring Kuchen mit.“' }, { who: 'nelke', text: 'Dann packen wir. Kuchen haben wir ja.' }], hub); }
    if (progress.level >= 5 && !progress.data.seen.includes('feste')) { progress.data.seen.push('feste'); progress.write(); mode = 'talk'; edit = null; ui.hud(false); ctx.pausable(false); showRoom(); audio.play(SONGS.abend); return ui.talk([{ who: 'nelke', text: 'Zimta, ich habe eine Idee! Eine eigene Torte. Unsere Torte. Mit Guss und Krönung und einem richtigen Namen.' }, { who: 'zimta', text: 'Schreib sie auf die Karte, beim Ofen. Und dann feiern wir! An jedem Ort gibt es doch ein Fest. Schau mal bei der Reise nach.' }], hub); }
    if (!progress.nightLock && !progress.data.seen.includes('nacht')) { progress.data.seen.push('nacht'); progress.write(); mode = 'talk'; edit = null; ui.hud(false); ctx.pausable(false); showRoom(); audio.play(SONGS.abend); return ui.talk([{ who: 'nelke', text: 'Zimta, hörst du das? Da draußen tuschelt jemand. Um diese Zeit!' }, { who: 'zimta', text: 'Das sind die, die nicht schlafen können. Sie haben unser Licht gesehen.' }, { who: 'nelke', text: 'Dann machen wir eben um Mitternacht noch mal auf. Nur wir zwei. Bis keiner mehr kann!' }], hub); }
    const fresh = PLACE_ORDER.filter((id) => progress.pupilOpen(id) && !progress.data.seen.includes(`kind:${id}`));
    if (fresh.length) {
      const first = !progress.data.seen.some((s) => s.startsWith('kind:')); progress.data.seen.push(...fresh.map((id) => `kind:${id}`)); progress.write(); mode = 'talk'; edit = null; ui.hud(false); ctx.pausable(false); showRoom(); audio.play(SONGS.abend); sound('hello', 5);
      return ui.talk([...fresh.map((id): Line => ({ who: `kl-${id}-0`, text: PUPILS[id].hello })), ...(first ? [{ who: 'zimta', text: 'Ein Schneckenkind, das ein Café tragen will! Dabei können wir helfen.' }, { who: 'nelke', text: 'Fang klein an, mit einem Zelt! Schau bei der Reise unter Schneckenkinder nach.' }] as Line[] : [])], hub);
    }
    mode = 'hub'; edit = null; ctx.pausable(false); ui.hud(false); showRoom(); company(); progress.keepGoals(); ui.hub(progress); audio.layer('voll', 0); audio.play(SONGS.abend); }
  function page(p: Page | null) {
    if (!p) return hub();
    mode = p === 'einrichten' ? 'edit' : 'page';
    if (p === 'einrichten') ui.shop(progress, null); else ui[p](progress);
  }
  /** Another storey for one of the small cafés, and a party when the sixth is done. */
  function teach(id: PlaceId): boolean {
    const n = progress.teach(id);
    if (!n) return false;
    mode = 'talk'; showRoom(); sound('buy'); sound('won'); haptic('cheer'); ui.toast(`${PUPILS[id].name} trägt jetzt ${n === 1 ? 'ein Zelt' : n === 2 ? 'eine Bude' : 'ein Café'}!`, 3);
    ui.talk([{ who: `kl-${id}-${n}`, text: PUPILS[id].says[n - 1] }], () => (progress.allTaught && !progress.data.reunion ? reunion() : page('reise')));
    return true;
  }
  function reunion() {
    const gift = progress.reunite()!, wald: Line['who'] = 'kl-wald-3';
    ui.talk([{ who: wald, text: 'Tante Zimta, dreh dich mal um. Wir sind alle da!' }, { who: 'zimta', text: 'Sechs kleine Cafés … Nelke, siehst du das? Ich glaube, mein Schleim läuft wieder.' }, { who: 'nelke', text: 'Ich sehe es, Zimta. Und weißt du was? Überall riecht es nach uns.' }],
      () => { sound('level'); audio.play(SONGS.blueten); ui.reunion(progress, () => { sound('won'); ui.gift(gift, 'Die ganze Schneckenbande', hub); }); });
  }
  function travel(to: PlaceId) {
    const fresh = progress.next === to;
    if (!progress.travel(to)) return;
    mode = 'talk'; place = to; sound('crawl');
    ui.crawl(to, () => { sound('won'); showRoom(); ui.talk(fresh ? [{ who: 'nelke', text: PLACES[to].arrival }, { who: 'zimta', text: to === 'sterne' ? 'Hier wollte ich immer hin. Danke, dass du mitgekommen bist.' : to === 'blueten' ? 'Da hinten schläft meine Mama. Sie trägt ein ganzes Dorf, aber kein Café. Ha!' : 'Hier riecht es nach neuen Rezepten.' }] : [{ who: 'zimta', text: 'Den Weg kenne ich noch. Da vorn ist meine alte Schleimspur.' }], hub); });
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
  /** What is in the till: everything earned except coins still on tables. */
  const owed = () => Math.round(day.s.stats.sales + day.s.stats.tips) - day.s.coins.reduce((a, b) => a + b, 0) - day.s.guests.reduce((n, g) => n + g.pays, 0) - (day.s.fun?.loot ?? 0);
  function start(d: Day) {
    granted = new Set(progress.data.wishes.map((_, i) => i).filter((i) => reached(i, d)));
    day = d; place = d.setup.place; mode = 'play'; after = null; saveIn = 5; noShows = 0; purse = d.s.night ? d.s.night.score : owed();
    view.reset(); view.resize(ctx.view, day); ui.close(); ui.hud(true, !!d.s.night); ctx.pausable(true); input.release();
    audio.layer('voll', 0); audio.play(SONGS[d.s.night ? 'nacht' : place]);
    if (d.s.night?.offer) breath();
    if (d.s.time === 0) { sound('bell'); if (d.s.night) ui.toast('Mitternacht! Drei Herzen, so viele Runden wie möglich', 3.4); else if (d.feast) ui.toast(`${d.feast.name}: ${d.feast.rule}`, 4.5); else ui.toast(d.setup.day === 1 ? 'Der allererste Tag!' : EVENTS[d.setup.event].name); }
    store();
  }
  /** Between two rounds of the night. The day stands still until a charm is taken. */
  function breath() {
    input.release(); grip = null; pressed = null; store();
    ui.charms(day.s.night!, (id: CharmId) => { day.pick(id); view.resize(ctx.view, day); store(); });
  }
  const reached = (i: number, d: Day) => { const w = progress.data.wishes[i]; return wishHave(w, d.s.stats) >= w.n; };
  let granted = new Set<number>();
  function wishes() { if (!day.feast && !day.s.night) progress.data.wishes.forEach((w, i) => { if (w.key !== 'calm' && !granted.has(i) && reached(i, day)) { granted.add(i); sound('wish'); haptic('cheer'); ui.toast(`Wunsch erfüllt: ${wishText(w)}`); } }); }
  function store() { if (mode === 'play' && !day.s.over) { run.data.day = { setup: day.setup, state: day.snapshot() }; run.write(); } else if (mode === 'edit') rescue(); }
  /** Guests who never came in because the feast was ended early. */
  let noShows = 0;
  function evening() {
    if (day.s.night) {
      const r = progress.dawn(day.s.night); run.data.day = null; run.write(); mode = 'talk'; ctx.pausable(false); ui.hud(false); input.release(); audio.layer('voll', 0); audio.play(SONGS.abend); sound(r.won.length || r.score > r.best.score ? 'level' : 'won');
      return ui.nightResult(r, () => start(new Day(progress.midnight())), () => { sound('back'); hub(); });
    }
    const { setup, s } = day, r = progress.finish(s.stats, undefined, setup.feast ? noShows : null);
    run.data.day = null; run.write(); mode = 'talk'; ctx.pausable(false); ui.hud(false); input.release(); audio.layer('voll', 0); audio.play(SONGS.abend); sound(r.level > r.levelBefore ? 'level' : 'won');
    const steps: ((next: () => void) => void)[] = [];
    for (const h of r.hearts) {
      steps.push((next) => { sound('heart'); ui.talk([{ who: h.kind, text: FRIENDS[h.kind].lines[h.heart - 1] }], next); });
      if (h.gift) { const g = h.gift; steps.push((next) => { sound('won'); ui.gift(g, FRIENDS[h.kind].name, next); }); }
    }
    const story = r.hearts.length || setup.day === 1 ? null : nextTale(progress.data.tales, (k) => progress.hearts(k));
    if (story) { progress.data.tales.push(story.id); progress.write(); steps.push((next) => { sound('hello'); ui.talk(story.lines, next); }); }
    if (setup.day === 1) steps.push((next) => ui.talk([{ who: 'nelke', text: 'Geschafft! Unsere ersten Gäste sind satt. Von den Talern können wir das Café größer und schöner machen.' }, { who: 'zimta', text: 'Und wenn hier alle glücklich sind, kriechen wir weiter. Ich kenne da einen Strand.' }], next));
    if (place === 'sterne' && !progress.data.ended && progress.goals().every((g) => g.done)) { progress.data.ended = true; progress.write(); steps.push((next) => ui.talk([{ who: 'zimta', text: 'Weißt du noch, unser erster Kaffee? Er war ein bisschen übergelaufen.' }, { who: 'nelke', text: 'Und jetzt sitzt die halbe Welt bei uns und kleckert auf den Teppich.' }, { who: 'zimta', text: 'Höher hinauf geht es nicht. Aber weißt du was? Langsam bekomme ich Heimweh.' }], next)); }
    if (place === 'blueten' && !progress.data.home && progress.goals().every((g) => g.done)) { progress.data.home = true; progress.write(); steps.push((next) => ui.talk([{ who: 'schnecki', text: 'Tante Zimta? Mama sagt, so ein schönes Café hat noch nie eine Schnecke getragen.' }, { who: 'nelke', text: 'Hast du das gehört, Zimta? Sag mal … weinst du?' }, { who: 'zimta', text: 'Das ist nur Schleim. Ich bin angekommen, Nelke. Aber mach ruhig morgen wieder auf. Ich halte still.' }], next)); }
    ui.result(progress, setup, s.stats, r, () => { showRoom(); const go = () => { const f = steps.shift(); if (f) f(go); else hub(); }; go(); });
  }
  ctx.pauseAction('Feierabend machen', () => { if (mode === 'play' && !day.s.over) { noShows = day.s.plan.length; day.s.plan = []; day.s.guests = []; day.s.coins.fill(0); day.s.over = true; evening(); } });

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
      case 'parcel': sound('coo'); if (progress.data.seen.includes('paket')) ui.toast('Die Posttaube wartet auf ein Paket'); break;
      case 'pack': sound('place'); if (!progress.data.seen.includes('paket')) progress.data.seen.push('paket'); break;
      case 'packed': purse += e.pay; sound('buy'); sound('coo'); haptic('cheer'); view.onCoin(e.pay); break;
      case 'parcelLost': purse = Math.max(purse, owed()); sound('coo', -5); ui.toast('Die Taube musste weiterfliegen'); break;
      case 'streak': sound('ready', 5); haptic('cheer'); break;
      case 'combo': sound('hello', Math.min(12, e.n * 2)); if (e.n > 2) haptic('bump'); break;
      case 'lit': sound('top', 7); haptic('tick'); break;
      case 'greet': sound('hello'); haptic('tick'); break;
      case 'magicReady': sound('ready'); break;
      case 'magic': sound('magic'); haptic('cheer'); break;
      case 'closing': sound('close'); ui.toast('Tür zu! Noch die letzten Gäste'); break;
      case 'life': sound('burnt'); haptic('thud'); ui.toast(e.left ? `Noch ${e.left} ${e.left > 1 ? 'Herzen' : 'Herz'}` : 'Ladenschluss für heute Nacht'); break;
      case 'dozed': sound('coo', -5); break;
      case 'breath': sound('won'); haptic('cheer'); breath(); break;
      case 'fun': sound(e.id === 'hickser' ? 'hick' : e.id === 'kueken' ? 'piep' : e.id === 'elster' ? 'coo' : 'wish'); haptic('bump'); ui.toast(FUN[e.id].text, 3.6); break;
      case 'hick': sound('hick'); haptic('tick'); break;
      case 'funTap': sound(e.id === 'kueken' ? 'piep' : 'hello', e.id === 'kueken' ? 6 - e.left * 2 : 0); haptic('tick'); if (e.id === 'hickser' && e.left) ui.toast(e.left > 1 ? 'Noch zweimal streicheln' : 'Noch einmal!', 1.4); break;
      case 'funDone': purse += e.pay; sound('wish'); haptic('cheer'); ui.toast(`${FUN[e.id].done} +${e.pay} Taler`, 2); break;
      case 'funMissed': purse = Math.max(0, Math.min(purse, owed())); sound('back'); ui.toast(FUN[e.id].missed); break;
      case 'round': { const n = day.s.night!, t = twistOf(n.round); sound('bell'); ui.toast(t ? `${t.name}: ${t.text}` : `Runde ${n.round}`, t ? 3.6 : 1.6); break; }
      case 'over': if (day.s.night) { run.data.day = null; run.write(); } wait = 0.9; after = evening; break;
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
      if (mode !== 'play' || day.s.over || (grip && input.touches.has(grip.touch.id))) return mode === 'hub' ? void poke(t) : void quick(t);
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
    if (slip && day.light(slip.id)) return true;
    if (slip) { day.serveGuest(slip.id); return true; }
    if (day.s.parcel && inside(view.parcelBox(), t.x, t.y)) { day.packAll(); if (!grip) hold(t, 'button'); return true; }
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
    const f = view.funNear(t.x, t.y, day); if (f >= 0 && day.tapFun(f)) return;
    if (sweep(t.x, t.y)) return;
    const seat = view.seatNear(t.x, t.y, day, (i) => day.s.guests.some((g) => g.seat === i && g.phase === 'wait'), 22), g = day.s.guests.find((q) => q.seat === seat && q.phase === 'wait');
    if (seat >= 0 && g && day.light(g.id)) return;
    if (seat >= 0 && g) { if (day.s.tray.some((p) => p?.dish === g.dish && p.tops.length === g.tops.length && p.tops.every((q) => g.tops.includes(q))) || !day.greet(g.id)) day.serveGuest(g.id); return; }
    if (poke(t)) return;
    const near = view.seatNear(t.x, t.y, day, (i) => day.s.guests.some((q) => q.seat === i), 20), other = day.s.guests.find((q) => q.seat === near); if (near >= 0 && other) day.greet(other.id);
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
    if (s.parcel && !know('paket')) return s.tray.some((_, i) => day.packs(i) >= 0) ? { text: 'Passt ins Paket: antippen', at: mid(view.parcelBox()) } : { text: 'Post! Diese Teller ohne Extras mitbacken', at: null };
    return first && s.oven.some(Boolean) ? { text: 'Gleich ist es goldbraun …', at: null } : null;
  }
  function learned() {
    const { stats } = day.s, add = (k: string, ok: boolean) => { if (ok && !progress.data.seen.includes(k)) progress.data.seen.push(k); }, n = (st: string) => Object.entries(stats.dishes).reduce((a, [d, c]) => a + (dish(d as keyof typeof stats.dishes).station === st ? c! : 0), 0);
    add('cup', n('tasse') > 2); add('eisen', n('eisen') > 1); add('bowl', n('schuessel') > 1); add('top', stats.tops > 2); add('zauber', stats.magic > 0);
  }

  // Room and kitchen need about 372 pixels of height when stacked, so a squat tablet shows more of them.
  /** Game pixels come in whole steps, so on some screens the next size would make the buttons tiny. */
  const roomy = (w: number, want: number) => { const dpr = devicePixelRatio || 1; return fitScale(w * dpr, want) / dpr < 1.45 ? 210 : want; };
  let short = 210;
  /** Returns true when the scale changed; the viewport then calls back with the new size. */
  function fit() {
    const { clientWidth: w, clientHeight: h } = ctx.ui, need = KITCHEN_MIN + 7 + roomNeeds(progress.data.room.d), want = h >= w * 1.05 ? roomy(w, Math.max(210, Math.round((need * w) / h))) : 210;
    if (want === short) return false;
    short = want; ctx.view.configure({ short }); return true;
  }
  const offView = ctx.view.onResize((v) => { if (!fit() && day) view.resize(v, day); });
  view.onCoin = () => ui.bump();
  let bot: Bot | null = null, hint: { x: number; y: number } | null = null, pourIn = 0;
  title();

  const game: Game & { debug?: unknown } = {
    update(dt) {
      if (mode !== 'play') return;
      if (grip) { grip.t += dt; if (grip.what === 'plate' && grip.t > 0.55) { day.toss(grip.i); grip = null; } }
      bot?.step(day, dt); day.step(dt);
      if (day.s.cup?.held && (pourIn -= dt) < 0) { pourIn = 0.1; sound('pour', day.s.cup.fill * 14); }
      drain(); learned(); wishes();
      if (after && (wait -= dt) <= 0) { const f = after; after = null; f(); return; }
      const tip = day.s.over ? null : lesson(); hint = tip?.at ?? null; ui.tip(tip?.text ?? null, Math.round((view.l.H - view.l.kitchen.y + 8) * ctx.view.css));
      if (day.s.night) { const n = day.s.night, all = roundPlan(n.round, day.seats.length).guests; ui.nightHud(n, n.offer ? 1 : Math.max(0, Math.min(1, 1 - (day.s.plan.length + day.s.guests.filter((g) => g.phase !== 'out' && g.phase !== 'eat').length) / all))); }
      else ui.tick(purse, day.s.time / day.s.length, day.setup.day); if (day.s.night) { /* the hearts are up there already */ } else if (day.feast) ui.feastMeter(feastShare(day.s.stats, day.s.plan.length)); else ui.wishes(progress.data.wishes, day.s.stats);
      audio.layer('voll', day.s.guests.length > 2 || day.s.magic > 0 ? 1 : 0);
      if ((saveIn -= dt) < 0) { saveIn = 5; store(); }
    },
    render(_alpha, dt) {
      const meadow = ctx.ui.querySelector<HTMLElement>('.cz-meadow'), kids = ctx.ui.querySelector<HTMLElement>('.cz-title.kids .cz-start');
      const covered = meadow ? (ctx.ui.clientHeight - meadow.offsetTop + 14) / ctx.view.css : mode === 'hub' || mode === 'edit' ? (view.l.portrait ? ui.board / ctx.view.css : 0) : mode === 'talk' && view.l.portrait ? 150 / ctx.view.css : mode === 'title' ? (kids && view.l.portrait ? kids.offsetHeight + 4 : ctx.ui.clientHeight * 0.2) / ctx.view.css : 0;
      view.draw({ day, place, mode: mode === 'play' ? 'play' : mode === 'title' || ctx.ui.querySelector('.cz-crawl') ? 'world' : 'room', party: !!meadow, covered, edit, pressed, hold: grip?.what === 'plate' && grip.t > 0.15 ? { plate: grip.i, t: grip.t } : null, hint: mode === 'play' ? hint : null }, Math.min(dt, 0.05));
    },
    pause: store,
    destroy() { offView(); offs.forEach((f) => f()); view.r.destroy(); },
  };
  if (ctx.debug) Object.assign(game, { debug: { progress, view, ui, get day() { return day; }, get mode() { return mode; }, hub, page, teach, reunion, start, evening, travel, lesson, bot: (on: boolean, skill: keyof typeof SKILLS = 'casual') => { bot = on ? new Bot(SKILLS[skill]) : null; } } });
  return game;
};
export default create;
