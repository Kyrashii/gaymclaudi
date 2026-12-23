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
