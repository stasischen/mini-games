// Start the fixed clock only once the asynchronous 3D loader has finished.
export async function setup(page) {
  // Audio scheduling uses a separate real-time clock and consumes random numbers.
  await page.addInitScript(() => {
    window.AudioContext = window.webkitAudioContext = undefined;
  });
  await page.addInitScript(() => {
    addEventListener(
      'DOMContentLoaded',
      () => {
        const step = window.advance;
        window.advance = (n) => {
          window.advance = step;
        };
      },
      { once: true },
    );
  });
}
export async function ready(page) {
  await page.waitForFunction(() => document.querySelector('#b').style.width === '100%', null, {
    polling: 100,
    timeout: 90000,
  });
  await page.waitForFunction(
    () => {
      advance(1);
      return window.__app?.fr > 0;
    },
    null,
    { polling: 100, timeout: 120000 },
  );
  await page.evaluate(() => __app.render(0.6));
  await page.locator('#l').waitFor({ state: 'hidden' });
}
export async function play(page, shot) {
  const key = (k) => page.keyboard.press(k);
  async function frame(n) {
    await page.evaluate((n) => {
      for (let i = 0; i < n; i++) __app.frame(0.05, true);
      __app.render(Math.min(0.6, n * 0.05));
    }, n);
  }
  await key('m');
  await key('ArrowRight');
  await frame(10);
  await shot('day');
  await key('ArrowLeft');
  await key('Enter');
  await frame(24);
  await page.locator('#portal').waitFor({ state: 'hidden' });
  await shot('tutorial');
  await key('Escape');
  await frame(2);
  await shot('pause');
  await key('Escape');
  await frame(3900);
  if (!(await page.evaluate(() => __app.scr === 'result' && __app.G.mode === 'lose')))
    throw Error('Expected sunset');
  await shot('loss');
  await key('Enter');
  await page.keyboard.down('Space');
  await frame(23);
  await page.keyboard.up('Space');
  await shot('fly');
  const result = await page.evaluate(() => {
    const a = __app,
      g = a.G;
    // The two camera layouts can lead to different targets. Retry via Enter.
    for (let attempt = 0; attempt < 4; attempt++) {
      if (attempt) {
        a.key('Enter', true, false);
        a.key('Enter', false, false);
      }
      for (let i = 0; i < 4200 && a.scr === 'play'; i++) {
        a.key('Space', g.p.y < 2 + attempt * 0.25, false);
        a.key('KeyK', !!g.near && i % 2 === 0, false);
        a.key('KeyJ', i % 20 === 0, false);
        a.key('KeyD', !g.near && i % (65 + attempt * 4) < 22, false);
        a.frame(0.05, true);
      }
      a.render(1);
      if (g.mode === 'win') break;
    }
    return [a.scr, g.mode, g.score, g.cnt, g.san];
  });
  if (result[1] !== 'win') throw Error(JSON.stringify(result));
  await shot('win');
  await key('Escape');
  await frame(15);
  const point = await page.evaluate(() => {
    const b = __app.hud.btn.find((b) => b.id === 'free');
    return [b.x + b.w / 2, b.y + b.h / 2];
  });
  await page.mouse.click(...point);
  await frame(24);
  if (!(await page.evaluate(() => __app.G.free))) throw Error('Free flight');
  await page.locator('#portal').waitFor({ state: 'hidden' });
  await shot('free');
}
