import { hash2 } from '@kit/math';
import { RUNS, RUN_IDS } from './races';
import { Area, type Spec } from '../sim/area';

/** The valley in tiles. Drawn with a brush instead of letters: rivers and paths want curves. */
export const SIZE = 104;
type P = [number, number];

class Draft {
  g = Array.from({ length: SIZE }, () => Array<string>(SIZE).fill('.'));
  things: { x: number; y: number; s: Spec }[] = [];
  private taken = new Set<number>();
  private seed = 1;

  set(x: number, y: number, c: string) { if (x >= 0 && y >= 0 && x < SIZE && y < SIZE) this.g[y][x] = c; }
  rect(c: string, x0: number, y0: number, x1: number, y1: number) { for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) this.set(x, y, c); }
  /** Uneven oval. */
  blob(c: string, cx: number, cy: number, rx: number, ry: number, rough = 0.22, only?: string) {
    const s = this.seed++;
    for (let y = Math.floor(cy - ry - 2); y <= cy + ry + 2; y++) for (let x = Math.floor(cx - rx - 2); x <= cx + rx + 2; x++) {
      const a = Math.atan2(y - cy, x - cx), wob = 1 + rough * (Math.sin(a * 3 + s) * 0.5 + Math.sin(a * 5 + s * 2.3) * 0.35);
      if (Math.hypot((x - cx) / rx, (y - cy) / ry) < wob && (!only || only.includes(this.g[y]?.[x] ?? '\0'))) this.set(x, y, c);
    }
  }
  /** Brush stroke with round ends, `w` tiles wide. */
  line(c: string, pts: P[], w = 2, only?: string) {
    for (let i = 1; i < pts.length; i++) {
      const [ax, ay] = pts[i - 1], [bx, by] = pts[i], n = Math.ceil(Math.hypot(bx - ax, by - ay) * 3);
      for (let k = 0; k <= n; k++) {
        const x = ax + ((bx - ax) * k) / n, y = ay + ((by - ay) * k) / n;
        for (let j = -Math.ceil(w / 2); j <= Math.ceil(w / 2); j++) for (let q = -Math.ceil(w / 2); q <= Math.ceil(w / 2); q++) {
          const X = Math.round(x + q), Y = Math.round(y + j);
          if (Math.hypot(X - x, Y - y) <= w / 2 + 0.2 && (!only || only.includes(this.g[Y]?.[X] ?? '\0'))) this.set(X, Y, c);
        }
      }
    }
  }
  put(x: number, y: number, s: Spec, ground?: string) { this.things.push({ x, y, s }); this.taken.add(y * SIZE + x); if (ground) this.set(x, y, ground); }
  free(x: number, y: number) { return !this.taken.has(y * SIZE + x); }
  /** Several things of one kind. */
  each(s: Spec, ...at: P[]) { for (const [x, y] of at) this.put(x, y, s); }
  /** Sprinkles things on some ground, with room between them. */
  sow(s: Spec | ((n: number) => Spec), on: string, x0: number, y0: number, x1: number, y1: number, share: number, apart = 0) {
    const seed = this.seed++;
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
      if (!on.includes(this.g[y][x]) || !this.free(x, y) || hash2(x, y, seed) > share) continue;
      let ok = true;
      for (let j = -apart; j <= apart; j++) for (let i = -apart; i <= apart; i++) if (!this.free(x + i, y + j)) ok = false;
      if (ok) this.put(x, y, typeof s === 'function' ? s(hash2(x, y, seed + 50)) : s);
    }
  }
  /** House with its front door. `y` is the row of the door. */
  house(x: number, y: number, look: string, link: string, w = 3, h = 2) { this.rect('.', x - (w >> 1), y - h + 1, x + (w >> 1), y); this.put(x, y, { k: 'house', look, w, h }); for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) this.taken.add((y - j) * SIZE + x - (w >> 1) + i); this.put(x, y, { k: 'portal', link, look: 'tuer' }, ':'); this.keep(x - 1, y + 1, x + 1, y + 3); this.line(':', [[x, y + 1], [x, y + 2]], 1); }
  /** Dark hole in a rock. */
  cave(x: number, y: number, link: string, look = 'hoehle', rock = true) { if (rock) this.blob('#', x, y - 2, 3.4, 2.6, 0.1); this.rect('#', x - 2, y - 2, x + 2, y); this.put(x, y, { k: 'portal', link, look }, ':'); this.keep(x - 1, y + 1, x + 1, y + 2); const under = this.g[y + 3]?.[x] ?? '.'; for (let i = -1; i <= 1; i++) for (let j = 1; j < 3; j++) if (this.g[y + j][x + i] === '#') this.set(x + i, y + j, '#W~'.includes(under) ? ':' : under); }
  /** Leaves an area without scattered things. */
  keep(x0: number, y0: number, x1: number, y1: number) { for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) this.taken.add(y * SIZE + x); }
}

