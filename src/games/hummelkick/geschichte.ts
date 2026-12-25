import type { FigurId } from './sim/data';

type Zeile = [wer: FigurId | 'hilde', text: string];
/** Told once each: the first morning, before every cup match, and at the very end. */
export const SZENEN: Record<string, Zeile[]> = {
  start: [
    ['hilde', 'Guten Morgen! Ich bin Hilde. Ich bin eine Hummel und ich bin zu rund zum Fliegen.'],
    ['pieks', 'Neulich bin ich aus Versehen gegen sie gelaufen.'],
    ['hilde', 'Ich bin GEFLOGEN! Vier Meter! Mach das noch mal!'],
    ['moppel', 'Seitdem haben wir einen Verein. Und einen sehr gut gelaunten Ball.'],
  ],
  'wiese-4': [['erwin', 'Quak. Der FC Gießkanne hat noch nie verloren. Gut, wir haben auch noch nie gespielt.'], ['hilde', 'Wenn wir den Pokal holen, darf ich dann noch weiter fliegen?'], ['erwin', 'Wenn ihr gewinnt, komm ich sogar mit.']],
  'beet-4': [['buddel', 'Ihr steht auf meinem Dach. Also eigentlich auf allen meinen Dächern.'], ['hilde', 'Gestern waren es schon neun Meter! Ich habe eine Wolke von unten gesehen!'], ['buddel', 'Von unten kenn ich mich aus. Los, Anpfiff.']],
  'teich-4': [['hopsi', 'Ich hüpfe seit heute früh. Mir ist ein bisschen schlecht.'], ['hilde', 'Ich übe jetzt mit den Flügeln. Es kitzelt.'], ['hopsi', 'Beim Hüpfen hilft: nicht drüber nachdenken!']],
  'strand-4': [['zwick', 'An dieser Burg kommt keiner vorbei. Höchstens seitlich.'], ['hilde', 'Über dem Meer war ich noch nie. Ist das sehr nass?'], ['zwick', 'Nur unten.']],
  'pilz-4': [['pilzi', 'Pssst. Der Wald schläft. Schießt bitte leise.'], ['hilde', 'Heute Nacht hab ich geträumt, ich fliege. Ganz ohne euch. Das war komisch.'], ['pilzi', 'Komisch gut oder komisch komisch?'], ['hilde', 'Beides.']],
  'laub-4': [['nussi', 'Der Pokal? Den hab ich. Irgendwo. Vergraben.'], ['hilde', 'Der Wind hat mich eben ein Stück getragen. Ganz allein!'], ['nussi', 'Wenn ihr gewinnt, helf ich euch suchen.']],
  'winter-4': [['frack', 'Meine Damen, meine Herren, liebe Hummel. Das Eis ist poliert.'], ['hilde', 'Meine Flügel summen schon von selbst. Ich glaube, das ist die Kälte.'], ['frack', 'Das ist nicht die Kälte, meine Liebe.']],
  'mond-4': [['rosso', 'Ah, die kleinen Leute von der Wiese. Wollt ihr vorher noch ein Autogramm?'], ['hilde', 'Von hier oben sieht man unser ganzes Zuhause.'], ['pieks', 'Hilde, wenn du nach dem Spiel weiterfliegen willst, dann ist das in Ordnung.'], ['hilde', 'Erst das Spiel. Schieß mich, so weit du kannst!']],
  ende: [
    ['hilde', 'Habt ihr das gesehen? Beim letzten Jubel hat mich keiner geschossen.'],
    ['pieks', 'Du bist selbst geflogen. Einmal ganz um den Mond.'],
    ['rosso', 'Ich gebe es ungern zu, aber das war das schönste Tor des Abends.'],
    ['moppel', 'Und jetzt? Fliegst du jetzt weg?'],
    ['hilde', 'Weg? Allein fliegen ist schön. Aber mit euch fliegen ist Fußball. Wer schießt?'],
  ],
};
