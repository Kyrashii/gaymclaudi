import { Renderer, Rng, clamp, pixelFont, type AtlasJson, type CreateGame, type Game } from '@kit';
import atlasJson from './art/atlas.json';
import colorUrl from './art/atlas.png?url';
import normalUrl from './art/atlas.n.png?url';
import { Daumen } from './daumen';
import { SZENEN } from './geschichte';
import { FRISCH, Fortschritt, KEINE, heute, type Partie } from './progress';
import { FIGUREN, FIGUR_IDS, H, PLAETZE, PLATZ_IDS, REGELN, SPIELE, SUPERS, spiel, type FigurId, type PlatzId, type Regeln, type Spiel, type Stats } from './sim/data';
import { FREISTOESSE, freistossAufbau } from './sim/freistoss';
import { World, type Ereignis, type Kader, type Stand } from './sim/world';
import { LIED, LIEDER, Publikum, SFX, type Ton } from './sound';
import { Ui, type Duell } from './ui/ui';
import { geschichtet } from './view/faerben';
import { View } from './view/view';
import { Wiederholung } from './view/wiederholung';

/** Seconds of slow motion after the thumb has left, so there is time to aim. */
const RUHE = 0.75;
const ruhig = matchMedia('(prefers-reduced-motion: reduce)');

