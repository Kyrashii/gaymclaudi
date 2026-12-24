import { FAELLE } from '../faelle';
import { EINRICHTUNG, saat } from '../fortschritt';
import { DINGE, type Ding } from '../sim/dinge';
import { ARTEN, RUF, krumel, type Flunkerfall, type Fundfall, type Krumelart, type Sitzfall } from '../sim/krumel';
import { IN } from '../sim/raeume';
import type { Ort, Punkt } from '../sim/typen';
import { ding, h, knopf, kopf } from '../ui/bits';
import type { Umfeld } from './ermittlung';

const NAME: Record<Krumelart, string> = { sitz: 'Wer sitzt wo?', flunker: 'Wer flunkert?', fund: 'Fundbüro' }, BILD: Record<Krumelart, Ding> = { sitz: 'keks', flunker: 'brief', fund: 'koffer' };
const WAS: Record<Krumelart, string> = { sitz: 'Setze alle Gäste nach den Hinweisen an die Tafel.', flunker: 'Finde heraus, wer lügt und wer es war.', fund: 'Finde die gesuchten Sachen im Durcheinander.' };
const STUFEN = ['Leicht', 'Mittel', 'Knifflig'];
/** Things may stand wherever a case has put something. */
const feste = (o: Ort): Punkt[] => FAELLE.flatMap((f) => f.stellen).filter((s) => s.ort === o && s.ding && s.ding !== 'plane' && s.at[1] > 0.5 && s.at[1] < 6 && !['netz', 'thermometer', 'plan', 'fahrplan', 'plakat', 'buch'].includes(s.ding)).map((s) => s.at);

/** Small puzzles: three a day and as many more as anyone likes. */
export class Kruemel {
  /** The seating puzzle on the table, for the browser check. */
  offen: { platz: number[]; gabe: number[] } | null = null;
  private zu = false; private fund: Fundfall | null = null; private daneben = 0; private gefunden = new Set<Ding>(); private danach: (fehler: number) => void = () => {};
  constructor(private u: Umfeld, private heim: () => void) {}
  schliesse() { this.zu = true; this.fund = null; }
  private k(x: Parameters<Umfeld['ui']['w']['klang']>[0]) { this.u.ui.w.klang(x); }
  start() {
    const { u } = this, d = u.f.d, tag = u.f.tag(), nr = EINRICHTUNG.find((e) => e.ab > d.krumen); u.lied('buero'); u.pausierbar(false); this.fund = null;
    const stufe = (a: Krumelart) => (new Date().getDay() + ARTEN.indexOf(a)) % 3;
    u.ui.blatt('akten', 'Krümelakten', [
      h('div.dd-tag', null, h('h3', null, 'Rätsel des Tages'), tag.serie > 1 ? h('small', null, `${tag.serie} Tage in Folge`) : null, h('div.dd-drei', null, ...ARTEN.map((a) => { const da = tag.fertig.includes(a); return knopf([ding(BILD[a], 'mittel'), h('strong', null, NAME[a]), h('small', null, da ? 'Geschafft!' : STUFEN[stufe(a)])], () => { this.k('papier'); this.spiel(a, stufe(a), saat(`${tag.datum}-${a}`), tag.datum); }, `dd-raetsel${da ? ' fertig' : ''}`); }))),
      h('div.dd-krumen', null, ding(nr?.ding ?? 'pokal', 'mittel'), h('div', null, h('strong', null, `${d.krumen} Krümel · ${u.f.rang}`), h('span.dd-balken', { '--n': nr ? d.krumen / nr.ab : 1 }), h('small', null, nr ? `Noch ${nr.ab - d.krumen} bis: ${nr.name}` : 'Die Detektei ist fertig eingerichtet.'))),
      h('h3', null, 'Einfach so'), ...ARTEN.map((a) => h('div.dd-frei', null, ding(BILD[a], 'mittel'), h('div', null, h('strong', null, NAME[a]), h('small', null, WAS[a])), h('div.dd-stufen', null, ...STUFEN.map((s, i) => knopf(s, () => { this.k('papier'); this.spiel(a, i, Math.floor(Math.random() * 1e9)); }, 'key quiet'))))),
    ], () => { this.schliesse(); this.heim(); });
  }
  private spiel(art: Krumelart, stufe: number, seed: number, datum?: string) {
    const p = krumel(art, stufe, seed, feste);
    this.danach = (fehler) => this.geschafft(art, stufe, fehler, datum);
    if (p.art === 'sitz') this.sitz(p); else if (p.art === 'flunker') this.flunker(p); else void this.suche(p);
  }
  private geschafft(art: Krumelart, stufe: number, fehler: number, datum?: string) {
    const { u } = this, schon = !!datum && u.f.tag(datum).fertig.includes(art); let n = schon ? 0 : stufe + 1 + (fehler ? 0 : 1); const voll = datum ? u.f.tagFertig(art, datum) : false; if (voll) n += 3;
    const neu = u.f.krumel(n); this.k('geloest'); u.ui.w.haptic('cheer'); u.pausierbar(false); this.fund = null;
    u.ui.blatt('ergebnis', 'Rätsel gelöst!', [h('div.dd-fundbild', null, ding(neu[0]?.ding ?? 'keks', 'gross')), h('p.dd-wort', null, n ? `+${n} Krümel` : 'Schon gelöst, trotzdem schön!'), h('ul.dd-werte', null, h(fehler ? 'li' : 'li.an', null, fehler ? 'Nicht gleich beim ersten Mal' : 'Ganz ohne Fehler'), voll ? h('li.an', null, `Alle drei von heute! Serie: ${u.f.d.tag.serie}`) : null, ...neu.map((e) => h('li.an', null, `Neu in der Detektei: ${e.name}`))),
      h('div.dd-knoepfe', null, datum ? null : knopf('Noch eins', () => { this.k('papier'); this.spiel(art, stufe, Math.floor(Math.random() * 1e9)); }), knopf('Zu den Akten', () => { this.k('tap'); this.start(); }, datum ? 'key' : 'key quiet'))], null);
  }
  private falsch(el: HTMLElement, text: string) { this.k('nein'); this.u.ui.w.haptic('thud'); el.textContent = text; el.classList.add('nein', 'wackelt'); setTimeout(() => el.classList.remove('wackelt'), 420); }

