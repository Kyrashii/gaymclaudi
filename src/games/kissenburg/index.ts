import { Atlas, Renderer, pixelFont, type AtlasJson, type CreateGame, type Game } from '@kit';
import atlasJson from './art/atlas.json';
import colorUrl from './art/atlas.png?url';
import normalUrl from './art/atlas.n.png?url';
import { FRESH, Progress, starsOf, type Saved } from './progress';
import { Battle, copyState, stars, type Reach, type Recruit, type State, type Unit } from './sim/battle';
import { danger, play as bot, think } from './sim/ai';
import { HERO_ORDER, SKILLS, isFoe, nameOf, type FoeId, type HeroId, type SkillId } from './sim/data';
import { MISSIONS, missionIndex, missionOf, type ChapterId } from './sim/maps';
import { BOONS, offers, towerFloor } from './sim/tower';
import { NUTS, nutSetup, type Nut } from './sim/nuts';
import { SONGS, cue } from './sound';
import { Ui, type Outcome } from './ui/ui';
import { el, icon } from './ui/dom';
import { emptyLook, View } from './view/view';
import { Room } from './view/room';

const SHORT = 212, PACE = [1, 1.6, 2.6];
interface Plan { id: number; skill: SkillId; at: number; to: number | null; /** Tiles a target can be reached from, by target. */ reach: Reach | null }

