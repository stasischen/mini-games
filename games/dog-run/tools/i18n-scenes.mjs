import assert from 'node:assert/strict';

export async function setup(page) {
  await page.addInitScript(() => {
    document.addEventListener('DOMContentLoaded', () => { window.__manual = true; });
  });
}

export async function ready(page) {
  await page.waitForFunction(() => window.__game?.st === 'title', null, { polling: 50, timeout: 120000 });
  await page.evaluate(() => __game.render());
  // Isolate rounded HUD edges from subpixel blending with the 3D layer.
  await page.addStyleTag({ content: '* { transition: none !important; animation: none !important } #hud, #mute, #dash { will-change: transform }' });
}

export async function play(page, shot) {
  await page.keyboard.press('Enter');
  await page.evaluate(() => document.getElementById('mute').click());
  // Use the game's own fixed-step update, rendering only the captured frames.
  async function run(name, distance, state = 'run') {
    await page.evaluate(({distance, state}) => {
      const g = window.__game;
      for (let i = 0; i < 8000 && (g.st !== state || g.s < distance); i++) g.update(.04);
      if (g.st !== state || g.s < distance) throw Error(g.st + ' at ' + g.s);
      g.render();
    }, {distance, state});
    await shot(name);
  }
  await run('steer', 8);
  await run('jump', 55);
  await page.keyboard.press('Space');
  await run('double', 64);
  await run('market', 310);
  await run('belly', await page.evaluate(() => __game.bellyStart + 15));
  await run('pot', await page.evaluate(() => __game.POT0 + 15));
  await run('push', 0, 'push');
  await page.keyboard.press('Space');
  await page.evaluate(() => { for (let i = 0; i < 220; i++) __game.update(.04); __game.render(); });
  await page.locator('#result').waitFor();
  await shot('result');
  await checkSave(page, 'wangwang');
}

// Verify the game reads the previous version’s best and route on reload.
let original;
async function checkSave(page, prefix) {
  const values = await page.evaluate(prefix => Object.fromEntries(
    Object.entries(localStorage).filter(([key]) => key.startsWith(prefix))), prefix);
  assert(Object.keys(values).length);
  if (!await page.evaluate(() => window.MGI18N?.has('dog-run'))) { original = values; return; }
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
  await page.goto(page.url() + '?lang=en', {waitUntil: 'networkidle'});
  await ready(page);
  assert.equal(await page.evaluate(() => MGI18N.lang), 'zh-Hant');
  const reads = await page.evaluate(() => window.reads);
  for (const [key, value] of Object.entries(original)) assert.equal(reads[key], value, key);
  console.log('Old save read', Object.keys(values));
}
