import type { GameContext } from '@kit';
import { ITEMS, item, type ItemId } from './data/items';
import { MOVES, type MoveId, type Stat } from './data/moves';
import { SPECIES, SPECIES_IDS, STARTERS, type SpeciesId } from './data/species';
import { Battle, newBattle, reward, type Action, type Event, type Who } from './sim/battle';
import { alive, canEvolve, evolve, gainXp, heal, makeMon, maxHp, nameOf, type Mon } from './sim/mon';
import { RING, type Scene } from './fight/scene';
import { SONGS, cry, play } from './sound';
import { DAY, isNight, type State } from './state';
import { FAMILIES, GUESTS } from './data/gaeste';
import { PIECES, piece } from './data/moebel';
import { TREATS, claim, familyOf, pass, settled, type Letter } from './sim/gaeste';
import { giftIcon, giftText, guests, offered, type HomeUi } from './ui/heim';
import type { Icon } from './ui/icons';
import { near } from './world/heim';
import type { Ui } from './ui/ui';
import { BUTTONS, type Button } from './world/buttons';
import type { Exit, Face, TrainerDef } from './world/builder';
import { maps } from './world/maps';
import type { Story } from './world/story-api';
import type { WorldView } from './world/view';
import { FACE, type Actor, type Roamer, type Target, type World } from './world/world';

type Result = 'won' | 'caught' | 'fled' | 'lost';
interface Setup { id: string; kind: 'wild' | 'trainer'; foes: () => Mon[]; wit?: number; potions?: number; who?: string; name?: string; intro?: string; song: 'kampf' | 'trainer' | 'boss' }
const STATS: Record<Stat, string> = { kraft: 'Kraft', schutz: 'Schutz', tempo: 'Tempo' };

/** Tells the story: runs the scripts of the maps, fights included, and keeps everything else quiet meanwhile. */
export class Director implements Story {
  private lastPet = -9;
  constructor(private ctx: GameContext, private st: State, private world: World, private view: WorldView, private scene: Scene, private ui: Ui) {}
  get flags() { return this.st.d.flags; }
  get player() { return this.st.d.player; }
  get team() { return this.st.d.team; }
  sfx(n: string, pitch = 0) { play(this.ctx.audio, n, pitch); }
  cry(id: SpeciesId) { cry(this.ctx.audio, SPECIES[id].nr, SPECIES[id].base[0]); }

  /** Runs one script; nobody walks until it is over. */
  async run(f: () => Promise<unknown>) {
    if (this.world.busy) return;
    this.world.busy = true; this.world.route = []; this.ctx.input.release();
    await f(); this.calm();
  }
  /** Set from outside, because both need each other. */
  home!: HomeUi; furnish: (id: 'schaukel') => void = () => {};
  private first = false;
  calm() { for (const k of this.done.splice(0)) delete this.flags[k]; this.world.busy = false; this.view.focus = null; this.ctx.input.release(); this.ui.showHud(true); this.song(); this.save(); if (this.first) { this.first = false; this.furnish('schaukel'); } }
  song() { const { biome } = this.world.map; this.ctx.audio.play(this.flags.walzer && !biome.indoor && isNight(this.st.d.time) ? SONGS.schlaflied : SONGS[biome.song]); }
  save() { this.world.save(); this.st.write(); }

