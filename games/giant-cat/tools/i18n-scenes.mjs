import assert from 'node:assert/strict';

export async function setup(page) {
  await page.addInitScript(() => {
    // Start the fixed clock after asynchronous model and font loading.
    document.addEventListener('DOMContentLoaded', () => {
      const tick = window.advance;
      window.advance = n => { if (window.started) tick(n); };
    });
    // Real-time audio cooldowns consume the same random stream as dialogue.
    window.AudioContext = window.webkitAudioContext = undefined;
    window.framesTo = n => {
      window.fast = true;
      advance(n - 1);
      window.fast = false;
      advance(1);
    };
  });
}

export async function ready(page) {
  await page.waitForFunction(() => document.getElementById('load').hidden, null, { polling: 50, timeout: 120000 });
  await page.addStyleTag({content: '*, *::before, *::after { animation: none !important; transition: none !important } #pause, #left { will-change: transform }'});
  await page.evaluate(() => { window.started = true; });
  await page.evaluate(() => {
    const view = G.dbg?.view || G.view;
    // Keep physics, input and camera updates. Render the actual captured frames.
    const render = view.r.render.bind(view.r);
    view.r.render = (...args) => { if (!window.fast) render(...args); };
    framesTo(42);
  });
}

const click = (page, selector) => page.evaluate(sel => document.querySelector(sel).click(), selector);

export async function play(page, shot, {before, restored = false}) {
  await page.addScriptTag({url: 'tools/bot.js'});
  await click(page, '#lv button:last-child');
  await shot('difficulty');
  await click(page, '#start');
  await page.evaluate(() => framesTo(80));
  await shot('tutorial');
  await click(page, '#pause');
  if (!restored) await click(page, '#snd');
  await shot('pause');
  await click(page, '#m1');
  // The existing bot sends down/move/up gestures through the game's simulation.
  async function run(kind, until) {
    return page.evaluate(([kind, until]) => {
      const sim = G.sim, bot = G.bot(sim, Object.keys(G.BOTS).at(kind), G.rng(7));
      window.fast = true;
      for (let i = 0; i < 16000 && G.api.on() === 'play' && sim.n < until; i++) {
        bot(.05);
        advance(1);
      }
      framesTo(3);
      return [G.api.on(), sim.n, sim.mode, sim.lives];
    }, [kind, until]);
  }
  const loss = await run(0, 11);
  assert.equal(loss[0], 'over', JSON.stringify(loss));
  await shot('loss');
  await click(page, '#m3');
  await click(page, '#lv button:first-child');
  await click(page, '#start');
  await page.evaluate(() => advance(1));
  await page.waitForFunction(() => G.api.on() === 'play' && document.getElementById('load').hidden, null, {polling: 50});
  await page.evaluate(() => framesTo(50));
  for (const [stage, name] of [[1,'play'], [9,'dock'], [11,'win']]) {
    const status = await run(-1, stage);
    assert.equal(status[0], stage === 11 ? 'result' : 'play', JSON.stringify(status));
    await shot(name);
  }
  if (!restored) await checkSave(page, 'gc-', before);
}

// These two games read the best score only at settlement. Replay to that point.
let original;
async function checkSave(page, prefix, before) {
  const values = await page.evaluate(prefix => Object.fromEntries(
    Object.entries(localStorage).filter(([key]) => key.startsWith(prefix))), prefix);
  assert(Object.keys(values).length);
  if (before) { original = values; return; }
  assert.deepEqual(values, original);
  if (page.url().includes('qps') || new URL(page.url()).searchParams.get('lang') === 'en') return;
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
  assert.equal(await page.evaluate(() => MGI18N.lang), 'en');
  if (Object.keys(original).some(k => /-(fish|best)-/.test(k))) await play(page, async () => {}, {restored:true});
  const reads = await page.evaluate(() => window.reads);
  for (const [key, value] of Object.entries(original)) {
    // This flag is write-only in the original game too.
    if (key === 'gc-won') assert.equal(await page.evaluate(() => localStorage['gc-won']), value);
    else assert.equal(reads[key], value, key);
  }
  console.log('Old save read', Object.keys(values));
}
