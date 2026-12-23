export interface SaveOptions<T> {
  /** Bump when the shape changes in a way defaults cannot fill. */
  version?: number;
  /** Gets the old data and its version, returns data in the current shape. */
  migrate?(old: any, from: number): Partial<T>;
}

export interface Save<T> {
  data: T;
  write(): void;
  reset(): void;
}

type Store = Pick<Storage, 'getItem' | 'setItem' | 'removeItem'>;

const plain = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v);

/** Fills in whatever an older save is missing, without touching what is there. */
export function withDefaults<T>(defaults: T, saved: unknown): T {
  if (!plain(defaults)) return (saved === undefined || saved === null || typeof saved !== typeof defaults || Array.isArray(saved) !== Array.isArray(defaults)) && defaults !== null ? defaults : (saved as T);
  if (!plain(saved)) return structuredClone(defaults);
  const out: Record<string, unknown> = { ...saved };
  for (const [k, v] of Object.entries(defaults)) out[k] = withDefaults(v, saved[k]);
  return out as T;
}

export function openSave<T extends object>(key: string, defaults: T, options: SaveOptions<T> = {}, store: Store | null = safeStore()): Save<T> {
  const version = options.version ?? 1;
  let data = structuredClone(defaults);
  try {
    const raw = store?.getItem(key);
    if (raw) {
      const box = JSON.parse(raw) as { v: number; d: unknown };
      const old = box.v < version && options.migrate ? options.migrate(box.d, box.v) : box.d;
      data = withDefaults(structuredClone(defaults), old);
    }
  } catch (e) {
    // Keep the unreadable save so it is not lost for good.
    console.warn('Save could not be read, starting fresh:', key, e);
    try { store?.setItem(`${key}:broken`, store.getItem(key) ?? ''); } catch { /* full */ }
  }
  const save: Save<T> = {
    data,
    write() { try { store?.setItem(key, JSON.stringify({ v: version, d: save.data })); } catch (e) { console.warn('Save failed', e); } },
    reset() { save.data = structuredClone(defaults); try { store?.removeItem(key); } catch { /* private mode */ } },
  };
  return save;
}

function safeStore(): Store | null {
  try { return globalThis.localStorage ?? null; } catch { return null; }
}