  /* ---------------------------------------------- what a script can do */
  /** Fights won inside the running scene. */
  private done: string[] = [];
  async say(who: string | null, name: string, ...lines: string[]) { if (lines.length) await this.ui.say(who === 'held' ? this.st.d.look : who, name, lines); }
  read(...lines: string[]) { return this.say(null, '', ...lines); }
  ask(q: string, options: string[]) { return this.ui.ask(q, options); }
  async give(id: ItemId | 'knoepfe', n = 1) {
    if (id === 'knoepfe') this.st.d.knoepfe += n; else this.st.add(id, n);
    this.sfx('fund'); this.ctx.haptic('cheer');
    if (id === 'knoepfe') await this.ui.gift('knopf', `${n} Knöpfe`, 'Rund, bunt und überall gern gesehen.'); else await this.ui.gift(item(id).icon, n > 1 ? `${n} × ${item(id).name}` : item(id).name, item(id).text);
  }
  async find(icon: Icon, title: string, text: string) { this.sfx('fund'); this.ctx.haptic('cheer'); await this.ui.gift(icon, title, text); }
  async wish(id: string, step: 1 | 2 | 9) {
    this.flags[`w:${id}`] = step; this.refresh();
    if (step === 1) { this.sfx('open'); this.ui.toast('Neuer Wunsch im Tagebuch', 'wunsch'); return; }
    if (step === 9) { this.sfx('gefangen'); this.ctx.haptic('cheer'); for (const m of this.team) m.heart = Math.min(100, m.heart + 5); this.ui.toast('Wunsch erfüllt! Dein Team ist stolz.', 'wunsch'); this.view.puff(this.world.x, this.world.y - 14, 'fx-herz', 8, { g: -14, up: 26, life: 1 }); }
  }
  async yarn(what: 'look' | 'take' | 'first' | 'gold') {
    const { d, rng } = this.st;
    if (what === 'look') { if (!d.wolle && !this.flags.wolleda && d.meadow.length > 1 && d.time >= d.wolleAb) { this.flags.wolleda = 1; this.refresh(); } return true; }
    if (d.wolle) { if (what !== 'gold') await this.read('Du hast schon ein Wollknäuel dabei. Zwei auf einmal gibt nur Knoten.'); return false; }
    const lvl = Math.max(5, Math.round((this.team.reduce((s, m) => s + m.lvl, 0) / this.team.length) * 0.6)), star = () => (rng.chance(0.4) ? 3 : 2), young = (id: SpeciesId): SpeciesId => { const from = SPECIES_IDS.find((x) => SPECIES[x].evo?.to === id); return from ? young(from) : id; };
    if (what === 'take') {
      const [a, b] = rng.shuffle(d.meadow.filter((m) => !SPECIES[m.id].legend)); if (!a || !b) { delete this.flags.wolleda; return false; }
      const gifts = a.gifts.map((g, i) => Math.min(3, (rng.chance(0.75) ? Math.max(g, b.gifts[i]) : Math.min(g, b.gifts[i])) + (rng.chance(0.3) ? 1 : 0))) as Mon['gifts'];
      d.wolle = { id: young(a.id), lvl, gifts, gold: !!a.gold || rng.chance(1 / 20), left: 13000, all: 13000, von: `${nameOf(a)} und ${nameOf(b)}` }; delete this.flags.wolleda; d.wolleAb = d.time + 420;
      await this.find('knaeuel', 'Ein Wollknäuel!', `Es besteht aus Haaren von ${d.wolle.von}. Und es schnarcht.`);
    } else if (what === 'first') { d.wolle = { id: 'bimmelzick', lvl: Math.min(lvl, 9), gifts: [2, 2, 2, 2], gold: false, left: 5200, all: 5200, von: 'Oma Masches Korb' }; await this.find('knaeuel', 'Ein Wollknäuel!', 'Es rollt dir jetzt hinterher. Lauf, bis es abgewickelt ist!'); }
    else { d.wolle = { id: rng.pick(STARTERS.filter((x) => !d.caught.includes(x)).concat(d.caught.length > 45 ? STARTERS : [])) ?? 'loewenzahm', lvl, gifts: [star(), star(), star(), star()], gold: true, left: 9000, all: 9000, von: 'reinem Goldgarn' }; await this.find('knaeuel', 'Ein goldenes Knäuel!', 'Schwer, warm und sehr, sehr selten.'); }
    this.world.yarn.x = this.world.pal.x; this.world.yarn.y = this.world.pal.y; this.save(); return true;
  }
  /** The last bit of yarn comes off. */
  hatch() {
    return this.run(async () => {
      const { d } = this.st, w = d.wolle, { yarn } = this.world; if (!w) return; this.world.look(yarn.x, yarn.y);
      this.ctx.audio.play(null); await this.read('Das Wollknäuel zappelt. Es kichert. Es ist fast nur noch ein Faden …');
      for (let i = 0; i < 3; i++) { this.sfx('wackel'); this.ctx.haptic('tick'); this.view.puff(yarn.x, yarn.y - 5, 'fx-staub', 4, { v: 16, life: 0.4 }); await this.wait(0.42); }
      const m = makeMon(this.st.rng, w.id, w.lvl, 'Wollknäuel', { gifts: w.gifts, gold: w.gold || undefined, heart: 45 }), first = !d.caught.includes(w.id); d.wolle = null;
      this.sfx('gewandelt'); this.ctx.haptic('cheer'); this.view.puff(yarn.x, yarn.y - 8, 'fx-stern', 12, { v: 44 }); this.view.puff(yarn.x, yarn.y - 8, 'fx-herz', 8, { v: 30, g: -10, life: 1.1 }); await this.wait(0.6); this.cry(m.id);
      const room = this.st.join(m); this.save(); await this.ui.portrait(m, m.gold ? `Ein goldenes ${nameOf(m)}!` : `${nameOf(m)} ist geschlüpft!`, `${first ? `${SPECIES[m.id].text} ` : ''}${room ? 'Es will gleich mitkommen.' : 'Es wohnt jetzt auf der Mumpelwiese.'}`);
    });
  }
  /** One of the giant's buttons. */
  gold(b: Button) {
    return this.run(async () => {
      this.flags[b.id] = 1; const n = Object.keys(this.flags).filter((k) => k.startsWith('gk:')).length; this.view.puff(b.x * 16 + 8, b.y * 16 + 8, 'fx-goldknopf', 1, { v: 0, up: 60, g: 110, life: 1 }); this.view.puff(b.x * 16 + 8, b.y * 16 + 8, 'fx-funkeln', 8, { v: 34 }); this.sfx('truhe'); this.ctx.haptic('cheer'); this.world.pal.hop = 1; await this.wait(0.55);
      if (n === 1) await this.find('goldknopf', 'Ein Goldknopf!', `Riesengroß und uralt. ${this.st.lead ? nameOf(this.st.lead) : 'Dein Mumpel'} hat ihn gerochen. Perle in Knöpfingen sammelt so etwas.`); else { this.sfx('fund'); this.ui.toast(n === BUTTONS ? 'Alle 24 Goldknöpfe!' : `Goldknopf! ${n} von ${BUTTONS}`, 'goldknopf'); }
    });
  }
  /* ---------------------------------------------- the meadow and its guests */
  async heim() {
    const { d } = this.st, spot = near(this.world.map, d.moebel, 'decke', 18, 14); d.moebel.push(['decke', ...spot]); d.lager.schaukel = (d.lager.schaukel ?? 0) + 1; d.besuch = { ...d.besuch, play: d.time, clock: Date.now(), part: 0.93, food: { id: 'beere', n: 1 } };
    this.world.furnish(); this.world.refresh(); this.save(); await this.give('beere', 4); this.first = true;
  }
  /** Time passes for the guests, also while the game was closed. */
  visits(live: boolean) {
    const { st, world, view } = this, { d } = st; if (!d.flags.heim) return;
    const { came, left } = pass(d.besuch, st.place, d.time, Date.now(), st.rng); if (!live) return;
    for (const g of left) { const r = world.roamers.find((x) => x.guest === g); if (r) { view.puff(r.x, r.y - 6, 'fx-staub', 6, { v: 20, life: 0.5 }); world.remove(r); } }
    for (const g of came) { world.arrive(g, true); this.cry(g.id); this.sfx('besuch'); this.ui.toast(`${g.gold ? 'Ein goldenes ' : ''}${SPECIES[g.id].name} kommt zu Besuch!`, 'gast'); }
  }
  /** Puts what a guest left into the bag and tells what is new because of it. */
  private unwrap(list: Letter[], before: number) {
    const { st } = this, now = guests(st.d.besuch.book); for (const l of list) { st.see(l.id); if (l.gift.item === 'knoepfe') st.d.knoepfe += l.gift.n; else st.add(l.gift.item, l.gift.n); }
    const news = Array.from({ length: now - before }, (_, i) => offered(before + i + 1)).flat(); if (news.length) { this.ctx.haptic('cheer'); this.ui.toast(`Neu im Katalog: ${news.map((id) => piece(id).name).join(', ')}`, 'haus'); } else if (now > before) this.ui.toast(`Neu im Gästebuch! ${now} von ${FAMILIES.length}`, 'gast');
  }
  async post() {
    const { d } = this.st, { post } = d.besuch; if (!post.length) { this.sfx('tuer'); await this.read('Der Briefkasten ist leer. Wer dich nicht antrifft, wirft hier etwas ein.'); return; }
    const added = new Set(post.filter((l) => l.first).map((l) => familyOf(l.id))).size; this.sfx('fund'); await this.home.letters(post); d.besuch.post = []; this.unwrap(post, guests(d.besuch.book) - added); this.save();
  }
  private async greet(r: Roamer) {
    const { st, world, view, ui } = this, { d } = st, g = r.guest!, f = familyOf(g.id), name = SPECIES[g.id].name, talk = GUESTS[f]!, before = guests(d.besuch.book);
    if (r.play) { r.x = r.play.x; r.y = r.play.y; r.play = null; } r.route = undefined; r.want = null; r.idle = 2; r.heading = Math.atan2(world.y - r.y, world.x - r.x);
    this.cry(g.id); this.sfx('streicheln'); this.ctx.haptic('tick'); view.puff(r.x, r.y - 16, 'fx-herz', 6, { g: -10, v: 16, up: 22, life: 1.1 });
    const l = claim(d.besuch, g); this.unwrap([l], before); this.save(); await this.wait(0.3);
    await this.read(`${name} ${talk.hello}`); this.sfx('fund'); ui.toast(`${name} schenkt dir: ${giftText(l.gift)}`, giftIcon(l.gift.item));
    if (l.keepsake) await this.find('gast', talk.gift, `Ein Andenken von ${name}. ${talk.about}`);
    if (!settled(d.besuch, g)) return;
    if (await this.ask(`${name} schaut die Wiese an, dann dich, dann wieder die Wiese. Es möchte hierbleiben!`, ['Willkommen zu Hause!', 'Heute noch nicht']) !== 0) return;
    const lvl = Math.max(5, Math.round((this.team.reduce((s, m) => s + m.lvl, 0) / Math.max(1, this.team.length)) * 0.7), SPECIES_IDS.reduce((n, x) => (SPECIES[x].evo?.to === g.id ? SPECIES[x].evo!.at : n), 0)), m = makeMon(st.rng, g.id, lvl, 'Mumpelwiese', { heart: 60, gold: g.gold || undefined, gifts: [2, 2, 2, 2] });
    d.besuch.stayed[f] = (d.besuch.stayed[f] ?? 0) + 1; d.besuch.here = d.besuch.here.filter((x) => x !== g); st.own(m.id); d.meadow.push(m); Object.assign(r, { mon: m, guest: undefined, lvl }); this.save();
    this.sfx('gefangen'); this.ctx.haptic('cheer'); await ui.portrait(m, `${name} zieht ein!`, 'Es wohnt jetzt auf der Mumpelwiese und kommt mit, wann immer du magst.');
  }
  private async piece(i: number) {
    const { d } = this.st, { world } = this, p = d.moebel[i];
    if (p[0] === 'decke') { const id = await this.home.treat(); if (!id) return; this.st.add(id, -1); d.besuch.food = { id, n: TREATS[id].feeds }; this.save(); this.sfx('pfluecken'); this.view.puff((p[1] + 1) * 16, (p[2] + 0.5) * 16, 'fx-funkeln', 7); this.ui.toast('Das riecht man bis in den Wald!', 'gast'); return; }
    const m = this.st.lead; if (!m) return; world.playPal(i); this.cry(m.id); this.sfx(p[0] === 'becken' ? 'platsch' : 'boing'); this.ctx.haptic('tick');
    if (world.time - this.lastPet > 25) { this.lastPet = world.time; m.heart = Math.min(100, m.heart + 3); this.view.puff(world.pal.x, world.pal.y - 20, 'fx-herz', 4, { g: -10, v: 12, up: 18, life: 1 }); }
    this.ui.toast(`${nameOf(m)}: ${PIECES[p[0]].name}!`, 'herz');
  }
  /** Somebody proudly drops the ball at your feet. */
  fetched(m: Mon, x: number, y: number) { m.heart = Math.min(100, m.heart + 3); this.cry(m.id); this.sfx('streicheln'); this.ctx.haptic('tick'); this.view.puff(x, y - 14, 'fx-herz', 5, { g: -10, v: 14, up: 20, life: 1 }); this.ui.toast(`${nameOf(m)} bringt den Ball zurück!`, 'herz'); }
  take(id: ItemId, n = 1) { if (this.st.count(id) < n) return false; this.st.add(id, -n); return true; }
  count(id: ItemId) { return this.st.count(id); }
  has(id: SpeciesId) { return this.st.d.caught.includes(id); }
  async receive(id: SpeciesId, lvl: number) { const m = makeMon(this.st.rng, id, lvl, this.world.map.name, { heart: 30, gifts: [2, 2, 2, 2] }); this.st.join(m); this.cry(id); this.sfx('gefangen'); this.ctx.haptic('cheer'); await this.ui.portrait(m, `${nameOf(m)} kommt mit!`, SPECIES[id].text); }
  async heal() { await this.fade(true); this.st.healAll(); this.sfx('heilen'); this.st.d.home = { map: this.world.map.id, x: this.world.x / 16, y: this.world.y / 16 }; await this.world.wait(0.5); await this.fade(false); }
  async shop(stock: ItemId[]) { this.sfx('open'); await this.ui.shop(stock); }
  walk(id: string | null, x: number, y: number) { return this.world.walk(id, x, y); }
  face(id: string | null, f: Face) { const a = id ? this.world.actor(id) : this.world; if (a) a.heading = FACE[f]; }
  refresh() { this.world.refresh(); }
  wait(s: number) { return this.world.wait(s); }
  async fade(on: boolean) { const from = this.view.fade, to = on ? 1 : 0, n = 10; for (let i = 1; i <= n; i++) { this.view.fade = from + ((to - from) * i) / n; await this.world.wait(0.022); } }
  async go(map: string, x: number, y: number, face: Face = 's') { await this.fade(true); this.world.load(map, x, y, face); this.view.enter(this.world); await this.world.map.onEnter?.(this); this.song(); await this.fade(false); }
  sound(n: string) { this.sfx(n); }
  shake(n: number) { this.view.shake = n; this.ctx.haptic('thud'); }
  async look(x: number, y: number) { this.view.focus = [x * 16, y * 16]; await this.wait(0.9); }
  async toggleGates() { this.st.d.gates = 1 - this.st.d.gates; this.sfx('hebel'); this.ctx.haptic('bump'); for (const g of this.world.map.gates) this.view.puff(g.x * 16 + 8, g.y * 16 + 10, 'fx-staub', 3, { v: 14, up: 4, life: 0.4 }); }
  starter() { return this.ui.starter(); }
  async note(n: number, name: string) { this.ctx.audio.play(null); for (let i = 1; i <= n; i++) { this.sfx(`ton${i}`); await this.wait(0.45); } this.ctx.haptic('cheer'); await this.ui.gift('ton', `Du hast ${name}!`, n < 4 ? `${n} von 4 Tönen für die große Spieluhr.` : 'Alle vier Töne sind beisammen!'); this.song(); }
  async credits() {
    this.ctx.audio.play(SONGS.schlaflied);
    const pick = (...ids: SpeciesId[]) => `@${ids.join(',')}`, mine = this.team.map((m) => m.id);
    await this.ui.credits(['#Mumpeltal', 'Und das Tal schlief ein.', pick('walzer'), 'Die Mühle klapperte im Traum,', 'das Nebelhorn schnarchte leise,', 'und irgendwo suchte eine Socke', 'nicht mehr ganz so allein.', pick('soeckchen', 'sockenspuk'), '#Mit dabei', `${this.player} im Schlafanzug`, `@${mine.join(',')}`, 'Tante Fenja, die immer Kakao hat', 'Jonte, Proviantmeister', pick('zwirp', 'kuller', 'lawinchen'), 'Rosalie, Priel, Esse und Lunor', pick('morphelia', 'flutpotam', 'kaminster', 'schattenschnurr'), 'Herr Pscht, jetzt im Pfeifchor', 'Direktorin Leise, ausgeschlafen', pick('pssst'), '#Gute Nacht', 'Aber noch nicht für dich.', 'Fünfzig Freunde warten.', '', '']);
  }
  async travel() {
    if (!this.flags.note1) { await this.read('Ein Heißluftballon aus lauter Taschentüchern.', 'Er hebt nur ab, wenn man ihm einen Ton vorsingt. Du hast noch keinen.'); return; }
    this.ui.chart(true);
  }
  async fly(to: string) { await this.run(async () => { const t = maps()[to].town!; this.sfx('ballon'); await this.go(to, t.x, t.y, 's'); this.ui.place(this.world.map.name); }); }

