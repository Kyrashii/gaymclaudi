/** WORD | wish that never names the thing | entry in Silbe's dictionary */
const RAW = `
HUND|Ich hätte gern jemanden, der mit dem Po wackelt, wenn ich heimkomme|Bellt den Postboten an und meint es als Liebeserklärung.
MUND|Damit könnte ich pfeifen, pusten und Küsschen geben|Steht selten still, außer es gibt Pudding.
MOND|Nachts ist es so dunkel. Kann da oben jemand Licht machen|Große Lampe für Leute, die nicht schlafen können.
HAND|Ich brauch was mit fünf Fingern, zum Winken|Hat fünf Mitarbeiter. Der dicke steht immer abseits.
WAND|Ich will ein Bild aufhängen, aber woran|Steht den ganzen Tag im Zimmer und sagt nichts.
SAND|Ich möchte eine Burg bauen, die die Flut wieder mitnimmt|Findet man nach dem Urlaub noch wochenlang im Schuh.
BAND|Womit binde ich mein Geschenk zu|Hält Geschenke zusammen und Haare meistens nicht.
KIND|Wer lacht, matscht und fragt hundertmal warum|Kleiner Mensch mit großem Appetit auf Nudeln.
RIND|Muh sagt es, und Hörner hat es auch|Vier Mägen und trotzdem immer noch hungrig.
WIND|Mein Drachen steigt nicht. Mir fehlt etwas, das pustet|Unsichtbar, aber macht jede Frisur kaputt.
RING|Ich will jemanden fragen, ob wir heiraten. Was steck ich an den Finger|Ein Loch mit Gold drumherum. Trotzdem teuer.
KINO|Es soll dunkel sein und nach Popcorn riechen|Hier darf man zwei Stunden still sitzen und keiner schimpft.
DINO|Ich wünsch mir was Riesiges, das seit Millionen Jahren weg ist|Ausgestorben, aber in Kinderzimmern sehr verbreitet.
HAUS|Es regnet mir auf den Kopf. Ich brauch vier Wände mit Tür|Darin wohnt man. Die Schnecke hat ihres immer dabei.
MAUS|Klein, grau und schuld an den Löchern im Käse|Wohnt hinter der Wand und zahlt keine Miete.
LAUS|Mich juckt es am Kopf. Wer war das|Sehr klein, sehr anhänglich, selten eingeladen.
LAUB|Ich will im Herbst in einen raschelnden Haufen springen|Der Baum zieht sich aus, und du musst aufräumen.
LAUBE|Ein Häuschen im Garten, für Limo im Schatten|Kleines Haus, das sich im Garten versteckt.
HASE|Wer hat so lange Ohren und mümmelt Möhren|Besteht zur Hälfte aus Ohren, zur Hälfte aus Hoppeln.
NASE|Ich rieche nichts. Was fehlt mir mitten im Gesicht|Läuft, obwohl sie keine Beine hat.
VASE|Meine Blumen haben Durst und nichts zum Drinstehen|Steht nie so sicher, wie man denkt.
HOSE|Mir ist kalt an beiden Beinen|Oben ein Loch, unten zwei. Und das nennt sich ganz.
ROSE|Ich bin verliebt. Ich brauch was Rotes mit Dornen|Riecht gut und piekst. Wie manche Tanten mit Parfüm.
DOSE|Meine Erbsen brauchen ein Zuhause aus Blech|Bleibt jahrelang zu und dann fehlt der Öffner.
ROST|Woran erkennt man, dass ein Fahrrad im Regen stand|Das Metall kriegt Sommersprossen.
TISCH|Alle sind zum Essen da, aber wo stellen wir es drauf|Vier Beine, geht aber nirgendwo hin.
FISCH|Er schwimmt und sagt nie ein Wort|Mein Cousin. Redet noch weniger als ich.
KANNE|Woraus gieße ich allen Tee ein|Hat einen Schnabel, aber singt nicht.
TANNE|Bald ist Weihnachten, und die Kugeln hängen nirgends|Behält als Einzige ihr Kleid an, wenn es kalt wird.
WANNE|Ich bin voller Matsch und will mit Schaum hinein|Kleines Meer mit Stöpsel.
TONNE|Wohin mit dem ganzen Müll|Isst alles und wird einmal in der Woche abgeholt.
SONNE|Mir ist kalt, und es ist so grau. Wer scheint für uns|Kann den Mond nicht leiden. Die zwei sehen sich nie.
NONNE|Wer wohnt im Kloster und singt am frühen Morgen|Trägt jeden Tag dasselbe und sieht immer gut aus.
KANONE|Piraten brauchen etwas, das rumms macht|Schießt hier nur Konfetti. Versprochen.
HUHN|Wer legt mir ein Frühstücksei|Erfinderin des Frühstücks.
HAHN|Mein Wecker ist kaputt. Wer schreit mich morgens wach|Wecker mit Federn und ohne Aus-Knopf.
ZAHN|Einer davon wackelt, und dann kommt die Fee|Weißer Kerl, der in der Reihe steht und Karamell fürchtet.
KAHN|Ich möchte gemütlich über den See paddeln|Ein Boot, das es nicht eilig hat.
BAHN|Ich will zu Oma, auf Schienen|Fährt immer pünktlich ab, wenn man rennt.
ZAUN|Die Schafe laufen weg. Was stell ich um die Wiese|Sagt dem Garten, wo er aufhört.
HAI|Eine Flosse im Wasser, und alle rennen raus|Hat viele Zähne und keinen Zahnarzt, der sich traut.
FAHNE|Was flattert oben an der Burg|Tanzt nur, wenn der Wind Musik macht.
SAHNE|Auf meinem Kakao fehlt eine weiße Wolke|Milch, die sich aufgeblasen hat.
HAFEN|Wo dürfen die Schiffe schlafen|Bettchen für Boote.
HAFER|Mein Pferd hat Hunger|Müsli für Pferde. Pferde sagen dazu: Essen.
HARFE|Ein Engel braucht etwas mit vielen Saiten|Ein Gitter, das man streicheln muss.
HARKE|Der Garten liegt voller Blätter. Womit kämme ich ihn|Kamm für Riesen und Rasen.
HACKE|Die Erde ist steinhart, ich will Kartoffeln pflanzen|Klopft bei der Erde an, bis sie aufmacht.
HECKE|Ich möchte grün eingezäunt sein, und Igel dürfen durch|Lebender Zaun. Muss zum Friseur.
DECKE|Mir ist kalt auf dem Sofa|Hält warm. Nur die Füße gucken immer raus.
JACKE|Draußen ist es frisch. Was zieh ich über|Hat Taschen für Kastanien, Steine und einen alten Bonbon.
KATZE|Wer schnurrt und schmeißt das Glas vom Tisch|Wohnt nicht bei dir. Du wohnst bei ihr.
TATZE|Der Bär will High five machen|Weich, rund und mit fünf Überraschungen vorne dran.
BACH|Ich will Papierschiffchen fahren lassen, wo es plätschert|Kleiner Fluss, der noch übt.
DACH|Unser Haus ist oben offen|Der Hut vom Haus.
BUCH|Ich möchte lesen, bis mir die Augen zufallen|Da wohne ich! Bitte nicht zuklappen.
TUCH|Ich hab geniest und brauch was zum Putzen|Quadrat für alle Fälle.
DACHS|Wer hat Streifen im Gesicht und gräbt die ganze Nacht|Trägt seinen Schlafanzug im Gesicht.
LACHS|Wer springt die Wasserfälle hoch|Der einzige Fisch, der Treppen steigt.
LUCHS|Eine große Katze mit Pinseln auf den Ohren|Hört alles, weil er Antennen hat.
FUCHS|Er ist schlau und sehr orange|Weiß genau, wo die Gans wohnt.
WACHS|Woraus macht man Kerzen|Hart, bis es ihm zu heiß wird.
BUSCH|Ich spiele Verstecken und brauch etwas mit vielen Blättern|Ein Baum, der sich nicht entscheiden kann, wo oben ist.
BAUCH|Wo landet die Pizza am Ende|Knurrt, obwohl er kein Hund ist.
LAUCH|Er ist lang, grün-weiß und gehört in die Suppe|Zwiebel, die gern groß geworden wäre. Und es wurde.
RAUCH|Was kommt oben aus dem Schornstein|Das Feuer schickt eine Nachricht. Leider unleserlich.
KOPF|Ich hab einen Hut, aber nichts, um ihn draufzusetzen|Damit denkt man. Manche tragen ihn nur spazieren.
TOPF|Worin koche ich die Suppe|Hat zwei Ohren und hört trotzdem nichts.
ZOPF|Meine Haare hängen mir überall. Flicht mir was|Drei Strähnen, die Fangen spielen.
KNOPF|An meiner Jacke ist einer ab|Rund, hat vier Löcher und trotzdem ganz.
TROPF|Woraus besteht der Regen, wenn man ganz genau hinsieht|Das kleinste Stück Regen. Fällt gern in den Kragen.
SCHAF|Ich kann nicht einschlafen und brauch jemanden zum Zählen|Wolke mit Beinen.
SCHAL|Mein Hals friert|Wird jedes Jahr zu Weihnachten länger.
KOCH|Wer trägt eine hohe weiße Mütze und schmeckt alles ab|Darf mit dem Löffel naschen und es Arbeit nennen.
LOCH|Der Maulwurf sucht seinen Eingang|Besteht aus nichts, und trotzdem fällt man rein.
BAUM|Der Specht braucht etwas zum Klopfen, mit Blättern oben|Steht im Wald und wartet auf Eichhörnchen.
TAUBE|Wer bringt meinen Brief durch die Luft und gurrt dabei|Nickt immer. Sie ist mit allem einverstanden.
TRAUBE|Ganz viele kleine Kugeln am Stiel, süß und lila|Treffen sich zwanzig Kugeln an einem Stiel.
HAUBE|Womit trocknet Oma ihre Locken beim Friseur|Ein Hut, der es mit dem Beschützen ernst meint.
ENGEL|Oben auf dem Baum fehlt jemand mit Flügeln|Hat Flügel, ist aber kein Huhn. Bitte nicht verwechseln.
ANGEL|Ich will am See sitzen und stundenlang auf eine Schnur gucken|Stock mit Geduld dran.
NAGEL|Der Hammer hat nichts zu tun|Bekommt dauernd eins auf den Kopf und hält trotzdem alles zusammen.
NADEL|Der Knopf muss wieder dran. Womit nähe ich|Hat ein Auge und sieht trotzdem nichts im Heuhaufen.
NUDEL|Ich will etwas Langes einschlürfen, dass es spritzt|Schmeckt immer. Das ist wissenschaftlich bewiesen.
PUDEL|Ein Hund mit Dauerwelle|Der einzige Hund mit Friseurtermin.
ENKEL|Oma und Opa warten schon mit dem Kuchen auf ihn|Bekommt bei Oma alles, was zu Hause verboten ist.
NELKE|Eine Blume mit Rüschenrand, für ins Knopfloch|Sieht aus, als hätte sie ein Ballkleid an.
ZIEGE|Wer steht auf dem Felsen und frisst meine Zeitung|Klettert überall hoch und meckert dann über die Aussicht.
WIEGE|Das Baby soll schlafen, schaukel, schaukel|Bett, das selbst nicht stillhalten kann.
WIESE|Ich will mich ins Grüne legen und Wolken gucken|Teppich für Kühe. Mit Blumenmuster.
RIESE|Wer kommt ohne Leiter ans oberste Regal|Muss sich zum Wolkenstreicheln bücken.
ZIEGEL|Auf dem Dach fehlt ein rotes Stück|Ein Stein mit festem Arbeitsplatz.
SIEGEL|Der König verschließt seinen Brief mit rotem Wachs|Der erste Aufkleber der Welt.
SPIEGEL|Sitzt meine Frisur? Ich seh mich nicht|Macht alles nach. Alles!
SEGEL|Mein Boot hat keinen Motor. Was fängt den Wind|Bettlaken mit Fernweh.
KEGEL|Neun stehen da und warten, dass sie umfallen|Fällt um und alle jubeln. Schönes Leben.
KUGEL|Rund von allen Seiten, soll es sein|Hat keinen Anfang, kein Ende und keine Lust auf Ecken.
EI|Was war zuerst da? Ich nehm das andere|Verpackung und Frühstück in einem.
EIS|Es ist so heiß! Ich will was zum Schlecken|Muss man schneller essen, als es weglaufen kann.
REIS|Ein kleiner weißer Berg zum Essen mit Stäbchen|Sehr viele, sehr kleine Freunde.
KREIS|Wir tanzen Ringelreihen. Wie stellen wir uns auf|Ein Strich, der seinen Anfang wiedergefunden hat.
PREIS|Ich hab gewonnen! Und was krieg ich jetzt|Glänzt und muss abgestaubt werden.
GREIS|Wer hat einen langen weißen Bart und viele Geschichten|War schon da, als die Witze noch neu waren.
KREBS|Er läuft seitwärts und zwickt|Kommt ans Ziel, nur eben von der Seite.
BEIL|Das Holz für den Kamin ist noch viel zu groß|Kleine Axt mit scharfer Meinung.
BEIN|Ich steh nur auf einem. Mir fehlt noch eins|Hat unten einen Fuß dran, damit es nicht aufhört.
SEIL|Ich will hüpfen oder auf einen Berg klettern|Hält zusammen. Besonders beim Tauziehen.
WEIN|Aus Trauben, aber nur für Erwachsene|Traubensaft, der alt geworden ist.
BLEI|Grau, weich und furchtbar schwer|Im Bleistift ist gar keins drin. Frechheit.
BREI|Das Baby hat noch keine Zähne. Was gibt es zu essen|Essen, das sich ergeben hat.
STIER|Wer schnaubt, wenn einer mit dem roten Tuch wedelt|Sieht rot. Obwohl er das gar nicht kann.
TIGER|Eine Katze, aber in sehr, sehr groß und gestreift|Trägt Streifen und macht sich keine Gedanken, ob es dick macht.
STERN|Ich will mir was wünschen und nach oben gucken|Der Punkt am Ende vom Tag.
STEIN|Ich will was übers Wasser hüpfen lassen|Liegt da. Schon seit einer Million Jahren.
TEIG|Bevor der Kuchen ein Kuchen ist, will ich naschen|Schmeckt besser als der Kuchen. Psst.
GEIST|Wer macht Huuu und geht durch Türen|Bettlaken mit Meinung.
GABEL|Womit piekse ich die Nudeln auf|Vier Zähne und immer Hunger.
KABEL|Der Strom kommt nicht zur Lampe|Verknotet sich, sobald man wegguckt.
KAMEL|Es geht tagelang ohne Wasser, mit Hügeln drauf|Hat die Berge immer dabei.
NEBEL|Alles soll weiß und geheimnisvoll sein|Eine Wolke, die nicht hochgekommen ist.
HEBEL|Zieh mal, dann passiert was|Wer daran zieht, ist schuld.
HOBEL|Das Brett ist noch ganz rau|Rasierer für Bretter.
MÖWE|Wer hat mir am Strand die Pommes geklaut|Pommesdiebin mit Meerblick.
LÖWE|Ein König mit Mähne|König der Tiere. Schläft zwanzig Stunden am Tag.
LAMPE|Ich will noch lesen, aber es ist dunkel|Kleine Sonne mit Schalter.
PALME|Mir fehlt was für die Insel, mit Kokosnüssen|Baum mit Urlaubsfrisur.
AMPEL|Keiner weiß, wer fahren darf|Zwinkert den ganzen Tag allen Autos zu.
AMSEL|Schwarz, gelber Schnabel, singt vom Dach|Gibt jeden Abend ein Konzert. Eintritt: ein Wurm.
RAMPE|Mit dem Rollbrett über eine Treppe? Lieber schräg rauf|Eine Treppe ohne Stufen.
RAUPE|Sie frisst sich durch den Apfel und wird mal ein Falter|Schmetterling vor dem Umziehen.
KAMM|Meine Haare sehen aus wie explodiert|Hat Zähne und beißt nur Knoten.
LAMM|Ein Schaf in ganz klein|Wölkchen mit Beinchen.
DAMM|Der Biber will das Wasser aufhalten|Sagt zum Fluss: Bis hierher.
LAMA|Es guckt beleidigt und spuckt|Spuckt. Aber mit Stil.
ZELT|Ich möchte draußen schlafen, aber mit Dach aus Stoff|Haus, das in einen Rucksack passt. Nur beim Aufbauen nie wieder.
WELT|Ich will alles sehen! Alle Länder und Meere|Alles. Außer dem, was in meinem Bauch ist.
GELD|Ich möchte was kaufen, aber mein Schwein ist leer|Papier, für das alle früh aufstehen.
HELD|Wer rettet uns, mit Umhang|Hat Angst und macht es trotzdem.
FELD|Der Bauer sucht den Platz für sein Getreide|Hier wächst das Brot von morgen.
HELM|Ich fahr Fahrrad! Was kommt auf den Kopf|Hut für Leute mit Plänen.
HEMD|Kragen, Knöpfe, weiß. Ich muss zur Hochzeit|Hat Knöpfe, und einer bleibt immer übrig.
HERD|Worauf koche ich|Vier heiße Kreise und ein vergessener Topf Milch.
HERZ|Ich hab dich lieb. Was male ich auf die Karte|Klopft, damit man weiß, dass jemand zu Hause ist.
GOLD|Es glänzt, und der Pirat hat eine Truhe voll davon|Gelb, schwer und macht Zwerge verrückt.
GOLF|Kleiner Ball, langer Schläger, winziges Loch|Spazierengehen mit Umwegen.
WOLF|Wer heult den Mond an|Pustet Häuser um. Hat aber auch gute Seiten.
BRILLE|Ich seh alles verschwommen|Zwei Fenster, die auf der Nase sitzen.
GRILLE|Was zirpt da die ganze Sommernacht|Spielt Geige auf den eigenen Beinen.
GRILL|Es ist Sommer, die Würstchen sind da|Wird von genau einem Erwachsenen bewacht.
ROCK|Ich will mich drehen, und es soll schwingen|Hose, die sich nicht entschieden hat.
BOCK|Er hat Hörner, einen Bart und keine Lust auf andere|Meckert. Ist aber sein Beruf.
SOCKE|Eine hab ich. Wo ist die zweite|Kommt zu zweit zur Welt und geht allein aus der Waschmaschine.
LOCKE|Ich hätte gern eine Haarsträhne wie ein Korkenzieher|Ein Haar, das den Umweg nimmt.
GLOCKE|Was macht im Turm Bim und Bam|Hat eine Zunge und benutzt sie nur zum Bimmeln.
FLOCKE|Schau, die erste vom Himmel! Sechs Ecken hat sie|Keine sieht aus wie die andere. Geprüft hat das keiner.
SACK|Der Nikolaus weiß nicht, wohin mit den Geschenken|Tasche ohne Ehrgeiz.
FRACK|Ich dirigiere heute und muss schick sein, mit Schwänzen hinten|Jacke, die sich für einen Pinguin hält.
WRACK|Am Meeresgrund liegt ein kaputtes Schiff|War mal ein Schiff. Ist jetzt eine Fischwohnung.
BRÜCKE|Wie komme ich trocken über den Fluss|Macht einen Buckel, damit andere rüberkönnen.
KRÜCKE|Mein Bein ist eingegipst|Leihbein.
BIENE|Wer macht den Honig|Fliegt den ganzen Tag und bringt immer was mit.
BIRNE|Ein Obst, das unten dicker ist als oben|Apfel mit Taille.
TASSE|Woraus trinke ich meinen Kakao|Hat ein Ohr. Kein Wunder, dass sie so gern beim Kaffeeklatsch ist.
KASSE|Wo bezahle ich, bitte|Macht Pling und du bist ärmer.
GASSE|Eine Straße, so eng, dass man sich die Hand geben kann|Straße, die den Bauch einzieht.
TASCHE|Wohin mit Schlüssel, Apfel und Regenschirm|Je größer, desto mehr verschwindet darin.
KISTE|Wohin mit all dem Spielzeug|Katzen halten sie für ein Schloss.
LISTE|Milch, Eier, Butter. Wo schreib ich das auf|Bleibt immer zu Hause, wenn man einkaufen geht.
LEITER|Das Baumhaus ist so hoch oben|Treppe, die man an die Wand lehnt.
REITER|Das Pferd ist da, aber wer sitzt drauf|Sagt dem Pferd, wohin. Das Pferd lächelt.
EICHE|Der Specht wünscht sich den dicksten Baum, mit gewellten Blättern|Baum, unter dem Eichhörnchen Schlange stehen.
EICHEL|Das Eichhörnchen sucht sein Mittagessen, eins mit Mützchen|Trägt immer eine Mütze. Vorbildlich.
MAUER|Stein auf Stein, bis keiner mehr drüberguckt|Ein Zaun mit Muskeln.
BAUER|Wer fährt Traktor und steht mit dem Hahn auf|Kennt jede Kuh beim Vornamen.
WOLKE|Der Himmel ist so leer. Mir fehlt was Weißes, Weiches|Kann alles sein: Schaf, Drache, Regen.
WOLLE|Oma will stricken|War vorher ein Schaf und wird nachher ein Pulli.
ROLLE|Im Klo ist kein Papier mehr|Man merkt erst, wie wichtig sie ist, wenn sie leer ist.
RABE|Schwarz, schlau und klaut Glitzerkram|Sagt Krah und meint es auch so.
WABE|Wo hinein legen die Bienen den Honig|Sechs Ecken, süßer Inhalt.
RÜBE|Mein Schneemann hat keine Nase, irgendwas Orangenes|Wächst nach unten. Die Blätter sind nur Winke, wo.
REBE|Woran hängen die Trauben|Klettert den Berg hoch und hält sich mit Kringeln fest.
EBER|Papa von den Ferkeln, mit Hauern|Rasiert sich nie.
OHR|Du hörst mir gar nicht zu! Was fehlt dir|Sieht aus wie ein Fragezeichen. Hört deshalb so gern zu.
UHR|Wie spät ist es|Hat Zeiger, zeigt aber nie auf den Schuldigen.
ROHR|Das Wasser soll vom Keller ins Bad|Tunnel für Wasser.
MOOS|Der Igel will weich und grün schlafen|Das Kissen vom Wald.
BOOT|Ich will aufs Wasser, aber nicht nass werden|Schwimmt, solange keiner darin tanzt.
BROT|Ich hab Hunger, und die Butter ist schon da|Fällt immer auf die Butterseite. Fies.
POST|Ich warte auf einen Brief|Bringt Papier von Leuten, die an dich denken. Und Rechnungen.
TURM|Rapunzel will hoch hinaus|Haus, das auf die Zehenspitzen geht.
WURM|Der Apfel hat einen Mitbewohner|Vorne und hinten sehr ähnlich. Fragt nicht nach.
STURM|Es soll richtig pusten! So, dass die Hüte fliegen|Wind, der sich aufregt.
BURG|Der Ritter hat keine Wohnung|Haus mit Zacken und schlechter Heizung.
BERG|Ich will ganz hoch wandern und jodeln|Steht im Weg, aber sehr schön.
KORB|Worin sammle ich die Pilze|Lauter Löcher, und trotzdem fällt nichts raus.
KORN|Woraus mahlt der Müller sein Mehl|Winzig. Will aber mal ein Brötchen werden.
KORK|Was steckt im Flaschenhals und macht plopp|Schwimmt immer oben. Lebenskünstler.
HORN|Der Stier hat zwei davon auf dem Kopf|Tröten kann man auch damit.
DORN|Autsch! Was piekst denn da an der Rose|Kleiner Leibwächter.
AST|Die Eule will irgendwo sitzen|Der Arm vom Baum.
MAST|Woran hängt das Segel|Der Baum, der zur See gegangen ist.
GAST|Ich hab gedeckt. Jetzt müsste nur noch einer klingeln|Kommt, isst und lobt den Kuchen. Bitte öfter.
FASS|Worin rollt der Pirat seinen Apfelsaft|Dicker Bauch mit Reifen.
BASS|Ein Instrument, größer als der Spieler, brumm, brumm|Geige, die immer aufgegessen hat.
FEE|Ich hab drei Wünsche und niemanden, der sie erfüllt|Arbeitet nur mit Glitzer.
SEE|Ein großes Wasser, aber nicht das Meer|Pfütze mit Ehrgeiz.
TEE|Mir kratzt der Hals. Ich brauch was Heißes mit Zitrone|Heißes Wasser mit Geschmack und Gemütlichkeit.
REH|Es steht am Waldrand, guckt scheu und hat Punkte|Guckt, als hättest du es beim Namen gerufen.
ZEH|Ich hab ihn am Tischbein gestoßen, den kleinen|Findet im Dunkeln jedes Möbelstück.
KOHL|Grün, rund, aus lauter Blättern|Zieht sich zwanzig Blätter an und friert trotzdem.
KOHLE|Womit kriegt der Schneemann schwarze Augen|War mal ein Wald. Lange her.
SOHLE|Mein Schuh ist unten durchgelaufen|Sieht von der Welt nur den Boden.
HAMMER|Der Nagel muss in die Wand|Trifft meistens den Nagel. Manchmal den Daumen.
HUMMER|Rot, zwei Scheren, wohnt im Meer|Hat zwei Scheren und schneidet nie was aus.
HUMMEL|Dick, pelzig, brummt von Blüte zu Blüte|Zu dick zum Fliegen. Hat ihr nur keiner gesagt.
HIMMEL|Wo wohnen die Wolken|Oben. Einfach immer oben.
KESSEL|Die Hexe will was brauen|Blubbert, wenn man ihn ärgert.
SESSEL|Opa will sich in was Weiches fallen lassen|Umarmt von hinten.
RITTER|Wer kämpft in Blech gegen Drachen|Klappert beim Anschleichen.
GITTER|Der Löwe im Zoo soll bitte dahinter bleiben|Besteht fast nur aus Durchgucken.
MUTTER|Wer findet alles wieder, sogar meine Mütze|Findet alles. Auch das, was gar nicht da war.
BUTTER|Mein Brot ist noch ganz nackt|Weich im Sommer, zickig im Winter.
FUTTER|Der Napf ist leer, und alle gucken mich an|Schmeckt nur, wenn man auf vier Beinen steht.
KUTTER|Womit fahren die Fischer raus|Boot, das nach Arbeit riecht.
PILZ|Rot mit weißen Punkten, bitte nicht essen|Hat einen Hut auf und zieht ihn vor niemandem.
KAPPE|Die Sonne blendet. Was mit Schirm wär schön|Hut mit Vordach.
MAPPE|Meine Zeichnungen fliegen überall herum|Hier liegt alles ordentlich. Angeblich.
LUPE|Der Detektiv sieht den Fingerabdruck nicht|Macht aus einer Ameise ein Ungeheuer.
HUPE|Alle stehen im Weg! Ich will tröt machen|Sagt nur ein Wort, aber laut.
SUPPE|Mir ist kalt im Bauch. Was mit Löffel, bitte|Badewanne für Gemüse.
PUPPE|Ich will Teeparty spielen, mit jemandem mit Zöpfen|Hört zu und verrät nichts.
INSEL|Ganz viel Wasser drumherum, und nur ich mit Palme|Land, das seine Ruhe will.
PINSEL|Ich möchte malen! Die Farbe ist schon da|Zopf am Stock, der bunt macht.
LINSE|Mein Fernrohr hat vorne nichts drin|Kleine Hülsenfrucht oder großes Auge. Je nachdem.
EULE|Wer ist die ganze Nacht wach und weiß alles|Kann den Kopf ganz herumdrehen. Praktisch beim Vorlesen.
KEULE|Der Steinzeitmensch hat seinen dicken Stock verlegt|Werkzeug aus einer Zeit vor dem Schraubenzieher.
BEULE|Ich bin gegen die Tür gelaufen. Was wächst da jetzt|Der Kopf hat einen kleinen Berg gebaut.
GEIGE|Ein Instrument zum Unters-Kinn-Klemmen|Kleine Schwester vom Bass. Hat die lautere Stimme.
FEIGE|Außen lila, innen voller Körnchen, sehr süß|Traut sich trotzdem in jeden Obstsalat.
BLASE|Ich puste durch den Ring, und dann schwebt sie davon|Ganz viel Nichts in ganz dünner Hülle.
SALBE|Ich hab mir das Knie aufgeschürft|Zahnpasta fürs Knie.
BLUSE|Schick, mit Rüschen und Kragen, fürs Büro|Hemd, das sich Mühe gibt.
BLUME|Ich möchte jemandem einfach so eine Freude machen|Steht nur rum und macht trotzdem alle froh.
LAGER|Wir wollen am Feuer sitzen und Stockbrot machen|Alles, was man zu Hause hat, nur unbequemer. Herrlich.
REGAL|Meine Bücher liegen alle auf dem Boden|Hochhaus für Bücher.
GRAS|Die Kuh hat Mittagspause|Wächst, sobald der Rasenmäher weg ist.
SARG|Der Vampir ist müde|Bett für Leute mit spitzen Zähnen.
DIEB|Wer schleicht nachts mit Maske und Sack herum|Nimmt Sachen mit, die noch gar nicht fertig besessen sind.
SIEB|Die Nudeln schwimmen noch im Wasser|Topf, der nichts für sich behalten kann.
KIRSCHE|Zwei am Stiel, rot, passen übers Ohr|Obst und Ohrring in einem.
KIRCHE|Wo läuten am Sonntag die Glocken|Großes Haus mit langem Hals.
WAFFEL|Sie hat ein Karomuster und Puderzucker drauf|Kuchen mit Kästchen, falls man rechnen will.
AFFE|Wer turnt durch die Bäume und mopst Bananen|Lacht über uns. Zu Recht.
AMEISE|Winzig, aber trägt ein ganzes Blatt nach Hause|Klein, stark und nie allein.
MEISE|Gelber Bauch, sitzt am Futterhäuschen|Hat selbst keine. Oder doch?
KATER|Er schnurrt auch, aber mit tiefer Stimme|Katze mit Schnurrbartstolz.
KARTE|Wo ist der Schatz vergraben? Ein X müsste drauf sein|Weiß immer, wo es langgeht. Leider falsch gefaltet.
RAD|Am Karren fehlt etwas Rundes mit Speichen|Die beste Idee nach dem Kreis.
BAD|Ich möchte in ein Zimmer mit Schaum, Ente und Handtuch|Hier singen alle, die sonst nicht singen.
SAU|Mama von den Ferkeln, rosa, liebt Schlamm|Sauberer, als ihr Name klingt.
WAL|Das größte Tier von allen, mit Springbrunnen oben|So groß, dass er sich selbst nie ganz sieht.
AAL|Lang, glatt und immer entwischt er|Nasse Schlange mit Fischausweis.
WALD|Ganz viele Bäume auf einmal, bitte|Baumtreffen ohne Tagesordnung.
NACHT|Ich möchte, dass die Sterne rauskommen|Der Tag macht die Augen zu.
HANTEL|Ich will Muskeln kriegen|Sehr schwer, sehr geduldig, meistens unterm Bett.
MANTEL|Es ist Winter, eine Jacke reicht nicht|Jacke, die nicht aufhören wollte.
ELCH|Er hat Schaufeln auf dem Kopf und wohnt in Schweden|Trägt seine Garderobe selbst.
KELCH|Der König will feierlich trinken|Becher mit Krönchen-Gefühl.
MILCH|Was kommt aus der Kuh und macht die Kekse weich|Weißer Bart zum Trinken.
MOLCH|Er sieht aus wie ein winziger Drache und wohnt im Teich|Drache in Taschengröße.
DOLCH|Der Pirat braucht was für den Gürtel|Messer, das im Theater arbeitet.
RATTE|Großer Bruder von der Maus, langer Schwanz|Sehr klug. Sie kennt alle Abkürzungen.
MATTE|Ich will Purzelbäume machen, ohne blaue Flecken|Der Boden, aber nett.
LAUTE|Der Minnesänger will unterm Fenster klimpern|Heißt so, ist aber ganz leise.
KETTE|Womit schließ ich mein Fahrrad an|Lauter Ringe, die Händchen halten.
KLETTE|Was hängt da wieder an meinem Fell und geht nicht ab|Sehr, sehr anhänglich.
SCHÜSSEL|Wo hinein kommt der Salat für alle|Ein Teller, der sich mehr traut.
SCHLÜSSEL|Ich steh vor der Tür und komm nicht rein|Immer in der anderen Tasche.
OMA|Wer backt den besten Kuchen und hat immer Bonbons|Macht Kuchen, Socken und alles wieder gut.
OPA|Wer schläft im Sessel und sagt, er hört nur zu|Kann mit den Ohren wackeln. Glaubt es einfach.
BALKON|Die Tomaten wollen an die frische Luft, im dritten Stock|Garten, der sich ans Haus klammert.
BALLON|Es ist mein Geburtstag, und was soll schweben|Atem mit Schnur.
BALL|Elf gegen elf, und womit spielen wir|Rund. Der Rest ergibt sich.
KRAN|Der Stein ist viel zu schwer. Wer hebt ihn hoch|Giraffe, die auf der Baustelle arbeitet.
KRANZ|Für die Tür, mit Schleife und vier Kerzen|Zweige, die Ringelreihen spielen.
LICHT|Hallo? Ist hier jemand? Ich seh nichts|Kommt als Erstes und geht als Letztes aus.
WICHT|Wer stellt nachts heimlich die Schuhe um|Wohnt hinter der Fußleiste und hat eigene Pläne.
SCHNEE|Ich will rodeln|Der Himmel schüttelt sein Kissen aus.
SEE+HUND|Er balanciert Bälle auf der Nase und klatscht mit den Flossen|Hund, der das Stöckchen lieber taucht.
SEE+STERN|Fünf Arme und klebt am Felsen|Vom Himmel gefallen und einfach dageblieben.
SEE+LÖWE|Er brüllt am Strand, hat aber keine Mähne|König vom Strandtuch.
SEE+ROSE|Der Frosch möchte sich auf ein Blatt setzen, mit Blüte|Blume, die baden geht.
HAND+TUCH|Ich komm grad aus der Wanne und tropfe|Umarmung nach dem Baden.
HAND+TASCHE|Oma braucht etwas für Bonbons und Brille|Darin ist es dunkel, und es gibt Bonbons.
WAND+UHR|Sie tickt und hängt über dem Sofa|Tickt laut, wenn alle schlafen wollen.
SAND+UHR|Wie lange muss das Ei noch? Ich will es rieseln sehen|Ein Strand, der die Zeit misst.
BAUM+HAUS|Ein Geheimversteck, ganz oben zwischen den Blättern|Erwachsene haben hier keinen Zutritt.
HAUS+BOOT|Ich will wohnen und wegfahren, gleichzeitig|Zu Hause, aber mit Seegang.
OHR+WURM|La la la! Das Lied geht mir nicht aus dem Kopf|Singt seit Dienstag dasselbe Lied.
OHR+RING|Es soll am Ohrläppchen glitzern|Schmuck mit Logenplatz.
TEE+KANNE|Das Kränzchen ist da, und alle wollen was Heißes eingeschenkt|Mollig, warm und sehr beliebt bei Omas.
HAMMER+HAI|Der hat aber einen komischen Kopf, da unten im Meer|Könnte Regale aufhängen, will aber nicht.
TIGER+HAI|Gestreift und mit Flosse|Konnte sich beim Fasching nicht entscheiden.
WIND+RAD|Es dreht sich auf dem Hügel und macht Strom|Winkt den ganzen Tag. Nett.
GOLD+FISCH|Er schwimmt im Glas und glänzt|Vergisst alles. Vergisst alles.
STEIN+PILZ|Brauner Hut, dicker Stiel, ab in die Pfanne|Der Pilz mit der soliden Ausbildung.
STEIN+BOCK|Er klettert, wo ich nicht mal hinschauen kann|Findet: Senkrecht ist auch ein Weg.
SEIL+BAHN|Ich will auf den Gipfel, aber nicht laufen|Gondel, die auf dem Seil nach oben schaukelt.
SCHNEE+HASE|Ganz weiß, und man sieht nur die Ohren|Gewinnt im Winter jedes Versteckspiel.
SCHNEE+KUGEL|Schütteln, und drinnen schneit es|Winter zum Mitnehmen.
SCHNEE+FLOCKE|Leise rieselt sie, ganz allein|Fällt nie hin. Sie landet.
SCHNEE+EULE|Eine weise Weiße, und ihr Name hat drei E hintereinander|Hat drei E am Stück. Ich hab jedes einzeln probiert.
BUTTER+BROT|Papa hat mir nichts für die Pause geschmiert|Das wichtigste Schulfach.
POST+KARTE|Ich schick euch liebe Grüße vom Strand|Wetter schön, Essen gut, bis bald.
ZAHN+RAD|Die Maschine klemmt. Da fehlt was mit Zacken|Beißt sich durch die Arbeit.
EIS+BERG|Er schwimmt im Meer, und unten ist viel mehr als oben|Zeigt nur die Nasenspitze.
TURM+UHR|Das ganze Dorf will wissen, wie spät es ist|Weiß als Erste, wann Mittag ist.
BAUM+WOLLE|Aus welcher Pflanze wird ein T-Shirt|Schaf, das am Strauch wächst.
WELT+KUGEL|Dreh mal, und wo dein Finger landet, fahren wir hin|Alle Länder. Und Australien hält sich unten gut fest.
KORN+BLUME|Blau, und sie wächst mitten im Feld|Blauer Punkt im gelben Feld.
`;

