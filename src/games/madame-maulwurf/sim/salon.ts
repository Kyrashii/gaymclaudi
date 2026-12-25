import { Wuerfel, deck, farbe, rot, wert } from './karten.ts';

/**
 * The classics share one shape: piles of cards. A move takes the last `n` cards of one pile to another.
 * Piles: 't' tableau, 'z' goal, 'f' free cell, 's' stock, 'a' waste.
 */
export type Art = 'klondike' | 'klondike3' | 'freecell' | 'spider1' | 'spider2' | 'pyramide';
export interface Karte { k: number; auf: boolean; /** Stays the same all game long, so the table can follow a card. */ id: number }
export interface Haufen { art: 't' | 'z' | 'f' | 's' | 'a'; karten: Karte[] }
export interface Partie { art: Art; haufen: Haufen[]; zuege: number; /** Pyramid: how often the waste may still go back. */ runden: number }
export interface Schritt { von: number; nach: number; n: number }
export const ARTEN: { id: Art; name: string; kurz: string; regel: string }[] = [
  { id: 'klondike', name: 'Klondike', kurz: 'Der Klassiker, eine Karte ziehen', regel: 'Leg Karten absteigend und in wechselnden Farben aneinander. Oben sammelst du jedes Zeichen vom Ass bis zum König. Auf leere Plätze darf nur ein König.' },
  { id: 'klondike3', name: 'Klondike mit drei', kurz: 'Drei Karten auf einmal ziehen', regel: 'Wie Klondike, aber der Stapel gibt immer drei Karten, und nur die oberste ist frei.' },
  { id: 'freecell', name: 'Freecell', kurz: 'Alles liegt offen', regel: 'Vier freie Plätze oben links helfen beim Umräumen. Leg absteigend in wechselnden Farben, oben rechts sammelst du vom Ass bis zum König.' },
  { id: 'spider1', name: 'Spinne, ein Zeichen', kurz: 'Zum Kennenlernen', regel: 'Bau Reihen vom König bis zum Ass. Eine fertige Reihe verschwindet von selbst. Der Stapel legt auf jede Reihe eine Karte.' },
  { id: 'spider2', name: 'Spinne, zwei Zeichen', kurz: 'Etwas kniffliger', regel: 'Karten dürfen auf jede höhere Karte. Aber nur Reihen mit gleichem Zeichen lassen sich zusammen bewegen und werden fertig.' },
  { id: 'pyramide', name: 'Pyramide', kurz: 'Immer dreizehn', regel: 'Tipp zwei freie Karten an, die zusammen 13 ergeben. Bube zählt 11, Dame 12, und der König geht allein. Der Stapel darf zweimal zurück.' },
];
const K = (k: number, auf = true, id = 0): Karte => ({ k, auf, id });
export const kopie = (p: Partie): Partie => ({ ...p, haufen: p.haufen.map((h) => ({ art: h.art, karten: h.karten.slice() })) });
export const letzte = (h: Haufen): Karte | undefined => h.karten[h.karten.length - 1];

export function gibAus(art: Art, seed: number): Partie {
  const w = new Wuerfel(seed), haufen: Haufen[] = [], neu = (a: Haufen['art'], karten: Karte[] = []) => haufen.push({ art: a, karten });
  if (art === 'klondike' || art === 'klondike3') {
    const d = w.misch(deck()); neu('s'); neu('a'); for (let i = 0; i < 4; i++) neu('z');
    for (let i = 0; i < 7; i++) neu('t', d.splice(0, i + 1).map((k, j) => K(k, j === i)));
    haufen[0].karten = d.map((k) => K(k, false));
  } else if (art === 'freecell') {
    const d = w.misch(deck()); for (let i = 0; i < 4; i++) neu('f'); for (let i = 0; i < 4; i++) neu('z');
    for (let i = 0; i < 8; i++) neu('t', d.filter((_, j) => j % 8 === i).map((k) => K(k)));
  } else if (art === 'pyramide') {
    const d = w.misch(deck()); neu('s'); neu('a'); neu('z'); for (let i = 0; i < 28; i++) neu('t', [K(d.pop()!)]);
    haufen[0].karten = d.map((k) => K(k, false));
  } else {
    const n = Number(art.slice(6)), farben = n === 1 ? [3] : [3, 0], d = w.misch(Array.from({ length: 104 }, (_, i) => farben[Math.floor(i / 13) % n] * 13 + (i % 13)));
    neu('s'); for (let i = 0; i < 8; i++) neu('z');
    for (let i = 0; i < 10; i++) { const l = i < 4 ? 6 : 5; neu('t', d.splice(0, l).map((k, j) => K(k, j === l - 1))); }
    haufen[0].karten = d.map((k) => K(k, false));
  }
  let id = 0; for (const h of haufen) for (const c of h.karten) c.id = id++;
  return { art, haufen, zuege: 0, runden: 2 };
}