  async meet(id: SpeciesId, lvl: number, text: string): Promise<'won' | 'caught' | 'fled'> {
    const r = await this.battle({ id: `meet:${id}`, kind: 'wild', foes: () => [makeMon(this.st.rng, id, lvl, this.world.map.name, { gifts: [3, 3, 3, 3] })], wit: 0.8, intro: text, song: 'boss' });
    if (r === 'lost') return this.blackout();
    return r;
  }
  async fight(id: string, name: string, who: string, t: TrainerDef) {
    // Won, but the tab was closed before the scene around it had ended: only the scene plays again.
    const mark = `sieg:${id}`; this.done.push(mark); if (this.flags[mark]) return true;
    const again = this.st.d.fight?.id === id;
    if (!again) await this.say(who, name, ...t.before);
    const r = await this.battle({ id, kind: 'trainer', who, name, wit: t.wit, potions: t.potions, foes: () => t.team.map(([s, l]) => makeMon(this.st.rng, s, l, '', { gifts: t.boss ? [2, 2, 2, 2] : [1, 1, 1, 1], gold: undefined })), song: t.boss ? 'boss' : 'trainer' });
    if (r === 'lost') {
      // The very first fight is only practice.
      if (id !== 'rivale1') return this.blackout();
      this.st.healAll(); await this.say(who, name, 'Ha! Gewonnen! Komm, Kopf hoch. Beim nächsten Mal tippst du im Takt, dann tut es doppelt so gut.'); return false;
    }
    if (t.lost) await this.say(who, name, t.lost);
    this.st.d.knoepfe += t.prize; this.sfx('buy'); this.ui.toast(`${t.prize} Knöpfe gewonnen`, 'knopf'); if (id === 'rivale1') this.st.healAll();
    this.flags[mark] = 1; this.save(); return true;
  }
  async trainer(a: Actor, spotted: boolean) {
    const { npc } = a, t = npc.trainer!, id = `t:${this.world.map.id}:${npc.id}`;
    if (this.world.beaten(npc)) { this.turnTo(a); if (t.then) return t.then(this); await this.say(npc.who, npc.name, ...(t.after.length ? t.after : [t.lost])); return; }
    if (!this.st.fit) { await this.say(npc.who, npc.name, 'Deine Freunde sind ja völlig erschöpft. Ruht euch erst mal aus.'); return; }
    if (spotted) { a.alert = 0.8; this.sfx('entdeckt'); this.ctx.haptic('bump'); await this.wait(0.7); const dx = this.world.x - a.x, dy = this.world.y - a.y, l = Math.hypot(dx, dy), k = Math.max(0, l - 21) / (l || 1); await this.walk(npc.id, (a.x + dx * k) / 16, (a.y + dy * k) / 16); }
    this.turnTo(a); await this.fight(id, npc.name, npc.who, t);
    await t.won?.(this); this.flags[id] = 1; this.refresh();
  }
  private turnTo(a: Actor) { const { world } = this; a.heading = Math.atan2(world.y - a.y, world.x - a.x); world.look(a.x, a.y); }
  /** Everybody wakes up where there was cocoa last. */
  private async blackout(): Promise<never> {
    const lost = Math.min(500, Math.floor(this.st.d.knoepfe * 0.1)); this.st.d.knoepfe -= lost; this.st.healAll(); this.st.d.fight = null;
    const h = this.st.d.home; this.view.fade = 1; this.world.load(h.map, h.x, h.y, 's'); this.view.enter(this.world); await this.fade(false);
    await this.read('Alle sind erschöpft. Jemand hat euch zugedeckt und Kakao hingestellt.', lost ? `Unterwegs sind ${lost} Knöpfe verloren gegangen. Dafür habt ihr alle etwas gelernt.` : 'Ihr habt alle etwas gelernt.');
    this.calm(); return new Promise<never>(() => {});
  }

