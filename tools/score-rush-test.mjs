// Run via node tools/score-all-test.mjs rush (holds the shared browser lock).
import assert from 'node:assert/strict';
import {spawn, execFileSync} from 'node:child_process';
import {once} from 'node:events';
import {mkdtempSync, readFileSync} from 'node:fs';
import {homedir, tmpdir, loadavg} from 'node:os';
import {join} from 'node:path';
import {setTimeout as sleep} from 'node:timers/promises';
import {chromium} from 'playwright';
import {all} from './score-config.mjs';
import {guard, localArgs} from './score-network.mjs';

const slug='formosa-rush';
const api=process.env.SCORE_API_DIR || join(homedir(),'Dev/ops/games-site-social-20261226/work/api');
assert.deepEqual(JSON.parse(readFileSync(join(api,'games.json'))).games[slug],all[slug]);
const tmp=mkdtempSync(join(tmpdir(),'score-rush-')), db=join(tmp,'scores.sqlite');
console.log('Evidence',tmp);
const web=spawn('python3',['-u','-m','http.server','0','--bind','127.0.0.1'],{stdio:['ignore','pipe','ignore']});
let server,browser;
async function origin(proc) {
  const [line]=await Promise.race([once(proc.stdout,'data'),once(proc,'exit')]);
  return 'http://127.0.0.1:'+String(line).match(/(?:port|ready) (\d+)/)[1];
}

// Use easy steering. Skip intermediate draws, keeping the game's clock and lap detection.
async function finish([mode,stage]) {
  const R=window.__rush;
  await R.begin({mode,stage,car:0,quick:true});
  const g=R.race, tr=g.trk;
  const render=R.post.render, pre=R.stage.prerender;
  R.post.render=R.stage.prerender=()=>{};
  try {
    for(let i=0;i<36000 && R.state==='race';i++) {
      const p=g.p, bend=tr.k[tr.at(p.loc.s+p.speed*.3).i];
      R.tick(1/60,{steer:0,gas:1,brake:0,drift:Math.abs(bend)>1/90 && p.speed>18,nitro:p.nitro>.4});
    }
    if(R.state==='podium') R.ui.on.skip();
    for(let i=0;i<60;i++) R.tick(1/60,{steer:0,gas:0,brake:0});
  } finally {
    R.post.render=render;
    R.stage.prerender=pre;
  }
  return {state:R.state,track:g.stage.def.id,laps:g.p.lapT.length,time:g.p.finish,calls:window.calls};
}

