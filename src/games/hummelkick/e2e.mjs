/** What a phone does to this game: the first lesson with real strokes, a bent shot, a killed tab, a whole match. */
export default async ({ page, check, drag }) => {
  const get = (f) => page.evaluate(`(() => { const d = __game.debug, w = d.w; return ${f}; })()`);
  const lesson = (n, what) => page.waitForFunction((k) => __game.debug.lehre === k, n, { timeout: 8000 }).catch(() => check(false, what));
  /** Gives Hilde to our striker in front of the goal, nobody in the way. */
  const free = () => page.evaluate(() => { const w = __game.debug.w, p = w.players.find((q) => !q.team && q.slot === 2); w.players.forEach((q) => { if (q.team) { q.x = 20; q.y = 400; } }); w.phase = 'spiel'; Object.assign(p, { x: 132, y: 130, tat: 'lauf', cool: 0 }); w.active = p; Object.assign(w.ball, { owner: p, ziel: null, super: null, x: 132, y: 122, z: 0, vx: 0, vy: 0, loch: 0 }); });
  await page.getByRole('button', { name: 'Anpfiff' }).tap();
  await page.getByRole('button', { name: 'Überspringen' }).tap();
  await page.waitForFunction(() => __game.debug.lehre === 0 && __game.debug.w.phase === 'spiel');
  const y = await get('w.active.y'), thumb = await drag([[0.5, 0.75], [0.5, 0.65]], { hold: true });
  await lesson(1, 'running with the thumb does not end the first lesson');
  check((await get('w.active.y')) < y - 30, 'the player does not follow the thumb');
  await thumb.up(); await page.waitForTimeout(500);
  await drag([[0.5, 0.75], [0.5, 0.75]], { steps: 1 });
  await lesson(2, 'a tap does not arrive as a pass');
  await free(); await drag([[0.5, 0.75], [0.52, 0.5]], { steps: 3 });
  await lesson(3, 'a flick at the goal is no shot');
  await page.waitForFunction(() => __game.debug.w.phase === 'spiel'); await free(); await drag([[0.5, 0.75], [0.62, 0.62], [0.5, 0.45]], { steps: 2 });
  await lesson(4, 'a bent shot does not end the lesson about curves');
  await page.waitForFunction(() => __game.debug.w.ball.owner?.team === 1);
  await page.evaluate(() => { const w = __game.debug.w, o = w.ball.owner; Object.assign(w.active, { x: o.x, y: o.y + 24, tat: 'lauf', cool: 0 }); });
  await drag([[0.5, 0.75], [0.5, 0.75]], { steps: 1 });
  await lesson(-1, 'a tackle does not bring Hilde back');
  check(await page.locator('.hk-tipp').isHidden(), 'the lesson stays on the screen');

  // The tab dies in the middle of the match.
  await page.waitForFunction(() => __game.debug.w.phase === 'spiel');
  await page.evaluate(() => { __game.debug.w.tore = [2, 1]; __game.debug.w.zeit = 30; });
  await page.goBack(); check(await page.locator('dialog[open]').isVisible(), 'the back gesture does not pause');
  await page.reload(); await page.waitForSelector('[data-ready]');
  await page.getByRole('button', { name: /Weiterspielen/ }).tap();
  check((await get('w.tore.join()')) === '2,1' && (await get('w.zeit')) <= 30 && (await get('d.lehre')) === -1, 'the match is lost after a reload');

  await page.evaluate(() => { const d = __game.debug; d.bot(true); for (let i = 0; i < 9000 && d.mode === 'spiel'; i++) { if (d.w.tore[0] <= d.w.tore[1]) d.w.tore[0] = d.w.tore[1] + 1; __game.update(1 / 60); } d.bot(false); });
  await page.getByRole('button', { name: 'Nächstes Spiel' }).tap();
  await page.getByText('Wer trifft zuerst?').waitFor();
  check((await get('d.p.data.nektar')) > 0 && ((await get('d.p.data.sterne["wiese-1"]')) & 1) === 1, 'the win is not booked');

  // A stroke bent to the right flies out to the right and comes back.
  await page.evaluate(() => __game.debug.freistoss(1)); await page.waitForTimeout(300);
  const x = await get('w.ball.x'); await drag([[0.5, 0.85], [0.62, 0.72], [0.5, 0.55]], { steps: 3 });
  const path = await page.evaluate(() => { const w = __game.debug.w, out = []; for (let i = 0; i < 70 && !w.ausgang; i++) { __game.update(1 / 60); out.push(w.ball.x); } return out; });
  check(Math.max(...path) > x + 8 && path.at(-1) < Math.max(...path) - 5, `Hilde does not follow the bent stroke (${path.map(Math.round)})`);

  // Two people: the upper half of the screen steers the guests.
  await page.evaluate(() => { const d = __game.debug; d.titel(); d.ui.zuZweit(); }); await page.getByRole('button', { name: 'Anpfiff' }).tap();
  await page.waitForFunction(() => __game.debug.w.a.zwei && __game.debug.w.phase === 'spiel');
  const oben = await get('({ x: w.aktiv[1].x, y: w.aktiv[1].y, u: w.aktiv[0].y })'), second = await drag([[0.5, 0.2], [0.75, 0.2]], { hold: true }); await page.waitForTimeout(350);
  const da = await get('({ x: w.players.filter((q) => q.team && q.slot).map((q) => q.vx) })'); await second.up();
  check(Math.max(...da.x) > 30, `the upper thumb does not steer the guests (${JSON.stringify([oben, da])})`);

  // A bent goal is shown once more, and a tap ends that.
  await page.evaluate(() => { const d = __game.debug; d.titel(); d.p.data.erzaehlt.push('wiese-4'); d.saison(d.spiel('wiese-4')); for (let i = 0; i < 100; i++) __game.update(1 / 60); const w = d.w; w.players.forEach((q) => { if (q.team) { q.x = 20; q.y = 470; } }); Object.assign(w.ball, { owner: null, last: w.active, kicker: w.active, kickT: 1, ziel: null, x: 132, y: 60, z: 2, vx: 0, vy: -260, vz: 0, kurve: true, schuss: true }); });
  await page.waitForFunction(() => __game.debug.band.laeuft, null, { timeout: 6000 }).catch(() => check(false, 'no slow motion after a bent goal'));
  await drag([[0.5, 0.5], [0.5, 0.5]], { steps: 1 });
  check(!(await get('d.band.laeuft')) && (await page.locator('.hk-lupe').count()) === 0, 'a tap does not end the slow motion');

  await page.evaluate(() => { const d = __game.debug; d.titel(); d.ui.saison('wiese'); });
  check((await page.locator('.hk-spiel:enabled').count()) === 2, 'the second match did not open');
  check(await page.evaluate(() => [...document.querySelectorAll('.game-hummelkick button')].filter((b) => b.offsetParent).every((b) => { const r = b.getBoundingClientRect(); return r.left >= 0 && r.right <= innerWidth && r.bottom <= innerHeight + 1; })), 'a button of the season is off the screen');
};
