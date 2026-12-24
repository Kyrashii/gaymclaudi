import type { Save } from '@kit/save';
import { RELICS } from './sim/relics';
import type { Run } from './sim/run';
import type { HeroId } from './sim/types';

export interface Tier { at: number; hero?: HeroId; cards?: string[]; relics?: string[]; name: string }
/** What opens up with the stars collected over all runs. */
export const TIERS: Tier[] = [
  { at: 60, hero: 'okka', name: 'Okka, die Krake' },
  { at: 150, relics: ['kirschkern', 'papierstern', 'taschenuhr'], name: 'Drei Fundstücke' },
  { at: 270, hero: 'wolke', name: 'Wolke, das Schaf' },
  { at: 360, hero: 'pim', name: 'Pim, der Aufzieh-Pinguin' },
  { at: 420, cards: ['deckenburg', 'umarmung', 'achtfach', 'tarnung', 'regenbogen', 'mondfall'], name: 'Sechs seltene Karten' },
  { at: 620, relics: ['eiswuerfel', 'seifenblasen', 'teeservice', 'zinnsoldat'], name: 'Vier Fundstücke' },
  { at: 860, cards: ['stolz', 'stichelei', 'nochmal', 'vorlesen', 'frischgestopft'], name: 'Fünf seltene Karten' },
  { at: 1150, relics: ['kuckucksuhr', 'schutzengel', 'superkleber', 'altkleidersack'], name: 'Vier Fundstücke' },
  { at: 1500, cards: ['baerenkraefte', 'kleckssturm', 'sternezaehlen', 'nachtlicht'], name: 'Vier seltene Karten' },
];
export const MAX_LEVEL = 10;
export const LEVELS = [
  'Die gemütliche Variante.', 'Raufbolde und Bosse geben 30 % weniger Knöpfe.', 'Alle Gegner hauen 10 % kräftiger.', 'Alle Gegner haben 8 % mehr Watte.', 'Bosse haben 10 % mehr Watte.', 'Nach einem Boss heilst du weniger.',
  'Du beginnst mit Heimweh im Deck.', 'Beim Krämer ist alles 15 % teurer.', 'Alle Gegner hauen noch 10 % kräftiger.', 'Alle Gegner haben noch 8 % mehr Watte.', 'Du beginnst auch mit einem Loch im Bauch.',
];

export const FRESH = {
  hero: 'bruno' as HeroId, stars: 0,
  /** Highest Albtraum level that is open, and the one last picked, per hero. */
  open: { bruno: 0, okka: 0, wolke: 0, pim: 0 } as Record<HeroId, number>, level: { bruno: 0, okka: 0, wolke: 0, pim: 0 } as Record<HeroId, number>,
  runs: 0, wins: { bruno: 0, okka: 0, wolke: 0, pim: 0 } as Record<HeroId, number>, bestFloor: 0, hits: 0, quickest: 0,
  cards: [] as string[], relics: [] as string[], foes: [] as string[],
  daily: { day: '', score: 0 }, wonders: {} as Record<string, number>, told: [] as string[], fast: false,
};

/** Everything that outlives a single run. */
export class Progress {
  constructor(private save: Save<typeof FRESH>) {}
  get data() { return this.save.data; }
  write() { this.save.write(); }
  hasHero(id: HeroId) { const t = TIERS.find((x) => x.hero === id); return !t || this.data.stars >= t.at; }
  get next() { return TIERS.find((t) => this.data.stars < t.at); }
  locked() { return TIERS.filter((t) => this.data.stars < t.at).flatMap((t) => [...(t.cards ?? []), ...(t.relics ?? [])]); }
  private note(list: 'cards' | 'relics' | 'foes', ids: string[]) { let n = 0; for (const id of ids) if (!this.data[list].includes(id)) { this.data[list].push(id); n++; } return n; }
  /** Remembers what was met, for the album. */
  see(r: Run) {
    const k = r.s.screen;
    let n = this.note('cards', r.s.deck.map((c) => c.id)) + this.note('relics', r.s.relics.map((x) => x.id).filter((id) => RELICS[id]));
    if (k.k === 'reward') n += this.note('cards', (k.cards ?? []).map((c) => c.id));
    if (k.k === 'shop') n += this.note('cards', k.goods.cards.map((c) => c.c.id));
    if (r.battle) n += this.note('foes', r.battle.s.foes.map((f) => f.id));
    if (n) this.write();
  }
  finish(r: Run) {
    const d = this.data, before = d.stars, won = r.s.screen.k === 'over' && r.s.screen.won, stars = r.score, { hero, level } = r.s;
    d.stars += stars; d.runs++; d.bestFloor = Math.max(d.bestFloor, r.s.act * 13 + r.s.path.length); d.hits = Math.max(d.hits, r.s.tally.best);
    let harder = false;
    if (won) { d.wins[hero]++; if (!r.s.daily && !r.s.wonder && level === d.open[hero] && level < MAX_LEVEL) { d.open[hero]++; d.level[hero] = d.open[hero]; harder = true; } if (!d.quickest || r.s.tally.seconds < d.quickest) d.quickest = Math.round(r.s.tally.seconds); }
    // Bronze for the first floor, silver for the second, gold for the bed.
    const medal = r.s.wonder ? (won ? 3 : r.s.act) : 0, better = !!r.s.wonder && medal > (d.wonders[r.s.wonder] ?? 0);
    if (better) d.wonders[r.s.wonder!] = medal;
    if (r.s.daily) { if (d.daily.day !== r.s.daily) d.daily = { day: r.s.daily, score: 0 }; d.daily.score = Math.max(d.daily.score, stars); }
    const opened = TIERS.filter((t) => before < t.at && d.stars >= t.at);
    this.write();
    return { stars, before, opened, harder, medal, better };
  }
}
export const today = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
export const seedOf = (text: string) => { let h = 2166136261; for (const c of text) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return h >>> 0; };
