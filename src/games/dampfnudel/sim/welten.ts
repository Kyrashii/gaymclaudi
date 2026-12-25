/** Nine stretches of the old branch line. Colours, scenery, names and what Frau Schlummer has to say. */
export type Rgb3 = string;
export interface Welt {
  id: string; name: string; rule: string;
  /** A second rule and the station of the stretch where it first shows. */
  mehr?: { ab: number; text: string };
  /** Ground: two checker tones, a dark and a light speck, tufts; `out` is the country around the board. */
  a: Rgb3; b: Rgb3; dark: Rgb3; light: Rgb3; out: Rgb3; out2: Rgb3; edge: Rgb3; bed: Rgb3;
  kind: 'gras' | 'schnee' | 'sand' | 'wasser' | 'moor' | 'nacht' | 'himmel';
  props: string[]; far: string[];
  song: 'wiese' | 'berge' | 'meer' | 'nacht' | 'wolke';
  air: 'blueten' | 'blaetter' | 'schnee' | 'moewen' | 'staub' | 'gluehen' | 'sterne' | 'falter' | 'federn';
  /** Light on everything, 0..1 per channel; lamps count more when it is low. */
  day: [number, number, number];
  start: string[]; end: string[]; names: string[];
}
export const WELTEN: Welt[] = [
  { id: 'wiese', name: 'Butterwiesen', rule: 'Zieh Gleise vom Schuppen bis zum Bahnhof. Wer am Gleis wartet, steigt ein. Vor der eigenen Haustür steigt er wieder aus.',
    a: '#a9dc74', b: '#9fd46c', dark: '#7dbd58', light: '#d4f09a', out: '#7cc25c', out2: '#6cb352', edge: '#5a9c48', bed: '#d9bd8c', kind: 'gras', props: ['bluete', 'busch', 'heu', 'teich', 'kuh', 'apfel'], far: ['baum', 'bluete', 'busch', 'apfel'], song: 'wiese', air: 'blueten', day: [1.02, 1.01, 0.98],
    start: ['Gähn. Guten Morgen! Wie spät ist es denn?', 'Oh. Ich bin eine Siebenschläferin. Ich habe sieben Jahre verschlafen.', 'Und alle warten noch am Bahnsteig! Schnell, Dampfnudel, wir legen Gleise.'],
    end: ['Die Butterwiesen sind wieder am Netz!', 'Die Kuh hat gefragt, ob wir auch Heu mitnehmen. Ich habe ja gesagt, bevor ich die Kuh gesehen habe.'],
    names: ['Aufwachen, einsteigen', 'Zwei auf einmal', 'Um die Kuh herum', 'Bitte zurücktreten', 'Noch ein Wagen dran', 'Heu im Betriebsablauf', 'Umweg mit Aussicht', 'Reihenfolge, bitte', 'Kaffee im Bordbistro', 'Verspätung wegen Blumen', 'Wer war zuerst da?', 'Fahrkarten, bitte!', 'Die lange Kurve', 'Kuh mit Monatskarte', 'Endlich Anschluss'] },
  { id: 'wald', name: 'Tannenrauschen', rule: 'Über eine Kreuzung darfst du zweimal fahren, immer schnurgerade: einmal längs und einmal quer.',
    a: '#83c17a', b: '#79b872', dark: '#5b9a60', light: '#b9e29a', out: '#4f9465', out2: '#458758', edge: '#356f4c', bed: '#c9a67e', kind: 'gras', props: ['tanne', 'pilz', 'stumpf', 'farn', 'tanne2'], far: ['tanne', 'tanne2', 'farn', 'tanne'], song: 'wiese', air: 'falter', day: [0.95, 0.99, 0.94],
    start: ['Psst. Hier im Wald habe ich früher manchmal ein Nickerchen gemacht.', 'Die Kreuzungen liegen noch. Da passen wir zweimal drüber, aber nur geradeaus.'],
    end: ['Jetzt rauschen nicht nur die Tannen, sondern auch wir.', 'Ein Pilz wollte zusteigen. Er hatte keinen Fahrschein, aber einen guten Charakter.'],
    names: ['Einmal längs, einmal quer', 'Pilze steigen hinten ein', 'Der Knoten', 'Im Dickicht', 'Ast im Fahrplan', 'Eichhörnchen auf Gleis 2', 'Brezelbahnhof', 'Moos am Rad', 'Kreuz und quer', 'Der Specht klopft Takt', 'Zapfenstreich', 'Waldmeister fährt mit', 'Hinter der dritten Tanne', 'Doppelte Schleife', 'Lichtung in Sicht'] },
  { id: 'berge', name: 'Maulwurfsalm', rule: 'Ein Tunnel führt immer zum Hügel mit dem gleichen Zeichen. Du kommst dort in derselben Richtung heraus.',
    a: '#b5dc8a', b: '#abd381', dark: '#86b366', light: '#e2f3b0', out: '#93bd78', out2: '#85af6e', edge: '#6b935f', bed: '#c8b9b4', kind: 'gras', props: ['fels', 'enzian', 'huette', 'fels2', 'kuh'], far: ['fels', 'tanne2', 'fels2', 'enzian'], song: 'berge', air: 'falter', day: [1.02, 1, 1],
    start: ['Die Maulwürfe haben sieben Jahre lang weitergegraben.', 'Rein in den Stern, raus aus dem Stern. Und bitte drinnen nicht aussteigen.'],
    end: ['Höhenluft macht müde. Nein! Ich bleibe wach.', 'Die Maulwürfe bedanken sich. Sie haben jetzt endlich Durchzug.'],
    names: ['Licht am Ende', 'Maulwurf vom Dienst', 'Hier rein, da raus', 'Echo, Echo', 'Gipfelkreuzung', 'Jodeln verboten', 'Unter der Kuh durch', 'Zwei Löcher, ein Käse', 'Bitte Kopf einziehen', 'Steinschlag und Kuchen', 'Die kalte Hütte', 'Hinten raus', 'Doppelter Boden', 'Der Berg ruft zurück', 'Gipfelglück'] },
  { id: 'schnee', name: 'Zuckerschnee', rule: 'Auf Eis kannst du nicht abbiegen. Einmal drauf, immer geradeaus.',
    a: '#eef6ff', b: '#e3eefb', dark: '#c3d6ee', light: '#ffffff', out: '#cfe0f4', out2: '#c0d4ec', edge: '#a3bcdc', bed: '#c2b5bd', kind: 'schnee', props: ['schneetanne', 'schneemann', 'eis', 'iglu'], far: ['schneetanne', 'schneetanne', 'eis'], song: 'berge', air: 'schnee', day: [0.97, 0.98, 1.05],
    start: ['Brrr. Winterschlaf wäre jetzt auch schön. Aber nein, nein, nein.', 'Vorsicht auf dem Eis! Da rutscht Dampfnudel einfach geradeaus.'],
    end: ['Alle sind zu Hause und haben warme Füße.', 'Der Schneemann wollte bis zum Strand mitfahren. Ich habe es ihm ausgeredet.'],
    names: ['Räder kalt, Herz warm', 'Schnurgerade', 'Schlittern nach Plan', 'Der Schneemann winkt', 'Heizung geht nicht', 'Heizung geht doch', 'Pinguin mit Schal', 'Eiszapfen auf Gleis 3', 'Kurve erst später', 'Glatteisbahnhof', 'Puderzucker', 'Kakao ist unterwegs', 'Große Rutschpartie', 'Schneeballverkehr', 'Alles in Weiß'] },
  { id: 'hafen', name: 'Klapperhafen', rule: 'Jeder Hebel, über den du fährst, dreht alle Flöße um: Die oberen tauchen ab, die unteren tauchen auf.',
    a: '#f8e0a4', b: '#f3d898', dark: '#dcb876', light: '#fff2c8', out: '#5fc0dc', out2: '#6fcbe4', edge: '#eecb8c', bed: '#c9a27c', kind: 'wasser', props: ['palme', 'burg', 'faesser', 'leuchtturm', 'boot'], far: ['boot'], song: 'meer', air: 'moewen', day: [1.04, 1.02, 0.98],
    start: ['Riechst du das? Salz, Algen und ein vergessenes Käsebrot.', 'Die Flöße tauchen auf und ab. Drück den Hebel, dann tauschen sie.'],
    end: ['Schiff ahoi und Türen schließen selbsttätig!', 'Eine Möwe hat mein Brötchen. Sie fährt ab jetzt erster Klasse.'],
    names: ['Klapp auf, klapp zu', 'Möwe klaut Fahrplan', 'Ebbe auf Gleis 1', 'Der zweite Hebel', 'Fischbrötchen mit Umstieg', 'Nasse Füße', 'Hin und her', 'Leinen los', 'Flaschenpost, zweite Klasse', 'Krabbe quer', 'Seemannsgarn', 'Anker im Betriebsablauf', 'Auf und ab und auf', 'Der Leuchtturm blinzelt', 'Hafenrundfahrt'] },
  { id: 'wueste', name: 'Durststrecke', rule: 'Jedes Gleis kostet einen Schluck Wasser. Fahr an einem Wasserturm vorbei, dann ist der Kessel wieder voll.',
    a: '#f6c488', b: '#f0ba7c', dark: '#d8965e', light: '#ffe0b0', out: '#e6a468', out2: '#dc985e', edge: '#bb7450', bed: '#b98a78', kind: 'sand', props: ['kaktus', 'tafel', 'knochen', 'kaktus'], far: ['tafel', 'kaktus', 'tafel'], song: 'meer', air: 'staub', day: [1.05, 0.99, 0.94],
    start: ['Puh. Dampfnudel braucht Wasser, sonst ist sie nur eine Nudel.', 'Behalte die Tropfen im Auge und komm rechtzeitig am Wasserturm vorbei.'],
    end: ['Geschafft, und der Kessel ist noch halb voll!', 'Der Kaktus wollte zum Abschied umarmt werden. Ich habe gewinkt.'],
    names: ['Ein Schluck reicht', 'Trinkpause', 'Kaktus ohne Fahrschein', 'Fata Morgana, Gleis 9', 'Letzter Tropfen', 'Sand im Getriebe', 'Der Umweg zum Turm', 'Mittagshitze', 'Durst ist schlimmer', 'Eis wäre schön', 'Zwei Türme', 'Klimaanlage: Fenster', 'Von Turm zu Turm', 'Trockener Humor', 'Oase in Sicht'] },
  { id: 'moor', name: 'Morchelmoor', rule: 'Das Stinktier fährt nur allein. Es steigt nur in einen leeren Zug, und solange es sitzt, steigt niemand dazu.',
    a: '#d8b678', b: '#d0ac70', dark: '#b08a58', light: '#f0d79c', out: '#a88a62', out2: '#9c7e5a', edge: '#7d6350', bed: '#a58a86', kind: 'moor', props: ['herbst', 'morchel', 'kuerbis', 'schilf', 'herbst2'], far: ['herbst', 'herbst2', 'schilf', 'herbst'], song: 'nacht', air: 'blaetter', day: [1.0, 0.92, 0.88],
    start: ['Hm, es duftet. Das ist Mief, das Stinktier. Es ist sehr nett.', 'Mief fährt lieber allein. Die anderen, ehrlich gesagt, auch lieber ohne.'],
    end: ['Alle Fenster auf und durch!', 'Mief hat mir Blumen geschenkt. Sie riechen jetzt auch nach Mief.'],
    names: ['Bitte Abstand halten', 'Einzelabteil', 'Der leere Zug', 'Fenster auf', 'Nase zu und durch', 'Erst Mief, dann wir', 'Erst wir, dann Mief', 'Blätter auf dem Gleis', 'Kürbis fährt schwarz', 'Lüften in Fahrtrichtung', 'Dufte Strecke', 'Morcheln am Bahndamm', 'Wer sitzt neben wem?', 'Nebel ab Gleis 4', 'Letzte Lüftung'] },
  { id: 'nacht', name: 'Sternenlinie', rule: 'Im Schlafwagen ist es eng: Wer zuletzt eingestiegen ist, muss zuerst wieder aussteigen.',
    a: '#6f7fc8', b: '#6776be', dark: '#5563a8', light: '#93a4e8', out: '#3f4788', out2: '#474f94', edge: '#2f3570', bed: '#8d80a8', kind: 'nacht', props: ['sternbaum', 'kristall', 'laterne', 'mond'], far: ['sternbaum', 'kristall', 'sternbaum'], song: 'nacht', air: 'sterne', day: [0.66, 0.66, 0.86],
    start: ['Die Sternenlinie. Die letzte Strecke. Und so gemütlich dunkel ...', 'Schnarch. Wie? Ich bin wach! Im Schlafwagen kommt nur heraus, wer an der Tür sitzt. Also der Letzte.'],
    end: ['Alle sind zu Hause. Sieben Jahre Verspätung, aufgeholt bis auf die Minute.', 'Danke, dass du mich wach gehalten hast. Und jetzt? Jetzt fahren wir einfach weiter. Weil es so schön ist.'],
    names: ['Der Letzte zuerst', 'Gute Nacht, Gleis 1', 'Schnarchabteil', 'Sternschnuppe steigt zu', 'Zweimal umdrehen', 'Kissen im Gang', 'Mondbahnhof', 'Bitte nicht wecken', 'Schlafsack mit Umstieg', 'Traum mit Anschluss', 'Drei im Bett', 'Milchstraßenbahn', 'Fast schon hell', 'Der große Bogen', 'Endstation Zuhause'] },
  { id: 'himmel', name: 'Wolke Sieben', rule: 'Wolken sind weich. Sie tragen Dampfnudel nur, wenn niemand mitfährt. Bring erst alle nach Hause, dann ab auf die Wolke!',
    mehr: { ab: 7, text: 'Der Regenbogen hält nur, wenn jeder Platz im Zug besetzt ist. Erst voll machen, dann drüber!' },
    a: '#fff0f3', b: '#fbe6ee', dark: '#e9c6da', light: '#ffffff', out: '#a4d8f7', out2: '#96cef3', edge: '#ffffff', bed: '#e6cbd2', kind: 'himmel', props: ['watte', 'schaf', 'bett', 'sternblume', 'watte'], far: ['wolke', 'wolke', 'wolke', 'wolke', 'ballon', 'wolke', 'wolke', 'wolke', 'wolke'], song: 'wolke', air: 'federn', day: [1.03, 1.01, 1.04],
    start: ['Schnarch ... Oh! Dampfnudel, warum sind unter uns keine Schienen? Und warum riecht es hier nach Waffeln?', 'Das ist Wolke Sieben! Davon träume ich seit sieben Jahren. Alle sind schon da und haben ihre Betten mitgebracht.', 'Aber Vorsicht, die Wolken sind furchtbar weich. Mit Fahrgästen sinken wir ein.'],
    end: ['So früh war ich noch nie irgendwo. Und so ausgeschlafen!', 'Weißt du was? Wir verraten keinem, ob das ein Traum war. Kissen einpacken, Türen schließen, tuut!'],
    names: ['Weicher Einstieg', 'Schäfchen zählen', 'Erst raus, dann rauf', 'Kopfkissen, Gleis 7', 'Federleicht', 'Schaf mit Fahrschein', 'Halb geträumt', 'Bitte alle Plätze besetzen', 'Regen mit Bogen', 'Himmelbett', 'Luftloch mit Marmelade', 'Leer hin, voll zurück', 'Der siebte Himmel', 'Aufwachen verboten', 'Traumziel'] },
];
export const KINDS = ['Hase', 'Frosch', 'Küken', 'Pinguin', 'Fuchs', 'Fledermaus', 'Stinktier'];
/** One line over the loudspeaker after an arrival. */
export const DURCHSAGEN = [
  'Ausstieg in Fahrtrichtung Abendbrot.', 'Wir danken für sieben Jahre Geduld.', 'Grund für die Verspätung war ein Kissen.', 'Bitte vergessen Sie Ihre Ohren nicht im Zug.', 'Anschluss zum Sofa wird erreicht.',
  'Das Bordbistro hat jetzt wieder Kuchen.', 'Türen schließen selbsttätig und mit viel Gefühl.', 'Nächster Halt: gleich.', 'Heute mit umgekehrter Wagenreihung und guter Laune.', 'Die Weiche war eingeschlafen. Wir auch.',
  'Bitte beachten Sie das Eichhörnchen.', 'Pünktlich! Bis auf sieben Jahre.', 'Dieser Zug endet, weil alle da sind.', 'Herzlichen Glückwunsch, Sie haben Ihren Sitzplatz gefunden.', 'Das WLAN ist leider eine Spinne.',
  'Reisende mit Möhren bitte nach vorn.', 'Wir bitten, das Schnarchen zu entschuldigen.', 'Es hat jemand ein Küken im Ruheabteil gefunden.', 'Gepäck bitte nur auf dem eigenen Schoß.', 'Dampfnudel pfeift auf den Fahrplan. Tuut!',
  'Sänk ju for träwelling.', 'Auf Gleis 1 fährt jetzt ein: große Freude.', 'Der Zug hatte heute mehr Beinfreiheit als Beine.', 'Vorsicht, die Kekse sind heiß.', 'Fine sagt Danke. Das kommt nicht oft vor.',
];
