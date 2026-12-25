/** A first day on the farm by thumb: walk, stroke the beds, hold the button, trade, sleep, and find it all again after a reload. */
export default async ({ page, check, drag }) => {
  const world = (f) => page.evaluate(`(() => { const d = __game.debug, w = d.world, s = w.s; return ${f}; })()`);
  const spot = async (x, y) => page.evaluate(([x, y]) => { const c = document.querySelector('canvas').getBoundingClientRect(), k = c.width / document.querySelector('canvas').width, [a, b] = __game.debug.view.toScreen(x, y); return [(a * k) / innerWidth, (b * k) / innerHeight]; }, [x, y]);
  const press = async (label) => { await page.waitForTimeout(520); await page.getByText(label, { exact: true }).tap(); };
  await page.getByText('Los geht’s').tap();
  await press('Umblättern'); await press('Los geht’s');

  const x = await world('s.x'), thumb = await drag([[0.4, 0.6], [0.7, 0.6]], { hold: true });
  await page.waitForTimeout(500); await thumb.up();
  check((await world('s.x')) > x + 0.8, 'dragging right does not move Pip right');

  // Rest a finger on a bed, then stroke along the row.
  await world('(s.debris = {}, w.refresh(), s.x = 10.5, s.y = 31.4, d.view.jump(), 0)');
  await page.waitForTimeout(150);
  const from = await spot(8.5, 32.5), to = await spot(12.5, 32.5);
  const finger = await drag([from], { hold: true }); await finger.up();
  await page.waitForTimeout(700);
  const start = await world('Object.keys(s.plots).length');
  const brush = await page.context().newCDPSession(page), size = page.viewportSize(), touch = (type, p) => brush.send('Input.dispatchTouchEvent', { type, touchPoints: p ? [{ x: p[0] * size.width, y: p[1] * size.height, id: 1 }] : [] });
  await touch('touchStart', from.map((v, i) => (i ? v : v + 0.09))); await page.waitForTimeout(380);
  for (let i = 1; i <= 8; i++) await touch('touchMove', [from[0] + 0.09 + ((to[0] - from[0] - 0.09) * i) / 8, from[1]]);
  await touch('touchEnd');
  await page.waitForFunction((n) => Object.keys(__game.debug.world.s.plots).length >= n + 3, start, { timeout: 8000 }).catch(() => check(false, 'stroking over the field does not till a row'));

  // One thumb on the button does the whole row.
  await page.waitForFunction(() => !__game.debug.world.jobs.length && !__game.debug.world.act);
  const b = await page.locator('.bb-act').boundingBox(), at = [(b.x + 40) / size.width, (b.y + 40) / size.height];
  await touch('touchStart', at);
  await page.waitForFunction(() => (__game.debug.world.s.stats.sown ?? 0) >= 4, null, { timeout: 8000 }).catch(() => check(false, 'holding the button does not keep sowing'));
  await touch('touchEnd');

  // The crate: sold over night.
  await world('(s.bag.erdbeere = 4, s.x = 13.5, s.y = 28.7, w.jobs = [], d.view.jump(), 0)');
  await page.waitForTimeout(400);
  await page.locator('.bb-act').tap();
  await page.getByLabel('Erdbeere, 4').tap(); await page.getByText('Alle 4').tap();
  check((await world('s.bin.erdbeere')) === 4, 'the crate stays empty');
  const minute = await world('s.minute'); await page.waitForTimeout(300);
  check((await world('s.minute')) === minute, 'time passes while a window is open');
  await page.getByLabel('Schließen').tap();
  const money = await world('s.money');
  await world('(d.sleep(false), 0)');
  await press('Aufstehen');
  check((await world('s.day')) === 1 && (await world('s.money')) === money + 4 * 42, 'the night did not pay for the crate');

  await page.goBack();
  check(await page.locator('dialog[open]').isVisible(), 'the back gesture does not pause');
  await page.getByText('Weiterspielen').tap();

  const plots = await world('JSON.stringify(s.plots)');
  await page.reload(); await page.waitForSelector('[data-ready]');
  await page.getByText('Weiter', { exact: true }).tap();
  check((await world('s.day')) === 1 && (await world('JSON.stringify(s.plots)')) === plots, 'the farm is lost after a reload');

  // Home: through the door, put up the chair Aunt Butterblum left, and out again over the mat.
  await world('(s.x = 9.5, s.y = 28.6, w.jobs = [], d.view.jump(), 0)');
  await page.waitForFunction(() => document.querySelector('.bb-act').ariaLabel === 'Hinein'); await page.locator('.bb-act').tap();
  await page.waitForFunction(() => __game.debug.world.stube); await page.waitForTimeout(700);
  const cozy = await world('w.cozy');
  await page.getByLabel('Einrichten').tap(); await page.getByLabel('Stuhl, 1').tap();
  await page.getByText('Hinstellen', { exact: true }).tap(); await page.getByText('Fertig', { exact: true }).tap();
  check((await world('w.cozy')) === cozy + 2, 'the chair does not stand in the house');
  await page.keyboard.down('ArrowDown'); await page.waitForFunction(() => !__game.debug.world.stube, null, { timeout: 5000 }).catch(() => check(false, 'the door mat does not lead outside')); await page.keyboard.up('ArrowDown');
  await page.waitForTimeout(700);

  // A whole feast game: from the table over the last second to the card and back onto the farm.
  await world('(s.day = 9, s.minute = 720, s.x = 55, s.y = 36.3, d.menus.site("tafel"), 0)');
  await page.getByText('Spielen', { exact: true }).tap();
  await page.waitForFunction(() => __game.debug.world.party);
  check(await page.locator('.bb-party').isVisible() && !(await page.locator('.bb-act').isVisible()), 'the feast game does not take over the screen');
  await world('(w.party.ready = 0, w.party.score = 17, w.party.t = 44.8, 0)');
  await page.getByText('Genug gespielt').waitFor(); await page.waitForTimeout(600); await page.getByText('Genug gespielt').tap();
  check((await world('s.party.fruehling')) >= 17 && (await world('w.party')) === null && (await world('s.minute')) < 725, 'the feast game is not booked');
  check(await page.locator('.bb-act').isVisible(), 'the buttons do not come back after the feast game');

  // An invitation: from the pill through a whole scene by thumb, answer included, to the card with the present.
  await world('(s.day = 26, s.nextInvite = 0, d.PERSON_IDS.forEach((p) => (s.people[p].met = 1)), w.invites(), 0)');
  check((await world('s.invite')) === 'willkommen', 'nobody invites Pip');
  await page.locator('.bb-goal.call').tap(); await page.waitForTimeout(600); await page.getByText('Hingehen').tap();
  await page.waitForFunction(() => document.querySelector('.bb-line2'));
  await page.goBack(); check(await page.locator('dialog[open]').isVisible(), 'a scene cannot be paused'); await page.getByText('Weiterspielen').tap();
  let asked = false;
  for (let i = 0; i < 90 && (await world('!!w.stage')); i++) { const pick = page.locator('.bb-options button').first(); if (await pick.isVisible()) { asked = true; await page.waitForTimeout(400); await pick.tap({ timeout: 2000 }).catch(() => {}); } else await page.locator('.bb-scene').tap({ position: { x: 100, y: 300 }, timeout: 2000 }).catch(() => {}); await page.waitForTimeout(200); }
  check(asked, 'the scene does not ask Pip');
  await page.waitForTimeout(700); await page.getByText('Das war schön').tap();
  check((await world('s.stories.willkommen')) === 26 && (await world('s.bag.honigmilch')) >= 1 && (await world('d.mode')) === 'play', 'the scene leaves nothing behind');
  check(await page.locator('.bb-act').isVisible(), 'the buttons do not come back after the scene');
};
