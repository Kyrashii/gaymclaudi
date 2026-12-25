/** Everything there is. Sprites import this file, so it must not import the kit. */

export const TOP = 8;
export const CHAINS = ['wolle', 'tee', 'gruen', 'spiel', 'licht', 'buch', 'meer', 'uhr', 'zauber', 'musik'] as const;
export type Chain = (typeof CHAINS)[number];
export const EXTRAS = ['taler', 'ei', 'funke', 'schere', 'kissen'] as const;
export type Extra = (typeof EXTRAS)[number];
export type Kind = Chain | Extra;

export interface ChainDef { name: string; /** Placed furniture needed. */ from: number; items: [name: string, text: string][] }
export const CHAIN: Record<Chain, ChainDef> = {
  wolle: { name: 'Wolle', from: 0, items: [
    ['Fussel', 'Lag unterm Bett. Unter welchem, weiß keiner.'],
    ['Wollfaden', 'Hat kein Anfang, aber zwei Enden.'],
    ['Wollknäuel', 'Rollt immer dahin, wo man gerade nicht sucht.'],
    ['Ringelsocke', 'Die andere ist auf Reisen.'],
    ['Pudelmütze', 'Der Bommel denkt mit.'],
    ['Kuschelpulli', 'Zwei Ärmel und ein Loch für den Schwanz.'],
    ['Flickendecke', 'Aus zwölf Lieblingshosen.'],
    ['Strickschaf', 'Gibt selbst wieder Wolle. Verrückt.'],
  ] },
  tee: { name: 'Teezeit', from: 2, items: [
    ['Teeblatt', 'Ein Blatt macht noch keinen Nachmittag.'],
    ['Teebeutel', 'Badet gern heiß.'],
    ['Löffel', 'Rührend.'],
    ['Teetasse', 'Der Sprung ist von Hand gemacht.'],
    ['Honigtopf', 'Klebt an der Geschichte.'],
    ['Teekanne', 'Tropft nur, wenn man hinschaut.'],
    ['Samowar', 'Brummt wie ein alter Onkel.'],
    ['Teebrunnen', 'Drei Stockwerke Kamille.'],
  ] },
  gruen: { name: 'Grünzeug', from: 6, items: [
    ['Samenkorn', 'Hat Großes vor.'],
    ['Keimling', 'Sagt noch nicht viel.'],
    ['Glücksklee', 'Vier Blätter, einmal nachgezählt.'],
    ['Topfblume', 'Dreht sich zu dir um. Oder zur Sonne.'],
    ['Kaktus', 'Umarmungen nur nach Absprache.'],
    ['Bonsai', 'Ein ganzer Wald für die Fensterbank.'],
    ['Rosenbogen', 'Zwei Büsche, die sich gernhaben.'],
    ['Mondbäumchen', 'Trägt nur nachts, dafür Monde.'],
  ] },
  spiel: { name: 'Spielkram', from: 11, items: [
    ['Murmel', 'Eine kleine Welt zum Verlieren.'],
    ['Würfel', 'Zeigt heute nur Sechsen. Wie immer.'],
    ['Kreisel', 'Ihm ist nie schwindlig.'],
    ['Quietscheente', 'Hat zu allem eine Meinung.'],
    ['Teddybär', 'Ein Ohr ab, das Herz ganz.'],
    ['Schaukelpferd', 'Galoppiert, ohne wegzulaufen.'],
    ['Holzeisenbahn', 'Kommt immer pünktlich im Kreis an.'],
    ['Karussell', 'Drei Runden für einen Fussel.'],
  ] },
  licht: { name: 'Lichterkram', from: 16, items: [
    ['Streichholz', 'Hortensia braucht keins. Aber es ist hübsch.'],
    ['Kerzenstummel', 'Hat schon viele Geburtstage gesehen.'],
    ['Kerze', 'Riecht nach Bienenwachs.'],
    ['Glühwürmchenglas', 'Deckel auf! Sie wohnen freiwillig hier.'],
    ['Laterne', 'Wartet, bis alle zu Hause sind.'],
    ['Zauberlampe', 'Der Geist ist im Urlaub.'],
    ['Kronleuchter', 'Klimpert, wenn jemand niest.'],
    ['Leuchtturm', 'Etwas klein. Für kleine Schiffe.'],
  ] },
  buch: { name: 'Papierkram', from: 22, items: [
    ['Zettel', '»Milch, Eier, Drachenfutter«'],
    ['Papierflieger', 'Kann genau eine Kurve.'],
    ['Brief', 'Mit Siegel. Es riecht nach Zimt.'],
    ['Schatzkarte', 'Das X ist ein Teefleck.'],
    ['Märchenbuch', 'Der Drache gewinnt in dieser Ausgabe.'],
    ['Bücherstapel', 'Wird immer von unten gelesen.'],
    ['Zauberbuch', 'Schnarcht zwischen Seite 90 und 94.'],
    ['Schreibmaschine', 'Schreibt nur Liebesbriefe.'],
  ] },
  meer: { name: 'Strandgut', from: 28, items: [
    ['Kiesel', 'Der schönste vom ganzen Strand. Wie alle.'],
    ['Muschel', 'Rauscht, wenn sie Heimweh hat.'],
    ['Seestern', 'Vom Himmel gefallen, ins Wasser geplumpst.'],
    ['Flaschenpost', '»Bitte Flasche zurückbringen.«'],
    ['Perlmuschel', 'Zeigt sie nur, wenn man nett fragt.'],
    ['Buddelschiff', 'Wie kam der Kapitän da rein?'],
    ['Taucherhelm', 'Drinnen wohnt jetzt ein Krebs.'],
    ['Schneckenschloss', 'Meerblick aus allen Zimmern.'],
  ] },
  uhr: { name: 'Tickzeug', from: 34, items: [
    ['Schraube', 'Eine bleibt immer übrig.'],
    ['Zahnrad', 'Beißt nicht.'],
    ['Schlüssel', 'Passt. Nur wohin?'],
    ['Taschenuhr', 'Geht nach, aber gern.'],
    ['Wecker', 'Hortensia hat ihn einmal gehört. Einmal.'],
    ['Spieluhr', 'Die Tänzerin kennt nur dieses eine Lied.'],
    ['Kuckucksuhr', 'Der Kuckuck macht Mittag um drei.'],
    ['Blechrobo', 'Möchte Gärtner werden.'],
  ] },
  zauber: { name: 'Glitzerkram', from: 41, items: [
    ['Splitter', 'Glitzert, als hätte er was angestellt.'],
    ['Kristall', 'Summt ganz leise in C-Dur.'],
    ['Zauberring', 'Macht einen Finger unsichtbar.'],
    ['Zaubertrank', 'Schmeckt nach Himbeere und Dienstag.'],
    ['Zauberstab', 'Schwung aus dem Handgelenk!'],
    ['Kristallkugel', 'Sagt morgen das Wetter von gestern.'],
    ['Krone', 'Drückt ein bisschen. Königlich.'],
    ['Sternenherz', 'Schlägt einmal pro Sternschnuppe.'],
  ] },
  musik: { name: 'Klimperkram', from: 47, items: [
    ['Glöckchen', 'Verrät jede Katze.'],
    ['Triangel', 'Kling. Mehr sagt sie nicht.'],
    ['Flöte', 'Pfeift auf alles.'],
    ['Trommel', 'Leise geht leider nicht.'],
    ['Laute', 'Heißt Laute, ist aber leise.'],
    ['Akkordeon', 'Atmet tief ein. Alle rennen.'],
    ['Grammofon', 'Spielt die Lieder der Großmutter.'],
    ['Drachenorgel', 'Wird mit Feuer gespielt.'],
  ] },
};

