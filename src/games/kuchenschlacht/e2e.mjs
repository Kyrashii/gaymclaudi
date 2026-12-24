/** What only a real screen shows: thumbs hit the right tile, sheets work, a pause is a pause, a killed tab loses nothing. */
export default async ({ page, check, drag }) => {
  const world = (f) => page.evaluate(`(() => { const d = __game.debug, w = d.world; return ${f}; })()`);
  const tile = async (c, r) => {
    const [x, y] = await page.evaluate(([c, r]) => { const v = __game.debug.view, s = v.screen(c * 24 + 12, r * 24 + 12), k = document.querySelector('canvas').getBoundingClientRect().width / v.r.width; return [s.x * k, s.y * k]; }, [c, r]);
    await page.touchscreen.tap(x, y); await page.waitForTimeout(300);
  };
  await page.getByText('Los geht’s').tap();
  await page.getByText('Ab in die Küche').tap();
  await page.waitForTimeout(400);
  await tile(3, 4);
  await page.getByLabel('Toaster', { exact: true }).tap();
  await page.getByText('Bauen').tap();
  check((await world('w.towers.length')) === 1 && (await world('w.towers[0].c * 10 + w.towers[0].r')) === 34, 'the toaster does not stand where the thumb tapped');
  await page.waitForTimeout(300);
  await tile(2, 3);
  check((await world('w.cleared.length')) === 1 && (await world('w.coins')) === 115, 'the molehill cannot be cleared');
  await world('w.coins = 400');
  await tile(3, 4);
  await page.locator('.ks-step').tap(); await page.locator('.ks-step').tap();
  await page.getByText('Waffelschleuder').tap();
  check((await world('w.towers[0].level * 10 + w.towers[0].path')) === 41, 'the master path was not taken');
  await page.locator('.ks-sheet .ks-x').tap();
  check(await page.locator('.ks-sheet').count() === 0, 'the sheet stays open');

  await page.getByText('Gäste rufen').tap();
  await page.waitForFunction(() => __game.debug.world.wave === 1 && __game.debug.world.guests.length > 0, null, { timeout: 8000 }).catch(() => check(false, 'nobody comes'));
  await page.getByLabel('Riesenpfannkuchen').tap();
  await tile(4, 1);
  check((await world('w.spells.pfannkuchen')) > 25, 'the pancake was not thrown');

  await page.goBack();
  check(await page.locator('dialog[open]').isVisible(), 'the back gesture does not pause');
  const t = await world('w.time');
  await page.waitForTimeout(400);
  check((await world('w.time')) === t, 'time passes during the pause');
  await page.reload();
  await page.waitForSelector('[data-ready]');
  await page.getByText('Weiterspielen: Krümelpfad').tap();
  await page.waitForTimeout(200);
  check(Math.abs((await world('w.time')) - t) < 2 && (await world('w.towers[0].level')) === 4, 'the game does not resume where it stopped');

  // Pulling a thing off the shelf carries it to its tile.
  await world('w.coins = 300');
  const [from, to] = await world('((free) => [free[0], free.at(-1)])([4, 5, 6, 7, 8].flatMap((r) => [2, 3, 4, 5, 6].map((c) => [c, r])).filter(([c, r]) => w.canStand(c, r)))');
  await tile(...from);
  const shelf = await page.getByLabel('Toaster', { exact: true }).boundingBox(), size = page.viewportSize(), goal = await page.evaluate(([c, r]) => { const v = __game.debug.view, s = v.screen(c * 24 + 12, r * 24 + 12), k = document.querySelector('canvas').getBoundingClientRect().width / v.r.width; return [s.x * k, s.y * k + 42]; }, to);
  await drag([[(shelf.x + 20) / size.width, (shelf.y + 30) / size.height], [goal[0] / size.width, goal[1] / size.height]]);
  await page.waitForTimeout(300);
  check(await world(`w.towerAt(${to})?.kind === 'toaster'`), 'a toaster pulled off the shelf does not land under the finger');

  // With the browser's bars on a small phone the map is taller than the screen and is dragged into view.
  await page.setViewportSize({ width: 320, height: 480 });
  await page.waitForTimeout(400);
  const y = await world('d.view.camY');
  await drag([[0.5, 0.4], [0.5, 0.62]]);
  await page.waitForTimeout(500);
  check((await world('d.view.camY')) < y - 4 && (await world('d.look.pick')) === null, 'dragging does not move the map');
  await page.setViewportSize({ width: 844, height: 390 });
  // Slow machines need a few frames until the map lies down and the camera rests.
  await page.waitForFunction(() => { const v = __game.debug.view, was = window.__cam; window.__cam = v.camX + v.camY; return v.flip && Math.abs(window.__cam - was) < 0.01; }, null, { polling: 250, timeout: 8000 });
  await tile(5, 6);
  await page.waitForFunction(() => { const p = __game.debug.look.pick; return p?.c === 5 && p.r === 6; }, null, { timeout: 4000 }).catch(() => check(false, 'after turning the phone taps land on the wrong tile'));

  // The cook hears the tap on its face, and goes where the next one lands.
  await page.setViewportSize(size);
  await page.evaluate(() => { const d = __game.debug; d.progress.data.sent = true; d.begin({ map: 'w3', mode: 'endlos', recipes: {}, kitchen: ['toaster'], seed: 2, cook: 'minka' }); });
  await page.locator('.ks-ingredient').nth(1).tap();
  await page.locator('.ks-ingredient').first().waitFor({ state: 'detached' });
  check((await world('Object.keys(w.perks).length')) === 1, 'the secret ingredient does not land in the pot');
  // The way is short: on a slow machine Minka may already be there when it is read.
  const [cx, cy] = await world('[w.cook.x, w.cook.y]');
  await page.getByLabel('Minka schicken').tap();
  await tile(4, 6);
  check((await world(`w.cook.path.length > 0 || Math.hypot(w.cook.x - ${cx}, w.cook.y - ${cy}) > 12`)) && (await world('d.look.pick')) === null, 'the cook does not go where the thumb points');

  // A cake tour: the van drives to the stop under the thumb, a feast pays a reward, and nothing is lost when the tab dies.
  await page.evaluate(() => { const d = __game.debug; for (const m of ['w1', 'w2', 'w3', 'w4', 'w5']) d.progress.data.stars[m] = 3; d.progress.data.cooks = ['minka', 'bruno', 'flora']; d.progress.write(); d.title(); });
  const trip = (f) => page.evaluate(`(() => { const d = __game.debug, r = d.journey.run; return ${f}; })()`);
  await page.getByText('Tortentour', { exact: true }).tap();
  await page.getByText('Losfahren').tap();
  await page.waitForFunction(() => __game.debug.mode === 'reise' && __game.debug.travel.spot(__game.debug.journey.run, 1).y > 0);
  await page.waitForTimeout(300);
  const lane = await trip('r.legs[0].rows[0].findIndex((s) => s)');
  const [sx, sy] = await page.evaluate((l) => { const d = __game.debug, s = d.travel.spot(d.journey.run, l), k = document.querySelector('canvas').getBoundingClientRect().width / d.view.r.width; return [s.x * k, s.y * k]; }, lane);
  await page.touchscreen.tap(sx, sy);
  check((await trip('d.journey.lane')) === lane, 'the stop under the thumb is not chosen');
  await page.getByText('Hinfahren').tap();
  await page.waitForFunction(() => __game.debug.mode === 'play', null, { timeout: 15000 }).catch(() => check(false, 'the van never arrives'));
  await page.evaluate(() => { const d = __game.debug; d.world.slices = 11; d.world.phase = 'won'; d.finish(); });
  await page.locator('.ks-ingredient').first().tap();
  await page.getByText('Hinfahren').waitFor();
  const kept = await trip('JSON.stringify([r.slices, r.tips, r.kitchen, r.row])');
  check(await trip('r.slices === 11 && r.kitchen.length === 4 && r.row === 0'), 'the reward or the bitten cake did not make it into the van');
  await page.reload();
  await page.waitForSelector('[data-ready]');
  await page.getByText('Tortentour', { exact: true }).tap();
  await page.getByText('Weiterfahren').tap();
  check((await trip('JSON.stringify([r.slices, r.tips, r.kitchen, r.row])')) === kept, 'a tour does not go on where it stopped');
};
