import { ITEMS, LAYERS, SEASON_NAME, decor, type Season } from '../sim/data';
import { PARTY_TIME } from '../sim/party';
import type { Target, World } from '../sim/world';
import { el, icon, nice, thing } from './dom';

import { COZY, COZY_NAME, cozyLevel, goodOf, type Use } from '../sim/home';
export interface HudActions { home(): void; invite(): void; down(): void; up(): void; bag(): void; book(): void; seeds(): void }
const SEASON_SIGN: Record<Season, string> = { fruehling: 'tulpe', sommer: 'sonnenblume', herbst: 'kastanie', winter: 'schnee' };
const SITE: Record<string, [string, string]> = {
  haus: ['haus', 'Hinein'], kiste: ['taler', 'Verkaufen'], brett: ['zettel', 'Lesen'], baum: ['butterblume', 'Wünsche'], tafel: ['stern', 'Auftischen'], brunnen: ['taler', 'Wünschen'], muehle: ['mehl', 'Mahlen'], bienenstock: ['honig', 'Honig'],
  laden: ['tuete', 'Einkaufen'], baeckerei: ['radieschenbrot', 'Einkaufen'], werkstatt: ['hammer', 'Bauen'], hoehle: ['axt', 'Schmieden'], gehege: ['pfote', 'Tiere'], fischerhuette: ['angel', 'Verkaufen'], turm: ['buch', 'Klopfen'],
  einmachkueche: ['glas', 'Einkochen'], kaeserei: ['kaese', 'Kochen'], webstuhl: ['stoffballen', 'Weben'], huehnerstall: ['pfote', 'Stall'], stall: ['pfote', 'Stall'], stollen: ['leiter', 'Hinunter'],
};
const USE: Record<Use, [string, string]> = { bett: ['nacht', 'Schlafen'], herd: ['topf', 'Kochen'], sitz: ['puste', 'Ausruhen'], kamin: ['puste', 'Aufwärmen'], klavier: ['m-klavier', 'Spielen'], musik: ['m-grammofon', 'Platte'], fische: ['rotauge', 'Schauen'], uhr: ['m-standuhr', 'Lauschen'], malen: ['m-staffelei', 'Ansehen'] };
function face(w: World, t: Target | null): [string, string, boolean?] {
  if (w.line) return w.line.phase === 'wait' ? ['angel', 'Einholen'] : w.line.phase === 'bite' ? ['angel', 'Jetzt!'] : ['angel', 'Halten'];
  if (!t) return ['hand', ''];
  switch (t.kind) {
    case 'szene': return ['einladung', 'Mitmachen'];
    case 'otto': return ['sprechen', 'Reden'];
    case 'beet': return { hacken: ['hacke', 'Lockern'], saeen: [`saat-${w.s.seed}`, 'Säen', true], saatwahl: ['tuete', 'Säen'], giessen: ['kanne', 'Gießen'], ernten: [w.s.plots[t.tile]?.c ?? 'hand', 'Ernten'] }[t.work] as [string, string, boolean?];
    case 'node': return { baum: ['axt', 'Fällen'], fels: ['axt', 'Klopfen'], kristall: ['axt', 'Klopfen'], gras: ['schere', 'Mähen'], ast: ['hand', 'Nehmen'] }[t.node] as [string, string];
    case 'wild': return ['hand', 'Pflücken'];
    case 'riese': return [w.s.giants[t.tile], 'Hauruck'];
    case 'baumobst': return [w.s.decor[t.tile] ? decor(w.s.decor[t.tile]).fruit! : 'hand', 'Pflücken'];
    case 'katze': return w.cat?.mood === 'buddelt' ? ['pfote', 'Nachsehen'] : ['pfote', 'Kraulen'];
    case 'stollen': return { fels: ['axt', 'Klopfen'], pilz: ['leuchtpilz', 'Pflücken'], truhe: ['stern', 'Öffnen'], hoch: ['sonne', 'Hinauf'], runter: ['leiter', 'Hinunter'], feuer: ['puste', 'Aufwärmen'] }[t.what] as [string, string];
    case 'moebel': return t.use === 'sitz' ? [goodOf(t.id), 'Ausruhen'] : USE[t.use];
    case 'tier': return ['pfote', 'Kitzeln'];
    case 'person': return ['sprechen', 'Reden'];
    case 'animal': { const p = w.pet(t.id); return p?.ready ? ['hand', 'Einsammeln'] : ['pfote', 'Kraulen']; }
    case 'site': return SITE[t.site.id] ?? ['frage', 'Ansehen'];
    case 'water': return ['angel', 'Angeln'];
    default: return ['hand', ''];
  }
}

