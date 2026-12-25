import './ui.css';
import iconsUrl from '../art/icons.png?url';
import type { GameContext } from '@kit';
import { ITEMS, ITEM_IDS, item, type ItemId } from '../data/items';
import { MOVES, STATUS_INFO, type MoveId } from '../data/moves';
import { SPECIES, SPECIES_IDS, STARTERS, TRAITS, type SpeciesId } from '../data/species';
import { TYPE_INFO } from '../data/types';
import { CLOSE, type Action, type Battle, type Beat, type Who } from '../sim/battle';
import { NATURES, TOP, alive, canEvolve, maxHp, nameOf, stat, xpFor, type Mon } from '../sim/mon';
import { TEAM, clock, goal, type State } from '../state';
import { maps } from '../world/maps';
import { WISHES, granted, type Wish } from '../world/wishes';
import { BUTTONS } from '../world/buttons';
import { Pictures, bar, button, el, icon, moveCard, pips, row, typesOf, xpPart } from './dom';
import { paintChart } from './chart';
import { ICONS, type Icon } from './icons';

export type Tone = 'tap' | 'back' | 'nope' | 'text' | 'buy' | 'open';
export interface Actions {
  sound(n: Tone): void;
  start(name: string, look: string): void;
  resume(): void;
  menu(open: boolean): void;
  act(): void;
  /** Something was eaten, worn or moved outside of a fight. */
  changed(): void;
  evolve(m: Mon): Promise<void>;
  travel(to: string): void;
  /** The guest book of the meadow. */
  guests(back: () => void): void;
}
type Pick = { t: 'mon'; i: number } | { t: 'item'; id: ItemId } | null;
const LOOKS = ['held-a', 'held-b', 'held-c', 'held-d'];

/** Everything made of DOM: title, talk, menus and the buttons of a fight. */
export class Ui {
  private hud = el('div', 'mt-hud'); private layer = el('div', 'mt-layer'); private toasts = el('div', 'mt-toasts');
  private actBtn: HTMLButtonElement; private menuBtn: HTMLButtonElement; private actShown = '';
  private next: (() => void) | null = null;
  private fightEl: HTMLElement | null = null; private plates!: Record<Who, HTMLElement>; private panel!: HTMLElement; private crew: (() => HTMLElement) | null = null;
  readonly pics: Pictures;
  constructor(private ctx: GameContext, readonly st: State, pics: Pictures, private on: Actions) {
    this.pics = pics; ctx.ui.style.setProperty('--icons', `url(${iconsUrl})`); ctx.ui.style.setProperty('--icon-count', String(ICONS.length));
    this.actBtn = button('mt-act', () => on.act()); this.menuBtn = button('mt-menu-btn', () => { on.sound('open'); this.menu(); }, icon('menue', 1.6)); this.menuBtn.setAttribute('aria-label', 'Menü');
    this.hud.append(this.actBtn, this.menuBtn); this.hud.hidden = this.actBtn.hidden = true; ctx.ui.append(this.hud, this.layer, this.toasts);
    ctx.input.on('key', (k) => { if (k === 'Space' || k === 'Enter' || k === 'KeyE') { if (this.next && !(document.activeElement instanceof HTMLButtonElement && this.layer.contains(document.activeElement))) this.next(); } });
  }
  get open() { return this.layer.childElementCount > 0; }
  showHud(on: boolean) { this.hud.hidden = !on; }
  setAct(label: string | null) { if ((label ?? '') === this.actShown) return; this.actShown = label ?? ''; this.actBtn.hidden = !label; if (label) this.actBtn.textContent = label; }
  clear() { this.layer.replaceChildren(); this.next = null; }
  toast(text: string, ic?: Icon) { const t = el('p', 'mt-toast', ic ? icon(ic, 1.2) : null, text); this.toasts.append(t); const old = [...this.toasts.querySelectorAll('.mt-toast')]; old.slice(0, -2).forEach((x) => x.remove()); setTimeout(() => t.classList.add('gone'), 2200); setTimeout(() => t.remove(), 2700); while (this.toasts.childElementCount > 3) this.toasts.firstChild!.remove(); }
  place(name: string) { this.toasts.querySelectorAll('.mt-place').forEach((p) => p.remove()); const t = el('p', 'mt-place', name); this.toasts.append(t); setTimeout(() => t.remove(), 2600); }

