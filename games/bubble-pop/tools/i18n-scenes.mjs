import assert from 'node:assert/strict';

// Inject into the game closure to read positions. All moves use ordinary input events.
function inspect() {
  const key = key => {
    dispatchEvent(new KeyboardEvent('keydown', {key}));
    dispatchEvent(new KeyboardEvent('keyup', {key}));
  };
  const pointer = (type, x, y) => cv.dispatchEvent(new PointerEvent(type, {
    clientX: x * SC, clientY: y * SC, pointerType: 'mouse', pointerId: 1
  }));
  const click = (x, y) => { pointer('pointerdown', x, y); pointer('pointerup', x, y); };
  window.finished = () => mode === 'result';
  window.inspectGame = () => ({
    mode, paused, save: SV, win: R?.win,
    buttons: Object.fromEntries(UI.map(b => [b.id, [(b.x + b.w / 2) * SC, (b.y + b.h / 2) * SC]]))
  });
  window.playFrame = (i, win) => {
    if (G.ph === 'out' && G.pt > .5) key('Enter');
    if (G.ph === 'ask' && G.pt > .4) key(String(G.opt.indexOf(G.gun.q) + 1));
    if (G.ph !== 'play' || G.cd || G.shots.length || G.newgun) return;
    if (win && canP()) return key('x');
    const b = live().find(o => !o.held && o.vis > .7);
    if (!win) click(OX + 7, Y.b0 - 30);
    else if (b) {
      const [x, y] = land(G.gun, b.x, b.y);
      click(OX + (G.gun.k === 'mir' ? 390 + 26 * G.wind - b.x : 2 * b.x - x), 2 * b.y - y);
    }
  };
  window.special = () => G.paper?.t > .25 ? 'note' : ['ask','rep','out','clear'].includes(G.ph) && G.pt > .3 ? G.ph : null;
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
  await click('book');
  assert.equal((await state()).mode, 'book');
  await shot('book');
  await click('back');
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

  await click('quit');
  await click('book');
  await click('p:eraser');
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
