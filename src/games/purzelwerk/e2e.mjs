/** A thumb pulls a piece from the drawer, turns it, runs the machine, survives a reload, and builds a machine for a friend. */
export default async ({ page, check, drag }) => {
  const at = (f) => page.evaluate(`(() => { const d = __game.debug; return ${f}; })()`), view = page.viewportSize();
  const place = (x, y) => page.evaluate(([x, y]) => { const [px, py] = __game.debug.scene.px(x, y), k = document.querySelector('canvas'); return [px / k.width, py / k.height]; }, [x, y]);
  const middle = async (sel) => { const b = await page.locator(sel).first().boundingBox(); return [(b.x + b.width / 2) / view.width, (b.y + b.height / 2) / view.height]; };
  const until = (f, ms = 30000) => page.waitForFunction(`(() => { const d = __game.debug; return ${f}; })()`, null, { timeout: ms });
  // The finger rests before it lets go. Chrome takes a quick lift for a fling and swallows a tap that follows within a fifth of a second.
  const carry = async (points) => { const finger = await drag(points, { hold: true }); await page.waitForTimeout(250); await finger.up(); };
  await page.getByText('Los geht’s').tap(); await page.getByText('Ist gut, Oma').tap();

  const goal = await place(6, 8), piece = await middle('.pw-piece');
  await carry([piece, [piece[0], piece[1] - 0.1], goal, goal]);
  check((await at('d.placed.length')) === 1, 'dragging from the drawer hangs nothing up');
  const [x, y] = await at('[d.placed[0].x, d.placed[0].y]'); check(Math.abs(x - 6) <= 1 && y > 8 && y < 11, `the piece does not hang above the thumb but at ${x}, ${y}`);
  const old = await at('d.placed[0].a ?? 0'); await page.getByRole('button', { name: 'Rechts' }).tap(); check((await at('d.placed[0].a')) !== old, 'the piece does not turn');
  await page.reload(); await page.waitForSelector('[data-ready]'); await page.locator('.pw-bottom > .key').tap(); check((await at('d.placed.length')) === 1, 'the machine is gone after a reload');
  await carry([await place(x, y), await place(x, y - 2), await middle('.pw-tray'), await middle('.pw-tray')]); check((await at('d.placed.length')) === 0, 'a piece cannot be put back into the drawer');

  await page.getByRole('button', { name: 'Tipp', exact: true }).tap(); check(await page.locator('.pw-toast.on').isVisible(), 'the hint says nothing'); check(await at('!!d.scene.ghost'), 'the hint shows nothing');
  await page.getByText('Los!', { exact: true }).tap({ force: true }); await until("d.mode === 'run'"); await page.locator('.pw-go.stop').tap(); check((await at('d.mode')) === 'edit', 'a run cannot be stopped');
  await page.evaluate(() => __game.debug.solve()); await page.getByText('Los!', { exact: true }).tap({ force: true }); await page.waitForSelector('.pw-done', { timeout: 60000 });
  check((await page.locator('.pw-won .pw-icon:not(.off)').count()) === 3, 'the known way does not catch every berry');
  await page.getByText('Nächste Maschine').tap(); check((await at('d.scene.level === d.level && d.level.name')) === 'Schräg ist gut', 'the next machine does not open');

  // The workshop: a short ride, proven, sent and opened by somebody else.
  await page.locator('.pw-bar [aria-label="Zurück"]').tap(); await page.getByText('Zurück', { exact: true }).tap(); await page.getByText('Bastelzimmer').tap(); await page.getByText('Neue Maschine').tap();
  await page.locator('.pw-piece').first().tap(); check((await at('d.placed.length')) === 1, 'a tap on the drawer hangs nothing up');
  await page.getByRole('button', { name: 'Fest' }).tap(); await page.getByText('Fertig').tap();
  await page.evaluate(() => { const d = __game.debug; d.board.nest = { x: 5, y: 0.25 }; d.board.start = { x: 2, y: 6, dir: 1 }; d.placed[0].x = 9; });
  await page.getByText('Los!', { exact: true }).tap({ force: true }); check((await at('d.mode')) === 'run', 'the workshop does not run');
  const code = await at('d.code()'), link = `${page.url().split('#')[0]}#m=${code}`; await page.goto('about:blank'); await page.goto(link); await page.waitForSelector('[data-ready]');
  check(await page.getByText('Maschine für dich').isVisible(), 'a shared link does not open its machine'); check((await page.locator('.pw-piece b').textContent()) === '1', 'the piece from the drawer is missing for the guest');

  // A giant: opened from the title, wiped through, and the view travels down with him.
  await page.evaluate(() => { const { progress } = __game.debug; for (let n = 0; n < 3; n++) progress.finish({ world: 0, n }, 7); progress.data.letters = 127; }); await page.locator('.pw-bar [aria-label="Zurück"]').tap(); await page.getByText('Zurück', { exact: true }).tap();
  await page.getByText('Riesenmaschinen').tap(); check((await page.locator('.pw-giant:not(:disabled)').count()) === 1, 'not exactly the first giant is open'); await page.locator('.pw-giant').first().tap(); await until('d.scene.seen[1] > 26');
  const from = await at('d.scene.seen[0]'); await carry([[0.5, 0.7], [0.5, 0.45]]); check((await at('d.scene.seen[0]')) < from - 2, 'a giant cannot be wiped through');
  await page.evaluate(() => __game.debug.solve()); await page.getByText('Los!', { exact: true }).tap({ force: true }); await page.waitForSelector('.pw-done', { timeout: 90000 }); check((await at('d.scene.seen[0]')) < 3, 'the view does not follow him down');

  // Every puzzle fits between the bars, also on the smallest phone.
  await page.setViewportSize({ width: 320, height: 568 }); await page.waitForTimeout(400);
  for (const n of [0, 11]) for (const world of [0, 3, 6]) {
    const bad = await page.evaluate(([world, n]) => { const d = __game.debug; d.open({ world, n }); document.querySelector('.pw-cover')?.remove(); const k = document.querySelector('canvas'), css = k.clientWidth / k.width, [l, t] = d.scene.px(0, 16), [r, b] = d.scene.px(12, 0), low = document.querySelector('.pw-tray').getBoundingClientRect(), top = document.querySelector('.pw-bar').getBoundingClientRect(); return l * css < 0 || r * css > innerWidth + 1 || t * css < top.bottom - 2 || b * css > low.top + 2 || low.bottom > innerHeight + 1 || document.querySelector('.pw-wares').scrollWidth > document.querySelector('.pw-wares').clientWidth + 2; }, [world, n]);
    check(!bad, `puzzle ${world + 1}-${n + 1} does not fit on a small phone`);
  }
};
