import { Atlas, Renderer, pixelFont, type AtlasJson, type CreateGame, type Game, type Touch } from '@kit';
import atlasJson from './art/atlas.json';
import colorUrl from './art/atlas.png?url';
import normalUrl from './art/atlas.n.png?url';
import { CHARMS, PLACES, placeOf, trackOf, type Line, type PlaceId } from './data';
import { STYLE_NAMES, compose, daySeed } from './music/composer';
import { arrange } from './music/arrange';
import { Player, TUNING, type Tape } from './music/player';
import { MENU, SONGS, type SongId } from './music/songs';
import { Bot } from './play/bot';
import { makeChart, mirrored, type Level, type Move } from './play/chart';
import { RULES, Stage, starsFor, type StageEvent } from './play/stage';
import { levelOf, newRun, onward, rainbowTime, rulesOf, seedOf, tempoOf, type Run } from './play/endless';
import { FRESH, Progress, ownId, type Outcome } from './progress';
import { play, type SfxName } from './sound';
import { Pictures, h } from './ui/bits';
import './ui/ui.css';
import { Ui, type App, type Piece } from './ui/ui';
import { STAND, View, type Show } from './view/view';

const ALL: Move[] = ['pair', 'hold', 'slide', 'flick', 'roll'], FALL = [1.9, 1.6, 1.3, 1.1];
/** Pixels on the glass that make a swipe out of a touch. */
const FLICK = 18;
const HINTS = ['Die Tuba wird entwässert …', 'Quentin zählt bis vier …', 'Ottilie sucht den richtigen Knopf …', 'Lotti poliert ihr Glockenspiel …', 'Erpel putzt sich den Schnabel …'];
const ENDING: Line[] = [{ who: 'band', text: 'Hört ihr das? Es plätschert! Es trommelt! Der Regen klingt wieder.' }, { who: 'wolke', text: 'Und wenn mal wieder jemand schimpft?' }, { who: 'band', text: 'Dann spielen wir noch eine Zugabe. Danke, dass du mitgetrommelt hast!' }];
const isoDay = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

interface Concert { piece: Piece; level: Level; tape: Tape; stage: Stage; pay: number; call: number; turn: string | null; done: number; /** Judging starts again here after a pause. */ from: number; moved: number }

