import type { Viewport } from '@kit';
import { CHARMS, HATS, LEVELS, MEMBERS, PLACES, TRACKS, WISHES, placeOf, trackOf, type BossId, type CharmId, type HatId, type Line, type MemberId, type PlaceId } from '../data';
import { SONGS, type SongId } from '../music/songs';
import type { SongSpec } from '../music/arrange';
import { STYLE_NAMES } from '../music/composer';
import type { Chart, Level, Move } from '../play/chart';
import { GIFTS, MOST, newRun, offer, take, type Run } from '../play/endless';
import { ownId, type Gain, type Outcome, type Own, type Progress } from '../progress';
import type { SfxName } from '../sound';
import { h, type Pictures } from './bits';

/** What can be put on stage: a song of the campaign, the song of the day, or one made up on the spot. */
export interface Piece { spec: SongSpec; song: SongId | null; day: string | null; place: PlaceId; own?: string; run?: Run }
export interface App {
  view: Viewport; layer: HTMLElement; pics: Pictures; progress: Progress;
  sound(name: SfxName, pitch?: number): void;
  /** Where the band stands behind a menu, as a part of the height. */
  scene(place: PlaceId, lift: number): void;
  /** Puts the band right above an element. */
  under(el: HTMLElement, middle?: boolean): void;
  music(spec: SongSpec | null, part?: string): void;
  charts(p: Piece): Chart[];
  daily(): Piece; made(o: Pick<Own, 'seed' | 'style' | 'pace'> & { title?: string }): Piece; rain(r: Run): void;
  perform(p: Piece, level: Level): void;
  again(): void;
  calibrate(what: 'ear' | 'eye' | null): void;
  /** Moves the sound by this many seconds, or sets the tempo of the drops. */
  tune(by: { sound?: number; picture?: number; reset?: boolean }): void;
  dressed(): void;
  title(): void;
}
export interface Report { piece: Piece; outcome: Outcome; gain: Gain; counts: readonly number[]; lates: readonly number[]; over: boolean; fixed: boolean }

const LEARN: Record<Move | 'tap' | 'duel', { title: string; text: string; pics: string[] }> = {
  tap: { title: 'Tippen', text: 'Vier Trommeln, vier Bahnen. Tippe irgendwo auf eine Bahn, wenn ihr Tropfen unten auf die Trommel fällt. Goldene Tropfen füllen den Regenbogen.', pics: ['drop0', 'dropg', 'drop3'] },
  pair: { title: 'Zu zweit', text: 'Ein Faden zwischen zwei Tropfen heißt: beide zugleich. Nimm zwei Daumen.', pics: ['drop0', 'drop2'] },
  hold: { title: 'Halten', text: 'Wo ein Wasserstrahl am Tropfen hängt, bleibt der Daumen liegen, bis der Strahl zu Ende ist.', pics: ['drop1'] },
  slide: { title: 'Gleiten', text: 'Schlängelt sich der Strahl zur Nachbarbahn, rutscht der Daumen einfach mit.', pics: ['drop0', 'drop1'] },
  flick: { title: 'Wischen', text: 'Fische wollen fliegen: auftippen und sofort wegwischen, egal in welche Richtung.', pics: ['fish1', 'fish3'] },
  roll: { title: 'Trommelwirbel', text: 'Hängt eine dicke Wolke über den Trommeln, tippe so schnell du kannst.', pics: ['roll'] },
  duel: { title: 'Das Duell', text: 'Erst spielt dein Gegenüber vor. Hör gut zu! Dann kommt dieselbe Melodie als Tropfen zu dir.', pics: ['note', 'dropg', 'note'] },
};
const nr = (n: number) => Math.round(n).toLocaleString('de-DE');
const median = (a: readonly number[]) => { const s = [...a].sort((x, y) => x - y); return s.length ? s[s.length >> 1] : 0; };

/** Every menu. One screen at a time lives in `box`, dialogs lie on top. */
export class Ui {
  private box = h('div.pp-box'); private over: HTMLElement | null = null; private timers: number[] = [];
  private member: MemberId = 'frosch'; private tab: 'hut' | 'charm' = 'hut';
  /** Runs on Backspace and Escape-like keys. */
  back: (() => void) | null = null;

  constructor(private a: App) { a.layer.append(this.box); }
  private get d() { return this.a.progress.data; }
  private later(ms: number, f: () => void) { this.timers.push(window.setTimeout(f, ms)); }
  private btn(cls: string, props: Record<string, unknown>, run: (e: MouseEvent) => void, ...kids: Parameters<typeof h>[2][]) { return h(`button.${cls}` as 'button', { type: 'button', ...props, onclick: run }, ...kids); }
  private key(label: string, run: () => void, cls = '', sound: SfxName | null = 'tap') { return this.btn(`key${cls ? `.${cls}` : ''}`, {}, () => { if (sound) this.a.sound(sound); run(); }, label); }
  private pic(s: string | string[], z = 1, clip?: string, cls?: string) { return this.a.pics.of(s, z, clip, cls); }
  private stars(n: number, z = 0.75) { return h('span.pp-stars', { 'aria-label': `${n} von 3 Sternen` }, [0, 1, 2].map((i) => this.pic(i < n ? 'i-stern' : 'i-stern-leer', z))); }
  private pearls(n: number | string, cls = '') { return h(`span.pp-pearls${cls && `.${cls}`}`, null, this.pic('i-perle', 1), h('b', null, typeof n === 'number' ? nr(n) : n)); }

