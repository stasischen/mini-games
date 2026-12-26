import assert from 'node:assert/strict';

// Inject into the game closure to read positions. All moves use ordinary input events.
function inspect() {
  const key = key => {
    dispatchEvent(new KeyboardEvent('keydown', {key}));
    dispatchEvent(new KeyboardEvent('keyup', {key}));
  };
  window.finished = () => mode === 'result';
  window.inspectGame = () => ({
    mode, paused, save: SV, win: R?.win,
    buttons: Object.fromEntries(UI.map(b => [b.id, [(b.x + b.w / 2) * SC, (b.y + b.h / 2) * SC]]))
  });
  window.playFrame = (i, win) => {
    if (!win) return;
    if (G.ring) key('Enter');
    const hazard = G.ob.some(o => !o.off && !o.done && (NEEDJ[o.t] || o.t === 'dog' || o.t === 'aunt')
      && o.x > G.p.x && o.x < G.p.x + 80);
    if (G.talk || G.phase === 'dash' || (G.p.gr && (hazard || groundAt(G.p.x + 25) == null))) {
      dispatchEvent(new KeyboardEvent('keyup', {key:' '}));
      dispatchEvent(new KeyboardEvent('keydown', {key:' '}));
    }
  };
  window.special = () => G.ring ? 'phone' : G.phase === 'dash' ? 'dash' : null;
}

export async function setup(page) {
  await page.route('**/game.js*', async route => {
    const response = await route.fetch();
    const body = (await response.text()).replace(/\}\)\(\);\s*$/, () => '(' + inspect + ')();})();');
    await route.fulfill({response, body});
  });
}

// i18n-check runs the original, current and pseudo pages in that order for each viewport.
let original;
export async function play(page, shot) {
  const tick = n => page.evaluate(n => advance(n), n);
  const state = () => page.evaluate(() => inspectGame());
  async function click(id) {
    const {buttons} = await state();
    assert(buttons[id], id + ' in ' + Object.keys(buttons));
    await page.mouse.click(...buttons[id]);
    await tick(8);
  }
  await click('sound');
  await page.keyboard.press('ArrowRight');
  await tick(8);
  await shot('level');
  await page.keyboard.press('ArrowLeft');
  await tick(8);
  await click('closet');
  assert.equal((await state()).mode, 'closet');
  await shot('closet');
  await click('title');
  await click('go');
  await tick(12);
  await shot('tutorial');
  await page.keyboard.press('Escape');
  await tick(2);
  assert((await state()).paused);
  await shot('pause');
  await page.keyboard.press('Escape');
  await tick(25);
  await shot('play');
  const seen = [];
  for (const win of [false, true]) {
    if (win) await click('again');
    let frame = 0;
    while (frame < 9000) {
      const result = await page.evaluate(({frame, win, seen}) => {
        for (; frame < 9000 && !finished(); frame++) {
          const scene = win && frame === 145 ? 'playing' : special();
          if (scene && !seen.includes(scene)) return {frame, scene};
          playFrame(frame, win);
          advance(1);
        }
        advance(85);
        return {frame};
      }, {frame, win, seen});
      frame = result.frame;
      if (!result.scene) break;
      seen.push(result.scene);
      await shot(result.scene);
    }
    const end = await state();
    assert(frame < 9000);
    const skip = page.locator('[data-game] button[type=button]');
    if (await skip.count()) {
      await skip.click();
      await skip.waitFor({state: 'detached'});
    }
    assert.equal(end.mode, 'result');
    assert.equal(Boolean(end.win), win);
    await shot(win ? 'victory' : 'loss');
  }

  await click('title');
  await click('closet');
  await click('cl0');
  await shot('collection');
  const save = (await state()).save;
  if (!await page.evaluate(() => !!document.querySelector('title[data-i18n]'))) {
    original = {save, storage: await page.context().storageState()};
  } else {
    assert.deepEqual(save, original.save);
    if (await page.evaluate(() => MGI18N.lang === 'qps')) return;
    original.storage.origins[0].origin = new URL(page.url()).origin;
    const restored = await page.context().browser().newPage({
      locale: 'en-US', storageState: original.storage, serviceWorkers: 'block', viewport: page.viewportSize()
    });
    const errors = [];
    restored.on('pageerror', e => errors.push(e.message));
    restored.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });
    try {
      await setup(restored);
      await restored.goto(page.url() + '?lang=en', {waitUntil: 'networkidle'});
      assert.equal(await restored.evaluate(() => MGI18N.lang), 'zh-Hant');
      assert.deepEqual(await restored.evaluate(() => inspectGame().save), original.save);
      assert.equal(await restored.title(), await page.title());
      assert.deepEqual(errors, []);
      console.log('Old save and English fallback verified');
    } finally {
      await restored.close();
    }
  }
}
