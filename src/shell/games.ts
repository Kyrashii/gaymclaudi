import type { ImageMetadata } from 'astro';
import type { GameMeta } from '@kit/game';

const metas = import.meta.glob<{ default: GameMeta }>('/src/games/*/meta.ts', { eager: true });
const covers = import.meta.glob<{ default: ImageMetadata }>('/src/games/*/art/cover.png', { eager: true });

export interface Entry extends GameMeta { slug: string; coverUrl: string }

/** Every folder in src/games with a meta.ts, newest first. */
export const games: Entry[] = Object.entries(metas)
  .map(([path, m]) => {
    const slug = path.split('/')[3], cover = covers[`/src/games/${slug}/art/cover.png`];
    if (!cover) throw new Error(`Game "${slug}" has no art/cover.png`);
    return { slug, ...m.default, coverUrl: cover.default.src };
  })
  .sort((a, b) => b.added.localeCompare(a.added) || a.title.localeCompare(b.title, 'de'));

/** The shelves of the home page, from top to bottom. The icons are frames of src/shelf/art/zeichen.png in this order. */
export const SHELVES = [
  { id: 'abenteuer', name: 'Abenteuer', line: 'Auf große Reise gehen' },
  { id: 'knobeln', name: 'Knobeln', line: 'Köpfchen an, Zeit ist egal' },
  { id: 'gemuetlich', name: 'Gemütlich', line: 'Werkeln, sammeln, einrichten' },
  { id: 'flink', name: 'Flink', line: 'Für schnelle Daumen' },
  { id: 'taktik', name: 'Taktik', line: 'Pläne schmieden' },
  { id: 'neu', name: 'Neu', line: 'Frisch ausgepackt' },
].map((s, sign) => ({ ...s, sign, games: games.filter((g) => (g.shelf ?? 'neu') === s.id) })).filter((s) => s.games.length);
