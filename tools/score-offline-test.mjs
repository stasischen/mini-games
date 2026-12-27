import { guard, localArgs } from './score-network.mjs';
// Visit each game directly in a fresh profile. Reload its real page without network.
import { chromium } from 'playwright';
import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { spawn, execFileSync } from 'node:child_process';
import { once } from 'node:events';
import assert from 'node:assert/strict';
import { all, single, batchB } from './score-config.mjs';

const tmp=mkdtempSync(join(tmpdir(),'score-offline-'));
console.log('Evidence',tmp);
const selected=process.argv.length>2 ? process.argv.slice(2) : Object.keys(all);
const server=spawn('python3',['-u','-m','http.server','0','--bind','127.0.0.1'],{stdio:['ignore','pipe','ignore']});
let browser;
try {
  const [line]=await Promise.race([once(server.stdout,'data'),once(server,'exit')]);
  const origin='http://127.0.0.1:'+String(line).match(/port (\d+)/)[1];
  const args=process.platform==='darwin' ? ['--enable-gpu','--use-angle=metal'] : ['--enable-unsafe-swiftshader'];
  browser=await chromium.launch({args:[...localArgs,...args]});
  for (const slug of selected) {
    assert.ok(Object.hasOwn(all,slug));
    const url=origin+'/games/'+slug+'/';
    const page=await browser.newPage({locale:'zh-TW',viewport:{width:390,height:844},isMobile:true,hasTouch:true});
    await guard(page.context());
    if(slug==='grandpa-scooter') await page.addInitScript(()=>{
      window.__CABINET_TEST_API__=location.origin+'/games/api/';
      localStorage.setItem('gs-q','2');
    });
    const rushFont = url => slug==='formosa-rush' && url.hostname==='fonts.googleapis.com';
    await page.route(rushFont,r=>r.fulfill({contentType:'text/css',body:''}));
    const errors=[];
    page.on('console',m=>{if(m.type()==='error') errors.push(m.location().url+' '+m.text())});
    page.on('requestfailed',r=>errors.push(r.url()+' '+r.failure().errorText));
    page.on('pageerror',e=>errors.push(e.message));
    page.on('request',r=>{
      if(/^https?:/.test(r.url()) && new URL(r.url()).origin!==origin && !rushFont(new URL(r.url()))) errors.push(r.url());
    });
    try {
      await page.goto(url,{waitUntil:'networkidle'});
      await page.waitForFunction(async()=>{
        if(!navigator.serviceWorker.controller) return false;
        const files=[location.href,...performance.getEntriesByType('resource').map(r=>r.name)];
        for(const file of files) {
          const u=new URL(file);
          if(u.origin===location.origin && !(await caches.match(u.origin+u.pathname))) return false;
        }
        return !!await caches.match('/score-client.js');
      });
      // Simulate an old dictionary without the new result text.
      const note=batchB[slug]?.hidden.length && slug!=='xiaxia-live';
      if(slug==='grandpa-scooter' || note || single[slug]?.public==='best'){
        const file='games/'+slug+'/lang/zh-Hant.js';
        const old=execFileSync('git',['show','origin/main:'+file],{encoding:'utf8'});
        await page.evaluate(async ({file,old})=>{
          const key=location.origin+'/'+file;
          const cache=await caches.open((await caches.keys())[0]);
          if(!await cache.match(key)) throw Error('Uncached '+file);
          await cache.put(key,new Response(old,{headers:{'Content-Type':'text/javascript; charset=utf-8'}}));
        },{file,old});
      }
      await page.context().setOffline(true);
      const cached=[];
      page.on('response',r=>{if(r.fromServiceWorker() && r.ok()) cached.push(new URL(r.url()).pathname)});
      await page.reload({waitUntil:'networkidle'});
      assert.equal(page.url(),url);
      assert.ok(cached.includes(new URL(url).pathname) && cached.includes('/score-client.js'),cached.join(','));
      await page.waitForFunction(()=>window.GameCabinet?.submit && [...document.querySelectorAll('canvas')]
        .some(c=>c.clientWidth>0 && c.clientHeight>0 && c.width && c.height));
      // The canvas can already exist while the 3D loading screen is still up.
      await page.waitForFunction(game=>{
        if(game==='grandpa-scooter'||game==='dragon-king-shrimp') return window.G?.api?.state==='title' && document.querySelector('#load').hidden;
        if(game==='banquet-turf') return window.G?.dbg?.state==='title';
        if(game==='xiaxia-live') return window.G?.ready && G.api.on()==='title';
        if(game==='giant-cat') return window.G?.api?.on()==='title' && document.querySelector('#load').hidden;
        if(game==='pigeon-street' || game==='typhoon-delivery') return window.__app?.scr==='title' && document.querySelector('#l').style.display==='none';
        if(game==='formosa-rush') return !!window.__rush && !!document.querySelector('#title.on');
        if(game==='dog-run') return window.__game?.st==='title';
        if(game==='garbage-truck' || game==='dinosaur-judge') return window.__g?.mode==='title';
        return true;
      },slug);
      if(slug==='grandpa-scooter' || note || single[slug]?.public==='best'){
        assert.equal(await page.evaluate(()=>MGI18N.boardLabels),slug);
        assert.ok(await page.evaluate(key=>MGI18N.t(key)!==key && !window.mgLoadBlocked,slug==='grandpa-scooter'?'board.distance':note?'board.note':'board.value'));
      }
      if(slug==='grandpa-scooter'){
        await page.evaluate(()=>{
          G.FREE.seed=66;
          G.api.enter(G.FREE);
          G.api.ride();
        });
        await page.waitForFunction(()=>G.api.sh?.t>0.5,null,{timeout:90000});
        assert.equal(await page.evaluate(()=>G.api.sh.board),'這趟最遠 90.48 公尺');
        await page.locator('[data-game] form').waitFor();
        const point=await page.evaluate(()=>{
          const b=G.hud.btn.find(b=>b.id==='again');
          return [b.x+b.w/2,b.y+b.h/2];
        });
        await page.touchscreen.tap(...point);
        await page.waitForFunction(()=>G.api.state==='ride' && !G.api.R.over && !document.querySelector('[data-game]'));
      }
      if(slug==='survivor'){
        const text=await page.evaluate(()=>{
          startGame();tick(.025);finishRun(false);
          return textEl.innerText;
        });
        assert.match(text,/本局 0.03 秒.*完整通關教室路線/);
        assert.equal(await page.locator('[data-game="survivor"]').count(),0);
      }
      await page.evaluate(()=>document.fonts.ready.then(()=>true));
      await page.screenshot({path:join(tmp,slug+'.png')});
      assert.deepEqual(errors,[]);
      console.log('PASS',slug,'offline page + cached client',await page.title());
    } catch(e) {
      console.error('FAIL',slug,e,errors);
      process.exitCode=1;
    } finally { await page.context().close(); }
  }
} finally { server.kill(); await browser?.close(); }
