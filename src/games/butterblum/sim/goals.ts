import { TREASURE_IDS } from './data';
import { COZY } from './home';
import type { World } from './world';

/** A thread through the first year. The first one that is not done shows up on screen. */
export interface Goal { id: string; text: string; how: string; n: number; read(w: World): number; gift: Record<string, number>; money?: number }
const built = (id: string) => (w: World) => (w.s.built[id] ? 1 : 0);
const hearts = (w: World) => Object.keys(w.s.people).map((p) => w.hearts(p as never));
export const GOALS: Goal[] = [
  { id: 'hacken', text: 'Lockere 5 Beete', how: 'Tipp aufs Feld vor dem Haus. Halten und wischen erledigt mehrere auf einmal.', n: 5, read: (w) => w.s.stats.hoed ?? 0, gift: { 'saat-kartoffel': 3 } },
  { id: 'saeen', text: 'Säe 5 Samen', how: 'Tipp auf lockere Erde. Die Samentüte unten rechts wechselt die Sorte.', n: 5, read: (w) => w.s.stats.sown ?? 0, gift: { kompost: 3 } },
  { id: 'giessen', text: 'Gieße 5 Beete', how: 'Trockene Pflanzen haben helle Erde. Nur gegossene wachsen über Nacht.', n: 5, read: (w) => w.s.stats.watered ?? 0, gift: { radieschenbrot: 1 } },
  { id: 'schlafen', text: 'Geh schlafen', how: 'Geh in dein Haus und tipp aufs Bett. Über Nacht wächst alles ein Stück.', n: 1, read: (w) => w.s.day, gift: { 'saat-tulpe': 3 } },
  { id: 'reden', text: 'Begrüße alle 7 Nachbarn', how: 'Der Weg nach Osten führt über die Brücke ins Dorf.', n: 7, read: (w) => Object.values(w.s.people).filter((p) => p.met).length, gift: { 'saat-erdbeere': 3 } },
  { id: 'ernten', text: 'Ernte 5 Pflanzen', how: 'Reifes Gemüse wippt. Einfach antippen.', n: 5, read: (w) => w.s.stats.harvested ?? 0, gift: { mehl: 2 } },
  { id: 'verkaufen', text: 'Verkauf etwas', how: 'Leg etwas in die Kiste neben dem Haus. Abgeholt wird nachts.', n: 1, read: (w) => w.s.stats.sold ?? 0, gift: { 'saat-radieschen': 6 } },
  { id: 'wohnen', text: 'Mach dein Haus gemütlich', how: 'Geh hinein und stell auf, was Tante Butterblum dagelassen hat. Mehr Möbel baut Balduin.', n: COZY[0], read: (w) => w.cozy, gift: { 'm-kranz': 1 }, money: 60 },
  { id: 'holz', text: 'Sammle 15 Holz', how: 'Im Wald im Norden stehen Bäume, die nachwachsen.', n: 15, read: (w) => w.s.stats.wood ?? 0, gift: { stein: 5 } },
  { id: 'baum', text: 'Erfülle dem Baum einen Wunsch', how: 'Der große Baum steht mitten im Dorf.', n: 1, read: (w) => w.wishes(), gift: { kristall: 1 } },
  { id: 'fisch', text: 'Fang 3 Fische', how: 'Stell dich ans Wasser und tipp hinein.', n: 3, read: (w) => w.s.stats.fished ?? 0, gift: { kompost: 5 } },
  { id: 'stall', text: 'Bau einen Hühnerstall', how: 'Balduin baut über Nacht. Seine Werkstatt steht im Südwesten vom Dorf.', n: 1, read: built('huehnerstall'), gift: { heu: 10 } },
  { id: 'tier', text: 'Nimm ein Tier auf', how: 'Gerlinde im Südosten vom Dorf vermittelt sie.', n: 1, read: (w) => w.s.animals.length, gift: { heu: 10 } },
  { id: 'kochen', text: 'Koch ein Gericht', how: 'Der Herd steht in deinem Haus.', n: 1, read: (w) => w.s.stats.cooked ?? 0, gift: { mehl: 3, zucker: 2 } },
  { id: 'schenken', text: 'Verschenke 5 Dinge', how: 'Sprich jemanden an und tipp auf das Geschenk.', n: 5, read: (w) => w.s.stats.gifts ?? 0, gift: { veilchen: 2 } },
  { id: 'kupfer', text: 'Verbessere ein Werkzeug', how: 'Grabo schmiedet im Norden vom Dorf.', n: 1, read: (w) => Object.values(w.s.tools).reduce((a, b) => a + b, 0), gift: { kristall: 1 } },
  { id: 'fest', text: 'Feier ein Fest mit', how: 'Am 10. Tag jeder Jahreszeit steht die Festtafel auf dem Dorfplatz.', n: 1, read: (w) => Object.keys(w.s.feasts).length, gift: { zucker: 4 } },
  { id: 'spiel', text: 'Hol Gold bei einem Festspiel', how: 'Zu jedem Fest gehört ein eigenes Spiel. Es beginnt an der Festtafel, und danach kannst du es am Zettelbrett üben.', n: 1, read: (w) => w.s.stats.pokale ?? 0, gift: { honig: 3 }, money: 200 },
  { id: 'freund', text: 'Gewinne 3 Herzen bei jemandem', how: 'Jeden Tag reden und schenken, was gefällt.', n: 3, read: (w) => Math.max(0, ...hearts(w)), gift: { honig: 2 } },
  { id: 'glas', text: 'Koch 5 Gläser ein', how: 'Dafür brauchst du die Einmachküche.', n: 5, read: (w) => w.s.stats.jars ?? 0, gift: { zucker: 5 }, money: 200 },
  { id: 'stollen', text: 'Steig 5 Etagen in den Stollen', how: 'Der Eingang liegt gleich neben Grabos Schmiede. Unter einem Stein auf jeder Etage steckt die Leiter nach unten.', n: 5, read: (w) => w.s.deep, gift: { leuchtpilz: 4 }, money: 100 },
  { id: 'wunsch3', text: 'Erfülle 3 Wünsche des Baums', how: 'Jeder Wunsch verändert das Tal.', n: 3, read: (w) => w.wishes(), gift: { kristall: 2 } },
  { id: 'herde', text: 'Halte 6 Tiere', how: 'Für Schafe, Kühe und Schweine braucht es den Weidestall.', n: 6, read: (w) => w.s.animals.length, gift: { heu: 30 } },
  { id: 'album', text: 'Entdecke 40 Dinge fürs Album', how: 'Alles, was du erntest, fängst, sammelst oder herstellst, zählt.', n: 40, read: (w) => Object.keys(w.s.album).length, gift: { kristall: 3 } },
  { id: 'jahr', text: 'Erlebe alle vier Jahreszeiten', how: 'Jede hat ihre eigenen Pflanzen, Fische und Farben.', n: 3, read: (w) => Math.floor(w.s.day / 12), gift: { schneemann: 1 } },
  { id: 'wunschalle', text: 'Weck den ganzen Baum auf', how: 'Sieben Wünsche, sieben Äste.', n: 7, read: (w) => w.wishes(), gift: { kleeblatt: 5 }, money: 1000 },
  { id: 'obst', text: 'Pflanz 4 Obstbäume', how: 'Wilma verkauft junge Bäume. Sie dürfen überall auf deinem Hof stehen.', n: 4, read: (w) => Object.keys(w.s.trees).length, gift: { kompost: 10 }, money: 200 },
  { id: 'riese', text: 'Ernte eine Riesenpflanze', how: 'Neun gleiche Radieschen, Melonen, Kürbisse, Grünkohle oder Sternrüben im Quadrat, alle reif. Dann etwas Geduld.', n: 1, read: (w) => w.s.stats.giants ?? 0, gift: { kristall: 2 } },
  { id: 'schaetze', text: 'Finde 6 alte Schätze', how: 'Sie liegen in den Truhen im Stollen. Je tiefer, desto kostbarer.', n: 6, read: (w) => TREASURE_IDS.filter((i) => w.s.album[i]).length, gift: { kristall: 3 }, money: 400 },
  { id: 'gear', text: 'Lass dir 3 Dinge von Grabo machen', how: 'Lampe, Schal, Stiefel und mehr. Er braucht dafür Erz aus dem Stollen.', n: 3, read: (w) => Object.keys(w.s.gear).length, gift: { rubin: 2 } },
  { id: 'herz', text: 'Finde das Herz des Berges', how: 'Etwas schlägt ganz tief unten, auf Etage 30.', n: 1, read: (w) => w.s.stats.herz ?? 0, gift: { mondstein: 3 }, money: 500 },
  { id: 'gast', text: 'Hab 5-mal Besuch', how: 'In ein behagliches Haus kommen die Nachbarn nachmittags gern. Jeder hat ein Lieblingsmöbel.', n: 5, read: (w) => w.s.stats.guests ?? 0, gift: { 'm-wimpel': 1, honig: 3 } },
  { id: 'kuschelig', text: 'Das schönste Zuhause im Tal', how: 'Jedes neue Möbelstück macht das Haus gemütlicher. Tapete und Boden zählen auch.', n: COZY[4], read: (w) => w.cozy, gift: { mondstein: 2, kristall: 3 }, money: 1000 },
  { id: 'dorf', text: 'Beste Freunde mit allen', how: 'Fünf Herzen bei jedem Nachbarn.', n: 7, read: (w) => hearts(w).filter((h) => h >= 5).length, gift: { kristall: 7 }, money: 2000 },
  { id: 'erlebt', text: 'Erlebe 3 Geschichten', how: 'Wer dich besser kennt, lädt dich ein. Die Einladung liegt morgens auf dem Tisch und leuchtet im Tal.', n: 3, read: (w) => Object.keys(w.s.stories).length, gift: { bluetenbogen: 1 }, money: 200 },
  { id: 'reich', text: 'Verdiene 50.000 Taler', how: 'Käse, Stoff und Eingemachtes bringen am meisten.', n: 50000, read: (w) => w.s.stats.earned ?? 0, gift: { regner: 6 } },
  { id: 'album12', text: 'Sammle alle 12 Erinnerungen', how: 'Manche gibt es nur im Sommer oder im Schnee, und eine kommt über das Meer.', n: 12, read: (w) => Object.keys(w.s.stories).length, gift: { mondstein: 5 }, money: 1500 },
];
