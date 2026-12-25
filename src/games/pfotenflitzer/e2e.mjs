/** The things a phone does to a game: thumbs, a killed tab, a lost graphics context, the back gesture. */
export default async ({ page, check, drag }) => {
  const race = (f) => page.evaluate(`(() => { const d = __game.debug, r = d.race, k = r && r.me; return ${f}; })()`);
  const racing = () => page.waitForFunction(() => __game.debug.mode === 'race', null, { timeout: 20000 });
  /** Moves the clock on without drawing, this machine has no graphics card. */
  const skip = (seconds) => page.evaluate((n) => { for (let i = 0; i < n * 60; i++) __game.update(1 / 60); }, seconds);
  await page.getByText('Cup fahren').tap();
  await page.getByRole('button', { name: /^Klee/ }).tap();
  await page.locator('.pf-strip button').nth(1).tap();
  await page.getByText('Los geht’s').tap();
  await racing();
  check((await race('k.racer')) === 'pips', 'the chosen racer does not race');
  await skip(3.7);
  // Without a graphics card a frame takes longer than a tap, so nothing is drawn while the thumbs are tested.
  await page.evaluate(() => { __game.debug.view.draw = () => {}; });

  const thumb = await drag([[0.4, 0.75], [0.52, 0.75]], { hold: true });
  await page.waitForTimeout(250);
  check((await race('r.input.steer')) > 0.3 && (await race('k.drift')) === 0, 'dragging a little does not just steer');
  await race("(k.roll = k.spin = 0, k.safe = 9, r.give(k, 'keks'))");
  await thumb.second(page.locator('.pf-slot').first());
  await page.waitForTimeout(30);
  await thumb.up();
  await page.waitForTimeout(50);
  await skip(0.1);
  check((await race('d.book.p.learned.item')) === 1, 'a tap with the second finger does not use the item');
  await skip(3);
  const far = await drag([[0.35, 0.75], [0.75, 0.75]], { hold: true });
  await skip(0.1);
  check((await race('k.drift')) === 1, 'pulling far out does not drift');
  await race('k.charge = 1; k.boost = 0');
  await far.up();
  await page.waitForTimeout(50);
  await skip(0.05);
  check((await race('k.drift')) === 0 && (await race('k.boost')) > 0, 'letting go does not fire the turbo');

  await page.goBack();
  check(await page.locator('dialog[open]').isVisible(), 'the back gesture does not pause');
  const t = await race('r.time');
  await page.waitForTimeout(300);
  check((await race('r.time')) === t, 'time passes during the pause');
  await page.getByText('Weiterspielen').tap();

  await page.evaluate(async () => {
    delete __game.debug.view.draw;
    const e = document.querySelector('canvas').getContext('webgl2').getExtension('WEBGL_lose_context');
    e.loseContext(); await new Promise((r) => setTimeout(r, 200)); e.restoreContext(); await new Promise((r) => setTimeout(r, 900));
  });
  const colors = await page.evaluate(() => new Promise((done) => requestAnimationFrame(() => { const c = new OffscreenCanvas(60, 100), g = c.getContext('2d'); g.drawImage(document.querySelector('canvas'), 0, 0, 60, 100); done(new Set(new Uint32Array(g.getImageData(0, 0, 60, 100).data.buffer)).size); })));
  check(colors > 100, `the picture does not come back (${colors} colours)`);

  const before = await race('[r.time, k.prog]');
  await page.reload();
  await page.waitForSelector('[data-ready]');
  await page.getByText('Weiterfahren').tap();
  await racing();
  const now = await race('[r.time, k.prog, k.racer]');
  check(Math.abs(now[0] - before[0]) < 3 && now[1] > before[1] - 5 && now[2] === 'pips', `the race does not go on where it stopped (${before} / ${now})`);

  await race('(k.human = false, k.skill = 1)');
  for (let i = 0; i < 8 && !(await page.locator('.pf-card').isVisible()); i++) await skip(20);
  await page.getByText('Weiter', { exact: true }).tap();
  await page.getByText('Nächstes Rennen').tap();
  await racing();
  check((await race('r.setup.track')) === 'muehlenbach', 'the cup does not go on to its second track');
};
