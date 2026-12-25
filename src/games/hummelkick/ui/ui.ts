import './ui.css';
import iconsUrl from '../art/icons.png?url';
import kopfUrl from '../art/koepfe.png?url';
import hildeUrl from '../art/hilde-gross.png?url';
import { FARBEN, MAX_PLUS, SCHWEIFE, heute, type Fortschritt, type Lohn, type Partie, type Schweif } from '../progress';
import { BONUS, FIGUREN, FIGUR_IDS, PLAETZE, PLATZ_IDS, SPIELE, STATS, STAT_IDS, STERNE_FUER, SUPERS, spiel, type FigurId, type PlatzId, type Spiel } from '../sim/data';
import { FREISTOESSE, type Freistoss } from '../sim/freistoss';
import type { World } from '../sim/world';
import { koepfe } from '../view/faerben';
import type { Ton } from '../sound';
import { ICONS, type Icon } from './icons';

type Kid = Node | string | null | false | undefined;
export function el<K extends keyof HTMLElementTagNameMap>(tag: K, cls = '', ...kids: Kid[]): HTMLElementTagNameMap[K] { const e = document.createElement(tag); if (cls) e.className = cls; e.append(...kids.filter((k): k is Node | string => !!k || k === '')); return e; }
const icon = (n: Icon, z = 1) => { const i = el('i', 'hk-icon'); i.style.setProperty('--i', String(ICONS.indexOf(n))); i.style.setProperty('--z', String(z)); return i; };
const zahl = (n: number) => Math.round(n).toLocaleString('de-DE');
const uhr = (s: number) => `${Math.floor(Math.ceil(s) / 60)}:${String(Math.ceil(s) % 60).padStart(2, '0')}`;
export type Wer = FigurId | 'hilde';

export interface Duell { platz: PlatzId; unten: FigurId[]; oben: FigurId[] }
export interface Aktionen {
  zwei(d: Duell): void;
  ton(t: Ton): void; tick(): void; spiele(s: Spiel): void; weiter(): void; tag(): void; endlos(): void; frei(i: number): void; hinten(p: PlatzId): void; farben(): void; trainiert(): void;
}

export class Ui {
  private screen: HTMLElement | null = null; private hudEl: HTMLElement | null = null; private bits: Record<string, HTMLElement> = {}; private alt: Record<string, string> = {}; private timer: number[] = []; private toastEl = el('p', 'hk-toast'); private toastT = 0; private tippEl = el('div', 'hk-tipp'); private rufT = 0; private rufEl: HTMLElement | null = null;
  /** Strips of faces by team colours. */
  private streifen = new Map<string, string>();

  constructor(private root: HTMLElement, private p: Fortschritt, private a: Aktionen) {
    root.style.setProperty('--icons', `url(${iconsUrl})`); root.style.setProperty('--icon-n', String(ICONS.length)); root.style.setProperty('--hilde', `url(${hildeUrl})`);
    this.toastEl.setAttribute('role', 'status'); this.tippEl.hidden = true; root.append(this.toastEl, this.tippEl);
  }
  async faerbe(art: 'heim' | 'gast', farben: [string, string]) {
    const k = farben.join(); if (!this.streifen.has(k)) this.streifen.set(k, await koepfe(kopfUrl, farben)); this.root.style.setProperty(`--kopf-${art}`, `url(${this.streifen.get(k)})`);
  }
  kopf(id: Wer, art: 'heim' | 'gast' = 'heim', cls = '') { const e = el('i', `hk-kopf ${cls}`); e.style.setProperty('--i', String(id === 'hilde' ? 16 : FIGUR_IDS.indexOf(id))); e.style.setProperty('--n', '17'); e.style.setProperty('--img', `var(--kopf-${art})`); return e; }
  private show(e: HTMLElement | null) { this.timer.forEach(clearTimeout); this.timer = []; this.screen?.remove(); this.screen = e; if (e) this.root.append(e); }
  close() { this.show(null); }
  private key(label: string | Kid[], cls: string, run: () => void, ton: Ton | null = 'tap') { const b = el('button', cls, ...(Array.isArray(label) ? label : [label])); b.type = 'button'; b.onclick = () => { if (ton) this.a.ton(ton); this.a.tick(); run(); }; return b; }
  private zurueck(run: () => void, label = 'Zurück') { return this.key(label, 'hk-back', run, 'back'); }
  private topf() { return el('span', 'hk-topf', icon('nektar', 0.9), zahl(this.p.data.nektar)); }
  private seite(titel: string, back: () => void, cls: string, ...kids: Kid[]) { return el('section', `hk-seite ${cls}`, el('header', '', this.zurueck(back), el('h2', '', titel), this.topf()), ...kids); }
  onHome: () => void = () => {};
  private home = () => this.onHome();

