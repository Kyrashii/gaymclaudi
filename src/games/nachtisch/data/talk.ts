export type Who = 'webel' | 'flusi' | 'ohrwin' | 'lumi' | 'bommel' | 'katze' | 'robo' | 'papagei' | 'dackel' | 'zwerg' | 'eule' | 'geist';
export type Line = [Who, string];
export const NAMES: Record<Who, string> = { webel: 'Oma Webel', flusi: 'Flusi', ohrwin: 'Ohrwin', lumi: 'Lumi', bommel: 'Bommel', katze: 'Mikado', robo: 'Rudi', papagei: 'Der Admiral', dackel: 'Wurst', zwerg: 'Gartenzwerg Nr. 4', eule: 'Frau Uhl', geist: 'Huibert' };

/** What is said before a flat, once. */
export const BEFORE: Record<string, Line[]> = {
  a1: [
    ['webel', 'Hundert Jahre werde ich nächste Woche, Kinder. Und ich habe nur einen Wunsch: einmal noch den großen Nachtisch.'],
    ['flusi', 'Den aus deinen Geschichten? Mit den sechs Zutaten?'],
    ['webel', 'Von jeder Etage eine. Aber wer soll die holen? Ich habe acht Beine und kein einziges davon ist leise.'],
    ['bommel', '…'],
    ['flusi', 'Bommel! Du hast die größten Backen im ganzen Haus!'],
    ['webel', 'Fang klein an, mein Junge. Oma Erna hat Kekse. Und einen Kater.'],
  ],
  b1: [['flusi', 'Eine Etage höher wohnt die Technik-WG. Da fährt nachts einer herum, der frisst meine ganze Verwandtschaft.'], ['bommel', '…?'], ['flusi', 'Ich bin eine Wollmaus, Bommel. Er ist ein Staubsauger. Denk nach.']],
  c1: [['ohrwin', 'Im zweiten Stock singt einer schlimmere Lieder als ich! Der Admiral. Wenn der dich sieht, weiß es das ganze Haus.']],
  d1: [['lumi', 'Im Kinderzimmer brennt immer ein kleines Licht. Ich fliege da gern hin. Der Dackel ist nett, aber er riecht einfach alles.'], ['bommel', '…'], ['lumi', 'Doch, auch dich. Gerade dich.']],
  e1: [['webel', 'Der Dachgarten, ach. Dort habe ich meinen ersten Faden gesponnen. Hüte dich vor Frau Uhl, sie kommt von oben.'], ['ohrwin', 'Und die Zwerge pfeifen. Falsch noch dazu!']],
  f1: [['lumi', 'Ganz oben wohnt Huibert. Er ist ein Gespenst, und er hat Angst vor Licht. Wir verstehen uns überhaupt nicht.'], ['webel', 'Auf dem Dachboden liegt der Mondzucker. Dann haben wir alles beisammen, mein Junge.']],
};
/** After the last flat of a floor, before the ingredient goes on the shelf. */
export const AFTER: Record<string, Line[]> = {
  a1: [['flusi', 'Er hat es wirklich gemacht! Ein ganzer Keks!'], ['webel', 'Brav. Von den Krümeln kannst du dir im Laden etwas Hübsches aussuchen.']],
  a5: [['webel', 'Vanille! Riecht ihr das? Das ist die erste Zutat.'], ['ohrwin', 'Ich mache ein Lied daraus. Vaniiille, sei stiiille …'], ['flusi', 'Übrigens: Wer nachts nicht schlafen kann, darf jetzt Nachtschicht machen. Das Haus hat mehr Wohnungen, als man zählen kann.']],
  b5: [['flusi', 'Eine Sahnewolke! Und Rudi hat dich nicht eingesaugt!'], ['bommel', '…!'], ['flusi', 'Von hinten ausgeknipst? Du bist mein Held.']],
  c5: [['webel', 'Meersalz. Nur eine Prise, sonst weint der Nachtisch.'], ['ohrwin', 'Der Admiral summt jetzt mein Lied. Ich habe gewonnen.']],
  d5: [['lumi', 'Streusel! So bunt. Fast so schön wie eine Glühbirne.']],
  e5: [['webel', 'Eine Goldwabe, noch warm. Junge, du hast ja Blätter in der Mütze.'], ['bommel', '…']],
};
export const FINALE: Line[] = [
  ['webel', 'Mondzucker. Dass ich das noch erlebe. Rührt um, Kinder, rührt um!'],
  ['flusi', 'Ähm. Bommel? Da ist dir jemand gefolgt.'],
  ['katze', 'Miau. Es riecht hier so gut. Ich habe seit Wochen Hunger auf etwas, das kein Trockenfutter ist.'],
  ['robo', 'PIEP. ICH WOLLTE NIE JEMANDEN EINSAUGEN. ICH WOLLTE NUR MAL MITMACHEN.'],
  ['papagei', 'Kraah! Geheimes Restaurant! Ich sage es allen weiter! Also, äh, wenn ich ein Stück bekomme, sage ich es keinem.'],
  ['dackel', 'Ich bin nur der Nase nach. Wuff.'],
  ['geist', 'Ist es hier … gemütlich dunkel? Darf ich auch?'],
  ['webel', 'Hundert Jahre bin ich alt, und noch nie war die Tafel zu lang. Setzt euch. Es ist genug Nachtisch für alle da.'],
  ['bommel', 'Mmmpf!'],
];
/** What the guests say when tapped in the restaurant. */
export const CHAT: Record<string, string[]> = {
  webel: ['Als ich jung war, gab es Krümel, so groß wie Türen!', 'Ich habe dir neue Vorhänge gewebt. Nicht reinlaufen.', 'Leise ist man mit den Füßen. Klug ist man mit den Augen.', 'Schau erst, wohin sie gehen. Dann geh, wo sie waren.'],
  flusi: ['Ich bin heute schon wieder ein bisschen größer geworden. Das ist Staub.', 'Wenn du rennst, höre ich dich durch die Wand!', 'Unter Sofas ist es am schönsten. Glaub mir.', 'Mit leeren Backen fiepst du so niedlich, da kommen alle gucken.'],
  ohrwin: ['La la la, jetzt hast du es im Kopf.', 'Die Eieruhr! Mein liebstes Instrument.', 'Ich bin ein Ohrwurm. Das ist kein Beruf, das ist ein Schicksal.', 'Auf Teppich hört dich keiner. Auf Fliesen hört dich jeder.'],
  lumi: ['Ich weiß, dass das eine Kerze ist. Ich will sie nur anschauen. Ganz nah.', 'Im Dunkeln sehen sie schlechter. Ich leider auch.', 'Huibert und ich haben uns Briefe geschrieben. Er schreibt mit unsichtbarer Tinte.'],
  katze: ['Psst. Ich tue nachts nur noch so, als würde ich dich jagen.', 'Der Keks war gut. Der Fisch wäre besser.'], robo: ['PIEP. ICH SPARE DIR DIE GUTEN KRÜMEL AUF.', 'STAUB IST AUCH NUR EIN GEFÜHL.'],
  papagei: ['Kraah! Ich habe niemandem etwas gesagt! Fast niemandem!', 'Der Käpt’n denkt, ich träume von Kuchen. Stimmt auch.'], dackel: ['Du riechst nach Sahne. Das ist ein Lob.', 'Wuff. Mein Name ist Wurst. Ich esse trotzdem welche.'], geist: ['Buh. Entschuldigung. Gewohnheit.', 'Lumi hat gesagt, mein Licht sei schön. MEIN Licht!'],
};
