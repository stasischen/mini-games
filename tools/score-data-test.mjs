// npm install --no-save --no-package-lock playwright@1.65.2
import { chromium } from 'playwright';
import assert from 'node:assert/strict';
import { loadavg } from 'node:os';
import { setTimeout as sleep } from 'node:timers/promises';

const url = 'https://stasischen.github.io/mini-games/score-data.html';
const api = 'https://microphonetw.duckdns.org/games/api/forget';
const file = new URL('../score-data.html', import.meta.url);
const local = 'test-local-00000001', a = 'a'.repeat(16), b = 'B'.repeat(64), c = 'cabinet-000000003';
const invalid = ['s'.repeat(15), 'z'.repeat(65), 'invalid_format_0001'];
const overflow = 'overflow-00000001';
const ids = [local, a, b, c, overflow, ...invalid];
const cases = [
  ['empty', [a], [], [], '這個瀏覽器沒有送過成績'],
  ['cancel', [a], [], [], ''],
  ['success', [], [2], [local], '共刪除 2 筆成績。'],
  ['zero', [], [0], [local], '共刪除 0 筆成績。'],
  ['also', [...invalid, local, a, a, b, c, overflow], [1,2,3,4], [local,a,b,c], '共刪除 10 筆成績。'],
  ['partial', [a,b,c], [2,1,'500',3,4], [local,a,b,c,b], '共刪除 6 筆成績。\n遊戲櫃第 2 組的資料沒刪成功，可以再試。'],
  ['500', [a], ['500'], [local], '這個瀏覽器的資料沒刪成功，可以再試。\n遊戲櫃的資料還沒開始刪除。'],
  ['bad', [], ['bad'], [local], '這個瀏覽器的資料沒刪成功，可以再試。'],
  ['timeout', [], ['timeout'], [local], '這個瀏覽器的資料沒刪成功，可以再試。']
];

while (loadavg()[0] > 40) await sleep(10000);
// No fallback to the network, even if a route is missed.
const browser = await chromium.launch({ proxy: {server: 'http://127.0.0.1:1'},
  args: ['--host-resolver-rules=MAP * ~NOTFOUND'] });
let posts = 0;
try {
  for (const width of [390,1280]) for (const [name, also, replies, expected, message] of cases) {
    while (loadavg()[0] > 40) await sleep(10000);
    const context = await browser.newContext({serviceWorkers:'block', viewport:{width,height:844}});
    const calls = [], logs = [], errors = [], dialogs = [];
    let unexpected = 0, started;
    await context.route('**/*', async route => {
      const req = route.request();
      if (req.url() === url && req.method() === 'GET')
        return route.fulfill({path:file.pathname, contentType:'text/html; charset=utf-8'});
      if (req.url() !== api || req.method() !== 'POST' || req.headers()['content-type'] !== 'application/json') {
        unexpected++;
        return route.abort();
      }
      started = performance.now();
      const reply = replies[calls.length];
      calls.push(req.postDataJSON());
      posts++;
      if (reply === 'timeout') return; // Keep pending until AbortController fires.
      const json = reply === '500' ? {error:local} : {deleted:{scores:reply, hearts:2, plays:3, reports:4}};
      return route.fulfill({status:reply === '500' ? 500 : 200, json,
        headers:{'Access-Control-Allow-Origin':new URL(url).origin}});
    });
    await context.addInitScript(device => {
      if (device) localStorage.setItem('score:device', device);
      localStorage.setItem('score:name','玩家');
      localStorage.setItem('progress','42');
    }, name === 'empty' ? null : local);
    const page = await context.newPage();
    page.setDefaultTimeout(12000);
    page.on('console', msg => logs.push(msg.text()));
    page.on('pageerror', e => errors.push(e));
    page.on('dialog', async dialog => {
      dialogs.push(dialog.message());
      if (name === 'cancel') await dialog.dismiss();
      else await dialog.accept();
    });
    await page.goto(url + (also.length ? '#also=' + also.join(',') : ''));
    assert.ok(page.url() === url);
    assert.match(await page.locator('main').innerText(),/隨機代號記錄開玩次數，不含個人資料，紀錄保留 90 天，也可以在這一頁刪除/);
    const button = page.locator('button');
    async function check() {
      const visible = await page.locator('body').innerText();
      assert.ok(ids.every(id => ![visible,...logs,...dialogs].some(text => text.includes(id))));
      assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth &&
        [...document.querySelectorAll('body *')].every(el => {
          const box = el.getBoundingClientRect();
          return box.left >= 0 && box.right <= innerWidth && el.scrollWidth <= el.clientWidth + 1;
        })));
    }
    await check();
    if (name === 'empty') assert.ok(await button.isHidden());
    else {
      assert.equal(await button.innerText(),'刪除我的排行榜資料');
      await button.click();
      assert.equal(dialogs.length,1);
      assert.match(dialogs[0],/無法復原/);
    }
    async function result(text) {
      await page.waitForFunction(t => document.querySelector('#status').textContent === t, text);
      await check();
    }
    await result(message);
    if (name === 'timeout') {
      const elapsed = Math.round(performance.now() - started);
      console.log('timeout ms',elapsed);
      assert.ok(elapsed >= 7900 && elapsed < 10000);
    }
    if (name === 'partial') {
      assert.equal(calls.length,4);
      assert.ok(await page.evaluate(() => localStorage.getItem('score:name') === null));
      await button.click();
      await result('共刪除 10 筆成績。');
    }
    const storage = await page.evaluate(() => ({...localStorage}));
    assert.ok(storage['score:device'] === (name === 'empty' ? undefined : local));
    assert.equal(storage['score:name'], typeof replies[0] === 'number' ? undefined : '玩家');
    assert.equal(storage.progress,'42');
    assert.ok(JSON.stringify(calls) === JSON.stringify(expected.map(device => ({device}))));
    assert.equal(unexpected,0);
    assert.equal(errors.length,0);
    await context.close();
    console.log('PASS',width,name);
  }
  console.log('Mock POSTs',posts);
} finally {
  await browser.close();
}
