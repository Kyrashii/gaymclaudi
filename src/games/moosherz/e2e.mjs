/** What a phone does to an adventure: two thumbs at once, pictures that must be tapped away, a killed tab. */
export default async ({ page, check, drag }) => {
  const game = (f) => page.evaluate(`(() => { const g = __game.debug, w = g.world, s = g.state; return ${f}; })()`);
  /** Taps through scenes until Mirle has been free for a while. */
  const skip = async () => { for (let i = 0, calm = 0; i < 150 && calm < 8; i++) { if ((await game('g.mode')) === 'play') calm++; else { calm = 0; await page.mouse.click(120, 260); } await page.waitForTimeout(150); } };

  // From the first tap through the opening to Mirle standing in the room.
  await page.getByText('Aufwachen').tap();
  await page.waitForTimeout(1300);
  await skip();
  check((await game('g.mode')) === 'play' && (await game('w.area.id')) === 'innen', 'the opening does not lead into the house');

  const x = await game('w.hero.x');
  let thumb = await drag([[0.3, 0.7], [0.6, 0.7]], { hold: true });
  await page.waitForTimeout(350);
  await thumb.up();
  check((await game('w.hero.x')) > x + 12, 'dragging right does not move Mirle right');

  // Walk with one thumb, strike with the other.
  await page.evaluate(() => { const g = __game.debug; Object.assign(g.state.items, { nadel: true, ahorn: true }); g.state.needle = 1; g.enter('welt', { link: 'innen:o' }); g.world.hero.safe = 99; });
  await page.waitForTimeout(300);
  thumb = await drag([[0.3, 0.7], [0.3, 0.85]], { hold: true });
  const y = await game('w.hero.y');
  await page.evaluate(() => { const w = __game.debug.world, a = w.attack.bind(w); window.strikes = 0; w.attack = () => { window.strikes++; a(); }; });
  await thumb.second(page.locator('.mh-attack'));
  await page.waitForTimeout(300);
  await thumb.up();
  check((await page.evaluate(() => window.strikes)) === 1, 'the needle button ignores the second thumb');
  check((await game('w.hero.y')) > y + 6, 'Mirle stops while the other thumb strikes');
  await page.evaluate(() => { const w = __game.debug.world, item = w.item.bind(w); window.thrown = 0; w.item = (id) => { const ok = item(id); if (ok) window.thrown++; return ok; }; });
  await page.locator('.mh-attack').tap();
  await page.locator('.mh-item.ahorn').tap();
  await page.waitForTimeout(500);
  check((await page.evaluate(() => window.thrown)) === 1, 'an item pressed right after a strike gets lost');

  // A roll pressed in the middle of a strike still comes, and goes where the other thumb points.
  await page.waitForTimeout(600);
  const x0 = await game('w.hero.x');
  await page.evaluate(() => { __game.debug.world.hero.safe = 99; });
  thumb = await drag([[0.3, 0.7], [0.55, 0.7]], { hold: true });
  // Back to where she came out: on a slow computer she has walked up to a villager by now, and the button would talk instead.
  await page.evaluate(([x, y]) => { const w = __game.debug.world, e = w.emit.bind(w); w.hero.x = x; w.hero.y = y; window.rolls = []; w.emit = (v) => { if (v.t === 'roll') window.rolls.push(Math.cos(w.hero.aim)); e(v); }; w.attack(); w.hero.aim = 3; }, [x0, y]);
  await thumb.second(page.locator('.mh-roll'));
  await page.waitForTimeout(500);
  await thumb.up();
  check((await page.evaluate(() => window.rolls[0])) > 0.9 && (await game('w.hero.x')) > x0, `the roll does not follow the thumb: ${await page.evaluate(() => window.rolls)}`);

  // The bag holds the time and gives it back.
  await page.getByLabel('Tasche und Karte').tap();
  await page.waitForTimeout(200);
  const t = await game('w.time');
  await page.waitForTimeout(300);
  check((await game('w.time')) === t, 'time passes while the bag is open');
  await game("(s.flags['pin:zucker'] = 1, s.pins = [])");
  await page.getByText('Anstecker', { exact: true }).tap();
  await page.getByLabel('Zuckerwürfel').tap();
  check((await game('s.pins.join()')) === 'zucker', 'a tap does not put the badge on');
  await page.getByText('Zurück', { exact: true }).tap();
  await page.waitForTimeout(300);
  check((await game('w.time')) > t, 'the bag does not close');

  // A race: from the post through the card to a medal that is kept.
  await page.evaluate(() => { const g = __game.debug, t = g.world.area.things.find((q) => q.k === 'start' && q.s.run === 'dorf'); g.enter('welt', { x: t.x, y: t.y + 12 }); g.world.hero.aim = -Math.PI / 2; g.world.hero.safe = 99; });
  await page.waitForTimeout(400);
  await page.locator('.mh-attack').tap();
  await page.getByText('Los geht’s').tap();
  await page.waitForFunction(() => __game.debug.world.race?.time > 0);
  // The course itself is run by the bot in the unit tests.
  await page.evaluate(() => { const w = __game.debug.world; w.emit({ t: 'finish', run: 'dorf', time: 25 }); w.race = null; });
  await page.getByText('Fertig', { exact: true }).tap();
  await page.waitForFunction(() => __game.debug.mode === 'play');
  check((await game('s.runs.dorf')) === 25, 'a race leaves no time behind');

  // A closed tab costs nothing.
  await game('(s.coins = 77, g.store())');
  const at = await game('[w.hero.x, w.hero.y]');
  await page.reload();
  await page.waitForSelector('[data-ready]');
  await page.locator('.mh-bottom .key').first().tap();
  await page.waitForFunction(() => __game.debug.mode === 'play');
  const now = await game('[w.hero.x, w.hero.y]');
  check((await game('s.coins')) === 77 && (await game('s.runs.dorf')) === 25 && Math.hypot(now[0] - at[0], now[1] - at[1]) < 40, 'the walk does not go on where it stopped');
};
