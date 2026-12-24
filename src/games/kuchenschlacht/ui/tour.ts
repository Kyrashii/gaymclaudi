import { CAKE_NAMES, type Medal } from '../orden';
import { BOOK, BOOK_ORDER, TOWERS, type BookId, type TowerId } from '../sim/data';
import { ENCOUNTERS } from '../sim/begegnungen';
import { FINDS, FIND_ORDER, type FindId } from '../sim/funde';
import { COOKS, COOK_ORDER, type CookId } from '../sim/koch';
import { WORLDS, mapById } from '../sim/maps';
import { GRADES, GRADE_TEXT, LEGS, ROWS_PER_LEG, STOPS, ahead, crates, guestsOf, restHeal, stopAt, type Card, type Run } from '../sim/tour';
import { PERKS, PERK_ORDER } from '../sim/zutaten';
import { cookPic, el, face, findPic, icon, perkPic, plural, stopPic, taste, tool, type Kid } from './bits';
import type { Ui } from './ui';

export interface Crew { cook: CookId; crate: TowerId[]; grade: number; seed: number }
export interface TourActions {
  begin(c: Crew): void; resume(): void; quit(): void; home(): void; page(): void; pausable(on: boolean): void;
  choose(lane: number): void; go(): void; take(i: number | null): void; buy(i: number): void; bake(): void; practise(): void; answer(i: number): void; leave(): void;
}
/** What the start page needs to know. */
export interface Garage { run: Run | null; top: number; best: number; found: FindId[]; team: CookId[]; cook: CookId; pool: TowerId[]; seed: number }

const TIPS = 'trinkgeld', legName = (r: Run) => WORLDS[r.legs[r.leg].world].name;
function look(c: Card, r: Run) { const l = describe(c, r); return { ...l, text: l.text.replace(/ %/g, '\u00a0%') }; }
function describe(c: Card, r: Run): { pic: HTMLElement; kind: string; name: Kid[]; text: string } {
  if (c.t === 'geraet') { const d = TOWERS[c.id]; return { pic: tool(c.id, 0, 72), kind: 'Neues Gerät', name: [d.name, d.taste && taste(d.taste, true)], text: d.text }; }
  if (c.t === 'zutat') { const n = r.perks[c.id] ?? 0; return { pic: perkPic(c.id, 72), kind: 'Geheimzutat', name: [PERKS[c.id].name, n ? `×${n + 1}` : null], text: PERKS[c.id].text }; }
  if (c.t === 'fund') return { pic: findPic(c.id, 72), kind: 'Mitbringsel', name: [FINDS[c.id].name], text: FINDS[c.id].text };
  if (c.t === 'torte') return { pic: icon('stueck', 48), kind: '', name: [`${c.n} Stücke Torte`], text: 'Frisch vom Blech.' };
  return { pic: bookPic(c.id, r, 72), kind: 'Rezept', name: [c.id === 'kueche' ? 'Küche' : c.id === 'koch' ? COOKS[r.cook].name : TOWERS[c.id].name], text: BOOK[c.id][Math.min(r.recipes[c.id] ?? 0, BOOK[c.id].length - 1)].text };
}
const bookPic = (id: BookId, r: Run, size: number) => (id === 'kueche' ? icon('pfannkuchen', size > 48 ? 72 : 48) : id === 'koch' ? cookPic(r.cook, size) : tool(id, 0, size));

/** Everything written on paper during a cake tour. */
export class TourUi {
  private pick: number | null = null; private busy = false;
  constructor(private ui: Ui, private act: TourActions) {}

