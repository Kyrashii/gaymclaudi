import { pixelFont, type CreateGame } from '@kit';
import { alleKerzen, besitz, datum, frisch, gastVon, geber, gelegt, hat, heute, kerzen, kerzenFuer, meisterOffen, MEISTER, naechsterTeil, ortOffen, plaetze, SEEDS, teilKerzen, wurfVon, FREI, type Nacht, type Stand, type Wo } from './progress';
import { GROSS, GROSSE } from './sim/grosse';
import { Wuerfel } from './sim/karten';
import { nachtWurf } from './sim/nacht';
import { horoskop, POST } from './sim/orakel';
import { FINALE, nummer, ORTE, teilVon, type Geschenk } from './sim/orte';
import { meisterLegung, nachtLegung, reiseLegung, tagLegung } from './sim/plan';
import { ARTEN, type Art } from './sim/salon';
import type { Legung } from './sim/spiel';
import { LIEDER, spiel, type Lied, type Ton } from './sound';
import { animate, button, gemaelde, h, icon, kerzenReihe, pic, setClip, useAtlas } from './ui/bits';
import './ui/ui.css';
import { ATLAS, atlasUrl, Bild } from './view/bild';
import { Fx } from './view/fx';
import { karteBild, L, RUECKEN, rueckenBild } from './view/karten';
import { Ortbild } from './view/ort';
import { festBild, grosseBild, meisterBild, schicksalsBild } from './view/schicksal';
import { Salonbild, type Zugzeile } from './view/salon';
import { Tischbild, type Melder } from './view/tisch';
import { TUECHER, tuchMuster } from './view/tuch';

type Schirm = 'titel' | 'ort' | 'tisch' | 'salon';
type Kind = Node | string | null | false;
const HUETE: Record<string, string> = { omas: 'Omas Sternenhut', spitz: 'Huhus Spitzen\u00adhaube', doktor: 'Uhls Doktorhut', zylinder: 'Fracks Zweit\u00adzylinder', zauber: 'Abrakas Zauberhut', krone: 'Krokos Krone', sterne: 'Brumms Nachtmütze' };
const TUTORIAL = 'lehre';
/** Cards that every guest of the long night brings along. */
const NACHSCHUB = 9;