  /* ================================================ talk */
  /** One speech after the other; a tap finishes the line, the next one moves on. */
  async say(who: string | null, name: string, lines: string[]) {
    this.showHud(false);
    const text = el('p', 'mt-words'), more = el('i', 'mt-more'), box = el('div', `mt-talk${who ? '' : ' plain'}`, who ? el('div', 'mt-face', this.pics.face(who)) : null, el('div', 'mt-speech', name ? el('strong', 'mt-name', name) : null, text, more)), shade = el('div', 'mt-shade', box);
    this.layer.replaceChildren(shade);
    for (const line of lines) await new Promise<void>((done) => {
      // The whole line is there from the start, so words never jump to the next row while they appear.
      const a = el('span', '', ''), b = el('span', 'mt-ghost', line); text.replaceChildren(a, b); more.hidden = true; let i = 0, at = performance.now(), run = 0;
      const show = () => { a.textContent = line.slice(0, i); b.textContent = line.slice(i); };
      const tick = (now: number) => { const n = Math.floor((now - at) / 19); if (n > 0) { at = now; const was = Math.floor(i / 3); i = Math.min(line.length, i + n); show(); if (Math.floor(i / 3) !== was) this.on.sound('text'); } if (i < line.length) run = requestAnimationFrame(tick); else more.hidden = false; };
      run = requestAnimationFrame(tick);
      this.next = () => { if (i < line.length) { cancelAnimationFrame(run); i = line.length; show(); more.hidden = false; } else { this.next = null; this.on.sound('tap'); done(); } };
      shade.onclick = () => this.next?.();
    });
    this.clear();
  }
  ask(question: string, options: string[], cls = '') {
    return new Promise<number>((done) => { this.showHud(false); this.layer.replaceChildren(el('div', `mt-shade ${cls}`, el('div', 'mt-ask', el('p', '', question), ...options.map((o, i) => button(`key${i ? ' quiet' : ''}`, () => { this.on.sound(i ? 'back' : 'tap'); this.clear(); done(i); }, o))))); });
  }
  /** A find, held up for everyone to see. */
  async gift(ic: Icon, title: string, text: string) { await new Promise<void>((done) => { this.showHud(false); const s = el('div', 'mt-shade mid', el('div', 'mt-gift', el('div', 'mt-rays'), icon(ic, 5), el('strong', '', title), el('p', '', text), el('i', 'mt-more'))); this.layer.replaceChildren(s); const t0 = performance.now(); this.next = () => { if (performance.now() - t0 < 350) return; this.next = null; this.on.sound('tap'); done(); }; s.onclick = () => this.next?.(); }); this.clear(); }
  async portrait(m: Mon, title: string, text: string) { await new Promise<void>((done) => { this.showHud(false); const s = el('div', 'mt-shade mid', el('div', 'mt-gift', el('div', 'mt-rays'), el('div', 'mt-big', this.pics.mon(m, 170)), el('strong', '', title), typesOf(m), el('p', '', text), el('i', 'mt-more'))); this.layer.replaceChildren(s); const t0 = performance.now(); this.next = () => { if (performance.now() - t0 < 400) return; this.next = null; this.on.sound('tap'); done(); }; s.onclick = () => this.next?.(); }); this.clear(); }

  /* ================================================ title */
  title() {
    const { d } = this.st, logo = el('h1', 'mt-logo', ...[...'Mumpeltal'].map((c, i) => { const s = el('span', '', c); s.style.setProperty('--n', String(i)); return s; }));
    const back = el('a', 'mt-back', 'Setzkasten'); back.href = '/';
    this.showHud(false); this.layer.replaceChildren(el('div', 'mt-title', back, logo, el('p', 'mt-sub', 'Fünfzig kleine Freunde und ein verlorenes Lied'), el('div', 'mt-grow'),
      d.started ? el('div', 'mt-card', el('div', 'mt-party', ...d.team.map((m) => this.pics.mini(m))), el('p', '', `${d.player} · ${maps()[d.at.map].name}`), el('p', 'mt-dim', `${d.caught.length} von 50 im Mumpelbuch · ${hours(d.time)}`)) : null,
      el('div', 'mt-keys', d.started ? button('key', () => { this.on.sound('tap'); this.clear(); this.on.resume(); }, 'Weiterspielen') : button('key', () => { this.on.sound('tap'); this.create(); }, 'Neues Abenteuer'),
        d.started ? button('mt-link', async () => { this.on.sound('open'); if (await this.ask('Wirklich von vorn beginnen? Dein Team und dein Mumpelbuch gehen dabei verloren.', ['Lieber nicht', 'Neu anfangen'], 'mid') === 1) this.create(); else this.title(); }, 'Neu anfangen') : null)));
  }
  private create() {
    let look = 0; const pic = el('div', 'mt-big'), name = el('input', 'mt-input'); name.maxLength = 10; name.placeholder = 'Dein Name'; name.setAttribute('aria-label', 'Dein Name'); name.autocomplete = 'off'; name.enterKeyHint = 'done';
    const show = () => pic.replaceChildren(this.pics.shot(`p-${LOOKS[look]}`, { zoom: 3 })), turn = (n: number) => { look = (look + n + 4) % 4; this.on.sound('tap'); show(); }; show();
    const go = () => { const n = name.value.trim() || ['Mika', 'Juna', 'Toni', 'Romy'][look]; this.on.sound('buy'); name.blur(); this.clear(); this.on.start(n, LOOKS[look]); };
    name.onkeydown = (e) => { if (e.key === 'Enter') go(); };
    const arrow = (n: number, label: string, c: string) => { const b = button('mt-turn', () => turn(n), c); b.setAttribute('aria-label', label); return b; };
    this.layer.replaceChildren(el('div', 'mt-title', el('h2', '', 'Wer bist du?'), el('div', 'mt-choose', arrow(-1, 'Vorige Figur', '‹'), pic, arrow(1, 'Nächste Figur', '›')), name, el('div', 'mt-grow'), el('div', 'mt-keys', button('key', go, 'Los geht’s'), button('mt-link', () => { this.on.sound('back'); this.title(); }, 'Zurück'))));
  }
  starter() {
    return new Promise<SpeciesId>((done) => {
      let i = 0; this.showHud(false); const box = el('div', 'mt-shade mid'), show = () => {
        const id = STARTERS[i], s = SPECIES[id];
        box.replaceChildren(el('div', 'mt-gift wide', el('h2', '', 'Wer kommt mit?'), el('div', 'mt-tabs', ...STARTERS.map((x, k) => button(k === i ? 'on' : '', () => { i = k; this.on.sound('tap'); show(); }, this.pics.mini({ id: x })))), el('div', 'mt-big', this.pics.mon({ id }, 150)), el('strong', '', s.name), typesOf({ id }), el('p', '', s.text), button('key', () => { this.on.sound('buy'); this.clear(); done(id); }, `${s.name} wählen`)));
      };
      this.layer.replaceChildren(box); show();
    });
  }

