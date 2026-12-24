import type { Sketch } from '../sim/parse';

export default [
  { name: 'Sonnenkatze', sun: 's', par: 1, tip: 'Dreht sich die Sonne, läuft eine Katze im Schatten auf sie zu, bis sie wieder im Licht liegt.', map: `
.x@2.
.*...
c.2..
` },
  { name: 'Katzensprung', sun: 's', par: 2, map: `
.2..
2.@.
x.3.
.*..
..c.
` },
  { name: 'Schnurrgerade', sun: 's', par: 2, map: `
..3..
@c..3
2*.x.
` },
  { name: 'Samtpfoten', sun: 'w', par: 5, map: `
*....
.c.3.
3.@.3
...c.
.2.2x
..2..
` },
  { name: 'Auf leisen Pfoten', sun: 'n', par: 5, map: `
.3...
c.*3.
.@...
c.2..
x1...
` },
  { name: 'Kater Mittag', sun: 'n', par: 7, map: `
.2.x*
....3
c.2.@
1....
.c.2.
..3..
` },
  { name: 'Fellknäuel', sun: 'e', par: 7, map: `
.....*
..ff..
.2.@.2
..2.c.
.....x
....21
` },
  { name: 'Katzenwäsche', sun: 'e', par: 7, map: `
..2*.
..~3.
.2...
..@.2
.x1c.
.....
` },
  { name: 'Neun Leben', sun: 'e', par: 8, map: `
......
.*2...
...1..
2...x2
@2c...
f.....
..22..
` },
  { name: 'Miezenmarsch', sun: 'w', par: 9, map: `
...x...
....2..
...2@..
..c....
....2.*
..2..2.
.......
` },
  { name: 'Katzentreppe', sun: 'e', par: 10, map: `
.......
.....*.
.x.3...
3....2.
..3~.2.
.2..c..
..2.@.3
. ..3..
` },
  { name: 'Alles für die Katz', sun: 'n', par: 12, map: `
...*...
.....2.
x..2..2
c22.a@.
.......
2....2.
.......
.......
` },
] satisfies Sketch[];
