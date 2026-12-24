import type { Save } from '@kit/save';
import { WORLD_NAMES, type Progress } from '../progress';
import type { WorldId } from '../sim/course';
import { build } from '../sim/course';
import { WORLDS } from '../sim/holes';
import { COLS, LIMIT, NAME_MAX, PIECES, ROWS, SIZE, TURNS, blank, decode, encode, flaws, invent, next, tidyName, toHole, type Own, type Piece, type Tile } from '../sim/own';
import { World } from '../sim/world';
import type { Stage } from '../view/gl';
import { HoleView } from '../view/scene';
import { THEMES } from '../view/theme';
import { el, strokesText, type Ui } from './ui';

export const SLOTS = 12;
/** Pixels per tile in the pictures. `RISE` is how far a platform tile is lifted. */
const PX = 32, RISE = 6;
const NAMES: Record<Piece, [name: string, hint: string]> = {
  leer: ['Radierer', 'Nimmt Felder wieder weg'], bahn: ['Rasen', 'Wischen, um eine Bahn zu ziehen'], start: ['Abschlag', 'Hier geht es los'], loch: ['Loch', 'Hier will die Kugel hin'], knopf: ['Knopf', 'Zum Einsammeln, höchstens drei'],
  sand: ['Sand', 'Bremst kräftig'], eis: ['Eis', 'Bremst fast gar nicht'], wasser: ['Pfütze', 'Platsch, zurück auf Anfang'], turbo: ['Turbopfeil', 'Schiebt an. Nochmal tippen dreht ihn'], band: ['Laufband', 'Trägt die Kugel. Nochmal tippen dreht es'],
  huegel: ['Hügel', 'Mit Schwung drüber'], mulde: ['Mulde', 'Zieht die Kugel in die Mitte'], rampe: ['Rampe', 'Führt hinauf zum Podest. Nochmal tippen dreht sie'], blume: ['Hüpfer', 'Schubst die Kugel weg'], poller: ['Poller', 'Steht im Weg'],
  mauer: ['Mauer', 'Gerade oder schräg. Nochmal tippen dreht sie'], schieber: ['Schieber', 'Wandert hin und her'], dreher: ['Drehkreuz', 'Fegt alles beiseite'], muehle: ['Windmühle', 'Nur im richtigen Moment hindurch'], maulwurf: ['Kastenkopf', 'Taucht auf und wieder ab'], pendel: ['Pendel', 'Schwingt quer über die Bahn'],
  looping: ['Looping', 'Braucht Anlauf von der offenen Seite'], sprung: ['Sprungbrett', 'Wirft die Kugel hoch, auch aufs Podest'], portal: ['Portal', 'Immer zwei gehören zusammen'], schalter: ['Schalter', 'Öffnet die Gatter'], glocke: ['Glocke', 'Anstupsen öffnet die Gatter'], gatter: ['Gatter', 'Zu, bis alle Schalter und Glocken berührt sind'],
  kanone: ['Kanone', 'Schießt zum nächsten Feld hinter einer Lücke'], kreis: ['Kreisel', 'Dreht seine Runden'], wind: ['Wind', 'Pustet in Pfeilrichtung'], flipper: ['Flipper', 'Schlägt im Takt zu'],
};
/** Order in the palette. `podest` is a tool, not a piece. */
type Tool = Piece | 'podest';
const PALETTE: Tool[] = ['bahn', 'leer', 'podest', 'rampe', 'start', 'loch', 'mauer', 'poller', 'blume', 'knopf', 'sand', 'eis', 'wasser', 'huegel', 'mulde', 'turbo', 'band', 'sprung', 'schieber', 'muehle', 'dreher', 'pendel', 'maulwurf', 'kreis', 'flipper', 'wind', 'looping', 'kanone', 'portal', 'schalter', 'glocke', 'gatter'];