  /* ================================================ menus */
  sheet(title: string, back: (() => void) | null, ...kids: (Node | null)[]) {
    this.next = null; const s = el('div', 'mt-sheet', el('header', '', el('h2', '', title), button('mt-x', () => { this.on.sound('back'); if (back) back(); else this.shut(); }, back ? '‹ Zurück' : 'Fertig')), ...kids.filter((k): k is Node => !!k)); this.layer.replaceChildren(s); return s;
  }
  private shut() { this.clear(); this.on.menu(false); }
  menu() {
    this.on.menu(true); this.showHud(false); const { d } = this.st, c = clock(d.time) * 24, tile = (ic: Icon, t: string, sub: string, f: () => void) => button('mt-tile', () => { this.on.sound('tap'); f(); }, icon(ic, 2), el('span', '', el('strong', '', t), el('small', '', sub)));
    this.sheet(d.player, null, el('div', 'mt-goal', icon('fuss', 1.4), el('p', '', goal(d.flags).text)),
      el('div', 'mt-tiles', d.team.length ? tile('team', 'Team', `${d.team.length} dabei, ${d.meadow.length} auf der Wiese`, () => this.team()) : null, tile('beutel', 'Beutel', `${d.knoepfe} Knöpfe`, () => this.bag()), d.flags.buch ? tile('buch', 'Mumpelbuch', `${d.caught.length} von 50`, () => this.book()) : null, tile('karte', 'Karte', maps()[d.at.map].name, () => this.chart()), d.flags.rivale1 ? tile('wunsch', 'Wünsche', `${WISHES.filter((w) => granted(d.flags, w.id)).length} von ${WISHES.length} erfüllt`, () => this.wishes()) : null, d.flags.heim ? tile('haus', 'Gästebuch', `${Object.keys(d.besuch.book).length} Gäste auf der Wiese`, () => this.on.guests(() => this.menu())) : null),
      el('div', 'mt-notes', ...['Blüte', 'Welle', 'Glut', 'Nacht'].map((n, i) => el('span', d.flags[`note${i + 1}`] ? 'on' : '', icon('ton', 1.6), n))),
      el('p', 'mt-dim', `${String(Math.floor(c)).padStart(2, '0')}:${String(Math.floor((c % 1) * 6) * 10).padStart(2, '0')} Uhr im Tal · ${hours(d.time)} gespielt`),
      el('div', 'mt-switches', this.toggle('Takt-Hilfe', 'Treffer landen von allein im Takt', d.help, (v) => { d.help = v; this.on.changed(); }), this.toggle('Schnelle Kämpfe', 'Weniger Pausen zwischen den Zügen', d.quick, (v) => { d.quick = v; this.on.changed(); })));
  }
  private toggle(name: string, text: string, on: boolean, f: (v: boolean) => void) { const b = button('mt-toggle', () => { on = !on; b.setAttribute('aria-pressed', String(on)); this.on.sound('tap'); f(on); }, el('span', '', el('strong', '', name), el('small', '', text)), el('i')); b.setAttribute('aria-pressed', String(on)); return b; }

