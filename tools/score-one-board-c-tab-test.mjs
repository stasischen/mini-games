// Use two tabs of one Chrome window so the browser generates visibilitychange.
import './test-lock.mjs';
import { chromium } from 'playwright';
import { once } from 'node:events';
import { spawn } from 'node:child_process';
import assert from 'node:assert/strict';
import { guard, localArgs } from './score-network.mjs';
import { loadavg, tmpdir } from 'node:os';
import { mkdtempSync, rmSync } from 'node:fs';
import { join } from 'node:path';
import { createInterface } from 'node:readline';
import { setTimeout as sleep } from 'node:timers/promises';

while(loadavg()[0]>40) await sleep(30000);
const server=spawn('python3',['-u','-m','http.server','0','--bind','127.0.0.1'],{stdio:['ignore','pipe','ignore']});
const profile=mkdtempSync(join(tmpdir(),'night-tab-'));
let browser, chrome;
try {
  const [line]=await once(server.stdout,'data');
  const url='http://127.0.0.1:'+String(line).match(/port (\d+)/)[1]+'/games/night-shift/';
  // Playwright normally forces every tab to remain focused. Connect to a
  // disposable Chrome profile without that override to exercise real tab hiding.
  chrome=spawn(chromium.executablePath(),[...localArgs,'--no-first-run','--no-default-browser-check',
    '--disable-background-networking','--user-data-dir='+profile,'--remote-debugging-port=0','about:blank'],
    {stdio:['ignore','ignore','pipe']});
  for await(const line of createInterface({input:chrome.stderr})){
    const endpoint=line.match(/DevTools listening on (ws:\/\/127\.0\.0\.1:\d+\/.*)/);
    if(endpoint){
      browser=await chromium.connectOverCDP(endpoint[1],{noDefaults:true});
      break;
    }
  }
  const ctx=browser.contexts()[0];
  await guard(ctx,true);
  const page=ctx.pages()[0] || await ctx.newPage();
  await page.route(url,async route=>{
    const response=await route.fetch();
    const body=(await response.text()).replace('resize(); bake(); reset();',`
      window.shift={
        start,whack,
        get time(){return S.night.combat},
        get talking(){return S.talk?.ph==='say'},
        get paused(){return paused}
      };
      resize(); bake(); reset();`);
    await route.fulfill({response,body});
  });
  await page.goto(url);
  await page.evaluate(()=>shift.start());
  await page.waitForFunction(()=>shift.talking);
  assert.equal(await page.evaluate(()=>shift.time),0);
  await page.evaluate(()=>shift.whack());
  await page.waitForFunction(()=>shift.time>0);
  const second=await ctx.newPage();
  await second.bringToFront();
  await page.waitForFunction(()=>document.hidden && shift.paused,null,{polling:100,timeout:5000});
  const time=await page.evaluate(()=>shift.time);
  await second.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>resolve()))));
  await page.bringToFront();
  await page.waitForFunction(()=>!document.hidden);
  assert.deepEqual(await page.evaluate(()=>[shift.time,shift.paused]),[time,true]);
  await page.keyboard.press('Escape');
  await page.waitForFunction(t=>shift.time>t,time);
  console.log('PASS talk, counterattack, background tab, return paused, resume',time,await page.evaluate(()=>shift.time));
}finally{
  await browser?.close();
  if(chrome && chrome.exitCode===null){
    const stopped=once(chrome,'exit');
    chrome.kill();
    await stopped;
  }
  server.kill();
  rmSync(profile,{recursive:true,force:true});
}