/** From above a ramp looks flat, so it gets steps that brighten towards the top. */
function climb(g: CanvasRenderingContext2D, dir: number) { g.save(); g.translate(PX / 2, PX); g.rotate((dir * Math.PI) / 2); for (let i = 0; i < 4; i++) { g.fillStyle = `rgba(255,255,255,${0.08 + i * 0.13})`; g.fillRect(-PX / 2, PX / 2 - (i + 1) * (PX / 4), PX, PX / 4); } g.fillStyle = '#4a2f52'; g.beginPath(); g.moveTo(0, -10); g.lineTo(8, 0); g.lineTo(3, 0); g.lineTo(3, 9); g.lineTo(-3, 9); g.lineTo(-3, 0); g.lineTo(-8, 0); g.fill(); g.restore(); }

/** A small arrow at the edge, or three gusts across the tile. */
function point(g: CanvasRenderingContext2D, dir: number, gusts: boolean) { g.save(); g.translate(PX / 2, PX); g.rotate((dir * Math.PI) / 2); for (const [x, y] of gusts ? [[-9, 3], [0, -3], [9, 3]] : [[0, -11]]) { if (gusts) { g.fillStyle = '#ffffffc0'; g.fillRect(x - 1, y - 2, 2, 11); } g.fillStyle = '#4a2f52'; g.beginPath(); g.moveTo(x, y - 6); g.lineTo(x + 6, y + 2); g.lineTo(x - 6, y + 2); g.fill(); g.fillStyle = '#ffffff'; g.beginPath(); g.moveTo(x, y - 4); g.lineTo(x + 4, y + 1); g.lineTo(x - 4, y + 1); g.fill(); } g.restore(); }
function flag(g: CanvasRenderingContext2D, c: string) { g.clearRect(0, 0, PX, PX / 2); g.fillStyle = '#4a2f52'; g.fillRect(PX / 2 - 1, 9, 4, PX - 9); g.fillRect(PX / 2 + 2, 9, 12, 11); g.fillStyle = '#ffffff'; g.fillRect(PX / 2, 10, 2, PX - 10); g.fillStyle = c; g.fillRect(PX / 2 + 2, 10, 11, 9); }
function button(g: CanvasRenderingContext2D) { const x = PX / 2, y = PX; for (const [r, c] of [[7, '#4a2f52'], [6, '#ffcf4a'], [4, '#ffe58a']] as const) { g.fillStyle = c; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); } g.fillStyle = '#a8643f'; for (const [a, b] of [[-2, -2], [1, -2], [-2, 1], [1, 1]]) g.fillRect(x + a, y + b, 1, 1); }
function ball(g: CanvasRenderingContext2D) { const x = PX / 2, y = PX - 1; for (const [r, c] of [[7, '#4a2f52'], [6, '#fff6e8']] as const) { g.fillStyle = c; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); } g.fillStyle = '#33213f'; g.fillRect(x - 3, y - 2, 2, 3); g.fillRect(x + 1, y - 2, 2, 3); g.fillStyle = '#7ecb5c'; g.fillRect(x - 3, y - 9, 6, 2); }

export interface Site { play(code: string, slot: number): void; /** This place of the collection is empty now, the ones behind it move up. */ gone(slot: number): void }

/** Where people build their own holes, keep them and send them to friends. */
export class Workshop {
  private sheets = new Map<WorldId, Map<string, HTMLCanvasElement>>(); private brush: Tool = 'bahn'; private turns: Partial<Record<Piece, number>> = {}; private strip = 0;
  constructor(private home: () => void, private ui: Ui, private stage: Stage, private p: Progress, private save: Save<{ list: string[] }>, private site: Site) {}

