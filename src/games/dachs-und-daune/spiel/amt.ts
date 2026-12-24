import { FAELLE } from '../faelle';
import { EINRICHTUNG } from '../fortschritt';
import { saetze } from '../sim/akte';
import type { Ding } from '../sim/dinge';
import type { Fall, Ort, Punkt } from '../sim/typen';
import { bild } from '../view/bilder';
import { ding, h, knopf, pfoten } from '../ui/bits';
import type { Umfeld } from './ermittlung';

/** Eight places on the four boards of the office shelf, and room for the winter in front and on top. */
const REGAL: Punkt[] = [[5.05, 4.5, -3.3], [6.75, 4.5, -3.3], [5.05, 3.1, -3.3], [6.75, 3.1, -3.3], [5.05, 1.7, -3.3], [6.75, 1.7, -3.3], [5.05, 0.3, -3.3], [6.75, 0.3, -3.3]];
const WINTERREGAL: Punkt[] = [[4.75, 6.05, -3.4], [5.95, 6.05, -3.4], [7.1, 6.05, -3.4], [-7.0, 0, 1.9], [-0.6, 2.15, -1.8], [-7.2, 0, 1.2]];
const HERBST = FAELLE.filter((f) => !f.winter), WINTER = FAELLE.filter((f) => f.winter);
const PLAUDER = [
  `dachs: Der Tee ist fertig. Der Regen auch.\ndaune froh: Dann kann ja jetzt ein Fall kommen!`,
  `daune: Herr Dachs, warum trägst du drinnen einen Schal?\ndachs verlegen: Der Schal trägt mich.`,
  `dachs denkt: Weißt du, was das Wichtigste an einem Detektiv ist?\ndaune: Der Hut!\ndachs: Ich wollte sagen: die Geduld. Aber der Hut ist auch gut.`,
  `daune: Ich habe geübt! Du hast heute Morgen Marmeladenbrot gegessen.\ndachs schreck: Woher weißt du das?\ndaune froh: Es klebt an deinem Ohr.`,
  `dachs: Früher habe ich allein gearbeitet.\ndaune: Und?\ndachs: Der Tee wurde immer kalt. Keiner hat gefragt, ob noch welcher da ist.`,
];
const MIT_PIPS = [
  `pips froh: Ich habe unter dem Sofa ermittelt! Drei Knöpfe, ein Taler und eine Rosine.\ndachs: Die Rosine ist von Pauline.`,
  `daune: Pips, siehst du was da unten?\npips: Alles! Hier unten ist es am spannendsten.`,
  `pips: Chef? Dürfen Detektive auch mal schaukeln?\ndachs: Sie müssen sogar.`,
];

const IM_WINTER = [
  `dachs: Uaaah. Wusstest du, dass Tee nur heißes Wasser mit Hoffnung ist?\ndaune: Augen auf, Herr Dachs!`,
  `daune: Was machen Dachse eigentlich im Winter?\ndachs verlegen: Schlafen. Und träumen, dass sie wach sind.`,
  `pips: Ich habe dem Schneemann gute Nacht gesagt.\ndaune: Und was hat er gesagt?\npips froh: Nichts! Wie immer!`,
];
const IM_SCHLAF = [
  `dachs: Zzz … der Täter ist … der Pudding … zzz.`,
  `daune: Psst. Er träumt.\npips: Woher weißt du das?\ndaune froh: Seine Ohren ermitteln.`,
  `- Herr Dachs macht ein Auge auf. Er sieht Daune am Schreibtisch sitzen. Er macht das Auge wieder zu und lächelt.`,
  `pips: Wer macht jetzt den Tee?\ndaune: Ich!\npips: Der ist ja ganz grün.\ndaune verlegen: Das ist … eine Spur.`,
];

/** The place on the photo of a case; every case of a volume shows another one if it can. */
const foto = (f: Fall): Ort => { const vor = (f.winter ? WINTER : HERBST).slice(0, (f.winter ? WINTER : HERBST).indexOf(f)).map(foto); return f.orte.find((o) => !vor.includes(o)) ?? f.start; };

