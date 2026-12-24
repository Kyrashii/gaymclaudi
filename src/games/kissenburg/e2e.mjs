/** What only a real screen shows: thumbs hit the right tile, the hints lead through the first round, undo and a killed tab lose nothing. */
export default async ({ page, check }) => {
  const get = (f) => page.evaluate(`(() => { const d = __game.debug, b = d.b; return ${f}; })()`), calm = () => page.waitForFunction(() => !__game.debug.state.busy, null, { timeout: 20000 });
  const tap = async (i) => { const box = await page.locator('canvas').boundingBox(), p = await get(`d.screen(${i})`); await page.touchscreen.tap(box.x + p.x, box.y + p.y); await page.waitForTimeout(250); };
  await page.getByText('Das Abenteuer beginnt').tap();
  await page.getByText('Überspringen').tap();
  await page.waitForTimeout(500);
  const bear = await get('b.i(b.heroes[0].c, b.heroes[0].r)');
  await tap(bear);
  check((await get('d.state.plan?.id')) === (await get('b.heroes[0].id')), 'a tap on the bear does not pick the bear');
  const foe = await get('b.i(b.foes[2].c, b.foes[2].r)'), hp = await get('b.foes[2].hp');
  await tap(foe);
  check(await page.getByText('Los!', { exact: true }).isVisible(), 'a foe in reach shows no forecast');
  const says = Number((await page.locator('.kb-out b').first().textContent()));
  await page.locator('.kb-main .big').tap(); await calm();
  check((await get('b.foes[2].hp')) === hp + says, 'the forecast was wrong');
  await page.getByLabel('Zurück', { exact: true }).tap();
  check((await get('b.foes[2].hp')) === hp && (await get('b.heroes[0].acted')) === false, 'undo does not undo');
  await tap(bear); await tap(bear - 16);
  const at = await get('b.i(b.heroes[0].c, b.heroes[0].r)');
  await page.getByText('Runde beenden').tap(); await page.waitForTimeout(200); await calm();
  check((await get('b.s.round')) === 2, 'the second round does not start');

  await page.reload(); await page.waitForSelector('[data-ready]');
  await page.locator('.kb-main-keys .big').tap(); await page.waitForTimeout(400);
  check((await get('b.s.round')) === 2 && (await get('b.i(b.heroes[0].c, b.heroes[0].r)')) === at, 'the battle does not resume where it stopped');

  // A finished mission pays, opens the next one and leaves nothing half done.
  await get("(b.s.units = b.s.units.filter((u, i) => u.side === 'hero' || u === b.foes[0]), b.foes[0].hp = 1, b.foes[0].c = b.heroes[0].c, b.foes[0].r = b.heroes[0].r - 1, d.fast(9), d.auto())");
  await calm(); await page.getByText('Überspringen').tap();
  await page.getByText('Weiter', { exact: true }).tap();
  check(await page.getByRole('heading', { name: 'Dino in der Kiste' }).isVisible(), 'the next mission is not offered');
  check((await get('d.state.data.stars.z1')) >= 1 && !(await get('d.state.run?.state')), 'the win was not booked');
};
