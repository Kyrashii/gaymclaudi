/** A first trip by thumb: talk, sail, sink the bait, hook something, land, and find it all again after a reload. */
export default async ({ page, check, drag }) => {
  const g = (f) => page.evaluate(`(() => { const g = __game.debug, p = g.p, d = p.data; return ${f}; })()`), until = (f, what, timeout = 9000) => page.waitForFunction(`(() => { const g = __game.debug, p = g.p, d = p.data; return ${f}; })()`, null, { timeout }).catch(() => check(false, what));
  await page.locator('.og-main').tap();
  await page.locator('.og-talk').waitFor();
  for (let i = 0; i < 16 && (await page.locator('.og-talk').count()); i++) { await page.locator('.og-talk').tap({ force: true }).catch(() => {}); await page.waitForTimeout(80); }
  await until("g.mode === 'sea' && d.open.includes('h1')", 'the opening talk does not lead out to sea');

  const x = await g('d.sea.x'), thumb = await drag([[0.4, 0.6], [0.7, 0.6]], { hold: true });
  await page.waitForTimeout(900); await thumb.up();
  check((await g('d.sea.x')) > x + 15, 'dragging right does not sail right');

  // Beside a shoal the button offers to fish; under water the thumb steers the bait.
  await g("(() => { const s = g.sea.spots(-700, -700, 700, 700).find((s) => s.kind === 'schwarm'); d.sea.x = s.x; d.sea.y = s.y; g.sea.vx = g.sea.vy = 0; return 0; })()");
  await until("g.offer === 'angeln'", 'no offer to fish beside a shoal');
  await page.locator('.og-act').tap();
  await until("g.deep?.phase === 'sink'", 'the bait never gets wet');
  const hook = await g('g.deep.hook.x'), steer = await drag([[0.6, 0.6], [0.3, 0.6]], { hold: true });
  await page.waitForTimeout(500); await steer.up();
  check((await g('g.deep?.phase')) !== 'sink' || (await g('g.deep.hook.x')) < hook - 8, 'dragging left does not steer the bait left');

  // A bite: touching the water strikes, holding on reels it in.
  await until("g.deep?.phase === 'sink'", 'the bait does not come back', 6000);
  await g("(() => { const e = g.deep, f = e.fish[0]; e.fish = [f]; e.hook.y = 40; e.hook.x = f.x; f.y = 40; f.cool = 0; f.mood = 'bite'; f.t = 0; return 0; })()");
  const pull = await drag([[0.5, 0.7]], { hold: true });
  await until("g.deep.phase === 'fight' || g.deep.phase === 'leap'", 'touching the water at the "!" does not hook the fish', 3000);
  await until("g.deep.phase === 'leap'", 'holding the thumb does not reel the fish in', 20000);
  await pull.up();
  await until('Object.keys(d.log).length === 1 && d.bucket.length === 1', 'the catch is neither in the logbook nor on board', 5000);
  await page.getByText('Weitersegeln').tap();
  await until("g.mode === 'sea' && !g.deep", 'no way back to the boat');

  // The jetty, the hotel, the next task.
  await g('(d.sea.x = 14, d.sea.y = 146, g.sea.vx = g.sea.vy = 0, 0)');
  await until("g.offer === 'anlegen'", 'no offer to land at the jetty');
  await page.waitForTimeout(500); await page.locator('.og-act').tap();
  await page.locator('.og-door', { hasText: 'Walburga' }).tap();
  for (let i = 0; i < 16 && (await page.locator('.og-talk').count()); i++) { await page.locator('.og-talk').tap({ force: true }).catch(() => {}); await page.waitForTimeout(80); }
  await until("d.done.includes('h1')", 'Walburga does not take the first catch');
  const pearls = await g('d.pearls');

  await page.setViewportSize({ width: 320, height: 568 }); await page.waitForTimeout(200);
  check(await page.evaluate(() => [...document.querySelectorAll('[class*=og-] .key')].every((e) => { const r = e.getBoundingClientRect(); return r.left >= 0 && r.right <= innerWidth && r.bottom <= innerHeight; })), 'a button hangs off a small screen');
  await page.reload();
  await page.locator('.og-main').waitFor();
  check((await g("d.done.includes('h1') && d.pearls")) === pearls && (await g('Object.keys(d.log).length')) === 1, 'a reload loses the trip');
};
