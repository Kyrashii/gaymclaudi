import type { Fall } from '../sim/typen';

const fall: Fall = {
  id: 'stern', winter: true, titel: 'Der Stern vom großen Baum', zeile: 'Kurz vor dem Fest fehlt ganz oben das Wichtigste', zeit: 'abend', orte: ['wintermarkt', 'troedel', 'werkstatt'], start: 'wintermarkt',
  dachs: { wintermarkt: [-7.4, 2.0], troedel: [-8.3, 1.8], werkstatt: [-7.6, 1.6] },
  auftakt: `
wendelin schreck: Weg! Der Stern! Der goldene Stern von der Spitze! Seit sechzig Jahren leuchtet er zum Lichterfest!
daune: Und wann haben Sie ihn zuletzt gesehen?
wendelin: Gestern Abend. Und heute: nur noch Baum!
kasimir denkt: Etwas Goldenes, das glänzt. Und wer in dieser Stadt liebt alles, was glänzt?
daune schreck: Doch nicht Frau Glanz!
dachs: Uaaah. Ein Verdacht ist noch kein … kein … Dings.
daune: Beweis.
dachs froh: Genau. Du machst das schon sehr gut.`,
  personen: [
    { wer: 'wendelin', ort: 'wintermarkt', x: -3.4, z: 1.4, gruss: `wendelin traurig: Als kleines Walross stand ich hier und habe hinaufgesehen. Da war ich noch schlank.`, wieder: `wendelin: Zwei Tage noch bis zum Fest. Zwei!` },
    { wer: 'kasimir', ort: 'wintermarkt', x: 6.0, z: 1.8, links: true, gruss: `kasimir: Ein Baum ohne Stern ist wie ein Theater ohne mich.`, wieder: `kasimir: Ich stehe hier nur wegen der Beleuchtung. Sie schmeichelt mir.` },
    { wer: 'estella', ort: 'troedel', x: 5.2, z: 0.8, links: true, gruss: `estella: Aha. Es glänzt etwas nicht mehr, und schon steht die Detektei bei der Elster. Wie überraschend.`, wieder: `estella: Fragen Sie nur. Alle fragen.` },
    { wer: 'finja', ort: 'werkstatt', x: 3.6, z: 0.9, links: true, gruss: `finja verlegen: Oh! Ihr! Hallo! Alles normal hier! Total normal!`, wieder: `finja: Ich räume auf. Mache ich sonst nie. Aber heute.` },
  ],
  stellen: [
    { ort: 'wintermarkt', at: [2.0, 6.2, -1.5], mass: [1.4, 1.4], spur: 'spitze' },
    { ort: 'wintermarkt', at: [3.6, 0, 1.2], mass: [1.8, 1], spur: 'scherben' },
    { ort: 'wintermarkt', at: [-0.9, 0, 1.6], ding: 'rakete', spur: 'rakete' },
    { ort: 'troedel', at: [1.7, 1.0, -2.8], ding: 'stern', spur: 'rohling' },
    { ort: 'troedel', at: [-2.2, 0, 1.2], ding: 'leihkarte', spur: 'zettel' },
    { ort: 'troedel', at: [-0.9, 3.0, -2.8], ding: 'nadeln', spur: 'nadeln' },
    { ort: 'troedel', at: [3.5, 3.0, -2.8], ding: 'vase', text: `- Dieselbe Vase wie immer. Daneben ein neues Schild: „Hat immer noch keine Blume gesehen.“` },
    { ort: 'werkstatt', at: [6.6, 1.5, -2.6], ding: 'plan', spur: 'bauplan' },
  ],
  spuren: {
    spitze: { name: 'Baumspitze', ding: 'stern', text: 'Der Halter ganz oben ist verbogen und schwarz. Auf allen Zweigen darunter liegt der Schnee noch glatt und unberührt.' },
    scherben: { name: 'Etwas unter dem Schnee', ding: 'splitter', text: 'Unter dem Baum glitzert es durch den frischen Schnee.', wisch: { ding: 'splitter', decke: 'schnee', tipp: 'Wisch vorsichtig den Schnee weg.', fund: 'Goldene Scherben! Das war einmal der Stern. An den Rändern sind sie schwarz, als hätte es gebrannt.' } },
    rakete: { name: 'Leere Rakete', ding: 'rakete', text: 'Eine ausgebrannte Feuerwerksrakete. Die Spitze ist eingedrückt, und an ihr klebt Goldstaub.', dreh: { ding: 'rakete', seite: 8, tipp: 'Wer hat die gebaut? Dreh sie um.', fund: '„F. F.“, mit einem kleinen Zahnrad. Gebaut von Finja Funk!', gibt: ['w-rakete'] } },
    rohling: { name: 'Halber Stern', ding: 'stern', text: 'Er liegt hinter einer Kiste. Drei Zacken sind golden, zwei noch aus nacktem Holz. Die Farbe ist feucht!' },
    zettel: { name: 'Zerrissene Liste', ding: 'leihkarte', text: 'Frau Glanz hat sie in den Papierkorb geworfen. Und danebengetroffen.', riss: { zeilen: ['1 Brett, 5 Zacken', '2 Töpfe Gold', 'Heller als der alte!', 'Fertig bis zum Fest', 'KEINER darf es wissen'], tipp: 'Schieb die Schnipsel zusammen.', fund: 'Das ist eine Bauanleitung! Frau Glanz macht heimlich einen NEUEN Stern!', gibt: ['w-neu'] } },
    nadeln: { name: 'Stricknadeln', ding: 'nadeln', text: 'Mit einem angefangenen Viereck daran. „Die sind … Dekoration“, sagt Frau Glanz sehr schnell.', extra: true },
    bauplan: { name: 'Finjas Plan', ding: 'plan', text: '„Rakete Goldregen, fürs Lichterfest. Probeflug gestern, 22 Uhr. Wind: ???“ Die drei Fragezeichen sind sehr dick.' },
  },
  fragen: [
    { id: 'dieb', wer: 'wendelin', frage: 'Was ist passiert, denken Sie?', text: `wendelin: Ein Dieb! Er ist nachts den Baum hinaufgeklettert, hat den Stern gepflückt und ist wieder hinunter!`, gibt: ['s-dieb', 'w-geklettert'] },
    { id: 'licht', wer: 'kasimir', frage: 'Haben Sie nachts etwas gesehen?', text: `kasimir: Gegen zehn flog ein Stern über die Dächer! Von unten nach oben! Mit einem Zischen! Ich habe mir etwas gewünscht.\nkasimir: Dann gab es einen Knall, und ich habe mir etwas anderes gewünscht.`, gibt: ['s-knall', 'w-schnuppe'] },
    { id: 'elster', wer: 'estella', frage: 'Wissen Sie etwas über den Stern?', text: `estella: Mit dem Stern habe ich nichts zu tun. Gar nichts! Kein bisschen Gold ist hier im Laden!\ndaune denkt: Sie hat goldene Flecken am Flügel.`, gibt: ['s-nichts', 'w-geklaut'] },
    { id: 'bett', wer: 'finja', frage: 'Wo warst du gestern um zehn?', text: `finja: Im Bett! Um acht schon! Ich habe gestern überhaupt nichts gezündet. Also gebaut. Also gar nichts!`, gibt: ['s-bett'] },
  ],
  aussagen: {
    's-dieb': { wer: 'wendelin', text: 'Ein Dieb ist den Baum hinaufgeklettert.' },
    's-knall': { wer: 'kasimir', text: 'Gegen zehn flog etwas Helles über die Dächer, dann knallte es.' },
    's-nichts': { wer: 'estella', text: 'Mit dem Stern habe ich gar nichts zu tun.' },
    's-bett': { wer: 'finja', text: 'Ich habe gestern überhaupt nichts gezündet.' },
    's-gerade': { wer: 'finja', text: 'Die Rakete ist weit weg vom Baum geflogen und hat nichts getroffen.' },
  },
  widersprueche: [
    { aussage: 's-dieb', spur: 'spitze', nah: { scherben: `dachs: Scherben! Dann ist der Stern gar nicht fort. Aber war jemand auf dem Baum? Schau dir den Baum selbst an.` }, text: `daune: Wäre jemand hinaufgeklettert, dann läge der Schnee nicht mehr so glatt auf den Zweigen!\nwendelin denkt: Oh. Dann ist der Dieb … geflogen?\ndaune: Oder etwas anderes ist geflogen.`, gibt: ['kein-dieb'] },
    { aussage: 's-nichts', spur: 'zettel!', nah: { rohling: `dachs: Ein Stern in ihrem Laden! Aber es ist nicht der alte. Warum baut sie ihn? Das müsste irgendwo stehen.`, nadeln: `dachs: Stricknadeln? Die haben mit dem Stern nichts zu tun. Aber merkwürdig sind sie schon.` }, text: `daune: „Heller als der alte.“ Sie haben den Stern nicht gestohlen. Sie bauen einen neuen!\nestella verlegen: Psst! Nicht so laut!\nestella traurig: Als ich gehört habe, dass er weg ist, wusste ich, was alle denken. Alle gucken dann immer zu mir. Immer.\nestella: Da dachte ich: Wenn morgen einfach ein neuer oben hängt, muss keiner mehr gucken.\ndaune: Und wenn doch einer guckt, dann nach oben.`, gibt: ['estella-klar', 'w-schuld'] },
    { aussage: 's-bett', spur: 'rakete!', nah: { bauplan: `dachs: Der Probeflug war geplant. Aber hat er auch stattgefunden? Eine Rakete müsste ja irgendwo gelandet sein.` }, text: `daune: Diese Rakete lag unter dem Baum. „F. F.“! Mit Zahnrad!\nfinja verlegen: Na gut. Ein klitzekleiner Probeflug. Aber der Wind hat sie weggepustet, ganz woandershin! Die hat nichts getroffen! Glaube ich! Hoffe ich!`, gibt: ['s-gerade', 'gezuendet'] },
    { aussage: 's-gerade', spur: 'scherben!', nah: { spitze: `dachs: Der Halter ist schwarz und krumm. Sehr gut! Aber was ist aus dem Stern geworden?`, rakete: `dachs: Goldstaub an der Spitze, ja. Und wo ist der Rest vom Gold?`, bauplan: `dachs: Drei Fragezeichen beim Wind. Das ahnt man schon. Aber was lag unter dem Baum?` }, text: `daune: Der Stern liegt in Scherben unter dem Baum. Und die Scherben sind angebrannt!\nfinja traurig: … Ich wusste es. Ich habe das Klirren gehört. Und dann bin ich weggerannt. So schnell bin ich noch nie gerannt.\nfinja: Es sollte doch das schönste Fest werden. Für den Herrn Dachs. Weil er es noch nie …\nfinja schreck: Ups.\ndaune: Für wen?\nfinja verlegen: Für alle! Für ALLE habe ich gesagt!`, gibt: ['gestanden', 'w-getroffen'] },
  ],
  woerter: {
    'w-rakete': { art: 'was', text: 'eine Rakete' }, 'w-neu': { art: 'was', text: 'einen neuen Stern' }, 'w-schnuppe': { art: 'was', text: 'eine Sternschnuppe' },
    'w-getroffen': { art: 'wie', text: 'aus Versehen getroffen' }, 'w-geklaut': { art: 'wie', text: 'heimlich gestohlen' }, 'w-geklettert': { art: 'wie', text: 'beim Klettern verloren' },
    'w-schuld': { art: 'warum', text: 'sonst alle sie verdächtigen' }, bauplan: { art: 'warum', text: 'der alte ihr nie gefiel' },
  },
  bericht: {
    text: 'Niemand war auf dem Baum! {wer} hat {was} gezündet und den Stern {wie}. {wer2} baut heimlich {neu}, weil {warum}.',
    luecken: { wer: { art: 'wer', loesung: 'finja' }, was: { art: 'was', loesung: 'w-rakete' }, wie: { art: 'wie', loesung: 'w-getroffen' }, wer2: { art: 'wer', loesung: 'estella' }, neu: { art: 'was', loesung: 'w-neu' }, warum: { art: 'warum', loesung: 'w-schuld' } }, wenn: ['gestanden', 'estella-klar', 'kein-dieb'],
  },
  szene: `
ort wintermarkt nacht
stell finja -4.6 1.8
ding stern 2.0 6.0 -1.5
ding rakete -2.8 0 1.8
text Zehn Uhr. Nur ein klitzekleiner Probeflug. Was soll schon schiefgehen?
tu finja froh
klang wind
wart 0.8
klang wusch
text Und dann kam der Wind.
klang rumms
ding splitter 3.6 0 1.2
tu finja schreck
wart 0.9
geh finja -9 1.8
ort troedel nacht
stell estella 0.4 0.4
ding stern 1.7 1.0 -2.8
text Zwei Straßen weiter ging noch in derselben Nacht ein Licht an. Fünf Zacken. Zwei Töpfe Gold. Und keiner sollte es wissen.`,
  ende: `
finja traurig: Es tut mir so leid. Auch, dass alle zu Frau Glanz geguckt haben.
estella: Hm. Kannst du löten, Kind?
finja: Im Schlaf.
estella froh: Dann halt mal. Mein Stern glänzt. Aber er leuchtet noch nicht.
- Sie sitzen bis Mitternacht nebeneinander. Am Ende hat der Stern fünf Zacken, elf Lämpchen und einen Schalter für „ganz schön hell“.
wendelin froh: Er ist noch schöner als der alte!
kasimir verlegen: Ich nehme alles zurück, was ich gedacht habe.
daune: Herr Dachs, warum hat Finja vorhin gesagt …
- Herr Dachs lehnt an einer Laterne. Er schnarcht. Pips hat ihm eine Socke auf die Nase gelegt, damit sie nicht friert.`,
  andenken: { ding: 'stern', name: 'Eine Zacke vom alten Stern' },
  kranich: { ort: 'werkstatt', at: [-5.2, 0, 0.6], wort: 'ein Zahnrad', papier: 'Orange Wolle, mit einer Naht aus Kupferdraht.' },
};
export default fall;
