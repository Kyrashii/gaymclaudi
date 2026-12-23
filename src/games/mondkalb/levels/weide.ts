import type { Sketch } from '../sim/parse';

export default [
  { name: '1-1', sun: 'e', par: 1, tip: 'Dein Kalb darf nur im Schatten laufen. Wisch oder tipp zum Laufen, dreh unten die Sonne.', map: `
.x...
.*...
...@3
.3...
` },
  { name: '1-2', sun: 'n', par: 5, map: `
..3*.
...3.
.ab..
..@a.
.x. .
` },
  { name: '1-3', sun: 's', par: 8, map: `
...@3
*....
.aab2
....2
....2
x..2.
` },
  { name: '1-4', sun: 'w', par: 7, map: `
.*.x.
..2..
.....
a.2a@
...b.
...2.
` },
  { name: '1-5', sun: 's', par: 8, map: `
.@*..1
.ab...
....a.
x~....
..3...
...3..
` },
  { name: '1-6', sun: 'e', par: 8, map: `
......
..2*..
@a...
..ba2x
......
~.....
` },
  { name: '1-7', sun: 'e', par: 12, map: `
.a....
 a.b..
..3...
....3.
...@2.
.~3...
x....*
` },
  { name: '1-8', sun: 'n', par: 10, map: `
..3...
.a....
..@b.3
22.a..
*..~ x
......
......
` },
  { name: '1-9', sun: 'e', par: 15, map: `
...2..3
@a.....
*x..b..
.. .a.3
...1...
...3~..
.... ..
` },
  { name: '1-10', sun: 's', par: 12, map: `
...3...
@~b....
....~2.
3*..a.x
.......
.....3.
.......
` },
  { name: '1-11', sun: 'e', par: 7, map: `
@3~.x
.*...
2ab.~
...2.
.....
.a...
` },
  { name: '1-12', sun: 'w', par: 7, map: `
~*2..
x...3
3....
..2ba
...a@
.....
` },
] satisfies Sketch[];
