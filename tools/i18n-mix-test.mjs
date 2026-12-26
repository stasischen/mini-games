// node tools/i18n-mix-test.mjs home|breakout|<game> [old commit]
import './test-lock.mjs';
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {once} from 'node:events';
import {existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync} from 'node:fs';
import {createServer} from 'node:http';
import {extname, join} from 'node:path';
import {chromium} from 'playwright';

const [, , slug, rev='a451367'] = process.argv;
assert(slug && /^[a-z0-9-]+$/.test(slug) && /^[\w./-]+$/.test(rev), 'Expected slug [old commit]');
const commit=execFileSync('git',['rev-parse','--verify','--end-of-options',rev+'^{commit}'],{encoding:'utf8'}).trim();
const home=slug==='home', path=home ? '/' : '/games/'+slug+'/', entry=path+'index.html';
mkdirSync('test-results',{recursive:true});
const out=mkdtempSync('test-results/mix-'+slug+'-'), old=out+'/old';
mkdirSync(old);
console.log('Evidence',out,'baseline',rev);
const mime={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css',
  '.svg':'image/svg+xml','.webp':'image/webp','.png':'image/png','.woff2':'font/woff2',
  '.json':'application/json','.webmanifest':'application/manifest+json','.ogg':'audio/ogg'};
let mode, drops=0;
const served=new Set();
// The browser, including the service worker, talks to one origin throughout.
// A broken TCP connection exercises fetch's rejection path. A 404 would not.
const server=createServer((req,res)=>{
  let file=new URL(req.url,'http://localhost').pathname;
  if(file.endsWith('/')) file+='index.html';
  if(!/^\/(?:assets\/|games\/|lang\/|[\w.-]+$)/.test(file)) return res.writeHead(404).end();
  if(mode==='drop' && file===entry) {
    drops++;
    req.socket.destroy();
    return;
  }
  if(file==='/favicon.ico') return res.writeHead(204).end();
  const useOld=mode==='warm' || (mode==='old-html' && file===entry)
    || (mode==='old-js' && file.endsWith('.js') && existsSync(old+file))
    || (mode==='score-only' && file.startsWith(path))
    || (mode==='drop' && file==='/sw.js'); // pin the installed worker until the next navigation
  const build=useOld?'old':'current';
  try {
    const data=readFileSync(join(useOld?old:'.',file));
    served.add(build+':'+file);
    res.writeHead(200,{'Content-Type':mime[extname(file)]||'application/octet-stream',
      'Cache-Control':'no-store','X-Mix-Build':build}).end(data);
  } catch { res.writeHead(404).end(); }
});

function titleReady(game) {
  if(game==='home') return document.querySelector('a.game-card')?.innerText.trim().length>0;
  if(![...document.querySelectorAll('canvas')].some(c=>c.clientWidth && c.clientHeight && c.width && c.height)) return false;
  switch(game) {
    case 'breakout': return window.painted.has('開 拆 ！');
    case 'dragon-king-shrimp': return window.G?.api?.state==='title' && document.querySelector('#load').hidden;
    case 'giant-cat': return window.G?.api?.on()==='title' && document.querySelector('#load').hidden;
    case 'xiaxia-live': return window.G?.ready && G.api.on()==='title';
    case 'banquet-turf': return window.G?.dbg?.state==='title';
    case 'pigeon-street': case 'typhoon-delivery': return window.__app?.scr==='title' && document.querySelector('#l').style.display==='none';
    case 'dog-run': return window.__game?.st==='title';
    case 'garbage-truck': case 'dinosaur-judge': return window.__g?.mode==='title';
    case 'survivor': return document.querySelector('#startButton')?.getClientRects().length;
    case 'formosa-rush': return document.querySelector('#title.on') && !!window.__rush;
    default: return window.painted.size>=3;
  }
}