const create: CreateGame = async (ctx) => {
  const { audio, haptic, input } = ctx, [{ atlas, n }, font] = await Promise.all([geschichtet(atlasJson as AtlasJson, colorUrl, normalUrl), pixelFont('Jersey', 13)]);
  const view = new View(new Renderer(ctx.canvas, atlas, font), n, ctx.view), p = new Fortschritt(ctx.save('verein', FRISCH)), rest = ctx.save('partie', KEINE), publikum = new Publikum(audio), ton = (t: Ton, h = 0) => audio.sfx(SFX[t], h);
  let mode: 'titel' | 'spiel' | 'frei' | 'ende' = 'titel', w!: World, partie: Partie | null = null, clock = 0, rede = false, lehre = -1, versuch = 0, frei = 0, warte = 0, sicher = 0, endeT = 0, bot = false, siegHinweis = 0, schwindelHinweis = 0; const band = new Wiederholung(), pech = new Map<string, number>(); let duell: Duell | null = null, zeigen = false;

  const ui = new Ui(ctx.ui, p, {
    ton, tick: () => haptic('tick'), spiele: (s) => saison(s), weiter: () => { const { partie: q, stand } = rest.data; if (q) beginne(q, stand ?? undefined); },
    tag: () => tag(), endlos: () => endlos(0), frei: (i) => freistoss(i), zwei: (d) => zuZweit(d), hinten: (pl) => { if (mode === 'titel' && w.a.platz !== pl) demo(pl); }, farben: () => { view.schweif = p.data.schweif; demo(w.a.platz); }, trainiert: () => {},
  });
  ui.onHome = titel;
  const offs = [ctx.pauseAction('Neu anfangen', () => { if (mode === 'spiel' && duell) zuZweit(duell); else if (mode === 'spiel' && partie) { if (partie.modus === 'saison') beginne({ ...partie, seed: neu() }); else ui.toast('Hier zählt jedes Spiel nur einmal'); } else if (mode === 'frei') freistoss(frei); }), ctx.pauseAction('Zum Titel', () => { if (mode === 'spiel') { sichern(); titel(); } else if (mode === 'frei') { titel(); ui.freistoesse(); } })];
  const offView = ctx.view.onResize((v) => { view.oben = v.safe.top + 62 / v.css; });
  void ui.faerbe('heim', p.data.trikot as [string, string]);
  const neu = () => (Math.random() * 2 ** 31) | 0;

  /* ------------------------------------------------ matches */
  function kader(ids: readonly FigurId[], plus = 0): Kader[] { return ids.map((id) => ({ id, stats: Object.fromEntries(Object.entries(FIGUREN[id].stats).map(([k, v]) => [k, v + plus])) as Stats })); }
  function gastFarben(pl: PlatzId): [string, string] {
    // Opponents change shirts when both teams would look alike.
    const [a, b] = PLAETZE[pl].farben, nah = (x: string, y: string) => { const h = (s: string) => [1, 3, 5].map((i) => parseInt(s.slice(i, i + 2), 16)), [u, v] = [h(x), h(y)]; return Math.hypot(u[0] - v[0], u[1] - v[1], u[2] - v[2]) < 95; };
    return !nah(a, p.data.trikot[0]) ? [a, b] : !nah(b, p.data.trikot[0]) ? [b, a] : ['#4a4570', '#fff4e0'];
  }
  function setze(x: World) { w = x; const g = gastFarben(x.a.platz); view.farben = [p.data.trikot as [string, string], g]; view.schweif = p.data.schweif; void ui.faerbe('gast', g); ctx.ui.style.setProperty('--heim', p.data.trikot[0]); ctx.ui.style.setProperty('--gast', g[0]); view.reset(x); }
  function demo(pl: PlatzId) { setze(new World({ platz: pl, heim: p.heim, gast: kader(PLAETZE[pl].team), regeln: { ...REGELN, zeit: 9999 }, staerke: 0.55, seed: neu() })); w.auto = true; }
  function titel() {
    mode = 'titel'; duell = null; zeigen = false; band.leeren(); rede = false; lehre = -1; ctx.pausable(false); ui.hud(null); demo(p.naechstes?.platz ?? p.data.platz); const { partie: q, stand } = rest.data; ui.titel(q && stand ? q : null); audio.layer('heiss', 0); audio.play(LIEDER.menu); publikum.setze(0);
  }
  function saison(s: Spiel) {
    const q: Partie = { modus: 'saison', id: s.id, platz: s.platz, gast: PLAETZE[s.platz].team, plus: 0, staerke: s.staerke, seed: neu(), runde: 0 }, d = p.data, szene = !d.erzaehlt.includes('start') ? 'start' : s.pokal && !d.erzaehlt.includes(s.id) ? s.id : '';
    if (!szene) return beginne(q); ui.hud(null); if (w.a.platz !== s.platz) demo(s.platz); rede = true; ui.rede(SZENEN[szene], () => { rede = false; d.erzaehlt.push(szene); p.write(); beginne(q); }, d.team.concat(['pieks', 'moppel']));
  }
  /** Three opponents drawn from the date, stronger each round, never stronger than somebody could be who got this far. */
  function tag() { const d = heute(), r = p.data.tag.datum === d ? p.data.tag.runde : 0, rng = new Rng(d * 7 + r), weit = PLATZ_IDS.filter((x) => p.platzOffen(x)), ids = rng.shuffle([...FIGUR_IDS]).slice(0, 4); beginne({ modus: 'tag', id: '', platz: rng.pick(weit), gast: ids, plus: 0, staerke: clamp(0.1 + weit.length * 0.09 + r * 0.09), seed: neu(), runde: r }); }
  function endlos(r: number) { const rng = new Rng(neu()); beginne({ modus: 'endlos', id: '', platz: PLATZ_IDS.filter((x) => p.platzOffen(x))[r % PLATZ_IDS.filter((x) => p.platzOffen(x)).length], gast: rng.shuffle([...FIGUR_IDS]).slice(0, 4), plus: Math.max(0, Math.floor((r - 4) / 3)), staerke: clamp(0.15 + r * 0.1), seed: neu(), runde: r }); }
  function regeln(q: Partie): Regeln { return q.modus === 'saison' ? spiel(q.id).regeln : { ...REGELN, zeit: q.modus === 'endlos' ? 60 : 75 }; }
  function beginne(q: Partie, stand?: Stand) {
    duell = null; zeigen = false; band.leeren(); partie = q; setze(new World({ platz: q.platz, heim: p.heim, gast: kader(q.gast, q.plus), regeln: regeln(q), staerke: q.staerke, seed: q.seed, hilfe: 0.62 }, stand)); mode = 'spiel'; clock = 0; endeT = 0; sicher = 0; siegHinweis = 0; los(); ui.close(); ui.hud(w, PLAETZE[q.platz].verein.split(' ').sort((a, b) => b.length - a.length)[0]); ctx.pausable(true); audio.layer('heiss', 0); audio.play(q.modus === 'saison' && spiel(q.id).pokal && q.platz === 'mond' ? LIEDER.finale : LIEDER[LIED[q.platz]]);
    lehre = !p.data.gelernt && q.id === 'wiese-1' && !stand ? 0 : -1; w.schonung = lehre >= 0; erwin = false; gelaufen = 0; if (lehre < 0) { const s = q.modus === 'saison' ? spiel(q.id) : null; ui.ruf(ui.partieName(q), s ? s.art : PLAETZE[q.platz].name, null, 'heim', 'leise', 1.1); }
    sichern();
  }
  /** Two people, one phone between them: everybody owns the half of the screen in front of them. */
  function zuZweit(d: Duell) {
    duell = d; partie = null; zeigen = false; band.leeren(); lehre = -1; setze(new World({ platz: d.platz, heim: kader(d.unten), gast: kader(d.oben), regeln: { ...REGELN, zeit: 90 }, staerke: 0.62, hilfe: 0.62, seed: neu(), zwei: true })); mode = 'spiel'; endeT = 0; los(); ui.close(); ui.hud(w); ctx.pausable(true); audio.layer('heiss', 0); audio.play(LIEDER[LIED[d.platz]]);
    ui.ruf('Anpfiff!', 'Schieß auf das Tor gegenüber', null, 'heim', 'leise', 1.4);
  }
  function sichern() { if (mode !== 'spiel' || !partie || w.phase === 'ende' || lehre >= 0) return; rest.data.partie = partie; rest.data.stand = w.stand(); rest.write(); }
  function vergiss() { rest.data.partie = null; rest.data.stand = null; rest.write(); }
  function fertig() {
    if (duell) { const d = duell; mode = 'ende'; ctx.pausable(false); ui.hud(null); ton('sieg'); view.konfetti([[1, 0.44, 0.49], [1, 0.81, 0.25], [0.44, 0.82, 0.54], [0.44, 0.72, 1]], 120); audio.layer('heiss', 0); ui.zweiEnde(w, () => zuZweit(d), () => { titel(); ui.zuZweit(d); }); return; }
    const q = partie!; mode = 'ende'; ctx.pausable(false); ui.hud(null); vergiss(); const sieg = w.tore[0] > w.tore[1], l = p.beende(w, q); ton(sieg ? 'sieg' : 'verloren'); if (sieg) view.konfetti([[1, 0.44, 0.49], [1, 0.81, 0.25], [0.44, 0.82, 0.54], [0.44, 0.72, 1], [1, 1, 1]], 120); audio.layer('heiss', 0);
    const i = q.modus === 'saison' ? SPIELE.findIndex((s) => s.id === q.id) : -1, s = SPIELE[i + 1], raus = () => { titel(); if (q.modus === 'saison') ui.saison(l.platz ?? q.platz); else ui.extras(); };
    const weiter: [string, () => void] | null = q.modus === 'saison' ? (sieg && s && p.offen(s) ? ['Nächstes Spiel', () => { titel(); ui.vorschau(s, () => ui.saison(s.platz)); }] : null) : !sieg ? null : q.modus === 'tag' ? (q.runde < 2 ? [`Runde ${q.runde + 2}`, tag] : null) : [`Spiel ${q.runde + 2}`, () => endlos(q.runde + 1)];
    if (q.modus === 'saison') pech.set(q.id, sieg ? 0 : (pech.get(q.id) ?? 0) + 1); const hilfe = !sieg && (pech.get(q.id) ?? 0) >= 2 ? () => beginne({ ...q, seed: neu(), staerke: Math.min(q.staerke, spiel(q.id).staerke * 0.5) }) : null;
    const zettel = () => ui.ende(w, q, l, { nochmal: q.modus === 'saison' ? () => beginne({ ...q, seed: neu() }) : sieg ? null : q.modus === 'tag' ? tag : () => endlos(0), weiter, hilfe, raus });
    if (q.id === 'mond-4' && sieg && !p.data.erzaehlt.includes('ende')) { rede = true; ui.rede(SZENEN.ende, () => { rede = false; p.data.erzaehlt.push('ende'); p.write(); zettel(); }, p.data.team.concat(['pieks', 'moppel', 'rosso'])); } else zettel();
  }

  /* ------------------------------------------------ free kicks */
  function freistoss(i: number) {
    duell = null; zeigen = false; band.leeren(); frei = i; versuch = 1; const s = FREISTOESSE[i], schuetze = p.data.team[1]; setze(new World(freistossAufbau(s, schuetze))); mode = 'frei'; warte = 0; los(); ui.close(); ui.hud(w, '', s); ctx.pausable(true); audio.layer('heiss', 0); audio.play(LIEDER[LIED[s.platz]]);
    if (!p.data.freistoss[s.id] && i < 2) ui.tipp(i ? { titel: 'Außen herum', text: 'Wisch im Bogen: Hilde fliegt dieselbe Kurve.', geste: 'bogen' } : { titel: 'Freistoß', text: 'Wisch zum Tor, durch alle Blüten.', geste: 'wischen' });
  }
  function freiStep(dt: number) {
    w.step(dt); if (!w.ausgang) return; if ((warte += dt) < (w.ausgang === 'tor' ? 1.5 : 0.55)) return; warte = 0;
    if (w.ausgang === 'daneben') { versuch++; w.aufstellen(); view.spur = [[], []]; if (versuch === 4) ui.toast('Tipp: Je stärker du wischst, desto höher fliegt Hilde.', 3.5); return; }
    const alle = w.gepflueckt.size === FREISTOESSE[frei].blumen.length, maske = 1 | (alle ? 2 : 0) | (versuch === 1 ? 4 : 0), n = p.freistoss(FREISTOESSE[frei].id, maske); mode = 'ende'; ctx.pausable(false); ui.hud(null); ton('stern');
    ui.freiEnde(frei, maske, n, { nochmal: () => freistoss(frei), weiter: FREISTOESSE[frei + 1] && p.freistossOffen(frei + 1) ? () => freistoss(frei + 1) : null, raus: () => { titel(); ui.freistoesse(); } });
  }

  /* ------------------------------------------------ the thumb: drag to run, tap to pass, flick to kick */
  let ruhe = RUHE, tasten = false, gelaufen = 0; const css = () => ctx.view.css;
  const gesten = (t: 0 | 1) => new Daumen(css, input, { tipp: () => aktion(() => w.tipp(t)), wisch: (dx, dy, kraft, bogen) => aktion(() => w.wisch(dx, dy, kraft, bogen, t)), spur: (x, y) => { if (!t || duell) view.spur[t].push({ x, y, t: view.time }); } }), daumen = [gesten(0), gesten(1)] as const;
  const los = () => { input.release(); daumen.forEach((d) => d.los()); ruhe = RUHE; };
  input.on('down', (t) => {
    if (band.laeuft) { schnitt(); return; } if (mode !== 'spiel' && mode !== 'frei') return; tasten = false; const d = daumen[duell && t.y < ctx.view.height / 2 ? 1 : 0]; d.geduldig = mode === 'frei'; d.down(t);
  });
  input.on('move', (t) => daumen.forEach((d) => d.move(t))); input.on('up', (t) => daumen.forEach((d) => { if (d.hat(t)) d.up(t); }));
  input.on('key', (k) => { if (mode !== 'spiel') return; tasten = true; if (k === 'Space') aktion(() => w.tipp()); if (k === 'KeyX' || k === 'Enter') { const a = input.axis(); aktion(() => { if (w.ball.owner === w.active) w.schuss(w.active, 132 + a.x * 32, 0.7, 0); else w.tipp(); }); } });
  function aktion(f: () => void) { if (rede || bot) return; f(); haptic('tick'); if (mode === 'frei') ui.tipp(null); }
  function steuern(dt: number, t: 0 | 1 = 0): [number, number] {
    const d = daumen[t]; if (!t && (tasten || !d.finger)) { const a = input.axis(); if (a.x || a.y) { tasten = true; return [a.x, a.y]; } }
    return d.richtung(dt, w.ball.owner === w.aktiv[t]);
  }
  function zeitmass(dt: number) {
    if (duell) return 1; const finger = daumen[0].finger, ball = w.phase === 'spiel' && w.ball.owner === w.active && !tasten, frei = !finger || finger.age < 0.22; if (ball && frei && ruhe > 0) { ruhe -= dt; return 0.38; } if (finger && finger.age > 0.3) ruhe = Math.min(RUHE, ruhe + dt * 0.8); if (w.ball.owner !== w.active) ruhe = RUHE; return 1;
  }

  /* ------------------------------------------------ first lesson */
  const LEKTIONEN = [{ titel: 'Laufen', text: 'Zieh irgendwo mit dem Daumen.', geste: 'ziehen' }, { titel: 'Passen', text: 'Tipp kurz. Oder wisch zu einem Freund.', geste: 'tippen' }, { titel: 'Schießen', text: 'Lauf nach oben und wisch zum Tor.', geste: 'wischen' }, { titel: 'Kurve', text: 'Wisch im Bogen, dann fliegt Hilde im Bogen.', geste: 'bogen' }, { titel: 'Zurückholen', text: 'Erwin hat Hilde! Lauf hin und tipp zum Grätschen.', geste: 'tippen' }] as const;
  function lernen(dt: number, x: number, y: number) {
    if (lehre < 0 || w.phase === 'anstoss') return; if (x || y) gelaufen += dt; const soll = [gelaufen > 0.9, w.stat.paesse > 0, w.stat.schuesse > 0, w.stat.schuesse > 1, erwin && w.stat.klau > 0][lehre];
    if (lehre === 4 && !erwin && w.phase === 'spiel') { erwin = true; w.stat.klau = 0; const e = w.players.find((q) => q.team && q.slot === 1)!, a = w.active; Object.assign(e, { x: a.x, y: Math.max(70, a.y - 80), tat: 'lauf', cool: 0, druck: 0 }); Object.assign(w.ball, { owner: e, last: e, ziel: null, super: null, spin: 0, x: e.x, y: e.y + 9, z: 0 }); }
    if (gezeigt !== lehre) { gezeigt = lehre; ui.tipp(LEKTIONEN[lehre]); }
    if (soll) { ton('bluete'); lehre++; if (lehre === LEKTIONEN.length) schluss(); }
  }
  let gezeigt = -1, erwin = false;
  function schluss() { lehre = -1; gezeigt = -1; ui.tipp(null); w.schonung = false; p.data.gelernt = true; p.write(); w.tore = [0, 0]; Object.assign(w.stat, { paesse: 0, klau: 0, schuesse: 0, kurve: 0, schuetzen: [], brumm: 0, frueh: 0 }); ui.ruf('Jetzt gilt es!', 'Vier Pässe laden Hilde für einen Brummschuss auf', 'hilde', 'heim', 'brumm', 3); w.anstoss(0); }

  /* ------------------------------------------------ what happened */
  const HALLT: Partial<Record<Ereignis['art'], Ton>> = { pass: 'pass', schuss: 'schuss', bande: 'bande', pfosten: 'pfosten', prall: 'prall', halten: 'halten', faust: 'faust', graetsche: 'graetsche', sturz: 'sturz', loch: 'loch', heraus: 'heraus', boing: 'boing', platsch: 'platsch', laub: 'laub', annahme: 'annahme', blase: 'blase', welle: 'welle', wind: 'wind' };
  const TORRUFE = ['TOOOR!', 'Drin!', 'Tor, Tor, Tor!', 'Und drin!'];
  function leeren() {
    for (const e of w.events) {
      view.ereignis(e, w); if (mode === 'titel') continue; const t = HALLT[e.art]; if (t) ton(t);
      if (e.art === 'klau') { ton(e.p?.team ? 'weg' : 'klau'); if (!e.p?.team) haptic('bump'); } else if (e.art === 'pfosten' || e.art === 'faust') { ton('raunen'); haptic('bump'); } else if (e.art === 'schuss') ton('summ'); else if (e.art === 'halten' && e.p && !e.p.team) haptic('bump');
      else if (e.art === 'bluete') { ton(e.team ? 'annahme' : mode === 'spiel' && w.brummt(0) ? 'bereit' : 'bluete', e.n * 2); if (!e.team && mode === 'spiel' && w.brummt(0) && siegHinweis < 2 && p.data.zahlen.brumm < 3) { siegHinweis++; ui.toast('Hilde brummt! Wisch aufs Tor!', 2.4); } }
      else if (e.art === 'super') { ton('super'); haptic('bump'); ui.ruf(SUPERS[e.kind].name, FIGUREN[e.p.id].name, e.p.id, e.p.team ? 'gast' : 'heim', 'brumm', 1); }
      else if (e.art === 'pfiff') { ton(e.stark ? 'abpfiff' : 'pfiff'); } else if (e.art === 'golden') { ton('pfiff'); ui.ruf('Goldenes Tor!', 'Die Tore wachsen, bis eins fällt', 'hilde', 'heim', '', 2.2); }
      else if (e.art === 'wind') ui.toast('Der Wind frischt auf', 1.3); else if (e.art === 'welle') ui.toast('Achtung, Welle!', 1.3);
      else if (e.art === 'tor') { const uns = !e.team; zeigen = mode === 'spiel' && (uns || !!duell) && lehre < 0 && !ruhig.matches && (e.brumm || e.kurve || w.ball.fromY > 235 && uns || w.golden > 0 || w.zeit <= 0); ton(uns ? 'tor' : 'gegentor'); ton('jubel'); haptic('bump'); if (mode === 'spiel') { const name = e.p ? FIGUREN[e.p.id].name : '', zusatz = e.eigen ? `Eigentor von ${name}` : e.punkte > 1 ? `${name}, und das zählt doppelt!` : e.brumm ? `${name} mit dem Brummschuss` : e.kurve ? `${name} mit viel Gefühl um die Ecke` : name; ui.ruf(uns ? TORRUFE[w.tore[0] % TORRUFE.length] : duell ? 'Tor!' : `Tor für ${PLAETZE[w.a.platz].verein}`, zusatz, e.p?.id ?? null, e.p?.team ? 'gast' : 'heim', uns || duell ? '' : 'gegen', zeigen ? 1.5 : 2.3); sichern(); } }
    }
    w.events = [];
  }

  /** Back from the slow motion to the match. */
  function schnitt() { band.ende(); ui.zeitlupe(false); view.schnitt(); w.phaseT = Math.min(w.phaseT, 0.25); }

  titel();
  let bild = 0;
  const game: Game & { debug?: unknown } = {
    update(dt) {
      clock += dt; bild++; if (view.stopp > 0) { view.stopp -= dt; return; } if (view.zeitlupe > 0) { view.zeitlupe -= dt; if (bild % 3) return; }
      if (mode === 'titel') { w.step(dt); leeren(); return; }
      if (mode === 'frei') { freiStep(dt); leeren(); if (mode === 'frei') ui.tick(w); return; }
      if (mode === 'ende') { w.step(dt); w.events = []; return; }
      if (rede) return;
      if (band.laeuft) { if (!band.weiter(dt)) schnitt(); return; }
      const [x, y] = bot ? [0, 0] : steuern(dt), [x2, y2] = duell ? steuern(dt, 1) : [0, 0], lief = w.phase === 'spiel'; w.auto = bot; w.step(dt * (bot ? 1 : zeitmass(dt)), x, y, x2, y2); if (lief) band.nimm(w);
      if (w.phase === 'tor' && zeigen && w.phaseT < 1.7) { zeigen = false; if (band.start(w)) { ui.zeitlupe(true); view.schnitt(); audio.layer('heiss', 0); return; } }
      if (w.phase === 'anstoss') band.leeren(); if (w.schwindel > 0.35 && w.ball.owner === w.active && schwindelHinweis < 2 && lehre < 0 && !duell && p.data.zahlen.spiele < 6) { schwindelHinweis += 1; w.allein = 1.8; ui.toast('Hilde wird schwindelig: Spiel ab!', 1.8); }
      lernen(dt, x, y); leeren(); ui.tick(w);
      if ((sicher += dt) > 4) { sicher = 0; sichern(); }
      const b = w.ball, gefahr = clamp(1 - Math.min(b.y, H - b.y) / 190); if (bild % 12 === 0) { publikum.setze(0.3 + gefahr * 0.7); audio.layer('heiss', !w.schonung && (w.golden || w.zeit < 25) ? 1 : 0); }
      if (w.phase === 'ende' && (endeT += dt) > 1.7) fertig();
    },
    render(_alpha, dt) { view.draw(band.laeuft ? band.bild() : w, Math.min(dt, 0.05), { nah: band.laeuft, spiel: mode === 'spiel' || mode === 'frei', daumen: !!daumen[0].finger }); },
    pause() { sichern(); p.write(); publikum.setze(0); },
    destroy() { offs.forEach((f) => f()); offView(); publikum.stop(); view.r.destroy(); },
  };
  if (ctx.debug) Object.assign(game, { debug: { get w() { return w; }, get mode() { return mode; }, get partie() { return partie; }, get lehre() { return lehre; }, p, ui, view, rest, titel, beginne, saison, freistoss, demo, spiel, schluss, zuZweit, band, bot: (on: boolean) => { bot = on; }, dicht: () => fertig() } });
  return game;
};
export default create;
