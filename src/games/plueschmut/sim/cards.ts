import type { Battle } from './battle';
import type { CardDef, HeroId } from './types';

const junk = (b: Battle) => b.s.hand.filter((c) => CARDS[c.id].type !== 'hieb');
/** Copies of a growing card share their growth. */
const everywhere = (b: Battle) => [b.s.draw, b.s.hand, b.s.discard, b.s.gone].flat();
const kinds = (b: Battle) => new Set(b.s.sheep.map((o) => o.k)).size;

const bruno: Record<string, CardDef> = {
  kissenhieb: { name: 'Kissenhieb', hero: 'bruno', type: 'hieb', rarity: 0, cost: 1, aim: true, v: { d: [6, 9] }, text: '{d} Schaden.', play: (b, v, t) => { b.hit(t, v.d); } },
  kuschelwall: { name: 'Kuschelwall', hero: 'bruno', type: 'kniff', rarity: 0, cost: 1, v: { k: [5, 8] }, text: '{k} Kissen.', play: (b, v) => b.kissen(v.k) },
  baerentatze: { name: 'Bärentatze', hero: 'bruno', type: 'hieb', rarity: 0, cost: 2, aim: true, v: { d: [8, 10], n: [2, 3] }, text: '{d} Schaden. {n} Offene Naht.', play: (b, v, t) => { b.hit(t, v.d); b.give(t, 'naht', v.n); } },
  purzelbaum: { name: 'Purzelbaum', hero: 'bruno', type: 'hieb', rarity: 1, cost: 1, aim: true, v: { k: [5, 7], d: [5, 7] }, text: '{k} Kissen. {d} Schaden.', play: (b, v, t) => { b.kissen(v.k); b.hit(t, v.d); } },
  rundumschlag: { name: 'Rundumschlag', hero: 'bruno', type: 'hieb', rarity: 1, cost: 1, v: { d: [8, 11] }, text: '{d} Schaden an allen Gegnern.', play: (b, v) => { b.hitAll(v.d); } },
  doppelpatsch: { name: 'Doppelpatsch', hero: 'bruno', type: 'hieb', rarity: 1, cost: 1, aim: true, v: { d: [5, 7] }, text: '{d} Schaden, zweimal.', play: (b, v, t) => { b.hit(t, v.d, 2); } },
  stups: { name: 'Stups', hero: 'bruno', type: 'hieb', rarity: 1, cost: 0, aim: true, v: { d: [6, 8] }, text: '{d} Schaden. Lege eine Kopie auf die Ablage.', play: (b, v, t, c) => { b.hit(t, v.d); b.make('stups', 'discard', c.up); } },
  bauchklatscher: { name: 'Bauchklatscher', hero: 'bruno', type: 'hieb', rarity: 1, cost: [1, 0], aim: true, v: { d: 0 }, text: 'So viel Schaden, wie du Kissen hast ({d}).', live: (b) => ({ d: b.hero.block }), play: (b, v, t) => { b.hit(t, v.d); } },
  honigtatze: { name: 'Honigtatze', hero: 'bruno', type: 'hieb', rarity: 1, cost: 1, aim: true, v: { d: [9, 12] }, text: '{d} Schaden. Ziehe 1 Karte.', play: (b, v, t) => { b.hit(t, v.d); b.draw(1); } },
  dickedecke: { name: 'Dicke Decke', hero: 'bruno', type: 'kniff', rarity: 1, cost: 1, v: { k: [8, 11] }, text: '{k} Kissen. Ziehe 1 Karte.', play: (b, v) => { b.kissen(v.k); b.draw(1); } },
  brummen: { name: 'Brummen', hero: 'bruno', type: 'kniff', rarity: 1, cost: 0, v: { n: [2, 4] }, text: '{n} Mumm, nur für diese Runde.', play: (b, v) => { b.give(b.hero, 'mumm', v.n); b.give(b.hero, 'mummweg', v.n); } },
  nickerchen: { name: 'Nickerchen', hero: 'bruno', type: 'kniff', rarity: 1, cost: 1, v: { k: [7, 10], n: 2 }, text: '{k} Kissen. Nächste Runde {n} Karten mehr.', play: (b, v) => { b.kissen(v.k); b.give(b.hero, 'gleichkarten', v.n); } },
  aufraeumen: { name: 'Aufräumen', hero: 'bruno', type: 'kniff', rarity: 1, cost: 1, v: { k: [7, 10] }, text: '{k} Kissen. Verbrauche 1 Karte aus der Hand.', play: (b, v) => { b.kissen(v.k); b.ask({ kind: 'verbrauchen', from: 'hand', n: 1 }); } },
  schwererarm: { name: 'Schwerer Arm', hero: 'bruno', type: 'hieb', rarity: 1, cost: 2, aim: true, v: { d: [12, 15], n: [2, 3] }, text: '{d} Schaden. {n} Müde.', play: (b, v, t) => { b.hit(t, v.d); b.give(t, 'muede', v.n); } },
  poltern: { name: 'Poltern', hero: 'bruno', type: 'hieb', rarity: 1, cost: 1, aim: true, v: { d: [7, 10], n: [1, 2] }, text: '{d} Schaden. {n} Offene Naht.', play: (b, v, t) => { b.hit(t, v.d); b.give(t, 'naht', v.n); } },

  kissenschlacht: { name: 'Kissenschlacht', hero: 'bruno', type: 'hieb', rarity: 2, cost: -1, v: { d: [6, 9] }, text: '{d} Schaden an allen Gegnern, X-mal.', play: (b, v) => { b.hitAll(v.d, v.x); } },
  donnerbrumm: { name: 'Donnerbrumm', hero: 'bruno', type: 'kniff', rarity: 2, cost: 2, once: true, v: { n: [3, 5] }, text: '{n} Müde und {n} Offene Naht für alle Gegner.', play: (b, v) => { b.giveAll('muede', v.n); b.giveAll('naht', v.n); } },
  mummtee: { name: 'Mumm-Tee', hero: 'bruno', type: 'traum', rarity: 2, cost: 1, v: { n: [2, 3] }, text: '{n} Mumm.', play: (b, v) => b.give(b.hero, 'mumm', v.n) },
  flickenfell: { name: 'Flickenfell', hero: 'bruno', type: 'traum', rarity: 2, cost: 1, v: { n: [3, 5] }, text: '{n} Polster.', play: (b, v) => b.give(b.hero, 'polster', v.n) },
  trotzkopf: { name: 'Trotzkopf', hero: 'bruno', type: 'kniff', rarity: 2, cost: 2, v: { k: [12, 16], n: [4, 6] }, text: '{k} Kissen. Wer dich bis zur nächsten Runde haut, bekommt {n} Schaden.', play: (b, v) => { b.kissen(v.k); b.give(b.hero, 'trotz', v.n); } },
  zweiteratem: { name: 'Zweiter Atem', hero: 'bruno', type: 'kniff', rarity: 2, cost: 1, v: { k: [5, 7] }, text: 'Verbrauche alle Karten auf der Hand, die keine Hiebe sind. Je {k} Kissen.', play: (b, v) => { for (const c of junk(b)) { b.useFromHand(c); b.kissen(v.k); } } },
  festhalten: { name: 'Festhalten', hero: 'bruno', type: 'kniff', rarity: 2, cost: [2, 1], text: 'Verdopple deine Kissen.', play: (b) => b.shield(b.hero, b.hero.block) },
  rangelei: { name: 'Rangelei', hero: 'bruno', type: 'hieb', rarity: 2, cost: 2, aim: true, v: { d: [8, 8], n: [1, 2] }, text: '{d} Schaden. Zählt {n} dazu für jeden Hieb in deinem Deck.', live: (b, v) => ({ d: v.d + v.n * b.party.deck.filter((c) => CARDS[c.id].type === 'hieb').length }), play: (b, v, t) => { b.hit(t, v.d); } },
  ehrenrunde: { name: 'Ehrenrunde', hero: 'bruno', type: 'hieb', rarity: 2, cost: 1, aim: true, v: { d: [6, 9] }, text: '{d} Schaden. Bei Offener Naht: 1 Puste und 1 Karte.', play: (b, v, t) => { const open = b.st(t, 'naht'); b.hit(t, v.d); if (open) { b.puste(1); b.draw(1); } } },
  dickesfell: { name: 'Dickes Fell', hero: 'bruno', type: 'traum', rarity: 2, cost: 1, v: { n: [3, 4] }, text: 'Jede verbrauchte Karte gibt {n} Kissen.', play: (b, v) => b.give(b.hero, 'dickesfell', v.n) },
  wuchtbrumme: { name: 'Wuchtbrumme', hero: 'bruno', type: 'hieb', rarity: 2, cost: 2, aim: true, v: { d: [14, 14], n: [3, 5] }, text: '{d} Schaden. Dein Mumm zählt {n}-fach.', live: (b, v) => ({ d: v.d + b.st(b.hero, 'mumm') * (v.n - 1) }), play: (b, v, t) => { b.hit(t, v.d); } },
  mutprobe: { name: 'Mutprobe', hero: 'bruno', type: 'kniff', rarity: 2, cost: 0, v: { n: [2, 3] }, text: 'Verliere 3 Watte. {n} Puste.', play: (b, v) => { b.pay(3); b.puste(v.n); } },
  barenhunger: { name: 'Bärenhunger', hero: 'bruno', type: 'hieb', rarity: 2, cost: 1, aim: true, once: true, v: { d: [10, 13], n: [3, 5] }, text: '{d} Schaden. Fällt der Gegner davon um, passt für immer {n} Watte mehr in dich.', play: (b, v, t) => { b.hit(t, v.d); if (t.gone) b.grow(v.n); } },

  deckenburg: { name: 'Deckenburg', hero: 'bruno', type: 'traum', rarity: 3, cost: [3, 2], text: 'Deine Kissen bleiben zwischen den Runden liegen.', play: (b) => { if (!b.st(b.hero, 'deckenburg')) b.give(b.hero, 'deckenburg', 1); } },
  stolz: { name: 'Stolzer Bär', hero: 'bruno', type: 'traum', rarity: 3, cost: 2, v: { n: [5, 7] }, text: 'Immer wenn du Kissen bekommst: {n} Schaden an einem zufälligen Gegner.', play: (b, v) => b.give(b.hero, 'stolz', v.n) },
  baerenkraefte: { name: 'Bärenkräfte', hero: 'bruno', type: 'traum', rarity: 3, cost: 3, v: { n: [2, 3] }, text: 'Zu Beginn jeder Runde {n} Mumm.', play: (b, v) => b.give(b.hero, 'baerenkraft', v.n) },
  plumps: { name: 'Plumps', hero: 'bruno', type: 'hieb', rarity: 3, cost: 3, aim: true, v: { d: [32, 42] }, text: '{d} Schaden.', play: (b, v, t) => { b.hit(t, v.d); } },
  umarmung: { name: 'Große Umarmung', hero: 'bruno', type: 'hieb', rarity: 3, cost: 2, once: true, v: { d: [5, 7] }, text: '{d} Schaden an allen Gegnern. Du heilst so viel Watte, wie sie verlieren.', play: (b, v) => b.heal(b.hitAll(v.d)) },
  allesgeben: { name: 'Alles geben', hero: 'bruno', type: 'kniff', rarity: 3, cost: 0, once: true, v: { n: [3, 5] }, text: 'Verliere 5 Watte. 2 Puste. Ziehe {n} Karten.', play: (b, v) => { b.pay(5); b.puste(2); b.draw(v.n); } },
  unerschuetterlich: { name: 'Unerschütterlich', hero: 'bruno', type: 'kniff', rarity: 3, cost: 2, once: true, v: { k: [28, 38] }, text: '{k} Kissen.', play: (b, v) => b.kissen(v.k) },
};