const create: CreateGame = async (ctx) => {
  const { view, input, audio } = ctx, [b] = await Promise.all([Bild.lade(view, ctx.canvas), pixelFont('Jersey', 14)]), fx = new Fx(b), save = ctx.save<Stand>('stand', frisch()), s = () => save.data;
  const layer = h('div.mm'), root = h('div.mm-in'); layer.append(root); ctx.ui.append(layer); useAtlas(ATLAS, atlasUrl, layer);
  let schirm: Schirm = 'titel', zeit = 0, schmutz = 0, lied: Lied | null = null, ort: Ortbild | null = null, tisch: Tischbild | null = null, salon: Salonbild | null = null, wo: Wo = { art: 'reise', n: 0 }, schleier = 1, toastT = 0, spaeter: { t: number; f: () => void }[] = [], lehre = '', ruhe = 0;
  const ton = (n: Ton, halb = 0) => spiel(audio, n, halb), song = (n: Lied) => { if (lied !== n) { lied = n; audio.play(LIEDER[n]); } }, schreib = () => { schmutz = 0; save.write(); }, warte = (t: number, f: () => void) => spaeter.push({ t, f });

  /* ------------------------------------------------------------ layer */
  const toastEl = h('div.mm-toast', { role: 'status', hidden: true }), basis = h('div'), deck = h('div'); root.append(basis, toastEl, deck);
  function toast(t: string, dauer = 2.4) { toastEl.textContent = t; const l = tisch?.luecke ?? 0, f = (b.s * view.css) / b.zoom; toastEl.style.bottom = l * f > 62 ? `${((b.h - tisch!.ort.kette.y + 9) * b.s * view.css) / b.zoom - (view.safe.bottom * view.css) / b.zoom}px` : ''; toastEl.style.top = toastEl.style.bottom ? 'auto' : ''; if (schirm === 'salon') { toastEl.style.top = 'auto'; toastEl.style.bottom = b.breit ? '8px' : '74px'; } toastEl.hidden = false; toastEl.style.animation = 'none'; void toastEl.offsetWidth; toastEl.style.animation = ''; toastT = dauer + t.length * 0.022; }
  const zu = () => { deck.replaceChildren(); ctx.pausable(schirm !== 'titel'); };
  const key = (label: Kind | Kind[], run: () => void, cls = '', props = {}) => button(`key ${cls}`, label, run, props);
  function auf(kids: (Kind | Kind[])[], o: { cls?: string; zu?: () => void } = {}) {
    toastEl.hidden = true; const c = h('div.mm-karte', { role: 'dialog' }, kids.flat()), d = h('div.mm-decke', null, c); if (o.cls) d.classList.add(...o.cls.split(' ')); input.release();
    if (o.zu) { const f = o.zu; c.prepend(button('mm-zu', icon('kreuz', '#5a4468', '#5a4468', 24), () => { ton('zu'); f(); }, { 'aria-label': 'Schließen' })); d.addEventListener('click', (e) => { if (e.target === d) { ton('zu'); f(); } }); }
    deck.replaceChildren(d); ctx.pausable(false); return c;
  }
  const mathildeBlatt = () => (s().hut === 'omas' ? 'mathilde' : `mathilde-${s().hut}`);
  /** Somebody talks, line by line. */
  function rede(zeilen: string[], fertig: () => void, wer = 'Mathilde', blatt = mathildeBlatt(), clip = 'redet') {
    let i = 0; const fig = pic(blatt, 1.5, clip, 'mm-redner'), text = h('span'), box = button('mm-rede', [h('b', null, wer), text, h('i.mm-weiter')], weiter), d = h('div.mm-decke.sanft', null, fig, box);
    function weiter() { if (i >= zeilen.length) { zu(); ton('zu'); fertig(); return; } text.textContent = zeilen[i++]; ton(wer === 'Mathilde' ? 'redet' : 'gast'); setClip(fig, clip); }
    d.addEventListener('click', (e) => { if (e.target === d || e.target === fig) weiter(); }); deck.replaceChildren(d); weiter();
  }
  const einmal = (id: string) => { if (s().gehoert.includes(id)) return false; s().gehoert.push(id); schmutz = 0.1; return true; };

  /* ------------------------------------------------------------ screens */
  let pauseWeg: (() => void)[] = [];
  function geh(z: Schirm) {
    schirm = z; input.release(); fx.leer(); zu(); toastEl.hidden = true; schleier = 1; spaeter = []; lehre = ''; pauseWeg.forEach((f) => f()); pauseWeg = []; if (z !== 'tisch') tisch = null; if (z !== 'salon') salon = null; if (z === 'tisch' || z === 'salon') ort = null;
    ctx.pausable(z !== 'titel'); basis.replaceChildren(); layer.dataset.schirm = z;
  }
  function lage() { b.layout(); layer.classList.toggle('breit', b.breit); root.style.setProperty('--zoom', String(b.zoom)); ort?.layout(); tisch?.layout(); salon?.layout(); if (schirm === 'ort') setzeGaeste(); }

  function titel() {
    geh('titel'); ort = new Ortbild(b, s().ort, s, true); song('titel'); const neu = !s().gehoert.includes('start0'), n = s().kerzen.filter(Boolean).length;
    basis.append(h('div.mm-titel', null, h('div.mm-logo', null, h('small', null, 'Madame'), 'Maulwurf'), h('p.mm-unter', null, 'Sie sieht fast nichts, aber die Zukunft sehr genau'),
      h('div.unten', null, key(neu ? 'Karten auf den Tisch!' : 'Weiterreisen', () => { ton('gross'); if (!neu) return reise(s().ort); basis.replaceChildren(); rede(ORTE[0].start, () => { einmal('start0'); reise(0); gespraech(0); }); }, 'gross'), h('p.mm-klein', null, neu ? 'Mit einem Finger, ohne Zeitdruck' : `${n} von 96 Schicksalen, ${alleKerzen(s())} Kerzen`))));
  }

  function reise(o: number) {
    geh('ort'); s().ort = o; schmutz = 0.1; ort = new Ortbild(b, o, s); song(o === 5 || o === 6 ? 'markt' : o === 3 || o === 7 ? 'abend' : 'reise'); ortRand();
    if (!s().gehoert.includes(`start${o}`)) rede(ORTE[o].start, () => { einmal(`start${o}`); });
  }
  const nav = (id: string, bild: Node, label: string, run: () => void, o: { neu?: boolean; zu?: string } = {}) => button(`mm-nav${o.neu ? ' neu' : ''}${o.zu ? ' zu' : ''}`, [bild, label], () => { if (o.zu) { ton('nein'); toast(o.zu); return; } ton('tap'); run(); }, { 'data-nav': id });
  function ortRand() {
    const st = s(), o = st.ort, w = (d: number) => { const z = o + d, offen = ortOffen(st, z); return z < 0 || z > 7 ? h('span.mm-pfeil') : button(`mm-pfeil${offen ? '' : ' zu'}${offen && !st.gehoert.includes(`start${z}`) ? ' neu' : ''}`, icon(offen ? (d < 0 ? 'links' : 'rechts') : 'schloss', '#5a4468', '#ffcf5a', 28), () => { if (!offen) { ton('nein'); toast(`Weiter geht es nach ${FREI} Legungen an diesem Ort.`); return; } ton('seite'); reise(z); }, { 'aria-label': d < 0 ? 'Zum vorigen Ort' : 'Zum nächsten Ort' }); };
    const fertig = st.kerzen.filter(Boolean).length, tagNeu = fertig >= 3 && !(heute() in st.tage), m = meisterOffen(st, o);
    basis.replaceChildren(
      h('div.mm-kopf', null, w(-1), h('div.mm-ortname', null, h('b', null, ORTE[o].name), h('small', null, `${gelegt(st, o)} von 12 gelegt`, icon('kerze', '#ff9a3c', '#fff2b8', 15, '#ff8fb0'), `${kerzen(st, o)}`)), w(1)),
      ...ORTE[o].gaeste.map((g, i) => { const t = naechsterTeil(st, o, i); return button('mm-gast', h('span', null, h('b', null, g.name), h('span.mm-punkte', null, [0, 1, 2].map((k) => h(teilKerzen(st, o, i, k) ? 'i.an' : k === t ? 'i.jetzt' : 'i')))), () => { ton('gast'); gespraech(i); }, { 'data-gast': i }); }),
      button(`mm-wagen${m ? '' : ' zu'}${m && !st.meister[o] ? ' neu' : ''}`, m ? [h('b', null, 'Meisterlegung'), kerzenReihe(st.meister[o], 16)] : [icon('schloss', '#fff3df', '#5a4468', 16), h('span', null, `${kerzen(st, o)}/${MEISTER}`), icon('kerze', '#ff9a3c', '#fff2b8', 16, '#ff8fb0')], () => { if (!m) { ton('nein'); toast(`Mit ${MEISTER} Kerzen von diesem Ort holt Mathilde die Meisterlegung heraus.`); return; } ton('tap'); meisterKarte(); }, { 'data-nav': 'meister' }),
      h('div.mm-leiste', null,
        nav('buch', pic('d-buch', 0.8), 'Buch', () => buch(o)), nav('tasche', pic('d-korb', 0.8), 'Tasche', () => tasche('gross'), { neu: st.gross.length < Math.min(plaetze(st), besitz(st).length) }),
        nav('tag', pic('d-sonne', 0.8), 'Heute', () => tageskarte(heute()), { neu: tagNeu, zu: fertig < 3 ? 'Nach drei Legungen verrät dir Mathilde jeden Tag dein Horoskop.' : '' }),
        nav('nacht', pic('d-laterne', 0.8), 'Nacht', nachtKarte, { zu: ortOffen(st, 1) ? '' : 'Die Lange Nacht beginnt, sobald der Froschteich offen ist.' }), nav('salon', gemaelde(karteBild(b, 39, L), 0.62), 'Salon', salonListe)));
    setzeGaeste();
  }
  /** The buttons lie over the painted guests. */
  function setzeGaeste() {
    if (!ort) return; const f = (b.s * view.css) / b.zoom, safeL = (view.safe.left * view.css) / b.zoom, safeT = (view.safe.top * view.css) / b.zoom, setz = (e: HTMLElement | null, x: number, y: number) => { if (e) { e.style.left = `${x * f - safeL}px`; e.style.top = `${y * f - safeT}px`; } };
    basis.querySelectorAll<HTMLElement>('.mm-gast').forEach((e, i) => setz(e, ort!.gast[i].x, ort!.gast[i].y)); setz(basis.querySelector('.mm-wagen'), ort.wagen.x, ort.wagen.y);
  }

  /* ------------------------------------------------------------ before a table */
  const figurZeile = (blatt: string, clip: string, kopf: string, text: string) => h('div.mm-spricht', null, pic(blatt, blatt.startsWith('mathilde') ? 1.02 : 1.25, clip), h('div.mm-blase', null, h('b', null, kopf), h('p', null, text)));
  const mitZeile = (weiter: () => void) => { const da = besitz(s()); return da.length ? button('mm-mit', [h('span', null, s().gross.length ? 'Mit dabei:' : 'Große Karte mitnehmen?'), ...s().gross.map((g) => gemaelde(grosseBild(b, g), 0.42))], () => { ton('tap'); tasche('gross', weiter); }) : null; };
  function gespraech(gast: number, teil = Math.min(2, naechsterTeil(s(), s().ort, gast))) {
    const st = s(), o = st.ort, g = ORTE[o].gaeste[gast], n = nummer(o, gast, teil), t = g.teile[teil], schon = st.kerzen[n], offen = st.lauf?.wo.art === 'reise' && st.lauf.wo.n === n, zeig = () => gespraech(gast, teil);
    auf([h('div.mm-teile', null, [0, 1, 2].map((k) => { const geht = k <= naechsterTeil(st, o, gast); return button(`mm-teil${k === teil ? ' an' : ''}${geht ? '' : ' zu'}`, [`${k + 1}. Frage`, geht ? kerzenReihe(teilKerzen(st, o, gast, k), 15) : icon('schloss', '#8d7466', '#fff6e2', 16)], () => { if (!geht) { ton('nein'); return; } ton('tap'); gespraech(gast, k); }); })),
      figurZeile(`g-${g.id}`, schon ? 'froh' : 'frage', g.name, schon ? t.folge : t.frage), mitZeile(zeig),
      key(offen ? 'Weiterlegen' : schon ? 'Nochmal legen' : 'Karten legen', () => { ton('zieh'); lege({ art: 'reise', n }); }, 'gross', { 'data-tu': 'legen' })], { zu });
  }
  function meisterKarte() {
    const o = s().ort, m = ORTE[o].meister; auf([h('h2', null, m.name), s().meister[o] ? gemaelde(meisterBild(b, o), 1.35, 'rahmen') : figurZeile(mathildeBlatt(), 'redet', 'Mathilde', 'Diese Legung hat Oma nur ganz selten gemacht. Dahinter klemmt eine Postkarte!'), s().meister[o] ? h('p.mm-post', null, POST[o]) : null, mitZeile(meisterKarte), key(s().meister[o] ? 'Nochmal legen' : 'Karten legen', () => { ton('zieh'); lege({ art: 'meister', n: o }); }, 'gross', { 'data-tu': 'legen' })], { zu });
  }

  /* ------------------------------------------------------------ the table */
  const legungVon = (w: Wo): Legung => { const x = w.art === 'nacht' ? null : wurfVon(s(), w); return w.art === 'reise' ? reiseLegung(w.n, x!) : w.art === 'meister' ? meisterLegung(w.n, x!) : w.art === 'tag' ? tagLegung(w.n, x!) : nachtLegung(s().nacht.lauf!.seed, w.n, s().nacht.lauf!.wurf); };
  const gleich = (a: Wo, c: Wo) => a.art === c.art && a.n === c.n;
  const melder: Melder = {
    ton, tick: (k) => ctx.haptic(k), sag: (t) => toast(t), geaendert: () => { ruhe = 0; if (lehre) toastT = Math.min(toastT, 0.2); leiste(); if (tisch && !tisch.vorbei) { const l = s().lauf; if (l) { l.zuege = tisch.zuege; l.geholfen = tisch.geholfen; } schmutz = 0.4; } },
    fertig: (rest, kette) => { if (schirm === 'salon') return salonFertig(); ergebnis(rest, kette); }, still: () => stillKarte(),
  };
  const gastBlatt = (w: Wo) => (w.art === 'reise' ? `g-${gastVon(w.n).id}` : w.art === 'nacht' ? `g-${nachtGast(w.n)}` : 'g-hirsch');
  function lege(w: Wo) {
    const st = s(), alt = st.lauf && gleich(st.lauf.wo, w) ? st.lauf : null, nacht = w.art === 'nacht' ? st.nacht.lauf : null; geh('tisch'); wo = w; if (nacht && nacht.wurf < 0) nacht.wurf = nachtWurf(nacht.seed, w.n, nacht.gross, nacht);
    const gross = alt?.gross ?? nacht?.gross ?? st.gross.slice(0, plaetze(st)); st.lauf = alt ?? { wo: w, wurf: st.wurf[w.art + w.n] ?? 0, zuege: [], gross: [...gross], geholfen: false };
    tisch = new Tischbild(b, fx, melder, legungVon(w), gross, { ruecken: st.ruecken, tuch: st.tuch, gast: gastBlatt(w), land: ORTE[w.art === 'reise' ? teilVon(w.n).ort : w.art === 'meister' ? w.n : w.art === 'nacht' ? 3 : st.ort].id }, { zuege: st.lauf.zuege, start: nacht ? { zieh: nacht.zieh, kekse: nacht.kekse } : undefined }); tisch.geholfen = st.lauf.geholfen;
    if (tisch.vorbei || tisch.stand.fertig) { st.lauf = null; return lege(w); }
    song('tisch'); schmutz = 0.1; tischRand(); pauseWeg = [ctx.pauseAction('Tisch verlassen', () => verlasse()), ctx.pauseAction('Neu legen', () => neuLegen(false))];
    const o = w.art === 'reise' ? teilVon(w.n).ort : w.art === 'meister' ? w.n : -1; if (o >= 0 && !st.gehoert.includes(`regel${o}`)) { if (w.n === 0 && w.art === 'reise') { lehre = 'da'; ruhe = 2; } else { warte(1.2, () => toast(ORTE[o].regel, 5)); } einmal(`regel${o}`); } else if (w.n === 0 && w.art === 'reise' && !st.kerzen[0]) { lehre = 'da'; ruhe = 2; }
  }
  const verlasse = () => { schreib(); reise(s().ort); if (wo.art === 'nacht') nachtKarte(); };
  function neuLegen(andere: boolean) { const st = s(); if (andere) { const k = wo.art + wo.n; st.wurf[k] = ((st.wurf[k] ?? 0) + 1) % 3; } st.lauf = null; lege(wo); }
  function tischRand() {
    const st = s(), w = wo, g = w.art === 'reise' ? gastVon(w.n) : null, name = g ? g.name : w.art === 'meister' ? ORTE[w.n].meister.name : w.art === 'tag' ? datum(w.n) : `${w.n + 1}. Gast der Nacht`;
    const wf = w.art === 'nacht' ? null : wurfVon(st, w), bild = gastBlatt(w);
    basis.replaceChildren(h('div.mm-oben', null, button('mm-rund', icon('tuer'), () => { ton('zu'); verlasse(); }, { 'aria-label': 'Tisch verlassen' }), h('div.mm-schild', null, h('span.mm-kopfbild', null, pic(bild, 0.8, 'idle')), h('div', null, h('b', null, name), wf ? h('div.mm-ziel', null, [0, wf[2], wf[3]].map((z, i) => h('span', { 'data-ziel': i }, icon('kerze', '#ff9a3c', '#fff2b8', 20, '#ff8fb0'), i ? `${z}` : ''))) : h('small', null, `Bestmarke: ${st.nacht.beste}`)))),
      h('div.mm-unten', null)); leiste();
  }
  /** Buttons are only rebuilt when something on them changes, a rebuilt button swallows a tap. */
  let leisteWar = '';
  function leiste() {
    const e = basis.querySelector('.mm-unten'); if (!e) { leisteWar = ''; return; }
    if (schirm === 'salon') { const q = salon!; const war = `s${q.kannZurueck}${q.p.zuege}`; if (e.childElementCount && war === leisteWar) return; leisteWar = war; basis.querySelector('.mm-zuege')!.textContent = q.p.zuege === 1 ? '1 Zug' : `${q.p.zuege} Züge`; const a = [...e.children] as HTMLButtonElement[]; if (a.length) { a[0].disabled = !q.kannZurueck; return; } e.replaceChildren(tat('zurueck', 'zurueck', 'Zurück', () => q.zurueck(), !q.kannZurueck), tat('tipp', 'tipp', 'Tipp', () => q.tipp()), tat('neu', 'neu', 'Neu', neuesSpiel)); return; }
    const t = tisch!, nacht = wo.art === 'nacht' ? s().nacht.lauf : null, aktiv = t.gross.filter((g) => GROSS[g].mal), war = JSON.stringify([t.kannZurueck, nacht?.zurueck, aktiv.map((g) => t.s.mal[g]), t.ziel, t.geholfen, wo]); if (wo.art !== 'nacht') { const w = wurfVon(s(), wo), r = t.stand.rest; basis.querySelectorAll<HTMLElement>('[data-ziel]').forEach((x, i) => x.classList.toggle('aus', i > 0 && (r < w[i + 1] || (i === 2 && t.geholfen)))); }
    if (e.childElementCount && war === leisteWar) return; leisteWar = war;
    e.replaceChildren(tat('zurueck', 'zurueck', nacht ? `Zurück ${nacht.zurueck}` : 'Zurück', () => { if (nacht) { if (!nacht.zurueck) return; nacht.zurueck--; } t.zurueck(); }, !t.kannZurueck || nacht?.zurueck === 0), nacht ? null! : tat('tipp', 'tipp', 'Tipp', tippFrage), ...t.gross.map((id) => button(`mm-gross${t.ziel === id ? ' an' : ''}${GROSS[id].mal && !t.s.mal[id] ? ' leer' : ''}`, [gemaelde(grosseBild(b, id), 0.6), GROSS[id].mal ? h('b', null, t.s.mal[id]) : null], () => { if (!GROSS[id].mal || !t.s.mal[id]) { ton('tap'); toast(`${GROSS[id].name}: ${GROSS[id].text}`, 3); return; } if (einmal(`g${id}`)) { ton('tap'); toast(`${GROSS[id].text} Nochmal tippen zum Ausspielen.`, 4); return; } t.grosse(id); }, { 'aria-label': GROSS[id].name, 'data-gross': id })));
    [...e.childNodes].forEach((x) => { if (x.nodeType === 3) x.remove(); });
  }
  const tat = (id: string, bild: string, label: string, run: () => void, aus = false) => button('mm-tat', [icon(bild), label], run, { 'data-tu': id, disabled: aus });
  let gefragt = 0;
  function tippFrage() { const t = tisch!; if (!t.geholfen && zeit - gefragt > 6) { gefragt = zeit; ton('tap'); toast('Mit Tipp gibt es höchstens zwei Kerzen. Nochmal tippen, wenn du magst.', 3); return; } t.tipp(); leiste(); const l = s().lauf; if (l) l.geholfen = true; }
  function stillKarte() {
    if (!tisch || deck.childElementCount) return; const nacht = wo.art === 'nacht' ? s().nacht.lauf : null, kann = nacht ? nacht.zurueck > 0 : true, da = tisch.stand.da;
    auf([figurZeile(mathildeBlatt(), 'redet', 'Die Karten schweigen', da === 1 ? 'Nur noch eine einzige! Vielleicht haben wir vorhin etwas übersehen. Ich ganz bestimmt.' : `Noch ${da} Karten, und keine passt. Das macht nichts. Die Zukunft lässt sich gern zweimal bitten.`),
      kann ? key(nacht ? `Einen Zug zurück (${nacht.zurueck})` : 'Einen Zug zurück', () => { zu(); if (nacht) nacht.zurueck--; tisch!.zurueck(); }, 'gross') : null, nacht ? key('Die Nacht beenden', nachtEnde, 'quiet') : [key('Gleiche Karten nochmal', () => neuLegen(false), 'quiet'), wo.art === 'tag' ? null : key('Andere Karten geben', () => neuLegen(true), 'quiet')]], { cls: 'unten' });
  }

  /* ------------------------------------------------------------ what the cards say */
  function ergebnis(rest: number, kette: number) {
    const st = s(), t = tisch!, z = st.zahlen; z.tische++; z.karten += t.tisch.platz.length; z.kette = Math.max(z.kette, kette); z.kekse += t.zuege.filter((x) => x === 'k').length; const w = wo; st.lauf = null; if (w.art === 'nacht') return nachtWeiter();
    const k = kerzenFuer(rest, wurfVon(st, w), t.geholfen), feld = w.art === 'reise' ? st.kerzen : w.art === 'meister' ? st.meister : null, erst = feld ? !feld[w.n] : !(w.n in st.tage), vorOrt = w.art === 'reise' ? ortOffen(st, teilVon(w.n).ort + 1) : true, vorMeister = w.art === 'reise' ? meisterOffen(st, teilVon(w.n).ort) : true;
    if (feld) feld[w.n] = Math.max(feld[w.n], k); else st.tage[w.n] = Math.max(st.tage[w.n] ?? 0, k); schreib();
    const reihe = h('div.mm-lohn', null, [0, 1, 2].map((i) => h('span', { '--i': i }, i < k ? icon('kerze', '#ff9a3c', '#fff2b8', 44, '#ff8fb0') : icon('kerze', '#0000', '#0000', 44, '#cbb8a4')))); for (let i = 0; i < k; i++) warte(0.9 + i * 0.28, () => ton('kerze', i * 4)); ton('orakel');
    const zahl = h('p.mm-klein2', null, `${rest} übrig, längste Kette ${kette}`);
    if (w.art === 'tag') { return void auf([h('h2', null, datum(w.n)), reihe, horoskopText(w.n), zahl, key('Danke, Mathilde', () => { ton('tap'); reise(st.ort); tageskarte(w.n); }, 'gross')], { cls: 'ergebnis' }); }
    if (w.art === 'meister') { return void auf([h('h2', null, ORTE[w.n].meister.name), gemaelde(meisterBild(b, w.n), 1.5, 'rahmen dreh'), reihe, h('p.mm-post', null, POST[w.n]), key('Weiter', () => { ton('tap'); reise(w.n); if (erst && st.meister.every(Boolean)) geschenkKarte({ art: 'ruecken', id: 'gold' }, 'Oma Ottilie', 'Hinter der letzten Postkarte klebte ein ganzer Satz Kartenrücken. Aus echtem Goldpapier. Fast.', () => {}); }, 'gross')], { cls: 'ergebnis' }); }
    const { ort: o, gast, teil } = teilVon(w.n), g = ORTE[o].gaeste[gast], x = g.teile[teil];
    const danach = () => {
      ton('tap'); reise(o); ort!.freu(gast); const kette2: ((f: () => void) => void)[] = [];
      if (erst && teil === 2) kette2.push((f) => geschenkKarte(g.geschenk, g.name, g.dank, f));
      if (erst && g.id === 'hirsch' && teil === 2) kette2.push(finale); if (!vorOrt && ortOffen(st, o + 1)) kette2.push((f) => rede(ORTE[o].ende, () => { if (o + 1 === 2 || o + 1 === 5) toast(`Ab jetzt dürfen ${plaetze(st)} Große Karten mit an den Tisch.`, 4); f(); }));
      else if (!vorMeister && meisterOffen(st, o)) kette2.push((f) => { toast('Die Meisterlegung dieses Ortes ist offen!', 3); f(); });
      const los = () => { const f = kette2.shift(); if (f) f(los); else ortRand(); }; los();
    };
    auf([gemaelde(schicksalsBild(b, w.n), 1.5, `rahmen dreh${k === 3 ? ' gold' : ''}`), reihe, h('p.mm-orakel', null, `„${x.orakel}“`), h('p.mm-folge', null, x.folge), zahl, h('div.mm-paar', null, key('Nochmal', () => { ton('zieh'); lege(w); }, 'quiet'), key('Weiter', danach, 'gross', { 'data-tu': 'weiter' }))], { cls: 'ergebnis' });
  }
  const NAME = { gross: 'Eine Große Karte', ruecken: 'Neue Kartenrücken', tuch: 'Ein neues Tischtuch', hut: 'Ein neuer Hut' };
  const lohnBild = (g: Geschenk, z = 1) => (g.art === 'gross' ? gemaelde(grosseBild(b, g.id), z * 1.3, 'glanz') : g.art === 'ruecken' ? gemaelde(rueckenBild(g.id, L), z * 1.5) : g.art === 'tuch' ? gemaelde(tuchMuster(g.id), z * 1.5) : pic(`mathilde-${g.id}`, z * 1.1, 'froh'));
  const lohnName = (g: Geschenk) => (g.art === 'gross' ? GROSS[g.id].name : g.art === 'ruecken' ? RUECKEN[g.id].name : g.art === 'tuch' ? TUECHER[g.id].name : HUETE[g.id]);
  function geschenkKarte(g: Geschenk, von: string, dank: string, fertig: () => void) {
    ton('geschenk'); fx.jubel(40); ctx.haptic('cheer'); const st = s(), an = () => { if (g.art === 'gross') { if (!st.gross.includes(g.id)) { st.gross.push(g.id); st.gross = st.gross.slice(-plaetze(st)); } } else st[g.art] = g.id; schmutz = 0.1; };
    auf([h('small.mm-klein2', null, NAME[g.art]), h('h2', null, lohnName(g)), h('div.mm-geschenk', null, lohnBild(g)), g.art === 'gross' ? h('p', null, GROSS[g.id].text) : null, h('p.mm-orakel', null, `${von}: „${dank}“`), key(g.art === 'gross' ? 'Mitnehmen' : g.art === 'hut' ? 'Aufsetzen' : 'Gleich benutzen', () => { an(); ton('leg'); zu(); fertig(); }, 'gross', { 'data-tu': 'nehmen' }), key('In die Tasche', () => { ton('zu'); zu(); fertig(); }, 'quiet')], { cls: 'geschenk' });
  }
  function finale(fertig: () => void) {
    song('titel'); fx.jubel(120); let i = 0; const text = h('p.mm-orakel', null, FINALE[0]), knopf = key('Weiter', () => { i++; ton(i === 3 ? 'redet' : 'seite'); if (i < FINALE.length) { text.textContent = FINALE[i]; if (i === FINALE.length - 1) knopf.textContent = 'Danke, Oma'; } else { einmal('finale'); schreib(); zu(); fertig(); } }, 'gross');
    auf([gemaelde(festBild(b), 0.98, 'rahmen gold'), text, knopf], { cls: 'ergebnis' });
  }

  /* ------------------------------------------------------------ book and bag */
  function buch(o: number) {
    const st = s(), b0 = (d: number) => button('mm-pfeil', icon(d < 0 ? 'links' : 'rechts', '#5a4468', '#5a4468', 26), () => { ton('seite'); buch((o + d + 8) % 8); }, { 'aria-label': d < 0 ? 'Zurückblättern' : 'Weiterblättern' }), offen = ortOffen(st, o);
    const seite = (n: number) => { const k = st.kerzen[n]; return button(`mm-blatt${k ? '' : ' leer'}${k === 3 ? ' gold' : ''}`, k ? [gemaelde(schicksalsBild(b, n)), kerzenReihe(k, 13)] : [h('i', null, '?')], () => { if (!k) { ton('nein'); toast(offen ? 'Dieses Schicksal liegt noch in den Karten.' : 'So weit ist der Wagen noch nicht gefahren.'); return; } ton('seite'); gross(n); }); };
    const gross = (n: number) => { const t = teilVon(n), g = ORTE[t.ort].gaeste[t.gast], x = g.teile[t.teil]; auf([gemaelde(schicksalsBild(b, n), 1.5, `rahmen${st.kerzen[n] === 3 ? ' gold' : ''}`), h('p.mm-klein2', null, `${g.name}: „${x.frage}“`), h('p.mm-orakel', null, `„${x.orakel}“`), h('p.mm-folge', null, x.folge), key('Zurück zum Buch', () => { ton('seite'); buch(o); }, 'gross')], { zu: () => buch(o) }); };
    auf([h('div.mm-blaettern', null, b0(-1), h('h2', null, h('small', null, 'Schicksalsbuch'), ORTE[o].name), b0(1)), h('div.mm-seiten', null, [0, 1, 2, 3].flatMap((g) => [0, 1, 2].map((t) => seite(nummer(o, g, t))))), st.meister[o] ? button('mm-postkarte', [gemaelde(meisterBild(b, o), 0.36), 'Omas Postkarte lesen'], () => { ton('seite'); auf([gemaelde(meisterBild(b, o), 1.35, 'rahmen'), h('p.mm-post', null, POST[o]), key('Zurück zum Buch', () => { ton('seite'); buch(o); }, 'gross')], { zu: () => buch(o) }); }) : null, st.gehoert.includes('finale') && o === 7 ? button('mm-postkarte', [gemaelde(festBild(b), 0.2), 'Der letzte Abend'], () => { ton('seite'); finale(() => { buch(o); }); }) : null], { zu, cls: 'gross' });
  }
  type Fach = 'gross' | 'ruecken' | 'tuch' | 'hut';
  function tasche(fach: Fach, weiter: (() => void) | null = null) {
    const st = s(), f = weiter ?? (() => { zu(); if (schirm === 'ort') ortRand(); }), info = h('p.mm-info', null, fach === 'gross' ? `Bis zu ${plaetze(st)} ${plaetze(st) === 1 ? 'Große Karte darf' : 'Große Karten dürfen'} mit an den Tisch.` : 'Such dir etwas Schönes aus.');
    const ids = fach === 'gross' ? GROSSE.map((g) => g.id) : fach === 'ruecken' ? Object.keys(RUECKEN) : fach === 'tuch' ? Object.keys(TUECHER) : Object.keys(HUETE);
    const teil = (id: string) => {
      const da = hat(st, fach, id), an = fach === 'gross' ? st.gross.includes(id) : st[fach] === id, q = geber(fach, id), bild = fach === 'gross' ? grosseBild(b, id) : fach === 'ruecken' ? rueckenBild(id, L) : fach === 'tuch' ? tuchMuster(id) : null, name = fach === 'hut' ? HUETE[id] : lohnName({ art: fach, id });
      return button(`mm-ding${an ? ' an' : ''}${da ? '' : ' zu'}`, [da || fach === 'hut' ? (bild ? gemaelde(bild, fach === 'gross' ? 0.95 : 1) : pic(id === 'omas' ? 'mathilde' : `mathilde-${id}`, 0.62, '', da ? '' : 'dark')) : h('span.mm-leer', null, icon('schloss', '#b8a08c', '#fff6e2', 24)), h('small', null, name)], () => {
        if (!da) { ton('nein'); info.textContent = id === 'gold' ? 'Für alle acht Meisterlegungen.' : q && ortOffen(st, q.ort) ? `Das hat ${q.von} (${ORTE[q.ort].name}).` : 'Das wartet weiter vorn auf der Reise.'; return; }
        if (fach === 'gross') { if (an) st.gross = st.gross.filter((x) => x !== id); else { st.gross.push(id); st.gross = st.gross.slice(-plaetze(st)); } } else st[fach] = id; ton(an ? 'zu' : 'leg'); schmutz = 0.1; const y = deck.querySelector('.mm-dinge')?.scrollTop ?? 0; tasche(fach, weiter); const e = deck.querySelector('.mm-dinge'); if (e) e.scrollTop = y; if (fach === 'gross') deck.querySelector('.mm-info')!.textContent = `${GROSS[id].name}: ${GROSS[id].text}`;
      }, { 'data-ding': id });
    };
    auf([h('h2', null, 'Mathildes Tasche'), weiter ? null : h('div.mm-reiter', null, ([['gross', 'Große Karten'], ['ruecken', 'Rücken'], ['tuch', 'Tücher'], ['hut', 'Hüte']] as [Fach, string][]).map(([id, l]) => button(id === fach ? 'an' : '', l, () => { ton('tap'); tasche(id); }))), info, h('div.mm-dinge', null, ids.map(teil)), weiter ? key('Fertig', () => { ton('tap'); weiter(); }, 'gross') : null], { zu: f, cls: 'gross' });
  }

  /* ------------------------------------------------------------ day, night, salon */
  const horoskopText = (tag: number) => { const o = horoskop(tag); return h('div.mm-horoskop', null, o.text.map((t) => h('p', null, t)), h('small', null, `Glückskarte: ${['', 'das Ass', 'die Zwei', 'die Drei', 'die Vier', 'die Fünf', 'die Sechs', 'die Sieben', 'die Acht', 'die Neun', 'die Zehn', 'der Bube', 'die Dame', 'der König'][o.zahl]}. Glücksbringer: ${o.ding}.`)); };
  function tageskarte(tag: number) {
    const st = s(), k = st.tage[tag], jetzt = heute(), woche = Array.from({ length: 7 }, (_, i) => jetzt - 6 + i); let folge = 0; const da = jetzt in st.tage; for (let t = da ? jetzt : jetzt - 1; t in st.tage; t--) folge++;
    auf([h('h2', null, h('small', null, 'Karte des Tages'), datum(tag)), h('div.mm-woche', null, woche.map((t) => button(`${t === tag ? 'an' : ''}${t in st.tage ? ' da' : ''}`, [h('b', null, datum(t).split('.')[0]), t in st.tage ? icon('kerze', '#ff9a3c', '#fff2b8', 16, '#ff8fb0') : h('i')], () => { ton('tap'); tageskarte(t); }))), k ? [kerzenReihe(k, 24), horoskopText(tag)] : figurZeile(mathildeBlatt(), 'redet', 'Mathilde', tag === jetzt ? 'Räum den Tisch ab, dann sage ich dir, was der Tag vorhat.' : 'Der Tag ist schon vorbei. Aber hinterher weiß man es sowieso besser.'), folge > 1 ? h('p.mm-klein2', null, `${folge} Tage in Folge`) : null, mitZeile(() => tageskarte(tag)), key(k ? 'Nochmal legen' : st.lauf && gleich(st.lauf.wo, { art: 'tag', n: tag }) ? 'Weiterlegen' : 'Karten legen', () => { ton('zieh'); lege({ art: 'tag', n: tag }); }, 'gross', { 'data-tu': 'legen' })], { zu: () => { zu(); ortRand(); } });
  }
  const ALLE = ORTE.flatMap((o) => o.gaeste.map((g) => g.id)), nachtGast = (n: number) => ALLE[new Wuerfel((s().nacht.lauf?.seed ?? 1) + n * 31).int(32)];
  function nachtKarte() {
    const n = s().nacht, l = n.lauf; auf([h('h2', null, 'Die Lange Nacht'), figurZeile(mathildeBlatt(), 'redet', 'Mathilde', l ? `${l.runde === 1 ? 'Ein Gast war' : `${l.runde} Gäste waren`} schon da, und draußen steht noch jemand.` : 'Einmal im Jahr bleibt der Wagen die ganze Nacht offen. Gut, zweimal. Na schön, sooft du willst.'), h('p.mm-info', null, 'Ein Gast nach dem anderen. Was im Stapel übrig bleibt, nimmst du mit. Nach jedem Gast schenkt dir jemand etwas.'), n.beste ? h('p.mm-klein2', null, `Bestmarke: ${n.beste} ${n.beste === 1 ? 'Gast' : 'Gäste'}`) : null, key(l ? 'Weiter' : 'Licht an!', () => { ton('zieh'); if (!l) { n.lauf = { seed: Math.floor(Math.random() * 1e9), runde: 0, wurf: -1, zieh: 15, kekse: 1, zurueck: 5, gross: [], wahl: false }; s().lauf = null; } const q = n.lauf!; if (q.wahl) return nachtWahl(q); lege({ art: 'nacht', n: q.runde }); }, 'gross', { 'data-tu': 'legen' }), l ? key('Neue Nacht', nachtEnde, 'quiet') : null], { zu });
  }
  function nachtWeiter() { const n = s().nacht, l = n.lauf!, t = tisch!; l.zieh = Math.min(26, t.s.stapel.length - t.s.pos + NACHSCHUB); l.kekse = Math.min(5, t.s.kekse); l.runde++; l.wurf = -1; l.wahl = true; n.beste = Math.max(n.beste, l.runde); schreib(); nachtWahl(l); }
  function nachtWahl(l: Nacht) {
    const w = new Wuerfel(l.seed + l.runde * 17), gaben = w.misch(['karten', 'keks', 'zurueck', ...w.misch(GROSSE.map((g) => g.id).filter((g) => !l.gross.includes(g))).slice(0, l.gross.length < 3 ? 3 : 0)]).slice(0, 3);
    const B: Record<string, [string, string, () => Node]> = { karten: ['Fünf Karten', 'Mehr im Stapel.', () => gemaelde(rueckenBild(s().ruecken, L), 1)], keks: ['Zwei Glückskekse', 'Passen auf alles.', () => pic('d-keks', 1.3)], zurueck: ['Drei Schritte', 'So oft darfst du mehr zurück.', () => icon('zurueck', '#5a4468', '#5a4468', 46)] };
    ton('geschenk'); auf([h('h2', null, h('small', null, `${l.runde}. Gast ist glücklich`), 'Such dir etwas aus'), h('div.mm-gaben', null, gaben.map((g) => { const [name, text, bild] = B[g] ?? [GROSS[g].name, GROSS[g].text, () => gemaelde(grosseBild(b, g), 0.85)]; return button('mm-gabe', [h('span', null, bild()), h('div', null, h('b', null, name), h('small', null, text))], () => { if (g === 'karten') l.zieh = Math.min(30, l.zieh + 5); else if (g === 'keks') l.kekse = Math.min(5, l.kekse + 2); else if (g === 'zurueck') l.zurueck += 3; else l.gross.push(g); l.wahl = false; ton('leg'); schreib(); lege({ art: 'nacht', n: l.runde }); }, { 'data-gabe': g }); })), h('p.mm-klein2', null, `Du nimmst ${l.zieh} Karten und ${l.kekse} ${l.kekse === 1 ? 'Keks' : 'Kekse'} mit.`)], { cls: 'ergebnis' });
  }
  function nachtEnde() { const n = s().nacht, r = n.lauf?.runde ?? 0; n.lauf = null; if (s().lauf?.wo.art === 'nacht') s().lauf = null; schreib(); reise(s().ort); auf([figurZeile(mathildeBlatt(), 'froh', 'Gute Nacht!', r ? `${r === 1 ? 'Ein Gast ist' : `${r} Gäste sind`} glücklich nach Hause gegangen. Einer hat seinen Hut vergessen. Oder war das meiner?` : 'Heute war es ruhig. Auch schön.'), h('p.mm-klein2', null, `Bestmarke: ${n.beste}`), key('Schlafen gehen', () => { ton('zu'); zu(); }, 'gross')], { zu }); }

  function salonListe() {
    auf([h('h2', null, 'Der Salon'), h('p.mm-info', null, 'Hier legt Mathilde nach Feierabend. Jedes Spiel geht auf.'), h('div.mm-liste', null, ARTEN.map((a) => { const x = s().salon[a.id]; return button('mm-spiel', [h('div', null, h('b', null, a.name), h('small', null, a.kurz)), h('span', null, x.lauf ? h('em', null, 'läuft') : null, x.gewonnen ? `${x.gewonnen}×` : null)], () => { ton('zieh'); spieleSalon(a.id); }, { 'data-spiel': a.id }); }))], { zu, cls: 'gross' });
  }
  function spieleSalon(art: Art, neu = false) {
    const x = s().salon[art]; geh('salon'); if (neu || !x.lauf) { x.lauf = { seed: SEEDS[art][x.naechste % SEEDS[art].length], zuege: [] }; x.naechste++; x.gespielt++; schmutz = 0.1; }
    const a = ARTEN.find((y) => y.id === art)!; song('salon'); salon = new Salonbild(b, fx, { ...melder, geaendert: () => { leiste(); if (salon && s().salon[art].lauf && !salon.vorbei) { s().salon[art].lauf!.zuege = salon.log as number[][]; schmutz = 0.5; } } }, art, x.lauf.seed, { ruecken: s().ruecken, tuch: s().tuch, gast: mathildeBlatt(), land: ORTE[s().ort].id }, x.lauf.zuege as Zugzeile[]);
    basis.replaceChildren(h('div.mm-oben', null, button('mm-rund', icon('tuer'), () => { ton('zu'); schreib(); reise(s().ort); salonListe(); }, { 'aria-label': 'Zum Salon' }), button('mm-schild', h('div', null, h('b', null, a.name), h('small.mm-zuege', null, '')), () => { ton('tap'); toast(a.regel, 5); })), h('div.mm-unten', null)); leisteWar = ''; leiste();
    if (einmal(`salon-${art}`)) warte(1, () => toast(a.regel, 6)); pauseWeg = [ctx.pauseAction('Zum Salon', () => { schreib(); reise(s().ort); salonListe(); })];
  }
  function neuesSpiel() { const q = salon!; if (!q.log.length || q.vorbei) return spieleSalon(q.art, true); ton('tap'); auf([h('h2', null, 'Neues Spiel?'), key('Neue Karten geben', () => { ton('zieh'); spieleSalon(q.art, true); }, 'gross'), key('Dieses von vorn', () => { ton('zieh'); s().salon[q.art].lauf!.zuege = []; spieleSalon(q.art); }, 'quiet'), key('Weiterspielen', () => { ton('zu'); zu(); }, 'quiet')], { zu }); }
  function salonFertig() {
    const q = salon!, x = s().salon[q.art], n = q.p.zuege, neu = !x.beste || n < x.beste; x.gewonnen++; x.beste = neu ? n : x.beste; x.lauf = null; schreib(); ton('orakel');
    auf([figurZeile(mathildeBlatt(), 'froh', 'Alles aufgeräumt!', ['Und keine einzige Karte ist unter den Tisch gefallen. Glaube ich.', 'Herr Hirsch hat die ganze Zeit die Luft angehalten.', 'So ordentlich war es in diesem Wagen noch nie.', 'Darauf einen Keks. Ohne Zukunft drin, einfach so.'][x.gewonnen % 4]), h('p.mm-klein2', null, `${n} Züge${neu ? ', so wenige wie noch nie' : `, Bestmarke ${x.beste}`}`), key('Noch eine Runde', () => { ton('zieh'); spieleSalon(q.art, true); }, 'gross'), key('Zum Salon', () => { ton('zu'); reise(s().ort); salonListe(); }, 'quiet')], { cls: 'ergebnis' });
  }

  /* ------------------------------------------------------------ first steps */
  const WERT = ['', 'das Ass', 'die 2', 'die 3', 'die 4', 'die 5', 'die 6', 'die 7', 'die 8', 'die 9', 'die 10', 'den Buben', 'die Dame', 'den König'];
  function lehren(dt: number) {
    const t = tisch; if (!lehre || !t || t.vorbei || deck.childElementCount) return; ruhe += dt; if (ruhe < 1.4) return; ruhe = -60; const i = t.naechste(), n = t.zuege.length;
    if (i >= 0 && n < 5) { t.zeige(i); toast(n ? 'Weiter so: immer eins höher oder tiefer.' : `Tipp auf ${WERT[t.wertVon(i)]}. Immer eins höher oder tiefer als die Karte unten in deiner Pfote.`, 9); }
    else if (i < 0 && einmal(`${TUTORIAL}-zieh`)) { t.zeige(-1); toast('Nichts passt? Zieh vom Stapel. Die Kristallkugel zeigt schon, was kommt.', 9); }
    else if (t.s.kekse && einmal(`${TUTORIAL}-keks`)) toast('Ein Glückskeks! Tipp ihn an, wenn gar nichts passt. Auf ihn passt jede Karte.', 9);
    else if (n >= 5 && einmal(`${TUTORIAL}-farben`)) toast('Sammle Herz, Karo, Klee und Pik in einer Kette, dann backt Mathilde einen Glückskeks.', 9);
  }

  /* ------------------------------------------------------------ input */
  const punkt = (t: { x: number; y: number }) => [t.x / b.s, t.y / b.s] as const;
  input.on('down', (t) => { if (toastT > 0 && toastT < 6.5 && !lehre) toastT = Math.min(toastT, 0.4); if (deck.childElementCount) return; if (schirm === 'tisch') tisch?.tippe(...punkt(t)); else if (schirm === 'salon' && t.owner === undefined) { t.owner = salon; salon?.down(...punkt(t)); } });
  input.on('move', (t) => { if (schirm === 'salon' && t.owner === salon) salon?.move(...punkt(t)); });
  input.on('up', (t) => { if (schirm === 'salon' && t.owner === salon) salon?.up(); });
  input.on('swipe', (t) => { if (schirm !== 'ort' || deck.childElementCount) return; const z = s().ort + (t.dir === 'left' ? 1 : t.dir === 'right' ? -1 : 0); if (z !== s().ort && z >= 0 && ortOffen(s(), z)) { ton('seite'); reise(z); } });
  input.on('key', (k) => { if (deck.childElementCount) return; if (schirm === 'tisch' && tisch) { if (k === 'Space' || k === 'KeyN') tisch.tu({ t: 'zieh' }); if (k === 'KeyK') tisch.tu({ t: 'keks' }); if ((k === 'KeyZ' || k === 'Backspace') && wo.art !== 'nacht') tisch.zurueck(); } if (schirm === 'salon' && salon) { if (k === 'Space') salon.stock(); if (k === 'KeyZ' || k === 'Backspace') salon.zurueck(); } });
  const ab = view.onResize(() => lage()); titel(); lage();

  const spielObjekt = {
    update(dt: number) {
      zeit += dt; schleier = Math.max(0, schleier - dt * 4); fx.update(dt); if (toastT > 0 && (toastT -= dt) <= 0) toastEl.hidden = true; if (schmutz > 0 && (schmutz -= dt) <= 0) schreib();
      if (spaeter.length) { const l = spaeter; spaeter = []; for (const e of l) { e.t -= dt; if (e.t <= 0) e.f(); else spaeter.push(e); } } ort?.update(dt); tisch?.update(dt); salon?.update(dt); lehren(dt);
    },
    render() { animate(zeit); ort?.render(); tisch?.render(); salon?.render(); fx.render(); ctx.canvas.style.opacity = schleier > 0 ? String(1 - schleier) : ''; },
    pause() { schreib(); }, destroy() { ab(); },
    /** Handles for ?debug and the phone checks. */
    debug: { save, b, lege, reise, gespraech, buch, tasche, tageskarte, nachtKarte, salonListe, spieleSalon, geschenkKarte, finale, stillKarte, titel, meisterKarte, ergebnis, get tisch() { return tisch; }, get salon() { return salon; }, get ort() { return ort; }, get schirm() { return schirm; } },
  };
  return spielObjekt;
};
export default create;