  /* ------------------------------------------------------------ title */
  titel(rest: Partie | null) {
    const { p } = this, d = p.data, n = p.naechstes, zurueck = el('a', 'hk-back', 'Alle Spiele'); zurueck.href = '/';
    const kann = d.team.some((id) => STAT_IDS.some((s) => { const c = p.preis(id, s); return c !== null && c <= d.nektar; })), tab = (i: Icon, name: string, run: () => void, neu?: string | false) => this.key([icon(i, 1.25), name, neu ? el('em', '', neu) : null], 'hk-tab', run);
    this.show(el('section', 'hk-titel', el('header', '', zurueck, el('span', 'hk-topf', icon('stern', 0.9), `${p.sterne}/${SPIELE.length * 3}`, icon('nektar', 0.9), zahl(d.nektar))),
      el('div', 'hk-kopfteil', el('div', 'hk-hilde'), el('h1', 'hk-logo', 'Hummel', el('br'), 'kick')),
      el('footer', '', rest && this.key(['Weiterspielen', el('small', '', this.partieName(rest))], 'key hk-main', () => this.a.weiter()),
        this.key(n ? [d.zahlen.spiele ? 'Nächstes Spiel' : 'Anpfiff', el('small', '', d.zahlen.spiele ? `${n.name}, ${PLAETZE[n.platz].name}` : `Gegen ${PLAETZE[n.platz].verein}`)] : ['Saison', el('small', '', 'Alle Pokale geholt')], `key hk-main${rest ? ' quiet' : ''}`, () => (n ? (d.zahlen.spiele ? this.vorschau(n, () => this.home()) : this.a.spiele(n)) : this.saison())),
        el('nav', '', tab('karte', 'Saison', () => this.saison()), tab('team', 'Team', () => this.team(), kann && d.zahlen.spiele > 0 && '!'), tab('freistoss', 'Extras', () => this.extras(), d.tag.datum !== heute() && d.zahlen.spiele > 0 && 'neu'), tab('trikot', 'Trikot', () => this.umkleide())))));
  }
  partieName(q: Partie) { return q.modus === 'saison' ? spiel(q.id).name : q.modus === 'tag' ? `Tagespokal, Runde ${q.runde + 1}` : `Dauerlauf, Spiel ${q.runde + 1}`; }

