import type { Sketch } from '../sim/parse';

export default [
  { name: 'Spieglein, Spieglein', sun: 's', par: 2, tip: 'Ein Kristall im Licht wirft einen Strahl um die Ecke. Wo der Strahl hinfällt, ist es sonnenhell.', map: `
..3..
.@.3.
.Zx..
..2.*
` },
  { name: 'Um die Ecke', sun: 's', par: 2, map: `
..2..
..@3.
Z.x..
..2.*
` },
  { name: 'Lichtblick', sun: 'n', par: 2, tip: 'So ein Strahl kann auch eine Sonnenrune wecken.', map: `
x....
=2...
.@.3.
3s..N
.1.*.
` },
  { name: 'Glasklar', sun: 'e', par: 3, map: `
*...x
..3.=
3...3
Z..s.
.@.2.
` },
  { name: 'Blendend', sun: 'n', par: 5, map: `
..3..
*...3
2...@
.Nx3.
....2
` },
  { name: 'Strahlemann', sun: 'w', par: 4, map: `
..2=x
.2..~
2@s.2
.....
..*3.
..Z..
` },
  { name: 'Lampenfieber', sun: 's', par: 6, map: `
.....x
.2sN3=
.@3...
.....3
.2.*..
......
` },
  { name: 'Seegang', sun: 'w', par: 8, map: `
N*...
.....
Na@x.
2.b..
 ...2
...2.
` },
  { name: 'Leuchtturmwärter', sun: 'n', par: 6, map: `
x~*...
=2..2.
..2.~.
3...@1
.Z.s..
...32.
` },
  { name: 'Hafenrundfahrt', sun: 'n', par: 8, map: `
......
.....*
..N2..
...@.2
.2.b..
..2...
...x..
` },
  { name: 'Kristallklar bis wolkig', sun: 's', par: 10, clouds: [[0, 4]], map: `
*.....
.2@.x.
...Z..
2.2...
......
.3....
` },
  { name: 'Der große Spiegel', sun: 'w', par: 11, map: `
.*.....
.2@.b..
.2a.2..
.Z.....
.......
.x.....
.......
` },
] satisfies Sketch[];