const foe = (f: Extract<Spec, { k: 'foe' }>['foe'], big = false): Spec => ({ k: 'foe', foe: f, big });
const sign = (text: string): Spec => ({ k: 'sign', text });

export function valley(): Area {
  const d = new Draft();

  /* ---------------- ground */
  // North: snow behind a wall of rock.
  d.rect('_', 0, 0, SIZE - 1, 30);
  d.rect('#', 0, 28, SIZE - 1, 33);
  for (let x = 0; x < SIZE; x += 6) { d.blob('#', x, 28, 5, 2.4, 0.4); d.blob('#', x + 3, 33, 4, 1.8, 0.4); }
  // West: the whispering woods.
  d.rect('W', 0, 34, 35, 74);
  // Hills of the mole.
  d.rect('#', 0, 72, 31, 76); for (let x = 2; x < 32; x += 5) d.blob('#', x, 77, 4, 1.6, 0.4);
  // East: a ridge, the lake, another ridge, the dunes.
  d.rect('#', 68, 33, 71, SIZE - 1); for (let y = 36; y < SIZE; y += 6) { d.blob('#', 68, y, 1.8, 4, 0.4); d.blob('#', 71, y + 3, 1.8, 3.4, 0.4); }
  d.rect('s', 72, 82, SIZE - 1, SIZE - 1);
  d.rect('#', 72, 78, SIZE - 1, 81); for (let x = 74; x < SIZE; x += 6) { d.blob('#', x, 78, 4, 1.6, 0.4); d.blob('#', x + 3, 82, 4, 1.6, 0.4); }
  // Hedge between the village and the linden meadow.
  d.line('W', [[34, 68], [44, 67], [50, 68]], 4); d.line('W', [[55, 68], [61, 67], [69, 68]], 4);
  // River on the west side of the village.
  d.line('~', [[33, 74], [34, 80], [33, 88], [34, 96], [33, 103]], 4.4);
  d.blob('~', 33, 73, 3, 2.4);

  // Rim of the world.
  for (let i = 0; i < SIZE; i += 3) {
    d.blob('#', i, 1, 3.4, 2.4, 0.4); d.blob(i < 34 || i > 70 ? '#' : 'W', i, SIZE - 2, 3.2, 2.6, 0.4);
    const c = i < 34 || i > 72 ? '#' : 'W'; d.blob(c, 1, i, 2.4, 3.2, 0.4); d.blob(i > 82 ? '#' : i > 33 ? 'W' : '#', SIZE - 2, i, 2.6, 3.2, 0.4);
  }

  /* ---------------- linden meadow */
  d.line(':', [[52, 82], [52, 74], [53, 66], [52, 58]], 2.4, '.W:');
  d.line(':', [[52, 58], [46, 56], [41, 52], [34, 50]], 2, '.W:');
  d.line(':', [[52, 58], [59, 57], [64, 55], [72, 54]], 2, '.W:#');
  d.line(':', [[45, 55], [43, 46], [46, 39], [52, 35]], 1.6, '.W:');
  d.blob(':', 52, 51, 4, 2.4);
  // The chasm in the north.
  d.rect('_', 49, 22, 55, 28); d.rect('O', 49, 29, 55, 33); d.rect(':', 50, 34, 54, 35);
  d.put(52, 27, { k: 'post' }); d.put(52, 36, { k: 'post' });
  // The Old Linden: her trunk blocks, her roots hold the last door.
  d.put(52, 47, { k: 'house', look: 'linde', w: 5, h: 3 }); d.put(52, 47, { k: 'portal', link: 'd4', look: 'wurzeltor' }, ':');
  for (let y = 42; y <= 52; y++) for (let x = 45; x <= 59; x++) { const r = Math.hypot((x - 52) / 1.25, y - 47); if (r > 4.0 && r < 5.2) d.put(x, y, { k: 'thorn' }); }
  d.keep(47, 43, 57, 51);
  d.put(56, 55, sign('Hier steht die Alte Linde. Seit ihr Herz fort ist, lässt sie niemanden mehr durch.'));
  d.put(47, 59, { k: 'npc', who: 'dornkind' }); d.keep(42, 55, 49, 61); d.put(44, 57, { k: 'portal', link: 'd5', look: 'ranke' });
  d.blob('~', 61, 41, 4.4, 3); d.rect('.', 60, 41, 62, 41); d.put(61, 41, { k: 'chest', gives: 'pin:donner' }); d.blob('w', 41, 61, 3.2, 2);
  d.put(60, 61, { k: 'hole', name: 'Lindenwiese' });

  /* ---------------- woods */
  const W = 'W.fw:';
  d.line('f', [[34, 50], [29, 49], [25, 52], [20, 51]], 4, W); d.blob('f', 19, 52, 5, 4, 0.2, W);
  d.line('f', [[20, 50], [22, 44], [27, 40], [31, 41]], 3, W); d.blob('f', 29, 40, 4, 2.6, 0.2, W);
  d.line('f', [[17, 54], [15, 60], [20, 64], [27, 62], [30, 58]], 3, W); d.blob('f', 28, 60, 4, 3, 0.2, W);
  d.line('f', [[15, 60], [8, 62], [7, 67]], 3, W); d.blob('f', 8, 67, 4, 2.8, 0.2, W);
  d.line('f', [[16, 51], [10, 50], [8, 46]], 3, W); d.blob('f', 9, 44, 5.5, 4.4, 0.15, W);
  d.line('f', [[27, 62], [27, 68], [22, 69]], 2.4, W); d.blob('f', 20, 69, 3.4, 2, 0.2, W);
  d.line(':', [[36, 50], [29, 49], [25, 52], [20, 51], [16, 51], [10, 50], [9, 45]], 1.4, 'f.:W');
  d.blob('w', 13, 63, 2.4, 1.6, 0.2, 'f');
  d.cave(9, 41, 'd1', 'stumpf', false); d.rect('W', 6, 38, 12, 40); d.keep(6, 42, 12, 44);
  d.cave(29, 38, 'innen:q');
  d.put(23, 54, sign('Flüsterwald. Folge dem Pfad nach Westen, dann hörst du die Wurzeln.'));
  d.put(16, 49, { k: 'hole', name: 'Flüsterwald' });
  d.put(8, 68, { k: 'npc', who: 'moosmutter' });
  d.put(31, 40, { k: 'moos' }); d.put(20, 70, { k: 'leaf' }); d.each({ k: 'bush' }, [24, 68], [24, 69], [24, 70], [27, 65], [26, 65], [28, 65]);
  d.each({ k: 'bush', moos: true }, [30, 61], [5, 45]);

  /* ---------------- village */
  d.line(':', [[42, 82], [52, 83], [62, 82]], 2); d.line(':', [[52, 83], [52, 94]], 2); d.line(':', [[43, 95], [52, 94], [61, 94]], 1.8); d.blob(':', 52, 84, 4, 3);
  d.line(':', [[43, 88], [37, 88]], 1.6); d.line(':', [[43, 95], [42, 88], [42, 82]], 1.6);
  d.house(42, 79, 'haus-pilz', 'innen:o'); d.house(62, 79, 'haus-schnecke', 'innen:s'); d.house(43, 92, 'haus-eichel', 'innen:k'); d.house(61, 91, 'haus-stiefel', 'innen:n');
  d.put(52, 84, { k: 'deco', look: 'brunnen', solid: true }); d.put(48, 90, { k: 'hole', name: 'Haselgrund' });
  d.put(55, 80, sign('Haselgrund. Norden: Alte Linde. Westen: Fluss. Osten: Felsen, Felsen, Felsen.'));
  d.put(48, 85, { k: 'npc', who: 'stups' }); d.put(57, 87, { k: 'npc', who: 'biene' });
  d.blob('~', 63, 98, 4, 2.6); d.rect('.', 63, 98, 65, 98); d.put(64, 98, { k: 'chest', gives: 'taler:50' }); d.put(53, 88, { k: 'npc', who: 'gossel' }); d.blob('w', 60, 97, 2, 1.4, 0.2, '.');
  d.each({ k: 'deco', look: 'zaun', solid: true }, [38, 81], [39, 81], [45, 81], [46, 81], [58, 81], [59, 81], [65, 81], [66, 81], [46, 94], [47, 94], [57, 93], [58, 93]);
  d.each({ k: 'deco', look: 'laterne', solid: true }, [49, 81], [55, 86], [46, 87]);
  // Vegetable patch behind the pond.
  d.rect('s', 37, 98, 44, 101); d.each({ k: 'deco', look: 'kohl', solid: true }, [38, 99], [40, 99], [42, 99], [44, 99], [38, 101], [40, 101], [44, 101]); d.put(42, 101, { k: 'bush', moos: true });
  d.put(65, 74, { k: 'chest', gives: 'taler:20' }); d.each({ k: 'bush' }, [64, 74], [66, 74], [64, 75], [65, 75], [66, 75]);
  // Bell on the far bank: only the wing reaches it.
  d.rect('.', 28, 85, 30, 91); d.put(30, 87, { k: 'bell', opens: '31,88,35,89' }); d.put(37, 86, sign('Die Brücke liegt unten. Wer drüben ist, läutet die Glocke. (Und wer hier ist, hat Pech.)'));
  d.rect('.', 36, 85, 38, 91);

  /* ---------------- mole hills */
  d.line(':', [[31, 88], [24, 88], [18, 90], [12, 88]], 1.8, '.:');
  d.cave(12, 85, 'innen:m'); d.cave(23, 97, 'innen:r');
  d.put(19, 87, { k: 'hole', name: 'Buddelhügel' }); d.put(15, 88, sign('BUDDEL. Löcher aller Art. Bitte laut klopfen, ich sprenge gerade.'));
  d.blob('#', 7, 95, 3, 2.4); d.each({ k: 'boulder' }, [10, 95], [10, 96], [10, 94]); d.line('#', [[4, 91], [10, 92]], 1.4); d.line('#', [[10, 98], [10, 101]], 1.6); d.rect('.', 5, 97, 9, 100); d.each({ k: 'boulder' }, [10, 97]); d.put(6, 99, { k: 'leaf' }); d.set(10, 94, '.'); d.set(10, 95, '.'); d.set(10, 96, '.'); d.set(10, 97, '.'); d.line('.', [[9, 97], [12, 97]], 1.2);
  d.put(28, 80, { k: 'boulder', moos: true }); d.put(4, 86, { k: 'bush', moos: true }); d.put(28, 97, { k: 'moos' });

  /* ---------------- lake */
  d.each({ k: 'boulder' }, [69, 54], [69, 55], [69, 53], [70, 54], [70, 53], [70, 55]); d.set(69, 53, ':'); d.set(70, 53, ':'); d.set(69, 55, ':'); d.set(70, 55, ':');
  d.blob('~', 87, 54, 12.5, 12, 0.16); d.blob('.', 87, 53, 5.4, 4.2, 0.1); d.blob('w', 77, 70, 4, 3); d.blob('w', 97, 71, 3, 3); d.blob('s', 79, 45, 3, 3, 0.2, '.');
  d.line(':', [[72, 54], [74, 60], [80, 69], [87, 69]], 1.8, '.w:s'); d.line('=', [[87, 68], [87, 57]], 1.4, '~='); d.rect(':', 86, 55, 88, 56);
  d.house(87, 53, 'muehle', 'd2', 5, 3);
  d.put(75, 66, { k: 'hole', name: 'Spiegelsee' }); d.put(90, 70, { k: 'npc', who: 'frosch' });
  d.put(84, 70, sign('Tropfenmühle. Betreten auf eigene Gefahr. Der Müller ist jetzt eine Krabbe.'));
  // The frog's hat drifts on an islet, and a post waits there for later.
  d.blob('.', 97, 47, 2.2, 1.8, 0); d.put(97, 46, { k: 'post' }); d.put(98, 48, { k: 'chest', gives: 'hut' }); d.blob('.', 97, 56, 1.8, 1.4, 0); d.put(97, 55, { k: 'post' }); d.put(99, 63, { k: 'post' }); d.blob('.', 99, 64, 2, 2, 0);
  d.blob('.', 76, 40, 4, 3, 0.2, '~'); d.cave(75, 38, 'innen:z'); d.put(82, 39, { k: 'moos' }); d.put(97, 74, { k: 'bush', moos: true }); d.put(73, 74, { k: 'leaf' }); d.each({ k: 'boulder' }, [74, 74], [73, 73], [74, 73], [73, 75], [74, 75]);
  // Way down to the dunes.
  d.rect('s', 93, 77, 95, 83); d.each({ k: 'boulder' }, [93, 80], [94, 80], [95, 80]);

  /* ---------------- dunes */
  d.blob('~', 100, 92, 4, 5); d.blob('.', 80, 98, 5, 3); d.cave(82, 88, 'innen:v');
  d.put(95, 86, sign('Dünen. Vorsicht: Unter jedem Hügel schläft jemand.'));
  d.rect('O', 72, 94, 72, 94); d.rect('.', 67, 94, 74, 96); d.rect('O', 68, 94, 71, 96); d.put(74, 95, { k: 'post' }); d.put(66, 95, { k: 'post' });
  d.put(77, 98, { k: 'moos' }); d.put(96, 97, { k: 'boulder', moos: true }); d.put(75, 85, { k: 'chest', gives: 'pin:zucker' }); d.put(88, 97, { k: 'hole', name: 'Dünen' });

  /* ---------------- snow */
  d.line(':', [[52, 27], [52, 21], [47, 17], [52, 12], [52, 9]], 1.8, '_:');
  d.blob('e', 28, 15, 8, 5, 0.2, '_'); d.blob('e', 68, 16, 6, 4, 0.2, '_'); d.blob('#', 40, 18, 3, 4); d.blob('#', 62, 9, 4, 3); d.blob('#', 88, 20, 5, 3.4); d.blob('#', 12, 21, 4, 3);
  d.cave(52, 7, 'd3', 'eistor'); d.cave(17, 9, 'innen:w'); d.cave(32, 24, 'innen:y'); d.house(82, 13, 'sternwarte', 'innen:u');
  d.put(56, 24, { k: 'hole', name: 'Schneepass' }); d.put(49, 24, sign('Norden: Frostkammer. Osten: Sternwarte. Bitte Mütze aufsetzen.'));
  d.put(28, 15, { k: 'leaf' }); d.each({ k: 'ice' }, [27, 14], [28, 14], [29, 14], [27, 15], [29, 15], [27, 16], [28, 16], [29, 16]);
  d.put(97, 9, { k: 'moos' }); d.put(6, 14, { k: 'moos' }); d.put(95, 24, { k: 'chest', gives: 'pin:stachel' }); d.put(71, 24, { k: 'boulder', moos: true });

  /* ---------------- fireflies come out at night, the race posts stand all day */
  d.each({ k: 'glow' }, [47, 99], [40, 85], [58, 75], [40, 63], [64, 50], [25, 60], [10, 65], [8, 90], [26, 88], [74, 71], [92, 95], [44, 12]);
  for (const id of RUN_IDS) { const [x, y] = RUNS[id].start; d.put(x, y - 1, { k: 'start', run: id }); d.keep(x - 1, y, x + 1, y + 1); for (const [gx, gy] of RUNS[id].gates) d.keep(gx - 1, gy - 1, gx + 1, gy + 1); }

  /* ---------------- who lives where */
  d.each(foe('tropf'), [45, 63], [59, 64], [42, 47], [60, 50], [41, 58], [63, 60], [40, 72], [48, 72], [58, 73]);
  d.each(foe('distel'), [40, 42], [57, 38], [64, 46]);
  d.each(foe('tropf'), [26, 52], [19, 54], [22, 47], [17, 60]); d.each(foe('blume'), [28, 42], [22, 64], [12, 47]); d.each(foe('distel'), [21, 53], [28, 58], [9, 63]); d.each(foe('kaefer'), [12, 50]);
  d.each(foe('assel'), [16, 93], [25, 92]); d.each(foe('distel'), [21, 84], [8, 89], [27, 95]); d.each(foe('blume'), [16, 82]); d.each(foe('tropf'), [26, 85], [18, 98]);
  d.each(foe('krabbe'), [77, 47], [80, 67], [95, 68], [92, 73], [80, 73], [85, 74]); d.each(foe('fledder'), [76, 58], [98, 66], [80, 41]); d.each(foe('tropf'), [77, 70], [97, 72]);
  d.each(foe('krabbe'), [90, 88], [92, 97], [84, 95]); d.each(foe('assel'), [78, 91], [87, 92], [95, 91]); d.each(foe('blume'), [77, 97]);
  d.each(foe('flocke'), [45, 22], [58, 16], [34, 12], [22, 18], [70, 20], [76, 10], [90, 12], [94, 16]); d.each(foe('assel'), [24, 10], [66, 22], [86, 26], [8, 10]); d.each(foe('fledder'), [36, 25], [10, 25], [78, 22]);

  /* ---------------- plants and pebbles */
  d.keep(49, 78, 55, 88); d.keep(50, 60, 55, 77);
  const wood = (n: number): Spec => ({ k: 'tree', look: n > 0.7 ? 'baum-rosa' : n > 0.35 ? 'baum-hell' : 'baum' });
  d.sow(wood, '.', 36, 35, 67, 65, 0.035, 2); d.sow(wood, '.', 36, 70, 67, 101, 0.05, 2); d.sow(wood, '.', 3, 78, 31, 101, 0.04, 2); d.sow((n) => ({ k: 'tree', look: n > 0.5 ? 'weide' : 'baum-hell' }), '.', 72, 34, 101, 77, 0.045, 2);
  d.sow({ k: 'tree', look: 'tanne-schnee' }, '_', 3, 3, 101, 27, 0.07, 1); d.sow({ k: 'tree', look: 'palme' }, 's', 73, 83, 101, 101, 0.04, 2);
  d.sow({ k: 'bush' }, '.f', 3, 34, 101, 101, 0.035, 0); d.sow({ k: 'grass' }, '.f', 3, 34, 101, 101, 0.09, 0);
  d.sow((n) => ({ k: 'deco', look: n > 0.75 ? 'blume-rot' : n > 0.5 ? 'blume-blau' : n > 0.25 ? 'blume-gelb' : 'klee' }), '.', 3, 34, 101, 101, 0.1, 0);
  d.sow((n) => ({ k: 'deco', look: n > 0.6 ? 'pilz' : n > 0.3 ? 'farn' : 'klee' }), 'f', 3, 34, 35, 72, 0.12, 0);
  d.sow((n) => ({ k: 'deco', look: n > 0.5 ? 'schilf' : 'seerose' }), 'w', 3, 34, 101, 101, 0.3, 0);
  d.sow((n) => ({ k: 'deco', look: n > 0.5 ? 'muschel' : 'kaktus', solid: n <= 0.5 }), 's', 73, 83, 101, 101, 0.03, 1);
  d.sow((n) => ({ k: 'deco', look: n > 0.5 ? 'schneehaufen' : 'schneegras' }), '_', 3, 3, 101, 27, 0.04, 1);

  const a = new Area('welt', 'Das Tal', 'welt', SIZE, SIZE, [{ key: 'welt', x0: 0, y0: 0, x1: SIZE, y1: SIZE, def: null }]);
  for (let y = 0; y < SIZE; y++) for (let x = 0; x < SIZE; x++) a.ground[y][x] = d.g[y][x];
  const lost: string[] = [];
  for (const t of d.things) { if (a.wall(t.x, t.y) || (a.water(t.x, t.y) && t.s.k !== 'post')) { if (t.s.k !== 'foe' && t.s.k !== 'thorn') lost.push(`${JSON.stringify(t.s)} at ${t.x},${t.y} in ${a.g(t.x, t.y)}`); a.ground[t.y][t.x] = '.'; } a.add(t.x, t.y, t.s); }
  if (lost.length) throw new Error(`valley: ${lost.join('; ')}`);
  return a;
}

/** Name of the region for the banner. */
export function regionAt(tx: number, ty: number): string {
  if (ty < 31) return 'Schneegipfel';
  if (tx > 70) return ty > 80 ? 'Dünen' : 'Spiegelsee';
  if (tx < 35) return ty > 74 ? 'Buddelhügel' : 'Flüsterwald';
  return ty > 68 ? 'Haselgrund' : 'Lindenwiese';
}
