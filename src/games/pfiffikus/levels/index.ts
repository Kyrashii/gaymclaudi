import type { LevelDef } from '../sim/level';
import { EIS } from './eis';
import { HONIG } from './honig';
import { KAKAO } from './kakao';
import { WIESE } from './wiese';

export const LEVELS: LevelDef[] = [...WIESE, ...HONIG, ...EIS, ...KAKAO];
