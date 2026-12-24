import type { AreaDef, RoomDef } from '../sim/area';

const room = (map: string, o: Omit<RoomDef, 'map'>): RoomDef => ({ map: map.trim().split('\n').map((l) => l.trim()), ...o });
const deco = (look: string, solid = true) => ({ k: 'deco', look, solid } as const);
const N = (who: string) => ({ k: 'npc', who } as const);

/** Houses and small caves. Every room is an island of its own, reached through its door. */
export const inside: AreaDef = {
  id: 'innen', name: 'Drinnen', theme: 'haus',
  layout: ['o.s.k', '.....', 'm.u.n', '.....', 'q.r.v', '.....', 'w.y.z'],
  rooms: {
    o: room(`
      #############
      #############
      #############
      ##K..O.c.B.##
      ##.........##
      ##....N....##
      ##.........##
      ##t.rrr...R##
      ##..rrr....##
      ##..rrr..p.##
      ##.......pp##
      ######E######
      #############
      #############
      #############`, { name: 'Omas Stube', more: { K: deco('schrank'), O: deco('ofen'), c: deco('stuhl'), B: deco('bett'), N: N('oma'), t: deco('tisch'), r: deco('teppich', false), R: deco('regal') } }),
    s: room(`
      #############
      #############
      #############
      ##R.RR.RR.K##
      ##....N....##
      ##.TTTTTTT.##
      ##.........##
      ##..rrr....##
      ##..rrr..F.##
      ##p.rrr....##
      ##p........##
      ######E######
      #############
      #############
      #############`, { name: 'Schnecks Laden', more: { R: deco('regal'), K: deco('schrank'), N: N('schneck'), T: deco('theke'), r: deco('teppich', false), F: deco('fass') } }),
    k: room(`
      #############
      #############
      #############
      ##B.B..O..K##
      ##.........##
      ##.......N.##
      ##..rrr....##
      ##..rrr..c.##
      ##..rrr..t.##
      ##.........##
      ##p.......p##
      ######E######
      #############
      #############
      #############`, { name: 'Bei Familie Igel', more: { B: deco('bett'), O: deco('ofen'), K: deco('schrank'), N: N('igelin'), r: deco('teppich', false), c: deco('stuhl'), t: deco('tisch') } }),
    n: room(`
      #############
      #############
      #############
      ##R..O..RR.##
      ##.........##
      ##.x..N..x.##
      ##.........##
      ##..rrr....##
      ##..rrr....##
      ##..rrr..F.##
      ##p........##
      ######E######
      #############
      #############
      #############`, { name: 'Nadelschule', more: { R: deco('regal'), O: deco('ofen'), N: N('meister'), r: deco('teppich', false), F: deco('fass') } }),
    m: room(`
      #############
      #T.........T#
      #..F.....F..#
      #.....N.....#
      #...........#
      #..k.....k..#
      #...........#
      #...........#
      #..k..k..k..#
      #...........#
      #...........#
      #p.........p#
      #pp.......pm#
      #T.........T#
      ######E######`, { theme: 'hoehle', name: 'Buddels Bau', more: { N: N('buddel'), F: deco('fass') } }),
    u: room(`
      #############
      #############
      #############
      ##RRR.O.RRR##
      ##....N....##
      ##.........##
      ##.r.....r.##
      ##...rrr...##
      ##...rrr...##
      ##...rrr...##
      ##p.......p##
      ######E######
      #############
      #############
      #############`, { name: 'Sternwarte', more: { R: deco('regal'), O: deco('fernrohr'), N: N('uhu'), r: deco('teppich', false) } }),
    q: room(`
      #############
      #T....$....T#
      #...........#
      #..x.....x..#
      #...........#
      #....,,,....#
      #..2.....2..#
      #...........#
      #.....2.....#
      #..,.....,..#
      #...........#
      #..x.....x..#
      #p.........p#
      #T.........T#
      ######E######`, { theme: 'hoehle', name: 'Pilzhöhle', chests: ['kreisel'] }),
    r: room(`
      #############
      #T....H....T#
      #...........#
      #uuuuuuuuuuu#
      #...........#
      #ooooooooooo#
      #...........#
      #....OOO....#
      #....O&O....#
      #....OOO....#
      #...........#
      #..,..,..,..#
      #...........#
      #T.........T#
      ######E######`, { theme: 'hoehle', name: 'Glockenhöhle' }),
    v: room(`
      #############
      #T....%....T#
      #...........#
      #OOOOO+OOOOO#
      #OOOOO+OOOOO#
      #OOOOO+OOOOO#
      #OOOOO+OOOOO#
      #...........#
      #.._.....X..#
      #...x...x...#
      #..X....._..#
      #...........#
      #...x...x...#
      #T.........T#
      ######E######`, { theme: 'hoehle', name: 'Dünenhöhle', solve: 'plates', chests: ['herzblatt'] }),
    w: room(`
      #############
      #T....%....T#
      #...........#
      #..t.....t..#
      #...........#
      #....8.8....#
      #...........#
      #..t.....t..#
      #...........#
      #...........#
      #...........#
      #..ii...ii..#
      #p.i.....i.p#
      #T.........T#
      ######E######`, { theme: 'hoehle', name: 'Eiszapfenhöhle', solve: 'torches', chests: ['herzblatt'] }),
    y: room(`
      #############
      #T....$....T#
      #...h...h...#
      #OOOOOOOOOOO#
      #OOOOOOOOOOO#
      #OOOhOOOhOOO#
      #OOO.OOO.OOO#
      #OOOOOOOOOOO#
      #OOOOOOOOOOO#
      #..h.....h..#
      #...........#
      #....5.5....#
      #...........#
      #T.........T#
      ######E######`, { theme: 'hoehle', name: 'Fledderloch', chests: ['pin:beere'] }),
    z: room(`
      #############
      #T....%....T#
      #...........#
      #...........#
      #..x.....x..#
      #...6...6...#
      #...........#
      #.....7.....#
      #...........#
      #...6...6...#
      #..x.....x..#
      #...........#
      #p.........p#
      #T.........T#
      ######E######`, { theme: 'hoehle', name: 'Klackhöhle', solve: 'clear', chests: ['herzblatt'] }),
  },
};

/** Where Mirle fights while she sleeps. No way in or out, dreams begin and end by themselves. */
export const traum: AreaDef = {
  id: 'traum', name: 'Traum', theme: 'traum', layout: ['a'],
  rooms: { a: room(`
      #############
      #T.........T#
      #...........#
      #...........#
      #...........#
      #...........#
      #...........#
      #...........#
      #...........#
      #...........#
      #...........#
      #...........#
      #...........#
      #T.........T#
      #############`, {}) },
};
