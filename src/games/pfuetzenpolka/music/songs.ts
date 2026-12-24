import type { SongSpec } from './arrange';

/** All tunes are original and written by hand. See arrange.ts for the notation. */
export const SONGS = {
  /* ---------------------------------------- the rain barrel */
  tropfen: {
    id: 'tropfen', title: 'Erster Tropfen', bpm: 96, key: 0, groove: 'walk', grid: 2,
    band: { lead: 'marimba', second: 'clarinet', bass: 'pizz', comp: 'uke', arp: 'box' },
    sections: {
      I: { chords: 'C F,G', lead: '.8 | .8' },
      A: { chords: 'C Am F G C Am F,G C', lead: "e2 g2 c'2 g2 | a2 g2 e4 | f2 a2 c'2 a2 | g6 .2 | e2 g2 c'2 g2 | a2 c'2 e'4 | d'2 c'2 b2 d'2 | c'6 .2" },
      B: { chords: 'F Em Dm C F Am D7 G', lead: "a2 a2 c'2 c'2 | b2 a2 g4 | f2 f2 a2 a2 | g2 f2 e4 | a2 b2 c'2 d'2 | e'4 c'4 | d'2 d'2 c'2 b2 | g6 .2" },
    },
    form: 'I0 A1 B1 A2* B2 A3',
  },
  stiefel: {
    id: 'stiefel', title: 'Gummistiefelpolka', bpm: 112, key: 2, groove: 'polka', grid: 4,
    band: { lead: 'accordion', second: 'clarinet', bass: 'tuba', comp: 'uke', arp: 'xylo' },
    sections: {
      I: { chords: 'C G7', lead: ".16 | .16" },
      A: { chords: 'C C G7 G7 G7 G7 C C', lead: "g2 e2 g2 c'2 e'2 c'2 g4 | a2 g2 e2 g2 c'4 .4 | b2 a2 g2 f2 d2 f2 b4 | a2 g2 f2 a2 g4 .4 | b2 g2 b2 d'2 f'2 d'2 b4 | a2 b2 c'2 d'2 b4 g4 | e'2 d'2 c'2 b2 a2 b2 c'2 d'2 | c'4 g4 c'4 .4" },
      B: { chords: 'F F C C G7 G7 C,G7 C', lead: "c'4 a2 c'2 f'4 c'4 | a2 b_2 c'2 a2 f4 .4 | g4 e2 g2 c'4 g4 | e2 f2 g2 e2 c4 .4 | d2 e2 f2 g2 a2 b2 c'2 d'2 | b4 d'4 g4 .4 | e'2 .2 e'2 .2 d'2 .2 d'2 .2 | c'4 c'4 c'4 .4" },
      C: { chords: 'C F C G7 C F G7 C', lead: "c' b c' d' c'2 g2 e2 g2 c'4 | a g a b a2 f2 c'2 a2 f4 | g f# g a g2 e2 c'2 g2 e'4 | d' c' d' e' d'2 b2 g4 .4 | c' b c' d' c'2 g2 e2 g2 c'4 | a g a c' f'2 c'2 a2 c'2 f'4 | b2 d'2 f'2 d'2 b2 a2 g2 b2 | c'4 g4 c'4 .4" },
    },
    form: 'I0 A1 A2 B2* A2 C3 A3',
  },
  schneckenpost: {
    id: 'schneckenpost', title: 'Schneckenpost', bpm: 94, key: 5, groove: 'swing', grid: 2,
    band: { lead: 'clarinet', second: 'vibes', bass: 'upright', comp: 'guitar', pad: 'strings' },
    sections: {
      I: { chords: 'C Am7,G7', lead: '.8 | .8' },
      A: { chords: 'C Am7 Dm7 G7 Em7 A7 Dm7 G7', lead: "g6 e2 | a6 g2 | f4 a4 | g8 | b6 g2 | c#'6 a2 | d'4 c'4 | b8" },
      Z: { chords: 'C Am7 Dm7 G7 Em7 A7 Dm7,G7 C', lead: "g6 e2 | a6 g2 | f4 a4 | g8 | b6 g2 | c#'6 a2 | d'4 b4 | c'8" },
      B: { chords: 'F Fm C A7 D7 D7 G7 G7', lead: "a2 b c'2 a f2 | a_2 g a_2 c' f'2 | e'6 c'2 | c#'2 e'2 g4 | f#2 a2 c'2 d'2 | e'2 d'2 c'2 a2 | b6 d'2 | g4 .4" },
    },
    form: 'I0 A1 Z2 B2* A2 B3 Z3',
  },
  wurmwalzer: {
    id: 'wurmwalzer', title: 'Wurmwalzer', bpm: 162, key: 0, groove: 'walzer', grid: 2,
    band: { lead: 'clarinet', second: 'accordion', bass: 'tuba', comp: 'accordion', arp: 'bells', boss: 'trombone' },
    sections: {
      I: { chords: 'Am Am E7 E7', lead: '.6 | .6 | .6 | .6' },
      A: { chords: 'Am E7 Am E7 E7 Am E7 Am', turns: 'bbppbbpp', lead: "a2 c'2 e'2 | d'3 c' b2 | a2 c'2 e'2 | d'3 c' b2 | b2 d'2 g#2 | a4 e2 | b2 d'2 g#2 | a4 .2" },
      B: { chords: 'F C G7 C F C G7 C', lead: "a4 c'2 | g4 e2 | f2 g2 a2 | g6 | a4 c'2 | e'4 c'2 | d'2 c'2 b2 | c'4 .2" },
      C: { chords: 'Dm Am E7 Am Dm Am B7 E7', lead: "f'2 e' d' c' d' | e'2 c'2 a2 | b c' d' b g#2 | a4 e2 | f'2 e' d' c' d' | e'2 a2 c'2 | b2 d#'2 f#'2 | e'4 .2" },
      D: { chords: 'Am E7 Am E7 Am E7 E7 Am', lead: "a2 c'2 e'2 | d'3 c' b2 | c'2 e'2 a'2 | g#'4 .2 | a'2 e'2 c'2 | b c' d' c' b2 | g#2 b2 e'2 | a4 .2" },
    },
    form: 'I1 A2 B2 A2 C2* B3 A2 C3 D3',
  },

  /* ---------------------------------------- the roofs at night */
  dachrinne: {
    id: 'dachrinne', title: 'Dachrinnenswing', bpm: 128, key: 5, groove: 'swing', grid: 2,
    band: { lead: 'mute', second: 'clarinet', bass: 'upright', comp: 'piano' },
    sections: {
      I: { chords: 'C A7 Dm7 G7', lead: '.8 | .8 | .8 | .8' },
      A: { chords: 'C A7 Dm7 G7 C A7 Dm7,G7 C', lead: "g e g c' . a . g | a . c#' . e'2 .2 | d' . a . f d f a | b2 . g . d f . | e g c' e' . c' . a | c#' . a . g2 .2 | f a d' f' . d' b . | c'2 . g c'2 .2" },
      B: { chords: 'E7 E7 A7 A7 D7 D7 G7 G7', lead: "g#2 b2 e'2 d' b | . g# . b e'2 .2 | g2 a2 c#'2 e' c#' | . a . c#' e'2 .2 | f#2 a2 d'2 c' a | . f# . a c'2 .2 | b . d' . f' . d' b | g . g . g' . .2" },
    },
    form: 'I1 A2 A2 B2* A2 B3 A3',
  },
  laternenblues: {
    id: 'laternenblues', title: 'Laternenblues', bpm: 92, key: -3, groove: 'blues', grid: 3,
    band: { lead: 'sax', second: 'mute', bass: 'upright', comp: 'organ' },
    sections: {
      I: { chords: 'C7 G7', lead: '.12 | .12' },
      A: { chords: 'C7 F7 C7 C7 F7 F7 C7 A7 Dm7 G7 C7 G7', lead: "g3 a2 c' e_'3 c'3 | a3 c'2 a f6 | g3 a2 c' e_'3 c'2 a | g6 .6 | c'3 a2 c' e_'3 c'3 | a2 g f3 .6 | g3 a2 c' e'3 c'2 a | g3 .3 c#'3 e'3 | d'3 c'2 a f3 a3 | b3 a2 g f3 d3 | c'2 a g3 e_2 e c3 | .6 g3 b3" },
      B: { chords: 'C7 F7 C7 C7 F7 F7 C7 A7 Dm7 G7 C7 C7', lead: "e_'2 c' a3 c'3 .3 | e_'2 c' a3 f3 .3 | e_'2 c' a3 c'3 g3 | e6 .6 | f'2 e_' c'3 a3 .3 | f'2 e_' c'3 f'3 .3 | e'2 c' g3 e'3 c'3 | c#'6 a3 .3 | d'2 d' f'3 d'3 a3 | g'2 f' d'3 b3 g3 | c'3 e_'2 e' g'3 e'3 | c'6 .6" },
    },
    form: 'I1 A2 B2* B3',
  },
  katzenbossa: {
    id: 'katzenbossa', title: 'Nasse Katze', bpm: 122, key: 5, groove: 'bossa', grid: 2,
    band: { lead: 'flute', second: 'vibes', bass: 'upright', comp: 'guitar', pad: 'strings' },
    sections: {
      I: { chords: 'Am7 D7 Am7 E7', lead: '.8 | .8 | .8 | .8' },
      A: { chords: 'Am7 Am7 D7 D7 Dm7 E7 Am7 Am7', lead: "e'2 . c'2 . a2 | b . c' . e'2 .2 | f#'2 . d'2 . a2 | c' . b . a2 .2 | f'2 . d'2 . a2 | g# . b . d'2 e' . | c'2 . a2 . e2 | a4 .4" },
      B: { chords: 'FM7 Em7 Dm7 CM7 FM7 Em7 B7 E7', lead: "a . c' e'2 . c'2 | b . g b2 . e2 | a . f a . c' d'2 | b . g e2 . .2 | a . c' e'2 . g'2 | e' . d' b2 . g2 | a . b d#'2 . f#'2 | e'4 g#2 .2" },
    },
    form: 'I1 A1 A2 B2* A2 B3 A3',
  },
  rattenska: {
    id: 'rattenska', title: 'Kanalrattenska', bpm: 148, key: 3, groove: 'ska', grid: 2,
    band: { lead: 'trumpet', second: 'trombone', bass: 'finger', comp: 'organ', boss: 'sax' },
    sections: {
      I: { chords: 'Am G F E7', lead: '.8 | .8 | .8 | .8' },
      A: { chords: 'Am G Am G F E7 F E7', turns: 'bbppbbpp', lead: "a . a c' . a e' . | d' b . g . g a . | a . a c' . a e' . | d' b . g . g a . | f . f a . f c' . | b g# . e . g# b . | f . f a . f c' . | b g# . e . g# b ." },
      B: { chords: 'C G Am F C G F,G C', lead: "e'2 d' c' . g . g | d'2 c' b . g . . | c'2 b a . e . e | f a c' f' . c' . . | e'2 d' c' . g . g | d' e' f' d' . b . g | a . c' . b . d' . | c'2 . c' c' . .2" },
      C: { chords: 'Am Am Dm Dm E7 E7 Am E7', lead: "a c' e' c' a c' e' c' | a c' e' c' a2 .2 | a d' f' d' a d' f' d' | a d' f' d' a2 .2 | g# b e' b g# b d' b | g# b d' b e'2 .2 | a . c' . e' . a' . | g#' . e' . b . g# ." },
    },
    form: 'I1 A2 B2 A2 C2* B3 A2 C3 B3',
  },

  /* ---------------------------------------- the pond */
  seerosenboot: {
    id: 'seerosenboot', title: 'Seerosenboot', bpm: 86, key: 5, groove: 'lilt', grid: 3,
    band: { lead: 'flute', second: 'marimba', bass: 'pizz', comp: 'guitar', arp: 'marimba', pad: 'strings' },
    sections: {
      I: { chords: 'C F,G', lead: '.12 | .12' },
      A: { chords: 'C Am F G C Em F,G C', lead: "g2 e g2 c' b3 g3 | a2 g e3 c'6 | a2 f a2 c' d'3 c'3 | b6 g3 .3 | g2 e g2 c' e'3 d'3 | b2 g b2 d' e'6 | c'2 a f3 d'2 b g3 | c'9 .3" },
      B: { chords: 'Am Em F C Dm Am D7 G', lead: "e' c' a e' c' a e'3 d'2 c' | b g e b g e b3 .3 | a f c a f c a3 g2 f | g e c g e c g3 .3 | f a d' f' d' a f3 a3 | e a c' e' c' a e3 a3 | f# a c' d'3 c' a f# a3 | g6 b3 d'3" },
    },
    form: 'I0 A1 A2 B2* A2 B3 A3',
  },
  gluehfunk: {
    id: 'gluehfunk', title: 'Glühwürmchenfunk', bpm: 102, key: -2, groove: 'funk', grid: 4,
    band: { lead: 'pluck', second: 'rhodes', bass: 'finger', comp: 'rhodes' },
    sections: {
      I: { chords: 'Am7 D7', lead: '.16 | .16' },
      A: { chords: 'Am7 D7 Am7 D7 FM7 G Am7 Am7', lead: "a . c' . a . . g a . . e g . a . | a . c' . d' . c' a . c' . . .4 | a . c' . a . . g a . . c' d' . e' . | e' . d' . c' . a g . a . . .4 | f . a . c' . . a c' . . e' . . c' . | g . b . d' . . b d' . . f' . . d' . | e' e' . d' . c' . a c' . a . g . e . | a4 .4 a . a . .4" },
      B: { chords: 'Dm7 Em7 FM7 G Dm7 Em7 FM7 G', lead: "d'3 a3 f2 a4 .4 | e'3 b3 g2 b4 .4 | f'3 c'3 a2 c'4 .2 c' d' | e'3 d'3 b2 g4 .4 | d' . f' . d' . a . f . a . d'4 | e' . g' . e' . b . g . b . e'4 | f'2 e'2 c'2 a2 c'2 e'2 f'2 g'2 | g'2 . f' . d' . b . g . . .4" },
    },
    form: 'I1 A1 A2 B2* A3 B3 A3',
  },
  libellenflug: {
    id: 'libellenflug', title: 'Libellenflug', bpm: 144, key: 2, groove: 'flight', grid: 2,
    band: { lead: 'violin', second: 'xylo', bass: 'pizz', comp: 'guitar', pad: 'strings' },
    sections: {
      I: { chords: 'Am F G E7', lead: ".8 | .8 | .8 | .8" },
      A: { chords: 'Am F C G Am F G E7', lead: "a e' c' e' a e' c' e' | f c' a c' f c' a c' | g e' c' e' g e' c' e' | g d' b d' g d' b d' | a c' e' a' e' c' e' c' | f a c' f' c' a c' a | b d' g' d' b d' g b | e' b g# b e'2 .2" },
      B: { chords: 'F G Am Am F G C E7', lead: "c'3 d' c'2 a2 | d'3 e' d'2 b2 | e'3 f' e'2 c'2 | a2 b2 c'2 e'2 | f'3 e' c'2 a2 | g'3 f' d'2 b2 | e'4 g'4 | g#'2 e'2 b2 .2" },
      Z: { chords: 'F G Am Am F G E7 Am', lead: "c'3 d' c'2 a2 | d'3 e' d'2 b2 | e'3 f' e'2 c'2 | a2 b2 c'2 e'2 | f'3 e' c'2 a2 | g'3 f' d'2 b2 | g#'2 e'2 b2 d'2 | a6 .2" },
    },
    form: 'I1 A1 B2 A2* B2 A3 B3 Z3',
  },
  welstango: {
    id: 'welstango', title: 'Welstango', bpm: 120, key: 0, groove: 'tango', grid: 4,
    band: { lead: 'violin', second: 'clarinet', bass: 'upright', comp: 'piano', pad: 'strings', boss: 'bandoneon' },
    sections: {
      I: { chords: 'Am E7', lead: '.16 | .16' },
      A: { chords: 'Am E7 Am E7 Dm Am Dm Am', turns: 'bbppbbpp', lead: "a2 . a c'2 . b a2 g#2 a4 | b2 . b d'2 . c' b2 a2 g#4 | a2 . a c'2 . b a2 g#2 a4 | b2 . b d'2 . c' b2 a2 g#4 | f'3 e' d'2 c'2 b2 a2 d'4 | e'3 d' c'2 b2 a2 g#2 a4 | f'3 e' d'2 c'2 b2 a2 d'4 | e'3 d' c'2 b2 a2 g#2 a4" },
      B: { chords: 'F C E7 Am F C B7 E7', lead: "c'6 a2 f4 a4 | g6 e2 c4 e4 | g#2 b2 e'4 d'2 c'2 b4 | a2 b2 c'2 e'2 a4 .4 | a'4 g' f' e' d' c'4 a4 | g'4 f' e' d' c' g4 e4 | d#' f#' a' f#' d#'2 b2 d#'4 f#'4 | e' . e' . e' . e' . g#'4 .4" },
      D: { chords: 'Am E7 Am A7 Dm Am E7 Am', lead: "a2 . a c'2 . b a2 g#2 a4 | b2 . b d'2 . c' b2 a2 g#4 | c'2 . c' e'2 . d' c'2 b2 c'4 | c#' e' g' e' c#'4 a4 .4 | f'3 e' d'2 c'2 b2 a2 d'4 | e'3 d' c'2 b2 a2 c'2 e'4 | g#' f#' g#' b g#2 b2 e'2 d'2 b4 | a4 e'4 a4 .4" },
    },
    form: 'I1 A2 B2* A2 B3 D3',
  },

  /* ---------------------------------------- the bay */
  strandgut: {
    id: 'strandgut', title: 'Strandgutreggae', bpm: 78, key: 5, groove: 'reggae', grid: 4,
    band: { lead: 'whistle', second: 'trombone', bass: 'finger', comp: 'organ' },
    sections: {
      I: { chords: 'C F,G', lead: '.16 | .16' },
      A: { chords: 'C Am F G C Am F,G C', lead: "e'3 c' e'3 c' g4 .4 | e'3 d' c'3 a e4 .4 | a3 f a3 c' f'4 e'2 d'2 | d'6 b2 g4 .4 | e'3 c' e'3 c' g4 .4 | e'3 d' e'3 c' a4 .4 | f'3 e' d'3 c' b2 c'2 d'2 b2 | c'8 .8" },
      B: { chords: 'Am Em F C Dm Em F G', lead: "a2 c' e'3 c'2 a4 .4 | g2 b e'3 b2 g4 .4 | a2 c' f'3 c'2 a4 .4 | g2 c' e'3 c'2 g4 .4 | f a d' a f a d'2 f'4 .4 | g b e' b g b e'2 g'4 .4 | a'2 g'2 f'2 e'2 d'2 c'2 a4 | b2 d'2 g'4 .8" },
    },
    form: 'I1 A2 B2* A3 A3',
  },
  krabbencalypso: {
    id: 'krabbencalypso', title: 'Krabbencalypso', bpm: 108, key: 0, groove: 'calypso', grid: 4,
    band: { lead: 'steel', second: 'trumpet', bass: 'finger', comp: 'uke' },
    sections: {
      I: { chords: 'C G7', lead: '.16 | .16' },
      A: { chords: 'C F G7 C C F G7 C', lead: "g2 e' . c'2 e' . g'2 e'2 c'4 | a2 f' . c'2 f' . a'2 f'2 c'4 | b2 d' . g2 b . f'2 d'2 b4 | c' . e' . g' . e' . c'4 .4 | g2 e' . c'2 e' . g' a' g' e' c'4 | a2 f' . c'2 f' . a' g' f' d' c'4 | b d' f' d' b d' f' d' g'2 f'2 d'2 b2 | c'2 . g2 . c'2 .8" },
      B: { chords: 'F C G7 C F C D7 G7', lead: "a . a c' . a . f a4 .4 | g . g c' . g . e g4 .4 | f . f b . f . d f2 g2 a2 b2 | c'3 g3 e2 c4 .4 | c'3 d' f'3 d' c'4 a4 | c'3 d' e'3 d' c'4 g4 | f#3 a c'3 a d'4 c'4 | b2 d'2 f'2 d'2 g'4 .4" },
    },
    form: 'I1 A1 A2 B2* A2 B3 A3',
  },
  flaschenpost: {
    id: 'flaschenpost', title: 'Flaschenpost', bpm: 104, key: 5, groove: 'shanty', grid: 3,
    band: { lead: 'accordion', second: 'whistle', bass: 'upright', comp: 'guitar' },
    sections: {
      I: { chords: 'Am G', lead: '.12 | .12' },
      A: { chords: 'Am Am G G Am Am G,Em Am', lead: "e'2 e' e'2 d' c'2 b a3 | a2 b c'2 d' e'6 | d'2 d' d'2 c' b2 a g3 | g2 a b2 c' d'6 | e'2 e' e'2 d' c'2 b a3 | a2 b c'2 d' e'3 a'3 | g'2 e' d'2 b e'2 d' b2 g | a9 .3" },
      B: { chords: 'C G Am Em F C G E7', lead: "g'3 e'2 g' e'3 c'3 | d'2 e' d'2 b g6 | c'2 d' e'2 c' a3 c'3 | b2 c' b2 g e6 | a2 b c'2 a f'3 e'2 d' | e'2 c' g2 c' e'6 | d'2 d' d'2 e' d'2 b g2 b | e'3 g#'3 e'3 .3" },
    },
    form: 'I1 A1 B2 A2* B2 A3 B3 A3',
  },
  krakensurf: {
    id: 'krakensurf', title: 'Krake am Klavier', bpm: 160, key: -3, groove: 'surf', grid: 2,
    band: { lead: 'surf', second: 'trumpet', bass: 'finger', comp: 'piano', boss: 'organ' },
    sections: {
      I: { chords: 'E7 E7 F E7', lead: '.8 | .8 | .8 | .8' },
      A: { chords: 'E7 Am E7 Am E7 F,E7 E7 F,E7', turns: 'bbppbbpp', lead: "e2 f g# . a b . | c' . b a . g# a . | e2 f g# . a b . | c' . b a . g# a . | b2 c' d' . c' b . | a . f a g# . e . | b2 c' d' . c' b . | a . f a g# . e ." },
      B: { chords: 'Am G F E7 Am G F,G Am', lead: "a' a' e' e' c' c' a a | g' g' d' d' b b g g | f' f' c' c' a a f f | g# b e' b g#'2 e'2 | a' a' e' e' c' c' a a | g' . d' . b . g . | f' . a . g' . b . | a'2 . a' a'2 .2" },
      C: { chords: 'Dm Am E7 Am Dm Am B7 E7', lead: "f'6 d'2 | e'6 c'2 | d'4 b4 | c'4 a4 | f'6 a'2 | e'6 c'2 | d#'4 f#'4 | e'2 e' e' g#'2 .2" },
    },
    form: 'I1 A2 B2 C1* A2 B3 A2 C3 B3',
  },

  /* ---------------------------------------- the clouds */
  nieselregen: {
    id: 'nieselregen', title: 'Nieselregen', bpm: 80, key: 3, groove: 'lofi', grid: 4,
    band: { lead: 'rhodes', second: 'vibes', bass: 'finger', comp: 'guitar', pad: 'pad', arp: 'box' },
    sections: {
      I: { chords: 'FM7 Em7', lead: '.16 | .16' },
      A: { chords: 'FM7 Em7 Dm7 CM7 FM7 Em7 Am7 Am7', lead: "e'3 c' a4 .2 g a c'4 | d'3 b g4 .2 e g b4 | c'3 a f4 .2 d f a4 | b3 g e8 .4 | e'3 c' a4 .2 a c' e'4 | g'3 e' b4 .2 b d' e'4 | c' d' e' g' e'4 d' c' a g a4 | a8 .8" },
      B: { chords: 'Dm7 G7 CM7 A7 Dm7 G7 CM7 E7', lead: "f' e' d' c' a2 f2 .2 a2 d'4 | f' d' b a g2 d2 .2 g2 b4 | e' d' c' b g2 e2 .2 g2 c'4 | c#' e' g' e' c#'4 a4 .4 | f'4 . d' f' a' g'2 f'2 d'4 | d'4 . b d' f' e'2 d'2 b4 | g'3 e' c'3 g e4 .4 | g#2 b2 d'2 e'2 g#'4 .4" },
    },
    form: 'I0 A1 B2* A2 A3',
  },
  blitzableiter: {
    id: 'blitzableiter', title: 'Blitzableiter', bpm: 124, key: 2, groove: 'neon', grid: 4,
    band: { lead: 'lead', second: 'chip', bass: 'moog', comp: 'pad', arp: 'pluck' },
    sections: {
      I: { chords: 'Am F C G', lead: '.16 | .16 | .16 | .16' },
      A: { chords: 'Am F C G Am F G E7', lead: "a4 e'4 d'2 c'2 b2 c'2 | a6 c'2 f4 .4 | g4 e'4 d'2 c'2 d'2 e'2 | d'6 b2 g4 .4 | a4 e'4 g'2 f'2 e'2 d'2 | c'4 a4 f'4 e'2 c'2 | d'2 . d' e'2 . d' b4 g4 | e'2 b2 g#2 b2 e'4 .4" },
      B: { chords: 'F G Am Em F G C E7', lead: "c' . f' . c' . a . c' . f' . a'4 | d' . g' . d' . b . d' . g' . b4 | e' . a' . e' . c' . e' . a' . e'4 | b . e' . b . g . b . e' . g'4 | a'3 g' f'3 e' c'4 a4 | g'3 f' d'3 b g4 b4 | c'3 d' e'3 g' e'4 c'4 | e' g#' b g#' e'2 b2 g#4 .4" },
      C: { chords: 'Am F C G Am F G Am', lead: "a c' e' c' a c' e' c' a' e' c' e' a4 | f a c' a f a c' a f' c' a c' f4 | g c' e' c' g c' e' c' g' e' c' e' g4 | g b d' b g b d' b g' d' b d' g4 | a c' e' c' a c' e' c' a' e' c' e' a4 | f a c' a f a c' a f' c' a c' f'4 | g' d' b d' g' d' b d' f' d' b g b2 d'2 | a4 a4 a4 .4" },
    },
    form: 'I1 A2 B2* A2 C3 B3 C3',
  },
  hagelkorn: {
    id: 'hagelkorn', title: 'Hagelkorn', bpm: 168, key: -2, groove: 'jungle', grid: 2,
    band: { lead: 'chip', second: 'lead', bass: 'moog', comp: 'rhodes', pad: 'pad', arp: 'box' },
    sections: {
      I: { chords: 'Am7 F G Em', lead: '.8 | .8 | .8 | .8' },
      A: { chords: 'Am7 F G Em Am7 F G E7', lead: "e' . . e' . d' c' . | a . . a . c' f . | g . . b . d' g' . | e' . d' b . g e . | e' . . e' . g' a' . | f' . . c' . a f . | g b d' g' . d' b . | e'2 g#'2 b2 .2" },
      B: { chords: 'F G Am C F G E7 E7', lead: "c'6 a2 | d'6 b2 | e'4 a'4 | g'4 e'4 | f'6 c'2 | g'6 d'2 | e'2 b2 g#2 b2 | e' e' e' e' g#'2 .2" },
      C: { chords: 'Am G F E7 Am G F,G Am', lead: "a c' e' a' . e' c' . | g b d' g' . d' b . | f a c' f' . c' a . | e g# b e' . b g# . | a c' e' a' . e' c' . | g b d' g' . d' b . | f' . c' . g' . d' . | a' . e' . a2 .2" },
    },
    form: 'I1 A2 B2* A2 C2 B3 A3 C3 B3 C3',
  },
  donnerlotte: {
    id: 'donnerlotte', title: 'Donnerlotte', bpm: 144, key: 0, groove: 'storm', grid: 2,
    band: { lead: 'trumpet', second: 'violin', bass: 'moog', comp: 'strings', arp: 'pluck', boss: 'choir' },
    sections: {
      I: { chords: 'Am F Dm E7', lead: '.8 | .8 | .8 | .8' },
      A: { chords: 'Am F Am F Dm E7 Dm E7', turns: 'bbppbbpp', lead: "a2 a c' e'2 d' c' | a2 f2 c'4 | a2 a c' e'2 d' c' | a2 f2 c'4 | d'2 d' f' a'2 g' f' | e'2 d' b g#4 | d'2 d' f' a'2 g' f' | e'2 d' b g#4" },
      B: { chords: 'C G Am Em F C Dm E7', lead: "e'3 d' c'2 g'2 | d'3 c' b2 g2 | c'3 b a2 e'2 | b4 g4 | a2 c'2 f'2 a'2 | g'3 e' c'2 e'2 | f'2 e' d' a2 d'2 | e'2 g#'2 b2 .2" },
      C: { chords: 'Am G F E7 Am G F E7', lead: "a c' e' c' a' e' c' e' | g b d' b g' d' b d' | f a c' a f' c' a c' | e g# b g# e' b g# b | a' e' c' e' a c' e' c' | g' d' b d' g b d' b | f' c' a c' f a c' a | e'2 e' e' g#'2 .2" },
      D: { chords: 'C Am F G C Am F,G C', lead: "e2 g2 c'2 g2 | a2 g2 e4 | f2 a2 c'2 a2 | g6 .2 | e'2 g'2 c'2 g'2 | a'2 g'2 e'4 | d' c' d' f' e' d' b d' | c'2 c' c' c'2 .2" },
    },
    form: 'I1 A2 B2 A2 C2* B3 A2 C3 D3 D3*',
  },
  regenbogenparade: {
    id: 'regenbogenparade', title: 'Regenbogenparade', bpm: 122, key: 0, groove: 'parade', grid: 2,
    band: { lead: 'trumpet', second: 'accordion', bass: 'tuba', comp: 'uke', arp: 'bells' },
    sections: {
      I: { chords: 'C G7', lead: '.8 | .8' },
      A: { chords: 'C G Am Em F C F,G C', lead: "e'2 e' f' g'2 e'2 | d'2 d' e' f' e' d'2 | c'2 c' d' e'2 c'2 | b2 c' b g4 | a2 a b c'2 f'2 | e'2 g'2 e'2 c'2 | f' e' d' c' b2 d'2 | c'2 c' c' c'2 .2" },
      B: { chords: 'C C G7 G7 G7 G7 C C', lead: "g e g c' e' c' g2 | a g e g c'2 .2 | b a g f d f b2 | a g f a g2 .2 | b g b d' f' d' b2 | a b c' d' b2 g2 | e' d' c' b a b c' d' | c'2 g2 c'2 .2" },
      D: { chords: 'C Am F G C Am F,G C', lead: "e2 g2 c'2 g2 | a2 g2 e4 | f2 a2 c'2 a2 | g6 .2 | e2 g2 c'2 g2 | a2 c'2 e'4 | d'2 c'2 b2 d'2 | c'6 .2" },
    },
    form: 'I1 A2 B2* D2 A3 B3 D3 A3',
  },
} satisfies Record<string, SongSpec>;
export type SongId = keyof typeof SONGS;

/** Plays behind the title and the menus; loops. */
export const MENU: SongSpec = {
  id: 'menu', title: '', bpm: 88, key: 5, groove: 'walk', grid: 2,
  band: { lead: 'clarinet', second: 'box', bass: 'pizz', comp: 'uke', arp: 'box', pad: 'strings' },
  sections: { A: SONGS.tropfen.sections.A, B: SONGS.tropfen.sections.B },
  form: 'A1 A2* B2 A2',
};