  clear() { this.timers.forEach(clearTimeout); this.timers = []; this.box.replaceChildren(); this.over?.remove(); this.over = null; this.a.layer.querySelector('.pp-toast')?.remove(); this.back = null; this.a.layer.dataset.screen = ''; }
  private show(screen: string, back: (() => void) | null, ...kids: HTMLElement[]) { this.clear(); this.a.layer.dataset.screen = screen; this.box.append(...kids); this.back = back; }
  private lay(...kids: (HTMLElement | null)[]) { this.over?.remove(); const box = h('div.pp-over', null, h('div.pp-card', null, kids)); this.over = box; this.a.layer.append(box); return box; }
  private unlay() { this.over?.remove(); this.over = null; }
  private head(title: string, back: () => void) { this.back = () => { this.a.sound('back'); back(); }; const b = this.back; return h('header.pp-head', null, this.btn('pp-back', { 'aria-label': 'Zurück' }, b, h('i')), h('h2', null, title), this.pearls(this.d.pearls)); }

  /* ------------------------------------------------ title */
  title() {
    const { a, d } = this, next = a.progress.next() ?? 'regenbogenparade', fresh = d.totals.songs === 0, place = placeOf(next), day = a.daily();
    a.scene(place.id, 0.5); a.music(null); a.calibrate(null);
    const tile = (icon: string, label: string, run: () => void, note = '') => this.btn('pp-tile', {}, () => { a.sound('tap'); run(); }, h('span', null, this.pic(icon, 1.5)), label, note && h('em', null, note));
    const cheap = Object.values(HATS).some((x) => x.price && x.price <= d.pearls) && !d.hats.length;
    this.show('title', null,
      h('div.pp-logo', { 'aria-label': 'Pfützenpolka' }, h('strong', { 'aria-hidden': 'true' }, [...'Pfützen'].map((c, i) => h('span', { '--i': i }, c))), h('strong', { 'aria-hidden': 'true' }, [...'polka'].map((c, i) => h('span', { '--i': i + 3 }, c)))),
      h('div.pp-low', null,
        this.btn('key.pp-go', {}, () => { a.sound('tap'); if (fresh) this.intro(() => this.start(this.piece(next))); else this.song(this.piece(next), () => this.title()); }, h('span', null, fresh ? 'Losspielen' : 'Weiterspielen', h('small', null, `${place.name}: ${SONGS[next].title}`))),
        h('div.pp-tiles', null,
          tile('i-noten', 'Alle Lieder', () => this.place(d.place), `${a.progress.sum()}/${TRACKS.length * 3}`),
          tile('i-tag', 'Lied des Tages', () => this.song(day, () => this.title()), d.days[day.day!] === undefined ? 'neu' : ''),
          tile('i-schirm', 'Dauerregen', () => this.rain(), d.rain.run ? 'läuft' : d.rain.rounds ? `Runde ${d.rain.rounds + 1}` : 'neu'),
          tile('i-wuerfel', 'Werkstatt', () => this.workshop()),
          tile('i-hut', 'Garderobe', () => this.wardrobe(), cheap ? 'neu' : ''),
          tile('i-wunsch', 'Wünsche', () => this.wishes(), `${d.wishes.length}/${Object.keys(WISHES).length}`),
          tile('i-takt', 'Takt', () => this.takt(() => this.title())))));
    a.under(this.box.querySelector('.pp-low')!);
  }
  private intro(done: () => void) {
    this.talk([{ who: 'band', text: 'Hört ihr das? Nichts! Es regnet, aber der Regen macht keinen Ton mehr.' }, { who: 'band', text: 'Dann spielen wir ihm eben vor, wie das klingt. Stiefel an, Trommeln raus!' }], 'wurm', done);
  }
  piece(song: SongId): Piece { return { spec: SONGS[song], song, day: null, place: placeOf(song).id }; }

  /* ------------------------------------------------ campaign */
  place(id: PlaceId) {
    const { a, d } = this, i = PLACES.findIndex((p) => p.id === id), p = PLACES[i], open = a.progress.hasPlace(id); d.place = id; a.progress.write();
    a.scene(id, 0.2); a.music(null);
    const turn = (by: number) => this.btn('pp-turn', { 'aria-label': by < 0 ? 'Voriger Ort' : 'Nächster Ort', disabled: !PLACES[i + by] }, () => { a.sound('tap', by * 2); this.place(PLACES[i + by].id); }, h(by < 0 ? 'i.left' : 'i.right'));
    const got = p.tracks.reduce((s, t) => s + a.progress.stars(t.song), 0);
    this.show('place', null, h('div.pp-panel', { '--card': p.colors.card, '--cink': p.colors.ink },
      this.head('Alle Lieder', () => this.title()),
      h('div.pp-place', null, turn(-1), h('div', null, h('h3', null, p.name), h('p', null, open ? p.about : `Öffnet sich nach „${SONGS[PLACES[i - 1].tracks.at(-1)!.song].title}“.`), h('span.pp-sum', null, this.pic('i-stern', 0.7), `${got}/${p.tracks.length * 3}`)), turn(1)),
      h('div.pp-list', null, p.tracks.map((t, k) => {
        const free = a.progress.has(t.song), n = a.progress.stars(t.song), duel = t.learn === 'duel', fresh = free && !n, crown = d.songs[t.song]?.some((b) => b?.crown);
        return this.btn(`pp-ticket${free ? '' : '.shut'}${fresh ? '.fresh' : ''}`, { '--i': k }, () => { if (!free) { a.sound('nope'); this.toast('Hol dir erst einen Stern im Lied davor.'); return; } a.sound('tap', k * 2); this.song(this.piece(t.song), () => this.place(id)); },
          h('span.pp-stub', null, free ? (duel ? this.pic(p.boss, p.boss === 'wurm' ? 0.5 : 0.62, 'idle', 'boss') : h('b', null, String(k + 1))) : this.pic('i-schloss', 1)),
          h('span.pp-name', null, h('b', null, SONGS[t.song].title), h('small', null, duel ? `Duell mit ${p.bossName}` : free ? t.hint : 'Noch verschlossen')),
          free && h('span.pp-got', null, this.stars(n, 0.6), crown && this.pic('i-krone', 0.7)));
      }))));
  }