export const EXTRA: Record<Extra, { name: string; top: number; items: [string, string][] }> = {
  taler: { name: 'Taler', top: 5, items: [['Taler', 'Antippen zum Einstecken.'], ['Talerstapel', 'Zusammengelegt ist mehr als doppelt.'], ['Talerbeutel', 'Klimpert zufrieden.'], ['Talertopf', 'Fast ein Regenbogenende.'], ['Talertruhe', 'Hortensia benutzt sie als Hocker.']] },
  ei: { name: 'Drachenei', top: 4, items: [['Kleines Ei', 'Leg zwei zusammen, sie wärmen sich.'], ['Warmes Ei', 'Da pocht was.'], ['Wackelei', 'Hüpft, wenn man wegschaut.'], ['Schlüpfei', 'Antippen! Es knackt schon.']] },
  funke: { name: 'Glutfunke', top: 1, items: [['Glutfunke', 'Auf eine Fundsache legen: Sie wird eine Stufe schöner.']] },
  schere: { name: 'Zauberschere', top: 1, items: [['Zauberschere', 'Schneidet eine Fundsache in zwei kleinere.']] },
  kissen: { name: 'Nickerchen', top: 1, items: [['Nickerchen', 'Antippen: Alle Truhen sind sofort ausgeruht.']] },
};
export const isChain = (k: Kind): k is Chain => (CHAINS as readonly string[]).includes(k);
export const topOf = (k: Kind) => (isChain(k) ? TOP : EXTRA[k].top);
export const nameOf = (k: Kind, l: number) => (isChain(k) ? CHAIN[k] : EXTRA[k]).items[l - 1][0];
export const textOf = (k: Kind, l: number) => (isChain(k) ? CHAIN[k] : EXTRA[k]).items[l - 1][1];
export const TALER = [0, 6, 14, 32, 75, 180];

