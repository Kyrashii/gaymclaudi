import { FAELLE } from '../faelle';
import type { Fortschritt } from '../fortschritt';
import { Akte, KEKSE, neuerStand, saetze } from '../sim/akte';
import { IN, RAEUME } from '../sim/raeume';
import { BERUF, NAMEN, type Fall, type Ort, type Person, type Punkt, type Stelle, type Tier, type Wortart } from '../sim/typen';
import type { Klang, Lied } from '../sound';
import { ding, h, kekse, knopf, kopf, pfoten } from '../ui/bits';
import { drehteller } from '../ui/dreh';
import type { Ui } from '../ui/ui';
import { film } from './film';

const FALSCH = [
  `dachs denkt: Hm. Das eine hat mit dem anderen nichts zu tun, fürchte ich.\ndachs: Ich brauche einen Keks.`,
  `daune: Ha! … Oder?\ndachs: Leider nein. Nimm dir Zeit, Daune. Und ich nehme mir einen Keks.`,
  `daune verlegen: Moment, das passt ja gar nicht zusammen.\ndachs: Nicht schlimm. Dafür sind Kekse da.`,
  `dachs: Knapp daneben ist auch ein schöner Ort. Aber nicht der richtige.`,
];
const LEER = `dachs traurig: Die Keksdose ist leer.\ndaune verlegen: Oh nein. Und jetzt?\ndachs froh: Jetzt denken wir ohne Kekse weiter. Das haben schon Größere geschafft.`;
const LIEDER: Partial<Record<Ort, Lied>> = { garten: 'draussen', hafen: 'draussen', baeckerei: 'draussen', theater: 'nacht', unterbuehne: 'nacht', speisewagen: 'nacht', schlafwagen: 'nacht', leuchtturm: 'nacht' };
export interface Umfeld { ui: Ui; f: Fortschritt; lied(l: Lied, eng?: boolean): void; heim(): void; pausierbar(an: boolean): void }

/** One case from the phone call to the souvenir. */
export class Ermittlung {
  readonly akte: Akte; readonly fall: Fall; private frei = false; private zu = false; private bereitGemeldet = false; private gezeigt = new Set<string>();
  constructor(private u: Umfeld, id: string) {
    this.fall = FAELLE.find((x) => x.id === id)!; const alt = u.f.d.stand; this.akte = new Akte(this.fall, alt?.id === id ? alt : neuerStand(this.fall)); u.f.d.stand = this.akte.s; u.f.write();
  }
  private get b() { return this.u.ui.w.buehne; } private klang(k: Klang) { this.u.ui.w.klang(k); }
  private get lied(): Lied { return this.fall.id === 'kranich' && this.akte.s.ort === 'marktplatz' ? 'fest' : (LIEDER[this.akte.s.ort] ?? 'spuren'); }
  schliesse() { this.zu = true; this.frei = false; }
  sichern() { this.u.f.write(); }

  async start() {
    const { akte } = this; this.bereitGemeldet = akte.bereit; await this.betritt(akte.s.ort); if (this.zu) return;
    if (!akte.s.auftakt) {
      this.titelkarte(); await this.sag(this.fall.auftakt); if (this.zu) return; akte.s.auftakt = true; this.sichern();
    }
    this.tisch();
  }
  private titelkarte() { const n = FAELLE.indexOf(this.fall) + 1, e = h('div.dd-titel', null, h('small', null, `Fall ${n}`), h('strong', null, this.fall.titel)); this.u.ui.root.append(e); setTimeout(() => e.remove(), 2900); this.klang('papier'); }

