import './test-lock.mjs';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {loadavg} from 'node:os';
import {setTimeout as sleep} from 'node:timers/promises';
import {chromium} from 'playwright';
import {all} from './score-config.mjs';
import {localArgs,guard,markMock} from './score-network.mjs';

const site='https://stasischen.github.io', root=site+'/mini-games/';
const api='https://microphonetw.duckdns.org/games/api/';
const game=root+'games/breakout/';
const source=readFileSync('score-client.js','utf8');
assert.deepEqual([...source.match(/const games = new Set\(\[([^\]]+)/)[1].matchAll(/'([^']+)'/g)]
  .map(m=>m[1]),Object.keys(all).sort());
while(loadavg()[0]>40) await sleep(30000);
const browser=await chromium.launch({args:localArgs});
try {
  const context=await browser.newContext({serviceWorkers:'block'});
  const page=await context.newPage();
  await guard(context);
  const calls=[],errors=[];
  let fail=false;
  page.on('pageerror',e=>errors.push(e.message));
  await context.addInitScript(()=>{
    window.pings=[];
    const request=window.fetch;
    window.fetch=(url,init)=>{
      const pending=request(url,init);
      if(String(url).endsWith('/play')) pings.push(pending);
      return pending;
    };
  });
  await context.route('**/*',async route=>{
    const req=route.request(), url=new URL(req.url());
    if(req.method()==='POST'){
      markMock(req);
      calls.push([req.url(),req.postDataJSON(),req.headers()]);
      if(fail && req.url()===api+'play') return route.abort('blockedbyclient');
      return route.fulfill({headers:{'Access-Control-Allow-Origin':'*'},json:{week:1,counted:true}});
    }
    if(url.pathname==='/frame') return route.fulfill({contentType:'text/html',body:'<iframe src="'+game+'"></iframe>'});
    if(url.origin===site && url.pathname.startsWith('/mini-games/') && !url.pathname.endsWith('/unknown/')){
      const path=url.pathname.slice('/mini-games/'.length);
      return route.fulfill({path:path+(path.endsWith('/')?'index.html':'')});
    }
    if(url.hostname==='fonts.googleapis.com') return route.fulfill({body:'',contentType:'text/css'});
    if(req.isNavigationRequest()) return route.fulfill({contentType:'text/html',
      body:'<script>window.MGI18N={has:()=>true}</script><script src="/score-client.js"></script>'});
    if(url.pathname==='/score-client.js') return route.fulfill({path:'score-client.js'});
    return route.abort();
  });
  async function open(url,referer){
    calls.length=0;
    await page.goto(url,{referer});
    const frame=page.frames().at(-1);
    await frame.waitForFunction(()=>!!window.GameCabinet);
    await frame.evaluate(()=>Promise.allSettled(pings).then(()=>null));
    assert.deepEqual(errors,[]);
  }
  for(const slug of Object.keys(all)){
    await open(root+'games/'+slug+'/');
    const device=await page.evaluate(()=>localStorage.getItem('score:device'));
    assert.match(device,/^[0-9-]{16,64}$/);
    assert.equal(calls.length,1);
    const [[url,body,headers]]=calls;
    assert.equal(url,api+'play');
    assert.deepEqual(body,{device,slug,src:'game'});
    assert.equal(headers['content-type'],'application/json');
    assert(!headers.cookie && !headers.referer);
    console.log('PASS direct',slug);
  }
  // Even if the Android bundle includes the web client, loading it must stay local.
  const android='https://appassets.androidplatform.net/assets/flutter_assets/bundle/games/breakout/index.html?lang=en';
  const rankingRequests=[];
  const recordRanking=req=>{
    if(new URL(req.url()).hostname===new URL(api).hostname) rankingRequests.push([req.method(),req.url()]);
  };
  context.on('request',recordRanking);
  await open(android);
  context.off('request',recordRanking);
  assert.equal(await page.evaluate(()=>pings.length),0);
  assert.deepEqual(calls,[]);
  assert.deepEqual(rankingRequests,[]);
  console.log('PASS Android: zero plays and zero ranking requests',android);
  for(const [url,ref] of [
    [root+'games/unknown/'],[game,api],[game+'?from=cabinet'],[game+'#from=cabinet'],[game+'#cabinet=abcdefghijklmnop'],
    ['http://stasischen.github.io/games/breakout/'],['https://stasischen.github.io.invalid/games/breakout/'],
    ['http://localhost/games/breakout/'],['http://127.0.0.1/games/breakout/'],
    ['https://example.invalid/frame'],[new URL('../games/breakout/index.html',import.meta.url).href]
  ]){
    await open(url,ref);
    assert.deepEqual(calls,[]);
    console.log('PASS suppressed',url);
  }
  await page.addInitScript(()=>{
    if(location.search==='?offline') Object.defineProperty(navigator,'onLine',{value:false});
    if(location.search==='?blocked') Object.defineProperty(window,'localStorage',{get(){throw Error('blocked')}});
  });
  for(const reason of ['offline','blocked']){
    await open(game+'?'+reason);
    assert.deepEqual(calls,[]);
    console.log('PASS suppressed',reason);
  }
  await open(game+'?mgtest=1');
  await page.addScriptTag({url:root+'score-client.js'});
  assert.equal(await page.evaluate(()=>pings.length),1);
  assert.equal(calls[0][1].test,true);
  console.log('PASS single play with repeated script');
  for(const test of [true,false]){
    fail=test;
    await open(game+'index.html'+(test?'':'?mgtest=0'));
    const runs=()=>page.evaluate(()=>JSON.parse(localStorage.getItem('demolition-v1'))?.runs||0);
    const before=await runs();
    await page.keyboard.press('Enter');
    assert.equal(await runs(),before+1);
    await page.evaluate(()=>{
      localStorage.setItem('score:name','test');
      return GameCabinet.submit('breakout',100);
    });
    assert.deepEqual(calls.map(([url])=>url),[api+'play',api+'score']);
    assert.equal(calls[0][1].device,calls[1][1].device);
    for(const [,body] of calls) assert.equal(body.test,test?true:undefined);
    assert.equal(await page.evaluate(()=>localStorage.getItem('score:test')),test?'1':null);
    assert.deepEqual(errors,[]);
    console.log('PASS score and play', {test,fail});
  }
} finally {await browser.close()}