const create: CreateGame = async (ctx) => {
  const { audio, haptic, input, view } = ctx;
  const [atlas, font] = await Promise.all([Atlas.load(atlasJson as AtlasJson, colorUrl, normalUrl), pixelFont('Jersey', 13)]);
  const renderer = new Renderer(ctx.canvas, atlas, font), scene = new View(renderer, view), progress = new Progress(ctx.save('fortschritt', FRESH)), d = progress.data, player = new Player(audio, d.tuning);
  const layer = h('div.pp'); ctx.ui.append(layer);
  const sound = (name: SfxName, pitch?: number) => play(audio, name, pitch), stop = new AbortController();
  let now: Concert | null = null, last: { piece: Piece; level: Level } | null = null, ticket = 0, halted: number | null = null, bot: Bot | null = null, menuTime = 0, applause = 0;
  let probe: { what: 'ear' | 'eye'; offs: number[]; at: number } | null = null;
  const show: Show = { place: d.place, worn: d.worn, at: 0, fall: 1.5, crowd: 0, beat: 0, lift: 0.5 };

  const app: App = {
    view, layer, pics: new Pictures(atlas), progress, sound,
    scene(place, lift) { const side = view.width > view.height * 1.15; show.place = place; show.lift = side ? 0.62 : lift; show.centre = side ? 0.26 : 0.5; now = null; show.stage = undefined; show.score = undefined; show.boss = null; ctx.pausable(false); home = [place, lift]; },
    under(el, middle) { if (view.width > view.height * 1.15) { if (!middle) return; show.centre = 0.5; } show.lift = Math.max(0.12, (el.getBoundingClientRect().top / view.css - STAND - 8) / view.height); home = [show.place, show.lift]; },
    music(spec, part) { void player.background(spec ?? MENU, part); },
    charts(p) { const s = arrange(p.spec); return ([0, 1, 2, 3] as const).map((l) => makeChart(s, l, p.song ? trackOf(p.song).moves : ALL)); },
    daily() { const today = new Date(), seed = daySeed(today); return { spec: compose(seed), song: null, day: isoDay(today), place: PLACES[seed % PLACES.length].id }; },
    made(o) { return { spec: { ...compose(o.seed, o), ...(o.title ? { title: o.title } : {}) }, song: null, day: null, own: ownId(o), place: PLACES[o.seed % PLACES.length].id }; },
    rain,
    perform, again() { if (last?.piece.run) void rain(newRun(Date.now() >>> 0, last.piece.run.start)); else if (last) void perform(last.piece, last.level); },
    calibrate,
    tune({ sound: s = 0, picture = 0, reset }) { const t = player.tuning; if (reset) Object.assign(t, TUNING); t.sound = Math.max(-0.1, Math.min(0.5, t.sound + s)); t.picture = Math.max(-0.05, Math.min(0.25, t.picture + picture)); d.tuning = t; d.tuned = !reset; progress.write(); },
    dressed() { show.worn = d.worn; scene.cheer(); },
    title() { ui.title(); },
  };
  let home: [PlaceId, number] = [d.place, 0.5];
  const ui = new Ui(app);

  /* ------------------------------------------------ a concert */
  /** The next song of an endless run. */
  function wet(run: Run): { piece: Piece; tempo: number } { const seed = seedOf(run); return { piece: { spec: compose(seed, { short: true }), song: null, day: null, run, place: PLACES[(run.seed + run.round) % PLACES.length].id }, tempo: tempoOf(run) }; }
  let ahead: { key: string; tape: Promise<Tape> } | null = null;
  function record(piece: Piece, tempo: number) { const key = `${piece.spec.id}/${tempo.toFixed(4)}`; if (ahead?.key === key) { const { tape } = ahead; ahead = null; return tape; } return player.record(piece.spec, tempo); }
  function rain(run: Run) { d.rain.run = run; progress.write(); const { piece } = wet(run); return perform(piece, levelOf(run)); }
  async function perform(piece: Piece, level: Level) {
    let tempo = 1;
    const mine = ++ticket, charm = d.charm; tempo = piece.run ? tempoOf(piece.run) : charm === 'schnecke' ? 0.8 : charm === 'espresso' ? 1.2 : 1;
    last = { piece, level }; now = null; player.background(null); ctx.pausable(false);
    ui.loading(piece.spec.title, HINTS[Math.floor(Math.random() * HINTS.length)]);
    let tape: Tape;
    try { [tape] = await Promise.all([record(piece, tempo), scene.go(piece.place), new Promise((ok) => setTimeout(ok, 700))]); }
    catch (e) { console.warn(e); if (mine === ticket) ui.failed(piece); return; }
    if (mine !== ticket) return;
    let chart = makeChart(tape.score, level, piece.song ? trackOf(piece.song).moves : ALL); if (charm === 'spiegel' && !piece.run) chart = mirrored(chart);
    const stage = piece.run ? new Stage(chart, rulesOf(piece.run), rainbowTime(piece.run), piece.run.carry) : new Stage(chart, { ...RULES, wide: charm === 'ente' ? 1.4 : 1, umbrella: charm === 'schirm' ? 4 : 0, sudden: charm === 'alles' });
    now = { piece, level, tape, stage, pay: charm && !piece.run ? CHARMS[charm].pay : 1, call: 0, turn: null, done: 0, from: -1, moved: 0 };
    const duel = piece.song && trackOf(piece.song).learn === 'duel' ? placeOf(piece.song) : null;
    Object.assign(show, { place: piece.place, stage, score: tape.score, boss: duel?.boss ?? null, fall: FALL[level] / d.speed, lift: undefined, centre: 0.5, count: 0 });
    bot = null; halted = null; applause = 0; scene.reset(); ui.clear(); input.release(); keys.clear();
    if (document.hidden) halted = 0;
    player.start(tape); ctx.pausable(true); scene.shout(piece.run ? `Runde ${piece.run.round + 1}` : piece.spec.title);
    // The song after this one is recorded while this one plays, so the rain hardly stops.
    if (piece.run) { const n = wet({ ...piece.run, round: piece.run.round + 1 }), tape = player.record(n.piece.spec, n.tempo); tape.catch(() => {}); ahead = { key: `${n.piece.spec.id}/${n.tempo.toFixed(4)}`, tape }; }
    if (!ctx.settings.get().music) ui.toast('Die Musik ist aus. In der Pause kannst du sie einschalten.');
  }

  function hear(e: StageEvent) {
    const c = now!; scene.on(e);
    const click = d.tick === 'an' || (d.tick === 'auto' && player.lag < 0.09);
    if (e.t === 'hit') { player.duck(false); if (click) sound('hit', e.grade * 2 + e.lane); if (e.note.kind === 'flick') sound('flick'); haptic('tick'); adapt(e.late); }
    else if (e.t === 'end') { player.duck(false); if (e.note.kind === 'roll') { sound('star'); haptic('thud'); } }
    else if (e.t === 'rolltap') sound('roll', e.n % 5);
    else if (e.t === 'miss') { if (c.stage.chart.level > 0 || c.stage.misses > 2) player.duck(true); sound('miss'); }
    else if (e.t === 'empty') sound('empty', e.lane * 2);
    else if (e.t === 'rainbow') { if (e.on) { sound('rainbow'); haptic('cheer'); } }
    else if (e.t === 'over') { player.stop(0.9); c.done = 1.4; haptic('thud'); scene.sad(); }
  }
  /** Until somebody calibrates, every hit pulls the clock a little closer to the player. */
  function adapt(late: number) { if (d.tuned || !now) return; const by = Math.max(-0.004, Math.min(0.004, late * 0.08)); player.tuning.sound = Math.max(-0.05, Math.min(0.3, player.tuning.sound + by)); now.moved += by; }

  function playOn(dt: number) {
    const c = now!, { score } = c.tape, at = player.heard();
    if (bot && at >= c.from) bot.step(at);
    if (at >= c.from && !c.stage.over) { c.stage.step(at); show.count = 0; if (c.from >= 0 && at > c.from + 0.05) c.from = -1; } else if (c.from >= 0) show.count = Math.max(1, Math.ceil((c.from - at) / score.beat));
    flush();
    show.at = player.drawn(); show.beat = (show.at - score.start) / score.beat;
    show.crowd = Math.min(1, 0.22 + c.stage.streak / 90 + c.stage.secured * 0.5);
    /* the boss sings, then it is the player's turn */
    for (const k = score.calls; c.call < k.length && k[c.call].at <= show.at; c.call++) if (show.at - k[c.call].at < 0.2) scene.call(Math.max(0, Math.min(1, (k[c.call].midi - 58) / 28)));
    const bar = score.bars.findLastIndex((t) => t <= show.at + score.beat), part = score.parts.findLast((p) => p.bar <= bar), turn = part?.turns?.[bar - part.bar] ?? null;
    if (turn !== c.turn && bar >= 0) { if (turn === 'b') scene.shout('Hör zu …'); else if (turn === 'p' && c.turn === 'b') scene.shout('Du bist dran!', [1, 0.88, 0.4]); c.turn = turn; }
    const end = score.bars[score.bars.length - 1] + score.beat * 1.5;
    if (c.stage.over || (c.stage.finished && at > end) || at > score.length) { if (!applause && !c.stage.over) { applause = 1; scene.cheer(); scene.confetti(70); haptic('cheer'); show.crowd = 1; } c.done += c.stage.over ? -dt : dt; if (c.stage.over ? c.done <= 0 : c.done > 1.3) finish(); }
  }
  function flush() { const c = now; if (!c) return; for (const e of c.stage.events.splice(0)) hear(e); }

  function finish() {
    const c = now!, { stage } = c, run = c.piece.run;
    if (run) return dried(c, run);
    const accuracy = stage.secured, stars = stage.over ? 0 : starsFor(accuracy);
    const outcome: Outcome = { accuracy, stars, score: Math.round(stage.score), crown: !stage.over && stage.counts[0] === 0, perfect: stage.counts[3], streak: stage.best, rainbows: stage.rainbows, level: c.level, pay: c.pay };
    ctx.pausable(false); input.release(); player.stop(0.6);
    const gain = c.piece.song ? progress.finish(c.piece.song, outcome) : progress.finishDay(c.piece.day, outcome);
    if (c.piece.own) { const o = d.own.find((x) => ownId(x) === c.piece.own); if (o) gain.better = outcome.score > o.best; progress.ownBest(c.piece.own, outcome.score); }
    const fixed = !d.tuned; if (stars < 1) scene.sad(); else scene.cheer();
    d.tuning = player.tuning; progress.write();
    const card = () => { ui.result({ piece: c.piece, outcome, gain, counts: stage.counts, lates: stage.lates, over: stage.over, fixed }); app.music(null); show.crowd = stars / 3; };
    const place = c.piece.song ? placeOf(c.piece.song) : null, duel = c.piece.song && trackOf(c.piece.song).learn === 'duel';
    if (stars && place && duel && progress.see(`nach-${place.id}`)) { app.scene(place.id, 0.5); app.music(null); ui.talk(place.after, place.boss, card); }
    else if (stars && c.piece.song === 'regenbogenparade' && progress.see('ende')) { app.scene('wolken', 0.5); app.music(null); ui.talk(ENDING, 'wolke', card); }
    else card();
  }

  /** The end of a round in the endless rain. */
  function dried(c: Concert, run: Run) {
    const { stage } = c; ctx.pausable(false); input.release(); player.stop(0.6); d.tuning = player.tuning;
    if (!stage.over) { onward(run, stage); d.rain.run = run; progress.write(); scene.cheer(); ui.gift(run, (r) => void rain(r)); show.crowd = 0.8; return; }
    run.carry = stage.carry; run.perfect += stage.counts[3]; run.rainbows += stage.rainbows;
    const gain = progress.finishRain(run); ui.dry(run, gain); app.music(null); scene.sad();
  }

  /* ------------------------------------------------ calibration */
  const PERIOD = 0.7;
  function calibrate(what: 'ear' | 'eye' | null) {
    if (probe && !what) { player.stop(0.1); show.tuning = null; probe = null; app.music(null); }
    if (!what) return;
    probe = { what, offs: [], at: performance.now() + 900 }; player.background(null);
    show.tuning = { beat: -1, drop: what === 'eye' };
    const out = audio.open(); if (what === 'eye' || !out) return;
    // A dry wood block, long enough for everybody to find the beat.
    const c = out.context, rate = c.sampleRate, b = c.createBuffer(2, rate * 60, rate), data = b.getChannelData(0), quiet = c.createBuffer(2, rate, rate);
    for (let k = 0; k < 85; k++) for (let i = 0, o = Math.round(k * PERIOD * rate); i < rate * 0.09; i++) data[o + i] = Math.exp(-i / rate / 0.016) * (Math.sin((2 * Math.PI * 1180 * i) / rate) * 0.6 + Math.sin((2 * Math.PI * 1890 * i) / rate) * 0.3);
    b.copyToChannel(data, 1);
    player.start({ score: arrange(MENU), band: b, lead: quiet });
  }
  function tapProbe(time: number) {
    const p = probe!; if (p.offs.length >= 12) return;
    const pos = p.what === 'ear' ? player.heard(time) + player.tuning.sound : (time - p.at) / 1000, off = pos - Math.round(pos / PERIOD) * PERIOD;
    if (pos < PERIOD * 0.6) return; // the very first beat only sets the pace
    scene.strike(1); haptic('tick'); p.offs.push(off); ui.tapped(p.offs.length);
    if (p.offs.length < 12) return;
    // Offsets live on a circle: a lag close to half a beat must not flip its sign.
    const a = p.offs.slice(2), ang = a.map((x) => (x / PERIOD) * 2 * Math.PI), mean = (Math.atan2(ang.reduce((s, x) => s + Math.sin(x), 0), ang.reduce((s, x) => s + Math.cos(x), 0)) / 2 / Math.PI) * PERIOD;
    const near = a.map((x) => x - Math.round((x - mean) / PERIOD) * PERIOD).sort((x, y) => x - y), mid = (near[4] + near[5]) / 2, spread = near[7] - near[2];
    if (spread > 0.09) { ui.measured(null); return; }
    if (p.what === 'ear') app.tune({ sound: mid - player.tuning.sound }); else app.tune({ picture: mid - player.tuning.picture });
    ui.measured(p.what === 'ear' ? player.tuning.sound : player.tuning.picture);
  }

  /** Everybody in the band plays their own instrument when tapped, always in the key of the music. Drums give high notes, feet low ones. */
  const VOICE = ['tuba', 'accordion', 'bells', 'trumpet'] as const, FIVE = [0, 2, 4, 7, 9, 12], ROOT = [36, 60, 72, 60];
  const jam = (l: number, height: number) => player.pluck(VOICE[l], ROOT[l] + key + FIVE[Math.max(0, Math.min(5, Math.floor(height * 6)))]);
  let key = MENU.key;

  /* ------------------------------------------------ fingers and keys */
  const keys = new Map<string, number>(), KEYS: Record<string, number> = { KeyD: 0, KeyF: 1, KeyJ: 2, KeyK: 3 };
  const lane = (t: Touch) => Math.max(-0.3, Math.min(3.3, scene.laneOf(t.x))), live = (at: number) => now && !now.stage.over && halted === null && at >= now.from;
  const fingers = () => scene.holdLanes([...[...input.touches.values()].map(lane), ...[...keys.keys()].map((k) => KEYS[k])]);
  input.on('down', (t) => {
    if (probe) return tapProbe(t.time);
    if (now) { const at = player.heard(t.time), x = lane(t); scene.press(x, true); fingers(); if (live(at)) { now.stage.down(t.id, x, at); flush(); } return; }
    const x = scene.laneOf(t.x); if (x > -0.6 && x < 3.6 && Math.abs(t.y - scene.line - 26) < 56) { const l = Math.max(0, Math.min(3, Math.round(x))); scene.strike(l); jam(l, 1 - (t.y - scene.line + 30) / 112); haptic('tick'); }
  });
  input.on('move', (t) => { if (!now) return; now.stage.move(t.id, lane(t)); fingers(); if (Math.hypot(t.x - t.startX, t.y - t.startY) * view.css > FLICK) { now.stage.flick(t.id); flush(); } });
  input.on('up', (t) => { if (now) { now.stage.up(t.id); fingers(); flush(); } });
  input.on('key', (k) => { if (k === 'Backspace') ui.back?.(); });
  window.addEventListener('keydown', (e) => {
    const l = KEYS[e.code]; if (e.repeat || e.metaKey || e.ctrlKey) return;
    if (probe && (l !== undefined || e.code === 'Space')) return tapProbe(e.timeStamp);
    if (l === undefined || !now) return;
    show.keys = true; keys.set(e.code, l); scene.press(l, true); fingers(); const at = player.heard(e.timeStamp);
    if (live(at)) { now.stage.down(1000 + l, l, at); now.stage.flick(1000 + l); flush(); }
  }, { signal: stop.signal });
  window.addEventListener('keyup', (e) => { const l = KEYS[e.code]; if (l !== undefined && keys.delete(e.code) && now) { now.stage.up(1000 + l); fingers(); flush(); } }, { signal: stop.signal });
  // Slides on a keyboard: holding on is enough, the lane follows by itself.
  const guide = () => { if (!now || !keys.size) return; const at = player.heard(); for (const l of keys.values()) { const n = now.stage.follow(1000 + l, at); if (n !== null) now.stage.move(1000 + l, n); } };

  ctx.pauseAction('Neu anfangen', () => { if (now?.piece.run) void rain(newRun(Date.now() >>> 0, now.piece.run.start)); else if (now) app.again(); });
  ctx.pauseAction('Lied abbrechen', () => { if (!now || !last) return; ticket++; player.stop(0.2); halted = null; const p = last.piece; now = null; if (p.run) ui.rain(); else ui.song(p, () => (p.song ? ui.place(p.place) : p.own ? ui.workshop() : ui.title())); });
  const offView = view.onResize(() => { if (!now) app.scene(...home); });
  let floor = '', bobbed = -1, music = MENU.bpm / 60;
  const loop = app.music; app.music = (spec, part) => { music = (spec ?? MENU).bpm / 60; key = (spec ?? MENU).key; loop(spec, part); };
  ui.title();
  // Somebody sent a song.
  const sent = /^([0-9a-z]{1,8})\.(\d{1,2})\.([0-2])$/.exec(new URLSearchParams(location.search).get('lied') ?? '');
  if (sent && STYLE_NAMES[+sent[2]]) ui.workshop({ seed: parseInt(sent[1], 36) >>> 0, style: +sent[2], pace: +sent[3] });

  const game: Game & { debug?: unknown } = {
    update() {},
    render(_, dt) {
      player.sync();
      if (now) {
        if (halted !== null) {
          // Back from a pause: the band starts three beats earlier and counts in.
          const c = now, back = Math.max(0, halted - c.tape.score.beat * 3); c.from = halted > 0.5 ? halted : -1; halted = null; keys.clear();
          if (!c.stage.over) player.start(c.tape, back);
        }
        guide(); playOn(dt);
      } else {
        menuTime += dt; show.beat = player.loopTime() !== null ? player.loopTime()! * music : menuTime * 1.4; show.crowd = Math.max(0, show.crowd - dt * 0.05);
        if (probe) { const p = probe, pos = p.what === 'ear' ? 0 : (performance.now() - p.at) / 1000; show.tuning = { beat: pos / PERIOD, drop: p.what === 'eye' && pos > -PERIOD }; }
        const bob = Math.floor(show.beat / 2); if (!probe && bob !== bobbed) { bobbed = bob; if (layer.dataset.screen !== 'talk') scene.strike((bob * 3) % 4); }
      }
      scene.draw(show, dt);
      const f = `${Math.round((scene.line + STAND + 5) * view.css)}px`; if (f !== floor && !now) layer.style.setProperty('--floor', (floor = f));
    },
    pause() { if (now && halted === null) { halted = Math.max(0, now.from >= 0 ? now.from : player.heard()); player.stop(0.02); } progress.write(); },
    destroy() { stop.abort(); offView(); ui.destroy(); player.destroy(); renderer.destroy(); },
  };
  if (ctx.debug) Object.assign(game, { debug: { app, ui, player, progress, scene, show, get now() { return now; }, auto(error = 0, miss = 0) { if (now) bot = new Bot(now.stage, error, miss); }, /** Plays up to a moment in no time. */
    jump(to: number) { if (!now) return; const b = (bot ??= new Bot(now.stage)); for (let t = Math.max(0, player.heard()); t < to; t += 0.01) { b.step(t); now.stage.step(t); } now.stage.events.length = 0; player.start(now.tape, to); }, piece: (s: SongId) => ui.piece(s), songs: SONGS } });
  return game;
};
export default create;
