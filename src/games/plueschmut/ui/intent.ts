import type { Battle } from '../sim/battle';
import { CARDS } from '../sim/cards';
import { EFFECTS } from '../sim/effects';
import { FOES } from '../sim/foes';
import type { Foe } from '../sim/types';

export interface Plan { icons: { mark: string; text: string }[]; name: string; lines: string[]; hit: number }
/** What a foe is about to do, as icons and in words. */
export function planOf(b: Battle, f: Foe): Plan {
  const m = FOES[f.id].moves[f.move], icons: Plan['icons'] = [], lines: string[] = [], add = (mark: string, text = '') => { if (!icons.some((i) => i.mark === mark)) icons.push({ mark, text }); };
  if (!m) return { icons, name: '', lines, hit: 0 };
  let hit = 0;
  if (m.hit !== undefined) { const n = b.foeHit(f, m), x = m.times ?? 1; hit = n * x; add('hieb', x > 1 ? `${n}×${x}` : String(n)); lines.push(x > 1 ? `Haut ${x}-mal mit ${n} Schaden zu.` : `Haut mit ${n} Schaden zu.`); }
  if (b.st(f, 'schlaf')) add('schlaf');
  if (m.block || m.blockAll) { add('kissen'); lines.push(m.blockAll ? `Gibt allen ${m.blockAll} Kissen.` : `Holt sich ${m.block} Kissen.`); }
  const list = (o?: Record<string, number>) => Object.entries(o ?? {}).map(([id, n]) => `${n} ${EFFECTS[id]?.name ?? id}`).join(' und ');
  if (m.self) { add('staerker'); lines.push(`Bekommt ${list(m.self)}.`); }
  if (m.all) { add('staerker'); lines.push(`Alle Gegner bekommen ${list(m.all)}.`); }
  if (m.you) { add('fies'); lines.push(`Du bekommst ${list(m.you)}.`); }
  if (m.add) { add('plunder'); lines.push(`Schiebt dir ${m.add[1]}-mal „${CARDS[m.add[0]].name}“ unter.`); }
  if (m.heal) { add('watte'); lines.push(`Heilt sich um ${m.heal} Watte.`); }
  if (m.hint) lines.push(m.hint);
  if (!icons.length) add(/[Hh]eilt/.test(m.hint ?? '') ? 'watte' : 'frage');
  return { icons, name: m.name, lines, hit };
}
