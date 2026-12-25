import { Atlas, Renderer, clamp, pixelFont, type AtlasJson, type CreateGame } from '@kit';
import atlasJson from './art/atlas.json';
import colorUrl from './art/atlas.png?url';
import normalUrl from './art/atlas.n.png?url';
import gateUrl from './art/tor.png?url';
import { coach, coachMine } from './coach';
import { DRAGONS, ROOMS, VISITORS, nameOf } from './sim/data';
import { Game, fresh, type Event, type State } from './sim/game';
import { PACKS } from './sim/puzzle';
import puzzles from './sim/puzzles.json';
import { SONGS, play, type SfxName, type SongName } from './sound';
import { h, thing, pic, useAtlas } from './ui/bits';
import { Ui, type App, type PackId, type Screen } from './ui/ui';
import './ui/ui.css';
import { Cave } from './view/cave';
import { Fx } from './view/fx';
import { pixels } from './view/paint';
import { MineView } from './view/mine';
import { PuzzleView } from './view/puzzle';
import { menu } from './view/scale';
import { RoomView } from './view/rooms';

const day = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
/** Days since some Monday, for the riddle of the day. */
const dayNumber = () => { const d = new Date(); return Math.round(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 864e5); };

const create: CreateGame = async (ctx) => {
  const { audio, input, view } = ctx;
  const [atlas, font, gate] = await Promise.all([Atlas.load(atlasJson as AtlasJson, colorUrl, normalUrl), pixelFont('Jersey', 14.5), pixels(gateUrl)]);
  const r = new Renderer(ctx.canvas, atlas, font); r.setImage('tor', gate);
  const kept = ctx.save<{ s: State; at: number; tips: string[] }>('hort', { s: fresh((Date.now() ^ (Math.random() * 2 ** 31)) >>> 0), at: 0, tips: [] });
  const game = new Game(kept.data.s), layer = h('div.ho'); ctx.ui.append(layer); useAtlas(atlasJson as AtlasJson, colorUrl, layer);
  const sound = (name: SfxName, semi = 0) => play(audio, name, semi), haptic = ctx.haptic;
  let screen: Screen = 'title', dirty = false, wrote = 0, time = 0, veil = 1, music: SongName | null = null, riddle: { view: PuzzleView; pack: PackId | 'tag'; n: number } | null = null, mine: MineView | null = null;

  const write = () => { kept.data.s = game.data; kept.data.at = Date.now(); kept.write(); dirty = false; wrote = 0; };
  const changed = () => { dirty = true; ui.refresh(); };
  const song = (name: SongName) => { if (music !== name) { music = name; audio.play(SONGS[name]); } };
  const fx = new Fx((s, t) => atlas.look(s, 'idle', t).frame);

  function tell(e: Event) {
    if (e.t === 'story') ui.story(e.who, e.part);
    else if (e.t === 'medal') ui.medal(e.id);
    else if (e.t === 'room') ui.roomDone(e.id);
    else if (e.t === 'chain') ui.chain(e.k);
    else if (e.t === 'new' && e.l > 2) { ui.toast(`Neu im Hortbuch: ${nameOf(e.k, e.l)}`, thing(e.k, e.l)); sound('neu', e.l - 3); }
  }
  /** Reports that come up away from the board. */
  const report = () => { for (const e of game.take()) tell(e); changed(); };

  const cave = new Cave({
    r, atlas, view, fx, game, sound, haptic, changed, tell, hatOf: () => game.s.hat,
    wish: (i) => ui.wish(i), select: (i) => ui.select(i), sold: (n, k, l) => ui.sold(n, k, l), hatched: (d, first) => ui.hatched(d, first), toast: (t) => ui.toast(t),
  });
  const rooms = new RoomView({ r, atlas, view, fx, game, sound, toast: (t, sheet) => ui.toast(t, sheet ? pic(sheet) : undefined), pick, turn });

  function pick(id: string, style?: number) { const { placed } = game.s; if (id && rooms.piece !== id && style === undefined) sound('tap'); rooms.piece = id; rooms.style = style ?? (id in placed ? placed[id] : 0); ui.refresh(); }
  function turn(by: number) {
    const to = rooms.room + by;
    if (to < 0) return;
    if (to > game.room) { if (to < ROOMS.length) { sound('nein'); ui.toast(`${ROOMS[to].name}: Erst muss hier alles stehen.`); } return; }
    rooms.show(to, Math.sign(by)); sound('blaettern'); ui.refresh();
  }
  const app: App = {
    game, view, layer, sound, go, changed, today: day, dayPuzzle: () => dayNumber() % puzzles.tag.length,
    begin() { sound('danke'); go('cave'); greet(); },
    serve: (i) => cave.serve(i), send: (i) => cave.send(i), hoard: (i) => cave.hoard(i), bringBack: () => cave.bringBack(), unpack: () => cave.unpack(),
    room: {
      index: () => rooms.room, turn, pick, piece: () => ({ id: rooms.piece, style: rooms.style }),
      buy() { const id = rooms.piece; if (!game.place(id, rooms.style)) return; rooms.piece = ''; rooms.bought(id); rooms.people(); sound('kauf'); haptic('cheer'); report(); found(); write(); },
      paint() { const id = rooms.piece; if (!game.restyle(id, rooms.style)) return; rooms.piece = ''; rooms.repaint(id); sound('farbe'); sound('danke'); report(); },
    },
    puzzle(pack, n) {
      const def = puzzles[pack][n];
      riddle = { pack, n, view: new PuzzleView({ r, atlas, view, fx, sound, haptic, toast: (t) => ui.toast(t), dragon: () => { const own = DRAGONS.filter((d) => game.s.dragons[d.id]); return (own[n % (own.length || 1)] ?? DRAGONS[n % DRAGONS.length]).id; }, moved: bars, solved(stars) {
        const gift = pack === 'tag' ? game.solvedDaily(day()) : game.solved(`${pack}-${n}`, stars);
        report(); write();
        ui.puzzleDone({ pack, n, stars, gift, next: pack !== 'tag' && n + 1 < puzzles[pack].length });
      } }, def) };
      go('puzzle'); bars();
    },
    puzzleAct(what) { riddle?.view[what](); },
    mine: {
      enter() { game.enter(); down(); },
      again() { game.enter(true); sound('zu'); down(); },
      light() { if (!game.light()) return; mine?.lit(); write(); },
    },
  };
  /** Opens the dig that is under way. */
  function down() {
    const d = game.dig!;
    mine = new MineView({ r, atlas, view, fx, sound, haptic, toast: (t) => ui.toast(t), moved: () => { dirty = true; ui.dig(d); },
      solved() { const got = game.raiseTreasure(); if (!got) return; report(); write(); ui.digDone(got); }, over: () => ui.digOver() }, d);
    go('mine'); ui.dig(d); write();
  }
  const bars = () => { const p = riddle?.view.puzzle; if (p) ui.puzzle({ pack: riddle!.pack, n: riddle!.n, moves: p.moves, par: p.def.par, canUndo: p.canUndo }); };
  const ui = new Ui(app);

  function go(to: Screen) {
    input.release(); fx.clear(); veil = 1; screen = to; if (to !== 'puzzle') riddle = null; if (to !== 'mine') mine = null;
    ctx.pausable(to !== 'title');
    if (to === 'room') { let i = game.room; while (i > 0 && ROOMS[i].pieces.every((p) => p.id in game.s.placed)) i--; if (ROOMS[game.room].pieces.some((p) => !(p.id in game.s.placed))) i = game.room; rooms.show(i); }
    song(to === 'room' ? 'zimmer' : to === 'puzzle' ? 'raetsel' : to === 'mine' ? 'stollen' : 'hoehle');
    layout(); ui.go(to); if (to === 'cave') cave.still = 0;
  }
  function layout() {
    if (screen === 'room') rooms.layout(); else if (screen === 'puzzle') riddle?.view.layout(); else if (screen === 'mine') mine?.layout(); else cave.layout();
    const wide = view.width > view.height * 1.15, l = cave.l, px = (n: number) => `${(n * view.css) / menu.zoom}px`;
    layer.classList.toggle('wide', wide); layer.classList.toggle('short', view.height * view.css < 620 && !wide);
    if (screen === 'cave') {
      const f = cave.field;
      layer.style.setProperty('--coach', px(wide ? 6 + view.safe.bottom : view.height - l.chests[0].y + 34)); layer.style.setProperty('--mid', px(f.x + f.w / 2)); layer.style.setProperty('--board', px(f.w)); layer.style.setProperty('--right', px(view.width - f.x - f.w - 4)); layer.style.setProperty('--left', px(l.scene.w)); layer.style.setProperty('--tips', px(wide ? 8 : l.guests[0].y - 72 > 100 / view.css * menu.zoom ? (48 / view.css) * menu.zoom + view.safe.top : f.y + 6));
    }
    if (screen === 'room') { const q = rooms.l; layer.style.setProperty('--panel', q.wide ? px(q.W - q.x - q.w - 6) : px(q.H - q.y - q.h - 2)); layer.style.setProperty('--tips', px(q.wide ? 8 : Math.max(q.y + 40, 40))); layer.classList.toggle('band', q.y > view.safe.top + 10); }
    if (screen === 'mine' && mine) { const f = mine.field; layer.style.setProperty('--coach', px(wide ? 8 + view.safe.bottom : mine.free * view.css > 76 * menu.zoom ? view.height - mine.top - mine.free : view.height - f.y - f.h + 4)); layer.style.setProperty('--mid', px(f.x + f.w / 2)); layer.style.setProperty('--board', px(f.w)); layer.style.setProperty('--side', px(f.x - view.safe.right)); layer.style.setProperty('--tips', px(f.y + 6)); }
    if (screen === 'puzzle') layer.style.setProperty('--tips', '110px');
  }
  /** The mine turns up once, also for everybody who has played before it was there. */
  function found() { if (game.mineOpen && !kept.data.tips.includes('stollen')) { kept.data.tips.push('stollen'); ui.mineFound(); } }
  /** Time that went by while nobody was here. */
  function greet() {
    const gone = kept.data.at ? (Date.now() - kept.data.at) / 1000 : 0;
    kept.data.at = Date.now();
    if (gone > 30) game.away(gone);
    ui.welcome({ basket: gone > 1200, parcel: game.parcel(day()) }); found(); changed();
  }

  const active = () => (screen === 'cave' ? cave : screen === 'room' ? rooms : screen === 'puzzle' ? riddle?.view : screen === 'mine' ? mine : null);
  input.on('down', (t) => { if (!ui.blocked) active()?.down(t); });
  input.on('move', (t) => { const a = active(); if (a && a !== rooms && !ui.blocked) (a as Cave | PuzzleView | MineView).move(t); });
  input.on('up', (t) => { if (!ui.blocked) active()?.up(t); });
  input.on('key', (k) => { if (ui.blocked) return; if (screen === 'cave') { const i = ['Digit1', 'Digit2', 'Digit3', 'Digit4', 'Digit5'].indexOf(k); if (i >= 0) cave.draw(i); } if (screen === 'mine' && k === 'Space') mine?.put(); if (screen === 'puzzle' && k === 'KeyZ') app.puzzleAct('undo'); if (screen === 'room' && k.startsWith('Arrow')) turn(k === 'ArrowLeft' ? -1 : k === 'ArrowRight' ? 1 : 0); });
  let shape = '';
  view.onResize(() => {
    // Square screens such as tablets would cut the board short, so they show more of the cave.
    const { clientWidth: w, clientHeight: hh } = ctx.canvas.parentElement!, key = `${w}x${hh}`, wide = w > hh * 1.15;
    menu.zoom = clamp(Math.min(w, hh) / 540, 1, 1.7);
    if (key !== shape) { shape = key; view.configure({ short: Math.ceil(Math.max(210, wide ? (384 * hh) / w : Math.min((385 * w) / hh, 385))) }); }
    layer.style.setProperty('zoom', String(menu.zoom)); layer.style.setProperty('--zoom', String(menu.zoom)); layer.style.setProperty('--px', `${view.css / menu.zoom}px`);
    layout();
  });
  const leave = ctx.pauseAction('Zum Titelbild', () => go('title'));
  go('title');

  return {
    update(dt) {
      time += dt; veil = Math.max(0, veil - dt * 4);
      if (screen !== 'title' && !(ui.blocked && screen !== 'cave')) game.tick(dt);
      if (screen === 'puzzle') riddle?.view.update(dt); else if (screen === 'mine') mine?.update(dt); else if (screen === 'room') rooms.update(dt); else cave.update(dt);
      ui.tick(dt, time);
      if (screen === 'cave') coach(game, cave, ui, kept.data.tips); else if (screen === 'mine' && mine) coachMine(mine, ui, kept.data.tips);
      if ((wrote += dt) > (dirty ? 1.5 : 20)) { if (screen !== 'title') write(); if (screen === 'room') ui.refresh(); }
    },
    render() { if (screen === 'puzzle' && riddle) riddle.view.render(r, veil); else if (screen === 'mine' && mine) mine.render(r, veil); else if (screen === 'room') rooms.render(r, veil); else if (screen === 'title') cave.renderTitle(r, veil); else cave.render(r, veil); },
    pause() { cave.field.cancel(); mine?.cancel(); if (screen !== 'title') write(); },
    resume() { if (screen !== 'title' && kept.data.at && Date.now() - kept.data.at > 60000) { const gone = (Date.now() - kept.data.at) / 1000; game.away(gone); if (gone > 1200) greet(); changed(); } },
    destroy() { leave(); r.destroy(); },
    ...(ctx.debug ? { debug: { game, cave, rooms, ui, app, go, kept, fx, visitors: VISITORS, packs: PACKS, get riddle() { return riddle; }, get mine() { return mine; }, get screen() { return screen; } } } : {}),
  };
};
export default create;
