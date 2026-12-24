import type { Sketch } from '../sim/parse';

export default [
  { name: 'Kaninchenbau', sun: 'e', par: 1, tip: 'Mondlöcher im Schatten sind offen. Spring hinein und du kommst beim anderen wieder heraus.', map: `
....x
..h.h
.*.@3
..2..
` },
  { name: 'Abkürzung', sun: 's', par: 4, map: `
.*...
.....
.2..2
@.2h.
2.h.x
` },
  { name: 'Wurmloch', sun: 'n', par: 4, dusk: true, low: true, tip: 'Hier kannst du die Sonne wieder heben und senken.', map: `
2*...
..x..
@.1..
...1h
2..h
` },
  { name: 'Mondfracht', sun: 'n', par: 4, map: `
..h*.
2a...
 ..2h
@.2..
...x.
` },
  { name: 'Löcherkäse', sun: 's', par: 5, tip: 'Gleiche Farben gehören zusammen.', map: `
...*.
.@h2.
.3..x
.j..3
.h1..
..j..
` },
  { name: 'Schwerelos', sun: 'w', par: 6, map: `
2o.hx
*....
..2..
.2@h.
.....
` },
  { name: 'Hin und weg', sun: 'w', par: 5, map: `
.....
2.@..
..2..
*.h2.
...a.
...hx
` },
  { name: 'Umsteigen, bitte', sun: 's', par: 7, map: `
...2xh
...*..
..h.~2
..2.@.
....2.
..2o..
` },
  { name: 'Kraterpost', sun: 'w', par: 9, map: `
...2..
..2..*
.x.a.2
h.....
.2h@2.
...2..
......
` },
  { name: 'Funkelnder Staub', sun: 'n', par: 10, map: `
..Z ...
.2~h*2.
2......
...2...
.2.h2..
..2.@..
..x....
` },
  { name: 'Die dunkle Seite', sun: 'n', par: 10, map: `
..*.2..
2..2...
......2
.. ..a.
..2..2.
2..12..
...xh@h
` },
  { name: 'Einmal Mond und zurück', sun: 'n', par: 13, map: `
.......
.2.~...
...h2..
.@o2...
x..o2..
....h2.
.*.2...
` },
] satisfies Sketch[];
