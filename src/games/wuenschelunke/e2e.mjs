/** Two thumbs, talking, resting, shopping, finding things, a killed tab, a lost graphics context, the ending. */
export default async ({ page, check, drag }) => {
  const run = (f) => page.evaluate(`(() => { const d = __game.debug, w = d.world, h = w.hero, s = d.state; return ${f}; })()`);
  const spot = (name) => ({ boundingBox: () => page.evaluate((n) => { const c = __game.debug.controls[n], k = innerWidth / document.querySelector('canvas').width; return { x: c.x * k - 2, y: c.y * k - 2, width: 4, height: 4 }; }, name) });
  const press = async (name) => { const b = await spot(name).boundingBox(); await page.touchscreen.tap(b.x + 2, b.y + 2); };
  const mode = (m) => page.waitForFunction((q) => __game.debug.mode === q, m);
  const size = page.viewportSize(), b = await spot('cross').boundingBox(), cross = [(b.x + 2) / size.width, (b.y + 2) / size.height];

  await page.getByText('Hinein in den Brunnen').tap();
  for (const label of ['Weiter', 'Weiter', 'Weiter', 'Hinab!']) await page.locator('.wu-letter .key', { hasText: label }).tap();
  await mode('play');
  const x0 = await run('h.x'), thumb = await drag([cross, [cross[0] + 34 / size.width, cross[1]]], { hold: true });
  await page.waitForTimeout(450);
  check((await run('h.x')) > x0 + 15, 'the left thumb does not move Ulla');
  await thumb.second(spot('jump'));
  await page.waitForTimeout(150);
  check(!(await run('h.ground')), 'the second thumb does not jump while the first one runs');
  await thumb.up();

  // Gustav tells where to go, the map shows it.
  await run('d.go("g3", 8)'); await page.waitForTimeout(400); await press('tongue');
  await page.waitForSelector('.wu-talk');
  for (let i = 0; i < 14 && (await run('d.mode')) !== 'play'; i++) { await page.locator('.wu-talk').tap(); await page.waitForTimeout(60); }
  await mode('play');
  check(await run('s.talk.gustav === 1'), 'talking to Gustav leaves no trace');
  await run('d.chart()'); await page.waitForSelector('.wu-map'); await page.locator('.wu-panel .key').last().tap(); await mode('play');

  // The shop takes the money and hands over the goods.
  await run('(s.coins = 100, s.talk["krämer"] = 1, d.go("g3", 42))'); await page.waitForTimeout(400); await press('tongue');
  await page.locator('button', { hasText: 'Schnüffel' }).tap();
  check(await run('s.coins === 10 && s.tads.includes("schnueffel")'), 'the shop does not sell');
  await page.locator('.wu-panel .key').last().tap(); await mode('play');

  // A shrine, its card, and the skill is there.
  await run('(d.go("w6", 3, 9), 0)');
  await page.getByText('Schnalzzunge').waitFor(); await page.getByText('Schön!').tap(); await mode('play');
  check(await run('w.skills.hook && s.skills.includes("hook")'), 'the shrine gives nothing');

  // Rest, then a killed tab.
  await run('d.go("g3")'); await page.waitForTimeout(400); await run('(s.hp = 1, 0)'); await press('tongue');
  await page.waitForFunction(() => __game.debug.state.hp === __game.debug.state.hearts);
  await page.goBack();
  check(await page.locator('dialog[open]').isVisible(), 'the back gesture does not pause');
  const t = await run('w.time'); await page.waitForTimeout(250);
  check((await run('w.time')) === t, 'time passes during the pause');
  await page.reload(); await page.waitForSelector('[data-ready]');
  await page.locator('.wu-start .key').tap(); await mode('play');
  check(await run('w.room.id === "g3" && s.skills.includes("hook") && s.coins === 10'), 'the game does not go on where it was');

  await page.evaluate(async () => {
    const e = document.querySelector('canvas').getContext('webgl2').getExtension('WEBGL_lose_context');
    e.loseContext(); await new Promise((r) => setTimeout(r, 200)); e.restoreContext(); await new Promise((r) => setTimeout(r, 500));
  });
  const colors = await page.evaluate(() => new Promise((done) => requestAnimationFrame(() => { const c = new OffscreenCanvas(60, 100), g = c.getContext('2d'); g.drawImage(document.querySelector('canvas'), 0, 0, 60, 100); done(new Set(new Uint32Array(g.getImageData(0, 0, 60, 60).data.buffer)).size); })));
  check(colors > 40, `the picture does not come back (${colors} colours)`);

  // The last hit on the stork, the ending, and the looking-glass well opens.
  await run('d.go("h7", 19)'); await page.waitForFunction(() => __game.debug.world.boss?.awake);
  await run('(w.boss.hp = 0.5, w.inv = 99, w.strikeBoss(9, "zunge"), 0)');
  await page.waitForSelector('.wu-letter', { timeout: 15000 });
  for (const label of ['Weiter', 'Weiter', 'Weiter', 'Weiter', 'Quak!']) await page.locator('.wu-letter .key', { hasText: label }).tap();
  await page.waitForTimeout(500);
  check(await run('s.done && s.bosses.includes("storch")'), 'the ending is not saved');
  // The dream of all bosses: winning leads to the next one, falling wakes her up, and the save stays as it was.
  const before = await run('JSON.stringify([s.bosses, s.coins, s.hp, s.here])');
  await run('(d.sleep(), 0)'); await page.waitForFunction(() => __game.debug.world.boss?.awake);
  await run('(w.boss.hp = 0.5, w.inv = 99, w.strikeBoss(9, "zunge"), 0)');
  await page.waitForFunction(() => __game.debug.dream?.n === 1 && __game.debug.world.room.id === 'k8', null, { timeout: 15000 });
  await run('(w.inv = 0, w.s.hp = 1, w.hurt(3, 0), 0)');
  await page.getByText('1 von 6 geschafft').waitFor(); await page.getByText('Aufstehen').tap(); await mode('play');
  check((await run('JSON.stringify([s.bosses, s.coins, s.hp, s.here])')) === before && (await run('s.dream.far')) === 1, 'the dream touches the save');

  // A big lost thing goes into the book.
  await run('(d.go("g2", 25, 12), d.world.foes = [], 0)'); await page.waitForFunction(() => __game.debug.state.lost.includes('uhr'));

  await page.reload(); await page.waitForSelector('[data-ready]');
  await page.getByText('Spiegelbrunnen').tap(); await page.getByText('Ja, los').tap();
  for (const label of ['Weiter', 'Weiter', 'Weiter', 'Hinab!']) await page.locator('.wu-letter .key', { hasText: label }).tap();
  await mode('play');
  check(await run('s.mirror && w.room.id === "g1" && h.x > w.room.w * 8'), 'the looking-glass well is not mirrored');
};
