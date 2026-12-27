// Start the fixed clock only once the asynchronous 3D loader has finished.
export async function setup(page) {
  // Audio scheduling uses a separate real-time clock and consumes random numbers.
  await page.addInitScript(() => {
    Object.defineProperty(BaseAudioContext.prototype, 'currentTime', { get: () => performance.now() / 1000 });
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
    () => window.__g && document.querySelector('#load').style.display === 'none',
    null,
    { polling: 100, timeout: 90000 },
  );
  await page.evaluate(() => {
    for (let i = 0; i < 42; i++) __g.update(0.05);
    __g.render();
  });
  await page.locator('#portal').waitFor({ state: 'visible' });
}
export async function play(page, shot) {
  await page.keyboard.press('m');
  await page.keyboard.press('Enter');
  const seen = new Set();
  for (let round = 0; round < 24; round++) {
    const mode = await page.evaluate(
      (seen) => {
        const g = __g;
        for (let i = 0; i < 30000; i++) {
          g.update(0.05);
          // Keep speech and popup lifetimes moving between full 3D renders.
          if (i % 8 === 7) g.hud.draw(g, 0.4);
          const m = g.mode;
          if (g.tut && !seen.includes('tutorial')) {
            g.render();
            return 'tutorial';
          }
          if (
            ['card', 'debate', 'verdict', 'power', 'riot', 'fail', 'news', 'rally', 'final'].includes(m) &&
            !seen.includes(m) &&
            g.mt > (m === 'debate' ? 3 : 1.6)
          ) {
            g.render();
            return m;
          }
          if (['card', 'news', 'power', 'fail'].includes(m)) {
            if (seen.includes(m)) {
              g.hud.draw(g, 0.05);
              g.key(' ');
            }
          } else if (m === 'verdict' && seen.includes(m)) g.key('3');
          else if (m === 'debate') {
            const boards = g.boards
              .filter((n) => n.ph < 2 && n.t > 0.2)
              .sort((a, b) => b.t / b.hold - a.t / a.hold);
            const k = boards.findIndex((n) => (n.tut ? !!g.tut : !!n.e.L === seen.includes('fail')));
            if (k >= 0) g.key(String(k + 1));
          } else if ((m === 'riot' || m === 'rally') && seen.includes('fail')) g.key(' ');
        }
        throw Error([g.mode, g.ci, g.mt, g.anger]);
      },
      [...seen],
    );
    await page.locator('#portal').waitFor({ state: 'hidden' });
    seen.add(mode);
    await shot(mode);
    if (mode === 'final') return;
  }
  throw Error('Incomplete trial');
}