  /* ------------------------------------------------ before the start */
  garage(g: Garage) {
    const { ui, act } = this, on = (b: HTMLElement, yes: boolean) => { b.classList.toggle('on', yes); b.setAttribute('aria-pressed', String(yes)); return b; };
    const list = el('div', 'ks-list');
    if (g.run) {
      const r = g.run; let sure = false; const stop = ui.button('Tour abbrechen', 'ks-plain', () => { if (sure) { act.quit(); return; } sure = true; stop.textContent = 'Wirklich abbrechen?'; stop.classList.add('sure'); });
      list.append(el('div', 'ks-menu', stopPic('wagen', 120), el('h3', '', legName(r)), el('small', '', `Etappe ${r.leg + 1} von ${LEGS}, Schärfegrad ${r.grade}`), this.purses(r), el('div', 'ks-tools', ...r.kitchen.map((t) => tool(t, 0, 48))), r.finds.length ? el('div', 'ks-tools', ...r.finds.map((f) => findPic(f, 36))) : null), ui.button('Weiterfahren', 'key', () => act.resume()), stop);
    } else {
      const boxes = crates(g.pool, g.seed); let cook = g.cook, crate = boxes[0], grade = Math.min(g.top, GRADES);
      const crew = el('div', 'ks-crew'), box = el('div', 'ks-crates'), chili = el('div', 'ks-grades'), rules = el('ul', 'ks-rules');
      const paint = () => {
        crew.replaceChildren(...COOK_ORDER.map((id) => { const has = g.team.includes(id); return on(ui.button([has ? cookPic(id, 60) : icon('schloss', 24), el('strong', '', has ? COOKS[id].name : '???')], 'ks-crate', () => { if (has) { cook = id; paint(); } else ui.toast([`Kommt nach der Karte „${mapById(COOKS[id].after).name}“ dazu.`]); }), id === cook); }));
        box.replaceChildren(...boxes.map((c) => on(ui.button([el('strong', '', c.name), el('div', 'ks-tools', ...c.things.map((t) => tool(t, 0, 48)))], 'ks-crate', () => { crate = c; paint(); }), c === crate)));
        chili.replaceChildren(...GRADE_TEXT.map((_, i) => { const free = i <= g.top, b = on(ui.button(free ? i : icon('schloss', 24), free ? '' : 'shut', () => { if (free) { grade = i; paint(); } else ui.toast([`Schaffe zuerst eine Tour auf Schärfegrad ${i - 1}.`]); }, 'tap', `Schärfegrad ${i}${free ? '' : ', noch zu'}`), i === grade); return b; }));
        rules.replaceChildren(...(grade ? GRADE_TEXT.slice(1, grade + 1) : [GRADE_TEXT[0]]).map((t) => el('li', '', t)));
      };
      paint();
      list.append(
        el('div', 'ks-menu', stopPic('wagen', 120), el('small', '', 'Drei Etappen, eine Torte. Die Küche fängt klein an, alles andere findest du unterwegs. Ist die Torte aufgegessen, ist die Reise vorbei.')),
        el('div', 'ks-menu', el('small', '', 'Wer fährt mit?'), crew), el('div', 'ks-menu', el('small', '', 'Was kommt in den Wagen?'), box), el('div', 'ks-menu', el('small', '', 'Schärfegrad'), chili, rules),
        ui.button('Losfahren', 'key', () => act.begin({ cook, crate: crate.things, grade, seed: g.seed })));
    }
    const album = el('div', 'ks-album'), words = el('small', '', g.best ? `Weiteste Fahrt: ${plural(g.best, 'Halt', 'Halte')}` : 'Feinschmecker, Märkte und Bosse haben welche.');
    for (const id of FIND_ORDER) { const has = g.found.includes(id), b = ui.button(findPic(id, 54), has ? '' : 'unknown', () => { album.querySelector('.on')?.classList.remove('on'); b.classList.add('on'); words.textContent = has ? `${FINDS[id].name}: ${FINDS[id].text}` : FINDS[id].boss ? 'Noch nicht gefunden. So etwas haben nur Bosse.' : 'Noch nicht gefunden.'; }, 'tap', has ? FINDS[id].name : 'Unbekanntes Mitbringsel'); album.append(b); }
    list.append(el('div', 'ks-menu', el('h3', '', 'Mitbringsel'), words, album));
    ui.page('Tortentour', el('span', 'ks-purse', icon('koffer', 24), `${g.found.length}/${FIND_ORDER.length}`), list, () => act.home());
  }

