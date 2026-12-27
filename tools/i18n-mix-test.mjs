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
const scooter=slug==='grandpa-scooter';
const home=slug==='home', path=home ? '/' : '/games/'+slug+'/', entry=path+'index.html';
mkdirSync('test-results',{recursive:true});
const out=mkdtempSync('test-results/mix-'+slug+'-'), old=out+'/old';
mkdirSync(old);
console.log('Evidence',out,'baseline',rev);
const mime={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css',
  '.svg':'image/svg+xml','.webp':'image/webp','.png':'image/png','.woff2':'font/woff2',
  '.json':'application/json','.webmanifest':'application/manifest+json','.ogg':'audio/ogg'};
let mode, fault, failures, dropPage, droppedRequests;
const main = home ? '/assets/street.js' :
  ['game.js','js/main.js'].map(f=>path+f).find(f=>existsSync('.'+f));
const english = path+'lang/en.js';
const translated = existsSync('.'+english);
const served=new Set();
// The browser, including the service worker, talks to one origin throughout.
// A broken TCP connection exercises fetch's rejection path. A 404 would not.
const server=createServer((req,res)=>{
  let file=new URL(req.url,'http://localhost').pathname.replaceAll('%20',' ');
  if(file.endsWith('/')) file+='index.html';
  if(!/^\/(?:assets\/|games\/|lang\/|[\w.-]+$)/.test(file)) return res.writeHead(404).end();
  if(mode==='fault' && dropPage && file===entry) {
    droppedRequests++;
    req.socket.destroy();
    return;
  }
  if(mode==='fault' && file===fault) {
    failures++;
    if (file===entry) req.socket.destroy(); // Only fetch rejection triggers the old navigation fallback.
    else res.writeHead(503,{'Cache-Control':'no-store'}).end();
    return;
  }
  if(file==='/favicon.ico') return res.writeHead(204).end();
  // Chrome's browser-process SW update check can bypass context.setOffline.
  // Cut the connection before serving any data. Keep the served.size assertion.
  if ((mode === 'offline' || mode === 'disconnected') && file === '/sw.js'
      && req.headers['service-worker'] === 'script') {
    console.log('Blocked offline SW update',mode);
    req.socket.destroy();
    return;
  }
  const useOld=mode==='warm' || (mode==='old-html' && file===entry)
    || (mode==='old-js' && file.endsWith('.js') && existsSync(old+file))
    || (mode==='score-only' && file.startsWith(path))
    || (fault && file==='/sw.js'); // pin the installed worker until the next navigation
  const build=useOld?'old':'current';
  try {
    // Simulate registration only on pages that do not ship English.
    let data = !translated && fault===english && file===english ? "MGI18N.add('"+slug+"','en',{})" :
      readFileSync(join(useOld?old:'.',file));
    if (!translated && !useOld && file===entry && fault===english)
      data=data.toString().replace('MGI18N.apply()', "MGI18N.load(['en']); MGI18N.apply()");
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
    case 'grandpa-scooter': case 'dragon-king-shrimp': return window.G?.api?.state==='title' && document.querySelector('#load').hidden;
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
  if(scooter) {
    const point=await page.evaluate(()=>{
      const b=G.hud.btn.find(b=>b.id==='free');
      return [b.x+b.w/2,b.y+b.h/2];
    });
    await page.mouse.click(...point);
  } else if(slug==='banquet-turf') {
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
      case 'grandpa-scooter': case 'dragon-king-shrimp': return G.api.state!=='title';
      case 'pigeon-street': case 'typhoon-delivery': return __app.scr!=='title';
      case 'dog-run': return __game.st!=='title';
      case 'garbage-truck': case 'dinosaur-judge': return __g.mode!=='title';
      default: return [...painted].some(t=>!titleWords.has(t));
    }
  },slug);
}

