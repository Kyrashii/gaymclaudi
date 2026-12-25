import { Atlas, Renderer, pixelFont, type AtlasJson, type CreateGame } from '@kit';
import atlasJson from './art/atlas.json';
import colorUrl from './art/atlas.png?url';
import normalUrl from './art/atlas.n.png?url';
import { HEIM, PRO, REISE, WELT, bisSeite, bits, nachtragen, seiten, frisch, geschafft, hat, heute, levelOffen, naechsterLohn, naechstes, schichtOffen, serie, stempel, tagLevel, verspaetung, weltOffen, type Stand } from './progress';
import { FREUNDE, SEITEN } from './sim/freunde';
import { ANFANG, DEKO, HUETE, LACKE, LOEHNE, PFIFFE, RAUCH, STUFE, type Art, type Lohn } from './sim/lohn';
import type { Level } from './sim/regeln';
import { SCHICHTEN } from './sim/stellwerk';
import { DURCHSAGEN, WELTEN } from './sim/welten';
import { SONGS, play, type SfxName, type SongName } from './sound';
import { animate, button, h, icon, pic, setClip, sterne, useAtlas } from './ui/bits';
import './ui/ui.css';
import { Lackierer } from './view/bahn';
import { Brett, SPRUCH } from './view/brett';
import { Fx } from './view/fx';
import { Gleise } from './view/gleise';
import { Karte } from './view/karte';
import { breit, zoom, type Buehne } from './view/szene';
import { SCHAUTAL, TITELTAL, TalView } from './view/tal';
import { Werk } from './view/werk';

type Schirm = 'titel' | 'karte' | 'fahrt' | 'werk' | 'tal' | 'schuppen';
/** Which ride: a station of the journey or a day. */
type Ziel = { n: number } | { tag: number };

