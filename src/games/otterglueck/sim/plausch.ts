/** What people say when nobody needs anything, and what the wind tells about creatures nobody has caught yet. */
import { WHEN, creature, type PersonId } from './data';

export const CHAT: Record<PersonId, string[]> = {
  pelle: ['Ahoi!'],
  ottilie: ['Weißt du, was das Schönste am Entdecken ist? Dass jemand zu Hause fragt, wo man war.', 'Dein Opa konnte überhaupt nicht angeln. Er hat die Fische zum Bleiben überredet.', 'Iss was. Du bist ganz schmal um die Pfoten.'],
  walburga: ['Ich habe heute schon drei Wolken weggeschickt. Eine kam zurück.', 'Der Leuchtturm hat 214 Stufen. Ich wohne deshalb unten.', 'Deine Oma schuldet mir noch eine Partie Mau-Mau. Seit drei Jahren.', 'Wenn die Sonne tief steht, werden die Scheuen mutig.'],
  kropf: ['Zimmer 12 möchte eine härtere Koralle. Zimmer 13 möchte Zimmer 12.', 'Wir sind ein ehrliches Haus. Wer gehen will, schwimmt. Bisher will keiner.', 'Plankton-Frühstück bis zehn Uhr. Danach schwimmt es weg.'],
  flint: ['Mein Haus ist eine Teetasse. Montags riecht es noch nach Pfefferminz.', 'Eine Schnur ist nur so lang wie der Mut am oberen Ende. Und wie sie eben lang ist.', 'Ziehen, wenn er müde ist. Lassen, wenn er rennt. Gilt auch für Kundschaft.'],
  miez: ['Bleib da stehen. Du tropfst. Ist lieb gemeint.', 'Das Mehl ist fein, der Wind ist gut, das Wasser ist bitte dort drüben.', 'Brotkrumen sind keine Reste. Brotkrumen sind Einladungen.'],
  methusa: ['Ich wollte dir … etwas Wichtiges sagen. Komm nächste Woche … noch mal.', 'Früher war mehr Moos.', 'Eile ist … ein Fisch. Den habe ich nie … gefangen.'],
  kiki: ['Und jetzt das Wetter: ja!', 'Dieser Song ist für alle, die gerade Wasser im Ohr haben!', 'Eilmeldung! Es gibt keine Eilmeldung! Ist das nicht eine Eilmeldung?'],
  mango: ['Heute auf der Karte: gegrillte Ananas. Der Ananaskugelfisch hat Hausverbot, zu seinem Schutz.', 'Das Geheimnis ist Limette. Und dass ich Limette sage, wenn es angebrannt ist.', 'Nachts wippt das ganze Riff. Setz dich mal hin und spür den Boden.'],
  unke: ['Hör mal. … Schön, oder?', 'Der Nebel ist heute gesprächig.', 'Wenn dir ein Licht folgt, sag Hallo. Wenn dir zwei folgen, sind es Augen.'],
  motte: ['Bitte nicht das Buch über Kerzen ausleihen. Ich lese es gerade. Zum neunten Mal.', 'Sachbuch links, Seemannsgarn rechts. Rechts ist es wärmer.', 'Ein Eselsohr ist kein Verbrechen. Es ist ein Skandal.'],
  frosta: ['Heute neu: Sorte Schnee. Schmeckt wie Schnee, aber mit Liebe.', 'Wenn dir kalt ist, iss ein Eis. Dann ist dir wenigstens überall kalt.', 'Nordlichter schaut man am besten liegend. Und mit Löffel.'],
  knut: ['Hier Knut. Alles ruhig. Over.', 'Ich habe gestern mit einem Wal telefoniert. Schlechte Verbindung. Gutes Gespräch. Over.', 'Wenn es piept, bin ich das. Over.'],
  funk: ['Nicht anfassen, heiß! Nicht anfassen, scharf! Das da? Das ist ein Keks. Auch heiß.', 'Ich habe einen Amboss, eine Idee und keinen Plan. Perfekter Tag.', 'Schön, dass du nicht brennst. Man lernt das zu schätzen.'],
  basalt: ['Vor dem Baden bitte abkühlen. Nach dem Baden bitte auch.', 'Im Becken wird nicht gerannt, nicht gespritzt und nicht ausgebrochen.', 'Ich habe einmal gelacht. Der Berg hat mitgemacht. Seitdem lasse ich es.'],
};
/** A tip that really helps: when and where a missing creature turns up. */
export function rumour(id: string) {
  const c = creature(id), where = c.ground ? `ganz unten am Grund, ab ${c.depth[0]} Metern` : `zwischen ${c.depth[0]} und ${c.depth[1]} Metern`;
  return `Hast du schon einmal „${c.name}“ gesehen? ${WHEN[c.when][0].toUpperCase()}${WHEN[c.when].slice(1)}, ${where}.`;
}