/* ------------------------------------------------ chests */
export const CHESTS: { id: string; name: string; chains: [Chain, Chain] }[] = [
  { id: 'korb', name: 'Nähkorb', chains: ['wolle', 'spiel'] },
  { id: 'truhe', name: 'Küchentruhe', chains: ['tee', 'licht'] },
  { id: 'kiste', name: 'Gartenkiste', chains: ['gruen', 'meer'] },
  { id: 'koffer', name: 'Gelehrtenkoffer', chains: ['buch', 'uhr'] },
  { id: 'kessel', name: 'Zauberkessel', chains: ['zauber', 'musik'] },
];
/** Chance per item level for each chest level. */
export const DROPS = [[1], [0.75, 0.25], [0.5, 0.38, 0.12], [0.3, 0.4, 0.24, 0.06], [0.15, 0.35, 0.35, 0.15], [0, 0.3, 0.42, 0.28]];
export const CHEST_COST = [60, 220, 650, 1600, 3400];
export const chestRest = (level: number) => 12 + level * 4;
/** Seconds until a chest has one more rested find. */
export const REST_TIME = 25;

/* ------------------------------------------------ rooms */
export interface Piece { id: string; name: string; /** Floor position in the room: x from the middle, z towards the viewer; wall pieces hang at height y. */ at: [x: number, z: number, y?: number]; price: number; lamp?: number }
export interface Room { id: string; name: string; text: string; done: string; pieces: Piece[]; styles: [string, string, string] }
const room = (id: string, name: string, styles: Room['styles'], text: string, done: string, pieces: [string, string, Piece['at'], number?][]): Room => ({ id, name, text, done, styles, pieces: pieces.map(([p, n, at, lamp]) => ({ id: p, name: n, at, price: 0, lamp })) });
export const ROOMS: Room[] = [
  room('kamin', 'Kaminhöhle', ['Beere', 'Moos', 'Nacht'], 'Kalt, leer und sehr hohl. Hortensia hat trotzdem sofort eingezogen: Der Hall lacht so schön zurück.', 'Es knistert, es duftet, es kuschelt. Zum ersten Mal schläft Hortensia nicht auf dem Boden, sondern im Sessel. Halb.', [
    ['kamin', 'Kamin', [0, -3.1], 1.2], ['sessel', 'Ohrensessel', [-2.9, -0.7]], ['teppich', 'Flickenteppich', [0, 0.9]], ['stehlampe', 'Stehlampe', [-4.1, -2.1], 0.9], ['holz', 'Holzkorb', [2.2, -2.4]], ['tischchen', 'Teetischchen', [3, 0.2]], ['bild', 'Oma im Rahmen', [-2.5, -3.9, 2.7]]]),
  room('kueche', 'Teeküche', ['Minze', 'Honig', 'Blaubeere'], 'Hier tropft es. Praktisch, sagt Hortensia, dann muss man kein Wasser holen.', 'Der Kessel pfeift, und alle Besucher pfeifen mit. Ritter Blech sogar zweistimmig.', [
    ['herd', 'Herd', [-2.6, -3], 1], ['regal', 'Tassenregal', [1, -3.9, 2.5]], ['tisch', 'Küchentisch', [0.6, 0.4]], ['hocker', 'Pilzhocker', [-1.6, 1.1]], ['kraeuter', 'Kräuterbündel', [3.6, -3.8, 3]], ['kuehlkiste', 'Eiskiste', [3.6, -2.3]], ['spuele', 'Spüle', [0.9, -3.1]]]),
  room('garten', 'Pilzgarten', ['Flieder', 'Sonne', 'Koralle'], 'Durch ein Loch in der Decke fällt genau ein Sonnenstrahl. Mehr braucht ein Garten nicht.', 'Schwammerl sagt, das sei der schönste Garten unter der Erde. Es ist auch der einzige, aber trotzdem.', [
    ['riesenpilz', 'Riesenpilz', [-3, -2.4], 0.8], ['teich', 'Seerosenteich', [1.8, 0.7]], ['schaukel', 'Schaukel', [1.9, -2.7]], ['beet', 'Blumenbeet', [-2.9, 1.1]], ['zwerg', 'Gartenzwerg', [0, -0.9]], ['lampionpflanze', 'Lampionpflanze', [4.2, -1.7], 0.8], ['bank', 'Baumbank', [-0.3, -3.3]]]),
  room('bibliothek', 'Flüsterbibliothek', ['Efeu', 'Wein', 'Tinte'], 'Wer hier laut spricht, bekommt vom Echo ein »Psst« zurück.', 'Tausend Bücher und kein einziges, in dem der Drache verliert. Hortensia hat nachgesehen.', [
    ['buecherwand', 'Bücherwand', [-2.6, -3.5]], ['leiter', 'Rollleiter', [0.3, -3.3]], ['pult', 'Schreibpult', [2.9, -2.4]], ['globus', 'Globus', [-3.6, 0.1]], ['lesekissen', 'Lesekissen', [0.2, 0.9]], ['eulenlampe', 'Eulenlampe', [3.6, 0.4], 0.9], ['landkarte', 'Landkarte', [3, -3.9, 2.8]]]),
  room('bad', 'Kristallbad', ['Lagune', 'Rose', 'Zitrone'], 'Eine heiße Quelle! Oder Hortensia hat hineingeniest. Jedenfalls ist sie heiß.', 'Schaum bis zur Decke. Axel zieht nur noch zum Schlafen in seinen See zurück.', [
    ['wanne', 'Löwenwanne', [0.6, -0.7]], ['spiegel', 'Muschelspiegel', [-2.6, -3.9, 2.5]], ['handtuch', 'Handtuchleiter', [3.8, -2.8]], ['kristalle', 'Leuchtkristalle', [-4, -2.4], 1], ['ente', 'Riesenente', [-2.7, 0.8]], ['waschtisch', 'Waschtisch', [-1.6, -3.1]], ['vorleger', 'Badevorleger', [2.6, 1.2]]]),
  room('werkstatt', 'Werkstatt', ['Kupfer', 'Wald', 'Stahl'], 'Hier lag schon immer Werkzeug herum. Nur nie dasselbe wie gestern.', 'Bruni hat eine Maschine gebaut, die Sachen baut, die Maschinen reparieren. Sie ist kaputt.', [
    ['werkbank', 'Werkbank', [-2.6, -2.9]], ['werkzeugwand', 'Werkzeugwand', [-2.6, -3.9, 2.8]], ['amboss', 'Amboss', [0.2, -0.3]], ['esse', 'Esse', [1.4, -3.1], 1.2], ['faesser', 'Fässer', [4, -2.2]], ['erfindung', 'Erfindung', [2.9, 0.6]], ['dreibein', 'Dreibein', [-2.7, 0.8]]]),
  room('sternwarte', 'Sternwarte', ['Mitternacht', 'Abendrot', 'Polarlicht'], 'Ganz oben fehlt ein Stück Berg. Dafür sind da Sterne.', 'Hortensia hat einen Stern entdeckt und ihn nach einem Fussel benannt. Er blinkt geehrt.', [
    ['fernrohr', 'Fernrohr', [2.6, -1.9]], ['planeten', 'Planetenuhr', [-3, -2.2]], ['mondlampe', 'Mondlampe', [-0.3, -3.7, 3.2], 1.1], ['sternteppich', 'Sternenteppich', [0, 0.8]], ['wolkenbett', 'Wolkenbett', [-3, 0.6]], ['sternkarte', 'Sternkarte', [2.7, -3.9, 2.9]], ['sterntruhe', 'Wunschtruhe', [3.7, 0.6]]]),
  room('festsaal', 'Festsaal', ['Rubin', 'Smaragd', 'Saphir'], 'Der größte Raum im Berg. Die Drachen von früher haben hier Gold gestapelt. Wie langweilig.', 'Alle sind da. Wirklich alle. Und niemand fragt nach Gold.', [
    ['kissenthron', 'Kissenthron', [0, -2.9]], ['festtafel', 'Festtafel', [-0.1, 1]], ['orgel', 'Orgel', [-3.6, -3]], ['luester', 'Lüster', [0, -1.4, 4.1], 1.3], ['banner', 'Banner', [2.4, -3.9, 2.6]], ['torte', 'Turmtorte', [3.5, -1.2]], ['hort', 'Der Hort', [-3.6, 0.2]]]),
];
export const PIECES = ROOMS.flatMap((r) => r.pieces);
PIECES.forEach((p, i) => { const raw = 10 + 9 * i + 0.8 * i ** 2.12; p.price = raw < 100 ? Math.round(raw / 5) * 5 : Math.round(raw / 10) * 10; });

