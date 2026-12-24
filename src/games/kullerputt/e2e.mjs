/** The things a phone does to a round of golf: a pulled thumb, a cancelled shot, a second finger, a killed tab. */
export default async ({ page, check, drag }) => {
  const game = (f) => page.evaluate(`(() => { const d = __game.debug, w = d.world, s = w.s, b = w.ball; return ${f}; })()`);
  const wait = (f) => page.waitForFunction(`(() => { const d = __game.debug, w = d.world, s = w.s; return ${f}; })()`, null, { timeout: 30000 });
  await page.getByText('Los geht’s').tap();
  await wait('d.mode === "play" && !d.camera.flying');

  await (await drag([[0.5, 0.6], [0.5, 0.75], [0.5, 0.605]], { hold: true })).up();
  check((await game('s.strokes')) === 0, 'pulling back to the start does not cancel the putt');

  const y = await game('b.y'), x = await game('b.x');
  const thumb = await drag([[0.3, 0.6], [0.36, 0.68]], { hold: true });
  await thumb.up();
  await wait('s.strokes === 1 && w.ready');
  check((await game('b.y')) > y && (await game('b.x')) !== x, 'the ball does not roll away from the thumb');

  // A closed tab: the ball lies where it was and the stroke still counts.
  const rest = await game('[b.x, b.y, s.strokes]');
  await page.reload();
  await page.waitForSelector('[data-ready]');
  await page.locator('.kp-foot .key').tap();
  check(JSON.stringify(await game('[b.x, b.y, s.strokes]')) === JSON.stringify(rest), 'the hole does not go on where it stopped');

  // Mirror images: pulling to the lower left still has to send the ball to the upper right of the screen.
  await game('d.open("m:wiese/0")');
  await wait('d.mode === "play" && !d.camera.flying');
  const from = await game('b.x');
  await drag([[0.5, 0.6], [0.4, 0.66]]);
  await wait('w.speed > 0.5');
  await page.waitForTimeout(150);
  check((await game('b.x')) < from, 'aiming is the wrong way round on mirror holes');

  // In the cup, then on to the next hole.
  await game('d.open("wiese/0")');
  await wait('d.mode === "play" && !d.camera.flying');
  await game('d.putt(d.solve()[0][1], d.solve()[0][2])');
  await page.getByText('Nächste Bahn').tap({ timeout: 30000 });
  await wait('d.mode === "play" && d.round.key === "wiese/1"');
  check((await game('d.progress.stars()')) === 3, 'the hole was not booked');

  // A progress and a half-played hole from the first release, which knew neither challenges nor parties.
  await page.evaluate(() => {
    for (const k of Object.keys(localStorage)) if (k.includes('kullerputt')) {
      const v = JSON.parse(localStorage[k]), drop = (o) => { if (o && typeof o === 'object') { for (const f of ['tricks', 'present', 'hurried', 'parties', 'flags', 'walls', 'bumps', 'key', 'banks', 'since']) if (f !== 'key' || typeof o[f] === 'number') delete o[f]; Object.values(o).forEach(drop); } };
      drop(v); localStorage[k] = JSON.stringify(v);
    }
  });
  await page.reload();
  await page.waitForSelector('[data-ready]');
  check((await game('d.progress.stars()')) === 3, 'an old save loses its stars');
  await page.evaluate('__game.debug.title()'); // Past the winter present, if there is one today.
  await page.getByText('Kunststücke').tap();

  // A missed challenge starts over by itself, a solved one pays a medal.
  await page.evaluate('__game.debug.trick(0)');
  await wait('d.mode === "play" && !d.camera.flying');
  await game('d.putt(-1.57, 0.2)');
  await wait('d.mode === "play" && s.strokes === 0 && w.ready');
  await game('d.putt(d.solve()[0][1], d.solve()[0][2])');
  await page.getByText('Kunststück!').waitFor({ timeout: 30000 });
  check((await game('d.progress.data.tricks.length')) === 1, 'the medal was not booked');

  // Two people: the phone is handed over after each one, and a closed tab keeps the turn.
  await page.evaluate('__game.debug.title()');
  await page.getByText('Zu mehrt').tap();
  await page.getByText('Loslegen').tap();
  await page.getByText('Bereit!').tap();
  await wait('d.mode === "play" && !d.camera.flying');
  await game('d.putt(d.solve()[0][1], d.solve()[0][2])');
  for (let i = 1; i < 6 && !(await page.getByText('Bereit!').isVisible()); i++) { await wait('w.ready || d.mode === "done"').catch(() => {}); if ((await game('d.mode')) !== 'play') break; if (await game('w.ready && !!d.solve()[' + i + ']')) await game(`d.putt(d.solve()[${i}][1], d.solve()[${i}][2])`); }
  await page.getByText('Bereit!').waitFor({ timeout: 60000 });
  const turn = await game('d.round.party.scores.length');
  await page.reload();
  await page.waitForSelector('[data-ready]');
  await page.locator('.kp-foot .key').tap();
  await wait('d.mode === "play"');
  check(turn === 2 && (await game('d.round.party.scores.flat().length')) === 1, 'the party forgot whose turn it is');
};
