/** Fingers on the board, the way into the first room, a riddle, and a tab that gets killed. */
export default async ({ page, check, drag }) => {
  const game = (f) => page.evaluate(`(() => { const { game, cave, rooms, ui, app, fx } = __game.debug, s = game.s, c = document.querySelector('canvas'), at = ([x, y]) => [x / c.width, y / c.height]; return ${f}; })()`);
  const cell = (i) => game(`at(cave.field.mid(${i}))`), calm = () => page.waitForFunction(() => !__game.debug.cave.field.busy);
  const touch = async ([x, y]) => { const v = page.viewportSize(); await page.touchscreen.tap(x * v.width, y * v.height); };

  await page.locator('.ho-start .key').tap();
  await drag([await cell(16), await cell(18)]);
  check((await game('s.cells[18]?.l')) === 2, 'dragging one thing onto its twin does not lay them together');
  await calm();
  await touch(await cell(18)); await touch(await cell(31));
  check((await game('s.cells[31]?.l')) === 3, 'tapping two twins one after the other does not lay them together');
  await calm();
  await touch(await game('at(cave.guestAt(0))'));
  check((await game('s.stats.wishes')) === 1, 'tapping a visitor does not hand over what lies ready');
  await touch(await game('at(cave.chestAt(0))'));
  check((await game('s.stats.finds')) === 1, 'tapping the basket brings no find');

  // Onto Hortensia and back again.
  const at = await game('s.cells.findIndex((x) => x?.k === "wolle" && !x.web)'), l = await game(`s.cells[${at}].l`);
  await page.waitForTimeout(500);
  await drag([await cell(at), await game('at([cave.l.hort.x, cave.l.hort.y - 30])')]);
  check((await game(`s.cells[${at}]`)) === null, 'a thing dragged onto Hortensia stays on the board');
  await page.locator('.ho-nav.info .key').tap();
  check((await game(`s.cells[${at}]?.l`)) === l, 'the last hoarded thing does not come back');

  // The first piece of furniture.
  await page.locator('[data-nav=zimmer]').tap();
  await page.locator('.ho-card.can').first().tap();
  await page.locator('.ho-piece .key').last().tap();
  check((await game('game.count')) === 1, 'the fireplace was not bought');
  const before = await game('JSON.stringify([s.taler, s.placed, s.cells, s.hearts])');
  await page.reload(); await page.waitForSelector('[data-ready]');
  await page.locator('.ho-start .key').tap();
  check((await game('JSON.stringify([s.taler, s.placed, s.cells, s.hearts])')) === before, 'the cave is not as it was after a reload');

  // Everything has to fit the narrowest phone, also with long names and big numbers.
  await page.setViewportSize({ width: 320, height: 568 });
  await game('(Object.assign(s, { taler: 98765, medals: ["glut1"], dragons: { butter: 1, kupfer: 1 }, hearts: { ritter: 60, berta: 5 } }), ["wolle", "spiel"].forEach((k) => { s.seen[k] = 8; }), rooms.game, app.changed())');
  const wide = () => page.evaluate(() => [...document.querySelectorAll('.ho-window, .ho-window *, .ho-room *, .ho-riddle *, .ho-nav *')].filter((e) => e.getClientRects().length && !e.closest('.ho-hats') && e.getBoundingClientRect().right > innerWidth + 1).map((e) => e.className || e.tagName).join());
  for (const [name, open] of [['chests', 'ui.chests()'], ['things', '(ui.tab = "dinge", ui.book())'], ['friends', '(ui.tab = "freunde", ui.book())'], ['nest', '(ui.tab = "nest", ui.book())'], ['medals', '(ui.tab = "pokale", ui.book())'], ['riddles', 'ui.riddles()'], ['room', '(app.go("room"), rooms.show(0), app.changed())'], ['piece', 'app.room.pick("stehlampe")']]) {
    await game(`(${open}, 0)`); await page.waitForTimeout(120);
    check(!(await wide()), `${name} is wider than the screen: ${await wide()}`);
  }

  // A riddle, solved with the hint's own moves.
  await page.setViewportSize({ width: 390, height: 664 });
  await game('(app.puzzle("funken", 0), 0)');
  for (let i = 0; i < 6 && !(await game('Object.keys(s.puzzles).length')); i++) {
    if (await game('__game.debug.riddle.view.puzzle.solved')) { await page.waitForTimeout(300); continue; }
    await page.locator('.ho-riddle footer .key').nth(1).tap();
    const [a, b] = await game('__game.debug.riddle.view.show.map((i) => at(__game.debug.riddle.view.field.mid(i)))');
    await drag([a, b]); await page.waitForTimeout(700);
  }
  check((await game('s.puzzles["funken-0"]')) === 3, 'following the hints does not solve the riddle with three stars');
  await page.locator('.ho-window .key').last().tap();

  // Grandmother's mine: a find out of the cart, a killed tab, and the first keepsake.
  await game('(rooms.game.s.placed = Object.fromEntries(["kamin", "sessel", "teppich", "stehlampe", "holz", "tischchen", "bild"].map((k) => [k, 0])), kept())'.replace('kept()', '__game.debug.kept.data.tips.push("stollen"), app.go("cave")'));
  await page.locator('[data-nav=stollen]').tap(); await page.locator('.ho-daily.deep .key').tap();
  const mine = (f) => game(`(({ mine }, m = mine) => ${f})(__game.debug)`), spot = await mine('m.dig.board.cells.findIndex((c, i) => m.dig.board.free(i))'), next = await mine('m.dig.next()'), light = await mine('m.dig.s.left');
  await drag([await mine('at(m.cartAt())'), await mine(`at(m.field.mid(${spot}))`)]);
  check((await mine(`m.dig.board.cells[${spot}]?.k + m.dig.board.cells[${spot}]?.l`)) === next.k + next.l, 'a find dragged out of the cart does not land where it was let go');
  check((await mine('m.dig.s.left')) === light - 1, 'taking a find does not cost light');
  await page.setViewportSize({ width: 320, height: 568 }); await page.waitForTimeout(150);
  check(!(await wide()), `the mine is wider than the screen: ${await wide()}`);
  await page.setViewportSize({ width: 390, height: 664 });
  const dug = await mine('JSON.stringify(m.dig.s)');
  await page.reload(); await page.waitForSelector('[data-ready]');
  await page.locator('.ho-start .key').tap(); await page.locator('[data-nav=stollen]').tap(); await page.locator('.ho-daily.deep .key').tap();
  check((await mine('JSON.stringify(m.dig.s)')) === dug, 'the dig is not as it was after a reload');
  // Only one cell of the treasure is left, and a pair lies beside it.
  await mine('((b, g) => { b.rubble.fill(0); b.cells.fill(null); const i = m.dig.cellsOf(g)[0], n = b.around(i).filter((j) => !m.dig.cellsOf(g).includes(j))[0]; b.rubble[i] = 1; m.field.reset(b); b.cells[n] = { k: "wolle", l: 1 }; b.cells[(n + 21) % 49] = { k: "wolle", l: 1 }; window.pair = [(n + 21) % 49, n]; })(m.dig.board, m.dig.s.goals[0])');
  const [from, to] = await page.evaluate('window.pair');
  await drag([await mine(`at(m.field.mid(${from}))`), await mine(`at(m.field.mid(${to}))`)]);
  await page.locator('.ho-window .key').last().tap({ timeout: 15000 });
  check((await game('s.mine.depth')) === 2 && (await mine('m.depth')) === 2, 'digging up the first treasure does not lead to the second level');
};
