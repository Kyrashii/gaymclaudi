import { Atlas, FloatingStick, Renderer, pixelFont, type AtlasJson, type CreateGame, type Game, type Touch } from '@kit';
import atlasJson from './art/atlas.json';
import normalUrl from './art/atlas.n.png?url';
import colorUrl from './art/atlas.png?url';
import { HOME, furniture, furnitureOf, goodOf } from './sim/home';
import { ITEMS, LAYERS, SEASON_NAME, SKILLS, WISH_IDS, type DecorId, type Season, type WishId } from './sim/data';
import { T, W, at, isYard, terrain } from './sim/map';
import { PERSON_IDS, person } from './sim/people';
import { Cat } from './sim/cat';
import { DAWN, World, type Ev, type State, type Target, type Work } from './sim/world';
import { SONGS, call, play, speak, type Sound } from './sound';
import { Hud } from './ui/hud';
import { Scene } from './ui/scene';
import { Menus } from './ui/menus';
import { Ui } from './ui/ui';
import { sample } from './view/home';
import { View } from './view/view';

const create: CreateGame = async (ctx) => {
  const { audio, haptic, input } = ctx, sound = (n: Sound, pitch = 0) => play(audio, n, pitch);
  const [atlas, font] = await Promise.all([Atlas.load(atlasJson as AtlasJson, colorUrl, normalUrl), pixelFont('Jersey', 13)]);
  const view = new View(new Renderer(ctx.canvas, atlas, font)), save = ctx.save<{ farm: State | null }>('hof', { farm: null });

  let mode: 'title' | 'play' | 'menu' | 'night' | 'place' | 'scene' = 'title', world = new World(null, 7), clock = 0, saveIn = 10, seen = -1;
  let held = false, heldWork: string | null = null, ghost: { id: string | null; tile: number } | null = null, target: Target | null = null;
  /** A finger that rests on a bed and then strokes over others. */
  let brush: { touch: Touch; work: Work | 'node'; last: [number, number] } | null = null, finger: Touch | null = null;
  const stick = new FloatingStick(input, ctx.view);

  /* ------------------------------------------------ windows */
  const ui = new Ui(ctx.ui, () => { sound('tap'); haptic('tick'); });
  const menus: Menus = new Menus(ctx.ui, {
    world: () => world, sound, haptic, speak: (id) => speak(audio, id), voice: (k, young) => call(audio, k, young), map: () => view.map(),
    opened() { if (mode === 'play') mode = 'menu'; input.release(); held = false; brush = null; },
    closed() { if (mode === 'menu') mode = 'play'; input.release(); goals(); },
    sleep: () => sleep(false), toast: (t, s) => ui.toast(t, s),
    travel(id) { mode = 'play'; const deep = world.inside, go = () => { world.travel(id); view.prepare(world); view.jump(); tune(); }; if (deep) dive(go); else go(); sound('open'); },
    scene: play_,
    mine(n) { mode = 'play'; sound('leiter'); dive(() => (n ? world.descend(n) : world.surface())); },
    party,
    enter() { mode = 'play'; const first = !world.s.stats.daheim; dive(() => { world.enter(); if (first) ui.toast('Tante Butterblum hat dir ein paar Möbel dagelassen. Tipp unten auf den Sessel!', 'm-sessel', 6); }); },
    picture: (sheet) => view.picture(sheet), sample, restyle: () => view.prepare(world),
    place(id) { mode = 'place'; const f = id && furnitureOf(id); ghost = { id, tile: world.stube ? (f ? world.stube.spot(f, at(world.s.x, world.s.y)) : 0) : at(world.s.x, world.s.y + 1) }; hud.root.hidden = true; bar(); },
    wished(id) { const last = world.wishes() === WISH_IDS.length; view.prepare(world); store(); mode = 'menu'; view.sparkle(55, 28, 26); menus.wishDone(id, last, () => { if (last && !world.s.seenEnd) { world.s.seenEnd = 1; menus.ending(store); } }); },
  });
  const hud = new Hud({
    invite() { if (mode === 'play') menus.invite(); },
    home() { if (mode === 'play') { sound('page'); menus.decorate(); } },
    down() { if (mode !== 'play') return; held = true; heldWork = null; if (world.line) { world.hook(); return; } const t = world.look(); heldWork = kindOf(t); world.press(); if (!t) sound('nope'); },
    up() { if (held && heldWork && heldWork !== 'natur') world.jobs = []; held = false; heldWork = null; },
    bag: () => { if (mode === 'play') { sound('page'); menus.bag(); } }, book: () => { if (mode === 'play') { sound('page'); seen = news(); menus.book(); } }, seeds: () => { if (mode === 'play') { sound('page'); menus.seeds(null, () => {}); } },
  });
  /** Only field work goes on while the button is down, and only the same kind. */
  const kindOf = (t: Target | null) => (t?.kind === 'beet' && t.work !== 'saatwahl' ? t.work : t?.kind === 'node' || t?.kind === 'wild' || (t?.kind === 'stollen' && (t.what === 'fels' || t.what === 'pilz')) ? 'natur' : null);
  const news = () => world.s.requests.length * 100 + world.s.recipes.length;

  function bar() { if (ghost) ui.placing(ghost.id, ghost.id ? world.has(ghost.id) : 0, put, () => { ghost = null; ui.show(null); if (world.stube && !world.s.home.put.some((p) => furniture(p[0]).use === 'bett')) ui.toast('Jetzt fehlt nur noch ein Bett zum Schlafen.', 'nacht', 4); hud.root.hidden = false; mode = 'play'; input.release(); store(); }); }
  /** A short dip into the dark between two floors. */
  let dip: { t: number; run: (() => void) | null } | null = null;
  function dive(run: () => void) { if (!dip) { dip = { t: 0, run }; input.release(); held = false; brush = null; } }
  function party(kind: Season) { mode = 'play'; dive(() => { world.startParty(kind); }); }
  function put() {
    if (!ghost?.id) return;
    if (world.stube) {
      const f = furnitureOf(ghost.id)!; if (!world.putUp(f, ghost.tile)) { sound('nope'); ui.toast('Hier geht es nicht. Tür und Wege müssen frei bleiben.', 'haus'); return; }
      sound('place'); haptic('bump'); if (!world.has(ghost.id)) ghost.id = null; else ghost.tile = world.stube.spot(f, at(world.s.x, world.s.y)); bar(); return;
    }
    if (!world.place(ghost.id as DecorId, ghost.tile)) { sound('nope'); ui.toast(isYard(ghost.tile % W, Math.floor(ghost.tile / W)) ? 'Hier ist kein Platz dafür.' : 'Das gehört auf deinen Hof.', 'haus'); return; }
    sound('place'); haptic('bump'); view.prepare(world);
    if (!world.has(ghost.id)) ghost.id = null; else ghost.tile++;
    bar();
  }

  /* ------------------------------------------------ scenes */
  const scene = new Scene(ctx.ui, { speak: (id) => speak(audio, id), tap: () => { sound('tap'); haptic('tick'); }, skip: () => { if (world.stage) world.stage.done = true; } });
  let snap = false;
  function play_(id: string, replay: boolean) {
    if (dip) return; mode = 'scene'; hud.root.hidden = true; sound('open');
    dive(() => { world.play(id, replay); view.look = world.stage!.cam; scene.show(world.stage!); });
  }
  function act(dt: number) {
    const g = world.stage!; world.step(dt, 0, 0); view.look = g.cam;
    for (const c of g.cues.splice(0)) {
      if (c.t === 'step') sound(terrain[at(c.x, c.y)] === T.Steg ? 'plank' : world.season === 'winter' ? 'snow' : 'step');
      else if (c.t === 'fx') { view.fx(c.kind, c.x, c.y); if (c.kind === 'splash') haptic('bump'); } else if (c.t === 'sfx') sound(c.name as Sound); else if (c.t === 'song') audio.play(SONGS[c.name as keyof typeof SONGS]); else snap = true;
    }
    scene.tick();
    if (g.done) dive(() => {
      const { story, first } = world.finish(); scene.hide(); view.look = null; hud.root.hidden = false; mode = 'play'; world.events = world.events.filter((e) => e.t !== 'gain');
      if (first) { store(); menus.remember(story, () => {}); } else menus.book('freunde');
    });
  }
  /** Eulalia's camera: the middle of the picture as it has just been drawn. */
  function photograph() {
    snap = false; const g = view.toScreen(50.4, 28.6), k = ctx.canvas.width / view.w, c = document.createElement('canvas'); c.width = 184; c.height = 138;
    c.getContext('2d')!.drawImage(ctx.canvas, g[0] * k, g[1] * k, 184 * k, 138 * k, 0, 0, 184, 138); const url = c.toDataURL('image/png'); world.s.photo = url; scene.photo(url); return url;
  }

  /* ------------------------------------------------ days */
  function title() {
    mode = 'title'; ctx.pausable(false); hud.root.remove(); scene.hide(); dip = null; view.curtain = 0; menus.close(true); mode = 'title';
    const farm = save.data.farm; world = new World(farm, 7); world.s.minute = 19 * 60; world.s.sky[0] = world.season === 'winter' ? 'schnee' : 'sonne'; world.s.daily = {}; world.s.cat = { love: 0, met: 1, petted: 1 }; world.cat ??= new Cat(world); world.s.wishes.laternen = { given: {}, done: 1 }; world.events = []; round(0);
    view.prepare(world); view.jump();
    ui.title(farm ? `${SEASON_NAME[world.season]}, Tag ${world.date}${world.year > 1 ? `, Jahr ${world.year}` : ''}` : null, () => begin(farm), () => begin(null));
    audio.play(SONGS.titel);
  }
  /** The whole village dances around the great tree. */
  function round(dt: number) {
    const all = [...PERSON_IDS, 'pip', 'katze'], turn = clock * 0.26;
    all.forEach((id, i) => {
      const a = turn + (i / all.length) * Math.PI * 2, x = 55 + Math.cos(a) * 3.9, y = 31.5 + Math.sin(a) * 2.75, face = Math.atan2(Math.cos(a) * 2.75, -Math.sin(a) * 3.9);
      if (id === 'pip') { world.s.x = x; world.s.y = y; world.face = face; world.moving = true; world.walked += dt * 3.2; } else { const p = id === 'katze' ? world.cat! : world.people.find((q) => q.id === id)!; Object.assign(p, { x, y, face, moving: true, home: false, up: 0 }); p.t += dt; }
    });
    if (Math.random() < dt * 0.9) { const p = world.people[Math.floor(Math.random() * 7)]; view.fx(Math.random() < 0.6 ? 'note' : 'sparkle', p.x, p.y - 1.9); }
  }
  function begin(farm: State | null) {
    world = new World(farm); view.look = null; view.prepare(world); view.jump(); ui.show(null); ctx.ui.prepend(hud.root); ctx.pausable(true); hud.root.hidden = false;
    mode = 'play'; seen = news(); hud.tick(world, world.look(), false); store(); tune();
    world.invites();
    if (!farm) menus.letter(() => ui.toast('Zieh irgendwo, um zu laufen. Oder tipp einfach hin.', 'hand', 5));
  }
  function store() { if (mode === 'title') return; save.data.farm = world.snapshot(); save.write(); saveIn = 10; }
  function sleep(tired: boolean) {
    if (mode === 'night') return;
    mode = 'night'; input.release(); held = false; sound('sleep'); audio.play(null);
    ui.night(() => {
      const r = world.sleep(tired); world.events = []; view.prepare(world); view.jump(); store();
      mode = 'play'; tune(); menus.report(r, () => { if (world.feast) ui.toast('Heute wird gefeiert!', 'stern'); });
    });
  }
  function tune() { audio.play(SONGS[world.stube && view.record ? (view.record as keyof typeof SONGS) : world.cave ? 'stollen' : world.party || world.feastOpen ? 'fest' : world.hour >= 20 ? 'nacht' : world.season]); }
  function goals() { if (world.party) return; for (const g of world.checkGoals()) { ui.prize(g.text, 'haken', g.gift, g.money); sound('goal'); view.on({ t: 'goal' }, world); } }

  /* ------------------------------------------------ what happens */
  function hear(e: Ev) {
    switch (e.t) {
      case 'hacken': case 'saeen': case 'giessen': case 'ernten': sound(e.t); haptic('tick'); break;
      case 'gain': sound('gain'); break;
      case 'nope': sound('nope'); break;
      case 'chop': sound(e.node === 'gras' || e.node === 'ast' ? 'rustle' : !e.down ? (e.node === 'baum' ? 'chop' : 'clink') : e.node === 'baum' ? 'fall' : 'crumble'); haptic(e.down && e.node !== 'gras' ? 'bump' : 'tick'); break;
      case 'pet': call(audio, e.kind, (world.pet(e.id)?.age ?? 9) < 2); haptic('bump'); break;
      case 'cast': sound('cast'); break; case 'bite': sound('bite'); haptic('thud'); break; case 'splash': sound('splash'); break; case 'reel': sound('reel'); break;
      case 'lost': sound('lost'); ui.toast('Entwischt! Halten hebt den Kescher, loslassen senkt ihn.', 'angel'); break;
      case 'landed': sound('landed'); haptic('cheer'); if (world.s.album[e.id!] === 1) ui.toast(`Neu im Album: ${ITEMS[e.id!].name}!`, e.id); break;
      case 'riese': sound('hauruck'); haptic(e.down ? 'cheer' : 'thud'); if (e.down) sound('wish'); break;
      case 'miau': sound('miau'); break;
      case 'fang': sound(e.gold ? 'fund' : 'gain', Math.min(12, e.chain - 1)); if (e.game === 'herbst') call(audio, 'schwein', true); haptic(e.gold ? 'cheer' : 'bump'); break;
      case 'zaehl': if (e.n === 0) { sound('glocke'); haptic('thud'); } else { sound('tap', e.n === 9 ? 7 : 0); haptic('tick'); } break;
      case 'schnurr': sound('schnurr'); haptic('bump'); break;
      case 'idee': sound('idee'); ui.toast(`Eine Idee für den Herd: ${ITEMS[e.id].name}!`, e.id, 4); break;
      case 'klopf': sound(!e.down ? 'clink' : e.id === 'stein' ? 'crumble' : 'erz', e.down ? 0 : 2); haptic(e.down ? 'bump' : 'tick'); break;
      case 'leiter': sound('fund'); haptic('cheer'); ui.toast('Da ist die Leiter nach unten!', 'leiter', 2.2); break;
      case 'kitzel': sound('kichern'); haptic('bump'); break;
      case 'kracks': sound('kracks'); haptic('thud'); ui.toast('Das Erz hat Beine!', 'pfote', 2); break;
      case 'aua': sound('aua'); haptic('thud'); break;
      case 'truhe': sound('truhe'); haptic('cheer'); break;
      case 'feuer': sound('eat'); sound('heart'); ui.toast('Schön warm. Du hast wieder Puste.', 'puste', 2.2); break;
      case 'etage': if (e.n % 10 === 1) ui.toast(LAYERS[world.cave!.layer], 'leiter', 2.4); else if (e.n === 30 && !world.s.stats.herz) ui.toast('Hörst du das? Hier schlägt etwas.', 'herz', 4); break;
      case 'gerettet': dive(() => { world.surface(); world.s.energy = Math.max(world.s.energy, 8); ui.toast('Grabo hat dich ans Licht getragen. Iss etwas oder ruh dich aus.', 'puste', 5); }); break;
      case 'level': sound('level'); ui.toast(`${SKILLS[e.skill].name}: Stufe ${e.n}! Vorteil: ${SKILLS[e.skill].perk}.`, 'stern', 4); break;
      case 'heart': sound('heart'); haptic('cheer'); ui.toast(`${person(e.id).name} mag dich: ${e.n} ${e.n === 1 ? 'Herz' : 'Herzen'}`, 'herz'); break;
      case 'say': ui.toast(e.text, 'puste', 4); break;
      case 'step': { const t = terrain[at(world.s.x, world.s.y)]; sound(world.inside ? (world.stube ? 'plank' : 'step') : t === T.Steg ? 'plank' : world.season === 'winter' ? 'snow' : 'step'); break; }
      case 'cozy': sound('goal'); haptic('cheer'); ui.toast(`${e.name}! Dein Haus gibt dir jetzt ${e.n * 6} Puste mehr am Tag.`, 'herz', 4); break;
      case 'rast': sound('sofa'); haptic('bump'); break; case 'warm': sound('eat'); sound('heart'); break;
      case 'uhr': sound('standuhr'); ui.toast(world.hour < 12 ? 'Sie sagt: Zeit für Frühstück. Das sagt sie immer.' : world.hour < 18 ? 'Tick. Tack. Es ist noch viel Tag übrig.' : 'Dong. Langsam wird es Zeit fürs Bett.', 'm-standuhr'); break;
      case 'malen': sound('page'); ui.toast(['Ein Bild vom Tal. Die Sonne ist etwas zu groß. Genau richtig.', 'Eine rosa Blume. Morgen malt Pip wieder etwas Neues.', 'Der große Stern. Eulalia hätte ihn gern über dem Bett.', 'Das ist wohl Pip selbst. Mit Absicht so rund.'][world.s.day % 4], 'm-staffelei'); break;
      case 'klavier': { const tunes = [[0, 4, 7, 12, 7, 4, 9, 7], [7, 7, 9, 7, 12, 11, 7, 4], [0, 2, 4, 7, 4, 2, 0, -5], [12, 9, 5, 9, 12, 14, 12, 7]], q = tunes[Math.floor(Math.random() * tunes.length)]; q.forEach((n, i) => setTimeout(() => { if (world.stube) sound('taste', n); }, i * 210)); haptic('bump'); break; }
      case 'musik': { const all = ['titel', 'fruehling', 'sommer', 'herbst', 'winter', 'fest', 'nacht'], n = all[(all.indexOf(view.record ?? '') + 1) % (all.length + 1)] ?? null; view.record = n; sound('tap', 5); tune(); ui.toast(n ? `Es läuft: ${{ titel: 'Tante Butterblums Lied', fruehling: 'Frühlingswalzer', sommer: 'Sonnenhut', herbst: 'Laubgeflüster', winter: 'Schneeflockenschritt', fest: 'Tanz am großen Baum', nacht: 'Gute Nacht, Tal' }[n]}` : 'Die Platte ist zu Ende.', 'm-grammofon'); break; }
      case 'open': if (e.what === 'hinaus') { sound('door'); dive(() => world.surface()); } else if (e.what === 'moebel') { if (e.id === 'herd') { sound('open'); menus.kitchen(); } else if (e.id === 'fische') { sound('splash'); menus.tank(); } else { sound('sofa'); menus.bed(); } } else if (e.what === 'site') menus.site(e.id); else if (e.what === 'person') { sound('open'); menus.talk(e.id as never); } else if (e.what === 'katze') menus.kruemel(); else if (e.what === 'szene') menus.invite(); else if (e.what === 'otto') { sound('open'); speak(audio, 'otto'); menus.otto(); } else if (e.what === 'party') { mode = 'menu'; input.release(); const r = world.prize(); tune(); store(); menus.partyOver(r, () => party(r.kind)); if (r.rank) view.on({ t: 'goal' }, world); } else if (e.what === 'aufzug') { if (e.id) { sound('leiter'); dive(() => world.descend(world.cave!.floor + 1)); } else menus.leave(); } else { sound('page'); menus.seeds(Number(e.id) as never, () => { const t = world.look(); if (t?.kind === 'beet' && t.work === 'saeen') world.press(); }); } break;
    }
  }
  function drain(loud: boolean) {
    const list = world.events; world.events = [];
    for (const e of list) { if (e.t === 'sleepy') { if (mode === 'play') sleep(true); return; } view.on(e, world); if (loud) hear(e); else if (e.t === 'heart' || e.t === 'level' || e.t === 'idee') hear(e); }
    if (list.length && loud) goals();
  }

  /* ------------------------------------------------ fingers */
  const offs = [
    input.on('down', (t) => { if (mode === 'play' && world.line?.phase === 'bite') world.hook(); else if (!finger) finger = t; }),
    input.on('up', (t) => { if (t === finger) finger = null; if (t === brush?.touch) brush = null; }),
    input.on('move', (t) => {
      if (!brush || t !== brush.touch) return;
      const [x, y] = view.toWorld(t.x, t.y), [a, b] = brush.last, n = Math.ceil(Math.hypot(x - a, y - b) * 2.5);
      for (let i = 1; i <= n; i++) if (world.stroke(at(a + ((x - a) * i) / n, b + ((y - b) * i) / n), brush.work)) { haptic('tick'); sound('tap', world.jobs.length * 0.4); }
      brush.last = [x, y];
    }),
    input.on('tap', (t) => {
      const [x, y] = view.toWorld(t.x, t.y);
      if (mode === 'place' && ghost && world.stube) {
        const f = ghost.id && furnitureOf(ghost.id), wall = y < HOME.y, k = at(x, wall ? HOME.y - 0.5 : y);
        if (f) { const n = world.stube.snap(f, x, y); if (n === ghost.tile && world.stube.tiles(f, n).includes(k)) put(); else { ghost.tile = n; sound('tap'); bar(); } }
        else { const p = world.takeUp(k); if (p) { ghost = { id: goodOf(p[0]), tile: p[1] }; sound('drop'); haptic('tick'); bar(); } else sound('nope'); }
        return;
      }
      if (mode === 'place' && ghost) { const k = at(x, y); if (world.s.decor[k] && (!ghost.id || k !== ghost.tile)) { const d = world.lift(k)!; ghost = { id: d, tile: k }; sound('drop'); view.prepare(world); } else if (ghost.id && k === ghost.tile) { put(); return; } else { ghost.tile = k; sound('tap'); } bar(); return; }
      if (mode !== 'play' || world.line?.phase === 'pull') return;
      const got = world.tap(x, y); if (!got && !world.line) sound('nope'); else if (got && got.kind !== 'gehen') { sound('tap'); haptic('tick'); }
    }),
    input.on('key', (k) => {
      if (mode === 'scene') { if (k === 'Space' || k === 'KeyE' || k === 'Enter') scene.next(); return; }
      if (menus.isOpen) { if (k === 'Backspace') menus.onBack?.(); return; }
      if (mode !== 'play' || world.party) return;
      if (k === 'Space' || k === 'KeyE' || k === 'Enter') { const t = world.look(); heldWork = kindOf(t); if (world.line) world.hook(); else world.press(); }
      if (k === 'KeyI' || k === 'KeyB') menus.bag(); if (k === 'KeyN' || k === 'KeyM') menus.book(k === 'KeyM' ? 'karte' : 'ziele'); if (k === 'KeyQ') menus.seeds(null, () => {});
    }),
    ctx.view.onResize((v) => { view.w = v.width; view.h = v.height; view.jump(); }),
    ctx.pauseAction('Zum Titelbild', () => { if (mode === 'night') return; if (mode === 'place') { ghost = null; } store(); title(); }),
  ];
  const keyHeld = () => input.keys.has('Space') || input.keys.has('KeyE') || input.keys.has('Enter');

  /** Birds in the morning, crickets at night, rain on the leaves, the sea in the south. */
  function ambience(dt: number) {
    const w = world, often = (per: number) => Math.random() < dt * per;
    if (w.cave) { if (often(0.5)) sound('tropf'); return; }
    if (w.stube) { if (w.stube.at('kamin') && often(5)) sound('knister'); if (w.stube.at('standuhr') && Math.floor(clock) !== Math.floor(clock - dt)) sound('tick', Math.floor(clock) % 2 ? 0 : -4); if (w.weather === 'regen' && often(5)) sound('rain'); return; }
    if (w.weather === 'regen') { if (often(16)) sound('rain'); } else if (w.season !== 'winter') { if (w.hour < 12 && often(0.32)) sound('bird'); if (w.hour >= 20 && often(0.9)) sound('cricket'); }
    if (w.weather === 'wind' && often(0.3)) sound('wind'); if (w.s.y > 50 && often(0.35)) sound('wave');
  }

  title();
  const game: Game & { debug?: unknown } = {
    update(dt) {
      clock += dt;
      view.curtain = 0;
      if (dip) {
        dip.t += dt; view.curtain = dip.t < 0.26 ? dip.t / 0.26 : Math.max(0, 1 - (dip.t - 0.26) / 0.3);
        if (dip.run && dip.t >= 0.26) { dip.run(); dip.run = null; view.prepare(world); view.jump(); tune(); drain(true); hud.tick(world, null, false); if (!world.inside) store(); }
        if (dip.t > 0.56) dip = null;
        return;
      }
      if (mode === 'title') {
        const wide = view.w > view.h * 1.2; view.look = [55 + Math.sin(clock * 0.2) * 0.4 - (wide ? view.w * 0.0115 : 0), wide ? 30.8 : 31.2]; round(dt);
        return;
      }
      if (mode === 'scene') { if (world.stage) act(dt); return; }
      if (mode === 'menu') { drain(false); hud.tick(world, target, false); return; }
      if (mode === 'night') return;
      if (mode === 'place') { const m = stick.read(), before = world.s.minute; world.step(dt, m.x, m.y); world.s.minute = before; world.events = world.events.filter((e) => e.t !== 'open'); drain(true); return; }
      if (finger && !brush && !world.line && finger.age > 0.22 && finger.age < 0.6 && Math.hypot(finger.x - finger.startX, finger.y - finger.startY) * ctx.view.css < 9) {
        const [x, y] = view.toWorld(finger.x, finger.y), t = world.pick(x, y), work = t?.kind === 'beet' && t.work !== 'saatwahl' ? t.work : t?.kind === 'node' ? 'node' : null;
        if (work && t && 'tile' in t) { world.jobs = []; world.way = []; world.stroke(t.tile, work); brush = { touch: finger, work, last: [x, y] }; haptic('bump'); sound('tap'); }
      }
      const m = brush ? { x: 0, y: 0 } : stick.read(), pulling = held || keyHeld() || input.touches.size > 0;
      world.step(dt, m.x, m.y, pulling);
      if (mode !== 'play') return;
      target = world.look();
      if ((held || keyHeld()) && heldWork && !world.act && !world.line && Math.hypot(m.x, m.y) < 0.2) { if (heldWork === 'natur') { if (kindOf(target) === 'natur') world.press(); } else world.carryOn(heldWork as Work); }
      view.still = !!brush;
      if (world.line?.phase === 'pull' && pulling) sound('reel', world.line.pull!.net * 8);
      drain(true); if (mode !== 'play') return;
      hud.tick(world, target, news() !== seen && news() > seen);
      if (Math.floor(clock) !== Math.floor(clock - dt)) { tune(); view.prepare(world); }
      if (!world.party) ambience(dt);
      if ((saveIn -= dt) < 0) store();
    },
    render(_alpha, dt) {
      const f = ghost?.id && world.stube ? furnitureOf(ghost.id) : null, place = mode === 'place' && ghost?.id ? { tile: ghost.tile, ok: f ? world.canPut(f, ghost.tile) : world.canPlace(ghost.id as DecorId, ghost.tile) } : null;
      view.draw(world, Math.min(dt, 0.05), { target: mode === 'play' && !world.line ? target : null, jobs: world.jobs, stick: brush || world.line || mode === 'title' || mode === 'menu' || mode === 'scene' ? null : stick, placing: place, title: mode === 'title', ghost: ghost?.id ?? null });
      if (snap) photograph();
    },
    pause: store,
    destroy() { store(); offs.forEach((f) => f()); stick.destroy(); view.r.destroy(); },
  };
  if (ctx.debug) Object.assign(game, { debug: { get world() { return world; }, get mode() { return mode; }, view, menus, ui, begin, sleep, store, play: play_, PERSON_IDS, DAWN } });
  return game;
};
export default create;
