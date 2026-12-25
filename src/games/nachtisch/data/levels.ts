import type { LevelDef } from '../sim/level.ts';

/** Six floors with five flats each. The last treat of a floor belongs to the great dessert. */
export const LEVELS: LevelDef[] = [
  /* ---------------------------------------------------- ground floor: Grandma Erna's kitchen, the cat */
  { id: 'a1', name: 'Der erste Keks', floor: 0, order: ['keks'], loot: ['erdbeere', 'kaese'], guards: [{ k: 'katze', r: 'a', asleep: true }],
    tips: ['Zieh irgendwo auf dem Bildschirm. Ein bisschen heißt schleichen, ganz weit heißt rennen.', 'Mikado schläft. Schleichen hört er nicht, rennen schon.', 'Der Keks ist für die Gäste. Bring ihn zurück ins Mauseloch!'],
    map: `
###########
#T.@..TTTT#
#..1......#
#.........#
#LL..UU...#
#....UU..*#
#...2.....#
#.........#
#TT....,,,#
#T.....,a,#
#......,,,#
#.*.......#
####..##TT#
#T........#
#...$.3...#
#.UU....T.#
###########` },
  { id: 'a2', name: 'Mikado dreht seine Runde', floor: 0, order: ['kaese'], loot: ['brezel', 'erdbeere', 'keks'], guards: [{ k: 'katze', r: 'a b c d' }],
    tips: ['Der helle Kegel zeigt, wohin Mikado schaut. Bleib draußen!', 'Unter Tischen und Sofas sieht dich niemand.'],
    map: `
############
#TT.@..TTTT#
#...1......#
#..........#
#.a......b.#
#...UUU....#
#.*.UUU..T.#
#...UUU..T.#
#..2.......#
#TT.TT.*...#
#.d......c.#
#..........#
#.UU...,,,.#
#.UU...,$,.#
#*.....,,,L#
############` },
  { id: 'a3', name: 'Ein Becher für alle Fälle', floor: 0, order: ['wurst'], loot: ['keks', 'nuss', 'brezel', 'kaese'], guards: [{ k: 'katze', r: 'a b2 c b' }, { k: 'katze', r: 'e', asleep: true }],
    tips: ['Neu: der Becher. Drunter stehen bleiben, und du bist nur Geschirr. Laufen fällt auf.', 'Mit leeren Backen kannst du fiepen. Das lockt an!'],
    map: `
#############
#T@...TT...T#
#..1.....*..#
#...........#
####.a..#####
#T.....2...T#
#..*........#
#...........#
#..TT.b.TT..#
#..T.....T..#
#...........#
#.*.........#
#####..c.####
#T........UU#
#.......,,UU#
#.e.....,$,.#
#...L...,,,*#
#############` },
  { id: 'a4', name: 'Knarz macht die Diele', floor: 0, order: ['pfannkuchen'], loot: ['nuss', 'erdbeere', 'kaese', 'keks', 'brezel'], guards: [{ k: 'katze', r: 'a b c d' }, { k: 'katze', r: 'e', asleep: true }],
    tips: ['Die lockeren Dielen knarzen sogar beim Schleichen. Auf Teppich hört dich fast keiner.', 'Zieh am Spuck-Knopf, um zu zielen. Alles, was plumpst, macht neugierig.'],
    map: `
##############
#TT@..T#T..*T#
#...1..#.....#
#......#.UU..#
#.*....!.UU..#
#......#.....#
####.###..a..#
#T......b....#
#...,,,,,,...#
#.*.,,UU,,..T#
#...,,UU,,..T#
#...,,,,,,...#
#T......c.d..#
####!####.####
#T.2.......LL#
#.......e....#
#.UU.......*.#
#.UU.$..T..*.#
##############` },
  { id: 'a5', name: 'Omas Speisekammer', floor: 0, order: ['vanille'], loot: ['wurst', 'kaese', 'brezel', 'pfannkuchen', 'erdbeere', 'nuss'], guards: [{ k: 'katze', r: 'a b' }, { k: 'katze', r: 'c d e f' }],
    tips: ['Der Knopf im Boden öffnet die Speisekammer.', 'Volle Backen machen dich langsam und laut. Du darfst zwischendurch abladen.'],
    map: `
###############
#T.@.TT..TTT..#
#..1......*...#
#.............#
#.a.........b.#
#..TT..UU..T..#
#*.TT..UU..T.*#
#......2......#
######...######
#T.c.......d.T#
#.....,,,.....#
#.*...,U,...L.#
#..T..,,,..T..#
#..T.......T..#
#..f..P....e..#
#T...........T#
#####..D..#####
#T..T#...#T..*#
#*.....$......#
#..UU.....TT..#
###############` },

  /* ---------------------------------------------------- first floor: the tech flat share, the robots */
  { id: 'b1', name: 'Rudi saugt', floor: 1, order: ['popcorn'], loot: ['donut', 'gummi', 'keks'], guards: [{ k: 'robo', r: 'a b c d' }],
    tips: ['Rudi hört nichts und schaut nur geradeaus. Dafür schaut er weit.', 'Tipp Rudi von hinten an, dann geht er kurz aus. Klick!'],
    map: `
############
#T@...TT..T#
#..1.....*.#
#..........#
#.a......b.#
#...TTT....#
#...TTT.UU.#
#.2.....UU.#
#..........#
#...LL.....#
#.*.LL...T.#
#........T.#
#.d......c.#
#..........#
#TT.,,,,.*.#
#...,$,,..T#
############` },
  { id: 'b2', name: 'Kabelsalat', floor: 1, order: ['donut'], loot: ['popcorn', 'gummi', 'pizza', 'keks'], guards: [{ k: 'robo', r: 'a b' }, { k: 'robo', r: 'c d' }],
    tips: ['Spuck etwas aus: Rudi kann nichts liegen lassen.'],
    map: `
#############
#TT.@.T#T..*#
#...1..#....#
#......#.UU.#
#.a.....b...#
#......#....#
#T*....#...T#
####.#####.##
#T.........T#
#..c.....d..#
#...........#
#.UU..LL..T.#
#.UU..LL..T.#
#*..........#
#####.#######
#T..........#
#...,,,..*..#
#.T.,$,..UU.#
#############` },
  { id: 'b3', name: 'Zwei Saugroboter und ein Kater', floor: 1, order: ['pizza'], loot: ['popcorn', 'gummi', 'donut', 'keks', 'nuss'], guards: [{ k: 'robo', r: 'a b c d' }, { k: 'robo', r: 'e f' }, { k: 'katze', r: 'g', asleep: true }],
    tips: ['Auf Fliesen hallt jeder Schritt.'],
    map: `
##############
#T.@..T..TT.*#
#...1........#
#.a........b.#
#...TT..TT...#
#.*.T....T...#
#...T.UU.T.*.#
#.....UU.....#
#.d........c.#
#.....LL.....#
###::####::###
#T::::::::::T#
#::e::::::f::#
#::::T::T::::#
#*:::T::T:::*#
#::::::::::::#
#::g::::::$::#
#T::::UU::::T#
##############` },
  { id: 'b4', name: 'Der Serverraum', floor: 1, dark: true, order: ['gummi'], loot: ['pizza', 'donut', 'popcorn', 'keks', 'nuss'], guards: [{ k: 'robo', r: 'a b c d' }, { k: 'katze', r: 'e f2' }],
    tips: ['Im Dunkeln sehen sie weniger weit. Auf dem Schalter geht die Lampe aus und an.'],
    map: `
##############
#T@...#T....T#
#..1..#.....*#
#.....#..+...#
#..=.........#
#.....#......#
##.####..a.b.#
#T.....T.....#
#.e..f.T.d.c.#
#......T.....#
#.*..+.....*.#
#..TT.....TT.#
#..TT..UU.TT.#
#......UU....#
####.#####.###
#T..........T#
#.*....=.....#
#....+....$..#
#.UU.......L.#
##############` },
  { id: 'b5', name: 'LAN-Party um Mitternacht', floor: 1, order: ['sahne'], loot: ['pizza', 'popcorn', 'donut', 'gummi', 'keks', 'nuss'], guards: [{ k: 'robo', r: 'a b c d' }, { k: 'robo', r: 'e f' }, { k: 'katze', r: 'g h i h' }],
    tips: ['Durch ein Mauseloch bist du im Nu im anderen.'],
    map: `
################
#T.@..T##T....*#
#...1..##......#
#......O#..UU..#
#......##..UU..#
#.a...b##......#
#......##......#
#.TT.*.##.TT.O.#
#.d...c##.TT...#
#......##......#
###..#####..####
#T....g........#
#.UU......TT..*#
#.UU..,,,.TT...#
#*....,h,......#
#..L..,,,..UU..#
#..L..i....UU..#
#####D###..#####
#T......#T.....#
#..e....#.*..P.#
#.....$.#......#
#..f....#.TT.*.#
################` },

  /* ---------------------------------------------------- second floor: Captain Brise, the parrot */
  { id: 'c1', name: 'Admiral auf der Stange', floor: 2, order: ['zitrone'], loot: ['krabbe', 'banane', 'keks'], guards: [{ k: 'papagei', r: 'a', face: 'WE' }, { k: 'katze', r: 'b c' }],
    tips: ['Der Admiral kann nicht laufen, aber er petzt! Dann kommt der Kater.', 'Er schwenkt hin und her. Geh, wenn er wegschaut.'],
    map: `
#############
#T.@..T...*T#
#...1.......#
#...........#
#..UU..TT...#
#..UU..TT.2.#
#...........#
#.....a.....#
#...........#
#.T.......T.#
#.T.,,,,,.T.#
#*..,,,,,...#
#.b.......c.#
#...LL.LL...#
#...........#
#.*...$...UU#
#############` },
  { id: 'c2', name: 'Die Schiffskombüse', floor: 2, order: ['krabbe'], loot: ['zitrone', 'banane', 'sushi', 'keks'], guards: [{ k: 'papagei', r: 'a', face: 'SW' }, { k: 'katze', r: 'b c d c' }],
    tips: ['Die Eieruhr: drauftreten, weglaufen, und gleich klingelt es dort.'],
    map: `
##############
#TT@..T..TT*.#
#...1........#
#..........a.#
#.TT..UU.....#
#.TT..UU..T..#
#.........T..#
#.b......c...#
#............#
####.####.####
#T:::::::%::T#
#:::T:::T::::#
#*::T:::T:::*#
#:::::::::d::#
#::UU::::::::#
#::UU:::T::$:#
#*:::::::::::#
##############` },
  { id: 'c3', name: 'Alle Mann an Deck', floor: 2, order: ['sushi'], loot: ['krabbe', 'zitrone', 'banane', 'keks', 'nuss'], guards: [{ k: 'papagei', r: 'a', face: 'SE' }, { k: 'papagei', r: 'b', face: 'WN' }, { k: 'katze', r: 'c d e f' }],
    tips: [],
    map: `
##############
#T@...TT....T#
#..........*.#
#.a..........#
#....UU..T...#
#....UU..T...#
#.*..........#
#..c......d..#
###..LLLL..###
#............#
#.TT......TT.#
#.TT.,,,,.TT.#
#....,,$,....#
#.*..,,,,..*.#
#..f......e..#
#.UU......UU.#
#.UU......UU.#
#..........b.#
#T.*..TT....T#
##############` },
  { id: 'c4', name: 'Sturmwarnung', floor: 2, order: ['banane'], loot: ['sushi', 'zitrone', 'krabbe', 'nuss', 'keks'], guards: [{ k: 'papagei', r: 'a', face: 'WS' }, { k: 'katze', r: 'b c' }, { k: 'robo', r: 'd e f g' }],
    tips: ['Es regnet durch. Pfützen platschen beim Rennen, dafür bleiben keine Spuren.'],
    map: `
###############
#T.@..#T.....T#
#..1..#......*#
#.....#.TT..a.#
#.UU....TT....#
#.UU..........#
#.....#...~~..#
###.###..~~~..#
#T......~~....#
#..b....~..c..#
#.*..TT.......#
#....TT..UU...#
#........UU.*.#
####.###..#####
#T............#
#..d.......e..#
#.....TT.~....#
#.UU..TT.~~.T.#
#.UU......~.T.#
#..g.......f..#
#*.....$.....*#
###############` },
  { id: 'c5', name: 'Der Schatz des Käpt’n', floor: 2, order: ['salz'], loot: ['sushi', 'krabbe', 'zitrone', 'banane', 'nuss', 'keks'], guards: [{ k: 'papagei', r: 'a', face: 'EW' }, { k: 'katze', r: 'b c d e' }, { k: 'papagei', r: 'f', face: 'NW' }, { k: 'katze', r: 'g', asleep: true }],
    tips: ['Zwei Türen, zwei Knöpfe. Die Farben gehören zusammen.'],
    map: `
################
#T.@...TT...*.T#
#..............#
#...1..a.......#
#..UU......UU..#
#..UU......UU..#
#..............#
####..####..####
#T............T#
#..b........c..#
#.P...TTTT.....#
#.....TTTT...*.#
#*.............#
#..e........d..#
#...LL......LL.#
###E#######D####
#T.....##T.....#
#......##......#
#..g...##..B..f#
#......##......#
#*..$..##.UU.*.#
#T.....##.UU...#
################` },

  /* ---------------------------------------------------- third floor: the nursery, the dachshund */
  { id: 'd1', name: 'Wurst hat eine Nase', floor: 3, order: ['lolli'], loot: ['schoko', 'gummi', 'keks'], guards: [{ k: 'dackel', r: 'a b c d' }],
    tips: ['Dackel Wurst sieht schlecht, aber er riecht deine Spur. Kreuz seinen Weg erst, wenn er vorbei ist.', 'Unter dem Bett findet er dich nicht.'],
    map: `
#############
#T@...TT...T#
#..1......*.#
#...........#
#.a.......b.#
#...UUU.....#
#...UUU..L..#
#.2.UUU..L..#
#...........#
#.*.........#
#...,,,,,...#
#...,,,,,.T.#
#.d.......c.#
#...........#
#.UU..$..TT.#
#.UU......*.#
#############` },
  { id: 'd2', name: 'Quak, quak, quak', floor: 3, order: ['schoko'], loot: ['lolli', 'gummi', 'eis', 'keks'], guards: [{ k: 'dackel', r: 'a b' }, { k: 'katze', r: 'c d' }],
    tips: ['Stups die Aufziehente an. Sie watschelt los und quakt alle herbei.'],
    map: `
#############
#T.@..#T...*#
#...1.#.....#
#.&...#..UU.#
#........UU.#
#.....#.....#
###.#####.###
#T.........T#
#.a.......b.#
#....LLL....#
#.*.......*.#
#...........#
##.####..####
#T.........T#
#..c.....d..#
#..,,,,,,,..#
#..,UU,,,,..#
#*.,UU,,$,..#
#############` },
  { id: 'd3', name: 'Mittagsschlaf bei Nacht', floor: 3, order: ['eis'], loot: ['lolli', 'schoko', 'gummi', 'keks', 'nuss'], guards: [{ k: 'dackel', r: 'a', asleep: true }, { k: 'katze', r: 'b c d e' }, { k: 'dackel', r: 'f g' }],
    tips: ['Wer schläft, hört trotzdem. Dackel sogar besonders gut.'],
    map: `
##############
#T@..T#T....T#
#.....#...*..#
#............#
#..UU.#.a....#
#..UU.#......#
#.*...####!###
#............#
#..b......c..#
#....TTTT....#
#....T..T..*.#
#......*.....#
#..e......d..#
#!####..######
#.......T...T#
#..f......g..#
#............#
#.LL.,,,,,UU.#
#*...,,$,,UU.#
##############` },
  { id: 'd4', name: 'Kissenschlacht verpasst', floor: 3, order: ['muffin'], loot: ['eis', 'lolli', 'schoko', 'gummi', 'keks'], guards: [{ k: 'dackel', r: 'a b c b' }, { k: 'robo', r: 'd e f g' }],
    tips: [],
    map: `
###############
#T.@..TT..T..T#
#...........*.#
#..a.......b..#
#.............#
#.UUU..LL.....#
#.UUU..LL..TT.#
#..........TT.#
####O#####..###
#T........c...#
#...,,,,,,....#
#.*.,,,,,,..*.#
#...,,UU,,....#
#.....UU......#
###..######Q###
#T....#T......#
#..d.e#.......#
#.....#..UU...#
#.TT..O..UU.*.#
#..g.f#.......#
#*....#Q...$..#
###############` },
  { id: 'd5', name: 'Lottes Geburtstag', floor: 3, order: ['streusel'], loot: ['muffin', 'eis', 'lolli', 'schoko', 'gummi', 'keks'], guards: [{ k: 'dackel', r: 'a b c d' }, { k: 'papagei', r: 'p', face: 'WE' }, { k: 'katze', r: 'e f g h' }],
    tips: [],
    map: `
################
#T.@..TT....T.T#
#...........*..#
#.a..........b.#
#....UUUU......#
#.*..UUUU..LL..#
#..........LL..#
#.d..........c.#
#..TT.....UU...#
#..TT..&..UU..*#
####..####..####
#T.............#
#..............#
#..T...p....T..#
#..T........T..#
#*.............#
#.%...LLLL...*.#
#..e........f..#
#....,,,,,,....#
#.UU.,,$,,,.TT.#
#.UU.,,,,,,.TT.#
#..h........g..#
#T.....TT.....T#
################` },

  /* ---------------------------------------------------- fourth floor: the roof garden, owl and gnomes */
  { id: 'e1', name: 'Schatten über dem Beet', floor: 4, order: ['kirsche'], loot: ['pilz', 'erdbeere', 'nuss'], guards: [{ k: 'eule', r: 'a b c d' }],
    tips: ['Frau Uhl kreist über dem Garten. Pass auf ihren Schatten auf und versteck dich im Busch!'],
    map: `
#############
#T.@..T...T.#
#...1....*..#
#..UU.......#
#..UU..a....#
#.........UU#
#.b.......UU#
#.*..LL.....#
#...........#
#..U..UU..U.#
#.....UU....#
#.......d...#
#.TT........#
#.TT..c...*.#
#...U....U..#
#......$....#
#############` },
  { id: 'e2', name: 'Zwergenaufstand', floor: 4, order: ['pilz'], loot: ['kirsche', 'erdbeere', 'nuss', 'kaese'], guards: [{ k: 'zwerg', r: 'a', face: 'ESWN' }, { k: 'zwerg', r: 'b', face: 'WNES' }, { k: 'katze', r: 'c d' }],
    tips: ['Gartenzwerge drehen sich ruckweise und pfeifen, wenn sie dich sehen. Zähl mit!'],
    map: `
##############
#T.@..T....T.#
#...1......*.#
#............#
#.UU..a..UU..#
#.UU.....UU..#
#............#
#.*..TT......#
#....TT...U..#
#..c......d..#
#..U.........#
#......U..TT.#
#.......b.TT.#
#.UU.........#
#.UU......U*.#
#.....LL.....#
#*...U...$...#
##############` },
  { id: 'e3', name: 'Nachts am Teich', floor: 4, order: ['honig'], loot: ['kirsche', 'pilz', 'erdbeere', 'nuss', 'kaese'], guards: [{ k: 'eule', r: 'a b c d' }, { k: 'dackel', r: 'e f g h' }],
    tips: ['Im Wasser verliert Wurst deine Spur.'],
    map: `
###############
#T..@.T..T..*T#
#.............#
#..e.....a.f..#
#.UU..~~~.....#
#.UU.~~~~~.U..#
#....~~~~~....#
#.*b..~~~..T..#
#..........T..#
#..h.......g..#
#.....UU......#
#.TT..UU...d*.#
#.TT..........#
###..#####..###
#T............#
#...U....U....#
#.*...c.....*.#
#......LL...U.#
#.UU........U.#
#.UU....$.....#
###############` },
  { id: 'e4', name: 'Im Gewächshaus', floor: 4, order: ['erdbeere'], loot: ['honig', 'kirsche', 'pilz', 'nuss', 'kaese'], guards: [{ k: 'zwerg', r: 'a', face: 'SEN' }, { k: 'zwerg', r: 'b', face: 'WSW' }, { k: 'katze', r: 'c d e f' }, { k: 'eule', r: 'g h' }],
    tips: [],
    map: `
###############
#T.@.T#T.U.U.T#
#.....#.......#
#.....#.TT.TT.#
#.UU....TT.TT.#
#.UU..#.......#
#.....#.U.*.U.#
#.a...#.......#
####..####.####
#T...........T#
#..c.......d..#
#....TTTTT..*.#
#.*..T.U.T....#
#......*......#
#..f.......e..#
#######..######
#T............#
#.g..UU....h..#
#....UU.......#
#.*......TT..b#
#.UU..$..TT...#
###############` },
  { id: 'e5', name: 'Die Bienenkönigin schläft', floor: 4, order: ['honigwabe'], loot: ['honig', 'kirsche', 'pilz', 'erdbeere', 'nuss', 'kaese'], guards: [{ k: 'eule', r: 'a b c d' }, { k: 'zwerg', r: 'z', face: 'NESW' }, { k: 'katze', r: 'e f' }, { k: 'dackel', r: 'g', asleep: true }],
    tips: [],
    map: `
################
#T.@..T...TT..T#
#............*.#
#..UU..a....U..#
#..UU..........#
#......LL...b..#
#.*.U......UU..#
#...d......UU.*#
#........c.....#
####.######.####
#T............T#
#.e..........f.#
#...U..TT..U...#
#......TT......#
#.*....z....P..#
#...U......U...#
#..............#
#######D########
#T....,,,,....T#
#.*..,,,,,,..*.#
#.g..,,$,,,....#
#....,,,,,,.UU.#
#.TT........UU.#
################` },

  /* ---------------------------------------------------- the attic, the ghost */
  { id: 'f1', name: 'Huibert spukt', floor: 5, dark: true, order: ['macaron'], loot: ['croissant', 'nuss', 'kaese'], guards: [{ k: 'geist', r: 'a b c d' }],
    tips: ['Huibert schwebt durch Wände, aber er ist lichtscheu. An einer Lampe bist du sicher.'],
    map: `
#############
#T@...T...TT#
#..1.....*..#
#....+......#
#........a..#
####..#######
#T.........T#
#.b....UU...#
#......UU...#
#.*.........#
#....LL...c.#
#...........#
#.TT......+.#
#.TT..=.....#
#...d.......#
#.......$.*.#
#############` },
  { id: 'f2', name: 'Kisten, Kisten, Kisten', floor: 5, order: ['croissant'], loot: ['macaron', 'nuss', 'kaese', 'keks'], guards: [{ k: 'geist', r: 'a b c' }, { k: 'katze', r: 'd e f g' }],
    tips: [],
    map: `
##############
#T.@..TT....T#
#..........*.#
#.LL..a..LL..#
#.LL.....LL..#
#..d......e..#
#....TTT.....#
#.*..T.U..UU.#
#....T....UU.#
#..g......f..#
#.LL...LL....#
#.LLb..LL..c.#
#............#
###!######!###
#T...........#
#..UU...TT.*.#
#*.UU...TT...#
#......$....T#
##############` },
  { id: 'f3', name: 'Mondlicht und Motten', floor: 5, dark: true, order: ['torte'], loot: ['macaron', 'croissant', 'nuss', 'kaese', 'keks'], guards: [{ k: 'katze', r: 'a b c d' }, { k: 'robo', r: 'e f' }, { k: 'geist', r: 'g h' }],
    tips: [],
    map: `
###############
#T.@..#T....*T#
#.....#...+...#
#.............#
#.=...#..UU...#
#.....#..UU...#
##.######..####
#T............#
#..a.......b..#
#....TT+TT....#
#.*..T...T..*.#
#......U......#
#..d.......c..#
#..g.......h..#
#####..=..#####
#T............#
#..e.......f..#
#.....+.......#
#.UU.....LL...#
#.UU..$..LL.*.#
###############` },
  { id: 'f4', name: 'Der alte Wäscheschacht', floor: 5, order: ['zimt'], loot: ['torte', 'macaron', 'croissant', 'nuss', 'kaese', 'keks'], guards: [{ k: 'papagei', r: 'p', face: 'SW' }, { k: 'dackel', r: 'a b' }, { k: 'katze', r: 'c d e f' }, { k: 'geist', r: 'g h' }],
    tips: [],
    map: `
################
#T.@..O#T.....T#
#......#....*..#
#..UU..#.....p.#
#..UU..........#
#......#..TT...#
#.*....#..TT..*#
###..######..###
#T.............#
#..a........b..#
#.....LLLL.....#
#..g.........h.#
#.TT..UU...TT..#
#.TT..UU...TT..#
#*.............#
#####!####.#####
#T....#T.......#
#..c......d....#
#.....#......*.#
#.UU..#.TT.....#
#.UU....TT...Q.#
#..f......e....#
#O...$#Q...*...#
################` },
  { id: 'f5', name: 'Die Mitternachtstorte', floor: 5, order: ['mondzucker'], loot: ['torte', 'macaron', 'croissant', 'schoko', 'honig', 'pizza', 'sushi'], guards: [{ k: 'katze', r: 'a b c d' }, { k: 'robo', r: 'e f g h' }, { k: 'papagei', r: 'p', face: 'WE' }, { k: 'dackel', r: 'i j' }, { k: 'geist', r: 'k l m l' }],
    tips: ['Alle sind da. Heute Nacht holst du das Letzte, was dem Nachtisch noch fehlt.'],
    map: `
##################
#T..@..TT...TT..T#
#...1..........*.#
#.a............b.#
#...UU..LL..UU...#
#...UU..LL..UU...#
#.*..............#
#.d............c.#
####...####...####
#T......p.......T#
#................#
#..TT..UUUU..TT..#
#*.TT..UUUU..TT.*#
#................#
#..e..k.....l.f..#
#.....LL..LL.....#
#..h..........g..#
#.P............B.#
####D########E####
#T......##......T#
#..i............j#
#.UU..,,,,,,..UU.#
#.UU..,,$,,,..UU.#
#*....,,,,,,.m..*#
##################` },
];
export const FLOORS = ['Oma Ernas Küche', 'Die Technik-WG', 'Käpt’n Brises Kajüte', 'Lottes Kinderzimmer', 'Der Dachgarten', 'Der Dachboden'];