/* ------------------------------------------------ visitors */
export interface Visitor { id: string; name: string; from: number; likes: Chain[]; hello: string[]; thanks: string[]; /** One beat at each step of HEARTS. */ story: [string, string, string, string] }
export const HEARTS = [3, 12, 28, 55];
export const VISITORS: Visitor[] = [
  { id: 'ritter', name: 'Ritter Blech', from: 0, likes: ['wolle', 'tee'], hello: ['Im Namen des Königs! Hast du Socken?', 'Es zieht in der Rüstung.'], thanks: ['Warm! Ich meine: tapfer!', 'Kein Wort zum König.'], story: [
    'Eigentlich sollte ich dich besiegen. Aber meine Füße sind so kalt. Können wir das verschieben?', 'Ich habe dem König geschrieben, der Kampf dauere noch an. Seit vier Wochen. Hast du noch Tee?', 'Ich kann jetzt links stricken! Mein Schwert ist als Stricknadel übrigens viel besser.', 'Ich habe gekündigt. Ab heute bin ich dein Ritter. Ich beschütze dich vor kalten Füßen.'] },
  { id: 'schwammerl', name: 'Schwammerl', from: 0, likes: ['wolle', 'gruen'], hello: ['Es regnet draußen. Herrlich!', 'Ich wachse nur kurz vorbei.'], thanks: ['Das ist ja zum Schwammigwerden!', 'Danke, danke, danke!'], story: [
    'Ich bin ein Pilz. Nicht giftig! Ein bisschen zickig vielleicht.', 'Bei mir im Wald reden alle durcheinander. Unterirdisch. Hier ist es schön ruhig.', 'Darf ich in der Ecke übernachten? Nur bis Herbst. Oder bis übernächsten.', 'Meine Kinder kommen zu Besuch. Alle dreihundert. Stell schon mal Tee auf.'] },
  { id: 'berta', name: 'Berta Bergziege', from: 0, likes: ['wolle', 'gruen'], hello: ['Määh. Ich meine: Guten Tag.', 'Hast du was, das ich nicht fresse?'], thanks: ['Wird nicht gefressen. Versprochen.', 'Mäährci!'], story: [
    'Ich habe deine Fußmatte gegessen. Tut mir leid. Sie war lecker.', 'Von meinem Gipfel aus sieht man deinen Rauch. Dann weiß ich, dass du wach bist.', 'Ich kann überall hochklettern. Nur runter muss ich immer kurz weinen.', 'Der Gipfel gehört jetzt uns beiden. Ich habe ein Schild gemalt. Und gegessen. Aber es stand drauf.'] },
  { id: 'erna', name: 'Eilpost-Erna', from: 2, likes: ['tee', 'buch'], hello: ['Post! Ich hab sie nur gerade verloren.', 'Eilig, eilig! Oh, ein Sessel.'], thanks: ['Unterschrift hier. Und hier. Danke!', 'Schon weg! Fast.'], story: [
    'Ich bin die schnellste Fledermaus im Tal. Tagsüber fliege ich gegen Bäume, aber schnell.', 'Weißt du, was in den Briefen steht? Ich auch nicht. Ich denke mir immer was Schönes aus.', 'Ich habe noch nie selbst einen Brief bekommen. Ist auch gar nicht schlimm. Gar nicht.', 'Da war ein Brief für mich! Von dir! Ich habe ihn mir sofort selbst zugestellt.'] },
  { id: 'quendel', name: 'Hexe Quendel', from: 5, likes: ['tee', 'gruen'], hello: ['Ich rieche Unordnung. Wunderbar.', 'Mein Besen streikt.'], thanks: ['Dafür verwandle ich dich nicht.', 'Hihi. Ich meine: danke.'], story: [
    'Ich wollte ein Pfefferkuchenhaus. Dann kam der Regen. Frag nicht.', 'Meine Kröte ist ein Prinz. Er will nicht zurück. Er sagt, das Wetter sei besser.', 'Ich kann alles zaubern, nur keine Freunde. Das muss man von Hand machen, sagst du?', 'Ich habe unseren Kessel getauft. Er heißt jetzt Hortensia die Zweite. Er dampft auch so nett.'] },
  { id: 'bruni', name: 'Zwergin Bruni', from: 9, likes: ['tee', 'spiel'], hello: ['Tach. Der Stollen hier ist schief.', 'Ich such meinen Hammer. In meiner Hand? Ach.'], thanks: ['Sitzt, passt, hat Luft.', 'Ordentlich!'], story: [
    'Zwerge wollen Gold, denken alle. Ich will einfach mal ein gerades Regal.', 'Mein Großvater hat diesen Berg gegraben. Er hat sich verlaufen. Deshalb ist er so schön geworden.', 'Ich baue dir was. Ich sag nicht, was. Es hat Räder. Ich hab schon zu viel gesagt.', 'Das Regal ist gerade. Zum ersten Mal. Ich hab ein bisschen geweint, aber nur auf die Wasserwaage.'] },
  { id: 'zug', name: 'Frau von Zug', from: 13, likes: ['licht', 'wolle'], hello: ['Huuu. Verzeihung, Gewohnheit.', 'Ich komme durch die Wand, ja?'], thanks: ['Entzückend. Ich schwebe!', 'Wie aufmerksam. Huuu.'], story: [
    'Ich spuke seit 300 Jahren in diesem Berg. Du bist die Erste, die mir einen Stuhl anbietet.', 'Früher habe ich mit Ketten gerasselt. Heute klimpere ich lieber mit Löffeln. Viel feiner.', 'Man vergisst mich leicht. Ich bin ja auch recht durchsichtig. Du hast dir meinen Namen gemerkt.', 'Weißt du, warum ich nie gegangen bin? Ich habe auf Besuch gewartet. Und nun ist er da.'] },
  { id: 'brocken', name: 'Troll Brocken', from: 18, likes: ['spiel', 'gruen'], hello: ['Brocken lieb. Brocken groß. Tür klein.', 'Hast du Ente?'], thanks: ['Brocken freut! Boden wackelt!', 'Schöööön.'], story: [
    'Alle rennen weg, wenn Brocken Hallo sagt. Du nicht. Warum du nicht?', 'Brocken wohnt unter Brücke. Brücke ist nett, aber redet wenig.', 'Brocken sammelt auch. Blumen. Sie gehen immer kaputt. Hände zu groß.', 'Blume lebt! Drei Wochen schon! Brocken hat ganz, ganz leise gegossen.'] },
  { id: 'rosa', name: 'Räuberin Rosa', from: 23, likes: ['licht', 'buch'], hello: ['Hände hoch! Oder zeig mir was Hübsches.', 'Ich war nie hier.'], thanks: ['Geschenkt? Das ist ja gegen alle Regeln.', 'Das merke ich mir. Im Guten!'], story: [
    'Ich wollte dich ausrauben. Aber du hast mir gleich alles gezeigt. So macht das keinen Spaß.', 'Ich habe dir einen Löffel geklaut. Hier hast du ihn wieder. Und noch zwei dazu.', 'Früher hatte ich eine Bande. Dann hatten alle Kinder. Jetzt haben wir einen Kochkurs.', 'Ich habe etwas gestohlen, das ich nicht zurückgebe: den Platz neben dir am Kamin.'] },
  { id: 'fritz', name: 'Yeti Fritz', from: 29, likes: ['wolle', 'meer'], hello: ['Puh, ist das warm. Wie nett.', 'Ich tropfe ein bisschen.'], thanks: ['Da schmilzt mir das Herz. Und der Rest.', 'Cool.'], story: [
    'Ich bin eigentlich ganz klein. Der Rest ist Föhnfrisur.', 'Forscher suchen mich. Ich winke jedes Mal. Die Fotos sind immer verwackelt.', 'Ich war noch nie am Meer. Man sagt, es sei wie Schnee, nur umgekehrt.', 'Ich war am Meer! Alle dachten, ich sei ein Handtuch. Es war der schönste Tag.'] },
  { id: 'axel', name: 'Axel Axolotl', from: 32, likes: ['meer', 'tee'], hello: ['Blubb. Hast du was Feuchtes?', 'Ich lächle immer. Das ist mein Gesicht.'], thanks: ['Blubberfroh!', 'Das nehme ich mit in den See.'], story: [
    'Ich werde nie erwachsen. Wirklich nicht, das ist bei uns so.', 'Wenn mir was abfällt, wächst es nach. Nur mein Lieblingseimer nicht.', 'Unten im See ist es dunkel. Ich habe angefangen, deine Lampen aufzuhängen. Jetzt kommen Fische zum Lesen.', 'Die Fische haben mich zum Bürgermeister gewählt. Mein erstes Gesetz: Mittwochs ist Hortensia-Tag.'] },
  { id: 'kiesel', name: 'Golem Kiesel', from: 37, likes: ['uhr', 'meer'], hello: ['Guten. Tag. Ich. Bin. Schnell. Heute.', 'Ich stand gerade zufällig hier. Neun Jahre.'], thanks: ['Danke. Sage. Ich. Bald.', 'Steinschön.'], story: [
    'Ich habe dich kommen sehen. Vor drei Jahren. Jetzt sage ich: Willkommen.', 'Ein Vogel hat in meiner Hand gebrütet. Ich habe 41 Tage nicht geniest.', 'Ihr rennt alle so. Setz dich. Wir schauen dem Moos zu. Es macht gerade was.', 'Ich habe gelacht. Hast du es gehört? Es war dieses Grollen letzten Dienstag.'] },
  { id: 'ottilie', name: 'Prinzessin Ottilie', from: 43, likes: ['zauber', 'buch'], hello: ['Entführst du mich bitte? Es ist so öde im Schloss.', 'Kein Knicks, meine Hose spannt.'], thanks: ['Königlich! Nein, besser.', 'Das stelle ich auf den Thron.'], story: [
    'Ich habe mich selbst entführt. Sag bitte allen, dass du es warst. Und dass ich gut esse.', 'Zu Hause darf ich nichts anfassen. Hier fragst du mich, ob ich beim Stapeln helfe.', 'Vater hat hundert Ritter geschickt. Alle hundert sitzen bei dir und stricken.', 'Ich werde Königin. Mein erster Erlass: Jedes Schloss braucht eine Drachenhöhle, und zwar eine unordentliche.'] },
  { id: 'oma', name: 'Oma Hortulana', from: 49, likes: ['musik', 'zauber'], hello: ['Kind, du bist ja ganz dünn um die Flügel.', 'Zeig mal, was du hortest.'], thanks: ['Na also. Ganz die Oma.', 'Das hätte Opa gefallen.'], story: [
    'Ein Drache ohne Gold, haben sie gesagt, das sei keiner. Ich wollte es mir selbst ansehen.', 'Mein Hort war der größte im Land. Gold bis zur Decke. Weißt du, wie kalt Gold ist, nachts?', 'Als ich klein war, hatte ich ein Wollschaf. Ich habe es gegen einen Kelch getauscht. Dumm von mir.', 'Du hortest gar keine Sachen, Kind. Du hortest Besuch. Das ist der klügste Hort, den ich je gesehen habe.'] },
];