  /** One song before the concert: level, charm, start. */
  song(p: Piece, back: () => void) {
    const { a, d } = this, track = p.song ? trackOf(p.song) : null, place = PLACES.find((x) => x.id === p.place)!, rate = a.charts(p).map((c) => c.rating);
    if (p.song) { d.song = p.song; d.place = p.place; a.progress.write(); }
    a.scene(p.place, 0.2); a.music(p.spec, 'A');
    const levels = h('div.pp-levels', { role: 'radiogroup', 'aria-label': 'Stufe' });
    const paint = () => levels.replaceChildren(...LEVELS.map((l, i) => { const b = p.song ? a.progress.best(p.song, i as Level) : null; return this.btn('pp-level', { role: 'radio', 'aria-checked': String(d.level === i), '--i': i }, () => { a.sound('tap', i * 3); d.level = i as Level; a.progress.write(); paint(); }, h('b', null, l.name), h('i.pp-rate', { 'aria-label': `Schwierigkeit ${rate[i]} von 15` }, String(rate[i])), h('small', null, b ? this.stars(b.stars, 0.55) : null, b ? `${Math.floor(b.accuracy * 100)} %` : l.about), b?.crown ? this.pic('i-krone', 0.7, 'idle', 'crown') : null); }));
    paint();
    const record = p.day ? d.days[p.day] : undefined, charm = d.charm;
    this.show('song', null, h('div.pp-panel.pp-fit', { '--card': place.colors.card, '--cink': place.colors.ink },
      this.head(p.day ? 'Lied des Tages' : p.song ? place.name : 'Werkstatt', back),
      h('div.pp-poster', null, h('h3', null, p.spec.title), h('p', null, track ? track.hint : p.day ? (record === undefined ? 'Heute für alle dasselbe. Beim ersten Mal gibt es 25 Perlen extra.' : `Dein Bestwert heute: ${nr(record)}`) : 'Aus deiner Werkstatt.'), h('small', null, `${Math.round(p.spec.bpm)} Schläge pro Minute`)),
      levels,
      this.btn('pp-charm', {}, () => { a.sound('tap'); this.pickCharm(p, back); }, charm ? this.pic(`i-${charm}`, 1) : h('i.plus'), h('span', null, h('b', null, charm ? CHARMS[charm].name : 'Glücksbringer'), h('small', null, charm ? CHARMS[charm].about : 'Nichts dabei')), charm ? h('em', null, `Perlen ×${CHARMS[charm].pay.toLocaleString('de-DE')}`) : null),
      this.btn('key.pp-go', {}, () => { a.sound('tap'); this.start(p); }, 'Auf die Bühne!')));
  }
  private pickCharm(p: Piece, back: () => void) {
    const { d, a } = this, set = (c: CharmId | null) => { d.charm = c; a.progress.write(); a.sound('wear'); this.song(p, back); };
    if (!d.charms.length) { this.lay(h('h3', null, 'Noch kein Glücksbringer'), h('p', null, 'In der Garderobe gibt es sie für Perlen. Sie machen Lieder leichter, schwerer oder langsamer.'), h('div.pp-acts', null, this.key('Später', () => this.unlay(), 'quiet', 'back'), this.key('Zur Garderobe', () => { this.tab = 'charm'; this.wardrobe(() => this.song(p, back)); }))); return; }
    this.lay(h('h3', null, 'Was kommt mit?'), h('div.pp-options', null, this.btn('pp-option', { 'aria-pressed': String(!d.charm) }, () => set(null), h('i.plus'), h('span', null, h('b', null, 'Nichts'), h('small', null, 'Ganz ohne Hilfe'))), d.charms.map((c) => this.btn('pp-option', { 'aria-pressed': String(d.charm === c) }, () => set(c), this.pic(`i-${c}`, 1.1), h('span', null, h('b', null, CHARMS[c].name), h('small', null, CHARMS[c].about)), h('em', null, `×${CHARMS[c].pay.toLocaleString('de-DE')}`)))));
  }

