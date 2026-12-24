import type { LevelDef } from '../sim/level';
import { WIESE } from './wiese';
import { HONIG } from './honig';
import { EIS } from './eis';
import { KAKAO } from './kakao';
import { SAHNE } from './sahne';

export const LEVELS: LevelDef[] = [...WIESE, ...HONIG, ...EIS, ...KAKAO, ...SAHNE];
export const BY_ID: Record<string, LevelDef> = Object.fromEntries(LEVELS.map((l) => [l.id, l]));