  /** Goes to a place and puts everybody and everything there. */
  private async betritt(ort: Ort) {
    const { akte, b } = this; this.frei = false; akte.s.ort = ort; this.sichern(); this.u.lied(this.lied);
    if (!(await b.gehe(ort, this.fall.zeit)) || this.zu) return;
    b.laternen = this.fall.id === 'kranich' && ort === 'marktplatz'; const d = this.fall.dachs[ort] ?? [-6, 2]; b.stell('dachs', d[0], d[1]); b.stell('daune', d[0] > -7 ? d[0] - 1.7 : d[0] + 1.9, 3.6);
    this.ordne(); b.schau(d[0] + 2.4, true); this.klang('schritt');
    b.fotos = ort === 'buero' ? FAELLE.slice(0, 7).map((f) => f.andenken.ding) : [];
    for (const o of this.fall.orte) void b.lade(o);
  }
  /** Brings figures, things and hotspots in line with what is known. */
  private ordne() {
    const { akte, b } = this, da = akte.personen();
    for (const p of da) { const f = b.figur(p.wer) ?? b.stell(p.wer, p.x, p.z, p.links); f.neu = akte.fragen(p.wer).some((q) => !akte.gefragt(q.id)); }
    const st = akte.stellen(), key = (s: Stelle) => `${s.ding}|${s.at}`;
    b.sachen = st.filter((s) => s.ding && s.ding !== 'riegel').map((s) => b.sachen.find((x) => x.id === key(s)) ?? { ding: s.ding!, at: s.at, id: key(s), auf: this.gezeigt.has(key(s)) || !this.frei ? 1 : 0, glanz: !!s.spur });
    st.forEach((s) => this.gezeigt.add(key(s)));
    const mitte = (s: Stelle): Punkt => (s.ding && !s.mass ? [s.at[0], s.at[1] + 0.5, s.at[2]] : s.at);
    b.marken = [
      ...st.map((s) => ({ id: `s${this.fall.stellen.indexOf(s)}`, at: mitte(s), mass: s.mass ?? ([1.3, 1.3] as [number, number]), rang: s.spur ? 0 : 1, neu: s.spur ? !akte.s.spuren.includes(s.spur) || (!!akte.spur(s.spur).dreh && !akte.gedreht(s.spur)) : !!s.gibt?.some((g) => !akte.kennt(g)) })),
      ...RAEUME[akte.s.ort].nebenbei.map((n, i) => ({ id: `n${i}`, at: n.at, mass: n.mass, rang: 2, neu: false })),
    ];
    const k = this.fall.kranich; if (k && k.ort === akte.s.ort && !akte.s.kranich) { b.marken.push({ id: 'kranich', at: [k.at[0], k.at[1] + 0.4, k.at[2]], mass: [1, 1], rang: 0, neu: false }); b.sachen.push({ ding: 'kranich', at: k.at, id: 'kranich', auf: 1 }); }
    const a = akte.auswahl(); if (a && a.ort === akte.s.ort) b.marken.push({ id: 'auswahl', at: a.at, mass: a.mass, rang: 0, neu: true });
  }
  private async sag(t: string) { this.frei = false; this.u.pausierbar(true); await this.u.ui.sprich(saetze(t)); }