  /** Everything that comes before the first note: a talk with the boss, and new moves. */
  start(p: Piece) {
    const { a, d } = this, go = () => (p.run ? a.rain(p.run) : a.perform(p, d.level)), track = p.song ? trackOf(p.song) : null, place = p.song ? placeOf(p.song) : null;
    const learn = () => { const chart = a.charts(p)[d.level], kinds: (Move | 'tap' | 'duel')[] = ['tap', ...(chart.notes.some((n) => n.twin !== undefined) ? ['pair' as const] : []), ...(['hold', 'slide', 'flick', 'roll'] as const).filter((k) => chart.notes.some((n) => n.kind === k)), ...(track?.learn === 'duel' ? ['duel' as const] : [])], cards = kinds.filter((x) => !d.seen.includes(`lern-${x}`)); const step = () => { const c = cards.shift(); if (!c) return go(); this.teach(c, () => { a.progress.see(`lern-${c}`); step(); }); }; step(); };
    if (track?.learn === 'duel' && place && !d.seen.includes(`vor-${place.id}`)) this.talk(place.before, place.boss, () => { a.progress.see(`vor-${place.id}`); learn(); }); else learn();
  }
  private teach(m: Move | 'tap' | 'duel', done: () => void) {
    const l = LEARN[m];
    this.lay(h('div.pp-demo', { 'data-move': m }, l.pics.map((s, i) => h('span', { '--i': i }, this.pic(s, 1.6, s === 'roll' || s === 'note' ? 'idle' : 'fall'))), h('i.thumb'), m === 'pair' ? h('i.thumb.two') : null), h('h3', null, l.title), h('p', null, l.text), h('div.pp-acts', null, this.key('Alles klar!', done)));
  }
  /** A talk, one line per tap. */
  talk(lines: readonly Line[], boss: BossId, done: () => void) {
    const place = PLACES.find((p) => p.boss === boss)!; let i = -1;
    const text = h('p'), name = h('b'), face = h('div.pp-face'), box = h('div.pp-talk', { role: 'button', tabindex: '0', onclick: () => step() }, face, h('div', null, name, text, h('i.pp-more')));
    const step = () => {
      const l = lines[++i]; if (!l) { box.remove(); this.back = null; done(); return; }
      const band = l.who === 'band', m = MEMBERS[i % MEMBERS.length]; box.classList.toggle('band', band); name.textContent = band ? m.name : place.bossName; text.textContent = l.text;
      face.replaceChildren(this.pic(band ? this.look(m.id) : l.who, band ? 2.2 : boss === 'wurm' ? 1.3 : 1.6, band ? 'idle' : 'sing')); box.classList.remove('pop'); void box.offsetWidth; box.classList.add('pop');
      const n = Math.min(6, 2 + l.text.length / 14); for (let k = 0; k < n; k++) this.later(k * 75, () => this.a.sound('talk', band ? 7 : boss === 'wels' ? -12 : boss === 'wolke' ? -7 : 0));
    };
    this.show('talk', step, box); step(); this.a.under(box, true);
  }
  private look(id: MemberId) { const hat = this.d.worn[id]; return hat ? [id, `${id}-${hat}`] : [id as string]; }

  loading(title: string, hint: string) { this.show('load', null, h('div.pp-load', null, h('div.pp-dots', null, [0, 1, 2, 3].map((i) => h('i', { '--i': i }))), h('h2', null, title), h('p', null, hint))); }
  failed(p: Piece) { this.show('load', null); this.lay(h('h3', null, 'Da ist eine Saite gerissen'), h('p', null, 'Das Lied ließ sich nicht aufnehmen. Versuch es noch einmal.'), h('div.pp-acts', null, this.key('Zurück', () => this.title(), 'quiet', 'back'), this.key('Nochmal', () => this.start(p)))); }

