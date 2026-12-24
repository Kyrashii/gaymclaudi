import type { Rng } from '@kit/math';
import type { GuestId } from './data';
import { dice, gain, heal, type Card, type Run } from './tour';
import { PERKS, PERK_ORDER } from './zutaten';
import { FINDS, FIND_ORDER } from './funde';

export interface Choice { label: string; hint: string; can?: (r: Run) => boolean; /** Does it and says what came of it. */ go: (r: Run, dice: Rng) => string }
export interface Encounter { who: GuestId; title: string; text: string; choices: Choice[] }

const perk = (r: Run, d: Rng) => { const id = d.pick(PERK_ORDER.filter((p) => p !== 'nachbacken' && (r.perks[p] ?? 0) < PERKS[p].max && (PERKS[p].needs !== 'pudding' || r.kitchen.includes('pudding')))); gain(r, { t: 'zutat', id }); return PERKS[id].name; };
const find = (r: Run, d: Rng) => { const can = FIND_ORDER.filter((f) => !FINDS[f].boss && !r.finds.includes(f)); if (!can.length) { r.tips += 60; return '60 Trinkgeld'; } const c: Card = { t: 'fund', id: d.pick(can) }; gain(r, c); return FINDS[c.id].name; };
const cake = (r: Run, n: number) => { const got = heal(r, n); return `${Math.abs(got)} ${Math.abs(got) === 1 ? 'Stück' : 'Stücke'}`; };
const spare = (n: number) => (r: Run) => r.slices > n, rich = (n: number) => (r: Run) => r.tips >= n;
const on: Choice = { label: 'Weiterfahren', hint: 'Es ist noch ein weiter Weg.', go: () => 'Ihr winkt euch noch lange zu.' };

