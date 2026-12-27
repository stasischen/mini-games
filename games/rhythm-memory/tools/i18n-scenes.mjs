import assert from 'node:assert/strict';

// Inspect positions and progress only. All play goes through keyboard or pointer input.
export async function setup(page) {
  // Exercise the built-in silent clock during deterministic frame replay.
  await page.addInitScript(() => { window.AudioContext = window.webkitAudioContext = undefined; });
  await page.route('**/game.js*', async route => {
    const response = await route.fetch();
    const hook = `window.inspectGame = () => ({
      mode, paused, save: SV, win: R?.win,
      buttons: Object.fromEntries(UI.map(b => [b.id, [(b.x + b.w/2)*SC, (b.y + b.h/2)*SC]])),
      order: G?.slots.find(c => c && ['say', 'wait'].includes(c.st))?.items,
      seat: G?.slots.findIndex(c => c && ['say', 'wait'].includes(c.st)),
      pans: G?.pans, tray: G?.tray.map(q => q.f), foods: G && foods(), call: G?.call?.ok
    });`;
    await route.fulfill({ response, body: (await response.text()).replace(/\}\)\(\);\s*$/, () => hook + '})();') });
  });
}

// The checker visits the original, current and pseudo pages in order per viewport.
let original;
async function checkSave(page, before) {
  const raw = await page.evaluate(() => localStorage.getItem('breakfast-v1'));
  assert(raw);
  const save = JSON.parse(raw);
  if (before) {
    original = { save, storage: await page.context().storageState() };
    return;
  }
  assert.deepEqual(save, original.save);
  if (new URL(page.url()).searchParams.has('lang')) return;
  original.storage.origins[0].origin = new URL(page.url()).origin;
  const restored = await page.context().browser().newPage({
    locale: 'en-US', storageState: original.storage, viewport: page.viewportSize(), serviceWorkers: 'block'
  });
  const errors = [];
  restored.on('pageerror', e => errors.push(e.message));
  restored.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });
  try {
    await setup(restored);
    await restored.goto(page.url() + '?lang=en', { waitUntil: 'networkidle' });
    assert.equal(await restored.evaluate(() => MGI18N.lang), 'en');
    assert.deepEqual(await restored.evaluate(() => JSON.parse(JSON.stringify(inspectGame().save))), original.save);
    assert.deepEqual(errors, []);
    console.log(page.viewportSize().width, 'old save read in English: identical');
  } finally {
    await restored.close();
  }
}

export async function play(page, shot, { before }) {
  const tick = n => page.evaluate(n => advance(n), n);
  const key = async k => { await page.keyboard.press(k); await tick(4); };
  async function click(id) {
    const point = await page.evaluate(id => inspectGame().buttons[id], id);
    assert(point, id);
    await page.mouse.click(...point);
    await tick(6);
  }
  async function pause() {
    await key('p');
    assert(await page.evaluate(() => inspectGame().paused));
    await shot('pause');
    await key('p');
  }
  async function result(win) {
    await tick(100);
    const state = await page.evaluate(() => inspectGame());
    assert.equal(state.mode, 'result');
    assert.equal(!!state.win, win, JSON.stringify(state));
    await shot(win ? 'win' : 'loss');
  }
  await page.evaluate(() => {
    window.input = (key, down) => dispatchEvent(new KeyboardEvent(down ? 'keydown' : 'keyup', { key }));
    window.tap = key => { input(key, true); input(key, false); };
  });
  await click('snd');
  await click('album'); await shot('album'); await key('Escape');
  await key('Enter'); await tick(42); await shot('tutorial'); await pause();
  async function serve(stopAtCall) {
    await page.evaluate(stop => {
      for (let i = 0; i < 2600; i++) {
        const { mode, order, pans, tray, seat, foods, call } = inspectGame();
        if (mode === 'result') break;
        if (call != null) {
          if (stop) break;
          tap(call ? 'ArrowRight' : 'ArrowLeft');
        } else if (order) {
          const pan = pans.findIndex(p => p && p.t >= p.T);
          const need = order.slice();
          for (const f of [...tray, ...pans.filter(Boolean).map(p => p.f)]) {
            if (need.includes(f)) need.splice(need.indexOf(f), 1);
          }
          if (pan >= 0) tap('qwer'[pan]);
          else if (need.length) tap(String(foods.indexOf(need[0]) + 1));
          else if (!pans.some(Boolean)) tap('asd'[seat]);
        }
        advance(1);
      }
    }, stopAtCall);
  }
  await serve(true); await tick(5); await shot('call');
  await key('ArrowLeft'); await tick(100); await shot('play');
  await tick(2400); await result(false); await key('Enter');
  await serve(false); await result(true); await key('Escape'); await tick(36);
  // The shared nickname prompt stays over the title until answered.
  const skip = page.locator('[data-game] button[type=button]');
  if (await skip.count()) { await skip.click(); await skip.waitFor({ state: 'detached' }); }
  await shot('selection'); await key('Enter'); await tick(8); await shot('note');
  await checkSave(page, before);
}
