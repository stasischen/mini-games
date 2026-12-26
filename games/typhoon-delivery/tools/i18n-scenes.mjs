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
  await page.waitForFunction(
    () => window.__app?.scr === 'title' && document.querySelector('#l').style.display === 'none',
    null,
    { polling: 100, timeout: 90000 },
  );
  await page.evaluate(() => advance(2));
  await page.locator('#portal').waitFor({ state: 'visible' });
}
export async function play(page, shot) {
  const key = (k) => page.keyboard.press(k);
  async function step(n) {
    await page.evaluate((n) => {
      const v = __app.v,
        render = v.render;
      try {
        v.render = () => {};
        advance(n - 1);
      } finally {
        v.render = render;
      }
      advance(1);
    }, n);
  }
  async function click(id) {
    const point = await page.evaluate((id) => {
      const b = __app.hud.btn.find((b) => b.id === id);
      if (!b) throw Error(__app.hud.btn.map((b) => b.id));
      return [b.x + b.w / 2, b.y + b.h / 2];
    }, id);
    await page.mouse.click(...point);
    await step(12);
  }
  await key('m');
  await key('ArrowDown');
  await step(10);
  await shot('orders');
  await key('ArrowUp');
  await step(5);
  await click('p1');
  await shot('paint');
  await click('list');
  await page.locator('#portal').waitFor({ state: 'hidden' });
  await shot('titles');
  await key('Escape');
  await step(8);
  await key('Enter');
  await step(50);
  await shot('tutorial');
  await key('Escape');
  await page.evaluate(() => advance(1));
  await shot('pause');
  await key('Escape');
  await page.keyboard.down('ArrowUp');
  await step(85);
  await shot('ride');
  await step(2400);
  await page.keyboard.up('ArrowUp');
  if (!(await page.evaluate(() => __app.scr === 'result' && !__app.R.ok)))
    throw Error('Expected damaged cargo');
  await shot('loss');
  await key('Enter');
  await step(15);
  await page.keyboard.down('ArrowUp');
  const result = await page.evaluate(() => {
    const a = __app,
      v = a.v,
      render = v.render;
    // Steer around upcoming traffic. Skip only intermediate GPU draws.
    try {
      v.render = () => {};
      for (let j = 0; j < 2800 && a.scr === 'play'; j++) {
        const { p, obs } = a.S;
        const risk = (x) =>
          obs.reduce(
            (r, o) => {
              const dt = (o.s - p.s) / Math.max(4, p.v - (o.vs || 0));
              if (o.dead || dt < 0 || dt > 1.35) return r;
              return r + (Math.max(0, (o.w || 0.6) + 1.2 - Math.abs(o.x - x)) * 12) / (dt + 0.2);
            },
            Math.abs(x - 2) + Math.abs(x - p.x) * 0.85,
          );
        const target = [-5, -3, -1, 1, 3, 5].sort((x, y) => risk(x) - risk(y))[0];
        const dx = target - p.x - p.vx * 0.27;
        for (const [code, down] of [
          ['ArrowLeft', dx < -0.3],
          ['ArrowRight', dx > 0.3],
        ])
          window.dispatchEvent(new KeyboardEvent(down ? 'keydown' : 'keyup', { code }));
        advance(1);
      }
      advance(75);
    } finally {
      v.render = render;
    }
    advance(1);
    return [a.scr, a.R?.ok, a.S.p.s, a.S.cg];
  });
  if (!result[1]) throw Error(JSON.stringify(result));
  await shot('win');
}