async function play(page) {
  if(slug==='survivor') {
    await page.click('#startButton');
    return page.waitForSelector('#overlay',{state:'hidden'});
  }
  if(slug==='formosa-rush') {
    await page.keyboard.press('Enter');
    return page.waitForSelector('#menu.on');
  }
  if(slug==='banquet-turf') {
    const [x,y]=await page.evaluate(()=>{
      const go=G.dbg.hud.btn.find(b=>b.id==='go');
      return [go.x+go.w/2,go.y+go.h/2];
    });
    await page.mouse.click(x,y);
  } else if(slug==='xiaxia-live') await page.locator('#scr button').first().click();
  else if(['giant-cat','dragon-king-shrimp'].includes(slug)) await page.click('#start');
  else await page.keyboard.press('Enter');
  if(slug==='breakout') {
    await page.waitForFunction(()=>painted.has('限高到此') && painted.has('已拆'));
    await page.keyboard.press('Enter');
    await page.mouse.move(155,520);
    await page.keyboard.press('Escape');
    await page.waitForFunction(()=>painted.has('繼續拆'));
    await page.keyboard.press('Escape');
    await page.evaluate(()=>painted.clear());
    await page.waitForFunction(()=>painted.has('已拆') && !painted.has('繼續拆'));
    return;
  }
  await page.waitForFunction(game=>{
    switch(game) {
      case 'banquet-turf': return G.dbg.state!=='title';
      case 'xiaxia-live': case 'giant-cat': return G.api.on()!=='title';
      case 'dragon-king-shrimp': return G.api.state!=='title';
      case 'pigeon-street': case 'typhoon-delivery': return __app.scr!=='title';
      case 'dog-run': return __game.st!=='title';
      case 'garbage-truck': case 'dinosaur-judge': return __g.mode!=='title';
      default: return [...painted].some(t=>!titleWords.has(t));
    }
  },slug);
}

async function exercise(page,label) {
  await page.waitForFunction(titleReady,slug,{timeout:90000});
  const title=await page.title();
  assert.match(title,/\p{Script=Han}/u);
  if(home) {
    await page.evaluate(async()=>{
      for(const img of document.images) img.loading='eager';
      await Promise.all([...document.images].map(img=>img.decode()));
    });
    assert(await page.locator('.street img').evaluate(img=>img.naturalWidth>0 && img.naturalHeight>0));
    const words=await page.locator('a.game-card span').allTextContents();
    const cards=await page.locator('a.game-card').count();
    assert.equal(words.length,cards*2);
    assert(words.every((t,i)=>i%2 ? /\p{Script=Han}/u.test(t) : t.trim() && !t.startsWith('home.')));
    assert(words.includes('頂樓不能加蓋'));
    if(label==='old-html') {
      // The original document uses the SVG directly. A stray new script must leave it alone.
      await page.addScriptTag({url:'/assets/street.js'});
    }
  } else {
    const visible=await page.evaluate(()=>{
      window.titleWords=new Set(painted);
      return [document.body.innerText,...painted].join(' ');
    });
    assert.match(visible,/\p{Script=Han}/u);
    await play(page);
  }
  await page.screenshot({path:out+'/'+label+'.png'});
  if(!home && slug!=='formosa-rush') {
    // Fresh local profile. Exercise the real prompt but never submit a nickname.
    await page.evaluate(game=>{window.pendingScore=GameCabinet.submit(game,1)},slug);
    const form=page.locator('[data-game] form');
    await form.waitFor();
    assert.equal(await form.locator('span').textContent(),'上排行榜，取個暱稱吧！');
    assert.equal(await form.locator('input').getAttribute('placeholder'),'暱稱（1–12 字）');
    assert.deepEqual(await form.locator('button').allTextContents(),['不用了','送出分數']);
    await form.locator('button[type=submit]').click();
    assert.equal(await form.locator('span').textContent(),'請輸入 1–12 字');
    await form.locator('button').first().click();
    await page.evaluate(()=>pendingScore);
    if (label!=='old-js') assert(await page.evaluate(()=>window.MGI18N?.has('score')));
  }
  return title;
}

