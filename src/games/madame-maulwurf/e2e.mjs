/** The first table is laid with a finger, survives a killed tab and gives its picture; the salon carries cards; nothing is cut off on small screens. */
export default async ({ page, check, drag }) => {
  const game = (f) => page.evaluate(`(() => { const { tisch, salon, save, b } = __game.debug, s = save.data, run = (t) => { for (let i = 0; i < t * 60; i++) __game.update(1 / 60); }, at = (x, y) => [x / b.w, y / b.h]; return ${f}; })()`);
  const tap = async ([x, y]) => { const v = page.viewportSize(); await page.touchscreen.tap(x * v.width, y * v.height); };
  const card = (i) => game(`(() => { const p = tisch.platz(${i}), k = tisch.ort.bk; return at(p.x + 17 * k, p.y + 40 * k); })()`);

  await page.locator('.mm-titel .key').tap();
  for (let i = 0; i < 8 && (await page.locator('.mm-rede').count()); i++) await page.locator('.mm-rede').tap();
  await page.locator('[data-tu=legen]').tap();
  await game('run(2)');
  const first = await game('tisch.naechste()'); await tap(await card(first));
  check((await game('tisch.zuege.join()')) === String(first), 'a tap does not take the free card');
  await page.locator('[data-tu=zurueck]').tap();
  check((await game('tisch.zuege.length')) === 0, 'undo takes nothing back');
  await tap(await card(first)); await tap(await game('at(tisch.ort.stapel.x + 17, tisch.ort.stapel.y + 20)'));
  const moves = await game('tisch.zuege.join()'); check(moves === `${first},z`, 'the stock gives no card');

  await page.evaluate(() => window.dispatchEvent(new Event('pagehide')));
  await page.reload(); await page.waitForSelector('[data-ready]');
  await page.locator('.mm-titel .key').tap(); await page.locator('[data-gast="0"]').tap(); await page.locator('[data-tu=legen]').tap();
  check((await game('tisch.zuege.join()')) === moves, 'the open table is not as it was after a reload');
  // The hints of the crystal ball lead to the end.
  await game('(() => { tisch.zurueck(); tisch.zurueck(); for (let i = 0; i < 90 && !tisch.vorbei; i++) { tisch.tippZug = null; tisch.tipp(); tisch.tu(tisch.tippZug.z); run(0.4); } run(4); })()');
  await page.locator('[data-tu=weiter]').tap();
  check((await game('s.kerzen[0]')) === 2, 'a table won with hints does not give two candles');

  // A card of the salon follows the finger.
  await page.locator('[data-nav=salon]').tap(); await page.locator('[data-spiel=freecell]').tap(); await game('run(3)');
  await drag(await game('[8, 0].map((h) => { const n = salon.p.haufen[h].karten.length, z = n ? salon.ziel(h, n - 1) : salon.ort[h]; return at(z.x + 9, z.y + 20); })'));
  check((await game('salon.p.haufen[0].karten.length')) === 1, 'the card was not carried to the free cell');

  await page.setViewportSize({ width: 320, height: 568 }); await game('(s.kerzen.fill(3), s.meister.fill(2), s.gross.push("wolke", "brille", "wurm"), 0)');
  const wide = () => page.evaluate(() => [...document.querySelectorAll('.mm-in *')].filter((e) => e.getClientRects().length && (e.getBoundingClientRect().right > innerWidth + 1 || e.getBoundingClientRect().left < -1)).map((e) => `${e.className || e.tagName} ${e.textContent.slice(0, 20)}`).join());
  for (const open of ['reise(7)', 'gespraech(0)', 'meisterKarte()', 'buch(3)', 'tasche("gross")', 'tasche("hut")', 'tageskarte(0)', 'nachtKarte()', 'salonListe()', 'lege({ art: "reise", n: 80 })', 'stillKarte()', 'spieleSalon("spider2")']) {
    await game(`(__game.debug.${open}, 0)`); await page.waitForTimeout(300);
    check(!(await wide()), `${open} is wider than the screen: ${await wide()}`);
  }
};