try {
  const site=await origin(web);
  server=spawn('python3',['-u',join(api,'server.py')],{stdio:['ignore','pipe','inherit'],
    env:{...process.env,DB_PATH:db,PORT:'0',ALLOWED_ORIGINS:site}});
  const target=await origin(server)+'/games/api/';
  const args=process.platform==='darwin'?['--enable-gpu','--use-angle=metal']:['--enable-unsafe-swiftshader'];
  browser=await chromium.launch({args:[...localArgs,...args]});
  const page=await browser.newPage({locale:'zh-TW',viewport:{width:740,height:360},isMobile:true,hasTouch:true});
  const ctx=page.context(), errors=[], posts=[];
  await guard(ctx);
  await page.route('https://fonts.googleapis.com/**',r=>r.fulfill({contentType:'text/css',body:''}));
  page.on('pageerror',e=>errors.push(e.message));
  page.on('request',r=>{if(r.method()==='POST') posts.push(r.url())});
  await page.addInitScript(url=>{
    window.__noLoop=1;
    window.__CABINET_TEST_API__=url;
    localStorage.setItem('rush.settings',JSON.stringify({quality:'low',help:'easy'}));
    window.calls=[];
    document.addEventListener('DOMContentLoaded',()=>{
      const submit=GameCabinet.submit;
      GameCabinet.submit=(...args)=>{
        window.calls.push(args);
        return window.pending=submit(...args);
      };
    });
  },target);
  const url=site+'/games/'+slug+'/';
  await page.goto(url);
  const ready=()=>page.waitForFunction(()=>window.__rush && MGI18N.has('score'));
  await ready();
  for(const [mode,stage] of [['race',0],['tour',0],['time',1],['time',2],['time',3],['time',0]]) {
    while(loadavg()[0]>40) await sleep(10000);
    const r=await page.evaluate(finish,[mode,stage]);
    console.log(mode,r);
    assert.equal(r.state,'results');
    assert.equal(r.track,['taipei','jiufen','taroko','penghu'][stage]);
    if(mode==='time') assert.equal(r.laps,3);
    if(mode!=='time'||stage!==0) {
      assert.deepEqual(r.calls,[]);
      continue;
    }
    const shown=await page.locator('#rFacts dd').first().innerText();
    const [m,s,h]=shown.split(/[:.]/).map(Number);
    const total=m*6000+s*100+h, score=Math.round(total/10);
    assert.equal(total,Math.round(r.time*100));
    assert.deepEqual(r.calls,[[slug,score,{board:'main'}]]);
    const prompt=page.locator('[data-game] section');
    await prompt.waitFor();
    for(const [width,height] of [[740,360],[844,390],[640,360]]) {
      await page.setViewportSize({width,height});
      await page.evaluate(()=>document.fonts.ready.then(()=>true));
      await page.locator('#results').evaluate(el=>Promise.all(el.getAnimations().map(a=>a.finished)).then(()=>true));
      const box=await prompt.boundingBox();
      for(const id of ['#rAgain','#rQuit']) {
        const button=page.locator(id);
        // Even a trial touch can dismiss the form via its outside-pointer listener.
        assert.ok(await button.evaluate(el=>{
          const rect=el.getBoundingClientRect();
          return el.contains(document.elementFromPoint(rect.x+rect.width/2,rect.y+rect.height/2));
        }),id);
        const b=await button.boundingBox();
        assert.ok(b.y>=box.y+box.height && b.y+b.height<=height && b.x>=0 && b.x+b.width<=width,JSON.stringify({box,b}));
        console.log(width,id,'gap',b.y-box.y-box.height);
      }
      await page.screenshot({path:join(tmp,width+'.png')});
    }
    await prompt.locator('input').fill('Tester');
    await prompt.locator('[type=submit]').tap();
    await page.evaluate(()=>window.pending);
    assert.deepEqual(posts,[target+'score']);
    assert.deepEqual(JSON.parse(execFileSync('sqlite3',['-json',db,'SELECT slug,board,score FROM scores'])),
      [{slug,board:'main',score}]);
    console.log('PASS',shown,score,'one local record');
  }
  await page.waitForFunction(async()=>navigator.serviceWorker.controller &&
    (await Promise.all(performance.getEntriesByType('resource').map(e=>new URL(e.name))
      .filter(u=>u.origin===location.origin).map(u=>caches.match(u.origin+u.pathname)))).every(Boolean));
  for(const offline of [false,true]) {
    if(offline) {
      await page.unroute(target+'score');
      await ctx.setOffline(true);
    }
    else await page.route(target+'score',r=>r.fulfill({status:503,json:{},headers:{'Access-Control-Allow-Origin':site}}));
    await page.reload();
    await ready();
    const failure=offline ? page.waitForEvent('requestfailed',r=>r.url()===target+'score')
      : page.waitForResponse(r=>r.url()===target+'score' && r.status()===503);
    const r=await page.evaluate(finish,['time',0]);
    await failure;
    assert.equal(r.calls.length,1);
    await page.evaluate(()=>window.pending);
    assert.equal(await page.locator('[data-game]').count(),0);
    await page.locator('#rAgain').tap();
    await page.waitForFunction(()=>__rush.state==='race' && !!__rush.race.ghost);
    assert.equal(await page.evaluate(()=>window.calls.length),1);
    console.log('PASS',offline?'offline':'503','restart with ghost');
  }
  assert.deepEqual(errors,[]);
} finally {
  await browser?.close();
  server?.kill();
  web.kill();
}