  /* ------------------------------------------------ on the road */
  /** Bars around the travel map. */
  road(r: Run, pick: number | null, driving = false) {
    this.pick = pick; this.busy = false; this.act.pausable(true);
    const { ui } = this, stat = (cls: string, i: Parameters<typeof icon>[0], text: string, title: string) => { const e = el('span', `ks-stat ${cls}`, icon(i, 24), el('b', '', text)); e.title = title; return e; };
    const stop = pick === null ? null : r.legs[r.leg].rows[r.row + 1]?.[pick], feast = stop && (stop.kind === 'fest' || stop.kind === 'fein' || stop.kind === 'boss') ? ahead(r, pick!) : null;
    const card = stop ? el('div', 'ks-stopcard', stopPic(stop.kind, 80), el('div', 'ks-words', el('strong', '', stop.kind === 'boss' ? feast!.tour!.stop : STOPS[stop.kind].name), el('small', '', STOPS[stop.kind].text), feast && el('div', 'ks-tools', ...guestsOf(feast).map((g) => face(g, 40)))))
      : el('div', 'ks-stopcard', stopPic('wagen', 80), el('div', 'ks-words', el('strong', '', driving ? 'Gute Fahrt!' : legName(r)), el('small', '', driving ? 'Bitte alle Torten festhalten.' : r.row < 0 && r.leg ? WORLDS[r.legs[r.leg].world].line : 'Wohin als Nächstes? Tippe auf einen Halt.')));
    const legs = el('div', 'ks-legs', el('small', '', `Etappe ${r.leg + 1}/${LEGS}`), ...Array.from({ length: LEGS }, (_, i) => { const e = el('i', i <= r.leg ? 'on' : ''); if (i === r.leg) e.style.setProperty('--k', `${((r.row + 1) / ROWS_PER_LEG) * 100}%`); return e; }));
    const go = ui.button('Hinfahren', `key${pick === null ? ' quiet' : ''}`, () => { if (this.pick !== null) this.act.go(); }); go.disabled = pick === null || driving;
    const s = el('section', `ks-tour${ui.wide ? ' wide' : ''}`, el('div', 'ks-top', stat(r.slices <= r.size * 0.4 ? 'low' : '', 'stueck', `${r.slices}/${r.size}`, 'Stücke auf der Torte'), stat('', TIPS, String(r.tips), 'Trinkgeld')),
      el('div', 'ks-way', legs, card, el('div', 'ks-steer', ui.button(icon('koffer', 48), 'ks-who', () => this.bag(r, () => this.road(r, this.pick)), 'tap', 'Gepäck ansehen'), go)));
    ui.show(s);
  }

