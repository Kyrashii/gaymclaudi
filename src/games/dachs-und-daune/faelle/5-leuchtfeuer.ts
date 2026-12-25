import type { Fall } from '../sim/typen';

const fall: Fall = {
  id: 'leuchtfeuer', titel: 'Das dunkle Leuchtfeuer', zeile: 'Der Leuchtturm blieb dunkel, und ein Schiff sitzt fest', zeit: 'morgen', orte: ['hafen', 'leuchtturm'], start: 'hafen',
  dachs: { hafen: [-7.6, 1.6], leuchtturm: [-8.0, 2.8] },
  auftakt: `
- Nebelhafen, früh am Morgen. Der Urlaub von Dachs und Daune ist jetzt neun Stunden alt.
daune schreck: Herr Dachs, das Schiff steht ja mitten im Sand!
wendelin: Die Dicke Berta! Sie hat im Nebel den Leuchtturm gesucht. Aber der Turm war stockdunkel!
dachs: Ist jemandem etwas passiert?
wendelin: Nur dem Kapitän sein Frühstück. Trotzdem! Wer macht denn einem Leuchtturm das Licht aus?
dachs froh: Pack die Sandburg wieder ein, Daune.`,
  personen: [
    { wer: 'wendelin', ort: 'hafen', x: -4.9, z: 1.2, gruss: `wendelin: Und ausgerechnet heute soll ich meine Rede halten. „Nebelhafen, Hafen des Lichts!“ Na wunderbar.`, wieder: `wendelin: Meine Kette sitzt fest. Und die Dicke Berta leider auch.` },
    { wer: 'kasimir', ort: 'hafen', x: 5.0, z: 0.8, links: true, gruss: `kasimir: Ein Gastspiel im Hafentheater! Und das Publikum hustet Nebel!`, wieder: `kasimir: Seeluft ist Balsam für die Stimme. Und Gift für die Frisur.` },
    { wer: 'pips', ort: 'hafen', x: 1.0, z: 2.8, links: true, gruss: `pips froh: Daune! Meine Oma wohnt gleich da hinten! Komm, ich zeig dir Muscheln!`, wieder: `pips: Hör mal, ganz weit oben. Kiwitt, kiwitt!` },
    { wer: 'finja', ort: 'leuchtturm', x: 4.0, z: 1.4, links: true, gruss: `finja traurig: Ich sollte eine Woche lang auf den Turm aufpassen. EINE Woche! Und in der ersten Nacht geht alles schief.`, wieder: `finja: Ich repariere sonst alles. Aber was macht man, wenn nichts kaputt ist?` },
    { wer: 'ottilie', ort: 'leuchtturm', x: -4.7, z: 1.0, gruss: `ottilie: Oh. Schuhu. Ich sehe mir nur die Aussicht an. Sehr viel Nebel. Sehr sehenswert.`, wieder: `ottilie: Hören Sie das? Da oben ziehen sie. Tausende.` },
  ],
  stellen: [
    { ort: 'hafen', at: [-3.4, 2.5, -2.9], ding: 'plakat', spur: 'plakat' },
    { ort: 'hafen', at: [-0.4, 0.05, 1.2], ding: 'feder', spur: 'feder' },
    { ort: 'leuchtturm', at: [0, 3.8, -2], mass: [2.4, 3], spur: 'lampe' },
    { ort: 'leuchtturm', at: [-2.7, 1.8, -3.4], mass: [1.2, 1.4], spur: 'schalter' },
    { ort: 'leuchtturm', at: [2.7, 0, -1.4], ding: 'tuch', spur: 'tuch' },
    { ort: 'leuchtturm', at: [7.6, 1.42, -1.4], ding: 'buch', spur: 'buch' },
    { ort: 'leuchtturm', at: [5.7, 1.4, -1.6], mass: [2.4, 2.6], spur: 'sessel' },
  ],
  spuren: {
    plakat: { name: 'Plakat am Hafen', ding: 'plakat', text: '„Der große Vogelzug! Diese Woche ziehen 40 000 Vögel über Nebelhafen in den Süden. Bitte leise winken.“' },
    feder: { name: 'Kleine Feder', ding: 'feder', text: 'Weiß und winzig, noch ganz weich. Sie gehört keinem Vogel aus der Gegend. Und Daune hat nachgezählt: Ihre sind alle da.' },
    lampe: { name: 'Leuchtturmlampe', ding: 'lampe', text: 'Riesengroß und kerngesund. Die Birne ist heil, das Glas ist sauber. Ganz oben am Rahmen hängt ein blauer Faden.' },
    schalter: { name: 'Hauptschalter', ding: 'schild', text: 'Der Hebel steht auf AN. Und darüber liegt dicker Staub. Den hat seit Wochen niemand angefasst.' },
    tuch: { name: 'Blaues Tuch', ding: 'tuch', text: 'Ein großes blaues Tuch lag zusammengefaltet hinter der Lampe. Es riecht nach alten Büchern.', dreh: { ding: 'tuch', seite: 8, tipp: 'Vielleicht hängt hinten ein Schildchen.', fund: 'Ein Etikett: „BIB. Eigentum der Bibliothek. Bitte nach dem Zudecken zurück!“' } },
    buch: { name: 'Aufgeschlagenes Buch', ding: 'buch', text: '„Vögel auf Reisen“. Genau in der Mitte ist eine Seite herausgerissen. Die Schnipsel stecken noch dazwischen.', riss: { zeilen: ['Zugvögel kreisen nachts', 'um jedes helle Licht,', 'bis sie umfallen.', 'GRÜNES Licht', 'stört sie kaum.'], tipp: 'Schieb die Schnipsel zusammen.', fund: 'Viele Zugvögel kreisen um Leuchttürme, bis sie nicht mehr können. Nur grünes Licht stört sie kaum!' } },
    sessel: { name: 'Warmer Sessel', ding: 'saum', text: 'In den Kissen ist noch eine Kuhle in Fuchsform. Daneben liegt ein Wecker, der auf fünf Uhr steht.', extra: true },
  },
  fragen: [
    { id: 'schiff', wer: 'wendelin', frage: 'Was ist mit dem Schiff?', text: `wendelin: Die Dicke Berta kam um Mitternacht. Der Kapitän hat das Leuchtfeuer gesucht und nur schwarze Suppe gesehen.\nwendelin: Heute Nacht läuft sie mit der Flut wieder aus. Aber nur, wenn der Turm leuchtet!`, gibt: ['s-schiff', 'w-berta'] },
    { id: 'gast', wer: 'kasimir', frage: 'Wer war gestern Abend unterwegs?', text: `kasimir: Ich sang im Gasthaus, bis der letzte Gast eingeschlafen war. Also bis neun. Aber Frau Uhu fehlte. Ich merke mir jeden leeren Platz.`, gibt: ['s-gast'] },
    { id: 'flasche', wer: 'kasimir', frage: 'Was trinken Sie da Grünes?', wenn: ['buch!'], text: `kasimir: Waldmeisterbrause. Für den Hals. Fünf Liter, ich bin ein ernster Künstler.\ndaune denkt: So eine große grüne Flasche … Wenn man da ein Licht hineinstellt …\nkasimir froh: Nehmen Sie sie ruhig. Sie ist leer. Ich bin voll.`, gibt: ['w-gruen', 'w-brause'] },
    { id: 'voegel', wer: 'pips', frage: 'Was hast du heute Nacht gehört?', text: `pips: Vögel! Ganz viele kleine! Erst sind sie immer im Kreis geflogen, um den Turm. Die klangen so müde.\npips froh: Und dann wurde es dunkel, und sie sind einfach weitergeflogen. Ich hab ihnen gewinkt!`, gibt: ['s-kreis', 'w-kreis'] },
    { id: 'lampe', wer: 'finja', frage: 'Warum war es dunkel?', text: `finja: Die Lampe ist ausgefallen! Einfach so! Ich saß da und dann … dann war sie eben aus. Und morgens wieder an.\ndaune denkt: Sie wird rot unter dem Fell.`, gibt: ['s-ausfall', 'w-kaputt'] },
    { id: 'gasthaus', wer: 'ottilie', frage: 'Wo waren Sie heute Nacht?', text: `ottilie: Im Gasthaus. Die ganze Nacht. Ich habe Herrn von Samt gelauscht. Es war … lang.`, gibt: ['s-gasthaus', 'w-aussicht'] },
  ],
  aussagen: {
    's-schiff': { wer: 'wendelin', text: 'Um Mitternacht war der Turm dunkel.' },
    's-gast': { wer: 'kasimir', text: 'Frau Uhu war nicht im Gasthaus.' },
    's-kreis': { wer: 'pips', text: 'Die Vögel sind immer um den Turm geflogen, bis es dunkel wurde.' },
    's-ausfall': { wer: 'finja', text: 'Die Lampe ist ausgefallen.' },
    's-gasthaus': { wer: 'ottilie', text: 'Ich war die ganze Nacht im Gasthaus.' },
  },
  widersprueche: [
    { aussage: 's-ausfall', spur: 'lampe', nah: { schalter: `dachs: Der Schalter war die ganze Zeit an, stimmt! Und wie geht es der Lampe selbst?`, sessel: `dachs: Ein warmer Sessel, hm. Das erklärt Finja. Aber was ist mit der Lampe?`, tuch: `dachs: Das Tuch ist wichtig. Aber frag dich zuerst: War die Lampe wirklich kaputt?` }, text: `daune: Aber der Lampe fehlt gar nichts! Sie ist heil und blitzblank!\nfinja verlegen: … Ich weiß.\nfinja traurig: Ich bin eingeschlafen. Um zehn. Der Sessel ist so weich! Als ich aufgewacht bin, war es stockdunkel, und dann war es auf einmal hell. Ich dachte, ich sage lieber, sie war kaputt.\ndachs: Danke, Finja. Das war schwerer als jede Reparatur.`, gibt: ['schlief', 'w-schlief'] },
    { aussage: 's-gasthaus', spur: 'tuch!', nah: { feder: `dachs: Die Feder ist weiß und klein. Frau Uhu ist braun und, nun ja, nicht klein.`, buch: `dachs: Ein kluges Buch. Aber hier oben könnte es jeder gelesen haben.` }, text: `daune: Moment mal! Hinter der Lampe lag ein Tuch aus der Bibliothek. Aus IHRER Bibliothek!\nottilie schreck: Schu… Oh weh.\nottilie traurig: Es waren so viele! Sie flogen im Kreis um das Licht, immer im Kreis, und konnten nicht mehr. Kleine, müde Vögel, tausend Kilometer von zu Hause.\nottilie: Finja schlief. Also habe ich die Lampe zugedeckt. An das Schiff habe ich nicht gedacht. Das tut mir sehr, sehr leid.`, gibt: ['gestanden', 'w-tuch', 'w-voegel'] },
  ],
  woerter: {
    'w-tuch': { art: 'wie', text: 'mit einem Tuch zugedeckt' }, 'w-kaputt': { art: 'wie', text: 'kaputt gemacht' }, 'w-schlief': { art: 'wie', text: 'aus Versehen ausgeschaltet' },
    'w-voegel': { art: 'was', text: 'die müden Zugvögel' }, 'w-berta': { art: 'was', text: 'die Dicke Berta' }, 'w-aussicht': { art: 'was', text: 'die schöne Aussicht' },
    'w-kreis': { art: 'warum', text: 'sie im Nebel um das Licht kreisen' }, feder: { art: 'warum', text: 'sie ihre Federn verlieren' }, 
    'w-gruen': { art: 'beweis', text: 'grünes Glas' }, 'w-brause': { art: 'beweis', text: 'Waldmeisterbrause' }, sessel: { art: 'beweis', text: 'ein lauterer Wecker' },
  },
  bericht: {
    text: '{wer} hat die Lampe {wie}. So wollte sie {wen} retten, weil {warum}. Damit es Schiffen und Vögeln gut geht, hilft {loesung}.',
    luecken: { wer: { art: 'wer', loesung: 'ottilie' }, wie: { art: 'wie', loesung: 'w-tuch' }, wen: { art: 'was', loesung: 'w-voegel' }, warum: { art: 'warum', loesung: 'w-kreis' }, loesung: { art: 'beweis', loesung: 'w-gruen' } }, wenn: ['gestanden', 'w-gruen', 'w-kreis', 'schlief'],
  },
  szene: `
ort leuchtturm nacht
stell finja 5.4 0.6 links
tu finja schlaf
klang schnarch
text Zehn Uhr. Finja schläft. Die Lampe dreht sich und dreht sich.
stell ottilie -9 1.4
geh ottilie -2.6 1.0
klang voegel
tu ottilie schreck
text Draußen kreisen Tausende kleine Vögel um das Licht und finden nicht mehr heraus.
geh ottilie -1.2 -0.4
klang wusch
licht 0.1
text Ein Tuch über die Lampe. Dunkel. Und plötzlich hören die Vögel wieder den Süden.
wart 0.8
ort hafen nacht
klang tut
text Nur für die Dicke Berta wurde es dadurch etwas … sandig.`,
  ende: `
daune froh: Wir brauchen gar kein dunkles Licht! Wir brauchen ein GRÜNES!
finja froh: Kasimirs Flasche! Als Glas vor die Lampe! Daune, reich mir den Dreizehner!
- Eine Stunde später leuchtet über Nebelhafen ein grüner Stern. Die Dicke Berta tutet dreimal. Und hoch oben ziehen vierzigtausend Vögel vorbei, ohne einen einzigen Kreis.
ottilie froh: Schuhu. Das schreibe ich in ein Buch.
daune: Herr Dachs? Fliegen die alle weg?
dachs froh: Im Frühling kommen sie wieder. Komm. Es gibt noch Sandburg.`,
  andenken: { ding: 'turm', name: 'Leuchtturm im Kleinen' },
  kranich: { ort: 'hafen', at: [7.0, 2.35, -1.8], wort: 'EINER', papier: 'einer Muschelkarte' },
};
export default fall;