/** Plate, buttons and the fishing gauge. Only touches the page when something changed. */
export class Hud {
  readonly root = el('div', 'bb-hud');
  private shown: Record<string, string> = {};
  private season = el('span'); private day = el('span'); private sky = el('span'); private clock = el('span', 'bb-clock'); private money = el('span', 'bb-coins bb-money'); private breath = el('i'); private bar = el('div', 'bb-breath', this.breath);
  private goalB = el('button', 'bb-goal'); private act = el('button', 'bb-act'); private seed = el('button', 'bb-round seed'); private bag = el('button', 'bb-round bag', icon('rucksack', 1.4)); private book = el('button', 'bb-round book', icon('buch', 1.4));
  private net = el('div', 'net'); private fish = el('div', 'fish', icon('frage', 1.5)); private won = el('i'); private line = el('div', 'bb-line', el('div', 'won', this.won), this.net, this.fish);

  private round = el('div', 'bb-party'); private score = el('b'); private marks = el('span', 'bb-marks'); private rest = el('i'); private count = el('div', 'bb-count');
  private won0 = -1;

  constructor(on: HudActions) {
    const { act, seed, bag, book, goalB } = this;
    for (const b of [act, seed, bag, book, goalB]) b.type = 'button';
    bag.ariaLabel = 'Rucksack'; book.ariaLabel = 'Notizbuch'; seed.ariaLabel = 'Samen wählen';
    act.addEventListener('pointerdown', (e) => { e.preventDefault(); act.classList.add('down'); try { act.setPointerCapture(e.pointerId); } catch { /* synthetic */ } on.down(); });
    for (const n of ['pointerup', 'pointercancel', 'lostpointercapture'] as const) act.addEventListener(n, () => { act.classList.remove('down'); on.up(); });
    act.addEventListener('click', (e) => { if (e.detail === 0) { on.down(); on.up(); } });
    bag.onclick = on.bag; book.onclick = on.book; seed.onclick = () => (this.shown.where === 'haus' ? on.home() : on.seeds()); goalB.onclick = () => (this.shown.where === 'haus' ? on.home() : this.shown.call ? on.invite() : on.book());
    this.root.append(el('div', 'bb-plate', el('div', '', this.season, this.day, this.sky, this.clock), el('div', '', icon('puste', 0.85), this.bar, this.money)), goalB, this.line, seed, bag, book, act);
    this.line.hidden = true;
    this.root.append(this.round, this.count); this.round.hidden = true;
  }
  private put(key: string, v: string, f: () => void) { if (this.shown[key] !== v) { this.shown[key] = v; f(); } }

  /** Score, medals and the clock of a feast game. */
  private party(w: World) {
    const p = w.party; this.put('party', p?.kind ?? '', () => {
      this.round.hidden = !p; this.root.classList.toggle('plays', !!p); this.count.textContent = ''; this.won0 = -1;
      if (p) this.round.replaceChildren(el('div', '', icon(p.game.icon, 1.2), this.score, this.marks), el('div', 'bb-rest', this.rest));
    });
    if (!p) return;
    const next = p.game.goals[p.rank];
    this.put('score', `${p.score}`, () => { this.score.textContent = `${p.score}`; this.score.classList.remove('hop'); void this.score.offsetWidth; this.score.classList.add('hop'); });
    if (p.rank !== this.won0) { this.won0 = p.rank; this.marks.replaceChildren(...[0, 1, 2].map((i) => icon(i < p.rank ? 'stern' : 'herz-leer', 0.8)), el('small', '', next ? `ab ${next}` : 'Gold!')); }
    this.rest.style.width = `${(p.left / PARTY_TIME) * 100}%`; this.put('late', p.left < 6 ? '1' : '', () => this.round.classList.toggle('late', p.left < 6));
    this.put('count', p.ready > 0 ? String(Math.ceil(p.ready)) : p.t < 0.7 ? 'Los!' : p.chain >= 4 ? `Serie ${p.chain}` : '', () => { const c = this.shown.count; this.count.className = `bb-count${c.startsWith('S') ? ' small' : ''}`; this.count.textContent = c; void this.count.offsetWidth; if (c) this.count.classList.add('go'); });
  }

