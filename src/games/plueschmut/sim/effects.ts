import type { Battle } from './battle';
import type { CardInst, Fighter, Foe, Hooks } from './types';

/** Pim's spring: `push` more damage per blow, off at `full` for `burst`; the snow globe moves both up. */
export const SPRING = { push: 3, full: 10, burst: 14, snow: 13, extra: 10 } as const;

export interface EffectDef extends Hooks<Fighter> {
  name: string;
  /** `#` is the current number. */
  text: string;
  good: boolean;
  /** Foe only: after its own move. */
  afterMove?(b: Battle, me: Foe): void;
  /** Foe only: hit by a blow and still standing. */
  struck?(b: Battle, me: Foe, lost: number): void;
}
const n = (f: Fighter, id: string) => f.st[id] ?? 0;
const clear = (b: Battle, f: Fighter, id: string) => b.add(f, id, -n(f, id));

export const EFFECTS: Record<string, EffectDef> = {
  mumm: { name: 'Mumm', text: 'Hiebe machen # Schaden mehr.', good: true },
  flausch: { name: 'Flausch', text: 'Karten geben # Kissen mehr.', good: true },
  naht: { name: 'Offene Naht', text: 'Hiebe treffen 50 % härter. Noch # Runden.', good: false },
  muede: { name: 'Müde', text: 'Hiebe sind 25 % schwächer. Noch # Runden.', good: false },
  knautsch: { name: 'Zerknautscht', text: 'Karten geben 25 % weniger Kissen. Noch # Runden.', good: false },
  kitzel: { name: 'Kitzel', text: 'Verliert zu Rundenbeginn # Watte, dann lässt der Kitzel um 1 nach. Kissen helfen nicht.', good: false },
  schlapp: { name: 'Schlapp', text: 'Zieht nächste Runde # Karten weniger.', good: false },
  nadeln: { name: 'Nadeln', text: 'Wer zuhaut, bekommt # Schaden.', good: true },
  polster: { name: 'Polster', text: 'Am Rundenende gibt es # Kissen.', good: true, turnEnd: (b, me) => b.shield(me, me.st.polster), afterMove: (b, me) => b.shield(me, me.st.polster) },
  impraegniert: { name: 'Imprägniert', text: 'Wehrt die nächsten # schlechten Wirkungen ab.', good: true },
  getarnt: { name: 'Getarnt', text: 'Jeder Schaden wird zu 1. Noch # Runden.', good: true },

  mummweg: { name: 'Luft raus', text: 'Verliert am Rundenende # Mumm.', good: false, turnEnd(b, me) { b.add(me, 'mumm', -me.st.mummweg); clear(b, me, 'mummweg'); } },
  deckenburg: { name: 'Deckenburg', text: 'Deine Kissen bleiben zwischen den Runden liegen.', good: true },
  dickesfell: { name: 'Dickes Fell', text: 'Jede verbrauchte Karte gibt # Kissen.', good: true, used: (b, me) => b.shield(me, me.st.dickesfell) },
  stolz: { name: 'Stolz', text: 'Immer wenn du Kissen bekommst, trifft es einen Gegner mit # Schaden.', good: true, block: (b, me) => { if (b.alive.length) b.bump(b.rng.pick(b.alive), me.st.stolz); } },
  baerenkraft: { name: 'Bärenkräfte', text: 'Zu Rundenbeginn gibt es # Mumm.', good: true, turnStart: (b, me) => b.add(me, 'mumm', me.st.baerenkraft) },
  trotz: { name: 'Trotz', text: 'Wer dich bis zu deiner nächsten Runde haut, bekommt # Schaden.', good: true, turnStart: (b, me) => clear(b, me, 'trotz') },
  behalten: { name: 'Gut behütet', text: 'Du behältst bis zu # Karten auf der Hand.', good: true },

  kleckskunst: { name: 'Kleckskunst', text: 'Kleckse machen # Schaden mehr.', good: true },
  tintenfass: { name: 'Tintenfass', text: 'Zu Rundenbeginn bekommst du # Klecks auf die Hand.', good: true, turnStart: (b, me) => { for (let i = 0; i < me.st.tintenfass; i++) b.make('klecks', 'hand'); } },
  dauerkichern: { name: 'Dauerkichern', text: 'Zu Rundenbeginn bekommen alle Gegner # Kitzel.', good: true, turnStart: (b, me) => b.giveAll('kitzel', me.st.dauerkichern) },
  ansteckend: { name: 'Ansteckend', text: 'Fällt ein Gegner mit Kitzel um, springt sein Kitzel auf alle anderen über.', good: true, foeDown: (b, _me, f) => { if (f.st.kitzel) b.giveAll('kitzel', f.st.kitzel); } },
  fleissig: { name: 'Fleißig', text: 'Jede gespielte Karte gibt # Kissen.', good: true, played: (b, me) => b.shield(me, me.st.fleissig) },
  stichelei: { name: 'Stichelei', text: 'Jede gespielte Karte macht # Schaden an allen Gegnern.', good: true, played: (b, me) => b.bumpAll(me.st.stichelei) },
  doppelkniff: { name: 'Doppelt hält besser', text: 'Die nächsten # Kniffe wirken zweimal.', good: true, turnEnd: (b, me) => clear(b, me, 'doppelkniff') },
  gleichpuste: { name: 'Vorfreude', text: 'Nächste Runde # Puste mehr.', good: true, turnStart(b, me) { b.puste(me.st.gleichpuste); clear(b, me, 'gleichpuste'); } },
  gleichkarten: { name: 'Vorrat', text: 'Nächste Runde # Karten mehr.', good: true, turnStart(b, me) { const k = me.st.gleichkarten; clear(b, me, 'gleichkarten'); b.draw(k); } },
  gleichkissen: { name: 'Aufgeschüttelt', text: 'Nächste Runde # Kissen.', good: true, turnStart(b, me) { b.shield(me, me.st.gleichkissen); clear(b, me, 'gleichkissen'); } },

  schwung: { name: 'Schwung', text: `Jeder Treffer deiner Hiebe macht ${SPRING.push} Schaden mehr. Ein Hieb kostet danach 1 Schwung. Bei ${SPRING.full} springt die Feder: ${SPRING.burst} Schaden an allen Gegnern, aber der Schwung ist weg.`, good: true },
  feinmechanik: { name: 'Feinmechanik', text: 'Mit Schwung machen Hiebe noch # Schaden mehr.', good: true },
  federkraft: { name: 'Stahlfeder', text: 'Springt die Feder, macht sie # Schaden mehr.', good: true },
  luftkissen: { name: 'Luftkissen', text: 'Springt die Feder, bekommst du # Kissen.', good: true, sprung: (b, me) => b.shield(me, me.st.luftkissen) },
  uhrwerk: { name: 'Uhrwerk', text: 'Zu Rundenbeginn gibt es # Schwung.', good: true, turnStart: (b, me) => b.add(me, 'schwung', me.st.uhrwerk) },
  gleichschwung: { name: 'Vorgespannt', text: 'Nächste Runde # Schwung.', good: true, turnStart(b, me) { const k = me.st.gleichschwung; clear(b, me, 'gleichschwung'); b.add(me, 'schwung', k); } },
  ticktack: { name: 'Ticktack', text: 'Jeder Kniff gibt # Schwung.', good: true, played: (b, me, _c, d) => { if (d.type === 'kniff') b.add(me, 'schwung', me.st.ticktack); } },
  perpetuum: { name: 'Perpetuum mobile', text: 'Hiebe kosten keinen Schwung mehr.', good: true },

  zaehlkunst: { name: 'Zählkunst', text: 'Woll-, Bock- und schwarze Schäfchen wirken um # stärker.', good: true },
  sternmuede: { name: 'Sternmüde', text: 'Verliert zu Rundenbeginn # Zählkunst.', good: false, turnStart: (b, me) => b.add(me, 'zaehlkunst', -me.st.sternmuede) },
  schaeferstunde: { name: 'Schäferstunde', text: 'Zu Rundenbeginn wirkt dein erstes Schäfchen #-mal extra.', good: true, turnStart: (b, me) => { for (let i = 0; i < me.st.schaeferstunde; i++) b.s.sheep[0]?.k === 'traum' ? b.puste(1) : b.baa(0); } },
  selbstflick: { name: 'Selbstflick', text: 'Nach dem Kampf heilst du # Watte.', good: true, won: (b, me) => b.heal(me.st.selbstflick) },
  statisch: { name: 'Statisch geladen', text: 'Verlierst du Watte durch einen Gegner, kommen # Bockschäfchen.', good: true, hurt: (b, me, _l, by) => { if (by) for (let i = 0; i < me.st.statisch; i++) b.call('bock'); } },
  nochmal: { name: 'Nochmal!', text: 'Die ersten # Karten jeder Runde wirken zweimal.', good: true },
  blitzherde: { name: 'Blitzherde', text: 'Bockschäfchen treffen alle Gegner.', good: true },
  vorlesen: { name: 'Vorlesen', text: 'Du ziehst jede Runde # Karten mehr.', good: true },
  nachtlicht: { name: 'Nachtlicht', text: 'Zu Rundenbeginn heilst du # Watte.', good: true, turnStart: (b, me) => b.heal(me.st.nachtlicht) },

  wut: { name: 'Mag keine Kniffe', text: 'Bekommt # Mumm, wenn du einen Kniff spielst.', good: true, played: (b, me, _c: CardInst, d) => { if (d.type === 'kniff') b.add(me, 'mumm', me.st.wut); } },
  zorn: { name: 'Jähzorn', text: 'Der erste Hieb jeder Runde gibt ihm # Mumm.', good: true, struck: (b, me) => { if (me.mem.zorn !== b.s.turn) { me.mem.zorn = b.s.turn; b.add(me, 'mumm', me.st.zorn); } } },
  steigert: { name: 'Steigert sich rein', text: 'Bekommt nach jeder Runde # Mumm.', good: true, afterMove: (b, me) => b.add(me, 'mumm', me.st.steigert) },
  igeln: { name: 'Rollt sich ein', text: 'Beim ersten Treffer gibt es # Kissen.', good: true, struck(b, me) { const k = me.st.igeln; clear(b, me, 'igeln'); b.shield(me, k); } },
  schlaf: { name: 'Schläft', text: 'Wacht auf, sobald es Watte verliert.', good: true },
  teilt: { name: 'Teilt sich', text: 'Ab der Hälfte der Watte zerfällt es in zwei Wollmäuse.', good: true },
  kalk: { name: 'Verkalkt', text: 'Jeder Schlag eines Hiebs macht # Schaden weniger, mindestens aber 1. Kostet er trotzdem 10 Watte, schlägt 1 Kalk ab.', good: true, struck: (b, me, lost) => { if (lost >= 10) b.add(me, 'kalk', -1); } },
  druck: { name: 'Druck', text: 'Nach # verlorener Watte muss er Dampf ablassen.', good: true },
  sandzeit: { name: 'Sanduhr', text: 'Nach # weiteren Karten rieselt Sand: Er bekommt 2 Mumm und du einen Sandkasten voll Schlaf.', good: true, played(b, me) { b.add(me, 'sandzeit', -1); if (!me.st.sandzeit) { b.add(me, 'sandzeit', 12); b.add(me, 'mumm', 2); b.make('sand', 'draw'); b.make('sand', 'draw'); b.say(me as Foe, 'Der Sand rieselt …'); } } },
  tickt: { name: 'Tickt', text: 'Klingelt in # Runden.', good: true },
};