const create: CreateGame = async (ctx) => {
  const { view, input, audio } = ctx;
  const [atlas, font] = await Promise.all([Atlas.load(atlasJson as AtlasJson, colorUrl, normalUrl), pixelFont('Jersey', 14.5)]);
  const r = new Renderer(ctx.canvas, atlas, font), save = ctx.save<Stand>('stand', frisch()), st = () => save.data; nachtragen(save.data);
  const layer = h('div.dn'), root = h('div.dn-in'); layer.append(root); ctx.ui.append(layer); useAtlas(atlasJson as AtlasJson, colorUrl, layer);
  const sound = (n: SfxName, semi = 0) => play(audio, n === 'pfiff' && st().pfiff !== 'tuut' ? (st().pfiff as SfxName) : n, semi);
  let schirm: Schirm = 'titel', time = 0, musik: SongName | null = null, brett: Brett | null = null, ziel: Ziel = { n: 0 }, werk: Werk | null = null, tal: TalView | null = null, dirty = 0, toastT = 0, hand: HTMLElement | null = null, veil = 1, later: { t: number; f: () => void }[] = [];
  const b: Buehne = { r, atlas, view, fx: new Fx(r, view), gleise: new Gleise(r), lack: new Lackierer(r, atlas), sound, haptic: ctx.haptic, stand: st, toast };
  const karte = new Karte(b, (n) => fahre({ n }), (n) => { sound('nein'); const w = Math.floor(n / PRO); toast(weltOffen(st(), w) ? 'Erst die Halte davor!' : `Erst 9 Halte in „${WELTEN[w - 1].name}“.`); });
  const song = (n: SongName) => { if (musik !== n) { musik = n; audio.play(SONGS[n]); } }, tap = () => sound('tap'), write = () => { dirty = 0; save.write(); }, warte = (t: number, f: () => void) => later.push({ t, f });

  /* ------------------------------------------------------------ layer */
  const toastEl = h('div.dn-toast', { role: 'status', hidden: true });
  function toast(t: string) { toastEl.textContent = t; toastEl.hidden = false; toastEl.style.animation = 'none'; void toastEl.offsetWidth; toastEl.style.animation = ''; toastT = 2.2; }
  const base = h('div'), deck = h('div'); root.append(base, toastEl, deck);
  const zu = () => { deck.replaceChildren(); };
  function karteAuf(kids: (Node | string | null)[], o: { sanft?: boolean; schliessbar?: boolean } = {}) {
    const c = h('div.dn-karte', { role: 'dialog' }, kids.filter((x): x is Node | string => !!x)), d = h('div.dn-decke', null, c); if (o.sanft) d.classList.add('sanft');
    d.addEventListener('click', (e) => { if (e.target === d && o.schliessbar) { sound('zu'); zu(); } }); deck.replaceChildren(d); return c;
  }
  const key = (label: string | Node | (string | Node)[], run: () => void, cls = '') => button(`key ${cls}`, label, run);

  /** Frau Schlummer says something, line by line. */
  function rede(lines: string[], done: () => void) {
    let i = 0; const fig = pic('schlummer', 1.15, 'redet', 'dn-redner'), text = h('span'), box = button('dn-rede', [h('b', null, 'Frau Schlummer'), text], next), d = h('div.dn-decke.sanft', null, fig, box);
    function next() { if (i >= lines.length) { zu(); sound('zu'); done(); return; } const t = lines[i++]; text.textContent = t; setClip(fig, /^(Gähn|Schnarch)/.test(t) ? 'schlaf' : i === lines.length ? 'winkt' : 'redet'); sound(/^(Gähn|Schnarch)/.test(t) ? 'gaehn' : 'redet'); }
    d.addEventListener('click', (e) => { if (e.target === d) next(); }); deck.replaceChildren(d); next();
  }
  const einmal = (id: string) => { if (st().gehoert.includes(id)) return false; st().gehoert.push(id); dirty = 0.1; return true; };

  /* ------------------------------------------------------------ screens */
  function go(to: Schirm) {
    schirm = to; input.release(); b.fx.clear(); zu(); toastEl.hidden = true; hand?.remove(); hand = null; veil = 1; later = []; if (to !== 'fahrt') brett = null; if (to !== 'werk') werk = null; if (to !== 'tal' && to !== 'titel' && to !== 'schuppen') tal = null;
    ctx.pausable(to !== 'titel'); base.replaceChildren(); layer.dataset.schirm = to;
    if (to === 'titel') titel(); if (to === 'karte') kartenrand(); if (to === 'schuppen') schuppen(); if (to === 'tal') talrand();
    layout();
  }
  function layout() { layer.classList.toggle('dn-breit', breit(view)); root.style.setProperty('--zoom', String(zoom(view))); brett?.layout(); werk?.layout(); tal?.layout(); karte.layout(); }

  function titel() {
    tal = new TalView(b, TITELTAL, () => {}, true); song('karte'); const s = st(), neu = !s.fahrten && !s.sterne.some(Boolean);
    base.append(h('div.dn-titel', null, h('div.dn-logo', null, 'Dampfnudel'), h('p.dn-unter', null, neu ? 'Sieben Jahre Verspätung, aber jetzt geht es los' : s.sterne.slice(0, HEIM).every(Boolean) ? 'Ausgeschlafen und überpünktlich' : `Verspätung: ${verspaetung(s)}`), h('div.unten', null, pic('schlummer', 0.8, neu ? 'schlaf' : 'winkt'), key(neu ? 'Aufwachen!' : 'Weiterfahren', () => { sound('pfiff'); if (einmal('anfang')) { base.replaceChildren(); rede(WELTEN[0].start, () => fahre({ n: 0 })); einmal('welt0'); } else { go('karte'); karte.show(false); } }), h('p.dn-klein', null, neu ? 'Mit einem Finger, ohne Zeitdruck' : `${s.sterne.filter(Boolean).length} von ${WELT * PRO} Halten, ${stempel(s)} Stempel`))));
  }
  function kartenrand() {
    const s = st(), n = naechstes(s), l = naechsterLohn(s), tagNeu = !s.tage[heute()] && s.sterne.filter(Boolean).length >= 3, werkNeu = schichtOffen(s, 0) && !s.schicht[0], neuLohn = Math.floor(stempel(s) / STUFE) > s.gesehen; song('karte');
    const nav = (id: string, p: Node, label: string, run: () => void, o: { neu?: boolean; zu?: string } = {}) => { const e = button(`dn-nav${o.neu ? ' neu' : ''}${o.zu ? ' zu' : ''}`, [p, label], () => { if (o.zu) { sound('nein'); toast(o.zu); return; } tap(); run(); }, { 'data-nav': id }); return e; };
    base.replaceChildren(
      h('div.dn-kopf', null, h('div.dn-tafel', null, h('small', null, s.sterne.slice(0, HEIM).every(Boolean) ? 'Dampfnudel fährt' : 'Aktuelle Verspätung'), h('b', null, s.sterne.slice(0, HEIM).every(Boolean) && !s.sterne[HEIM] ? 'pünktlich!' : verspaetung(s))), h('div.dn-konto', { 'aria-label': `${stempel(s)} Stempel` }, h('span', null, icon('stern', '#ffb52e', '#fff2b8', 20), stempel(s)), l ? h('div.dn-balken', { '--v': l.teil }, h('i')) : null)),
      button(`dn-buch${seiten(s).some((n, k) => n > s.gelesen[k]) ? ' neu' : ''}`, [pic('p-0', 0.5), 'Freunde'], () => { tap(); buch(); }, { 'data-nav': 'buch' }),
      h('div.dn-leiste', null,
        nav('schuppen', pic('i-schleife', 0.62), 'Lok', () => go('schuppen'), { neu: neuLohn }),
        nav('tag', pic('stempel', 0.9), 'Heute', tageskarte, { neu: tagNeu, zu: s.sterne.filter(Boolean).length < 3 ? 'Nach 3 Halten gibt es jeden Tag eine Extrafahrt.' : '' }),
        key([`${Math.floor(n / PRO) + 1}-${(n % PRO) + 1}`, h('small', null, s.sterne[n] ? 'Nochmal' : 'Los!')], () => { tap(); fahre({ n }); }, 'dn-los'),
        nav('werk', pic('hebel', 0.9), 'Weichen', werkliste, { neu: werkNeu, zu: schichtOffen(s, 0) ? '' : 'Das Stellwerk öffnet nach 5 Halten.' }),
        nav('tal', pic('d-baum', 0.72), 'Mein Tal', () => go('tal'))));
  }

  /* ------------------------------------------------------------ a ride */
  const levelVon = (z: Ziel): Level => ('n' in z ? REISE[z.n] : tagLevel(z.tag)), weltVon = (z: Ziel) => ('n' in z ? Math.floor(z.n / PRO) : tagesWelt(tagLevel(z.tag)));
  const tagesWelt = (l: Level) => (l.stack ? 7 : /g/.test(l.map) ? 6 : l.steam ? 5 : /x/.test(l.map) ? 4 : /~/.test(l.map) ? 3 : /1/.test(l.map) ? 2 : /\+/.test(l.map) ? 1 : 0);
  function fahre(z: Ziel) {
    const w = weltVon(z), s = st();
    if ('n' in z && einmal(`welt${w}`)) { zu(); rede(WELTEN[w].start, () => fahre(z)); return; }
    go('fahrt'); ziel = z; if ('n' in z) s.letzte = z.n; s.fahrten++;
    const was = 'n' in z && s.offen?.n === z.n ? s.offen.moves : ''; s.offen = null;
    const l = levelVon(z);
    brett = new Brett(b, l, WELTEN[w], { changed: leiste, why: (q) => { if (SPRUCH[q]) toast(SPRUCH[q]); if (q === 'dampf') { const k = base.querySelector('.dn-kessel'); k?.classList.remove('leer'); void (k as HTMLElement)?.offsetWidth; k?.classList.add('leer'); } }, won: geschafftKarte, happened: () => {} }, was);
    song(WELTEN[w].song);
    base.replaceChildren(
      h('div.dn-oben', null, button('dn-rund', icon('karte'), () => { sound('zu'); merke(); go('karte'); karte.show(false); }, { 'aria-label': 'Zur Karte' }), h('div.dn-name', null, h('b', 'n' in z && WELTEN[w].names[z.n % PRO].length > 17 ? { class: 'lang' } : null, 'n' in z ? `${w + 1}-${(z.n % PRO) + 1} ${WELTEN[w].names[z.n % PRO]}` : 'Fahrt des Tages'), h('span.dn-stand'))),
      h('div.dn-unten', null, button('dn-werkzeug', [icon('zurueck'), 'Zurück'], () => brett?.undo(), { 'data-tu': 'zurueck' }), button('dn-werkzeug', [icon('besen'), 'Neu'], () => brett?.clear(), { 'data-tu': 'neu' }), button('dn-werkzeug', [icon('tipp', '#ffe27a', '#fff3df'), 'Tipp'], () => { const gone = brett?.help(); if (gone) toast('Bis hierhin war es gut. So geht es weiter!'); }, { 'data-tu': 'tipp' })));
    if (l.steam) base.append(h('div.dn-kessel', { 'aria-label': 'Wasser im Kessel' }));
    leiste();
    if ('n' in z && einmal(`regel${w}`)) toastLang(WELTEN[w].rule); else if (/w/.test(l.map) && einmal('wagen')) toastLang('Der Wagen da steht frei herum. Fahr drüber, dann hängt er hinten dran und bringt einen Sitzplatz mit.');
    else if (!('n' in z) && einmal(`regel${w}`)) toastLang(WELTEN[w].rule);
    else if ('n' in z && WELTEN[w].mehr && z.n % PRO >= WELTEN[w].mehr!.ab && einmal(`mehr${w}`)) toastLang(WELTEN[w].mehr!.text);
    else if ('n' in z && z.n === 1 && einmal('stempel')) toastLang('Drei Stempel gibt es: fürs Ankommen, für die kürzeste Strecke und für die goldene Münze. Es geht auch nacheinander.');
    if ('n' in z && z.n === 0 && !s.sterne[0]) { hand = h('div.dn-hand', null, icon('finger', '#5a3a50', '#fff3df', 44)); base.append(hand); }
  }
  const toastLang = (t: string) => { toast(t); toastT = 6.5; };
  function merke() { if (brett && !brett.won && 'n' in ziel) st().offen = brett.track.moves ? { n: ziel.n, moves: brett.track.moves } : null; write(); }
  function leiste() {
    const t = brett?.track, e = base.querySelector('.dn-stand'); if (!t || !e) return; const l = t.l, k = t.rails, alt = 'n' in ziel ? st().sterne[ziel.n] : 0;
    e.replaceChildren(h('span', { class: k <= l.par ? 'gut' : '' }, `Gleise ${k} / ${l.par}`), alt ? sterne(alt, 14) : ''); base.querySelector<HTMLButtonElement>('[data-tu=zurueck]')!.disabled = !brett!.canUndo; base.querySelector<HTMLButtonElement>('[data-tu=neu]')!.disabled = t.steps.length < 2;
    const c = base.querySelector('.dn-kessel'); if (c && l.steam) c.replaceChildren(...Array.from({ length: l.steam }, (_, i) => icon('tropfen', i < t.steam ? '#7fd4ff' : '#5a5478', i < t.steam ? '#e6fbff' : '#5a5478', 18)));
    if (k > 0 && hand) { hand.remove(); hand = null; }
  }
  function geschafftKarte() {
    const s = st(), t = brett!.track, l = t.l, got = 1 | (t.rails <= l.par ? 2 : 0) | (t.stamp ? 4 : 0), vorher = stempel(s), z = ziel; let alt = 0, neu = got; hand?.remove(); hand = null; toastEl.hidden = true; s.heim += t.waiting.length;
    if ('n' in z) { alt = s.sterne[z.n]; neu = alt | got; s.sterne[z.n] = neu; s.offen = null; } else { alt = s.tage[z.tag] ?? 0; s.tage[z.tag] = alt | got; neu = alt | got; }
    write(); sound('fest'); const nachher = stempel(s);
    warte(1.25, () => {
      const lohn = naechsterLohn(s), st3 = (bit: number, label: string, i: number) => { const da = !!(neu & bit), e = h(da ? 'div.da' : 'div', { '--i': i }, icon('stern', da ? '#ffac1f' : '#d9bfa0', da ? '#fff2b8' : '#d9bfa0', 38), label); if (da) warte(0.25 + i * 0.22, () => sound('stempel', i * 3)); return e; };
      const weiter = () => { tap(); if ('n' in z) nachFahrt(z.n, vorher, nachher, alt); else { zu(); belohne(vorher, nachher, () => neueSeite(() => { go('karte'); karte.show(false); })); } };
      karteAuf([h('h2', null, neu === 7 && alt !== 7 ? 'Alle Stempel!' : 'Alle daheim!'), h('p.dn-durchsage', null, DURCHSAGEN[(s.fahrten * 7 + l.par) % DURCHSAGEN.length]), h('div.dn-stempel', null, st3(1, 'Angekommen', 0), st3(2, `${got & 2 ? t.rails : l.par} Gleise`, 1), st3(4, 'Goldmünze', 2)),
        'n' in z ? null : h('p', null, `${serie(s)} ${serie(s) === 1 ? 'Tag' : 'Tage'} in Folge gefahren`),
        lohn ? h('div.dn-lohn', null, lohnBild(lohn.lohn, true), h('div', null, nachher > vorher && Math.floor(nachher / STUFE) > Math.floor(vorher / STUFE) ? 'Ein Geschenk ist da!' : `Noch ${lohn.rest} Stempel bis zum nächsten Geschenk`, h('div.dn-balken', { '--v': lohn.teil }, h('i')))) : null,
        h('div.dn-reihe', null, key('Nochmal', () => { tap(); fahre(z); }, 'quiet'), key('Weiter', weiter, 'gross'))], { sanft: true });
    });
  }
  /** Presents first, then what the stretch has to tell, then the next station. */
  function nachFahrt(n: number, vorher: number, nachher: number, alt: number) {
    const s = st(), w = Math.floor(n / PRO);
    zu(); belohne(vorher, nachher, () => neueSeite(() => {
      const heim = () => { go('karte'); karte.show(!alt); };
      if (geschafft(s, w) === PRO && einmal(`ende${w}`)) { rede(WELTEN[w].end, () => { if (w >= 7 || s.sterne.every(Boolean)) abspann(heim); else heim(); }); return; }
      if (w < WELT - 1 && weltOffen(s, w + 1) && einmal(`auf${w + 1}`)) { heim(); warte(1.2, () => toast(`Neue Strecke: ${WELTEN[w + 1].name}!`)); return; }
      if (n === 4 || n === 2) { heim(); if (n === 4) warte(1.2, () => toast('Das Stellwerk hat jetzt geöffnet!')); else warte(1.2, () => toast('Ab jetzt gibt es jeden Tag eine Extrafahrt!')); return; }
      const next = n + 1; if (!alt && next % PRO && levelOffen(s, next) && !s.sterne[next]) fahre({ n: next }); else heim();
    }));
  }
  function abspann(done: () => void) { const s = st(); b.fx.jubel(view.width / 2, view.height / 2, 40); karteAuf([h('h2', null, s.sterne.every(Boolean) ? 'Überpünktlich!' : s.sterne.slice(0, HEIM).every(Boolean) ? 'Verspätung: keine!' : 'Endstation Zuhause'), h('div.dn-bild', null, pic('schlummer', 0.72, 'froh')), h('p', null, `${s.heim} Fahrgäste sicher nach Hause gebracht, ${stempel(s)} Stempel gesammelt. Danke, dass du mit Dampfnudel gefahren bist.`), h('p', null, s.sterne.every(Boolean) ? 'Jeden Tag wartet eine neue Extrafahrt.' : s.sterne.slice(0, HEIM).every(Boolean) ? 'Frau Schlummer gähnt schon wieder. Da oben, war das nicht eine Wolke?' : 'Ein paar Halte sind noch offen. Die warten gern.'), key('Weiterfahren', () => { tap(); zu(); done(); })]); sound('fest'); }

  /* ----------------------------------------------------------- presents */
  const artName: Record<Art, string> = { lack: 'Neuer Lack', hut: 'Neuer Hut', rauch: 'Neuer Dampf', pfiff: 'Neuer Pfiff', deko: 'Für dein Tal' };
  function lohnBild(l: Lohn, klein = false): Node {
    if (l.art === 'lack') { const c = LACKE[l.id]; return h('span.dn-farbe', { '--a': c.body, '--b': c.trim, '--c': c.wagon }); }
    if (l.art === 'hut') return pic(`i-${l.id}`, klein ? 0.65 : 1.6); if (l.art === 'deko') return pic(l.id.startsWith('h-') ? l.id : `d-${l.id}`, klein ? 0.65 : 1.6);
    return rauchBild(l.art === 'rauch' ? l.id : 'note', klein ? 34 : 84);
  }
  const rauchBild = (id: string, size: number) => { const c = document.createElement('canvas'); c.width = c.height = 9; const g = c.getContext('2d')!, img = Object.fromEntries([['herz', '#ff7fa5'], ['stern', '#ffc23d'], ['blume', '#ff9fcb'], ['note', '#7a62b8'], ['blase', '#7fc4f0'], ['wolke', '#ffffff'], ['bunt', '#ffffff']])[id], rows: Record<string, string[]> = { herz: ['.xx.xx.', 'xxxxxxx', 'xxxxxxx', 'xxxxxxx', '.xxxxx.', '..xxx..', '...x...'], stern: ['...x...', '...x...', '..xxx..', 'xxxxxxx', '..xxx..', '...x...', '...x...'], blume: ['..xx...', '.xxxxx.', 'xx...xx', 'xx...xx', 'xx...xx', '.xxxxx.', '..xx...'], note: ['..xxxx.', '..x..x.', '..x..x.', '..x..x.', '.xx.xx.', 'xxxxxx.', '.x..x..'], blase: ['..xxx..', '.x...x.', 'x.xx..x', 'x.x...x', 'x.....x', '.x...x.', '..xxx..'], wolke: ['.......', '..xx...', '.xxxxx.', 'xxxxxxx', 'xxxxxxx', '.xxxxx.', '.......'], bunt: ['.......', '..xx...', '.xxxxx.', 'xxxxxxx', 'xxxxxxx', '.xxxxx.', '.......'] }; rows[id].forEach((q, y) => [...q].forEach((ch, x) => { if (ch === 'x') { g.fillStyle = id === 'bunt' ? ['#ff7f9f', '#ffb04a', '#ffe06a', '#8fdc7a', '#6fc4f0', '#b594f5', '#ff7f9f'][x] : img; g.fillRect(x + 1, y + 1, 1, 1); } })); return h('i.dn-icon', { '--u': `url(${c.toDataURL()})`, '--s': `${size}px` }); };
  function belohne(from: number, to: number, done: () => void) {
    const a = Math.floor(from / STUFE), z = Math.min(LOEHNE.length, Math.floor(to / STUFE)); if (z <= a) { done(); return; }
    const l = LOEHNE[a]; sound('lohn'); ctx.haptic('cheer');
    const nutze = l.art === 'deko' ? null : key('Gleich anprobieren', () => { tap(); trage(l.art, l.id); zu(); belohne((a + 1) * STUFE, to, done); });
    karteAuf([h('h2', null, artName[l.art]), h('div.dn-bild', null, lohnBild(l)), h('p', null, l.name), nutze, key(nutze ? 'Später' : 'Wie schön!', () => { tap(); zu(); belohne((a + 1) * STUFE, to, done); }, nutze ? 'quiet' : '')]);
  }
  function trage(art: Art, id: string) { const s = st(); if (art === 'lack') s.lack = id; if (art === 'hut') s.hut = id; if (art === 'rauch') s.rauch = id; if (art === 'pfiff') { s.pfiff = id; sound('pfiff'); } dirty = 0.1; }

  /* ------------------------------------------------------ friends' book */
  const herzen = (n: number, size = 16) => h('span.dn-sterne', null, Array.from({ length: SEITEN }, (_, i) => icon('herz', i < n ? '#ff6f8f' : '#00000026', i < n ? '#ffd0da' : '#00000026', size)));
  /** One new page a ride is enough, the others wait in the book. */
  function neueSeite(done: () => void) {
    const s = st(), n = seiten(s), k = n.findIndex((x, i) => x > s.gelesen[i]); if (k < 0) { done(); return; }
    const f = FREUNDE[k], i = s.gelesen[k]++; dirty = 0.1; sound('blaettern');
    karteAuf([h('h2', null, i ? `${f.name} erzählt` : `Neuer Freund: ${f.name}`), h('div.dn-bild', null, pic(`f-${k}`, 1.9, i + 1 === SEITEN ? 'froh' : 'winkt')), herzen(i + 1, 22), h('p.dn-seite', null, f.seiten[i]), key('Weiter', () => { tap(); zu(); done(); })]);
  }
  function buch() {
    const s = st(), n = seiten(s);
    karteAuf([h('h2', null, 'Freundebuch'), h('p', null, 'Was haben alle sieben Jahre lang gemacht? Bring sie heim, dann erzählen sie es.'),
      h('div.dn-liste', null, FREUNDE.map((f, k) => button(`dn-zeile${n[k] > s.gelesen[k] ? ' neu' : ''}`, [h('span.dn-kopfbild', null, pic(`p-${k}`, 0.52, '', n[k] ? '' : 'dark')), h('div', null, n[k] ? f.name : '???', h('small', null, n[k] ? f.ist : 'Noch nicht kennengelernt')), herzen(n[k], 13)], () => { tap(); freund(k); }, { 'data-freund': k }))), key('Zurück', () => { sound('zu'); zu(); kartenrand(); }, 'quiet')], { schliessbar: false });
  }
  function freund(k: number) {
    const s = st(), f = FREUNDE[k], n = seiten(s)[k], rest = bisSeite(s, k); if (n > s.gelesen[k]) { s.gelesen[k] = n; dirty = 0.1; } sound('blaettern');
    karteAuf([h('h2', null, n ? f.name : '???'), n ? h('p', null, f.ist) : null, h('div.dn-bild', null, n ? pic(`f-${k}`, 1.9, n === SEITEN ? 'froh' : 'idle') : pic(`p-${k}`, 1.6, '', 'dark')), herzen(n, 22),
      ...f.seiten.slice(0, n).map((t) => h('p.dn-seite', null, t)), rest ? h('div.dn-lohn', null, h('div', null, `Noch ${rest.fehlt} Mal nach Hause bringen, dann geht es weiter.`, h('div.dn-balken', { '--v': rest.teil }, h('i')))) : h('p', null, 'Ihr seid jetzt richtig dicke Freunde.'),
      n ? h('p.dn-klein2', null, 'Erfüllte Wünsche in deinem Tal zählen doppelt.') : null, key('Zurück', () => { sound('zu'); buch(); }, 'quiet')]);
  }

  /* --------------------------------------------------------- the shed */
  let reiter: Art = 'lack';
  function schuppen() {
    const s = st(); s.gesehen = Math.floor(stempel(s) / STUFE); dirty = 0.1; tal = new TalView(b, SCHAUTAL, () => {}, true, true);
    const gitter = h('div.dn-gitter'), reihe = h('div.dn-reiter');
    const fuelle = () => {
      const cur = { lack: s.lack, hut: s.hut, rauch: s.rauch, pfiff: s.pfiff, deko: '' }[reiter], list: [string, string][] = reiter === 'lack' ? Object.entries(LACKE).map(([k, v]) => [k, v.name]) : reiter === 'hut' ? [['', 'Ohne'], ...Object.entries(HUETE)] : reiter === 'rauch' ? Object.entries(RAUCH) : Object.entries(PFIFFE);
      reihe.replaceChildren(...([['lack', 'Lack'], ['hut', 'Hut'], ['rauch', 'Dampf'], ['pfiff', 'Pfiff']] as [Art, string][]).map(([a, n]) => button(a === reiter ? 'an' : '', n, () => { reiter = a; tap(); fuelle(); gitter.scrollTop = 0; })));
      gitter.replaceChildren(...list.map(([id, name]) => {
        const da = hat(s, reiter, id), bild = reiter === 'lack' ? lohnBild({ art: 'lack', id, name }) : reiter === 'hut' ? (id ? pic(`i-${id}`, 0.85, '', da ? '' : 'dark') : h('span', null, '–')) : rauchBild(reiter === 'rauch' ? id : 'note', 36), wann = LOEHNE.findIndex((l) => l.art === reiter && l.id === id);
        return button(`dn-wahl${id === cur ? ' an' : ''}${da ? '' : ' zu'}`, [da ? bild : reiter === 'hut' ? bild : icon('schloss', '#b8a294', '#8a7468', 30), da ? name : `${(wann + 1) * STUFE} Stempel`], () => { if (!da) { sound('nein'); toast(`Gibt es bei ${(wann + 1) * STUFE} Stempeln.`); return; } if (reiter !== 'pfiff') sound('setz'); trage(reiter, id); fuelle(); });
      }));
    };
    fuelle(); base.append(button('dn-rund dn-zurueck', icon('karte'), () => { sound('zu'); go('karte'); karte.show(false); }, { 'aria-label': 'Zur Karte' }), h('div.dn-blatt', null, reihe, gitter));
  }

  /* --------------------------------------------------- the day, the box */
  function tageskarte() {
    const s = st(), d = heute(), wt = ['So', 'Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa'];
    karteAuf([h('h2', null, 'Fahrt des Tages'), h('p', null, 'Jeden Tag eine neue Strecke. Verpasst? Eine Woche lang fährt sie noch.'), serie(s) ? h('p', null, `${serie(s)} ${serie(s) === 1 ? 'Tag' : 'Tage'} in Folge`) : null,
      h('div.dn-liste', null, Array.from({ length: 7 }, (_, i) => { const day = d - i, q = new Date(day * 864e5), b0 = s.tage[day] ?? 0; return button(`dn-zeile${i ? '' : ' an'}`, [h('div', null, i === 0 ? 'Heute' : i === 1 ? 'Gestern' : `${wt[q.getUTCDay()]}, ${q.getUTCDate()}.${q.getUTCMonth() + 1}.`, h('small', null, WELTEN[tagesWelt(tagLevel(day))].name)), sterne(b0, 20)], () => { tap(); fahre({ tag: day }); }); })), key('Zurück', () => { sound('zu'); zu(); }, 'quiet')], { schliessbar: true });
  }
  function werkliste() {
    const s = st();
    karteAuf([h('h2', null, 'Stellwerk'), h('p', null, 'Züge rollen herein. Tipp auf die Weichen, damit alle vor der richtigen Haustür landen.'),
      h('div.dn-liste', null, SCHICHTEN.map((q, i) => { const o = schichtOffen(s, i), da = !!s.schicht[i]; return h('div.dn-reihe', { style: 'margin:0' }, button('dn-zeile', [h('div', null, `${i + 1}. ${q.name}`, h('small', null, da ? `Endlos-Rekord: ${s.endlos[i]}` : `${q.goal} Züge`)), sterne(s.schicht[i], 18)], () => { tap(); schicht(i, false); }, { disabled: !o, 'data-schicht': i }), da ? button('dn-zeile', 'Endlos', () => { tap(); schicht(i, true); }, { style: 'width:auto' }) : null); })), key('Zurück', () => { sound('zu'); zu(); }, 'quiet')], { schliessbar: true });
  }
  function schicht(n: number, endlos: boolean) {
    go('werk'); song('werk'); const s = st(); s.fahrten++; let combo: HTMLElement | null = null;
    const stand = () => { const g = werk!.sim, e = base.querySelector('.dn-stand')!; e.replaceChildren(h('span.dn-herzen', null, Array.from({ length: 3 }, (_, i) => icon('herz', i < g.hearts ? '#ff6f8f' : '#6a5a86', i < g.hearts ? '#ffd0da' : '#6a5a86', 18))), endlos ? `${g.score} daheim` : `${g.score} / ${g.def.goal}`); combo?.remove(); combo = null; if (g.combo >= 5 && g.combo % 5 === 0) { combo = h('div.dn-combo', null, `${g.combo} am Stück!`); base.append(combo); const c = combo; warte(1.3, () => c.remove()); } };
    werk = new Werk(b, n, endlos, { changed: stand, over(won) {
      const g = werk!.sim, vorher = stempel(s), fehl = 3 - g.hearts; let rekord = false; sound(won || endlos ? 'fest' : 'falsch');
      if (endlos) { rekord = g.score > s.endlos[n]; s.endlos[n] = Math.max(s.endlos[n], g.score); } else if (won) s.schicht[n] |= 1 | (fehl <= 1 ? 2 : 0) | (fehl === 0 ? 4 : 0);
      write(); if (won) b.fx.jubel(view.width / 2, view.height / 2, 34);
      warte(1.3, () => { const nochmal = () => { tap(); schicht(n, endlos); }, heim = () => { tap(); zu(); belohne(vorher, stempel(s), () => { go('karte'); karte.show(false); werkliste(); }); };
        const mark = (bit: number, label: string, i: number) => h(s.schicht[n] & bit ? 'div.da' : 'div', { '--i': i }, icon('stern', s.schicht[n] & bit ? '#ffac1f' : '#d9bfa0', s.schicht[n] & bit ? '#fff2b8' : '#d9bfa0', 38), label);
        karteAuf(endlos ? [h('h2', null, rekord ? 'Neuer Rekord!' : 'Feierabend!'), h('p', null, `${g.score} Züge richtig gelenkt, ${g.points} Punkte.`), h('p', null, `Rekord: ${s.endlos[n]}`), h('div.dn-reihe', null, key('Zurück', heim, 'quiet'), key('Nochmal', nochmal, 'gross'))] : won ? [h('h2', null, 'Schicht geschafft!'), h('div.dn-stempel', null, mark(1, 'Geschafft', 0), mark(2, 'Höchstens 1 Fehler', 1), mark(4, 'Ohne Fehler', 2)), h('p', null, `${g.points} Punkte`), h('div.dn-reihe', null, key('Nochmal', nochmal, 'quiet'), key('Weiter', heim, 'gross'))] : [h('h2', null, 'Durcheinander!'), h('p', null, `${g.score} von ${g.def.goal} waren richtig. Schau auf die Blase am Schuppen: Dort siehst du, wer als Nächstes kommt.`), h('div.dn-reihe', null, key('Zurück', heim, 'quiet'), key('Nochmal', nochmal, 'gross'))]); });
    } });
    base.append(h('div.dn-oben', null, button('dn-rund', icon('karte'), () => { sound('zu'); go('karte'); karte.show(false); }, { 'aria-label': 'Zur Karte' }), h('div.dn-name', null, h('b', null, endlos ? `${SCHICHTEN[n].name}, endlos` : SCHICHTEN[n].name), h('span.dn-stand')))); stand();
    if (einmal('werk')) toastLang('Der rote Pfeil zeigt, wohin die Weiche führt. Ein Tipp stellt sie um.');
  }

  /* --------------------------------------------------------- own valley */
  function talrand() {
    const s = st(); tal = new TalView(b, s.tal, () => { dirty = 0.6; erfuellt(); }); song('wiese'); const band = h('div.dn-band'), fest = h('div.dn-fest');
    const fuelle = () => {
      const t = tal!, w = (id: string, kids: Node[], run?: () => void) => button(`dn-wahl${t.tool === id ? ' an' : ''}`, kids, run ?? (() => { t.tool = id; tap(); fuelle(); }), { 'data-tool': id });
      fest.replaceChildren(w('gleis', [h('span', null, 'Gleise')]), w('weg', [h('span', null, 'Weg')]), w('boden', [h('span', null, 'Boden')], () => { const auf = WELTEN.filter((_, i) => weltOffen(s, i)), i = auf.findIndex((x) => x.id === s.tal.boden); s.tal.boden = auf[(i + 1) % auf.length].id; sound('blaettern'); t.layout(); dirty = 0.3; toast(auf.length > 1 ? t.welt.name : 'Neue Böden gibt es mit neuen Strecken.'); }), w('wagen', [h('span', null, `Wagen ${s.tal.wagen}`)], () => { s.tal.wagen = (s.tal.wagen + 1) % 5; tap(); dirty = 0.3; fuelle(); }));
      const x = band.scrollLeft, y = band.scrollTop;
      band.replaceChildren(...Object.keys(DEKO).sort((p, q) => rang(p) - rang(q)).map((id) => { const da = hat(s, 'deko', id), e = w(id, [pic(id.startsWith('h-') ? id : `d-${id}`, 0.62, '', da ? '' : 'dark')], da ? undefined : () => { sound('nein'); toast(`${DEKO[id]}: Gibt es bei ${(LOEHNE.findIndex((l) => l.id === id && l.art === 'deko') + 1) * STUFE} Stempeln.`); }); e.setAttribute('aria-label', DEKO[id]); if (!da) e.classList.add('zu'); return e; }));
      band.scrollLeft = x; band.scrollTop = y;
    };
    const rang = (id: string) => (ANFANG.includes(id) ? ANFANG.indexOf(id) - 9 : LOEHNE.findIndex((l) => l.id === id && l.art === 'deko'));
    base.append(h('div.dn-oben', null, button('dn-rund', icon('karte'), () => { sound('zu'); write(); go('karte'); karte.show(false); }, { 'aria-label': 'Zur Karte' }), h('div.dn-name', null, h('b', null, 'Mein Tal'), h('span.dn-nurhoch', null, 'Bau, was dir gefällt'))), h('div.dn-palette', null, fest, band)); fuelle(); wuensche();
    /** A neighbour asks for one thing at a time; the next wish comes after another ride. */
    function wuensche() {
      if (s.wunsch && !s.tal.ding.includes(`h-${s.wunsch.kind}`)) s.wunsch = null;
      if (!s.wunsch && s.fahrten >= s.wunschAb) {
        const wer = [...new Set(s.tal.ding.filter((d) => d.startsWith('h-')).map((d) => Number(d[2])))], was = Object.keys(DEKO).filter((d) => !d.startsWith('h-') && hat(s, 'deko', d)), wahl = wer.flatMap((kind) => was.filter((id) => !daneben(kind, id)).map((id) => ({ kind, id })));
        if (wahl.length) { s.wunsch = wahl[Math.floor(Math.random() * wahl.length)]; dirty = 0.1; }
      }
      base.querySelector('.dn-wunsch')?.remove(); const w = s.wunsch; if (!w) return;
      base.append(button('dn-wunsch', [pic(`p-${w.kind}`, 0.38), h('span', null, h('small', null, FREUNDE[w.kind].bitte), DEKO[w.id]), pic(`d-${w.id}`, 0.55)], () => { tal!.tool = w.id; tap(); fuelle(); toast(`Stell es direkt neben das Haus von ${FREUNDE[w.kind].name}.`); }));
    }
    function erfuellt() {
      const w = s.wunsch; if (!w) { wuensche(); return; } if (!daneben(w.kind, w.id)) { if (!s.tal.ding.includes(`h-${w.kind}`)) wuensche(); return; }
      const c = s.tal.ding.indexOf(`h-${w.kind}`), l = tal!.lage; s.wunsch = null; s.wunschAb = s.fahrten + 1; s.lieb[w.kind]++; sound('daheim'); ctx.haptic('cheer'); toast(`${FREUNDE[w.kind].name} freut sich riesig!`);
      const cx = c % s.tal.w, cy = Math.floor(c / s.tal.w); b.fx.jubel(l.x + ((l.flip ? cy : cx) + 0.5) * 30, l.y + ((l.flip ? cx : cy) + 0.5) * 26 - 10, 18, 'herz'); wuensche(); warte(1.4, () => neueSeite(() => {}));
    }
    function daneben(kind: number, id: string) { const { w, h: hh, ding } = s.tal; return ding.some((d, c) => d === `h-${kind}` && [-1, 0, 1].some((y) => [-1, 0, 1].some((x) => { const u = (c % w) + x, v = Math.floor(c / w) + y; return u >= 0 && v >= 0 && u < w && v < hh && ding[v * w + u] === id; }))); }
    if (einmal('tal')) toastLang('Das ist dein Tal. Zieh mit dem Finger neue Gleise und stell auf, was du magst. Wer am Gleis wohnt, fährt mit.');
  }

  /* ------------------------------------------------------------- input */
  input.on('down', (t) => { if (toastT > 0 && toastT < 5.5) toastT = Math.min(toastT, 0.12); if (deck.childElementCount) return; if (schirm === 'fahrt') brett?.down(t.id, t.x, t.y); else if (schirm === 'werk') werk?.down(t.x, t.y); else if (schirm === 'karte') karte.down(t.id, t.x, t.y); else tal?.down(t.id, t.x, t.y); });
  input.on('move', (t) => { if (schirm === 'fahrt') brett?.move(t.id, t.x, t.y); else if (schirm === 'karte') karte.move(t.id, t.x, t.y); else tal?.move(t.id, t.x, t.y); });
  input.on('up', (t) => { if (schirm === 'fahrt') brett?.up(t.id); else if (schirm === 'karte') karte.up(t.id, t.x, t.y); else tal?.up(t.id); });
  input.on('key', (k) => { if (deck.childElementCount) return; const d = ['ArrowRight', 'ArrowDown', 'ArrowLeft', 'ArrowUp'].indexOf(k), e = ['KeyD', 'KeyS', 'KeyA', 'KeyW'].indexOf(k); if (schirm === 'fahrt') { if (d >= 0 || e >= 0) brett?.key(d >= 0 ? d : e); if (k === 'KeyZ' || k === 'Backspace') brett?.undo(); if (k === 'KeyR') brett?.clear(); } else if (schirm === 'karte' && (d === 1 || d === 3)) karte.wheel(d === 1 ? 160 : -160); });
  const rad = (e: WheelEvent) => { if (schirm === 'karte' && !deck.childElementCount) karte.wheel(e.deltaY); }; ctx.canvas.addEventListener('wheel', rad, { passive: true });
  const ab = view.onResize(() => layout());
  go('titel');

  const game = {
    update(dt: number) {
      time += dt; veil = Math.max(0, veil - dt * 3.5); b.fx.update(dt);
      if (toastT > 0 && (toastT -= dt) <= 0) toastEl.hidden = true;
      if (dirty > 0 && (dirty -= dt) <= 0) write();
      if (later.length) { const now = later; later = []; for (const l of now) { l.t -= dt; if (l.t <= 0) l.f(); else later.push(l); } }
      if (schirm === 'fahrt') brett?.update(dt); else if (schirm === 'werk') { werk?.update(dt); } else if (schirm === 'karte') karte.update(dt); else tal?.update(dt);
      if (hand && brett) { const u = (time * 0.32) % 1.25, p = brett.weg(Math.min(1, u)); hand.style.transform = `translate(${(p.x * view.css) / zoom(view)}px, ${(p.y * view.css) / zoom(view)}px)`; hand.style.opacity = u > 1.1 ? '0' : '1'; }
    },
    render() {
      animate(time);
      if (schirm === 'fahrt') brett?.render(); else if (schirm === 'werk') werk?.render(); else if (schirm === 'karte') karte.render(); else tal?.render();
      ctx.canvas.style.opacity = veil > 0 ? String(1 - veil) : '';
    },
    pause() { merke(); }, destroy() { ab(); ctx.canvas.removeEventListener('wheel', rad); r.destroy(); },
    /** Handles for ?debug and the phone checks. */
    debug: { save, karte, go, fahre, schicht, tageskarte, werkliste, buch, freund, neueSeite, abspann, belohne, get brett() { return brett; }, get werk() { return werk; }, get tal() { return tal; }, get schirm() { return schirm; }, bits, r },
  };
  return game;
};
export default create;
