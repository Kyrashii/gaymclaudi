import type { GameMeta } from '@kit/game';

export default {
  title: 'Purzelwerk',
  tagline: 'Ein Igel, eine Schublade und lauter Unfug',
  shelf: 'knobeln', genre: 'Maschinen basteln',
  about: 'Purzel rollt sich zusammen und purzelt los, den Rest baust du: Bretter, Hüpfpilze, Wippen, Raupen, Frösche und Seifenblasen bringen ihn ins warme Laubnest. In den Riesenmaschinen schubst ihn sogar der Kuckuck. Unterwegs bleiben Beeren an seinen Stacheln hängen. Im Bastelzimmer baust du eigene Maschinen und schickst sie Freunden.',
  added: '2026-12-24',
  colors: { night: '#3b2a4a', glow: '#ffc83d' },
  facts: ['84 Maschinen in 7 Welten', 'Jeden Tag eine neue Maschine', 'Eigene Maschinen bauen und teilen', '14 Riesenmaschinen, doppelt so hoch'],
  cover: { frames: 6, fps: 7 },
  view: { short: 270 },
} satisfies GameMeta;
