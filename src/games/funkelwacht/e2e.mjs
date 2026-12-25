/** The things a phone does to a game: thumbs, a killed tab, a lost graphics context, the back gesture. */
export default async ({ page, check, drag }) => {
  const world = (f) => page.evaluate(`(() => { const w = __game.debug.world, d = __game.debug; return ${f}; })()`);
  // The first night begins with the story, page by page.
  await page.getByText('Los geht’s').tap();
  for (let i = 0; i < 3; i++) { await page.waitForTimeout(400); await page.locator('.fw-tale-box').tap(); }
  await page.waitForFunction(() => __game.debug.mode === 'night');
  await page.waitForTimeout(300);
  let thumb = await drag([[0.5, 0.7], [0.8, 0.7]], { hold: true });
  await page.waitForTimeout(700);
  check((await world('w.hero.x')) > 12, 'dragging right does not move Fips right');
  await world('w.nova = 45');
  // Chrome moves touches to a button close by. The strip next to one still has to belong to the game.
  const nova = await page.locator('.fw-nova').boundingBox(), { width, height } = page.viewportSize();
  await page.evaluate(() => addEventListener('pointerdown', (e) => { window.__hit = e.target.tagName; }, true));
  await thumb.up();
  await drag([[(nova.x - 4) / width, (nova.y + nova.height / 2) / height]]);
  check((await page.evaluate(() => window.__hit)) === 'CANVAS', 'a touch next to the light button is taken away from the game');
  thumb = await drag([[0.5, 0.7], [0.8, 0.7]], { hold: true });
  await world('w.nova = 45');
  await thumb.second(page.locator('.fw-nova'));
  await page.waitForTimeout(150);
  check((await world('w.nova')) < 45, 'the light button ignores a second finger while the first one steers');
  await thumb.up();
  // Fips' light burst carries him on for half a second by itself.
  await page.waitForFunction(() => !__game.debug.world.power);
  const x = await world('w.hero.x');
  await page.waitForTimeout(400);
  check(Math.abs((await world('w.hero.x')) - x) < 6, 'Fips keeps running after the thumb is gone');

  await page.goBack();
  check(await page.locator('dialog[open]').isVisible(), 'the back gesture does not pause');
  const t = await world('w.time');
  await page.waitForTimeout(400);
  check((await world('w.time')) === t, 'time passes during the pause');
  await page.getByText('Weiterspielen').tap();

  await world('w.pending = 1');
  await page.waitForSelector('.fw-card');
  await page.waitForTimeout(500);
  await page.locator('.fw-card').first().tap();
  await page.waitForFunction(() => __game.debug.mode === 'night');
  const gifts = await world('w.weapons.length + w.passives.length + w.weapons[0].level');
  check(gifts >= 3, 'the chosen card did nothing');

  await world('w.dreamsDue = 1');
  await page.waitForSelector('.fw-card.dream');
  await page.waitForTimeout(500);
  await page.locator('.fw-card').first().tap();
  await page.waitForFunction(() => __game.debug.mode === 'night');
  check((await world('w.dreams.length')) === 1, 'the chosen dream did nothing');

  await page.evaluate(async () => {
    const e = document.querySelector('canvas').getContext('webgl2').getExtension('WEBGL_lose_context');
    e.loseContext(); await new Promise((r) => setTimeout(r, 200)); e.restoreContext(); await new Promise((r) => setTimeout(r, 500));
  });
  check(await page.evaluate(() => !document.querySelector('canvas').getContext('webgl2').isContextLost()), 'the picture does not come back');

  const before = await world('w.time');
  await page.reload();
  await page.waitForSelector('[data-ready]');
  await page.getByText('Weiter wachen').tap();
  await page.waitForTimeout(200);
  check(Math.abs((await world('w.time')) - before) < 2, 'the night does not resume where it stopped');
  check((await world('w.weapons.length + w.passives.length + w.weapons[0].level')) === gifts, 'the build is lost after a reload');
  check((await world('w.dreams.length')) === 1, 'the dream is lost after a reload');
};
