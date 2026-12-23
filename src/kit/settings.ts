import { openSave } from './save';

/** Shared by every game and the home page. */
export interface Settings { sound: boolean; music: boolean; haptics: boolean }

const save = openSave<Settings>('spielebox:settings', { sound: true, music: true, haptics: true });
const listeners = new Set<(s: Settings) => void>();

export const settings = {
  get: () => save.data as Readonly<Settings>,
  set(patch: Partial<Settings>) {
    Object.assign(save.data, patch);
    save.write();
    listeners.forEach((f) => f(save.data));
  },
  watch(f: (s: Settings) => void) {
    listeners.add(f);
    return () => void listeners.delete(f);
  },
};

const patterns = { tick: 8, bump: 18, thud: [30, 30, 40], cheer: [15, 40, 15, 40, 60] };
export function haptic(kind: keyof typeof patterns) {
  if (save.data.haptics) try { navigator.vibrate?.(patterns[kind]); } catch { /* unsupported */ }
}
