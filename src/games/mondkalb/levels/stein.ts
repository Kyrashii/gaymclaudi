import type { Sketch } from '../sim/parse';

export default [
  { name: 'Sesam', sun: 'e', par: 1, tip: 'Die Sonnenrune will Licht. Sind alle Runen zufrieden, geht das Tor auf.', map: `
x=2..
1@s.3
..*..
.3...
` },
  { name: 'Mondschlüssel', sun: 'e', par: 2, tip: 'Die Mondrune will Schatten.', map: `
*..3.
.....
.3m@2
..3=x
` },
  { name: 'Licht aus, Tor auf', sun: 'w', par: 3, map: `
.....
.3x..
2@=2s
..2..
.. *.
` },
  { name: 'Steinalt', sun: 'n', par: 4, map: `
...3..
x..=3.
2.1@..
..s2.*
` },
  { name: 'Tür und Tor', sun: 'e', par: 5, map: `
.*2x.
.....
2=..3
.@~3.
s3...
.....
` },
  { name: 'Runenrätsel', sun: 's', par: 6, map: `
...x..
..=.2.
*~.3@.
.3s.=.
..3.2.
......
` },
  { name: 'Zwei Meinungen', sun: 'n', par: 8, map: `
...x..
....s2
3.*1.3
..=3..
@2..2.
 .2...
......
` },
  { name: 'Wackelstein', sun: 's', par: 7, map: `
 @m.x
.ba.*
...3=
..2..
.a...
.....
` },
  { name: 'Torschlusspanik', sun: 'n', par: 9, map: `
m2*2..
2.....
..2@..
..=2..
.1....
..2.x.
......
` },
  { name: 'Runde Sache', sun: 'e', par: 8, map: `
......
 ..2..
..a..2
.b.@3.
.a...s
.. ...
..2x=*
` },
  { name: 'Schwellenangst', sun: 'w', par: 9, map: `
1@..2..
.13...*
...2.3.
..x2=.3
....~..
..2...2
....3.s
` },
  { name: 'Der letzte Riegel', sun: 's', par: 13, map: `
.......
.b..a..
*1...@.
=.2a..2
.x...3.
...3.m.
.......
.......
` },
] satisfies Sketch[];
