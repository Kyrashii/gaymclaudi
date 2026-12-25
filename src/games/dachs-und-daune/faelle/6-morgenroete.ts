import type { Fall } from '../sim/typen';

const fall: Fall = {
  id: 'morgenroete', titel: 'Krach um die Morgenröte 3000', zeile: 'Finjas neue Erfindung steht still, ein Zahnrad fehlt', zeit: 'tag', orte: ['werkstatt', 'theater', 'baeckerei'], start: 'werkstatt',
  dachs: { werkstatt: [-5.4, 2.2], theater: [-6.0, 2.0], baeckerei: [-5.6, 1.4] },
  auftakt: `
finja schreck: SABOTAGE! Jemand hat der Morgenröte das Herz geklaut!
daune: Der Morgenröte?
finja: Der Morgenröte 3000! Sie weckt, kocht Kakao, toastet Brot und pfeift ein Lied. Alles gleichzeitig! Punkt sechs Uhr!
dachs denkt: Jeden Morgen?
finja froh: Seit einer Woche! Die ganze Straße hat etwas davon!
dachs: Hm. Dann haben wir vermutlich eine ganze Straße voller Verdächtiger.`,
  personen: [
    { wer: 'finja', ort: 'werkstatt', x: 2.8, z: 1.0, links: true, gruss: `finja traurig: Ohne das große goldene Zahnrad macht sie nur noch „pff“.`, wieder: `finja: Meine Dezibel! Meine schönen Dezibel!` },
    { wer: 'fridolin', ort: 'werkstatt', x: 5.0, z: 1.9, links: true, gruss: `fridolin: Ich bringe nur ein Paket. Schrauben. Bei Finja sind es immer Schrauben.`, wieder: `fridolin: Um sechs bin ich schon wach. Mich stört das Pfeifen nicht. Ich pfeife mit.` },
    { wer: 'kasimir', ort: 'theater', x: 0.6, z: 1.4, gruss: `kasimir: Sie schon wieder! Kommen Sie zur Probe? Wir geben „Die Sonne geht auf“. Ein stilles Stück.`, wieder: `kasimir: Verzeihung, ich gähne. Das ist Kunst.` },
    { wer: 'schorsch', ort: 'theater', x: 3.4, z: 1.7, links: true, gruss: `schorsch froh: Tach. Ich singe jetzt hier. Offiziell. Ich habe sogar einen Haken in der Garderobe.`, wieder: `schorsch: Do … re … Moment … mi.` },
    { wer: 'pauline', ort: 'baeckerei', x: 1.0, z: 0.7, links: true, gruss: `pauline froh: Meine Lieblingsdetektive! Ich habe gefrühstückt. ZWEIMAL.`, wieder: `pauline: Greifen Sie zu. Kekse sind für alle da.` },
    { wer: 'rocco', ort: 'baeckerei', x: 4.0, z: 1.6, links: true, gruss: `rocco: Einmal Mohnschnecke. Zum Wachbleiben. Oder Einschlafen. Ich weiß es nicht mehr.`, wieder: `rocco: Seit einer Woche werde ich um sechs wach. Ich habe schon alle Socken gebügelt.` },
    { wer: 'pips', ort: 'baeckerei', x: -3.6, z: 1.0, gruss: `pips: Pssst. Ich beobachte die Kekse.`, wieder: `pips froh: Zwölf Kekse. Elf. Oh. Elf.` },
  ],
  stellen: [
    { ort: 'werkstatt', at: [-0.8, 2.3, -2.3], mass: [1.4, 1.6], spur: 'luecke' },
    { ort: 'werkstatt', at: [6.8, 1.25, -2.8], ding: 'pfote', spur: 'pfote' },
    { ort: 'werkstatt', at: [-7.4, 1.8, -2.4], ding: 'brief', spur: 'brief' },
    { ort: 'theater', at: [5.8, 1.5, -1.7], ding: 'stoepsel', spur: 'stoepsel' },
    { ort: 'theater', at: [-3.9, 5.4, -3.2], ding: 'sonne', spur: 'sonne' },
    { ort: 'baeckerei', at: [1.15, 2.2, -2.9], ding: 'plan', spur: 'schlaf' },
  ],
  spuren: {
    luecke: { name: 'Leere Halterung', ding: 'mass', text: 'Hier saß ein goldenes Zahnrad, so groß wie ein Teller. Es wurde sauber abgeschraubt. Wer war das? Jemand mit Geduld und ohne Lärm.' },
    pfote: { name: 'Pfotenabdruck', ding: 'pfote', text: 'Auf der Kiste unter dem Fenster liegt dicker Werkstattstaub. Darunter zeichnet sich etwas ab.', wisch: { ding: 'pfote', decke: 'staub', tipp: 'Wisch den Staub mit dem Finger weg.', fund: 'Vier runde Zehen, ganz ohne Krallen. Es gibt nur ein Tier, das seine Krallen einzieht!' } },
    brief: { name: 'Beschwerdebrief', ding: 'brief', text: '„Dieses Pfeifen ist eine Beleidigung für jedes gebildete Ohr! Hochachtungsvoll, Anonymus.“', dreh: { ding: 'brief', seite: 8, tipp: 'Auf was für Papier ist das geschrieben?', fund: 'Auf der Rückseite steht: „Theater Unterlaub, Spielplan Herbst“!' } },
    stoepsel: { name: 'Ohrstöpsel', ding: 'stoepsel', text: 'Eine ganze Dose voll auf dem Schminktisch. Aus Samt. Auf dem Deckel steht: „Für sechs Uhr.“' },
    sonne: { name: 'Bühnensonne', ding: 'sonne', text: 'Eine prächtige goldene Sonne hängt über der Bühne. Ihre Strahlen sind auffällig gleichmäßig.', dreh: { ding: 'sonne', seite: 8, tipp: 'Sonnen haben normalerweise keine Zähne. Dreh sie um.', fund: 'Eingestanzt: „MR 3000“. Das ist das Zahnrad!', gibt: ['w-sonne'] } },
    schlaf: { name: 'Neuer Backplan', ding: 'plan', text: '„Aufstehen: 4 Uhr. Frühstück: JA!“ Um sechs ist Pauline längst wach.', extra: true },
  },
  fragen: [
    { id: 'maschine', wer: 'finja', frage: 'Wie laut ist die Maschine?', text: `finja froh: Nur 94 Dezibel! Das ist kaum lauter als eine Blaskapelle!\nfinja: Sie pfeift Punkt sechs. Montag bis Montag.`, gibt: ['s-laut', 'w-pfeift', 'w-kakao'] },
    { id: 'zuletzt', wer: 'finja', frage: 'Wann fehlte das Zahnrad?', wenn: ['luecke'], text: `finja: Gestern Abend um neun habe ich sie noch geölt. Heute früh: nichts! Und das Fenster stand offen. Ich mache es nie auf, da klemmt der Rahmen.`, gibt: ['s-fenster'] },
    { id: 'post', wer: 'fridolin', frage: 'Hast du etwas gesehen?', text: `fridolin: Gegen Mitternacht habe ich leise Schritte gehört. Ganz weiche. Tapp, tapp. Als ob jemand auf Zehenspitzen Ballett tanzt.`, gibt: ['s-schritte'] },
    { id: 'kennt', wer: 'kasimir', frage: 'Kennen Sie Finjas Maschine?', text: `kasimir: Maschine? Welche Maschine? Von einem Pfeifen um sechs Uhr habe ich nie gehört.\ndaune denkt: Von einem Pfeifen habe ich gar nichts gesagt …`, gibt: ['s-nie'] },
    { id: 'nacht', wer: 'kasimir', frage: 'Wo waren Sie um Mitternacht?', text: `kasimir: Zu Hause, auf meinem Kissen. Ich war die ganze Nacht nicht aus dem Haus. Eine Katze weiß, wohin sie gehört.`, gibt: ['s-haus', 'w-ruhm'] },
    { id: 'kulisse', wer: 'schorsch', frage: 'Schöne Kulisse, oder?', text: `schorsch: Ja. Die Sonne ist neu. Gestern hing da noch ein Pappteller.`, gibt: ['s-neu', 'w-pappe'] },
    { id: 'pauline', wer: 'pauline', frage: 'Stört Sie das Pfeifen?', text: `pauline: Ach wo! Um sechs sind meine Brötchen schon fertig. Ich pfeife zurück!`, gibt: ['s-pauline'] },
    { id: 'rocco', wer: 'rocco', frage: 'Waren Sie das mit dem Zahnrad?', text: `rocco traurig: Nein! Obwohl … gedacht habe ich daran. Aber ich habe Krallen. Ich hätte alles zerkratzt.\nrocco: Und durch das kleine Fenster passe ich auch nicht. Wegen der Mohnschnecken.`, gibt: ['s-rocco', 'w-neid'] },
    { id: 'pips', wer: 'pips', frage: 'Wirst du auch um sechs wach?', text: `pips: Ja! Und dann gucke ich aus dem Fenster und sehe, wie bei euch in der Detektei das Licht angeht.\npips verlegen: Also … manchmal. Zufällig.`, gibt: [] },
  ],
  aussagen: {
    's-laut': { wer: 'finja', text: 'Die Maschine pfeift jeden Tag um sechs Uhr.' },
    's-fenster': { wer: 'finja', text: 'Heute früh stand das Fenster offen.' },
    's-schritte': { wer: 'fridolin', text: 'Um Mitternacht hörte ich ganz weiche Schritte.' },
    's-nie': { wer: 'kasimir', text: 'Von einem Pfeifen um sechs Uhr habe ich nie gehört.' },
    's-haus': { wer: 'kasimir', text: 'Ich war die ganze Nacht nicht aus dem Haus.' },
    's-fundus': { wer: 'kasimir', text: 'Die Sonne ist ein uraltes Stück aus dem Fundus.' },
    's-neu': { wer: 'schorsch', text: 'Die Sonne hängt erst seit heute da.' },
    's-pauline': { wer: 'pauline', text: 'Das Pfeifen stört mich nicht.' },
    's-rocco': { wer: 'rocco', text: 'Ich habe Krallen und passe nicht durch das Fenster.' },
  },
  widersprueche: [
    { aussage: 's-nie', spur: 'brief!', text: `daune: Aber dieser Brief über das Pfeifen steht auf einem Spielplan von IHREM Theater!\nkasimir schreck: Oh. Der. Nun ja. Ein Künstler darf seine Meinung haben!\nkasimir: Ja, es pfeift! Es ist grauenhaft! Aber ein Brief ist kein Verbrechen. Ich habe ihn eingeworfen und bin nie wieder hingegangen.`, gibt: ['brief-klar', 'w-schlaf'] },
    { aussage: 's-nie', spur: 'stoepsel', text: `daune: Und wofür sind dann die Ohrstöpsel „Für sechs Uhr“?\nkasimir schreck: Für … für … ach, zum Kuckuck.\nkasimir: Ja, ich höre es! Jeden Morgen! Es geht durch den dicksten Samt! Ich habe ihr einen Brief geschrieben. Das wird man ja wohl noch dürfen!`, gibt: ['brief-klar', 'w-schlaf'] },
    { aussage: 's-haus', spur: 'pfote!', nah: { brief: `dachs: Der Brief verrät, dass er wütend war. Aber war er auch dort, in der Nacht?`, stoepsel: `dachs: Die Stöpsel lagen im Theater. Wir brauchen eine Spur aus der Werkstatt.` }, text: `daune: Unter dem Fenster der Werkstatt ist ein Pfotenabdruck. Ganz ohne Krallen!\ndachs: Von einem Tier, das leise geht. Und gern durch Fenster steigt.\nkasimir verlegen: Ein Abendspaziergang. Mehr nicht. Ich habe nichts mitgenommen!\nkasimir: Und falls Sie jetzt da hochgucken: Die Sonne ist ein uraltes Stück aus dem Fundus!\ndaune denkt: Ich habe noch gar nicht hochgeguckt.`, gibt: ['war-da', 's-fundus', 'w-geklettert', 'w-ballett'] },
    { aussage: 's-fundus', spur: 'sonne!', nah: { luecke: `dachs: So groß wie ein Teller, richtig! Jetzt fehlt nur noch der Beweis an der Sonne selbst.` }, text: `daune: Uralt? Hinten steht „MR 3000“! Morgenröte 3000! Das ist Finjas Zahnrad!\nkasimir traurig: …\nkasimir: Eine Woche. Eine ganze Woche nicht geschlafen! Gestern bin ich mitten in meinem eigenen Monolog eingenickt!\nkasimir verlegen: Ich wollte es nur bis zum Sonntag behalten. Und dann war es so schön golden. Da habe ich es aufgehängt.`, gibt: ['gestanden'] },
  ],
  woerter: {
    'w-schlaf': { art: 'warum', text: 'endlich ausschlafen' }, 'w-ruhm': { art: 'warum', text: 'berühmt werden' }, 'w-neid': { art: 'warum', text: 'selbst Kakao kochen' },
    'w-pfeift': { art: 'beweis', text: 'pfeift sie um sechs Uhr alle wach' }, 'w-kakao': { art: 'beweis', text: 'kocht sie zu dünnen Kakao' },
    'w-geklettert': { art: 'wie', text: 'durch das Fenster' }, 'w-ballett': { art: 'wie', text: 'im Ballettkleid' }, 's-pauline': { art: 'wie', text: 'mit dem Brötchenkorb' }, 's-schritte': { art: 'wie', text: 'durch den Schornstein' },
    'w-sonne': { art: 'wo', text: 'als Sonne über der Bühne' }, 'w-pappe': { art: 'wo', text: 'als Teller in der Backstube' }, brief: { art: 'wo', text: 'als Paket bei der Post' },
  },
  bericht: {
    text: '{wer} kam nachts {wie} und nahm das Zahnrad mit. Er wollte {warum}. Denn seit die Morgenröte läuft, {beweis}. Das Zahnrad hängt jetzt {wo}.',
    luecken: { wer: { art: 'wer', loesung: 'kasimir' }, wie: { art: 'wie', loesung: 'w-geklettert' }, warum: { art: 'warum', loesung: 'w-schlaf' }, beweis: { art: 'beweis', loesung: 'w-pfeift' }, wo: { art: 'wo', loesung: 'w-sonne' } }, wenn: ['gestanden', 'w-pfeift', 'brief-klar'],
  },
  szene: `
ort werkstatt nacht
stell finja 2.8 1.0
klang pfeif
tu finja froh
text Sechs Uhr. Jeden Morgen. TÜRILÜÜÜ!
weg finja
stell kasimir 8.0 0.4 links
text Eine Woche später, Mitternacht. Jemand mit sehr weichen Pfoten und sehr müden Augen.
geh kasimir 1.2 0.2
klang dreh
wart 0.6
ding sonne 0.8 2.4 0.4
tu kasimir froh
text Drei Schrauben. Kein Laut. Nur ein kleines, seliges Gähnen.
ort theater abend
stell kasimir -2.4 1.0
ding sonne -3.9 5.4 -3.2
klang glitzer
tu kasimir froh
text Und weil es so schön golden war, ging im Theater am nächsten Tag die Sonne auf.`,
  ende: `
finja traurig: Warum hast du denn nichts gesagt?
kasimir: Ich habe einen Brief geschrieben!
finja: Da stand „Anonymus“ drunter! Ich dachte, das ist ein Grieche!
dachs: Vielleicht könnte die Morgenröte … etwas leiser aufgehen?
finja froh: Ich baue ihr einen Dimmer! Und eine Schlummertaste! Und sie darf auch mal MIAU statt TÜRILÜ!
kasimir froh: Und ich bekomme sie um zehn?
finja: Um zehn. Mit Kakao.
daune: Und die Sonne?
kasimir verlegen: Hat jemand noch einen goldenen Pappteller?`,
  andenken: { ding: 'sonne', name: 'Die Pappsonne' },
  kranich: { ort: 'theater', at: [7.1, 0, 0.5], wort: 'VON', papier: 'einer Keksverpackung' },
};
export default fall;
