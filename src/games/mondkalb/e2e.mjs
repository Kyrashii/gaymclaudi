/** Fingers on the board and on the sun, a refused turn, undo, a killed tab, a hint, and the way home. */
export default async ({ page, check, drag }) => {
  const at = (f) => page.evaluate(`(() => { const d = __game.debug, s = d.state; return ${f}; })()`);
  await page.getByText('Los geht’s').tap();
  await page.waitForTimeout(500);
  const box = await page.locator('.mk-dial').boundingBox(), view = page.viewportSize(), on = (deg) => [(box.x + box.width / 2 + Math.sin((deg * Math.PI) / 180) * 36) / view.width, (box.y + box.height / 2 - Math.cos((deg * Math.PI) / 180) * 36) / view.height];
  check((await at('s.sun')) === 1, 'the first level does not start with the sun in the east');
  await drag([on(90), on(120), on(150), on(180)]);
  await page.waitForTimeout(400);
  check((await at('s.sun')) === 1, 'the sun turns although the calf would stand in the light');

  await drag([[0.7, 0.62], [0.35, 0.62]]);
  await page.waitForTimeout(700);
  check((await at('s.hero % d.level.w')) === 1, 'swiping left does not walk the calf to the shade of the other tree');
  await drag([on(90), on(120), on(150), on(180)]);
  await page.waitForTimeout(500);
  check((await at('s.sun')) === 2, 'dragging the sun a quarter does not turn it');
  await page.locator('[aria-label="Einen Zug zurück"]').tap();
  check((await at('s.sun')) === 1 && (await at('d.turns')) === 0, 'undo does not bring the sun back');
  await page.locator('[aria-label="Sonne im Uhrzeiger"]').tap();
  await page.waitForTimeout(500);

  await page.reload();
  await page.waitForSelector('[data-ready]');
  await page.getByText('Los geht’s').tap();
  await page.waitForTimeout(300);
  check((await at('s.sun')) === 2 && (await at('d.turns')) === 1, 'the level does not resume after a reload');
  await page.locator('[aria-label="Tipp"]').tap();
  check(await page.locator('.mk-toast.on').isVisible(), 'the hint says nothing');

  // Tap the puddle: the calf walks there by itself.
  const goal = await page.evaluate(() => { const { scene, level } = __game.debug, c = level.terrain.indexOf(4), [x, y] = scene.at((c % level.w) + 0.5, Math.floor(c / level.w) + 0.5), k = document.querySelector('canvas'); return [(x * k.clientWidth) / k.width, (y * k.clientHeight) / k.height]; });
  await page.touchscreen.tap(...goal);
  await page.waitForSelector('.mk-done', { timeout: 8000 });
  check((await page.locator('.mk-mark:not(.off)').count()) === 3, 'a perfect run does not earn all three marks');
  await page.locator('.mk-done .key').tap();
  await page.waitForTimeout(400);
  check((await at('d.progress.data.at.n')) === 1, 'the next level does not open');

  // A puzzle of the day, reached and left through the calendar, that brings the first hat.
  await page.evaluate(() => { for (const n of [5, 6]) __game.debug.progress.data.got[`1-${n}`] = 7; });
  await page.locator('.pause-button').tap();
  await page.getByText('Zu den Welten').tap();
  await page.getByText('Zurück', { exact: true }).tap();
  await page.getByText('Tagesrätsel').tap();
  await page.locator('.mk-panel > .key').first().tap();
  await page.evaluate(() => { for (const m of __game.debug.solve(true)) __game.debug.act(m); });
  await page.getByText('Aufsetzen').tap();
  await page.getByText('Zum Kalender').tap();
  check((await page.locator('.mk-day.here.done').count()) === 1, 'the calendar does not mark the solved day');
  check((await at('d.scene.hat')) === 'bluete', 'the calf does not wear the new hat');
  check((await at('d.progress.data.at.n')) === 1, 'the puzzle of the day moves the place in the worlds');

  // Every level has to fit between the bars, also on the smallest phone.
  await page.setViewportSize({ width: 320, height: 568 });
  for (let world = 0; world < 10; world++) for (let n = 0; n < 12; n++) {
    const bad = await page.evaluate(([world, n]) => {
      const d = __game.debug; d.open({ world, n });
      const k = document.querySelector('canvas'), css = k.clientWidth / k.width, [x, y] = d.scene.at(0, 0), [r, b] = d.scene.at(d.level.w, d.level.h), top = (document.querySelector('.mk-tip') ?? document.querySelector('.mk-top')).getBoundingClientRect().bottom, low = document.querySelector('.mk-controls').getBoundingClientRect();
      return x * css < 0 || r * css > innerWidth || y * css < top - 2 || b * css > low.top + 2 || low.bottom > innerHeight + 1 || document.querySelector('.mk-row').scrollWidth > innerWidth;
    }, [world, n]);
    check(!bad, `level ${world + 1}-${n + 1} does not fit on a small phone`);
  }
};