export const ENCOUNTERS: Record<string, Encounter> = {
  igel: { who: 'igel', title: 'Eingerollt', text: 'Mitten auf der Straße liegt eine stachelige Kugel und seufzt. „Heute hat mich noch niemand gefragt, wie es mir geht.“', choices: [
    { label: 'Fragen und Torte anbieten', hint: '1 Stück weg, eine Geheimzutat dafür', can: spare(1), go: (r, d) => { r.slices--; return `Er erzählt eine Stunde lang. Zum Abschied steckt er dir etwas zu: ${perk(r, d)}.`; } },
    { label: 'Vorsichtig zur Seite rollen', hint: '15 Trinkgeld', go: (r) => { r.tips += 15; return 'Unter ihm lagen 15 Trinkgeld. Er schnarcht einfach weiter.'; } }] },
  hamster: { who: 'hamster', title: 'Volle Backen', text: 'Ein Hamster versucht zu sprechen. Man versteht nichts. Er zeigt auf seine Backen, dann auf deinen Wagen.', choices: [
    { label: 'Tauschen', hint: '30 Trinkgeld gegen ein Mitbringsel', can: rich(30), go: (r, d) => { r.tips -= 30; return `Er räumt die linke Backe aus. Darin war: ${find(r, d)}. Etwas feucht, aber heil.`; } },
    { label: 'Auf den Rücken klopfen', hint: 'Mal sehen, was herauskommt', go: (r, d) => { if (d.chance(0.6)) { const n = d.int(18, 40); r.tips += n; return `Plopp! ${n} Trinkgeld und eine halbe Walnuss.`; } return 'Plopp! Nur Sonnenblumenkerne. Sehr viele Sonnenblumenkerne.'; } }] },
  gespenst: { who: 'gespenst', title: 'Das Tischtuch', text: 'Ein Tischtuch schwebt vorbei. Darunter knurrt ein Magen. „Buh“, sagt es höflich.', choices: [
    { label: 'Erschrecken und Torte reichen', hint: '2 Stücke weg, ein Mitbringsel dafür', can: spare(2), go: (r, d) => { r.slices -= 2; return `So gut hat sich lange niemand erschreckt. Du bekommst: ${find(r, d)}.`; } },
    { label: 'Selbst „Buh“ sagen', hint: 'Es könnte etwas fallen lassen', go: (r, d) => { if (d.chance(0.5)) return `Es flattert davon und verliert dabei ${perk(r, d)}.`; const n = cake(r, -1); return `Es lacht so sehr, dass es ${n} Torte mitgehen lässt.`; } }] },
  ente: { who: 'ente', title: 'Vier Küken, kein Bus', text: 'Mama Ente steht mit Koffern am Straßenrand. „Der Bus kommt wohl nicht mehr. Habt ihr noch Platz?“', choices: [
    { label: 'Einsteigen lassen', hint: '2 Stücke weg, 55 Trinkgeld', can: spare(2), go: (r) => { r.slices -= 2; r.tips += 55; return 'Die Küken singen vier Strophen und essen zwei Stücke. Mama zahlt 55 Trinkgeld und ist sehr erleichtert.'; } },
    { label: 'Den Weg erklären', hint: '10 Trinkgeld', go: (r) => { r.tips += 10; return 'Sie watscheln in einer Reihe davon. Das letzte Küken bringt dir 10 Trinkgeld.'; } }] },
  schnecke: { who: 'schnecke', title: 'Das Wettrennen', text: '„Bis zum Kilometerstein“, sagt die Schnecke. „Ich bin gerade in Form.“ Der Stein ist einen halben Meter entfernt.', choices: [
    { label: '20 Trinkgeld auf dich setzen', hint: 'Du gewinnst bestimmt. Oder?', can: rich(20), go: (r, d) => { if (d.chance(0.65)) { r.tips += 40; return 'Knapp! Du gewinnst 40 Trinkgeld. Sie verlangt eine Zeitlupe.'; } r.tips -= 20; return 'Du bist beim Start über deinen Schnürsenkel gestolpert. 20 Trinkgeld weg, aber ihr lacht beide.'; } },
    { label: 'Sie gewinnen lassen', hint: 'Freundlich sein zahlt sich aus', go: (r) => `Sie ist so glücklich, dass sie dir ${cake(r, 2)} Torte schenkt, die sie seit letzter Woche für einen Sieg aufgehoben hat.` }] },
  waschbaer: { who: 'waschbaer', title: 'Garantiert nicht geklaut', text: '„Alles legal“, flüstert der Waschbär und öffnet seinen Mantel. Innen klimpert es.', choices: [
    { label: 'Einen Blick riskieren', hint: '45 Trinkgeld für ein Mitbringsel', can: rich(45), go: (r, d) => { r.tips -= 45; return `Erstaunlich gute Ware: ${find(r, d)}. Der Kassenbon ist gemalt.`; } },
    { label: 'Mit Torte handeln', hint: '3 Stücke weg, zwei Geheimzutaten dafür', can: spare(3), go: (r, d) => { r.slices -= 3; const a = perk(r, d), b = perk(r, d); return `Er nimmt drei Stücke und lässt ${a} und ${b} da.`; } }, on] },
  dachs: { who: 'dachs', title: 'Baustelle', text: 'Dieters Neffe hat die Straße aufgegraben. „Dauert nicht lang“, sagt er. Das hat er gestern auch schon gesagt.', choices: [
    { label: 'Mitgraben', hint: 'Vielleicht liegt da etwas', go: (r, d) => { const q = d.next(); if (q < 0.4) { const n = d.int(25, 45); r.tips += n; return `Klonk! Eine alte Keksdose mit ${n} Trinkgeld.`; } if (q < 0.75) return `Tief unten liegt ${perk(r, d)}. Noch haltbar.`; return 'Ihr grabt bis zum Abend und findet: ein noch tieferes Loch. Er ist begeistert.'; } },
    { label: 'Durch das Loch abkürzen', hint: '1 Stück weg, dafür 25 Trinkgeld gespart', can: spare(1), go: (r) => { r.slices--; r.tips += 25; return 'Es rumpelt, ein Stück fällt vom Teller, aber du sparst die Maut: 25 Trinkgeld.'; } }] },
  moewe: { who: 'moewe', title: 'Meins!', text: 'Eine Möwe sitzt auf deinem Dach und schaut die Torte an. Dann dich. Dann wieder die Torte.', choices: [
    { label: 'Ein Stück werfen', hint: '1 Stück weg, sie revanchiert sich', can: spare(1), go: (r, d) => { r.slices--; return `Sie fängt es im Flug und bringt dir von irgendwoher ${perk(r, d)}. Frag nicht, woher.`; } },
    { label: 'Böse zurückschauen', hint: 'Wer zuerst blinzelt', go: (r, d) => { if (d.chance(0.55)) { r.tips += 30; return 'Sie blinzelt! Vor Schreck lässt sie 30 Trinkgeld fallen, die auch nicht ihr gehörten.'; } return `Du blinzelst. ${cake(r, -2)} weg. „Meins!“`; } }] },
  baer: { who: 'brummbaer', title: 'Winterschlaf', text: 'Ein Bär schläft quer über der Straße. Auf seinem Schild steht: „Bitte nicht wecken. Außer es gibt Kuchen.“', choices: [
    { label: 'Leise Kuchen hinstellen', hint: '3 Stücke weg, die Torte wird 2 Stücke größer', can: spare(3), go: (r) => { r.slices -= 3; r.size += 2; return 'Er brummt im Schlaf ein Familienrezept. Du schreibst mit: Ab jetzt passen zwei Stücke mehr auf die Platte.'; } },
    { label: 'Auf Zehenspitzen vorbei', hint: 'Dein Koch schläft gleich mit', go: (r) => `Ihr macht in seinem Windschatten ein Nickerchen. Ausgeschlafen backt es sich besser: ${cake(r, 2)} dazu.` }] },
  graf: { who: 'langfinger', title: 'Ein Gentleman', text: 'Graf Langfinger lüftet den Zylinder. „Ein Kartenspiel? Ich verspreche, nur ein bisschen zu schummeln.“', choices: [
    { label: 'Hoher Einsatz', hint: '40 Trinkgeld: Mitbringsel oder nichts', can: rich(40), go: (r, d) => { r.tips -= 40; return d.chance(0.6) ? `Du ziehst ein Ass aus seinem Ärmel. Er ist entzückt und überreicht dir ${find(r, d)}.` : 'Er gewinnt mit fünf Assen. „Verblüffend, nicht wahr?“ 40 Trinkgeld weg.'; } },
    { label: 'Kleiner Einsatz', hint: '10 Trinkgeld: verdoppeln oder verlieren', can: rich(10), go: (r, d) => { if (d.chance(0.6)) { r.tips += 15; return 'Du gewinnst 15 Trinkgeld und eine Visitenkarte. Sie gehört jemand anderem.'; } r.tips -= 10; return '10 Trinkgeld weg. Und dein Taschentuch auch.'; } }, on] },
  koenigin: { who: 'koenigin', title: 'Audienz', text: 'Königin Krümela lässt die Kutsche halten. „Man hört Gutes über Eure Torte. Man möge Uns überzeugen.“', choices: [
    { label: 'Die besten Stücke servieren', hint: '4 Stücke weg, Mitbringsel und 30 Trinkgeld', can: spare(4), go: (r, d) => { r.slices -= 4; r.tips += 30; return `„Annehmbar“, sagt sie mit Sahne auf der Krone. Du erhältst ${find(r, d)} und 30 Trinkgeld.`; } },
    { label: 'Einen Knicks machen', hint: '20 Trinkgeld', go: (r) => { r.tips += 20; return 'Der Knicks war schief, aber ehrlich. 20 Trinkgeld aus der königlichen Kaffeekasse.'; } }] },
  frosch: { who: 'frosch', title: 'Sprungbrett', text: '„Ich kann über deinen Wagen springen“, behauptet der Frosch. „Mit einem Tablett auf dem Kopf.“', choices: [
    { label: 'Tablett mit Torte geben', hint: 'Klappt es, wird die Torte wieder voller', can: spare(2), go: (r, d) => (d.chance(0.6) ? `Geschafft! Die Zuschauer spendieren so viele Zutaten, dass du nachbacken kannst: ${cake(r, 4)} dazu.` : `Fast. ${cake(r, -2)} landen im Teich. Die Fische jubeln.`) },
    { label: 'Leeres Tablett geben', hint: '18 Trinkgeld vom Publikum', go: (r) => { r.tips += 18; return 'Ein sauberer Sprung mit halber Schraube. Im Hut liegen 18 Trinkgeld.'; } }] },
  pinguin: { who: 'pinguin', title: 'Falsch abgebogen', text: 'Ein Pinguin mit Sonnenbrille schwitzt vor sich hin. „Zum Südpol geht es hier nicht lang, oder?“', choices: [
    { label: 'Mit Eis versorgen', hint: 'Braucht eine Eismaschine', can: (r) => r.kitchen.includes('eis'), go: (r, d) => `Er weint kleine Eiswürfel vor Glück und schenkt dir ${find(r, d)} aus seinem Reisegepäck.` },
    { label: 'Fächeln', hint: '1 Geheimzutat, 1 Stück fliegt davon', can: spare(1), go: (r, d) => { r.slices--; return `Du fächelst etwas zu doll, ein Stück Torte segelt davon. Zum Dank bekommst du ${perk(r, d)}.`; } }, on] },
  maus: { who: 'maus', title: 'Der kleinste Koch', text: 'Eine Maus mit viel zu großer Mütze übt am Wegrand. Alles ist angebrannt, sogar das Wasser.', choices: [
    { label: 'Einen Trick zeigen', hint: 'Dein Koch lernt dabei selbst etwas', go: (r) => { if ((r.recipes.koch ?? 0) < 4) { gain(r, { t: 'rezept', id: 'koch' }); return 'Wer erklärt, lernt am meisten: Dein Koch kann jetzt ein neues Kochrezept.'; } r.tips += 25; return 'Dein Koch weiß schon alles. Die Maus zahlt 25 Trinkgeld für die Lehrstunde.'; } },
    { label: 'Probieren', hint: 'Mutig', go: (r, d) => { if (d.chance(0.5)) return `Überraschend gut! Geheime Zutat: ${perk(r, d)}.`; return `Du brauchst danach dringend etwas Süßes. ${cake(r, -1)} weg.`; } }] },
};
export const ENCOUNTER_IDS = Object.keys(ENCOUNTERS);
/** Does what was chosen and keeps the answer, so that a reload does not roll again. */
export function answer(r: Run, i: number) {
  const p = r.phase; if (p.t !== 'frage' || p.said !== null) return false;
  const c = ENCOUNTERS[p.id].choices[i]; if (!c || (c.can && !c.can(r))) return false;
  p.said = c.go(r, dice(r, 7)); return true;
}
