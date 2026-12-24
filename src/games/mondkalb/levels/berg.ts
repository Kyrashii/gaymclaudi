import type { Sketch } from '../sim/parse';

export default [
  { name: 'Wolkenkissen', sun: 's', par: 1, clouds: [[2, 1]], tip: 'Unter einer Wolke ist es schattig. Dreht sich die Sonne, treibt die Wolke von ihr weg.', map: `
.....
..@..
.2...
*x..3
..3..
` },
  { name: 'Pustekuchen', sun: 'n', par: 2, clouds: [[0, 1]], map: `
.x.2
3...
.*2@
....
` },
  { name: 'Schäfchenwolke', sun: 'e', par: 3, clouds: [[0, 1]], map: `
.2...
.@.3.
..2.*
...x.
` },
  { name: 'Rückenwind', sun: 'w', par: 4, clouds: [[0, 1]], map: `
.3..
..x.
2@..
..1.
2*..
` },
  { name: 'Heiter bis wolkig', sun: 'w', par: 5, clouds: [[1, 2]], map: `
.*.2.
.2@.2
.....
..2..
..x..
` },
  { name: 'Luftschloss', sun: 's', par: 7, clouds: [[1, 1], [4, 5]], map: `
.@.*.
.2..2
x....
..3..
.....
.....
` },
  { name: 'Wetterfrosch', sun: 'e', par: 7, clouds: [[2, 3]], map: `
..3..
..@.2
...*.
.3...
..3..
.x...
` },
  { name: 'Zugvogel', sun: 's', par: 7, clouds: [[0, 1], [4, 4]], map: `
.....
2..@.
...2.
..2x.
*....
.....
` },
  { name: 'Aus allen Wolken', sun: 's', par: 8, clouds: [[0, 4], [3, 3]], map: `
......
x.*...
......
......
.2.@2.
...2..
` },
  { name: 'Wolkenkuckucksheim', sun: 'n', par: 10, clouds: [[0, 2], [4, 6]], map: `
......
*.....
...2..
x..@..
.2..2.
...1..
......
` },
  { name: 'Durchzug', sun: 's', par: 10, clouds: [[1, 5]], map: `
.....2
..22.x
.~...2
2.....
.2....
.@a..*
......
` },
  { name: 'Gipfelglück', sun: 'n', par: 12, clouds: [[2, 5], [0, 1]], map: `
....x
...2.
...@.
.2...
.*1..
.....
` },
] satisfies Sketch[];