const spinne = (a: Art) => a.startsWith('spider');
const klondike = (a: Art) => a.startsWith('klondike');
export const mitte = (art: Art) => (klondike(art) ? 6 : art === 'freecell' ? 8 : spinne(art) ? 9 : 3);
/** Pyramid: row and place of tableau pile i (0..27). */
export const reihe = (i: number) => { let r = 0; while (((r + 1) * (r + 2)) / 2 <= i) r++; return { r, c: i - (r * (r + 1)) / 2 }; };
export function pyramideFrei(p: Partie, h: number) { const { r, c } = reihe(h - 3); if (r === 6) return true; const a = 3 + ((r + 1) * (r + 2)) / 2 + c; return !p.haufen[a].karten.length && !p.haufen[a + 1].karten.length; }

/** How many cards from the end of pile h hang together and may be lifted. */
export function griff(p: Partie, h: number): number {
  const q = p.haufen[h], l = q.karten; if (!l.length || q.art === 's') return 0;
  if (p.art === 'pyramide') return q.art === 'z' || (q.art === 't' && !pyramideFrei(p, h)) ? 0 : 1;
  if (q.art !== 't') return spinne(p.art) && q.art === 'z' ? 0 : 1;
  let n = 1;
  while (n < l.length && l[l.length - n - 1].auf) { const o = l[l.length - n - 1].k, u = l[l.length - n].k; if (wert(o) !== wert(u) + 1 || (spinne(p.art) ? farbe(o) !== farbe(u) : rot(o) === rot(u))) break; n++; }
  return n;
}
/** Freecell: how many cards can travel at once. */
export const tragbar = (p: Partie, nach: number) => (p.haufen.filter((h) => h.art === 'f' && !h.karten.length).length + 1) * 2 ** p.haufen.filter((h, i) => h.art === 't' && !h.karten.length && i !== nach).length;

export function darf(p: Partie, { von, nach, n }: Schritt): boolean {
  if (von === nach || n < 1 || n > griff(p, von)) return false;
  const a = p.haufen[von], b = p.haufen[nach], k = a.karten[a.karten.length - n].k, o = letzte(b)?.k;
  if (p.art === 'pyramide') { if (b.art === 'z') return wert(k) === 13; return o !== undefined && griff(p, nach) === 1 && wert(k) + wert(o) === 13; }
  if (b.art === 's' || b.art === 'a') return false;
  if (b.art === 'z') return !spinne(p.art) && n === 1 && (o === undefined ? wert(k) === 1 : farbe(o) === farbe(k) && wert(k) === wert(o) + 1);
  if (b.art === 'f') return n === 1 && o === undefined;
  if (p.art === 'freecell' && n > tragbar(p, nach)) return false;
  if (o === undefined) return !klondike(p.art) || wert(k) === 13;
  return letzte(b)!.auf && wert(o) === wert(k) + 1 && (spinne(p.art) || rot(o) !== rot(k));
}
function raeumAuf(p: Partie) {
  for (const h of p.haufen) if (h.art === 't' && h.karten.length && !letzte(h)!.auf) h.karten[h.karten.length - 1] = K(letzte(h)!.k, true, letzte(h)!.id);
  if (spinne(p.art)) for (let i = 9; i < 19; i++) if (griff(p, i) >= 13) { const h = p.haufen[i], z = p.haufen.find((q) => q.art === 'z' && !q.karten.length)!; z.karten = h.karten.splice(-13).reverse(); raeumAuf(p); }
}
/** Returns the new game, or null if the move is not allowed. */
export function zieheUm(p: Partie, z: Schritt): Partie | null {
  if (!darf(p, z)) return null; const q = kopie(p), a = q.haufen[z.von], b = q.haufen[z.nach]; q.zuege++;
  if (p.art === 'pyramide') { const weg = [...a.karten.splice(-1)]; if (b.art !== 'z') weg.push(...b.karten.splice(-1)); q.haufen[2].karten.push(...weg); return q; }
  b.karten.push(...a.karten.splice(-z.n)); raeumAuf(q); return q;
}
export function stapelGeht(p: Partie): boolean {
  if (spinne(p.art)) return p.haufen[0].karten.length > 0;
  if (p.art === 'freecell') return false;
  return p.haufen[0].karten.length > 0 || (p.haufen[1].karten.length > 0 && (p.art !== 'pyramide' || p.runden > 0));
}
export function stapel(p: Partie): Partie | null {
  if (!stapelGeht(p)) return null; const q = kopie(p), s = q.haufen[0].karten; q.zuege++;
  if (spinne(p.art)) { for (let i = 9; i < 19; i++) if (s.length) { const c = s.pop()!; q.haufen[i].karten.push(K(c.k, true, c.id)); } raeumAuf(q); return q; }
  if (!s.length) { q.haufen[0].karten = q.haufen[1].karten.reverse().map((c) => K(c.k, false, c.id)); q.haufen[1].karten = []; if (p.art === 'pyramide') q.runden--; return q; }
  for (let i = p.art === 'klondike3' ? 3 : 1; i && s.length; i--) { const c = s.pop()!; q.haufen[1].karten.push(K(c.k, true, c.id)); } return q;
}
export const fertig = (p: Partie) => (p.art === 'pyramide' ? p.haufen.every((h) => h.art !== 't' || !h.karten.length) : p.haufen.every((h) => h.art === 'z' || !h.karten.length));
/** A card that can go up without anybody missing it later. */
export function heim(p: Partie, sicher = true): Schritt | null {
  if (!klondike(p.art) && p.art !== 'freecell') return null;
  for (let v = 0; v < p.haufen.length; v++) { const h = p.haufen[v]; if (h.art === 'z' || h.art === 's' || !h.karten.length) continue;
    for (let z = 0; z < p.haufen.length; z++) if (p.haufen[z].art === 'z' && darf(p, { von: v, nach: z, n: 1 })) {
      const k = letzte(h)!.k, gegen = [0, 1, 2, 3].filter((f) => rot(f * 13) !== rot(k)).map((f) => Math.max(0, ...p.haufen.filter((q) => q.art === 'z' && q.karten.length && farbe(q.karten[0].k) === f).map((q) => q.karten.length)));
      if (!sicher || wert(k) <= 2 || Math.min(...gegen) >= wert(k) - 1) return { von: v, nach: z, n: 1 };
    } }
  return null;
}
/** With every card open, the rest is only tidying up. */
export const nurNochAufraeumen = (p: Partie) => (klondike(p.art) || p.art === 'freecell') && p.haufen.every((h) => h.art !== 's' && h.art !== 'a' ? h.karten.every((k) => k.auf) : !h.karten.length) && !fertig(p) && (klondike(p.art) || p.haufen.every((h) => h.art !== 't' || h.karten.every((k, i) => !i || wert(h.karten[i - 1].k) > wert(k.k))));