  /* ---- the desk between two actions ---- */
  private tisch() {
    if (this.zu) return;
    const { akte, fall, u } = this, s = akte.s; this.ordne(); this.sichern(); this.b.spricht(null);
    if (akte.bereit && !this.bereitGemeldet) { this.bereitGemeldet = true; void this.sag(`dachs froh: Ich glaube, wir haben alles beisammen, Daune.\ndaune froh: Zeit für den Fallbericht!`).then(() => this.tisch()); return; }
    this.frei = true;
    const orte = h('nav.dd-orte', null, ...fall.orte.map((o) => { const z = akte.zaehler(o), neu = akte.personen(o).some((p) => akte.fragen(p.wer).some((q) => !akte.gefragt(q.id))); return knopf([h('span', null, RAEUME[o].name), h('small', null, z.von ? `${z.da}/${z.von} Spuren` : 'Leute fragen')], () => { if (o === s.ort || !this.frei) return; this.klang('papier'); void this.betritt(o).then(() => this.tisch()); }, `dd-ort${o === s.ort ? ' hier' : ''}`, { 'aria-current': o === s.ort ? 'true' : null, 'data-neu': (neu || z.da < z.von) && o !== s.ort ? '' : null }); }));
    const spuren = h('div.dd-spuren', null, ...s.spuren.map((id) => { const sp = akte.spur(id); return knopf(ding(sp.ding), () => { if (this.frei) void this.zeigSpur(id); }, 'dd-spur', { 'aria-label': sp.name, 'data-offen': sp.dreh && !akte.gedreht(id) ? '' : null }); }), s.spuren.length ? null : h('p.dd-leer', null, u.f.d.gesehen.includes('ziehen') ? 'Hier sammelst du deine Spuren.' : 'Zieh das Bild zur Seite und tippe an, was funkelt.'));
    u.ui.zeig('ruht', orte, spuren, h('div.dd-knoepfe', null,
      knopf([ding('buch'), 'Notizbuch'], () => this.notizbuch(), 'key quiet'),
      knopf([ding('hut'), 'Dachs fragen'], () => void this.tipp(), 'key quiet'),
      knopf([ding('brief'), 'Fall lösen'], () => (akte.bereit ? this.bericht() : void this.nochNicht()), `key dd-loesen${akte.bereit ? ' bereit' : ' quiet'}`)),
    );
    u.ui.oben.replaceChildren(kekse(Math.max(0, KEKSE - s.fehler), KEKSE));
  }
  gezogen() { if (this.u.f.neu('ziehen')) this.sichern(); }
  private async nochNicht() { this.klang('nein'); await this.sag(`dachs: Noch fehlt uns etwas für den Bericht. Hör dich um und achte darauf, ob jemand flunkert.`); this.tisch(); }

  /** A tap into the room. */
  async tipp_(x: number, y: number) {
    const { b, akte } = this; if (!this.frei || this.u.ui.offen) return; const t = b.treffer(x, y); if (!t) return;
    b.wink = null;
    if ('figur' in t) { if (t.figur === 'dachs') return void this.tipp(); const p = akte.personen().find((q) => q.wer === t.figur); if (p) await this.rede(p); return; }
    if (t.marke === 'kranich') return void this.kranich();
    if (t.marke === 'auswahl') return this.auswahl();
    const [art, i] = [t.marke[0], Number(t.marke.slice(1))];
    if (art === 'n') { const n = RAEUME[akte.s.ort].nebenbei[i]; await this.hin(n.at[0]); await this.sag(n.text); return this.tisch(); }
    const s = this.fall.stellen[i]; await this.hin(s.at[0]);
    if (s.spur) return void this.zeigSpur(s.spur, s);
    if (s.text) await this.sag(s.text);
    this.lerne(s.gibt); this.tisch();
  }
  /** Daune waddles over before anything opens. */
  private async hin(x: number) { this.frei = false; const f = this.b.figur('daune'); this.b.schau(x); if (!f) return; const z = Math.max(-8.8, Math.min(8.8, x + (x > f.x ? -1.1 : 1.1))); if (Math.abs(z - f.x) > 0.6) { await Promise.race([this.b.geh('daune', z, 3.6), new Promise((d) => setTimeout(d, 620))]); f.links = x < f.x; } }
  private lerne(ids: string[] = []) { this.neues(this.akte.lerne(ids)); }
  private neues(ids: string[]) { for (const id of ids) { const w = this.fall.woerter[id]; if (w) { this.klang('notiz'); this.u.ui.notiz(`Notiert: ${w.text}`); } } this.sichern(); }

