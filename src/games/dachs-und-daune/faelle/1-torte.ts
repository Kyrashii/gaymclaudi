import type { Fall } from '../sim/typen';

const fall: Fall = {
  id: 'torte', titel: 'Der angebissene Mond', zeile: 'In der Backstube fehlt ein Stück vom Mond', zeit: 'morgen', orte: ['baeckerei', 'marktplatz'], start: 'baeckerei',
  dachs: { baeckerei: [-5.6, 1.4], marktplatz: [-6.2, 1.4] },
  auftakt: `
- Unterlaub, kurz nach sieben. Bei Dachs & Daune klingelt zum ersten Mal an diesem Tag das Telefon.
pauline schreck: Herr Dachs! Kommen Sie schnell! Jemand hat … jemand hat den Mond angebissen!
dachs denkt: Den Mond. Hm. Daune, hol deinen Hut.
daune froh: Den habe ich schon auf! Ich habe damit geschlafen!
- Zehn Minuten später, in der Backstube Stachel.
dachs: So, Daune. Dein erster Fall. Schau dich um und tippe an, was dir komisch vorkommt.
daune verlegen: Und wenn ich etwas übersehe? Alle sagen, ich bin zu klein für eine Detektivin.
dachs froh: Zum genauen Hinsehen ist niemand zu klein.`,
  personen: [
    { wer: 'pauline', ort: 'baeckerei', x: 1.3, z: 0.7, links: true, gruss: `pauline traurig: Meine Mondtorte! Drei Tage Arbeit! Sie war für das Laternenfest. Und jetzt fehlt ein Stück, so groß wie … wie ein Hunger!`, wieder: `pauline: Haben Sie den Kuchendieb schon?` },
    { wer: 'fridolin', ort: 'marktplatz', x: -2.6, z: 1.6, gruss: `fridolin froh: Quak, guten Morgen! Post für niemanden, aber gute Laune für alle!`, wieder: `fridolin: Platsch, platsch, die Post muss weiter. Aber für die Detektei habe ich Zeit.` },
    { wer: 'estella', ort: 'marktplatz', x: 3.6, z: 1.4, links: true, gruss: `estella denkt: Lassen Sie mich raten. Etwas ist weg, und alle denken: die Elster war's.`, wieder: `estella: Fragen Sie ruhig. Ich habe nichts zu verbergen. Nur zu verkaufen.` },
    { wer: 'pips', ort: 'marktplatz', x: 6.4, z: 2.6, links: true, gruss: `pips schreck: Oh! Eine richtige Detektivin! Mit Hut!`, wieder: `pips froh: Hast du den Fall schon gelöst?` },
  ],
  stellen: [
    { ort: 'baeckerei', at: [-0.6, 1.36, 2.7], ding: 'torte', spur: 'torte' },
    { ort: 'baeckerei', at: [-7.6, 1.8, -3.7], mass: [2, 3.6], spur: 'riegel' },
    { ort: 'baeckerei', at: [3.6, 0.1, 1.6], mass: [2, 1], spur: 'spuren' },
    { ort: 'baeckerei', at: [6.4, 2.2, -0.8], ding: 'muetze', spur: 'muetze', wenn: ['spuren'] },
    { ort: 'baeckerei', at: [1.15, 2.2, -2.9], ding: 'plan', spur: 'plan' },
    { ort: 'baeckerei', at: [-2.75, 5.0, -3.6], ding: 'netz', spur: 'netz' },
  ],
  spuren: {
    torte: { name: 'Mondtorte', ding: 'torte', text: 'Vanille, Marzipan, ein Mond aus Zitronencreme. Und ein Biss, klein und rund. Der Dieb hat keine Gabel benutzt.', dreh: { ding: 'torte', seite: 8, tipp: 'Dreh die Torte. Vielleicht ist hinten auch etwas.', fund: 'In der Sahne klebt ein rosa Wollfaden!', gibt: ['faden'] } },
    riegel: { name: 'Türriegel', ding: 'riegel', text: 'Die Ladentür hat innen einen dicken Riegel. Er quietscht wie eine beleidigte Maus. Von draußen bekommt ihn niemand auf.' },
    spuren: { name: 'Mehlspuren', ding: 'spuren', text: 'Kleine Fußabdrücke im Mehl. Sie kommen von der Treppe, gehen zur Torte und wieder zur Treppe zurück. Zur Ladentür führen keine.' },
    muetze: { name: 'Rosa Schlafmütze', ding: 'muetze', text: 'Sie hängt am Treppengeländer. Schön warm, rosa Wolle.', dreh: { ding: 'muetze', seite: 8, tipp: 'Schau dir den Bommel von hinten an.', fund: 'Am Bommel klebt Sahne! Und ein Klecks Zitronencreme!' } },
    plan: { name: 'Backplan', ding: 'plan', text: 'Montag Nachtschicht, Dienstag Nachtschicht, Mittwoch … sieben Nachtschichten. Bei „Abendbrot“ steht jeden Tag: „Keine Zeit.“' },
    netz: { name: 'Spinnennetz', ding: 'netz', text: 'Am Fenster hängt ein heiles Spinnennetz. Hier ist heute Nacht niemand hereingeklettert. Die Spinne sagt nichts dazu, sie schläft.', extra: true },
  },
  fragen: [
    { id: 'nacht', wer: 'pauline', frage: 'Was war heute Nacht?', text: `pauline: Nichts! Um Mitternacht war die Torte fertig. Dann bin ich nach oben und ins Bett gefallen.\npauline: Ich habe die ganze Nacht durchgeschlafen. Wie ein Stein. Ein Stein mit Stacheln.`, gibt: ['s-schlaf', 'w-einbruch'] },
    { id: 'tuer', wer: 'pauline', frage: 'War die Tür zu?', wenn: ['riegel'], text: `pauline: Fest verriegelt! Ich habe sie heute früh um sechs selbst aufgemacht. Der Riegel saß wie immer.\ndaune denkt: Dann kann doch gar niemand hereingekommen sein …`, gibt: ['s-tuer', 'w-riegel', 'w-ofen'] },
    { id: 'essen', wer: 'pauline', frage: 'Essen Sie genug?', wenn: ['plan'], text: `pauline verlegen: Ich? Also … Diese Woche war so viel zu tun. Eine Bäckerin isst doch nicht ihr eigenes Brot!\npauline: Gestern hatte ich eine Rosine. Glaube ich.\ndachs denkt: Eine Rosine.`, gibt: ['w-hunger'] },
    { id: 'post', wer: 'fridolin', frage: 'Wann warst du an der Bäckerei?', text: `fridolin: Punkt sechs! Ich habe geklopft, und drinnen ging der Riegel. Quiiietsch! Vorher war alles zu.\nfridolin: Ein Dieb? Der wäre mir mit seinem Kuchenbauch doch entgegengekommen.`, gibt: ['s-post', 'w-fenster'] },
    { id: 'licht', wer: 'estella', frage: 'Ist Ihnen etwas aufgefallen?', text: `estella: In der Tat. Um zwei Uhr brannte Licht in der Backstube. Ich war wach, ich hatte Silber zu putzen.\nestella: Eine kleine Gestalt lief umher. Mit einer Zipfelmütze. Die Augen zu, die Arme nach vorne. Sehr modern.`, gibt: ['s-licht', 'w-traum'] },
    { id: 'sahne', wer: 'estella', frage: 'Mögen Sie Torte?', text: `estella: Torte glänzt nicht. Was soll ich damit?`, gibt: ['s-sahne', 'w-boese'] },
    { id: 'pips', wer: 'pips', frage: 'Was machst du hier?', text: `pips: Ich hole Brötchen! Jeden Morgen. Aus den Tüten kann man tolle Sachen f…\npips verlegen: Äh. Fischen. Nein. Nichts. Tschüs!\ndaune: Der ist nett.`, gibt: [] },
  ],
  aussagen: {
    's-schlaf': { wer: 'pauline', text: 'Ich habe die ganze Nacht durchgeschlafen.' },
    's-tuer': { wer: 'pauline', text: 'Die Tür war bis sechs Uhr verriegelt.' },
    's-post': { wer: 'fridolin', text: 'Vor sechs Uhr war alles zu.' },
    's-licht': { wer: 'estella', text: 'Um zwei Uhr lief jemand mit Zipfelmütze durch die Backstube.' },
    's-sahne': { wer: 'estella', text: 'Torte interessiert mich nicht.' },
  },
  widersprueche: [
    { aussage: 's-schlaf', spur: 'muetze!', nah: { spuren: `dachs: Füße im Mehl, gute Beobachtung! Aber Füße hat hier jeder. Was gehört nur Pauline allein?`, torte: `dachs: Der Wollfaden ist wichtig. Wo gibt es denn noch rosa Wolle?`, plan: `dachs: Sie war müde, das stimmt. Aber es beweist nicht, dass sie wach war.` }, text: `daune: Moment mal! Wenn Sie durchgeschlafen haben … warum klebt dann Zitronencreme an Ihrer Schlafmütze?\npauline schreck: An meiner … Oh. Oh! Oh nein!\npauline verlegen: Als kleines Igelchen bin ich geschlafwandelt. Meine Mama hat mich einmal im Mehlsack gefunden.\ndachs: Und jetzt haben Sie sieben Nächte gearbeitet und eine Rosine gegessen.\npauline traurig: Dann war ICH das? Ich habe meinen eigenen Mond gegessen?`, gibt: ['gestanden', 'w-schlafwandeln'] },
  ],
  woerter: {
    'w-einbruch': { art: 'wie', text: 'bei einem Einbruch' }, 'w-schlafwandeln': { art: 'wie', text: 'beim Schlafwandeln' }, 'w-traum': { art: 'wie', text: 'beim Turnen' },
    'w-riegel': { art: 'beweis', text: 'die Tür war von innen verriegelt' }, 'w-ofen': { art: 'beweis', text: 'der Ofen war noch warm' }, 'w-fenster': { art: 'beweis', text: 'die Post kam zu spät' },
    'w-hunger': { art: 'warum', text: 'Hunger nach sieben Nachtschichten' }, 'w-boese': { art: 'warum', text: 'Neid auf den Mond' }, faden: { art: 'warum', text: 'ein rosa Wollfaden' },
  },
  bericht: {
    text: '{wer} hat die Mondtorte angebissen, und zwar {wie}. Von draußen kam niemand herein, denn {beweis}. Schuld war {warum}.',
    luecken: { wer: { art: 'wer', loesung: 'pauline' }, wie: { art: 'wie', loesung: 'w-schlafwandeln' }, beweis: { art: 'beweis', loesung: 'w-riegel' }, warum: { art: 'warum', loesung: 'w-hunger' } }, wenn: ['gestanden', 'w-riegel', 'w-hunger'],
  },
  szene: `
ort baeckerei nacht
ding torte -0.6 1.36 2.7
text Es war zwei Uhr in der Nacht. Oben im Bett knurrte ein Magen.
stell pauline 6.9 -0.4
klang schnarch
tu pauline schlaf
geh pauline 4.6 1.4
text Pauline schlief tief und fest. Nur ihre Füße waren wach.
geh pauline 0.4 1.2
wart 0.4
klang happs
ding torte -0.6 1.36 2.7
tu pauline froh
text Sie träumte vom Mond. Er schmeckte nach Zitrone.
geh pauline 6.9 -0.4
text Dann ging sie zurück ins Bett, satt und zufrieden. Und wusste am Morgen von nichts.`,
  ende: `
pauline verlegen: Da rufe ich die Detektei, und dann bin ich es selbst. Wie peinlich!
dachs froh: Unsinn. Sie haben das schönste Geständnis der Stadt. Und den besten Geschmack.
daune froh: Man kann aus dem Biss doch einen Halbmond machen! Schneiden Sie ihn einfach glatt!
pauline froh: Ein Halbmond! Kind, du bist ein Genie! Und ab heute gibt es Abendbrot. Jeden Tag. Versprochen.
dachs: Dein erster Fall, Daune. Gelöst mit Augen, Köpfchen und einem Bommel.`,
  andenken: { ding: 'torte', name: 'Ein Stück Halbmond' },
  kranich: { ort: 'baeckerei', at: [7.7, 0.5, -0.95], wort: 'ICH', papier: 'einer Brötchentüte' },
};
export default fall;