  /* ------------------------------------------------------------ season */
  saison(platz: PlatzId = this.p.data.platz) {
    const { p } = this, i = PLATZ_IDS.indexOf(platz), pl = PLAETZE[platz], offen = p.platzOffen(platz); p.data.platz = platz; this.a.hinten(platz); void this.faerbe('gast', pl.farben);
    const pfeil = (n: number, s: string, name: string) => { const b = this.key(s, 'hk-pfeil', () => this.saison(PLATZ_IDS[i + n])); b.ariaLabel = name; b.disabled = !PLATZ_IDS[i + n]; return b; };
    const sterne = SPIELE.filter((s) => s.platz === platz).reduce((n, s) => n + p.sterneVon(s.id), 0);
    this.show(this.seite('Saison', this.home, 'hk-saison', el('div', 'hk-luecke'),
      el('div', 'hk-blatt', el('div', 'hk-ort', pfeil(-1, '‹', 'Voriger Platz'), el('div', '', el('h3', '', pl.name), el('p', '', offen ? pl.hinweis : `Erst ${PLAETZE[PLATZ_IDS[i - 1]].verein} schlagen.`)), pfeil(1, '›', 'Nächster Platz')),
        el('div', 'hk-spiele', ...SPIELE.filter((s) => s.platz === platz).map((s) => { const auf = p.offen(s), m = p.data.sterne[s.id] ?? 0, b = this.key([s.pokal ? icon('pokal', 1.1) : el('b', '', String(s.nr)), el('span', 'hk-was', el('strong', '', auf ? s.name : 'Noch zu'), el('small', '', auf ? s.art : s.nr > 1 ? `Nach Spiel ${s.nr - 1}` : 'Nach dem Pokal davor')), auf ? el('span', 'hk-drei', ...[1, 2, 4].map((k) => icon(m & k ? 'stern' : 'sternleer', 0.72))) : icon('schloss', 0.8)], `hk-spiel${m & 1 ? ' fertig' : ''}${s.pokal ? ' pokal' : ''}`, () => this.vorschau(s, () => this.saison(platz))); b.disabled = !auf; return b; })),
        el('p', 'hk-fuss', icon('stern', 0.75), `${sterne} von 12 auf diesem Platz`))));
  }
  vorschau(s: Spiel, back: () => void) {
    const pl = PLAETZE[s.platz], m = this.p.data.sterne[s.id] ?? 0; this.a.hinten(s.platz); void this.faerbe('gast', pl.farben);
    this.show(this.seite(s.pokal ? 'Pokalspiel' : `Spiel ${s.nr}`, back, 'hk-vor', el('div', 'hk-luecke'), el('div', 'hk-blatt', el('h3', '', s.name), el('p', 'hk-regel', `${s.art} auf der Anlage „${pl.name}“`.replace(/ auf der Anlage „(.*)“/, ', $1')), el('p', '', s.text),
      el('div', 'hk-gegen', el('div', '', ...this.p.data.team.slice(0, s.regeln.feld[0] + 1).map((id) => this.kopf(id))), el('b', '', 'gegen'), el('div', '', ...pl.team.slice(0, s.regeln.feld[1] + 1).map((id) => this.kopf(id, 'gast')))), el('p', 'hk-verein', pl.verein),
      el('ul', 'hk-ziele', ...[['Gewinnen', 1], [BONUS[s.bonus[0]], 2], [BONUS[s.bonus[1]], 4]].map(([t, k]) => el('li', m & (k as number) ? 'da' : '', icon(m & (k as number) ? 'stern' : 'sternleer', 0.8), t as string))),
      el('div', 'hk-paar', this.key('Team', 'key quiet', () => this.team(() => this.vorschau(s, back))), this.key('Anpfiff', 'key', () => this.a.spiele(s))))));
  }

  /* ------------------------------------------------------------ album */
  private wieKommt(id: FigurId) { const p = PLATZ_IDS.find((x) => PLAETZE[x].kapitaen === id), n = STERNE_FUER.find(([x]) => x === id); return p ? `Gewinne den Pokal: ${PLAETZE[p].name}` : n ? `Kommt mit ${n[1]} Sternen (du hast ${this.p.sterne})` : ''; }
  team(back: () => void = this.home) {
    const d = this.p.data, rolle = ['Tor', 'Hinten', 'Links', 'Rechts'];
    this.show(this.seite('Team', back, 'hk-voll', el('div', 'hk-aufstellung', ...d.team.map((id, i) => this.key([this.kopf(id), el('b', '', FIGUREN[id].name), el('small', '', rolle[i])], 'hk-karte', () => this.figur(id, () => this.team(back))))),
      el('h3', 'hk-zeile', 'Sammelalbum', el('small', '', `${d.kader.length} von ${FIGUR_IDS.length}`)),
      el('div', 'hk-liste hk-album', ...FIGUR_IDS.map((id, i) => { const da = d.kader.includes(id); return this.key([this.kopf(id), el('b', '', da ? FIGUREN[id].name : `Nr. ${i + 1}`)], `hk-karte${da ? '' : ' leer'}${d.team.includes(id) ? ' drin' : ''}`, () => (da ? this.figur(id, () => this.team(back)) : this.toast(this.wieKommt(id)))); }))));
  }
  figur(id: FigurId, back: () => void) {
    const f = FIGUREN[id], d = this.p.data, neu = () => this.figur(id, back), drin = d.team.indexOf(id);
    const werte = STAT_IDS.map((s) => { const c = this.p.preis(id, s), wert = this.p.werte(id)[s], b = this.key(c === null ? 'Voll' : [icon('nektar', 0.62), String(c)], `hk-plus${c !== null && c <= d.nektar ? ' kann' : ''}`, () => { if (this.p.trainiere(id, s)) { this.a.ton('kauf'); this.a.trainiert(); neu(); } else { this.a.ton('nope'); if (c !== null) this.toast('Dafür fehlt noch Nektar'); } }, null); b.disabled = c === null; b.ariaLabel = `${STATS[s].name} trainieren`; return el('div', 'hk-wert', icon(s, 0.85), el('span', '', el('b', '', STATS[s].name), el('span', 'hk-balken', ...Array.from({ length: 11 }, (_, i) => el('i', i < f.stats[s] ? 'an' : i < wert ? 'extra' : i < f.stats[s] + MAX_PLUS ? 'frei' : '')))), b); });
    this.show(this.seite(f.name, back, 'hk-voll', el('div', 'hk-liste', el('div', 'hk-held', el('div', 'hk-karte gross', this.kopf(id), el('b', '', f.name), el('small', '', f.tier)), el('p', '', f.line)),
      el('div', 'hk-gaben', el('div', '', icon(f.super, 1.1), el('span', '', el('b', '', SUPERS[f.super].name), el('small', '', SUPERS[f.super].text))), el('div', '', icon('herz', 1.1), el('span', '', el('b', '', f.gabe[0]), el('small', '', f.gabe[1])))),
      ...werte, el('p', 'hk-zeile', drin >= 0 ? 'Platz tauschen' : 'Ins Team stellen'), el('div', 'hk-plaetze', ...['Tor', 'Hinten', 'Links', 'Rechts'].map((n, i) => { const b = this.key([this.kopf(d.team[i]), n], drin === i ? 'an' : '', () => { this.p.stelle(i, id); neu(); }); b.disabled = drin === i; return b; })))));
  }