  /* ------------------------------------------------ after the concert */
  result(r: Report) {
    const { a } = this, { outcome: o, gain: g, piece: p } = r, i = p.song ? TRACKS.findIndex((t) => t.song === p.song) : -1, next = i >= 0 ? TRACKS[i + 1]?.song : undefined, won = o.stars > 0;
    const line = o.crown ? 'Kein einziger Patzer!' : r.over ? 'Platsch! Reingefallen.' : ['Das Publikum hat freundlich gehustet.', 'Die ersten Stiefel wippen mit.', 'Die ganze Pfütze tanzt!', 'Zugabe! Zugabe!'][o.stars], late = median(r.lates), off = r.lates.length > 14 && Math.abs(late) > 0.02;
    const stars = h('div.pp-big', null, [0, 1, 2].map(() => this.pic('i-stern-leer', 2))), pay = h('b', null, '0');
    const back = () => (p.song ? this.place(p.place) : p.own ? this.workshop() : this.title()), bars = this.spread(r.lates);
    const go = won && next && a.progress.has(next) ? this.key('Nächstes Lied', () => this.song(this.piece(next), () => this.place(placeOf(next).id)), 'pp-go') : this.key('Nochmal spielen', () => a.again(), 'pp-go');
    a.scene(p.place, 0.2);
    this.show('result', () => { a.sound('back'); back(); }, h('div.pp-panel.pp-fit.pp-result', { '--card': PLACES.find((x) => x.id === p.place)!.colors.card, '--cink': PLACES.find((x) => x.id === p.place)!.colors.ink },
      h('small.pp-what', null, `${p.spec.title} · ${LEVELS[o.level].name}`), stars, h('h2', null, line),
      h('div.pp-score', null, h('div', null, h('small', null, 'Punkte'), h('b', null, nr(o.score)), g.better && h('em', null, 'Rekord!')), h('div', null, h('small', null, 'Genau'), h('b', null, `${Math.floor(o.accuracy * 100)} %`)), h('div', null, h('small', null, 'Serie'), h('b', null, String(o.streak))), h('div', null, h('small', null, 'Perlen'), h('span', null, this.pic('i-perle', 0.9), pay))),
      h('div.pp-counts', null, ['Perfekt', 'Gut', 'Okay', 'Daneben'].map((n, k) => h('span', { 'data-g': 3 - k }, h('b', null, String(r.counts[3 - k])), n))),
      bars && h('div.pp-spread', null, h('span', null, 'zu früh'), bars, h('span', null, 'zu spät')),
      off && !r.fixed ? this.btn('pp-fix', {}, (e) => { a.sound('wear'); a.tune({ sound: late }); (e.currentTarget as HTMLElement).replaceWith(h('p.pp-done', null, 'Angepasst. Beim nächsten Lied sitzt es besser.')); }, h('span', null, `Du triffst meist ${Math.abs(Math.round(late * 1000))} ms zu ${late > 0 ? 'spät' : 'früh'}.`), h('b', null, 'Takt anpassen')) : null,
      this.news(g),
      g.opened.place ? h('p.pp-news', null, this.pic('i-schloss', 1), h('span', null, h('b', null, 'Neuer Ort: '), PLACES.find((x) => x.id === g.opened.place)!.name)) : null,
      h('div.pp-acts', null, this.key(p.song ? 'Alle Lieder' : 'Zurück', back, 'quiet', 'back'), won && next && a.progress.has(next) ? this.key('Nochmal', () => a.again(), 'quiet') : null, go)));
    for (let k = 0; k < o.stars; k++) this.later(350 + k * 330, () => { stars.children[k].replaceWith(this.pic('i-stern', 2, 'idle', 'in')); a.sound('star', k * 4); });
    if (o.crown) this.later(450 + o.stars * 330, () => { stars.append(this.pic('i-krone', 2, 'idle', 'in')); a.sound('crown'); });
    if (r.over || !won) a.sound('over');
    if (g.wishes.length) this.later(1700, () => a.sound('wish'));
    for (let k = 1; k <= 14; k++) this.later(500 + k * 45, () => (pay.textContent = nr((g.pearls * k) / 14)));
  }
  private news(g: Gain) { return g.wishes.map((w) => h('p.pp-news', null, this.pic(WISHES[w].hat ? `i-hut-${WISHES[w].hat}` : 'i-wunsch', 1.1), h('span', null, h('b', null, 'Wunsch erfüllt: '), WISHES[w].text, ` (+${WISHES[w].pearls} Perlen${WISHES[w].hat ? ` und ${HATS[WISHES[w].hat!].name}` : ''})`))); }
  /** How early and late the hits were, as small bars. */
  private spread(lates: readonly number[]) {
    if (lates.length < 8) return null;
    const n = 15, bins = new Array<number>(n).fill(0); for (const l of lates) bins[Math.max(0, Math.min(n - 1, Math.floor(((l + 0.12) / 0.24) * n)))]++;
    const top = Math.max(...bins); return h('div.pp-bars', { 'aria-hidden': 'true' }, bins.map((b, i) => h('i', { '--h': b / top, 'data-mid': i === 7 })));
  }

  /* ------------------------------------------------ endless rain */
  rain() {
    const { a, d } = this, { rain } = d, p = a.daily();
    a.scene('daecher', 0.2); a.music(null);
    const levels = h('div.pp-levels', { role: 'radiogroup', 'aria-label': 'Start' }), begin = () => { const run = newRun(Date.now() >>> 0, Math.min(2, d.level) as Level); this.start({ ...p, day: null, run }); };
    const paint = () => levels.replaceChildren(...LEVELS.slice(0, 3).map((l, i) => this.btn('pp-level', { role: 'radio', 'aria-checked': String(Math.min(2, d.level) === i), '--i': i }, () => { a.sound('tap', i * 3); d.level = i as Level; a.progress.write(); paint(); }, h('b', null, l.name)))); paint(); levels.classList.add('three');
    this.show('rain', null, h('div.pp-panel.pp-fit', { '--card': '#d6e2f7', '--cink': '#33406f' }, this.head('Dauerregen', () => this.title()),
      h('div.pp-poster', null, h('p', null, 'Ein kurzes Lied nach dem anderen, immer schneller. Jeder Patzer kostet einen Schirm. Ein Regenbogen bringt einen zurück.')),
      h('div.pp-score.two', null, h('div', null, h('small', null, 'Weiteste Runde'), h('b', null, rain.score ? String(rain.rounds + 1) : 'noch keine')), h('div', null, h('small', null, 'Meiste Punkte'), h('b', null, rain.score ? nr(rain.score) : 'noch keine'))),
      h('p.pp-mid', null, 'Womit fängt es an?'), levels,
      h('div.pp-acts', null, rain.run ? this.key('Von vorn', begin, 'quiet') : null, this.key(rain.run ? `Weiter in Runde ${rain.run.round + 1}` : 'In den Regen!', () => (rain.run ? a.rain(rain.run) : begin()), 'pp-go'))));
  }
  private umbrellas(n: number) { return h('div.pp-lives', { 'aria-label': `${n} Schirme` }, Array.from({ length: Math.max(6, n) }, (_, i) => this.pic('i-schirm', 0.9, 'idle', i < n ? 'on' : 'off'))); }
  /** Between two songs: one of three gifts. */
  gift(run: Run, on: (r: Run) => void) {
    const { a } = this; a.scene('daecher', 0.2); a.sound('wish');
    this.show('gift', () => this.title(), h('div.pp-panel.pp-fit', { '--card': '#d6e2f7', '--cink': '#33406f' }, h('div.pp-poster', null, h('h3', null, `Runde ${run.round} geschafft!`), h('p', null, `${nr(run.carry.score)} Punkte`)), this.umbrellas(run.lives), h('p.pp-mid', null, 'Such dir ein Geschenk aus:'),
      h('div.pp-options', null, offer(run).map((g) => this.btn('pp-option.pp-giftbox', {}, () => { a.sound('buy'); take(run, g); on(run); }, this.pic(GIFTS[g].icon === 'i-herz' ? 'herz' : GIFTS[g].icon, 1.2), h('span', null, h('b', null, GIFTS[g].name), h('small', null, g === 'schirme' && run.lives > MOST - 3 ? `Füllt deine Schirme auf ${MOST} auf` : GIFTS[g].about)), run.gifts.includes(g) ? h('em', null, `schon ${run.gifts.filter((x) => x === g).length}×`) : null)))));
  }
  dry(run: Run, g: Gain) {
    const { a } = this; a.scene('daecher', 0.2); a.sound('over'); if (g.wishes.length) this.later(1200, () => a.sound('wish'));
    this.show('dry', () => this.title(), h('div.pp-panel.pp-fit.pp-result', { '--card': '#d6e2f7', '--cink': '#33406f' }, h('small.pp-what', null, 'Dauerregen'), h('h2', null, run.round > 7 ? 'Klatschnass und stolz!' : run.round > 3 ? 'Was für ein Wetter!' : 'Nass bis auf die Socken.'),
      h('div.pp-score', null, h('div', null, h('small', null, 'Runde'), h('b', null, String(run.round + 1))), h('div', null, h('small', null, 'Punkte'), h('b', null, nr(run.carry.score)), g.better && h('em', null, 'Rekord!')), h('div', null, h('small', null, 'Serie'), h('b', null, String(run.carry.best))), h('div', null, h('small', null, 'Perlen'), h('span', null, this.pic('i-perle', 0.9), h('b', null, String(g.pearls))))),
      run.gifts.length ? h('div.pp-lives', null, run.gifts.map((x) => this.pic(GIFTS[x].icon === 'i-herz' ? 'herz' : GIFTS[x].icon, 0.9))) : null, this.news(g),
      h('div.pp-acts', null, this.key('Zurück', () => this.title(), 'quiet', 'back'), this.key('Nochmal', () => a.again(), 'pp-go'))));
  }