const okka: Record<string, CardDef> = {
  tentakelpatsch: { name: 'Tentakelpatsch', hero: 'okka', type: 'hieb', rarity: 0, cost: 1, aim: true, v: { d: [6, 9] }, text: '{d} Schaden.', play: (b, v, t) => { b.hit(t, v.d); } },
  einrollen: { name: 'Einrollen', hero: 'okka', type: 'kniff', rarity: 0, cost: 1, v: { k: [5, 8] }, text: '{k} Kissen.', play: (b, v) => b.kissen(v.k) },
  kitzelarm: { name: 'Kitzelarm', hero: 'okka', type: 'hieb', rarity: 0, cost: 0, aim: true, v: { d: [3, 4], n: [2, 3] }, text: '{d} Schaden. {n} Kitzel.', play: (b, v, t) => { b.hit(t, v.d); b.give(t, 'kitzel', v.n); } },
  tintenwolke: { name: 'Tintenwolke', hero: 'okka', type: 'kniff', rarity: 0, cost: 1, v: { k: [8, 11] }, text: '{k} Kissen. Lege 1 Karte ab.', play: (b, v) => { b.kissen(v.k); b.ask({ kind: 'ablegen', from: 'hand', n: 1 }); } },
  killekille: { name: 'Killekille', hero: 'okka', type: 'kniff', rarity: 1, cost: 1, aim: true, v: { n: [5, 7] }, text: '{n} Kitzel.', play: (b, v, t) => b.give(t, 'kitzel', v.n) },
  federstrich: { name: 'Federstrich', hero: 'okka', type: 'hieb', rarity: 1, cost: 1, aim: true, v: { d: [6, 8], n: [3, 4] }, text: '{d} Schaden. {n} Kitzel.', play: (b, v, t) => { b.hit(t, v.d); b.give(t, 'kitzel', v.n); } },
  kleckern: { name: 'Kleckern', hero: 'okka', type: 'kniff', rarity: 1, cost: 1, v: { n: [3, 4] }, text: '{n} Kleckse auf die Hand.', play: (b, v) => { for (let i = 0; i < v.n; i++) b.make('klecks', 'hand'); } },
  schuerze: { name: 'Malschürze', hero: 'okka', type: 'kniff', rarity: 1, cost: 1, v: { k: [6, 7], n: [1, 2] }, text: '{k} Kissen. {n} Klecks auf die Hand.', text2: '{k} Kissen. {n} Kleckse auf die Hand.', play: (b, v) => { b.kissen(v.k); for (let i = 0; i < v.n; i++) b.make('klecks', 'hand'); } },
  schnellgriff: { name: 'Schnellgriff', hero: 'okka', type: 'hieb', rarity: 1, cost: 1, aim: true, v: { d: [8, 11] }, text: '{d} Schaden. Ziehe 1 Karte, dann lege 1 ab.', play: (b, v, t) => { b.hit(t, v.d); b.draw(1); b.ask({ kind: 'ablegen', from: 'hand', n: 1 }); } },
  saugnapf: { name: 'Saugnapf', hero: 'okka', type: 'kniff', rarity: 1, cost: 1, v: { k: [6, 9] }, text: '{k} Kissen. Ziehe 1 Karte.', play: (b, v) => { b.kissen(v.k); b.draw(1); } },
  wedeln: { name: 'Wildes Wedeln', hero: 'okka', type: 'hieb', rarity: 1, cost: 1, v: { d: [3, 4], n: 3 }, text: '{n}-mal {d} Schaden an zufälligen Gegnern.', play: (b, v) => b.hitRandom(v.d, v.n) },
  umschauen: { name: 'Umschauen', hero: 'okka', type: 'kniff', rarity: 1, cost: 0, v: { n: [1, 2] }, text: 'Ziehe {n} Karte, dann lege 1 ab.', text2: 'Ziehe {n} Karten, dann lege 1 ab.', play: (b, v) => { b.draw(v.n); b.ask({ kind: 'ablegen', from: 'hand', n: 1 }); } },
  wegflutschen: { name: 'Wegflutschen', hero: 'okka', type: 'kniff', rarity: 1, cost: 0, v: { k: [4, 7] }, text: '{k} Kissen.', play: (b, v) => b.kissen(v.k) },
  muschelhaus: { name: 'Muschelhaus', hero: 'okka', type: 'kniff', rarity: 1, cost: 1, v: { k: [5, 7] }, text: '{k} Kissen, und nächste Runde noch einmal.', play: (b, v) => { b.kissen(v.k); b.give(b.hero, 'gleichkissen', b.soft(v.k)); } },
  welle: { name: 'Kitzelwelle', hero: 'okka', type: 'hieb', rarity: 1, cost: 1, v: { d: [4, 6], n: [2, 3] }, text: '{d} Schaden und {n} Kitzel an allen Gegnern.', play: (b, v) => { b.hitAll(v.d); b.giveAll('kitzel', v.n); } },
  umklammern: { name: 'Umklammern', hero: 'okka', type: 'hieb', rarity: 1, cost: 2, aim: true, v: { d: [13, 17], n: [1, 2] }, text: '{d} Schaden. {n} Müde. {n} Offene Naht.', play: (b, v, t) => { b.hit(t, v.d); b.give(t, 'muede', v.n); b.give(t, 'naht', v.n); } },

  kicheranfall: { name: 'Kicheranfall', hero: 'okka', type: 'kniff', rarity: 2, cost: 2, v: { n: [4, 4], m: [3, 4] }, text: '{m}-mal {n} Kitzel an zufälligen Gegnern.', play: (b, v) => { for (let i = 0; i < v.m && b.alive.length; i++) b.give(b.rng.pick(b.alive), 'kitzel', v.n); } },
  kitzelwolke: { name: 'Kitzelwolke', hero: 'okka', type: 'kniff', rarity: 2, cost: 2, once: true, v: { n: [4, 7], m: 2 }, text: '{n} Kitzel und {m} Müde für alle Gegner.', play: (b, v) => { b.giveAll('kitzel', v.n); b.giveAll('muede', v.m); } },
  kleckskunst: { name: 'Kleckskunst', hero: 'okka', type: 'traum', rarity: 2, cost: 1, v: { n: [3, 5] }, text: 'Kleckse machen {n} Schaden mehr.', play: (b, v) => b.give(b.hero, 'kleckskunst', v.n) },
  tintenfass: { name: 'Tintenfass', hero: 'okka', type: 'traum', rarity: 2, cost: 1, first: [false, true], v: { n: 1 }, text: 'Zu Beginn jeder Runde {n} Klecks auf die Hand.', play: (b, v) => b.give(b.hero, 'tintenfass', v.n) },
  dauerkichern: { name: 'Dauerkichern', hero: 'okka', type: 'traum', rarity: 2, cost: 1, v: { n: [2, 3] }, text: 'Zu Beginn jeder Runde bekommen alle Gegner {n} Kitzel.', play: (b, v) => b.give(b.hero, 'dauerkichern', v.n) },
  trommelwirbel: { name: 'Trommelwirbel', hero: 'okka', type: 'hieb', rarity: 2, cost: 2, aim: true, v: { d: [3, 4], n: 5 }, text: '{n}-mal {d} Schaden.', play: (b, v, t) => { b.hit(t, v.d, v.n); } },
  vorfreude: { name: 'Vorfreude', hero: 'okka', type: 'kniff', rarity: 2, cost: 1, once: [true, false], text: 'Nächste Runde 2 Karten und 2 Puste mehr.', play: (b) => { b.give(b.hero, 'gleichkarten', 2); b.give(b.hero, 'gleichpuste', 2); } },
  endspurt: { name: 'Endspurt', hero: 'okka', type: 'hieb', rarity: 2, cost: 1, aim: true, v: { d: [6, 8], n: 0 }, text: '{d} Schaden für jeden Hieb, den du diese Runde gespielt hast ({n}).', live: (b) => ({ n: b.s.hiebe }), play: (b, v, t) => { b.hit(t, v.d, v.n); } },
  glitschig: { name: 'Glitschig', hero: 'okka', type: 'traum', rarity: 2, cost: 1, v: { n: [2, 3] }, text: '{n} Flausch.', play: (b, v) => b.give(b.hero, 'flausch', v.n) },
  ansteckend: { name: 'Ansteckend', hero: 'okka', type: 'traum', rarity: 2, cost: [1, 0], text: 'Fällt ein Gegner mit Kitzel um, springt der Kitzel auf alle anderen über.', play: (b) => b.give(b.hero, 'ansteckend', 1) },
  auslachen: { name: 'Auslachen', hero: 'okka', type: 'kniff', rarity: 2, cost: 0, aim: true, v: { n: [1, 2], m: 3 }, text: '{n} Müde. Kichert der Gegner schon, dazu {m} Kitzel.', play: (b, v, t) => { const k = b.st(t, 'kitzel'); b.give(t, 'muede', v.n); if (k) b.give(t, 'kitzel', v.m); } },
  farbbeutel: { name: 'Farbbeutel', hero: 'okka', type: 'hieb', rarity: 2, cost: 1, v: { d: [7, 10], n: 2 }, text: '{d} Schaden an allen Gegnern. {n} Kleckse auf die Hand.', play: (b, v) => { b.hitAll(v.d); for (let i = 0; i < v.n; i++) b.make('klecks', 'hand'); } },

  lachkrampf: { name: 'Lachkrampf', hero: 'okka', type: 'kniff', rarity: 3, cost: 1, once: true, aim: true, v: { n: [2, 3] }, text: 'Verdopple den Kitzel eines Gegners.', text2: 'Verdreifache den Kitzel eines Gegners.', play: (b, v, t) => { const k = b.st(t, 'kitzel'); if (k) b.add(t, 'kitzel', k * (v.n - 1)); } },
  fleissig: { name: 'Fleißige Arme', hero: 'okka', type: 'traum', rarity: 3, cost: [1, 0], v: { n: 1 }, text: 'Jede gespielte Karte gibt {n} Kissen.', play: (b, v) => b.give(b.hero, 'fleissig', v.n) },
  kleckssturm: { name: 'Kleckssturm', hero: 'okka', type: 'kniff', rarity: 3, cost: 1, text: 'Lege deine Hand ab. Für jede Karte ein Klecks.', text2: 'Lege deine Hand ab. Für jede Karte ein genähter Klecks.', play: (b, _v, _t, c) => { const n = b.s.hand.length; for (const x of [...b.s.hand]) b.drop(x); for (let i = 0; i < n; i++) b.make('klecks', 'hand', c.up); } },
  geistesblitz: { name: 'Geistesblitz', hero: 'okka', type: 'kniff', rarity: 3, cost: 0, once: true, v: { n: [1, 2] }, text: '{n} Puste. Ziehe 2 Karten.', play: (b, v) => { b.puste(v.n); b.draw(2); } },
  stichelei: { name: 'Stichelei', hero: 'okka', type: 'traum', rarity: 3, cost: [2, 1], v: { n: 1 }, text: 'Jede gespielte Karte macht {n} Schaden an allen Gegnern.', play: (b, v) => b.give(b.hero, 'stichelei', v.n) },
  tarnung: { name: 'Farbe wechseln', hero: 'okka', type: 'kniff', rarity: 3, cost: [2, 1], once: true, text: 'Bis zu deiner nächsten Runde wird jeder Schaden an dir zu 1.', play: (b) => b.give(b.hero, 'getarnt', 1) },
  achtfach: { name: 'Achtfach', hero: 'okka', type: 'hieb', rarity: 3, cost: 3, aim: true, v: { d: [4, 5], n: 8 }, text: '{n}-mal {d} Schaden.', play: (b, v, t) => { b.hit(t, v.d, v.n); } },
  doppeltgekitzelt: { name: 'Doppelt hält besser', hero: 'okka', type: 'kniff', rarity: 3, cost: [1, 0], once: true, text: 'Dein nächster Kniff in dieser Runde wirkt zweimal.', play: (b) => b.give(b.hero, 'doppelkniff', 1) },
};