  /* ------------------------------------------------------------ extras and changing room */
  /** Setting up a match for two: one phone in the middle, nothing to unlock. */
  zuZweit(d: Duell = this.wuerfeln(this.p.data.platz)) {
    const offen = PLATZ_IDS.filter((x) => this.p.platzOffen(x)), i = offen.indexOf(d.platz), pl = PLAETZE[d.platz]; this.a.hinten(d.platz);
    const reihe = (ids: FigurId[], art: 'heim' | 'gast', name: string) => el('div', 'hk-mann', el('h3', '', name), el('div', '', ...ids.map((id) => el('span', '', this.kopf(id, art), FIGUREN[id].name)))), pfeil = (n: number, s: string, name: string) => { const b = this.key(s, 'hk-pfeil', () => this.zuZweit({ ...d, platz: offen[i + n] })); b.ariaLabel = name; b.disabled = !offen[i + n]; return b; };
    this.show(this.seite('Zu zweit', () => this.extras(), 'hk-voll', el('div', 'hk-liste hk-duell', el('p', 'hk-regel', 'Legt das Handy zwischen euch. Jeder spielt auf seiner Hälfte des Bildschirms.'),
      reihe(d.oben, 'gast', 'Oben'), el('div', 'hk-ort', pfeil(-1, '‹', 'Voriger Platz'), el('div', '', el('h3', '', pl.name), el('p', '', pl.hinweis)), pfeil(1, '›', 'Nächster Platz')), reihe(d.unten, 'heim', 'Unten'),
      el('div', 'hk-paar', this.key('Neu mischen', 'key quiet', () => this.zuZweit(this.wuerfeln(d.platz))), this.key('Anpfiff', 'key', () => this.a.zwei(d))))));
  }
  private wuerfeln(platz: PlatzId): Duell { const l = [...FIGUR_IDS]; for (let i = l.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [l[i], l[j]] = [l[j], l[i]]; } return { platz: this.p.platzOffen(platz) ? platz : 'wiese', unten: l.slice(0, 4), oben: l.slice(4, 8) }; }
  zweiEnde(w: World, nochmal: () => void, raus: () => void) {
    const unten = w.tore[0] > w.tore[1], zettel = (um: boolean) => el('div', `hk-stand${um ? ' um' : ''}`, el('span', '', um ? 'Du' : 'Du'), el('b', '', um ? `${w.tore[1]} : ${w.tore[0]}` : `${w.tore[0]} : ${w.tore[1]}`), el('span', '', um !== unten ? 'Gewonnen!' : 'Knapp vorbei'));
    this.show(el('div', 'hk-hinter', el('div', 'hk-zettel sieg', zettel(true), el('h2', '', unten ? 'Unten gewinnt!' : 'Oben gewinnt!'), zettel(false), this.key('Revanche', 'key', nochmal), this.key('Andere Teams', 'hk-text', raus, 'back'))));
  }
  extras() {
    const { p } = this, d = p.data, h = heute(), runde = d.tag.datum === h ? d.tag.runde : 0, frei = FREISTOESSE.reduce((n, f) => n + [1, 2, 4].filter((k) => (d.freistoss[f.id] ?? 0) & k).length, 0);
    const reihe = (i: Icon, name: string, text: string, rechts: Kid, run: (() => void) | null) => { const b = this.key([icon(i, 1.5), el('span', 'hk-was', el('strong', '', name), el('small', '', text)), rechts], 'hk-reihe', () => run?.()); b.disabled = !run; return b; };
    this.show(this.seite('Extras', this.home, 'hk-voll', el('div', 'hk-liste',
      reihe('freistoss', 'Freistoßschule', 'Kurven üben: vorbei an Mauern, durch die Blüten, ins Tor.', el('span', 'hk-topf', icon('stern', 0.7), `${frei}/${FREISTOESSE.length * 3}`), () => this.freistoesse()),
      reihe('team', 'Zu zweit', 'Ein Handy, zwei Daumen, ein Ball.', null, () => this.zuZweit()),
      reihe('tag', 'Tagespokal', runde >= 3 ? 'Heute schon gewonnen. Morgen gibt es einen neuen.' : `Jeden Tag drei neue Gegner. ${runde ? `Weiter mit Runde ${runde + 1}.` : 'Drei Siege, ein Pokal.'}`, el('span', 'hk-topf', icon('pokal', 0.7), String(d.tag.pokale)), runde >= 3 ? null : () => this.a.tag()),
      reihe('endlos', 'Dauerlauf', p.endlosOffen ? 'Immer stärkere Gegner, bis du verlierst.' : 'Öffnet nach dem Rübenfinale.', el('span', 'hk-topf', icon('stern', 0.7), String(d.endlos)), p.endlosOffen ? () => this.a.endlos() : null),
      el('div', 'hk-zahlen', el('h3', '', 'Vereinsbuch'), ...([['Spiele', d.zahlen.spiele], ['Siege', d.zahlen.siege], ['Tore', d.zahlen.tore], ['Brummtore', d.zahlen.brumm], ['Pässe', d.zahlen.paesse]] as const).map(([n, v]) => el('p', '', n, el('b', '', zahl(v))))))));
  }
  freistoesse() {
    const d = this.p.data;
    this.show(this.seite('Freistoßschule', () => this.extras(), 'hk-voll', el('p', 'hk-regel', 'Tor, alle Blüten, gleich beim ersten Versuch: So gibt es drei Sterne.'), el('div', 'hk-liste hk-kacheln', ...FREISTOESSE.map((f, i) => { const auf = this.p.freistossOffen(i), m = d.freistoss[f.id] ?? 0, b = this.key([el('b', '', String(i + 1)), el('small', '', auf ? f.name : 'Noch zu'), el('span', 'hk-drei', ...[1, 2, 4].map((k) => icon(m & k ? 'stern' : 'sternleer', 0.55)))], `hk-kachel${m ? ' fertig' : ''}`, () => this.a.frei(i)); b.disabled = !auf; return b; }))));
  }
  umkleide() {
    const d = this.p.data, neu = () => { void this.faerbe('heim', d.trikot as [string, string]); this.p.write(); this.a.farben(); this.umkleide(); };
    const farbe = (n: 0 | 1) => el('div', 'hk-farben', ...FARBEN.map((c) => { const b = this.key('', d.trikot[n] === c ? 'an' : '', () => { if (d.trikot[1 - n] === c) d.trikot[1 - n] = d.trikot[n]; d.trikot[n] = c; neu(); }); b.style.background = c; b.ariaLabel = `Farbe ${c}`; return b; }));
    this.show(this.seite('Trikot', this.home, 'hk-voll', el('div', 'hk-aufstellung', ...d.team.map((id) => el('div', 'hk-karte', this.kopf(id), el('b', '', FIGUREN[id].name)))), el('div', 'hk-liste', el('h3', '', 'Hemd'), farbe(0), el('h3', '', 'Streifen und Hose'), farbe(1), el('h3', '', 'Hildes Schweif'),
      ...(Object.keys(SCHWEIFE) as Schweif[]).map((k) => { const [name, preis] = SCHWEIFE[k], hat = d.schweife.includes(k), an = d.schweif === k; return this.key([el('span', 'hk-was', el('strong', '', name)), an ? icon('haken', 0.9) : hat ? 'Anlegen' : el('span', 'hk-topf', icon('nektar', 0.7), String(preis))], `hk-reihe schmal${an ? ' an' : ''}`, () => { if (!hat) { if (d.nektar < preis) { this.a.ton('nope'); return this.toast('Dafür fehlt noch Nektar'); } d.nektar -= preis; d.schweife.push(k); this.a.ton('kauf'); } d.schweif = k; neu(); }, hat ? 'tap' : null); }))));
  }