  /* ------------------------------------------------ pictures */
  /** Every piece in every direction, taken from the real models of a world. */
  private tiles(w: WorldId) {
    const known = this.sheets.get(w); if (known) return known;
    const all = PIECES.filter((q) => q !== 'leer').flatMap((q) => (TURNS.has(q) ? [0, 1, 2, 3] : [0]).map((dir) => ({ q, dir }))), T = THEMES[w], wide = 10, cols = wide * 2 + 1, rows = Math.ceil(all.length / wide) * 2 + 1;
    const board = Array.from({ length: cols * rows }, blank), spot = (i: number) => (Math.floor(i / wide) * 2 + 1) * cols + (i % wide) * 2 + 1;
    all.forEach(({ q, dir }, i) => { board[spot(i)] = { piece: q, dir, high: false }; });
    board[cols * rows - 2] = { piece: 'portal', dir: 0, high: false }; // Portals only stand in pairs.
    const course = build(toHole({ name: '', world: w, record: 0, tiles: board }, cols, true)), view = new HoleView(this.stage, course, w, 1, true), unit = PX / SIZE, x0 = (-cols / 2) * SIZE, y0 = -SIZE / 2;
    const now = new World(course); now.s.tick = 28; view.update(now, 0, 0);
    const big = this.stage.chart(view.root, [x0, y0, x0 + cols * SIZE, y0 + rows * SIZE], unit), out = new Map<string, HTMLCanvasElement>();
    view.dispose();
    // Each picture keeps a strip above the tile for whatever is tall.
    all.forEach(({ q, dir }, i) => { const s = spot(i), c = document.createElement('canvas'), g = c.getContext('2d')!; c.width = PX; c.height = PX * 1.5; g.drawImage(big, (s % cols) * PX, (rows - 1 - Math.floor(s / cols)) * PX - PX / 2, PX, PX * 1.5, 0, 0, PX, PX * 1.5); if (q === 'rampe') climb(g, dir); if (q === 'kanone' || q === 'looping' || q === 'wind') point(g, dir, q === 'wind'); if (q === 'loch') flag(g, T.flag); if (q === 'start') ball(g); if (q === 'knopf') button(g); out.set(q + dir, c); });
    this.sheets.set(w, out);
    return out;
  }
  private draw(c: HTMLCanvasElement, own: Own, plan: boolean) {
    const g = c.getContext('2d')!, art = this.tiles(own.world), T = THEMES[own.world]; c.width = COLS * PX; c.height = ROWS * PX + RISE; g.imageSmoothingEnabled = false;
    const on = (i: number) => i >= 0 && own.tiles[i].piece !== 'leer', open = (i: number, d: number) => !on(next(i, d));
    if (plan) for (let i = 0; i < COLS * ROWS; i++) { g.fillStyle = ((i % COLS) + Math.floor(i / COLS)) % 2 ? '#7797d2' : '#86a6de'; g.fillRect((i % COLS) * PX, (ROWS - 1 - Math.floor(i / COLS)) * PX + RISE, PX, PX); }
    const shape = (i: number, x: number, y: number, k: number) => { const n = [0, 1, 2, 3].map((d) => open(i, d)); g.beginPath(); g.roundRect(x - k, y - k, PX + 2 * k, PX + 2 * k, [n[3] && n[0], n[0] && n[1], n[1] && n[2], n[2] && n[3]].map((q) => (q ? 9 + k : 0))); };
    const place = (i: number) => [(i % COLS) * PX, (ROWS - 1 - Math.floor(i / COLS)) * PX + RISE] as const, used = own.tiles.flatMap((_, i) => (on(i) ? [i] : [])).reverse();
    for (const i of used) { const [x, y] = place(i); g.fillStyle = '#3a254666'; shape(i, x, y + 5, 1); g.fill(); }
    for (const i of used) { const [x, y] = place(i), up = own.tiles[i].high ? RISE : 0; if (up) { g.fillStyle = T.rock[0]; shape(i, x, y, 1); g.fill(); } g.fillStyle = T.curb[0]; shape(i, x, y - up, 2); g.fill(); }
    // From the back to the front, so that tall things cover the tile behind them.
    for (const i of used) { const t = own.tiles[i], [x, y] = place(i), up = t.high ? RISE : 0, img = art.get(t.piece + (TURNS.has(t.piece) ? t.dir : 0))!; g.save(); shape(i, x, y - up, 0); g.clip(); g.drawImage(img, 1, PX / 2 + 1, PX - 2, PX - 2, x, y - up, PX, PX); if (up) { g.fillStyle = '#ffffff30'; g.fillRect(x, y - up, PX, PX); } g.restore(); g.drawImage(img, 0, 0, PX, PX / 2, x, y - up - PX / 2, PX, PX / 2);
      if (up && on(next(i, 2)) && !own.tiles[next(i, 2)].high && own.tiles[next(i, 2)].piece !== 'rampe') { g.fillStyle = T.rock[0]; g.fillRect(x, y - up + PX, PX, up); } }
    return c;
  }
  private thumb(own: Own) { const c = this.draw(el('canvas', 'kp-thumb'), own, true); c.ariaHidden = 'true'; return c; }

