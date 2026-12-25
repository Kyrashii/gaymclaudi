/** A finger lays the first track, a killed tab keeps the ride, and the signal box, the valley and small screens hold up. */
export default async ({ page, check, drag }) => {
  const game = (f) => page.evaluate(`(() => { const { brett, werk, tal, save, r } = __game.debug, s = save.data, c = document.querySelector('canvas'), at = (p) => [p.x / c.width, p.y / c.height]; return ${f}; })()`);
  const cells = (list) => game(`${JSON.stringify(list)}.map((i) => at({ x: tal.lage.x + (i % 7 + 0.5) * 30, y: tal.lage.y + (Math.floor(i / 7) + 0.5) * 26 }))`);
  const way = (a, b) => game(`Array.from({ length: ${b - a + 1} }, (_, i) => at(brett.weg((${a} + i) / brett.track.l.sol.length)))`);

  await page.locator('.dn-titel .key').tap();
  for (let i = 0; i < 12 && (await page.locator('.dn-rede').count()); i++) await page.locator('.dn-rede').tap();
  check((await game('brett.track.l.sol')) === 'luulllu', 'the first ride is not the one this check knows');

  // Half the way, one step back, the tab gets killed, then the rest.
  await drag(await way(0, 4));
  check((await game('brett.track.moves')) === 'luul', 'the rails do not follow the finger');
  await page.locator('[data-tu=zurueck]').tap();
  check((await game('brett.track.rails')) < 4, 'undo takes nothing back');
  await drag(await way(0, 5));
  await page.evaluate(() => window.dispatchEvent(new Event('pagehide')));
  await page.reload(); await page.waitForSelector('[data-ready]');
  await page.locator('.dn-titel .key').tap(); await page.locator('.dn-los').tap();
  check((await game('brett.track.moves')) === 'luull', 'the open ride is not as it was after a reload');
  await drag(await way(5, 7));
  await page.locator('.dn-stempel').waitFor({ timeout: 8000 });
  check((await game('s.sterne[0]')) === 3, 'the shortest way does not give two stamps');
  await page.locator('.dn-karte .gross').tap();
  check((await game('brett.track.l.par')) !== 7 && (await page.locator('.dn-name b').textContent()).startsWith('1-2'), 'the next ride does not start');

  // The signal box: a tap on the switch turns it.
  await game('(s.sterne.fill(7, 0, 40), __game.debug.schicht(0, false))');
  const turn = () => game('[...werk.sim.plan.weichen.values()][0].on'), before = await turn(), v = page.viewportSize();
  const [x, y] = await game('(() => { const i = [...werk.sim.plan.weichen.keys()][0]; return at({ x: werk.lage.x + (i % 7 + 0.5) * 30, y: werk.lage.y + (Math.floor(i / 7) + 0.5) * 26 }); })()');
  await page.touchscreen.tap(x * v.width, y * v.height);
  check((await turn()) !== before, 'tapping the switch does not turn it');

  // The valley: rails by finger, a thing by tap, both still there later.
  await game('__game.debug.go("tal")');
  await drag(await cells([56, 57, 58]));
  check(await game('s.tal.gleis[57] === 5'), 'the finger lays no rails in the valley');
  await page.locator('[data-tool=teich]').tap(); await drag(await cells([62]));
  check((await game('s.tal.ding[62]')) === 'teich', 'the pond is not where it was put');

  // A neighbour's wish: tap the note, put the thing next door.
  await game('(s.wunsch = { kind: 1, id: "bank" }, __game.debug.go("tal"))');
  await page.locator('.dn-wunsch').tap(); await drag(await cells([31]));
  check((await game('s.lieb[1]')) === 1 && (await game('s.tal.ding[31]')) === 'bank', 'a wish next to the house is not granted');

  // Nothing may be cut off on the narrowest phone.
  await page.setViewportSize({ width: 320, height: 568 });
  await game('(s.wunsch = { kind: 1, id: "karussell" }, 0)');
  const wide = () => page.evaluate(() => [...document.querySelectorAll('.dn-in *')].filter((e) => e.getClientRects().length && !e.closest('.dn-band') && (e.getBoundingClientRect().right > innerWidth + 1 || e.scrollWidth > e.clientWidth + 5 && getComputedStyle(e).display !== 'inline' && !e.matches('.dn-name b'))).map((e) => `${e.className || e.tagName} ${e.textContent.slice(0, 20)}`).join());
  for (const [name, open] of [['map', 'go("karte")'], ['days', 'tageskarte()'], ['shifts', 'werkliste()'], ['friends', 'buch()'], ['friend', 'freund(5)'], ['shed', 'go("schuppen")'], ['valley', 'go("tal")'], ['ride', 'fahre({ n: 80 })'], ['present', 'belohne(0, 5, () => {})']]) {
    await game(`(__game.debug.${open}, 0)`); await page.waitForTimeout(350);
    check(!(await wide()), `${name} is wider than the screen: ${await wide()}`);
  }
};
