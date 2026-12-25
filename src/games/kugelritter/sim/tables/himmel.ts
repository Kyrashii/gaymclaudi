import { Build } from '../table';

/** Wolkenschloss: a rising wind through the middle, a rainbow to ride and a magpie who hides behind jewels. */
export function himmel() {
  const t = new Build();
  t.bottom();
  t.guide([[21, 104], [24, 82]], 2).guide([[47, 104], [43, 84]], 2);
  t.rail('regenbogen', [[33, 86], [32, 56], [20, 30], [14, -10], [14, -70], [22, -104], [36, -106]], { min: 170, out: 50 }).shot('regenbogen', 'Regenbogen', 35, 118, -98);
  // The wind only lifts what already flies upwards, so nothing ever hangs in it.
  t.guide([[88, 70], [90, 24]], 2).guide([[122, 70], [120, 24]], 2).zone('auf', 90, -40, 30, 112, 0, -900).sense('aufwind', 105, 14).shot('aufwind', 'Aufwind', 105, 94, -90);
  t.solid([[48, 46], [53, 37], [64, 33], [75, 37], [80, 46], [77, 52], [72, 49], [68, 43], [60, 43], [56, 49], [51, 52]]);
  t.guide([[64, 32], [90, 22]], 2);
  t.hole('auftrag', 64, 50, 0, 110).shot('auftrag', 'Mondbett', 66, 82, -92);
  t.bumper(150, 46, 11).bumper(168, 74, 11).bumper(142, 78, 11);
  t.target('glocke', true, [[183, 114], [183, 126]], [[183, 130], [183, 142]], [[183, 146], [183, 158]]).shot('glocke', 'Glockenspiel', 164, 136, 0);
  t.target('feder', false, [[8.5, 122], [8.5, 136]], [[8.5, 144], [8.5, 158]]);
  t.lane('oben', [58, 20], [140, 20], [166, 32]);
  t.spot([60, 130], [96, 150], [132, 122], [40, 156], [152, 162], [96, 184]).walk([[44, 142], [80, 128], [116, 140], [152, 128], [150, 156], [110, 170], [66, 166], [44, 142]]);

  t.storey(1, { left: true, launch: true });
  t.guide([[23, 9], [23, 52], [31, 86]], 2).spinner(14.5, 70, 'dreh0').sense('himmelsleiter', 14, 6).shot('himmelsleiter', 'Himmelsleiter', 27, 106, -108);
  t.solid([[78, 30], [84, 23], [104, 17], [124, 23], [130, 30], [134, 30], [134, 54], [128, 54], [126, 34], [82, 34], [80, 54], [74, 54], [74, 30]]);
  t.hole('kaefig', 104, 44, 0, 70).target('kaefig', true, [[82, 58], [94, 58]], [[98, 58], [110, 58]], [[114, 58], [126, 58]]).shot('kaefig', 'Käfig', 104, 84, -90);
  t.guide([[165, 94], [163, 78]], 2).guide([[147, 92], [147, 76]], 2);
  t.rail('schnuppe', [[155, 80], [154, 50], [162, 20], [178, -10], [192, -50], [194, -90], [186, -112], [174, -108]], { min: 170, out: 50 }).shot('schnuppe', 'Sternschnuppe', 155, 112, -92);
  t.mover('wolke', [[64, 116], [144, 116], [64, 116]], 10, 24).bumper(52, 56, 10).bumper(182, 60, 10);
  t.zone('wind', 40, 134, 130, 44, 150, 0, [3, 5]);
  t.target('stern', false, [[8.5, 122], [8.5, 136]], [[8.5, 144], [8.5, 158]], [[199.5, 122], [199.5, 136]], [[199.5, 144], [199.5, 158]]);
  t.lane('kron', [50, 28], [148, 26]);
  t.spot([80, 138], [128, 138], [104, 156], [60, 172], [150, 172], [104, 100]).walk([[50, 152], [90, 142], [140, 142], [160, 158], [120, 178], [76, 178], [50, 152]]);

  t.storey(2, { left: true });
  t.dome();
  t.boss = { x: 104, y: 84 };
  t.bumper(178, 104, 10).post(34, 104, 4);
  t.target('stein', true, [[8.5, 134], [8.5, 147]], [[8.5, 152], [8.5, 165]], [[199.5, 134], [199.5, 147]], [[199.5, 152], [199.5, 165]]);
  t.shot('boss', 'Elsternest', 104, 138, -90);
  t.lane('gipfel', [48, 40], [104, 24], [160, 40]);
  t.spot([60, 130], [148, 130], [80, 170], [128, 170], [104, 152]);
  return t;
}
