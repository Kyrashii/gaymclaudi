/** From the first bed into the first fight on a phone, with everything a phone does to a game on the way. */
export default async ({ page, check, drag }) => {
  const D = (f, a) => page.evaluate(`(async (a) => { const D = __game.debug, { world, scene, st, story } = D, d = st.d; ${f} })(${JSON.stringify(a ?? null)})`);
  const until = (f) => page.waitForFunction(`(() => { const D = __game.debug, { world, scene, st } = D, d = st.d; return ${f}; })()`, null, { timeout: 20000 });
  /** Taps through whatever people say until `f` holds. */
  const listen = async (f) => { for (let i = 0; i < 150; i++) { if (await D(`return !!(${f})`)) return; if (await page.locator('.mt-shade').count()) await page.touchscreen.tap(120, 200); await page.waitForTimeout(110); } check(false, `nobody gets to: ${f}`); };

  await page.getByText('Neues Abenteuer').tap();
  await page.getByText('Los geht’s').tap();
  await listen('d.flags.start && !world.busy');

  // The thumb steers, letting go stops.
  const x = await D('return world.x'), thumb = await drag([[0.4, 0.7], [0.75, 0.7]], { hold: true });
  await page.waitForTimeout(450); await thumb.up();
  check((await D('return world.x')) > x + 8, 'dragging right does not walk right');
  const at = await D('return world.x'); await page.waitForTimeout(300);
  check(Math.abs((await D('return world.x')) - at) < 3, 'keeps walking without a thumb');

  await page.goBack();
  check(await page.locator('dialog[open]').isVisible(), 'the back gesture does not pause');
  await page.getByText('Weiterspielen').tap();

  // Fenja, the first friend, the first fight.
  await D("await story.go('labor', 6.5, 6, 'n')");
  await page.locator('.mt-act').tap();
  await listen("document.querySelector('.mt-gift .key')");
  await page.locator('.mt-tabs button').nth(1).tap(); await page.locator('.mt-gift .key').tap();
  await listen('scene.on');
  await page.locator('.mt-atk').first().waitFor({ timeout: 20000 });
  check((await D('return d.team[0].id')) === 'gluehmster', 'the chosen friend did not come along');
  await page.locator('.mt-atk').first().tap();
  // The first time the game explains the ring and waits.
  await page.locator('.mt-msg.tap').tap();
  await until('scene.ringing'); await page.touchscreen.tap(120, 200);
  await page.locator('.mt-atk').first().waitFor({ timeout: 20000 });
  const foe = await D('const m = d.fight.state.foe.team[0]; return [m.hp, m.lvl]');
  check(foe[0] < 22, 'the attack did nothing');

  await page.evaluate(async () => {
    const e = document.querySelector('canvas').getContext('webgl2').getExtension('WEBGL_lose_context');
    e.loseContext(); await new Promise((r) => setTimeout(r, 200)); e.restoreContext(); await new Promise((r) => setTimeout(r, 400));
  });
  check(await page.evaluate(() => !document.querySelector('canvas').getContext('webgl2').isContextLost()), 'the picture does not come back');

  // A killed tab in the middle of the first scene: the fight goes on where it was, and the story after it.
  await page.reload(); await page.waitForSelector('[data-ready]');
  await page.getByText('Weiterspielen').first().tap();
  await until('!world.busy && world.target'); await page.locator('.mt-act').tap();
  await listen('scene.on'); await page.locator('.mt-atk').first().waitFor({ timeout: 20000 });
  check((await D('return scene.bodies.foe.mon.hp')) === foe[0], 'the fight starts over after a reload');

  // Every button of a fight fits on a small phone and on one that lies on its side.
  for (const size of [{ width: 320, height: 568 }, { width: 740, height: 360 }, { width: 390, height: 664 }]) {
    await page.setViewportSize(size); await page.waitForTimeout(350);
    const bad = await page.evaluate(() => [...document.querySelectorAll('.mt-atk, .mt-do, .mt-plate')].filter((e) => { const r = e.getBoundingClientRect(); return r.left < 0 || r.top < 0 || r.right > innerWidth + 0.5 || r.bottom > innerHeight + 0.5 || (e.tagName === 'BUTTON' && r.height < 47.5); }).map((e) => `${e.className} ${e.textContent}`));
    check(!bad.length, `does not fit on ${size.width}x${size.height}: ${bad.join(', ')}`);
  }

  await D('scene.bodies.foe.mon.hp = 1');
  for (let i = 0; i < 20 && (await D('return scene.on')); i++) { if (await page.locator('.mt-atk').count()) await page.locator('.mt-atk').first().tap(); await page.waitForTimeout(500); }
  await listen('d.flags.rivale1 && !world.busy');
  check((await D('return d.team[0].lvl * 1000 + d.bag.schleife')) >= 5008 && !(await D('return Object.keys(d.flags).some((k) => k.startsWith("sieg:"))')), 'the first scene did not end as it should');

  // On the meadow: the ball comes back, and what sleeps in the yarn hatches by walking, even across a closed tab.
  await D("await story.go('mumpelwiese', 17, 15, 's')"); await listen('!world.busy');
  const heart = await D('return d.team[0].heart'); await page.locator('.mt-act').tap(); await until('!!world.ball'); await until('!world.ball');
  check((await D('return d.team[0].heart')) > heart, 'nobody is happy about the ball');
  await D("void story.use({ t: 'npc', a: world.actor('masche') })"); await listen("d.wolle && document.querySelector('.mt-bau:not([hidden])')");

  // The first swing: put down with a button, pushed elsewhere with a finger, and still there after a closed tab.
  await page.getByText('Hinstellen').tap(); const from = await D('return d.moebel[1]');
  const spot = await D("const [, x, y] = d.moebel[1], c = document.querySelector('canvas'), b = c.getBoundingClientRect(), k = b.width / c.width, r = D.view.r; return [(((x + 1) * 16 - r.camX) * k) / innerWidth, (((y + 0.4) * 16 - r.camY) * k) / innerHeight, (16 * k) / innerHeight]");
  await drag([[spot[0], spot[1]], [spot[0], spot[1] + spot[2] * 3]]); await page.waitForTimeout(100);
  check((await D('return d.moebel[1].join()')) === ['schaukel', from[1], from[2] + 3].join(), `the swing went from ${from} to ${await D('return d.moebel[1]')}`);
  await page.getByText('Fertig').tap(); await until('!world.busy');
  // Somebody smells the berry, says hello and is written into the book.
  await until('d.besuch.here.length'); await page.waitForTimeout(400);
  await D("void story.use({ t: 'guest', r: world.roamers.find((r) => r.guest) })"); await listen('!world.busy');
  check(await D('return Object.keys(d.besuch.book).length === 1 && d.besuch.here[0].met'), 'the guest was not greeted');

  await D('d.wolle.left = 40; story.save()'); await page.reload(); await page.waitForSelector('[data-ready]');
  await page.getByText('Weiterspielen').first().tap(); await until('!world.busy');
  const walk = await drag([[0.5, 0.6], [0.2, 0.6]], { hold: true }); await until('world.busy'); await walk.up();
  await listen('!d.wolle && !world.busy'); check((await D('return d.moebel.length')) === 2, 'the furniture is gone after a reload');
  check((await D('return d.team.map((m) => m.id).join()')) === 'gluehmster,bimmelzick', 'nobody came out of the yarn');
};
