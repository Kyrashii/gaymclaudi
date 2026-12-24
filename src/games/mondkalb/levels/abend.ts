import type { Sketch } from '../sim/parse';

export default [
  { name: 'Goldene Stunde', sun: 'e', par: 1, dusk: true, tip: 'Abends kannst du die Sonne auch senken. Dann sind alle Schatten doppelt so lang.', map: `
.2.*.
1....
x@1..
` },
  { name: 'Tiefstapler', sun: 's', par: 2, dusk: true, map: `
.....
@..x2
2...*
...1.
` },
  { name: 'Lange Beine', sun: 'e', par: 3, dusk: true, map: `
.....
.....
2....
*..1.
.@1.x
` },
  { name: 'Abendrot', sun: 's', par: 5, dusk: true, map: `
2....
....2
..1@.
..x.*
...2.
` },
  { name: 'Feierabend', sun: 's', par: 7, dusk: true, low: true, map: `
21x..
.....
.f~1.
2.1*.
.@...
.1...
` },
  { name: 'Schlummerlicht', sun: 's', par: 8, dusk: true, map: `
.1*.x.
1.1...
.@....
.1....
..a..2
......
..21..
` },
  { name: 'Gutenachtkuss', sun: 'e', par: 7, dusk: true, map: `
.11..
.c@1.
*..1.
 c...
..1..
x2...
` },
  { name: 'Sandmann', sun: 's', par: 8, clouds: [[0, 2]], dusk: true, low: true, map: `
..1@..
*..1..
.1....
...11.
.x....
......
` },
  { name: 'Letztes Licht', sun: 's', par: 8, dusk: true, low: true, map: `
2f...*
...1..
.2....
@~...2
1.fx..
....1.
` },
  { name: 'Blaue Stunde', sun: 'n', par: 10, dusk: true, map: `
..1...
..*...
..o.1.
...1.1
...@1o
x~..o1
.1..1.
` },
  { name: 'Sternenleiter', sun: 'w', par: 10, dusk: true, map: `
.......
..1.1..
.......
1@a.f..
...ff..
*.x.. .
.......
` },
  { name: 'Heimwärts', sun: 'e', par: 12, dusk: true, map: `
.....2.
.11....
@1..1..
....~1.
21.....
...1~.x
...*..1
.....2.
` },
] satisfies Sketch[];
