import type { CreateGame, Game, Touch } from '@kit';
import { LEGS, PRIZE, STAGES, cupHole, outcome, played, rivalOf, rivalRound, score, startCup, type Cup } from './cup';
import { DAILY, FRESH, PARTY_CAP, Progress, TRAILS, WORLD_NAMES, advance, dailyHoles, runHearts, runPar, scored, startParty, startRun, today, turnOf, unkey, verdict, type Party, type Gain, type Key, type Run } from './progress';
import type { HoleDef, P3, Treat, WorldId } from './sim/course';
import { courseOf, type HoleId } from './sim/holes';
import { courseOfOwn, decode, encode } from './sim/own';
import { Replay } from './sim/replay';
import solutions from './sim/solutions.json';
import type { Shot } from './sim/solve';
import { TRICKS, courseOfTrick, goalText, judge, standing } from './sim/tricks';
import { World, type SimEvent, type State } from './sim/world';
import { SONGS, play, type Sound } from './sound';
import { Cups } from './ui/cups';
import { SKINS, type SkinId } from './view/balls';
import { Ui, runInfo } from './ui/ui';
import { Workshop } from './ui/workshop';
import { Actor } from './view/actor';
import { Aim } from './view/aim';
import { Camera } from './view/camera';
import { Fx } from './view/fx';
import { Stage } from './view/gl';
import { drawArt } from './view/icons';
import { HoleView } from './view/scene';
import { THEMES } from './view/theme';

type Round = { kind: 'tour'; key: Key } | { kind: 'daily'; key: Key; day: string; scores: number[] } | { kind: 'run'; key: Key; run: Run } | { kind: 'trick'; key: Key; trick: number } | { kind: 'party'; key: Key; party: Party } | { kind: 'cup'; key: Key; cup: Cup }
  /** A hole somebody built, as text. `slot` is its place in the own collection, -1 for one that came through a link. */
  | { kind: 'own'; key: Key; code: string; slot: number };
/** The hole on the table, wherever it comes from. */
interface Place { world: WorldId; mirror: boolean; def: HoleDef }
/** Pull length in CSS pixels for a full-power putt, and the part that does nothing. */
const PULL = 118, DEAD = 13;
const PUTTS = solutions as unknown as Record<string, Shot[]>;
const { hypot, min, max, PI } = Math;
const TREATS: Record<Treat, string> = { hopp: 'Tippen: Die Kugel hüpft!', halt: 'Tippen: Sie bleibt sofort kleben!', kurs: 'Tippen: Sie dreht zum Loch!' };
/** What newcomers see behind the title, one after the other. */
const SIGHTS: Key[] = ['wiese/2', 'rummel/4', 'lagune/1', 'schloss/0', 'spiel/2'];