const create: CreateGame = async (ctx) => {
  const { audio, haptic, input } = ctx;
  ctx.view.configure({ short: SHORT });
  const [atlas, font] = await Promise.all([Atlas.load(atlasJson as AtlasJson, colorUrl, normalUrl), pixelFont('Jersey', 13)]);
  const renderer = new Renderer(ctx.canvas, atlas, font), view = new View(renderer, (n) => { cue(audio, n); if (n === 'wumms' || n === 'au') haptic('bump'); }), room = new Room(renderer);
  const progress = new Progress(ctx.save('fortschritt', FRESH)), { data } = progress, store = ctx.save<{ run: Saved | null }>('kampf', { run: null });

  let mode: 'home' | 'battle' = 'home', run: Saved | { kind: 'nuss'; nut: Nut } | null = null, clue: { text: string; at: number } | null = null, battle: Battle | null = null, plan: Plan | null = null, info: number | null = null, tile: number | null = null, busy = false, talking = false, over = false, wide = false, picked: number[] = [], undo: { state: State; picked: number[] }[] = [], rounds: { state: State; picked: number[] }[] = [], order: number[] = [], threatened: Set<number> | null = null, tension = 0, dragged = false, press = 0;
  let last = { x: 0, y: 0 }, short = SHORT;
  const look = emptyLook();

  const ui = new Ui(ctx.ui, {
    sound: (n) => cue(audio, n), start: (id, hard, squad) => startMission(id, hard, squad), tower: (squad) => startTower(squad), nut: (id) => crack(NUTS.find((q) => q.id === id)!), clue: hint, resume, home,
    hero: (id) => { if (idle()) { const u = battle!.unit(id); if (u) { if (plan?.id === id && plan.to === null) drop(); else if (u.side === 'hero') select(u); } } },
    skill: (id) => { const u = hero(); if (u && idle() && battle!.ready(u, id)) choose(u, id); else cue(audio, 'nein'); },
    rest: () => { const u = hero(); if (u && idle()) { remember(); battle!.rest(u); drop(); after(); } }, undo: back, endRound, go, cancel: () => { if (plan) { plan.to = null; plan.at = here(hero()!); refresh(); } },
    threat: () => { data.threat = !data.threat; progress.write(); refresh(); }, speed: () => { data.speed = (data.speed % 3) + 1; progress.write(); view.pace = PACE[data.speed - 1]; refresh(); },
  }, progress);
  const offs = [ctx.pauseAction('Neu anfangen', () => { if (mode === 'battle') again(); }), ctx.pauseAction('Zur Kissenburg', () => { if (mode === 'battle') { save(); home(); } })];

  /* ------------------------------------------------------------- screen */
  function layout() {
    const w = ctx.ui.clientWidth, h = ctx.ui.clientHeight; if (!w || !h) return;
    // Phones fill the width and pan; where there is room the whole board fits.
    const tall = (battle?.s.rows ?? 12) * 24 + 20, fit = w > h * 1.08 ? (h >= 620 ? h / tall : 0) : w > 520 ? (h - 230) / tall : 0, want = fit ? Math.max(SHORT, Math.ceil(Math.min(w, h) / fit)) : SHORT;
    if (want !== short) { short = want; ctx.view.configure({ short }); }
    wide = w > h * 1.08; ctx.ui.classList.toggle('wide', wide); ctx.ui.firstElementChild?.classList.toggle('wide', wide);
    const e = ui.edges(wide), k = 1 / ctx.view.css; look.inset = { top: e.top * k, right: e.right * k, bottom: e.bottom * k, left: e.left * k };
  }
  const offView = ctx.view.onResize(() => layout());

  /* --------------------------------------------------------------- fort */
  function home() {
    mode = 'home'; battle = null; run = store.data.run; clue = null; plan = null; busy = talking = false; ctx.pausable(false); audio.play(SONGS.burg); ui.title(store.data.run); layout();
  }
  /** Starts something once nothing is left to talk about. */
  const said = (id: string) => data.told.includes(id);
  async function startMission(id: string, hard: boolean, squad: HeroId[], rematch = false) {
    const m = missionOf(id); if (!m.cast) data.squad = [...squad];
    const list = squad.map((h) => progress.recruit(h)), seed = (Math.random() * 2 ** 32) >>> 0, b = new Battle({ mission: m, squad: list, hard, seed, bonds: progress.bondLevels });
    // Buttons found on an earlier visit are gone.
    for (const i of data.found[id] ?? []) if (b.s.item[i] === 'knopf') b.s.item[i] = null;
    run = { kind: 'karte', id, hard, squad: list, seed, state: b.s, picked: [] }; enter(b, m.chapter);
    if (!rematch && !said(id)) { talking = true; await ui.talk(m.before); if (battle !== b) return; talking = false; data.told.push(id); progress.write(); }
    begin();
  }
  function startTower(squad: HeroId[]) { data.squad = [...squad]; progress.write(); floor({ kind: 'turm', seed: (Math.random() * 2 ** 32) >>> 0, floor: 1, gifts: [], squad: squad.map((h) => progress.dreamer(h, 1)), left: {}, state: null as unknown as State, picked: [] }); }
  function floor(r: Extract<Saved, { kind: 'turm' }>) { const m = towerFloor(r.seed, r.floor), b = new Battle({ mission: m, squad: r.squad, seed: (r.seed + r.floor) >>> 0, gifts: r.gifts.map((g) => BOONS[g].mod), left: r.left, bonds: progress.bondLevels }); run = { ...r, state: b.s, picked: [] }; enter(b, m.chapter); begin(); }
  function resume() {
    const r = store.data.run; if (!r) return;
    try {
      const m = r.kind === 'karte' ? missionOf(r.id) : towerFloor(r.seed, r.floor), b = new Battle(r.kind === 'karte' ? { mission: m, squad: r.squad, hard: r.hard, seed: r.seed, bonds: progress.bondLevels } : { mission: m, squad: r.squad, seed: (r.seed + r.floor) >>> 0, gifts: r.gifts.map((g) => BOONS[g].mod), left: r.left, bonds: progress.bondLevels }, r.state);
      run = r; enter(b, m.chapter); picked = [...r.picked]; begin();
    } catch { store.data.run = null; store.write(); home(); }
  }
  /** A riddle. It is short, so it is not saved, and a battle that waits stays where it is. */
  function crack(q: Nut) { const b = new Battle(nutSetup(q)); run = { kind: 'nuss', nut: q }; enter(b, q.look); begin(); }
  /** Shows the next step, as long as the player is still on the known way. */
  function hint() {
    const b = battle; if (!b || run?.kind !== 'nuss' || !idle()) return; const like = (x: Battle) => JSON.stringify(x.s.units.map((u) => [u.id, u.c, u.r, u.hp, u.acted])) + x.s.t, q = run.nut, now = like(b), v = new Battle(nutSetup(q)), team = v.heroes; let k = 0;
    for (; k < q.way.length && like(v) !== now; k++) { const [w, s, i] = q.way[k]; if (s) v.act(team[w], s, i); else v.move(team[w], i); }
    if (k >= q.way.length) { ui.toast('Fang noch mal von vorn an, dann weiß ich einen Tipp'); return; }
    const [w, s, at] = q.way[k], who = nameOf(team[w].kind); if (plan?.id !== team[w].id || plan.to !== null) plan = null; info = tile = null; clue = { at: s && SKILLS[s].range[1] === 0 ? here(team[w]) : at, text: !s ? `${who} geht hierher.` : SKILLS[s].range[1] === 0 ? `${who} macht: ${SKILLS[s].name}.` : `${who} nimmt „${SKILLS[s].name}“, genau hier.` }; refresh();
  }
  function enter(b: Battle, chapter: ChapterId) {
    clue = null; mode = 'battle'; battle = b; plan = null; info = tile = null; undo = []; rounds = [{ state: copyState(b.s), picked: [] }]; picked = []; busy = over = false; order = []; threatened = null; tension = 0; ui.card(null); ui.battle(); view.pace = PACE[data.speed - 1]; view.open(b, chapter); Object.assign(look, { ...emptyLook(), inset: look.inset });
    progress.meet(b.foes.map((u) => u.kind as FoeId)); layout(); ctx.pausable(true);
    audio.play(b.foes.some((u) => u.boss) ? SONGS.boss : run!.kind !== 'karte' ? SONGS.turm : SONGS[chapter]); audio.layer('kampf', 0.25); refresh();
  }
  function begin() { save(); ui.banner(run!.kind === 'nuss' ? run!.nut.name : run!.kind === 'turm' ? `Etage ${run!.floor}` : `Runde ${battle!.s.round}`); refresh(); }
  function save() { if (!run || run.kind === 'nuss' || !battle || over) return; run.state = copyState(battle.s); run.picked = [...picked]; store.data.run = run; store.write(); }
  function clear() { store.data.run = null; store.write(); }
  function again() { const r = run!; if (r.kind === 'nuss') return crack(r.nut); if (r.kind === 'turm') return startTower(r.squad.map((x) => x.id)); bank(); progress.write(); void startMission(r.id, r.hard, r.squad.map((x) => x.id), true); }

  /* ------------------------------------------------------------ choosing */
  const hero = () => (plan && battle ? battle.unit(plan.id) ?? null : null), here = (u: Unit) => battle!.i(u.c, u.r);
  const idle = () => mode === 'battle' && !!battle && !busy && !talking && !over && !battle.ended && battle.s.phase === 'hero' && !ui.covered;
  function select(u: Unit) { info = tile = null; plan = { id: u.id, skill: u.skills[0], at: here(u), to: null, reach: u.moved ? null : battle!.reach(u) }; view.cheer(u.id); refresh(); }
  function drop() { plan = null; info = tile = null; refresh(); }
  function choose(u: Unit, id: SkillId) {
    if (!plan) return; if (plan.skill === id && id !== u.skills[0]) id = u.skills[0];
    plan.skill = id; plan.to = null; plan.at = here(u);
    // Skills around oneself show at once what they would do.
    if (battle!.skill(u, id).range[1] === 0) plan.to = plan.at;
    refresh();
  }
  /** Every tile the chosen skill can be aimed at, and from where. */
  function goals(u: Unit, p: Plan) {
    const b = battle!, k = b.skill(u, p.skill), out = new Map<number, number[]>(); if (u.acted || !b.ready(u, p.skill)) return out;
    const add = (at: number) => { for (const t of b.targets(u, p.skill, at)) { const l = out.get(t); if (l) l.push(at); else out.set(t, [at]); } };
    add(p.at); if (p.reach && k.on !== 'tile' && k.on !== 'self') for (const at of p.reach.cost.keys()) if (at !== p.at) add(at);
    if (k.on === 'foe' || k.on === 'any') for (const t of [...out.keys()]) if (b.s.t[t] === 'turm' && !b.unitAt(t) && k.range[1] !== 1 && k.shape === 'one' && !out.get(t)!.includes(p.at)) out.delete(t);
    return out;
  }
  function outcomes(u: Unit, p: Plan) {
    const b = battle!, { after, events } = b.preview(u, p.skill, p.to!, p.at), list: Outcome[] = [], forecast = new Map<number, { hp: number; shield: number; to: number | null }>();
    for (const w of b.s.units) {
      const x = after.unit(w.id), at = w.id === u.id ? p.at : here(w), hp = x?.hp ?? 0, to = x && b.i(x.c, x.r) !== at ? b.i(x.c, x.r) : null, notes = events.flatMap((e) => ('id' in e && e.id === w.id ? (e.t === 'fx' && e.on ? [{ wurzel: 'klebt', schlaf: 'schläft', nass: 'nass', mut: 'mutig', schwach: 'schwach', flink: 'flink', spott: 'genervt' }[e.fx]] : e.t === 'shield' ? [`Polster ${e.n}`] : e.t === 'again' && w !== u ? ['noch mal'] : e.t === 'hurt' && e.how === 'block' ? ['abgefangen'] : []) : []));
      if (hp !== w.hp || to !== null && w !== u || notes.length) { forecast.set(w.id, { hp, shield: x?.shield ?? 0, to: w === u ? null : to }); list.push({ kind: w.kind, before: w.hp, after: hp, self: w === u, notes: [...new Set(notes)].slice(0, 2) }); }
    }
    return { list: list.sort((a, z) => Number(a.self) - Number(z.self)), forecast, after, duo: events.some((e) => e.t === 'duo') };
  }
  /** The tile a careful friend would attack from. */
  function best(u: Unit, p: Plan, to: number, from: number[]) {
    const b = battle!, fear = fearsome(); let top = -Infinity, at = from[0];
    for (const i of from) {
      const { after } = b.preview(u, p.skill, to, i); let s = b.s.h[i] * 0.6 - (fear.has(i) ? 2 : 0) - (b.s.t[i] === 'spitz' ? 8 : 0) - (b.s.omens.some((o) => o.cells.includes(i)) ? 9 : 0) - (p.reach?.cost.get(i) ?? 0) * 0.15 + (b.s.t[i] === 'kissen' ? 0.8 : 0) + (i === here(u) ? 0.6 : 0) + (b.s.item[i] === 'knopf' ? 1.5 : 0);
      for (const w of b.s.units) { const x = after.unit(w.id), d = w.hp - (x?.hp ?? 0); s += w.side === 'foe' ? d + (x ? 0 : 12) : -d * 1.2 - (x ? 0 : 30); }
      if (s > top) { top = s; at = i; }
    }
    return at;
  }
  function fearsome() { if (!threatened) { threatened = new Set(); for (const f of battle!.foes) if (!f.fx.schlaf) for (const i of danger(battle!, f)) threatened.add(i); } return threatened; }

  function tapTile(t: number | null, figure: number | null) {
    const b = battle!, u = hero(); info = tile = null;
    if (u && plan) {
      const g = goals(u, plan), hit = t !== null && g.has(t) ? t : figure !== null && g.has(figure) ? figure : bigHit(g, t);
      if (hit !== null && plan.to === hit && b.skill(u, plan.skill).on !== 'self') return go();
      if (hit !== null && !(b.skill(u, plan.skill).on === 'self' && plan.to !== null)) { const from = g.get(hit)!; plan.at = from.includes(plan.at) && (plan.at !== here(u) || !plan.reach) ? plan.at : best(u, plan, hit, from); plan.to = hit; cue(audio, 'wahl'); haptic('tick'); return refresh(); }
      if (t !== null && plan.reach?.cost.has(t) && !b.unitAt(t)) {
        // With a target chosen, a tap on the floor changes where to stand.
        if (plan.to !== null && b.targets(u, plan.skill, t).includes(b.skill(u, plan.skill).range[1] === 0 ? t : plan.to)) { plan.at = t; if (b.skill(u, plan.skill).range[1] === 0) plan.to = t; cue(audio, 'wahl'); return refresh(); }
        return walk(u, t);
      }
    }
    const at = t !== null && b.unitAt(t) ? t : figure ?? t, w = at !== null ? b.unitAt(at) : undefined;
    if (w?.side === 'hero') { if (u === w) return drop(); cue(audio, 'wahl'); return select(w); }
    if (w) { plan = null; info = w.id; cue(audio, 'tap'); return refresh(); }
    if (plan) { cue(audio, 'zurueck'); return drop(); }
    tile = t; refresh();
  }
  /** Bosses cover four tiles. */
  function bigHit(g: Map<number, number[]>, t: number | null) { const w = t !== null ? battle!.unitAt(t) : undefined; if (!w || w.size !== 2) return null; return battle!.cellsOf(w).find((i) => g.has(i)) ?? null; }

  /* -------------------------------------------------------------- acting */
  function remember() { clue = null; undo.push({ state: copyState(battle!.s), picked: [...picked] }); if (undo.length > 40) undo.shift(); }
  function walk(u: Unit, to: number) { const b = battle!; remember(); if (!b.move(u, to, plan!.reach!)) { undo.pop(); return; } haptic('tick'); if (plan) { plan.reach = null; plan.at = to; plan.to = null; } after(); }
  function go() {
    const u = hero(), b = battle; if (!u || !b || !plan || plan.to === null || !idle()) return;
    const { skill, at, to, reach } = plan; remember();
    if (at !== here(u)) b.move(u, at, reach!);
    if (u.hp > 0 && !b.ended && !b.act(u, skill, to)) cue(audio, 'nein');
    haptic('bump'); plan = null; after(u.id);
  }
  /** Hands what happened to the picture. */
  function after(id?: number) {
    const b = battle!; for (const e of b.events) if (e.t === 'pick' && e.item === 'knopf') picked.push(e.at); else if (e.t === 'spawn' && isFoe(e.unit.kind)) progress.meet([e.unit.kind]);
    threatened = null; view.play(b.events); busy = view.busy; if (!b.ended) save();
    const u = id === undefined ? null : b.unit(id); next = u && !u.moved && !b.ended ? u.id : null; refresh();
  }
  let next: number | null = null;
  function back() { const s = undo.pop(); if (!s || busy || !battle || over) return; battle.s = s.state; picked = s.picked; const id = plan?.id; threatened = null; view.sync(battle); cue(audio, 'zurueck'); plan = null; const u = id !== undefined ? battle.unit(id) : null; if (u && !u.acted) select(u); else refresh(); save(); }
  function endRound() {
    const b = battle; if (!b || !idle()) return; plan = null; info = tile = null; undo = []; if (run?.kind === 'nuss') { crack(run.nut); return; }
    b.endPhase(think);
    rounds.push({ state: copyState(b.s), picked: [...picked] }); if (rounds.length > 6) rounds.shift(); after();
  }
  view.onRound = (n, phase) => { if (phase === 'foe') ui.banner('Die Staubbande ist dran', 'foe'); else ui.banner(`Runde ${n}`); };

  /** The picture has caught up. */
  function settled() {
    busy = false; view.pace = PACE[data.speed - 1]; const b = battle!; if (b.ended) return void finish();
    view.free(); const u = next !== null ? b.unit(next) : null; next = null; if (u) select(u); else { if (plan) { const h = hero(); if (!h || h.acted) plan = null; } refresh(); }
  }
  /** Experience of this battle goes into the book, won or lost. */
  function bank(lesson = false) { if (run?.kind === 'karte' && battle) progress.learn(battle.heroes.filter((u) => data.heroes[u.kind as HeroId]).map((u) => ({ id: u.kind as HeroId, level: u.level, xp: u.xp })), lesson); }

  async function finish() {
    if (over) return; over = true; const b = battle!, r = run!, won = b.s.phase === 'won'; refresh(); audio.layer('kampf', 0); cue(audio, won ? 'sieg' : 'niederlage'); if (won) haptic('cheer');
    if (r.kind === 'nuss') return void wait(won ? 900 : 500).then(() => { if (battle !== b) return; if (!won) return crack(r.nut); const q = r.nut, fresh = progress.crack(q.id); ui.cracked(q, fresh, () => { const next = NUTS.slice(q.n).find((x) => x.squad.every((h) => progress.team.includes(h))); ui.card(null); if (next) crack(next); else { home(); ui.nutPage(); } }, () => { home(); ui.nutPage(); }); });
    if (r.kind === 'turm') return won ? climb(b, r) : dreamOver(b, r);
    const m = missionOf(r.id);
    if (!won) {
      const spot = rounds.length > 2 ? rounds[Math.max(0, rounds.length - 3)] : null;
      await wait(500); if (battle !== b) return;
      ui.lost({ name: m.name, why: b.heroes.length ? 'So war das Ziel nicht mehr zu schaffen.' : 'Alle brauchen kurz frische Watte.', again: () => { ui.card(null); clear(); again(); }, home: () => { bank(); progress.write(); clear(); ui.card(null); home(); },
        rewind: spot && (() => { ui.card(null); over = false; b.s = copyState(spot.state); picked = [...spot.picked]; rounds = rounds.slice(0, rounds.indexOf(spot) + 1); undo = []; plan = null; threatened = null; view.sync(b); audio.layer('kampf', 0.6); save(); ui.banner(`Runde ${b.s.round}`); refresh(); }) });
      return;
    }
    clear(); const before = Object.fromEntries(HERO_ORDER.map((h) => [h, data.heroes[h]?.level ?? 0])), bits = stars(b).reduce((n, s, i) => n + (s ? 1 << i : 0), 0), got = progress.finish(m, r.hard, bits, picked), team = r.squad.map((x) => x.id);
    bank(true); for (const h of team) if (!b.heroes.some((u) => u.kind === h)) progress.learn([{ id: h, level: progress.hero(h).level, xp: progress.hero(h).xp }], true);
    if (got.joined && !team.includes(got.joined)) team.push(got.joined); const hearts = progress.befriend(team, b.s.near); progress.write();
    if (got.first && m.after.length) { talking = true; await ui.talk(m.after); talking = false; if (battle !== b) return; }
    if (got.joined) { await ui.joined(got.joined); if (battle !== b) return; }
    const last = missionIndex(r.id) === MISSIONS.length - 1;
    ui.result({ name: m.name, stars: starsOf(bits), round: b.s.round, par: m.par, buttons: got.buttons, last, hearts, team: team.map((id) => ({ id, level: progress.hero(id).level, xp: progress.hero(id).xp, up: progress.hero(id).level > before[id] && before[id] > 0 })),
      again: () => { ui.card(null); void startMission(r.id, r.hard, r.squad.map((x) => x.id), true); }, on: async () => { ui.card(null); await talents(); const talk = progress.talks.find((p) => team.includes(p.a) && team.includes(p.b)); if (talk) { await ui.chat(talk); if (battle !== b) return; } if (last && got.first) await ending(); else if (last) home(); else { home(); ui.map(got.first ? MISSIONS[missionIndex(r.id) + 1].id : undefined); } } });
  }
  async function talents() { for (const h of progress.team) for (let i = progress.pending(h); i >= 0; i = progress.pending(h)) progress.talent(h, i, await ui.chooseTalent(h, i)); }
  async function ending() {
    data.ended = true; progress.write(); home(); audio.play(SONGS.ende);
    await ui.talk([['schnuffel', 'Sieben Uhr. Emma macht die Augen auf.'], ['alle', 'Pssst! Still sitzen!'], ['schnuffel', 'Sie hat mich gedrückt. Ganz fest. Und dann hat sie gefragt, warum ihr alle so staubig seid.'], ['sauger', 'wrm.']]);
    await ui.tell('Gute Nacht!', el('small', 'kb-over', 'Ende'), icon('nacht', 66), el('h2', '', 'Alle wieder da'), el('p', '', `Du hast ${progress.stars} von 120 Sternen gesammelt. Der Traumturm steht noch, und jede Karte gibt es auch in Schwer.`)); home();
  }
  function climb(b: Battle, r: Extract<Saved, { kind: 'turm' }>) {
    const { pay, record } = progress.climbed(r.floor), up = r.floor + 1; data.buttons += picked.length; progress.befriend(b.heroes.map((u) => u.kind), b.s.near); progress.write();
    const squad = r.squad.map((x): Recruit => { const u = b.heroes.find((w) => w.kind === x.id); return progress.dreamer(x.id, up, u ? { ...x, level: u.level, xp: u.xp } : x); }), left = Object.fromEntries(r.squad.map((x) => { const u = b.heroes.find((w) => w.kind === x.id); return [x.id, u ? Math.min(1, u.hp / u.max + 0.5) : 0.4]; }));
    const buttons = pay + picked.length; picked = [];
    const on = { ...r, floor: up, squad, left, picked: [] as number[] }, ids = offers(r.seed, r.floor, r.gifts);
    void wait(400).then(() => { if (battle === b) ui.presents(ids, r.floor, [record && el('p', 'kb-dim', 'Neuer Rekord!'), buttons > 0 && el('div', 'kb-loot', icon('knopf', 22), `${buttons} dazu`)], (g) => floor({ ...on, gifts: [...r.gifts, g] })); });
    // Until a present is chosen the finished floor counts as the save.
    store.data.run = { ...on, gifts: [...r.gifts, ids[0]], state: new Battle({ mission: towerFloor(r.seed, up), squad, seed: (r.seed + up) >>> 0, gifts: [...r.gifts, ids[0]].map((g) => BOONS[g].mod), left }).s }; store.write();
  }
  async function dreamOver(b: Battle, r: Extract<Saved, { kind: 'turm' }>) { clear(); await wait(600); if (battle === b) ui.awake(r.floor, r.floor - 1 > 0 && r.floor - 1 === data.tower.best, () => { ui.card(null); home(); }, () => { ui.card(null); startTower(r.squad.map((x) => x.id)); }); }
  const wait = (ms: number) => new Promise<void>((done) => setTimeout(done, ms));

  /* ---------------------------------------------------------------- tips */
  /** One short hint at a time, each until it has been followed once. */
  function tip(u: Unit | null): { id: string; text: string; at?: number; point?: 'skill' | 'go' | 'end' } | null {
    const b = battle!, id = run?.kind === 'karte' ? run.id : '', seen = (t: string) => data.tips.includes(t); if (busy || talking || over || b.s.phase !== 'hero') return null;
    if (run?.kind === 'nuss') return clue && { id: 'nuss', ...clue };
    if (plan && plan.to !== null && !seen('los')) return { id: 'los', text: 'So geht es aus. Einverstanden? Dann „Los!“', point: 'go' };
    if (id === 'z1') {
      const free = b.heroes.filter((h) => !h.acted), bear = b.heroes.find((h) => h.kind === 'oskar');
      if (!seen('figur') && bear) { if (!u) return { id: 'figur', text: 'Tippe auf Oskar, den Teddy.', at: here(bear) }; }
      if (u && !seen('laufen')) { if (u.moved) learnTip('laufen'); else return { id: 'laufen', text: 'Türkis heißt: Da kommt er hin. Tippe auf ein Feld weiter oben.' }; }
      if (u && !u.acted && !seen('angriff')) { const g = goals(u, plan!); if (g.size) return { id: 'angriff', text: 'Rot heißt: Den kannst du erreichen. Tippe auf die Wollmaus.', at: [...g.keys()][0] }; }
      if (!u && free.length && free.length < b.heroes.length && !seen('zweite')) return { id: 'zweite', text: 'Jede Figur darf einmal laufen und einmal handeln.', at: here(free[0]) };
      if ((!free.length || (free.every((h) => h.moved) && !u)) && !seen('runde')) return { id: 'runde', text: 'Fertig? Dann ist die Staubbande dran.', point: 'end' };
      if (b.s.round >= 2 && !u && !seen('zange')) return { id: 'zange', text: 'Nehmt sie in die Zange: Stehen zwei Freunde sich gegenüber, trifft es härter.' };
      if (b.s.round >= 2 && u && !u.acted && seen('zange') && !seen('kunst')) return { id: 'kunst', text: 'Unten warten Kunststücke. Danach brauchen sie ein paar Runden Pause.', point: 'skill' };
    }
    if (id === 'z2' && b.s.captive && !seen('kiste')) return { id: 'kiste', text: 'Stell jemanden direkt neben die Kiste, dann ist Rums frei.', at: b.s.captive.at };
    if (id === 'z3' && !seen('turm') && b.s.round > 1) return { id: 'turm', text: 'Steht ein Gegner hinter einem Turm? Hau den Turm um!' };
    if (b.s.omens.length && !seen('rot')) return { id: 'rot', text: 'Auf den roten Feldern kracht es gleich. Nichts wie weg da!' };
    if (b.s.round === 2 && id === 'z4' && !data.threat && !seen('gefahr')) return { id: 'gefahr', text: '„Gefahr“ zeigt, wo euch Gegner treffen können.' };
    return null;
  }
  function learnTip(id: string) { if (!data.tips.includes(id)) { data.tips.push(id); progress.write(); } }
  let shown: string | null = null;

  /** Brings menus and markers in line with what is chosen. */
  function refresh() {
    if (!battle || mode !== 'battle') return; const b = battle; let u = hero(); if (plan && !u) { plan = null; u = null; }
    const quiet = busy || over || talking || b.s.phase !== 'hero', g = u && plan && !quiet ? goals(u, plan) : null, k = u && plan ? b.skill(u, plan.skill) : null, aim = plan?.to ?? null;
    // A hint is done as soon as the player does something else.
    let t = tip(u); if (shown && shown !== t?.id && !quiet) { if (shown !== 'angriff' || aim !== null) learnTip(shown); shown = null; t = tip(u); } if (!quiet && t) shown = t.id;
    const out = u && plan && aim !== null && !quiet ? outcomes(u, plan) : null;
    const foe = info !== null ? b.unit(info) ?? null : null, w = aim !== null ? b.unitAt(aim) : undefined;
    let tag = ''; if (u && plan && w && b.hostile(u, w)) { const mate = b.pincer(u, w, plan.at); const dh = b.s.h[plan.at] - b.s.h[b.nearest(plan.at, w)]; tag = [mate && (out?.duo ? 'Zu zweit!' : 'Zange!'), dh > 0 && 'Von oben', dh < 0 && 'Von unten', k?.kind === 'strom' && b.wet(w) && 'Nass!'].filter(Boolean).slice(0, 2).join(' '); }
    Object.assign(look, { count: run?.kind === 'nuss',
      pick: u && !quiet ? here(u) : null, ghost: u && plan && !quiet && plan.at !== here(u) ? plan.at : null, walk: u && plan?.reach && !quiet && !u.moved ? new Set(plan.reach.cost.keys()) : null,
      targets: g ? k!.on === 'self' ? [] : [...g.keys()] : [], good: !!k && (k.on === 'friend' || (k.on === 'self' && !k.mult && !k.fx)), area: u && plan && aim !== null && !quiet ? b.area(u, plan.skill, aim, plan.at) : [],
      path: u && plan?.reach && plan.at !== here(u) && !quiet ? b.path(plan.reach, plan.at) : [], threat: quiet || run?.kind === 'nuss' ? null : foe?.side === 'foe' ? danger(b, foe) : data.threat ? fearsome() : null, cursor: quiet ? null : aim ?? (foe ? here(foe) : tile), forecast: out?.forecast ?? null,
      soon: quiet ? [] : b.arrivals(b.s.round).map((a) => a.at), hint: quiet ? null : t?.at ?? null, focus: quiet ? null : aim ?? (u ? here(u) : null),
    });
    if (!order.length) order = b.heroes.map((h) => h.id); for (const h of b.heroes) if (!order.includes(h.id)) order.push(h.id);
    ui.hud({ b, nut: run?.kind === 'nuss', busy: quiet, speed: data.speed, threat: data.threat, undo: undo.length > 0, squadOut: b.s.downs.length, hero: u, skill: plan?.skill ?? null, targets: g?.size ?? 0, forecast: out?.list ?? null, planned: look.ghost !== null, info: foe, tile, tip: t?.text ?? null, point: t?.point ?? null, order, tag });
    layout();
  }

  /* --------------------------------------------------------------- input */
  const offInput = [
    input.on('down', () => { dragged = false; press = performance.now(); }),
    input.on('move', (e) => { if (mode !== 'battle' || ui.covered) return; if (!dragged && Math.hypot(e.x - e.startX, e.y - e.startY) > 7) { dragged = true; last = { x: e.startX, y: e.startY }; } if (dragged) { view.free(); look.focus = null; view.pan.x -= e.x - last.x; view.pan.y -= e.y - last.y; last = { x: e.x, y: e.y }; } }),
    input.on('up', (e) => {
      if (dragged || performance.now() - press > 900) return;
      if (mode === 'home') { if (ui.place === 'title' && !ui.covered) { const h = room.tap(e.x, e.y, progress.team); if (h) { cue(audio, 'freude'); haptic('tick'); } } return; }
      if (ui.covered || talking || over) return; if (busy) { view.skip(); return; } if (!idle()) return;
      const p = view.pick(e.x, e.y); tapTile(p.tile, p.figure);
    }),
    input.on('key', (k) => { if (!idle()) return; if (k === 'Enter') { if (plan?.to != null) go(); else endRound(); } else if (k === 'Backspace' || k === 'KeyZ') back(); else if (k === 'Tab') { const l = battle!.idle, i = l.findIndex((x) => x.id === plan?.id); if (l.length) select(l[(i + 1) % l.length]); } else if (/^Digit[1-4]$/.test(k)) { const u = hero(), id = u?.skills[Number(k[5]) - 1]; if (u && id && battle!.ready(u, id)) choose(u, id); } }),
  ];
  home();
  const game: Game = {
    update() {},
    render(_a, dt) {
      if (mode === 'home') { const e = ctx.view, mid = ui.place === 'title' ? (wide ? e.height * 0.62 : e.height * 0.56) : e.height * 0.5; room.draw(dt, progress.team, { mid, shift: wide && ui.place === 'title' ? e.width * 0.24 : 0 }); return; }
      view.draw(dt, look); const b = battle!;
      if (busy && !view.busy) settled();
      // The drums come in when the two sides get close.
      const close = b.heroes.some((h) => b.foes.some((f) => Math.abs(h.c - f.c) + Math.abs(h.r - f.r) < 4)), want = over ? 0 : close || b.foes.some((f) => f.boss) ? 1 : 0.2; if (Math.abs(want - tension) > 0.05) { tension = want; audio.layer('kampf', want); }
    },
    pause() { if (mode === 'battle' && !over) save(); progress.write(); },
    destroy() { offs.forEach((f) => f()); offInput.forEach((f) => f()); offView(); renderer.destroy(); },
  };
  if (ctx.debug) Object.assign(game, { debug: {
    get state() { return { mode, place: ui.place, busy, over, plan, info, picked, run: run && { ...run, state: undefined }, battle: battle?.s, data, tally: battle?.tally(), covered: ui.covered }; },
    screen: (i: number) => { const p = view.screen(i); return { x: p.x * ctx.view.css, y: p.y * ctx.view.css }; }, get b() { return battle; },
    /** The bot plays the rest of this round. */ auto: () => { if (!battle || busy || battle.ended) return; bot(battle); after(); }, fast: (n: number) => { view.pace = n; }, start: startMission, turm: startTower, nut: (n: number) => crack(NUTS[n - 1]), get way() { return run?.kind === 'nuss' ? run.nut.way : []; }, get team() { return order.map((id) => battle?.unit(id)); }, home, ui, progress, end: endRound,
    unlock: (n = 20) => { for (const m of MISSIONS.slice(0, n)) { data.stars[m.id] = 7; data.told.push(m.id); if (m.joins) data.heroes[m.joins] ??= { level: 1, xp: 0, talents: [], patches: [] }; } data.tips = ['figur', 'laufen', 'angriff', 'zweite', 'runde', 'zange', 'kunst', 'los', 'kiste', 'turm', 'rot', 'gefahr']; for (const h of progress.team) progress.hero(h).level = MISSIONS[Math.min(19, n)].level; data.buttons = 30; progress.write(); home(); },
  } });
  return game;
};
export default create;
