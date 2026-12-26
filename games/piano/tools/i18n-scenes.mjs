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
      note: S && S.notes[S.ni] && {
        lane: S.lane[S.notes[S.ni].l].pos, due: !!S.frz || vt() >= S.notes[S.ni].t
      }
    });`;
    await route.fulfill({ response, body: (await response.text()).replace(/\}\)\(\);\s*$/, () => hook + '})();') });
  });
}

// The checker visits the original, current and pseudo pages in order per viewport.
let original;
async function checkSave(page) {
  const raw = await page.evaluate(() => localStorage.getItem('alley-band-v1'));
  assert(raw);
  const save = JSON.parse(raw);
  if (!await page.evaluate(() => window.MGI18N?.has('piano'))) {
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
    assert.equal(await restored.evaluate(() => MGI18N.lang), 'zh-Hant');
    assert.deepEqual(await restored.evaluate(() => JSON.parse(JSON.stringify(inspectGame().save))), original.save);
    assert.deepEqual(errors, []);
    console.log(page.viewportSize().width, 'old save and English fallback verified');
  } finally {
    await restored.close();
  }
}

export async function play(page, shot) {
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
  await click('sound');
  await key('ArrowRight'); await shot('selection'); await key('ArrowLeft');
  await click('album'); await shot('album'); await click('tab'); await shot('titles'); await key('Escape');
  await click('free'); await key('r'); await key('1'); await shot('record'); await key('Escape');
  await key('Enter'); await tick(80); await shot('tutorial'); await pause();
  async function perform(hit) {
    await page.evaluate(hit => {
      for (let i = 0; i < 3200; i++) {
        const { mode, note, save } = inspectGame();
        if (mode === 'result') break;
        if (note?.due && (hit || save.tut < 3)) tap('dfjk'[note.lane]);
        advance(1);
      }
    }, hit);
  }
  await perform(false); await result(false);
  await key('Enter'); await tick(36); await shot('play');
  await perform(true); await result(true);
  await checkSave(page);
}