  /** What is in the van. */
  private bag(r: Run, close: () => void) {
    this.act.pausable(false); const done = () => { this.act.pausable(true); close(); };
    const line = (pic: HTMLElement, name: Kid, text: string) => el('div', 'ks-bagline', pic, el('div', 'ks-words', el('strong', '', name), el('small', '', text)));
    const books = BOOK_ORDER.filter((id) => r.recipes[id]), perks = PERK_ORDER.filter((id) => r.perks[id]);
    this.ui.page('Gepäck', this.purses(r), el('div', 'ks-list',
      el('div', 'ks-menu', cookPic(r.cook, 60), el('h3', '', 'Küche'), el('div', 'ks-tools', ...r.kitchen.map((t) => { const e = tool(t, 0, 60); e.title = TOWERS[t].name; return e; }))),
      el('div', 'ks-menu left', el('h3', '', 'Mitbringsel'), ...(r.finds.length ? r.finds.map((f) => line(findPic(f, 54), FINDS[f].name, FINDS[f].text)) : [el('small', '', 'Noch keine. Feinschmecker und Bosse haben welche.')])),
      perks.length ? el('div', 'ks-menu left', el('h3', '', 'Geheimzutaten'), ...perks.map((id) => line(perkPic(id, 48), `${PERKS[id].name}${r.perks[id]! > 1 ? ` ×${r.perks[id]}` : ''}`, PERKS[id].text))) : null,
      books.length ? el('div', 'ks-menu left', el('h3', '', 'Rezepte'), ...books.map((id) => line(bookPic(id, r, 48), id === 'kueche' ? 'Küche' : id === 'koch' ? COOKS[r.cook].name : TOWERS[id].name, BOOK[id].slice(0, r.recipes[id]).map((b) => b.text).join('. ')))) : null), done);
  }
  private purses(r: Run) { return el('div', 'ks-purses', el('span', '', icon('stueck', 24), `${r.slices}/${r.size}`), el('span', '', icon(TIPS, 24), r.tips)); }

