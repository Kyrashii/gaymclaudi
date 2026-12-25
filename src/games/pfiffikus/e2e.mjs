/** Two thumbs, the way through the menus, a killed tab, a lost graphics context, the back gesture. */
export default async ({ page, check, drag }) => {
  const world = (f) => page.evaluate(`(() => { const d = __game.debug, w = d.world, h = w.hero; return ${f}; })()`);
  /** Middle of an on-screen control as something `second` can press. */
  const pad = (name) => ({ boundingBox: () => page.evaluate((n) => { const d = __game.debug, c = d.controls[n], k = innerWidth / document.querySelector('canvas').width; return { x: c.x * k - 2, y: c.y * k - 2, width: 4, height: 4 }; }, name) });
  const size = page.viewportSize(), cross = await page.evaluate(() => { const c = __game.debug.controls.cross, k = innerWidth / document.querySelector('canvas').width; return [c.x * k / innerWidth, c.y * k / innerHeight]; });
  await page.getByText('Los geht’s').tap();
  for (const label of ['Weiter', 'Weiter', 'Volldampf!']) await page.locator('.pf-story .key', { hasText: label }).tap();
  await page.waitForFunction(() => __game.debug.mode === 'level');

  const x0 = await world('h.x'), thumb = await drag([cross, [cross[0] + 34 / size.width, cross[1]]], { hold: true });
  await page.waitForTimeout(500);
  check((await world('h.x')) > x0 + 25, 'the left thumb does not move the kettle');
  await thumb.second(pad('jump'));
  await page.waitForTimeout(130);
  check(!(await world('h.ground')) && (await world('h.vx')) > 50, 'the second thumb does not jump while the first one runs');
  await thumb.up();
  await page.waitForTimeout(900);
  const still = await world('h.x');
  await page.waitForTimeout(250);
  check(Math.abs((await world('h.x')) - still) < 2, 'the kettle keeps running after the thumbs are gone');

  await page.goBack();
  check(await page.locator('dialog[open]').isVisible(), 'the back gesture does not pause');
  const t = await world('w.time');
  await page.waitForTimeout(300);
  check((await world('w.time')) === t, 'time passes during the pause');
  await page.getByText('Weiterspielen').tap();

  await world('Object.assign(h, { x: w.level.lamps[0].x, y: w.level.lamps[0].y }) && 0');
  await page.waitForFunction(() => __game.debug.world.lamp === 0);
  await page.evaluate(async () => {
    const e = document.querySelector('canvas').getContext('webgl2').getExtension('WEBGL_lose_context');
    e.loseContext(); await new Promise((r) => setTimeout(r, 200)); e.restoreContext(); await new Promise((r) => setTimeout(r, 500));
  });
  const colors = await page.evaluate(() => new Promise((done) => requestAnimationFrame(() => { const c = new OffscreenCanvas(60, 100), g = c.getContext('2d'); g.drawImage(document.querySelector('canvas'), 0, 0, 60, 100); done(new Set(new Uint32Array(g.getImageData(0, 0, 60, 60).data.buffer)).size); })));
  check(colors > 40, `the picture does not come back (${colors} colours)`);

  await page.reload();
  await page.waitForSelector('[data-ready]');
  await page.getByText('Weiter in 1-1').tap();
  await page.waitForFunction(() => __game.debug.mode === 'level');
  check(await world('w.lamp === 0 && Math.abs(h.x - w.level.lamps[0].x) < 20'), 'the level does not go on at the last tea light');

  const spoon = 'w.level.spoons[1]';
  await world(`Object.assign(h, { x: ${spoon}.x, y: ${spoon}.y, vy: 0 }) && 0`);
  await page.waitForFunction(() => __game.debug.world.gotSpoons.has(1));
  await world('w.win()');
  await page.waitForSelector('.pf-over');
  await page.waitForTimeout(600);
  await page.getByText('Weiter zu 1-2').tap();
  await page.waitForFunction(() => __game.debug.world.def.id === 'wiese-2');
  check(await page.evaluate(() => { const m = __game.debug.progress.mark('wiese-1'); return m.done && m.spoons.includes(1); }), 'the finished level or its spoon is not saved');

  // The steam tower: a stage, an ingredient, a killed tab in between, a fall.
  await page.evaluate(() => { const d = __game.debug; d.progress.data.levels['wiese-5'] = { done: true, spoons: [0], clock: false, best: 60 }; d.map(); });
  const tower = async (label) => { await page.locator('.pf-nav button', { hasText: 'Turm' }).tap(); await page.locator('.pf-keys button', { hasText: label }).first().tap(); };
  await tower('Losklettern');
  await page.waitForFunction(() => __game.debug.climb && __game.debug.mode === 'level');
  await world('w.win()');
  await page.waitForSelector('.pf-brew .pf-row');
  await page.reload();
  await page.waitForSelector('[data-ready]');
  await page.locator('.pf-start .key', { hasText: 'Zur Karte' }).tap();
  await tower('Weiter bei');
  await page.waitForTimeout(450);
  await page.locator('.pf-brew .pf-row').first().tap();
  await page.waitForFunction(() => __game.debug.world.def.id === 'turm-2');
  await world('Object.assign(w, { hp: 1, shield: 0, safe: 0 }) && w.hurt(0) && 0');
  await page.waitForSelector('.pf-over .pf-tally');
  check(await page.evaluate(() => { const t = __game.debug.progress.data.turm; return t.best > 30 && t.best === t.today && t.climb === null; }), 'the climb is not booked');

  // The boss feast: hearts and time go along from one boss to the next, and a fall ends it.
  await page.evaluate(() => { const d = __game.debug; for (const w of ['wiese', 'honig', 'eis', 'kakao', 'sahne']) d.progress.data.levels[`${w}-5`] = { done: true, spoons: [0], clock: false, best: 60 }; d.map(); });
  await page.locator('.pf-nav button', { hasText: 'Turm' }).tap();
  await page.locator('.pf-keys button', { hasText: 'Boss-Büfett' }).tap();
  await page.locator('.pf-keys button', { hasText: 'Guten Appetit' }).tap();
  await page.waitForFunction(() => __game.debug.feast && __game.debug.mode === 'level');
  await world('Object.assign(w, { hp: 1, time: 30 }) && w.win()');
  await page.waitForFunction(() => __game.debug.world.def.id === 'honig-5');
  check(await world('w.hp === 2 && w.time >= 30'), 'hearts or time do not go along to the next boss');
  await world('Object.assign(w, { hp: 1, safe: 0 }) && w.hurt(0) && 0');
  await page.waitForSelector('.pf-over .pf-tally');
  check(await page.evaluate(() => { const d = __game.debug; return d.feast === null && d.progress.data.torte.run === null && d.progress.data.torte.wins === 0; }), 'the lost feast is still open');

  // A lost guest: found in a level, seated at the long table, still there after a reload.
  await page.evaluate(() => { const d = __game.debug; d.start('wiese-2'); Object.assign(d.world.hero, { x: d.world.o.guest.x, y: d.world.o.guest.y }); });
  await page.waitForFunction(() => __game.debug.world.gotGuest);
  await page.reload();
  await page.waitForSelector('[data-ready]');
  await page.locator('.pf-start .key', { hasText: 'Zur Karte' }).tap();
  await page.locator('.pf-nav button', { hasText: 'Tisch' }).tap();
  await page.waitForFunction(() => __game.debug.mode === 'tisch');
  check(await page.evaluate(() => { const s = __game.debug.party; return s.length === 30 && s.find((q) => q.look === 'gast-butter').here && !s.find((q) => q.look === 'gast-ei').here; }), 'the found guest does not sit at the table');
  await world('Object.assign(h, { x: w.level.exit.x, y: w.level.exit.y }) && 0');
  await page.waitForFunction(() => __game.debug.mode === 'map');
};
