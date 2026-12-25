import { CARDS } from '../sim/cards';
import { CANDY } from '../sim/candy';
import { RELICS } from '../sim/relics';
import type { HeroId } from '../sim/types';

/** Order of the pictures in `art/symbole.png`; the sprite pipeline reads the same list. */
export const MARKS = [
  ...Object.keys(RELICS), ...Object.keys(CANDY),
  'hieb', 'kissen', 'watte', 'puste', 'knopf', 'mumm', 'flausch', 'naht', 'muede', 'knautsch', 'kitzel', 'schlapp', 'nadeln', 'polster', 'schwung', 'kalk', 'impraegniert', 'getarnt', 'schlaf', 'frage', 'staerker', 'fies',
  'karten', 'traum', 'kniff', 'plunder', 'schaf', 'raufbold', 'boss', 'laden', 'kuscheln', 'kiste', 'raus', 'naehen', 'uhr', 'pokal', 'album', 'stern', 'burg', 'tuer', 'bronze', 'silber', 'gold',
];
export const MARK_SIZE = 26;

/** One strip of card pictures per hero, plus one for the cards everybody can get. */
export const ART_SIZE = [64, 48] as const;
export const cardList = (h: HeroId | 'alle') => Object.keys(CARDS).filter((id) => CARDS[id].hero === h || (h === 'alle' && CARDS[id].hero === 'plunder'));
export const EVENT_SIZE = [104, 78] as const;