async function exercise(page,label,oldPage=false) {
  await page.waitForFunction(titleReady,slug,{timeout:90000});
  const title=await page.title();
  const en=translated && await page.evaluate(()=>window.MGI18N?.lang==='en');
  if(en) {
    assert.match(title,/[A-Za-z]/);
    assert.doesNotMatch(title,/\p{Script=Han}/u);
  } else assert.match(title,/\p{Script=Han}/u);
  if(home) {
    await page.evaluate(async()=>{
      for(const img of document.images) img.loading='eager';
      await Promise.all([...document.images].map(img=>img.decode()));
    });
    assert(await page.locator('.street img').evaluate(img=>img.naturalWidth>0 && img.naturalHeight>0));
    const words=await page.locator('a.game-card span').allTextContents();
    const cards=await page.locator('a.game-card').count();
    assert.equal(words.length,cards*2);
    if(en) assert(words.every(t=>t.trim() && !/\p{Script=Han}/u.test(t)));
    else assert(words.every((t,i)=>i%2 ? /\p{Script=Han}/u.test(t) : t.trim() && !t.startsWith('home.')));
    assert(words.includes(en?'Roof Wrecker':'頂樓不能加蓋'));
    if(label==='old-html') {
      // The original document uses the SVG directly. A stray new script must leave it alone.
      await page.addScriptTag({url:'/assets/street.js'});
    }
  } else {
    const visible=await page.evaluate(()=>{
      window.titleWords=new Set(painted);
      return [document.body.innerText,...painted].join(' ');
    });
    if(en) assert.match(visible,/[A-Za-z]/);
    else assert.match(visible,/\p{Script=Han}/u);
    await play(page);
  }
  await page.screenshot({path:out+'/'+label+'.png'});
  if(!home && slug!=='formosa-rush' && !(scooter && oldPage)) {
    // Fresh local profile. Exercise the real prompt but never submit a nickname.
    await page.evaluate(game=>{window.pendingScore=GameCabinet.submit(game,1)},slug);
    const form=page.locator('[data-game] form');
    await form.waitFor();
    assert.equal(await form.locator('span').textContent(),en?'Leaderboard name?':'上排行榜，取個暱稱吧！');
    assert.equal(await form.locator('input').getAttribute('placeholder'),en?'Name (1-12 chars)':'暱稱（1–12 字）');
    assert.deepEqual(await form.locator('button').allTextContents(),en?['Skip','Post score']:['不用了','送出分數']);
    await form.locator('button[type=submit]').click();
    assert.equal(await form.locator('span').textContent(),en?'Enter 1-12 characters':'請輸入 1–12 字');
    await form.locator('button').first().click();
    await page.evaluate(()=>pendingScore);
    if (label!=='old-js') assert(await page.evaluate(()=>window.MGI18N?.has('score')));
  }
  return title;
}