  /** The diary: who wishes for what, and how many of the giant's buttons are found. */
  wishes(back: () => void = () => this.menu()) {
    const { d, pockets } = this.st, known = WISHES.filter((w) => d.flags[`w:${w.id}`]), open = known.filter((w) => !granted(d.flags, w.id)).sort((a, b) => Number(b.ready(pockets)) - Number(a.ready(pockets))), done = known.filter((w) => granted(d.flags, w.id)), n = Object.keys(d.flags).filter((k) => k.startsWith('gk:')).length;
    const card = (w: Wish, ok: boolean) => el('div', `mt-wish${ok ? ' done' : w.ready(pockets) ? ' ready' : ''}`, icon(ok ? 'haken' : 'wunsch', 1.5), el('span', 'mt-text', el('strong', '', w.title), el('small', 'mt-dim', `${w.name}, ${w.place}`), el('p', '', ok ? w.thanks : w.ready(pockets) ? `Geschafft! ${w.name} wartet auf dich in ${w.place}.` : w.text(d.flags))));
    this.sheet('Wünsche', back, el('div', 'mt-list', el('div', 'mt-wish gold', icon('goldknopf', 1.5), el('span', 'mt-text', el('strong', '', 'Die Knöpfe des Riesen'), el('p', '', n ? `${n} von ${BUTTONS} gefunden. Perle in Knöpfingen tauscht sie gegen Schönes.` : 'Dein Mumpel riecht verborgene Goldknöpfe. Lauf ihm nach, wenn es loswill.'), bar(n / BUTTONS, 'xp'))),
      ...open.map((w) => card(w, false)), open.length ? null : el('p', 'mt-empty', known.length < WISHES.length ? 'Gerade wünscht sich niemand etwas. Achte auf Herzblasen über den Köpfen!' : 'Alle Wünsche im Tal sind erfüllt.'), done.length ? el('h3', '', `Erfüllt (${done.length})`) : null, ...done.map((w) => card(w, true))));
  }
  /** The team, and behind it everyone on the meadow. */
  team(back: () => void = () => this.menu()) {
    const { d } = this.st, list = el('div', 'mt-list');
    d.team.forEach((m, i) => list.append(button('mt-row', () => { this.on.sound('tap'); this.mon(m, () => this.team(back)); }, ...row(this.pics, m), i === 0 ? el('span', 'mt-badge', 'vorn') : null)));
    if (d.wolle) { const w = d.wolle, k = 1 - w.left / w.all; list.append(el('div', 'mt-row flat', icon('knaeuel', 2), el('span', 'mt-text', el('strong', '', w.gold ? 'Goldenes Knäuel' : 'Wollknäuel'), el('small', '', k > 0.94 ? 'Es zappelt! Gleich ist es so weit.' : k > 0.5 ? 'Es kichert im Schlaf. Lauf weiter!' : `Aus ${w.von}. Lauf, bis es abgerollt ist.`), bar(k, 'xp')))); }
    if (d.meadow.length) { list.append(el('h3', '', `Auf der Mumpelwiese (${d.meadow.length})`), el('div', 'mt-grid', ...[...d.meadow].sort((a, b) => SPECIES[a.id].nr - SPECIES[b.id].nr || b.lvl - a.lvl).map((m) => button('mt-cell', () => { this.on.sound('tap'); this.mon(m, () => this.team(back)); }, this.pics.mini(m), el('small', '', nameOf(m)), el('small', 'mt-dim', `St. ${m.lvl}`))))); }
    this.sheet('Team', back, list);
  }
  mon(m: Mon, back: () => void) {
    const { d } = this.st, inTeam = d.team.includes(m), s = SPECIES[m.id], again = () => this.mon(m, back), n = NATURES[m.nature], stars = (k: number) => el('span', 'mt-stars', '★'.repeat(k), el('i', '', '★'.repeat(3 - k)));
    const val = (ic: Icon, name: string, v: number, g: number) => el('div', 'mt-val', icon(ic, 1.1), el('span', '', name), el('strong', '', String(v)), stars(m.gifts[g]));
    const evo = canEvolve(m), act = el('div', 'mt-keys row');
    if (evo) act.append(button('key', async () => { this.clear(); await this.on.evolve(m); this.on.menu(true); again(); }, 'Entwickeln'));
    if (inTeam && d.team.indexOf(m) > 0) act.append(button('key quiet', () => { d.team.splice(d.team.indexOf(m), 1); d.team.unshift(m); this.on.sound('tap'); this.on.changed(); again(); }, 'Nach vorn'));
    if (inTeam && d.team.filter((x) => x !== m && alive(x)).length) act.append(button('key quiet', () => { d.team.splice(d.team.indexOf(m), 1); d.meadow.push(m); this.on.sound('tap'); this.on.changed(); back(); }, 'Auf die Wiese'));
    if (!inTeam) act.append(button('key', () => { if (d.team.length < TEAM) { d.meadow.splice(d.meadow.indexOf(m), 1); d.team.push(m); this.on.sound('buy'); this.on.changed(); back(); } else this.swap(m, again, back); }, 'Ins Team holen'));
    act.append(button('key quiet', () => this.rename(m, again), 'Umbenennen'));
    this.sheet(nameOf(m), back, el('div', 'mt-list', el('div', 'mt-hero', el('div', 'mt-big', this.pics.mon(m, 150)), el('div', '', typesOf(m), el('p', '', `Stufe ${m.lvl}${m.gold ? ' · golden' : ''}`), m.lvl < TOP ? el('small', 'mt-dim', `noch ${xpFor(m.lvl + 1) - m.xp} bis Stufe ${m.lvl + 1}`) : null, bar(m.lvl < TOP ? xpPart(m) : 1, 'xp'), el('small', '', 'Zuneigung'), bar(m.heart / 100, 'heart'), m.heart >= CLOSE ? el('small', 'mt-dim', 'Hält im Kampf manchmal für dich durch.') : null)),
      el('div', 'mt-vals', val('herz', 'Kraftpunkte', maxHp(m), 0), val('kraft', 'Kraft', stat(m, 'kraft'), 1), val('schutz', 'Schutz', stat(m, 'schutz'), 2), val('tempo', 'Tempo', stat(m, 'tempo'), 3)),
      el('div', 'mt-info', el('p', '', el('strong', '', TRAITS[s.trait][0]), `: ${TRAITS[s.trait][1]}`), el('p', '', el('strong', '', `Eher ${n.name}`), n.up ? `: mehr ${STAT[n.up]}, weniger ${STAT[n.down!]}` : '', m.from ? `. Getroffen: ${m.from}.` : '.')),
      button('mt-row', () => { this.on.sound('tap'); this.wear(m, again); }, icon(m.charm ? item(m.charm).icon : 'beutel', 1.8), el('span', 'mt-text', el('strong', '', m.charm ? item(m.charm).name : 'Trägt nichts'), el('small', '', m.charm ? item(m.charm).text : 'Tippe, um etwas mitzugeben.'))),
      act, el('h3', '', 'Attacken'), ...m.moves.map((x) => moveCard(x)), ...s.learn.filter(([l]) => l > m.lvl).slice(0, 1).map(([l, x]) => el('p', 'mt-dim', `Lernt als Nächstes ${MOVES[x].name} auf Stufe ${l}.`)),
      ...(this.spare(m).length ? [button('mt-link', () => { this.on.sound('tap'); this.relearn(m, again); }, 'Attacken tauschen')] : [])));
  }
  private spare(m: Mon) { return [...new Set(SPECIES[m.id].learn.filter(([l, x]) => l <= m.lvl && !m.moves.includes(x)).map(([, x]) => x))]; }
  private relearn(m: Mon, back: () => void) { this.sheet('Welche Attacke?', back, el('div', 'mt-list', ...this.spare(m).map((x) => moveCard(x, 'mt-move', async () => { this.on.sound('tap'); const old = await this.learn(m, x); if (old) m.moves[m.moves.indexOf(old)] = x; this.on.changed(); back(); })))); }
  private swap(m: Mon, no: () => void, yes: () => void) { const { d } = this.st; this.sheet('Wer macht Platz?', no, el('div', 'mt-list', ...d.team.map((o, i) => button('mt-row', () => { d.meadow.splice(d.meadow.indexOf(m), 1, o); d.team[i] = m; this.on.sound('buy'); this.on.changed(); yes(); }, ...row(this.pics, o))))); }
  private rename(m: Mon, back: () => void) {
    const f = el('input', 'mt-input'); f.maxLength = 12; f.value = m.nick ?? ''; f.placeholder = SPECIES[m.id].name; f.setAttribute('aria-label', 'Name'); f.autocomplete = 'off'; const ok = () => { m.nick = f.value.trim() || undefined; f.blur(); this.on.sound('buy'); this.on.changed(); back(); }; f.onkeydown = (e) => { if (e.key === 'Enter') ok(); };
    this.sheet('Wie soll es heißen?', back, el('div', 'mt-list', el('div', 'mt-big', this.pics.mon(m, 130)), f, button('key', ok, 'So heißt es'))); f.focus();
  }
  private wear(m: Mon, back: () => void) {
    const { d } = this.st, put = (id?: ItemId) => { if (m.charm) this.st.add(m.charm, 1); m.charm = id; if (id) this.st.add(id, -1); m.hp = Math.min(m.hp, maxHp(m)); this.on.sound('buy'); this.on.changed(); back(); }, has = ITEM_IDS.filter((i) => ITEMS[i].kind === 'charme' && d.bag[i]);
    this.sheet('Zum Tragen', back, el('div', 'mt-list', ...has.map((id) => button('mt-row', () => put(id), icon(ITEMS[id].icon, 1.8), el('span', 'mt-text', el('strong', '', ITEMS[id].name), el('small', '', ITEMS[id].text)), el('span', 'mt-badge', `${d.bag[id]}×`))), has.length ? null : el('p', 'mt-empty', 'Noch nichts zum Tragen dabei. Läden und Truhen haben so etwas.'), m.charm ? button('key quiet', () => put(), 'Ablegen') : null));
  }
  bag(back: () => void = () => this.menu()) {
    const { d } = this.st, list = el('div', 'mt-list'), names = { heilung: 'Leckereien', schleife: 'Schleifen', freund: 'Für neue Freunde', charme: 'Zum Tragen', wichtig: 'Wichtiges' };
    for (const [kind, title] of Object.entries(names)) { const has = ITEM_IDS.filter((i) => ITEMS[i].kind === kind && d.bag[i]); if (has.length) list.append(el('h3', '', title), ...has.map((id) => { const use = item(id).heal || item(id).revive || item(id).cure || item(id).level, kids = [icon(item(id).icon, 1.8), el('span', 'mt-text', el('strong', '', item(id).name), el('small', '', item(id).text)), kind === 'wichtig' ? null : el('span', 'mt-badge', `${d.bag[id]}×`)]; return use && d.team.length ? button('mt-row', () => { this.on.sound('tap'); this.feed(id, () => this.bag(back)); }, ...kids) : el('div', 'mt-row flat', ...kids); })); }
    if (!list.childElementCount) list.append(el('p', 'mt-empty', 'Leer bis auf ein paar Krümel.'));
    this.sheet('Beutel', back, el('p', 'mt-money', icon('knopf', 1.3), `${d.knoepfe} Knöpfe`), list);
  }
  /** Gives a snack to one of the team, outside of a fight. */
  private feed(id: ItemId, back: () => void) {
    const { d } = this.st, it = item(id);
    this.sheet(`${it.name} für wen?`, back, el('div', 'mt-list', ...d.team.map((m) => button('mt-row', () => {
      const ok = it.revive ? !alive(m) : it.level ? m.lvl < TOP : (it.heal && alive(m) && m.hp < maxHp(m)) || (it.cure && m.status);
      if (!ok) { this.on.sound('nope'); this.toast(it.revive ? 'Ist putzmunter.' : 'Braucht das gerade nicht.'); return; }
      this.st.add(id, -1); if (it.revive) m.hp = Math.ceil(maxHp(m) * it.revive); if (it.heal && alive(m)) m.hp = Math.min(maxHp(m), m.hp + it.heal); if (it.cure) m.status = undefined; m.heart = Math.min(100, m.heart + 2);
      if (it.level) { const was = maxHp(m); m.lvl++; m.xp = xpFor(m.lvl); if (alive(m)) m.hp += maxHp(m) - was; for (const [l, x] of SPECIES[m.id].learn) if (l === m.lvl && !m.moves.includes(x) && m.moves.length < 4) m.moves.push(x); this.toast(`${nameOf(m)} ist jetzt Stufe ${m.lvl}!`, 'stern'); }
      this.on.sound('buy'); this.on.changed(); if (this.st.count(id)) this.feed(id, back); else back();
    }, ...row(this.pics, m)))));
  }
  book(back: () => void = () => this.menu()) {
    const { d } = this.st, grid = el('div', 'mt-grid book');
    for (const id of SPECIES_IDS) { const s = SPECIES[id], seen = d.seen.includes(id), own = d.caught.includes(id); grid.append(button(`mt-cell${own ? ' own' : ''}`, () => { if (!seen) { this.on.sound('nope'); return; } this.on.sound('tap'); this.entry(id, () => this.book(back)); }, this.pics.mini({ id }, !seen), el('small', '', seen ? s.name : '???'), el('small', 'mt-dim', `Nr. ${s.nr}`))); }
    this.sheet('Mumpelbuch', back, el('p', 'mt-money', icon('haken', 1.2), `${d.caught.length} Freunde`, icon('buch', 1.2), `${d.seen.length} gesehen`), el('div', 'mt-list', grid));
  }
  private entry(id: SpeciesId, back: () => void) {
    const s = SPECIES[id], own = this.st.d.caught.includes(id), where = Object.values(maps()).filter((m) => m.wild.some((w) => w[0] === id && (w[1] > 2 || own))).map((m) => m.name + (m.wild.find((w) => w[0] === id)![4] === 'nacht' ? ' (nachts)' : '')), from = SPECIES_IDS.find((x) => SPECIES[x].evo?.to === id);
    this.sheet(`Nr. ${s.nr}`, back, el('div', 'mt-list', el('div', 'mt-big', this.pics.mon({ id }, 190)), el('h3', 'mt-center', s.name), el('p', 'mt-center mt-dim', own ? `${s.kind} · ${s.size}` : s.kind), el('div', 'mt-center', typesOf({ id })), own ? el('p', 'mt-quote', s.text) : el('p', 'mt-quote', 'Wenn ihr Freunde seid, steht hier mehr.'),
      el('div', 'mt-info', el('p', '', el('strong', '', 'Stark gegen: '), [...new Set(s.types.flatMap((t) => TYPE_INFO[t].beats))].map((t) => TYPE_INFO[t].name).join(', ')), where.length ? el('p', '', el('strong', '', 'Lebt hier: '), where.join(', ')) : from ? el('p', '', el('strong', '', 'Entwickelt sich aus '), this.st.d.seen.includes(from) ? SPECIES[from].name : '???') : null, s.evo && own ? el('p', '', el('strong', '', 'Entwickelt sich '), `auf Stufe ${s.evo.at}`) : null)));
  }
  /** Map of the valley; with `fly` one can travel to every town one has been to. */
  chart(fly = false) {
    const { d } = this.st, here = d.at.map, towns = Object.values(maps()).filter((m) => m.town && (m.id !== 'sternenwiese' || d.flags.walzer)), way = towns.filter((t) => t.id !== 'sternenwiese').map((t) => t.town!.map), land = el('canvas', 'mt-land');
    paintChart(land, this.pics.atlas, [...way, [56, 12]]);
    const box = el('div', 'mt-chart', land);
    for (const t of towns) { const known = !!d.flags[`ort:${t.id}`] || t.id === 'sternenwiese', b = button(`mt-town${t.id === here ? ' here' : ''}`, () => { if (!fly || !known || t.id === here) { this.on.sound('nope'); return; } this.on.sound('tap'); this.clear(); this.on.travel(t.id); }, el('i'), el('span', '', known ? t.name : '???')); b.style.left = `${t.town!.map[0]}%`; b.style.top = `${t.town!.map[1]}%`; b.disabled = fly ? !known || t.id === here : !known; box.append(b); }
    if (!fly) { const { at } = goal(d.flags), pin = el('i', 'mt-pin'); pin.style.left = `${at[0]}%`; pin.style.top = `${at[1]}%`; box.append(pin); }
    this.sheet(fly ? 'Wohin fliegen wir?' : 'Karte', fly ? null : () => this.menu(), box, el('div', 'mt-goal', icon('fuss', 1.4), el('p', '', fly ? 'Der Ballon bringt dich in jeden Ort, den du schon besucht hast.' : goal(d.flags).text)));
  }
  shop(stock: ItemId[]) {
    return new Promise<void>((done) => {
      this.showHud(false); const { d } = this.st, end = () => { this.clear(); done(); }; let pos = 0;
      const show = () => {
        const s = this.sheet('Kramladen', end, el('p', 'mt-money', icon('knopf', 1.3), `${d.knoepfe} Knöpfe`), el('div', 'mt-list', ...stock.map((id) => { const it = item(id), can = d.knoepfe >= it.price, buy = (n: number) => { pos = list.scrollTop; if (!this.st.spend(it.price * n)) { this.on.sound('nope'); return; } this.st.add(id, n); this.on.sound('buy'); this.on.changed(); show(); }; return el('div', `mt-row flat${can ? '' : ' no'}`, icon(it.icon, 1.8), el('span', 'mt-text', el('strong', '', it.name), el('small', '', it.text), el('small', 'mt-dim', `${this.st.count(id)} im Beutel`)), el('span', 'mt-buy', button('key', () => buy(1), icon('knopf', 0.9), String(it.price)), it.kind !== 'charme' && d.knoepfe >= it.price * 5 ? button('mt-link', () => buy(5), `5 für ${it.price * 5}`) : null)); }))), list = s.querySelector<HTMLElement>('.mt-list')!; list.scrollTop = pos;
      };
      show();
    });
  }
  /** Offers a new attack when there are four already. Resolves with the one to forget. */
  learn(m: Mon, id: MoveId) {
    return new Promise<MoveId | null>((done) => { this.showHud(false); const end = (x: MoveId | null) => { this.on.sound(x ? 'buy' : 'back'); this.clear(); done(x); }; this.layer.replaceChildren(el('div', 'mt-sheet', el('header', '', el('h2', '', 'Neue Attacke!')), el('div', 'mt-list', el('p', '', `${nameOf(m)} könnte lernen:`), moveCard(id, 'mt-move new'), el('p', '', 'Welche soll es dafür vergessen?'), ...m.moves.map((x) => moveCard(x, 'mt-move', () => end(x))), button('key quiet', () => end(null), 'Alles behalten')))); });
  }

