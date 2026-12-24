import { Builder, type GameMap, type TrainerDef } from './builder';
import { DORF, GILDE, GLUT, HOEHLE, MOOR, SCHNEE, STERN, STRAND, TURM } from './biomes';
import { inside, laden, part, rival, room, smash, teestube, wish } from './maps-a';
import type { SpeciesId } from '../data/species';
import type { Story } from './story-api';

const rematch = (id: string, name: string, line: string, t: TrainerDef) => async (s: Story) => {
  await s.say(id, name, line);
  if (await s.ask('Eine Revanche?', ['Gern!', 'Später']) !== 0) return;
  await s.fight(`re-${id}`, name, id, t);
  await s.say(id, name, t.lost); await s.give('zucker', 1);
};

/** Both have exactly one short solution and no corner one can get stuck in. */
const ICE_A = ['******o********', '******oo*******', '********oo*****', '****o**********', '**o*********o**', '*********o**o**', '******o********', '*****o*********', '***********o***'];
const ICE_B = ['********o******', '***************', 'o*******oo*****', 'o***o*o***o****', '*********o*****', '***o********o**', '*******o*****o*', '******o********', '********oo*o***'];

export const mapsB = (): GameMap[] => {
  const out: GameMap[] = [];

  /* ------------------------------------------------ Möwenmund */
  {
    const b = new Builder('moewenmund', 'Möwenmund', 46, 40, STRAND, 'baum', 11);
    b.open(18, 21, 15, 14).rect(33, 0, 13, 40, 'wasser', false).rect(29, 1, 4, 38, 'sand').open(18, 22, 9, 5, 'pflaster');
    b.path([[0, 22], [18, 22], [33, 22]], 2, 'pflaster').path([[20, 0], [20, 22]], 2).path([[31, 22], [42, 22]], 2, 'steg', 0).path([[31, 31], [41, 31]], 2, 'steg', 0);
    b.house('teestube', 8, 14, 'teestube-2', ...inside(11, 8)).house('laden', 24, 14, 'laden-2', ...inside(9, 7)).house('haus-blau', 6, 27, 'haus-moewe', ...inside(8, 6));
    b.house('gilde-welle', 14, 27, 'gilde-2', 8.5, 20.1, { when: (f) => !!f.horn, no: ['Die Gilde ist zu. Von drinnen hört man jemanden sehr laut nach einem Nebelhorn suchen.'] });
    b.path([[17, 32], [22, 28], [20, 23]]).path([[8, 31], [12, 26], [14, 22]]);
    b.put('leuchtturm', 40, 20).put('boot', 35, 25, { free: true }).put('boot', 36, 34, { free: true }).put('laterne', 13, 19).put('laterne', 24, 19).put('laterne', 13, 25).put('laterne', 25, 25).put('stand', 27, 24).put('fass', 30, 18).put('fass', 31, 18).put('kiste', 30, 27).put('brunnen', 18, 20);
    b.put('ballon', 5, 19, { label: 'Einsteigen', use: (s) => s.travel() }).put('stoepsel', 39, 23, { when: (f) => !f.horn });
    b.sign(3, 20, 'Möwenmund', 'Wer hier „Schnabel“ sagt, zahlt eine Runde Kakao.').sign(22, 4, 'Norden: Brummhöhle', 'Stockfinster. Ohne Laterne bitte draußen brummen.');
    b.npc({ id: 'jonte2', who: 'jonte', name: 'Jonte', x: 24, y: 21, face: 'w', when: (f) => !f.rivale2, talk: async (s) => {
      await s.say('jonte', 'Jonte', `${s.player}! Hier gibt es Fischbrötchen! Ich meine: hier gibt es Probleme!`, 'Ein Leisetreter hat das Nebelhorn verstöpselt, hinten auf dem Steg. Und Priel lässt niemanden mehr rein.', 'Aber erst zeig ich dir, was mein Team inzwischen draufhat.');
      await s.fight('rivale2', 'Jonte', 'jonte', { team: [['zwirp', 17], ['kuller', 18], [rival(s, 1), 19]], wit: 0.5, potions: 1, prize: 260, before: [], lost: '', after: [] });
      s.flags.rivale2 = 1; await s.say('jonte', 'Jonte', 'Wie machst du das nur? Hier, ein Muffin. Angebissen ist nur der eine.'); await s.give('kuchen', 2); s.refresh(); s.save();
    } });
    b.npc({ id: 'treter5', who: 'treter-a', name: 'Leisetreter', x: 38.5, y: 22.5, face: 'w', when: (f) => !f.horn, trainer: { team: [['schirmel', 18], ['soeckchen', 19], ['maulwuerfel', 19]], prize: 220, wit: 0.5, sight: 5, before: ['Tuuut, sagt das Horn. Den ganzen Tag. TUUUT! Können Sie sich das vorstellen?', 'Eben. Deshalb der Stöpsel.'], lost: 'Tuuut ist mir jetzt auch schon egal.', after: [], won: async (s) => { await s.fade(true); s.flags.horn = 1; s.refresh(); s.sound('horn'); s.shake(2); await s.fade(false); await s.say(null, '', 'TUUUUUT! Ganz Möwenmund winkt vom Fenster.', 'Die Gilde der Welle ist wieder offen.'); } } });
    b.npc({ id: 'fischer', who: 'matrose', name: 'Fischer Hein', x: 32, y: 30, wander: 2, talk: wish('hein', 'matrose', 'Fischer Hein', { before: ['Früher hat uns die Spieluhr sogar hier in den Schlaf gesungen. Der Wind trug sie den Berg herunter.'], ask: ['Seit das Horn wieder tutet, sind die Fische beleidigt. Sie mögen lieber Glocken, sagt meine Frau.', 'Oben am Sonnenhang bimmeln diese Ziegen. Wenn mal eine mitkäme …'], again: 'Bimmelzicks. So heißen sie. Bimmel. Zick.', thanks: ['Bimmel, bimmel! Schau, sie springen! Alle! Und keiner in mein Netz.', 'Ach, was soll’s. So ein schönes Konzert. Die Muschel hier war das Eintrittsgeld.'], gift: (s) => s.give('muschel'), later: ['Ich fange nichts mehr. Aber jeden Abend um sechs ist Konzert.'] }) });
    b.npc({ id: 'fee', who: 'kind-b', name: 'Fee', x: 12, y: 23, wander: 2, talk: wish('fee', 'kind-b', 'Fee', { ask: ['Ich will ein Schirmel sehen! Man kann sich drunterstellen, sagt Papa.'], again: 'An der Kieselküste gibt es welche. Papa sagt, ich darf nicht allein hin.', thanks: ['Es ist noch glibberiger, als ich gehofft habe!', 'Die Feder habe ich gefunden. Jetzt gehört sie dir.'], gift: (s) => s.give('feder'), later: ['Wenn ich groß bin, werde ich ein Schirmel.'] }) });
    b.exit(0, 20, 0.7, 4, 'kieselkueste', 58.2, 15, 'w').exit(18, 0, 4, 0.7, 'brummhoehle', 23, 48.4, 'n', { when: (f) => !!f.lampe, no: ['Da drin sieht man die Hand vor Augen nicht.', 'Kapitän Priel besitzt eine Sturmlaterne. Vielleicht verleiht er sie.'] });
    b.item('truhe', 41, 32, 'seidenschleife', 1, true).item('a', 31, 5, 'samtschleife', 3).item('b', 30, 36, 'tee', 2).berry(9, 34).berry(26, 33); b.scatter(['blume-gelb', 'fels-kahl', 'blume-rot'], 40).scatter(['busch', 'palme'], 10, true); b.map.town = { x: 6, y: 21.5, map: [72, 60] };
    out.push(b.done());
  }
  out.push(teestube('teestube-2', ['moewenmund', 10, 18], (b) => b.npc({ id: 'gast', who: 'wander', name: 'Wandersmann Jost', x: 10, y: 9.6, face: 'n', talk: ['Jedes Mumpel hat eine Eigenheit. In deiner Teamliste steht, was sie tut.', 'Meins ist glücklich. Das ist auch eine.'] })));
  out.push(laden('laden-2', ['moewenmund', 26, 18], ['schleife', 'samtschleife', 'keks', 'kuchen', 'tee', 'honig', 'beere', 'kranz', 'muschel', 'kiesel'], 'Frisch vom Kutter! Also, die Muscheln. Nicht die Muffins.'));
  {
    const b = room('haus-moewe', 'Haus am Hafen', 8, 6, ['moewenmund', 8, 31]);
    b.put('bett', 1, 3).put('regal', 3, 3).put('fass', 8, 3).put('tisch', 5, 6).put('bild', 6, 1, { free: true });
    b.npc({ id: 'kap', who: 'opa', name: 'Alter Seebär', x: 3, y: 6, face: 's', talk: ['Einmal, da sah ich einen Wal am Himmel. Groß wie ein Dorf. Er sang.', 'Alle sagen, ich hätte geträumt. Natürlich hab ich geträumt! Er sang ja ein Schlaflied.'] }); out.push(b.done());
  }
  {
    // Tide guild: the currents decide where you land.
    const b = new Builder('gilde-2', 'Gilde der Welle', 17, 23, GILDE, 'leer');
    b.rect(1, 1, 15, 2, 'wand', false).grid(1, 3, [
      '~~~.........~~~', '~~~.........~~~', '~~~.........~~~', '~~~~~~~^v~~~~~~', '~~~~~~~^v~~~~~~',
      '~....~...~....~', '~....~...~....~', '~....~...<....~', '~^~v~~~v~~~^~~~', '~^~v~~~v~~~^~~~',
      '~....~...~....~', '~....<...~....~', '~....~...>....~', '~^~v~~~^~~~v~~~', '~^~v~~~^~~~v~~~',
      '~.............~', '~.............~', '~.............~']).rect(7, 20, 3, 1, 'teppich').exit(7, 20.7, 3, 0.6, 'moewenmund', 17, 32, 's');
    b.npc({ id: 'wache', who: 'matrose', name: 'Matrose Ole', x: 5, y: 18.5, face: 's', talk: ['Auf den Strömungen hast du nichts zu melden. Die nehmen dich mit, ob du willst oder nicht.', 'Schau, wohin sie zeigen, bevor du einsteigst.'] });
    b.npc({ id: 'maat', who: 'matrose', name: 'Maat Fiete', x: 14.5, y: 13.5, face: 's', trainer: { team: [['kneifchen', 19], ['quaekchen', 19]], prize: 180, sight: 0, wit: 0.5, before: ['Klar zum Entern! Bitte Schuhe abtreten.'], lost: 'Klar zum Kentern.', after: ['Der Käpt’n liebt Geschichten. Tu überrascht.'] } });
    b.npc({ id: 'maat2', who: 'dame', name: 'Lotsin Merle', x: 13.5, y: 8.5, face: 's', trainer: { team: [['schirmel', 19], ['lawinchen', 20]], prize: 190, sight: 0, wit: 0.5, before: ['Du bist richtig abgebogen. Das müssen wir sofort ändern.'], lost: 'Mast- und Schotbruch, heißt das wohl.', after: ['Von hier aus links. Backbord. Das andere Links.'] } });
    b.item('truhe', 2, 8, 'kranz', 3, true);
    b.npc({ id: 'priel', who: 'priel', name: 'Kapitän Priel', x: 8.5, y: 4.2, face: 's', trainer: { team: [['kneifchen', 21], ['quaekchen', 21], ['schirmel', 22], ['tuempelo', 23]], prize: 700, potions: 1, wit: 0.75, boss: true, sight: 0, before: ['Ah, Besuch! Das erinnert mich an damals, vor Kap Knurr, als …', '… und seitdem esse ich keine Gurken mehr. Aber genug geredet. Volle Kraft voraus!'], lost: 'Potz Pottwal! So schön bin ich lange nicht untergegangen.', after: ['In der Brummhöhle brummt es normalerweise. Wenn nicht, sind die Leisetreter schon da.'], won: async (s) => { await s.note(2, 'das E der Welle'); s.flags.note2 = 1; await s.say('priel', 'Kapitän Priel', 'Und nimm meine Sturmlaterne. In der Brummhöhle im Norden ist es finster wie im Seesack.'); await s.give('lampe'); s.flags.lampe = 1; await s.say('priel', 'Kapitän Priel', 'Dahinter liegt Glimmstein. Schmiedin Esse redet wenig, hämmert aber viel. Grüß sie laut!'); } } });
    out.push(b.done());
  }

  /* ------------------------------------------------ Brummhöhle */
  {
    const b = new Builder('brummhoehle', 'Brummhöhle', 46, 50, HOEHLE, 'wand', 12);
    b.open(23, 45, 6, 3, 'fels').open(10, 38, 6, 5, 'fels').open(35, 37, 7, 5, 'fels').open(23, 30, 7, 5, 'fels').open(8, 23, 5, 5, 'fels').open(38, 22, 5, 6, 'fels').open(23, 16, 7, 4, 'fels').open(9, 9, 6, 4, 'fels').open(36, 8, 6, 4, 'fels').open(23, 6, 5, 3, 'fels');
    b.path([[23, 49], [23, 45], [10, 38], [23, 30], [35, 37], [23, 45]], 2, 'fels').path([[10, 38], [8, 23], [9, 9]], 1, 'fels').path([[35, 37], [38, 22], [23, 16], [23, 6], [23, 0]], 2, 'fels').path([[23, 30], [23, 24]], 1, 'fels').path([[38, 22], [36, 8]], 1, 'fels').path([[8, 23], [23, 16]], 1, 'fels');
    b.water(26, 28, 2.4, 1.6).water(6, 11, 2, 1.3); b.tall(8, 40, 3, 2).tall(38, 39, 3, 2).tall(18, 32, 2.4, 2).tall(7, 21, 2.4, 2.4).tall(40, 24, 2.4, 3).tall(38, 7, 2.6, 2);
    for (const [x, y] of [[19, 44], [7, 36], [31, 34], [18, 27], [11, 26], [41, 18], [18, 14], [12, 7], [33, 10], [27, 5]] as const) b.put('kristall', x, y);
    b.npc({ id: 'knobi', who: 'forscher', name: 'Höhlenforscherin Kira', x: 12, y: 36.5, face: 's', trainer: { team: [['schnecksel', 20], ['maulwuerfel', 21]], prize: 210, sight: 4, wit: 0.5, before: ['Hallo-lo-lo! Hörst du das Echo-cho? Nein? Eben. Es ist weg!'], lost: 'Schade-de-de. Ich mach das jetzt selbst.', after: ['Die mit den Hausschuhen haben das Brummen mitgenommen. Richtung Norden.'] } });
    b.npc({ id: 'treter6', who: 'treter-b', name: 'Leisetreterin', x: 34, y: 36, face: 'w', trainer: { team: [['flauderling', 21], ['munkel', 21], ['schnecksel', 21]], prize: 240, sight: 5, wit: 0.55, before: ['Höhle entbrummt, Tropfen gestopft. Jetzt fehlen nur noch Sie.'], lost: 'Ein Tropfen. Ich hab einen Tropfen vergessen.', after: ['Plitsch. Hören Sie das? Plitsch. Ich halte das nicht aus.'] } });
    b.npc({ id: 'treter7', who: 'treter-a', name: 'Leisetreter', x: 38.5, y: 20, face: 's', trainer: { team: [['maulwuerfel', 22], ['soeckchen', 22]], prize: 240, sight: 4, wit: 0.55, before: ['Herr Pscht möchte nicht gestört werden. Er flüstert gerade.'], lost: 'Ich sage ihm Bescheid. Auf einem Zettel.', after: ['Er ist gleich dahinten. Bitte nicht rennen.'] } });
    b.npc({ id: 'pscht', who: 'pscht', name: 'Herr Pscht', x: 23, y: 7.5, face: 's', when: (f) => !f.pscht1, trainer: { team: [['flederwisch', 24], ['soeckchen', 23], ['munkel', 24]], prize: 500, wit: 0.7, boss: true, potions: 1, sight: 7, before: ['Pscht. Herr Pscht. Nein, das war kein Zischen, so heiße ich.', 'Sie sammeln also Töne. Wie … laut. Direktorin Leise wünscht absolute Stille im Tal.', 'Und die Direktorin schläft seit neunzehn Jahren nicht. Sie ist entsprechend gereizt.'], lost: 'Das war vollkommen unnötig hörbar.', after: [], won: async (s) => { await s.say('pscht', 'Herr Pscht', 'Behalten Sie Ihr Brummen. Den Turm bekommen Sie nicht.', 'Und wenn Sie gehen: Tür leise schließen. Ich weiß, es ist eine Höhle. Trotzdem.'); await s.fade(true); s.flags.pscht1 = 1; s.refresh(); s.sound('brumm'); s.shake(3); await s.fade(false); await s.say(null, '', 'Brrrrrmmmm. Die Höhle brummt wieder. Es kitzelt in den Füßen.'); } } });
    b.item('truhe', 6, 7, 'kiesel', 1, true).item('truhe2', 39, 5, 'seidenschleife', 2, true).item('a', 13, 41, 'honig').item('b', 41, 35, 'zucker').item('c', 5, 25, 'samtschleife', 4).item('d', 23, 25, 'knoepfe', 300);
    b.wild(['maulwuerfel', 26, 17, 21], ['schnecksel', 26, 17, 21], ['flauderling', 22, 17, 21], ['kuller', 14, 17, 21], ['soeckchen', 10, 18, 21], ['flederwisch', 2, 23, 24], ['bimmelzick', 6, 18, 21]);
    b.exit(21, 49.3, 4, 0.7, 'moewenmund', 20, 1.8, 's').exit(21, 0, 4, 0.7, 'glimmstein', 20, 34.4, 'n'); b.scatter(['stalagmit'], 14, true).scatter(['fels-kahl'], 18); out.push(b.done());
  }

  /* ------------------------------------------------ Glimmstein */
  {
    const b = new Builder('glimmstein', 'Glimmstein', 42, 36, GLUT, 'baum', 13);
    b.open(20, 19, 17, 13, 'fels').open(20, 20, 6, 4, 'pflaster').path([[20, 35], [20, 0]]).path([[6, 20], [34, 20]]);
    b.house('teestube', 9, 14, 'teestube-3', ...inside(11, 8)).house('laden', 26, 14, 'laden-3', ...inside(9, 7)).house('gilde-glut', 25, 23, 'gilde-3', 8.5, 25.1).house('haus-schiefer', 9, 24, 'haus-glimm', ...inside(8, 6));
    b.path([[11, 28], [15, 24], [20, 21]]).path([[28, 28], [22, 25], [20, 21]]);
    b.put('brunnen', 19, 19).put('laterne', 16, 17).put('laterne', 24, 17).put('laterne', 16, 23).put('laterne', 24, 23).put('ballon', 33, 20, { label: 'Einsteigen', use: (s) => s.travel() }).put('fels-glut', 6, 16).put('fels-glut', 35, 25).put('fels-glut', 13, 9).put('kiste', 24, 27).put('fass', 23, 27);
    b.tall(9, 9, 3.4, 2.4).tall(31, 9, 3.6, 2.4); b.rect(16, 3, 3, 1, null, false).rect(21, 3, 4, 1, null, false);
    for (const x of [19, 20]) b.put('fels-riss', x, 3, { when: (f) => !f.riss, label: 'Zerschlagen', use: (s) => smash(s, 'riss') });
    b.sign(22, 6, 'Norden: Windkamm', 'Steinschlag. Der große Stein hat schon geschlagen.').sign(22, 32, 'Glimmstein', 'Heiße Quellen, heiße Suppe, heiße Türklinken.');
    b.npc({ id: 'schmied', who: 'kraemer', name: 'Geselle Amboss', x: 14, y: 21.5, wander: 2, talk: wish('witz', 'kraemer', 'Geselle Amboss', { before: ['Esse hat gestern „Guten Morgen“ gesagt. Zwei Wörter! Wir reden heute noch davon.'], ask: ['Du hast Esse zum Reden gebracht! Zwei ganze Sätze! Dann schaffst du bestimmt auch das andere.', 'Sie hat noch nie gelacht. Noch nie! Erzähl ihr einen Witz. Aber einen kurzen. Bei langen geht sie einfach weg.'], again: 'Kurz muss er sein, der Witz. So kurz wie ihre Sätze.', thanks: ['Ich hab’s gehört! „Ha“, hat sie gesagt! Die ganze Schmiede hat gewackelt!', 'Hier, Zuckerperlen. Die hatte ich für diesen Tag aufgehoben. Elf Jahre lang.'], gift: (s) => s.give('zucker', 3), later: ['Heute hat sie es wieder gemacht. Zisch, hat sie gesagt, und dann: Ha.'] }) });
    b.put('fx-ding-kohle', 30, 27, { free: true, when: (f) => !!f['w:schnee'] && !f['ding:kohle'], label: 'Aufheben', use: (s) => part(s, 'kohle', 'Ein paar Kohlen', 'Rund, schwarz und noch ein bisschen warm.') });
    b.npc({ id: 'pina', who: 'kind-b', name: 'Pina', x: 27, y: 21, wander: 2, talk: wish('pina', 'kind-b', 'Pina', { ask: ['Gibt es echt Schnecken mit Kristallen drauf? Ich glaub das erst, wenn ich eine sehe.'], again: 'In der Brummhöhle, sagen sie. Sagen sie immer. Beweise!', thanks: ['Boah. Sie glitzert! Und sie schleimt! Beides!', 'Das Glöckchen klingt genauso, wie sie glitzert.'], gift: (s) => s.give('gloeckchen'), later: ['Meine Socken glitzern jetzt auch. Vom Schleim.'] }) });
    b.item('truhe', 6, 11, 'chili', 1, true).item('a', 34, 7, 'torte').item('b', 5, 22, 'beere', 5).berry(33, 29).berry(16, 30);
    b.wild(['gluehmster', 10, 18, 21], ['kohlibri', 30, 18, 22], ['kuller', 24, 18, 22], ['maulwuerfel', 20, 18, 22], ['geroelltier', 2, 24, 25]);
    b.exit(18, 35.3, 4, 0.7, 'brummhoehle', 23, 1.8, 's').exit(18, 0, 4, 0.7, 'windkamm', 20, 58.4, 'n'); b.scatter(GLUT.flowers, 34).scatter(['fels', 'busch'], 10, true); b.map.town = { x: 34, y: 22.5, map: [62, 38] };
    out.push(b.done());
  }
  out.push(teestube('teestube-3', ['glimmstein', 11, 18], (b) => b.npc({ id: 'gast', who: 'dame', name: 'Frau Ruß', x: 3, y: 9.6, face: 'n', talk: ['Gib deinen Mumpeln etwas zum Tragen mit. Eine Chili im Rucksack macht mutig.'] })));
  out.push(laden('laden-3', ['glimmstein', 28, 18], ['samtschleife', 'seidenschleife', 'keks', 'kuchen', 'torte', 'tee', 'honig', 'kranz', 'chili', 'kiesel', 'klee'], 'Vorsicht, die Ware ist heiß. Also wirklich heiß.'));
  {
    const b = room('haus-glimm', 'Haus der Köhlerin', 8, 6, ['glimmstein', 11, 28]);
    b.put('kamin', 4, 2, { free: true }).put('tisch', 6, 6).put('regal', 1, 3).put('fass', 8, 4);
    b.npc({ id: 'koehler', who: 'oma', name: 'Köhlerin Asta', x: 3, y: 6, face: 's', talk: ['Direktorin Leise? Die kenne ich noch als kleines Mädchen aus Flockenau.', 'Sie hatte ein Schäfchen, das nur sie sehen konnte. Es hat sie jeden Abend in den Schlaf gezählt. Oder umgekehrt.', 'Eines Tages war es fort. Seitdem hat sie nie mehr gelacht. Und wohl auch nie mehr geschlafen.'] }); out.push(b.done());
  }
  {
    // Forge guild: cross the grates while the vents hold their breath.
    const b = new Builder('gilde-3', 'Gilde der Glut', 17, 28, GILDE, 'leer');
    b.rect(1, 1, 15, 2, 'wand', false).grid(1, 3, [
      '...............', '...............', '...............', '#####.....#####', '#####.....#####', '#####.....#####',
      '...............', '...............', '...............', '..####...####..', '..####...####..', '..####...####..',
      '...............', '...............', '...............', '######...######', '######...######', '######...######', '######...######',
      '...............', '...............', '...............', '...............']).rect(7, 25, 3, 1, 'teppich').exit(7, 25.7, 3, 0.6, 'glimmstein', 28, 28, 's');
    const row = (y: number, x0: number, n: number) => Array.from({ length: n }, (_, i): [number, number] => [x0 + i, y]);
    b.vent(0, ...row(21, 7, 3)).vent(0.5, ...row(19, 7, 3)).vent(0, ...row(14, 7, 3)).vent(0.33, ...row(13, 1, 2)).vent(0.66, ...row(13, 14, 2)).vent(0, ...row(8, 6, 5)).vent(0.34, ...row(7, 6, 5)).vent(0.67, ...row(6, 6, 5));
    b.npc({ id: 'geselle', who: 'bauer', name: 'Geselle Bolz', x: 5, y: 16, face: 'o', trainer: { team: [['gluehmster', 23], ['kohlibri', 24]], prize: 280, sight: 4, wit: 0.6, before: ['Heiß heute! Morgen auch. Gestern auch.'], lost: 'Jetzt ist mir kalt.', after: ['Die Düsen atmen. Ein, aus. Geh beim Ein.'] } });
    b.npc({ id: 'geselle2', who: 'dame', name: 'Gesellin Funke', x: 12, y: 10, face: 'w', trainer: { team: [['bimmelzick', 24], ['geroelltier', 26]], prize: 300, sight: 5, wit: 0.6, before: ['Meisterin Esse sagt … nichts. Sie sagt eigentlich nie etwas. Kampf!'], lost: 'Hm. Das sagt sie dann immer.', after: ['Sie hat genickt! Ich hab’s gesehen!'] } });
    b.put('kamin', 3, 2, { free: true }).put('kamin', 12, 2, { free: true }).item('truhe', 1, 9, 'zucker', 2, true);
    b.npc({ id: 'esse', who: 'esse', name: 'Schmiedin Esse', x: 8.5, y: 4.2, face: 's', trainer: { team: [['kolibrand', 26], ['geroelltier', 26], ['kohlibri', 25], ['schmorster', 28]], prize: 1100, potions: 2, wit: 0.8, boss: true, sight: 0, before: ['…', 'Hm.', 'Los.'], lost: 'Gut.', after: [], then: async (s) => {
      if (s.flags['w:witz'] !== 1) return s.say('esse', 'Schmiedin Esse', s.flags['w:witz'] ? 'Zisch. Ha.' : 'Hm. Weiter.');
      const n = await s.ask('Welchen Witz erzählst du?', ['Den langen mit der Gießkanne', 'Den vom Amboss auf Reisen', 'Treffen sich zwei Funken. Zisch.']);
      if (n !== 2) return s.say('esse', 'Schmiedin Esse', n ? 'Hm. Der Amboss kommt an. Ich warte auf die Stelle, wo es lustig wird.' : 'Zu lang. Eisen wird kalt.');
      await s.say('esse', 'Schmiedin Esse', '…', '… Zisch.'); s.shake(3); await s.say('esse', 'Schmiedin Esse', 'HA!'); await s.read('Irgendwo in der Schmiede fällt jemandem vor Schreck der Hammer herunter.'); await s.wish('witz', 2);
    }, won: async (s) => { await s.note(3, 'das G der Glut'); s.flags.note3 = 1; await s.say('esse', 'Schmiedin Esse', 'Hammer. Für dich.'); await s.give('hammer'); await s.say('esse', 'Schmiedin Esse', 'Stein im Norden: Bumm. Dann Berg hoch. Warm anziehen.', 'Ich habe heute sehr viel geredet.'); } } });
    out.push(b.done());
  }

  /* ------------------------------------------------ Windkamm */
  {
    const b = new Builder('windkamm', 'Windkamm', 42, 60, SCHNEE, 'baum', 14);
    b.path([[20, 59], [20, 50], [9, 44], [12, 34], [28, 31], [33, 21], [20, 15], [20, 0]]).path([[12, 34], [7, 26], [14, 21], [20, 15]], 1).path([[33, 21], [36, 10]], 1);
    b.open(20, 52, 8, 4).open(9, 43, 6, 6).open(24, 33, 9, 5).open(33, 22, 6, 7).open(9, 26, 6, 5).open(20, 14, 8, 5).open(36, 9, 4, 5).open(31, 45, 7, 5).path([[20, 50], [31, 45], [28, 33]], 1);
    b.tall(25, 53, 3.6, 2.2).tall(6, 42, 3, 4).tall(30, 36, 3, 2).tall(36, 24, 2.6, 4).tall(8, 24, 3.4, 2.2).tall(15, 11, 3, 2.4).tall(33, 47, 4, 2.4).rect(29, 43, 4, 2, 'eis').rect(16, 32, 5, 2, 'eis');
    b.put('stein-statue', 36, 7).put('tanne-schnee', 28, 40).put('laterne', 18, 12).put('laterne', 23, 28);
    b.npc({ id: 'gustl', who: 'wander', name: 'Bergführer Gustl', x: 17, y: 49, face: 'o', trainer: { team: [['bimmelzick', 27], ['lawinchen', 27], ['kuller', 27]], prize: 320, sight: 5, wit: 0.6, before: ['Holldrio! Das heißt in den Bergen: Kampf.'], lost: 'Holldri … oh.', after: ['Oben am östlichen Grat steht eine Statue. Bei Sonnenaufgang soll dort etwas landen.'] } });
    b.npc({ id: 'treter8', who: 'treter-a', name: 'Leisetreter', x: 25, y: 31.5, face: 'w', trainer: { team: [['flederwisch', 25], ['sockenspuk', 28]], prize: 360, sight: 5, wit: 0.65, before: ['Schnee ist das Beste. Er macht alles leise. Und Hausschuhe nass.'], lost: 'Meine Zehen haben auch verloren.', after: ['Ich hätte Winterstiefel nehmen sollen. Aber die knirschen.'] } });
    b.npc({ id: 'elin', who: 'forscher', name: 'Wetterfrau Elin', x: 31, y: 20, face: 'o', trainer: { team: [['schirmel', 28], ['orkauz', 29], ['lawinchen', 28]], prize: 340, sight: 4, wit: 0.65, before: ['Vorhersage: örtlich Niederlagen, später aufklarend.'], lost: 'Wetter kann man eben nicht vorhersagen.', after: ['Heute Nacht: sternenklar. Lunor wird begeistert sein.'] } });
    b.npc({ id: 'jonte3', who: 'jonte', name: 'Jonte', x: 20, y: 11, face: 's', when: (f) => !f.rivale3, talk: async (s) => {
      await s.say('jonte', 'Jonte', 'B-b-brrr! Da bist du ja! Ich hab extra gewartet. Und Schneeballsuppe gekocht.', 'Weißt du, ich hab nachgedacht. Ich wollte immer besser sein als du.', 'Aber eigentlich wollte ich nur, dass du mitkommst. Kampf? Zum Aufwärmen?');
      await s.fight('rivale3', 'Jonte', 'jonte', { team: [['orkauz', 26], ['geroelltier', 26], ['lawinchen', 26], [rival(s, 1), 28]], wit: 0.75, potions: 1, prize: 600, before: [], lost: '', after: [] });
      s.flags.rivale3 = 1; await s.say('jonte', 'Jonte', 'Jetzt ist mir warm! Flockenau liegt gleich da oben. Ich geh vor und reserviere uns Kekse.'); await s.give('torte', 1); s.refresh(); s.save();
    } });
    b.spot('jonte3', 17, 11, 7, 1.4, async (s) => { await s.say('jonte', 'Jonte', 'Halt, halt! Du willst doch nicht einfach vorbeistapfen?'); }, (f) => !f.rivale3);
    b.put('fx-ding-hut', 28, 47, { free: true, when: (f) => !!f['w:schnee'] && !f['ding:hut'], label: 'Aufheben', use: (s) => part(s, 'hut', 'Ein Zylinder', 'Innen steht: „Bitte festhalten!“ Zu spät.') });
    b.spot('rabe', 34, 8, 5, 3, async (s) => {
      if (s.flags.rabe) return;
      if (!s.flags.walzer) { if (!s.flags.rabespur) { s.flags.rabespur = 1; await s.read('Eine goldene Feder liegt im Schnee. Sie ist noch warm.', 'Was hier wohl landet, wenn das Tal wieder schläft und wieder aufwacht?'); } return; }
      await s.say(null, '', 'Der Himmel wird rosa. Jemand zieht die Sonne herauf, und dieser Jemand sieht dich an.');
      if (await s.ask('Aurorabe wartet. Bist du bereit?', ['Bereit!', 'Noch nicht']) !== 0) return;
      const r = await s.meet('aurorabe', 48, 'Aurorabe breitet die Flügel aus!'); if (r === 'caught') { s.flags.rabe = 1; await s.say(null, '', 'Morgen geht die Sonne ein bisschen früher auf.'); }
    });
    b.item('truhe', 5, 28, 'gloeckchen', 1, true).item('a', 36, 48, 'seidenschleife', 3).item('b', 37, 18, 'kuchen', 3).item('c', 4, 47, 'honig', 2).berry(26, 15).berry(14, 52).sign(22, 56, 'Windkamm', 'Bitte Mützen festhalten. Fundbüro: talabwärts.');
    b.wild(['lawinchen', 30, 22, 26], ['bimmelzick', 24, 22, 26], ['orkauz', 7, 24, 26], ['mooslamm', 14, 22, 25], ['kuller', 14, 22, 25], ['frostlampe', 2, 28, 29], ['munkel', 20, 22, 25, 'nacht']);
    b.exit(18, 59.3, 4, 0.7, 'glimmstein', 20, 1.8, 's').exit(18, 0, 4, 0.7, 'flockenau', 20, 36.4, 'n'); b.scatter(['fels-schnee', 'blume-blau'], 26).scatter(['fels-schnee', 'tanne-schnee'], 16, true); out.push(b.done());
  }

  /* ------------------------------------------------ Flockenau */
  {
    const b = new Builder('flockenau', 'Flockenau', 42, 38, { ...SCHNEE, song: 'stadt' }, 'baum', 15);
    b.open(20, 20, 17, 14).open(20, 22, 6, 4, 'pflaster').path([[20, 37], [20, 0]]).path([[7, 22], [35, 22]]);
    b.house('teestube', 9, 16, 'teestube-4', ...inside(11, 8)).house('laden', 27, 16, 'laden-4', ...inside(9, 7)).house('gilde-nacht', 25, 25, 'gilde-4', 8.5, 32.1).house('haus-schnee', 9, 26, 'haus-flocke', ...inside(8, 6)).put('sternwarte', 27, 7);
    b.path([[11, 30], [15, 26], [20, 23]]).path([[28, 30], [22, 27], [20, 23]]).put('brunnen', 19, 21).put('laterne', 16, 19).put('laterne', 24, 19).put('laterne', 16, 25).put('laterne', 23, 25).put('laterne', 25, 11).put('bank', 12, 22).put('ballon', 34, 23, { label: 'Einsteigen', use: (s) => s.travel() }).rect(6, 10, 7, 4, 'eis');
    b.sign(22, 34, 'Flockenau', 'Ruhezeit: von Schneefall bis Schneefall.').sign(22, 5, 'Norden: Stillmoor', 'Hier hört man nichts. Wirklich gar nichts.');
    b.npc({ id: 'schlitt', who: 'kind-a', name: 'Mats', x: 9, y: 14.6, face: 'n', talk: wish('schnee', 'kind-a', 'Mats', { ask: ['Auf dem Eis rutscht man, bis man irgendwo anstößt. Das ist der ganze Trick. Und der ganze Spaß.', 'Du, ich baue das größte Schneemumpel der Welt! Der Schnee ist schon da. Fehlt nur der Rest.', 'Kohle für die Augen, eine Rübe für die Nase und ein Hut. Hier oben gibt es aber nur Schnee.'], again: 'Kohle gibt es in Glimmstein, Rüben in Butterbach. Und am Windkamm fliegen dauernd Hüte herum.', thanks: ['Du hast alles?! Halt mal den Schnee! Nein, den anderen!', 'So. Augen, Nase, Hut … Es sieht dich an! Es sieht dich wirklich an!'], gift: async (s) => { await s.fade(true); s.flags['w:schnee'] = 9; s.refresh(); await s.fade(false); await s.give('seidenschleife', 4); await s.give('zucker', 2); }, later: ['Es heißt Bruno. Nachts dreht es sich ein kleines Stück. Ich schwöre!'] }) });
    b.put('schneemumpel', 6, 15, { when: (f) => f['w:schnee'] === 9, label: 'Ansehen', use: (s) => s.read('Bruno, das Schneemumpel. Es lächelt. Eben hat es noch anders gelächelt.') });
    b.npc({ id: 'hilde', who: 'oma', name: 'Oma Hilde', x: 15, y: 23, wander: 2, when: (f) => f['w:post'] !== 9 || f['w:hilde'] !== 9, talk: async (s) => {
      if (s.flags['w:post'] === 1) { await s.say('oma', 'Oma Hilde', 'Ein Brief? Aus Knöpfingen? Diese krakelige Schrift … das ist Zwirn!', '„Liebe Hilde, fährst du noch Schlitten? Dein Zwirn.“', 'Sechzig Jahre überlegt er, und dann schreibt er EINEN Satz. Typisch! Warte, ich antworte sofort.'); await s.find('brief', 'Hildes Antwort', 'Riecht nach Zimt und ein bisschen nach Schlittenwachs.'); await s.wish('post', 2); return; }
      await wish('hilde', 'oma', 'Oma Hilde', { ask: ['Als Mädchen habe ich mich im Schnee verirrt. Ein Lawinchen hat mich heimgeführt. Ob es die noch gibt?'], again: 'Lange Ohren, kalte Nase. So sah es aus, mein Lawinchen.', thanks: ['Diese Ohren! Das könnte der Enkel sein.', 'Ich hab dir etwas Seidiges genäht.'], gift: (q) => q.give('seidenschleife', 5), later: ['Jetzt stricke ich ihm Ohrenwärmer. Sehr lange Ohrenwärmer.'] })(s);
    } });
    b.npc({ id: 'jonte4', who: 'jonte', name: 'Jonte', x: 23, y: 23, face: 'w', when: (f) => !!f.rivale3 && !f.walzer, talk: async (s) => { await s.say('jonte', 'Jonte', s.flags.note4 ? 'Alle vier Töne! Geh schon, ich halte hier die Stellung. Und die Kekse.' : 'Lunor in der Gilde ist total nett. Und total verträumt. Unterschätz das bloß nicht.'); await s.heal(); } });
    b.item('truhe', 7, 11, 'klee', 1, true).item('a', 35, 13, 'torte', 2).item('b', 7, 24, 'kranz', 3).berry(34, 30).berry(12, 33);
    b.exit(18, 37.3, 4, 0.7, 'windkamm', 20, 1.8, 's').exit(18, 0, 4, 0.7, 'stillmoor', 26, 42.4, 'n', { when: (f) => !!f.note4, no: ['Nebel, so dick wie Watte. Er lässt nur den durch, der alle vier Töne bei sich trägt.'] }); b.scatter(['blume-blau', 'fels-schnee'], 24).scatter(['tanne-schnee', 'fels-schnee'], 10, true); b.map.town = { x: 33.2, y: 23.5, map: [38, 24] };
    out.push(b.done());
  }
  out.push(teestube('teestube-4', ['flockenau', 11, 20], (b) => b.npc({ id: 'gast', who: 'opa', name: 'Opa Bommel', x: 10, y: 9.6, face: 'n', talk: ['Im Stillmoor gibt es keine Teestube. Nimm Torte mit. Viel Torte.'] })));
  out.push(laden('laden-4', ['flockenau', 29, 20], ['seidenschleife', 'samtschleife', 'kuchen', 'torte', 'tee', 'honig', 'kranz', 'gloeckchen', 'feder', 'muschel', 'klee', 'chili'], 'Tür zu, es zieht! So. Was darf es sein?'));
  {
    const b = room('haus-flocke', 'Ein leeres Kinderzimmer', 8, 6, ['flockenau', 11, 30]);
    b.put('bett', 1, 3).put('regal', 3, 3).put('bild', 6, 1, { free: true, label: 'Ansehen' }).rect(3, 5, 4, 3, 'teppich').put('hocker', 8, 5);
    b.npc({ id: 'mutter', who: 'dame', name: 'Frau Leise', x: 6, y: 6, face: 's', talk: async (s) => { await s.say('dame', 'Frau Leise', ...(s.flags.walzer ? ['Sie war hier! Sie hat bis mittags geschlafen und dann drei Teller Suppe gegessen.', 'Danke. Von Herzen: danke.'] : ['Das war das Zimmer meiner Tochter. Auf dem Bild sieht man sie. Und daneben hat sie ein Schaf gemalt.', '„Mama“, sagte sie, „wenn es ganz, ganz still ist, höre ich es vielleicht zurückkommen.“', 'Ich glaube, sie wartet immer noch.'])); s.flags.bildchen = 1; } }); out.push(b.done());
  }
  {
    // Night guild: ice. You slide until something stops you.
    const b = new Builder('gilde-4', 'Gilde der Nacht', 17, 35, GILDE, 'leer');
    b.rect(1, 1, 15, 2, 'wand', false).grid(1, 3, ['...............', '...............', '...............', '#######.#######', ...ICE_B, '#######.#######', '...............', '...............', '#######.#######', ...ICE_A, '#######.#######', '...............', '...............', '...............']).rect(7, 32, 3, 1, 'teppich').exit(7, 32.7, 3, 0.6, 'flockenau', 28, 30, 's');
    b.npc({ id: 'stern1', who: 'forscher', name: 'Sternguckerin Vega', x: 4, y: 18.5, face: 'o', trainer: { team: [['munkel', 28], ['orkauz', 29], ['flederwisch', 28]], prize: 400, sight: 3, wit: 0.7, before: ['Ich habe deine Ankunft in den Sternen gelesen. Und durchs Fenster gesehen.'], lost: 'Das stand da nicht.', after: ['Rutsch, bis dich etwas hält. Das ist auch so eine Lebensweisheit.'] } });
    b.npc({ id: 'lunor', who: 'lunor', name: 'Lunor', x: 8.5, y: 4.2, face: 's', trainer: { team: [['orkauz', 30], ['sockenspuk', 30], ['lumotte', 31], ['schattenschnurr', 32]], prize: 1600, potions: 2, wit: 0.85, boss: true, sight: 0, before: ['Oh. Du bist wirklich da. Oder träume ich noch?', 'Einerlei. In Träumen kämpfe ich am besten.'], lost: 'Jetzt bin ich wach. Was für ein schöner Morgen, mitten in der Nacht.', after: ['Im Moor steht der Turm. Hör nicht auf die Stille. Sie lügt.'], won: async (s) => { await s.note(4, 'das hohe C der Nacht'); s.flags.note4 = 1; await s.say('lunor', 'Lunor', 'C, E, G und noch einmal C. Vier Töne, ein Schlüssel. Der Turm im Stillmoor wird dir öffnen.', 'Und wenn du Leise triffst, sei behutsam. Wer nicht schläft, kann auch nicht träumen.'); await s.give('torte', 3); } } });
    out.push(b.done());
  }

  /* ------------------------------------------------ Stillmoor */
  {
    const b = new Builder('stillmoor', 'Stillmoor', 54, 46, MOOR, 'baum', 16);
    b.path([[26, 45], [26, 38], [12, 34], [10, 22], [22, 18], [27, 13]]).path([[26, 38], [42, 33], [44, 20], [32, 17], [27, 13]]).path([[27, 13], [27, 9]], 3, 'pflaster');
    b.open(26, 39, 8, 4).open(11, 33, 7, 5).open(10, 21, 6, 6).open(42, 33, 7, 5).open(44, 20, 6, 6).open(27, 14, 11, 6).open(27, 27, 7, 4).path([[11, 30], [27, 27], [42, 30]], 1);
    b.water(18, 38, 2.4, 1.4).water(34, 24, 3, 1.6).water(17, 27, 2, 1.4).water(48, 28, 2, 1.6).water(5, 27, 1.8, 2);
    b.tall(8, 35, 3, 2.4).tall(7, 19, 2.8, 3.4).tall(46, 35, 3, 2.2).tall(47, 18, 2.6, 3.6).tall(27, 28, 3.4, 1.6).tall(31, 41, 3, 1.6);
    b.put('spielturm', 25, 6).rect(25, 9, 5, 1, 'pflaster'); b.exit(26.9, 8.9, 1.2, 0.45, 'turm-1', 9, 23.1, 'n', { door: true });
    b.put('stoepsel', 21, 12).put('stoepsel', 33, 12).put('laterne', 23, 15).put('laterne', 31, 15).put('kahlbaum', 38, 14).put('stein-statue', 6, 24);
    b.npc({ id: 'treter9', who: 'treter-b', name: 'Leisetreterin', x: 13, y: 32, face: 'o', trainer: { team: [['sockenspuk', 30], ['schattenschnurr', 30], ['flederwisch', 30]], prize: 420, sight: 4, wit: 0.7, before: ['Hier ist die Stille fertig. Ein Meisterwerk. Fassen Sie nichts an!'], lost: 'Sie haben Fingerabdrücke auf der Stille hinterlassen.', after: ['Ehrlich gesagt vermisse ich die Vögel.'] } });
    b.npc({ id: 'treter10', who: 'treter-a', name: 'Leisetreter', x: 42, y: 31.5, face: 'w', trainer: { team: [['quadermull', 30], ['krabbelburg', 30], ['sockenspuk', 31]], prize: 440, sight: 4, wit: 0.7, before: ['Nur ein Leisetreter! Gehen Sie weiter! Nein, nicht da lang!'], lost: 'Ich hab mich nur leise gewehrt.', after: ['Meine Mutter fragt, wann ich mal wieder etwas Lautes mache.'] } });
    b.npc({ id: 'fenja2', who: 'fenja', name: 'Tante Fenja', x: 24, y: 16.5, face: 's', when: (f) => !f.walzer, talk: async (s) => { await s.say('fenja', 'Tante Fenja', 'Da bist du! Jonte hat mir geschrieben. Mit Kekskrümeln im Umschlag.', 'Hinter dieser Tür ist die Spieluhr. Ich habe Kakao für alle dabei.'); await s.heal(); await s.say('fenja', 'Tante Fenja', 'Geh hinauf. Ich glaube an dich. Das ist keine Wissenschaft, das weiß ich einfach.'); } });
    b.npc({ id: 'leise2', who: 'leise', name: 'Direktorin Leise', x: 33, y: 16, face: 's', when: (f) => !!f.walzer, talk: rematch('leise', 'Leise', 'Ich schlafe wieder. Acht Stunden! Manchmal neun. Mein Schaf und ich hätten Lust auf einen Kampf.', { team: [['sockenspuk', 51], ['quallerina', 51], ['morphelia', 52], ['pssst', 54]], prize: 3000, wit: 0.95, potions: 2, boss: true, before: [], lost: 'Herrlich. Und jetzt ein Nickerchen.', after: [] }) });
    b.spot('schaf', 6, 22, 3, 3, async (s) => {
      if (s.flags.schaf || !s.flags.walzer) return;
      await s.say(null, '', 'Am Fuß der Statue steht ein Schaf, das eben noch nicht da war.', 'Leises Schaf ist es nicht. Jeder zählt andere Schafe. Dieses hier ist wohl deins.');
      if (await s.ask('Pssst schaut dich an.', ['Leise nähertreten', 'Weiterzählen']) !== 0) return;
      if (await s.meet('pssst', 46, 'Pssst legt einen Huf an die Lippen.') === 'caught') { s.flags.schaf = 1; await s.say(null, '', 'Eins, sagst du. Und mehr brauchst du nicht zu zählen.'); }
    });
    b.item('truhe', 49, 16, 'torte', 3, true).item('a', 5, 36, 'seidenschleife', 4).item('b', 33, 29, 'honig', 3).item('c', 47, 38, 'zucker', 2).item('d', 5, 17, 'kranz', 3).berry(22, 41).berry(38, 36).sign(28, 41, 'Stillmoor', '. . .');
    b.wild(['soeckchen', 22, 28, 31], ['munkel', 20, 28, 31], ['flederwisch', 14, 29, 32], ['quaekchen', 18, 28, 31], ['kristallux', 5, 30, 32], ['quadermull', 5, 30, 32], ['schattenschnurr', 8, 30, 32, 'nacht'], ['lumotte', 4, 30, 32, 'tag']);
    b.exit(24, 45.3, 4, 0.7, 'flockenau', 20, 1.8, 's'); b.scatter(['fels-kahl'], 26).scatter(['kahlbaum', 'fels-kahl'], 14, true); out.push(b.done());
  }

  /* ------------------------------------------------ Spielturm */
  {
    const b = new Builder('turm-1', 'Spielturm, Uhrwerk', 18, 26, TURM, 'leer');
    b.rect(1, 1, 16, 2, 'wand', false).grid(1, 3, [
      '................', '................', '................', '#######..#######', '.......#........', '.......#........', '.......#........', '.......#........',
      '..#############.', '................', '................', '................', '#..########..###', '.......#........', '.......#........', '.......#........',
      '###..####..#####', '................', '................', '................', '................'], 'kachel');
    b.gate('a', [4, 19], [5, 19], [12, 15], [13, 15], [1, 11], [2, 11], [8, 6], [9, 6]).gate('b', [10, 19], [11, 19], [2, 15], [3, 15], [16, 11]);
    b.lever(4, 4).lever(8, 21).lever(4, 17).lever(15, 17).lever(12, 13).lever(12, 9).lever(5, 9); b.rect(8, 23, 3, 1, 'teppich').exit(8, 23.7, 3, 0.6, 'stillmoor', 27.5, 10.2, 's').exit(8, 2.6, 2, 0.7, 'turm-2', 9, 23.1, 'n', { door: true });
    b.rect(8, 2, 2, 1, 'teppich', false); b.put('zahnrad', 3, 1, { free: true }).put('zahnrad', 13, 1, { free: true }).put('zahnrad', 6, 1, { free: true });
    b.npc({ id: 'tr1', who: 'treter-a', name: 'Leisetreter', x: 6, y: 13.5, face: 'o', trainer: { team: [['kristallux', 32], ['quadermull', 32], ['frostlampe', 33]], prize: 480, sight: 4, wit: 0.75, before: ['Wie sind Sie hier reingekommen? Durch die TÜR?'], lost: 'Man hätte sie abschließen sollen.', after: ['Tick. Tack. Früher hat hier alles getickt.'] } });
    b.item('t', 3, 8, 'zucker', 2, true).item('t2', 14, 8, 'torte', 2, true); out.push(b.done());
  }
  {
    const b = new Builder('turm-2', 'Spielturm, Walzenboden', 18, 26, TURM, 'leer');
    b.rect(1, 1, 16, 2, 'wand', false).grid(1, 3, [
      '................', '................', '................', '#####^~~~~v~~~~#', '#####^~~~~v~~~~#', '~......~~......~', '~......~~......~', '~......<<......~',
      '~~~v~~~~~~~^~~~~', '~~~v~~~~~~~^~~~~', '~......~~......~', '~......>>......~', '~......~~......~', '~~v~~^~~~~~v~~~~', '~~v~~^~~~~~v~~~~',
      '................', '................', '................', '................', '................', '................'], 'kachel');
    b.rect(8, 23, 3, 1, 'teppich').exit(8, 23.7, 3, 0.6, 'turm-1', 9, 3.9, 's').exit(8, 2.6, 2, 0.7, 'turm-3', 9, 21.1, 'n', { door: true }).rect(8, 2, 2, 1, 'teppich', false);
    b.vent(0, [4, 20], [5, 20], [6, 20], [7, 20], [8, 20], [9, 20], [10, 20], [11, 20], [12, 20]).vent(0.5, [1, 20], [2, 20], [3, 20], [13, 20], [14, 20], [15, 20], [16, 20]);
    b.put('zahnrad', 4, 1, { free: true }).put('zahnrad', 12, 1, { free: true });
    b.npc({ id: 'tr2', who: 'treter-b', name: 'Leisetreterin', x: 13.5, y: 14, face: 's', trainer: { team: [['schattenschnurr', 33], ['quallerina', 33], ['flederwisch', 34]], prize: 500, sight: 0, wit: 0.8, before: ['Das ist mein letzter Arbeitstag. Machen wir ihn schön.'], lost: 'Endlich Feierabend.', after: ['Ich werde Trompeterin. Schon immer mein Traum.'] } });
    b.npc({ id: 'pscht2', who: 'pscht', name: 'Herr Pscht', x: 9, y: 4.6, face: 's', when: (f) => !f.pscht2, trainer: { team: [['flederwisch', 34], ['glockenbock', 34], ['schattenschnurr', 35], ['sockenspuk', 35]], prize: 1200, wit: 0.85, potions: 2, boss: true, sight: 3, before: ['Sie schon wieder. Mit diesen quietschenden Schuhen.', 'Die Direktorin zählt gerade. Bei drei Millionen darf man sie nicht unterbrechen!'], lost: 'Dann gehen Sie. Aber sagen Sie ihr … sagen Sie ihr, dass ich auch gern mal wieder pfeifen würde.', after: [], won: async (s) => { s.flags.pscht2 = 1; await s.heal(); s.refresh(); } } });
    b.item('t', 2, 9, 'goldschleife', 1, true); out.push(b.done());
  }
  {
    const b = new Builder('turm-3', 'Spielturm, Klangkammer', 18, 24, TURM, 'leer');
    b.rect(1, 1, 16, 2, 'wand', false).rect(1, 3, 16, 19, 'kachel').rect(7, 6, 4, 16, 'teppich').put('spieluhr', 7, 4).put('stoepsel', 5, 4, { when: (f) => !f.walzer }).put('stoepsel', 12, 4, { when: (f) => !f.walzer });
    for (const y of [8, 12, 16]) b.put('laterne', 3, y).put('laterne', 14, y); b.put('zahnrad', 3, 1, { free: true }).put('zahnrad', 13, 1, { free: true });
    b.exit(8, 21.7, 2, 0.6, 'turm-2', 9, 3.9, 's');
    b.npc({ id: 'leise', who: 'leise', name: 'Direktorin Leise', x: 9, y: 8, face: 'n', when: (f) => !f.walzer, talk: async (s) => {
      const L = (...l: string[]) => s.say('leise', 'Direktorin Leise', ...l);
      if (!s.flags.leise) {
        await L('Drei Millionen vierhunderttausendundsieben …', 'Jetzt habe ich mich verzählt.'); s.face('leise', 's');
        await L('Weißt du, wie es ist, neunzehn Jahre wach zu sein? Jede Uhr, jeder Vogel, jeder Tropfen schreit.', ...(s.flags.bildchen ? ['Du warst in meinem Zimmer? Du hast das Bild gesehen? Dann weißt du ja, auf wen ich warte.'] : ['Ich hatte einmal ein Schaf. Niemand sonst konnte es sehen. Bei ihm konnte ich schlafen.']), 'Wenn es nur still genug ist, höre ich es zurückkommen. Und du wirst mir diese Stille nicht nehmen!');
        await s.fight('leise', 'Direktorin Leise', 'leise', { team: [['sockenspuk', 34], ['quallerina', 35], ['schattenschnurr', 35], ['morphelia', 37]], prize: 2500, potions: 1, wit: 0.85, boss: true, before: [], lost: '', after: [] });
        s.flags.leise = 1; s.save();
      }
      await L('Es ist … es ist trotzdem nicht gekommen. In all der Stille. Nie.');
      await s.say('held', s.player, 'Vielleicht hat es dich nicht gefunden. Schafe folgen doch dem Lied.');
      await L('… dem Lied?'); await s.walk('leise', 5.5, 8); s.face('leise', 'o');
      await s.look(9, 5); for (let i = 1; i <= 4; i++) { s.sound(`ton${i}`); await s.wait(0.7); }
      s.shake(4); s.sound('stoepsel'); await s.fade(true); s.flags.walzer = 1; s.refresh(); s.sound('spieluhr'); await s.fade(false);
      await s.say(null, '', 'Klick. Die Walze dreht sich. Erst ein Ton, dann zwei, dann das ganze Lied.', 'Über dem Turm öffnen sich die Wolken, und ein Wal aus Sternenlicht singt mit.', 'Neben der Direktorin steht ein kleines, wolliges Schaf. Es war schon die ganze Zeit unterwegs.');
      await s.say('leise', 'Leise', 'Da bist du ja. Eins …', 'Nur eins. Mehr muss ich gar nicht zäh… zzz …');
      await s.credits(); await s.heal(); await s.go('knoepfingen', 18, 22, 's');
      await s.say('fenja', 'Tante Fenja', `${s.player}! Man hört es bis hierher!`, 'Das ganze Tal hat geschlafen wie ein Stein. Mit Frühstück im Bett.', 'Und es gibt Neuigkeiten: Der Ballon fliegt jetzt bis zur Sternenwiese. Und auf der Festwiese im Süden wird gekämpft, bis die Sterne wackeln!'); s.save();
    } });
    out.push(b.done());
  }

  /* ------------------------------------------------ After the lullaby */
  {
    const b = new Builder('festwiese', 'Festwiese', 30, 26, { ...DORF, song: 'stadt' }, 'baum', 17);
    b.open(14, 13, 12, 10).path([[14, 0], [14, 13]]).open(14, 13, 6, 4, 'pflaster').put('sternwarte', 12, 7).put('laterne', 8, 10).put('laterne', 20, 10).put('laterne', 8, 17).put('laterne', 20, 17).put('stand', 5, 13).put('stand', 22, 13);
    b.npc({ id: 'leiter', who: 'schwester', name: 'Sternenleiter', x: 14, y: 11.4, face: 's', talk: async (s) => {
      await s.say('schwester', 'Fräulein Sprosse', 'Willkommen an der Sternenleiter! Kampf um Kampf, Sprosse um Sprosse, ohne Pause.', s.flags.leiter ? `Dein Rekord: Sprosse ${s.flags.leiter}.` : 'Alle fünf Sprossen wartet eine Belohnung.');
      if (await s.ask('Hinaufklettern?', ['Na klar!', 'Lieber Zuckerwatte']) === 0) await s.tower();
    } });
    const T = (team: [SpeciesId, number][], lost: string): TrainerDef => ({ team, prize: 2000, wit: 0.95, potions: 2, boss: true, before: [], lost, after: [] });
    b.npc({ id: 'rosalie', who: 'rosalie', name: 'Rosalie', x: 7, y: 15.5, face: 's', talk: rematch('rosalie', 'Rosalie', 'Meine Mumpel haben ausgetrieben. Magst du sie sehen?', T([['wiesenwidder', 42], ['lumotte', 43], ['loewenzahm', 43], ['morphelia', 45]], 'Du blühst ja richtig auf!')) });
    b.npc({ id: 'priel', who: 'priel', name: 'Kapitän Priel', x: 21, y: 15.5, face: 's', talk: rematch('priel', 'Kapitän Priel', 'Das erinnert mich an unseren letzten Kampf! Den gewinne ich jetzt nachträglich.', T([['krabbelburg', 44], ['quakkord', 45], ['quallerina', 45], ['flutpotam', 47]], 'Mit Mann und Maus und Mumpel!')) });
    b.npc({ id: 'esse', who: 'esse', name: 'Schmiedin Esse', x: 10, y: 19, face: 'n', talk: rematch('esse', 'Schmiedin Esse', 'Nochmal?', T([['kolibrand', 46], ['geroelltier', 47], ['himmelsdrache', 48], ['kaminster', 49]], 'Hm. Sehr gut.')) });
    b.npc({ id: 'lunor', who: 'lunor', name: 'Lunor', x: 18, y: 19, face: 'n', talk: rematch('lunor', 'Lunor', 'Ich habe von dir geträumt. Du hast verloren. Prüfen wir das?', T([['schattenschnurr', 49], ['sockenspuk', 49], ['orkauz', 50], ['frostlampe', 52]], 'Träume sind auch nicht mehr, was sie waren.')) });
    b.npc({ id: 'jonte', who: 'jonte', name: 'Jonte', x: 14, y: 17, face: 's', talk: async (s) => rematch('jonte', 'Jonte', 'Wer verliert, kauft die Zuckerwatte. Ich hab vorsichtshalber schon bezahlt.', T([['orkauz', 45], ['geroelltier', 45], ['frostlampe', 46], [rival(s, 2), 48]], 'Zuckerwatte für alle!'))(s) });
    b.exit(12, 0, 4, 0.7, 'knoepfingen', 18, 37.8, 'n'); b.scatter(DORF.flowers, 50); out.push(b.done());
  }
  {
    const b = new Builder('sternenwiese', 'Sternenwiese', 44, 42, STERN, 'baum', 18);
    b.open(22, 22, 18, 15).path([[22, 37], [22, 22], [22, 10]], 2).path([[8, 22], [36, 22]], 2).water(22, 15, 4.4, 2.6).water(11, 29, 2.6, 1.8);
    b.tall(10, 16, 4, 4).tall(34, 16, 4, 4).tall(33, 29, 5, 3).tall(14, 33, 4, 2.4).tall(12, 24, 2.6, 1.6);
    for (const [x, y] of [[16, 12], [28, 12], [7, 20], [37, 25], [18, 28], [26, 32]] as const) b.put('kristall', x, y); b.put('ballon', 24, 35, { label: 'Einsteigen', use: (s) => s.travel() }).put('stein-statue', 22, 11);
    b.spot('wal', 20, 18, 5, 3, async (s) => {
      if (s.flags.wal) return;
      await s.say(null, '', 'Im See spiegelt sich der Himmel. Und im Himmel schwimmt jemand.'); if (await s.ask('Walzer summt. Mitsummen?', ['Mitsummen', 'Zuhören']) !== 0) return;
      if (await s.meet('walzer', 50, 'Walzer taucht aus den Sternen auf!') === 'caught') { s.flags.wal = 1; await s.say(null, '', 'Er passt eigentlich in keine Tasche. Er kommt trotzdem mit.'); }
    });
    b.npc({ id: 'astro', who: 'lunor', name: 'Lunors Zwilling', x: 26, y: 25, wander: 2, talk: ['Ich bin Solur. Lunor schläft tagsüber, ich nachts. Wir kennen uns nur von Zetteln.', 'Hier oben leben die, die es sonst fast nirgends gibt.'] });
    b.item('truhe', 6, 25, 'goldschleife', 1, true).item('a', 38, 18, 'zucker', 3).item('b', 9, 34, 'torte', 3).berry(29, 26).berry(15, 19);
    b.wild(['tulpino', 10, 38, 42], ['gluehmster', 10, 38, 42], ['pfuetzli', 10, 38, 42], ['bastelwurm', 12, 38, 42], ['papierdrach', 6, 40, 44], ['lumotte', 12, 40, 44], ['kristallux', 12, 40, 44], ['kolibrand', 10, 40, 44], ['quallerina', 8, 40, 44], ['schattenschnurr', 12, 40, 44, 'nacht'], ['glockenbock', 8, 40, 44]);
    b.scatter(STERN.flowers, 90).scatter(['fels', 'busch'], 12, true); b.map.town = { x: 23.2, y: 36.5, map: [80, 14] }; out.push(b.done());
  }
  return out;
};
