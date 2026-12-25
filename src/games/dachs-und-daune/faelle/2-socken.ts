import type { Fall } from '../sim/typen';

const fall: Fall = {
  id: 'socken', titel: 'Die linken Socken', zeile: 'Jeden Montag verschwinden Socken, immer nur einzelne', zeit: 'tag', orte: ['waschsalon', 'garten'], start: 'waschsalon',
  dachs: { waschsalon: [-5.8, 1.9], garten: [-7.6, 2.0] },
  auftakt: `
rocco traurig: Zwölf Stück, Herr Dachs! Zwölf! Und immer nur eine von zweien!
dachs denkt: Zwölf einzelne Socken. Das ist entweder ein Dieb mit einem Bein oder etwas sehr Eigenartiges.
daune: Vielleicht ein Dieb mit zwölf Beinen?
rocco: Jeden Montagabend ist die Kiste mit den einzelnen Socken leer. Seit drei Wochen. Meine Kunden frieren links!`,
  personen: [
    { wer: 'rocco', ort: 'waschsalon', x: 6.0, z: 0.6, links: true, gruss: `rocco: Willkommen bei Ringel Rein! Bitte Pfoten abtreten. Beide. Haha. Entschuldigung. Ich bin mit den Nerven am Ende.`, wieder: `rocco: Eine Socke ohne Partner ist wie … eine Socke. Aber traurig.` },
    { wer: 'finja', ort: 'waschsalon', x: -3.6, z: 0.8, gruss: `finja froh: Achtung, hier wird geschraubt! Herta hatte Schluckauf.`, wieder: `finja: Gib mir mal den Dreizehner. Ach nein, du bist ja die Detektivin.` },
    { wer: 'estella', ort: 'waschsalon', x: 1.7, z: 1.6, links: true, gruss: `estella traurig: Meine Seidensocke mit den Silberfäden. Die linke! Ohne sie bin ich nur halb so elegant.`, wieder: `estella: Finden Sie meine Socke, dann bekommen Sie zehn Prozent auf alles mit Kratzern.` },
    { wer: 'pips', ort: 'waschsalon', x: 3.7, z: 2.9, links: true, gruss: `pips froh: Daune! Ich warte auf meine Turnhose. Sie dreht sich gerade. Guck!`, wieder: `pips: Ich könnte stundenlang zuschauen. Mach ich auch.` },
    { wer: 'hanno', ort: 'garten', x: -0.7, z: 1.0, gruss: `hanno froh: Nanu, Besuch! Vorsicht, nicht auf den Feldsalat treten. Er ist schüchtern.`, wieder: `hanno: Der Herbst ist da. Man spürt es bis in die Löffel.` },
  ],
  stellen: [
    { ort: 'waschsalon', at: [4.2, 1.36, -2.4], ding: 'schild', spur: 'schild' },
    { ort: 'waschsalon', at: [4.2, 6.0, -3.5], mass: [2, 2.2], spur: 'ventilator' },
    { ort: 'waschsalon', at: [2.7, 0, -0.9], ding: 'erde', spur: 'erde' },
    { ort: 'waschsalon', at: [-0.9, 0, -1.5], ding: 'waschkarte', spur: 'waschkarte', weg: true },
    { ort: 'garten', at: [1.2, 0.34, -1.4], ding: 'plane', mass: [5, 1.2], text: `daune: Was ist unter der Plane?\nhanno verlegen: Da? Och. Nur Kompost. Ganz langweiliger Kompost. Bitte nicht gucken, der … der riecht.`, wenn: ['!ausgepackt'] },
    { ort: 'garten', at: [4.6, 2.2, -3.5], ding: 'thermometer', spur: 'frost' },
    { ort: 'garten', at: [3.7, 0, -0.2], ding: 'faden', spur: 'faden' },
    { ort: 'garten', at: [7.15, 2.3, -3.5], ding: 'plan', spur: 'kalender' },
    ...[-0.9, 0.1, 1.1, 2.1, 3.1].map((x) => ({ ort: 'garten' as const, at: [x, 0.36, -1.3] as [number, number, number], ding: 'setzling' as const, wenn: ['ausgepackt'], text: `daune froh: Jeder Salat hat ein Söckchen an! Und eins hat Silberfäden!` })),
  ],
  spuren: {
    schild: { name: 'Schild an der Kiste', ding: 'schild', text: 'Ein Holzschild an einer Schnur. Vorne ist ein Geschenk aufgemalt: „Zu verschenken!“', dreh: { ding: 'schild', seite: 8, tipp: 'Was steht wohl auf der Rückseite?', fund: '„Einzelne Socken. Bitte NICHT mitnehmen!“ Das Schild hat zwei Seiten!', gibt: ['w-schild'] } },
    ventilator: { name: 'Ventilator', ding: 'ventilator', text: 'Er hängt genau über der Sockenkiste. Die Zeitschaltuhr ist völlig eingestaubt.', wisch: { ding: 'ventilator', decke: 'staub', tipp: 'Reib den Staub mit dem Finger weg.', fund: 'An der Uhr klebt ein Zettel: „Nur montags, Trockentag!“' } },
    erde: { name: 'Gartenerde', ding: 'erde', text: 'Krümel von dunkler Erde neben der Sockenkiste. Darin stecken kleine Salatsamen. Im Waschsalon wächst sonst nur Schimmel.' },
    waschkarte: { name: 'Waschkarte', ding: 'waschkarte', text: 'Sie lag halb unter der Maschine. „Zehnmal waschen, einmal gratis.“', dreh: { ding: 'waschkarte', seite: 8, tipp: 'Hinten sind Stempel. Dreh sie um.', fund: '„H. L.“, dazu drei frische Stempel. Alle von einem Montag!' } },
    frost: { name: 'Thermometer', ding: 'thermometer', text: 'Der blaue Zeiger zeigt die kälteste Nacht: zwei Grad unter null. Brrr.' },
    faden: { name: 'Bunte Fäden', ding: 'faden', text: 'Rosa und grüne Wolle, hängen geblieben am Rand des Beets. Mit einem Hauch von Weichspüler.' },
    kalender: { name: 'Gartenkalender', ding: 'plan', text: '„Montag: waschen. Dienstag: einpacken. Mittwoch: warm.“ Was wird da eingepackt?', extra: true },
  },
  fragen: [
    { id: 'kiste', wer: 'rocco', frage: 'Was ist das für eine Kiste?', text: `rocco: Meine Waisenkiste! Da warten einzelne Socken, bis ihr Partner wieder auftaucht.\nrocco: Und auf dem Schild steht klipp und klar, dass man sie nicht mitnehmen darf!`, gibt: ['s-schild', 'w-klau'] },
    { id: 'montag', wer: 'rocco', frage: 'Was ist montags anders?', wenn: ['ventilator!'], text: `rocco: Montags ist Trockentag. Da läuft oben der große Ventilator, damit die Leine schneller trocknet. Finja hat ihn eingebaut.`, gibt: ['w-tag'] },
    { id: 'maschine', wer: 'finja', frage: 'Fressen die Maschinen Socken?', text: `finja: Quatsch! Ich habe alle vier auseinandergebaut. Drei Knöpfe, ein Löffel, ein halber Keks. Keine einzige Socke.\nfinja: Aber der Ventilator pustet jetzt wie ein Drache. Montags fliegt hier alles rum, was nicht festgenagelt ist!`, gibt: ['s-maschine', 'w-wind'] },
    { id: 'estella', wer: 'estella', frage: 'Haben Sie die Kiste gesehen?', text: `estella: Letzten Montag, ja. „Zu verschenken“ stand auf dem Schild. Ich habe mich noch gewundert. Rocco verschenkt sonst nicht mal Seifenblasen.`, gibt: ['s-geschenk'] },
    { id: 'pips', wer: 'pips', frage: 'Hast du jemanden gesehen?', text: `pips: Ganz viele! Die mit den nassen Haaren und die mit der Decke und den mit den langen Ohr…\npips verlegen: Hihi. Also ich sage immer: Detektive müssen selber gucken!`, gibt: [] },
    { id: 'salon', wer: 'hanno', frage: 'Warst du im Waschsalon?', text: `hanno: Ich? Nö. Im Waschsalon war ich seit Wochen nicht. Ich, äh, wasche im Regen.\ndaune denkt: Seine Löffel zucken.`, gibt: ['s-salon', 'w-regen'] },
    { id: 'frost', wer: 'hanno', frage: 'Ist es nachts kalt?', wenn: ['frost'], text: `hanno traurig: Eiskalt! Der Frost ist da, drei Wochen zu früh. Meine Salatkinder haben doch nur so dünne Blättchen.\nhanno: Ich habe kein Auge zugetan vor Sorge.`, gibt: ['w-frost', 'w-salat'] },
  ],
  aussagen: {
    's-schild': { wer: 'rocco', text: 'Auf dem Schild steht, dass man die Socken nicht mitnehmen darf.' },
    's-maschine': { wer: 'finja', text: 'Die Maschinen fressen keine Socken.' },
    's-geschenk': { wer: 'estella', text: 'Auf dem Schild stand „Zu verschenken“.' },
    's-salon': { wer: 'hanno', text: 'Im Waschsalon war ich seit Wochen nicht.' },
    's-kompost': { wer: 'hanno', text: 'Unter der Plane ist nur Kompost.' },
  },
  widersprueche: [
    { aussage: 's-salon', spur: 'waschkarte!', nah: { erde: `dachs: Gartenerde! Gut kombiniert. Aber Erde trägt keinen Namen. Gibt es etwas, das zu Hanno gehört?`, kalender: `dachs: „Waschen“ steht da. Aber nicht, wo. Such etwas aus dem Waschsalon selbst.` }, text: `daune: Moment mal! Diese Karte gehört „H. L.“, wie Hanno Löffel. Mit drei frischen Montagsstempeln!\nhanno schreck: Meine Karte! Da ist sie ja!\nhanno verlegen: Na gut. Ich WAR da. Aber nur zum Waschen! Unter der Plane da ist wirklich nur Kompost. Ich schwöre es bei meiner Möhre.`, gibt: ['s-kompost', 'war-da'] },
    { aussage: 's-kompost', spur: 'faden', nah: { kalender: `dachs: „Einpacken“, sehr verdächtig. Hast du auch etwas, das direkt am Beet hing?`, erde: `dachs: Erde und Kompost passen leider gut zusammen.`, frost: `dachs: Der Frost sagt uns, warum. Aber nicht, was unter der Plane ist.` }, text: `daune: Kompost trägt keine Wolle! Hier hängen Fäden. Die riechen nach Roccos Weichspüler!\nhanno traurig: Och Menno. Also gut. Aber leise, sie schlafen.\n- Hanno zieht die Plane vom Beet. Darunter stehen lauter kleine Salatköpfe. Jeder in einer Socke.\ndaune froh: Ooooh!\nhanno verlegen: Der Frost hätte sie geholt! Und die Socken waren doch zu verschenken. Es stand groß auf dem Schild!`, gibt: ['ausgepackt', 'w-kompost', 'w-einzel'] },
    { aussage: 's-schild', spur: 'schild!', nah: { ventilator: `dachs: Der Ventilator hat damit zu tun, das glaube ich auch. Aber was ist mit dem Schild selbst?` }, text: `daune: Auf der einen Seite schon. Aber das Schild hat noch eine zweite!\nrocco schreck: Die Geschenkseite! Die ist noch vom Sommerfest. Die hängt doch nach hinten!\ndachs denkt: Außer, es kommt ein kräftiger Wind.\nrocco schreck: Der Ventilator! Montags! Er hat das Schild umgedreht!`, gibt: ['schild-klar', 'w-gedreht'] },
  ],
  woerter: {
    'w-einzel': { art: 'was', text: 'die einzelnen Socken' }, 'w-salat': { art: 'was', text: 'seine Salatkinder' }, 'w-kompost': { art: 'was', text: 'den Kompost' },
    'w-frost': { art: 'warum', text: 'dem Frost' }, 'w-regen': { art: 'warum', text: 'dem Regen' }, 'w-klau': { art: 'warum', text: 'den Dieben' },
    'w-gedreht': { art: 'beweis', text: 'der Ventilator hatte das Schild umgedreht' }, 'w-wind': { art: 'beweis', text: 'die Maschine hatte Schluckauf' }, 'w-tag': { art: 'beweis', text: 'montags ist alles gratis' }, 'w-schild': { art: 'beweis', text: 'das Schild war verschwunden' },
  },
  bericht: {
    text: '{wer} hat {was} mitgenommen, um {wen} vor {wovor} zu schützen. Er hielt sie für ein Geschenk, denn {beweis}.',
    luecken: { wer: { art: 'wer', loesung: 'hanno' }, was: { art: 'was', loesung: 'w-einzel' }, wen: { art: 'was', loesung: 'w-salat' }, wovor: { art: 'warum', loesung: 'w-frost' }, beweis: { art: 'beweis', loesung: 'w-gedreht' } }, wenn: ['ausgepackt', 'schild-klar', 'w-frost'],
  },
  szene: `
ort waschsalon abend
ding schild 4.2 1.36 -2.4
klang wind
text Montagabend. Der große Ventilator pustet. Das Schild schaukelt, dreht sich … und zeigt plötzlich ein Geschenk.
stell hanno -9 1.2
geh hanno 3.4 0.2
tu hanno froh
text Hanno traut seinen Augen kaum. Zwölf warme Söckchen, und alle zu verschenken!
geh hanno -9 1.2
ort garten nacht
stell hanno 0.2 0.6
ding setzling -0.9 0.36 -1.3
ding setzling 1.1 0.36 -1.3
wart 0.5
ding setzling 3.1 0.36 -1.3
tu hanno froh
text Noch in derselben Nacht bekam jeder kleine Salat sein eigenes Söckchen. Und keiner musste frieren.`,
  ende: `
hanno verlegen: Rocco, es tut mir leid. Ich gebe alle zurück. Nach dem Winter. Gewaschen!
rocco froh: Ach was! So viele glückliche Socken habe ich noch nie gesehen. Behalt sie.
estella denkt: Mein Seidenstrumpf an einem Salat. Nun. Er steht ihm, das muss man ihm lassen.
daune froh: Und das Schild nageln wir fest!
dachs: Merk dir das, Daune: Manchmal ist der Dieb nur jemand, der falsch herum gelesen hat.`,
  andenken: { ding: 'socke', name: 'Die dreizehnte Socke' },
  kranich: { ort: 'waschsalon', at: [6.9, 0, -0.75], wort: 'WÄRE', papier: 'einem Waschzettel' },
};
export default fall;