/* ------------------------------------------------ little dragons */
export type Perk = 'rest' | 'taler' | 'kette' | 'ei' | 'sammeln' | 'wunsch';
export const PERK: Record<Perk, string> = {
  rest: 'Truhen ruhen sich 10 % schneller aus', taler: 'Wünsche bringen 4 % mehr Taler', kette: 'Kettenglut bringt 20 % mehr Taler', ei: 'Eier tauchen öfter auf', sammeln: 'Sammelt doppelt so fleißig', wunsch: 'Besucher bringen öfter etwas mit',
};
export const DRAGONS: { id: string; name: string; text: string; perk: Perk }[] = [
  { id: 'krumel', name: 'Knister', text: 'Hat Schluckauf. Mit Funken.', perk: 'rest' },
  { id: 'minze', name: 'Minze', text: 'Spuckt kein Feuer, nur frischen Atem.', perk: 'sammeln' },
  { id: 'pflaume', name: 'Pflaume', text: 'Schläft immer dort, wo du gerade hinwillst.', perk: 'taler' },
  { id: 'butter', name: 'Butterblümchen', text: 'Wurde einmal für Kuchen gehalten. War geschmeichelt.', perk: 'ei' },
  { id: 'russ', name: 'Rußnase', text: 'Hat den Kamin von innen geputzt. Freiwillig.', perk: 'kette' },
  { id: 'wolke', name: 'Wölkchen', text: 'Kann schon fliegen. Nur landen noch nicht.', perk: 'wunsch' },
  { id: 'pfutze', name: 'Pfützi', text: 'Badet in Teetassen.', perk: 'sammeln' },
  { id: 'moos', name: 'Moosbart', text: 'Kam schon mit Bart aus dem Ei.', perk: 'rest' },
  { id: 'himbeer', name: 'Himbeer', text: 'Kichert im Schlaf.', perk: 'taler' },
  { id: 'nacht', name: 'Mitternacht', text: 'Zählt Sterne und vergisst immer bei sieben.', perk: 'kette' },
  { id: 'kupfer', name: 'Kupferstich', text: 'Sammelt Schrauben, die übrig bleiben.', perk: 'sammeln' },
  { id: 'glanz', name: 'Perlchen', text: 'Schimmert, wenn man sie lobt.', perk: 'wunsch' },
];
/** Hats and the medals they need. The helmet comes from the mine instead. */
export const HATS = [['', 'Ohne alles', 0], ['schleife', 'Schleife', 3], ['muetze', 'Bommelmütze', 7], ['blumen', 'Blumenkranz', 12], ['zylinder', 'Zylinder', 18], ['krone', 'Krone', 25], ['lampe', 'Grubenhelm', 0]] as const;
export type HatId = (typeof HATS)[number][0];