const create: CreateGame = (ctx) => {
  const { audio, haptic, input } = ctx, stage = new Stage(ctx.canvas), art = drawArt(stage), progress = new Progress(ctx.save('fortschritt', FRESH)), open = ctx.save<{ round: Round | null; state: State | null; tick: number }>('runde', { round: null, state: null, tick: 0 }), lots = ctx.save('bahnen', { list: [] as string[] });
  const camera = new Camera(stage), fx = new Fx(), aim = new Aim(stage), actor = new Actor(stage, progress.data.skin);
  let world!: World, view: HoleView | null = null, key: Key = 'wiese/0', here: Place = unkey(key), sign = '', mode: 'title' | 'look' | 'play' | 'done' | 'reel' = 'title', round: Round | null = null, wait = 0, after: (() => void) | null = null, trail = 0, trailN = 0, tipOn = false, demo: { play: Replay; hold: number } | null = null, notch = 0;
  /** Speed of the course clock: slow at the cup, fast under a resting thumb. */
  let rate = 1, owed = 0, held = 0, peek = 0, tense = 0, rolled = 0, fails = 0, trick = -1, last: { from: P3; pts: P3[] } | null = null, trace: { from: P3; pts: P3[] } | null = null;
  /** The rival of a cup match. It plays its recorded round on a course of its own, tick by tick with ours. */
  let foe: { play: Replay; world: World; actor: Actor; name: string } | null = null;
  let pull: { touch: Touch | null; angle: number; power: number } | null = null, path: P3[] = [], pathFor = '', keyAim = { on: false, angle: PI / 2, power: 0.4 };
  /** The putt that is under way or was the last one, exact enough to show it again: `uses` are the ticks on which treats were used. */
  let shot: { state: State; angle: number; power: number; uses: number[]; ticks: number } | null = null, back: (() => void) | null = null, linger = 0, sight = 0;
  const sound = (s: Sound, pitch = 0) => play(audio, s, pitch);

  const ui = new Ui(ctx.ui, art, progress, {
    sound, play: (k) => { round = { kind: 'tour', key: k }; begin(k); }, resume, look: (k) => { if (k !== key || mode !== 'look') show(k); }, daily, run: runMenu, trick: startTrick, party: (skins, holes) => handOver(startParty(progress, skins, holes), ''),
    wear: (s) => { progress.data.skin = s; progress.write(); actor.wear(s); actor.happy = 1.2; }, trail: (t) => { progress.data.trail = t; progress.write(); },
    again: () => { if (mode === 'play' && round && !after) begin(key); }, tip: showTip, overview: (on) => { camera.overview = on; },
    cups: () => cups.shelf(home), shop: () => shop.list(), rebuild: () => { if (round?.kind === 'own') { const { slot } = round; forget(); title(true); shop.edit(slot); } },
  }, haptic);
  const cups = new Cups(ui, progress, (w, tier) => match(startCup(w, tier, tier > (progress.data.cups[w] ?? 0) ? progress.data.stages[w] ?? 0 : 0)));
  const shop = new Workshop(home, ui, stage, progress, lots, { play: playOwn, gone: (slot) => { const r = open.data.round; if (r?.kind === 'own' && r.slot >= slot) forget(); } });

  /* ------------------------------------------------ putting a hole on the table */
  function build(k: Key, state?: State) {
    const special = round?.kind === 'trick' ? round.trick : -1, own = round?.kind === 'own' ? decode(round.code) : null, course = own ? courseOfOwn(own) : special >= 0 ? courseOfTrick(TRICKS[special]) : courseOf(unkey(k).id), now = own ? encode({ ...own, record: 0, name: '' }) : `${k} ${special}`;
    here = own ? { world: own.world, mirror: false, def: course.def } : unkey(k); banish();
    if (sign !== now) last = null; else if (trace?.pts.length) last = trace;
    if (!view || sign !== now) { view?.dispose(); view = new HoleView(stage, course, here.world, [...(own ? now : unkey(k).id)].reduce((s, c) => s * 31 + c.charCodeAt(0), 7) >>> 0); stage.scene.add(view.root); }
    sign = now;
    key = k; trick = special; world = new World(course, state); owed = tense = peek = rolled = 0; rate = 1; trace = null;
    view.root.scale.x = here.mirror ? -1 : 1; stage.uniforms.uSide.value = here.mirror ? -1 : 1; view.root.add(actor.root, fx.points, aim.root);
    const { ball } = world; actor.place(ball.x, ball.y, ball.h); actor.happy = 0; fx.clear(); view.showCoins(world.s.coins); camera.mirror = here.mirror; drop();
  }
  function banish() { foe?.actor.dispose(); foe = null; }
  function summon(cup: Cup) {
    const { skin } = rivalOf(cup), actor = new Actor(stage, skin); const w = new World(world.c); foe = { play: new Replay(w, rivalRound(cup)), world: w, actor, name: SKINS[skin].name };
    view!.root.add(actor.root); const { ball } = foe.world; actor.place(ball.x, ball.y, ball.h);
    // After a break it stands where it would be by now.
    while (foe.world.s.tick < world.s.tick) stepFoe(false);
  }
  function stepFoe(loud = true) {
    const f = foe!, w = f.world; if (f.play.step() && loud) { f.actor.bump(4); ui.rival(f.play.i, false); }
    const list = w.events; w.events = [];
    if (loud) for (const e of list) { if (e.t === 'bump') f.actor.bump(9); else if (e.t === 'out') f.actor.sad = 2; else if (e.t === 'back') f.actor.place(w.ball.x, w.ball.y, w.ball.h); else if (e.t === 'cup') { sound('lip', -3); ui.rival(f.play.i, true); if (mode === 'play' && !after) ui.toast(`${f.name} ist drin!`, 1.4); } }
  }
  /** Room the menus take. A phone held sideways has them on the right instead of below. */
  function frame(low: number, high: number, side = 0) { const wide = side > 0 && ctx.view.width > ctx.view.height; camera.low = wide ? 0.05 : low; camera.high = high; camera.side = wide && ctx.view.height * ctx.view.css <= 560 ? side : 0; if (wide && !camera.side) camera.low = low; }
  /** Behind menus: the hole plays itself with the stored solution. */
  function show(k: Key) { mode = 'look'; build(k); camera.idle = true; frame(0.53, 0.08, 0.54); camera.start(world, false); startDemo(); audio.play(SONGS[unkey(k).world]); }
  /** A way into the cup that is known to work. */
  const way = (): Shot[] | undefined => (round?.kind === 'own' ? undefined : PUTTS[trick >= 0 ? `trick/${trick}` : unkey(key).id]);
  function startDemo() { const s = way(); demo = s ? { play: new Replay(world, s), hold: 60 } : null; }
  function menus(keep = false) { mode = 'title'; demo = null; banish(); actor.wear(progress.data.skin); after = null; if (!keep) round = null; ctx.pausable(false); ui.hud(null); ui.hush(); tipOn = false; }

  /** `quiet` when another menu opens right on top, so that the present is not covered. */
  function title(quiet = false) {
    menus();
    const r = open.data.round, k = r?.key ?? (progress.data.seen ? progress.next() : SIGHTS[sight]); build(k); camera.idle = true; frame(0.27, 0.2); camera.start(world, false); startDemo(); audio.play(SONGS.menu);
    ui.title({ resume: r ? (r.kind === 'daily' ? `Tagesrunde ${r.scores.length + 1}/${DAILY}` : r.kind === 'run' ? `Dauerlauf ${r.run.n + 1}` : r.kind === 'trick' ? `Kunststück „${TRICKS[r.trick].name}“` : r.kind === 'cup' ? `Pokal, ${STAGES[r.cup.stage]}` : r.kind === 'own' ? `„${decode(r.code)?.name}“` : r.kind === 'party' ? `Zu mehrt, Bahn ${(turnOf(r.party)?.hole ?? 0) + 1}` : `${WORLD_NAMES[unkey(r.key).world]} ${unkey(r.key).index + 1}`) : null, starter: progress.data.totals.holes, dailyDone: progress.data.daily.day === today() && progress.data.daily.paid });
    if (!quiet && progress.data.seen && !location.hash.startsWith('#bahn=')) { const g = progress.unwrap(); if (g) ui.gift(g.skin, g.buttons, title); }
  }
  function home() { title(); }
  function begin(k: Key, state?: State) {
    demo = null; after = null; tipOn = false; build(k, state); mode = 'play'; camera.idle = false; frame(0.05, 0.13);
    const again = !!state, u = unkey(k), { def } = here; if (round?.kind === 'cup') summon(round.cup); camera.start(world, !again && !(ctx.debug && location.hash === '#fast'));
    ui.close(); ui.hush(); const t = round?.kind === 'trick' ? TRICKS[round.trick] : null; actor.wear(round?.kind === 'party' ? round.party.skins[turnOf(round.party)!.player] : progress.data.skin);
    ui.hud(round?.kind === 'run' ? runInfo(round.run) : t ? { title: t.name, sub: t.strokes < 9 ? `höchstens ${t.strokes}` : '', task: standing(t, world.s) } : round?.kind === 'cup' ? { title: def.name, sub: `Par ${def.par}`, once: true, duel: { me: progress.data.skin, foe: rivalOf(round.cup).skin, score: score(round.cup) } } : round?.kind === 'own' ? { title: def.name, sub: decode(round.code)!.record ? `Rekord ${def.par}` : '', build: round.slot >= 0 } : { title: def.name, sub: `Par ${def.par}`, once: round?.kind === 'party' }); if (foe) ui.rival(foe.play.i, foe.world.s.mode === 'cup'); counts(); ctx.pausable(true); input.release();
    if (t) ui.toast(goalText(t), 3.4);
    else ui.toast(round?.kind === 'party' ? `Bahn ${turnOf(round.party)!.hole + 1} von ${round.party.holes.length}` : round?.kind === 'daily' ? `Bahn ${round.scores.length + 1} von ${DAILY}` : round?.kind === 'run' ? `Bahn ${round.run.n + 1}` : round?.kind === 'cup' ? (round.cup.mine.length < LEGS ? `${STAGES[round.cup.stage]}, Bahn ${round.cup.mine.length + 1} von ${LEGS}` : 'Stechen!') : round?.kind === 'own' ? WORLD_NAMES[here.world] : `${WORLD_NAMES[u.world]} ${u.index + 1}`, 1.7); audio.play(SONGS[here.world]); store();
  }
  function counts() { ui.strokes(world.s.strokes, world.s.coins, round?.kind === 'run' ? max(0, runHearts(round.run, world.s.strokes)) : undefined); }
  function store() { if (mode !== 'play' || !round || after || world.s.mode === 'cup') return; open.data.round = round; if (world.ready) open.data.state = structuredClone(world.s); else if (!open.data.state || open.data.state.strokes > world.s.strokes) open.data.state = null; open.write(); }
  /** A putt counts the moment it is made, so closing the tab does not undo it. */
  function storePutt(before: State) { if (!round) return; open.data.round = round; open.data.state = { ...before, strokes: world.s.strokes }; open.write(); }
  /** The last putt once more, up close and slowly. */
  function reel(done: () => void) {
    if (!shot || mode !== 'done') return;
    const { state, angle, power, uses } = shot; mode = 'reel'; build(key, structuredClone(state)); demo = { play: new Replay(world, [[0, angle, power, ...uses]]), hold: 24 }; frame(0.08, 0.08); camera.start(world, false); camera.close = true; linger = 0; ui.film(true);
    back = () => { back = null; demo = null; mode = 'done'; camera.close = false; frame(0.36, 0.13, 0.4); ui.film(false); done(); };
  }
  function forget() { open.data.round = null; open.data.state = null; open.write(); }
  function resume() { const r = open.data.round, s = open.data.state; if (!r) return; round = r; begin(r.key, s ?? undefined); }

  /* ------------------------------------------------ rounds */
  function daily() {
    const day = today(), keys = dailyHoles(day, progress), { data } = progress, best = data.daily.day === day && data.daily.strokes ? data.daily.strokes : null, was = open.data.round;
    if (was?.kind === 'daily' && was.day === day) { resume(); return; }
    ui.dailyCard(keys, [], best, () => { round = { kind: 'daily', key: keys[0], day, scores: [] }; begin(keys[0]); }, title);
  }
  function runMenu() { const was = open.data.round; if (was?.kind === 'run') { resume(); return; } ui.runCard(progress.data.run, () => { const run = startRun(progress); round = { kind: 'run', run, key: run.key }; begin(run.key); }, title); }
  function runEnd(n: number) {
    const record = n > progress.data.run, gain = n; progress.data.run = max(progress.data.run, n); progress.data.buttons += gain; const skins = progress.goals(); progress.write(); forget(); menus(); sound(record ? 'good' : 'sad');
    ui.runOver(n, record, gain, skins, () => { const run = startRun(progress); round = { kind: 'run', run, key: run.key }; begin(run.key); }, title);
  }

  /* Challenges: a miss starts over by itself, so the next try is only a pull away. */
  function startTrick(i: number) { fails = 0; round = { kind: 'trick', key: TRICKS[i].hole, trick: i }; begin(TRICKS[i].hole); }
  function missed() { if (after) return; drop(); fails++; actor.sad = 1.2; ui.toast(['Knapp daneben!', 'Gleich nochmal!', 'Fast!'][fails % 3], 1.1); sound('lip'); const s = world.s.strokes; progress.data.totals.strokes += s; wait = 1; after = () => { begin(key); camera.skip(); ui.toast(goalText(TRICKS[trick]), 2.2); if (fails >= 3) ui.tipButton(true); }; }
  function mastered(i: number) {
    const gain = progress.medal(i); forget();
    after = () => {
      mode = 'done'; ctx.pausable(false); ui.hud(null); frame(0.36, 0.13, 0.4);
      const n = TRICKS.length, next = Array.from({ length: n - 1 }, (_, k) => (i + 1 + k) % n).find((k) => progress.trickOpen(k) && !progress.data.tricks.includes(k)), show = (f: () => void) => { const list = [...gain.skins], one = () => { const s = list.shift(); if (s) ui.reveal(s, one); else f(); }; return one; };
      ui.trickDone(i, gain, { next: next === undefined ? null : show(() => startTrick(next)), again: show(() => startTrick(i)), list: show(() => { title(); ui.tricks(title); }), film: () => reel(() => {}) });
    };
  }

  /* Several players: between two turns the phone changes hands behind a card. */
  function handOver(party: Party, note: string) {
    const turn = turnOf(party);
    if (turn) {
      const k = party.holes[turn.hole], next: Round = { kind: 'party', key: k, party };
      mode = 'done'; ctx.pausable(false); ui.hud(null); open.data.round = next; open.data.state = null; open.write();
      ui.partyTable(party, note, { go: () => { round = next; trace = last = null; begin(k); }, back: title });
      return;
    }
    progress.data.totals.parties++; const skins = progress.goals(); progress.write(); forget(); menus(); sound('ace');
    ui.partyTable(party, '', { go: () => handOver(startParty(progress, party.skins, party.holes.length), ''), back: title, new: skins });
  }
  function turnDone(party: Party, strokes: number, note: string) { const next = scored(party, turnOf(party)!.player, strokes); handOver(next, note); }

  /* Cups: the rival rolls along as a see-through ball. */
  function match(cup: Cup) { const k = cupHole(cup); round = { kind: 'cup', key: k, cup }; open.data.round = round; open.data.state = null; open.write(); menus(true); cups.meet(cup, () => { round = { kind: 'cup', key: k, cup }; begin(k); }, cupMenu); }
  function cupMenu() { title(true); cups.shelf(home); }
  function legDone(mine: number) {
    if (round?.kind !== 'cup') return;
    const next = played(round.cup, mine), end = outcome(next), { world: w, tier, stage } = next, final = stage === STAGES.length - 1;
    const prize = end === 'won' && final ? progress.wonCup(w, tier, PRIZE[tier]) : null;
    if (end === 'won' && !final) { progress.data.stages[w] = stage + 1; progress.write(); }
    if (end === 'open') { open.data.round = { kind: 'cup', key: cupHole(next), cup: next }; open.data.state = null; open.write(); } else forget();
    after = () => {
      mode = 'done'; ctx.pausable(false); ui.hud(null); frame(0.4, 0.13, 0.4); if (end !== 'open') sound(end === 'won' ? 'good' : 'sad');
      cups.leg(next, end, { go: () => {
        if (end === 'open') { round = { kind: 'cup', key: cupHole(next), cup: next }; begin(round.key); }
        else if (end === 'lost') match(startCup(w, tier, stage)); else if (!final) match(startCup(w, tier, stage + 1));
        else { const list = [...prize!.skins], one = () => { const s = list.shift(); if (s) ui.reveal(s, one); else cupMenu(); }; cups.trophy(w, tier, prize!.buttons, one); }
      }, back: cupMenu });
    };
  }
  function ownDone(strokes: number) {
    if (round?.kind !== 'own') return;
    const r = round, own = decode(r.code)!, was = own.record; forget();
    let skins: SkinId[] = [];
    if (r.slot >= 0 && (!was || strokes < was)) { own.record = strokes; r.code = lots.data.list[r.slot] = encode(own); lots.write(); if (!was) { progress.data.totals.built++; skins = progress.goals(); progress.write(); } }
    after = () => {
      mode = 'done'; ctx.pausable(false); ui.hud(null); frame(0.4, 0.13, 0.4);
      const again = () => { round = { ...r }; begin(r.key); }, show = () => shop.done(own, r.slot, strokes, was, { again, back: () => { title(r.slot >= 0); if (r.slot >= 0) shop.lot(r.slot); } }), one = () => { const s = skins.shift(); if (s) ui.reveal(s, one); else show(); }; one();
    };
  }
  function playOwn(code: string, slot: number) { round = { kind: 'own', key: 'wiese/0', code, slot }; begin('wiese/0'); }

  /** What was special about the putt that went in. */
  function style() {
    const { banks = 0, coins, strokes } = world.s, [x, y] = world.c.def.cup, far = trace ? hypot(trace.from[0] - x, trace.from[1] - y) : 0;
    return banks >= 3 ? `Bandenkunst: ${banks}-mal abgeprallt` : far > 7 && strokes > 1 ? 'Fernschuss über die halbe Bahn' : coins === 7 && strokes <= here.def.par ? 'Alles eingesammelt und trotzdem pünktlich' : '';
  }
  /** The ball is in. */
  function holed() {
    const { strokes, coins } = world.s, r = round!;
    if (r.kind === 'trick' && judge(TRICKS[r.trick], world.s) !== 'won') { missed(); return; }
    const par = r.kind === 'run' ? runPar(r.run) : here.def.par, ace = strokes === 1;
    const first = r.kind === 'own' && !decode(r.code)!.record;
    ui.toast(first && !ace ? 'Geschafft!' : verdict(par, strokes), 1.6, true); sound(ace ? 'ace' : strokes <= par ? 'good' : 'star'); haptic('cheer'); view!.cheer();
    const [x, y] = world.c.def.cup, h = world.c.floorAt(x, y); fx.burst(x, y, h + 0.2, { n: ace ? 110 : strokes <= par ? 60 : 24, colors: ['#ff7fa5', '#7fd8c4', '#ffd45e', '#a98bff', '#ffffff'], speed: 2.6, up: 6.5, life: 1.5, size: 4, end: 2, fall: 9, drag: 0.8 });
    progress.data.seen = true;
    wait = ace ? 1.8 : 1.35;
    if (r.kind === 'tour') { const g = progress.finish(key, strokes, coins); forget(); const how = style(); after = () => result(g, how); return; }
    if (r.kind === 'own') { ownDone(strokes); return; }
    const t = progress.data.totals; t.holes++; t.strokes += strokes; if (ace) t.aces++;
    if (r.kind === 'trick') { mastered(r.trick); return; }
    if (r.kind === 'cup') { progress.goals(); progress.write(); legDone(strokes); return; }
    if (r.kind === 'party') { const next = scored(r.party, turnOf(r.party)!.player, strokes), turn = turnOf(next); open.data.round = turn ? { kind: 'party', key: next.holes[turn.hole], party: next } : null; open.data.state = null; open.write(); after = () => turnDone(r.party, strokes, strokes === 1 ? 'Ein Schlag!' : `Drin mit ${strokes} Schlägen`); return; }
    if (r.kind === 'daily') {
      const scores = [...r.scores, strokes], keys = dailyHoles(r.day, progress), done = scores.length >= DAILY;
      if (done) { const sum = scores.reduce((a, b) => a + b, 0), d = progress.data.daily, same = d.day === r.day; if (!same || !d.paid) { progress.data.buttons += 10; t.daily++; } progress.data.daily = { day: r.day, strokes: same && d.strokes ? min(d.strokes, sum) : sum, paid: true }; progress.goals(); forget(); }
      else { open.data.round = { ...r, key: keys[scores.length], scores }; open.data.state = null; open.write(); }
      progress.write();
      after = () => { if (done) menus(); else mode = 'done'; ctx.pausable(false); ui.hud(null); ui.dailyCard(keys, scores, null, () => { round = done ? { kind: 'daily', key: keys[0], day: r.day, scores: [] } : { ...r, key: keys[scores.length], scores }; begin(round.key); }, title); };
      return;
    }
    const n = advance(progress, r.run, strokes); progress.data.run = max(progress.data.run, n.n); progress.write();
    open.data.round = { kind: 'run', run: n, key: n.key }; open.data.state = null; open.write();
    after = () => { mode = 'done'; ctx.pausable(false); const d = n.hearts - r.run.hearts; ui.between(`${n.n} geschafft`, d > 0 ? `Ein Herz dazu, jetzt ${n.hearts}.` : d < 0 ? `Noch ${n.hearts} ${n.hearts === 1 ? 'Herz' : 'Herzen'}.` : 'Kein Herz verloren.', () => { round = { kind: 'run', run: n, key: n.key }; begin(n.key); }); };
  }
  function result(g: Gain, how: string) {
    mode = 'done'; ctx.pausable(false); ui.hud(null); frame(0.36, 0.13, 0.4);
    const next = progress.after(key), map = () => { const u = unkey(next ?? key); menus(); ui.worlds(u.world, u.mirror, title); }, go = () => { round = { kind: 'tour', key: next! }; begin(next!); };
    const cont = g.skins.length ? (f: () => void) => () => { const list = [...g.skins], one = () => { const s = list.shift(); if (s) ui.reveal(s, one); else f(); }; one(); } : (f: () => void) => f;
    ui.result(g, how, { next: next ? (unkey(next).world !== unkey(key).world ? WORLD_NAMES[unkey(next).world] : 'Nächste Bahn') : null, go: cont(go), again: cont(() => { round = { kind: 'tour', key }; begin(key); }), home: cont(map), film: () => reel(() => {}) });
  }
  const offs = [ctx.pauseAction('Bahn neu beginnen', () => { if (mode === 'play' && round && !after && round.kind !== 'run' && round.kind !== 'party' && round.kind !== 'cup') begin(key); }), ctx.pauseAction('Zum Titel', () => { if (mode === 'play') { if (!after) store(); title(); } })];

  /* ------------------------------------------------ aiming */
  const mirrored = () => here.mirror;
  function drop() { pull = null; path = []; pathFor = ''; actor.pull = 0; keyAim.on = false; camera.lead = { x: 0, y: 0 }; }
  input.on('down', (t) => {
    if (mode === 'reel') { back?.(); return; }
    // With a treat in hand a tap uses it. That finger does nothing else.
    if (mode === 'play' && !after && world.armed) { use(); return; }
    if (mode !== 'play' || after) return;
    if (camera.flying) { camera.skip(); }
    if (input.touches.size > 1) { drop(); pinchFrom = null; return; }
    ui.coach(false); ui.lookEnd(); pull = { touch: t, angle: 0, power: 0 }; held = 0; notch = 0; keyAim.on = false;
  });
  let pinchFrom: { d: number; x: number; y: number; px: number; py: number; zoom: number } | null = null;
  input.on('move', () => {
    if (mode !== 'play') return;
    const [a, b] = [...input.touches.values()];
    if (a && b) {
      const d = hypot(a.x - b.x, a.y - b.y), x = (a.x + b.x) / 2, y = (a.y + b.y) / 2;
      if (!pinchFrom) pinchFrom = { d, x, y, px: camera.px, py: camera.py, zoom: camera.pinch };
      const g = stage.ground((x - pinchFrom.x) / stage.scale / stage.zoom, (y - pinchFrom.y) / stage.scale / stage.zoom);
      camera.px = pinchFrom.px - g.x * (mirrored() ? -1 : 1); camera.py = pinchFrom.py + g.z; camera.pinch = min(1.8, max(0.55, (pinchFrom.zoom * d) / pinchFrom.d));
      return;
    }
    if (!pull?.touch) return;
    const t = pull.touch, css = ctx.view.css, dx = (t.startX - t.x) * css, dy = (t.startY - t.y) * css, l = hypot(dx, dy), g = stage.ground(dx, dy);
    pull.power = l < DEAD ? 0 : min(1, (l - DEAD) / (PULL - DEAD)); pull.angle = Math.atan2(-g.z, g.x * (mirrored() ? -1 : 1));
    const n = Math.floor(pull.power * 10); if (n !== notch) { if (n > notch) { sound('stretch', n * 1.6); haptic('tick'); } notch = n; }
  });
  input.on('up', (t) => {
    if (input.touches.size < 2) pinchFrom = null;
    if (!pull || pull.touch !== t) return;
    const { angle, power } = pull; drop();
    if (mode === 'play' && !after && power > 0.02) putt(angle, power);
  });
  function use() { if (!world.armed) return; const { treat } = world.s; shot?.uses.push(shot.ticks); world.use(); if (treat && !progress.data.treats.includes(treat)) { progress.data.treats.push(treat); progress.write(); } }
  function putt(angle: number, power: number) {
    if (!world.ready) return;
    const before = structuredClone(world.s);
    const from: P3 = [before.ball.x, before.ball.y, before.ball.h];
    if (!world.shoot(angle, max(0.05, power))) return;
    trace = { from, pts: [] }; rolled = 0; shot = { state: before, angle, power, uses: [], ticks: 0 };
    tipOn = false; camera.free(); ui.tipButton(false); actor.bump(3 + power * 6); camera.punch(power * 0.55, -Math.cos(angle) * (mirrored() ? -1 : 1), -Math.sin(angle)); counts(); if (mode === 'play') storePutt(before);
  }
  input.on('key', (k) => {
    if (mode === 'reel') { back?.(); return; }
    ui.onKey?.(k);
    if (mode !== 'play' || after) return;
    if (k === 'KeyR' && round?.kind !== 'party' && round?.kind !== 'run' && round?.kind !== 'cup') begin(key);
    if (k === 'Space' || k === 'Enter') { if (world.armed) use(); else if (camera.flying) camera.skip(); else if (keyAim.on) { const { angle, power } = keyAim; drop(); putt(angle, power); } else { keyAim.on = true; const [cx, cy] = world.c.def.cup; keyAim.angle = Math.atan2(cy - world.ball.y, cx - world.ball.x); } }
  });
  function showTip() { begin(key); camera.skip(); tipOn = true; ui.toast(way()?.[0][3] === undefined ? 'So könnte es gehen' : 'So könnte es gehen. Unterwegs tippen!', 2.4); }

  /* ------------------------------------------------ what happens on the course */
  function hear(e: SimEvent, loud: boolean) {
    const b = world.ball, s = (n: Sound, p = 0) => { if (loud) sound(n, p); else if (mode === 'reel') sound(n, p - 5); }, T = THEMES[here.world];
    const idx = 'thing' in e ? world.c.def.things!.indexOf(e.thing) : -1;
    switch (e.t) {
      case 'putt': s('putt', e.power * 5 - 2); if (e.power > 0.5) s('swing'); fx.burst(b.x, b.y, b.h - 0.12, { n: 5 + e.power * 14, colors: ['#ffffff', T.felt], speed: 1 + e.power * 2.4, up: 1.6, life: 0.45, size: 4, fall: 6, drag: 3 }); if (loud) haptic(e.power > 0.6 ? 'bump' : 'tick'); break;
      case 'wall': s('wall', min(9, e.speed * 1.2) - 3); actor.bump(min(7, e.speed)); if (e.speed > 2) fx.burst(e.x, e.y, e.h, { n: min(14, 2 + e.speed * 1.5), colors: [T.curb[0], T.curb[1], '#ffffff'], speed: 1.5, up: 2, life: 0.4, size: 3, drag: 2 }); if (e.speed > 5) { camera.punch(0.35); if (loud) haptic('tick'); } break;
      case 'land': s('land', 3 - e.speed * 0.5); actor.bump(e.speed * 1.2); fx.burst(b.x, b.y, b.h - 0.15, { n: 9, colors: ['#ffffff', T.felt], speed: 1.8, up: 1, life: 0.4, size: 4, drag: 4 }); break;
      case 'bump': s('boing', (idx % 4) * 2); view!.poke(idx); actor.bump(9); actor.shine(); camera.punch(0.4); if (loud) { haptic('bump'); progress.data.totals.bumps++; } fx.burst(b.x, b.y, e.h, { n: 14, colors: [...T.bits, '#ffffff'], speed: 2.6, up: 3, life: 0.55, size: 4 }); break;
      case 'hit': if (e.thing.kind === 'train') s('toot'); if (e.thing.kind === 'bell') { s('bell'); view!.poke(idx); } s('bonk', min(6, e.speed)); actor.bump(6); camera.punch(0.3); fx.burst(b.x, b.y, b.h + 0.1, { n: 8, colors: ['#ffe27a', '#ffffff'], speed: 2, up: 2.4, life: 0.4, size: 4 }); if (loud) haptic('bump'); break;
      case 'boost': s('boost'); fx.burst(b.x, b.y, b.h, { n: 12, colors: ['#ffcf4a', '#ff9d4a', '#fff6c4'], speed: 1.4, up: 1, life: 0.5, size: 4, drag: 2 }); break;
      case 'jump': s('jump'); view!.poke(idx); actor.bump(-10); fx.burst(b.x, b.y, b.h, { n: 22, colors: here.world === 'lagune' ? ['#ffffff', '#a8e6ff', '#6fc8f0'] : ['#ffcf4a', '#ffffff'], speed: 1.2, up: 6, life: 0.8, size: 4 }); if (loud) haptic('bump'); break;
      case 'bag': s('bag'); actor.bump(4); fx.burst(e.thing.at[0], e.thing.at[1], b.h + 0.2, { n: 18, colors: ['#ffe27a', '#ffffff', ...T.bits], speed: 1.8, up: 3, life: 0.6, size: 4 }); if (loud) { haptic('tick'); if (!progress.data.treats.includes(e.thing.give)) ui.toast(TREATS[e.thing.give], 3); } break;
      case 'use': s(e.treat); actor.shine(); actor.bump(e.treat === 'hopp' ? -9 : e.treat === 'halt' ? 12 : 5); camera.punch(e.treat === 'halt' ? 0.5 : 0.3); fx.burst(b.x, b.y, b.h, { n: 24, colors: { hopp: ['#7fd8b4', '#d8fff0', '#ffffff'], halt: ['#ff9fc8', '#ff7fb0', '#ffe0ee'], kurs: ['#ffd35c', '#fff3b8', '#ff8f6b'] }[e.treat], speed: e.treat === 'halt' ? 1.2 : 2.4, up: 2.2, life: 0.55, size: 5, drag: 2 }); if (loud) { haptic('bump'); ui.hush(); } break;
      case 'portal': s('portal'); for (const [x, y, h] of [e.from, e.to]) fx.burst(x, y, h + 0.2, { n: 22, colors: ['#b77bff', '#4fe0c0', '#ffffff'], speed: 2, up: 2, life: 0.6, size: 4, fall: 0, drag: 2.5 }); actor.shine(); if (loud) haptic('bump'); break;
      case 'rail': s('rail'); break;
      case 'load': s('load'); break;
      case 'boom': s('boom'); view!.poke(idx); camera.punch(0.95); actor.bump(-9); fx.burst(b.x, b.y, b.h + 0.5, { n: 34, colors: ['#ffffff', '#ffe27a', '#ffb04c', '#c9c2d8'], speed: 2.4, up: 3.4, life: 0.8, size: 6, end: 2, fall: 2, drag: 2.4 }); if (loud) haptic('thud'); break;
      case 'coin': s('coin', e.i * 2); view!.takeCoin(e.i); fx.burst(e.x, e.y, e.h, { n: 14, colors: ['#ffcf4a', '#ffe9a0', '#ffffff'], speed: 1.8, up: 2.8, life: 0.6, size: 4 }); if (loud) { haptic('tick'); counts(); } break;
      case 'lip': s('lip'); actor.sad = 1.3; if (loud) ui.toast('Zu viel Schwung!', 1.2); break;
      case 'switch': s(e.open ? 'gate' : 'click'); camera.punch(e.open ? 0.4 : 0.15); fx.burst(b.x, b.y, b.h, { n: e.open ? 26 : 12, colors: ['#ffcf4a', '#7fd8b4', '#ffffff'], speed: 1.8, up: 3.2, life: 0.6, size: 4 }); if (loud) { haptic('bump'); if (e.open) ui.toast(world.c.decks.some((d) => d.by) ? 'Brücke runter!' : 'Tor auf!', 1.1); } break;
      case 'note': s('note', [0, 2, 4, 5, 7, 9, 11, 12, 14, 16][e.n] ?? 0); fx.burst(b.x, b.y, b.h, { n: 2, colors: [T.bits[e.n % T.bits.length]], speed: 0.4, up: 2, life: 0.7, size: 5, fall: -0.5 }); break;
      case 'cup': s('cup'); if (mode === 'play') holed(); else view!.cheer(); break;
      case 'out': s(e.water ? 'splash' : 'fall'); fx.burst(e.x, e.y, e.h + 0.1, e.water ? { n: 34, colors: ['#ffffff', '#bff0ff', '#6fd0ec'], speed: 1.8, up: 5.5, life: 0.8, size: 5, end: 2, fall: 12 } : { n: 16, colors: ['#ffffff', '#d9d2e4'], speed: 1.5, up: 1.5, life: 0.6, size: 6, end: 1, fall: 1, drag: 3 }); actor.sad = 2; if (loud) { haptic('thud'); progress.data.totals.lost++; ui.toast(e.water ? 'Platsch!' : 'Huch, daneben!', 1.3); } break;
      case 'back': s('back2'); actor.place(b.x, b.y, b.h); fx.burst(b.x, b.y, b.h, { n: 10, colors: ['#ffffff'], speed: 1.4, up: 1, life: 0.4, size: 4, fall: 0, drag: 3 }); if (mode === 'play') rested(); break;
      case 'rest': if (mode === 'play') rested(); break;
    }
  }
  function rested() {
    // Keep the line of this putt: from the same spot it shows what to do differently.
    if (trace) last = trace;
    store();
    if (round?.kind === 'trick') { if (judge(TRICKS[round.trick], world.s) === 'lost') missed(); return; }
    if (round?.kind === 'party') { if (world.s.strokes >= PARTY_CAP) { const { party } = round; ui.toast('Schluss für diese Bahn', 1.4); wait = 1.4; after = () => turnDone(party, PARTY_CAP + 1, `${PARTY_CAP} Schläge, zählt als ${PARTY_CAP + 1}`); } return; }
    if (round?.kind === 'run' && runHearts(round.run, world.s.strokes + 1) < 1 && world.s.strokes >= 1) { const n = round.run.n; ui.toast('Puste aus!', 1.4, true); sound('sad'); wait = 1.4; after = () => runEnd(n); return; }
    if (round?.kind === 'tour' && world.s.strokes > here.def.par && way()) ui.tipButton(true);
  }

  /** How fast the course clock runs right now. */
  function pace(dt: number) {
    if (mode === 'reel') { const [x, y] = world.c.def.cup, near = hypot(world.ball.x - x, world.ball.y - y) < 1.8, want = world.s.mode === 'cup' ? 1 : near ? 0.28 : 0.55; rate += (want - rate) * min(1, dt * 8); camera.drama = near ? 1 : 0; return; }
    const rolling = mode === 'play' && !after && !world.ready && world.s.mode !== 'cup';
    rolled = rolling ? rolled + dt : 0; held = rolling && pull?.touch && pull.power === 0 ? held + dt : 0;
    const fast = held > 0.28; ui.hurry(fast);
    if (fast && !progress.data.hurried) progress.data.hurried = true;
    if (rolled > 4 && !progress.data.hurried && progress.data.totals.holes > 1) { progress.data.hurried = true; ui.toast('Finger liegen lassen: Vorspulen', 2.6); }
    // A look ahead, but only when it gets close: will this go in, rim out or just miss?
    if (!rolling || world.s.mode !== 'play') tense = 0;
    else if (--peek <= 0) {
      peek = 6; const [x, y] = world.c.def.cup, b = world.ball, d = hypot(b.x - x, b.y - y), was = tense; tense = 0;
      if (d < 1.7 && world.speed < 4.5) { const w = world.copy(); w.live = true; w.events = []; let near = d; for (let i = 0; i < 70 && w.s.mode === 'play'; i++) { w.step(); near = min(near, hypot(w.ball.x - x, w.ball.y - y)); } if (w.s.mode === 'cup' || w.events.some((e) => e.t === 'lip') || near < 0.42) tense = near < d - 0.05 || w.s.mode === 'cup' ? 1 : 0; }
      if (tense && !was) sound('slow');
    }
    camera.drama = matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : tense;
    // Time to read what the very first treat of its kind does.
    const fresh = world.armed && !progress.data.treats.includes(world.s.treat!), want = fast ? 3 : fresh ? 0.3 : tense ? 0.42 : 1; if (want >= 1) owed = 0;
    rate = want >= 1 ? want : rate + (want - rate) * min(1, dt * 14);
  }

  const offView = ctx.view.onResize((v) => stage.resize(v.width, v.height));
  /** A link with a hole in it, also when it is followed in this very tab. */
  const knock = () => { if (!location.hash.startsWith('#bahn=')) return; if (mode === 'play') { store(); title(true); } shop.visit(home); };
  title(); addEventListener('hashchange', knock); knock();

  const game: Game & { debug?: unknown } = {
    update(dt) {
      if (demo && (mode === 'title' || mode === 'look')) {
        // The course stands still for a moment first: the stored putts are timed from its very first tick.
        if (demo.hold > 0) { demo.hold--; return; }
        if ((world.s.mode === 'cup' && world.s.timer > 150) || (demo.play.i >= demo.play.shots.length && world.ready)) { if (mode === 'title' && !progress.data.seen && !open.data.round) { sight = (sight + 1) % SIGHTS.length; build(SIGHTS[sight]); camera.start(world, false); } else build(key); startDemo(); return; }
      }
      if (mode === 'reel' && demo) { if (demo.hold > 0) { demo.hold--; return; } if (world.s.mode === 'cup' && (linger += dt) > 1.1) { back?.(); return; } }
      pace(dt); ui.treat(mode === 'play' && !after ? world.s.treat ?? null : null, world.armed);
      owed += rate;
      while (owed >= 0.999) {
        owed = max(0, owed - 1); if (demo) demo.play.step(); else { world.step(); if (shot) shot.ticks++; } if (foe) stepFoe();
        const list = world.events; world.events = []; for (const e of list) hear(e, mode === 'play');
        if (trace && mode === 'play' && world.s.mode !== 'cup' && world.s.mode !== 'out' && !world.ready && world.s.tick % 3 === 0 && trace.pts.length < 400) trace.pts.push([world.ball.x, world.ball.y, world.ball.h]);
      }
      if (round?.kind === 'trick' && mode === 'play') { const t = TRICKS[round.trick]; ui.task(standing(t, world.s)); if (!after && world.s.mode !== 'cup' && judge(t, world.s) === 'lost') missed(); }
      // Once the rival is in and we cannot level any more, the hole is lost.
      if (foe && mode === 'play' && !after && foe.world.s.mode === 'cup' && foe.world.s.timer > 40 && world.ready && world.s.strokes >= foe.play.shots.length) { drop(); actor.sad = 1.5; sound('sad'); ui.toast(`Die Bahn geht an ${foe.name}`, 1.5); const s = progress.data.totals; s.strokes += world.s.strokes; progress.write(); wait = 1.5; legDone(world.s.strokes + 1); }
      if (after && (wait -= dt) <= 0) { const f = after; after = null; f(); }
      if (keyAim.on) { const k = input.axis(); keyAim.angle -= k.x * dt * 1.5 * (mirrored() ? -1 : 1); keyAim.power = min(1, max(0.05, keyAim.power - k.y * dt * 0.6)); }
      // Sparkles behind a rolling ball.
      const b = world.ball, v = world.speed, T = TRAILS[progress.data.trail];
      if (v > 1 && (world.s.mode === 'play' || world.s.mode === 'rail') && (trail += v * dt) > (T.colors.length ? 0.16 : 0.5)) { trail = 0; trailN++; const plain = !T.colors.length; fx.burst(b.x, b.y, b.h - 0.1, { n: 1, colors: plain ? ['#ffffff'] : [T.colors[trailN % T.colors.length]], speed: 0.25, up: plain ? 0.3 : 0.7, life: plain ? 0.35 : 0.9, size: plain ? 3 : 5, end: 1, fall: progress.data.trail === 'blasen' || progress.data.trail === 'glut' ? -1 : 0.6, drag: 1.5, spread: 0.05 }); }
      if (mode === 'play' && !progress.data.seen && world.s.strokes === 0 && !pull && !camera.flying && world.ready) ui.coach(true);
    },
    render(late, dt) {
      const alpha = min(1, owed + late * min(1, rate));
      const d = min(dt, 0.05), b = world.ball, active = keyAim.on ? keyAim : pull, ready = mode === 'play' && !after && world.ready && !camera.flying;
      path = [];
      if (ready && active && active.power > 0.02) { const id = `${active.angle.toFixed(3)},${active.power.toFixed(3)},${world.s.tick}`; if (id !== pathFor) { pathFor = id; cached = world.preview(active.angle, max(0.05, active.power)); } path = cached; if (trick >= 0 && TRICKS[trick].mod === 'dark') path = []; actor.pull = active.power; actor.aim = active.angle; camera.lead = { x: Math.cos(active.angle) * active.power * 1.3, y: Math.sin(active.angle) * active.power * 1.6 }; }
      else { actor.pull = 0; if (tipOn && ready) { const [, a, p] = way()![0]; if (!tipPath.length || tipFor !== key) { tipFor = key; tipPath = world.preview(a, p, 9); } path = tipPath; } }
      view!.update(world, d, alpha); actor.update(world, d, alpha, 0); if (foe) { const f = foe.world.ball, near = hypot(f.x - b.x, f.y - b.y); foe.actor.update(foe.world, d, alpha, 0); foe.actor.fade(near < 0.9 ? 0.5 : 1); } fx.update(d);
      aim.update(d, [b.x, b.y, b.h], { ready, path, power: active?.power ?? 0.3, angle: active?.angle ?? 0, tip: !active, last: last && hypot(last.from[0] - b.x, last.from[1] - b.y) < 0.08 ? last.pts : undefined });
      camera.update(world, d); stage.render(d);
    },
    pause() { store(); progress.write(); },
    destroy() { removeEventListener('hashchange', knock); offView(); offs.forEach((f) => f()); banish(); view?.dispose(); actor.dispose(); stage.dispose(); },
  };
  let cached: P3[] = [], tipPath: P3[] = [], tipFor = '';
  if (ctx.debug) Object.assign(game, { debug: { get world() { return world; }, get mode() { return mode; }, get round() { return round; }, progress, camera, stage, ui, putt, open: (id: HoleId | Key) => { round = { kind: 'tour', key: id }; begin(id); }, solve: way, title, trick: startTrick, get rate() { return rate; }, get foe() { return foe; }, match, playOwn, shop, lots } });
  return game;
};
export default create;
