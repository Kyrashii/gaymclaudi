import type { Sketch } from '../sim/parse';

export default [
  { name: 'Schiebekalb', sun: 'w', par: 0, tip: 'Kisten kannst du schieben. Ihr Schatten kommt mit.', map: `
1*...
...a@
1x...
` },
  { name: 'Kannenweise', sun: 'n', par: 1, tip: 'Kannen sind höher und werfen einen längeren Schatten.', map: `
.2.x.
2..*.
@b...
.....
` },
  { name: 'Kistenkind', sun: 'n', par: 2, map: `
...*
a.b.
....
.b.x
.@..
` },
  { name: 'Nasse Kiste', sun: 'n', par: 2, tip: 'Schieb etwas ins Wasser und du hast eine Brücke.', map: `
3*x~.
@a.~2
..2~.
...~.
` },
  { name: 'Heuschnupfen', sun: 'n', par: 5, map: `
..3*.
...3.
.ab..
..@a.
.x. .
` },
  { name: 'Milchmädchenrechnung', sun: 'w', par: 6, map: `
....2.
......
2.@..a
*.ba2.
......
.2.x~.
` },
  { name: 'Umzug mit Sonne', sun: 's', par: 7, map: `
.223.
2....
...a@
....2
.b.a.
*x...
` },
  { name: 'Stapelverkehr', sun: 'n', par: 7, map: `
....3
....2
...a.
...b@
*..a2
.x...
` },
  { name: 'Kannenballett', sun: 'w', par: 8, map: `
......
.2.x~.
..~..2
..a@b.
..2a..
*.....
.....2
` },
  { name: 'Brückentag', sun: 'n', par: 8, map: `
..x...
*~....
.2...3
..b.2.
3..a..
...@..
` },
  { name: 'Kuhhandel', sun: 'n', par: 10, map: `
......
*.2...
..@.~.
.b....
..a3.~
.a...x
......
` },
  { name: 'Scheunentor', sun: 's', par: 12, map: `
....~..
..@a..*
 a.b.3.
..3....
 .. ..
.......
...x...
` },
] satisfies Sketch[];
