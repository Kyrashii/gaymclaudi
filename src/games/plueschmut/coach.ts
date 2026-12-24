import type { Progress } from './progress';
import type { Battle } from './sim/battle';

const start = (b: Battle) => b.s.turn === 1 && !b.s.played, stuck = (b: Battle) => !b.s.hand.some((c) => b.playable(c));
/** Hints for the first fights, each at the moment it matters. The first one that fits is shown. */
const TIPS: { id: string; when(b: Battle): boolean; text: string }[] = [
  { id: 'karte', when: start, text: 'Tippe eine Karte an. Hier steht dann, was sie macht.' },
  { id: 'schwung', when: (b) => start(b) && b.party.hero === 'pim', text: 'Die Punkte unter Pim sind sein Schwung. Damit haut er härter zu, und bei 10 springt die Feder auf alle Gegner.' },
  { id: 'schaf', when: (b) => start(b) && b.party.hero === 'wolke', text: 'Dein Schäfchen hilft am Ende jeder Runde. Ist die Weide voll, springt das vorderste mit voller Kraft.' },
  { id: 'kitzel', when: (b) => start(b) && b.party.hero === 'okka', text: 'Kitzel kostet Gegner jede Runde Watte. Kissen helfen ihnen dagegen nicht.' },
  { id: 'ende', when: stuck, text: 'Mehr geht nicht. Beende die Runde, dann sind die Gegner dran.' },
  { id: 'gegner', when: (b) => b.s.turn === 1 && b.s.played > 0, text: 'Über jedem Gegner steht, was er gleich tut. Die Zahl ist der Schaden, der dir droht.' },
  { id: 'kissen', when: (b) => b.s.turn > 1 && !b.s.played, text: 'Kissen fangen Schaden ab, liegen aber nur eine Runde. Leg so viele aus, wie dir gerade drohen.' },
];

export class Coach {
  private now: string | null = null;
  constructor(private progress: Progress) {}
  tip(b: Battle) {
    const { told } = this.progress.data, old = TIPS.find((t) => t.id === this.now);
    if (old && !old.when(b)) { told.push(old.id); this.progress.write(); }
    const t = TIPS.find((x) => !told.includes(x.id) && x.when(b));
    this.now = t?.id ?? null;
    return t?.text ?? '';
  }
}
