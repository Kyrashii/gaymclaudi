import type { Audio } from './audio';
import type { Input } from './input';
import type { Save, SaveOptions } from './save';
import type { Viewport, ViewOptions } from './viewport';
import type { haptic, settings } from './settings';

/** `meta.ts` in a game folder. Its default export puts the game on the home page. */
export interface GameMeta {
  title: string;
  /** One line under the title. */
  tagline: string;
  /** The shelf on the home page. Without one the game lands on "Frisch ausgepackt". */
  shelf?: 'abenteuer' | 'knobeln' | 'gemuetlich' | 'flink' | 'taktik';
  /** What kind of game it is, in one or two words. */
  genre?: string;
  /** Two or three sentences for the preview on the home page. */
  about: string;
  /** ISO date; newer games come first on their shelf. */
  added: string;
  /** Page and curtain colours. `night` is the background, `glow` the accent. */
  colors: { night: string; glow: string };
  /** Short facts such as '8 Minuten pro Runde'. */
  facts?: string[];
  /** Frames in art/cover.png, laid out in a row, each square. */
  cover?: { frames: number; fps: number };
  view?: ViewOptions;
}

export interface GameContext {
  slug: string;
  canvas: HTMLCanvasElement;
  /** Layer above the canvas for menus and HUD. Scoped by the class `game-<slug>`. */
  ui: HTMLElement;
  view: Viewport;
  input: Input;
  audio: Audio;
  settings: typeof settings;
  haptic: typeof haptic;
  /** Persistent data of this game. */
  save<T extends object>(key: string, defaults: T, options?: SaveOptions<T>): Save<T>;
  /** Shows or hides the shell's pause button, for example in the game's own menus. */
  pausable(on: boolean): void;
  /** Extra button in the pause sheet. Returns a function that removes it. */
  pauseAction(label: string, run: () => void): () => void;
  /** True with ?debug in the address. */
  debug: boolean;
}

export interface Game {
  /** Fixed steps of 1/60 s. */
  update(dt: number): void;
  /** Once per screen refresh. `alpha` is the way to the next step, 0..1, `dt` the real frame time. */
  render(alpha: number, dt: number): void;
  /** The shell paused the game, or the player left the tab. Good moment to save. */
  pause?(): void;
  resume?(): void;
  destroy?(): void;
}

/** `index.ts` in a game folder default-exports this. */
export type CreateGame = (ctx: GameContext) => Game | Promise<Game>;