  /* ------------------------------------------------ the collection */
  private lots() { return this.save.data.list.map((c, slot) => ({ own: decode(c), slot })).filter((x): x is { own: Own; slot: number } => !!x.own); }
  list(back: () => void = this.home) {
    const { ui } = this, lots = this.lots(), full = this.save.data.list.length >= SLOTS, add = (own: Own) => { if (full) { ui.act.sound('nope'); ui.toast(`Mehr als ${SLOTS} Bahnen passen nicht ins Regal`); return; } this.save.data.list.push(encode(own)); this.save.write(); this.edit(this.save.data.list.length - 1); };
    const world = this.p.data.last ? (this.p.data.last.replace('m:', '').split('/')[0] as WorldId) : 'wiese', fresh = (): Own => ({ name: `Meine Bahn ${this.save.data.list.length + 1}`, world, record: 0, tiles: Array.from({ length: COLS * ROWS }, (_, i): Tile => (i === 7 ? { piece: 'start', dir: 0, high: false } : i === 32 ? { piece: 'loch', dir: 0, high: false } : i % COLS === 2 && i > 7 && i < 32 ? { ...blank(), piece: 'bahn' } : blank())) });
    ui.show(el('section', 'kp-screen kp-panel', ui.top(back), el('div', 'kp-head', el('h2', '', 'Baukasten'), el('p', '', lots.length ? 'Tippe eine Bahn an, um sie zu spielen, umzubauen oder zu verschicken.' : 'Bau deine eigene Bahn, spiel sie Probe und schick sie jemandem per Link.')),
      el('div', 'kp-box kp-lots', ...lots.map(({ own, slot }) => ui.button([this.thumb(own), el('span', '', own.name), el('small', '', own.record ? `Rekord ${own.record}` : 'Baustelle')], 'kp-lot', () => this.lot(slot))), !lots.length && el('p', 'kp-empty', ui.icon('hammer', 3), 'Hier ist noch alles leer.')),
      el('div', 'kp-keys kp-dock', ui.button('Zufall', 'key quiet', () => add(invent(Math.random, world))), ui.button('Neue Bahn', 'key', () => add(fresh())))));
    ui.onKey = (k) => { if (k === 'Escape') back(); };
  }
  lot(slot: number) {
    const { ui } = this, own = decode(this.save.data.list[slot] ?? ''); if (!own) { this.list(); return; }
    const flaw = flaws(own), drop = ui.button(ui.icon('weg', 1.2), 'kp-mini', () => { if (!drop.classList.contains('sure')) { drop.classList.add('sure'); drop.replaceChildren('Wirklich weg?'); return; } this.save.data.list.splice(slot, 1); this.save.write(); this.site.gone(slot); this.list(); }); drop.ariaLabel = 'Bahn wegwerfen';
    ui.show(el('section', 'kp-screen kp-panel', ui.top(() => this.list(), drop), el('div', 'kp-card kp-lotcard', this.thumb(own), el('div', '', el('h2', '', own.name), el('p', '', own.record ? `Dein Rekord: ${strokesText(own.record)}` : flaw ?? 'Noch nie eingelocht. Erst dann kannst du sie verschicken.')),
      el('div', 'kp-pair', ui.button([ui.icon('hammer', 0.9), 'Umbauen'], 'key quiet', () => this.edit(slot)), ui.button([ui.icon('teilen', 0.9), 'Schicken'], `key quiet${own.record ? '' : ' faint'}`, () => { if (own.record) void this.send(own); else { ui.act.sound('nope'); ui.toast('Loch sie erst einmal selbst ein'); } })),
      ui.button('Spielen', 'key', () => { if (flaw) { ui.act.sound('nope'); ui.toast(flaw); } else this.site.play(encode(own), slot); }))));
    ui.onKey = (k) => { if (k === 'Escape') this.list(); };
  }

