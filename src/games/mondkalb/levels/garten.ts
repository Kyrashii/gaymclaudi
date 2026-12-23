import type { Sketch } from '../sim/parse';

export default [
  { name: 'Keimzelle', sun: 's', par: 1, tip: 'Bei jeder Bewegung der Sonne wächst eine Bohne im Licht. Ihr Schatten wächst mit.', map: `
.o.@
.x.3
..2.
.*..
` },
  { name: 'Nicht die Bohne', sun: 's', par: 2, map: `
.@x..
.....
2.o..
.3.*.
` },
  { name: 'Bohnenstange', sun: 'w', par: 3, map: `
....x
...2@
.*2.o
` },
  { name: 'Wachstumsschub', sun: 'w', par: 5, map: `
..x..
.2.@.
3.o..
.o..*
..2..
` },
  { name: 'Grüner Daumen', sun: 'e', par: 6, map: `
..*..
.....
.@13.
.2o.x
..2..
.....
` },
  { name: 'Hochbeet', sun: 'n', par: 7, map: `
.....
...2*
..~2.
..2@.
x.ao2
.....
` },
  { name: 'Blaue Bohnen', sun: 'e', par: 7, map: `
*....
.....
..1.x
3.o..
.@o.3
.3..2
` },
  { name: 'Rankenwerk', sun: 'e', par: 8, map: `
1.....
of....
.@1...
fo..x.
......
.*....
` },
  { name: 'Bohnenkaffee', sun: 'n', par: 8, map: `
..x3.
.....
*1o@.
.2.o.
..3..
.....
` },
  { name: 'Ungeduldige Bohnen', sun: 'w', par: 9, map: `
.....x
......
2.2o..
.....3
....a@
....*
` },
  { name: 'Gemüsetheater', sun: 'n', par: 10, map: `
......
2.....
of....
@f.~x.
o.~2..
....o.
...*..
` },
  { name: 'Hans im Glück', sun: 'e', par: 12, map: `
..x2...
 ......
2o.o..*
.21@3..
..o2.~.
..1....
.......
` },
] satisfies Sketch[];