  /* ------------------------------------------------------------ during a match */
  hud(w: World | null, gast = '', frei?: Freistoss) {
    this.hudEl?.remove(); this.hudEl = null; this.bits = {}; this.alt = {}; this.tipp(null); this.rufEl?.remove(); this.zeitlupe(false); this.zwei = null; if (!w) return;
    if (w.a.zwei) {
      this.zwei = ([0, 1] as const).map((t) => { const wir = el('b', '', '0'), die = el('b', '', '0'), z = el('span', 'hk-uhr', ''), blume = el('span', 'hk-bluten t0', ...Array.from({ length: w.braucht(t) }, () => icon('blume', 0.6))); return { e: el('div', `hk-halb t${t}`, el('div', 'hk-tafel', el('span', `hk-seite${t}`, 'Du'), wir, z, die), el('div', 'hk-unter', blume)), wir, die, z, blume }; });
      this.hudEl = el('div', 'hk-hud', ...this.zwei.map((z) => z.e)); this.root.prepend(this.hudEl); return;
    }
    const b = this.bits, bl = (t: 0 | 1) => { const e = el('span', `hk-bluten t${t}`, ...Array.from({ length: w.braucht(t) }, () => icon('blume', 0.6))); return e; };
    if (frei) { b.blumen = el('span', 'hk-bluten t0', ...frei.blumen.map(() => icon('blume', 0.75))); this.hudEl = el('div', 'hk-hud', el('div', 'hk-tafel frei', el('b', '', frei.name)), el('div', 'hk-unter', b.blumen)); this.root.prepend(this.hudEl); return; }
    b.a = el('b', '', '0'); b.b = el('b', '', '0'); b.uhr = el('span', 'hk-uhr', ''); b.f0 = bl(0); b.f1 = bl(1);
    this.hudEl = el('div', 'hk-hud', el('div', 'hk-tafel', el('span', 'hk-seite0', 'Wir'), b.a, b.uhr, b.b, el('span', 'hk-seite1', gast)), el('div', 'hk-unter', b.f0, b.f1)); this.root.prepend(this.hudEl);
  }
  private zwei: { e: HTMLElement; wir: HTMLElement; die: HTMLElement; z: HTMLElement; blume: HTMLElement }[] | null = null; private lupe: HTMLElement | null = null;
  /** Black bars while a goal is shown once more. */
  zeitlupe(an: boolean) { this.lupe?.remove(); this.lupe = null; if (an) { this.rufEl?.remove(); this.lupe = el('div', 'hk-lupe', el('b', '', 'Zeitlupe'), el('span', '', 'Tippen zum Überspringen')); this.root.append(this.lupe); } }
  private put(k: string, v: string, f: () => void) { if (this.alt[k] !== v) { this.alt[k] = v; f(); } }
  tick(w: World) {
    const b = this.bits; if (!this.hudEl) return;
    if (this.zwei) { const z = w.golden ? 'Gold' : uhr(w.zeit); this.zwei.forEach((h, i) => { const t = i as 0 | 1; this.put(`z${t}`, `${w.tore} ${z} ${w.bluten[t]}`, () => { const neu = String(w.tore[t]); if (h.wir.textContent !== neu) { h.wir.textContent = neu; this.hupf(h.wir); } h.die.textContent = String(w.tore[1 - t]); h.z.textContent = z; h.z.classList.toggle('knapp', !w.golden && w.zeit <= 10); [...h.blume.children].forEach((c, n) => c.classList.toggle('an', n < w.bluten[t])); h.blume.classList.toggle('voll', w.brummt(t)); }); }); return; }
    if (b.blumen) return this.put('bl', String(w.gepflueckt.size), () => [...b.blumen.children].forEach((c, i) => c.classList.toggle('an', i < w.gepflueckt.size)));
    this.put('a', String(w.tore[0]), () => { b.a.textContent = String(w.tore[0]); this.hupf(b.a); }); this.put('b', String(w.tore[1]), () => { b.b.textContent = String(w.tore[1]); this.hupf(b.b); });
    const z = w.schonung ? 'Übung' : w.golden ? 'Gold' : uhr(w.zeit); this.put('u', z, () => { b.uhr.textContent = z; b.uhr.classList.toggle('knapp', !w.golden && !w.schonung && w.zeit <= 10); });
    for (const t of [0, 1] as const) this.put(`f${t}`, String(w.bluten[t]), () => { const e = b[`f${t}`]; [...e.children].forEach((c, i) => c.classList.toggle('an', i < w.bluten[t])); e.classList.toggle('voll', w.brummt(t)); });
  }
  private hupf(e: HTMLElement) { e.classList.remove('hupf'); void e.offsetWidth; e.classList.add('hupf'); }
  toast(s: string, sek = 2.2) { this.toastEl.textContent = s; this.toastEl.classList.add('on'); clearTimeout(this.toastT); this.toastT = window.setTimeout(() => this.toastEl.classList.remove('on'), sek * 1000); }
  /** A lesson that stays until it is done. */
  tipp(s: { titel: string; text: string; geste: 'ziehen' | 'tippen' | 'wischen' | 'bogen' } | null) { this.tippEl.hidden = !s; if (s) this.tippEl.replaceChildren(el('i', `hk-geste ${s.geste}`, el('b')), el('span', '', el('strong', '', s.titel), s.text)); }
  /** Big banner for goals and special shots. */
  ruf(gross: string, klein: string, wer: Wer | null, art: 'heim' | 'gast', cls = '', sek = 2) { this.rufEl?.remove(); clearTimeout(this.rufT); const band = (um: string) => el('div', `hk-ruf ${cls}${um}`, wer && this.kopf(wer, art), el('div', '', el('b', '', gross), el('small', '', klein))), e = el('div', 'hk-rufe', band(''), this.zwei && band(' um')); this.rufEl = e; this.root.append(e); this.rufT = window.setTimeout(() => { e.classList.add('weg'); this.rufT = window.setTimeout(() => e.remove(), 300); }, sek * 1000); }

