import { Audio } from './audio';
import { Input } from './input';
import { Stepper } from './loop';
import { openSave } from './save';
import { haptic, settings, type Settings } from './settings';
import { Viewport } from './viewport';
import type { CreateGame, Game, GameContext, GameMeta } from './game';

const games = import.meta.glob<{ default: CreateGame }>('/src/games/*/index.ts');

/** Tells the home page what was played last. */
function remember(slug: string) {
  try {
    const old = JSON.parse(localStorage.getItem('spielebox:zuletzt') ?? '[]') as string[];
    localStorage.setItem('spielebox:zuletzt', JSON.stringify([slug, ...old.filter((s) => s !== slug)].slice(0, 6)));
    localStorage.setItem('spielebox:last', slug);
  } catch { /* private mode */ }
}

/** Runs one game inside the page made by src/pages/spiele/[slug].astro. */
export async function boot(stage: HTMLElement, slug: string, meta: GameMeta) {
  const $ = <T extends HTMLElement = HTMLElement>(name: string) => stage.querySelector<T>(`[data-${name}]`)!;
  const canvas = $<HTMLCanvasElement>('canvas'), curtain = $('curtain'), sheet = $<HTMLDialogElement>('pause'), button = $<HTMLButtonElement>('pause-button'), extras = $('extras');
  const view = new Viewport(canvas, stage), audio = new Audio(), input = new Input(canvas, view);
  if (meta.view) view.configure(meta.view);
  const debug = new URLSearchParams(location.search).has('debug');
  let game: Game | null = null, allowed = false, paused = false, wake: { release(): Promise<void> } | null = null;

  const ctx: GameContext = {
    slug, canvas, ui: $('ui'), view, input, audio, settings, haptic, debug,
    save: (key, defaults, o) => openSave(`spielebox:${slug}:${key}`, defaults, o),
    pausable(on) { allowed = on; button.hidden = !on; void awake(on); },
    pauseAction(label, run) {
      const b = document.createElement('button');
      b.className = 'key quiet'; b.textContent = label;
      b.onclick = () => { setPaused(false); run(); };
      extras.append(b);
      return () => b.remove();
    },
  };

  async function awake(on: boolean) {
    try {
      if (on && !wake) wake = await (navigator as any).wakeLock?.request('screen');
      else if (!on && wake) { await wake.release(); wake = null; }
    } catch { wake = null; }
  }

  function setPaused(on: boolean) {
    if (on === paused || (on && !allowed)) return;
    paused = on;
    input.release();
    if (on) { game?.pause?.(); audio.pause(); sheet.showModal(); }
    else { sheet.close(); audio.resume(); stepper.reset(); last = 0; game?.resume?.(); void awake(true); }
  }

  const stepper = new Stepper((dt) => { input.tick(dt); game!.update(dt); });
  let last = 0, frame = 0;
  const tick = (now: number) => {
    frame = requestAnimationFrame(tick);
    if (!game || paused || document.hidden) { last = 0; return; }
    const dt = last ? Math.min(0.25, (now - last) / 1000) : 1 / 60;
    last = now;
    try { game.render(stepper.advance(dt), dt); }
    catch (e) { cancelAnimationFrame(frame); fail(e); }
  };

  function fail(e: unknown) {
    console.error(e);
    curtain.classList.remove('gone');
    curtain.querySelector('[data-status]')!.textContent = 'Hoppla, das Spiel ist gestolpert.';
    curtain.querySelector<HTMLElement>('[data-retry]')!.hidden = false;
  }

  button.onclick = () => setPaused(true);
  $('resume').onclick = () => setPaused(false);
  sheet.addEventListener('cancel', (e) => { e.preventDefault(); setPaused(false); });
  input.on('key', (k) => { if (k === 'Escape' || k === 'KeyP') setPaused(true); });
  for (const box of stage.querySelectorAll<HTMLInputElement>('[data-setting]')) {
    const key = box.dataset.setting as keyof Settings;
    box.checked = settings.get()[key];
    box.onchange = () => { settings.set({ [key]: box.checked }); haptic('tick'); };
  }
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) { if (allowed) setPaused(true); else { game?.pause?.(); audio.pause(); } }
    else if (!paused) audio.resume();
  });
  window.addEventListener('pagehide', () => game?.pause?.());
  // A page restored from the back/forward cache comes back in one piece, so only re-sync the clock.
  window.addEventListener('pageshow', () => { last = 0; });
  // The system back gesture is easy to trigger with a thumb: the first one pauses, the second leaves.
  history.pushState({ guard: true }, '');
  // A link with a hash that is followed in this tab fires the same event. That one belongs to the game.
  window.addEventListener('popstate', () => { if (location.hash.length > 1) return; if (allowed && !paused) { setPaused(true); history.pushState({ guard: true }, ''); } else history.back(); });

  try {
    const load = games[`/src/games/${slug}/index.ts`];
    if (!load) throw new Error(`No game "${slug}"`);
    const [mod] = await Promise.all([load(), document.fonts?.ready]);
    game = await mod.default(ctx);
    if (debug) (window as any).__game = game;
    frame = requestAnimationFrame(tick);
    stage.dataset.ready = 'true';
    remember(slug);
    curtain.classList.add('gone');
  } catch (e) { fail(e); }
}
