import type { Sketch } from '../sim/parse';

export default [
  { name: 'Sesam', sun: 'e', par: 1, tip: 'Die Sonnenrune will Licht. Sind alle Runen zufrieden, geht das Tor auf.', map: `
x=2..
1@s.3
..*..
.3...
` },
  { name: 'Mondschlüssel', sun: 'n', par: 2, tip: 'Die Mondrune will Schatten.', map: `
..3..
*.x2m
3..=.
..2@.
` },
  { name: 'Licht aus, Tor auf', sun: 's', par: 3, map: `
.2...
3.=@.
..x2m
.....
.*3..
` },
  { name: 'Steinalt', sun: 'n', par: 4, map: `
...3..
x..=3.
2.1@..
..s2.*
` },
  { name: 'Tür und Tor', sun: 's', par: 5, map: `
xs2..
..=3.
.1..@
..2..
.....
.*..3
` },
  { name: 'Runenrätsel', sun: 'e', par: 6, map: `
.@2..
3...*
..=1.
.3.m3
..2x.
.....
` },
  { name: 'Zwei Meinungen', sun: 'w', par: 7, map: `
..2.@2
.m2=3*
.2....
...2..
....2.
...x..
` },
  { name: 'Wackelstein', sun: 's', par: 7, map: `
 @m.x
.ba.*
...3=
..2..
.a...
.....
` },
  { name: 'Torschlusspanik', sun: 'w', par: 8, map: `
.s2*.
...x2
2.=2@
..~..
.2...
f.f..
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
  { name: 'Schwellenangst', sun: 'e', par: 10, map: `
*3.@.2
..32..
.....2
...22.
.2=.s.
..2~..
...2.x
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