  /* ------------------------------------------------------------ after a match */
  ende(w: World, q: Partie, l: Lohn, o: { nochmal: (() => void) | null; weiter: [string, () => void] | null; hilfe?: (() => void) | null; raus: () => void }) {
    const sieg = w.tore[0] > w.tore[1], s = q.modus === 'saison' ? spiel(q.id) : null, topf = el('span', '', '0'), sterne = s ? el('ul', 'hk-ziele', ...[['Gewonnen', 1], [BONUS[s.bonus[0]], 2], [BONUS[s.bonus[1]], 4]].map(([t, k]) => el('li', '', icon('sternleer', 0.95), t as string))) : null;
    const neu = l.frei.map((id) => el('div', 'hk-neu', this.kopf(id), el('span', '', el('b', '', `${FIGUREN[id].name} spielt jetzt bei euch!`), el('small', '', `${SUPERS[FIGUREN[id].super].name} und ${FIGUREN[id].gabe[0]}`))));
    const zahlen = el('div', 'hk-werte', ...([['Schüsse', w.stat.schuesse], ['Pässe', w.stat.paesse], ['Geklaut', w.stat.klau], ['Gehalten', w.stat.gehalten]] as const).map(([n, v]) => el('span', '', el('b', '', String(v)), n)));
    this.show(el('div', 'hk-hinter', el('div', `hk-zettel${sieg ? ' sieg' : ''}`, el('h2', '', sieg ? (s?.pokal ? 'Pokal geholt!' : q.modus === 'tag' && q.runde === 2 ? 'Tagespokal!' : 'Gewonnen!') : 'Verloren'), el('div', 'hk-stand', el('span', '', 'Wir'), el('b', '', `${w.tore[0]} : ${w.tore[1]}`), el('span', '', PLAETZE[q.platz].verein)), sterne,
      l.rekord && el('p', 'hk-rekord', `Neuer Rekord: ${this.p.data.endlos} ${this.p.data.endlos === 1 ? 'Sieg' : 'Siege'} am Stück`), !sieg && el('p', '', 'Kopf hoch! Mit Nektar kannst du dein Team trainieren.'), el('p', 'hk-plusnektar', icon('nektar', 1), topf), zahlen, ...neu,
      o.weiter && this.key(o.weiter[0], 'key', o.weiter[1]), o.hilfe && this.key(['Mit Rückenwind', el('small', '', 'Die anderen lassen es ruhiger angehen')], 'key hk-main', o.hilfe), o.nochmal && this.key('Noch mal', `key${o.weiter || o.hilfe ? ' quiet' : ''}`, o.nochmal), this.key(q.modus === 'saison' ? 'Zur Saison' : 'Zurück', 'hk-text', o.raus, 'back'))));
    [1, 2, 4].forEach((k, i) => { if (s && l.sterne & k) this.timer.push(window.setTimeout(() => { const li = sterne!.children[i] as HTMLElement; li.classList.add('da'); li.firstElementChild!.replaceWith(icon('stern', 0.95)); this.a.ton('stern'); }, 450 + i * 420)); });
    const n = 24; for (let i = 1; i <= n; i++) this.timer.push(window.setTimeout(() => { topf.textContent = `+${Math.round((l.nektar * i) / n)}`; }, 300 + i * 45)); if (l.frei.length) this.timer.push(window.setTimeout(() => this.a.ton('neu'), 1700));
  }
  freiEnde(i: number, maske: number, nektar: number, o: { nochmal(): void; weiter: (() => void) | null; raus(): void }) {
    this.show(el('div', 'hk-hinter', el('div', 'hk-zettel sieg', el('h2', '', maske === 7 ? 'Perfekt!' : 'Drin!'), el('ul', 'hk-ziele', ...([['Tor', 1], ['Alle Blüten', 2], ['Beim ersten Versuch', 4]] as const).map(([t, k]) => el('li', maske & k ? 'da' : '', icon(maske & k ? 'stern' : 'sternleer', 0.95), t))), nektar > 0 && el('p', 'hk-plusnektar', icon('nektar', 1), `+${nektar}`), o.weiter && this.key(`Aufgabe ${i + 2}`, 'key', o.weiter), this.key('Noch mal', `key${o.weiter ? ' quiet' : ''}`, o.nochmal), this.key('Zur Übersicht', 'hk-text', o.raus, 'back'))));
  }

