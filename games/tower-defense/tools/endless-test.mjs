import '../../../tools/test-lock.mjs';
// --en: real Chrome, start in Chinese, switch with the title button, then play in English.
import { watchEnglish } from '../../../tools/i18n-english.mjs';
import assert from 'node:assert/strict';
import { chromium } from 'playwright';
import { spawn } from 'node:child_process';
import { mkdir } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';

const EN = process.argv.includes('--en');
const root = fileURLToPath(new URL('../../../', import.meta.url));
const port = 18731;
const server = spawn('python3', ['-m', 'http.server', String(port), '--bind', '127.0.0.1'], { cwd: root, stdio: 'ignore' });
const url = 'http://127.0.0.1:' + port + '/games/tower-defense/';
const browser = await chromium.launch(EN ? { channel: 'chrome' } : {});
try {
  for (let i = 0; i < 60; i++) {
    if (await fetch(url).then(r => r.ok).catch(() => false)) break;
    await new Promise(r => setTimeout(r, 100));
  }
  const shots = root + 'test-results/endless' + (EN ? '-en' : '') + '/';
  await mkdir(shots, { recursive: true });
  for (const [width, height] of [[390,844], [1280,800]]) {
    const page = await browser.newPage({ viewport: { width, height }, serviceWorkers: 'block', hasTouch: width === 390, locale: 'zh-TW' });
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    await page.addInitScript(() => {
      let seed = 182, id = 0, time = 0;
      Math.random = () => ((seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296);
      const queue = new Map();
      window.requestAnimationFrame = fn => { queue.set(++id, fn); return id; };
      window.cancelAnimationFrame = id => queue.delete(id);
      window.advance = n => {
        for (let i = 0; i < n; i++) {
          time += 50;
          const batch = [...queue.values()]; queue.clear();
          batch.forEach(fn => fn(time));
        }
      };
    });
    if (EN) await page.addInitScript(() => {
      // Record visible text that is squeezed below 9 px or runs off the screen.
      window.tight = new Set();
      const proto = CanvasRenderingContext2D.prototype, draw = proto.fillText;
      proto.fillText = function (text, x, y, ...rest) {
        const s = String(text);
        if (this.canvas.isConnected && /[A-Za-z]{3}/.test(s)) {
          const m = this.getTransform(), px = parseFloat(this.font.match(/([\d.]+)px/)[1]) * Math.hypot(m.a, m.b) / devicePixelRatio;
          if (px > 4 && px < 9) tight.add('small ' + px.toFixed(1) + ' ' + s);
          const w = this.measureText(s).width, from = this.textAlign === 'center' ? x - w / 2 : this.textAlign === 'right' ? x - w : x;
          const ends = [from, from + w].map(v => (m.a * v + m.c * y + m.e) / devicePixelRatio);
          // Effects and the title letters animate in from outside; only flag settled rows.
          if (Math.abs(m.b) < .001 && s.length > 3 && (ends[0] < -2 || ends[1] > innerWidth + 2)) tight.add('off ' + s);
        }
        return draw.call(this, text, x, y, ...rest);
      };
    });
    if (EN) await page.addInitScript(watchEnglish);
    await page.route('**/game.js*', async route => {
      const response = await route.fetch({ maxRetries: 3 });
      const hook = `window.inspectGame = () => ({
        mode, paused, selL, save: SV, completed: G?.completed, wave: G?.wave, face: G?.face,
        cash: G?.cash, choices: G?.perkChoices, buffs: G?.buffs, result: R?.wave,
        customers: G?.cust.filter(c=>c.st==='walk').map(c=>c.k), preview: G?.hw?.[G.wave+1],
        buttons: Object.fromEntries(UI.map(b => [b.id, { point: [(b.x+b.w/2)*SC+insetLeft, (b.y+b.h/2)*SC+insetTop], off: b.off }])),
        spots: G?.sp.map(s=>({point:PX(s.x,s.y).map((v,i)=>v*SC+(i?insetTop:insetLeft)),level:s.lv,key:s.k})),
        selected: G?.sel,
      });`;
      await route.fulfill({ response, body: (await response.text()).replace(/\}\)\(\);\s*$/, () => hook + '})();') });
    });
    const tick = n => page.evaluate(n => advance(n), n);
    const state = () => page.evaluate(() => inspectGame());
    const key = async k => { await page.keyboard.press(k); await tick(3); };
    async function pointer(point) {
      if (width === 390) await page.touchscreen.tap(...point);
      else await page.mouse.click(...point);
      await tick(3);
    }
    async function click(id) {
      const b = (await state()).buttons[id];
      assert(b && !b.off, id);
      await pointer(b.point);
    }
    const shot = name => page.screenshot({ path: shots + width + '-' + name + '.png' });
    await page.goto(url);
    await tick(15);
    if (EN) {
      await page.evaluate(() => localStorage.setItem('night-stall-v1', JSON.stringify({ open: 0, rk: { '收攤王': 1 }, best: { alley: 1234 }, tut: 1, sound: 1, seen: {} })));
      await page.reload(); await tick(15);
      await shot('home-zh');
      assert.equal(await page.locator('#language').textContent(), 'English');
      await Promise.all([page.waitForEvent('load'), width === 390 ? page.tap('#language') : page.click('#language')]);
      await tick(70);
      assert.equal(await page.evaluate(() => MGI18N.lang), 'en');
      assert.equal(await page.locator('#language').textContent(), '繁體中文');
      assert.equal((await state()).save.best.alley, 1234);
      await shot('home-en');
      await click('wall'); await shot('wall');
      assert(await page.locator('#language').isHidden());
      await click('back');
    }
    await click('sound');
    await shot('home');
    await click('endless');
    assert.equal((await state()).selL, 4);
    assert.equal((await state()).save.open, 0);
    await shot('selection');
    await click('go');
    const layout = ['1','2','5','4','3','1','5','2','4','3','5','2','5','4','2','5','4'];
    async function build(i, spot) {
      await pointer(spot.point);
      if ((await state()).selected !== i) { if ((await state()).selected >= 0) await key('Escape'); return; }
      if (!spot.level) { await key(layout[i]); await key(layout[i]); }
      else await key('Enter');
      if ((await state()).selected >= 0) await key('Escape');
    }
    for (const i of [0,1,4,5,6,7]) {
      const s = await state(); await build(i, s.spots[i]);
    }
    if (EN) {
      let s = await state();
      assert(await page.locator('#language').isHidden());
      await pointer(s.spots[2].point); await shot('build-panel');
      for (const k of ['1','2','3','4','5','6','7','8','9']) {
        await key(k); if (k !== '3') await shot('pick-' + k);
        if ((await state()).selected !== 2) break;
        await key('Escape'); await pointer(s.spots[2].point);
      }
      await key('Escape');
      await pointer((await state()).spots[0].point); await shot('stall-panel'); await key('Enter'); await key('Enter'); await shot('stall-max'); await key('Escape');
    }
    await click('next');
    await tick(20);
    if (EN) await shot('wave-start');
    assert.equal((await state()).wave, 0);
    assert((await state()).buttons.next.off);
    await shot('play');
    let choices = 0, max = 0, sawBoss = false;
    for (let i = 0; i < 550; i++) {
      const s = await state();
      max = Math.max(max, s.completed);
      if (s.customers?.some(k => ['haggle','guide','dad'].includes(k))) sawBoss = true;
      if (s.mode === 'result' || max >= 10) break;
      if (s.choices) {
        choices++;
        assert.equal(new Set(s.choices).size, 3);
        assert.equal(s.save.best.endless, s.completed);
        if (choices === 1) {
          await shot('upgrade');
          await tick(100);
          assert.deepEqual((await state()).choices, s.choices);
          await click('pause');
          assert((await state()).paused);
          await key('Escape');
          assert(!(await state()).paused);
        }
        if (width === 390) await click('perk_' + s.choices[0]);
        else await key('1');
        assert.equal((await state()).choices, null);
        continue;
      }
      if (EN && i % 6 === 0) await shot('live-' + String(i).padStart(3, '0'));
      const index = s.spots.findIndex(t => !t.level);
      if (s.cash >= 500 && index !== -1) await build(index, s.spots[index]);
      else if (s.cash >= 800) {
        const i = s.spots.findIndex(t => t.level > 0 && t.level < 3);
        if (i >= 0) await build(i, s.spots[i]);
      }
      await page.evaluate(() => {
        for (let i = 0; i < 4; i++) {
          for (const key of ['z','x','c','g']) {
            dispatchEvent(new KeyboardEvent('keydown',{key}));
            dispatchEvent(new KeyboardEvent('keyup',{key}));
          }
          advance(10);
        }
      });
    }
    const s = await state();
    console.log(width, 'completed', max, 'choices', choices, 'boss', sawBoss, 'face', s.face, 'cash', s.cash, 'errors', errors);
    assert(max >= 10, JSON.stringify(s));
    assert(choices >= 3);
    assert(sawBoss);
    assert.equal(s.save.open, 0);
    assert.deepEqual(errors, []);
    if (s.mode === 'play') {
      await key('p'); await click('quit');
    } else await key('Escape');
    assert.equal((await state()).selL, 4);
    await click('go');
    assert.deepEqual((await state()).buffs, { food: 0, games: 0, speed: 0, skills: 0 });
    assert.equal((await state()).save.best.endless, max);
    await click('next');
    for (let i = 0; i < 40 && (await state()).mode !== 'result'; i++) await tick(200);
    assert.equal((await state()).mode, 'result');
    assert.equal((await state()).result, 0);
    assert.equal((await state()).save.best.endless, max);
    await tick(30);
    await shot('result');
    if (EN) {
      await page.evaluate(() => 0);
      assert.deepEqual(await page.evaluate(() => [...textIssues]), []);
      console.log(width, 'tight text', await page.evaluate(() => [...tight]));
      await click('title'); await tick(40);
      const before = (await state()).save;
      await Promise.all([page.waitForEvent('load'), width === 390 ? page.tap('#language') : page.click('#language')]);
      await tick(15);
      assert.equal(await page.evaluate(() => MGI18N.lang), 'zh-Hant');
      assert.deepEqual((await state()).save, before);
      const han = await page.evaluate(() => [...textIssues]);
      console.log(width, 'switch back kept save; canvas/Chinese after return ignored', han.length, 'tight', await page.evaluate(() => [...tight]));
    }
    await page.close();
  }
} finally {
  await browser.close();
  server.kill();
}
