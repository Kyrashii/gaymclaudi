import type { CreateGame } from '@kit/game';
import { clamp } from '@kit/math';
import { Controls } from './control';
import { Book, cupOrder, cupPlace, skyOn, Tape, type CupRun, type Kind, type Outcome } from './progress';
import { KINDS, missionOf } from './sim/missions';
import { CUPS, ITEMS, RACERS, type RacerId } from './sim/data';
import type { Kart } from './sim/kart';
import { Race, type RaceEvent, type Setup, type Snapshot } from './sim/race';
import { TRACKS } from './sim/tracks';
import { Engine, hurry, play, Rain, songOf, SONGS, VOICES, type Sound } from './sound';
import { EXCUSES, LINES, type Moment } from './ui/lines';
import { UI, type App } from './ui/ui';
import { View } from './view/view';

const DEMO = ['butterblume', 'korallenriff', 'kinderzimmer', 'zuckerguss', 'muschelbucht', 'laternenberg'];

const create: CreateGame = (ctx) => {
  const book = new Book(ctx), players = [0, 1].map((i) => new Controls(ctx.input, ctx.view, i)), view = new View(ctx.canvas, ctx.view), sound = (n: Sound, pitch = 0) => play(ctx.audio, n, pitch);
  let race: Race | null = null, mode: 'title' | 'garage' | 'load' | 'race' | 'over' | 'podium' = 'title', kind: Kind = 'single', cup: CupRun | null = null, setup: Setup | null = null, out: Outcome | null = null;
  let tape = new Tape(), after = 0, clock = 0, saved = 0, freeze = 0, slow = 0, closing = 0, hot = false, quiet = 0, greeted = false, wasPlace = [0, 0], rolled = [-1, -1], ticked = 0, best: { t: number; at: number } = { t: 0, at: 0 }, load: (() => void) | null = null, loadWait = 0, taught = '';
  const engine = new Engine(ctx.audio), rain = new Rain(ctx.audio);
  let removeActions: (() => void)[] = [];

  /* ------------------------------------------------ getting around */
  const app: App = {
    title() { mode = 'title'; cup = null; leave(); demo(); ui.title(); ctx.audio.play(SONGS.menu); },
    garage(on) { mode = on ? 'garage' : 'title'; view.shot = on ? 'garage' : 'demo'; },
    present(r, b, h) { view.present(r, b, h); }, voice(r) { sound(VOICES[r]); },
    sound(n, pitch) { sound(n, pitch); ctx.haptic('tick'); },
    start(k, o = {}) {
      kind = k;
      if (k === 'cup') { cup = book.startCup(o.cup!, o.cls!); book.store('cup', null, cup); setup = book.cupSetup(cup); }
      else if (k === 'daily') { cup = null; const { day: _day, ...s } = book.daily(); setup = { ...s, assist: book.p.assist }; }
      else if (k === 'exam') { cup = null; setup = book.examSetup(o.mission!); }
      else if (k === 'duo') { cup = null; const [a, b] = book.p.pair; setup = { ...a, second: b, sky: skyOn(o.track!, book.p.sky), track: o.track!, cls: o.cls!, mode: 'race', assist: book.p.assist }; }
      else { cup = null; setup = { sky: k === 'time' ? 'tag' : skyOn(o.track!, book.p.sky), track: o.track!, cls: k === 'time' ? 'flott' : o.cls!, racer: book.p.racer, body: book.p.body, mode: k === 'time' ? 'time' : k === 'knock' ? 'knock' : 'race', assist: book.p.assist, ease: k === 'single' ? book.ease : 0 }; }
      begin(setup);
    },
    resume() {
      const r = book.running.data; kind = r.kind; cup = r.cup;
      if (r.race) begin((setup = r.race.setup), r.race); else if (cup) begin((setup = book.cupSetup(cup))); else app.title();
    },
    next() {
      if (!cup) return app.title();
      if (cup.round < 3) return begin((setup = book.cupSetup(cup)));
      mode = 'podium'; view.shot = 'podium'; const c = cup, crew = race!.karts; view.podium(cupOrder(c).slice(0, 3).map((r) => ({ racer: crew[r.id].racer, body: crew[r.id].body, hat: r.id ? '' : book.p.hat })));
      view.standAt = 0.42; ui.podium(c, out!); sound(cupPlace(c) <= 3 ? 'won' : 'done'); ctx.haptic('cheer'); ctx.audio.play(SONGS.ende);
    },
    exams() { app.title(); ui.exams(); },
    again() { begin((setup = { ...setup!, ease: kind === 'single' ? book.ease : 0, seed: kind === 'daily' || kind === 'exam' ? setup!.seed : undefined })); },
  };
  const ui = new UI(ctx, book, app, players);

  function leave() { engine.run(0, 0, false); rain.run(false); ctx.pausable(false); players.forEach((c) => { c.on = false; c.release(); }); ui.stopHud(); slow = closing = 0; removeActions.forEach((f) => f()); removeActions = []; view.standAt = 0.29; }
  let demoTrack = -1;
  function demo() {
    if (race && mode === 'title' && race.me.human === false) return;
    demoTrack = demoTrack < 0 ? 0 : (demoTrack + 1) % DEMO.length;
    race = new Race({ track: DEMO[demoTrack], cls: 'flott', racer: book.p.racer, body: book.p.body, mode: 'race', sky: skyOn(DEMO[demoTrack], (['tag', 'nacht', 'tag', 'regen'] as const)[demoTrack % 4]) }); race.me.human = false; race.me.skill = 0.8; race.time = -0.05;
    for (let i = 0; i < 420; i++) race.step(1 / 60);
    race.events.length = 0;
    view.load(race, book.p.hat); view.shot = 'demo';
  }
  function begin(s: Setup, from?: Snapshot) {
    leave(); mode = 'load'; const t = TRACKS.find((x) => x.id === s.track)!;
    ui.loading(t.name, s.second ? 'Jeder nimmt eine Hälfte vom Bildschirm.' : s.ease && !from ? EXCUSES[Math.floor(Math.random() * EXCUSES.length)] : cup ? `${CUPS[cup.cup].name}, Rennen ${cup.round + 1} von 3` : s.mode === 'knock' ? 'Alle paar Sekunden holt ein Ballon den Letzten ab.' : s.mission ? KINDS[missionOf(s.mission).kind].line : t.line); ctx.audio.play(null); loadWait = 2;
    load = () => {
      race = new Race(s, from); view.shot = 'chase'; view.load(race, book.p.hat); tape = new Tape(); after = 0; saved = 0; wasPlace = race.players.map((k) => k.place); hot = race.time > 0 && race.me.laps.length >= race.laps - 1; quiet = 3; greeted = race.time > 0; best = { t: 0, at: 0 }; taught = '';
      const g = kind === 'time' ? book.ghosts.data[s.track] : undefined; if (g) view.addGhost(g.racer, g.body);
      if (from) freeze = 1.6; else { freeze = 0; book.tally = { hit: 0, lastLapPlace: 0 }; }
      rain.run(!!race.track.wet); players.forEach((c, i) => { c.shared = !!s.second; c.two = book.p.two && !s.second; c.on = i === 0 || c.shared; }); ctx.pausable(true); mode = 'race'; ui.hide(); ui.startHud(race);
      removeActions = [ctx.pauseAction(kind === 'cup' ? 'Später weiterfahren' : 'Rennen verlassen', () => { if (kind === 'cup') book.store(kind, race, cup); else if (stored()) book.clear(); app[kind === 'exam' ? 'exams' : 'title'](); })];
      if (kind !== 'cup') removeActions.unshift(ctx.pauseAction('Neu starten', () => app.again()));
      ctx.audio.layer('hot', 0); if (from && race.time > 0) ctx.audio.play(tune(race)); store();
    };
  }
  const tune = (r: Race) => { const s = songOf(r.track.def.theme); if (r.job && r.job.mission.kind !== 'duell') return s; return (r.knock ? r.left <= 2 : r.me.laps.length >= r.laps - 1) ? hurry(s) : s; };
  const stored = () => kind !== 'time' && kind !== 'exam' && kind !== 'duo';
  /** Time trials start over, everything else can go on after the tab was closed. */
  function store() { if (mode === 'race' && race && stored()) book.store(kind, race, cup); }

  /* ------------------------------------------------ what a race sounds and feels like */
  function hear(e: RaceEvent, r: Race) {
    const o = 'k' in e ? r.karts[e.k] : null, mine = (k: Kart | null) => !!k && r.players.includes(k), me = mine(o), who = o?.id, close = o ? r.players.some((p) => (o.x - p.x) ** 2 + (o.z - p.z) ** 2 < 900) : true, by = 'by' in e && e.by >= 0 ? r.karts[e.by] : null;
    switch (e.t) {
      case 'count': sound('count'); ui.shout(String(e.n)); break;
      case 'go': sound('go'); sound('crowd'); ui.shout('Los!'); ctx.audio.play(tune(r)); break;
      case 'rocketstart': sound('turbo'); ui.toast('Raketenstart!', 'good', who); ctx.haptic('cheer'); break;
      case 'wall': if (me && e.n! > 7) { sound('wall'); ctx.haptic('bump'); } break;
      case 'land': if (me) sound('land'); break;
      case 'drift': if (me) { sound('hop'); ctx.haptic('tick'); } break;
      case 'tier': if (me) { sound('tier', (e.n! - 1) * 4); ctx.haptic('tick'); } break;
      case 'turbo': if (me) { sound('turbo', e.n! * 2 - 2); ctx.haptic('bump'); } break;
      case 'jump': if (me) sound('jump'); break;
      case 'trick': if (me) { sound('trick'); ui.toast('Schöner Sprung!', 'good', who); } break;
      case 'draft': if (me) { sound('wind'); ui.toast('Windschatten!', 'good', who); } break;
      case 'pad': if (me) { sound('pad'); ctx.haptic('tick'); } break;
      case 'coin': if (me) sound('coin', o!.coins * 0.5); break;
      case 'box': if (me) { sound('box'); ctx.haptic('tick'); } break;
      case 'got': if (me) { sound('got'); ui.toast(ITEMS[e.item].name, '', who); } break;
      case 'use': if (me || close) {
        const n: Sound = ({ keks: 'keks', knaeuel: 'throw', biene: 'buzz', marmelade: 'throw', blase: 'bubble', troete: 'horn', stern: 'star', wolke: 'thunder', karotte: 'rocket' } as const)[e.item]; sound(n); if (me) ctx.haptic('bump');
      } if (e.item === 'wolke') for (const p of r.players) if (p !== o && o!.prog < p.prog && !p.finish) ui.toast(`${RACERS[o!.racer].name} schickt den Miesepeter!`, 'bad', p.id); break;
      case 'out': if (!me) { if (mode !== 'race') break; sound('float'); if (e.left === 2) { ui.shout('Finale!', 'long'); ctx.audio.play(tune(r)); ctx.audio.layer('hot', 1); } else ui.toast(`${RACERS[o!.racer].name} fliegt!`, 'good'); } break;
      case 'hit':
        if (by && mine(by) && by !== o) { if (!me) { sound('hitThem'); voice(o!.racer, 3); } ui.toast(`${RACERS[o!.racer].name} erwischt!`, 'good', by.id); if (!me && close) talk(o!, 'ouch', by.id); }
        if (me) { sound('ouch'); voice(o!.racer, 4); ctx.haptic('thud'); if (by && !mine(by)) talk(by, 'gotYou', who!); }
        break;
      case 'pop': if (me) { sound('pop'); ctx.haptic('bump'); } break;
      case 'knock': if (me || mine(r.karts[e.o])) { sound('knock'); ctx.haptic('tick'); } break;
      case 'poof': if (r.players.some((p) => (e.x - p.x) ** 2 + (e.z - p.z) ** 2 < 400)) sound(e.what === 'marmelade' ? 'splat' : 'pop'); break;
      case 'fall': if (me) { sound('fall'); ctx.haptic('thud'); } break;
      case 'back': if (me) sound('rescued'); break;
      case 'lap':
        if (!me) break;
        if (e.n < r.laps - 1) { sound('lap'); ui.toast(kind === 'time' ? `Runde ${e.n}: ${e.time.toFixed(2).replace('.', ',')}` : `Runde ${e.n + 1}`, '', who); break; }
        sound('last'); ui.shout('Letzte Runde!', 'long', who); if (!hot) { hot = true; sound('crowd'); ctx.audio.play(hurry(songOf(r.track.def.theme))); ctx.audio.layer('hot', 1); } break;
      case 'gate': sound(e.ok ? 'gate' : 'miss', e.ok ? Math.min(7, r.job!.next % 8) : 0); if (e.ok) ctx.haptic('tick'); else { ui.toast('Verpasst! +3 Sekunden', 'bad'); ctx.haptic('bump'); } break;
      case 'bank': sound('bank', Math.min(8, e.n / 60)); ui.toast(`+${e.n} Punkte`, 'good'); break;
      case 'finish': if (me && mode === 'race') { if (r.setup.second) through(r, o!.id); else finish(r); } break;
    }
  }
  /** Somebody calls over, but not all the time. */
  function talk(o: Kart, what: Moment, to: number) {
    if (quiet > 0 || race!.players[to].finish) return;
    const list = LINES[o.racer][what]; ui.say(o.racer, list[Math.floor(Math.random() * list.length)], to); voice(o.racer, 1); quiet = 7;
  }
  /** Close at the line? Says so. */
  function photo(r: Race, id: number) { const k = r.karts[id]; if (r.karts.some((o) => o !== k && !o.gone && Math.abs(o.prog - k.prog) < 3.2)) ui.toast('Um Haaresbreite!', 'good', id); }
  const voice = (racer: RacerId, pitch = 0) => sound(VOICES[racer], pitch);
  function finish(r: Race) {
    if (kind === 'time') { const old = book.ghosts.data[r.setup.track]; if (!old || r.me.finish < old.time) { book.ghosts.data[r.setup.track] = { racer: r.me.racer, body: r.me.body, time: r.me.finish, path: tape.path }; book.ghosts.write(); } }
    out = book.finish(r, kind, cup); mode = 'over'; ui.tip(''); after = 3.4; view.shot = 'finish'; players[0].on = false; players[0].release(); ctx.pausable(false); slow = r.solo && kind !== 'time' ? 0 : 1; sound('crowd'); if (kind !== 'time' && !r.knock && !r.job) photo(r, 0);
    const x = out.exam, good = x ? x.stars > 0 : kind === 'time' ? out.record : out.place <= 3; if (x) after = 2.2; ui.shout(x ? (x.mission.limit ? 'Zeit um!' : x.mission.boss ? (x.stars ? 'Gewonnen!' : 'Verloren!') : 'Ziel!') : kind === 'time' ? 'Ziel!' : `Platz ${out.place}!`, 'long'); sound(good ? 'won' : out.place > 5 || x ? 'sigh' : 'done'); voice(r.me.racer, good ? 2 : -3); ctx.haptic('cheer'); ctx.audio.layer('hot', 0); ctx.audio.play(SONGS.ende);
  }

  /** One of two is through. The other one gets a little time. */
  function through(r: Race, id: number) {
    players[id].on = false; players[id].release(); view.done(id); ui.shout(`Platz ${r.karts[id].place}!`, 'long', id); photo(r, id); sound('crowd'); sound(r.karts[id].place <= 3 ? 'won' : 'done'); voice(r.karts[id].racer, 2); ctx.haptic('cheer');
    if (r.players.every((k) => k.finish)) { slow = 1; together(r, 3); } else { closing = 25; ui.toast('Noch 25 Sekunden!', 'bad', 1 - id); }
  }
  function together(r: Race, wait: number) { closing = 0; mode = 'over'; after = wait; players.forEach((c) => { c.on = false; c.release(); }); ctx.pausable(false); out = book.together(r); ctx.audio.layer('hot', 0); ctx.audio.play(SONGS.ende); }

  /** One thing at a time, and only until it was done once. */
  function teach(r: Race) {
    if (r.setup.second) { const tip = r.time < 2.5 ? 'Daumen auf deine Hälfte: <b>ziehen</b> lenkt, <b>weit ziehen</b> driftet, <b>tippen</b> wirft.' : ''; if (tip !== taught) { taught = tip; ui.tip(tip); ui.tip(tip, 1); } return; }
    const l = book.p.learned, k = r.me, two = players[0].two; let tip = '';
    if (kind === 'time' && r.time < 0) tip = 'Drei Turbokekse liegen bereit. <b>Tippen</b> zündet einen.';
    if (r.time < 0) { if (r.job && book.p.marks[r.job.mission.id] === undefined) tip = KINDS[r.job.mission.kind].line; else if (!book.p.stats.starts && book.p.stats.races < 3) tip = 'Leg den Daumen <b>bei der 1</b> auf und lass ihn liegen: Raketenstart!'; }
    else if (!l.steer) tip = 'Daumen auflegen und <b>zur Seite ziehen</b> lenkt. Gas geben deine Pfoten allein.';
    else if (k.item && k.roll <= 0 && l.item < 2) tip = two ? 'Rechts oben auf das Item <b>tippen</b>.' : 'Kurz irgendwo <b>tippen</b> benutzt das Item.';
    else if (l.drift < 3 && r.time > 6 && k.finish === 0) tip = k.drift ? (k.charge > 0.75 ? (two ? 'Jetzt <b>loslassen</b>: Turbo!' : '<b>Zurück zur Mitte</b> oder loslassen: Turbo!') : 'Halten, bis die <b>Funken bunt</b> werden!') : two ? 'In Kurven <b>Drift halten</b>.' : 'In Kurven <b>ganz weit ziehen</b>: Drift!';
    if (tip !== taught) ui.tip((taught = tip));
    if (!l.steer && Math.abs(r.input.steer) > 0.5) { best.at++; if (best.at > 45) { l.steer = true; best.at = 0; } }
  }

  // Turning the kart in the garage with a finger.
  let turning: { x: number; id: number } | null = null;
  ctx.ui.addEventListener('pointerdown', (e) => { if ((e.target as Element).closest('[data-turn]')) { turning = { x: e.clientX, id: e.pointerId }; view.spinning = false; } });
  const move = (e: PointerEvent) => { if (turning?.id === e.pointerId) { view.turn += (e.clientX - turning.x) * 0.012; turning.x = e.clientX; } }, drop = (e: PointerEvent) => { if (turning?.id === e.pointerId) { turning = null; view.spinning = true; } };
  window.addEventListener('pointermove', move); window.addEventListener('pointerup', drop); window.addEventListener('pointercancel', drop);

  ui.pics = view.pictures();
  app.title();

  return {
    update(dt) {
      if (mode === 'load' || !race) return;
      clock += dt;
      if (mode === 'garage' || mode === 'podium') return;
      if (freeze > 0) { engine.run(0, 0, false); freeze -= dt; if (freeze <= 0) ui.shout('Weiter!'); return; }
      if (mode === 'race') { players.forEach((c) => { if (c.on) c.feed(race!, dt); }); teach(race); quiet -= dt; if (closing > 0 && (closing -= dt) <= 0) { ui.shout('Zeit um!', 'long'); together(race, 2); } }
      // The moment at the line, stretched a little.
      if (slow > 0) slow -= dt;
      race.step(slow > 0 ? dt * 0.25 : dt); view.keep(race);
      if (mode === 'title') { for (const e of race.events) view.on(e, race); race.events.length = 0; if (race.me.finish > 0) { demo(); } return; }
      const events = race.events; race.events = [];
      for (const e of events) { view.on(e, race); if (mode === 'race' && kind !== 'duo') book.note(e, race); hear(e, race); }
      const k = race.me;
      if (mode === 'race') {
        if (kind === 'time' && race.time > 0) { tape.add(k.x, k.y, k.z, k.a, dt); if (view.ghost) view.ghost.at = Tape.at(book.ghosts.data[race.setup.track]?.path ?? [], race.time); }
        if (!greeted && race.time > -2.6 && race.karts.length > 2) { greeted = true; quiet = 0; const o = race.karts.find((x) => !x.human && x.place === race!.me.place - 1); if (o) talk(o, 'start', 0); }
        race.players.forEach((k, i) => {
          if (k.place !== wasPlace[i] && race!.time > 2 && !k.finish) {
            const up = k.place < wasPlace[i], o = race!.order[up ? k.place : k.place - 2]; sound(up ? 'up' : 'down');
            if (o && !o.gone && !race!.players.includes(o) && !o.finish && (o.x - k.x) ** 2 + (o.z - k.z) ** 2 < 100) { if (quiet > 0) voice(o.racer); else talk(o, up ? 'behind' : 'ahead', i); }
          }
          wasPlace[i] = k.place;
          if (k.roll > 0) { const n = Math.floor(k.roll * 12); if (n !== rolled[i]) { rolled[i] = n; sound('roll', n % 4); } }
          if (k.drift && k.air === 0) sound('screech', k.charge);
          if (k.lost > 1.2 && k.lost < 1.2 + dt * 1.5) ui.toast('Andersrum!', 'bad', i);
        });
        if (race.knock && race.time > 0) { const n = Math.ceil(race.fuse); if (n !== ticked) { ticked = n; if (n <= 3 && race.left > 1 && k.place === race.left) { sound('count', 3 - n); ctx.haptic('tick'); } } }
        const left = race.job?.left(race.time); if (left && race.time > 0 && left < 5) { const n = Math.ceil(left); if (n !== ticked) { ticked = n; sound('count', 5 - n); } }
        if ((saved += dt) > 6) { saved = 0; if (race.time > 0) store(); }
      }
      const loud = race.players.reduce((a, b) => (b.v > a.v ? b : a)); engine.run(clamp(loud.v / race.base, 0, 1.6), loud.boost > 0 || loud.rocket > 0 ? 1 : 0, mode === 'race' && loud.rescue <= 0);
      if (mode === 'over' && !ui.open && (after -= dt) <= 0) { ui.stopHud(); if (kind === 'duo') ui.versus(race, out!); else ui.result(race, kind, cup, out!); }
    },
    render(alpha, dt) {
      if (mode === 'load') { if (loadWait-- <= 0) { load?.(); load = null; } return; }
      view.draw(race, freeze > 0 ? 1 : alpha, dt);
      if ((mode === 'race' || mode === 'over') && race) ui.drawHud(race, clock);
    },
    pause() { store(); book.write(); },
    resume() { if (mode === 'race' && race && race.time > 0) { freeze = 0.9; ui.shout('Bereit?'); } },
    destroy() { window.removeEventListener('pointermove', move); window.removeEventListener('pointerup', drop); window.removeEventListener('pointercancel', drop); engine.destroy(); rain.destroy(); players.forEach((c) => c.destroy()); view.destroy(); },
    ...(ctx.debug && { debug: { get race() { return race; }, get mode() { return mode; }, book, view, ui, app, controls: players[0], players } }),
  };
};
export default create;
