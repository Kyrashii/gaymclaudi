import type { CreateGame, Game } from '@kit';
import { Climb } from './leiter/climb';
import { ladderAt, loadWords, isWord, rollLadder } from './leiter/leiter';
import wordsUrl from './leiter/woerter.txt?url';
import { FRESH, HATS, HAT_FRAME, Progress, starsFor, today, type Begun } from './progress';
import { APPENDIX, CHAPTERS, PAGES, wave, type Page } from './seiten/seiten';
import { STORY, say, type Who } from './seiten/leute';
import { LEVELS, roll } from './sim/dice';
import { ANY, BELLY, COMPOUND, QUOTE, granted, known, nailed, play, solve, solved, spell, type Move, type State } from './sim/rules';
import { ENTRY, GROUPS } from './sim/texts';
import { SONGS, TUNES, play as sfx, type Sound, type Tune } from './sound';
import { Panel } from './ui/panel';
import { Ui, nice } from './ui/ui';
import { bodyHtml, drawable, faceHtml, loadArt, signHtml } from './view/art';
import { Stage, type Wish } from './view/stage';
import { THEMES } from './view/scenery';

/** What lies open: a page of the book, a loose one, or today's. */
interface Sheet { page: Page; kind: 'story' | 'loose' | 'daily'; level: number }
const HUH = ['„{w}“? Nie gehört. Und ich wohne in einem Buch.', '„{w}“ klingt wie ein Niesen.', '„{w}“? Das hast du dir ausgedacht.', '„{w}“ schmeckt nach nichts.', 'Bei „{w}“ rollen sich mir die Fühler auf.', '„{w}“ steht hier nirgends. Ich hab nachgesehen.', '„{w}“? So heißt höchstens mein Onkel.'];
const CHEER = ['Alle zufrieden. Sogar der Tisch.', 'Das hätte nicht einmal der Duden besser gekonnt.', 'Mein Bauch und ich sind stolz.', 'So steht es jetzt im Buch. Für immer.', 'Buchstabe gut, alles gut.', 'Schnell umblättern, bevor sich einer umentscheidet.', 'Das war lecker. Äh, gut. Das war gut.'];
const LESSONS: Record<string, [string, string, string]> = {
  grow: ['Stecken und Knabbern', 'Zieh einen Buchstaben zwischen zwei andere, und er rutscht dazwischen. Zieh einen Buchstaben aus dem Wort in den Bauch, und er ist weggeknabbert.', '<div class="sf-demo"><b class="sf-tile soft">K</b><i>+</i><b class="sf-tile">R</b><b class="sf-tile">E</b><b class="sf-tile">I</b><b class="sf-tile">S</b></div>'],
  shake: ['Schütteln', 'Verschieb die Buchstaben im Wort, so oft du willst. Sobald ein neues Wort daraus wird, macht es klick.', '<div class="sf-demo"><b class="sf-tile">N</b><b class="sf-tile">A</b><b class="sf-tile">G</b><i>→</i><b class="sf-tile">A</b><b class="sf-tile">N</b><b class="sf-tile">G</b></div>'],
  any: ['Das Fragezeichen', 'Ein ? kann jeder Buchstabe werden, aber nur ein einziges Mal. Zieh es auf ein Wort, und wenn mehrere passen, suchst du dir einen aus.', '<div class="sf-demo"><b class="sf-tile soft any">?</b><i>→</i><b class="sf-tile">M</b><i>oder</i><b class="sf-tile">W</b></div>'],
  quote: ['Die Gänsefüßchen', 'Zieh die „“ auf einen Buchstaben im Wort. Er bleibt stehen, und ein zweiter landet im Bauch. Auch das geht nur einmal.', '<div class="sf-demo"><b class="sf-tile soft quote">„“</b><i>+</i><b class="sf-tile">R</b><i>→</i><b class="sf-tile">R</b><b class="sf-tile soft">R</b></div>'],
  glue: ['Kleben', 'Zieh oben auf der Seite ein Ding auf ein anderes, und sie werden eins. Mit der Schere geht Geklebtes wieder auseinander.', '<div class="sf-demo"><b class="sf-tile" style="--t:58px;font-size:24px">EIS</b><i class="sf-glue"></i><b class="sf-tile" style="--t:58px;font-size:24px">BERG</b></div>'],
};