  tick(w: World, target: Target | null, news: boolean) {
    this.party(w);
    const s = w.s, h = Math.floor(s.minute / 60) % 24, m = Math.floor((s.minute % 60) / 10) * 10;
    const c0 = w.cave, home = !!w.stube, cozy = home ? w.cozy : 0, lv = cozyLevel(cozy);
    this.put('where', home ? 'haus' : '', () => { this.seed.ariaLabel = home ? 'Einrichten' : 'Samen wählen'; });
    this.put('season', c0 ? 'leiter' : home ? 'haus' : SEASON_SIGN[w.season], () => this.season.replaceChildren(icon(this.shown.season, 0.85)));
    this.put('day', c0 ? `Etage ${c0.floor}` : home ? 'Zuhause' : `${SEASON_NAME[w.season]} ${w.date}`, () => { this.day.textContent = this.shown.day; });
    const sky = w.weather === 'sonne' && (w.hour >= 20 || w.hour < 6) ? 'nacht' : w.weather;
    this.put('sky', sky, () => this.sky.replaceChildren(icon(sky, 0.85)));
    this.put('clock', `${h}:${String(m).padStart(2, '0')}`, () => { this.clock.textContent = this.shown.clock; });
    this.put('money', nice(s.money), () => this.money.replaceChildren(icon('taler', 0.75), this.shown.money));
    this.put('breath', ((s.energy / w.maxEnergy) * 100).toFixed(0), () => { this.breath.style.width = `${this.shown.breath}%`; this.bar.classList.toggle('low', s.energy < w.maxEnergy * 0.25); });
    const call = c0 || home || w.line || w.party ? null : w.meeting;
    this.put('call', call?.id ?? '', () => { this.goalB.classList.toggle('call', !!call); if (call) { this.goalB.hidden = false; this.goalB.replaceChildren(icon('einladung', 0.95), el('span', '', el('b', '', 'Einladung: '), call.title)); } else this.shown.goal = '-'; });
    const g = c0 || home || call ? null : w.goal(), v = g ? Math.min(g.n, g.read(w)) : 0;
    if (!call) this.put('goal', c0 ? `u${c0.layer}${s.deep}` : home ? `h${cozy}` : g && !w.line ? `${g.id}${v}` : '', () => { if (c0) { this.goalB.hidden = false; this.goalB.replaceChildren(icon('stern', 0.85), el('span', '', `${LAYERS[c0.layer]} `, el('b', '', `Rekord ${s.deep}`))); return; } if (home) { this.goalB.hidden = false; this.goalB.replaceChildren(icon('herz', 0.85), el('span', '', `${COZY_NAME[lv]} `, el('b', '', COZY[lv] ? `${cozy}/${COZY[lv]}` : `${cozy}`))); return; } this.goalB.hidden = !g || !!w.line; if (g) this.goalB.replaceChildren(icon('stern', 0.85), el('span', '', `${g.text} `, g.n > 1 && el('b', '', `${nice(v)}/${nice(g.n)}`))); });
    this.put('goalid', g?.id ?? '', () => { this.goalB.classList.remove('new'); void this.goalB.offsetWidth; this.goalB.classList.add('new'); });
    const [i, label] = face(w, target);
    this.put('act', `${i}/${label}`, () => { this.act.replaceChildren(ITEMS[i] ? thing(i, 1.5) : icon(i, 1.5), el('span', '', label || '-')); this.act.ariaLabel = label || 'Nichts zu tun'; this.act.classList.toggle('none', !label); this.act.classList.toggle('alarm', label === 'Jetzt!'); });
    const seeds = s.seed && w.has(`saat-${s.seed}`) ? s.seed : null, some = !!seeds || Object.keys(s.bag).some((k) => k.startsWith('saat-'));
    this.put('seed', home ? 'haus' : some && !w.line && !c0 ? `${seeds}${seeds ? w.has(`saat-${seeds}`) : ''}` : '', () => { if (home) { this.seed.hidden = false; this.seed.replaceChildren(thing('m-sessel', 1.25)); return; } this.seed.hidden = !some || !!w.line || !!c0; this.seed.replaceChildren(seeds ? thing(`saat-${seeds}`, 1.25) : icon('tuete', 1.25), seeds ? el('em', '', w.has(`saat-${seeds}`)) : ''); });
    this.put('line?', w.line ? '1' : '', () => { this.bag.hidden = this.book.hidden = !!w.line; });
    this.put('news', news ? '1' : '', () => this.book.classList.toggle('news', news));
    const c = w.line?.pull;
    this.put('pull', c ? '1' : '', () => { this.line.hidden = !c; if (c) this.fish.replaceChildren(icon(s.album[c.id] ? c.id : 'frage', 1.5)); });
    if (c) { this.net.style.bottom = `${c.net * 100}%`; this.net.style.height = `${c.size * 100}%`; this.net.classList.toggle('in', c.inside); this.fish.style.bottom = `${c.fish * 100}%`; this.won.style.height = `${c.won * 100}%`; }
  }
}
