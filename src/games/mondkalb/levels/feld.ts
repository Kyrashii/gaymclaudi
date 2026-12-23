import type { Sketch } from '../sim/parse';

export default [
  { name: 'Duck dich, Blume', sun: 'n', par: 1, tip: 'Im Licht steht die Sonnenblume hoch. Im Schatten duckt sie sich und du kannst drüberlaufen.', map: `
.....
.x2..
.f.2*
...@.
` },
  { name: 'Kopf runter', sun: 'e', par: 2, map: `
.@.2.
.2f..
*.fx.
` },
  { name: 'Gelber Vorhang', sun: 'e', par: 3, map: `
*2@f.
..2..
.x...
` },
  { name: 'Blütezeit', sun: 'e', par: 5, map: `
..x..
2....
3f~.*
..3..
.f.@2
` },
  { name: 'Durch die Blume', sun: 'w', par: 5, map: `
2f*..
...2.
.2@.2
x....
2....
` },
  { name: 'Kerngeschäft', sun: 'e', par: 7, map: `
x....
2....
2f..*
..f..
.a@.f
..2..
` },
  { name: 'Blumige Worte', sun: 'e', par: 8, map: `
....@f
...~2.
.2...f
*f.f..
..2...
2x....
` },
  { name: 'Sonnenklar', sun: 'e', par: 7, map: `
..2..
2.@.f
...2.
x.a.f
 *...
.2...
` },
  { name: 'Blattgeflüster', sun: 'e', par: 8, map: `
1x....
..@.2.
...f~2
...af.
..f...
....2*
` },
  { name: 'Feldversuch', sun: 's', par: 9, map: `
.......
.......
....2.x
.f.a.f.
.2..@f.
....1..
...2*..
` },
  { name: 'Strohblumenstau', sun: 'w', par: 11, map: `
.......
.2f*...
.....3.
..2.@..
2......
.f..3..
..1.x..
.....3.
` },
  { name: 'Das große Nicken', sun: 'e', par: 12, map: `
.......
.......
..2....
*.1a..x
....@f.
..f.f..
...2.22
` },
] satisfies Sketch[];