  /* ---------------------------------------------- the world calls */
  exit(e: Exit) {
    return this.run(async () => {
      if (e.when && !e.when(this.flags)) { this.world.bounce(); this.sfx('nope'); await this.read(...(e.no ?? ['Hier geht es gerade nicht weiter.'])); return; }
      const was = this.world.map, inner = was.biome.indoor || maps()[e.to].biome.indoor; this.sfx(inner ? 'tuer' : 'open'); await this.go(e.to, e.tx, e.ty, e.face); if (!e.door || !this.world.map.biome.indoor) this.ui.place(this.world.map.name);
    });
  }
  wild(r: Roamer) {
    return this.run(async () => {
      this.st.see(r.id); const res = await this.battle({ id: 'wild', kind: 'wild', foes: () => [makeMon(this.st.rng, r.id, r.lvl, this.world.map.name, { gold: r.gold || undefined })], wit: 0.25, song: 'kampf' });
      this.world.remove(r); this.world.grace = 2; if (res === 'lost') await this.blackout();
    });
  }
  /** Picks up a fight that a closed tab cut off. */
  async resume() {
    const f = this.st.d.fight; if (!f) return;
    if (f.id === 'wild') await this.run(async () => { if (await this.battle({ id: 'wild', kind: 'wild', foes: () => [], song: 'kampf' }) === 'lost') await this.blackout(); this.world.grace = 2; });
    else { const a = this.world.actors.find((x) => `t:${this.world.map.id}:${x.npc.id}` === f.id); if (a) await this.run(() => this.trainer(a, false)); }
  }
  use(t: Target) {
    return this.run(async () => {
      const { world, st, view } = this;
      if (t.t !== 'pet') world.look(...world.spotOf(t));
      switch (t.t) {
        case 'npc': { const { npc } = t.a, h = t.a.heading; if (npc.trainer) return this.trainer(t.a, false); this.turnTo(t.a); if (typeof npc.talk === 'function') await npc.talk(this); else await this.say(npc.who, npc.name, ...(npc.talk ?? ['…'])); if (!npc.wander) t.a.heading = h; return; }
        case 'thing': return t.o.use!(this);
        case 'guest': return this.greet(t.r);
        case 'piece': return this.piece(t.i);
        case 'pickup': st.d.picked.push(t.p.id); this.sfx(t.p.chest ? 'truhe' : 'fund'); view.puff(t.p.x * 16 + 8, t.p.y * 16 + 6, 'fx-funkeln', 7); await this.wait(t.p.chest ? 0.45 : 0.1); return this.give(t.p.item, t.p.n);
        case 'berry': { const n = st.rng.int(2, 3); st.d.berries[t.b.id] = st.d.time + DAY * 0.4; st.add('beere', n); this.sfx('pfluecken'); this.ctx.haptic('tick'); view.puff(t.b.x * 16 + 8, t.b.y * 16 + 6, 'fx-blatt', 5); this.ui.toast(`${n} Waldbeeren`, 'beere'); return; }
        case 'pet': {
          const own = world.roamers.find((r) => r.mon === t.m), x = own?.x ?? world.pal.x, y = own?.y ?? world.pal.y; world.look(x, y); if (!own) world.pal.hop = 1; this.cry(t.m.id); this.sfx('streicheln'); this.ctx.haptic('tick'); view.puff(x, y - 16, 'fx-herz', 4, { g: -10, v: 12, up: 18, life: 1 });
          if (world.time - this.lastPet > 25) { this.lastPet = world.time; t.m.heart = Math.min(100, t.m.heart + 3); } this.ui.toast(petLine(t.m, st.rng.int(0, 2))); await this.wait(0.35);
        }
      }
    });
  }

