/** A first evening with real thumbs: talk, pour, bake, serve, clean up, close the tab, stir, furnish. */
export default async ({ page, check, drag }) => {
  const cafe = (f) => page.evaluate(`(() => { const g = __game.debug, s = g.day.s, d = g.progress.data; return ${f}; })()`);
  const wait = (f, what) => page.waitForFunction(`(() => { const g = __game.debug, s = g.day.s, d = g.progress.data; return ${f}; })()`, null, { timeout: 25000 }).catch(() => check(false, what));
  /** Middle of a box of the layout, in fractions of the screen. */
  const at = (f) => cafe(`(() => { const l = g.view.l, b = ${f}; return [(b.x + (b.w ?? 0) / 2) / l.W, (b.y + (b.h ?? 0) / 2) / l.H]; })()`);
  const tap = async (f) => (await drag([await at(f)], { hold: true })).up();
  const chip = (id) => `Object.values(l.stations).flatMap((q) => q.chips).find((c) => c.id === '${id}').box`;

  await page.getByText('Schürze umbinden').tap();
  for (let i = 0; i < 12 && (await cafe('g.mode')) === 'talk'; i++) { await page.locator('.cz-talk').tap(); await page.waitForTimeout(120); }
  check((await cafe('g.mode')) === 'play', 'the first day does not start after the talk');

  await wait("s.guests.some((q) => q.phase === 'wait')", 'nobody orders anything');
  await cafe("s.guests.find((q) => q.phase === 'wait').dish = 'kaffee', 0");
  const pour = await drag([await at(chip('kaffee'))], { hold: true });
  await wait('s.cup && s.cup.fill >= 0.76', 'holding the button does not fill the cup');
  await pour.up();
  await wait('s.tray.some(Boolean)', 'letting go does not finish the coffee');
  await tap('l.plates[s.tray.findIndex(Boolean)]');
  await wait('s.stats.served === 1', 'tapping the plate does not serve it');

  await tap(chip('schnecke'));
  await wait("s.oven[0] && g.day.done(s.oven[0], 'ofen') === 3", 'the oven never gets golden');
  await tap("g.view.slotAt('ofen', 0, g.day)");
  await wait("s.tray.some((p) => p?.dish === 'schnecke' && p.q === 3)", 'tapping golden dough does not take it out');

  await wait('s.coins.some((n) => n > 0)', 'the guest does not pay');
  await tap('(() => { const c = g.day.seats[s.coins.findIndex((n) => n > 0)], q = g.view.tile(c.px, c.py); return { x: q.x, y: q.y - 8 }; })()');
  check(await cafe('s.coins.every((n) => n === 0)'), 'tapping the coins does not collect them');

  await page.goBack();
  check(await page.locator('dialog[open]').isVisible(), 'the back gesture does not pause');
  const time = await cafe('s.time');
  await page.waitForTimeout(300);
  check((await cafe('s.time')) === time, 'time passes during the pause');
  await page.reload();
  await page.waitForSelector('[data-ready]');
  await page.locator('.cz-start .key').tap();
  check((await cafe('g.mode')) === 'play' && Math.abs((await cafe('s.time')) - time) < 6 && (await cafe('s.stats.served')) === 1, 'a closed tab loses the day');

  // A later kitchen: stir with the thumb going round in circles.
  await cafe("(d.up.eisen = 1, d.up.schuessel = 1, d.recipes = ['kaffee', 'schnecke', 'waffel', 'pudding'], d.menu = [...d.recipes], d.coins = 500, g.hub(), 0)");
  await page.getByText('Café öffnen').tap();
  const bowl = await at('l.stations.schuessel.machine'), start = await at(chip('pudding')), ring = Array.from({ length: 80 }, (_, i) => [bowl[0] + Math.cos(i * 0.6) * 0.13, bowl[1] + Math.sin(i * 0.6) * 0.05]);
  await drag([start, ...ring], { steps: 2 });
  if (await cafe('!!s.bowl && s.bowl.turns >= s.bowl.need')) await tap('l.stations.schuessel.machine');
  check(await cafe("s.tray.some((p) => p?.dish === 'pudding')"), 'stirring in circles does not finish the pudding');

  // A finger that lands while the last one is still being cleared away must keep its grip.
  const [mx, my] = await at(chip('kaffee'));
  const kept = await page.evaluate(async ([x, y]) => {
    const canvas = document.querySelector('canvas'), r = canvas.getBoundingClientRect(), fire = (type) => canvas.dispatchEvent(new PointerEvent(type, { pointerId: 77, pointerType: 'touch', bubbles: true, clientX: r.left + x * r.width, clientY: r.top + y * r.height }));
    window.dispatchEvent(new TouchEvent('touchend', { touches: [] })); fire('pointerdown');
    await new Promise((done) => setTimeout(done, 60));
    const held = __game.debug.day.s.cup?.held; fire('pointerup'); __game.debug.day.s.cup = null; return held;
  }, [mx, my]);
  check(kept, 'a late touchend lets go of the next finger');

  // Surprises: a thumb on the chicks brings them home, and stroking cures the hiccups.
  const surprise = (id) => cafe(`(s.tray.fill(null), s.parcel = null, s.fun = null, s.funs = [], s.plan = [{ t: 1e6, kind: 'maus' }], s.coins.fill(0), g.day.begins('${id}'), 0)`);
  await surprise('hickser');
  for (let i = 0; i < 3; i++) { await tap('g.view.funAt(g.day, 0)'); await page.waitForTimeout(120); }
  await wait('s.stats.fun === 1 && !s.fun', 'stroking Zimta does not stop the hiccups');
  await surprise('kueken');
  await page.waitForTimeout(900);
  for (let n = 0; n < 12 && (await cafe('!!s.fun && s.fun.hits < 4')); n++) await tap('g.view.funAt(g.day, Math.max(0, s.fun.bits.findIndex((q) => !q.got)))');
  await wait('s.stats.fun === 2 && !s.fun', 'the chicks cannot be caught');

  // The post: a finger on the box packs a plain plate.
  await cafe("(s.tray.fill(null), s.tray[0] = { id: 900, dish: 'kaffee', tops: [], q: 3 }, s.guests = [], s.plan = [], s.parcel = { items: [{ dish: 'kaffee', q: 0 }], left: 40, max: 40 }, 0)");
  await tap('g.view.parcelBox()');
  await wait('s.stats.parcels === 1', 'tapping the parcel does not pack the plate');

  // The first young snail gets a tent.
  await cafe("(d.far = d.place = 'bucht', d.coins = 400, g.hub(), 0)");
  for (let i = 0; i < 6 && (await cafe('g.mode')) === 'talk'; i++) { await page.locator('.cz-talk').tap(); await page.waitForTimeout(120); }
  await page.locator('.cz-nav', { hasText: 'Reise' }).tap();
  await page.getByText('Schneckenkinder', { exact: true }).tap();
  await page.locator('.cz-kid .cz-small').first().tap();
  await wait('d.pupils.wald === 1 && d.coins === 150', 'the young snail gets no tent');
  await page.locator('.cz-talk').tap();
  await page.locator('.cz-kid').first().waitFor();

  // Evening again: glue a sticker into the book.
  await cafe('(d.totals.served = 60, g.hub(), 0)');
  await page.locator('.cz-nav', { hasText: 'Gäste' }).tap();
  await page.getByText(/^Album/).tap();
  await page.locator('.cz-sticker.ready').first().tap();
  await wait('d.stickers.length === 1', 'a finished sticker cannot be glued in');

  // A cake of one's own, from the drawing board to the feast.
  await cafe("(d.seen.push('feste'), d.rep = 4000, d.coins = 9000, d.recipes.push('haus'), d.menu = ['kaffee', 'haus'], g.page('haus'), 0)");
  await page.locator('.cz-name').fill('Omas Wolke');
  await page.getByText('Guss').tap();
  await page.locator('.cz-item', { hasText: 'Minze' }).tap();
  check((await cafe('d.house.name + d.house.glaze')) === 'Omas Wolkeminze', 'the house cake forgets its name or its glaze');
  await cafe("g.page('reise'), 0");
  await page.locator('.cz-feast button').tap();
  check(await cafe('g.mode === "play" && !!g.day.feast'), 'the feast does not start');
  await cafe('(s.plan = [], s.guests = [], s.time = s.length - 0.1, s.stats.due = 5, s.stats.points = 20, 0)');
  await page.locator('.cz-party .m3').waitFor({ timeout: 15000 }).catch(() => check(false, 'a perfect feast brings no gold'));
  check((await cafe('d.medals[d.place]')) === 3, 'the medal is not kept');

  // Midnight: a round, a charm, a closed tab, and the end of the night.
  await cafe("(d.seen.push('nacht'), d.rep = 9000, g.progress.write(), g.hub(), 0)");
  await page.locator('.cz-moon').tap();
  await page.getByText('Um Mitternacht öffnen').tap();
  await wait('g.mode === "play" && s.night?.round === 1', 'the midnight café does not open');
  await cafe('(s.plan = [], s.guests = [], 0)');
  await page.locator('.cz-charm').nth(2).waitFor();
  await page.waitForTimeout(400);
  await page.reload();
  await page.waitForSelector('[data-ready]');
  await page.locator('.cz-start .key').tap();
  await page.locator('.cz-charm').first().tap();
  await wait('s.night.round === 2 && !s.night.offer && Object.keys(s.night.charms).length === 1', 'a charm cannot be taken after closing the tab');
  const purse = await cafe('d.coins');
  await cafe('(s.night.lives = 1, s.night.charms = {}, s.guests = [{ ...s.guests[0], id: 990, kind: "maus", friend: false, critic: false, seat: 0, phase: "wait", t: 0, x: 0, y: 0, step: 0, heading: 0, dish: "kaffee", tops: [], left: 0.05, max: 30, rounds: 1, mood: 0, q: 0, pays: 0 }], 0)');
  await page.getByText('Schlafen gehen').waitFor({ timeout: 15000 }).catch(() => check(false, 'the last lost guest does not end the night'));
  check((await cafe('d.night.round')) === 2 && (await cafe('d.coins')) === purse, 'the night is not recorded, or it touched the till');
  await page.getByText('Schlafen gehen').tap();
  await wait('g.mode === "hub"', 'no way home after midnight');

  await cafe('g.hub(), 0');
  await page.getByText('Einrichten').tap();
  // The room only moves to its new spot with the next picture, so look for the table after that.
  await page.evaluate(() => new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done))));
  const chair = 'd.room.items.findIndex((i) => i.id.startsWith("tisch"))', was = await cafe(`JSON.stringify(d.room.items[${chair}])`), count = await cafe('d.room.items.length');
  const from = await at(`g.view.tile(d.room.items[${chair}].x + 0.5, d.room.items[${chair}].y)`);
  await (await drag([from], { hold: true })).up();
  await wait(`d.room.items.length === ${count - 1}`, 'a table cannot be picked up');
  check((await cafe('d.room.items.some((i) => i.id.startsWith("tisch"))')) === false, 'the finger picked up something else');
  await drag([from, [from[0] + 0.02, from[1] + 0.09]]);
  const free = await page.locator('.cz-editbar .key').isVisible();
  check(free, 'no button to put the table down');
  await page.getByText('Ins Lager').tap();
  check((await cafe('d.store[JSON.parse(`' + was + '`).id]')) === 1, 'the shed loses the table');
  await page.locator('.cz-item', { hasText: 'Im Lager' }).first().tap();
  await page.getByText('Hinstellen').tap();
  await wait(`d.room.items.length === ${count}`, 'the table does not go back into the room');
};
