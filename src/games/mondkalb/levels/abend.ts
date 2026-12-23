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
  { name: 'Abendrot', sun: 'w', par: 1, dusk: true, map: `
.....
.1@..
1x...
..*1.
` },
  { name: 'Feierabend', sun: 'e', par: 1, dusk: true, map: `
..x@1
2*...
..2..
` },
  { name: 'Schlummerlicht', sun: 'n', par: 1, dusk: true, map: `
1.*.
@..2
x.1.
....
` },
  { name: 'Gutenachtkuss', sun: 'e', par: 1, dusk: true, map: `
.*..
.@1.
.1..
x..2
` },
  { name: 'Sandmann', sun: 'w', par: 1, dusk: true, map: `
....
...*
.1@.
1x.1
` },
  { name: 'Letztes Licht', sun: 'n', par: 1, dusk: true, map: `
*2..
..1.
.@..
.x..
` },
  { name: 'Blaue Stunde', sun: 's', par: 1, dusk: true, map: `
...x
*.2.
.1.@
....
...2
` },
  { name: 'Sternenleiter', sun: 'n', par: 1, dusk: true, map: `
*.1.1
...2@
....x
.....
` },
  { name: 'Heimwärts', sun: 'e', par: 1, dusk: true, map: `
*...
1...
..x2
@2..
` },
] satisfies Sketch[];
