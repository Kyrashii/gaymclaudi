import type { Sketch } from '../sim/parse';

export default [
  { name: '8-1', sun: 'n', par: 4, dusk: true, map: `
m...3
.=2*.
.....
...2.
.x2@.
` },
  { name: '8-2', sun: 'w', par: 3, dusk: true, map: `
..*..
.=..3
..2..
xm.2.
2.1@.
` },
  { name: '8-3', sun: 's', par: 3, dusk: true, map: `
..@3*
..3..
..m.=
....3
.3...
....x
` },
  { name: '8-4', sun: 's', par: 1, dusk: true, map: `
..x.s
@2...
..2..
2...=
*...2
...3.
` },
  { name: '8-5', sun: 'e', par: 3, dusk: true, map: `
*3..3.
x.2.s.
......
..=3..
..3...
...@2.
` },
  { name: '8-6', sun: 'n', par: 3, dusk: true, map: `
..x...
...2..
..3=..
....*.
....3.
.3m.@.
` },
  { name: '8-7', sun: 'n', par: 3, dusk: true, map: `
...x..
....s2
3.*1.3
..=3..
@2..2.
 .2...
......
` },
  { name: '8-8', sun: 'n', par: 1, dusk: true, map: `
......
...2..
*1.x..
.@3..=
....s.
..2...
3...3.
` },
  { name: '8-9', sun: 's', par: 6, dusk: true, map: `
....2.@
...2..3
3....=.
*......
.x2s...
...2..2
.....2.
` },
  { name: '8-10', sun: 'e', par: 5, dusk: true, map: `
..2@.2.
...2...
......2
x.3...*
.3..2..
......=
..s....
` },
  { name: '8-11', sun: 's', par: 2, dusk: true, map: `
 @m.x
.ba.*
...3=
..2..
.a...
.....
` },
  { name: '8-12', sun: 'w', par: 1, dusk: true, map: `
*. ..
s3...
..b..
3...x
..a@
=..2.
` },
] satisfies Sketch[];
