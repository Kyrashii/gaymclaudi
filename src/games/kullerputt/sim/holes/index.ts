import { build, type Course, type HoleDef, type WorldId } from '../course';
import { frost } from './frost';
import { lagune } from './lagune';
import { rummel } from './rummel';
import { schloss } from './schloss';
import { spiel } from './spiel';
import { spuk } from './spuk';
import { sterne } from './sterne';
import { wiese } from './wiese';
import { zucker } from './zucker';

export const HOLES: Record<WorldId, HoleDef[]> = { wiese, zucker, lagune, spuk, frost, sterne, spiel, schloss, rummel };
export const WORLDS = Object.keys(HOLES) as WorldId[];
/** 'wiese/0' */
export type HoleId = `${WorldId}/${number}`;
export const ALL: HoleId[] = WORLDS.flatMap((w) => HOLES[w].map((_, i): HoleId => `${w}/${i}`));
export const parse = (id: HoleId) => { const [w, i] = id.split('/'); return { world: w as WorldId, index: Number(i), def: HOLES[w as WorldId][Number(i)] }; };
export const courseOf = (id: HoleId): Course => { const { world, def } = parse(id); return build(def, world === 'lagune'); };