  /* ------------------------------------------------ the drawing board */
  edit(slot: number) {
    const { ui } = this, start = decode(this.save.data.list[slot] ?? ''); if (!start) { this.list(); return; }
    let own: Own = start; const past: string[] = [], board = el('canvas', 'kp-board'), hint = el('p', 'kp-say'), g = this.p, undo = ui.button(ui.icon('rueck'), 'kp-mini', () => { const c = past.pop(); if (c) { own = decode(c) ?? own; keep(); } else ui.act.sound('nope'); });
    undo.ariaLabel = 'Rückgängig';
    const store = () => { this.save.data.list[slot] = encode(own); this.save.write(); }, keep = () => { store(); this.draw(board, own, true); tell(); undo.disabled = !past.length; };
    const tell = (text?: string) => { const t = this.brush, [name, about] = t === 'podest' ? ['Podest', 'Hebt Felder an, nochmal senkt sie ab'] : NAMES[t]; hint.replaceChildren(el('b', '', name), text ?? about); };
    const put = (i: number, first: boolean, lift: boolean) => {
      const t = own.tiles[i], tool = this.brush, was = encode(own);
      if (tool === 'podest') { if (t.piece === 'rampe' || (t.piece !== 'leer' && t.high === lift)) return; if (t.piece === 'leer') { if (!lift) return; t.piece = 'bahn'; } t.high = lift; }
      else if (tool === 'leer') { if (t.piece === 'leer') return; own.tiles[i] = blank(); }
      else if (t.piece === tool) { if (!first || !TURNS.has(tool)) return; t.dir = (t.dir + 1) % 4; this.turns[tool] = t.dir; }
      else {
        const same = own.tiles.filter((x) => x.piece === tool);
        // The tee and the cup move along with the finger.
        if (tool === 'start' || tool === 'loch') { if ((t.piece === 'start' || t.piece === 'loch') && !first) return; for (const x of same) x.piece = 'bahn'; }
        else if (same.length >= (LIMIT[tool] ?? 99)) { ui.act.sound('nope'); tell(`Mehr als ${LIMIT[tool]} gehen nicht`); return; }
        t.piece = tool; t.dir = TURNS.has(tool) ? this.turns[tool] ?? 0 : 0;
        if (tool === 'rampe') { t.high = false; const up = [0, 1, 2, 3].find((d) => own.tiles[next(i, d)]?.high); if (up !== undefined) t.dir = up; }
      }
      if (first) { past.push(was); if (past.length > 60) past.shift(); }
      own.record = 0; ui.act.sound(tool === 'leer' ? 'back' : 'click', tool === 'leer' ? 0 : (i % COLS) + Math.floor(i / COLS)); ui.haptic('tick'); keep();
    };
    let last = -1, lift = true, began = false;
    const cell = (e: PointerEvent) => { const r = board.getBoundingClientRect(), x = Math.floor(((e.clientX - r.left) / r.width) * COLS), y = ROWS - 1 - Math.floor((((e.clientY - r.top) / r.height) * (ROWS * PX + RISE) - RISE) / PX); return x < 0 || y < 0 || x >= COLS || y >= ROWS ? -1 : y * COLS + x; };
    board.onpointerdown = (e) => { const i = cell(e); if (i < 0 || last >= 0) return; board.setPointerCapture(e.pointerId); lift = !own.tiles[i].high; last = i; const n = past.length; put(i, true, lift); began = past.length > n; };
    board.onpointermove = (e) => { if (last < 0) return; const i = cell(e); if (i < 0 || i === last) return; last = i; const n = encode(own); put(i, !began, lift); if (encode(own) !== n) began = true; };
    board.onpointerup = board.onpointercancel = () => { last = -1; };

    const strip = el('div', 'kp-strip'), choose = (t: Tool) => { this.brush = t; [...strip.children].forEach((b, i) => b.classList.toggle('on', PALETTE[i] === t)); tell(); };
    const fill = () => {
      const art = this.tiles(own.world);
      strip.replaceChildren(...PALETTE.map((t) => { let pic: HTMLElement; if (t === 'leer') pic = ui.icon('weg', 1.5); else if (t === 'podest') pic = this.podium(own.world); else { const c = el('canvas'), a = art.get(`${t}0`)!; c.width = PX; c.height = PX * 1.25; c.getContext('2d')!.drawImage(a, 0, -PX / 4); pic = c; } const b = ui.button(pic, 'kp-tool2', () => choose(t)); b.ariaLabel = t === 'podest' ? 'Podest' : NAMES[t][0]; return b; }));
    };
    const label = el('span', '', WORLD_NAMES[own.world]), look = (d: number) => { const all = WORLDS.filter((w) => g.open(w)); own.world = all[(all.indexOf(own.world) + d + all.length) % all.length] ?? all[0]; label.textContent = WORLD_NAMES[own.world]; fill(); choose(this.brush); keep(); };
    const name = el('input', 'kp-name'); name.value = own.name; name.maxLength = NAME_MAX; name.ariaLabel = 'Name der Bahn'; name.enterKeyHint = 'done'; name.autocomplete = 'off';
    name.onchange = () => { own.name = tidyName(name.value) || own.name; name.value = own.name; store(); }; name.onkeydown = (e) => { e.stopPropagation(); if (e.key === 'Enter') name.blur(); };
    const done = () => { name.blur(); store(); this.lot(slot); };
    ui.show(el('section', 'kp-screen kp-panel kp-bench', el('header', 'kp-top', ui.button('Fertig', 'kp-back', done, 'back'), name), el('div', 'kp-desk', board), hint, strip,
      el('div', 'kp-dock kp-bar', undo, ui.button([el('small', '', 'Welt'), label], 'kp-mini wide', () => look(1)), ui.button('Probe', 'key', () => { name.blur(); const f = flaws(own); if (f) { ui.act.sound('nope'); tell(f); return; } store(); this.site.play(encode(own), slot); }))));
    fill(); choose(this.brush); keep(); strip.scrollLeft = this.strip; strip.onscroll = () => { this.strip = strip.scrollLeft; };
    ui.onKey = (k) => { if (k === 'Escape') done(); };
  }
  private podium(w: WorldId) { const c = el('canvas'), g = c.getContext('2d')!, a = this.tiles(w).get('bahn0')!, T = THEMES[w]; c.width = PX; c.height = PX * 1.25; g.fillStyle = T.rock[0]; g.fillRect(2, 10, PX - 4, PX - 4); g.fillStyle = T.curb[0]; g.fillRect(2, 2, PX - 4, PX - 6); g.drawImage(a, 0, PX / 2, PX, PX, 4, 4, PX - 8, PX - 10); g.fillStyle = '#fff'; g.beginPath(); g.moveTo(PX / 2, 8); g.lineTo(PX / 2 + 7, 17); g.lineTo(PX / 2 - 7, 17); g.fill(); return c; }