  /* ================================================ fight */
  fight(b: Battle) {
    this.showHud(false); this.plates = { me: el('div', 'mt-plate me'), foe: el('div', 'mt-plate foe') }; this.panel = el('div', 'mt-panel');
    // The others stand below the text and follow along.
    this.crew = () => el('div', 'mt-crew', ...b.s.me.team.filter((m) => alive(m) && m !== b.mon('me')).map((m, i) => { const p = el('span', '', this.pics.mini(m)); p.style.setProperty('--n', String(i)); return p; }));
    this.fightEl = el('div', 'mt-fight', this.plates.foe, this.plates.me, this.panel); this.ctx.ui.insertBefore(this.fightEl, this.layer); this.plate(b, 'me', false); this.plate(b, 'foe', false);
  }
  /** Only the line of text, for a transformation. */
  stage() { this.crew = null; this.showHud(false); this.panel = el('div', 'mt-panel'); this.fightEl = el('div', 'mt-fight', this.panel); this.ctx.ui.insertBefore(this.fightEl, this.layer); }
  endFight() { this.fightEl?.remove(); this.fightEl = null; }
  plate(b: Battle, w: Who, show = true) {
    const m = b.mon(w), p = this.plates[w], s = b.s[w], k = m.hp / maxHp(m), key = `${m.uid}`; p.classList.toggle('off', !show);
    if (p.dataset.k !== key) {
      p.dataset.k = key; p.replaceChildren(el('span', 'mt-line', el('strong', '', nameOf(m)), ...SPECIES[m.id].types.map((t) => icon(t, 0.9)), el('span', 'mt-lvl', `${m.lvl}`)), bar(k), el('span', 'mt-line small', el('span', 'mt-hp'), el('span', 'mt-puste')), ...(w === 'me' ? [bar(xpPart(m), 'xp')] : []), el('span', 'mt-marks'));
    }
    const i = p.querySelector<HTMLElement>('.mt-bar i')!; i.style.width = `${k * 100}%`; i.parentElement!.dataset.low = k < 0.22 ? '2' : k < 0.5 ? '1' : '0';
    const x = p.querySelector<HTMLElement>('.mt-bar.xp i'); if (x) x.style.width = `${(m.lvl < TOP ? xpPart(m) : 1) * 100}%`; p.querySelector('.mt-lvl')!.textContent = `${m.lvl}`;
    p.querySelector('.mt-hp')!.textContent = w === 'me' ? `${m.hp} / ${maxHp(m)}` : b.s.kind === 'trainer' ? '' : this.st.d.caught.includes(m.id) ? 'bekannt' : 'neu!';
    if (w === 'foe' && b.s.kind === 'trainer') p.querySelector('.mt-hp')!.replaceChildren(el('span', 'mt-balls', ...s.team.map((t) => el('i', alive(t) ? '' : 'out'))));
    p.querySelector('.mt-puste')!.replaceChildren(...Array.from({ length: 5 }, (_, n) => el('i', n < s.breath ? 'on' : '')));
    p.querySelector('.mt-marks')!.replaceChildren(...(m.status ? [el('span', 'mt-status', icon(m.status, 0.9), STATUS_INFO[m.status].name)] : []), ...(['kraft', 'schutz', 'tempo'] as const).filter((q) => s.stages[q]).map((q) => el('span', s.stages[q] > 0 ? 'mt-mark up' : 'mt-mark', icon(q, 0.8), (s.stages[q] > 0 ? '▲' : '▼').repeat(Math.abs(s.stages[q])))));
  }
  message(text: string) {
    const log = this.panel.querySelector('.mt-msg.log') ?? el('div', 'mt-msg log'); if (!log.isConnected) { this.panel.replaceChildren(log); if (this.crew) this.panel.append(this.crew()); }
    log.append(el('p', '', text)); while (log.childElementCount > 4) log.firstChild!.remove();
  }
  /** The rest of the team jumps for joy or winces. */
  cheer(how: 'jubel' | 'schreck') { const c = this.panel.querySelector('.mt-crew'); if (!c) return; c.classList.remove('jubel', 'schreck'); void (c as HTMLElement).offsetWidth; c.classList.add(how); }
  /** Waits for a tap, for lines one must not miss. */
  tapOn(text: string) { return new Promise<void>((done) => { const p = button('mt-msg tap', () => { this.next = null; this.on.sound('tap'); done(); }, text, el('i', 'mt-more')); this.panel.replaceChildren(p); this.next = () => { this.next = null; this.on.sound('tap'); done(); }; }); }
  flash(text: string, cls = '') { const f = el('p', `mt-flash ${cls}`, text); this.fightEl?.append(f); setTimeout(() => f.remove(), 750); }

