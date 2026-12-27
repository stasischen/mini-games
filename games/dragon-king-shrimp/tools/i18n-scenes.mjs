import assert from 'node:assert/strict';

export async function setup(page) {
  await page.addInitScript(() => {
    // Start the fixed clock after asynchronous model and font loading.
    document.addEventListener('DOMContentLoaded', () => {
      const tick = window.advance;
      window.advance = n => { if (window.started) tick(n); };
    });
    // Avoid real-time audio cooldowns consuming random numbers between frames.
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
  await page.addStyleTag({content: '*, *::before, *::after { animation: none !important; transition: none !important } #pause { will-change: transform }'});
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
  await click(page, '#lv button:first-child');
  await shot('difficulty');
  await click(page, '#start');
  await page.evaluate(() => framesTo(32));
  await shot('tutorial');
  await click(page, '#pause');
  if (!restored) await click(page, '#snd');
  await shot('pause');
  await click(page, '#m1');
  await page.evaluate(() => {
    // Follow the same visible cues and gestures as tools/play.js.
    const W = innerWidth, H = innerHeight, cx = W / 2, cy = H * .62;
    const U = Math.min(W, H * .62) / 390, bot = { a: 0 };
    const touch = (type, x, y) => {
      bot.x = x; bot.y = y;
      document.getElementById('view').dispatchEvent(new PointerEvent('pointer' + type,
        { pointerId: 7, pointerType: 'touch', clientX: x, clientY: y, bubbles: true }));
    };
    const dn = (x, y) => { if (!bot.on) { bot.on = true; touch('down', x, y); } };
    const mv = (x, y) => { if (bot.on) touch('move', Math.max(4, Math.min(W-4,x)), Math.max(4, Math.min(H-4,y))); };
    const up = () => { if (bot.on) { bot.on = false; touch('up', bot.x, bot.y); } };
    function good(dt) {
      const s = G.api.sim, c = s.cue; const ck = c + s.mode; if (ck !== bot.ck) { bot.ck = ck; bot.w = 0.19 + Math.random() * 0.12; bot.ph = 0; } bot.w -= dt; if (bot.w > 0 && !['ski'].includes(s.mode)) return; bot.ph += dt;
      if (c === 'left' || c === 'right') { const d = c === 'left' ? -1 : 1; dn(cx, cy); if ((bot.x - cx) * d < 70 * U) mv(bot.x + d * 24 * U, bot.y); }
      else if (c === 'ready') { if (s.t > 0.3) up(); } else if (c === 'release') up();
      else if (c === 'up' || c === 'jump') { const go = c === 'up' || jumpNow(s); if (!go) return; dn(cx, cy); mv(bot.x, bot.y - 34 * U); if (bot.y < cy - 170 * U) up(); }
      else if (c === 'circle') { bot.a += dt * 9; const x = cx + Math.cos(bot.a) * 60 * U, y = cy + Math.sin(bot.a) * 60 * U; dn(x, y); mv(x, y); } else if (c === 'down') { dn(cx, cy - 60); mv(bot.x, Math.min(H * 0.86, bot.y + 12)); }
      else if (c === 'steer') { dn(cx, cy); const r = s.rows.find((r) => r.k !== 'bonus' && !r.done && r.s > s.s); const L = r && r.block.length ? r.free * G.CFG.lane : r && r.k === 'low' ? 0 : s.px, e = L - s.px; const q = Math.abs(e) < 0.5 ? 0 : Math.sign(e) * Math.min(1, Math.abs(e)); mv(G.gest.f.ax + q * 53 * U, bot.y); } else if (!c && s.mode !== 'cast') { dn(cx, cy); }
    }
    const jumpNow = (s) => { if (s.stage === 3) return s.mode === 'strike' ? s.py <= 0 : s.t > s.len - 0.12; const r = s.rows.find((r) => r.k === 'low' && r.s > s.s); return r && (r.s - s.s) / s.v < 0.4; };
    window.fish = (stage, mash) => {
      window.fast = true;
      for (let i = 0; i < 9000 && G.api.state === 'play' && G.api.sim.stage < stage; i++) {
        if (!mash) good(.05);
        else if (i % 5 === 0) bot.on ? up() : dn(cx, cy);
        else mv(bot.x, bot.y - 60);
        advance(1);
      }
      up();
      framesTo(4);
      return [G.api.state, G.api.sim.stage, G.api.sim.mode];
    };
  });
  const loss = await page.evaluate(() => fish(4, true));
  assert.equal(loss[0], 'over', JSON.stringify(loss));
  await shot('loss');
  await click(page, '#m2');
  for (const [stage, name] of [[2,'ride'], [3,'dragon'], [4,'win']]) {
    const status = await page.evaluate(stage => {
      let s = fish(stage);
      for (let i = 0; s[0] === 'over' && i < 6; i++) {
        document.getElementById('m1').click();
        s = fish(stage);
      }
      return s;
    }, stage);
    assert.equal(status[0], stage === 4 ? 'result' : 'play', JSON.stringify(status));
    await shot(name);
  }
  if (!restored) await checkSave(page, 'dk-', before);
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
  for (const [key, value] of Object.entries(original)) assert.equal(reads[key], value, key);
  console.log('Old save read', Object.keys(values));
}
