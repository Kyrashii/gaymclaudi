import type { ItemId } from '../data/items';
import { ITEMS } from '../data/items';
import { FAMILIES, GUESTS } from '../data/gaeste';
import { PIECES, PIECE_IDS, piece, type PieceId } from '../data/moebel';
import { SPECIES } from '../data/species';
import { TYPE_INFO } from '../data/types';
import { KEEPSAKE, TREATS, type Letter, type Treat } from '../sim/gaeste';
import type { Build } from '../world/build';
import { bar, button, el, icon } from './dom';
import type { Icon } from './icons';
import type { Tone, Ui } from './ui';

const TREAT_IDS = Object.keys(TREATS) as Treat[], STAND = 60;
export const giftIcon = (i: ItemId | 'knoepfe'): Icon => (i === 'knoepfe' ? 'knopf' : ITEMS[i].icon);
export const giftText = (g: Letter['gift']) => (g.item === 'knoepfe' ? `${g.n} Knöpfe` : g.n > 1 ? `${g.n} × ${ITEMS[g.item].name}` : ITEMS[g.item].name);
/** Families in the guest book: this opens the catalogue bit by bit. */
export const guests = (book: object) => Object.keys(book).length;
export const offered = (n: number) => PIECE_IDS.filter((id) => piece(id).need === n);

/** Everything on the meadow that is made of DOM: furnishing, catalogue, guest book, blanket and letter box. */
export class HomeUi {
  private barEl = el('div', 'mt-bau'); private openBtn: HTMLButtonElement; private shown = '';
  constructor(private ui: Ui, private build: Build, host: HTMLElement, private on: { sound(n: Tone): void; begin(): void; done(): void; save(): void }) {
    this.openBtn = button('mt-heim', () => on.begin(), icon('haus', 1.4), 'Einrichten'); this.openBtn.hidden = this.barEl.hidden = true; host.prepend(this.openBtn, this.barEl);
  }
  private get d() { return this.ui.st.d; }
  show(on: boolean) { if (this.openBtn.hidden === on) this.openBtn.hidden = !on; }
  /** The bar below while furnishing; called whenever something changed. */
  bar(on = this.build.on) {
    const h = this.build.held, key = on ? (h ? `${h.id}${h.ok}${h.from}` : `-${this.d.moebel.length}:${Object.keys(this.d.lager)}`) : ''; this.barEl.hidden = !on; if (key === this.shown) return; this.shown = key; if (!on) return;
    if (h) this.barEl.replaceChildren(el('p', '', el('strong', '', PIECES[h.id].name), h.ok ? 'Zieh es an seinen Platz.' : 'Hier ist kein Platz.'), el('div', 'mt-keys row', button(`key${h.ok ? '' : ' no'}`, () => { if (!h.ok) { this.on.sound('nope'); return; } this.on.sound('buy'); const again = h.from === null && (this.d.lager[h.id] ?? 0) > 1; this.build.drop(); this.on.save(); if (again && this.d.moebel.length < STAND) this.build.take(h.id); }, 'Hinstellen'), button('key quiet', () => { this.on.sound('back'); this.build.stash(); this.on.save(); }, h.from === null ? 'Später' : 'Einpacken')));
    else this.barEl.replaceChildren(el('p', '', this.d.moebel.length ? 'Zieh ein Möbelstück herum oder hol ein neues.' : 'Such dir etwas Schönes aus!'), el('div', 'mt-keys row', button('key', () => { this.on.sound('open'); this.catalogue(); }, 'Möbel holen'), button('key quiet', () => { this.on.sound('back'); this.on.done(); }, 'Fertig')));
  }
  private likes = (id: PieceId) => (piece(id).likes.length ? el('span', 'mt-lockt', 'Lockt ', ...piece(id).likes.map((t) => { const i = icon(t, 0.9); i.title = TYPE_INFO[t].name; return i; })) : null);

  private pic(id: PieceId, dark = false) { const at = (s: string) => this.ui.pics.shot(s, { zoom: 2, box: 68, dark }); return el('span', 'mt-pic big', ...(id === 'karussell' ? [at('mb-karussell'), at('mb-karussell-dach')] : [at(PIECES[id].sheet)])); }
  catalogue(pos = 0) {
    const { d, ui } = this, n = guests(d.besuch.book), back = () => { ui.clear(); this.shown = '?'; this.bar(); };
    const take = (id: PieceId) => { if (d.moebel.length >= STAND) { this.on.sound('nope'); ui.toast('Die Wiese ist voll. Pack erst etwas ein.'); return; } this.on.sound('tap'); ui.clear(); this.build.take(id); };
    const card = (id: PieceId) => {
      const p = piece(id), own = d.lager[id] ?? 0, can = d.knoepfe >= p.price;
      return el('div', 'mt-row flat', this.pic(id), el('span', 'mt-text', el('strong', '', p.name), el('small', '', p.text), this.likes(id)), el('span', 'mt-buy', own ? button('key', () => take(id), 'Aufstellen') : button(`key${can ? '' : ' no'}`, () => { if (!this.ui.st.spend(p.price)) { this.on.sound('nope'); ui.toast('Dafür fehlen dir noch Knöpfe.', 'knopf'); return; } this.on.sound('buy'); d.lager[id] = own + 1; this.on.save(); take(id); }, icon('knopf', 0.9), String(p.price)), own ? el('small', 'mt-dim', `${own} im Schuppen`) : null));
    };
    const open = PIECE_IDS.filter((id) => piece(id).need <= n || d.lager[id]).sort((a, b) => Number(!!d.lager[b]) - Number(!!d.lager[a])), shut = PIECE_IDS.filter((id) => !open.includes(id));
    const list = el('div', 'mt-list', ...open.map(card), shut.length ? el('h3', '', 'Kommt mit neuen Gästen') : null, ...shut.map((id) => el('div', 'mt-row flat shut', this.pic(id, true), el('span', 'mt-text', el('strong', '', piece(id).name), el('small', '', piece(id).need - n === 1 ? 'Noch ein neuer Gast.' : `Noch ${piece(id).need - n} neue Gäste.`)))));
    ui.sheet('Möbel', back, el('p', 'mt-money', icon('knopf', 1.3), `${d.knoepfe} Knöpfe`, icon('gast', 1.3), `${n} von ${FAMILIES.length} Gästen`), list); list.scrollTop = pos;
  }

