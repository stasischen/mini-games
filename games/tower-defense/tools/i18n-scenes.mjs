import assert from 'node:assert/strict';

// Inspect positions and progress only. All play goes through keyboard or pointer input.
export async function setup(page) {
  await page.route('**/game.js*', async route => {
    const response = await route.fetch();
    const hook = `window.inspectGame = () => ({
      mode, paused, save: SV, win: R?.win,
      buttons: Object.fromEntries(UI.map(b => [b.id, [(b.x + b.w/2)*SC, (b.y + b.h/2)*SC]])),
      spots: G?.sp.map(s => ({ point: PX(s.x, s.y).map(v => v * SC), level: s.lv })),
      cash: G?.cash, wave: G?.wave, face: G?.face, selected: G?.sel
    });`;
    await route.fulfill({ response, body: (await response.text()).replace(/\}\)\(\);\s*$/, () => hook + '})();') });
  });
}

// The checker visits the original, current and pseudo pages in order per viewport.
let original;
async function checkSave(page) {
  const raw = await page.evaluate(() => localStorage.getItem('night-stall-v1'));
  assert(raw);
  const save = JSON.parse(raw);
  if (!await page.evaluate(() => window.MGI18N?.has('tower-defense'))) {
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
    assert.equal(state.mode, 'result', JSON.stringify(state));
    assert.equal(!!state.win, win, JSON.stringify(state));
    await shot(win ? 'win' : 'loss');
  }
  await page.evaluate(() => {
    window.input = (key, down) => dispatchEvent(new KeyboardEvent(down ? 'keydown' : 'keyup', { key }));
    window.tap = key => { input(key, true); input(key, false); };
  });
  await click('sound');
  await key('ArrowRight'); await shot('selection'); await key('ArrowLeft');
  await click('wall'); await shot('wall'); await key('Escape');
  await key('Enter'); await tick(50); await shot('tutorial'); await pause();
  await key('f'); await key('Space'); await tick(1800); await result(false);
  await key('Enter'); await key('Enter'); await key('1'); await shot('build');
  await key('Enter'); await key('Space'); await tick(45); await shot('play');
  for (let i = 0; i < 420; i++) {
    const { mode, spots, cash } = await page.evaluate(() => inspectGame());
    if (mode === 'result') break;
    const next = spots.find(s => s.level === 0) || spots.find(s => s.level < 3);
    if (cash >= 300 && next) {
      await page.mouse.click(...next.point); await tick(1);
      if (!next.level) {
        const stall = '14355545545555'[spots.indexOf(next)];
        await key(stall); await key(stall);
      }
      else await key('Enter');
      if (await page.evaluate(() => inspectGame().selected >= 0)) await key('Escape');
    }
    await page.evaluate(() => {
      tap('z'); tap('x'); tap('g'); advance(10);
    });
  }
  await result(true);
  await checkSave(page);
}
