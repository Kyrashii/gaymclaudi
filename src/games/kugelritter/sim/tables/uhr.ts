import { arc } from '../geom';
import { Build } from '../table';

/** Uhrenturm: wheels that fling, a pendulum that blocks and a cuckoo who cannot tell the time. */
export function uhr() {
  const t = new Build();
  t.bottom();
  t.guide([[23, 9], [23, 52], [31, 86]], 2).spinner(14.5, 70, 'dreh0').sense('schacht', 14, 6).shot('schacht', 'Aufzugschacht', 27, 106, -108);
  t.wheel(62, 60, 17, 190).wheel(134, 60, 17, -190);
  t.hole('auftrag', 98, 32, 0, 60).guide([[86, 24], [90, 40]], 2).guide([[110, 24], [106, 40]], 2).shot('auftrag', 'Uhrwerkstür', 98, 74, -90);
  t.guide([[151, 92], [154, 78]], 2).guide([[170, 92], [170, 78]], 2);
  t.rail('feder', [[162, 82], [163, 50], [172, 20], [188, -10], [195, -60], [188, -100], [174, -106]], { min: 170, out: 50 }).shot('feder', 'Federbahn', 160, 112, -84);
  t.mover('pendel', [...arc(96, 40, 76, 125, 55), ...arc(96, 40, 76, 55, 125)], 7, 46);
  t.target('zahn', true, [[183, 112], [183, 124]], [[183, 128], [183, 140]], [[183, 144], [183, 156]]).shot('zahn', 'Zahnreihe', 164, 136, 0);
  t.target('feder', false, [[8.5, 120], [8.5, 134]], [[8.5, 142], [8.5, 156]]);
  t.lane('oben', [44, 24], [152, 26]);
  t.spot([60, 140], [96, 150], [132, 140], [40, 164], [152, 166], [96, 186]).walk([[44, 146], [90, 140], [150, 146], [130, 176], [70, 176], [44, 146]]);

  t.storey(1, { left: true, launch: true });
  t.wheel(58, 112, 14, 210).wheel(150, 112, 14, -210);
  t.solid([[78, 26], [104, 17], [130, 26], [134, 28], [134, 50], [128, 50], [126, 32], [82, 32], [80, 50], [74, 50], [74, 28]]);
  t.hole('kaefig', 104, 42, 0, 60).target('kaefig', true, [[82, 54], [94, 54]], [[98, 54], [110, 54]], [[114, 54], [126, 54]]).shot('kaefig', 'Käfig', 104, 82, -90);
  t.guide([[23, 9], [23, 52], [31, 86]], 2).spinner(14.5, 70, 'dreh1').sense('kette', 14, 6).shot('kette', 'Kettenzug', 27, 106, -108);
  t.guide([[185, 9], [185, 52], [177, 86]], 2).spinner(193.5, 70, 'dreh2').sense('gewicht', 194, 6).shot('gewicht', 'Gewichtgasse', 181, 106, -72);
  t.bumper(52, 54, 10).bumper(156, 54, 10);
  t.target('ziffer', false, [[8.5, 118], [8.5, 130]], [[8.5, 136], [8.5, 148]], [[199.5, 118], [199.5, 130]], [[199.5, 136], [199.5, 148]]);
  t.lane('kron', [50, 28], [158, 28]);
  t.spot([104, 112], [82, 138], [128, 138], [104, 158], [60, 170], [150, 170]).walk([[46, 152], [104, 142], [160, 152], [104, 176], [46, 152]]);

  t.storey(2, { left: true, right: true });
  t.dome();
  t.boss = { x: 104, y: 82 };
  t.wheel(32, 104, 14, 200).wheel(176, 104, 14, -200);
  t.target('stein', true, [[8.5, 134], [8.5, 147]], [[8.5, 152], [8.5, 165]], [[199.5, 134], [199.5, 147]], [[199.5, 152], [199.5, 165]]);
  t.shot('boss', 'Glockenstuhl', 104, 132, -90);
  t.lane('gipfel', [48, 40], [104, 26], [160, 40]);
  t.spot([64, 124], [144, 124], [80, 170], [128, 170], [104, 150]);
  return t;
}
