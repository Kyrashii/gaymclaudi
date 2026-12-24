import { FAELLE } from '../faelle';
import { EINRICHTUNG } from '../fortschritt';
import { saetze } from '../sim/akte';
import type { Ding } from '../sim/dinge';
import type { Punkt } from '../sim/typen';
import { bild } from '../view/bilder';
import { ding, h, knopf, pfoten } from '../ui/bits';
import type { Umfeld } from './ermittlung';

/** Eight places on the four boards of the office shelf. */
const REGAL: Punkt[] = [[5.05, 4.5, -3.3], [6.75, 4.5, -3.3], [5.05, 3.1, -3.3], [6.75, 3.1, -3.3], [5.05, 1.7, -3.3], [6.75, 1.7, -3.3], [5.05, 0.3, -3.3], [6.75, 0.3, -3.3]];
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

/** The agency: shelf with souvenirs, the pin board, and the way to every case. */
export class Amt {
  private n = Math.floor(Math.random() * 9); private zu = false; private frei = false;
  constructor(private u: Umfeld, private los: (id: string) => void, private akten: () => void) {}
  schliesse() { this.zu = true; }
  get ruht() { return this.frei; }
  get naechster() { return FAELLE.find((f) => !this.u.f.d.geloest[f.id]) ?? null; }
  async start() {
    const { u } = this, b = u.ui.w.buehne, d = u.f.d; u.lied('buero'); u.pausierbar(false);
    if (!(await b.gehe('buero', 'abend')) || this.zu) return; b.laternen = false; b.zeigePfeile = false; b.fotos = FAELLE.filter((f) => d.geloest[f.id]).map((f) => f.andenken.ding);
    b.stell('dachs', -2.4, 1.0); b.stell('daune', 0.2, 1.7, true); if (d.geloest.kranich) b.stell('pips', 2.4, 1.9, true).hut = true;
    b.sachen = [...FAELLE.map((f, i) => ({ f, i })).filter(({ f }) => d.geloest[f.id]).map(({ f, i }) => ({ ding: f.andenken.ding, at: REGAL[i], auf: 1, gross: 0.9 })), ...EINRICHTUNG.filter((e) => d.krumen >= e.ab).map((e) => ({ ding: e.ding, at: e.at, auf: 1 }))];
    b.marken = [{ id: 'tafel', at: [0.6, 5.3, -3.7], mass: [4.6, 2.9], rang: 1, neu: false }, { id: 'regal', at: [5.9, 3, -3.4], mass: [3.6, 6], rang: 1, neu: false }, { id: 'tisch', at: [0.6, 1.6, -2.2], mass: [5, 2], rang: 1, neu: false }];
    b.schau(-0.6, true); this.tisch();
  }
  tisch() {
    if (this.zu) return; const { u } = this, d = u.f.d, st = d.stand, n = st ? FAELLE.find((f) => f.id === st.id)! : this.naechster, offen = 3 - u.f.tag().fertig.length; this.frei = true; u.ui.w.buehne.spricht(null);
    u.ui.zeig('amt', h('h1.dd-schild', { 'aria-label': 'Dachs & Daune' }, h('span', null, 'Dachs'), h('small', null, '&'), h('span', null, 'Daune'), d.geloest.kranich ? h('em', null, '& Pips') : null),
      n ? knopf([h('small', null, `${st ? 'Weiter mit' : 'Neu:'} Fall ${FAELLE.indexOf(n) + 1}`), h('strong', null, n.titel), h('span', null, n.zeile)], () => { u.ui.w.klang('papier'); this.los(n.id); }, 'dd-haupt') : knopf([h('small', null, 'Alle acht Fälle gelöst'), h('strong', null, 'Rätsel des Tages'), h('span', null, offen ? `Noch ${offen} von 3 für heute` : 'Für heute alles geschafft!')], () => { u.ui.w.klang('papier'); this.akten(); }, 'dd-haupt'),
      h('div.dd-knoepfe', null, knopf([ding('plakat'), 'Alle Fälle'], () => this.faelle(), 'key quiet'), knopf([ding('keks'), 'Krümelakten', offen ? h('b.dd-punkt', { 'aria-label': `${offen} offen` }, String(offen)) : null], () => { u.ui.w.klang('papier'); this.akten(); }, 'key quiet')));
  }
  async tipp(x: number, y: number) {
    if (!this.frei || this.u.ui.offen) return; const t = this.u.ui.w.buehne.treffer(x, y); if (!t) return;
    if ('marke' in t) { if (t.marke === 'tafel') this.faelle(); else if (t.marke === 'regal') this.regal(); else if (t.marke === 'tisch') { this.u.ui.w.klang('papier'); this.akten(); } return; }
    this.frei = false; const l = this.u.f.d.geloest.kranich ? [...PLAUDER, ...MIT_PIPS] : PLAUDER; await this.u.ui.sprich(saetze(l[this.n++ % l.length])); this.tisch();
  }
  faelle() {
    const { u } = this, d = u.f.d, n = FAELLE.findIndex((f) => !d.geloest[f.id]); u.ui.w.klang('papier');
    const worte = FAELLE.filter((f) => f.kranich && d.geloest[f.id]).map((f) => f.kranich!.wort), stand = d.stand;
    const los = (id: string) => { const go = () => { u.ui.schliess(); u.ui.w.klang('papier'); this.los(id); }; if (stand && stand.id !== id && stand.auftakt) u.ui.frag('Anderen Fall öffnen?', `Der angefangene Fall „${FAELLE.find((f) => f.id === stand.id)!.titel}“ beginnt dann wieder von vorn.`, 'Fall öffnen', go); else go(); };
    u.ui.blatt('faelle', 'Die Fälle', [h('div.dd-tafel', null, ...FAELLE.map((f, i) => {
      const g = d.geloest[f.id], zu = n >= 0 && i > n, mitte = f.stellen[0].at[0];
      return knopf([h('i.dd-foto', { style: zu ? null : `background-image: url("${bild.raum(f.start)}"); background-position: ${Math.round(((mitte + 9) / 18) * 40)}% 100%`, 'aria-hidden': 'true' }, zu ? '?' : null), h('span', null, h('small', null, `Fall ${i + 1}`), h('strong', null, zu ? 'Noch verschlossen' : f.titel), zu ? null : g ? pfoten(g.pfoten) : h('em', null, stand?.id === f.id ? 'Angefangen' : 'Neu'))], () => los(f.id), 'dd-polaroid', { disabled: zu });
    })), worte.length ? h('div.dd-kraniche', null, ding('kranich', 'mittel'), h('p', null, h('small', null, 'Papierkraniche'), h('strong', null, worte.join(' ') + (worte.length < 7 ? ' …' : '')))) : null], () => {});
  }
  regal() {
    const { u } = this, d = u.f.d; u.ui.w.klang('papier'); const kachel = (x: Ding, name: string, da: boolean, wie: string) => h(da ? 'div.dd-kachel' : 'div.dd-kachel.fehlt', null, ding(x, 'mittel'), h('span', null, da ? name : wie));
    u.ui.blatt('regal', 'Das Regal', [h('h3', null, 'Andenken'), h('div.dd-gitter', null, ...FAELLE.map((f, i) => kachel(f.andenken.ding, f.andenken.name, !!d.geloest[f.id], `Fall ${i + 1}`))), h('h3', null, `Einrichtung · ${u.f.rang}`), h('div.dd-gitter', null, ...EINRICHTUNG.map((e) => kachel(e.ding, e.name, d.krumen >= e.ab, `${e.ab} Krümel`))), h('p.dd-tipp', null, `${d.krumen} Krümel gesammelt. Krümel gibt es für jedes Rätsel in den Krümelakten.`)], () => {});
  }
}