/* ------------------------------------------------ Grandmother's mine */
/** Pieces that have to stand before the mine is found. */
export const MINE_FROM = 7;
export interface Treasure { name: string; /** Cells it covers. */ size: [w: number, h: number]; /** A line from Grandmother's diary. */ text: string }
/** The further down, the younger Grandmother was when she lost it. */
export const KEEPSAKES = ['brille', 'giesskanne', 'schirm', 'muehle', 'flasche', 'waage', 'schatz', 'zepter', 'topf', 'helm', 'koffer', 'flieger', 'kompass', 'medaillon', 'schuhe', 'tafel', 'steckenpferd', 'schale', 'kelch', 'wolli'] as const;
export const TREASURES: Record<string, Treasure> = {
  brille: { name: 'Lesebrille', size: [2, 1], text: 'Gut weggeräumt, damit ich sie nicht verlege. Seitdem suche ich sie.' },
  giesskanne: { name: 'Gießkanne', size: [2, 2], text: 'Ich habe Blumen gepflanzt. Unter der Erde. Man muss es ja mal versucht haben.' },
  schirm: { name: 'Regenschirm', size: [1, 2], text: 'Es tropft von der Decke. Opa sagt, das sei gemütlich. Opa steht ja auch nicht drunter.' },
  muehle: { name: 'Kaffeemühle', size: [2, 2], text: 'Vier Uhr früh, Kaffee gemahlen. Der ganze Berg war wach. Gern geschehen.' },
  flasche: { name: 'Wärmflasche', size: [2, 2], text: 'Für die Füße. Gold wärmt ja nicht.' },
  waage: { name: 'Goldwaage', size: [2, 2], text: 'Jeden Abend alles gewogen. Es war immer genug. Gelacht habe ich dabei nie.' },
  schatz: { name: 'Schatztruhe', size: [2, 2], text: 'Drei Schlösser! Sicherer geht es nicht. Die Schlüssel habe ich hineingelegt.' },
  zepter: { name: 'Zepter', size: [1, 2], text: 'Sehr wertvoll. Ich kratze mich damit am Rücken.' },
  topf: { name: 'Goldenes Töpfchen', size: [2, 2], text: 'Wer hatte diese Idee? Kalt. Sehr, sehr kalt.' },
  helm: { name: 'Ritterhelm', size: [2, 2], text: 'Heute war ein Ritter da. Ich wollte nur Hallo sagen. Er hat den Helm vergessen.' },
  koffer: { name: 'Reisekoffer', size: [2, 2], text: 'Einmal um die Welt! Nach zwei Tagen war ich wieder da. Mir hat mein Kissen gefehlt.' },
  flieger: { name: 'Fliegerbrille', size: [2, 1], text: 'Mein erster Flug: siebzehn Meter. Sechzehn davon nach unten.' },
  kompass: { name: 'Kompass', size: [2, 2], text: 'Er zeigt immer nach Hause. Ich glaube, er ist kaputt. Ich glaube, er ist wunderbar.' },
  medaillon: { name: 'Medaillon', size: [2, 2], text: 'Drinnen ist er. Er schaut, als hätte er gerade Kuchen gesehen. Es war aber ich.' },
  schuhe: { name: 'Tanzschuhe', size: [2, 1], text: 'Bis Mitternacht getanzt. Dann ist der Boden eingebrochen. Bester Abend.' },
  tafel: { name: 'Schiefertafel', size: [2, 2], text: 'Feuerspucken: sehr gut. Stillsitzen: Wir sprechen mit den Eltern.' },
  steckenpferd: { name: 'Steckenpferd', size: [1, 2], text: 'Es heißt Donner und hat Angst vor Gewitter. Ich halte ihm dann die Ohren zu.' },
  schale: { name: 'Eierschale', size: [2, 2], text: 'Da bin ich raus. Ich habe versucht, wieder reinzukommen. Mama hat gelacht.' },
  kelch: { name: 'Goldkelch', size: [1, 2], text: 'So schön hat er geglänzt! Ich habe Wolli dafür hergegeben. Der Kelch war leer. Er ist leer geblieben.' },
  wolli: { name: 'Wolli', size: [2, 2], text: 'Der Händler hat ihn gar nicht mitgenommen. Er lag all die Jahre genau unter dem Kelch.' },
  klumpen: { name: 'Goldklumpen', size: [1, 1], text: 'Schwer, gelb und kein bisschen kuschelig.' },
  knochen: { name: 'Urzeitknochen', size: [2, 1], text: 'Jemand hat ihn vor sehr langer Zeit vergraben. Bestimmt für später.' },
  geode: { name: 'Glitzergeode', size: [2, 2], text: 'Außen Kartoffel, innen Sternenhimmel.' },
  ammonit: { name: 'Steinschnecke', size: [2, 2], text: 'Seit hundert Millionen Jahren unterwegs. Gleich ist sie da.' },
};
/** The main treasure of a dig: first the keepsakes, then whatever the mountain holds. */
export const treasure = (depth: number) => KEEPSAKES[depth - 1] ?? (['geode', 'ammonit', 'knochen'] as const)[depth % 3];
export const ZONES = [
  { from: 1, name: 'Wurzelgang' }, { from: 6, name: 'Goldkammer' }, { from: 11, name: 'Kristallkluft' }, { from: 16, name: 'Kinderstube' }, { from: 21, name: 'Tiefer Berg' },
] as const;
export const zoneAt = (depth: number) => ZONES.reduce((z, q, i) => (q.from <= depth ? i : z), 0);
