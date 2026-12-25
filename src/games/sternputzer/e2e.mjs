/** What a phone does to this game: thumbs that lift, a second finger, a killed tab. */
export default async ({ page, check, drag }) => {
  const world = (f) => page.evaluate(`(() => { const d = __game.debug, w = d.world; return ${f}; })()`);
  await page.getByRole('button', { name: 'Losputzen' }).tap();
  await page.waitForFunction(() => __game.debug.mode === 'flight');
  const x = await world('w.x');
  const thumb = await drag([[0.5, 0.8], [0.72, 0.8]], { hold: true });
  await page.waitForTimeout(400);
  check((await world('w.x')) > x + 35, 'the ship does not follow the thumb');
  check((await world('d.pace')) === 1, 'time is slow although the thumb is down');
  await world('w.gauge = 100');
  await thumb.second(page.locator('.sp-special'));
  await page.waitForTimeout(150);
  check((await world('w.gauge')) < 100, 'the foam button ignores a second finger');
  await thumb.up();
  await page.waitForTimeout(700);
  check((await world('d.pace')) < 0.2, 'time does not slow down when the thumb lifts');
  check(await page.locator('.sp-rest').isVisible(), 'nothing says why time is slow');

  await page.goBack();
  check(await page.locator('dialog[open]').isVisible(), 'the back gesture does not pause');
  await page.getByText('Weiterspielen').tap();

  // Runs into the second section, then the tab dies.
  await page.evaluate(() => { const d = __game.debug; d.auto(true); while (d.world.section < 1) { __game.update(1 / 60); } });
  const score = await world('w.checkpoint.score');
  check(score > 0, 'nothing was scored in the first section');
  await page.reload();
  await page.waitForSelector('[data-ready]');
  await page.getByRole('button', { name: 'Weiterfliegen' }).tap();
  await page.waitForFunction(() => __game.debug.mode === 'flight' && __game.debug.world.section === 1);
  check((await world('w.score')) >= score, 'the score is lost after a reload');

  // The first thing that floats by explains itself.
  await page.evaluate(() => { const d = __game.debug; while (!d.progress.data.seen.length) __game.update(1 / 60); });
  check((await world('d.progress.data.seen[0]')) === 'fluse', 'the first floating thing is not booked as seen');
  await page.evaluate(() => { const d = __game.debug, w = d.world; w.hp = 1; w.safe = 0; w.bullet(w.x, w.y, 0, 1); });
  await page.getByRole('button', { name: 'Hier weiterputzen' }).tap({ timeout: 8000 });
  check((await world('w.hp')) === 3 && (await world('w.section')) <= 1, 'the restart after a lost flight does not work');
  await page.evaluate(() => { const d = __game.debug; d.world.hp = d.world.maxHp = 99; d.auto(true); for (let i = 0; i < 9000 && d.mode === 'flight'; i++) __game.update(1 / 60); });
  await page.getByRole('button', { name: /Nächster Flug/ }).waitFor();
  check((await world('d.progress.log("staub-1").done')), 'the finished flight is not booked');
  await page.getByRole('button', { name: 'Zur Karte' }).tap();
  check((await page.locator('.sp-stage:enabled').count()) === 2, 'the second flight did not open');
  check(await page.evaluate(() => [...document.querySelectorAll('.game-sternputzer button, .sp-panel button')].filter((b) => b.offsetParent).every((b) => { const r = b.getBoundingClientRect(); return r.left >= 0 && r.right <= innerWidth && r.bottom <= innerHeight + 1; })), 'a button of the map is off the screen');

  // An endless flight stops for a find, and a tap on it goes on with it.
  await page.evaluate(() => { const d = __game.debug; d.fly({ mode: 'dauer' }); d.world.hp = 99; const bot = d.auto; bot(true); while (!d.world.choice) __game.update(1 / 60); bot(false); });
  const time = await world('w.time'), find = page.locator('.sp-choose .sp-row').first();
  await page.waitForTimeout(300);
  check((await world('w.time')) === time, 'the flight goes on behind the finds');
  await find.tap();
  await page.waitForFunction(() => !__game.debug.world.choice);
  check((await world('Object.keys(w.perks).length')) === 1 && !(await find.isVisible()), 'the find was not taken');
  await page.waitForTimeout(200);
  check((await world('w.time')) > time, 'the flight does not go on after the find');
};
