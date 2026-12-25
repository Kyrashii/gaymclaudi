/** Two thumbs, a spring, a swipe and a killed tab. */
export default async ({ page, check, drag }) => {
  const world = (f) => page.evaluate(`(() => { const d = __game.debug, w = d.world; return ${f}; })()`);
  await page.getByRole('button', { name: 'Losrollen' }).tap();
  await page.getByRole('button', { name: /Eichelernte/ }).tap();
  check((await world('w.quest?.m.id')) === 'eicheln', 'the chosen errand did not start');
  const pull = await drag([[0.5, 0.6]], { hold: true });
  await page.waitForFunction(() => __game.debug.world.power > 0.2, null, { timeout: 5000 }).catch(() => check(false, 'holding does not wind up the spring'));
  await pull.up();
  await page.waitForFunction(() => !__game.debug.world.waiting);
  const left = await drag([[0.2, 0.8]], { hold: true });
  await page.waitForTimeout(120);
  check(await world('w.ph.flippers.filter((f) => f.side === 1).every((f) => f.press) && w.ph.flippers.filter((f) => f.side === -1).every((f) => !f.press)'), 'the left thumb moves the wrong flippers');
  await left.up();
  await page.waitForTimeout(80);
  check(await world('w.ph.flippers.every((f) => !f.press)'), 'a flipper stays up');
  check(await world('w.ph.flippers.filter((f) => f.floor === w.floor).every((f) => { const y = f.y - d.view.r.camY; return y > d.view.head && y < d.view.r.height - 30; })') || (await world('w.waiting !== null')), 'the flippers of the current floor are off the screen');

  await page.goBack();
  check(await page.locator('dialog[open]').isVisible(), 'the back gesture does not pause');
  await page.getByText('Weiterspielen').tap();
  await page.evaluate(() => { const d = __game.debug; d.auto(true); while (d.world.lost < 1 && d.world.time < 900) __game.update(1 / 60); __game.pause(); });
  const score = await world('w.score');
  await page.reload();
  await page.waitForSelector('[data-ready]');
  await page.getByRole('button', { name: /Weiterrollen/ }).tap();
  check((await world('w.score')) === score && score > 0, 'the score is lost after a reload');

  // A finished errand earns a gift that shows up in the game.
  await page.evaluate(() => { const d = __game.debug, w = d.world; d.auto(false); w.quest = null; w.multi = false; w.owed = 1; w.gifts = ['lang', 'magnet', 'stern']; w.phase = 'choose'; d.ui.choose(w); });
  await page.getByRole('button', { name: /Lange Flipper/ }).tap();
  check(await world('w.has("lang") && w.ph.flippers.every((f) => f.len > 28)'), 'the gift does nothing');

  // The boss falls, the next table opens, the coins arrive.
  await page.evaluate(() => { const d = __game.debug, w = d.world; if (w.phase === 'choose') { w.choose(w.offers()[0]); d.ui.close(); } w.boss.wake(); w.boss.hp = 1; w.balls = 9; d.auto(true); for (let i = 0; i < 90000 && d.mode === 'play'; i++) { w.balls = 9; __game.update(1 / 60); } });
  await page.getByRole('button', { name: /Auf nach Seerosenteich/ }).tap();
  await page.getByRole('button', { name: 'Tische' }).tap();
  check(await world('d.progress.open("teich") && d.progress.data.coins > 80'), 'the win is not booked');
  check(await page.evaluate(() => [...document.querySelectorAll('.game-kugelritter button')].filter((b) => b.offsetParent).every((b) => { const r = b.getBoundingClientRect(); return r.left >= 0 && r.right <= innerWidth && r.bottom <= innerHeight + 1; })), 'a button is off the screen');
};