  /** Who has been here, how often, and what it left behind. */
  book(back: () => void) {
    const { d, ui } = this, { book, stayed } = d.besuch, n = guests(book), next = PIECE_IDS.map((id) => piece(id).need).find((x) => x > n);
    ui.sheet('Gästebuch', back, el('div', 'mt-list', el('div', 'mt-wish gold', icon('gast', 1.5), el('span', 'mt-text', el('strong', '', `${n} von ${FAMILIES.length} Gästen`), el('p', '', next ? `Noch ${next - n} neue bis: ${offered(next).map((id) => piece(id).name).join(', ')}.` : n < FAMILIES.length ? 'Der Katalog ist komplett. Wer fehlt noch?' : 'Alle waren da! Die beliebteste Wiese im ganzen Tal.'), bar(n / FAMILIES.length, 'xp'))),
      ...FAMILIES.map((id) => { const k = book[id] ?? 0, g = GUESTS[id]!; return el('div', `mt-row flat${k ? '' : ' shut'}`, el('span', 'mt-pic', ui.pics.mini({ id }, !k)), el('span', 'mt-text', el('span', 'mt-line', el('strong', '', k ? SPECIES[id].name : '???'), k ? el('span', 'mt-lvl', `${k}× da`) : null), k >= KEEPSAKE ? el('small', '', el('strong', '', g.gift), `: ${g.about}`) : el('small', '', k ? `Noch ${KEEPSAKE - k}× bis zum Andenken.` : `Mag alles mit ${SPECIES[id].types.map((t) => TYPE_INFO[t].name).join(' und ')}.`), stayed[id] ? el('small', 'mt-dim', 'Wohnt jetzt hier.') : null)); })));
  }

  /** What shall lie on the blanket? */
  treat() {
    return new Promise<Treat | null>((done) => {
      const { d, ui } = this, { food } = d.besuch, end = (t: Treat | null) => { ui.clear(); done(t); };
      ui.sheet('Picknickdecke', () => end(null), food ? el('div', 'mt-goal', icon(ITEMS[food.id].icon, 1.6), el('p', '', `${ITEMS[food.id].name} liegt bereit und reicht noch für ${food.n === 1 ? 'einen Gast' : `${food.n} Gäste`}.`)) : el('div', 'mt-goal', icon('gast', 1.6), el('p', '', 'Wenn es hier etwas zu naschen gibt, kommen wilde Mumpel zu Besuch. Auch, während du nicht da bist.')),
        food ? null : el('div', 'mt-list', ...TREAT_IDS.map((id) => { const n = ui.st.count(id), t = TREATS[id]; return button(`mt-row${n ? '' : ' no'}`, () => { if (!n) { this.on.sound('nope'); return; } this.on.sound('buy'); end(id); }, icon(ITEMS[id].icon, 1.8), el('span', 'mt-text', el('strong', '', ITEMS[id].name), el('small', '', `Reicht für ${t.feeds === 1 ? 'einen Gast' : `${t.feeds} Gäste`}.${t.big > 1.5 ? ' Riecht bis zu den Großen.' : ''}${t.gold > 1 ? ' Goldene lieben es.' : ''}`)), el('span', 'mt-badge', `${n}×`)); }), TREAT_IDS.some((id) => ui.st.count(id)) ? null : el('p', 'mt-empty', 'Du hast nichts zu naschen dabei. Beeren wachsen an Büschen, alles andere gibt es im Kramladen.')));
    });
  }
  /** Everything the guests left while one was away. */
  letters(list: Letter[]) {
    return new Promise<void>((done) => {
      const { ui } = this, end = () => { ui.clear(); done(); };
      ui.sheet('Post', end, el('div', 'mt-list', ...list.map((l) => el('div', 'mt-row flat', el('span', 'mt-pic', ui.pics.mini({ id: l.id, gold: l.gold })), el('span', 'mt-text', el('strong', '', SPECIES[l.id].name + (l.gold ? ' (golden!)' : '')), el('small', '', l.first ? 'War zum ersten Mal hier.' : 'War wieder da.'), l.keepsake ? el('small', '', 'Hat dir ein Andenken ins Gästebuch gelegt.') : null), el('span', 'mt-badge', giftText(l.gift)))), button('key', () => { this.on.sound('buy'); end(); }, 'Alles einstecken')));
    });
  }
}