  /** Pick a head or a present, then a chair. Tapping a taken chair clears it. */
  private sitz(p: Sitzfall) {
    this.offen = { platz: p.platz, gabe: p.gabe };
    const n = p.gaeste.length, platz: (number | null)[] = Array(n).fill(null), gabe: (number | null)[] = Array(n).fill(null); let hand: ['g' | 'd', number] | null = ['g', 0], fehler = 0;
    const tafel = h('div.dd-tafelrunde', { '--n': n }), vorrat = h('div.dd-vorrat'), rat = h('p.dd-tipp', null, 'Wähle einen Gast, dann einen Stuhl.'), fertig = knopf('So sitzen sie', () => pruef(), 'key');
    const naechste = () => { const g = p.gaeste.findIndex((_, i) => !platz.includes(i)); if (g >= 0) return ['g', g] as ['g', number]; const d = p.gaben.findIndex((_, i) => !gabe.includes(i)); return d >= 0 ? (['d', d] as ['d', number]) : null; };
    const mal = () => {
      tafel.replaceChildren(...platz.map((g, i) => h('div.dd-stuhl', null, knopf(g === null ? h('span.leer', null, String(i + 1)) : kopf(p.gaeste[g], 'froh', 'klein'), () => { this.k('setz'); if (hand?.[0] === 'g') { platz[i] = hand[1]; hand = naechste(); } else if (g !== null) { platz[i] = null; hand = ['g', g]; } mal(); }, `dd-sitz${hand?.[0] === 'g' ? ' frei' : ''}`, { 'aria-label': `Stuhl ${i + 1}${g === null ? '' : `, ${RUF[p.gaeste[g]]}`}` }),
        p.gaben.length ? knopf(gabe[i] === null ? h('span.leer', null, '·') : ding(p.gaben[gabe[i]!].ding, 'mittel'), () => { this.k('setz'); if (hand?.[0] === 'd') { gabe[i] = hand[1]; hand = naechste(); } else if (gabe[i] !== null) { hand = ['d', gabe[i]!]; gabe[i] = null; } mal(); }, `dd-teller2${hand?.[0] === 'd' ? ' frei' : ''}`, { 'aria-label': `Teller ${i + 1}` }) : null)));
      const nimm = (a: 'g' | 'd', i: number, el: HTMLElement, t: string) => knopf([el, h('small', null, t)], () => { this.k('tap'); hand = [a, i]; mal(); }, `dd-stein${hand?.[0] === a && hand[1] === i ? ' an' : ''}`);
      vorrat.replaceChildren(...p.gaeste.map((g, i) => (platz.includes(i) ? null : nimm('g', i, kopf(g, 'ruhig', 'klein'), RUF[g]))).filter((x) => !!x), ...p.gaben.map((g, i) => (gabe.includes(i) ? null : nimm('d', i, ding(g.ding, 'mittel'), g.wen.split(' ')[1]))).filter((x) => !!x)); vorrat.classList.toggle('leer', !vorrat.childElementCount);
      fertig.disabled = platz.includes(null) || (p.gaben.length > 0 && gabe.includes(null));
    };
    const pruef = () => {
      const pl = p.gaeste.map((_, g) => platz.indexOf(g)), ga = p.gaben.length ? p.gaeste.map((_, g) => gabe[platz.indexOf(g)]!) : [], bad = p.hinweise.map((x) => !x.gilt(pl, ga));
      if (!bad.some(Boolean)) return this.danach(fehler); fehler++; liste.querySelectorAll('button').forEach((b, i) => b.classList.toggle('falsch', bad[i])); this.falsch(rat, bad.filter(Boolean).length === 1 ? 'Ein Hinweis passt noch nicht.' : `${bad.filter(Boolean).length} Hinweise passen noch nicht.`);
    };
    const liste = h('div.dd-hinweise', null, ...p.hinweise.map((x) => knopf(x.text, (e) => { this.k('tap'); const b = e.currentTarget as HTMLElement; b.classList.remove('falsch'); b.classList.toggle('ab'); }, 'dd-hinweis')));
    mal(); this.u.ui.blatt('sitz', NAME.sitz, [tafel, vorrat, rat, liste, h('div.dd-knoepfe', null, fertig)], () => this.start());
  }
  /** Marks are only notes for the player; what counts is the name at the end. */
  private flunker(p: Flunkerfall) {
    let wer: number | null = null, fehler = 0; const rat = h('p.dd-tipp', null, 'Tippe auf eine Aussage, um sie als wahr oder geflunkert zu markieren.'), fertig = knopf('Wähle ein Gesicht', () => { if (wer === p.taeter) return this.danach(fehler); fehler++; this.falsch(rat, `${RUF[p.gaeste[wer!]]} war es nicht. Denk noch einmal nach.`); }, 'key', { disabled: true });
    const zeilen = p.sagen.map((s) => { const g = p.gaeste[s.wer]; let m = 0; const satz = knopf(`„${s.text}“`, () => { m = (m + 1) % 3; this.k(m ? 'tap' : 'zurueck'); satz.dataset.m = ['', 'wahr', 'luege'][m]; }, 'dd-satz'); return h('div.dd-zeuge', null, knopf([kopf(g, 'ruhig', 'klein'), h('small', null, RUF[g])], () => { this.k('setz'); wer = s.wer; zeilen.forEach((z, i) => z.classList.toggle('an', i === s.wer)); fertig.disabled = false; fertig.textContent = `${RUF[g]} war es!`; }, 'dd-gesicht'), satz); });
    this.u.ui.blatt('flunker', NAME.flunker, [h('div.dd-tat', null, ding(p.ding, 'mittel'), h('p', null, `Wer hat ${p.beute}? `, h('strong', null, p.luegner === 1 ? 'Genau ein Tier flunkert.' : 'Genau zwei Tiere flunkern.'))), ...zeilen, rat, h('div.dd-knoepfe', null, fertig)], () => this.start());
  }
  private async suche(p: Fundfall) {
    const { u } = this, b = u.ui.w.buehne; u.ui.schliess(); u.ui.zeig('leer'); u.pausierbar(true); u.lied('spuren'); if (!(await b.gehe(p.ort, 'tag')) || this.zu) return;
    b.laternen = false; b.zeigePfeile = false; this.daneben = 0; this.gefunden.clear(); this.fund = p; b.sachen = p.liegt.map((l) => ({ ding: l.ding, at: l.at, links: l.links, auf: 0, id: l.ding })); b.schau(0, true); this.wunsch();
  }
  private wunsch() {
    const p = this.fund!, rest = p.gesucht.length - this.gefunden.size;
    this.u.ui.zeig('sucht', h('div.dd-tat', null, h('p', null, h('strong', null, `${IN[p.ort]} liegt alles durcheinander. `), `Noch ${rest} ${rest === 1 ? 'Sache' : 'Sachen'}, dann kann Herr Dachs aufräumen.`)), h('div.dd-wunsch', null, ...p.gesucht.map((d) => { const e = ding(d, 'gross'); if (this.gefunden.has(d)) e.classList.add('da'); return e; })), h('div.dd-knoepfe', null, knopf('Zu den Akten', () => { this.k('zurueck'); this.start(); void this.u.ui.w.buehne.gehe('buero', 'abend'); }, 'key quiet')));
  }
  tipp(x: number, y: number) {
    const p = this.fund, b = this.u.ui.w.buehne; if (!p) return; let best: Ding | null = null, wert = 20;
    for (const l of p.liegt) { if (this.gefunden.has(l.ding)) continue; const q = b.schirm(l.at), g = b.r.atlas.size(b.r.atlas.json.sheets.ding.clips.alle.frames[0][DINGE.indexOf(l.ding)]), d = Math.hypot(x - q.x, y - (q.y - g.oy + g.h / 2)); if (d < wert) { wert = d; best = l.ding; } }
    if (!best) return;
    if (!p.gesucht.includes(best)) { this.daneben++; this.k('nein'); const s = b.sachen.find((z) => z.ding === best); if (s) s.auf = 0; return; }
    this.gefunden.add(best); this.k('stern'); this.u.ui.w.haptic('bump'); const l = p.liegt.find((z) => z.ding === best)!; b.funkel([l.at[0], l.at[1] + 0.5, l.at[2]], 16); b.sachen = b.sachen.filter((z) => z.ding !== best); this.wunsch();
    if (this.gefunden.size === p.gesucht.length) { const f = this.daneben; this.fund = null; setTimeout(() => { if (!this.zu) { this.danach(f); void b.gehe('buero', 'abend'); } }, 700); }
  }
  get sucht() { return !!this.fund; }
}
