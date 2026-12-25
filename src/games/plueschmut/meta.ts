import type { GameMeta } from '@kit/game';

export default {
  title: 'Plüschmut',
  tagline: 'Ein Kuscheltier kartet sich zurück ins Bett',
  shelf: 'taktik', genre: 'Kartenspiel',
  about: 'Wäscheschacht statt Kuscheldecke: Vier Stofftiere wollen heim. Bau dir Karte für Karte ein Deck, such deinen Weg über die Flickendecke und nimm es mit Waschmaschine, Badewanne, Staubsauger und dem Ding unterm Bett auf.',
  added: '2026-12-23',
  colors: { night: '#2a1f3d', glow: '#ffb86b' },
  facts: ['Über 120 Karten', 'Vier Kuscheltiere, vier Spielweisen', 'Pausiert jederzeit, auch mitten im Kampf'],
  cover: { frames: 6, fps: 6 },
  view: { short: 216 },
} satisfies GameMeta;
