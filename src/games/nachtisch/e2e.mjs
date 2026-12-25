/** What a phone does to a stealth game: two thumbs, slips of paper between the flats, a killed tab. */
export default async ({ page, check, drag }) => {
  const game = (f) => page.evaluate(`(() => { const g = __game.debug, w = g.world, h = w.hero, s = g.state; return ${f}; })()`);
  const tap = (text) => page.getByRole('button', { name: text }).first().tap();
  const until = (f, what) => page.waitForFunction(`(() => { const g = __game.debug, w = g.world, h = w.hero, s = g.state; return ${f}; })()`, null, { timeout: 15000 }).catch(() => check(false, what));

  // From the first tap through the opening words into grandma's kitchen.
  await tap('Losschleichen');
  for (let i = 0; i < 16; i++) { await page.locator('.nt-say').tap({ timeout: 900 }).catch(() => {}); if ((await game('g.mode')) === 'play') break; }
  check((await game('g.mode')) === 'play' && (await game('w.def.id')) === 'a1', 'the opening does not lead into the first flat');

  // A small push sneaks, a wide one runs.
  let y = await game('h.y'), thumb = await drag([[0.35, 0.7], [0.35, 0.74]], { hold: true });
  await until(`h.y > ${y + 6}`, 'a small push does not move Bommel');
  check(!(await game('h.run')), 'a small push already runs');
  await thumb.up();
  thumb = await drag([[0.35, 0.65], [0.35, 0.8]], { hold: true });
  await until('h.run', 'a wide push does not run');
  await thumb.up();

  // Spit with the second thumb while the first one steers.
  await page.evaluate(() => { const g = __game.debug; g.go('b1'); g.world.guards.length = 0; g.world.treats[0].state = 'backe'; g.world.hero.cheeks.push(0); g.world.hero.y += 48; });
  await page.waitForTimeout(400);
  y = await game('h.y');
  thumb = await drag([[0.3, 0.7], [0.3, 0.74]], { hold: true });
  await thumb.second(page.locator('.nt-spit'));
  await page.waitForTimeout(150);
  await thumb.up();
  await until('h.cheeks.length === 0 && w.treats[0].state === "da"', 'the spit button ignores the second thumb');
  check((await game('h.y')) > y, 'Bommel stops while the other thumb spits');
  await page.locator('.nt-cup').tap();
  await until('h.cup', 'the cup button does nothing');
  await page.locator('.nt-cup').tap();
  await until('!h.cup', 'the cup does not come off again');

  // The tab dies in the middle of a flat.
  await page.evaluate(() => { const w = __game.debug.world, t = w.treats.find((q) => q.order); t.state = 'zuhause'; w.time = 33; });
  await page.evaluate(() => { const g = __game.debug; g.state.open = { id: g.world.def.id, help: null, world: structuredClone(g.world.plain()) }; g.store(); });
  await page.reload();
  await page.waitForFunction(() => window.__game?.debug);
  await tap('Weiterspielen');
  check((await game('w.def.id')) === 'b1' && (await game('w.time')) >= 33 && (await game('w.served')), 'the open flat is lost after a reload');

  // Order done, home again: the button ends the night, the slip leads on.
  await page.evaluate(() => { const w = __game.debug.world; w.guards.length = 0; Object.assign(w.hero, w.level.home); });
  await tap('Feierabend');
  await page.locator('.nt-result').waitFor({ timeout: 8000 });
  check((await game('s.done.b1.s')) === 6, 'unseen and quick are not counted');
  check((await game('s.crumbs')) > 0 && (await game('s.open')) === null, 'no crumbs, or the finished flat is still open');

  // A night: caught costs a heart, a flat done brings a choice, the last heart brings the morning.
  await page.evaluate(() => { const g = __game.debug; for (const n of [1, 2, 3, 4, 5]) g.state.done[`a${n}`] = { s: 7, best: 20 }; g.title(); });
  await page.getByRole('button', { name: 'Nacht', exact: true }).tap();
  await tap('Nacht des Tages');
  await until('g.mode === "play" && s.run', 'the night does not start');
  const caught = () => page.evaluate(() => { const w = __game.debug.world, g = w.guards[0]; w.hero.safe = 0; w.grab(g); w.hero.grabbed = 0.2; });
  await caught();
  await until('s.run.hearts === 2 && h.grabbed === 0', 'being caught does not cost a heart');
  await page.evaluate(() => { const w = __game.debug.world; w.guards.length = 0; for (const t of w.treats) t.state = 'zuhause'; });
  await page.locator('.nt-boons .nt-card').first().tap({ timeout: 8000 });
  await until('g.mode === "play" && s.run.n === 1 && (s.run.helps.length === 1 || s.run.hearts === 3)', 'the choice does not lead into the next flat');
  await game('s.run.hearts = 1'); await caught();
  await page.locator('.nt-dawn').waitFor({ timeout: 8000 });
  check((await game('s.run')) === null && (await game('s.night.best')) > 0, 'the night leaves no record');
};
