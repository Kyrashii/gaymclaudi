/** Fingers on the board and on the sun, a refused turn, undo, a killed tab, a hint, and the way home. */
export default async ({ page, check, drag }) => {
  const at = (f) => page.evaluate(`(() => { const d = __game.debug, s = d.state; return ${f}; })()`);
  await page.getByText('Los geht’s').tap();
  await page.getByText('Los!', { exact: true }).tap();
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
  await page.getByText('Rätsel verlassen').tap();
  await page.getByText('Zur Karte').tap();
  await page.getByRole('button', { name: 'Zurück' }).tap();
  await page.getByText('Tagesrätsel').tap();
  await page.locator('.mk-panel > .key').first().tap();
  await page.evaluate(() => { for (const m of __game.debug.solve(true)) __game.debug.act(m); });
  await page.getByText('Aufsetzen').tap();
  await page.getByText('Zum Kalender').tap();
  check((await page.locator('.mk-day.here.done').count()) === 1, 'the calendar does not mark the solved day');
  check((await at('d.scene.hat')) === 'bluete', 'the calf does not wear the new hat');
  check((await at('d.progress.data.at.n')) === 1, 'the puzzle of the day moves the place in the worlds');

  // The moon garden: take a piece from the shelf, carry it off with a finger, find it there after a reload.
  await page.getByText('Zurück', { exact: true }).tap();
  await page.getByText('Mondgarten').tap();
  await page.getByRole('button', { name: 'Sternlaterne' }).tap();
  await page.waitForTimeout(400);
  const cell = (x, y) => page.evaluate(([x, y]) => { const [px, py] = __game.debug.scene.at(x + 0.5, y + 0.5), k = document.querySelector('canvas'); return [px / k.width, py / k.height]; }, [x, y]), stands = await at('d.progress.data.garden.laterne');
  await drag([await cell(stands % 7, Math.floor(stands / 7)), await cell(2, 2), await cell(1, 1), await cell(1, 1)]);
  await page.waitForTimeout(300);
  check((await at('d.progress.data.garden.laterne')) === 8, 'furniture does not follow the finger');
  await page.reload();
  await page.waitForSelector('[data-ready]');
  await page.getByText('Mondgarten').tap();
  check((await at('d.scene.props.length')) === 1, 'the garden forgets its furniture');
  await page.locator('.mk-hud .mk-flip').tap();

  // The workshop: a new board can be changed and played, and a link opens it for somebody else.
  await page.getByText('Werkstatt').tap();
  await page.getByText('Neues Rätsel').tap();
  await page.waitForTimeout(700);
  check(await page.getByText('Lösbar, 2× Sonne').isVisible(), 'the workshop does not see that its first board can be solved');
  await page.getByRole('button', { name: 'Mittel' }).tap();
  const spot = await cell(0, 0); await page.touchscreen.tap(spot[0] * view.width, spot[1] * view.height);
  await page.waitForTimeout(700);
  const code = await at('d.board'); check(code[2] === 'h', 'tapping the board does not build');
  const marksBefore = await at('Object.keys(d.progress.data.got).length');
  const link = `${page.url().split('#')[0]}#r=${code}`; await page.goto('about:blank'); await page.goto(link);
  await page.waitForSelector('[data-ready]');
  check(await page.getByText('Rätsel für dich').isVisible(), 'a shared link does not open its puzzle');
  await page.evaluate(() => { for (const m of __game.debug.solve()) __game.debug.act(m); });
  await page.getByText('Zur Werkstatt').tap();
  check((await at('Object.keys(d.progress.data.got).length')) === marksBefore, 'a home-made puzzle counts as progress');

  // Flocke's island on the map opens after twenty levels, and she copies a swipe.
  await page.evaluate(() => { const { got } = __game.debug.progress.data; for (const w of [1, 2]) for (let n = 1; n <= 10; n++) got[`${w}-${n}`] = 7; });
  await page.getByRole('button', { name: 'Zurück' }).tap();
  await page.getByText('Karte', { exact: true }).tap();
  check(await page.locator('.mk-stop.w3').isDisabled(), 'the map lets the player into a world that is still shut');
  await page.locator('.mk-stop.w10').tap();
  await page.locator('.mk-cell').first().tap();
  await page.getByText('Los!', { exact: true }).tap();
  await page.waitForTimeout(500);
  const before = await at('[s.hero, s.pal]');
  await drag([[0.7, 0.6], [0.55, 0.6]]);
  await page.waitForTimeout(500);
  const after = await at('[s.hero, s.pal]');
  check(after[0] === before[0] - 1 && after[1] === before[1], 'Flocke does not wait at the lolly while the calf walks');
  await page.evaluate(() => { for (const m of __game.debug.solve()) __game.debug.act(m); });
  await page.waitForSelector('.mk-done', { timeout: 8000 });

  // Every level has to fit between the bars, also on the smallest phone.
  await page.setViewportSize({ width: 320, height: 568 });
  for (let world = 0; world < 11; world++) for (let n = 0; n < 12; n++) {
    const bad = await page.evaluate(([world, n]) => {
      const d = __game.debug; d.open({ world, n });
      const k = document.querySelector('canvas'), css = k.clientWidth / k.width, [x, y] = d.scene.at(0, 0), [r, b] = d.scene.at(d.level.w, d.level.h), top = (document.querySelector('.mk-tip') ?? document.querySelector('.mk-top')).getBoundingClientRect().bottom, low = document.querySelector('.mk-controls').getBoundingClientRect();
      return x * css < 0 || r * css > innerWidth || y * css < top - 2 || b * css > low.top + 2 || low.bottom > innerHeight + 1 || document.querySelector('.mk-row').scrollWidth > innerWidth;
    }, [world, n]);
    check(!bad, `level ${world + 1}-${n + 1} does not fit on a small phone`);
  }
};
