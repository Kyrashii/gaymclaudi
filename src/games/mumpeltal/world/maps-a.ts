import { Builder, type GameMap } from './builder';
import { DORF, GILDE, INNEN, STRAND, WALD, WIESE, HANG } from './biomes';
import type { ItemId } from '../data/items';
import { STARTERS, type SpeciesId } from '../data/species';
import type { Story } from './story-api';
import { WISHES, granted } from './wishes';
import { BUTTONS } from './buttons';

/** Four walls, a floor and a mat that leads out again. */
export function room(id: string, name: string, w: number, h: number, back: [string, number, number], biome = INNEN) {
  const b = new Builder(id, name, w + 2, h + 4, biome, 'leer');
  b.rect(1, 1, w, 2, 'wand', false).rect(1, 3, w, h, 'holz');
  const c = (w + 2) / 2;
  b.rect(Math.floor(c) - 1, h + 2, 2, 1, 'teppich').exit(c - 1, h + 2.7, 2, 0.6, back[0], back[1], back[2], 's');
  return b;
}
/** Where one arrives in a room of this size. */
export const inside = (w: number, h: number): [number, number] => [(w + 2) / 2, h + 2.3];

/** Someone with a wish: asks once, reminds, and says thanks as soon as it can be granted. */
export const wish = (id: string, who: string, name: string, o: { before?: string[]; ask: string[]; again: string; thanks: string[]; gift: (s: Story) => Promise<void>; later: string[] }) => async (s: Story) => {
  const w = WISHES.find((x) => x.id === id)!, first = !s.flags[`w:${id}`];
  if (granted(s.flags, id)) return s.say(who, name, ...o.later);
  if (w.when && !w.when(s.flags)) return s.say(who, name, ...(o.before ?? ['…']));
  if (first) { await s.say(who, name, ...o.ask); await s.wish(id, 1); }
  if (!w.ready(s)) { if (!first) await s.say(who, name, o.again); return; }
  await s.say(who, name, ...o.thanks); await o.gift(s); await s.wish(id, 9);
};
/** Rewards of the button collector: from how many on, and what. */
const TRAY: [number, ItemId | 'knaeuel', number][] = [[3, 'kranz', 3], [6, 'seidenschleife', 3], [10, 'klee', 1], [15, 'zucker', 4], [20, 'goldschleife', 2], [BUTTONS, 'knaeuel', 1]];
const collector = async (s: Story) => {
  const P = (...l: string[]) => s.say('wander', 'Knopfsammlerin Perle', ...l), n = Object.keys(s.flags).filter((k) => k.startsWith('gk:')).length;
  if (!s.flags.perle) { s.flags.perle = 1; await P('Weißt du, warum es Knöpfingen heißt? Vor hundert Jahren ist hier ein Riese gestolpert. Alle Knöpfe ab!', `Vierundzwanzig goldene liegen noch irgendwo im Tal. Dein Mumpel riecht sie, wenn ihr nah genug seid. Lauf ihm einfach nach!`); }
  let given = false;
  for (;;) {
    const next = TRAY[s.flags.perle - 1]; if (!next || n < next[0]) { if (!next) return P('Alle vierundzwanzig! Jetzt muss ich nur noch den Riesen finden. Und seine Hose.'); if (!given) await P(n ? `${n} hast du schon! Bei ${next[0]} habe ich etwas für dich.` : 'Noch keinen? Geh abseits der Wege. Riesen stolpern selten auf der Straße.'); return; }
    given = true; await P(`${next[0]} Goldknöpfe! Wie sie blinken! Das hier hast du dir verdient.`);
    if (next[1] !== 'knaeuel') await s.give(next[1], next[2]); else { if (!(await s.yarn('gold'))) return P('Oh, du hast schon ein Knäuel dabei. Komm wieder, wenn es abgerollt ist. Dieses hier ist etwas Besonderes.'); await P('Goldgarn vom Riesen persönlich. Wer da wohl drin schläft?'); }
    s.flags.perle++; s.save();
  }
};

const healer = async (s: Story) => {
  await s.say('schwester', 'Schwester Minze', 'Willkommen in der Teestube! Setzt euch, ihr seht müde aus.');
  await s.heal();
  await s.say('schwester', 'Schwester Minze', 'So. Kakao für alle, und niemand hat gekleckert. Fast niemand.');
};
export function teestube(id: string, back: [string, number, number], extra?: (b: Builder) => void) {
  const b = room(id, 'Teestube', 11, 8, back);
  b.rect(4, 6, 5, 3, 'teppich').put('samowar', 5, 3).put('theke', 4, 4).put('theke', 7, 4).put('theke', 8, 4).put('kamin', 9, 2, { free: true }).put('pflanze', 1, 3).put('pflanze', 11, 3).put('tisch', 2, 7).put('hocker', 2, 8, { free: true }).put('tisch', 9, 7).put('hocker', 10, 8, { free: true }).put('bild', 2, 1, { free: true }).put('fenster', 8, 1, { free: true });
  b.npc({ id: 'minze', who: 'schwester', name: 'Schwester Minze', x: 6.5, y: 4.6, face: 's', talk: healer });
  b.map.things.push({ name: 'theke', x: 6, y: 5, w: 1, h: 1, ox: 0, solid: true, label: 'Ausruhen', use: healer }); b.map.solid[5 * b.map.w + 6] = 1;
  extra?.(b);
  return b.done();
}
export function laden(id: string, back: [string, number, number], stock: Parameters<Story['shop']>[0], line: string) {
  const b = room(id, 'Kramladen', 9, 7, back), sell = async (s: Story) => { await s.say('kraemer', 'Krämer Knut', line); await s.shop(stock); };
  b.put('regal', 1, 3).put('regal', 3, 3).put('regal', 8, 3).put('theke', 5, 5).put('theke', 6, 5).put('kiste', 1, 6).put('kiste', 2, 6).put('fass', 9, 6).put('bild', 6, 1, { free: true });
  b.map.things.push({ name: 'theke', x: 7, y: 5, w: 1, h: 1, ox: 0, solid: true, label: 'Einkaufen', use: sell }); b.map.solid[5 * b.map.w + 7] = 1;
  return b.npc({ id: 'knut', who: 'kraemer', name: 'Krämer Knut', x: 6.5, y: 4.4, face: 's', talk: sell }).done();
}

const strongAgainst: Record<string, SpeciesId> = { tulpino: 'gluehmster', gluehmster: 'pfuetzli', pfuetzli: 'tulpino' };
/** Your friend picks the one that has the upper hand over yours. */
export const rival = (s: Story, stage: 0 | 1 | 2): SpeciesId => {
  const mine = STARTERS[s.flags.starter ? s.flags.starter - 1 : 0], his = strongAgainst[mine];
  return ({ tulpino: ['tulpino', 'schlummertulp', 'morphelia'], gluehmster: ['gluehmster', 'schmorster', 'kaminster'], pfuetzli: ['pfuetzli', 'tuempelo', 'flutpotam'] } as Record<string, SpeciesId[]>)[his][stage];
};