  /* ------------------------------------------------------------ talking */
  rede(zeilen: [Wer, string][], fertig: () => void, eigene: FigurId[]) {
    let i = 0, getippt = 0, iv = 0; const text = el('p'), name = el('b'), bild = el('div', 'hk-sprecher'), box = this.key([bild, el('span', 'hk-worte', name, text), el('i', 'hk-mehr')], 'hk-rede', () => next(), null); box.setAttribute('aria-live', 'polite');
    const weiter = el('div', 'hk-buehne', this.key('Überspringen', 'hk-text hell', () => { clearInterval(iv); this.show(null); fertig(); }, 'back'), box);
    const zeig = () => { const [wer, s] = zeilen[i]; bild.replaceChildren(wer === 'hilde' ? el('i', 'hk-hilde klein') : this.kopf(wer, eigene.includes(wer) ? 'heim' : 'gast')); name.textContent = wer === 'hilde' ? 'Hilde' : FIGUREN[wer].name; getippt = 0; text.textContent = ''; clearInterval(iv); iv = window.setInterval(() => { getippt += 2; text.textContent = s.slice(0, getippt); if (getippt % 6 === 0) this.a.ton('rede'); if (getippt >= s.length) clearInterval(iv); }, 32); };
    const next = () => { const s = zeilen[i][1]; if (getippt < s.length) { getippt = s.length; text.textContent = s; clearInterval(iv); return; } if (++i >= zeilen.length) { this.show(null); fertig(); } else zeig(); };
    this.show(weiter); zeig();
  }
}
