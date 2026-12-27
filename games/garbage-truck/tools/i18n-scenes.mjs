import assert from 'node:assert/strict';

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
    () => window.__g && document.querySelector('#load')?.style.display === 'none',
    null,
    { polling: 100, timeout: 90000 },
  );
  await page.evaluate(() => advance(1));
}
let originalSave;
export async function play(page, shot, {before}) {
  const key = (k) => page.keyboard.press(k);
  const step = (n) =>
    page.evaluate((n) => {
      for (let i = 0; i < n; i++) __g.update(0.04);
      __g.render();
    }, n);
  await key('m');
  await step(3);
  await shot('settings');
  await key('Enter');
  await step(65);
  await shot('tutorial');
  await key('Escape');
  await step(2);
  await shot('pause');
  await key('Escape');
  await key('Space');
  await step(105);
  await shot('run');
  async function race(fast) {
    return page.evaluate((fast) => {
      const g = __g;
      for (let j = 0; j < 5000 && g.mode !== 'res'; j++) {
        if (g.mode === 'run' && fast) g.btn(true);
        if (g.mode === 'run' && !fast) {
          if (!g.h || g.vh < -5) g.tap();
          const obstacle = g.L.O.slice(g.po_i).find(
            (o) => !o.st && o.s1 > g.s + 2 && o.s1 < g.s + 55 && o.k !== 'dog',
          );
          if (obstacle) g.steer((obstacle.x - g.tx) / (2 * g.tr.at(g.s).w));
        }
        if (g.mode === 'fin' && g.fin.t > 0.68) g.tap();
        g.update(0.04);
      }
      for (let j = 0; j < 50; j++) g.update(0.04);
      g.render();
      return g.res.k;
    }, fast);
  }
  const win = await race(true);
  if (!'SABC'.includes(win)) throw Error(win);
  await shot('win');
  await key('Enter');
  await step(60);
  const loss = await race(false);
  if (loss !== 'D') throw Error(loss);
  await shot('loss');
  const save = await page.evaluate(() => Object.fromEntries(Object.entries(localStorage).filter(([key]) => key.startsWith('gtruck_'))));
  assert(save.gtruck_best && save.gtruck_rank);
  if (before) originalSave = save;
  else assert.deepEqual(save, originalSave);
  console.log('Garbage truck saved time, rank and settings:', Object.keys(save));
}