  /* ---- clues ---- */
  private async zeigSpur(id: string, stelle?: Stelle) {
    const { akte, u } = this, sp = akte.spur(id); this.frei = false; const neu = akte.finde(id);
    if (neu) { this.klang('fund'); u.ui.w.haptic('bump'); if (stelle) this.b.funkel([stelle.at[0], stelle.at[1] + 0.5, stelle.at[2]]); this.neues([id]); this.sichern(); }
    this.b.tu('daune', neu ? 'froh' : 'ruhe'); this.ordne();
    const text = h('p.dd-text', null, sp.text), fertig = () => { this.klang('tap'); this.tisch(); };
    const weiter = knopf(sp.dreh && !akte.gedreht(id) ? 'Später drehen' : 'Weiter', fertig, `key${sp.dreh && !akte.gedreht(id) ? ' quiet' : ''}`);
    let bildteil: HTMLElement;
    if (sp.dreh) {
      const d = sp.dreh, schon = akte.gedreht(id), tipp = h('p.dd-tipp', null, schon ? d.fund : d.tipp); if (schon) tipp.classList.add('fund');
      bildteil = drehteller(d.ding, d.seite, schon, { ruck: () => this.klang('dreh'), gefunden: () => { akte.drehe(id); this.klang('geheim'); u.ui.w.haptic('cheer'); tipp.textContent = d.fund; tipp.classList.add('fund'); weiter.textContent = 'Weiter'; weiter.className = 'key'; this.neues(d.gibt ?? []); this.ordne(); } });
      u.ui.zeig('spur dreht', h('div.dd-karte', null, h('h3', null, sp.name), text, tipp), weiter);
    } else { bildteil = h('div.dd-fundbild', null, ding(sp.ding, 'gross')); u.ui.zeig('spur', h('div.dd-karte', null, h('h3', null, neu ? `Neue Spur: ${sp.name}` : sp.name), text), weiter); }
    u.ui.vorn.append(bildteil);
  }
  private async kranich() {
    const k = this.fall.kranich!; await this.hin(k.at[0]); this.akte.s.kranich = true; this.sichern(); this.klang('kranich'); this.b.funkel([k.at[0], k.at[1] + 0.5, k.at[2]], 20); this.ordne();
    const n = FAELLE.indexOf(this.fall);
    this.u.ui.zeig('spur', h('div.dd-karte', null, h('h3', null, 'Ein Papierkranich!'), h('p.dd-text', null, `Gefaltet aus ${k.papier}. Auf dem Flügel steht ein einziges Wort:`), h('p.dd-wort', null, k.wort)), knopf('Einstecken', async () => { this.klang('tap'); await this.sag(n === 0 ? `daune: Herr Dachs, wer lässt denn hier Papiervögel liegen?\ndachs denkt: Eine gute Frage. Heb ihn gut auf.` : `daune: Noch ein Kranich! Der ist bestimmt nicht zufällig hier.\ndachs denkt: Zum Fall gehört er nicht. Aber vielleicht zu etwas anderem.`); this.tisch(); }));
    this.u.ui.vorn.append(h('div.dd-fundbild', null, ding('kranich', 'gross')));
  }
  private auswahl() {
    const a = this.akte.auswahl()!; this.klang('papier'); const rat = h('p.dd-tipp', null, `Auf der Liste steht: ${this.akte.spur('liste').text.match(/„(.+)“/)?.[1] ?? ''}`);
    const zu = this.u.ui.blatt('auswahl', a.frage, [rat, h('div.dd-gitter', null, ...a.dinge.map(([d, name]) => knopf([ding(d, 'mittel'), h('span', null, name)], async (e) => {
      if (this.akte.waehle(d)) { zu(); this.klang('geheim'); await this.sag(a.text); this.tisch(); } else { this.klang('keks'); this.sichern(); const k = e.currentTarget as HTMLButtonElement; k.disabled = true; rat.textContent = `${name}? ${a.falsch}`; rat.classList.add('wackelt'); setTimeout(() => rat.classList.remove('wackelt'), 400); }
    }, 'dd-kachel')))]);
  }

