/** Plays with real pointer events, pauses, finishes, comes back after a reload, and calibrates. */
export default async ({ page, check }) => {
  const game = (f) => page.evaluate(`(() => { const d = __game.debug, n = d.now, st = n?.stage; return ${f}; })()`);
  const start = async (song, level) => { await game(`void d.app.perform(d.piece('${song}'), ${level})`); await page.waitForFunction(() => __game.debug.now); };

  await page.locator('.pp-go').tap();
  await page.locator('.pp-talk').tap(); await page.locator('.pp-talk').tap();
  await page.locator('.pp-card .key').tap();
  await page.waitForFunction(() => __game.debug.now?.stage.now > 0.3, null, { timeout: 20000 });

  // Two thumbs that know the chart, on the glass: taps, holds, slides and swipes.
  await start('laternenblues', 1);
  await page.waitForTimeout(200);
  await page.evaluate((to) => new Promise((done) => {
    const d = __game.debug, c = document.querySelector('canvas'), css = c.getBoundingClientRect().width / d.app.view.width, { stage } = d.now, todo = stage.chart.notes.map((n) => ({ n, id: 0, x: 0 }));
    const at = (n, t) => { const p = n.path; if (!p) return n.lane; let i = p.findLastIndex((q) => q.at <= t); i = Math.max(0, Math.min(i, p.length - 2)); const u = Math.max(0, Math.min(1, (t - p[i].at) / (p[i + 1].at - p[i].at))); return p[i].lane + (p[i + 1].lane - p[i].lane) * u; };
    // Events carry the moment the thumb really landed, so a busy machine changes nothing.
    const fire = (type, id, lane, y = 500, late = 0) => { const e = new PointerEvent(type, { pointerId: id, pointerType: 'touch', bubbles: true, cancelable: true, clientX: d.scene.laneX(lane) * css, clientY: y }); Object.defineProperty(e, 'timeStamp', { value: performance.now() - late * 1000 }); c.dispatchEvent(e); };
    let next = 50; const tick = setInterval(() => {
      const t = d.player.heard();
      for (const o of todo) { const { n } = o;
        if (!o.id && t >= n.at) { o.id = next++; fire('pointerdown', o.id, n.lane, 500, d.player.heard() - n.at); if (n.kind === 'flick') fire('pointermove', o.id, n.lane, 460); if (n.end <= n.at) { fire('pointerup', o.id, n.lane); o.gone = true; } }
        else if (o.id && !o.gone) { fire('pointermove', o.id, at(n, t)); if (t > n.end + 0.03) { fire('pointerup', o.id, at(n, n.end)); o.gone = true; } } }
      if (t > to) { clearInterval(tick); done(); }
    }, 4);
  }), 18);
  const counts = await game('st.counts');
  check(counts[0] === 0 && counts[3] + counts[2] > 14, `two exact thumbs do not hit everything: ${counts}`);
  check(await game(`st.chart.notes.some((x) => x.kind === 'slide' && x.end < 18)`), 'the song has no slide to try');

  // A pause must not cost a single drop.
  await page.locator('[data-pause-button]').tap();
  const before = await game('[st.now, st.counts[0]]');
  await page.waitForTimeout(700);
  await page.locator('[data-resume]').tap();
  await page.waitForTimeout(500);
  check((await game('d.show.count')) > 0, 'nobody counts in after a pause');
  check((await game('st.counts[0]')) === before[1] && (await game('st.now')) - before[0] < 0.05, 'the song went on during the pause');

  await start('tropfen', 0);
  await game('(d.auto(), d.jump(n.tape.score.length - 5))');
  await page.waitForSelector('.pp-result', { timeout: 15000 });
  check((await game(`d.progress.stars('tropfen')`)) === 3, 'a perfect concert gets no three stars');
  await page.reload();
  await page.waitForSelector('[data-ready]');
  check(await game(`d.progress.has('stiefel') && !d.progress.has('schneckenpost')`), 'the next song did not stay open after a reload');

  // A song kept in the workshop is still on the shelf later, and sounds the same.
  await page.locator('.pp-tile', { hasText: 'Werkstatt' }).tap();
  await page.locator('.pp-dice').tap();
  const title = await page.locator('.pp-bench h3').innerText();
  await page.locator('.pp-acts .key').first().tap();
  await page.reload();
  await page.waitForSelector('[data-ready]');
  await page.locator('.pp-tile', { hasText: 'Werkstatt' }).tap();
  await page.locator('.pp-kept').first().tap();
  check((await page.locator('.pp-bench h3').innerText()) === title, 'the shelf gave back a different song');
  await page.locator('.pp-back').tap();

  // Endless rain: survive a round, take a gift, then let every drop fall.
  await page.locator('.pp-tile', { hasText: 'Dauerregen' }).tap();
  await game(`['tap', 'pair', 'hold', 'slide', 'flick', 'roll'].forEach((x) => d.progress.see('lern-' + x))`);
  await page.locator('.pp-go').tap();
  await page.waitForFunction(() => __game.debug.now);
  await game('(d.auto(), d.jump(n.tape.score.length - 4))');
  await page.locator('.pp-giftbox').first().tap({ timeout: 15000 });
  await page.waitForFunction(() => __game.debug.now?.piece.run?.round === 1);
  check((await game('n.piece.run.gifts.length')) === 1 && (await game('st.score')) > 0, 'gift or score got lost between two rounds');
  await page.waitForSelector('.pp-result', { timeout: 40000 });
  check((await game('d.progress.data.rain.rounds')) === 1, 'the record of the endless rain was not kept');
  await page.locator('.pp-acts .key').first().tap();

  // Narrowest phone: the button that starts the song is in reach.
  await page.setViewportSize({ width: 320, height: 568 });
  await page.locator('.pp-go').tap();
  await page.waitForSelector('.pp-levels');
  await page.waitForTimeout(400);
  const go = await page.locator('.pp-go').boundingBox();
  check(go.y + go.height <= 568 && go.x >= 0 && go.x + go.width <= 320, 'the start button is cut off');
  await page.locator('.pp-back').tap();

  // Somebody who always taps 90 ms after the picture gets a picture that is 90 ms ahead.
  await page.locator('.pp-tile').last().tap();
  await page.locator('.pp-tests .key').last().tap();
  await page.evaluate(() => new Promise((done) => {
    const c = document.querySelector('canvas'); let n = 0, last = -1;
    const loop = () => { const b = __game.debug.show.tuning?.beat ?? 0, k = Math.floor(b - 0.09 / 0.7); if (b > 1 && k > last) { last = k; c.dispatchEvent(new PointerEvent('pointerdown', { pointerId: 9, pointerType: 'touch', clientX: 100, clientY: 100 })); c.dispatchEvent(new PointerEvent('pointerup', { pointerId: 9, pointerType: 'touch', clientX: 100, clientY: 100 })); if (++n >= 12) return done(); } requestAnimationFrame(loop); };
    loop();
  }));
  const picture = await game('d.player.tuning.picture');
  check(Math.abs(picture - 0.09) < 0.035, `the calibration measured ${picture}`);
};