export const mapsA = (): GameMap[] => {
  const out: GameMap[] = [];

  /* ------------------------------------------------ Knöpfingen */
  {
    const b = new Builder('knoepfingen', 'Knöpfingen', 36, 40, DORF, 'baum', 2);
    b.open(18, 19, 14.5, 13).path([[18, 0], [18, 39]]).path([[0, 19], [18, 19]]).open(18, 19, 4.6, 3.8, 'pflaster');
    b.house('haus-rot', 7, 9, 'zuhause', ...inside(9, 7)).path([[9, 13], [13, 17], [18, 19]]);
    b.house('labor', 22, 8, 'labor', ...inside(11, 8)).path([[25, 12], [22, 16], [18, 19]]);
    b.house('haus-blau', 6, 22, 'jontes-haus', ...inside(8, 6)).path([[8, 26], [13, 23], [18, 20]]);
    b.house('haus-gelb', 25, 22, 'omas-haus', ...inside(8, 6)).path([[27, 26], [23, 24], [18, 20]]);
    b.put('brunnen', 17, 18).put('laterne', 14, 15).put('laterne', 21, 15).put('laterne', 14, 22).put('laterne', 21, 22).put('bank', 12, 18).put('bank', 22, 18);
    b.put('ballon', 28, 17, { label: 'Einsteigen', use: (s) => s.travel() });
    b.sign(20, 5, 'Knöpfingen', 'Hier ist die Welt noch zugeknöpft.', 'Norden: Klatschmohnweg und Butterbach').sign(3, 21, 'Mumpelwiese', 'Hier wohnen alle Mumpel, die gerade nicht mit dir unterwegs sind.');
    for (const [x, y] of [[5, 15], [6, 15], [7, 15], [29, 14], [30, 14]] as const) b.put('zaun', x, y);
    b.npc({ id: 'opa', who: 'opa', name: 'Opa Zwirn', x: 13, y: 20.5, face: 's', talk: async (s) => {
      if (s.flags.rivale1 && !granted(s.flags, 'post')) return wish('post', 'opa', 'Opa Zwirn', {
        ask: ['Du gehst in die Berge? Bis ganz nach oben?', 'Dort wohnt Hilde. Wir haben als Kinder zusammen Schlitten gebaut. Dann zog sie weg, und ich hab mich nie getraut zu schreiben.', 'Jetzt hab ich mich getraut. Nimmst du den Brief mit?'], again: 'Der Brief ist für Hilde in Flockenau. Ich hab sechzig Jahre gewartet. Auf den einen Tag kommt es nicht an.',
        thanks: ['Sie hat geantwortet?! Lies du vor, meine Brille ist beschlagen.', '„Lieber Zwirn, der Schlitten steht noch hier. Ich bringe ihn mit. Koch schon mal Kakao. Deine Hilde.“', 'Entschuldige. Ich muss … Tassen spülen. Sehr viele Tassen.'], gift: async (q) => { await q.give('gloeckchen'); await q.give('knoepfe', 500); }, later: [] })(s);
      await s.say('opa', 'Opa Zwirn', s.flags.walzer ? 'Hör nur! Das Schlaflied ist wieder da. Heute Nacht schlafe ich wie ein Kissen.' : 'Die große Spieluhr oben im Moor ist verstummt. Seit ich denken kann, hat sie jeden Abend gespielt.', s.flags.walzer ? 'Und das verdanken wir dir.' : 'Ohne ihr Lied sind die Mumpel ganz zappelig. Und ich auch.');
    } });
    b.npc({ id: 'perle', who: 'wander', name: 'Knopfsammlerin Perle', x: 22, y: 27.5, face: 's', talk: collector });
    b.npc({ id: 'hilde', who: 'oma', name: 'Oma Hilde', x: 11.5, y: 20.5, face: 'o', when: (f) => f['w:post'] === 9 && f['w:hilde'] === 9, talk: ['Der Schlitten steht hinterm Haus. Zwirn sagt, wir sind zu alt dafür.', 'Heute Nacht, wenn alle schlafen, fahren wir trotzdem.'] });
    b.npc({ id: 'lotta', who: 'kind-b', name: 'Lotta', x: 23, y: 21, wander: 2, talk: ['Wenn du kurz vor dem Treffer auf den Ring tippst, landet er im Takt!', 'Dann tut es doppelt so gut. Also, fast doppelt.'] });
    b.npc({ id: 'bauer', who: 'bauer', name: 'Bauer Pflock', x: 10, y: 29, wander: 2, when: (f) => !!f.starter, talk: ['Wilde Mumpel sitzen im hohen Gras. Manche laufen weg, manche laufen auf dich zu.', 'Mach sie erst ein bisschen müde, dann hält die Schleife besser. Eine Waldbeere hilft auch.'] });
    b.exit(16, 0, 4, 0.7, 'mohnweg', 18, 54, 'n', { when: (f) => !!f.rivale1, no: ['Halt, nicht ohne ein Mumpel an deiner Seite!', 'Fenja wartet in ihrem Labor auf dich. Das grüne Dach.'] });
    b.exit(0, 17, 0.7, 4, 'mumpelwiese', 28, 12, 'w', { when: (f) => !!f.starter, no: ['Die Mumpelwiese ist noch leer. Fenja hat bestimmt eine Idee.'] });
    b.exit(16, 39.3, 4, 0.7, 'festwiese', 14, 2.6, 's', { when: (f) => !!f.walzer, no: ['Auf der Festwiese wird noch aufgebaut.', '„Eröffnung, sobald die Spieluhr wieder spielt!“'] });
    b.item('keks', 31, 24, 'keks', 2).item('knopf', 5, 28, 'knoepfe', 60);
    b.scatter(DORF.flowers, 46).scatter(['busch'], 8, true); b.map.town = { x: 18, y: 23, map: [34, 86] };
    out.push(b.done());
  }
  {
    const b = room('zuhause', 'Dein Zuhause', 9, 7, ['knoepfingen', 9, 13]);
    b.rect(3, 6, 5, 3, 'teppich').put('bett', 1, 3, { label: 'Hinlegen', use: async (s) => { await s.say(null, '', 'Nur fünf Minuten …'); await s.heal(); await s.say(null, '', 'Herrlich. Alle sind ausgeruht.'); } }).put('regal', 3, 3).put('kamin', 6, 2, { free: true }).put('tisch', 8, 6).put('pflanze', 9, 3).put('fenster', 5, 1, { free: true }).put('bild', 2, 1, { free: true });
    b.npc({ id: 'oma', who: 'oma', name: 'Oma Garnett', x: 7.2, y: 5.2, face: 's', talk: async (s) => {
      if (!s.flags.starter) await s.say('oma', 'Oma Garnett', 'Guten Morgen, mein Schatz! Hast du auch so schlecht geschlafen?', 'Die Spieluhr hat gestern Abend nicht gespielt. Zum ersten Mal seit hundert Jahren!', 'Fenja hat schon nach dir gefragt. Ihr Labor ist das Haus mit dem grünen Dach.');
      else { await s.say('oma', 'Oma Garnett', 'Da bist du ja! Und so nette Freunde hast du dabei. Kommt, es gibt Suppe.'); await s.heal(); await s.say('oma', 'Oma Garnett', 'Zieht euch warm an. Und schreib mal!'); }
    } });
    b.map.onEnter = async (s) => {
      if (s.flags.start) return;
      s.flags.start = 1;
      await s.say(null, '', 'Irgendwo im Mumpeltal fällt ein Kissen aus dem Bett.');
      await s.say('oma', 'Oma Garnett', `${s.player}! Bist du wach? Komm mal her, es ist etwas passiert.`);
    };
    out.push(b.done());
  }
  {
    const b = room('labor', 'Fenjas Labor', 11, 8, ['knoepfingen', 25, 12]);
    b.put('regal', 1, 3).put('regal', 3, 3).put('regal', 9, 3).put('pflanze', 11, 5).put('pflanze', 1, 6).put('tisch', 9, 8).put('fenster', 6, 1, { free: true }).put('bild', 8, 1, { free: true }).rect(4, 6, 5, 3, 'teppich');
    b.npc({ id: 'fenja', who: 'fenja', name: 'Tante Fenja', x: 6.5, y: 4.6, face: 's', talk: async (s) => {
      const F = (...l: string[]) => s.say('fenja', 'Tante Fenja', ...l);
      // Each part stands alone, because a closed tab may cut in anywhere.
      if (!s.flags.starter) {
        await F(`${s.player}! Gut, dass du da bist.`, 'Du weißt ja: Im Mumpeltal leben die Mumpel. Kleine Wesen, große Persönlichkeit.', 'Abends singt ihnen die Spieluhr ein Schlaflied. Gestern blieb sie stumm, und jetzt sind alle ganz durcheinander.', 'Ich möchte, dass du hinaufgehst und nachsiehst, was los ist. Aber nicht allein!');
        const id = await s.starter();
        s.flags.starter = STARTERS.indexOf(id) + 1; s.refresh();
        await s.receive(id, 5); s.save();
      }
      if (!s.flags.buch) {
        await F('Ihr zwei seht jetzt schon aus wie beste Freunde.', 'Hier sind Schleifen. Bindest du einem wilden Mumpel eine um und es behält sie an, will es mit dir gehen.');
        await s.give('schleife', 8); await s.give('beere', 3);
        await F('Und dieses Buch füllt sich von selbst mit jedem Mumpel, das du triffst. Fünfzig soll es geben. Ich habe elf gesehen.');
        s.flags.buch = 1; s.save();
      }
      if (!s.flags.rivale1) {
        await s.say('jonte', 'Jonte', 'Warte! Ich will auch!'); await s.walk('jonte', 7.5, 6.5); s.face('jonte', 'w');
        const his = rival(s, 0);
        await s.say('jonte', 'Jonte', 'Fenja hat mir auch eins gegeben. Wir haben uns sofort verstanden. Es hat mein Brötchen gegessen.', 'Los, ein Übungskampf! Wer verliert, trägt den Proviant.');
        await s.fight('rivale1', 'Jonte', 'jonte', { team: [[his, 5]], wit: 0.1, prize: 80, before: [], lost: 'Uff. Na gut, ich trage den Proviant. Essen wollte ich ihn sowieso.', after: [] });
        s.flags.rivale1 = 1;
        await F('Wunderbar! Verloren wird übrigens nicht umsonst: Alle lernen dabei etwas.', 'Geht nach Norden, über den Klatschmohnweg nach Butterbach. Die Klanghüterin dort kennt die Spieluhr am besten.');
        await s.say('jonte', 'Jonte', 'Ich lauf schon mal vor! Also, erst frühstücken. Dann vor.'); s.refresh(); s.save();
      } else if (s.flags.walzer) {
        const n = Object.keys(s.flags).filter((k) => k.startsWith('hab:')).length;
        await F(`Dein Buch hat schon ${n} von 50 Einträgen.`);
        if (n >= 25 && !s.flags.preis25) { s.flags.preis25 = 1; await F('Die Hälfte! Das muss belohnt werden.'); await s.give('lupe', 1); await s.give('zucker', 3); }
        else if (n >= 50 && !s.flags.preis50) { s.flags.preis50 = 1; await F('Alle fünfzig. Ich … ich brauche kurz ein Taschentuch.', 'Du bist jetzt die größte Mumpelkundige im ganzen Tal. Und das im Schlafanzug, damals.'); await s.give('goldschleife', 5); await s.give('zucker', 10); }
        else await F('Manche Mumpel zeigen sich nur nachts, manche nur oben auf der Sternenwiese. Der Ballon fliegt jetzt auch dorthin.');
      } else await F('Die Klanghüterin in Butterbach heißt Rosalie. Einfach nach Norden, immer dem Mohn nach.', 'Wenn deine Freunde müde sind: Jede Teestube hilft kostenlos.');
    } });
    b.npc({ id: 'jonte', who: 'jonte', name: 'Jonte', x: 10, y: 9, face: 'n', when: (f) => !f.rivale1, talk: ['Fenja zuerst! Ich hab noch halb den Mund voll.'] });
    out.push(b.done());
  }
  {
    const b = room('jontes-haus', 'Bei Jonte', 8, 6, ['knoepfingen', 8, 26]);
    b.put('bett', 1, 3).put('tisch', 4, 5).put('regal', 6, 3).put('pflanze', 8, 3).put('hocker', 3, 6, { free: true });
    b.npc({ id: 'papa', who: 'bauer', name: 'Jontes Papa', x: 6, y: 6.5, wander: 1, talk: async (s) => { await s.say('bauer', 'Jontes Papa', 'Jonte ist unterwegs. Der Kühlschrank ist leer, daran merkt man das.'); if (!s.flags.papa && s.flags.starter) { s.flags.papa = 1; await s.say('bauer', 'Jontes Papa', 'Die hier hat er übersehen. Nimm du sie.'); await s.give('keks', 3); } } });
    out.push(b.done());
  }
  {
    const b = room('omas-haus', 'Bei Tante Trude', 8, 6, ['knoepfingen', 27, 26]);
    b.put('kamin', 4, 2, { free: true }).put('regal', 1, 3).put('tisch', 6, 5).put('pflanze', 8, 3).rect(3, 5, 3, 2, 'teppich');
    b.npc({ id: 'trude', who: 'dame', name: 'Tante Trude', x: 3, y: 6, face: 's', talk: async (s) => {
      await wish('trude', 'dame', 'Tante Trude', { ask: ['Ich hätte so gern noch einmal ein Zirpel gehört. Als Kind hatte ich eins im Garten. Drei Töne konnte es, alle schief.'], again: 'Zirpel sitzen gern am Klatschmohnweg im hohen Gras.', thanks: ['Oh! Da ist ja eins! Hör nur, dieselben drei Töne!', 'Nimm das. Es hat mir immer Glück gebracht.'], gift: (q) => q.give('klee'), later: ['Es summt mir jeden Abend etwas vor. Schief, aber von Herzen.'] })(s);
    } });
    out.push(b.done());
  }
  {
    const b = new Builder('mumpelwiese', 'Mumpelwiese', 30, 29, DORF, 'baum', 5);
    b.open(15, 14, 12.5, 11.4).path([[29, 12], [20, 12]]).water(8, 8, 3.4, 2.2).put('seerose', 7, 8).put('seerose', 9, 7);
    b.put('bank', 20, 9).put('laterne', 23, 9).put('fass', 24, 14).put('baum-rosa', 14, 6).put('baum-rosa', 5, 15);
    b.map.onEnter = async (s) => { await s.yarn('look'); };
    b.put('fx-knaeuel', 13, 14, { free: true, when: (f) => !!f.wolleda, label: 'Aufheben', use: async (s) => { await s.yarn('take'); } });
    b.npc({ id: 'masche', who: 'oma', name: 'Oma Masche', x: 21, y: 14.5, face: 'w', talk: async (s) => {
      const M = (...l: string[]) => s.say('oma', 'Oma Masche', ...l);
      const home = async () => {
        await M('Hübsch ist es hier, nicht wahr? Aber ein bisschen leer.', 'Ich habe aufgeräumt und eine Decke gefunden. Und eine Schaukel! Die ist nichts mehr für meine Hüfte.', 'Such du ihr einen schönen Platz. Ab heute ist das deine Wiese!', 'Leg Leckereien auf die Decke, dann kommen wilde Mumpel zu Besuch. Manche wollen gar nicht mehr weg.');
        s.flags.heim = 1; await s.heim();
      };
      if (s.flags.masche && !s.flags.heim) return home();
      if (s.flags.masche) return M('Na, wer war heute zu Besuch? Je mehr verschiedene Gäste, desto dicker wird der Möbelkatalog.', 'Jedes Mumpel mag etwas anderes. Die mit den Schwimmflossen muss man nicht lange zum Planschbecken bitten.', 'Wenn hier zwei Mumpel wohnen, kuscheln sie. Und wo gekuschelt wird, bleibt Wolle liegen. Schau öfter mal vorbei!', 'Trag das Knäuel spazieren, bis es abgerollt ist. Was herauskommt, hat das Beste von beiden Eltern.', 'Und wirf ruhig den Ball! Sie lieben das. Wer dich sehr gern hat, hält im Kampf für dich durch.');
      await M('Weißt du, woher kleine Mumpel kommen? Aus Wolle!', 'Wenn große Mumpel lange kuscheln, verfilzt ihr Fell zu einem Knäuel. Mittendrin schläft jemand.', 'Man muss es nur weit genug rollen. Das hier hat gestern noch gekichert. Nimm es mit!');
      if (await s.yarn('first')) s.flags.masche = 1; if (s.flags.masche) await home();
    } });
    b.put('mb-briefkasten', 25, 9, { when: (f) => !!f.heim, label: 'Post holen', use: async (s) => { await s.post(); } });
    b.sign(24, 10, 'Mumpelwiese', 'Bitte streicheln!'); b.exit(29.3, 10, 0.7, 4, 'knoepfingen', 1.8, 19, 'o'); b.scatter(DORF.flowers, 60);
    out.push(b.done());
  }

  /* ------------------------------------------------ Klatschmohnweg */
  {
    const b = new Builder('mohnweg', 'Klatschmohnweg', 36, 56, { ...WIESE, flowers: ['blume-rot', 'blume-rot', 'blume-rot', 'blume-gelb'] }, 'baum', 3);
    b.path([[18, 55], [18, 46], [11, 40], [11, 32], [22, 27], [25, 19], [18, 12], [18, 0]]);
    b.open(18, 48, 8, 5).open(11, 37, 8, 7).open(23, 27, 9, 6).open(24, 17, 7, 6).open(17, 8, 7, 5).open(29, 38, 4, 5).path([[14, 39], [29, 39]], 1, 'wiese');
    b.tall(24, 49, 4, 3).tall(6, 36, 3, 5).tall(28, 26, 3.6, 4).tall(15, 25, 3, 2.4).tall(28, 15, 2.6, 4).tall(11, 8, 3, 3).water(29, 37, 1.8, 1.4);
    b.sign(20, 52, 'Klatschmohnweg', 'Bitte nicht klatschen, der Mohn erschrickt.').berry(12, 47).berry(24, 10).berry(17, 34);
    b.item('schleife', 5, 41, 'schleife', 3).item('keks', 31, 29, 'keks', 2).item('truhe', 30, 41, 'samtschleife', 3, true).item('zucker', 22, 6, 'beere', 3);
    b.npc({ id: 'tim', who: 'kind-a', name: 'Tim', x: 13.5, y: 40, face: 'w', trainer: { team: [['zwirp', 4]], prize: 40, sight: 4, before: ['Mein Zwirp kann einen Salto! Willst du sehen?'], lost: 'Der Salto kam zu spät.', after: ['Wir üben jetzt den doppelten Salto. Ohne Zuschauer.'] } });
    b.npc({ id: 'mila', who: 'kind-b', name: 'Mila', x: 19, y: 29.5, face: 'n', trainer: { team: [['pusteling', 5], ['raupion', 5]], prize: 55, sight: 3, before: ['Nicht pusten! Sonst fliegt es weg. Kämpfen ist okay.'], lost: 'Du hast ja doch gepustet!', after: ['Ich sammle alle wieder ein. Bin gleich fertig. Nächste Woche.'] } });
    b.npc({ id: 'wanda', who: 'wander', name: 'Wanda', x: 22, y: 14, face: 'o', trainer: { team: [['zirpel', 6], ['kuller', 6]], prize: 80, sight: 4, before: ['Ich wandere seit drei Tagen. Oder seit heute früh? Egal, Kampf!'], lost: 'Und ich habe nicht mal Blasen an den Füßen.', after: ['Jedes Element hat zwei, die es schlägt. Auf den Knöpfen siehst du einen Pfeil nach oben, wenn es passt.'] } });
    b.npc({ id: 'forscher', who: 'forscher', name: 'Doktor Halm', x: 16, y: 46, face: 'o', talk: ['Puste ist alles! Eine Attacke ohne Kosten bringt dir eine Puste zurück.', 'Große Attacken brauchen drei oder vier. Wer spart, kann später staunen.'] });
    b.wild(['zwirp', 30, 2, 5], ['pusteling', 28, 3, 5], ['raupion', 20, 3, 5], ['zirpel', 18, 3, 6], ['kuller', 10, 4, 6], ['flauderling', 24, 4, 6, 'nacht']);
    b.exit(16, 55.3, 4, 0.7, 'knoepfingen', 18, 1.8, 's').exit(16, 0, 4, 0.7, 'butterbach', 20, 39.6, 'n'); b.scatter(b.map.biome.flowers, 150).scatter(['busch', 'fels'], 12, true);
    out.push(b.done());
  }

  /* ------------------------------------------------ Butterbach */
  {
    const b = new Builder('butterbach', 'Butterbach', 42, 42, DORF, 'baum', 4);
    b.open(21, 23, 17, 14).river([[41, 8], [30, 12], [16, 12], [8, 14], [0, 13]], 3).open(12, 6, 8, 4).path([[20, 41], [20, 0]]).path([[41, 24], [20, 24]]).path([[20, 8], [12, 8]]).open(20, 24, 4, 3, 'pflaster');
    b.house('teestube', 11, 17, 'teestube-1', ...inside(11, 8)).path([[13, 21], [17, 23], [20, 24]]).house('laden', 25, 17, 'laden-1', ...inside(9, 7)).path([[27, 21], [24, 23], [20, 24]]);
    b.house('gilde-bluete', 9, 26, 'gilde-1', 8.5, 24.3, { when: (f) => !!f.muehle, no: ['An der Tür hängt ein Zettel:', '„Bin an der Mühle. Sie klappert nicht mehr! Rosalie“'] }).path([[12, 31], [17, 28], [20, 25]]);
    b.house('haus-gelb', 27, 27, 'haus-butter', ...inside(8, 6)).path([[29, 31], [24, 28], [20, 25]]).put('muehle', 9, 4).put('stoepsel', 13, 6, { when: (f) => !f.muehle });
    b.put('ballon', 33, 21, { label: 'Einsteigen', use: (s) => s.travel() }).put('laterne', 17, 20).put('laterne', 23, 20).put('laterne', 17, 27).put('stand', 23, 25).put('brunnen', 34, 28);
    b.sign(22, 37, 'Butterbach', 'Nicht im Bach baden, er rutscht.').sign(22, 5, 'Norden: Raschelwald', 'Achtung, Dornen!');
    b.put('dornen', 19, 3, { id: 'dornen-1', when: (f) => !f['dornen-1'], label: 'Schneiden', use: (s) => cut(s, 'dornen-1') }).put('dornen', 20, 3, { id: 'dornen-1', when: (f) => !f['dornen-1'], label: 'Schneiden', use: (s) => cut(s, 'dornen-1') });
    b.rect(16, 3, 3, 1, null, false).rect(21, 3, 4, 1, null, false);
    b.npc({ id: 'rosalie-m', who: 'rosalie', name: 'Rosalie', x: 15.5, y: 9, face: 'w', when: (f) => !f.muehle, talk: ['Ich bin Rosalie, die Klanghüterin. Und der da stiehlt mir das Klappern!', 'Meine Mumpel sind drinnen in der Gilde. Kannst du mir helfen?'] });
    b.npc({ id: 'treter1', who: 'treter-a', name: 'Leisetreter', x: 13.5, y: 8, face: 'o', when: (f) => !f.muehle, trainer: { team: [['flauderling', 7], ['soeckchen', 7]], prize: 120, sight: 0, wit: 0.3, before: ['Pst! Hier wird entklappert.', 'Ruhe & Co. saugt im ganzen Tal die Geräusche ab. Anordnung von ganz oben.', 'Auf Zehenspitzen, zum Angriff!'], lost: 'Nicht so laut verlieren, bitte!', after: [], won: async (s) => {
      await s.say('treter-a', 'Leisetreter', 'Die Direktorin wird davon hören! Also, lesen. Wir schreiben nur Zettel.'); await s.fade(true); s.flags.muehle = 1; s.refresh(); s.sound('muehle'); await s.fade(false);
      await s.say('rosalie', 'Rosalie', 'Sie klappert wieder! Klipp, klapp, das schönste Geräusch von Butterbach.', 'Ruhe & Co. also. Die haben bestimmt auch die Spieluhr auf dem Gewissen.', 'Komm in meine Gilde. Wenn du mich schlägst, vertraue ich dir meinen Ton an. Ohne die vier Töne geht der Turm nicht auf.');
    } } });
    b.npc({ id: 'muellerin', who: 'dame', name: 'Müllerin Mehlinde', x: 26, y: 24.5, wander: 2, talk: async (s) => {
      if (s.flags.muffin) return wish('beeren', 'dame', 'Müllerin Mehlinde', { ask: ['Jetzt, wo die Mühle klappert, backe ich den großen Beerenkuchen. Nach Uromas Rezept!', 'Nur stehen im Rezept sechs Waldbeeren, und ich habe … null.'], again: 'Sechs Waldbeeren! Die Büsche stehen überall an den Wegen.', thanks: ['Eins, zwei … sechs! Und keine angeknabbert. Fast keine.', 'Ofen auf, Kuchen rein, Kuchen raus. Die Hälfte ist für dich.'], gift: async (q) => { q.take('beere', 6); await q.give('torte', 2); await q.give('kuchen', 3); }, later: ['Klipp, klapp! Das Rezept steht jetzt an der Mühlenwand. Mit Beerenflecken.'] })(s);
      await s.say('dame', 'Müllerin Mehlinde', s.flags.muehle ? 'Klipp, klapp! Frische Muffins gibt es beim Knut.' : 'Wie soll ich backen, wenn die Mühle schweigt? Ich hör ja gar nicht, wann das Mehl fertig ist.'); if (s.flags.muehle) { s.flags.muffin = 1; await s.give('kuchen', 2); }
    } });
    b.put('fx-ding-ruebe', 36, 29, { free: true, when: (f) => !!f['w:schnee'] && !f['ding:ruebe'], label: 'Aufheben', use: (s) => part(s, 'ruebe', 'Eine Rübe', 'Krumm, orange, perfekt für ein Gesicht.') });
    b.npc({ id: 'junge', who: 'kind-a', name: 'Henner', x: 16, y: 33, wander: 2, talk: wish('teddy', 'kind-a', 'Henner', { before: ['Mumpel an der Spitze deines Teams laufen hinter dir her. Meins ist zu schnell. Ich laufe hinter ihm her.'], ask: ['Ich brauch keinen Teddy mehr. Ich bin schon sieben.', 'Aber Brummi braucht MICH. Und Brummi ist im Raschelwald, bei den Pilzen. Ganz allein. Im Dunkeln.'], again: 'Brummi hat Angst vor Eulen. Und ich, also, ich auch.', thanks: ['BRUMMI! Er sagt, er hatte überhaupt keine Angst. Er hat nur ein bisschen gezittert.', 'Das hier hab ich gefunden. Brummi sagt, du sollst es haben.'], gift: async (s) => { await s.give('feder'); await s.give('zucker', 1); }, later: ['Brummi und ich gehen nie mehr allein in den Wald. Nur noch zu zweit.'] }) });
    b.exit(18, 41.3, 4, 0.7, 'mohnweg', 18, 1.8, 's').exit(18, 0, 4, 0.7, 'raschelwald', 22, 54.6, 'n').exit(41.3, 22, 0.7, 4, 'sonnenhang', 1.8, 18, 'o');
    b.item('tee', 7, 24, 'tee', 2).item('truhe', 6, 8, 'keks', 5, true).berry(35, 31).berry(33, 33); b.scatter(DORF.flowers, 60).scatter(['busch'], 10, true); b.map.town = { x: 33.5, y: 23.5, map: [30, 68] };
    out.push(b.done());
  }
  out.push(teestube('teestube-1', ['butterbach', 13, 21], (b) => b.npc({ id: 'gast', who: 'opa', name: 'Opa Lauch', x: 3, y: 9.4, face: 'n', talk: ['Wenn du verlierst, wachst ihr in der letzten Teestube wieder auf. Der Kakao steht dann schon da.'] })));
  out.push(laden('laden-1', ['butterbach', 27, 21], ['schleife', 'keks', 'tee', 'beere', 'honig', 'samtschleife'], 'Knöpfe her, Kram hin! So läuft das hier.'));
  {
    const b = room('haus-butter', 'Haus der Bäckerin', 8, 6, ['butterbach', 29, 31]);
    b.put('kamin', 4, 2, { free: true }).put('tisch', 2, 6).put('fass', 8, 3).put('kiste', 1, 3).put('regal', 6, 3);
    b.npc({ id: 'baeckerin', who: 'kraemer', name: 'Bäcker Krume', x: 6, y: 6, face: 's', talk: wish('krume', 'kraemer', 'Bäcker Krume', { ask: ['Mein Ofen ist aus. Hätte ich doch jemanden mit richtig viel Glut!'], again: 'Am Sonnenhang schwirren tagsüber so kleine Glutvögel. Einer davon würde reichen!', thanks: ['Was für ein Feuer! Einmal pusten, und er brennt bis Ostern.'], gift: (s) => s.give('kuchen', 4), later: ['Der Ofen läuft wie geschmiert. Manchmal kommt ein Glutvogel vorbei und guckt, ob alles knusprig ist.'] }) });
    out.push(b.done());
  }
  {
    // Hedge guild: two colours of gates that always swap together.
    const b = new Builder('gilde-1', 'Gilde der Blüte', 17, 27, GILDE, 'leer');
    b.rect(1, 1, 15, 2, 'wand', false).rect(1, 3, 15, 22, 'wiese').rect(1, 18, 15, 1, 'wand', false).rect(1, 12, 15, 1, 'wand', false).rect(1, 7, 15, 1, 'wand', false).rect(8, 13, 1, 5, 'wand', false).rect(7, 25, 3, 1, 'teppich');
    for (const [x, y] of [[4, 18], [5, 18], [11, 18], [12, 18], [4, 12], [5, 12], [11, 12], [12, 12], [8, 7]] as const) b.rect(x, y, 1, 1, 'wiese');
    b.gate('a', [4, 18], [5, 18], [11, 12], [12, 12]).gate('b', [11, 18], [12, 18], [4, 12], [5, 12], [8, 7]).lever(8, 21).lever(2, 15).lever(14, 16);
    b.path([[8.5, 3], [8.5, 7]], 1, 'weg', 0).exit(7, 25.6, 3, 0.6, 'butterbach', 12, 31, 's');
    b.npc({ id: 'gaertner', who: 'dame', name: 'Gärtnerin Iris', x: 11.5, y: 15, face: 's', trainer: { team: [['tulpino', 8], ['pusteling', 8]], prize: 90, sight: 2, wit: 0.4, before: ['Hier geht es nicht weiter. Aber ein Kampf ist auch hübsch!'], lost: 'Verblüht!', after: ['Der linke Weg ist der richtige. Ups. Das sollte ich nicht sagen.'] } });
    b.npc({ id: 'gaertner2', who: 'bauer', name: 'Gärtner Lutz', x: 5.5, y: 10, face: 's', trainer: { team: [['mooslamm', 9]], prize: 100, sight: 2, wit: 0.4, before: ['Mein Mooslamm hat heute noch niemanden umgerannt.'], lost: 'Es hat sich hingelegt. Zum Wachsen.', after: ['Rosalie steht gleich da oben. Kopf hoch!'] } });
    b.npc({ id: 'rosalie', who: 'rosalie', name: 'Rosalie', x: 8.5, y: 4.5, face: 's', trainer: { team: [['raupion', 9], ['mooslamm', 10], ['schlummertulp', 12]], prize: 400, potions: 1, wit: 0.7, boss: true, sight: 0, before: ['Schön, dass du durch die Hecken gefunden hast.', 'Meine Mumpel wachsen langsam, aber sie wachsen dir über den Kopf. Bereit?'], lost: 'Was für ein Frühling! Ich gebe mich geschlagen.', after: ['Der Raschelwald liegt gleich hinter den Dornen. Schneid sie ruhig, sie wachsen nach.'], won: async (s) => { await s.note(1, 'das C der Blüte'); s.flags.note1 = 1; await s.say('rosalie', 'Rosalie', 'Und hier, meine Gartenschere. Im Norden versperren Dornen den Weg in den Raschelwald.'); await s.give('schere'); await s.say('rosalie', 'Rosalie', 'Der nächste Klanghüter wohnt am Meer: Kapitän Priel in Möwenmund. Er redet viel. Das ist gerade sehr viel wert.'); } } });
    b.item('klee', 14, 14, 'samtschleife', 2, true); b.put('blume-rot', 2, 4, { free: true }).put('blume-gelb', 14, 4, { free: true }).put('blume-rot', 13, 5, { free: true }).put('blume-weiss', 3, 6, { free: true }).put('busch', 2, 9).put('busch', 14, 9).put('busch', 2, 23).put('busch', 14, 23);
    out.push(b.done());
  }

  /* ------------------------------------------------ Sonnenhang: a side trip */
  {
    const b = new Builder('sonnenhang', 'Sonnenhang', 40, 34, HANG, 'baum', 6);
    b.path([[0, 18], [12, 18], [19, 10], [30, 10]]).path([[12, 18], [22, 25], [33, 25]]).open(11, 18, 8, 6).open(22, 9, 9, 6).open(31, 11, 6, 5).open(26, 25, 11, 6);
    b.tall(12, 13, 4, 2.4).tall(20, 6, 4, 2.6).tall(33, 14, 3, 3).tall(20, 29, 4, 2.4).tall(32, 28, 4, 2.4).water(27, 21, 2.4, 1.6);
    b.put('dornen', 34, 9, { when: (f) => !f['dornen-2'], label: 'Schneiden', use: (s) => cut(s, 'dornen-2') }).item('truhe', 35, 9, 'feder', 1, true).rect(33, 8, 1, 4, null, false).rect(34, 8, 3, 1, null, false).rect(34, 10, 3, 1, null, false).rect(33, 9, 1, 1, null);
    b.npc({ id: 'drachen', who: 'kind-a', name: 'Pepe', x: 29, y: 24.5, face: 'w', trainer: { team: [['bastelwurm', 10], ['zwirp', 10]], prize: 110, sight: 4, wit: 0.3, before: ['Vorsicht, Schnur! Mein Drachen ist selbst gebastelt!'], lost: 'Riss im Papier. Kein Problem, hab Kleister.', after: ['Bastelwürmer findest du hier am Hang. Selten, aber bunt.'] } });
    b.npc({ id: 'hirte', who: 'wander', name: 'Hirtin Heide', x: 17, y: 14, face: 's', trainer: { team: [['mooslamm', 10], ['bimmelzick', 11]], prize: 120, sight: 4, wit: 0.3, before: ['Bimmel, bimmel! Das heißt: Kampf.'], lost: 'Bimmel. Das heißt: Schade.', after: [], then: wish('schluessel', 'wander', 'Hirtin Heide', { ask: ['Nachts kommen hier die Munkel heraus. Sie wissen genau, wo mein Schlüssel liegt, sagen aber nichts.', 'Mir jedenfalls. Wenn du dich mit einem anfreundest, verrät es dir bestimmt, was es weiß.'], again: 'Unten am Hang, beim einsamen Busch, da tuscheln sie immer.', thanks: ['Mein Schlüssel! Seit drei Wochen steige ich durchs Fenster ein. Die Mooslämmer lachen schon.', 'Den hier habe ich im Heu gefunden. Er glitzert, wenn man ihn poliert.'], gift: (s) => s.give('kiesel'), later: ['Ich hab den Schlüssel jetzt an die größte Glocke gebunden. Den hört man bis Butterbach.'] }) } });
    b.put('busch', 27, 27, { when: (f) => f['w:schluessel'] === 1, label: 'Suchen', use: async (s) => {
      if (!s.has('munkel') && !s.has('schattenschnurr')) return s.read('Unter dem Busch tuschelt etwas. Du verstehst kein Wort.', 'Ein Munkel wüsste, was das heißt. Sie kommen nachts heraus.');
      await s.read('Dein Munkel tuschelt mit den Schatten unter dem Busch. Es wird gekichert.', 'Dann schiebt eine kleine dunkle Pfote etwas ins Licht.'); await s.find('schluessel', 'Heides Schlüssel', 'Warm, als hätte jemand darauf geschlafen.'); await s.wish('schluessel', 2);
    } });
    b.item('honig', 36, 24, 'honig').item('beeren', 20, 4, 'beere', 5).berry(8, 22).berry(24, 28).sign(4, 16, 'Sonnenhang', 'Hier scheint die Sonne etwas länger, weil es so schön ist.');
    b.wild(['mooslamm', 26, 8, 11], ['bastelwurm', 9, 9, 12], ['tulpino', 4, 9, 11], ['bimmelzick', 18, 9, 12], ['zirpel', 18, 7, 10], ['loewenzahm', 2, 22, 22], ['kohlibri', 8, 9, 11, 'tag'], ['munkel', 30, 9, 12, 'nacht']);
    b.exit(0, 16, 0.7, 4, 'butterbach', 40.2, 24, 'w'); b.scatter(HANG.flowers, 80).scatter(['busch', 'fels'], 12, true); out.push(b.done());
  }

  /* ------------------------------------------------ Raschelwald */
  {
    const b = new Builder('raschelwald', 'Raschelwald', 44, 56, WALD, 'baum', 8);
    b.path([[22, 55], [22, 48], [10, 44], [10, 34], [22, 32], [34, 30], [34, 18], [22, 14], [22, 0]]).path([[22, 48], [34, 45], [36, 38]]).path([[10, 34], [8, 24], [15, 18], [22, 20]]);
    b.open(22, 48, 7, 4).open(10, 40, 6, 6).open(36, 40, 5, 5).open(22, 32, 6, 4).open(34, 25, 5, 7).open(9, 24, 6, 6).open(20, 17, 7, 4).open(22, 6, 7, 4);
    b.tall(27, 47, 4, 2.6).tall(5, 40, 2.6, 4).tall(37, 43, 3, 2.4).tall(18, 34, 3.4, 2.2).tall(38, 24, 2.6, 5).tall(6, 22, 3, 3.4).tall(17, 14, 3, 2).tall(27, 7, 3, 3);
    b.put('riesenpilz', 14, 46).put('riesenpilz', 27, 35).put('riesenpilz', 12, 27).put('riesenpilz', 30, 21).put('stein-statue', 7, 26).water(17, 5, 2, 1.6);
    b.npc({ id: 'anna', who: 'wander', name: 'Pilzsammlerin Anna', x: 12.5, y: 36, face: 's', trainer: { team: [['munkel', 13], ['raupion', 13], ['zirpel', 13]], prize: 130, sight: 4, wit: 0.4, before: ['Diesen Pilz esse ich nicht, der hat mich angelächelt.'], lost: 'Du hast ihn auch angelächelt, oder?', after: ['Im Westen steht eine alte Statue. Man sagt, sie zeigt das erste Mumpel.'] } });
    b.npc({ id: 'treter2', who: 'treter-b', name: 'Leisetreterin', x: 24, y: 31.5, face: 'w', trainer: { team: [['flauderling', 14], ['munkel', 14]], prize: 150, sight: 4, wit: 0.45, before: ['Dieser Wald raschelt viel zu laut. Wir sammeln gerade die Blätter ein.', 'Alle!'], lost: 'Ich hatte schon vierhundert Stück …', after: ['Fünf. Sechs. Jetzt hab ich mich verzählt.'] } });
    b.npc({ id: 'treter3', who: 'treter-a', name: 'Leisetreter', x: 34, y: 20, face: 's', trainer: { team: [['kuller', 14], ['soeckchen', 15]], prize: 160, sight: 5, wit: 0.45, before: ['Kein Durchgang. Ich flüstere das nur einmal.'], lost: 'Gut, dass es keiner gehört hat.', after: ['Meine Hausschuhe sind nass. Der Wald ist gemein.'] } });
    b.npc({ id: 'kai', who: 'kind-a', name: 'Pfadfinder Kai', x: 18, y: 18.5, face: 'o', trainer: { team: [['zwirp', 14], ['lawinchen', 15]], prize: 130, sight: 4, wit: 0.35, before: ['Allzeit bereit! Bist du auch bereit? Ich hab nicht gefragt!'], lost: 'Allzeit verloren.', after: ['Norden ist da, wo das Moos … nein. Da, wo der Weg ist.'] } });
    b.put('fx-ding-teddy', 8, 28, { free: true, when: (f) => f['w:teddy'] === 1, label: 'Aufheben', use: async (s) => { await s.find('teddy', 'Brummi', 'Ein bisschen feucht, aber tapfer.'); await s.wish('teddy', 2); } });
    b.item('truhe', 38, 36, 'chili', 1, true).item('schleife', 4, 26, 'samtschleife', 2).item('honig', 8, 46, 'honig').item('keks', 29, 5, 'kuchen', 2).berry(16, 49).berry(31, 32).berry(13, 21).sign(24, 52, 'Raschelwald', 'Wer hier flüstert, wird vom Laub übertönt.');
    b.wild(['raupion', 18, 10, 13], ['kokolux', 9, 11, 14], ['munkel', 12, 11, 14], ['soeckchen', 10, 12, 14], ['flauderling', 14, 11, 13], ['maulwuerfel', 12, 11, 14], ['mooslamm', 12, 10, 13], ['munkel', 26, 12, 15, 'nacht'], ['orkauz', 2, 19, 20, 'nacht']);
    b.exit(20, 55.3, 4, 0.7, 'butterbach', 20, 1.8, 's').exit(20, 0, 4, 0.7, 'kieselkueste', 8, 33.6, 'n'); b.scatter([...WALD.flowers, 'riesenpilz'], 40).scatter(['busch', 'fels'], 16, true); out.push(b.done());
  }

  /* ------------------------------------------------ Kieselküste */
  {
    const b = new Builder('kieselkueste', 'Kieselküste', 60, 36, STRAND, 'baum', 9);
    for (let x = 0; x < 60; x++) { const y = Math.round(9 + Math.sin(x / 7) * 2 + Math.sin(x / 3.1)); b.rect(x, 0, 1, y, 'wasser', false); b.rect(x, y, 1, 9, 'sand'); }
    b.path([[8, 35], [8, 22], [20, 18], [34, 20], [46, 15], [59, 15]]).open(12, 23, 8, 5).open(32, 21, 10, 5).open(48, 19, 8, 5);
    b.tall(14, 26, 4, 2.4).tall(27, 24, 4, 2.4).tall(38, 24, 4, 2).tall(50, 22, 5, 2).tall(24, 12, 3, 1.6).tall(41, 13, 3, 1.6).put('boot', 30, 6, { free: true }).put('fass', 18, 13).put('kiste', 19, 13).put('palme', 6, 14).put('palme', 37, 12).put('palme', 54, 11);
    b.npc({ id: 'nils', who: 'matrose', name: 'Matrose Nils', x: 17, y: 16.5, face: 's', trainer: { team: [['schirmel', 17], ['kneifchen', 17]], prize: 160, sight: 4, wit: 0.45, before: ['Ahoi! Ich bin Matrose, nur leider ohne Schiff.'], lost: 'Mann über Bord! Also, ich.', after: ['Mein Schiff liegt gleich dort. Es ist ein sehr kleines Schiff.'] } });
    b.npc({ id: 'sanni', who: 'dame', name: 'Sanni', x: 35, y: 17, face: 's', trainer: { team: [['quaekchen', 18], ['schirmel', 18]], prize: 170, sight: 4, wit: 0.45, before: ['Pass auf meine Sandburg auf! Zu spät, jetzt musst du kämpfen.'], lost: 'Sandburg weg, Würde weg.', after: ['Wenn man eine Muschel ans Ohr hält, hört man das Meer. Oder man dreht sich um.'] } });
    b.npc({ id: 'treter4', who: 'treter-b', name: 'Leisetreterin', x: 47, y: 17.5, face: 'n', trainer: { team: [['maulwuerfel', 18], ['flauderling', 18], ['soeckchen', 18]], prize: 190, sight: 3, wit: 0.5, before: ['Dieses Meer rauscht ununterbrochen. Wissen Sie, wo man es ausschaltet?'], lost: 'Kein Schalter. Nirgends.', after: ['Ich schreibe einen Beschwerdebrief. An die Flut.'] } });
    b.item('truhe', 25, 11, 'muschel', 1, true).item('a', 44, 12, 'schleife', 5).item('b', 13, 29, 'tee', 2).item('c', 55, 21, 'beere', 5).berry(22, 26).berry(43, 22).sign(11, 32, 'Kieselküste', 'Osten: Möwenmund. Den Möwen bitte nichts erzählen.');
    b.wild(['schirmel', 24, 14, 17], ['kneifchen', 24, 14, 17], ['quaekchen', 22, 14, 17], ['zwirp', 10, 14, 17], ['lawinchen', 5, 15, 17], ['pfuetzli', 3, 14, 16], ['schnecksel', 8, 15, 17, 'nacht']);
    b.exit(6, 35.3, 4, 0.7, 'raschelwald', 22, 1.8, 's').exit(59.3, 13, 0.7, 4, 'moewenmund', 1.8, 22, 'o'); b.scatter(['blume-gelb', 'fels-kahl', 'blume-weiss'], 36).scatter(['fels-kahl', 'palme'], 12, true); out.push(b.done());
  }
  return out;
};

/** One of the three things a snow creature is made of. */
export async function part(s: Story, id: 'kohle' | 'ruebe' | 'hut', name: string, text: string) { s.flags[`ding:${id}`] = 1; s.refresh(); await s.find(id, name, text); s.save(); }
export async function cut(s: Story, flag: string) {
  if (!s.count('schere')) return s.read('Dichte Dornenranken. Dafür bräuchte man eine richtig gute Schere.');
  s.flags[flag] = 1; s.sound('schere'); s.refresh();
}
export async function smash(s: Story, flag: string) {
  if (!s.count('hammer')) return s.read('Der Fels hat Risse. Mit einem kräftigen Hammer wäre er Geschichte.');
  s.flags[flag] = 1; s.sound('hammer'); s.shake(3); s.refresh();
}