  /** Floor after floor without a break. */
  async tower() {
    let n = 0; const top = Math.round(this.team.reduce((s, m) => s + m.lvl, 0) / this.team.length), pool = SPECIES_IDS.filter((id) => !SPECIES[id].evo && !SPECIES[id].legend), who = ['matrose', 'dame', 'wander', 'forscher', 'bauer', 'kind-a', 'opa'], said = ['Von hier oben sieht man mein Haus!', 'Höhenangst? Ich? Ein bisschen.', 'Nächster Halt: abwärts!', 'Hast du auch Zuckerwatte dabei?', 'Nicht nach unten schauen!'];
    this.st.healAll();
    for (;;) {
      n++; const lvl = Math.min(60, Math.max(20, top - 6 + Math.floor(n * 0.9))), boss = n % 5 === 0, team = this.st.rng.shuffle([...pool]).slice(0, boss ? 4 : n > 3 ? 3 : 2), w = this.st.rng.pick(who);
      const r = await this.battle({ id: `leiter:${n}`, kind: 'trainer', who: w, name: `Sprosse ${n}`, wit: Math.min(0.95, 0.5 + n * 0.05), potions: boss ? 1 : 0, foes: () => team.map((s) => makeMon(this.st.rng, s, lvl, '', { gifts: [2, 2, 2, 2], gold: undefined })), intro: `Sprosse ${n}: ${this.st.rng.pick(said)}`, song: boss ? 'boss' : 'trainer' });
      if (r === 'lost') { this.st.healAll(); n--; break; }
      this.flags.leiter = Math.max(this.flags.leiter ?? 0, n); this.st.d.knoepfe += 150 + n * 20;
      if (boss) { this.st.healAll(); await this.give(n % 10 === 0 ? 'goldschleife' : 'zucker', n % 10 === 0 ? 1 : 2); if (await this.ask(`Sprosse ${n} geschafft! Alle sind wieder fit. Weiter?`, ['Weiter hinauf', 'Absteigen']) !== 0) break; } else for (const m of this.team) if (alive(m)) m.hp = Math.min(maxHp(m), m.hp + Math.ceil(maxHp(m) * 0.25));
      this.save();
    }
    this.st.healAll(); await this.say('schwester', 'Fräulein Sprosse', n ? `${n} ${n === 1 ? 'Sprosse' : 'Sprossen'}! Dein Rekord steht bei ${this.flags.leiter}.` : 'Die unterste Sprosse ist immer die höchste. Versuch es ruhig noch mal!');
  }