  /* ------------------------------------------------ workshop */
  workshop(o: { seed: number; style: number; pace: number } = this.bench ?? { seed: 1 + Math.floor(Math.random() * 4e9), style: Math.floor(Math.random() * STYLE_NAMES.length), pace: 1 }) {
    const { a, d } = this, p = a.made(o), n = STYLE_NAMES.length, id = ownId(o), kept = d.own.some((x) => ownId(x) === id); this.bench = o;
    a.scene(p.place, 0.2); a.music(p.spec, 'A');
    const next = (c: Partial<typeof o>, pitch = 0) => { a.sound('tap', pitch); this.workshop({ ...o, ...c }); }, arrow = (by: number, label: string, run: () => void) => this.btn('pp-pm', { 'aria-label': label }, run, h(by < 0 ? 'i.left' : 'i.right'));
    const top = this.box.querySelector('.pp-scroll')?.scrollTop ?? 0;
    this.show('workshop', null, h('div.pp-panel', { '--card': '#f6dfc3', '--cink': '#5b3a45' }, this.head('Werkstatt', () => { this.bench = null; this.title(); }), h('div.pp-scroll', null,
      h('div.pp-bench', null, h('h3', null, p.spec.title), this.btn('pp-dice', { 'aria-label': 'Neue Melodie' }, () => { a.sound('wear'); this.workshop({ ...o, seed: 1 + Math.floor(Math.random() * 4e9) }); }, this.pic('i-wuerfel', 1.3), h('small', null, 'Neue Melodie'))),
      h('div.pp-row', null, h('span', null, h('b', null, 'Stil')), h('div.pp-step.wide', null, arrow(-1, 'Voriger Stil', () => next({ style: (o.style + n - 1) % n }, -2)), h('b', null, STYLE_NAMES[o.style]), arrow(1, 'Nächster Stil', () => next({ style: (o.style + 1) % n }, 2)))),
      h('div.pp-row', null, h('span', null, h('b', null, 'Tempo')), h('div.pp-seg', null, ['Ruhig', 'Mittel', 'Flott'].map((t, i) => this.btn('pp-tab', { 'aria-selected': String(o.pace === i) }, () => next({ pace: i }, i * 3), t)))),
      h('div.pp-acts', null, kept ? this.key('Teilen', () => this.share(id, p.spec.title), 'quiet') : this.key('Behalten', () => { const w = a.progress.keep({ ...o, title: p.spec.title }); if (!w) { this.toast('Das Regal ist voll. Wirf erst ein Lied weg.'); return; } a.sound(w.length ? 'wish' : 'buy'); this.workshop(o); this.toast(w.length ? `Wunsch erfüllt: ${WISHES[w[0]].text}` : 'Steht jetzt in deinem Regal.'); }, 'quiet', null), this.key('Spielen', () => this.song(p, () => this.workshop(o)))),
      h('h3.pp-shelf', null, 'Dein Regal'), d.own.length ? h('div.pp-options', null, d.own.map((x) => h(`div.pp-option${ownId(x) === id ? '.here' : ''}`, null, this.btn('pp-kept', {}, () => { a.sound('tap'); this.workshop({ seed: x.seed, style: x.style, pace: x.pace }); }, h('b', null, x.title), h('small', null, `${STYLE_NAMES[x.style]}${x.best ? `, Bestwert ${nr(x.best)}` : ', noch nicht gespielt'}`)), this.btn('pp-bin', { 'aria-label': `${x.title} wegwerfen` }, () => this.lay(h('h3', null, 'Wegwerfen?'), h('p', null, `„${x.title}“ ist dann weg.`), h('div.pp-acts', null, this.key('Behalten', () => this.unlay(), 'quiet', 'back'), this.key('Weg damit', () => { a.progress.drop(x); this.workshop(o); }))), h('i.cross'))))) : h('p', null, 'Noch leer. Behalte ein Lied, das dir gefällt.'))));
    this.box.querySelector('.pp-scroll')!.scrollTop = top;
  }
  private bench: { seed: number; style: number; pace: number } | null = null;
  private async share(id: string, title: string) {
    const url = `${location.origin}${location.pathname}?lied=${id}`;
    try { if (navigator.share) await navigator.share({ title: `Pfützenpolka: ${title}`, url }); else { await navigator.clipboard.writeText(url); this.toast('Link kopiert. Wer ihn öffnet, hört dasselbe Lied.'); } }
    catch (e) { if ((e as Error).name !== 'AbortError') this.toast('Das Teilen hat nicht geklappt.'); }
  }

