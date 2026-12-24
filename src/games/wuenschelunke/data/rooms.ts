import { parse, type Room, type RoomDef } from '../sim/room';
import { draw as R } from './build';

/** Width of the world in map squares. */
export const WORLD_W = 26, WORLD_H = 20;

export const ROOMS: RoomDef[] = [
  /* ------------------------------------------------------------ Groschengrund, the bottom, and the shaft */
  R('g1', 'grund', 7, 15, 2, 1, `D r0; f 12:9 11:4 12:5 10:3 12:11; c 3:6 2:12 3:14
    b 1 6 5 1 #; p 3 5 w; p 5 11 @; p 11 10 S; p 15 11 $; p 26 11 $`, { name: 'Pfützenwinkel', signs: ['Links laufen, rechts hüpfen. Lange drücken hüpft höher!'] }),
  R('g2', 'grund', 9, 15, 2, 1, `D l0 r0; f 12:6 11:3 9:4 12:5 13:3 12:11; c 2:10 3:12 2:10
    p 4 11 S; p 18 12 ^^^; p 15 11 d; p 25 11 d; p 11 8 $; p 14 6 ===; p 15 5 $`, { name: 'Tropfsteig', signs: ['Die Zunge schleckt alles weg, was seufzt. Nach oben halten: Zunge nach oben!'] }),
  R('g3', 'grund', 11, 15, 4, 1, `D l0 r0 u1 d3; f 12; c 2:20 1:24 2:20
    p 18 9 ====; p 26 6 ====; p 19 3 ===; p 3 11 $; p 8 11 N; p 14 11 L; p 31 11 N; p 37 11 E; p 42 11 N; p 49 11 N; p 60 11 $`, { name: 'Unkenplatz', folk: ['gustav', 'baum', 'krämer', 'teich'] }),
  R('g4', 'grund', 13, 16, 2, 1, `D u1 l0; f 12; c 2:30
    b 1 6 30 6 ~; b 9 0 3 9 #; p 18 3 ====; p 26 5 ===; b 2 4 4 1 #; p 3 3 w; p 20 6 e; p 28 11 $; p 6 11 $`, { name: 'Unterkeller' }),
  R('g5', 'grund', 12, 12, 2, 3, `D d0 l1 r1 u1; f 40; c 2
    b 1 26 4 14 #; b 25 26 6 3 #; p 12 37 =====; p 20 34 =====; p 18 28 o; p 21 23 o
    b 1 2 30 4 #; b 22 0 4 6 C; p 17 9 =====; p 26 9 ====; p 16 14 =====; b 8 14 3 9 #; p 9 13 w; p 20 18 b; p 12 24 m; p 27 39 $; p 15 36 S; p 14 39 d`, { name: 'Unterer Schacht', signs: ['Der Schöpfer der Brunnenlaternen empfiehlt: gut festhalten. Am besten mit der Zunge.'] }),
  R('g6', 'grund', 12, 8, 2, 4, `D d1 l1 l3 r2 u0; f 54; c 2
    b 27 40 4 14 #; b 1 26 4 25 #; p 12 48 =====; p 17 43 ====; p 9 37 ====; p 17 32 ====; b 24 31 4 1 #; p 26 30 w
    b 1 6 1 14 ^; b 30 6 1 14 ^; p 12 21 =====; p 18 16 ====; p 11 11 ====; p 11 6 ====; p 6 3 ====; p 10 45 m; p 20 28 b; p 8 53 $; p 16 53 a; p 22 24 m`, { name: 'Mittlerer Schacht' }),
  R('g7', 'grund', 12, 4, 2, 4, `D d0 l3 r3 u0; f 54; c 2
    p 16 53 L; p 21 53 E; p 12 50 ====; b 1 24 1 18 ^; b 30 24 1 18 ^; p 18 45 ====; b 12 41 4 1 T; b 18 37 4 1 T; b 12 33 4 1 T; b 18 29 4 1 T; b 12 25 4 1 T
    p 10 20 o; p 17 15 o; p 10 10 o; p 11 5 ====; b 25 12 4 1 #; p 27 11 w; p 6 3 ====; p 7 36 i; p 24 32 i; p 22 8 f`, { name: 'Oberer Schacht' }),

  /* ------------------------------------------------------------ Wurzelgarten */
  R('w1', 'wurzel', 15, 15, 2, 1, `D l0 r0; f 12:8 10:5 12:4 11:3 12:12; c 2:10 3:8 2:14
    p 13 7 ====; p 14 6 $; p 10 9 a; p 24 11 a; p 28 11 $; p 21 5 m`, { name: 'Wurzeltor' }),
  R('w2', 'wurzel', 17, 14, 1, 2, `D l1 r1 r0; f 26; b 11 12 4 2 #; p 2 23 ====; p 8 20 ====; p 2 17 ====; p 7 14 ===; p 5 25 N; p 3 16 $; p 11 18 m`, { name: 'Ringels Loch', folk: ['ringel'] }),
  R('w3', 'wurzel', 18, 15, 3, 1, `D l0 r0 d0; f 12:14 13:4 12:6 10:6 13:3 12:15; c 2:12 1:16 2:20
    p 14 12 ^^^^; p 30 12 ^^^; b 21 5 4 1 #; p 22 4 w; p 18 7 o; p 11 11 j; p 27 9 r; p 36 11 a; p 41 11 j; p 38 7 ===; p 39 6 $`, { name: 'Möhrenwiese' }),
  R('w4', 'wurzel', 18, 14, 2, 1, `D l0 r0; f 12:7 13:11 12:14; c 1:16 2:16; p 7 12 ^^^^^^^^^^^; p 12 6 o; p 22 11 r; p 27 11 $; p 4 11 S`, { name: 'Dornengraben', signs: ['Laterne in Sicht? Zunge raus!'] }),
  R('w5', 'wurzel', 21, 15, 1, 2, `D l0 l1; f 26; b 1 12 6 2 #; p 9 23 ====; p 4 20 ====; p 9 17 ====; p 10 14 ===; p 13 25 $; p 5 25 r; b 10 7 5 1 #; p 12 6 q; p 11 11 m`, { name: 'Wurzelschacht', tads: ['muck'] }),
  R('w6', 'wurzel', 18, 16, 3, 1, `D r0 u0; f 12:12 11:6 13:4 12:8 10:5 12:13; c 2
    p 18 12 ^^^^; b 1 10 5 2 #; p 3 9 A; p 8 7 o; p 8 2 o; p 25 11 j; p 32 9 a; p 41 11 r; b 27 4 4 1 #; p 28 3 Q; p 24 6 o; p 15 10 $`, { name: 'Schnalzschrein', skill: 'hook', quests: ['brille'] }),
  R('w7', 'wurzel', 14, 13, 4, 1, `D l0 r0 u3; f 12:10 13:6 12:6 9:4 12:6 13:8 12:24; c 2:20 1:20 2:24
    p 10 12 ^^^^^^; p 12 9 ==; p 32 12 ^^^^^^^^; p 36 6 o; p 18 11 a; p 24 8 $; p 28 11 j; p 44 11 r; p 52 11 j; p 50 7 ====; p 58 2 ===; b 62 1 1 7 ^; p 53 6 w`, { name: 'Lange Wurzel' }),
  R('w8', 'wurzel', 20, 13, 2, 2, `D l1 l0 r0; f 26; c 2; b 25 12 6 14 #; b 1 12 4 11 #; p 18 20 o; p 21 13 o; p 9 25 L; p 14 25 E; p 19 25 j; p 12 14 m; p 7 25 $`, { name: 'Pilzdom' }),
  R('w9', 'wurzel', 22, 13, 2, 1, `D l0 r0; f 12; c 1:32; p 22 11 B`, { name: 'Baron Buddels Bau', boss: 'maulwurf' }),
  R('w10', 'wurzel', 24, 13, 1, 1, `D l0; f 12; c 3; b 7 11 6 1 #; p 10 10 A; p 13 11 $`, { name: 'Haftschrein', skill: 'wall' }),
  R('w11', 'wurzel', 18, 13, 2, 1, `D l0 r0; f 12:6 6:5 12:6 5:5 12:10; c 1; p 19 4 w; p 13 11 r; p 26 11 a; p 13 5 m`, { name: 'Zwei Säulen' }),
  R('w12', 'wurzel', 17, 12, 2, 1, `D d0; f 12; c 1; p 15 8 ====; b 21 5 8 1 #; p 27 4 h; p 23 4 r; p 25 11 j; p 29 11 $; p 13 11 a`, { name: 'Dachboden' }),

  /* ------------------------------------------------------------ Klunkerhöhle */
  R('k1', 'klunker', 10, 13, 2, 1, `D l0 r0; f 12:9 9:5 12:6 13:4 12:8; c 2:16 3:8 2:8; p 20 12 ^^^^; p 11 8 k; p 5 11 $; p 17 5 b; p 28 11 S`, { name: 'Funkeltor', signs: ['Klunkerkäfer haben hinten einen weichen Po.'] }),
  R('k2', 'klunker', 8, 12, 2, 2, `D r1 l1 l0; f 26; c 2; b 14 11 5 11 #; b 1 12 8 2 #; p 16 10 N; p 24 25 L; b 24 8 5 1 #; p 26 7 w; p 8 25 k; p 22 5 b; p 3 11 $; p 9 19 ==`, { name: 'Glitzerdom', folk: ['fledi'] }),
  R('k3', 'klunker', 5, 13, 3, 1, `D l0 r0; f 12:6 8:4 12:8 13:8 12:6 6:4 12:12; c 2; p 18 12 ^^^^^^^^; b 21 9 2 1 #; p 12 11 k; p 28 11 k; p 22 4 b; p 41 11 k
    b 38 2 9 5 #; b 41 4 4 2 .; b 40 4 1 2 C; b 38 4 2 2 .; p 44 5 p; p 7 7 $`, { name: 'Scherbengang' }),
  R('k4', 'klunker', 3, 12, 2, 2, `D r1 r0 u0; f 26; c 2; p 5 25 A; b 1 16 30 2 #; b 14 16 4 2 C; p 8 23 ====; p 13 20 ======; p 10 13 ====; b 24 12 7 4 #; p 5 9 ===; p 24 25 k; p 28 11 $; p 20 15 k`, { name: 'Quakschrein', skill: 'quak' }),
  R('k5', 'klunker', 5, 12, 3, 1, `D l0 r0 u1; f 12:14 10:4 12:30; c 3; b 22 1 4 2 C; p 18 8 ====; p 26 6 ====; b 38 3 2 9 C; p 8 11 k; p 32 11 k; p 12 5 b; p 43 11 $; p 30 5 $`, { name: 'Kristallwand' }),
  R('k7', 'klunker', 6, 11, 2, 1, `D d0 l0 r0; f 12; c 2; p 14 11 L; p 20 11 E; p 25 11 $; p 27 11 $`, { name: 'Karlas Vorzimmer' }),
  R('k8', 'klunker', 4, 11, 2, 1, `D l0 r0; f 12; c 1; p 9 11 B`, { name: 'Karlas Schatzkammer', boss: 'krabbe' }),
  R('k9', 'klunker', 3, 11, 1, 1, `D r0 d0; f 12; c 3; b 10 1 1 10 #; p 13 11 A; p 3 11 $`, { name: 'Flunderschrein', skill: 'flat' }),
  R('k10', 'klunker', 8, 11, 2, 1, `D l0 r0; f 12; c 2; b 8 2 15 9 #; b 12 6 5 3 .; b 14 9 2 2 .; p 12 8 h; p 26 11 k; p 5 11 S`, { name: 'Ritze', signs: ['Bitte flach atmen.'] }),
  R('k11', 'klunker', 10, 11, 2, 1, `D l0 r0; f 12:8 9:4 12:20; c 2; b 21 2 2 10 C; b 13 4 5 1 #; p 15 3 q; p 15 11 k; p 26 11 k; p 27 5 b`, { name: 'Klunkersteg', tads: ['schlacks'] }),

  /* ------------------------------------------------------------ Badehaus */
  R('b1', 'bad', 10, 9, 2, 1, `D l0 r0; f 12; c 2; b 13 2 7 9 #; p 6 11 s; p 25 11 S; p 23 11 $`, { name: 'Badehaustür', signs: ['Badehaus. Eintritt nur für Flundern.'] }),
  R('b2', 'bad', 8, 8, 2, 2, `D r1 l1 l0; f 26; c 2; b 9 23 1 3 #; b 21 23 1 3 #; b 10 23 11 3 ~; b 1 12 6 11 #; p 12 19 ======; p 8 15 ====; p 26 25 N; p 13 23 e; p 18 23 e; p 20 9 m; p 4 25 s; p 29 25 $; p 3 11 $`, { name: 'Planschbecken', folk: ['quacki'] }),
  R('b3', 'bad', 5, 9, 3, 1, `D l0 r0; f 12:6 13:36 12:6; c 1; b 6 10 36 3 ~; b 5 10 1 2 #; b 42 10 1 2 #; p 14 10 ====; p 28 10 ====; p 20 10 e; p 36 10 e; p 16 5 o; p 24 5 o; b 28 4 4 1 #; p 29 3 w; p 30 9 s; p 10 12 $`, { name: 'Schwimmhalle' }),
  R('b4', 'bad', 4, 8, 1, 3, `D r1 r2 r0 l0; f 40; c 2; b 1 36 14 4 ~; b 11 26 4 11 #; b 1 12 4 11 #; b 11 12 4 11 #; p 5 32 ====; p 3 21 ===; p 10 17 ===; p 7 36 e; p 6 8 m; p 3 39 $`, { name: 'Wasserrohr' }),
  R('b5', 'bad', 5, 10, 3, 1, `D l0; f 12; c 3; b 1 4 46 8 ~; b 14 3 3 6 #; b 24 7 4 5 #; b 34 3 3 6 #; p 24 6 ^^^^; p 43 11 h; p 20 10 g; p 39 6 g; p 31 11 $; p 10 11 $`, { name: 'Tiefes Becken' }),
  R('b6', 'bad', 5, 8, 3, 1, `D l0 r0 u1; f 12:8 10:4 13:10 12:8 9:4 12:14; c 2; b 12 11 10 2 ~; p 17 9 ====; p 23 6 ====; p 17 3 =====; p 9 9 s; p 28 11 s; p 40 11 s; p 36 5 m; p 31 8 $; p 16 11 e; p 20 2 Q`, { name: 'Seifengang', quests: ['stoepsel'] }),
  R('b7', 'bad', 6, 7, 3, 1, `D d0 l0 r0; f 12; c 2; p 14 11 L; p 19 11 E; p 26 11 s; p 34 8 ====; p 36 7 $; p 40 11 s; p 3 11 $`, { name: 'Umkleide' }),
  R('b8', 'bad', 3, 7, 3, 1, `D l0 r0; f 12:9 13:30 12:9; c 1; b 9 11 30 2 ~; p 13 9 ====; p 31 9 ====; p 22 9 ====; p 24 8 B`, { name: 'Admiral Quietschs Hafen', boss: 'quietsch' }),
  R('b9', 'bad', 2, 7, 1, 1, `D r0 d0; f 12; c 3; p 12 11 A; p 6 12 XXXX; p 3 11 $`, { name: 'Kieselschrein', skill: 'stone' }),
  R('b10', 'bad', 2, 8, 2, 1, `D u0 r0; f 12; c 1; b 1 4 30 8 ~; b 12 1 2 8 #; b 20 6 2 6 #; p 3 3 ===; p 16 11 w; p 25 9 g; p 10 11 $; p 6 10 Q`, { name: 'Abfluss', quests: ['kueken'] }),
  R('b11', 'bad', 9, 7, 3, 1, `D l0 r0; f 12; c 1; b 12 5 12 7 #; b 16 5 2 7 .; b 18 9 6 3 .; b 16 5 2 1 X; p 22 4 w; p 6 11 s; p 30 11 v; p 38 11 s; p 34 7 ====; p 35 6 $; p 21 11 $; p 9 11 S`, { name: 'Heizungskeller', signs: ['Risse im Boden? Kieselbauch voran!'] }),

  /* ------------------------------------------------------------ Pumpwerk */
  R('p1', 'pumpe', 14, 10, 2, 1, `D l0 r0; f 12; c 1; b 10 5 12 7 #; b 14 5 2 7 .; b 16 9 6 3 .; b 14 5 2 1 X; p 26 11 z; p 19 4 v; p 7 11 S; p 20 11 $`, { name: 'Pumpenhaus', signs: ['Vorsicht, dünner Deckel.'] }),
  R('p2', 'pumpe', 16, 9, 2, 2, `D l1 r1 r0; f 26; c 2; b 24 12 7 11 #; p 12 25 F; p 14 14 =====; p 6 15 ===; p 7 14 $; p 20 25 N; p 27 25 z; p 28 11 v; b 2 8 4 1 #; p 3 7 w; p 5 19 m`, { name: 'Dampfhalle', folk: ['schraub'] }),
  R('p3', 'pumpe', 18, 10, 3, 1, `D l0 r0; f 12:16 13:4 12:28; c 2; b 7 12 8 1 >; p 16 12 ^^^^; b 22 12 9 1 <; p 25 11 J; p 34 11 J; p 38 11 v; p 11 11 z; p 28 11 z; p 42 11 $; p 32 8 ====; p 33 7 $; p 35 7 Q`, { name: 'Förderband', quests: ['schraube'] }),
  R('p4', 'pumpe', 21, 8, 1, 3, `D l2 l1 l0; f 40; c 2; b 1 26 5 11 #; b 1 12 5 11 #; p 8 39 F; b 10 31 5 1 #; p 13 30 F; p 7 22 ===; p 12 18 ===; p 7 15 ===; p 4 39 $; p 3 25 v; p 9 8 b`, { name: 'Steigrohr' }),
  R('p5', 'pumpe', 18, 9, 3, 1, `D l0 r0; f 12:8 13:8 12:4 13:10 12:18; c 1; p 8 12 ^^^^^^^^; p 20 12 ^^^^^^^^^^; p 12 6 o; p 25 5 o; b 37 3 5 1 #; p 39 2 q; p 32 7 ===; p 18 11 v; p 35 11 z; p 44 11 $`, { name: 'Kolbenbrücke', tads: ['zack'] }),
  R('p6', 'pumpe', 18, 8, 3, 1, `D r0 l0; f 12:8 11:6 12:6 13:6 12:22; c 2; p 20 12 ^^^^^^; p 22 9 ==; b 30 12 10 1 >; p 34 11 J; p 38 11 J; p 10 10 v; p 28 11 z; p 42 11 z; b 14 5 4 1 #; p 15 4 w; p 10 8 ===; p 5 11 $`, { name: 'Ventilflur' }),
  R('p7', 'pumpe', 16, 7, 2, 2, `D r1 r0 l0 u1; f 26; c 2; p 8 25 L; p 13 25 E; b 1 12 6 11 #; b 24 12 7 11 #; p 19 25 F; p 14 14 ====; p 17 7 ====; p 19 2 ===; b 29 1 2 7 ^; p 4 25 $; p 4 11 z`, { name: 'Kesselraum' }),
  R('p8', 'pumpe', 18, 7, 3, 1, `D l0 r0; f 12; c 1; p 9 8 ====; p 35 8 ====; p 30 11 B`, { name: 'Ottokars Maschine', boss: 'schnecke' }),
  R('p9', 'pumpe', 21, 7, 1, 1, `D l0; f 12; c 2; p 8 11 A; p 13 7 $; p 12 8 ===`, { name: 'Blubberschrein', skill: 'bubble' }),
  R('p10', 'pumpe', 14, 7, 2, 1, `D l0 r0; f 12:10 13:11 12:11; c 1; p 10 12 ^^^^^^^^^^^; p 15 6 o; p 25 11 z; p 5 11 v; b 21 4 5 1 #; p 23 3 w`, { name: 'Überlauf' }),
  R('p11', 'pumpe', 17, 6, 2, 1, `D d0; f 12:16 13:6 12:10; c 1; p 16 12 ^^^^^^; p 28 11 h; p 24 11 z; b 10 12 6 1 <; p 14 6 v; p 13 7 ===; p 30 11 $`, { name: 'Ölkammer' }),

  /* ------------------------------------------------------------ Glimmtiefe */
  R('t1', 'tiefe', 11, 16, 2, 2, `D r0 l1; f 26; c 2; b 8 5 2 15 #; b 10 6 21 12 ~; b 10 18 21 2 #; b 18 10 3 8 #; p 14 14 g; p 12 17 $; p 25 15 g; p 28 25 w; p 20 25 i; p 24 25 $; p 3 25 S`, { name: 'Schleuse', dark: true, signs: ['Ab hier ist es dunkel. Und ein bisschen schön.'] }),
  R('t2', 'tiefe', 8, 17, 3, 1, `D l0 r0; f 12:8 13:5 12:6 10:4 13:6 12:19; c 1; p 8 12 ^^^^^; p 23 12 ^^^^^^; p 26 6 o; b 34 8 3 1 T; b 39 5 3 1 T; b 44 4 3 1 #; p 45 3 w; p 16 11 i; p 33 11 i; p 21 9 $; p 40 11 i`, { name: 'Glimmgang', dark: true }),
  R('t3', 'tiefe', 6, 16, 2, 3, `D r1 r2 l0; f 40; c 2; b 24 26 7 11 #; b 1 12 6 2 #; p 14 31 ====; p 8 35 ====; b 17 22 4 1 T; b 10 18 4 1 T; p 17 14 ====; p 10 10 ===; p 20 39 N; p 12 28 i; p 26 36 i; p 5 39 $; p 29 25 $`, { name: 'Laternenschlucht', dark: true, folk: ['luzi'] }),
  R('t4', 'tiefe', 8, 18, 3, 1, `D l0 r0; f 12:9 13:6 12:7 13:5 12:4 9:4 12:13; c 1; p 9 12 ^^^^^^; p 22 12 ^^^^^; p 7 11 M; p 19 11 M; p 30 11 M; p 16 11 i; p 33 8 $; p 38 11 i; b 36 3 4 1 #; p 37 2 $; p 42 11 r`, { name: 'Hüpfpilze', dark: true }),
  R('t5', 'tiefe', 11, 18, 2, 2, `D l0 r0 l1; f 26; c 2; b 1 12 9 11 #; b 22 12 9 2 #; p 10 12 ============; p 4 11 L; p 8 11 E; p 25 11 $; p 16 25 i; p 22 25 i; p 28 25 $; p 14 21 ====; p 9 17 ===; p 16 20 w`, { name: 'Laternellas Schwelle', dark: true }),
  R('t6', 'tiefe', 13, 18, 3, 1, `D l0 r0; f 12; c 1; p 12 8 ====; p 32 8 ====; p 30 7 B`, { name: 'Laternellas Traum', boss: 'laterne', dark: true }),
  R('t7', 'tiefe', 16, 18, 1, 1, `D l0 u0; f 12; c 2; p 11 11 A; b 2 8 3 1 T; b 11 6 3 1 T; b 2 3 3 1 T`, { name: 'Leuchtschrein', skill: 'glow', dark: true }),
  R('t8', 'tiefe', 4, 16, 2, 1, `D r0; f 12:12 13:9 12:11; c 1; p 12 12 ^^^^^^^^^; b 14 9 2 1 T; b 18 7 2 1 T; p 3 11 q; p 7 11 w; p 26 11 i`, { name: 'Stille Ecke', dark: true, tads: ['igel'] }),
  R('t9', 'tiefe', 8, 19, 3, 1, `D r0; f 12:9 13:28 12:11; c 1; b 9 12 28 1 ^; b 33 9 2 1 T; b 27 8 3 1 T; b 21 6 2 1 T; b 14 8 3 1 T; p 4 11 p; p 24 4 i; p 40 11 i; p 7 11 $; p 2 11 $`, { name: 'Traumsteg', dark: true }),
  R('t10', 'tiefe', 14, 17, 3, 1, `D d2; f 12:10 13:16 12:22; c 1; b 10 12 16 1 ^; b 22 9 2 1 T; b 15 8 3 1 T; p 4 11 w; p 7 11 Q; p 30 11 i; p 2 11 $`, { name: 'Vergessene Kammer', dark: true, quests: ['docht'] }),

  /* ------------------------------------------------------------ Himmelsrand */
  R('h1', 'himmel', 12, 2, 2, 2, `D d0 l0 r0; f 26; c 1; p 19 25 L; p 25 25 E; b 1 12 6 2 #; b 25 12 6 2 #; p 11 20 o; p 16 14 o; p 21 20 o; p 14 9 ====; p 6 21 ===; p 24 7 f; p 16 8 w; p 29 11 $`, { name: 'Brunnenkranz' }),
  R('h2', 'himmel', 9, 2, 3, 1, `D r0 u0; f 12:16 13:22 12:10; c 1; b 16 12 22 1 ^; p 33 9 o; p 26 6 o; b 18 8 4 1 T; p 11 9 ====; p 1 6 ====; p 6 3 ====; p 2 5 h; p 13 11 f; p 24 3 f; p 6 11 $`, { name: 'Rosenrand' }),
  R('h3', 'himmel', 14, 2, 3, 1, `D l0 u2; f 12:10 13:26 12:12; c 1; b 10 12 26 1 ^; p 12 9 ===; p 19 6 ===; b 26 8 3 1 T; p 32 7 o; p 42 9 ====; p 34 6 ====; p 38 3 ====; p 22 2 f; p 38 11 f; p 45 11 w; p 20 5 $`, { name: 'Efeusims' }),
  R('h4', 'himmel', 9, 1, 2, 1, `D d0 r0; f 12:14 9:5 12:13; c 1; p 16 8 f; p 25 11 f; b 1 5 4 1 #; p 2 4 w; p 7 8 ===; p 27 11 $; p 3 11 $`, { name: 'Moosdach' }),
  R('h5', 'himmel', 15, 1, 2, 1, `D d1 l0; f 12; c 1; p 16 8 ====; p 8 5 ====; p 10 4 w; p 10 11 f; p 18 7 f; p 3 11 $`, { name: 'Dachrinne' }),
  R('h8', 'himmel', 11, 1, 2, 1, `D l0 r0; f 12:8 13:14 12:10; c 1; b 8 12 14 1 ^; p 14 8 oo; p 24 11 f; p 4 11 $`, { name: 'Eimerkette' }),
  R('h6', 'himmel', 13, 1, 2, 1, `D l0 r0 u0; f 12; c 2; p 18 11 L; p 24 11 $; p 26 11 $; p 11 9 ====; p 3 6 ====; p 6 3 ====`, { name: 'Unter dem Nest' }),
  R('h7', 'himmel', 11, 0, 4, 1, `D d2; f 12; c 0; b 0 0 1 12 #; b 63 0 1 12 #; p 14 8 ====; p 46 8 ====; p 24 11 B`, { name: 'Das Nest', boss: 'storch' }),
];

const cache = new Map<boolean, { rooms: Map<string, Room>; map: (Room | null)[] }>();
/** All rooms, ready to use, and which room covers which square. The looking-glass well is the same world, mirrored. */
export function world(mirror = false) {
  let w = cache.get(mirror);
  if (!w) {
    const rooms = new Map<string, Room>(), map: (Room | null)[] = Array(WORLD_W * WORLD_H).fill(null);
    for (const d of ROOMS) { const r = parse(d, mirror ? WORLD_W : 0); rooms.set(r.id, r); for (let y = 0; y < r.ch; y++) for (let x = 0; x < r.cw; x++) { const i = (r.cy + y) * WORLD_W + r.cx + x; if (map[i]) throw new Error(`${r.id} and ${map[i]!.id} share a square`); map[i] = r; } }
    cache.set(mirror, (w = { rooms, map }));
  }
  return w;
}
export const roomAt = (cx: number, cy: number, mirror = false) => (cx < 0 || cy < 0 || cx >= WORLD_W || cy >= WORLD_H ? null : world(mirror).map[cy * WORLD_W + cx]);