let browser;
async function scenario(name, target=null) {
  dropPage=name==='mixed';
  droppedRequests=0;
  fault=target;
  failures=0;
  const sw=dropPage || name==='warm' || name==='fresh';
  const context=await browser.newContext({locale:'zh-TW',viewport:{width:390,height:844},serviceWorkers:sw?'allow':'block'});
  const original=await context.newPage();
  let page=original;
  const errors=[];
  context.on('weberror',e=>errors.push(e.error().message));
  const affected = url=>fault && ['fault','disconnected'].includes(mode) && new URL(url).pathname===fault;
  context.on('console',m=>{
    if(m.type()!=='error') return;
    if(m.text().startsWith('Failed to load resource:') && affected(m.location().url)) return;
    errors.push([m.text(),m.location().url]);
  });
  const scripts=new Map();
  context.on('response',r=>{
    if(r.status()===503 && affected(r.url())) return;
    if(r.status()>=400) errors.push(r.status()+' '+r.url());
    if(r.request().resourceType()==='script') scripts.set(new URL(r.url()).pathname,r.headers()['x-mix-build']);
  });
  if(slug==='formosa-rush') await context.route('https://fonts.googleapis.com/**',r=>r.fulfill({contentType:'text/css',body:''}));
  await context.addInitScript(()=>{
    window.painted=new Set();
    const proto=CanvasRenderingContext2D.prototype, paint=proto.fillText;
    proto.fillText=function(text,...args) {
      if((this.canvas.isConnected && /\p{Script=Han}/u.test(text)) || (window.MGI18N?.lang==='en' && /[a-z]/i.test(text))) painted.add(String(text));
      return paint.call(this,text,...args);
    };
  });
  const url='http://127.0.0.1:'+server.address().port+path+(fault===english?'?lang=en':'');
  const steps=fault ? ['warm','fault','disconnected','restored','offline'] :
    name==='fresh'?['fresh','offline']:[name];
  try {
    for(const step of steps) {
      // Keep the failed tab alive. Use another tab for the offline reopen, then
      // observe the original's online listener without navigating it ourselves.
      // Scooter's previous HTML already carries working inline fallbacks, with no online reload.
      const auto=!scooter && dropPage && step==='restored';
      if(dropPage && step==='disconnected') page=await context.newPage();
      else if(auto) {
        await page.close();
        page=original;
        await page.waitForFunction(()=>!navigator.onLine);
      } else if(step!==steps[0]) await page.goto('about:blank');
      mode=step;
      const offline=step==='offline'||step==='disconnected';
      served.clear();
      scripts.clear();
      const navigation=auto && page.waitForNavigation({waitUntil:'networkidle',timeout:15000});
      await context.setOffline(offline);
      const res=await (navigation || page.goto(url,{waitUntil:'networkidle'}));
      assert.equal(page.url(),url);
      const dropped=(dropPage || fault===entry) && ['fault','disconnected'].includes(step);
      const expected=dropped||['warm','score-only','old-html'].includes(step)?'old':'current';
      assert.equal(res.headers()['x-mix-build'],expected);
      if(sw && step!==steps[0]) assert(res.fromServiceWorker());
      if(step==='fault') {
        if(dropPage) {
          assert(droppedRequests>0,'Navigation did not fail');
          assert.equal(scripts.get(main),'current','old HTML did not receive the new entry');
        }
        assert(failures>0,'No request for '+fault);
        assert([...served].some(f=>f.startsWith('current:')));
      }
      if(offline) assert(!served.size, 'offline reload reached the server');
      if(!offline && home && expected==='old' && !existsSync(old+'/assets/street.js'))
        assert(served.has((step==='warm'?'old:':'current:')+'/assets/street.svg'));
      if(step==='score-only' && !existsSync(old+'/i18n.js')) {
        for(const file of ['score-client.js','i18n.js','lang/score/zh-Hant.js'])
          assert(served.has('current:/'+file),file);
      }
      if(step==='old-js') assert([...served].some(f=>f.startsWith('old:') && f.endsWith('.js')));
      if(slug==='breakout' && !offline && !(step==='fault' && fault===main))
        assert(served.has((['old-js','warm','score-only'].includes(step)?'old':'current')+':'+path+'game.js'));
      if(step==='warm') {
        await page.waitForFunction(titleReady,slug,{timeout:90000});
        if(home) {
          // The error dialog prevents scrolling during the fault. Warm all lazy
          // covers under the old worker before checking every image offline.
          await page.waitForFunction(()=>!!navigator.serviceWorker.controller);
          await exercise(page,'warm');
        }
      }
      else {
        const label=(dropPage?'mixed-':'')+(fault?fault.slice(1).replaceAll('/','-')+'-':'')+step;
        const prompt=page.locator(dropPage?'#mgLoadError:visible':'#loadError:visible');
        if(!scooter && dropPage && step==='fault') await prompt.waitFor({timeout:5000});
        const notice=await prompt.count()>0;
        if(notice) {
          assert((dropPage || fault===main) && ['fault','disconnected'].includes(step));
          assert(await prompt.evaluate(el=>el.matches(':modal') && el.getBoundingClientRect().top<innerHeight));
          assert.equal(await prompt.innerText(),'遊戲尚未載入完成，請連上網路後重新整理。');
          await page.screenshot({path:out+'/'+label+'.png'});
        } else await exercise(page,label,expected==='old');
        if(expected==='current') {
          assert(await page.evaluate(game=>window.MGI18N?.has(game),slug),'no dictionary');
          if(slug==='formosa-rush' && step!=='old-js')
            assert(await page.evaluate(()=>MGI18N.has('score') && !!window.GameCabinet?.submit),'no score UI');
          assert.deepEqual(await page.evaluate(()=>[...document.querySelectorAll('[data-i18n]')].filter(el=>
            (el.dataset.i18nAttr?el.getAttribute(el.dataset.i18nAttr):el.textContent)===el.dataset.i18n
          ).map(el=>el.dataset.i18n)),[]);
        }
        if(fault===english) assert.equal(await page.evaluate(()=>MGI18N.lang),
          ['fault','disconnected'].includes(step)?'zh-Hant':'en');
        if(fault && ['restored','offline'].includes(step) && fault!==entry)
          assert.equal(scripts.get(fault),'current','did not recover '+fault);
        assert.deepEqual(errors,[]);
        console.log('PASS',slug,dropPage?'mixed':name,fault||'',step,notice?'提示':await page.title(),
          auto?'automatic reload':dropped?'cached HTML':'');
      }
      if(sw && !offline) await page.waitForFunction(async skip=>{
        if(!navigator.serviceWorker.controller) return false;
        const urls=[location.href,...performance.getEntriesByType('resource').map(r=>r.name)];
        for(const href of urls) {
          const url=new URL(href);
          if(url.origin===location.origin && url.pathname!==skip && !await caches.match(url.origin+url.pathname)) return false;
        }
        return true;
      },step==='fault' && fault!==entry ? fault : null);
    }
    assert.deepEqual(errors,[]);
  } catch(e) {
    console.error('FAIL',slug,name,fault,mode,errors);
    throw e;
  } finally { await context.close(); }
}
try {
  execFileSync('git',['archive',commit,'-o',out+'/base.tar']);
  execFileSync('tar',['-xf',out+'/base.tar','-C',old]);
  assert(existsSync(old+entry) && existsSync('.'+entry));
  server.listen(0,'127.0.0.1');
  await once(server,'listening');
  browser=await chromium.launch({channel:'chrome',args:['--mute-audio','--no-proxy-server',
    '--host-resolver-rules=MAP * ~NOTFOUND, EXCLUDE 127.0.0.1']});
  // Before localization, home had a static SVG. Inline games also have no new game entry.
  if(main && (!home || readFileSync(old+entry,'utf8').includes('assets/street.js'))) {
    const targets=['/i18n.js',path+'lang/zh-Hant.js'];
    if(!scooter && !home && slug!=='formosa-rush') targets.push('/lang/score/zh-Hant.js');
    for(const file of targets) await scenario('mixed',file);
  } else console.log('N/A mixed',slug,'no external localized entry in old HTML');
  for(const name of ['old-html','old-js',...(slug==='breakout'?['score-only']:[]),'fresh'])
    await scenario(name);
  for(const file of [path+'lang/zh-Hant.js','/i18n.js',main,entry,english,['breakout','formosa-rush','grandpa-scooter'].includes(slug) && '/lang/score/zh-Hant.js'].filter(Boolean))
    await scenario('warm',file);
} finally {
  await browser?.close();
  server.close();
  rmSync(old,{recursive:true,force:true});
  rmSync(out+'/base.tar',{force:true});
}