  choose(b: Battle, must = false): Promise<Action> {
    return new Promise((done) => {
      const me = b.mon('me'), s = b.s.me, { d } = this.st, wild = b.s.kind === 'wild', end = (a: Action) => { this.on.sound('tap'); this.next = null; this.panel.replaceChildren(); done(a); };
      const main = () => {
        const moves = el('div', 'mt-moves', ...me.moves.map((id) => { const mv = MOVES[id], can = b.affordable('me', id), eff = mv.power ? b.against('me', id) : 1, info = TYPE_INFO[mv.type], x = button(`mt-atk${can ? '' : ' no'}`, () => { if (!can) { this.on.sound('nope'); this.flash('Zu wenig Puste!'); return; } end({ t: 'move', id }); }, el('span', 'mt-line', el('strong', '', mv.name), eff > 1.05 ? el('span', 'mt-eff up', '▲') : eff < 0.95 ? el('span', 'mt-eff', '▼') : null), el('span', 'mt-line small', el('span', '', icon(mv.type, 0.9), mv.power ? ` ${mv.power}` : ' Wirkung'), mv.cost ? pips(mv.cost, true) : el('span', 'mt-plus', '+1'))); x.style.setProperty('--c', info.color); x.style.setProperty('--d', info.dark); x.setAttribute('aria-label', `${mv.name}. ${mv.text}`); hold(x, () => this.flashInfo(mv.text)); return x; }));
        const small = (ic: Icon, t: string, f: () => void, off = false) => { const q = button('mt-do', () => { if (off) { this.on.sound('nope'); return; } this.on.sound('tap'); f(); }, icon(ic, 1.5), t); if (off) q.classList.add('no'); return q; };
        this.panel.replaceChildren(moves, el('div', 'mt-dos', wild ? small('schleife', 'Schleife', () => bag('schleife')) : null, small('beutel', 'Beutel', () => bag('heilung')), small('team', 'Team', () => swap(true), !s.team.some((m, i) => i !== s.at && alive(m))), wild ? small('fuss', 'Weg', () => end({ t: 'flee' })) : null));
      };
      const back = () => button('mt-link', () => { this.on.sound('back'); main(); }, '‹ Zurück');
      const swap = (canBack: boolean) => this.panel.replaceChildren(el('div', 'mt-pick', el('p', '', canBack ? 'Wer springt ein?' : 'Wer kommt als Nächstes?'), ...s.team.map((m, i) => { const off = !alive(m) || i === s.at, x = button(`mt-row${off ? ' no' : ''}`, () => { if (off) { this.on.sound('nope'); return; } end({ t: 'switch', to: i }); }, ...row(this.pics, m)); return x; }), canBack ? back() : null));
      const bag = (kind: 'schleife' | 'heilung') => {
        const ids = ITEM_IDS.filter((i) => d.bag[i] && (kind === 'schleife' ? ITEMS[i].kind === 'schleife' || ITEMS[i].kind === 'freund' : (ITEMS[i].kind === 'heilung' || i === 'beere') && !item(i).level));
        this.panel.replaceChildren(el('div', 'mt-pick', kind === 'schleife' ? el('p', '', 'Leckerei oder Schleife?') : null, ...ids.map((id) => { const it = item(id); return button('mt-row', () => { this.on.sound('tap'); if (kind === 'schleife') end(it.kind === 'schleife' ? { t: 'throw', id } : { t: 'treat', id }); else feed(id); }, icon(it.icon, 1.7), el('span', 'mt-text', el('strong', '', it.name), el('small', '', kind === 'schleife' && it.kind === 'schleife' ? `Hält ${['kaum', 'vielleicht', 'gut möglich', 'ziemlich sicher', 'ganz sicher'][Math.min(4, Math.floor(b.chance(id) * 4.6))]}` : it.text)), el('span', 'mt-badge', `${d.bag[id]}×`)); }), ids.length ? null : el('p', 'mt-empty', kind === 'schleife' ? 'Keine Schleifen mehr. Im Kramladen gibt es neue.' : 'Keine Leckereien mehr.'), back()));
      };
      const feed = (id: ItemId) => this.panel.replaceChildren(el('div', 'mt-pick', el('p', '', `${item(id).name} für wen?`), ...s.team.map((m, i) => { const it = item(id), off = it.revive ? alive(m) : !alive(m) || !((it.heal && m.hp < maxHp(m)) || (it.cure && m.status)); return button(`mt-row${off ? ' no' : ''}`, () => { if (off) { this.on.sound('nope'); return; } end({ t: 'item', id, on: i }); }, ...row(this.pics, m)); }), back()));
      if (must) swap(false); else main();
    });
  }
  private flashInfo(text: string) { this.fightEl?.querySelector('.mt-hint')?.remove(); const h = el('p', 'mt-hint', text); this.fightEl?.append(h); setTimeout(() => h.remove(), 2600); }
  beatText(b: Beat, mine: boolean) { if (b) this.flash(b === 2 ? 'Perfekt!' : mine ? 'Im Takt!' : 'Abgefedert!', b === 2 ? 'top' : ''); }
  /** Waits for the next loss or win screen button. */
  async over(title: string, text: string, key: string) { await this.ask(`${title}\n${text}`, [key], 'mid'); }
  credits(lines: string[]) { return new Promise<void>((done) => { const roll = el('div', 'mt-roll', ...lines.map((l) => (l.startsWith('#') ? el('h2', '', l.slice(1)) : l.startsWith('@') ? el('div', 'mt-cast', ...l.slice(1).split(',').map((id) => this.pics.mini({ id: id as SpeciesId }))) : el('p', '', l)))), s = el('div', 'mt-credits', roll, button('mt-link', () => end(), 'Weiter')), end = () => { if (!s.isConnected) return; this.clear(); done(); }; this.showHud(false); this.layer.replaceChildren(s); roll.onanimationend = end; }); }
}
const STAT = { kraft: 'Kraft', schutz: 'Schutz', tempo: 'Tempo' };
const hours = (s: number) => (s < 3600 ? `${Math.max(1, Math.floor(s / 60))} Min.` : `${Math.floor(s / 3600)} Std. ${Math.floor((s % 3600) / 60)} Min.`);
/** Long press on an attack explains it. */
function hold(b: HTMLElement, f: () => void) { let t = 0; const stop = () => clearTimeout(t); b.addEventListener('pointerdown', () => { t = window.setTimeout(() => { f(); b.addEventListener('click', (e) => { e.stopImmediatePropagation(); }, { capture: true, once: true }); }, 450); }); for (const e of ['pointerup', 'pointercancel', 'pointerleave']) b.addEventListener(e, stop); b.addEventListener('contextmenu', (e) => e.preventDefault()); }
