import assert from 'node:assert/strict';

export async function setup(page) {
  // Audio scheduling uses a separate real-time clock and consumes random numbers.
  await page.addInitScript(() => {
    window.AudioContext = window.webkitAudioContext = undefined;
  });
  await page.route('**/games/night-shift/*', async (route) => {
    const response = await route.fetch();
    const hook = `window.inspectGame = () => ({
      mode:S.mode, lost:S.lost, save:SV, phase:S.talk?.ph, time:S.t,
      buttons:Object.fromEntries(UI.map(b=>{
        const r=cv.getBoundingClientRect();
        return [b.id,[r.x+(b.x+b.w/2)*r.width/VW,r.y+(b.y+b.h/2)*r.height/VH]];
      }))
    });`;
    await route.fulfill({
      response,
      body: (await response.text()).replace(
        'resize(); bake(); reset();',
        hook + 'resize(); bake(); reset();',
      ),
    });
  });
}
export async function play(page, shot) {
  const tick = (n) => page.evaluate((n) => advance(n), n);
  async function click(id) {
    const buttons = await page.evaluate(() => inspectGame().buttons);
    assert(buttons[id], id);
    await page.mouse.click(...buttons[id]);
    await tick(8);
  }
  await click('album');
  await page.locator('#portal').waitFor({ state: 'hidden' });
  await shot('guests');
  await click('tab1');
  await shot('ranks');
  await click('close');
  await page.locator('#portal').waitFor({ state: 'visible' });
  await click('start');
  await tick(95);
  await page.locator('#portal').waitFor({ state: 'hidden' });
  await shot('talk');
  await page.keyboard.press('Escape');
  await tick(3);
  await shot('pause');
  await click('pmute');
  await shot('sound');
  await click('resume');
  async function until(mode) {
    await page.evaluate((mode) => {
      for (let i = 0; i < 1200; i++) {
        const s = inspectGame();
        if (s.mode === mode && s.time > 0.65) return;
        if (s.buttons.o0 || (mode !== 'soup' && s.buttons.s0))
          window.dispatchEvent(new KeyboardEvent('keydown', { key: '1' }));
        advance(4);
      }
      throw Error(JSON.stringify(inspectGame()));
    }, mode);
  }
  await until('soup');
  await shot('soup');
  await until('fight');
  await tick(55);
  await shot('fight');
  await until('result');
  await tick(70);
  await shot('loss');
  assert(await page.evaluate(() => inspectGame().lost));
  await click('again');
  const outcome = await page.evaluate(() => {
    for (let i = 0; i < 1600 && inspectGame().mode !== 'result'; i++) {
      if (inspectGame().mode === 'soup') window.dispatchEvent(new KeyboardEvent('keydown', { key: '1' }));
      window.dispatchEvent(new KeyboardEvent('keydown', { key: ' ' }));
      advance(4);
      window.dispatchEvent(new KeyboardEvent('keyup', { key: ' ' }));
    }
    advance(70);
    return inspectGame();
  });
  console.log(outcome.mode, outcome.lost, outcome.save);
  assert.equal(outcome.mode, 'result');
  assert(!outcome.lost);
  await shot('win');
}