const wolke: Record<string, CardDef> = {
  wollknuff: { name: 'Wollknuff', hero: 'wolke', type: 'hieb', rarity: 0, cost: 1, aim: true, v: { d: [6, 9] }, text: '{d} Schaden.', play: (b, v, t) => { b.hit(t, v.d); } },
  wolldecke: { name: 'Wolldecke', hero: 'wolke', type: 'kniff', rarity: 0, cost: 1, v: { k: [5, 8] }, text: '{k} Kissen.', play: (b, v) => b.kissen(v.k) },
  bockrufen: { name: 'Bock rufen', hero: 'wolke', type: 'kniff', rarity: 0, cost: [1, 0], text: 'Ein Bockschäfchen kommt.', play: (b) => b.call('bock') },
  hopp: { name: 'Hopp!', hero: 'wolke', type: 'kniff', rarity: 0, cost: [1, 0], text: 'Dein erstes Schäfchen springt zweimal über den Zaun.', play: (b) => { b.jump(2); } },
  bocksprung: { name: 'Bocksprung', hero: 'wolke', type: 'hieb', rarity: 1, cost: 1, aim: true, v: { d: [7, 10] }, text: '{d} Schaden. Ein Bockschäfchen kommt.', play: (b, v, t) => { b.hit(t, v.d); b.call('bock'); } },
  weichelandung: { name: 'Weiche Landung', hero: 'wolke', type: 'hieb', rarity: 1, cost: 1, aim: true, v: { d: [6, 9] }, text: '{d} Schaden. Ein Wollschäfchen kommt.', play: (b, v, t) => { b.hit(t, v.d); b.call('woll'); } },
  herderufen: { name: 'Herde rufen', hero: 'wolke', type: 'kniff', rarity: 1, cost: 1, v: { n: [1, 2] }, text: 'Ein Wollschäfchen kommt. Ziehe {n} Karte.', text2: 'Ein Wollschäfchen kommt. Ziehe {n} Karten.', play: (b, v) => { b.call('woll'); b.draw(v.n); } },
  zaunpfahl: { name: 'Wink mit dem Zaunpfahl', hero: 'wolke', type: 'hieb', rarity: 1, cost: 2, aim: true, v: { d: [14, 18], n: [1, 2] }, text: '{d} Schaden. {n} Müde.', play: (b, v, t) => { b.hit(t, v.d); b.give(t, 'muede', v.n); } },
  bloeken: { name: 'Blöken', hero: 'wolke', type: 'hieb', rarity: 1, cost: 0, aim: true, v: { d: [3, 4], n: [1, 2] }, text: '{d} Schaden. {n} Offene Naht.', play: (b, v, t) => { b.hit(t, v.d); b.give(t, 'naht', v.n); } },
  einszweidrei: { name: 'Eins, zwei, drei', hero: 'wolke', type: 'hieb', rarity: 1, cost: 1, aim: true, v: { d: [7, 10], n: 0 }, text: '{d} Schaden. Ziehe 1 Karte je Sorte Schäfchen ({n}).', live: (b) => ({ n: kinds(b) }), play: (b, v, t) => { b.hit(t, v.d); b.draw(v.n); } },
  getrappel: { name: 'Getrappel', hero: 'wolke', type: 'hieb', rarity: 1, cost: 1, aim: true, v: { d: [5, 7], n: 0 }, text: '{d} Schaden für jedes Schäfchen auf der Weide ({n}).', live: (b) => ({ n: b.s.sheep.length }), play: (b, v, t) => { b.hit(t, v.d, v.n); } },
  einmummeln: { name: 'Einmummeln', hero: 'wolke', type: 'kniff', rarity: 1, cost: 1, v: { k: [5, 7], n: 2 }, text: '{k} Kissen. Jedes Schäfchen auf der Weide zählt {n} dazu.', live: (b, v) => ({ k: v.k + v.n * b.s.sheep.length }), play: (b, v) => b.kissen(v.k) },
  aufschuetteln: { name: 'Aufschütteln', hero: 'wolke', type: 'kniff', rarity: 1, cost: 0, v: { k: [3, 5] }, text: '{k} Kissen. Ist die Weide leer, kommt ein Wollschäfchen.', play: (b, v) => { const none = !b.s.sheep.length; b.kissen(v.k); if (none) b.call('woll'); } },
  schwarzesschaf: { name: 'Schwarzes Schaf', hero: 'wolke', type: 'kniff', rarity: 1, cost: [2, 1], text: 'Ein schwarzes Schaf kommt. Es sammelt Schaden, bis es springt.', play: (b) => b.call('schwarz') },
  imkreis: { name: 'Im Kreis', hero: 'wolke', type: 'kniff', rarity: 1, cost: [1, 0], text: 'Dein erstes Schäfchen springt und stellt sich wieder hinten an.', play: (b) => { const k = b.jump(); if (k) b.call(k); } },
  knabbern: { name: 'Knabbern', hero: 'wolke', type: 'hieb', rarity: 1, cost: 0, aim: true, v: { d: [3, 5], n: 2 }, text: '{d} Schaden. Jedes Knabbern macht in diesem Kampf {n} mehr.', play: (b, v, t, c) => { b.hit(t, v.d); for (const x of new Set([...everywhere(b), c])) if (x.id === 'knabbern') x.plus = (x.plus ?? 0) + v.n; } },

  gutgezaehlt: { name: 'Gut gezählt', hero: 'wolke', type: 'traum', rarity: 2, cost: 1, v: { n: [1, 2] }, text: '{n} Zählkunst.', play: (b, v) => b.give(b.hero, 'zaehlkunst', v.n) },
  weide: { name: 'Größere Weide', hero: 'wolke', type: 'traum', rarity: 2, cost: 1, v: { n: [1, 2] }, text: 'Platz für {n} Schäfchen mehr. Ein Wollschäfchen kommt.', play: (b, v) => { b.s.slots = Math.min(6, b.s.slots + v.n); b.call('woll'); } },
  wollwetter: { name: 'Wollwetter', hero: 'wolke', type: 'kniff', rarity: 2, cost: 2, v: { k: [6, 9] }, text: '{k} Kissen. Zwei Wollschäfchen kommen.', play: (b, v) => { b.kissen(v.k); b.call('woll'); b.call('woll'); } },
  donnerhufe: { name: 'Donnerhufe', hero: 'wolke', type: 'kniff', rarity: 2, cost: -1, once: true, v: { n: [0, 1] }, text: 'X Bockschäfchen kommen.', text2: 'X + 1 Bockschäfchen kommen.', play: (b, v) => { for (let i = 0; i < v.x + v.n; i++) b.call('bock'); } },
  traumfaenger: { name: 'Traumfänger', hero: 'wolke', type: 'kniff', rarity: 2, cost: [2, 1], text: 'Ein Traumschäfchen kommt. Es bringt jede Runde 1 Puste.', play: (b) => b.call('traum') },
  daunenbett: { name: 'Daunenbett', hero: 'wolke', type: 'kniff', rarity: 2, cost: 2, v: { k: [13, 17], n: 1 }, text: '{k} Kissen. Nächste Runde {n} Puste mehr.', play: (b, v) => { b.kissen(v.k); b.give(b.hero, 'gleichpuste', v.n); } },
  schaeferstunde: { name: 'Schäferstunde', hero: 'wolke', type: 'traum', rarity: 2, cost: 1, v: { n: [1, 2] }, text: 'Zu Beginn jeder Runde wirkt dein erstes Schäfchen {n}-mal extra.', play: (b, v) => b.give(b.hero, 'schaeferstunde', v.n) },
  huepfburg: { name: 'Hüpfburg', hero: 'wolke', type: 'kniff', rarity: 2, cost: 1, v: { n: [1, 2] }, text: 'Alle Schäfchen wirken sofort {n}-mal.', play: (b, v) => { for (let k = 0; k < v.n; k++) for (let i = 0; i < b.s.sheep.length; i++) b.baa(i); } },
  huetehund: { name: 'Hütehund', hero: 'wolke', type: 'hieb', rarity: 2, cost: 1, aim: true, v: { d: [9, 12] }, text: '{d} Schaden. Bei mindestens 3 Schäfchen ziehe 2 Karten.', play: (b, v, t) => { b.hit(t, v.d); if (b.s.sheep.length >= 3) b.draw(2); } },
  durchzaehlen: { name: 'Durchzählen', hero: 'wolke', type: 'kniff', rarity: 2, cost: [1, 0], v: { n: 0 }, text: 'Ziehe 1 Karte für jedes Schäfchen ({n}).', live: (b) => ({ n: b.s.sheep.length }), play: (b, v) => b.draw(v.n) },
  kakaorausch: { name: 'Kakaorausch', hero: 'wolke', type: 'kniff', rarity: 2, cost: 0, v: { n: [2, 3] }, text: '{n} Puste. Lege einen Fussel auf die Ablage.', play: (b, v) => { b.puste(v.n); b.make('fussel', 'discard'); } },
  selbstflick: { name: 'Selbstflick', hero: 'wolke', type: 'traum', rarity: 2, cost: 1, v: { n: [6, 9] }, text: 'Nach dem Kampf heilst du {n} Watte.', play: (b, v) => b.give(b.hero, 'selbstflick', v.n) },
  statisch: { name: 'Statisch geladen', hero: 'wolke', type: 'traum', rarity: 2, cost: 1, v: { n: [1, 2] }, text: 'Verlierst du Watte durch einen Hieb, kommt {n} Bockschäfchen.', text2: 'Verlierst du Watte durch einen Hieb, kommen {n} Bockschäfchen.', play: (b, v) => b.give(b.hero, 'statisch', v.n) },

  nochmal: { name: 'Nochmal!', hero: 'wolke', type: 'traum', rarity: 3, cost: [3, 2], text: 'Deine erste Karte jeder Runde wirkt zweimal.', play: (b) => b.give(b.hero, 'nochmal', 1) },
  grossersprung: { name: 'Großer Sprung', hero: 'wolke', type: 'kniff', rarity: 3, cost: [1, 0], text: 'Alle Schäfchen springen über den Zaun.', play: (b) => { for (let i = b.s.sheep.length; i > 0; i--) b.jump(); } },
  blitzherde: { name: 'Blitzherde', hero: 'wolke', type: 'traum', rarity: 3, cost: [2, 1], text: 'Bockschäfchen treffen alle Gegner.', play: (b) => { if (!b.st(b.hero, 'blitzherde')) b.give(b.hero, 'blitzherde', 1); } },
  regenbogen: { name: 'Regenbogen', hero: 'wolke', type: 'kniff', rarity: 3, cost: 2, once: [true, false], text: 'Je ein Woll-, Bock- und schwarzes Schäfchen kommen.', play: (b) => { b.call('woll'); b.call('bock'); b.call('schwarz'); } },
  mondfall: { name: 'Mondfall', hero: 'wolke', type: 'hieb', rarity: 3, cost: 4, aim: true, v: { d: [24, 32] }, text: '{d} Schaden. Zwei Traumschäfchen kommen.', play: (b, v, t) => { b.hit(t, v.d); b.call('traum'); b.call('traum'); } },
  sternezaehlen: { name: 'Sterne zählen', hero: 'wolke', type: 'traum', rarity: 3, cost: 1, v: { n: [4, 5] }, text: '{n} Zählkunst. Verliere jede Runde 1 davon.', play: (b, v) => { b.give(b.hero, 'zaehlkunst', v.n); b.give(b.hero, 'sternmuede', 1); } },
};

