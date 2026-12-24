import type { Sketch } from '../sim/parse';

export default [
  { name: 'Erster Schatten', sun: 'e', par: 1, tip: 'Dein Kalb darf nur im Schatten laufen. Wisch oder tipp zum Laufen, dreh unten die Sonne.', map: `
.x...
.*...
...@3
.3...
` },
  { name: 'Einmal rum', sun: 'w', par: 2, tip: 'Bäume werfen lange Schatten, Steine kurze. Der Klee ist ein Extra.', map: `
.x.3
....
2..*
.2@.
` },
  { name: 'Halber Apfel', sun: 's', par: 2, map: `
*.3..
.@...
...2.
.3.x.
` },
  { name: 'Kurz vor Mittag', sun: 'e', par: 3, map: `
..@3.
.2...
...x.
..3.*
.....
` },
  { name: 'Apfelpause', sun: 'w', par: 5, map: `
.....
3.@.3
..2..
..x..
...3.
.3*..
` },
  { name: 'Kreuz und Kuh', sun: 'e', par: 6, map: `
.3x..2
....3.
*2....
..2...
...@2.
...2..
` },
  { name: 'Obstsalat', sun: 'n', par: 7, map: `
.....
.x3..
....2
2....
*2.2@
....3
` },
  { name: 'Drei Ecken weiter', sun: 'e', par: 8, map: `
.3x...
......
...3..
3.2...
2.....
*.3...
.2.@3.
` },
  { name: 'Kuhle Stelle', sun: 'w', par: 9, map: `
..x....
..2.3@.
.3....2
...2.2.
.2.....
3......
*......
` },
  { name: 'Wanderkuh', sun: 'w', par: 10, map: `
...3.x.
....3..
*......
.3@.3..
...13.3
3......
......3
.....3.
` },
  { name: 'Rund um den Stamm', sun: 's', par: 11, map: `
.2*....
2.1..2.
....2..
.3...@.
...3~.2
....x2.
3......
` },
  { name: 'Bis zum Kern', sun: 'e', par: 12, map: `
....2*.
.32....
2.....2
..12.2.
.@1....
....2x.
2..2...
.2.....
` },
] satisfies Sketch[];
