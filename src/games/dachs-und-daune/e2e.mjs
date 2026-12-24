/** Looks for clues, turns one round with the thumb, survives a reload, catches a fib and files the report. */
export default async ({ page, check, drag }) => {
  const game = (f) => page.evaluate(`(() => { const d = __game.debug, F = d.fall, A = F?.akte, b = d.buehne; return ${f}; })()`);
  const ruht = () => page.waitForFunction(() => __game.debug.fall?.ruht && document.querySelector('.dd-tisch.ruht'));
  const reden = async () => { for (let i = 0; i < 120 && (await page.locator('.dd-rede').count()); i++) { await page.locator('.dd-rede').tap({ timeout: 1000 }).catch(() => {}); await page.waitForTimeout(40); } };
  /** Taps a place in the room, given in room units. */
  const tipp = async (x, y, z) => { await game(`(b.schau(${x}, true, ${y}))`); const [px, py] = await game(`(() => { const s = b.schirm([${x}, ${y}, ${z}]), c = d.ui.w.view.css; return [s.x * c, s.y * c]; })()`); await page.touchscreen.tap(px, py); };

  await page.locator('.dd-haupt').tap();
  await page.waitForSelector('.dd-rede'); await page.waitForTimeout(400);
  await page.locator('.dd-vor').tap(); await ruht();
  const cam = await game('b.camX'); await drag([[0.8, 0.3], [0.3, 0.3]]); check((await game('b.camX')) > cam + 20, 'dragging does not move the picture');

  await tipp(3.6, 0.1, 1.6); await page.locator('.dd-tisch.spur > .key').tap(); await ruht();
  check(await game(`A.s.spuren.includes('spuren')`), 'a tapped clue is not in the notebook');
  await tipp(6.4, 2.7, -0.8); await page.waitForSelector('.dd-teller');
  for (let i = 0; i < 12 && !(await page.locator('.dd-tipp.fund').count()); i++) { await drag([[0.45, 0.3], [0.52, 0.3]]); await page.waitForTimeout(450); }
  check(await game(`A.gedreht('muetze')`), 'turning the nightcap round does not show its back');
  await page.locator('.dd-tisch.spur > .key').tap(); await ruht();

  await page.reload(); await page.waitForSelector('[data-ready]'); await page.locator('.dd-haupt').tap(); await ruht();
  check(await game(`A.s.spuren.length === 2 && A.gedreht('muetze')`), 'the case is not where it was after a reload');

  await tipp(1.3, 1.2, 0.7); await page.waitForSelector('.dd-rede'); await reden();
  await page.locator('.dd-frage', { hasText: 'heute Nacht' }).tap(); await reden();
  await game(`A.finde('netz')`);
  const klage = async (spur) => { await page.locator('.dd-zweifel').tap(); await page.locator('.dd-satz').first().tap(); await page.locator('.dd-kachel', { hasText: spur }).tap(); await page.waitForSelector('.dd-rede'); await reden(); };
  await klage('Spinnennetz'); check((await game('A.s.fehler')) === 1, 'a wrong clue does not cost a biscuit');
  await klage('Schlafmütze'); check(await game(`A.kennt('gestanden')`), 'the right clue does not uncover the fib');

  // The rest is played by the hint engine; the report is written by hand.
  await game(`(['riegel', 'plan', 'torte'].forEach((x) => A.finde(x)), A.drehe('torte'), ['tuer', 'essen'].forEach((x) => A.frage(x)), F.bereitGemeldet = true, F.tisch())`);
  await page.setViewportSize({ width: 320, height: 568 });
  await page.locator('.dd-loesen').tap({ force: true });
  await page.locator('.dd-wortkopf', { hasText: 'Pauline' }).tap();
  for (const w of ['Einbruch', 'von innen', 'Hunger']) await page.locator('.dd-wort-wahl', { hasText: w }).tap();
  check(await page.evaluate(() => { const e = document.querySelector('.dd-inhalt'); return e.scrollWidth <= e.clientWidth; }), 'the report is wider than a small phone');
  await page.locator('.bericht .dd-knoepfe .key').tap();
  check(/ein Wort/.test(await page.locator('.dd-tipp.nein').innerText()), 'the report does not say how many words are wrong');
  await page.locator('.dd-luecke', { hasText: 'Einbruch' }).tap(); await page.locator('.dd-wort-wahl', { hasText: 'Schlafwandeln' }).tap();
  await page.locator('.bericht .dd-knoepfe .key').tap();
  for (let i = 0; i < 300 && !(await page.locator('.ergebnis').count()); i++) { const v = page.locator('.dd-vor'); await ((await v.count()) ? v : page.locator('.dd-rede.voll')).tap({ timeout: 300, force: true }).catch(() => {}); await page.waitForTimeout(60); }
  check((await game('d.f.d.geloest.torte?.pfoten')) >= 1, 'the solved case is not remembered');
  await page.locator('.ergebnis .key').tap(); await page.waitForFunction(() => __game.debug.amt?.ruht);

  // A small puzzle, solved with taps.
  await game(`(d.krumelakten(), d.akten.spiel('sitz', 1, 5))`);
  const p = await page.evaluate(() => __game.debug.akten.offen);
  for (let g = 0; g < p.platz.length; g++) await page.locator('.dd-sitz').nth(p.platz[g]).tap();
  for (let d = 0; d < p.gabe.length; d++) await page.locator('.dd-teller2').nth(p.platz[p.gabe.indexOf(d)]).tap();
  await page.locator('.sitz .dd-knoepfe .key').tap(); await page.waitForSelector('.ergebnis');
  check((await game('d.f.d.krumen')) === 3, 'a solved puzzle brings no crumbs');
};
