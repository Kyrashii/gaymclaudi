/** A thumb swaps, inserts, nibbles, shakes and glues on real pages, survives a reload, climbs a ladder, deals a loose page and decorates its own one. */
export default async ({ page, check, drag }) => {
  const at = (f) => page.evaluate(`(() => { const d = __game.debug; return ${f}; })()`), view = page.viewportSize(), until = (f, ms = 15000) => page.waitForFunction(`(() => { const d = __game.debug; return ${f}; })()`, null, { timeout: ms });
  const mid = async (loc) => { const b = await loc.boundingBox(); return [(b.x + b.width / 2) / view.width, (b.y + b.height / 2) / view.height]; };
  const thing = (i) => page.evaluate((k) => { const c = document.querySelector('canvas'), [x, y] = __game.debug.stage.spot(k); return [x / c.width, y / c.height]; }, i);
  const word = page.locator('.sf-word [data-i], .sf-word .sf-tile'), belly = page.locator('.sf-letters .sf-tile'), focus = async (i) => { await drag([await thing(i), await thing(i)]); await until(`d.stage.focus === ${i}`); };
  const open = async (id) => { await page.evaluate((x) => { __game.debug.p.data.told.push('grow', 'shake', 'glue', 'any', 'quote'); __game.debug.open(x); }, id); await until('!d.stage.busy'); };
  const letter = async (c) => mid(belly.filter({ hasText: c }).first());
  /** Does with the thumb what the solver says. */
  const doMove = async (m) => {
    const n = await at('d.panel && d.state.words.join() + d.state.belly');
    if (m.kind === 'glue') { const a = await thing(m.from), b = await thing(m.to); await drag([a, [a[0], a[1] - 0.03], b, b]); }
    else {
      if ((await at('d.stage.focus')) !== m.slot) await focus(m.slot);
      if (m.kind === 'swap' || m.kind === 'quote') await drag([await letter(m.kind === 'quote' ? '„“' : m.letter), await mid(word.nth(m.at))]);
      else if (m.kind === 'add') { const len = await word.count(), t = await mid(word.nth(Math.min(m.at, len - 1))), u = m.at > 0 && m.at < len ? await mid(word.nth(m.at - 1)) : null, w = (await word.first().boundingBox()).width / view.width; await drag([await letter(m.letter), [u ? (t[0] + u[0]) / 2 : m.at === 0 ? t[0] - w * 0.6 : t[0] + w * 0.6, t[1]]]); }
      else if (m.kind === 'eat') await drag([await mid(word.nth(m.at)), await mid(page.locator('.sf-letters'))]);
      else if (m.kind === 'cut') await page.locator('[data-t=cut]').tap();
      else { const w = await at(`d.state.words[${m.slot}]`); let now = [...w]; for (let i = 0; i < now.length; i++) { if (now[i] === m.to[i]) continue; const j = now.indexOf(m.to[i], i + 1); await drag([await mid(word.nth(j)), await mid(word.nth(i))]); now = [...(await word.allTextContents())].map((s) => s.trim()); } }
    }
    if (m.letter === '?' && (await page.locator('.sf-choose').waitFor({ timeout: 800 }).then(() => true, () => false))) { await page.waitForTimeout(400); await page.locator(`.sf-choose [data-l="${m.as}"]`).tap(); }
    await until(`d.over || !d.panel || d.state.words.join() + d.state.belly !== ${JSON.stringify(n)}`, 4000).catch(() => { throw new Error(`the thumb cannot do ${JSON.stringify(m)}`); });
  };

  await page.getByText('Buch aufklappen').tap(); await page.locator('.sf-speech').tap(); await page.getByText('Überspringen').tap(); await until("d.mode === 'page' && !d.stage.busy");
  const [first] = await at('d.solve()'); await doMove(first); await page.waitForSelector('.sf-result', { timeout: 6000 }); check((await page.locator('.sf-stars .on').count()) === 3, 'the shortest way does not earn three stars');
  await page.getByText('Umblättern').tap(); await until("d.sheet.page.id === '1.2'");

  // Every way of moving a letter, on the pages that need it.
  const kinds = new Set();
  for (const id of ['3.4', '5.3', '7.2', '4.1', '6.1']) { await open(id); const way = await at('d.solve()'); for (const m of way) { kinds.add(m.kind); await doMove(m); } check(await at('d.over'), `${id} is not solved by its own solution`); }
  check(kinds.size >= 5, `only tried ${[...kinds]}`);

  // Leaving in the middle keeps the page; undo and a hint work.
  await open('3.6'); const [m] = await at('d.solve()'); await doMove(m); const words = await at('d.state.words.join()'); await page.reload(); await page.waitForSelector('[data-ready]');
  await page.evaluate(() => __game.debug.act('page', '3.6')); if (await page.locator('.sf-skip').count()) await page.locator('.sf-skip').tap(); await until("d.mode === 'page'"); check((await at('d.state.words.join()')) === words, 'the page is lost after a reload');
  await page.locator('[data-t=undo]').tap(); check((await at('d.state.words.join()')) !== words, 'undo does nothing'); await page.locator('[data-t=hint]').tap(); await page.locator('.sf-panel .hinted').first().waitFor({ timeout: 2000 });

  // A wasted question mark: the hint names the way back. Eckbert knows what the corner hides, also for a thumb right above the speech bubble.
  await open('4.1'); await page.evaluate(() => __game.debug.move({ kind: 'swap', slot: 0, at: 0, letter: '?', as: 'T' })); await page.locator('[data-t=hint]').tap(); check((await page.locator('[data-t=undo].hinted').count()) === 1, 'nobody says that the page cannot be solved any more');
  const corner = await page.evaluate(() => { const c = document.querySelector('canvas'), r = __game.debug.stage.rect; return [(r.x + r.w - 6) / c.width, (r.y + r.h - 2) / c.height]; }); await drag([corner, corner]); check((await page.locator('.sf-text').textContent()).includes('Käse'), 'the corner tells no riddle');

  // The tiles on the title lead somewhere: the chapter that is being read, and the new words.
  await page.evaluate(() => __game.debug.act('home')); await page.locator('.sf-mode', { hasText: 'Kapitel' }).tap(); await page.locator('.sf-chapter').waitFor({ timeout: 5000 });
  await page.locator('.sf-back').tap(); await page.locator('.sf-mode', { hasText: 'Wörterbuch' }).tap(); await page.getByRole('heading', { name: 'Wörterbuch' }).waitFor({ timeout: 5000 });

  // Ladder, loose page, own page.
  await page.evaluate(() => __game.debug.act('climb')); await until("d.mode === 'ladder'"); await page.waitForFunction(() => performance.getEntriesByType('resource').some((r) => r.name.includes('woerter') && r.responseEnd));
  for (let i = 0; i < 12 && !(await at('d.climb.over')); i++) { await page.locator('[data-k=hint]').tap(); const n = await at('d.climb.way.length'); await page.locator('.sf-keys .hinted').tap(); check((await at('d.climb.way.length')) === n + 1, 'a hinted rung is not a word'); }
  await page.getByText('Nächste Leiter').waitFor({ timeout: 5000 });
  for (const level of [0, 3, 4]) { await page.evaluate((v) => __game.debug.act('deal', String(v)), level); await until(`d.mode === 'page' && d.sheet.kind === 'loose' && d.sheet.level === ${level} && d.solve()?.length > 0`); }
  await page.evaluate(() => __game.debug.act('own')); await until("d.mode === 'own' && !d.stage.busy"); await page.locator('.sf-tray button').first().tap(); check((await at('d.p.data.own.things.length')) === 1, 'the tray puts nothing on the page');
  const from = await page.evaluate(() => { const c = document.querySelector('canvas'), t = __game.debug.stage.things[0]; return [t.x / c.width, (t.y - 20) / c.height]; }); await page.waitForTimeout(400); await drag([from, [0.3, 0.45]]); check((await at('d.p.data.own.things[0].x')) < 0.4, 'a thing cannot be moved');
};