export interface Entry { wish: string; note: string }
export const ENTRY = new Map<string, Entry>(RAW.trim().split('\n').map((l) => { const [w, wish, note] = l.split('|'); return [w, { wish, note }]; }));

/** Wishes that several things can grant. */
export const GROUPS: Record<string, { wish: string; words: string[] }> = {
  fliegt: { wish: 'Ich möchte etwas, das fliegen kann. Was genau, ist mir egal', words: 'MÖWE TAUBE EULE RABE AMSEL MEISE BIENE HUMMEL BALLON ENGEL FEE SCHNEE+EULE'.split(' ') },
  essen: { wish: 'Ich hab Hunger! Irgendwas zu essen, aber fix', words: 'BROT SUPPE REIS EIS EI NUDEL WAFFEL BIRNE TRAUBE KIRSCHE FEIGE RÜBE KOHL LAUCH BREI TEIG SAHNE BUTTER BUTTER+BROT LINSE STEIN+PILZ'.split(' ') },
  kleidung: { wish: 'Ich hab nichts anzuziehen. Irgendwas, bitte', words: 'HOSE HEMD JACKE MANTEL ROCK BLUSE SOCKE SCHAL FRACK KAPPE HELM HAUBE'.split(' ') },
  musik: { wish: 'Lasst uns Musik machen. Womit, ist mir gleich', words: 'GEIGE BASS HARFE LAUTE HORN GLOCKE'.split(' ') },
  wasser: { wish: 'Ich suche ein Tier, das schwimmt', words: 'FISCH LACHS HAI WAL AAL KREBS HUMMER MOLCH SEE+HUND SEE+LÖWE HAMMER+HAI TIGER+HAI GOLD+FISCH'.split(' ') },
  fell: { wish: 'Ich will was kraulen. Hauptsache, es hat Fell', words: 'HUND KATZE KATER HASE MAUS FUCHS DACHS LUCHS WOLF TIGER LÖWE PUDEL AFFE RATTE SCHAF LAMM LAMA SCHNEE+HASE'.split(' ') },
  faehrt: { wish: 'Ich will weg hier. Womit komme ich voran', words: 'BAHN BOOT KAHN KUTTER RAD HAUS+BOOT SEIL+BAHN'.split(' ') },
  wohnen: { wish: 'Wo kann man hier wohnen? Hauptsache, ein Dach', words: 'HAUS BURG ZELT LAUBE TURM BAUM+HAUS HAUS+BOOT'.split(' ') },
  mensch: { wish: 'Ich möchte nicht allein sein. Ein Mensch wäre schön', words: 'KIND OMA OPA MUTTER BAUER KOCH RITTER GREIS NONNE HELD GAST ENKEL REITER RIESE'.split(' ') },
  licht: { wish: 'Es ist so dunkel hier. Irgendwas, das leuchtet', words: 'MOND SONNE STERN LAMPE LICHT AMPEL'.split(' ') },
};
