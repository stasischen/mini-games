import assert from 'node:assert/strict';

export async function setup(page) {
  await page.addInitScript(() => {
    document.addEventListener('DOMContentLoaded', () => {
      const tick = window.advance;
      window.advance = n => { if (window.started) tick(n); };
    });
  });
}

export async function ready(page) {
  await page.waitForFunction(() => window.G?.ready, null, {polling: 50, timeout: 120000});
  await page.addStyleTag({content: '*, *::before, *::after { animation: none !important; transition: none !important } #pause { will-change: transform }'});
  await page.addScriptTag({url: 'tools/bots.js'});
  await page.evaluate(() => {
    window.started = true;
    G.hold = true;
    // Expire floating labels and donations on simulated time, not GPU render time.
    const timers = [], nativeTimeout = window.setTimeout;
    window.setTimeout = (fn, ms, ...args) => {
      if (ms !== 950 && ms !== 6500) return nativeTimeout(fn, ms, ...args);
      timers.push({ fn, due: performance.now() + ms });
    };
    window.fire = (type, x, y) => document.getElementById('gl').dispatchEvent(
      new PointerEvent(type, {pointerId: 7, clientX: x, clientY: y, bubbles: true, pointerType: 'touch'}));
    // Same fixed-step input path as tools/play.mjs. Advance the UI clock too.
    window.runLive = (seconds, bot) => {
      for (let i = 0; i < seconds * 60; i++) {
        bot?.step(1 / 60);
        G.step(1 / 60);
        G.view.place(1 / 60);
        if (i % 3 === 0) advance(1);
        for (let j = timers.length - 1; j >= 0; j--) {
          if (timers[j].due <= performance.now()) timers.splice(j, 1)[0].fn();
        }
        if (G.api.on() === 'result') break;
      }
      G.view.frame(.001);
    };
    runLive(2);
  });
}

export async function play(page, shot, { before }) {
  const tap = (index, selector = '#scr button') => page.evaluate(([i, sel]) => {
    const b = [...document.querySelectorAll(sel)].at(i);
    if (!b) throw Error(G.api.on() + ' missing ' + sel);
    b.click();
    runLive(1);
  }, [index, selector]);
  await tap(2);
  await tap(0);
  await tap(1);
  await shot('settings');
  await tap(-1);
  await tap(1);
  await shot('free');
  await tap(-1);
  await tap(0);
  await shot('prep');
  await tap(-1);
  await page.evaluate(() => runLive(3));
  await shot('tutorial');
  await tap(0, '#pause');
  await shot('pause');
  await tap(0);
  async function finish(skill, name) {
    const [mode, won] = await page.evaluate(skill => {
      runLive(160, skill ? new Bot(skill, 7) : null);
      advance(30);
      const L = G.api.live();
      return [G.api.on(), L.fans >= L.need];
    }, skill);
    assert.equal(mode, 'result');
    assert.equal(won, !!skill);
    if (won) await page.waitForFunction(() => [...document.querySelectorAll('.stars .on')].length === G.save.stars[0], null, {polling: 50});
    await shot(name);
  }
  await finish(0, 'loss');
  await tap(0);
  await page.evaluate(() => runLive(7, new Bot(1, 5)));
  await shot('play');
  await finish(1, 'win');
  await tap(0);
  await shot('parcel');
  for (let i = 0; i < 3; i++) await page.locator('.box').dispatchEvent('pointerdown');
  await page.locator('.gift').first().waitFor();
  await shot('gifts');
  await tap(0, '.gift');
  await tap(-1);
  await page.evaluate(() => runLive(4));
  await shot('tea');
  await checkSave(page, before, 'xiaxia-live-');
}

// Restore the original campaign and settings on the new page.
let original;
async function checkSave(page, before, prefix) {
  const values = await page.evaluate(prefix => Object.fromEntries(
    Object.entries(localStorage).filter(([key]) => key.startsWith(prefix))), prefix);
  assert(Object.keys(values).length);
  if (before) { original = values; return; }
  assert.deepEqual(values, original);
  if (page.url().includes('qps')) return;
  await page.addInitScript(saved => {
    for (const [key, value] of Object.entries(saved)) localStorage.setItem(key, value);
    window.reads = {};
    const get = Storage.prototype.getItem;
    Storage.prototype.getItem = function(key) {
      const value = get.call(this, key);
      if (this === localStorage) reads[key] ??= value;
      return value;
    };
  }, original);
  const url = new URL(page.url()); url.searchParams.set('lang', 'en');
  await page.goto(url.href, {waitUntil: 'networkidle'});
  await ready(page);
  assert.equal(await page.evaluate(() => MGI18N.lang), 'en');
  const reads = await page.evaluate(() => window.reads);
  for (const [key, value] of Object.entries(original)) assert.equal(reads[key], value, key);
  console.log('Old save read', Object.keys(values));
}