  /* ------------------------------------------------ wardrobe and wishes */
  wardrobe(back: () => void = () => this.title()) {
    const { a, d } = this, tabs = h('div.pp-tabs', { role: 'tablist' }, (['hut', 'charm'] as const).map((t) => this.btn('pp-tab', { role: 'tab', 'aria-selected': String(this.tab === t) }, () => { a.sound('tap'); this.tab = t; this.wardrobe(back); }, t === 'hut' ? 'Hüte' : 'Glücksbringer')));
    a.scene(d.place, 0.2); a.calibrate(null);
    let body: HTMLElement;
    if (this.tab === 'hut') {
      const m = MEMBERS.find((x) => x.id === this.member)!, worn = d.worn[m.id] ?? null, wear = (x: HatId | null) => { d.worn[m.id] = x; a.progress.write(); a.dressed(); a.sound('wear'); this.wardrobe(back); };
      body = h('div', null, h('div.pp-members', null, MEMBERS.map((x) => this.btn('pp-member', { '--c': x.color, 'aria-pressed': String(x.id === m.id), 'aria-label': x.name }, () => { a.sound('tap'); this.member = x.id; this.wardrobe(back); }, this.pic(this.look(x.id), 1.15), h('b', null, x.name), h('small', null, x.plays)))),
        h('div.pp-hats', null, this.btn('pp-hat', { 'aria-pressed': String(!worn) }, () => wear(null), h('i.none'), h('b', null, 'Ohne')), (Object.keys(HATS) as HatId[]).map((id) => {
          const x = HATS[id], own = d.hats.includes(id);
          return this.btn(`pp-hat${own ? '' : '.shut'}`, { 'aria-pressed': String(worn === id) }, () => { if (own) wear(id); else if (x.wish) { a.sound('nope'); this.toast(`Gibt es für den Wunsch: ${WISHES[x.wish].text}`); } else if (a.progress.buyHat(id)) { d.worn[m.id] = id; a.progress.write(); a.dressed(); a.sound('buy'); this.wardrobe(back); } else { a.sound('nope'); this.toast(`Dir fehlen noch ${x.price - d.pearls} Perlen.`); } }, this.pic(`i-hut-${id}`, 1.4), h('b', null, x.name), own ? null : x.wish ? h('small', null, 'Wunsch') : this.pearls(x.price, d.pearls < x.price ? 'dear' : ''));
        })));
    } else body = h('div.pp-options', null, (Object.keys(CHARMS) as CharmId[]).map((id) => { const c = CHARMS[id], own = d.charms.includes(id); return this.btn(`pp-option${own ? '' : '.shut'}`, { 'aria-pressed': String(d.charm === id) }, () => { if (own) { d.charm = d.charm === id ? null : id; a.progress.write(); a.sound('wear'); } else if (a.progress.buyCharm(id, c.price)) a.sound('buy'); else { a.sound('nope'); this.toast(`Dir fehlen noch ${c.price - d.pearls} Perlen.`); return; } this.wardrobe(back); }, this.pic(`i-${id}`, 1.2), h('span', null, h('b', null, c.name), h('small', null, c.about)), own ? h('em', null, d.charm === id ? 'dabei' : 'einpacken') : this.pearls(c.price, d.pearls < c.price ? 'dear' : '')); }));
    const top = this.box.querySelector('.pp-scroll')?.scrollTop ?? 0;
    this.show('wardrobe', null, h('div.pp-panel', null, this.head('Garderobe', back), tabs, h('div.pp-scroll', null, body)));
    this.box.querySelector('.pp-scroll')!.scrollTop = top;
  }
  wishes() {
    const { d } = this, list = Object.entries(WISHES).map(([id, w]) => ({ id, w, n: Math.min(w.goal, w.read(d.totals)), done: d.wishes.includes(id) })).sort((x, y) => Number(x.done) - Number(y.done) || y.n / y.w.goal - x.n / x.w.goal);
    this.a.scene(d.place, 0.2);
    this.show('wishes', null, h('div.pp-panel', null, this.head('Wünsche', () => this.title()), h('div.pp-scroll', null, h('div.pp-options', null, list.map(({ w, n, done }) => h(`div.pp-option${done ? '.done' : ''}`, null, this.pic(w.hat ? `i-hut-${w.hat}` : done ? 'i-stern' : 'i-stern-leer', 1.1), h('span', null, h('b', null, w.text), h('i.pp-bar', { '--v': n / w.goal }), h('small', null, `${nr(n)} von ${nr(w.goal)}`)), done ? h('em', null, 'erfüllt') : this.pearls(w.pearls)))))));
  }

