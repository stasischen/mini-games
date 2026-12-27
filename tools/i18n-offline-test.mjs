// From repo root: node tools/i18n-offline-test.mjs
import './test-lock.mjs';
import assert from 'node:assert/strict';
import {spawn} from 'node:child_process';
import {once} from 'node:events';
import {chromium} from 'playwright';
import {guard, localArgs} from './score-network.mjs';

const titles = {
  home: 'Corner Arcade', 'dog-run': 'Potty Dash', 'banquet-turf': 'Banquet Blitz',
  'formosa-rush': 'Formosa Rush', breakout: '頂樓不能加蓋｜你一邊拆，他一邊蓋'
};
const server=spawn('python3',['-u','-m','http.server','0','--bind','127.0.0.1'],{stdio:['ignore','pipe','ignore']});
let browser;
try {
  const root='http://127.0.0.1:'+String((await once(server.stdout,'data'))[0]).match(/port (\d+)/)[1]+'/';
  browser=await chromium.launch({args:[...localArgs,'--enable-unsafe-swiftshader']});
  const ctx=await browser.newContext({locale:'zh-TW',viewport:{width:390,height:844},hasTouch:true,isMobile:true});
  await guard(ctx);
  await ctx.route('https://fonts.googleapis.com/**',r=>r.fulfill({contentType:'text/css',body:''}));
  const errors=[];
  const page=await ctx.newPage();
  page.setDefaultTimeout(180000);
  page.on('pageerror',e=>errors.push(e.message));
  page.on('console',m=>{if(m.type()==='error') errors.push(m.text())});
  page.on('requestfailed',r=>errors.push(r.url()+' '+r.failure().errorText));
  page.on('response',r=>{if(r.status()>=400) errors.push(r.url()+' '+r.status())});
  await page.addInitScript(()=>{
    window.__noLoop=1;
    window.painted=new Set();
    const draw=CanvasRenderingContext2D.prototype.fillText;
    CanvasRenderingContext2D.prototype.fillText=function(text,...args){
      painted.add(text);
      return draw.call(this,text,...args);
    };
  });
  const url=g=>root+(g==='home'?'':'games/'+g+'/');
  async function ready(game,lang) {
    await page.waitForFunction(g=>{
      if(g==='dog-run') return window.__game?.st==='title';
      if(g==='banquet-turf') return window.G?.dbg?.state==='title';
      if(g==='formosa-rush') return window.__rush && document.querySelector('#title.on');
      if(g==='breakout') return painted.has('開 拆 ！');
      return document.querySelector('#language:not([hidden])');
    },game);
    assert.equal(new URL(page.url()).pathname,new URL(url(game)).pathname);
    assert.equal(await page.evaluate(()=>MGI18N.lang),lang,game+' '+errors.join(', '));
    if(lang==='en') {
      if(game==='banquet-turf') await page.waitForFunction(()=>painted.has('Banquet Blitz'));
      else {
        const [selector,text]={
          home:['[data-i18n="welcome"]','Pick a game and jump in!'],
          'dog-run':['[data-i18n="logo.dog"]','Potty'],
          'formosa-rush':['#title h1','Formosa Rush']
        }[game];
        const label=page.locator(selector);
        await label.waitFor({state:'visible'});
        assert.equal(await label.textContent(),text);
      }
    }
    assert.deepEqual(errors,[]);
  }
  // Use the real registration and wait for the loaded resources to reach CacheStorage.
  for(const game of Object.keys(titles)) {
    await page.goto(url(game),{waitUntil:'networkidle'});
    await ready(game,'zh-Hant');
    await page.evaluate(()=>navigator.serviceWorker.ready.then(()=>true));
    const listed=await ctx.serviceWorkers()[0].evaluate(g=>g==='home'?SHELL_URLS:
      PRECACHE_URLS.filter(path=>path.startsWith('/games/'+g+'/')),game);
    await page.waitForFunction(async paths=>{
      if(!navigator.serviceWorker.controller) return false;
      const files=[...paths,location.href,...performance.getEntriesByType('resource').map(r=>r.name)];
      for(const href of files){
        const u=new URL(href,location.href);
        if(u.origin===location.origin && !(await caches.match(u.origin+u.pathname))) return false;
      }
      return true;
    },listed);
    if(game==='home') assert.deepEqual(await page.evaluate(async()=>{
      const cache=await caches.open((await caches.keys())[0]);
      return (await cache.keys()).map(r=>new URL(r.url).pathname).filter(p=>/^\/games\/[^/]+\/lang\/en.js$/.test(p));
    }),[]);
    console.log('PASS online zh-Hant',game);
  }
  // Routing disables the HTTP cache. Stop the server too, including for worker fetches.
  server.kill();
  await once(server,'exit');
  await ctx.setOffline(true);
  for(const [game,title] of Object.entries(titles)) {
    if(game!=='breakout') await page.evaluate(()=>localStorage.removeItem('mg:lang'));
    const response=await page.goto(url(game));
    assert(response.fromServiceWorker());
    await ready(game,'zh-Hant');
    if(game==='breakout'){
      assert.equal(await page.evaluate(()=>localStorage.getItem('mg:lang')),'en');
      await page.keyboard.press('Enter');
      await page.waitForFunction(()=>painted.has('已拆'));
    } else {
      const button=page.locator(game==='formosa-rush'?'#titleLang':'#language');
      assert.equal(await button.innerText(),'English');
      await Promise.all([page.waitForURL(url(game)+'?lang=en'),button.tap()]);
      await ready(game,'en');
      assert.equal(await page.title(),title);
      assert((await page.reload()).fromServiceWorker());
      await ready(game,'en');
      assert.equal(await button.innerText(),'繁體中文');
      if(game!=='home') assert.equal(await page.evaluate(()=>MGI18N.t('prompt',{},'score')),'Leaderboard name?');
    }
    assert.equal(await page.title(),title);
    assert.deepEqual(errors,[]);
    console.log('PASS offline',game,title);
  }
} finally {
  server.kill();
  await browser?.close();
}