  /* ------------------------------------------------ at a stop */
  private over(cls: string, ...kids: Kid[]) { this.busy = false; this.act.pausable(false); this.ui.show(el('section', 'ks-over soft', el('div', `ks-prize ${cls}`, ...kids))); }
  /** A card that gives a little jump before it is taken. */
  private card(pic: HTMLElement | null, kind: string, name: Kid[], text: string, run: () => void, i = 0, cls = '') {
    const b = this.ui.button([pic, el('div', 'ks-words', kind && el('em', '', kind), el('strong', '', ...name), el('small', '', text))], `ks-ingredient ${cls}`, () => { if (this.busy) return; this.busy = true; b.classList.add('got'); this.ui.haptic('bump'); setTimeout(run, 240); }, null);
    b.style.setProperty('--d', String(i)); return b;
  }
  /** The panel that belongs to where the tour stands. False if there is none and the road goes on. */
  panel(r: Run, medals: Medal[] = [], news: string[] = []) {
    const p = r.phase, { act, ui } = this;
    switch (p.t) {
      case 'beute': case 'funde': case 'rast': {
        if (p.t === 'rast' && !p.cards) {
          const n = Math.min(restHeal(r), r.size - r.slices), bake = this.card(icon('stueck', 48), '', ['Nachbacken'], n ? `${plural(n, 'Stück kommt', 'Stücke kommen')} zurück auf die Platte.` : 'Die Torte ist noch ganz.', () => act.bake()); bake.disabled = !n;
          this.over('', el('p', 'ks-ribbon', 'Rastplatz'), el('div', 'ks-shine', stopPic('rast', 120)), el('h2', '', 'Erst mal Pause'), this.purses(r), el('div', 'ks-cards', bake, this.card(icon('buch', 48), '', ['Rezept üben'], 'Such dir eins von dreien aus.', () => act.practise(), 1)));
          return true;
        }
        const cards = p.cards!, fund = p.t === 'funde', loot = p.t === 'beute', again = loot && r.finds.includes('gabel') && p.left === 1;
        this.over('pot', el('p', 'ks-ribbon', loot ? (stopAt(r)?.kind === 'boss' ? 'Pappsatt!' : 'Fest geschafft!') : fund ? 'Für unterwegs' : 'Rastplatz'), el('h2', '', loot ? (again ? 'Noch eine, bitte' : 'Was kommt mit?') : fund ? 'Such dir ein Mitbringsel aus' : 'Was wird geübt?'),
          loot && !again ? el('div', 'ks-purses', el('span', '', icon(TIPS, 24), `+${p.tips}`), el('span', '', icon('stueck', 24), `${r.slices}/${r.size}`), p.back ? el('span', '', 'Oma: +1') : null) : null,
          el('div', 'ks-cards', ...cards.map((c, i) => { const l = look(c, r); return this.card(l.pic, l.kind, l.name, l.text, () => act.take(i), i, c.t); })),
          ...medals.map((m) => this.medal(m)),
          p.t === 'rast' ? ui.button('Doch lieber backen', 'ks-plain', () => act.take(null), 'back') : ui.button(loot ? 'Nichts davon, +10 Trinkgeld' : 'Nichts davon', 'ks-plain', () => act.take(null), 'back'));
        return true;
      }
      case 'markt':
        this.over('wares', el('p', 'ks-ribbon', 'Markt'), this.purses(r), el('div', 'ks-wares', ...p.wares.map((w, i) => {
          const l = look(w.card, r), full = w.card.t === 'torte' && r.slices >= r.size, poor = w.price > r.tips || full, b: HTMLElement = w.sold ? icon('haken', 24) : ui.button([icon(TIPS, 24), w.price], `ks-buy${poor ? ' poor' : ''}`, () => { if (poor) { ui.toast([full ? 'Die Torte ist noch ganz.' : 'Dafür reicht das Trinkgeld nicht.']); b.classList.remove('no'); void b.offsetWidth; b.classList.add('no'); } act.buy(i); }, null, `Kaufen für ${w.price} Trinkgeld`);
          l.pic.style.setProperty('--s', w.card.t === 'torte' ? '48px' : '56px');
          return el('div', `ks-ware${w.sold ? ' sold' : ''}`, l.pic, el('div', 'ks-words', el('strong', '', ...l.name), el('small', '', w.card.t === 'rezept' ? `Rezept: ${l.text}` : l.text)), b);
        })), ui.button('Weiterfahren', 'key', () => act.leave()));
        return true;
      case 'frage': {
        const e = ENCOUNTERS[p.id];
        this.over('talk', el('div', 'ks-shine', face(e.who, 120)), el('h2', '', e.title), el('p', '', p.said ?? e.text), this.purses(r),
          p.said !== null ? ui.button('Weiterfahren', 'key', () => act.leave())
            : el('div', 'ks-cards', ...e.choices.map((c, i) => { const b = this.card(null, '', [c.label], c.hint, () => act.answer(i), i); if (c.can && !c.can(r)) b.disabled = true; return b; })));
        return true;
      }
      case 'ende': {
        const fact = (k: string, v: Kid) => el('div', '', el('dt', '', k), el('dd', '', v));
        this.over('', el('p', 'ks-ribbon', p.won ? `Schärfegrad ${r.grade}` : `${legName(r)}, Etappe ${r.leg + 1}`), el('div', 'ks-shine', stopPic('wagen', 160)), el('h2', '', p.won ? 'Tour geschafft!' : 'Kein Krümel mehr da'),
          el('p', '', p.won ? `Mit ${plural(r.slices, 'Stück', 'Stücken')} Torte bis ans Ziel. Das Kuchenmobil hupt vor Stolz.` : 'Das Kuchenmobil fährt leer nach Hause. Zu Hause wird schon die nächste Torte gebacken.'),
          el('dl', 'ks-tally', fact('Halte', r.tally.stops), fact('Feste', r.tally.feasts), fact('Satte Gäste', r.tally.served)),
          r.finds.length ? el('div', 'ks-pot', el('small', '', 'Mitgebracht'), el('div', 'ks-tools', ...r.finds.map((f) => findPic(f, 44)))) : null,
          ...news.map((t) => el('p', 'ks-news', t)), ...medals.map((m) => this.medal(m)),
          el('div', 'ks-keys', ui.button('Neue Tour', 'key', () => act.page()), ui.button('Zur Übersicht', 'ks-plain', () => act.home(), 'back')));
        return true;
      }
    }
    return false;
  }
  private medal(m: Medal) { return el('p', 'ks-news medal', icon('orden', 48), el('span', '', el('strong', '', `Orden: ${m.name}`), el('small', '', m.cake ? `Neue Torte: ${CAKE_NAMES[m.cake]}` : m.text))); }
}
