import type { Fall } from '../sim/typen';

const fall: Fall = {
  id: 'decke', winter: true, titel: 'Alle flunkern', zeile: 'Am Tag des Lichterfests verschweigt die ganze Stadt etwas', zeit: 'tag', orte: ['wintermarkt', 'bibliothek', 'baeckerei'], start: 'wintermarkt', partner: 'pips',
  dachs: { wintermarkt: [-7.2, 2.2], bibliothek: [-7.4, 2.2], baeckerei: [-6.4, 1.8] },
  auftakt: `
- Heute Abend ist das Lichterfest. Herr Dachs sitzt in der Detektei, die Füße in kaltem Wasser, damit er nicht einschläft.
daune: Wir holen dir Zimtschnecken, Herr Dachs! Nicht hinlegen!
- Draußen verstummen plötzlich alle. Türen gehen zu. Etwas Buntes verschwindet hinter einem Rücken.
daune denkt: Pips? Hast du das gesehen?
pips verlegen: Was? Nein! Ich sehe nichts. Ich bin ja so klein.
daune: Fünf Flicken in fünf Fällen. Ein Paket mit Wolle. Und jetzt gucken alle weg, wenn ich komme.
daune: Heute lösen wir das. Alles auf einmal.`,
  personen: [
    { wer: 'fridolin', ort: 'wintermarkt', x: -3.4, z: 1.4, gruss: `fridolin schreck: Daune! Schon da! Ich meine: Wie schön! Geh doch noch mal kurz weg!`, wieder: `fridolin: La la la. Ich trage nur Briefe. La la.` },
    { wer: 'kasimir', ort: 'wintermarkt', x: 5.6, z: 1.6, links: true, gruss: `kasimir: Ich verberge NICHTS. Man sieht es daran, wie laut ich es sage.`, wieder: `kasimir: Meine Lippen sind versiegelt. Fragen Sie jemanden mit offenen Lippen.` },
    { wer: 'ottilie', ort: 'bibliothek', x: 4.9, z: 0.9, links: true, gruss: `ottilie: Schuhu. Heute bin ich sogar am Tag wach. Das bedeutet gar nichts. Schreib das nicht auf.`, wieder: `ottilie: Pssst. Nicht wegen der Ruhe. Einfach nur so.` },
    { wer: 'schorsch', ort: 'bibliothek', x: 0.6, z: 2.4, links: true, gruss: `schorsch: Hallo, Daune. Ich lese hier. Das Buch ist … hm … verkehrt herum. Das gehört so.`, wieder: `schorsch: Ich bin zu langsam zum Flunkern. Bis ich fertig bin, hat es jeder gemerkt.` },
    { wer: 'pauline', ort: 'baeckerei', x: 1.3, z: 0.7, links: true, gruss: `pauline verlegen: Daune! Nicht hinter die Theke gucken! Da ist … Teig! Sehr schüchterner Teig!`, wieder: `pauline: Heute gibt es Sternkekse. Mehr weiß ich nicht. Ich bin nur eine Bäckerin.` },
    { wer: 'rocco', ort: 'baeckerei', x: 6.6, z: 2.4, links: true, gruss: `rocco: Ich helfe hier nur aus! Beim, äh, Bügeln der Brötchen!`, wieder: `rocco: Frag mich nichts. Ich bin so schlecht in so was.` },
  ],
  stellen: [
    { ort: 'wintermarkt', at: [-0.8, 0, 1.6], ding: 'faden', spur: 'faden' },
    { ort: 'wintermarkt', at: [3.4, 0, 1.3], ding: 'flicken', spur: 'flicken' },
    { ort: 'wintermarkt', at: [7.6, 0, 1.2], ding: 'schlitten', spur: 'schlitten' },
    { ort: 'bibliothek', at: [-2.0, 1.4, -0.4], ding: 'buch', spur: 'buch' },
    { ort: 'bibliothek', at: [6.2, 2.3, -0.9], ding: 'mass', spur: 'mass' },
    { ort: 'baeckerei', at: [-2.0, 1.75, 2.7], ding: 'nadeln', spur: 'nadeln' },
    { ort: 'baeckerei', at: [4.4, 0, 1.2], ding: 'brief', spur: 'zettel' },
  ],
  spuren: {
    faden: { name: 'Langer Wollfaden', ding: 'faden', text: 'Er kommt aus der Posttasche von Fridolin, läuft über den ganzen Platz und verschwindet unter der Tür der Bäckerei.' },
    flicken: { name: 'Alle Flicken', ding: 'flicken', text: 'Daune legt die gefundenen Flicken nebeneinander. Alle sind genau gleich groß, und an jeder Ecke ist eine kleine Schlaufe. Als sollten sie zusammengenäht werden!' },
    schlitten: { name: 'Bunter Schlitten', ding: 'schlitten', text: 'Roccos Schlitten, mit Kissen ausgelegt. Auf dem Sitz klebt ein Zettel: „Heute Abend: 1 × Dachs. Vorsichtig fahren.“', extra: true },
    buch: { name: 'Staubiges Buch', ding: 'buch', text: 'Es liegt offen auf dem Lesetisch, und jemand hat eilig Staub darübergepustet. Damit es alt aussieht?', wisch: { ding: 'buch', decke: 'staub', tipp: 'Wisch den Staub weg.', fund: '„Stricken für alle, auch mit Flossen“. In der Leihkarte stehen neunzehn Namen. Alle aus Unterlaub! Alle aus diesem Monat!', gibt: ['w-decke'] } },
    mass: { name: 'Maßband', ding: 'mass', text: 'Frau Uhu hat zwei Knoten hineingemacht. Am ersten steht „Schnauze“, am zweiten „Füße“. Dazwischen passt genau ein Herr Dachs.' },
    nadeln: { name: 'Stricknadeln im Teig', ding: 'nadeln', text: 'Sie stecken in einer Schüssel. Daran hängt ein halber Flicken. Er riecht nach Hefe.' },
    zettel: { name: 'Zerrissener Rundbrief', ding: 'brief', text: 'Jemand wollte ihn schnell verschwinden lassen. Er ist mit sehr vielen verschiedenen Schriften unterschrieben.', riss: { zeilen: ['Jeder einen Flicken!', 'Näht sie heute zusammen.', 'Damit er warm schläft.', 'Kein Wort zu Dachs!', 'Und keins zu Daune!!'], tipp: 'Setz den Brief wieder zusammen.', fund: 'Die ganze Stadt weiß Bescheid. Nur Herr Dachs nicht. Und du!', gibt: ['w-warm'] } },
  },
  fragen: [
    { id: 'wolle', wer: 'fridolin', frage: 'Was ist in deiner Posttasche?', text: `fridolin: Briefe! Nur Briefe! In meiner Tasche ist kein einziges Fädchen Wolle!`, gibt: ['s-tasche'] },
    { id: 'laut', wer: 'kasimir', frage: 'Was verbergen Sie?', text: `kasimir: NICHTS! Es gibt keine Verschwörung! Es gibt nicht einmal ein Fischernetz, an dem wir alle knüpfen!\ndaune denkt: Das war jetzt aber sehr genau.`, gibt: ['s-netz', 'w-netz', 'w-bande'] },
    { id: 'ausleihe', wer: 'ottilie', frage: 'Welche Bücher sind gerade beliebt?', text: `ottilie: Kriminalromane. Nur Kriminalromane! Ein Strickbuch hat hier seit Jahren niemand ausgeliehen.`, gibt: ['s-buch'] },
    { id: 'verkehrt', wer: 'schorsch', frage: 'Worum geht es in deinem Buch?', text: `schorsch: Um einen … Bären. Er soll im Winter schneller … laufen lernen. Oder war es ein Dachs? Oh. Vergiss den Dachs.`, gibt: ['s-dachs', 'w-schnell', 'w-gross'] },
    { id: 'teig', wer: 'pauline', frage: 'Was steckt da in der Schüssel?', text: `pauline: Teig! Nur Teig! Ich stricke nicht. Ich bin ein Igel! Ein Igel und Wolle, das endet immer mit der Schere.`, gibt: ['s-igel'] },
    { id: 'geheim', wer: 'rocco', frage: 'Was ist hier los, Rocco?', wenn: ['post-klar', 'buch-klar', 'igel-klar'], text: `rocco schreck: Nichts! Es gibt überhaupt kein Geheimnis! Und schon gar keins, von dem du nichts wissen sollst!\npips verlegen: Rocco. Du bist wirklich sehr schlecht in so was.`, gibt: ['s-geheim'] },
  ],
  aussagen: {
    's-tasche': { wer: 'fridolin', text: 'In meiner Tasche ist kein einziges Fädchen Wolle.' },
    's-netz': { wer: 'kasimir', text: 'Es gibt kein Netz, an dem wir alle knüpfen.' },
    's-buch': { wer: 'ottilie', text: 'Ein Strickbuch hat hier seit Jahren niemand ausgeliehen.' },
    's-dachs': { wer: 'schorsch', text: 'In dem Buch geht es ganz bestimmt nicht um einen Dachs.' },
    's-igel': { wer: 'pauline', text: 'Ich stricke nicht, ich bin ein Igel.' },
    's-geheim': { wer: 'rocco', text: 'Es gibt kein Geheimnis, von dem du nichts wissen sollst.' },
  },
  widersprueche: [
    { aussage: 's-tasche', spur: 'faden', nah: { flicken: `pips: Die sind aus Wolle, ja. Aber waren die in seiner Tasche? Guck mal, was da heraushängt.` }, text: `daune: Und was ist das für ein Faden, der aus deiner Tasche kommt? Er ist so lang wie der ganze Marktplatz!\nfridolin schreck: Quak! Ein Loch! Ich habe ein Loch in der Tasche!\nfridolin verlegen: Ich liefere die Wolle nur aus. Mehr weiß ich nicht. Also doch. Aber ich sage es nicht.`, gibt: ['post-klar'] },
    { aussage: 's-buch', spur: 'buch!', nah: { mass: `pips: Ein Maßband braucht man zum Stricken. Aber wer hat hier das Stricken GELERNT?` }, text: `daune: Neunzehn Leute haben dieses Strickbuch ausgeliehen! Alle in diesem Monat!\nottilie verlegen: Schuhu. Den Staub habe ich extra vom obersten Regal geholt.\nottilie: Ich bin Bibliothekarin, Daune. Ich kann schweigen. Aber lügen kann ich offenbar nicht.`, gibt: ['buch-klar', 'w-alle'] },
    { aussage: 's-igel', spur: 'nadeln', nah: { flicken: `pips: Einer riecht nach Zimt! Aber hast du auch gesehen, was in ihrer Schüssel steckt?`, faden: `pips: Der Faden geht bis zu ihrer Tür. Und was ist dahinter?` }, text: `daune: In Ihrem Teig stecken Stricknadeln!\npauline schreck: Oh nein. Ich dachte, das ist der Schneebesen!\npauline: Vier Mal bin ich in der Wolle hängen geblieben. Vier Mal hat mich Rocco herausgeschnitten. Aber mein Flicken wird fertig, und wenn ich dabei kahl werde!`, gibt: ['igel-klar'] },
    { aussage: 's-geheim', spur: 'zettel!', nah: { flicken: `pips verlegen: Die Flicken … ja … Vielleicht steht irgendwo, wofür die sind?`, mass: `pips verlegen: Hihi. Schnauze bis Füße. Aber gibt es auch etwas Schriftliches?`, schlitten: `pips verlegen: Der ist für später. Äh. Vergiss das. Gibt es auch etwas Schriftliches?` }, text: `daune traurig: „Und keins zu Daune.“ Ihr habt alle davon gewusst. Alle außer mir.\nrocco traurig: Ach, Daune. Doch nur, weil du ihm alles erzählst! Du kannst vor ihm nichts verstecken. Das ist doch das Schöne an euch.\nrocco: Alle haben gesehen, wie müde er ist. Und dass er trotzdem wach bleibt, damit du nicht allein ermitteln musst.\ndaune: Er bleibt … wegen mir wach?\nrocco: Da haben wir gedacht: Dann soll er es wenigstens warm haben, wenn er endlich schlafen darf.`, gibt: ['gestanden'] },
  ],
  woerter: {
    'w-alle': { art: 'leute', text: 'Ganz Unterlaub' }, 'w-bande': { art: 'leute', text: 'Eine Bande von Wolldieben' },
    'w-decke': { art: 'was', text: 'eine Decke' }, 'w-netz': { art: 'was', text: 'ein Fischernetz' },
    mass: { art: 'beweis', text: 'einen Dachs lang' }, 'w-gross': { art: 'beweis', text: 'so groß wie ein Bär' },
    'w-warm': { art: 'warum', text: 'es im Winterschlaf schön warm hat' }, 'w-schnell': { art: 'warum', text: 'im Winter schneller laufen kann' },
  },
  bericht: {
    text: '{wer} strickt heimlich {was}. Sie ist genau {gross}, damit Herr Dachs {warum}.',
    luecken: { wer: { art: 'leute', loesung: 'w-alle' }, was: { art: 'was', loesung: 'w-decke' }, gross: { art: 'beweis', loesung: 'mass' }, warum: { art: 'warum', loesung: 'w-warm' } }, wenn: ['gestanden', 'mass'],
  },
  szene: `
ort bibliothek nacht
stell ottilie 4.6 1.2 links
stell schorsch 0.8 2.0
stell kasimir -3.2 1.6
text Seit dem ersten Schnee trafen sie sich. Jede Nacht, wenn in der Detektei das Licht ausging.
tu schorsch froh
text Schorsch strickte eine Masche pro Stunde. Sein Flicken ist der ordentlichste von allen.
ort baeckerei nacht
stell pauline -1.4 1.0
stell rocco 1.6 1.2 links
tu pauline schreck
text Pauline musste vier Mal befreit werden.
ort eissee nacht
stell olga 4.4 0.8 links
stell finja -1.8 1.6
stell hanno 1.0 2.2
klang glitzer
text Hanno strickte eine Möhre, Finja ein Zahnrad, Olga einen Fisch.
ort buero nacht
stell pips 0.4 1.8
tu pips verlegen
ding wolle 1.6 0 2.0
text Und unter dem Sofa der Detektei strickte jemand sehr Kleines den allerkleinsten Flicken. Und verriet kein Wort. Es war der schwerste Fall seines Lebens.`,
  ende: `
daune schreck: Pips! Du hast es auch gewusst?
pips verlegen: Seit Dienstag. Mir tut der Mund weh vom Nichtssagen.
- Es wird dunkel. Rocco zieht den Schlitten auf den Platz. Darauf sitzt Herr Dachs und hält sich mit zwei Fingern die Augen offen.
wendelin froh: Drei! Zwei! Eins! LICHT!
- Und der große Baum geht an. Tausend Lämpchen, und ganz oben Estellas Stern auf der Stufe „ganz schön hell“.
dachs schreck: Oh.
- Mehr sagt er nicht. Sehr lange nicht.
dachs traurig: So sieht das also aus.
pauline froh: Und das hier ist für Sie. Von uns allen.
- Eine Decke. Neunundzwanzig Flicken. Seifenblase, Notenschlüssel, Briefmarke, Zahnrad, Brezel. Und in der Mitte, frisch angenäht und etwas schief, eine kleine gelbe Ente.
daune: Den habe ich gerade eben gestrickt. In zehn Minuten. Er hat ein Loch.
dachs: Das ist kein Loch, Daune. Da schaue ich im Frühling heraus.
daune traurig: Du darfst jetzt schlafen, Herr Dachs. Wir passen auf die Fälle auf.
dachs: Und wenn etwas Wichtiges ist?
daune froh: Dann wecken wir dich nicht. Aber wir erzählen dir alles.`,
  nachspiel: `
ort buero nacht
stell dachs -5.6 1.4
stell daune -2.6 2.2 links
stell pips -0.9 2.8 links
text Spät in der Nacht. Draußen leuchtet die ganze Stadt.
ding decke -5.6 0 2.0 1.5
tu dachs schlaf
klang schnarch
wart 1.2
text Er hat es noch bis zu „Es war einmal ein F…“ geschafft.
tu pips schlaf
wart 0.8
text Daune hängt den kleinen Schlüssel an seinen Haken. Dann setzt sie sich an den großen Schreibtisch. Der Hut rutscht. Aber nur noch ein bisschen.
klang glitzer
text Gute Nacht, Herr Dachs. Bis zum Frühling.`,
  andenken: { ding: 'decke', name: 'Decke aus 29 Flicken' },
};
export default fall;
