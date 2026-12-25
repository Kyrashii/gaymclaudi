import { CARDS } from './cards';
import { RELICS } from './relics';
import type { Run } from './run';

export interface Option { label: string; hint: string; shut?: boolean; run(r: Run): string }
export interface EventDef { name: string; text: string; acts?: number[]; room?: string; when?(r: Run): boolean; options(r: Run): Option[] }

const pct = (r: Run, p: number) => Math.ceil(r.s.max * p);
const no = (label: string, text: string): Option => ({ label, hint: 'Nichts passiert.', run: () => text });
const cardName = (id: string) => `„${CARDS[id].name}“`;
const relicName = (id: string) => `„${RELICS[id].name}“`;

export const EVENTS: Record<string, EventDef> = {
  sockenloch: {
    name: 'Das Sockenloch', acts: [0], text: 'Hinter dem Trockner klafft ein Loch. Darin liegen Hunderte einzelner Socken, warm und weich. Ganz unten blinkt etwas.',
    options: (r) => [
      { label: 'Tief hineinwühlen', hint: `Verliere ${pct(r, 0.14)} Watte. Finde ein Fundstück.`, run: (q) => { q.hurt(pct(q, 0.14)); const id = q.relic(); q.gain(id); return `Du kommst zerzaust wieder heraus, mit ${relicName(id)} in der Pfote.`; } },
      { label: 'Ein Nickerchen darin', hint: `Heile ${pct(r, 0.22)} Watte.`, run: (q) => { q.heal(pct(q, 0.22)); return 'Es riecht nach Weichspüler. Du träumst von deinem Bett.'; } },
      no('Weitergehen', 'Man soll fremde Socken nicht anfassen.'),
    ],
  },
  opaknopf: {
    name: 'Opa Knopf', text: 'Ein uralter Mantelknopf rollt aus dem Dunkeln. „In meiner Jugend war ich an einem Admiral“, sagt er. „Gib mir etwas zu tun, Kleines.“',
    options: () => [
      { label: '„Kannst du nähen?“', hint: 'Nähe eine Karte.', run: (q) => { q.s.ask = { kind: 'naehen', n: 1 }; return '„Sitzt wie angegossen“, brummt Opa Knopf.'; } },
      { label: '„Erzähl vom Admiral!“', hint: 'Wirf eine Karte aus dem Deck.', run: (q) => { q.s.ask = { kind: 'raus', n: 1 }; return 'Die Geschichte dauert ewig. Danach ist dein Kopf angenehm leer.'; } },
      { label: 'Ihn einstecken', hint: 'Bekomme 60 Knöpfe und einen schlechten Traum.', run: (q) => { const d = q.badDream(); q.add(d); return `Du bekommst ${q.earn(60)} Knöpfe. Opa Knopf schweigt enttäuscht. ${cardName(d)} schleicht sich in dein Deck.`; } },
    ],
  },
  puppenhaus: {
    name: 'Das Puppenhaus', text: 'Hinter einer Kiste steht ein Puppenhaus. In der winzigen Küche ist für zwei gedeckt. Niemand ist da, aber der Tee dampft.',
    options: (r) => [
      { label: 'Tee trinken', hint: 'In dich passen 5 Watte mehr.', run: (q) => { q.grow(5); return 'Kamille. Du fühlst dich ein bisschen runder.'; } },
      { label: 'Das Silberbesteck einpacken', hint: 'Bekomme 95 Knöpfe und einen schlechten Traum.', run: (q) => { const d = q.badDream(); q.add(d); return `Das macht ${q.earn(95)} Knöpfe. Hinter dir geht ein Licht an. ${cardName(d)} kommt mit.`; } },
      { label: 'Im Himmelbett schlafen', hint: `Heile ${pct(r, 0.3)} Watte.`, run: (q) => { q.heal(pct(q, 0.3)); return 'Das Bett ist zu klein, aber es ist ein Bett.'; } },
    ],
  },
  gluecksrad: {
    name: 'Das Glücksrad', text: 'Ein Kreisel mit bunten Feldern. Daneben ein Schild: „Einmal drehen kostet nichts. Zweimal drehen kostet Nerven.“',
    options: () => [
      { label: 'Drehen', hint: 'Irgendetwas passiert.', run(q) {
        const x = q.luckRng.int(0, 5);
        if (x === 0) return `Das goldene Feld! ${q.earn(100)} Knöpfe purzeln heraus.`;
        if (x === 1) { const id = q.relic(); q.gain(id); return `Eine Klappe springt auf: ${relicName(id)}!`; }
        if (x === 2) { q.heal(999); return 'Das rosa Feld! Frische Watte bis obenhin.'; }
        if (x === 3) { const d = q.badDream(); q.add(d); return `Das graue Feld. Es seufzt. ${cardName(d)} gehört jetzt dir.`; }
        if (x === 4) { q.s.ask = { kind: 'raus', n: 1 }; return 'Das weiße Feld: Aufräumtag!'; }
        q.hurt(pct(q, 0.1)); return 'Der Kreisel kippt um. Auf deinen Fuß.';
      } },
      no('Lieber nicht', 'Der Kreisel dreht sich beleidigt weg.'),
    ],
  },
  wandschrank: {
    name: 'Der Wandschrank', text: 'Jemand flüstert aus dem Schrank: „Psst. Tausch mir eine Karte. Ich gebe dir eine andere. Ohne Umtausch, versteht sich.“',
    options: () => [
      { label: 'Eine Karte tauschen', hint: 'Eine Karte wird zu einer zufälligen anderen.', run: (q) => { q.s.ask = { kind: 'tauschen', n: 1 }; return 'Eine Hand im Fäustling nimmt, eine Hand im Fäustling gibt.'; } },
      { label: 'Zwei Karten tauschen', hint: `Verliere 7 Watte. Zwei Karten werden zu zufälligen anderen.`, run: (q) => { q.hurt(7); q.s.ask = { kind: 'tauschen', n: 2 }; return 'Der zweite Fäustling kneift ein wenig.'; } },
      no('Tür zu', 'Es klopft noch dreimal. Dann ist Ruhe.'),
    ],
  },
  spiegel: {
    name: 'Der Taschenspiegel', text: 'Dein Spiegelbild winkt. Du hast gar nicht gewunken. „Zu zweit ist alles leichter“, sagt es.',
    options: () => [
      { label: 'Die Pfote reichen', hint: 'Verdopple eine Karte aus deinem Deck.', run: (q) => { q.s.ask = { kind: 'doppelt', n: 1 }; return 'Für einen Moment seid ihr zu zweit. Dann ist nur die Karte doppelt.'; } },
      { label: 'Eine Grimasse schneiden', hint: 'Nähe eine zufällige Karte.', run: (q) => { const c = q.sewRandom(1)[0]; return c ? `Dein Spiegelbild lacht so sehr, dass ${cardName(c.id)} plötzlich genäht ist.` : 'Ihr lacht beide.'; } },
    ],
  },
  maeusechor: {
    name: 'Der Mäusechor', acts: [1, 2], text: 'Sechs Mäuse in Fingerhüten üben ein Schlaflied. Der Tenor fehlt. Alle schauen dich an.',
    options: () => [
      { label: 'Mitsingen', hint: 'Bekomme eine seltene Karte.', run: (q) => { const c = q.cards(1, 'boss')[0]; q.take(c); return `Du triffst nicht jeden Ton, aber sie schenken dir ${cardName(c.id)}.`; } },
      { label: 'Dirigieren', hint: 'Nähe 2 zufällige Karten.', run: (q) => { const l = q.sewRandom(2); return l.length ? `Mit Schwung! ${l.map((c) => cardName(c.id)).join(' und ')} sind jetzt genäht.` : 'Mit Schwung!'; } },
      { label: 'Um Käse bitten', hint: 'Bekomme 2 Naschereien.', run: (q) => { let n = 0; while (n < 2 && q.sweet()) n++; return n ? 'Käse haben sie keinen, aber Süßes.' : 'Deine Taschen sind schon voll.'; } },
    ],
  },
  staubecke: {
    name: 'Die staubige Ecke', text: 'In der Ecke liegt ein glänzendes Ding. Zwischen dir und dem Ding schlafen drei Wollmäuse, dicht an dicht.',
    options: (r) => [
      { label: 'Drüberschleichen', hint: 'Meistens geht es gut. Sonst gibt es Ärger.', run: (q) => { if (q.luckRng.chance(0.6)) { const id = q.relic(); q.gain(id); return `Auf Zehenspitzen … geschafft! ${relicName(id)} gehört dir.`; } q.hurt(pct(q, 0.16)); return `Eine niest. Dann beißen alle. Du verlierst ${pct(q, 0.16)} Watte und rennst.`; } },
      { label: 'Sie zudecken', hint: `Heile ${pct(r, 0.12)} Watte.`, run: (q) => { q.heal(pct(q, 0.12)); return 'Eine murmelt „Danke, Mama“. Dir wird ganz warm.'; } },
    ],
  },
  hausgeist: {
    name: 'Der Pfandleiher', text: 'Ein Marmeladenglas mit Zylinder. „Ich kaufe Watte“, sagt es. „Beste Preise. Sie wächst ja nach. Meistens.“',
    options: () => [
      { label: 'Etwas Watte verkaufen', hint: 'Verliere 8 Watte. Bekomme 55 Knöpfe.', run: (q) => { q.hurt(8); return `„Flauschig!“ Du bekommst ${q.earn(55)} Knöpfe.`; } },
      { label: 'Viel Watte verkaufen', hint: 'In dich passen 6 Watte weniger. Bekomme ein Fundstück.', run: (q) => { q.s.max -= 6; q.s.hp = Math.min(q.s.hp, q.s.max); const id = q.relic(); q.gain(id); return `Du bist jetzt schlanker und besitzt ${relicName(id)}.`; } },
      no('Kein Interesse', '„Sie finden mich im Regal“, sagt das Glas.'),
    ],
  },
  kuehlschranktuer: {
    name: 'Die Magnetbuchstaben', room: 'kueche', text: 'An der Kühlschranktür hängen bunte Buchstaben. Sie ordnen sich neu: „H-U-N-G-E-R ?“',
    options: (r) => [
      { label: '„J-A“ legen', hint: `Heile ${pct(r, 0.25)} Watte.`, run: (q) => { q.heal(pct(q, 0.25)); return 'Die Tür geht einen Spalt auf. Pudding!'; } },
      { label: '„M-U-T“ legen', hint: 'Bekomme eine genähte Karte.', run: (q) => { const c = q.cards(1, 'elite')[0]; q.add(c.id, true); return `Die Buchstaben klatschen. Du bekommst ${cardName(c.id)}, frisch genäht.`; } },
      { label: '„P-O-P-O“ legen', hint: 'Bekomme eine Nascherei.', run: (q) => (q.sweet() ? 'Alle Buchstaben kichern. Einer wirft dir etwas Süßes zu.' : 'Alle Buchstaben kichern. Deine Taschen sind leider voll.') },
    ],
  },
  murmelbahn: {
    name: 'Die Murmelbahn', text: 'Eine gewaltige Murmelbahn windet sich nach oben. Oben glitzert es. Unten liegt ein Helm mit einer Delle.',
    options: (r) => [
      { label: 'Hinaufklettern', hint: `Verliere ${pct(r, 0.08)} Watte. Bekomme 75 Knöpfe.`, run: (q) => { q.hurt(pct(q, 0.08)); return `Oben liegen ${q.earn(75)} Knöpfe. Hinunter geht es schneller als gedacht.`; } },
      { label: 'Eine Murmel schubsen', hint: 'Zerschlägt eine zufällige Startkarte.', run: (q) => { const n = q.s.deck.length; q.dropStarters(1); return q.s.deck.length < n ? 'Klack, klack, klack, rumms! Eine alte Karte ist hin. Zum Glück.' : 'Klack, klack, klack. Schön.'; } },
    ],
  },
  sockenpuppe: {
    name: 'Die andere Socke', acts: [1, 2], text: 'Eine Ringelsocke sitzt allein auf einer Schublade. „Hast du meinen Bruder gesehen? Er ist etwas … aufbrausend.“',
    options: (r) => [
      { label: '„Er sucht dich im Keller!“', hint: 'Bekomme das Sockenpaar.', shut: !r.s.past.some((p) => p.includes('socke')), run: (q) => { q.gain('sockenpaar'); return 'Sie weint vor Glück und knotet dir zum Dank ein Band um.'; } },
      { label: 'Sie trösten', hint: 'In dich passen 3 Watte mehr.', run: (q) => { q.grow(3); return 'Ihr drückt euch lange. Etwas Flausch bleibt hängen.'; } },
    ],
    when: (r) => !r.has('sockenpaar'),
  },
  mausezahn: {
    name: 'Die Zahnmaus', acts: [1, 2], when: (r) => !r.has('mausezahn') && !r.has('spielkarte'), text: 'Eine Maus mit Stirnlampe schleppt einen Sack. „Nachtschicht“, stöhnt sie. „Willst du mir was abnehmen? Der Sack ist viel zu schwer.“',
    options: () => [
      { label: 'Den spitzen Zahn', hint: `${RELICS.mausezahn.name}: ${RELICS.mausezahn.text}`, run: (q) => { q.gain('mausezahn'); return '„Vorsicht, der gehörte einem Hai. Sagt der Hai.“'; } },
      { label: 'Die Spielkarte', hint: `${RELICS.spielkarte.name}: ${RELICS.spielkarte.text}`, run: (q) => { q.gain('spielkarte'); return '„Die klebte unten im Sack. Keine Ahnung.“'; } },
    ],
  },
  bettkante: {
    name: 'Das alte Bilderbuch', acts: [2], text: 'Ein Bilderbuch liegt aufgeschlagen da. Auf der letzten Seite bist du zu sehen: im Bett, zugedeckt, mit einem Kuss auf der Stirn.',
    options: (r) => [
      { label: 'Die Seite lange ansehen', hint: 'Heile die Hälfte deiner Watte.', run: (q) => { q.heal(pct(q, 0.5)); return 'Du weißt wieder genau, wohin du willst.'; } },
      { label: 'Zurückblättern', hint: 'Nähe 2 Karten.', run: (q) => { q.s.ask = { kind: 'naehen', n: 2 }; return 'So viele Abenteuer. Du hast eine Menge gelernt.'; } },
      { label: 'Die Seite herausreißen', hint: `Bekomme ein seltenes Fundstück. Verliere ${pct(r, 0.18)} Watte.`, run: (q) => { q.hurt(pct(q, 0.18)); const id = q.relic(3); q.gain(id); return `Es tut weh, aber ${relicName(id)} fällt aus dem Einband.`; } },
    ],
  },
  raufmaus: {
    name: 'Der Raufboldclub', acts: [0], text: 'Hinter einer Fußleiste brennt Licht. „Mitglieder raufen, Gäste zahlen“, knurrt eine Klammerkrabbe mit Fliege.',
    options: (r) => [
      { label: 'Raufen!', hint: 'Kämpfe gegen zwei Klammerkrabben.', run: (q) => { q.fight(['klammer', 'klammer'], 'elite'); return ''; } },
      { label: 'Eintritt zahlen', hint: 'Zahle 40 Knöpfe. Nähe eine Karte.', shut: r.s.knoepfe < 40, run: (q) => { q.s.knoepfe -= 40; q.s.ask = { kind: 'naehen', n: 1 }; return 'Man zeigt dir ein paar schmutzige Tricks.'; } },
      no('Leise zurück', 'Du warst nie hier.'),
    ],
  },
  badespiegel: {
    name: 'Der beschlagene Spiegel', room: 'bad', text: 'Auf dem beschlagenen Spiegel erscheint Buchstabe für Buchstabe: „WER IST HIER DAS FLAUSCHIGSTE TIER?“',
    options: (r) => [
      { label: '„Ich!“ hinschreiben', hint: 'Bekomme eine seltene Karte und einen schlechten Traum.', run: (q) => { const c = q.cards(1, 'boss')[0], d = q.badDream(); q.take(c); q.add(d); return `Der Spiegel nickt anerkennend und reicht dir ${cardName(c.id)}. ${cardName(d)} klebt hinten dran.`; } },
      { label: '„Du!“ hinschreiben', hint: `Heile ${pct(r, 0.25)} Watte.`, run: (q) => { q.heal(pct(q, 0.25)); return 'Der Spiegel wird ganz rosa. Warmer Dampf hüllt dich ein.'; } },
      { label: 'Ein Herz malen', hint: 'Nähe eine zufällige Karte.', run: (q) => { const c = q.sewRandom(1)[0]; return c ? `Jemand malt von innen ein zweites Herz dazu. ${cardName(c.id)} ist jetzt genäht.` : 'Jemand malt von innen ein zweites Herz dazu.'; } },
    ],
  },
  schaumbad: {
    name: 'Das Schaumbad', room: 'bad', text: 'Im Waschbecken steht warmes Wasser mit einem Berg aus Schaum. Ein Gummifrosch rückt zur Seite. „Ist noch Platz.“',
    options: (r) => [
      { label: 'Hineinsteigen', hint: `Heile ${pct(r, 0.35)} Watte. Du verlierst 25 Knöpfe.`, shut: r.s.knoepfe < 25, run: (q) => { q.heal(pct(q, 0.35)); q.s.knoepfe -= 25; return 'Herrlich. Erst beim Abtrocknen merkst du, dass ein paar Knöpfe im Abfluss verschwunden sind.'; } },
      { label: 'Gründlich schrubben', hint: 'Wirf eine Karte aus dem Deck.', run: (q) => { q.s.ask = { kind: 'raus', n: 1 }; return 'Der Frosch schrubbt dir den Rücken. Etwas Altes geht dabei ab.'; } },
      { label: 'Im Schaum tauchen', hint: 'Meistens findest du Knöpfe. Manchmal zwickt dich etwas.', run: (q) => { if (q.luckRng.chance(0.7)) return `Du tauchst mit einem Bart aus Schaum und ${q.earn(70)} Knöpfen auf.`; q.hurt(pct(q, 0.12)); return `Aua! Der Stöpsel hat Zähne. Du verlierst ${pct(q, 0.12)} Watte.`; } },
    ],
  },
  waeschekorb: {
    name: 'Der Wäschekorb', acts: [0], text: 'Ein Korb voll warmer Wäsche, frisch aus dem Trockner. Irgendwo tief darin schnarcht es leise.',
    options: (r) => [
      { label: 'Dazukuscheln', hint: 'In dich passen 4 Watte mehr.', run: (q) => { q.grow(4); return 'Eine müde Strickjacke legt einen Ärmel um dich.'; } },
      { label: 'Taschen durchsuchen', hint: 'Bekomme 45 Knöpfe.', run: (q) => `Ein Kassenzettel, ein Bonbonpapier und ${q.earn(45)} Knöpfe.` },
      { label: 'Den Schnarcher wecken', hint: 'Kämpfe gegen zwei Motten. Es gibt eine Raufboldbelohnung.', shut: r.s.hp < r.s.max * 0.25, run: (q) => { q.fight(['motte', 'motte'], 'elite'); return ''; } },
    ],
  },
  sternwarte: {
    name: 'Das Fernrohr', acts: [1, 2], text: 'Auf der Fensterbank steht ein Fernrohr aus Klopapierrollen. Eine Zinnfigur mit Schal winkt dich heran. „Heute sind sie besonders klar.“',
    options: (r) => [
      { label: 'Nach dem eigenen Bett suchen', hint: 'In dich passen 7 Watte mehr.', run: (q) => { q.grow(7); return 'Da! Ganz oben brennt noch Licht. Jemand hat dein Kissen aufgeschüttelt.'; } },
      { label: 'Sich etwas wünschen', hint: `Verliere ${pct(r, 0.1)} Watte. Wähle eine Karte und verdopple sie.`, run: (q) => { q.hurt(pct(q, 0.1)); q.s.ask = { kind: 'doppelt', n: 1 }; return 'Man muss die Augen sehr fest zukneifen. Aber es klappt.'; } },
      { label: 'Das Fernrohr zerlegen', hint: 'Bekomme 2 Naschereien.', run: (q) => { let n = 0; while (n < 2 && q.sweet()) n++; return n ? 'Innen drin sind Bonbons. Die Zinnfigur seufzt: „Dafür war es gedacht.“' : 'Innen drin sind Bonbons, aber deine Taschen sind voll.'; } },
    ],
  },
  schneiderpuppe: {
    name: 'Die Schneiderpuppe', text: 'Eine Schneiderpuppe ohne Kopf verbeugt sich. An ihr hängt ein Schild: „Änderungen aller Art. Bitte stillhalten.“',
    options: (r) => [
      { label: 'Enger machen lassen', hint: 'In dich passen 5 Watte weniger. Wirf 2 Karten aus dem Deck.', run: (q) => { q.s.max -= 5; q.s.hp = Math.min(q.s.hp, q.s.max); q.s.ask = { kind: 'raus', n: 2 }; return 'Ein Zupfen hier, ein Schnitt da. Du fühlst dich beweglich.'; } },
      { label: 'Verzieren lassen', hint: 'Zahle 60 Knöpfe. Nähe 2 Karten.', shut: r.s.knoepfe < 60, run: (q) => { q.s.knoepfe -= 60; q.s.ask = { kind: 'naehen', n: 2 }; return 'Goldfaden! Und das in dieser Gegend.'; } },
      no('Stillhalten und gehen', 'Sie winkt dir mit dem Maßband nach.'),
    ],
  },
  verlorenerbaer: {
    name: 'Der kleine Knuffel', acts: [0, 1], text: 'Ein winziger Anhänger mit Ohren sitzt neben einem Schlüsselring und schluchzt. „Ich bin vom Rucksack gefallen.“',
    options: (r) => [
      { label: 'Ihn ein Stück tragen', hint: `Verliere ${pct(r, 0.12)} Watte. Bekomme ein Fundstück.`, run: (q) => { q.hurt(pct(q, 0.12)); const id = q.relic(2); q.gain(id); return `Er wird mit jedem Schritt schwerer. Am Haken angekommen, schenkt er dir ${relicName(id)}.`; } },
      { label: 'Ihm Mut zusprechen', hint: 'Bekomme eine genähte Karte.', run: (q) => { const c = q.cards(1, 'fight')[0]; q.add(c.id, true); return `„Du kannst das auch allein“, sagst du. Er übt gleich mit dir: ${cardName(c.id)}.`; } },
      { label: 'Etwas Süßes teilen', hint: 'Gib eine Nascherei her. Heile die Hälfte deiner Watte.', shut: !r.s.candy.some(Boolean), run: (q) => { q.s.candy[q.s.candy.findIndex(Boolean)] = null; q.heal(pct(q, 0.5)); return 'Ihr esst schweigend. Danach ist alles halb so schlimm.'; } },
    ],
  },
};
