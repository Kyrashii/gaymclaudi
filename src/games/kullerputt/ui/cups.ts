import { LEGS, PRIZE, RIVALS, STAGES, rivalOf, say, score, type Cup } from '../cup';
import { WORLD_NAMES, type Progress } from '../progress';
import type { WorldId } from '../sim/course';
import { WORLDS } from '../sim/holes';
import { SKINS } from '../view/balls';
import { el, strokesText, type Ui } from './ui';

const METAL = { 1: 'Silberpokal', 2: 'Goldpokal' } as const;

/** The trophy shelf and everything around a match. */
export class Cups {
  constructor(private ui: Ui, private p: Progress, private start: (w: WorldId, tier: 1 | 2) => void) {}

  private won(w: WorldId) { return this.p.data.cups[w] ?? 0; }
  shelf(back: () => void) {
    const { ui, p } = this, again = () => this.shelf(back);
    const cell = (w: WorldId) => {
      const won = this.won(w), open = p.cupOpen(w), b = ui.button([ui.icon(won === 2 ? 'pokal' : won ? 'silber' : 'platz', 2.4), el('span', '', WORLD_NAMES[w]), el('small', '', won === 2 ? 'Gold!' : open ? (won ? 'Gold wartet' : p.data.stages[w] ? STAGES[p.data.stages[w]!] : 'Offen') : `${p.finished(w, false)} von 9`)], `kp-cup${open ? '' : ' shut'}${open && won < 2 ? ' go' : ''}`, () => { if (open) this.card(w, again); else { ui.act.sound('nope'); ui.toast('Schaffe erst alle neun Bahnen dieser Welt'); } }, null);
      return b;
    };
    ui.show(el('section', 'kp-screen kp-panel', ui.top(back, el('span', 'kp-purse', ui.icon('pokal'), `${Object.keys(p.data.cups).length}/${WORLDS.length}`), ui.purse()), el('div', 'kp-head', el('h2', '', 'Pokale'), el('p', '', 'Rolle gegen andere Kugeln um die Wette. Wer weniger Schläge braucht, gewinnt die Bahn.')), el('div', 'kp-box kp-shelfs', ...WORLDS.map(cell))));
    ui.onKey = (k) => { if (k === 'Escape') back(); };
  }
  private card(w: WorldId, back: () => void) {
    const { ui, p } = this, won = this.won(w), tier: 1 | 2 = won ? 2 : 1, stage = won < tier ? p.data.stages[w] ?? 0 : 0;
    ui.act.sound('tap');
    ui.show(el('section', 'kp-screen kp-panel', ui.top(back), el('div', 'kp-card', ui.icon(tier === 2 ? 'pokal' : 'silber', 3.4), el('h2', '', METAL[tier]), el('p', '', `${WORLD_NAMES[w]}. ${tier === 1 ? 'Drei Gegner, jeder ein bisschen besser.' : 'Spiegelbahnen, und alle haben geübt.'}`),
      el('ol', 'kp-list kp-rank', ...RIVALS[w].map(([s], i) => el('li', i === stage && won < tier ? 'now' : '', ui.ball(s), el('span', '', SKINS[s].name), el('b', '', won >= tier || i < stage ? '✓' : STAGES[i])))),
      won < tier && el('p', 'kp-gain', ui.icon('knopf'), `+${PRIZE[tier]} für den Sieg`), ui.button(won === 2 ? 'Noch einmal antreten' : stage ? `Weiter im ${STAGES[stage]}` : 'Antreten', 'key', () => this.start(w, tier)))));
    ui.onKey = (k) => { if (k === 'Escape') back(); if (k === 'Enter') this.start(w, tier); };
  }
  private says(c: Cup, text: string) { const { skin } = rivalOf(c); return el('div', 'kp-says', this.ui.ball(skin), el('q', '', text)); }
  /** Before a match. */
  meet(c: Cup, go: () => void, back: () => void) {
    const { ui } = this, { skin } = rivalOf(c);
    ui.show(el('section', 'kp-screen kp-panel', ui.top(back), el('div', 'kp-card', el('p', 'kp-tag', STAGES[c.stage]), el('div', 'kp-versus', ui.ball(this.p.data.skin), el('b', '', 'gegen'), ui.ball(skin)), el('h2', '', SKINS[skin].name), this.says(c, say(c, 'hallo')), el('p', '', `${LEGS} Bahnen. ${SKINS[skin].name} rollt neben dir her, kann dich aber nicht anrempeln.`), ui.button('Los!', 'key', go))));
    ui.onKey = (k) => { if (k === 'Enter' || k === 'Space') go(); };
  }
  /** After a hole. */
  leg(c: Cup, end: 'open' | 'won' | 'lost', o: { go: () => void; back: () => void }) {
    const { ui } = this, [a, b] = score(c), me = c.mine.at(-1)!, you = c.theirs.at(-1)!, { skin } = rivalOf(c), { name } = SKINS[skin], final = c.stage === STAGES.length - 1, extra = end === 'open' && c.mine.length >= LEGS;
    const line = say(c, end === 'won' ? 'ende' : end === 'lost' ? 'sieg' : me < you ? 'verloren' : me > you ? 'loch' : 'geteilt');
    ui.show(el('section', 'kp-screen kp-result', el('div', 'kp-card', el('div', 'kp-versus', ui.ball(this.p.data.skin), el('b', 'kp-big', `${a} : ${b}`), ui.ball(skin)),
      el('h2', '', end === 'won' ? (final ? 'Pokal gewonnen!' : `${name} ist besiegt!`) : end === 'lost' ? `${name} gewinnt` : me < you ? 'Deine Bahn!' : me > you ? `Bahn für ${name}` : 'Geteilt'), el('p', '', me > you && end !== 'won' ? `${name} hat ${strokesText(you)} gebraucht.` : `Du ${me}, ${name} ${you}.${extra ? ' Gleichstand, die nächste gewonnene Bahn entscheidet!' : ''}`), this.says(c, line),
      el('div', 'kp-keys', !(final && end === 'won') && ui.button('Aufhören', 'key quiet', o.back, 'back'), ui.button(end === 'open' ? 'Nächste Bahn' : end === 'lost' ? 'Revanche' : final ? 'Abholen' : `Zum ${STAGES[c.stage + 1]}`, 'key', o.go)))));
    ui.onKey = (k) => { if (k === 'Enter' || k === 'Space') o.go(); };
  }
  trophy(w: WorldId, tier: 1 | 2, buttons: number, done: () => void) {
    const { ui } = this; ui.act.sound('ace'); ui.haptic('cheer');
    ui.show(el('section', 'kp-new', ui.icon(tier === 2 ? 'pokal' : 'silber', 8), el('h2', '', `${METAL[tier]}!`), el('p', '', tier === 1 ? `${WORLD_NAMES[w]} jubelt dir zu. Jetzt wartet dort der Goldpokal auf dich.` : `Besser geht es nicht. ${WORLD_NAMES[w]} gehört dir.`), buttons > 0 && el('p', 'kp-gain', ui.icon('knopf'), `+${buttons}`), ui.button('Ins Regal damit', 'key', done)));
  }
}