  /* ---- talking ---- */
  private async rede(p: Person) {
    const { akte, b } = this; await this.hin(p.x); const f = b.figur('daune'), g = b.figur(p.wer); if (f && g) g.links = f.x < g.x;
    const erst = !akte.s.getroffen.includes(p.wer); if (erst) akte.s.getroffen.push(p.wer);
    await this.sag(erst ? p.gruss : p.wieder); this.fragen(p);
  }
  private fragen(p: Person) {
    if (this.zu) return; const { akte, u } = this, alle = akte.fragen(p.wer), sagte = akte.aussagen(p.wer).filter((a) => !akte.s.widerlegt.includes(a)); this.ordne(); this.sichern(); this.b.schau(p.x);
    const liste = h('div.dd-fragen', null, ...[...alle].sort((x, y) => Number(akte.gefragt(x.id)) - Number(akte.gefragt(y.id))).map((q) => knopf(q.frage, async () => { this.klang('tap'); await this.sag(q.text); this.neues(akte.frage(q.id).neu); this.fragen(p); }, `dd-frage${akte.gefragt(q.id) ? ' alt' : ''}`)));
    u.ui.zeig('fragt', h('div.dd-wer', null, kopf(p.wer, 'ruhig', 'klein'), h('div', null, h('strong', null, NAMEN[p.wer]), h('small', null, BERUF[p.wer])), knopf('Tschüs!', () => { this.klang('zurueck'); this.tisch(); }, 'key quiet')), liste,
      sagte.length && akte.s.spuren.length ? h('div.dd-knoepfe', null, knopf('Da stimmt was nicht!', () => this.zweifel(p, sagte), 'key dd-zweifel')) : null);
  }
  /** First the sentence that sounds wrong, then the clue that says otherwise. */
  private zweifel(p: Person, sagte: string[]) {
    this.klang('papier'); this.u.lied('verdacht'); const zurueck = () => { this.u.lied(this.lied); this.fragen(p); };
    const satz = () => { this.u.ui.blatt('zweifel', 'Welcher Satz stimmt nicht?', [h('div.dd-wer', null, kopf(p.wer, 'denkt', 'klein'), h('strong', null, `${NAMEN[p.wer]} sagt:`)), h('div.dd-saetze', null, ...sagte.map((a) => knopf(`„${this.fall.aussagen[a].text}“`, () => { this.klang('tap'); beweis(a); }, 'dd-satz')))], zurueck); };
    const beweis = (a: string) => { const zu = this.u.ui.blatt('zweifel', 'Und was beweist das?', [h('p.dd-satz.fest', null, `„${this.fall.aussagen[a].text}“`), h('div.dd-gitter', null, ...this.akte.s.spuren.map((s) => knopf([ding(this.akte.spur(s).ding, 'mittel'), h('span', null, this.akte.spur(s).name)], () => { zu(); void this.vorwurf(p, a, s); }, 'dd-kachel')))], () => satz()); };
    satz();
  }
  private async vorwurf(p: Person, aussage: string, spur: string) {
    const { akte, u } = this, vorher = akte.s.fehler, r = akte.vorwurf(aussage, spur); this.sichern();
    if (r.ok) {
      this.u.ui.zeig('leer'); this.klang('moment'); u.ui.w.haptic('cheer'); this.b.ruettel(5); this.b.tu(p.wer, 'schreck'); await u.ui.ruf('daune', 'Moment mal!');
      await this.sag(r.w.text.replace(/Moment mal! (?=\S)/, '')); this.neues((r.w.gibt ?? []).filter((g) => this.fall.woerter[g])); if ((r.w.gibt ?? []).some((g) => this.fall.stellen.some((s) => s.wenn?.includes(g) || s.wenn?.includes(`!${g}`)))) { this.frei = true; this.ordne(); this.b.konfetti(); }
    } else if (r.nah) { this.klang('nein'); await this.sag(r.nah); }
    else if (r.naeher) { this.klang('nein'); await this.sag(`dachs: Da bist du ganz nah dran! Aber sieh dir „${akte.spur(spur).name}“ erst noch von allen Seiten an.`); }
    else { this.klang('keks'); u.ui.w.haptic('thud'); await this.sag(FALSCH[vorher % FALSCH.length] + (akte.s.fehler === KEKSE ? `\n${LEER}` : '')); }
    this.u.lied(this.lied); this.fragen(p);
  }

