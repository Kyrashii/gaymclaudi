import { PEOPLE, person, type PersonId } from '../sim/people';
import type { Stage } from '../sim/stage';
import type { Voice } from '../sound';
import { el, face } from './dom';

const NAMES: Record<string, string> = { otto: 'Otto', pip: 'Pip' };
const nameOf = (id: string) => NAMES[id] ?? (id in PEOPLE ? person(id as PersonId).name : id);
export interface SceneHost { speak(id: Voice): void; tap(): void; skip(): void }

/** Two dark bars, a title and what is being said. A tap anywhere goes on. */
export class Scene {
  private root = el('div', 'bb-scene');
  private stage: Stage | null = null; private shown: Stage['line'] = null; private typing = 0; private rush: (() => void) | null = null; private born = 0;
  constructor(private parent: HTMLElement, private host: SceneHost) {
    this.root.addEventListener('click', (e) => { if (!(e.target as Element).closest('button')) this.next(); });
  }
  show(g: Stage) {
    this.hide(); this.stage = g;
    const skip = el('button', 'bb-skip', 'Überspringen'); skip.type = 'button'; skip.onclick = () => { this.host.tap(); this.host.skip(); };
    this.root.replaceChildren(el('div', 'bar', skip), el('h2', '', g.story.title), el('div', 'bar low')); this.parent.append(this.root);
  }
  hide() { clearInterval(this.typing); this.root.remove(); this.stage = null; this.shown = null; this.rush = null; }
  /** First the rest of the sentence, then the next one. */
  next() {
    const l = this.stage?.line; if (!l || l !== this.shown || l.choices.length || performance.now() - this.born < 180) return;
    if (this.rush) { this.rush(); return; }
    this.host.tap(); this.stage!.next();
  }
  /** Follows the stage. Called every frame. */
  tick() {
    const l = this.stage?.line ?? null; if (l === this.shown) return;
    clearInterval(this.typing); this.shown = l; this.rush = null; this.born = performance.now(); this.root.querySelector('.bb-line2')?.remove(); if (!l) return;
    if (l.choices.length) {
      this.root.append(el('div', 'bb-line2 ask', face('pip'), el('div', 'bb-options', ...l.choices.map((c, i) => { const b = el('button', 'bb-btn', c); b.type = 'button'; b.onclick = () => { if (performance.now() - this.born < 350) return; this.host.tap(); this.stage!.next(i + 1); }; return b; }))));
      return;
    }
    const a = el('span'), rest = el('i', '', l.text), box = el('div', `bb-line2${l.who ? '' : ' told'}`, l.who && face(l.who === 'kruemel' ? 'katze' : (l.who as PersonId)), el('div', '', l.who && el('strong', '', nameOf(l.who)), el('p', '', a, rest))); this.root.append(box);
    let n = 0; const text = l.text, end = () => { clearInterval(this.typing); this.rush = null; a.textContent = text; rest.textContent = ''; box.classList.add('quiet'); };
    this.rush = end; this.typing = window.setInterval(() => { n++; if (n >= text.length) { end(); return; } a.textContent = text.slice(0, n); rest.textContent = text.slice(n); if (l.who && n % 3 === 1 && /\p{L}/u.test(text[n])) this.host.speak(l.who as Voice); }, 21);
  }
  /** The photograph slides in and lies there for a moment. */
  photo(url: string) { const i = el('img'); i.src = url; i.alt = 'Das ganze Dorf auf einem Bild'; const p = el('div', 'bb-photo', i, el('span', '', 'Alle da.')); this.root.append(p); setTimeout(() => p.classList.add('gone'), 5200); }
}
