import type { Sketch } from '../sim/parse';

export default [
  { name: 'Zwei Paar Hufe', sun: 'w', par: 1, tip: 'Flocke macht jeden Schritt mit. Beide müssen in eine Mondpfütze.', map: `
.....
...3*
..3.@
3gx..
..x..` },
  { name: 'Warte mal kurz', sun: 'n', par: 2, tip: 'Wo die Sonne scheint oder etwas im Weg steht, bleibt Flocke stehen. So änderst du den Abstand.', map: `
....
.3*3
3x.@
2.2g
..x.` },
  { name: 'Geschwisterkiste', sun: 'w', par: 2, map: `
...2..
.b@...
.*bxg.
3..x..
......
......` },
  { name: 'Zuckerstangen', sun: 's', par: 3, map: `
*....
2x.3.
.3.xg
...2@
....3` },
  { name: 'Blumenkinder', sun: 'n', par: 3, map: `
f*f...
xfg...
...2..
..x.2.
...@..` },
  { name: 'Schmale Stelle', sun: 's', par: 3, map: `
*...
.bg.
b.x@
.x3b
....` },
  { name: 'Abstand halten', sun: 'n', par: 4, map: `
*3..
..3.
..x3
.2..
3x@g` },
  { name: 'Milchbar', sun: 'n', par: 4, map: `
....x
.....
.bbx2
.g@2.
*.2..` },
  { name: 'Nachmacher', sun: 'e', par: 5, map: `
x...*
..2.x
3@.g3
.f.f.
.....` },
  { name: 'Kannenkuss', sun: 'w', par: 5, map: `
....
3..g
xx2b
3@..
.3*.` },
  { name: 'Bockig und brav', sun: 's', par: 6, map: `
..3@
.3..
g..3
3x3*
..x.` },
  { name: 'Arm in Arm', sun: 'w', par: 8, map: `
2...
*3..
.x3.
3.@g
.2..
.x.3` },
] satisfies Sketch[];
