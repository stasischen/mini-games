// Run with a local server at the repo root. Use the real controls and page clock.
import { chromium } from 'playwright';
import assert from 'node:assert/strict';
const url = new URL('games/mazu/', process.argv[2] || 'http://127.0.0.1:8746/');
const browser = await chromium.launch({channel:'chrome'});
try {
  for (const touch of [true,false]) {
    const page = await browser.newPage({hasTouch:touch, viewport:touch?
      {width:390,height:844}:{width:1280,height:800}});
    const errors = [];
    page.on('pageerror', e=>errors.push(e.message));
    page.on('console', e=>{if(e.type()==='error')errors.push(e.text())});
    const hit = id => page.locator('#'+id)[touch?'tap':'click']();
    await page.goto(url+'?lang='+(touch?'zh-Hant':'en'));
    await hit('go');
    await hit('pause');
    const paused = await page.evaluate(()=>time);
    await page.waitForTimeout(150);
    assert.equal(await page.evaluate(()=>time),paused);
    await hit('go');
    const box = await page.locator('canvas').boundingBox();
    const side = await page.evaluate(()=>rows[0].gates[0].kind==='gift'?-1:1);
    if(touch)await page.touchscreen.tap(box.x+box.width*(.5+.29*side),box.y+box.height*.6);
    else await page.keyboard.down(side>0?'ArrowRight':'ArrowLeft');
    await page.waitForFunction(()=>n>25);
    await hit('pause');
    await hit('quit');
    await hit('language');
    await page.waitForURL(url+'?lang='+(touch?'en':'zh-Hant'));
    assert.equal(await page.evaluate(()=>document.documentElement.lang),touch?'en':'zh-Hant');
    assert.deepEqual(errors,[]);
    await page.close();
  }
  const context=await browser.newContext();
  const high=await context.newPage(), low=await context.newPage();
  await Promise.all([high.goto(url.href),low.goto(url.href)]);
  await high.evaluate(()=>{start(1);points=1000;finish(false)});
  await low.waitForFunction(()=>best===1000);
  await low.evaluate(()=>{start(1);points=100;finish(false)});
  await low.reload();
  assert.equal(await low.evaluate(()=>best),1000);
  await context.close();
  console.log('PASS: two tabs preserve the higher record');
  console.log('PASS: Mazu pause, red gate, touch, arrows, language switch');
} finally { await browser.close() }
