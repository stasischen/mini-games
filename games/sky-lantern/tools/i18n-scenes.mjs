import assert from 'node:assert/strict';

export async function setup(page) {
  await page.addInitScript(() => {
    window.AudioContext = window.webkitAudioContext = undefined;
    addEventListener('DOMContentLoaded', () => {
      const tick = window.advance;
      window.advance = n => { if (window.started) tick(n); };
    });
  });
}

export async function ready(page) {
  await page.waitForFunction(() => G.api?.state === 'title' && document.getElementById('load').hidden, null, {polling:50,timeout:120000});
  await page.addStyleTag({content:'*, *::before, *::after {animation:none!important;transition:none!important}'});
  await page.evaluate(() => {
    window.started = true;
    const render = G.view.r.render.bind(G.view.r);
    G.view.r.render = (...args) => { if (!window.fast) render(...args); };
    advance(42);
    window.flySteps = (count, follow) => {
      window.fast = true;
      const api = G.api, canvas = document.getElementById('view');
      const set = hold => {
        if (hold === !!window.holding) return;
        window.holding = hold;
        canvas.dispatchEvent(new PointerEvent(hold ? 'pointerdown' : 'pointerup', {
          pointerId: 1, pointerType: 'touch', clientX: innerWidth / 2, clientY: innerHeight * 0.75, bubbles: true
        }));
      };
      const initialStage = api.sim.n;
      for (let i = 0; i < count && api.state === 'play' && !api.busy && initialStage === api.sim.n; i++) {
        const cue = G.hud.shown;
        if (api.wait) set(true);
        else if (!follow) set(false);
        else if (cue === 'hold' || cue === 'free') set(cue === 'hold');
        advance(1);
      }
      set(false);
      window.fast = false;
      advance(1);
      return {state:api.state, stage:api.sim.n, busy:api.busy, wait:api.wait, distance:api.sim.s};
    };
  });
}

let originalSave;
export async function play(page, shot, {before}) {
  const click = selector => page.evaluate(selector => document.querySelector(selector).click(), selector);
  const status = () => page.evaluate(() => ({state:G.api.state, stage:G.api.sim.n, busy:G.api.busy}));
  const idle = () => page.waitForFunction(() => !G.api.busy, null, {polling:50,timeout:30000});
  const advance = n => page.evaluate(n => advance(n), n);
  await click('#lv button:first-child');
  await click('#book');
  await shot('wish-book');
  await click('#b1');
  await click('#set');
  await shot('settings');
  await click('#m1');
  await click('#start');
  await idle();
  await advance(8);
  await shot('tutorial');
  await click('#pause');
  await advance(1);
  await shot('pause');
  await click('#m1');
  // Deliberately miss the cues once, then use the visible guidance on retries.
  let info;
  for (let j = 0; j < 30; j++) {
    info = await page.evaluate(() => flySteps(150,false));
    if (info.state === 'over') break;
    if (info.busy) await idle();
  }
  assert.equal(info.state,'over',JSON.stringify(info));
  await shot('loss');
  await click('#m1');
  await idle();
  const visited = new Set();
  let retries = 0;
  for (let j = 0; j < 1600; j++) {
    info = await status();
    if (info.state === 'result') break;
    if (info.state === 'over') {
      assert(++retries < 12, JSON.stringify(info));
      await click('#m1');
      await idle();
      continue;
    }
    if (info.busy) { await idle(); continue; }
    if (!visited.has(info.stage)) {
      visited.add(info.stage);
      await advance(5);
      await shot('stage-'+info.stage);
    }
    await page.evaluate(() => flySteps(100,true));
  }
  assert.equal((await status()).state,'result');
  assert.equal(visited.size,5);
  await advance(20);
  await shot('result');
  const save = await page.evaluate(() => Object.fromEntries(Object.entries(localStorage).filter(([key]) => key.startsWith('sky-'))));
  assert(Object.keys(save).length);
  if (before) originalSave = save;
  else assert.deepEqual(save,originalSave);
  await click('#r2');
  await idle();
  await advance(5);
  await shot('replay-menu');
}
