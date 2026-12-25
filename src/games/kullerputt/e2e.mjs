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
      const v = JSON.parse(localStorage[k]), drop = (o) => { if (o && typeof o === 'object') { for (const f of ['tricks', 'present', 'hurried', 'parties', 'flags', 'walls', 'bumps', 'key', 'banks', 'since', 'cups', 'stages', 'built', 'treats', 'treat', 'bags']) if (f !== 'key' || typeof o[f] === 'number') delete o[f]; Object.values(o).forEach(drop); } };
      drop(v); localStorage[k] = JSON.stringify(v);
    }
  });
  await page.reload();
  await page.waitForSelector('[data-ready]');
  check((await game('d.progress.stars()')) === 3, 'an old save loses its stars');
  await page.evaluate('(() => { const d = __game.debug; d.progress.data.totals.holes = 3; d.title(); })()'); // Past the winter present, and far enough to see the whole menu.
  await page.getByText('Kunststücke').tap();

  // A missed challenge starts over by itself, a solved one pays a medal.
  await page.evaluate('__game.debug.trick(0)');
  await wait('d.mode === "play" && !d.camera.flying');
  await game('d.putt(-1.57, 0.2)');
  await wait('d.mode === "play" && s.strokes === 0 && w.ready');
  await game('d.putt(d.solve()[0][1], d.solve()[0][2])');
  await page.getByText('Kunststück!').waitFor({ timeout: 30000 });
  check((await game('d.progress.data.tricks.length')) === 1, 'the medal was not booked');

  // A treat: any tap uses it while the ball rolls, and the slow motion shows the same putt again, tap included.
  await page.evaluate('__game.debug.open("rummel/0")');
  await wait('d.mode === "play" && !d.camera.flying && w.ready');
  await game('d.putt(Math.PI / 2, 0.6)');
  await wait('w.armed');
  await page.touchscreen.tap(180, 400);
  await wait('!s.treat && w.ball.h > 0.5');
  check((await game('s.strokes')) === 1 && (await game('d.progress.data.treats')).join() === 'hopp', 'a tap does not use the treat');
  await wait('w.ready || s.mode === "cup"');
  if ((await game('s.mode')) !== 'cup') await game('(b.x = w.c.def.cup[0], b.y = w.c.def.cup[1] - 0.6, b.h = w.c.floorAt(b.x, b.y) + 0.2, d.putt(Math.PI / 2, 0.12))');
  await page.getByText('Zeitlupe').waitFor({ timeout: 30000 });
  const booked = await game('d.progress.data.totals.holes');
  await page.getByText('Zeitlupe').tap();
  await wait('d.mode === "reel" && s.mode !== "cup"');
  await page.getByText('Nochmal', { exact: true }).waitFor({ timeout: 30000 });
  check((await game('d.progress.data.totals.holes')) === booked, 'the slow motion books the hole again');

  // Two people: the phone is handed over after each one, and a closed tab keeps the turn.
  await page.evaluate('__game.debug.title()');
  await page.getByText('Zu mehrt').tap();
  await page.getByText('Loslegen').tap();
  await page.getByText('Bereit!').tap();
  await wait('d.mode === "play" && !d.camera.flying');
  // The holes are drawn by lot, so tap it in from right in front of the cup.
  await wait('w.ready');
  for (let i = 0; i < 6 && (await game('d.mode')) === 'play' && (await game('s.mode')) !== 'cup'; i++) { await game('(b.x = w.c.def.cup[0], b.y = w.c.def.cup[1] - 0.6, b.h = w.c.floorAt(b.x, b.y) + 0.2, d.putt(Math.PI / 2, 0.12))'); await wait('w.ready || s.mode === "cup" || d.mode !== "play"'); }
  await page.getByText('Bereit!').waitFor({ timeout: 60000 });
  const turn = await game('d.round.party.scores.length');
  await page.reload();
  await page.waitForSelector('[data-ready]');
  await page.locator('.kp-foot .key').tap();
  await wait('d.mode === "play"');
  check(turn === 2 && (await game('d.round.party.scores.flat().length')) === 1, 'the party forgot whose turn it is');

  // A cup: a won hole counts, a closed tab keeps the score, and the rival stands where it would be by now.
  await page.evaluate('(() => { const d = __game.debug; for (let i = 0; i < 9; i++) d.progress.finish("wiese/" + i, 2, 0); d.title(); })()');
  await page.getByText('Pokale').tap();
  await page.getByText('Kleewiese').tap();
  await page.getByText('Antreten').tap();
  await page.getByText('Los!').tap();
  await wait('d.mode === "play" && !d.camera.flying');
  await game('d.putt(d.solve()[0][1], d.solve()[0][2])');
  await page.getByText('Nächste Bahn').tap({ timeout: 30000 });
  await wait('d.mode === "play" && !d.camera.flying');
  await wait('d.foe.world.s.strokes > 0');
  await page.reload();
  await page.waitForSelector('[data-ready]');
  await page.locator('.kp-foot .key').tap();
  await wait('d.mode === "play"');
  check((await game('d.round.cup.mine.length')) === 1 && (await game('Math.abs(d.foe.world.s.tick - s.tick)')) <= 1, 'the match does not go on where it stopped');

  // The workshop: draw with a thumb, get round, and open the same hole from a link.
  await page.evaluate('__game.debug.title()');
  await page.getByText('Baukasten').tap();
  await page.getByText('Neue Bahn').tap();
  const box = await page.locator('.kp-board').boundingBox(), size = page.viewportSize(), at = (c, r) => [(box.x + ((c + 0.5) * box.width) / 5) / size.width, (box.y + ((7 - r + 0.6) * box.height) / 8.1) / size.height];
  await drag([at(3, 3), at(4, 3), at(4, 4)]);
  const tiles = await game('d.lots.data.list[0]');
  check((await page.evaluate((c) => atob(c.split('.')[0].replaceAll('-', '+').replaceAll('_', '/')).slice(3).split('').filter((x) => x.charCodeAt(0)).length, tiles)) === 9, 'drawing with a thumb does not lay the lane');
  await page.getByText('Probe').tap();
  await wait('d.mode === "play" && !d.camera.flying');
  await game('(s.ball.y = w.c.def.cup[1] - 1, d.putt(Math.PI / 2, 0.15))');
  await page.getByText('Baulotte rollt mit!').waitFor({ timeout: 30000 });
  await page.getByText('Hallo!').tap();
  await page.getByText('Deine Bahn steht!').waitFor();
  const code = await game('d.lots.data.list[0]');
  await page.evaluate((c) => { location.hash = `bahn=${c}`; }, code);
  await page.getByText('Für dich gebaut').waitFor();
  await page.locator('.kp-lotcard .key').tap();
  await wait('d.mode === "play"');
  check((await game('d.round.kind + d.round.slot')) === 'own-1', 'a link does not open its hole');
};