const alle: Record<string, CardDef> = {
  schnipsen: { name: 'Schnipsen', hero: 'alle', type: 'hieb', rarity: 1, cost: 0, aim: true, v: { d: [3, 6] }, text: '{d} Schaden. Ziehe 1 Karte.', play: (b, v, t) => { b.hit(t, v.d); b.draw(1); } },
  zipfel: { name: 'Deckenzipfel', hero: 'alle', type: 'kniff', rarity: 1, cost: 0, v: { k: [2, 5] }, text: '{k} Kissen. Ziehe 1 Karte.', play: (b, v) => { b.kissen(v.k); b.draw(1); } },
  pflaster: { name: 'Pflaster', hero: 'alle', type: 'kniff', rarity: 1, cost: 0, once: true, v: { n: [4, 7] }, text: 'Heile {n} Watte.', play: (b, v) => b.heal(v.n) },
  murmelbeutel: { name: 'Murmelbeutel', hero: 'alle', type: 'hieb', rarity: 1, cost: 1, v: { d: [3, 4], n: 4 }, text: '{n}-mal {d} Schaden an zufälligen Gegnern.', play: (b, v) => b.hitRandom(v.d, v.n) },
  gutenachtkuss: { name: 'Gutenachtkuss', hero: 'alle', type: 'kniff', rarity: 1, cost: 0, once: true, aim: true, v: { n: [2, 4] }, text: '{n} Müde.', play: (b, v, t) => b.give(t, 'muede', v.n) },
  taschenlampe: { name: 'Taschenlampe', hero: 'alle', type: 'kniff', rarity: 1, cost: 0, once: true, v: { n: [1, 2] }, text: '{n} Offene Naht für alle Gegner. Ziehe 1 Karte.', play: (b, v) => { b.giveAll('naht', v.n); b.draw(1); } },
  naehstunde: { name: 'Nähstunde', hero: 'alle', type: 'kniff', rarity: 2, cost: 1, v: { k: 6 }, text: '{k} Kissen. Nähe 1 Karte auf deiner Hand für diesen Kampf.', text2: '{k} Kissen. Nähe alle Karten auf deiner Hand für diesen Kampf.', play: (b, v, _t, c) => { b.kissen(v.k); if (c.up) b.s.hand.forEach((x) => { if (CARDS[x.id].type !== 'plunder') x.up = true; }); else b.ask({ kind: 'naehen', from: 'hand', n: 1 }); } },
  kassette: { name: 'Kassettenrekorder', hero: 'alle', type: 'kniff', rarity: 2, cost: [1, 0], once: true, text: 'Kopiere 1 Karte auf deiner Hand.', play: (b) => b.ask({ kind: 'kopieren', from: 'hand', n: 1 }) },
  schatzsuche: { name: 'Schatzsuche', hero: 'alle', type: 'kniff', rarity: 2, cost: [1, 0], once: true, text: 'Such dir 1 Karte aus dem Nachziehstapel.', play: (b) => b.ask({ kind: 'holen', from: 'draw', n: 1 }) },
  geschenk: { name: 'Geschenk', hero: 'alle', type: 'kniff', rarity: 2, cost: [1, 0], once: true, text: 'Eine zufällige Karte kommt auf deine Hand. Sie kostet diese Runde nichts.', play: (b) => { b.make(b.random((d) => d.hero === b.party.hero && d.rarity > 0 && d.rarity < 4 && d.cost !== -1), 'hand', false, { now: 0 }); } },
  regenmantel: { name: 'Regenmantel', hero: 'alle', type: 'kniff', rarity: 2, cost: 0, once: true, v: { n: [1, 2] }, text: '{n} Imprägniert.', play: (b, v) => b.give(b.hero, 'impraegniert', v.n) },
  anlauf: { name: 'Großer Anlauf', hero: 'alle', type: 'hieb', rarity: 2, cost: 0, once: true, first: true, v: { d: [9, 13] }, text: '{d} Schaden an allen Gegnern.', play: (b, v) => { b.hitAll(v.d); } },
  knopfjagd: { name: 'Knopfjagd', hero: 'alle', type: 'hieb', rarity: 2, cost: 2, aim: true, once: true, v: { d: [16, 22], n: [18, 25] }, text: '{d} Schaden. Fällt der Gegner davon um, findest du {n} Knöpfe.', play: (b, v, t) => { b.hit(t, v.d); if (t.gone) b.party.knoepfe += v.n; } },
  vorlesen: { name: 'Vorlesen', hero: 'alle', type: 'traum', rarity: 3, cost: [2, 1], text: 'Du ziehst jede Runde 1 Karte mehr.', play: (b) => b.give(b.hero, 'vorlesen', 1) },
  nachtlicht: { name: 'Nachtlicht', hero: 'alle', type: 'traum', rarity: 3, cost: 2, v: { n: [2, 3] }, text: 'Zu Beginn jeder Runde heilst du {n} Watte.', play: (b, v) => b.give(b.hero, 'nachtlicht', v.n) },
  frischgestopft: { name: 'Frisch gestopft', hero: 'alle', type: 'kniff', rarity: 3, cost: [2, 1], once: true, text: 'Nähe alle deine Karten für diesen Kampf.', play: (b) => { for (const x of [b.s.draw, b.s.hand, b.s.discard].flat()) if (CARDS[x.id].type !== 'plunder') x.up = true; b.ev.push({ t: 'sewn' }); } },
  klecks: { name: 'Klecks', hero: 'okka', type: 'hieb', rarity: 4, cost: 0, aim: true, once: true, v: { d: [4, 6] }, text: '{d} Schaden.', live: (b, v) => ({ d: v.d + b.st(b.hero, 'kleckskunst') }), play: (b, v, t) => { b.hit(t, v.d); } },
};