  /* ------------------------------------------------ timing */
  takt(back: () => void) {
    const { a, d } = this, ms = (s: number) => `${Math.round(s * 1000)} ms`; a.calibrate(null); a.scene(d.place, 0.2);
    const row = (label: string, about: string, value: string, less: () => void, more: () => void) => h('div.pp-row', null, h('span', null, h('b', null, label), h('small', null, about)), h('div.pp-step', null, this.btn('pp-pm', { 'aria-label': `${label}: weniger` }, () => { a.sound('tap', -2); less(); this.takt(back); }, h('i.minus')), h('b', null, value), this.btn('pp-pm', { 'aria-label': `${label}: mehr` }, () => { a.sound('tap', 2); more(); this.takt(back); }, h('i.plus')))), ticks = ['auto', 'an', 'aus'] as const, speed = (by: number) => { d.speed = Math.max(0.6, Math.min(1.8, Math.round((d.speed + by) * 10) / 10)); a.progress.write(); };
    const top = this.box.querySelector('.pp-scroll')?.scrollTop ?? 0;
    this.show('takt', null, h('div.pp-panel', null, this.head('Takt', back), h('div.pp-scroll', null,
      h('p', null, 'Jedes Handy und jeder Kopfhörer hinkt ein bisschen hinterher. Zwei kurze Proben gleichen das aus.'),
      h('div.pp-tests', null, this.key('1. Hören', () => this.probe('ear', back)), this.key('2. Sehen', () => this.probe('eye', back))),
      row('Ton', 'Mehr, wenn du immer zu spät bist', ms(d.tuning.sound), () => a.tune({ sound: -0.005 }), () => a.tune({ sound: 0.005 })),
      row('Bild', 'Mehr, wenn die Tropfen hinterherhinken', ms(d.tuning.picture), () => a.tune({ picture: -0.005 }), () => a.tune({ picture: 0.005 })),
      row('Fallgeschwindigkeit', 'Schneller heißt mehr Platz dazwischen', `×${d.speed.toLocaleString('de-DE')}`, () => speed(-0.1), () => speed(0.1)),
      h('div.pp-row', null, h('span', null, h('b', null, 'Trefferton'), h('small', null, 'Automatisch schweigt er bei trägen Kopfhörern')), h('div.pp-seg', null, ticks.map((t) => this.btn('pp-tab', { 'aria-selected': String(d.tick === t) }, () => { d.tick = t; a.progress.write(); a.sound('hit'); this.takt(back); }, { auto: 'Auto', an: 'An', aus: 'Aus' }[t])))),
      h('div.pp-acts', null, this.key('Zurücksetzen', () => { a.tune({ reset: true }); this.takt(back); }, 'quiet')))));
    this.box.querySelector('.pp-scroll')!.scrollTop = top;
  }
  private count: ((n: number) => void) | null = null; private end: ((s: number | null) => void) | null = null;
  private probe(what: 'ear' | 'eye', back: () => void) {
    const { a, d } = this, dots = h('div.pp-taps', null, Array.from({ length: 12 }, () => h('i')));
    const box = h('div.pp-low.pp-probe', null, h('h2', null, what === 'ear' ? 'Augen zu, Ohren auf' : 'Ohren zu, Augen auf'), h('p', null, what === 'ear' ? 'Tippe irgendwo auf den Bildschirm, genau wenn du das Klopfen hörst.' : 'Tippe genau dann, wenn der Tropfen die Trommel berührt.'), dots, this.key('Abbrechen', () => this.takt(back), 'quiet', 'back'));
    a.scene(d.place, 0.5); this.show('probe', () => this.takt(back), box); a.under(box); a.calibrate(what);
    this.count = (n) => [...dots.children].forEach((c, i) => c.classList.toggle('on', i < n));
    this.end = (s) => {
      a.calibrate(null); a.sound(s === null ? 'nope' : 'wish');
      box.replaceChildren(h('h2', null, s === null ? 'Das war ziemlich verstreut' : 'Sitzt!'), h('p', null, s === null ? 'So lässt sich nichts ablesen. Wippe erst ein paar Schläge mit, dann tippe.' : what === 'ear' ? `Der Ton braucht ${ms(s)} bis zu deinem Daumen. Das ist jetzt ausgeglichen.` : `Das Bild braucht ${ms(s)}. Das ist jetzt ausgeglichen.`), h('div.pp-acts', null, this.key(s === null ? 'Zurück' : 'Fertig', () => this.takt(back), 'quiet'), s === null ? this.key('Nochmal', () => this.probe(what, back)) : what === 'ear' ? this.key('Weiter zum Sehen', () => this.probe('eye', back)) : null));
    };
    const ms = (x: number) => `${Math.round(x * 1000)} ms`;
  }
  tapped(n: number) { this.count?.(n); }
  measured(s: number | null) { this.end?.(s); }

  toast(text: string) { this.a.layer.querySelector('.pp-toast')?.remove(); const t = h('div.pp-toast', { role: 'status' }, text); this.a.layer.append(t); window.setTimeout(() => t.remove(), 2600); }
  destroy() { this.clear(); this.box.remove(); }
}
