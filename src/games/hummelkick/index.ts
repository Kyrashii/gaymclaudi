import { Renderer, Rng, clamp, pixelFont, type AtlasJson, type CreateGame, type Game, type Touch } from '@kit';
import atlasJson from './art/atlas.json';
import colorUrl from './art/atlas.png?url';
import normalUrl from './art/atlas.n.png?url';
import { SZENEN } from './geschichte';
import { FRISCH, Fortschritt, KEINE, heute, type Partie } from './progress';
import { FIGUREN, FIGUR_IDS, H, PLAETZE, PLATZ_IDS, REGELN, SPIELE, SUPERS, spiel, type FigurId, type PlatzId, type Regeln, type Spiel, type Stats } from './sim/data';
import { FREISTOESSE, freistossAufbau } from './sim/freistoss';
import { World, type Ereignis, type Kader, type Stand } from './sim/world';
import { LIED, LIEDER, Publikum, SFX, type Ton } from './sound';
import { Ui } from './ui/ui';
import { geschichtet } from './view/faerben';
import { View } from './view/view';

/** Seconds of slow motion after the thumb has left, so there is time to aim. */
const RUHE = 0.75;
interface Zug { punkte: { x: number; y: number; t: number }[] }

const create: CreateGame = async (ctx) => {
  const { audio, haptic, input } = ctx, [{ atlas, n }, font] = await Promise.all([geschichtet(atlasJson as AtlasJson, colorUrl, normalUrl), pixelFont('Jersey', 13)]);
  const view = new View(new Renderer(ctx.canvas, atlas, font), n, ctx.view), p = new Fortschritt(ctx.save('verein', FRISCH)), rest = ctx.save('partie', KEINE), publikum = new Publikum(audio), ton = (t: Ton, h = 0) => audio.sfx(SFX[t], h);
  let mode: 'titel' | 'spiel' | 'frei' | 'ende' = 'titel', w!: World, partie: Partie | null = null, clock = 0, rede = false, lehre = -1, versuch = 0, frei = 0, warte = 0, sicher = 0, endeT = 0, bot = false, siegHinweis = 0;

  const ui = new Ui(ctx.ui, p, {
    ton, tick: () => haptic('tick'), spiele: (s) => saison(s), weiter: () => { const { partie: q, stand } = rest.data; if (q) beginne(q, stand ?? undefined); },
    tag: () => tag(), endlos: () => endlos(0), frei: (i) => freistoss(i), hinten: (pl) => { if (mode === 'titel' && w.a.platz !== pl) demo(pl); }, farben: () => { view.schweif = p.data.schweif; demo(w.a.platz); }, trainiert: () => {},
  });
  ui.onHome = titel;
  const offs = [ctx.pauseAction('Neu anfangen', () => { if (mode === 'spiel' && partie) { if (partie.modus === 'saison') beginne({ ...partie, seed: neu() }); else ui.toast('Hier zählt jedes Spiel nur einmal'); } else if (mode === 'frei') freistoss(frei); }), ctx.pauseAction('Zum Titel', () => { if (mode === 'spiel') { sichern(); titel(); } else if (mode === 'frei') { titel(); ui.freistoesse(); } })];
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
    mode = 'titel'; rede = false; lehre = -1; ctx.pausable(false); ui.hud(null); demo(p.naechstes?.platz ?? p.data.platz); const { partie: q, stand } = rest.data; ui.titel(q && stand ? q : null); audio.layer('heiss', 0); audio.play(LIEDER.menu); publikum.setze(0);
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
    partie = q; setze(new World({ platz: q.platz, heim: p.heim, gast: kader(q.gast, q.plus), regeln: regeln(q), staerke: q.staerke, seed: q.seed, hilfe: 0.62 }, stand)); mode = 'spiel'; clock = 0; endeT = 0; sicher = 0; siegHinweis = 0; ruhe = RUHE; input.release(); ui.close(); ui.hud(w, PLAETZE[q.platz].verein.split(' ').sort((a, b) => b.length - a.length)[0]); ctx.pausable(true); audio.layer('heiss', 0); audio.play(q.modus === 'saison' && spiel(q.id).pokal && q.platz === 'mond' ? LIEDER.finale : LIEDER[LIED[q.platz]]);
    lehre = !p.data.gelernt && q.id === 'wiese-1' && !stand ? 0 : -1; w.schonung = lehre >= 0; gelaufen = 0; if (lehre < 0) { const s = q.modus === 'saison' ? spiel(q.id) : null; ui.ruf(ui.partieName(q), s ? s.art : PLAETZE[q.platz].name, null, 'heim', 'leise', 1.1); }
    sichern();
  }
  function sichern() { if (mode !== 'spiel' || !partie || w.phase === 'ende' || lehre >= 0) return; rest.data.partie = partie; rest.data.stand = w.stand(); rest.write(); }
  function vergiss() { rest.data.partie = null; rest.data.stand = null; rest.write(); }
  function fertig() {
    const q = partie!; mode = 'ende'; ctx.pausable(false); ui.hud(null); vergiss(); const sieg = w.tore[0] > w.tore[1], l = p.beende(w, q); ton(sieg ? 'sieg' : 'verloren'); if (sieg) view.konfetti([[1, 0.44, 0.49], [1, 0.81, 0.25], [0.44, 0.82, 0.54], [0.44, 0.72, 1], [1, 1, 1]], 120); audio.layer('heiss', 0);
    const i = q.modus === 'saison' ? SPIELE.findIndex((s) => s.id === q.id) : -1, s = SPIELE[i + 1], raus = () => { titel(); if (q.modus === 'saison') ui.saison(l.platz ?? q.platz); else ui.extras(); };
    const weiter: [string, () => void] | null = q.modus === 'saison' ? (sieg && s && p.offen(s) ? ['Nächstes Spiel', () => { titel(); ui.vorschau(s, () => ui.saison(s.platz)); }] : null) : !sieg ? null : q.modus === 'tag' ? (q.runde < 2 ? [`Runde ${q.runde + 2}`, tag] : null) : [`Spiel ${q.runde + 2}`, () => endlos(q.runde + 1)];
    const zeigen = () => ui.ende(w, q, l, { nochmal: q.modus === 'saison' ? () => beginne({ ...q, seed: neu() }) : sieg ? null : q.modus === 'tag' ? tag : () => endlos(0), weiter, raus });
    if (q.id === 'mond-4' && sieg && !p.data.erzaehlt.includes('ende')) { rede = true; ui.rede(SZENEN.ende, () => { rede = false; p.data.erzaehlt.push('ende'); p.write(); zeigen(); }, p.data.team.concat(['pieks', 'moppel', 'rosso'])); } else zeigen();
  }

  /* ------------------------------------------------ free kicks */
  function freistoss(i: number) {
    frei = i; versuch = 1; const s = FREISTOESSE[i], schuetze = p.data.team[1]; setze(new World(freistossAufbau(s, schuetze))); mode = 'frei'; warte = 0; input.release(); ui.close(); ui.hud(w, '', s); ctx.pausable(true); audio.layer('heiss', 0); audio.play(LIEDER[LIED[s.platz]]);
    if (!p.data.freistoss[s.id] && i < 2) ui.tipp(i ? { titel: 'Außen herum', text: 'Wisch im Bogen: Hilde fliegt dieselbe Kurve.', geste: 'bogen' } : { titel: 'Freistoß', text: 'Wisch zum Tor, durch alle Blüten.', geste: 'wischen' });
  }
  function freiStep(dt: number) {
    w.step(dt); if (!w.ausgang) return; if ((warte += dt) < (w.ausgang === 'tor' ? 1.5 : 0.55)) return; warte = 0;
    if (w.ausgang === 'daneben') { versuch++; w.aufstellen(); view.spur = []; if (versuch === 4) ui.toast('Tipp: Je stärker du wischst, desto höher fliegt Hilde.', 3.5); return; }
    const alle = w.gepflueckt.size === FREISTOESSE[frei].blumen.length, maske = 1 | (alle ? 2 : 0) | (versuch === 1 ? 4 : 0), n = p.freistoss(FREISTOESSE[frei].id, maske); mode = 'ende'; ctx.pausable(false); ui.hud(null); ton('stern');
    ui.freiEnde(frei, maske, n, { nochmal: () => freistoss(frei), weiter: FREISTOESSE[frei + 1] && p.freistossOffen(frei + 1) ? () => freistoss(frei + 1) : null, raus: () => { titel(); ui.freistoesse(); } });
  }

  /* ------------------------------------------------ the thumb: drag to run, tap to pass, flick to kick */
  const zuege = new Map<number, Zug>(); let finger: Touch | null = null, bx = 0, by = 0, sx = 0, sy = 0, nach = 0, ruhe = RUHE, tasten = false, gelaufen = 0; const css = () => ctx.view.css;
  input.on('down', (t) => { if (mode !== 'spiel' && mode !== 'frei') return; tasten = false; zuege.set(t.id, { punkte: [{ x: t.x, y: t.y, t: t.time }] }); if (!finger) { finger = t; bx = t.x; by = t.y; } });
  input.on('move', (t) => {
    const z = zuege.get(t.id); if (!z) return; z.punkte.push({ x: t.x, y: t.y, t: t.time }); if (z.punkte.length > 40) z.punkte.shift(); if (t.age < 0.3) view.spur.push({ x: t.x, y: t.y, t: view.time });
    if (t === finger) { const r = 40 / css(), dx = t.x - bx, dy = t.y - by, l = Math.hypot(dx, dy); if (l > r) { bx += dx * (1 - r / l); by += dy * (1 - r / l); } }
  });
  input.on('up', (t) => {
    const z = zuege.get(t.id); zuege.delete(t.id); const war = t === finger; if (war) { finger = null; const o = [...input.touches.values()].find((q) => zuege.has(q.id)); if (o) { finger = o; bx = o.x; by = o.y; } }
    if (!z || (mode !== 'spiel' && mode !== 'frei')) return;
    const k = css(), weg = Math.hypot(t.x - t.startX, t.y - t.startY) * k;
    if (t.age < 0.22 && weg < 14) { aktion(() => w.tipp()); nach = 0.3; return; }
    // A short stroke counts as a whole; at the end of a long drag only its last moments do.
    const kurz = t.age < (mode === 'frei' ? 0.8 : 0.32), pts = kurz ? [...z.punkte] : z.punkte.filter((q) => q.t > t.time - 110), a = kurz ? { x: t.startX, y: t.startY, t: t.time - t.age * 1000 } : pts[0]; if (!a || pts.length < 2) { if (war) nach = 0.45; return; }
    const dx = t.x - a.x, dy = t.y - a.y, l = Math.hypot(dx, dy), ms = Math.max(16, t.time - a.t), tempo = (l * k) / ms;
    if (l * k < (kurz ? 24 : 46) || tempo < (kurz ? 0.12 : 0.75)) { if (war) nach = 0.45; return; }
    let bogen = 0; for (const q of pts) { const e = ((q.x - a.x) * -dy + (q.y - a.y) * dx) / l; if (Math.abs(e) > Math.abs(bogen)) bogen = e; }
    // Bend to the left of the stroke means: start left, curve back right.
    const kraft = clamp((l * k - 30) / 190 + (tempo - 0.5) * 0.16); aktion(() => w.wisch(dx, dy, kraft, clamp((-bogen / l) * 3.4, -1, 1))); nach = 0.12;
  });
  input.on('key', (k) => { if (mode !== 'spiel') return; tasten = true; if (k === 'Space') aktion(() => w.tipp()); if (k === 'KeyX' || k === 'Enter') { const a = input.axis(); aktion(() => { if (w.ball.owner === w.active) w.schuss(w.active, 132 + a.x * 32, 0.7, 0); else w.tipp(); }); } });
  function aktion(f: () => void) { if (rede || bot) return; f(); haptic('tick'); if (mode === 'frei') ui.tipp(null); }
  function steuern(dt: number): [number, number] {
    if (tasten || !finger) { const a = input.axis(); if (a.x || a.y) { tasten = true; return [a.x, a.y]; } }
    if (finger && !(finger.age < 0.1 && Math.hypot(finger.x - finger.startX, finger.y - finger.startY) * css() < 60 && nach > 0)) { const r = 40 / css(), dx = finger.x - bx, dy = finger.y - by, l = Math.hypot(dx, dy), m = Math.min(1, l / r), k = m < 0.16 ? 0 : clamp((m - 0.16) / 0.4) / (l || 1); sx = dx * k; sy = dy * k; nach = 0.5; return [sx, sy]; }
    // The player keeps going for a moment after the thumb has left.
    nach = Math.max(0, nach - dt); return nach > 0 && w.ball.owner === w.active ? [sx * 0.85, sy * 0.85] : [0, 0];
  }
  function zeitmass(dt: number) {
    const ball = w.phase === 'spiel' && w.ball.owner === w.active && !tasten, los = !finger || finger.age < 0.22; if (ball && los && ruhe > 0) { ruhe -= dt; return 0.38; } if (finger && finger.age > 0.3) ruhe = Math.min(RUHE, ruhe + dt * 0.8); if (w.ball.owner !== w.active) ruhe = RUHE; return 1;
  }

  /* ------------------------------------------------ first lesson */
  const LEKTIONEN = [{ titel: 'Laufen', text: 'Zieh irgendwo mit dem Daumen.', geste: 'ziehen' }, { titel: 'Passen', text: 'Tipp kurz. Oder wisch zu einem Freund.', geste: 'tippen' }, { titel: 'Schießen', text: 'Lauf nach oben und wisch zum Tor.', geste: 'wischen' }, { titel: 'Kurve', text: 'Wisch im Bogen, dann fliegt Hilde im Bogen.', geste: 'bogen' }] as const;
  function lernen(dt: number, x: number, y: number) {
    if (lehre < 0 || w.phase === 'anstoss') return; if (x || y) gelaufen += dt; const soll = [gelaufen > 0.9, w.stat.paesse > 0, w.stat.schuesse > 0, w.stat.schuesse > 1][lehre]; if (gezeigt !== lehre) { gezeigt = lehre; ui.tipp(LEKTIONEN[lehre]); }
    if (soll) { ton('bluete'); lehre++; if (lehre === LEKTIONEN.length) schluss(); }
  }
  let gezeigt = -1;
  function schluss() { lehre = -1; gezeigt = -1; ui.tipp(null); w.schonung = false; p.data.gelernt = true; p.write(); w.tore = [0, 0]; w.stat.paesse = 0; ui.ruf('Jetzt gilt es!', 'Vier Pässe laden Hilde für einen Brummschuss auf', 'hilde', 'heim', 'brumm', 3); w.anstoss(0); }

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
      else if (e.art === 'tor') { const uns = !e.team; ton(uns ? 'tor' : 'gegentor'); ton('jubel'); haptic('bump'); if (mode === 'spiel') { const name = e.p ? FIGUREN[e.p.id].name : '', zusatz = e.eigen ? `Eigentor von ${name}` : e.punkte > 1 ? `${name}, und das zählt doppelt!` : e.brumm ? `${name} mit dem Brummschuss` : e.kurve ? `${name} mit viel Gefühl um die Ecke` : name; ui.ruf(uns ? TORRUFE[w.tore[0] % TORRUFE.length] : `Tor für ${PLAETZE[w.a.platz].verein}`, zusatz, e.p?.id ?? null, e.p?.team ? 'gast' : 'heim', uns ? '' : 'gegen', 2.3); sichern(); } }
    }
    w.events = [];
  }

  titel();
  let bild = 0;
  const game: Game & { debug?: unknown } = {
    update(dt) {
      clock += dt; bild++; if (view.stopp > 0) { view.stopp -= dt; return; } if (view.zeitlupe > 0) { view.zeitlupe -= dt; if (bild % 3) return; }
      if (mode === 'titel') { w.step(dt); leeren(); return; }
      if (mode === 'frei') { freiStep(dt); leeren(); if (mode === 'frei') ui.tick(w); return; }
      if (mode === 'ende') { w.step(dt); w.events = []; return; }
      if (rede) return;
      const [x, y] = bot ? [0, 0] : steuern(dt); w.auto = bot; w.step(dt * (bot ? 1 : zeitmass(dt)), x, y); lernen(dt, x, y); leeren(); ui.tick(w);
      if ((sicher += dt) > 4) { sicher = 0; sichern(); }
      const b = w.ball, gefahr = clamp(1 - Math.min(b.y, H - b.y) / 190); if (bild % 12 === 0) { publikum.setze(0.3 + gefahr * 0.7); audio.layer('heiss', !w.schonung && (w.golden || w.zeit < 25) ? 1 : 0); }
      if (w.phase === 'ende' && (endeT += dt) > 1.7) fertig();
    },
    render(_alpha, dt) { view.draw(w, Math.min(dt, 0.05), { spiel: mode === 'spiel' || mode === 'frei', daumen: !!finger }); },
    pause() { sichern(); p.write(); publikum.setze(0); },
    destroy() { offs.forEach((f) => f()); offView(); publikum.stop(); view.r.destroy(); },
  };
  if (ctx.debug) Object.assign(game, { debug: { get w() { return w; }, get mode() { return mode; }, get partie() { return partie; }, get lehre() { return lehre; }, p, ui, view, rest, titel, beginne, saison, freistoss, demo, spiel, schluss, bot: (on: boolean) => { bot = on; }, dicht: () => fertig() } });
  return game;
};
export default create;