  /* ------------------------------------------------ from one phone to another */
  async send(own: Own) {
    const { ui } = this, url = `${location.origin}${location.pathname}#bahn=${encode(own)}`, text = `Ich habe eine Minigolfbahn für dich gebaut: „${own.name}“. Ich habe ${strokesText(own.record)} gebraucht. Und du?`;
    if (navigator.share && matchMedia('(pointer: coarse)').matches) { try { await navigator.share({ title: `Kullerputt: ${own.name}`, text, url }); return; } catch (e) { if ((e as Error).name === 'AbortError') return; } }
    try { await navigator.clipboard.writeText(url); ui.toast('Link kopiert!', 2.4); ui.act.sound('star'); } catch { this.byHand(url); }
  }
  /** Where neither sharing nor copying is allowed. */
  private byHand(url: string) { const i = el('input', 'kp-name'); i.value = url; i.readOnly = true; i.onfocus = () => i.select(); i.ariaLabel = 'Link zur Bahn'; const { ui } = this; ui.show(el('section', 'kp-screen kp-panel', ui.top(() => this.list()), el('div', 'kp-card', ui.icon('brief', 3), el('h2', '', 'Dein Link'), el('p', '', 'Halte den Text gedrückt und kopiere ihn.'), i))); }
  /** Somebody opened a link with a hole in it. */
  visit(back: () => void) {
    if (!location.hash.startsWith('#bahn=')) return;
    const { ui } = this, own = decode(location.hash.slice(6)); history.replaceState(null, '', location.pathname + location.search);
    if (!own || flaws(own)) { ui.toast('In diesem Link steckt keine ganze Bahn', 3); return; }
    this.guest(own, back);
  }
  private guest(own: Own, back: () => void) {
    const { ui } = this, go = () => this.site.play(encode(own), -1);
    ui.show(el('section', 'kp-screen kp-panel', ui.top(back), el('div', 'kp-card kp-lotcard', el('p', 'kp-tag', 'Für dich gebaut'), this.thumb(own), el('div', '', el('h2', '', own.name), el('p', '', own.record ? `Wer sie gebaut hat, brauchte ${strokesText(own.record)}. Schaffst du das auch?` : 'Noch ungespielt.')), ui.button('Spielen', 'key', go))));
    ui.onKey = (k) => { if (k === 'Enter') go(); };
  }
  /** After the ball went in on a built hole. `was` is the record before. */
  done(own: Own, slot: number, strokes: number, was: number, o: { again: () => void; back: () => void }) {
    const { ui } = this, mine = slot >= 0, full = this.save.data.list.length >= SLOTS, known = mine || this.save.data.list.some((c) => { const x = decode(c); return !!x && encode({ ...x, record: 0, name: '' }) === encode({ ...own, record: 0, name: '' }); });
    const head = mine ? (!was ? 'Deine Bahn steht!' : strokes < was ? 'Neuer Rekord!' : 'Drin!') : !was ? 'Drin!' : strokes < was ? 'Rekord geknackt!' : strokes === was ? 'Gleich gut!' : 'Drin!', text = mine ? (!was ? 'Jetzt kannst du sie verschicken.' : `Dein Rekord: ${strokesText(own.record)}`) : was ? (strokes < was ? `Vorher lag der Rekord bei ${was}.` : `Der Rekord liegt bei ${strokesText(was)}.`) : '';
    const keep = ui.button([ui.icon('hammer', 0.9), 'Behalten'], 'key quiet', () => { this.save.data.list.push(encode({ ...own, record: was ? Math.min(was, strokes) : strokes })); this.save.write(); ui.toast('Liegt jetzt in deinem Baukasten'); keep.disabled = true; });
    const send = ui.button([ui.icon('teilen', 0.9), mine ? 'Schicken' : 'Zurückschicken'], 'key quiet', () => void this.send(mine ? own : { ...own, record: was ? Math.min(was, strokes) : strokes }));
    ui.show(el('section', 'kp-screen kp-result', el('div', 'kp-card', el('h2', '', head), el('p', '', `${strokesText(strokes)} auf „${own.name}“. ${text}`), el('div', 'kp-pair', send, mine ? ui.button([ui.icon('hammer', 0.9), 'Umbauen'], 'key quiet', () => { o.back(); this.edit(slot); }) : !known && !full && keep), el('div', 'kp-keys', ui.button('Nochmal', 'key quiet', o.again), ui.button('Fertig', 'key', o.back)))));
    ui.onKey = (k) => { if (k === 'Enter') o.back(); if (k === 'KeyR') o.again(); };
  }
}