/** The agency: shelf with souvenirs, the pin board, and the way to every case. */
export class Amt {
  private n = Math.floor(Math.random() * 9); private zu = false; private frei = false;
  constructor(private u: Umfeld, private los: (id: string) => void, private akten: () => void) {}
  schliesse() { this.zu = true; }
  get ruht() { return this.frei; }
  /** After the last case of the winter Herr Dachs may sleep at last. */
  get schlaeft() { return !!this.u.f.d.geloest.decke; }
  get naechster() { return FAELLE.find((f) => !this.u.f.d.geloest[f.id]) ?? null; }
  async start() {
    const { u } = this, b = u.ui.w.buehne, d = u.f.d; u.lied('buero'); u.pausierbar(false);
    if (!(await b.gehe('buero', 'abend')) || this.zu) return; b.laternen = false; b.zeigePfeile = false; b.fotos = (WINTER.some((f) => d.geloest[f.id]) ? WINTER : HERBST).filter((f) => d.geloest[f.id]).map((f) => f.andenken.ding);
    if (this.schlaeft) { b.stell('dachs', -5.0, 1.2); b.tu('dachs', 'schlaf'); b.stell('daune', 0.2, 1.7); } else { b.stell('dachs', -2.4, 1.0); b.stell('daune', 0.2, 1.7, true); } if (d.geloest.kranich) b.stell('pips', 2.4, 1.9, true).hut = true;
    b.sachen = [...[...HERBST.map((f, i) => ({ f, at: REGAL[i], gross: 0.9 })), ...WINTER.map((f, i) => ({ f, at: f.id === 'decke' ? ([-5.0, 0, 1.7] as Punkt) : WINTERREGAL[i], gross: f.id === 'decke' ? 1.25 : 0.8 }))].filter(({ f }) => d.geloest[f.id]).map(({ f, at, gross }) => ({ ding: f.andenken.ding, at, auf: 1, gross })), ...EINRICHTUNG.filter((e) => d.krumen >= e.ab).map((e) => ({ ding: e.ding, at: e.at, auf: 1 }))];
    b.marken = [{ id: 'tafel', at: [0.6, 5.3, -3.7], mass: [4.6, 2.9], rang: 1, neu: false }, { id: 'regal', at: [5.9, 3, -3.4], mass: [3.6, 6], rang: 1, neu: false }, { id: 'tisch', at: [0.6, 1.6, -2.2], mass: [5, 2], rang: 1, neu: false }];
    b.schau(-0.6, true); this.tisch();
  }
  tisch() {
    if (this.zu) return; const { u } = this, d = u.f.d, st = d.stand, n = st ? FAELLE.find((f) => f.id === st.id)! : this.naechster, offen = 3 - u.f.tag().fertig.length; this.frei = true; u.ui.w.buehne.spricht(null);
    u.ui.zeig('amt', h('h1.dd-schild', { 'aria-label': 'Dachs & Daune' }, h('span', null, 'Dachs'), h('small', null, '&'), h('span', null, 'Daune'), d.geloest.kranich ? h('em', null, '& Pips') : null),
      n ? knopf([h('small', null, `${st ? 'Weiter mit' : 'Neu:'} Fall ${FAELLE.indexOf(n) + 1}`), h('strong', null, n.titel), h('span', null, n.zeile)], () => { u.ui.w.klang('papier'); this.los(n.id); }, 'dd-haupt') : knopf([h('small', null, 'Alle Fälle gelöst'), h('strong', null, 'Rätsel des Tages'), h('span', null, offen ? `Noch ${offen} von 3 für heute` : 'Für heute alles geschafft!')], () => { u.ui.w.klang('papier'); this.akten(); }, 'dd-haupt'),
      h('div.dd-knoepfe', null, knopf([ding('plakat'), 'Alle Fälle'], () => this.faelle(), 'key quiet'), knopf([ding('keks'), 'Krümelakten', offen ? h('b.dd-punkt', { 'aria-label': `${offen} offen` }, String(offen)) : null], () => { u.ui.w.klang('papier'); this.akten(); }, 'key quiet')));
  }
  async tipp(x: number, y: number) {
    if (!this.frei || this.u.ui.offen) return; const t = this.u.ui.w.buehne.treffer(x, y); if (!t) return;
    if ('marke' in t) { if (t.marke === 'tafel') this.faelle(); else if (t.marke === 'regal') this.regal(); else if (t.marke === 'tisch') { this.u.ui.w.klang('papier'); this.akten(); } return; }
    this.frei = false; const g = this.u.f.d.geloest, l = this.schlaeft ? IM_SCHLAF : g.kranich ? [...MIT_PIPS, ...IM_WINTER] : PLAUDER; await this.u.ui.sprich(saetze(l[this.n++ % l.length])); this.tisch();
  }
  /** The list of cases, one volume at a time. */
  faelle(winter = !!this.u.f.d.geloest.kranich) {
    const { u } = this, d = u.f.d, n = FAELLE.findIndex((f) => !d.geloest[f.id]), band = winter ? WINTER : HERBST; u.ui.w.klang('papier');
    const worte = band.filter((f) => f.kranich && d.geloest[f.id]).map((f) => f.kranich!.wort), stand = d.stand;
    const los = (id: string) => { const go = () => { u.ui.schliess(); u.ui.w.klang('papier'); this.los(id); }; if (stand && stand.id !== id && stand.auftakt) u.ui.frag('Anderen Fall öffnen?', `Der angefangene Fall „${FAELLE.find((f) => f.id === stand.id)!.titel}“ beginnt dann wieder von vorn.`, 'Fall öffnen', go); else go(); };
    const wahl = h('div.dd-baende', { role: 'tablist' }, ...([[false, 'Band 1', 'Herbst'], [true, 'Band 2', 'Winter']] as const).map(([w, a, b]) => knopf([h('small', null, a), h('strong', null, b)], () => { if (w !== winter) { u.ui.schliess(); this.faelle(w); } }, `dd-band${w === winter ? ' an' : ''}`, { role: 'tab', 'aria-selected': String(w === winter) })));
    const zuBand = winter && !d.geloest.kranich ? h('p.dd-tipp', null, 'Winter in Unterlaub beginnt, sobald der erste Band gelöst ist.') : null;
    u.ui.blatt('faelle', 'Die Fälle', [wahl, zuBand, h('div.dd-tafel', null, ...band.map((f) => {
      const i = FAELLE.indexOf(f);
      const g = d.geloest[f.id], zu = n >= 0 && i > n, ort = foto(f), mitte = f.stellen.find((s) => s.ort === ort)!.at[0];
      return knopf([h('i.dd-foto', { style: zu ? null : `background-image: url("${bild.raum(ort)}"); background-position: ${Math.round(((mitte + 9) / 18) * 40)}% 100%`, 'aria-hidden': 'true' }, zu ? '?' : null), h('span', null, h('small', null, `Fall ${i + 1}`), h('strong', null, zu ? 'Noch verschlossen' : f.titel), zu ? null : g ? pfoten(g.pfoten) : h('em', null, stand?.id === f.id ? 'Angefangen' : 'Neu'))], () => los(f.id), 'dd-polaroid', { disabled: zu });
    })), worte.length ? h('div.dd-kraniche', null, ding(winter ? 'flicken' : 'kranich', 'mittel'), h('p', null, h('small', null, winter ? 'Gestrickte Flicken' : 'Papierkraniche'), h('strong', null, winter ? worte.map((w) => w.split(' ').at(-1)).join(', ') : worte.join(' ') + (worte.length < 7 ? ' …' : '')))) : null], () => {});
  }
  regal() {
    const { u } = this, d = u.f.d; u.ui.w.klang('papier'); const kachel = (x: Ding, name: string, da: boolean, wie: string) => h(da ? 'div.dd-kachel' : 'div.dd-kachel.fehlt', null, ding(x, 'mittel'), h('span', null, da ? name : wie));
    u.ui.blatt('regal', 'Das Regal', [h('h3', null, 'Andenken'), h('div.dd-gitter', null, ...FAELLE.map((f, i) => kachel(f.andenken.ding, f.andenken.name, !!d.geloest[f.id], `Fall ${i + 1}`))), h('h3', null, `Einrichtung · ${u.f.rang}`), h('div.dd-gitter', null, ...EINRICHTUNG.map((e) => kachel(e.ding, e.name, d.krumen >= e.ab, `${e.ab} Krümel`))), h('p.dd-tipp', null, `${d.krumen} Krümel gesammelt. Krümel gibt es für jedes Rätsel in den Krümelakten.`)], () => {});
  }
}
