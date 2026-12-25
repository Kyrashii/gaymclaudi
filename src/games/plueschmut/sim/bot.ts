import { Battle, canSew } from './battle';
import { CARDS } from './cards';
import { EVENTS } from './events';
import { Run } from './run';
import type { CardInst, Foe, Party } from './types';

/** A decent, not brilliant player for the tests: tries every card one step ahead and keeps the best. */
const clone = (p: Party): Party => JSON.parse(JSON.stringify(p));

function worth(b: Battle) {
  const { s } = b, h = s.hero;
  if (s.phase === 'won') return 10000 + h.hp * 10 + b.party.candy.filter(Boolean).length;
  if (s.phase === 'lost') return -10000;
  let come = 0;
  for (const f of b.alive) if (!(f.st.kitzel >= f.hp)) { const m = b.move(f); come += b.foeHit(f, m) * (m.times ?? 1); }
  const sheep = s.sheep.reduce((n, o) => n + (o.k === 'woll' ? b.count('woll', false) : 0), 0), st = (id: string) => h.st[id] ?? 0;
  const hurt = Math.max(0, come - h.block - sheep - st('polster') - (b.has('traumfeder') && !h.block ? 6 : 0));
  let v = h.hp * 1.6 - Math.min(hurt, h.hp) * 2 - (hurt >= h.hp ? 500 : 0) + Math.min(h.block, come) * 0.02 + (h.st.deckenburg ? h.block * 0.5 : 0);
  for (const f of b.alive) v -= 9 + (f.hp + f.block * 0.25 + (f.st.igeln ?? 0)) * (0.55 + 5 / (f.hp + 12)) - Math.min(f.hp, ((f.st.kitzel ?? 0) * ((f.st.kitzel ?? 0) + 1)) / 2) * 0.42 - Math.min(3, f.st.naht ?? 0) * 2.2 - Math.min(3, f.st.muede ?? 0) * 2 + (f.st.mumm ?? 0) * 2.5;
  v += st('mumm') * 4 - st('mummweg') * 4 + st('flausch') * 4 + st('polster') * 3 + st('zaehlkunst') * 5 + s.puste * 0.4 + s.hand.length * 0.5 + Math.min(st('schwung'), 7) * 2.6;
  for (const [id, w] of Object.entries({ baerenkraft: 14, stolz: 9 / 5, dickesfell: 1.5, kleckskunst: 2, tintenfass: 6, dauerkichern: 5, fleissig: 8, stichelei: 9, ansteckend: 3, schaeferstunde: 6, nochmal: 15, blitzherde: 8, vorlesen: 9, nachtlicht: 5, statisch: 3, deckenburg: 14, gleichpuste: 3, gleichkarten: 2, gleichkissen: 0.6, impraegniert: 3, nadeln: 2, feinmechanik: 6, federkraft: 0.9, luftkissen: 0.9, uhrwerk: 9, gleichschwung: 2, ticktack: 10, perpetuum: 14 })) v += st(id) * w;
  for (const o of s.sheep) v += o.k === 'traum' ? 9 : o.k === 'schwarz' ? 3 + o.n * 0.3 : 5;
  return v + (s.slots - 3) * 2;
}

function answer(b: Battle) {
  while (b.s.picks.length && !b.over) {
    const p = b.s.picks[0], l = b.options(p), bad = (c: CardInst) => (CARDS[c.id].type === 'plunder' ? -5 : CARDS[c.id].rarity + (c.up ? 0.5 : 0));
    l.sort((x, y) => bad(x) - bad(y));
    b.resolve([(p.kind === 'verbrauchen' || p.kind === 'ablegen' ? l[0] : l[l.length - 1]).u]);
  }
}

export function fight(b: Battle, maxTurns = 60) {
  while (!b.over && b.s.turn < maxTurns) {
    for (let guard = 0; guard < 60 && !b.over; guard++) {
      let best = worth(b) + 0.3, pick: [number, number | undefined] | null = null;
      const seen = new Set<string>();
      for (const c of b.s.hand) {
        const key = `${c.id}${c.up}${c.now}${c.plus}`;
        if (seen.has(key) || !b.playable(c)) continue;
        seen.add(key);
        for (const t of CARDS[c.id].aim ? b.alive : [undefined as Foe | undefined]) {
          const q = new Battle(clone(b.party));
          if (!q.play(c.u, t?.key)) continue;
          answer(q);
          const v = worth(q);
          if (v > best) { best = v; pick = [c.u, t?.key]; }
        }
      }
      if (!pick) break;
      b.play(...pick); answer(b);
      b.ev = [];
    }
    if (!b.over) b.endTurn();
    b.ev = [];
  }
}

const RATE = [0, 1, 1.7, 2.6, 0];
/** Plays a whole run. Returns it in its last state. */
export function play(r: Run, stop: (r: Run) => boolean = () => false) {
  for (let guard = 0; guard < 2000 && r.s.screen.k !== 'over' && !stop(r); guard++) {
    const { s } = r, k = s.screen, low = s.hp / s.max;
    if (s.ask) { const l = r.candidates(s.ask).sort((a, b) => rank(a) - rank(b)); r.answer((s.ask.kind === 'raus' || s.ask.kind === 'tauschen' ? l : l.reverse()).slice(0, s.ask.n).map((c) => c.u)); continue; }
    if (k.k === 'battle') { fight(r.battle!); if (!r.battle!.over) { r.battle!.s.phase = 'lost'; } r.endFight(); } else if (k.k === 'map') {
      const like: Record<string, number> = { fight: 2, event: 2.4, elite: low > 0.75 && s.deck.length > 12 ? 4 : -4, shop: s.knoepfe > 150 ? 4 : 1, rest: low < 0.6 ? 5 : 2.2, chest: 5, boss: 1 };
      r.go(r.open().sort((a, b) => like[s.map[b].kind] - like[s.map[a].kind])[0]);
    } else if (k.k === 'reward') {
      for (const id of k.relics) r.gain(id);
      if (k.candy) r.sweet(k.candy);
      const c = k.cards?.sort((a, b) => RATE[CARDS[b.id].rarity] + Number(b.up) * 0.5 - RATE[CARDS[a.id].rarity] - Number(a.up) * 0.5)[0];
      if (c && (s.deck.length < 22 || CARDS[c.id].rarity > 1)) r.take(c);
      r.leave();
    } else if (k.k === 'shop') { r.buy('out') && r.answer([r.candidates({ kind: 'raus', n: 1 }).sort((a, b) => rank(a) - rank(b))[0].u]); k.goods.relics.forEach((_, i) => r.buy('relics', i)); r.leave(); }
    else if (k.k === 'rest') { if (k.done) r.leave(); else if (low < 0.6 && !r.has('schlafmaske')) r.rest('schlafen'); else { r.rest('naehen'); if (!s.ask || !r.candidates(s.ask).length) { s.ask = null; r.leave(); } } }
    else if (k.k === 'chest') { r.gain(k.relic); r.leave(); }
    else if (k.k === 'treasure') r.onward(k.relics[0]);
    else if (k.k === 'doors') r.climb(s.seed % 2);
    else if (k.k === 'event') { if (k.result === null) { const o = EVENTS[k.id].options(r); r.choose(o.findIndex((x) => !x.shut)); } else r.leave(); }
  }
  return r;
}
const rank = (c: CardInst) => { const d = CARDS[c.id]; return (d.type === 'plunder' ? -9 : d.rarity * 2 + (d.type === 'hieb' ? 0 : 0.5)) + (c.up ? 1 : canSew(c) ? 0 : 0.5); };