  /* ================================================ a fight */
  private async battle(o: Setup): Promise<Result> {
    const { st, scene, ui, view, ctx } = this, { d } = st, kept = d.fight?.id === o.id ? d.fight.state : null;
    d.team.forEach((m) => { if (!kept) m.status = undefined; });
    const state = kept ?? newBattle(o.kind, d.team, o.foes(), { seed: st.rng.int(1, 2 ** 31), wit: o.wit, potions: o.potions });
    state.me.team = d.team; const b = new Battle(state);
    ctx.audio.play(SONGS[o.song]); this.sfx('kampf'); ctx.haptic('thud'); ui.showHud(false);
    for (let i = 0; i < 2; i++) { view.fade = 0.7; await this.wait(0.07); view.fade = 0; await this.wait(0.07); } await this.fade(true);
    scene.open(this.world.map); scene.speed = d.quick ? 1.7 : 1.1; scene.fade = 1; ui.fight(b); const pace = d.quick ? 0.62 : 1, rest = (s: number) => scene.wait(s * pace * scene.speed);
    const unveil = scene.tween(0.35, (k) => { scene.fade = 1 - k; });
    const line = async (text: string, s = 0.95) => { ui.message(text); await rest(s); };

    const show = async (list: Event[]) => {
      for (const e of list) switch (e.t) {
        case 'say': await line(e.text, 0.85); break;
        case 'use': case 'end': break;
        case 'hit': {
          const strong = e.crit || e.eff > 1.05, m = b.mon(e.who); scene.pop(e.who, String(e.dmg), e.crit ? [1, 0.85, 0.35] : e.who === 'me' ? [1, 0.72, 0.72] : [1, 1, 1], strong ? 2 : 1.4); if (e.crit) scene.pop(e.who, 'Volltreffer!', [1, 0.85, 0.35]);
          ui.cheer(e.who === 'foe' ? 'jubel' : 'schreck');
          this.sfx(strong ? 'stark' : e.eff < 0.95 ? 'schwach' : 'treffer'); ctx.haptic(strong ? 'thud' : 'bump'); ui.plate(b, e.who); if (m.hp <= 0) { scene.shine(e.who, [1, 1, 1]); if (b.s[e.who].team.every((x) => x.hp <= 0)) scene.impact(e.who, true); else scene.impact(e.who, false); } else if (strong) scene.impact(e.who, false); await scene.knock(e.who, strong); if (e.last) await rest(0.12); break;
        }
        case 'hurt': scene.pop(e.who, String(e.dmg), [1, 0.6, 0.45], 1.2); this.sfx(e.why === 'brand' ? 'glut' : 'schwach'); ui.plate(b, e.who); await scene.knock(e.who, false); if (e.why === 'brand') await line(`${nameOf(b.mon(e.who))} ist noch versengt.`, 0.5); break;
        case 'heal': scene.pop(e.who, `+${e.n}`, [0.6, 1, 0.6], 1.4); this.sfx('heilen'); scene.burst(...scene.chest(e.who), 'fx-herz', 4, 30, { g: -20 }); ui.plate(b, e.who); await rest(0.4); break;
        case 'miss': this.sfx('daneben'); scene.pop(e.who === 'me' ? 'foe' : 'me', e.why === 'spuk' ? 'Huch!' : 'Daneben!'); await line(e.why === 'spuk' ? 'Es geht einfach hindurch!' : 'Das ging daneben.', 0.8); break;
        case 'stat': this.sfx(e.by > 0 ? 'hoch' : 'runter'); scene.pop(e.who, `${STATS[e.stat]} ${e.by > 0 ? '+' : '−'.replace('−', '-')}${Math.abs(e.by)}`, e.by > 0 ? [0.7, 1, 0.6] : [1, 0.7, 0.6]); ui.plate(b, e.who); await rest(0.45); break;
        case 'status': if (e.id) { this.sfx('zustand'); } ui.plate(b, e.who); break;
        case 'shield': scene.bodies[e.who].shield = 1; this.sfx('glanz'); break;
        case 'breath': ui.plate(b, e.who); break;
        case 'faint': this.sfx('erschoepft'); this.cry(b.mon(e.who).id); await scene.faint(e.who); await line(`${nameOf(b.mon(e.who))} ist erschöpft.`, 0.8); break;
        case 'enter': { const m = b.mon(e.who), wild = e.who === 'foe' && o.kind === 'wild'; if (e.who === 'foe') st.see(m.id); ui.plate(b, e.who, false); this.sfx('auftritt'); await scene.enter(e.who, m, wild); this.cry(m.id); ui.plate(b, e.who); await rest(0.25); break; }
        case 'throw': await scene.tie(`fx-${e.id}`, e.shakes, e.ok, (n) => { this.sfx(n); if (n === 'wackel') ctx.haptic('tick'); }); if (e.ok) ctx.haptic('cheer'); else await line(['Die Schleife rutscht gleich wieder ab.', 'Fast! Es hat kurz überlegt.', 'So knapp! Es mag dich schon.'][Math.min(2, e.shakes)], 1); break;
        case 'treat': { scene.burst(...scene.chest('foe'), 'fx-herz', 7, 40, { g: -30 }); this.sfx('streicheln'); await rest(0.3); break; }
      }
    };
    const attack = async (who: Who, id: MoveId) => {
      const mv = MOVES[id], to: Who = who === 'me' ? 'foe' : 'me', hits = mv.power > 0; ui.message(`${nameOf(b.mon(who))}: ${mv.name}!`);
      if (hits && !d.told.includes('takt') && !d.help) { d.told.push('takt'); await ui.tapOn('Gleich zieht sich ein Ring zusammen. Tippe genau dann, wenn er den weißen Kreis trifft! Das macht deine Treffer stärker und die des Gegners schwächer.'); ui.message(`${nameOf(b.mon(who))}: ${mv.name}!`); }
      if (mv.cost >= 3) { this.sfx('auftritt'); this.cry(b.mon(who).id); ctx.haptic('bump'); await scene.entrance(who, id); }
      const beat = hits ? scene.beat(to, d.help) : Promise.resolve(0 as const); let landed!: () => void; const land = new Promise<void>((r) => (landed = r)), cast = scene.cast(id, who, () => { this.sfx(mv.type); landed(); }, hits ? RING * scene.speed : 0);
      await land; const k = await beat; if (hits && !d.help && k) { ui.beatText(k, who === 'me'); this.sfx(k === 2 ? 'perfekt' : 'takt'); }
      const ev = b.strike(who, id, k); await Promise.all([cast, show(ev)]); scene.zoom(null); for (const w of ['me', 'foe'] as Who[]) scene.bodies[w].shield = b.s[w].shield;
    };
    const learnt = new Set<Mon>();
    const spoils = async () => {
      const foe = b.mon('foe'), lead = b.mon('me');
      for (const m of d.team) {
        if (!alive(m)) continue; const xp = reward(foe, m, o.kind === 'trainer', b.s.fought.includes(m.uid)), { levels, learned } = gainXp(m, xp);
        if (m === lead) { this.sfx('erfahrung'); ui.plate(b, 'me'); await line(`Alle bekommen Erfahrung. ${nameOf(m)}: +${xp}`, 0.75); }
        if (levels) { learnt.add(m); this.sfx('stufe'); ctx.haptic('cheer'); if (m === lead) { scene.burst(...scene.chest('me'), 'fx-stern', 10, 70); ui.plate(b, 'me'); } await line(`${nameOf(m)} ist jetzt Stufe ${m.lvl}!`, 0.9); }
        for (const x of learned) if (m.moves.includes(x)) await line(`${nameOf(m)} lernt ${MOVES[x].name}!`, 1); else { const old = await ui.learn(m, x); if (old) { m.moves[m.moves.indexOf(old)] = x; await line(`${nameOf(m)} lernt ${MOVES[x].name}!`, 0.8); } }
      }
    };
    const keep = () => { d.fight = { id: o.id, state: b.s }; this.save(); };

    if (o.who) { scene.trainer = { sheet: o.who, x: scene.area.w * 0.74, k: 0 }; ui.message(o.intro ?? `${o.name} fordert dich heraus!`); await Promise.all([unveil, scene.tween(0.6, (k) => { scene.trainer!.k = k; })]); await rest(o.intro ? 1.3 : 0.7); await scene.tween(0.3, (k) => { scene.trainer!.k = 1 - k; }); scene.trainer = null; }
    else { ui.message(o.intro ?? `Ein wildes ${nameOf(b.mon('foe'))} schaut dich an!`); await unveil; }
    if (kept) { for (const w of ['foe', 'me'] as Who[]) if (alive(b.mon(w))) { await scene.enter(w, b.mon(w)); ui.plate(b, w); } }
    else { await show(b.start()); if (b.mon('foe').gold) await line('Es glänzt golden!', 1.2); }

    while (!b.check()) {
      // Whoever is down gets replaced before the next turn.
      if (!alive(b.mon('foe'))) { const i = b.nextFoe(); await line(`${o.name} schickt ${nameOf(b.s.foe.team[i])}!`, 0.7); await show(b.act('foe', { t: 'switch', to: i })); }
      if (!alive(b.mon('me'))) { const a = await ui.choose(b, true); if (a.t === 'switch') await show(b.act('me', a)); }
      keep(); const mine = await ui.choose(b), theirs = b.think('foe'), pay = (a: Action) => { if ('id' in a && a.t !== 'move') st.add(a.id as ItemId, -1); }; pay(mine);
      for (const who of b.order(mine, theirs)) {
        if (b.s.over || !alive(b.mon(who)) || !alive(b.mon(who === 'me' ? 'foe' : 'me'))) continue;
        const a = who === 'me' ? mine : theirs;
        if (a.t === 'move') { const w = b.wakes(who); await show(w.ev); if (!w.ok) continue; await attack(who, a.id); continue; }
        if (a.t === 'switch') { await line(`Danke, ${nameOf(b.mon('me'))}!`, 0.4); await scene.leave('me'); }
        else if (a.t === 'item') await line(who === 'foe' ? `${o.name} verteilt ${ITEMS[a.id].name}.` : `${nameOf(b.s.me.team[a.on])} bekommt ${ITEMS[a.id].name}.`, 0.6);
        else if (a.t === 'throw') ui.message(`Du wirfst eine ${ITEMS[a.id].name} …`); else if (a.t === 'treat') ui.message(`Du bietest ${ITEMS[a.id].name} an.`);
        if (a.t === 'flee') this.sfx('flucht'); await show(b.act(who, a));
      }
      if (!b.s.over && alive(b.mon('foe')) && alive(b.mon('me'))) await show(b.endTurn()); else if (!b.s.over) b.endTurn();
      if (!alive(b.mon('foe')) && b.s.over !== 'caught') await spoils();
    }
    const over = b.s.over as Result; d.fight = null; scene.ribbon = over === 'caught' ? scene.ribbon : null;
    if (over === 'won') { ctx.audio.play(SONGS.sieg); await line(o.kind === 'trainer' ? `Du hast gegen ${o.name} gewonnen!` : 'Geschafft!', 0.9); }
    if (over === 'caught') {
      const m = b.mon('foe'); ctx.audio.play(SONGS.sieg); m.status = undefined; m.heart = 25; m.from = this.world.map.name; const first = !d.caught.includes(m.id), room = st.join(m); await line(`${nameOf(m)} trägt deine Schleife!`, 0.9); await spoils();
      await ui.portrait(m, first ? 'Neu im Mumpelbuch!' : `${nameOf(m)} freut sich!`, first ? SPECIES[m.id].text : room ? 'Es kommt gleich mit.' : 'Es wohnt jetzt auf der Mumpelwiese.'); if (first && !room) ui.toast('Wohnt jetzt auf der Mumpelwiese');
    }
    if (over === 'lost') { ctx.audio.play(null); await line('Ihr seid alle erschöpft …', 1.4); }
    d.team.forEach((m) => { m.status = undefined; if (alive(m) && over === 'won') m.heart = Math.min(100, m.heart + 1); });
    if (over === 'won') { const f = d.team.find((m) => alive(m) && SPECIES[m.id].trait === 'sammler'); if (f && st.rng.chance(0.3)) { const id = st.rng.pick(['beere', 'keks', 'schleife', 'tee'] as const); st.add(id, 1); await line(`${nameOf(f)} hat etwas gefunden: ${item(id).name}!`, 1); } }
    await scene.tween(0.3, (k) => { scene.fade = k; }); ui.endFight(); scene.close();
    if (over !== 'lost') for (const m of learnt) if (canEvolve(m) && d.team.includes(m)) await this.evolve(m);
    this.world.refresh(); await this.fade(false); if (over !== 'lost') this.song(); this.save(); return over;
  }

