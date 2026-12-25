import type { Klang } from '../sound';
import { DINGE, type Ding } from '../sim/dinge';
import { TIERE, type Fall, type Ort, type Tier, type Zeit } from '../sim/typen';
import { h } from '../ui/bits';
import type { Ui } from '../ui/ui';

const KLANG: Record<string, Klang> = { dreh: 'dreh2' };
/** Shows how it really was. One command per line, see `szene` in the cases. */
export async function film(ui: Ui, fall: Fall, zu: () => boolean, szene = fall.szene) {
  const nach = szene !== fall.szene;
  const { buehne: b, klang } = ui.w, warte = (s: number) => new Promise((d) => setTimeout(d, s * 1000));
  const band = h('div.dd-film', { 'aria-hidden': 'true' }, 'So war es wirklich'); if (!nach) { ui.root.append(band); } b.zeigePfeile = false; ui.oben.replaceChildren();
  for (const zeile of szene.trim().split('\n')) {
    if (zu()) break; const [was, ...r] = zeile.trim().split(' '), zahl = r.map(Number);
    if (was === 'ort') { ui.zeig('leer'); b.laternen = false; await b.gehe(r[0] as Ort, r[1] as Zeit, !nach); b.schau(-1, true); }
    else if (was === 'stell') { b.stell(r[0] as Tier, zahl[1], zahl[2], r[3] === 'links'); b.schau(zahl[1]); }
    else if (was === 'geh') { ui.zeig('leer'); b.schau(zahl[1]); await Promise.race([b.geh(r[0] as Tier, zahl[1], zahl[2]), warte(5)]); }
    else if (was === 'tu') b.tu(r[0] as Tier, r[1]);
    else if (was === 'weg') b.weg(r[0] as Tier);
    else if (was === 'licht') b.dimme(zahl[0]);
    else if (was === 'ding') { const at: [number, number, number] = [zahl[1], zahl[2], zahl[3]]; b.sachen = [...b.sachen.filter((s) => s.id !== zeile), { ding: r[0] as Ding, at, auf: 0, id: zeile, gross: zahl[4] || 1 }]; b.schau(at[0]); b.funkel([at[0], at[1] + 0.4, at[2]], 8); }
    else if (was === 'klang') klang(KLANG[r[0]] ?? (r[0] as Klang));
    else if (was === 'wart') await warte(zahl[0]);
    else if (was === 'text') await ui.sprich([{ wer: null, laune: 'ruhig', text: r.join(' ') }], true);
    else throw new Error(`unknown stage direction: ${zeile}`);
  }
  if (nach) return; band.remove(); b.zeigePfeile = true; b.dimme(1); b.sachen = [];
}
/** Checks a script without playing it; used by the tests. */
export function pruefeSzene(szene: string, klaenge: string[], da: string[] = []) {
  const fehler: string[] = [];
  for (const z of szene.trim().split('\n')) {
    const [was, a, b, c, d] = z.trim().split(' ');
    if (was === 'ort') da = []; else if (was === 'stell') { if (!TIERE.includes(a as Tier) || Number.isNaN(Number(b) + Number(c))) fehler.push(z); da.push(a); }
    else if (was === 'geh' || was === 'tu' || was === 'weg') { if (!da.includes(a)) fehler.push(`${z} (not there)`); }
    else if (was === 'ding') { if (!DINGE.includes(a as Ding) || Number.isNaN(Number(b) + Number(c) + Number(d))) fehler.push(z); }
    else if (was === 'klang') { if (!klaenge.includes(KLANG[a] ?? a)) fehler.push(z); }
    else if (!['licht', 'wart', 'text'].includes(was)) fehler.push(z);
  }
  return fehler;
}
