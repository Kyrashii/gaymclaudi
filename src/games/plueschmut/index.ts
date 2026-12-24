import { Atlas, Renderer, pixelFont, type AtlasJson, type CreateGame, type Game } from '@kit';
import atlasJson from './art/atlas.json';
import colorUrl from './art/atlas.png?url';
import normalUrl from './art/atlas.n.png?url';
import { FRESH, Progress, seedOf, today } from './progress';
import { fight } from './sim/bot';
import { ACTS } from './sim/foes';
import { Run, type RunState } from './sim/run';
import { SONGS, play, type SongName } from './sound';
import { BattleUi } from './ui/battle';
import { h, preload, sheetUrls } from './ui/bits';
import './ui/ui.css';
import { Ui, type App } from './ui/ui';
import { Stage } from './view/stage';

const create: CreateGame = async (ctx) => {
  const { audio, haptic, input, view } = ctx;
  const [atlas, font] = await Promise.all([Atlas.load(atlasJson as AtlasJson, colorUrl, normalUrl), pixelFont('Jersey', 13), preload()]);
  const stage = new Stage(new Renderer(ctx.canvas, atlas, font)), progress = new Progress(ctx.save('fortschritt', FRESH)), kept = ctx.save<{ run: RunState | null }>('traum', { run: null });
  const layer = h('div.pm'); ctx.ui.append(layer); sheetUrls(layer);
  let run: Run | null = null, music: SongName | null = null;

  const song = (name: SongName, hot = false) => { audio.layer('eng', hot ? 1 : 0); if (name !== music) { music = name; audio.play(SONGS[name]); } };
  const save = () => { if (run && run.s.screen.k !== 'over') { kept.data.run = run.s; kept.write(); progress.see(run); } };
  const sound: App['sound'] = (name, pitch) => play(audio, name, pitch);
  const app: App = {
    view, stage, atlas, layer, progress, sound, haptic, save, home, next,
    saved: () => { const s = kept.data.run; return s && { hero: s.hero, act: s.act, level: s.level }; },
    begin(o) {
      const day = o.daily ? today() : null;
      run = Run.start({ hero: o.hero, level: o.level, locked: day ? [] : progress.locked(), daily: day, seed: day ? seedOf(day) : undefined });
      sound('stern'); next();
    },
    resume() { if (!kept.data.run) return; run = new Run(JSON.parse(JSON.stringify(kept.data.run))); sound('tap'); next(); },
    candy: (slot) => fightUi.candy(slot),
  };
  const ui = new Ui(app);
  const fightUi = new BattleUi({
    view, stage, layer, sound, haptic, fast: () => progress.data.fast,
    changed() { save(); ui.bar(run); }, hp: (f) => ui.health(f.hp, f.max), relic: (id) => ui.pulse(id),
    detail: (c, b) => { sound('tap'); ui.detail(c, b); }, pile: (t, c, hint) => ui.pile(t, c, hint), pickFrom: (title, cards, label, done) => ui.choose({ title, cards, label, n: 1 }, ([u]) => done(u)), explain: (t, s, l) => ui.explain(t, s, l),
    done() { run!.endFight(); next(); },
  });

  /** Shows whatever the run is waiting for. */
  function next() {
    if (!run) return home();
    const { s } = run, act = ACTS[s.act];
    fightUi.close(); ui.leave(); input.release(); save(); ui.bar(run); ctx.pausable(s.screen.k !== 'over');
    switch (s.screen.k) {
      case 'map': stage.clear(); song('karte'); ui.map(run); break;
      case 'battle': {
        stage.go(act.room); fightUi.start(run); song(run.battle!.s.kind === 'boss' ? 'boss' : act.room, run.battle!.s.kind !== 'fight');
        const told = progress.data.told;
        fightUi.say(told.includes('karte') ? '' : 'Tippe eine Karte an. Hier steht dann, was sie macht.');
        if (!told.includes('karte')) { told.push('karte'); progress.write(); }
        break;
      }
      case 'reward': stage.go(act.room); song(act.room); ui.reward(run); break;
      case 'chest': ui.chest(run); break;
      case 'treasure': ui.treasure(run); break;
      case 'rest': song('schlaflied'); ui.rest(run); break;
      case 'shop': ui.shop(run); break;
      case 'event': stage.clear(); stage.go(act.room); stage.floor = Math.round(view.height * (view.width > view.height ? 0.7 : 0.4)); ui.event(run); break;
      case 'over': finish(); break;
    }
  }
  function finish() {
    const done = run!, won = done.s.screen.k === 'over' && done.s.screen.won, r = progress.finish(done);
    kept.data.run = null; kept.write(); run = null; ctx.pausable(false);
    song('schlaflied'); if (won) { sound('triumph'); haptic('cheer'); }
    ui.finish(done, r);
  }
  function home() { fightUi.close(); run = null; ctx.pausable(false); song('schlaflied'); ui.title(); }

  ctx.pauseAction('Traum abbrechen', () => ui.confirm('Traum abbrechen?', 'Du wachst auf. Die gesammelten Sterne behältst du.', 'Aufwachen', () => { if (!run) return; const { s } = run; fightUi.close(); s.battle = null; run.battle = null; s.screen = { k: 'over', won: false }; next(); }));
  // The pause sheet offers actions, so the switch for the tempo says what a tap would do.
  let tempo = () => {}; const setTempo = () => { tempo(); tempo = ctx.pauseAction(progress.data.fast ? 'Kämpfe: flott' : 'Kämpfe: gemütlich', () => { progress.data.fast = !progress.data.fast; progress.write(); setTempo(); }); }; setTempo();
  input.on('key', (k) => { if (k === 'Backspace') ui.back(); });
  const offView = view.onResize(() => { ui.place(); fightUi.layout(true); });
  home();

  const game: Game & { debug?: unknown } = {
    update(dt) { if (run) run.s.tally.seconds += dt; stage.update(dt); fightUi.update(dt); },
    render() { stage.draw(); ui.shade(); },
    pause: save,
    destroy() { offView(); ui.destroy(); fightUi.destroy(); stage.r.destroy(); },
  };
  if (ctx.debug) Object.assign(game, { debug: { get run() { return run; }, set run(r: Run | null) { run = r; }, progress, stage, ui, fightUi, next, home, app, fight, save } });
  return game;
};
export default create;
