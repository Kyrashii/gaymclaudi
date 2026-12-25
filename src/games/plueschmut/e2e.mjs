/** Thumbs on cards, a killed tab in the middle of a fight, and a way through every kind of screen. */
export default async ({ page, check, drag }) => {
  const game = (f) => page.evaluate(`(() => { const d = __game.debug, r = d.run, s = r?.s, b = r?.battle, f = d.fightUi; return ${f}; })()`);
  const calm = async () => { await page.waitForFunction(() => { const f = __game.debug.fightUi; return f.open && !f.busy && !f.locked && document.querySelectorAll('.pm-hand .pm-card:not(.gone)').length === f.b.s.hand.length; }); await page.waitForFunction(() => !document.getAnimations().some((a) => a.effect?.target?.closest?.('.pm-hand'))); };
  /** Middle of the visible part of a card, in fractions of the screen. */
  const card = (id) => page.evaluate((id) => { const e = [...document.querySelectorAll('.pm-hand .pm-card:not(.gone)')].find((x) => __game.debug.run.battle.s.hand.some((c) => c.u === +x.dataset.u && c.id === id)), r = e.getBoundingClientRect(); return [(r.x + 14) / innerWidth, (r.y + 60) / innerHeight]; }, id);
  const foe = (i) => page.evaluate((i) => { const r = document.querySelectorAll('.pm-zone')[i + 1].getBoundingClientRect(); return [(r.x + r.width / 2) / innerWidth, (r.y + r.height * 0.6) / innerHeight]; }, i);
  const touch = async ([x, y]) => { const v = page.viewportSize(); await page.touchscreen.tap(x * v.width, y * v.height); };

  await page.locator('.pm-main').tap();
  await page.locator('.pm-node.can').first().tap({ force: true });
  await page.waitForFunction(() => __game.debug.run?.s.screen.k === 'battle');
  // A fixed hand against two foes, so that aiming matters.
  await game(`(s.battle = null, r.battle = null, r.fight(['wollmaus', 'wollmaus'], 'fight'), r.battle.alive.forEach((x) => { x.hp = x.max = 40; x.st = {}; }), r.battle.s.hand.splice(0, 9, ...['kissenhieb', 'kissenhieb', 'kuschelwall', 'kuschelwall'].map((id) => r.card(id))), d.next())`);
  await calm();

  await drag([await card('kissenhieb'), await foe(1)]);
  check((await game('b.s.foes.map((x) => x.hp).join()')) === '40,34', 'a dragged card does not hit the foe it was dropped on');
  await calm();
  await touch(await card('kissenhieb'));
  check(/Schaden/.test(await page.locator('.pm-strip').innerText()), 'a tapped card does not explain itself');
  await touch(await foe(0));
  check((await game('b.s.foes.map((x) => x.hp).join()')) === '34,34', 'tapping a card and then a foe does not play it');
  await calm();
  const wall = await card('kuschelwall');
  await drag([wall, [wall[0], wall[1] - 0.05], wall]);
  check((await game('b.s.hand.length')) === 2, 'a card that was let go in the hand was played');
  await page.waitForTimeout(250);
  await drag([await card('kuschelwall'), [0.4, 0.45]]);
  check((await game('b.hero.block')) === 5, 'dragging a card upwards does not play it');
  await calm();

  const before = await game('JSON.stringify([s.hp, b.s.turn, b.s.puste, b.s.hand, b.s.draw, b.s.foes])');
  await page.reload();
  await page.waitForSelector('[data-ready]');
  await page.locator('.pm-main').tap();
  await calm();
  check((await game('JSON.stringify([s.hp, b.s.turn, b.s.puste, b.s.hand, b.s.draw, b.s.foes])')) === before, 'the fight is not where it was after a reload');

  // The rules finish the round at once; the numbers on screen must not run ahead of the pictures.
  const shown = () => page.evaluate(() => [document.querySelector('[aria-label=Watte]')?.textContent, document.querySelector('.pm-puste span').textContent].join(' '));
  await game('(b.alive.forEach((x) => { x.move = "huschen"; }), 0)');
  const was = await shown();
  await page.locator('.pm-end').tap();
  check((await shown()) === was, 'the end of a round is told before the foes have moved');
  await page.waitForFunction(() => __game.debug.run.battle.s.turn === 2);
  await calm();
  check((await game('s.hp - b.hero.hp')) >= 0 && (await game('b.s.hand.length')) === 5, 'the next turn does not deal five cards');

  // Win, take a card, and go on.
  await game('(b.s.foes.forEach((x) => { x.hp = 1; }), b.bumpAll(5), b.after(), f.feed())');
  await page.waitForSelector('.pm-reward');
  const deck = await game('s.deck.length');
  await page.locator('.pm-take.card').first().tap();
  await page.locator('.pm-reward .pm-actions .key').first().tap();
  check((await game('s.deck.length')) === deck + 1, 'the chosen card is not in the deck');
  if (await page.locator('.pm-reward').isVisible()) await page.locator('.pm-reward .pm-actions .key').last().tap();
  await page.waitForSelector('.pm-map');

  // The shop fits the narrowest phone and takes the money.
  await page.setViewportSize({ width: 320, height: 568 });
  await game(`(s.knoepfe = 500, s.screen = { k: 'shop', goods: r.stock() }, d.next())`);
  await page.locator('.pm-shop .pm-pick').first().tap();
  await page.locator('.pm-over .key').first().tap();
  check((await game('s.knoepfe')) < 500 && (await game('s.deck.length')) === deck + 2, 'buying a card does not work');
  const wide = await page.evaluate(() => [...document.querySelectorAll('.pm button')].filter((e) => e.offsetParent && !e.closest('.pm-relics')).filter((e) => { const r = e.getBoundingClientRect(); return r.right > innerWidth + 1 || r.left < -1; }).length);
  check(!wide, `${wide} buttons stick out of a narrow screen`);

  // Two doors, both on the screen, and the one that was picked is the one that opens.
  await game(`(s.screen = { k: 'treasure', relics: [] }, r.onward(null), d.next())`);
  await page.locator('.pm-door').last().tap();
  const way = await page.locator('.pm-doorway .key').boundingBox(); check(way.y + way.height <= 568, 'the way through the door is below the screen');
  await page.locator('.pm-doorway .key').tap();
  check((await game('s.side')) === true && (await page.locator('.pm-sign strong').innerText()) === 'Das Badezimmer', 'the bathroom door leads somewhere else');

  // Winning the last fight counts, and the finished run cannot be continued.
  await game(`(s.act = 2, r.fight(['ding'], 'boss'), d.next())`);
  await calm();
  await game('(b.s.foes.forEach((x) => { x.hp = 1; }), 0)');
  for (let i = 0; i < 12 && (await game('!!r')); i++) { await game('(b && !b.over && (b.s.foes.forEach((x) => { x.hp = Math.min(x.hp, 1); x.block = 0; }), b.bumpAll(5), b.after(), f.feed()), 0)'); await page.waitForTimeout(400); }
  await page.waitForSelector('.pm-end-screen');
  check((await page.locator('.pm-end-screen h2').innerText()) === 'Endlich im Bett!', 'beating the last boss is not a win');
  await page.getByText('Zum Anfang').tap();
  check((await page.getByText('Weiterträumen').count()) === 0 && (await game('d.progress.data.wins.bruno')) === 1, 'the won run is not closed');
};