  /* ---- notebook, hints ---- */
  private notizbuch() {
    if (!this.frei) return; this.klang('papier'); const { akte, fall } = this, leute = akte.verdacht().filter((w) => akte.aussagen(w).length);
    const k = this.akte.s.kranich && fall.kranich ? h('p.dd-tipp', null, `Papierkranich mit dem Wort „${fall.kranich.wort}“`) : null;
    this.u.ui.blatt('buch', 'Notizbuch', [
      h('h3', null, 'Spuren'), akte.s.spuren.length ? h('ul.dd-liste', null, ...akte.s.spuren.map((id) => { const s = akte.spur(id); return h('li', null, ding(s.ding, 'mittel'), h('div', null, h('strong', null, s.name), h('p', null, s.text), s.dreh ? (akte.gedreht(id) ? h('p.fund', null, s.dreh.fund) : knopf('Noch einmal drehen', () => { this.u.ui.schliess(); void this.zeigSpur(id); }, 'dd-link')) : null)); })) : h('p.dd-leer', null, 'Noch keine. Augen auf!'), k,
      h('h3', null, 'Wer sagt was?'), leute.length ? h('ul.dd-liste', null, ...leute.map((w) => h('li', null, kopf(w, 'ruhig', 'klein'), h('div', null, h('strong', null, NAMEN[w]), ...akte.aussagen(w).map((a) => h(akte.s.widerlegt.includes(a) ? 'p.geflunkert' : 'p', null, `„${fall.aussagen[a].text}“`)))))) : h('p.dd-leer', null, 'Noch niemand befragt.'),
    ]);
  }
  /** A nudge for free; the exact answer costs a biscuit. */
  private async tipp() {
    if (!this.frei) return; const n = this.akte.next(), { akte, fall } = this, wo = (o: Ort) => (o === akte.s.ort ? 'Hier' : IN[o]), klein = (o: Ort) => IN[o][0].toLowerCase() + IN[o].slice(1);
    const ort = (w: Tier) => fall.personen.find((p) => p.wer === w)!.ort;
    const [sanft, genau]: [string, string] = n.art === 'bericht' ? ['Wir wissen schon alles, was wir brauchen. Schreib den Fallbericht!', 'Tippe unten auf „Fall lösen“.']
      : n.art === 'suchen' ? [`${wo(n.stelle.ort)} habe ich noch etwas gesehen, das du dir nicht angeschaut hast.`, n.stelle.spur ? `Such nach: ${akte.spur(n.stelle.spur).name}. ${n.stelle.ort === akte.s.ort ? 'Ich zeige dir die Stelle.' : `Das ist ${klein(n.stelle.ort)}.`}` : 'Ich zeige dir die Stelle.']
      : n.art === 'fragen' ? [`${NAMEN[n.frage.wer]} weiß bestimmt noch etwas.`, `Frag ${NAMEN[n.frage.wer]}: „${n.frage.frage}“${ort(n.frage.wer) !== akte.s.ort ? ` Zu finden ${klein(ort(n.frage.wer))}.` : ''}`]
      : n.art === 'drehen' ? ['Manche Dinge haben zwei Seiten, Daune. Hast du alle umgedreht?', `Dreh diese Spur noch einmal um: ${akte.spur(n.spur).name}.`]
      : n.art === 'widerspruch' ? [`Hör ${NAMEN[fall.aussagen[n.w.aussage].wer]} noch einmal gut zu. Ein Satz passt nicht zu unseren Spuren.`, `Der Satz „${fall.aussagen[n.w.aussage].text}“ passt nicht zu dieser Spur: ${akte.spur(n.w.spur.replace('!', '')).name}.`]
      : n.art === 'auswahl' ? ['Vergleich doch mal das Regal mit der Liste.', 'Tippe auf das große Regal und such das Stück, das nicht auf der Liste steht.'] : ['Schau dich in Ruhe um.', 'Wir haben alles gesehen.'];
    this.klang('tap'); await this.sag(`dachs denkt: ${sanft}`); if (this.zu) return; if (n.art === 'bericht' || n.art === 'fertig') return this.tisch();
    const zahl = Math.max(0, KEKSE - akte.s.fehler);
    this.u.ui.zeig('fragt', h('div.dd-wer', null, kopf('dachs', 'ruhig', 'klein'), h('p.dd-text', null, zahl ? 'Soll ich es dir genau sagen? Das kostet einen Keks.' : 'Soll ich es dir genau sagen? Die Dose ist zwar leer, aber für dich denke ich auch ohne Keks.')), h('div.dd-knoepfe', null, knopf([ding('keks'), 'Ja, bitte'], async () => {
      if (zahl) akte.s.fehler++; this.klang('keks'); this.sichern(); await this.sag(`dachs: ${genau}`); this.tisch();
      if (n.art === 'suchen' && n.stelle.ort === akte.s.ort) { this.b.wink = `s${fall.stellen.indexOf(n.stelle)}`; this.b.schau(n.stelle.at[0]); } if (n.art === 'fragen' && ort(n.frage.wer) === akte.s.ort) { this.b.wink = n.frage.wer; this.b.schau(this.b.figur(n.frage.wer)!.x); }
    }), knopf('Ich suche selbst', () => { this.klang('zurueck'); this.tisch(); }, 'key quiet')));
  }

