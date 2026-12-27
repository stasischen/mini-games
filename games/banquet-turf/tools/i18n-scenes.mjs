import assert from 'node:assert/strict';

export async function setup(page) {
  await page.addInitScript(() => {
    // Start the fixed clock after asynchronous model and font loading.
    document.addEventListener('DOMContentLoaded', () => {
      const tick = window.advance;
      window.advance = n => { if (window.started) tick(n); };
    });
    window.framesTo = n => {
      window.fast = true;
      advance(n - 1);
      window.fast = false;
      advance(1);
    };
  });
}

export async function ready(page) {
  await page.waitForFunction(() => window.G?.ready >= .9, null, { polling: 50 });
  await page.evaluate(() => { window.started = true; });
  await page.waitForFunction(() => { advance(1); return G.dbg?.state === 'title'; }, null, { polling: 50 });
  await page.evaluate(() => {
    const view = G.dbg?.view || G.view;
    // Keep physics, input and camera updates. Render the actual captured frames.
    const render = view.r.render.bind(view.r);
    view.r.render = (...args) => { if (!window.fast) render(...args); };
    if (window.textIssues) {
      // Measure the actual cached text sprites drawn inside each canvas button.
      const hud=G.dbg.hud, button=hud.button, txt=hud.txt, begin=hud.begin;
      // Sheets slide in from below. Check the frame captured by shot().
      hud.begin=function(dt) {
        window.buttonIssues=new Set();
        begin.call(this,dt);
      };
      hud.button=function(id,x,y,w,h,...args) {
        this.txt=function(label,cx,cy,size,options) {
          const width=txt.call(this,label,cx,cy,size,options);
          if (cx-width/2<x || cx+width/2>x+w || cy-size/2<y || cy+size/2>y+h+3*this.u ||
              x<0 || x+w>this.w || y<0 || y+h>this.h)
            buttonIssues.add('button '+id+': '+label);
          return width;
        };
        button.call(this,id,x,y,w,h,...args);
        this.txt=txt;
      };
    }
    framesTo(42);
  });
}

export async function play(page, shot, { before }) {
  async function tap(id) {
    const [x, y] = await page.evaluate(id => {
      const b = G.dbg.hud.btn.find(q => q.id === id);
      if (!b) throw Error(id + ' in ' + G.dbg.state);
      return [b.x + b.w / 2, b.y + b.h / 2];
    }, id);
    await page.mouse.click(x, y);
    await page.evaluate(() => framesTo(24));
  }
  await tap('snd');
  await tap('v:1');
  await tap('l:easy');
  await shot('venue');
  await tap('v:0');
  await tap('go');
  await shot('tutorial');
  const {width, height} = page.viewportSize();
  await page.mouse.move(width / 2, height * .72);
  await page.mouse.down();
  await page.evaluate(() => {
    const s = G.dbg.sim, m = s.me;
    window.fast = true;
    for (let i = 0; i < 300 && s.o.free; i++) {
      const g = G.ghost, a = Math.atan2(m.z - g.z, m.x - g.x) + .5;
      const dir = Math.atan2(g.z + Math.sin(a) * g.r - m.z, g.x + Math.cos(a) * g.r - m.x);
      dispatchEvent(new PointerEvent('pointermove', { pointerId: 1, pointerType: 'mouse',
        clientX: innerWidth / 2 + Math.cos(dir) * 40, clientY: innerHeight * .72 + Math.sin(dir) * 40 }));
      advance(1);
    }
    if (s.o.free) throw Error('Tutorial still active');
    framesTo(12);
  });
  await page.mouse.up();
  await shot('play');
  await tap('pause');
  await tap('calm');
  await shot('settings');
  await tap('resume');
  await page.keyboard.down('ArrowRight');
  await page.evaluate(() => {
    window.fast = true;
    for (let i = 0; i < 5000 && G.dbg.state === 'play'; i++) advance(1);
    framesTo(55);
    if (G.dbg.state !== 'result') throw Error(G.dbg.state);
  });
  await page.keyboard.up('ArrowRight');
  await shot('result');
  await checkSave(page, before, 'bt-');
}

// Replay the original browser's stored values on the new origin, checking actual reads.
let original;
async function checkSave(page, before, prefix) {
  const values = await page.evaluate(prefix => Object.fromEntries(
    Object.entries(localStorage).filter(([key]) => key.startsWith(prefix))), prefix);
  assert(Object.keys(values).length);
  if (before) { original = values; return; }
  assert.deepEqual(values, original);
  if (new URL(page.url()).searchParams.has('lang')) return;
  const test = await page.context().browser().newPage({
    serviceWorkers: 'block', locale: 'en-US', viewport: page.viewportSize(),
    storageState: { cookies: [], origins: [{ origin: new URL(page.url()).origin,
      localStorage: Object.entries(original).map(([name, value]) => ({ name, value })) }] }
  });
  try {
    const errors = [];
    test.on('pageerror', e => errors.push(e.message));
    test.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });
    await test.addInitScript(() => {
      window.reads = {};
      const get = Storage.prototype.getItem;
      Storage.prototype.getItem = function(key) {
        const value = get.call(this, key);
        if (this === localStorage) reads[key] ??= value;
        return value;
      };
    });
    await test.goto(new URL('?lang=en', page.url()).href, { waitUntil: 'networkidle' });
    await test.waitForFunction(() => window.__game || window.G?.dbg || G.ready || G.api?.sim);
    assert.equal(await test.evaluate(() => MGI18N.lang), 'en');
    const reads = await test.evaluate(() => window.reads);
    for (const [key, value] of Object.entries(original)) assert.equal(reads[key], value, key);
    assert.deepEqual(errors, []);
    console.log('Old save read, English', Object.keys(values));
  } finally { await test.close(); }
}