/** Moves worth thinking about, the best first. */
export function schritte(p: Partie): Schritt[] {
  const r: (Schritt & { w: number })[] = [], leer = p.haufen.findIndex((h) => h.art === 't' && !h.karten.length);
  p.haufen.forEach((a, von) => { const max = griff(p, von); if (!max || (a.art === 'z' && p.art !== 'pyramide')) return;
    p.haufen.forEach((b, nach) => {
      if (b.art === 't' && !b.karten.length && nach !== leer) return; if (b.art === 'f' && nach !== p.haufen.findIndex((h) => h.art === 'f' && !h.karten.length)) return;
      if (b.art === 'z' && !b.karten.length && p.art !== 'pyramide' && nach !== p.haufen.findIndex((h) => h.art === 'z' && !h.karten.length)) return;
      for (let n = max; n >= 1; n--) {
        if (!darf(p, { von, nach, n })) continue;
        const rest = a.karten.length - n, deckt = rest > 0 && !a.karten[rest - 1].auf, k = a.karten[rest].k, o = letzte(b)?.k; let w = 0;
        if (p.art === 'pyramide') { if (b.art !== 'z' && von > nach) continue; w = 5 + (a.art === 't' ? 2 : 0) + (b.art === 't' ? 2 : 0); }
        else if (b.art === 'z') w = 9; else if (b.art === 'f') w = -3;
        else {
          if (!b.karten.length && !rest && a.art === 't') continue;
          const bricht = n < max && a.art === 't'; if (bricht && !spinne(p.art) && !(rest && p.haufen.some((h, z) => h.art === 'z' && darf({ ...p, haufen: p.haufen.map((x, i) => (i === von ? { art: x.art, karten: x.karten.slice(0, rest) } : x)) }, { von, nach: z, n: 1 })))) { if (p.art !== 'freecell') continue; w -= 4; }
          w += deckt ? 7 : rest === 0 && a.art === 't' ? 6 : a.art === 'a' ? 3 : a.art === 'f' ? 5 : 0; if (o === undefined) w -= 3 - (wert(k) === 13 ? 3 : 0);
          if (spinne(p.art)) { w += o !== undefined && farbe(o) === farbe(k) ? 4 : -1; if (bricht) w -= 5; if (rest && a.karten[rest - 1].auf && wert(a.karten[rest - 1].k) === wert(k) + 1 && (o === undefined || farbe(o) !== farbe(k) || bricht)) continue; }
          else if (klondike(p.art) && a.art === 't' && !deckt && rest && !bricht) continue;
        }
        r.push({ von, nach, n, w });
      }
    }); });
  return r.sort((a, b) => b.w - a.w);
}
