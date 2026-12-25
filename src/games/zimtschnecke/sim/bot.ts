/** Plays a day. Runs the café behind the title screen and checks the balance in the tests. */
import { dish, type DishId } from './data';
import { CUP_LINE, stationDishes, type Day } from './day';

export interface Skill {
  /** Seconds between two actions. */
  pace: number;
  /** Chance to miss the best moment. */
  slip: number;
}
export const SKILLS = { child: { pace: 1.5, slip: 0.5 }, casual: { pace: 0.8, slip: 0.22 }, pro: { pace: 0.4, slip: 0.05 } } satisfies Record<string, Skill>;

export class Bot {
  private rest = 0.5; private stirring = false; private aim = 0;
  constructor(private skill: Skill, private rnd: () => number = Math.random) {}

  step(day: Day, dt: number) {
    const { s } = day;
    if (s.over) return;
    if (s.cup?.held) {
      if (s.cup.fill >= this.aim) { day.release(); this.rest = this.skill.pace; }
      return;
    }
    if (this.stirring) {
      if (s.bowl && s.bowl.turns < s.bowl.need) { day.stir(1.5 * dt); return; }
      this.stirring = false; this.rest = this.skill.pace; day.finishBowl();
    }
    if ((this.rest -= dt) > 0) return;
    if (this.act(day)) this.rest = this.skill.pace * (0.7 + this.rnd() * 0.6);
    else this.rest = 0.1;
  }

  private act(day: Day): boolean {
    const { s } = day, late = () => (this.rnd() < this.skill.slip ? 2.5 : 0.1);
    if (s.fun && s.fun.t > 2 && this.rnd() > this.skill.slip) { const i = s.fun.bits.findIndex((b) => !b.got); if (i >= 0) return day.tapFun(i); }
    if (s.flow >= 1 && s.guests.length > 1) return day.castMagic();
    for (const [i, g] of day.assignment()) { const p = s.tray[i]!; if (p.tops.length === g.tops.length) return day.serve(i); const t = g.tops.find((x) => !p.tops.includes(x)); if (t) return day.top(t); }
    if (s.parcel) for (let i = 0; i < s.tray.length; i++) if (day.packs(i) >= 0 && !day.assignment().has(i)) return day.serve(i);
    if (s.tray.includes(null)) {
      const o = s.oven.findIndex((x) => x && x.t > dish(x.dish).time + late()); if (o >= 0) { day.tapOven(o); return true; }
    }
    const f = s.iron.findIndex((x) => x && x.t > dish(x.dish).time + late() * 0.8 && (!x.side || s.tray.includes(null))); if (f >= 0) { day.tapIron(f); return true; }
    const c = s.coins.findIndex((n) => n > 0); if (c >= 0) return day.collect(c);
    for (const g of day.waiting()) if (day.missing(g.dish) && this.start(day, g.dish)) return true;
    for (const x of s.parcel?.items ?? []) if (!x.q && day.missing(x.dish) && this.start(day, x.dish)) return true;
    if (!s.tray.includes(null) && !day.assignment().size) { day.toss(0); return true; }
    // Nothing to do: put something in the oven ahead of time.
    const ahead = stationDishes(day.setup.menu, 'ofen')[0];
    if (ahead && s.time < s.length - 15 && s.oven.every((x) => !x) && s.tray.filter((p) => !p).length > 1 && !s.tray.some((p) => p?.dish === ahead)) return day.press(ahead);
    return false;
  }

  private start(day: Day, id: DishId): boolean {
    const { s } = day, st = dish(id).station;
    if (st === 'tasse') {
      if (s.cup || !s.tray.includes(null)) { if (s.cup) day.hold(); return false; }
      this.aim = CUP_LINE + (this.rnd() < this.skill.slip ? day.k.band + 0.05 : day.k.band * 0.4);
      return day.press(id);
    }
    if (st === 'schuessel') { if (s.bowl || !s.tray.includes(null)) return false; this.stirring = day.press(id); return this.stirring; }
    if (!(st === 'ofen' ? s.oven : s.iron).includes(null)) return false;
    return day.press(id);
  }
}
