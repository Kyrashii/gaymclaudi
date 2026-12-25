import type { FoeId, StageId } from './sim/data';

export type Speaker = FoeId | 'hero' | 'laterne-aus' | 'laterne-an' | 'traumblume' | 'rakete' | 'wolkenschloss' | 'palme' | 'iglu' | 'zelt-moor';
export interface Page { who: Speaker; text: string; /** Shown like a verse. */ song?: boolean }
export interface Chapter { name: string; stage: StageId; pages: Page[] }

/** Every place knows one line of the lullaby. `<place>` is told on the first visit, `<place>!` after the first quiet night. */
export const CHAPTERS: Record<string, Chapter> = {
  start: { name: 'Keiner schläft', stage: 'garten', pages: [
    { who: 'laterne-aus', text: 'Früher ging abends die Laterne an, und alle schliefen ein. Seit drei Nächten bleibt sie dunkel.' },
    { who: 'grummel', text: 'Jetzt geistern die Grummel durchs Gras. Sie sind nicht böse. Sie sind nur furchtbar müde.' },
    { who: 'hero', text: 'Dann mach ich das Licht eben wieder an. Und wer hineinläuft, darf endlich schlafen.' },
  ] },
  'garten!': { name: 'Die erste Zeile', stage: 'garten', pages: [
    { who: 'mottenkoenigin', text: 'Ich war schon fast eingenickt! Da zupft mich jemand am Flügel und fragt, wie das geht, schlafen.' },
    { who: 'hero', text: 'Wer denn?' },
    { who: 'mottenkoenigin', text: 'Zu dunkel, ich hab nur zwei goldene Augen gesehen. Gesummt hat sie. Eine Zeile weiß ich noch:' },
    { who: 'mottenkoenigin', text: 'Mach die kleinen Augen zu …', song: true },
  ] },
  moor: { name: 'Im Nebel', stage: 'moor', pages: [{ who: 'zelt-moor', text: 'Im Nebelmoor hat jemand alle Lichter ausgepustet. Und irgendwo quakt einer im Halbschlaf.' }] },
  'moor!': { name: 'Die zweite Zeile', stage: 'moor', pages: [
    { who: 'moorkoenig', text: 'Quaaak. Sie saß die ganze Nacht neben mir. Sehr höflich. Sehr dunkel. Und kein einziges Mal gegähnt!' },
    { who: 'moorkoenig', text: '… auch die Frösche geben Ruh.', song: true },
    { who: 'hero', text: 'Das reimt sich ja!' },
  ] },
  gipfel: { name: 'Lawinen statt Träume', stage: 'gipfel', pages: [{ who: 'iglu', text: 'So hoch oben müsste es längst still sein. Stattdessen kullern Lawinchen den Berg hinunter und kichern.' }] },
  'gipfel!': { name: 'Die dritte Zeile', stage: 'gipfel', pages: [
    { who: 'nachtbaer', text: 'Ich halte Winterschlaf! Hielt. Dann stand sie da, mit ihrem Teddy, und wollte wissen, was ich träume.' },
    { who: 'hero', text: 'Und? Was träumst du?' },
    { who: 'nachtbaer', text: 'Honig. Immer Honig. Da ist sie ganz traurig geworden. Oma hat früher gesungen:' },
    { who: 'nachtbaer', text: 'Schnee liegt weich auf Baum und Haus …', song: true },
  ] },
  strand: { name: 'Müde Wellen', stage: 'strand', pages: [{ who: 'palme', text: 'Am Sternenstrand gähnen sogar die Wellen. Nur die Krabben sind hellwach und schlecht gelaunt.' }] },
  'strand!': { name: 'Die vierte Zeile', stage: 'strand', pages: [
    { who: 'flutkrake', text: 'Acht Arme hab ich, und mit keinem konnte ich sie trösten! Sie wollte weiter, hinauf in die Wolken.' },
    { who: 'flutkrake', text: '… selbst das Meer ruht sich jetzt aus.', song: true },
    { who: 'hero', text: 'Dann also nach oben.' },
  ] },
  wolken: { name: 'Ganz schön hoch', stage: 'wolken', pages: [{ who: 'wolkenschloss', text: 'Im Wolkenreich ist es so weich, dass man sofort einschlafen müsste. Müsste.' }] },
  'wolken!': { name: 'Die fünfte Zeile', stage: 'wolken', pages: [
    { who: 'wolkendrache', text: 'Du suchst die Lange Nacht. Sie passt auf alle Träume der Welt auf. Aber sie selbst hatte noch nie einen.' },
    { who: 'hero', text: 'Noch nie geschlafen? Noch gar nie?' },
    { who: 'wolkendrache', text: 'Sie wohnt hinterm Mond. Nimm das hier mit:' },
    { who: 'wolkendrache', text: 'Wolken ziehn, die Nacht ist lang …', song: true },
  ] },
  mond: { name: 'Hinterm Mond', stage: 'mond', pages: [
    { who: 'traumblume', text: 'Hier wachsen die Träume. Sie leuchten rosa, bis jemand sie pflückt und träumt.' },
    { who: 'langenacht', text: 'Mach das Licht aus. Ich bin die Lange Nacht. Ich bin nicht müde. Ich bin NIE müde.' },
    { who: 'hero', text: 'Das sagen sie alle.' },
  ] },
  'mond!': { name: 'Das ganze Lied', stage: 'mond', pages: [
    { who: 'langenacht', text: 'Alle schlafen ein, wenn ich komme. Und keiner bleibt wach und sagt mir gute Nacht.' },
    { who: 'hero', text: 'Dann leg dich hin. Wir singen.' },
    { who: 'laterne-an', text: 'Mach die kleinen Augen zu,\nauch die Frösche geben Ruh.\nSchnee liegt weich auf Baum und Haus,\nselbst das Meer ruht sich jetzt aus.', song: true },
    { who: 'langenacht', text: 'Wolken ziehn, die Nacht ist lang,\ndoch sie schläft bei diesem Klang.', song: true },
    { who: 'langenacht', text: 'Oh. Davon hab ich noch nie … geträu … zzz.' },
    { who: 'hero', text: 'Gute Nacht, Lange Nacht. Wir lassen eine Laterne an. Falls jemand schlecht träumt.' },
  ] },
};