  /* ---- the report ---- */
  private bericht() {
    if (!this.frei) return; this.klang('papier'); const { akte, fall, u } = this, L = fall.bericht.luecken, tinte = akte.s.tinte; let offen: string | null = Object.keys(L).find((k) => !tinte[k]) ?? null;
    const papier = h('p.dd-bericht'), wahl = h('div.dd-woerter'), fuss = h('p.dd-tipp', null, 'Tippe auf eine Lücke und wähle das passende Wort.'), stempel = knopf('Fall abschließen', () => void pruef(), 'key'), wort = (k: string) => (L[k].art === 'wer' ? NAMEN[tinte[k] as Tier] : fall.woerter[tinte[k]]?.text);
    const FRAGE: Record<Wortart, string> = { wer: 'Wer?', was: 'Was?', wo: 'Wo?', wie: 'Wie?', warum: 'Warum?', beweis: 'Was denn?' };
    const mal = () => {
      papier.replaceChildren(...fall.bericht.text.split(/(\{\w+\})/).filter(Boolean).map((t) => { const k = /^\{(\w+)\}$/.exec(t)?.[1]; if (!k) return t; const an = () => { this.klang('tap'); offen = k; mal(); };
        // A real button would not flow with the text over several lines.
        return h('span', { role: 'button', tabindex: '0', class: `dd-luecke${tinte[k] ? ' voll' : ''}${offen === k ? ' an' : ''}`, onclick: an, onkeydown: (e: KeyboardEvent) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); an(); } } }, tinte[k] ? wort(k)! : FRAGE[L[k].art]); }));
      const art = offen && L[offen].art, setz = (id: string) => { this.klang('setz'); tinte[offen!] = id; offen = Object.keys(L).find((k) => !tinte[k]) ?? null; this.sichern(); mal(); };
      wahl.replaceChildren(...(!art ? [] : art === 'wer' ? akte.verdacht().map((w) => knopf([kopf(w, 'ruhig', 'klein'), h('span', null, NAMEN[w])], () => setz(w), 'dd-wortkopf')) : akte.woerter(art).map((w) => knopf(w.text, () => setz(w.id), 'dd-wort-wahl'))));
      stempel.disabled = Object.keys(L).some((k) => !tinte[k]); wahl.classList.toggle('leer', !art);
    };
    const pruef = async () => {
      const n = akte.pruefe(tinte); this.sichern();
      if (!n) { this.klang('stempel'); u.ui.w.haptic('cheer'); papier.append(h('b.dd-stempel', null, 'Gelöst')); stempel.disabled = true; wahl.replaceChildren(); await new Promise((d) => setTimeout(d, 1100)); u.ui.schliess(); return this.aufloesung(); }
      this.klang('keks'); u.ui.w.haptic('thud'); papier.classList.add('wackelt'); setTimeout(() => papier.classList.remove('wackelt'), 420);
      fuss.textContent = n === 1 ? 'Fast! Nur ein Wort stimmt noch nicht.' : n === 2 ? 'Zwei Wörter passen noch nicht.' : `${n} Wörter passen noch nicht. Schau ins Notizbuch.`; fuss.classList.add('nein');
    };
    mal(); u.ui.blatt('bericht', 'Fallbericht', [papier, fuss, wahl, h('div.dd-knoepfe', null, stempel)], () => this.tisch());
  }
  private async aufloesung() {
    const { fall, akte, u } = this; this.frei = false; u.lied('erinnerung'); await film(u.ui, fall, () => this.zu); if (this.zu) return;
    u.lied(fall.id === 'kranich' ? 'fest' : this.lied); await this.betritt(fall.id === 'kranich' ? 'marktplatz' : fall.start); if (this.zu) return;
    if (fall.id === 'kranich') { this.b.stell('pips', -1.4, 2.6, true); this.b.schau(-2.5, true); }
    this.b.marken = []; this.b.figuren.forEach((f) => { f.neu = false; });
    // Whoever has something to say at the end has come along.
    for (const { wer } of saetze(fall.ende)) if (wer && !this.b.figur(wer)) { const frei = [-5, -3.5, -2, -0.5, 1, 2.5, 4, 5.5, 7].map((x) => [x, Math.min(...this.b.figuren.map((f) => Math.abs(f.x - x)))]).sort((a, b) => b[1] - a[1])[0][0]; this.b.stell(wer, frei, 2.4, frei > 0); }
    await this.sag(fall.ende); if (this.zu) return;
    const k = fall.kranich, selbst = akte.s.kranich; if (k && !selbst) await this.sag(`dachs: Sieh mal, Daune, was hier noch lag. Ein Papierkranich, gefaltet aus ${k.papier}.\ndaune: Da steht etwas drauf! „${k.wort}“. Mehr nicht.`); if (this.zu) return;
    const n = akte.pfoten, erst = u.f.loese(fall.id, n, selbst), letzter = FAELLE.at(-1) === fall; this.klang('geloest'); this.b.konfetti(); u.ui.w.haptic('cheer'); u.pausierbar(false);
    const zeile = (an: boolean, t: string) => h(an ? 'li.an' : 'li', null, t);
    u.ui.blatt('ergebnis', letzter && erst ? 'Alle Fälle gelöst!' : 'Fall gelöst!', [pfoten(n, 'gross'), h('ul.dd-werte', null, zeile(true, 'Fall gelöst'), zeile(akte.s.fehler <= 2, akte.s.fehler ? `${akte.s.fehler} ${akte.s.fehler === 1 ? 'Keks' : 'Kekse'} verbraucht (höchstens 2)` : 'Kein einziger Keks verbraucht'), zeile(akte.alleSpuren, `${akte.s.spuren.length} von ${Object.keys(fall.spuren).length} Spuren gefunden`)),
      h('div.dd-andenken', null, ding(fall.andenken.ding, 'gross'), h('p', null, h('small', null, erst ? 'Neu im Regal der Detektei' : 'Schon im Regal'), h('strong', null, fall.andenken.name))), k ? h('p.dd-tipp', null, `Papierkranich: „${k.wort}“${selbst ? ', selbst entdeckt!' : ''}`) : null,
      letzter && erst ? h('p.dd-tipp', null, 'In den Krümelakten warten weiter jeden Tag neue Rätsel auf euch drei.') : null, h('div.dd-knoepfe', null, knopf('Zurück in die Detektei', () => { this.klang('tap'); u.ui.schliess(); this.schliesse(); u.heim(); }))], null);
  }
  /** Used by the browser check to skip talk. */
  get ruht() { return this.frei; }
}
