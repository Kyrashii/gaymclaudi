/** Plays the first minutes with fingers: build, look around, zoom, paint a way, read a card, leave and come back. */
export default async ({ page, check, drag }) => {
  const get = (f) => page.evaluate(`(() => { const d = __game.debug, w = d.world, v = d.view; return ${f}; })()`);
  const skip = (s) => page.evaluate((s) => { for (let i = 0; i < s * 60; i++) __game.update(1 / 60); }, s);
  const talk = async () => { await page.locator('.kh-say p').tap(); await page.getByText('Alles klar').tap(); };
  const size = page.viewportSize(), spot = async (x, y) => { const [a, b, w, h] = await get(`[...v.toScreen(${x}, ${y}), v.w, v.h]`); return [a / w, b / h]; };

  await page.getByText('Los geht’s').tap(); await talk();
  await page.locator('.kh-build').tap(); await page.locator('[data-plan=beeren], [data-plan]').first().tap();
  check(await get('d.ghost && d.ghost.ok'), 'the suggested spot is not free');
  const from = await get('({ x: d.ghost.x, y: d.ghost.y })'), at = await spot(from.x + 1, from.y + 1);
  await drag([at, [at[0], at[1] + 0.14]]);
  check((await get('d.ghost.y')) > from.y, 'the ghost does not follow the finger');
  check((await get('w.s.houses.length')) === 1, 'dragging already built something');
  for (let i = 0; i < 6 && !(await get('d.ghost.ok')); i++) { const g = await get('({ x: d.ghost.x, y: d.ghost.y })'), p = await spot(g.x + 1, g.y + 1); await drag([p, [p[0] + 0.1, p[1]]]); }
  await page.locator('.yes').tap();
  check((await get('w.s.houses.length')) === 2, 'the check mark did not place the house');

  const x = await get('v.x'); await drag([[0.7, 0.55], [0.35, 0.55]]);
  check((await get('v.x')) > x + 2, 'dragging does not move the meadow');
  const wide = await get('v.w'), cdp = await page.context().newCDPSession(page), two = (d) => [{ x: size.width / 2 - d, y: size.height / 2, id: 1 }, { x: size.width / 2 + d, y: size.height / 2, id: 2 }];
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: two(130).slice(0, 1) }); await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: two(130) });
  for (const d of [110, 90, 70, 60]) await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: two(d) });
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
  check((await get('v.w')) > wide, 'pinching does not zoom out');

  await skip(45);
  check(await get('w.s.houses[1].ok'), 'nobody built the house');
  if (await page.locator('.kh-talk').count()) await talk();
  await page.getByRole('button', { name: 'Dorfbuch' }).last().tap();
  const t = await get('w.s.t'); await skip(3); check((await get('w.s.t')) === t, 'the clock runs behind the open book');
  await page.locator('.kh-panel .kh-x').tap();
  await page.evaluate(() => { const v = __game.debug.view, h = __game.debug.world.s.houses[1]; v.goTo(h.x + 1, h.y + 1); }); await skip(0.1); await page.waitForTimeout(900);
  const h = await spot(await get('w.s.houses[1].x + 1'), await get('w.s.houses[1].y + 1')); await page.touchscreen.tap(h[0] * size.width, h[1] * size.height);
  check(await page.locator('.kh-sheet').isVisible(), 'tapping a house shows no card'); await page.locator('.kh-sheet .kh-x').tap();

  await page.evaluate(() => { const { world } = __game.debug; world.s.stock.kiesel = 9; __game.debug.build('weg'); });
  await drag([[0.3, 0.5], [0.6, 0.5]]); const ways = await get('w.ways.filter((q) => q).length'); check(ways > 1, 'painting makes no way');
  check((await get('w.s.stock.kiesel')) === 9 - ways, 'the way did not cost its pebbles');
  await page.getByText('Fertig').tap();

  const pop = await get('w.s.houses.length'); await page.evaluate(() => __game.debug.store()); await page.waitForTimeout(100); await page.reload(); await page.waitForSelector('[data-ready]');
  await page.getByRole('button', { name: /^Weiter / }).tap(); check((await get('w.s.houses.length')) === pop, 'the village is gone after a reload');
};