  /** A creature changes its shape in front of everybody. */
  async evolve(m: Mon) {
    const { scene, ui, ctx } = this, was = nameOf(m), from = m.id, to = canEvolve(m); if (!to) return;
    ctx.audio.play(null); this.view.fade = 1; scene.open(this.world.map, true); scene.speed = 1; scene.fade = 1; ui.stage(); const b = scene.bodies.foe; b.mon = { ...m };
    ui.message(`Nanu? ${was} leuchtet!`); await scene.tween(0.4, (k) => { scene.fade = 1 - k; }); this.cry(from); await scene.wait(0.7); this.sfx('wandel');
    // Faster and faster back and forth, then the new one stays.
    await scene.tween(2.6, (k) => { b.flash = 1.2; const flip = Math.floor(k * k * 22) % 2 === 1 || k > 0.97; b.mon = { ...m, id: flip ? to : from }; b.sx = b.sy = 1 + Math.sin(k * 40) * 0.05 * k; const [x, y] = scene.chest('foe'); if (Math.random() < 0.35 + k * 0.4) scene.burst(x, y, 'fx-funkeln', 1, 70 + k * 60, { g: 0 }); });
    const moves = evolve(m); b.sx = b.sy = 1; b.mon = m; this.st.own(m.id); this.sfx('gewandelt'); ctx.haptic('cheer'); scene.rumble(4); const [x, y] = scene.chest('foe'); scene.burst(x, y, 'fx-stern', 16, 130); scene.burst(x, y, 'fx-funkeln', 16, 90); scene.shine('foe', [1, 0.95, 0.7], 160, 0.6); await scene.wait(0.3); this.cry(m.id); b.act = 0.5; ctx.audio.play(SONGS.sieg);
    await ui.tapOn(`${was} ist jetzt ein ${SPECIES[to].name}!`);
    for (const id of moves) if (m.moves.includes(id)) await ui.tapOn(`${nameOf(m)} lernt ${MOVES[id].name}!`); else { const old = await ui.learn(m, id); if (old) m.moves[m.moves.indexOf(old)] = id; }
    await scene.tween(0.3, (k) => { scene.fade = k; }); ui.endFight(); scene.close(); this.save();
  }
  /** The same, started from the menu. */
  async evolveNow(m: Mon) { await this.evolve(m); this.view.fade = 0; this.song(); }
  healAll() { this.st.d.team.forEach(heal); }
}
const petLine = (m: Mon, i: number) => { const n = nameOf(m); return m.heart > 80 ? [`${n} strahlt über das ganze Gesicht!`, `${n} würde dir überallhin folgen.`, `${n} macht einen Freudenhüpfer.`][i] : m.heart > 40 ? [`${n} schmiegt sich an.`, `${n} schließt genüsslich die Augen.`, `${n} mag dich sehr.`][i] : [`${n} schnuppert an deiner Hand.`, `${n} freut sich ein bisschen.`, `${n} schaut dich neugierig an.`][i]; };