const create: CreateGame = async (ctx) => {
  const fonts = document.fonts.load('20px Jersey', 'ÄÖÜAbc„“'); await Promise.all([loadArt(), fonts]);
  const { audio, view, input, haptic } = ctx, g = ctx.canvas.getContext('2d')!, p = new Progress(ctx.save('fortschritt', FRESH)), stage = new Stage(ctx.canvas);
  const sound = (k: Sound, pitch = 1) => sfx(audio, k, pitch), tune = (t: Tune) => audio.play(SONGS[t]), hat = () => (p.data.hat < 0 ? -1 : HAT_FRAME[p.data.hat]), words = () => void loadWords(wordsUrl).catch(() => {});
  let mode: 'title' | 'menu' | 'page' | 'ladder' | 'own' = 'title', album = 'neu', panel: Panel | null = null, climb: Climb | null = null, daily = false, sheet: Sheet | null = null, state: State = { words: [], belly: '' }, back: State[] = [], base = 0, wave0 = 0, hints = 0, hinted = '', eared = false, over = false, idle = 0, coach = false, found: string[] = [], gluing = -1, shownWish = 0, seedBase = 0;
  const ui = new Ui(ctx.ui, act, sound);
  const again = ctx.pauseAction('Seite neu anfangen', () => { if (mode === 'page') reset(); }), quit = ctx.pauseAction('Zur Übersicht', () => leave());

  /* ------------------------------------------------ places */
  function layout() {
    const css = view.css, W = view.width, H = view.height, box = (panel?.el ?? (climb?.el.hidden ? null : climb?.el) ?? (mode === 'own' ? ctx.ui.querySelector('.sf-own') : null))?.getBoundingClientRect(), wide = !!box && box.height > innerHeight * 0.9 && box.left > 40;
    const w = wide ? box!.left / css : W, h = box && !wide ? box.top / css : H, left = wide ? view.safe.left : 0, pad = view.safe.top + 54 / css;
    stage.touch = 46 / css; if (climb) climb.layout({ x: 0, y: 0, w, h }, pad); stage.layout({ x: left, y: 0, w: w - left, h }, mode === 'title' ? 0 : pad, mode === 'title' ? (ctx.ui.querySelector('.sf-menu')?.getBoundingClientRect().top ?? 0) / css - 9 : 0);
  }
  function clean() { panel?.destroy(); panel = null; climb?.destroy(); climb = null; ui.close(); ui.bar(null); ui.hush(); input.release(); gluing = -1; }
  function title() {
    clean(); mode = 'title'; daily = false; ctx.pausable(false); tune('titel'); const c = Math.min(APPENDIX, p.next().chapter), seen = p.data.seen.filter((w) => w.length < 7), pick = (i: number) => seen[(i * 7 + today() * 3 + seen.length) % seen.length];
    layout(); stage.titlePage(c, seen.length > 5 ? [pick(1), pick(5)] : ['ROSE', 'HOSE'], hat()); ui.title(p); layout(); audio.layer('x', 0);
  }
  function menu(open: () => void) { if (mode !== 'menu' && mode !== 'title') clean(); mode = 'menu'; ctx.pausable(false); tune('titel'); ui.bar(null); open(); }
  function leave() { store(); const was = sheet?.kind, c = sheet?.page.chapter ?? 0, m = mode; clean(); mode = 'menu'; if (m === 'own') { title(); return; } if (m === 'ladder') { menu(() => (daily ? ui.day(p) : ui.ladder(p))); return; } menu(() => (was === 'daily' ? ui.day(p) : was === 'loose' ? ui.loose(p) : ui.book(p, c))); }

  /* ------------------------------------------------ opening a page */
  function read(page: Page) {
    const c = page.chapter, story = STORY[c], key = `${c}:${page.n}`, lines = story.scenes[page.n];
    if (lines && !p.data.scenes.includes(key)) { clean(); mode = 'menu'; ctx.pausable(false); tune(TUNES[c]); stage.setup({ theme: c, words: [], wishes: [], ear: false }); layout(); sound('page'); p.data.scenes.push(key); p.write(); ui.talk(lines, hat(), () => open({ page, kind: 'story', level: 0 })); return; }
    open({ page, kind: 'story', level: 0 });
  }
  function open(s: Sheet) {
    clean(); mode = 'page'; sheet = s; over = false; found = []; const pg = s.page, b = p.data.begun?.id === pg.id ? p.data.begun : null, ok = b && sameStart(b, pg) && b.words.every((w) => !w || known(w)) && pg.waves[b.wave];
    state = ok ? { words: [...b.words], belly: b.belly } : { words: [...pg.words], belly: pg.belly }; back = ok ? b.back.map((x) => ({ ...x })) : []; base = ok ? b.moves : 0; wave0 = ok ? b.wave : 0; hints = ok ? b.hints : 0; eared = p.data.ears.includes(pg.id); hinted = '';
    panel = new Panel(ctx.ui, hands); panel.hat = hat(); panel.look('da'); ctx.pausable(true); tune(TUNES[pg.chapter]); words();
    ui.bar(`${pg.title}<small>${s.kind === 'story' ? `${pg.chapter === APPENDIX ? 'Anhang' : `Kapitel ${pg.chapter + 1}`}, Seite ${pg.n + 1}` : s.kind === 'daily' ? 'Tagesblatt' : LEVELS[s.level].name}</small>`);
    layout(); stage.setup({ theme: pg.chapter, words: state.words, wishes: wishes(), ear: eared, corner: !!pg.secret }); sound('page'); refresh(); layout(); check(true); for (const w of state.words) meet(w, true); store();
    const skill = (['any', 'quote', 'grow', 'shake', 'glue'] as const).find((k) => (k === 'any' ? pg.belly.includes(ANY) : k === 'quote' ? pg.belly.includes(QUOTE) : pg.rules[k]) && !p.data.told.includes(k));
    if (skill) { p.tell(skill); p.write(); ui.lesson(...LESSONS[skill], () => { coach = true; idle = 0; greet(); }); } else { coach = s.kind === 'story' && (pg.id === '1.1' || pg.id === '1.2') && !back.length; greet(); }
  }
  const signature = (pg: Page) => `${pg.words.join()}|${pg.belly}`;
  /** Games begun before pages were signed: letters never get lost, so they tell which page it was. */
  const sameStart = (b: Begun, pg: Page) => (b.sig ? b.sig === signature(pg) : [...b.words.join('').replaceAll('+', ''), ...b.belly].sort().join('') === [...pg.words.join(''), ...pg.belly].sort().join(''));
  const wishes = (): Wish[] => { const pg = sheet!.page, cast = STORY[pg.chapter].cast, last = pg.n === 9 && pg.chapter < APPENDIX; return pg.waves[wave0].keys.map((k, i) => ({ who: (last && i === 1 ? 'eckbert' : cast[(pg.n * 2 + i + wave0) % cast.length]) as Who, key: k[0] === '#' ? null : k, letters: k.replace('+', '').length, done: null })).map((w, i, all) => { const twice = all.findIndex((x) => x.who === w.who) < i; return twice ? { ...w, who: (['punkt', 'gans', 'klammer', 'komma', 'ausruf', 'frage'] as Who[]).find((x) => !all.some((y) => y.who === x))! } : w; }); };
  function greet() { const r = sheet!.page.remark; if (r && !back.length) { panel!.say(faceHtml('silbe', 'rede', hat()), r); shownWish = -1; idle = 0; } else riddle(0); }
  /** Reads out wish number `k`; the text strip belongs to the wishes unless something happened. */
  function riddle(k: number) {
    if (!panel || !sheet) return; const w = stage.guests[k]?.wish; if (!w) return; shownWish = k; stage.talk(k); const key = sheet.page.waves[wave0].keys[k], line = key[0] === '#' ? GROUPS[key.slice(1)].wish : ENTRY.get(key)!.wish;
    panel.say(faceHtml(w.who, w.done ? 'froh' : 'da'), w.done ? `Oh, <b>${nice(w.done)}</b>! Genau das wollte ich.` : `${say(w.who, line)}${w.key ? ` <small>${w.letters} Buchstaben</small>` : ''}`, w.done ? 'yes' : '');
  }
  const silbe = (html: string, look: 'rede' | 'traurig' | 'froh' = 'rede', mood = '') => panel?.say(faceHtml('silbe', look, hat()), html, mood);

  /** Eckbert folded the corner, so he knows which word is missing here. */
  function donkey() {
    const w = sheet!.page.secret; if (!w || !panel) return; idle = 0; sound('tap'); stage.nudge();
    panel.say(faceHtml('eckbert', eared ? 'froh' : 'rede'), eared ? `Das Ohr hast du schon. Es war <b>${nice(w)}</b>.` : `Hier fehlt noch etwas: ${ENTRY.get(w)!.wish} … <small>${w.replace('+', '').length} Buchstaben</small>`, eared ? 'yes' : '');
  }

  /* ------------------------------------------------ moving letters */
  const par = () => sheet!.page.waves.slice(0, wave0 + 1).reduce((a, w) => a + w.par, 0), moved = () => base + back.length;
  function refresh() { if (!panel) return; const s = stage.focus; if (!state.words[s]) stage.focus = state.words.findIndex(Boolean); const m = moved(), t = par(); panel.show(state.words[stage.focus], state.belly, stage.focus, sheet!.page.rules, { undo: back.length > 0, moves: `Zug ${m}<br>${[0, 1, 2].map((i) => signHtml(i < starsFor(m, t, hints) ? 'star' : 'nostar', 18)).join('')}`, pairs: false, room: state.words.includes('') }); }
  function focus(i: number) { if (!state.words[i] || i === stage.focus) return; stage.focus = i; sound('tap'); panel?.unhint(); refresh(); }
  function meet(w: string, quiet = false) { if (!drawable(w) || !p.meet(w)) return; found.push(w); if (!quiet) { sound('fresh'); ui.toast(`Neu im Wörterbuch: ${nice(w)}`, 1500); } }
  function refuse(w: string, slot: number) { stage.no(slot); panel?.wiggle(); panel?.look('traurig', 900); sound('no'); haptic('thud'); silbe(!known(w) && w.length > 2 && isWord(w) ? `„${w}“ gibt es, aber ich hab kein Bild dazu.` : HUH[Math.floor(Math.random() * HUH.length)].replace('{w}', nice(w)), 'traurig', 'oh'); }
  function move(m: Move) {
    if (over || !sheet) return; const r = sheet.page.rules, slot = m.kind === 'glue' ? m.to : m.slot, w = spell(state, r, m);
    if (w === null) { if (m.kind === 'eat' && state.belly.length >= BELLY) silbe('Uff, voll. In meinen Bauch passt keiner mehr.', 'traurig', 'oh'); else if (m.kind === 'cut') silbe('Dafür ist kein Platz auf der Seite.', 'traurig', 'oh'); else if (nailed(r, slot)) silbe('Festgenagelt!', 'traurig', 'oh'); sound('back'); return; }
    const next = play(state, r, m); if (!next) { refuse(w, slot); return; }
    back.push(state); const old = state; state = next; hinted = ''; coach = false; idle = 0; panel?.unhint(); stage.focus = slot;
    state.words.forEach((x, i) => { if (x !== old.words[i]) stage.become(i, x); });
    sound(m.kind === 'glue' ? 'glue' : m.kind === 'cut' ? 'cut' : m.kind === 'shake' ? 'shake' : m.kind === 'quote' ? 'grant' : 'chew'); setTimeout(() => sound(drawable(state.words[slot]) ? 'become' : 'known'), 90); haptic('tick'); panel?.look('schief', 700); refresh(); for (const x of state.words) meet(x); check(false); store();
  }
  /** Who is happy now? */
  function check(quiet: boolean) {
    const pg = sheet!.page, seats = granted(state.words, pg.waves[wave0].wants), was = stage.guests.map((q) => q.wish.done); let joy = -1, sad = -1;
    seats.forEach((s, k) => { const w = s >= 0 ? state.words[s] : null; if (w && !was[k]) joy = k; if (!w && was[k]) sad = k; if (quiet) stage.guests[k].wish.done = w; else stage.grant(k, w); });
    if (pg.secret && !eared && state.words.includes(pg.secret)) { eared = true; if (sheet!.kind === 'story' && !p.data.ears.includes(pg.id)) p.data.ears.push(pg.id); stage.findEar(quiet); if (!quiet) { setTimeout(() => sound('ear'), 250); haptic('cheer'); ui.toast(`${signHtml('ear')} Goldenes Eselsohr gefunden!`); } }
    if (!solved(state.words, pg.waves[wave0].wants)) { if (quiet) return; if (joy >= 0) { sound('grant'); panel?.look('froh', 1200); riddle(joy); } else if (sad >= 0) { sound('lose'); riddle(sad); } else riddle(Math.max(0, stage.guests[shownWish]?.wish.done ? stage.guests.findIndex((q) => !q.wish.done) : shownWish)); return; }
    if (quiet) { over = true; setTimeout(() => { if (sheet?.page === pg && mode === 'page') finish(); }, 500); return; }
    sound('grant'); if (wave0 < pg.waves.length - 1) { over = true; riddle(joy); setTimeout(() => { if (sheet?.page !== pg || mode !== 'page') return; over = false; base = moved(); back = []; wave0++; stage.rumble(); stage.wishes(wishes()); sound('page'); refresh(); check(true); store(); silbe('Moment! Da kommen noch mehr Wünsche!', 'rede'); }, 1700); store(); return; }
    over = true; riddle(joy); stage.party(); panel?.look('froh'); haptic('cheer'); setTimeout(() => { if (sheet?.page === pg && mode === 'page') finish(); }, 1500);
  }
  /** Everything the question mark could be on this spot. */
  function wild(kind: 'swap' | 'add', at: number) {
    const slot = stage.focus, r = sheet!.page.rules, list = [...'ABCDEFGHIJKLMNOPQRSTUVWXYZÄÖÜ'].map((as) => ({ as, word: spell(state, r, { kind, slot, at, letter: ANY, as }) })).filter((o) => o.word && known(o.word)), w = state.words[slot];
    if (!list.length) { stage.no(slot); panel?.wiggle(); panel?.look('traurig', 900); sound('no'); panel?.say(faceHtml('frage', 'traurig'), `„${kind === 'swap' ? w.slice(0, at) + '?' + w.slice(at + 1) : w.slice(0, at) + '?' + w.slice(at)}“? Fällt dir da ein Wort ein? Mir nicht?`, 'oh'); return; }
    if (list.length === 1) { move({ kind, slot, at, letter: ANY, as: list[0].as }); return; }
    sound('hint'); panel?.choose(list.map((o) => ({ letter: o.as, word: o.word! })).sort((a, b) => Number(drawable(b.word)) - Number(drawable(a.word))), (as) => { if (stage.focus === slot) move({ kind, slot, at, letter: ANY, as }); });
  }
  function undo() { if (over) return; if (!back.length) { sound('back'); return; } const old = state; state = back.pop()!; sound('undo'); stage.focus = Math.max(0, state.words.findIndex((w, i) => w && w !== old.words[i])); state.words.forEach((x, i) => { if (x !== old.words[i]) stage.become(i, x, 'quiet'); }); panel?.unhint(); hinted = ''; refresh(); check(false); store(); }
  function reset() { if (!sheet || over) return; p.data.begun = null; sound('page'); open(sheet); }
  /** An odd tile spent in the wrong place can make a page impossible. Says how far back it still worked, for free. */
  function stuck() {
    const pg = sheet!.page, fine = (s: State) => !!solve(s, pg.rules, (x) => solved(x.words, pg.waves[wave0].wants)); let lo = 0, hi = back.length;
    // Whoever can be solved could be solved before, too: look for the last good state by halves.
    while (lo < hi) { const mid = (lo + hi) >> 1; if (fine(back[mid])) lo = mid + 1; else hi = mid; }
    const n = back.length - lo + 1; sound('hint'); if (!lo) { silbe('Hier komme ich selbst nicht weiter. Fangen wir die Seite noch einmal an?', 'traurig'); panel?.glow('reset'); return; }
    silbe(`So geht es nicht mehr auf. Vor <b>${n === 1 ? 'einem Schritt' : `${n} Schritten`}</b> war noch alles gut. Geh dorthin zurück!`, 'traurig'); panel?.glow('undo');
  }
  function hint(free = false) {
    if (over || !sheet) return; const pg = sheet.page, way = solve(state, pg.rules, (s) => solved(s.words, pg.waves[wave0].wants)); if (!way?.length) { stuck(); return; }
    const m = way[0], id = JSON.stringify(m); if (!free && hinted !== id) { hints++; hinted = id; } sound('hint'); const slot = m.kind === 'glue' ? m.from : m.slot; stage.focus = slot; stage.hot = m.kind === 'glue' ? m.to : -1; if (stage.hot >= 0) setTimeout(() => { stage.hot = -1; }, 3500); refresh();
    const w = nice(state.words[slot]), to = m.kind === 'glue' ? state.words[m.to] : '';
    const text = m.kind === 'quote' ? `Soll Gerda vielleicht das <b>${state.words[slot][m.at]}</b> aus ${w} zitieren?` : 'letter' in m && m.letter === ANY ? `Passt mein Fragezeichen nicht wunderbar ${m.kind === 'swap' ? `auf das <b>${state.words[slot][m.at]}</b> von` : 'irgendwo in'} ${w}?` : m.kind === 'swap' ? `Was passiert, wenn das <b>${m.letter}</b> auf das <b>${state.words[slot][m.at]}</b> von ${w} hüpft?` : m.kind === 'add' ? `Passt in ${w} vielleicht noch ein <b>${m.letter}</b> hinein?` : m.kind === 'eat' ? `Braucht ${w} das <b>${state.words[slot][m.at]}</b> wirklich?` : m.kind === 'shake' ? `Schüttel mal ${w}! Fängt es dann nicht mit <b>${m.to[0]}</b> an?` : m.kind === 'glue' ? `Kleben ${w} und ${to} nicht wunderbar zusammen?` : `Hast du die Schere schon an ${w} probiert?`;
    if (!free) panel?.say(faceHtml('frage', 'rede'), text); requestAnimationFrame(() => panel?.hint({ kind: m.kind, letter: 'letter' in m ? m.letter : undefined, at: 'at' in m ? m.at : undefined })); store();
  }
  const hands = {
    quote: (at: number) => { if (state.words[stage.focus].includes('+')) { silbe('Geklebtes zitiert Gerda nicht.', 'traurig', 'oh'); return; } move({ kind: 'quote', slot: stage.focus, at }); },
    swap: (at: number, letter: string) => { if (letter === ANY) { wild('swap', at); return; } if (state.words[stage.focus][at] === letter) { sound('back'); return; } move({ kind: 'swap', slot: stage.focus, at, letter }); }, add: (at: number, letter: string) => letter === ANY ? wild('add', at) : move({ kind: 'add', slot: stage.focus, at, letter }), eat: (at: number) => move({ kind: 'eat', slot: stage.focus, at }), shake: (to: string) => move({ kind: 'shake', slot: stage.focus, to }),
    undo, hint: () => hint(), cut: () => move({ kind: 'cut', slot: stage.focus }), reset, glue: () => { gluing = gluing < 0 ? stage.focus : -1; sound('tap'); silbe(gluing < 0 ? 'Doch kein Kleber.' : `An welches Ding soll ich ${nice(state.words[stage.focus])} kleben? Tipp es an!`); },
    riddle: () => { const n = stage.guests.length; if (!n) return; sound('tap'); riddle((shownWish + 1) % n); }, sound: (k: Sound) => sound(k), say: (t: string) => silbe(t),
    over: (x: number, y: number) => { const r = ctx.canvas.getBoundingClientRect(), hit = stage.at((x - r.left) / view.css, (y - r.top) / view.css); if (hit && 'thing' in hit) focusQuiet(hit.thing); },
  };
  /** Changes the word while a letter is in the air. */
  function focusQuiet(i: number) { if (!state.words[i] || i === stage.focus) return; stage.focus = i; sound('slide'); refresh(); }

  /* ------------------------------------------------ the end of a page */
  function store() {
    if (mode === 'page' && sheet && !over) { const b: Omit<Begun, 'id' | 'words' | 'belly'> = { wave: wave0, moves: base, hints, back, ear: eared, sig: signature(sheet.page) }; if (sheet.kind === 'story') p.begun(sheet.page.id, state, b); }
    p.write();
  }
  function finish() {
    const s = sheet!, pg = s.page, m = moved(), n = starsFor(m, par(), hints), best = p.stars(pg.id); let next: string | null = 'next', label = 'Umblättern'; if (p.data.begun?.id === pg.id) p.data.begun = null;
    if (s.kind === 'story') { const c = pg.chapter, wasOpen = c < APPENDIX && p.chapterOpen(c + 1); p.finish(pg.id, n); if (c < APPENDIX - 1 && !wasOpen && p.chapterOpen(c + 1)) ui.toast(`„${STORY[c + 1].name}“ ist aufgeklappt!`, 3600); if (pg.n === CHAPTERS[c].length - 1) { next = p.data.scenes.includes(`${c}:end`) ? 'leave' : 'end'; label = 'Weiter'; } }
    else if (s.kind === 'loose') { p.data.loose.done[s.level] = (p.data.loose.done[s.level] ?? 0) + 1; p.data.loose.stars += 1; label = 'Noch eins'; next = 'more'; } else { p.data.days[today()] = (p.data.days[today()] ?? 0) | (1 << s.level); next = 'leave'; label = 'Fertig'; }
    p.write(); sound('win'); panel?.destroy(); panel = null; ui.bar(null); ctx.pausable(false); layout();
    ui.result({ title: n === 3 ? 'Wunderbar!' : n === 2 ? 'Gut gemacht!' : 'Geschafft!', stars: n, text: CHEER[(m * 3 + pg.n + pg.chapter) % CHEER.length], moves: `${m} ${m === 1 ? 'Zug' : 'Züge'}${hints ? `, ${hints} ${hints === 1 ? 'Tipp' : 'Tipps'}` : ''}. ${n < 3 ? `Drei Sterne gibt es für ${par()} ohne Tipp.` : best && best < 3 ? 'Neuer Rekord!' : 'Kürzer geht es nicht.'}`, next, nextLabel: label, again: s.kind === 'story' && (n < 3 || (!!pg.secret && !eared)), ear: s.kind === 'story' && pg.secret ? (eared ? 'Eselsohr gefunden' : 'Hier fehlt noch ein Eselsohr. Tipp auf der Seite unten rechts auf die Ecke, dann verrät Eckbert etwas.') : undefined, hat: hat(), found: found.filter((w) => !pg.words.includes(w)) });
  }
  function follow() { const pg = sheet!.page, q = CHAPTERS[pg.chapter][pg.n + 1]; if (q && p.pageOpen(q)) read(q); else { const n = p.next(); if (n.chapter === pg.chapter && !p.stars(n.id)) read(n); else { sheet = { ...sheet!, page: pg }; leave(); } } }
  function epilogue() { const c = sheet!.page.chapter; clean(); mode = 'menu'; p.data.scenes.push(`${c}:end`); p.write(); stage.setup({ theme: c, words: [], wishes: [], ear: false }); layout(); ui.talk(STORY[c].end, hat(), () => { if (c === APPENDIX - 1) { stage.party(); tune('titel'); ui.lesson('Ende. Punkt.', `Du hast das ganze Buch zurechtgerückt! Hinten wartet noch ein Anhang, wenn du 40 goldene Eselsohren hast. Bisher sind es ${p.data.ears.length}.`, bodyHtml('silbe', 'froh', 144, hat()), title); } else menu(() => ui.book(p, Math.min(APPENDIX, p.chapterOpen(c + 1) ? c + 1 : c))); }); }

  /* ------------------------------------------------ pages without a chapter */
  function rolled(seed: number, level: number, id: string, name: string): Page {
    const r = roll(seed, LEVELS[level].recipe, [6, 5, 3, 2, 3][level]), rules = { ...LEVELS[level].recipe.skills }; let keys = [...r.wants];
    // Now and then somebody is not picky, as long as that does not make it shorter.
    if (seed % 3 === 0) for (let i = 0; i < keys.length; i++) { const f = Object.keys(GROUPS).find((q) => GROUPS[q].words.includes(keys[i])); if (!f) continue; const k = keys.map((x, j) => (j === i ? `#${f}` : x)), w = wave(k, r.par); if (solve(r, rules, (s) => solved(s.words, w.wants))?.length === r.par) { keys = k; break; } }
    return { id, chapter: Math.abs(seed) % THEMES.length, n: Math.abs(seed) % 9, title: name, remark: '', words: r.words, belly: r.belly, waves: [wave(keys, r.par)], secret: null, rules };
  }
  /** Rolling a hard page takes a moment, so say so first. */
  function deal(level: number, day = false) {
    const show = () => { const seed = day ? 5000 + today() * 11 + level : seedBase++, page = rolled(seed, day ? [0, 2][level] : level, day ? `tag${today()}-${level}` : `lose${seed}`, day ? ['Frühstücksseite', 'Abendseite'][level] : 'Loses Blatt'); ui.close(); open({ page, kind: day ? 'daily' : 'loose', level }); };
    ui.toast('Silbe sucht ein Blatt …', 1200); setTimeout(show, 60);
  }

  /* ------------------------------------------------ ladders */
  function climbing(day: boolean) {
    clean(); mode = 'ladder'; daily = day; ctx.pausable(true); tune('leiter'); sound('page'); const goal = day ? rollLadder(9000 + today(), 4 + (today() % 3)) : ladderAt(p.data.ladder.n);
    ui.bar(day ? 'Leiter des Tages' : `Wortleiter<small>Leiter ${p.data.ladder.n + 1}, Silbe braucht ${goal.par} Sprossen</small>`);
    climb = new Climb(ctx.ui, ctx, goal, day ? [] : p.data.ladder.way, {
      sound, hat, say: (t) => ui.toast(t, 2600, true), meet: (w) => { if (p.meet(w)) { sound('fresh'); p.write(); } }, changed: (way) => { if (!day) { p.data.ladder.way = [...way]; p.write(); } },
      done: (way, hinted) => { const n = way.length - 1, crown = n < goal.par && !hinted; if (day) p.data.days[today()] = (p.data.days[today()] ?? 0) | 4; else { p.data.ladder.n++; p.data.ladder.way = []; if (crown) p.data.ladder.crowns++; p.data.loose.stars += 1; } p.write(); sound('win'); climb!.el.hidden = true; ctx.pausable(false); ui.bar(null); ui.hush(); layout(); ui.result({ title: 'Oben!', stars: hinted ? (n <= goal.par ? 2 : 1) : n <= goal.par ? 3 : n <= goal.par + 3 ? 2 : 1, text: way.join(', '), moves: `${n} Sprossen, Silbe braucht ${goal.par}.`, next: day ? 'leave' : 'rung', nextLabel: day ? 'Fertig' : 'Nächste Leiter', again: false, crown, hat: hat(), found: [] }); },
    }); words(); layout();
  }

  /* ------------------------------------------------ a page of one's own */
  let mine = -1, held: { i: number; dx: number; dy: number } | null = null;
  const own = () => p.data.own;
  function sandbox() { clean(); mode = 'own'; mine = -1; ctx.pausable(true); tune('tag'); ui.own(p, hat(), false, THEMES[own().back].name); ui.bar('Deine Seite'); layout(); stage.hat = hat(); stage.freePage(own().back, own().things); sound('page'); if (p.tell('own')) silbeToast('Tipp auf ein Ding, dann steht es auf deiner Seite. Schieb es, wohin du willst.'); }
  /** The page as a picture, four times the size, to share or to keep. */
  async function photo() {
    if (!own().things.length) { silbeToast('Erst muss etwas auf die Seite, dann mach ich ein Foto.'); return; }
    sound('fresh'); const { x, y, w, h } = stage.rect, c = document.createElement('canvas'), k = c.getContext('2d')!; mine = -1; stage.draw(); c.width = w * 4; c.height = h * 4; k.imageSmoothingEnabled = false; k.drawImage(ctx.canvas, x, y, w, h, 0, 0, w * 4, h * 4); ui.flash();
    const blob = await new Promise<Blob | null>((done) => c.toBlob(done, 'image/png')); if (!blob) return; const file = new File([blob], 'meine-seite.png', { type: 'image/png' });
    if (matchMedia('(pointer: coarse)').matches && navigator.canShare?.({ files: [file] })) { await navigator.share({ files: [file] }).catch(() => {}); return; }
    const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = file.name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000); silbeToast('Das Foto liegt bei deinen Downloads.');
  }
  const silbeToast = (t: string) => ui.toast(t, 4200);
  function tray() { ui.own(p, hat(), mine >= 0, THEMES[own().back].name); }
  function ownAct(a: string, v: string) {
    const o = own(); if (a === 'own-photo') { void photo(); return; } if (a === 'back-drop') { o.back = (o.back + 1) % THEMES.length; stage.freePage(o.back, o.things); sound('page'); } else if (a === 'own-add') { if (o.things.length >= 24) { silbeToast('Voller wird die Seite nicht.'); return; } o.things.push({ w: v, x: 0.2 + Math.random() * 0.6, y: 0.62 + Math.random() * 0.3 }); mine = o.things.length - 1; stage.freePage(o.back, o.things, false); stage.puff(mine, 12); sound('become'); }
    else if (mine >= 0) { const [t] = o.things.splice(mine, 1); if (a === 'own-flip') { t.flip = !t.flip; o.things.splice(mine, 0, t); sound('slide'); } else if (a === 'own-front') { o.things.push(t); mine = o.things.length - 1; sound('tap'); } else { mine = -1; sound('cut'); } stage.freePage(o.back, o.things, false); } tray(); p.write();
  }

  /* ------------------------------------------------ buttons */
  function act(a: string, v: string) {
    switch (a) {
      case 'read': read(p.next()); break; case 'page': read(PAGES.find((q) => q.id === v)!); break; case 'book': menu(() => ui.book(p, v ? Number(v) : p.next().chapter)); break;
      case 'home': title(); break; case 'back': leave(); break; case 'leave': leave(); break; case 'again': p.data.begun = null; open(sheet!); break; case 'next': follow(); break; case 'end': epilogue(); break; case 'more': deal(sheet!.level); break;
      case 'locked': ui.toast({ ladder: 'Die Leiter lehnt noch. Löse 4 Seiten auf der Wiese.', day: 'Das Tagesblatt kommt nach 8 Seiten auf der Wiese.', loose: 'Die losen Blätter flattern nach 8 Seiten herein.', own: 'Dafür brauchst du erst ein paar Dinge. Löse 3 Seiten.' }[v] ?? 'Noch zu'); sound('no'); break;
      case 'album': album = v || (p.data.fresh.length ? 'neu' : 'alle'); menu(() => ui.album(p, album)); if (!v) sound('page'); break; case 'entry': sound('page'); ui.entry(v, ''); { const i = p.data.fresh.indexOf(v); if (i >= 0) p.data.fresh.splice(i, 1); p.write(); } break; case 'shut': ui.shut(); if (album === 'neu') ui.album(p, 'neu'); break;
      case 'hats': p.data.hatsSeen = HATS.filter((_, i) => p.hatOpen(i)).length; p.write(); menu(() => ui.hats(p)); break; case 'hat': p.data.hat = Number(v); p.write(); sound('hat'); ui.hats(p); break;
      case 'day': menu(() => ui.day(p)); break; case 'daily': if (v === '2') climbing(true); else deal(Number(v), true); break; case 'loose': menu(() => ui.loose(p)); break; case 'deal': deal(Number(v)); break;
      case 'ladder': menu(() => ui.ladder(p)); break; case 'climb': case 'rung': climbing(false); break; case 'own': sandbox(); break; default: if (mode === 'own') ownAct(a, v);
    }
  }

  /* ------------------------------------------------ fingers on the stage */
  let lifted = -1;
  // Chrome hands a touch near a button to that button, unless the thing under the finger listens for clicks itself. Without this, the lowest strip of the page belongs to the speech bubble.
  ctx.canvas.addEventListener('click', () => {});
  input.on('down', (t) => {
    if (mode === 'own') { const hit = stage.at(t.x, t.y); if (hit && 'thing' in hit) { const q = stage.things[hit.thing]!; mine = hit.thing; held = { i: hit.thing, dx: q.x + stage.rect.x - t.x, dy: q.y + stage.rect.y - t.y }; sound('lift'); } else mine = -1; tray(); return; }
    if (mode !== 'page' || over || !panel || ui.open) return; const hit = stage.at(t.x, t.y); if (!hit) { if (gluing >= 0) gluing = -1; return; }
    if ('corner' in hit) { donkey(); return; }
    if ('guest' in hit) { sound('tap'); riddle(hit.guest); return; } if (gluing >= 0 && hit.thing !== gluing) { const from = gluing; gluing = -1; move({ kind: 'glue', from, to: hit.thing }); return; } gluing = -1; focus(hit.thing); t.owner = hit.thing; idle = 0;
  });
  input.on('move', (t) => {
    if (held) { const q = stage.things[held.i]; if (q) { q.drag = true; q.x = q.tx = Math.max(12, Math.min(stage.rect.w - 12, t.x + held.dx - stage.rect.x)); q.y = q.ty = Math.max(40, Math.min(stage.rect.h - 4, t.y + held.dy - stage.rect.y)); } return; }
    if (mode !== 'page' || over || typeof t.owner !== 'number' || !sheet?.page.rules.glue || state.words[t.owner].includes('+')) return; const i = t.owner;
    if (lifted < 0) { if (Math.hypot(t.x - t.startX, t.y - t.startY) * view.css < 9) return; lifted = i; sound('lift'); } stage.carry(i, t.x, t.y); const hit = stage.at(t.x, t.y); stage.hot = hit && 'thing' in hit && hit.thing !== i ? hit.thing : -1;
  });
  input.on('up', (t) => {
    if (held) { const o = own().things[held.i], q = stage.things[held.i]; if (q && o) { o.x = q.x / stage.rect.w; o.y = q.y / stage.rect.h; q.drag = false; q.squash = 0.6; sound('back'); p.write(); } held = null; return; }
    if (lifted < 0 || t.owner !== lifted) return; const i = lifted, to = stage.hot; lifted = -1; stage.hot = -1; stage.drop(i); if (to < 0 || mode !== 'page') { sound('back'); return; } const a = state.words[i], b = state.words[to]; if (!COMPOUND.has(`${a}+${b}`) && !COMPOUND.has(`${b}+${a}`)) { refuse(b.includes('+') ? `${b}-${a}` : `${a}+${b}`, i); return; } move({ kind: 'glue', from: i, to });
  });
  input.on('key', (k) => { if (ui.open) return; if (climb && /^Key[A-Z]$/.test(k)) climb.key(k.slice(3)); if (k === 'Backspace' || k === 'KeyZ') { if (climb && k === 'Backspace') climb.key('undo'); else if (panel) undo(); } if (panel && (k === 'ArrowRight' || k === 'ArrowLeft')) { const n = state.words.length; let i = stage.focus; do i = (i + (k === 'ArrowRight' ? 1 : n - 1)) % n; while (!state.words[i]); focus(i); } });

  seedBase = 20000 + p.data.loose.done.reduce((a, b) => a + b, 0) * 7; const off = view.onResize(() => layout()); title();
  const game: Game = {
    update(dt) { if (climb) climb.update(dt); else stage.update(dt); if (mode === 'page' && !over && !ui.open && panel) { idle += dt; if (coach && idle > 1.6) { coach = false; hint(true); } if (shownWish < 0 && idle > 7) riddle(0); } },
    render() { g.fillStyle = '#a9704a'; g.fillRect(0, 0, view.width, view.height); if (climb) climb.draw(g); else stage.draw(); },
    pause: store, destroy() { off(); again(); quit(); clean(); },
  };
  if (ctx.debug) Object.assign(game, { debug: { p, stage, ui, act, move, undo, open: (id: string) => { p.data.begun = null; open({ page: PAGES.find((q) => q.id === id)!, kind: 'story', level: 0 }); }, solve: () => solve(state, sheet!.page.rules, (s) => solved(s.words, sheet!.page.waves[wave0].wants)), get climb() { return climb; }, get state() { return state; }, get mode() { return mode; }, get sheet() { return sheet; }, get over() { return over; }, get wave() { return wave0; }, get panel() { return panel; } } });
  return game;
};
export default create;