let browser;
async function scenario(name) {
  const sw=name==='warm' || name==='fresh';
  const page=await browser.newPage({viewport:{width:390,height:844},serviceWorkers:sw?'allow':'block'});
  const errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  page.on('console',m=>{if(m.type()==='error')errors.push(m.text())});
  page.on('response',r=>{if(r.status()>=400)errors.push(r.status()+' '+r.url())});
  if(slug==='formosa-rush') await page.route('https://fonts.googleapis.com/**',r=>r.fulfill({contentType:'text/css',body:''}));
  await page.addInitScript(()=>{
    window.painted=new Set();
    const proto=CanvasRenderingContext2D.prototype, paint=proto.fillText;
    proto.fillText=function(text,...args) {
      if(this.canvas.isConnected && /\p{Script=Han}/u.test(text)) painted.add(String(text));
      return paint.call(this,text,...args);
    };
  });
  const url='http://127.0.0.1:'+server.address().port+path;
  try {
    for(const step of name==='warm'?['warm','drop']:name==='fresh'?['fresh','offline']:[name]) {
      mode=step;
      served.clear();
      if(step==='offline') await page.context().setOffline(true);
      const res=step==='offline'||step==='drop'?await page.reload({waitUntil:'networkidle'}):await page.goto(url,{waitUntil:'networkidle'});
      assert.equal(page.url(),url);
      const expected=['warm','drop','score-only','old-html'].includes(step)?'old':'current';
      assert.equal(res.headers()['x-mix-build'],expected);
      if(step==='drop'||step==='offline') assert(res.fromServiceWorker());
      if(step==='drop') {
        assert(drops>0);
        assert([...served].some(f=>f.startsWith('current:')));
      }
      if(step==='offline') assert(!served.size, 'offline reload reached the server');
      if(home && expected==='old' && !existsSync(old+'/assets/street.js')) assert(served.has((step==='warm'?'old:':'current:')+'/assets/street.svg'));
      if(step==='score-only' && !existsSync(old+'/i18n.js')) {
        for(const file of ['score-client.js','i18n.js','lang/score/zh-Hant.js'])
          assert(served.has('current:/'+file),file);
      }
      if(step==='old-js') assert([...served].some(f=>f.startsWith('old:') && f.endsWith('.js')));
      if(slug==='breakout' && step!=='offline')
        assert(served.has((['old-js','warm','score-only'].includes(step)?'old':'current')+':'+path+'game.js'));
      if(step==='warm') await page.waitForFunction(titleReady,slug,{timeout:90000});
      else {
        const title=await exercise(page,step);
        assert.deepEqual(errors,[]);
        console.log('PASS',slug,step,title,step==='drop'?'cached HTML + live resources':'');
      }
      if(step==='warm'||step==='fresh') await page.waitForFunction(async()=>{
        if(!navigator.serviceWorker.controller) return false;
        const urls=[location.href,...performance.getEntriesByType('resource').map(r=>r.name)];
        for(const href of urls) {
          const url=new URL(href);
          if(url.origin===location.origin && !await caches.match(url.origin+url.pathname)) return false;
        }
        return true;
      });
    }
    assert.deepEqual(errors,[]);
  } catch(e) {
    console.error('FAIL',slug,mode,errors);
    throw e;
  } finally { await page.close(); }
}
try {
  execFileSync('git',['archive',commit,'-o',out+'/base.tar']);
  execFileSync('tar',['-xf',out+'/base.tar','-C',old]);
  assert(existsSync(old+entry) && existsSync('.'+entry));
  server.listen(0,'127.0.0.1');
  await once(server,'listening');
  browser=await chromium.launch({channel:'chrome',args:['--mute-audio','--no-proxy-server',
    '--host-resolver-rules=MAP * ~NOTFOUND, EXCLUDE 127.0.0.1']});
  for(const name of ['old-html','old-js',...(slug==='breakout'?['score-only']:[]),'warm','fresh'])
    await scenario(name);
} finally {
  await browser?.close();
  server.close();
  rmSync(old,{recursive:true,force:true});
  rmSync(out+'/base.tar',{force:true});
}