const plunder: Record<string, CardDef> = {
  fussel: { name: 'Fussel', hero: 'plunder', type: 'plunder', rarity: 4, cost: -2, fleeting: true, text: 'Liegt nur im Weg.' },
  brandfleck: { name: 'Brandfleck', hero: 'plunder', type: 'plunder', rarity: 4, cost: -2, text: 'Noch auf der Hand, wenn die Runde endet: 2 Schaden.', linger: (b) => b.bump(b.hero, 2) },
  kleber: { name: 'Klebriges', hero: 'plunder', type: 'plunder', rarity: 4, cost: 1, once: true, text: 'Weg damit.' },
  nieser: { name: 'Nieser', hero: 'plunder', type: 'plunder', rarity: 4, cost: -2, fleeting: true, text: 'Beim Ziehen: Hatschi! 1 Puste weniger.', onDraw: (b) => b.puste(-1) },
  sand: { name: 'Schlafsand', hero: 'plunder', type: 'plunder', rarity: 4, cost: 1, once: true, text: 'Beim Ziehen: nächste Runde 1 Karte weniger.', onDraw: (b) => b.give(b.hero, 'schlapp', 1) },
  // Bad dreams stay in the deck until someone takes them out.
  heimweh: { name: 'Heimweh', hero: 'plunder', type: 'plunder', rarity: 4, cost: -2, text: 'Du denkst an dein Bett.' },
  angst: { name: 'Bammel', hero: 'plunder', type: 'plunder', rarity: 4, cost: -2, text: 'Noch auf der Hand, wenn die Runde endet: 1 Müde.', linger: (b) => b.give(b.hero, 'muede', 1, b.hero) },
  loch: { name: 'Loch im Bauch', hero: 'plunder', type: 'plunder', rarity: 4, cost: -2, text: 'Noch auf der Hand, wenn die Runde endet: Verliere 2 Watte.', linger: (b) => b.pay(2) },
  schussel: { name: 'Schussel', hero: 'plunder', type: 'plunder', rarity: 4, cost: -2, fleeting: true, text: 'Verschwindet am Rundenende, kommt aber zum nächsten Kampf wieder.' },
};

export const CARDS: Record<string, CardDef> = { ...bruno, ...okka, ...wolke, ...alle, ...plunder };
export const BAD_DREAMS = ['heimweh', 'angst', 'loch', 'schussel'];
export const POOL = (hero: HeroId | 'alle') => Object.keys(CARDS).filter((id) => CARDS[id].hero === hero && CARDS[id].rarity > 0 && CARDS[id].rarity < 4);
