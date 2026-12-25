import type { Build, TableId } from '../table';
import { drache } from './drache';
import { himmel } from './himmel';
import { spuk } from './spuk';
import { teich } from './teich';
import { uhr } from './uhr';
import { wald } from './wald';

export const TABLES: Record<TableId, () => Build> = { wald, teich, uhr, spuk, drache, himmel };
