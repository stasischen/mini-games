import { checkUnranked } from './score-one-board-b-test.mjs';
import { guard, localArgs } from './score-network.mjs';
// npm install --no-save --no-package-lock playwright@1.65.2
// SCORE_API_DIR=/path/to/api node tools/score-new-test.mjs
import { configure, active } from './score-config.mjs';
import { chromium } from 'playwright';
import assert from 'node:assert/strict';
import { spawn, execFileSync } from 'node:child_process';
import { cpSync, mkdtempSync, readFileSync } from 'node:fs';
import { tmpdir, homedir } from 'node:os';
import { join } from 'node:path';
import { once } from 'node:events';
import { createServer } from 'node:net';
import { setTimeout as sleep } from 'node:timers/promises';

const tmp = mkdtempSync(join(tmpdir(),'score-new-'));
const apiDir = join(tmp,'api'), config = join(apiDir,'games.json');
cpSync(process.env.SCORE_API_DIR || join(homedir(),'Dev/ops/games-site-social-20261226/work/api'),apiDir,{recursive:true});
const games=configure(config,['banquet-turf','xiaxia-live','dragon-king-shrimp']);
console.log('Evidence',tmp);

async function serve(env) {
  const socket = createServer().listen(0,'127.0.0.1');
  await once(socket,'listening');
  const port = String(socket.address().port), url = 'http://127.0.0.1:'+port;
  socket.close();
  const args = env ? [join(apiDir,'server.py')] : ['-m','http.server',port,'--bind','127.0.0.1'];
  const proc = spawn('python3',args,{env:{...process.env,...env,PORT:port},stdio:'ignore'});
  for(let i=0;i<100 && proc.exitCode===null;i++){
    try { await fetch(url); return {url,stop(){proc.kill();return once(proc,'exit');}}; }
    catch { await sleep(50); }
  }
  proc.kill();
  throw Error('Cannot start '+args[0]);
}

// Use the game's auto player and advance its own frame loop. Keep the real end event and HUD.
function banquetInPage([index,mode]) {
  const venue=Math.floor(index/3),level=['normal','easy','hard'][index%3];
  const {hud,view,o}=G.dbg;
  if(mode==='replay'){
    if(o.venue!==venue || o.level!==level) throw Error('changed venue or level');
  } else { o.venue=venue; o.level=level; }
  window.fast=true;
  const render=Object.getPrototypeOf(view).render, play=hud.play, txt=hud.txt;
  view.render=hud.play=()=>{};
  runMatch(mode==='replay');
  const tick=()=>gameFrame(clock+=50);
  let clock=performance.now();
  tick();
  const sim=G.dbg.sim;
  if (!!o.tut !== (mode==='tutorial') || !!sim.o.free !== !!o.tut)
    throw Error('unexpected lesson state: '+mode);
  sim.o.auto={bite:1.1,care:1.2,react:0.15,greed:1.05};
  for(let i=0;i<6000 && G.dbg.state==='play';i++) tick();
  if(G.dbg.state!=='result') throw Error('no result');
  for(let i=0;i<35;i++) tick();
  if(mode==='tutorial' && (!o.taught || sim.o.free)) throw Error('lesson not completed');
  const lines=[];
  hud.txt=function(s,...args){lines.push(String(s));return txt.call(this,s,...args)};
  view.render=render;hud.play=play;
  tick();
  // Keep the rendered scene, but avoid repainting the 3D background behind the form.
  view.render=()=>{};
  hud.txt=txt;
  window.fast=false;
  const score=Number(lines[lines.indexOf('桌')-1]);
  if(!document.querySelector('#live').textContent.includes('，'+score+'桌')) throw Error(lines.join('/'));
  const cells=sim.own.reduce((sum,id)=>sum+(id===1),0);
  if(sim.me.id!==1 || score!==sim.tables[1] || !lines.some(s=>s.startsWith('占地 '+cells+' 格')))
    throw Error(lines.join('/'));
  return cells;
}
function broadcastInPage([n,free]) {
  G.hold=1;
  G.api.free(free);
  G.api.go(n,G.NIGHTS[n].sub || ['tea','candy','zap'][n-4]);
  const bot=new Bot(.8,n+3);
  window.fire=(type,x,y)=>document.querySelector('#gl').dispatchEvent(new PointerEvent(type,
    {pointerId:7,clientX:x,clientY:y,bubbles:true,pointerType:'touch'}));
  for(let i=0;i<12000 && G.api.on()!=='result';i++){
    bot.step(1/60);G.step(1/60);G.view.place(1/60);
  }
  if(G.api.on()!=='result') throw Error('no result');
  G.view.frame(.001);
  return G.api.live().fans;
}
// Reuse the game's touch player with browser events and an accelerated frame clock.
async function installDragon(page) {
  const source=readFileSync('games/dragon-king-shrimp/tools/play.js','utf8');
  const controls=source.slice(source.indexOf('const bot ='),source.indexOf('// FLASH='));
  assert.ok(controls.includes('function good(dt)'));
  await page.addScriptTag({content:`window.fish=mode=>{
    const W=innerWidth,H=innerHeight,how='good',process={env:{}};
    let clock=performance.now();
    const R={now:clock,touch:(type,x,y)=>document.querySelector('#view').dispatchEvent(
      new PointerEvent('pointer'+type,{pointerId:1,clientX:x,clientY:y,bubbles:true,pointerType:'touch'}))};
    ${controls}
    window.fast=true;
    const render=G.view.frame,draw=G.hud.draw;
    G.view.frame=G.hud.draw=()=>{};
    performance.now=()=>clock;
    try {
      for(let i=0;i<12000 && G.api.state==='play';i++){
        const s=G.api.sim;
        if(mode==='tutorial' && s.stage===2 && s.round===0 && s.s>30 && s.s<90) return 'tutorial';
        if(mode==='lose' && s.mode!=='cast') dn(cx,cy);
        else good(1/30);
        gameFrame(clock+=STEP);
      }
      return G.api.state;
    } finally {
      up();delete performance.now;G.view.frame=render;G.hud.draw=draw;
    }
  }`});
}
async function dragonRound(page,index) {
  if(await page.evaluate(()=>G.api.state==='result')) await page.locator('#r2').tap();
  if(await page.evaluate(()=>G.api.state==='title')){
    await page.locator('#lv button').nth([1,0,2][index]).tap();
    await page.locator('#start').tap();
  }
  assert.equal(await page.evaluate(()=>fish()),'result');
  const receipt=await page.locator('#rd dd').first().innerText();
  const score=await page.evaluate(()=>Math.round(G.api.run.time*100));
  const [,min,sec]=receipt.match(/^(\d+) 分 (\d+) 秒/);
  assert.equal(Number(min)*60+Number(sec),await page.evaluate(()=>Math.floor(G.api.run.time)));
  assert.ok((await page.locator('#rp').innerText()).includes((score/100).toFixed(2)+' 秒'));
  return score;
}
async function exclusions({page,slug,posts,errors}) {
  const quiet=async label=>{
    assert.deepEqual(await page.evaluate(()=>({calls,prompt:!!document.querySelector('[data-game]')})),{calls:[],prompt:false});
    assert.deepEqual([...posts,...errors],[]);
    console.log('PASS',slug,label,'no submit or prompt');
  };
  await page.locator('#start').tap();
  assert.equal(await page.evaluate(()=>fish('tutorial')),'tutorial');
  assert.ok(await page.evaluate(()=>G.api.sim.rowN>0));
  await page.locator('#pause').tap();
  await page.locator('#m3').tap();
  await quiet('quit in stage 2 tutorial');
  for(const stage of [1,3]){
    assert.equal(await page.evaluate(n=>{G.api.begin(n);return fish()},stage),'result');
    await quiet('debug start '+stage);
    await page.locator('#r2').tap();
  }
  await page.locator('#start').tap();
  assert.equal(await page.evaluate(()=>fish('lose')),'over');
  await page.locator('#m1').tap();
  assert.equal(await page.evaluate(()=>fish()),'result');
  assert.match(await page.locator('#rd').innerText(),/重來/);
  await quiet('retry after loss');
  await page.evaluate(()=>{window.G_RIG=true});
  await dragonRound(page,0);
  await quiet('test rig');
  await page.evaluate(()=>{delete window.G_RIG});
  await page.locator('#r2').tap();
  await page.locator('#start').tap();
  assert.equal(await page.evaluate(()=>{G.api.sim.enter(3);return fish()}),'result');
  await quiet('skip to final stage');
  await page.context().setOffline(true);
  await dragonRound(page,0);
  await quiet('offline finish');
  await page.context().setOffline(false);
}
async function open(slug,on) {
  const page=await browser.newPage({locale:'zh-TW',serviceWorkers:'block',viewport:{width:390,height:844},hasTouch:true,isMobile:true});
  await guard(page.context(),!on);
  const errors=[],posts=[];
  page.on('pageerror',e=>{errors.push(e.stack);console.error(e.stack)});
  page.on('console',m=>{if(m.type()==='error')errors.push(m.text())});
  page.on('requestfailed',r=>errors.push(r.url()+' '+r.failure().errorText));
  page.on('response',r=>{if(!r.ok() && r.request().method()==='POST')errors.push(r.url()+' '+r.status())});
  page.on('request',r=>{
    if(r.method()==='POST')posts.push(r.postDataJSON());
    if(/^https?:/.test(r.url()) && !r.url().startsWith(web.url+'/') && !(on && r.url()===api+'score')) errors.push(r.url());
  });
  await page.addInitScript(({slug,api})=>{
    if(api)window.__CABINET_TEST_API__=api;
    const save=slug==='dragon-king-shrimp' ? {'dk-sound':false,'dk-q':2,'dk-level':'normal','dk-best-normal':1} :
      slug==='banquet-turf'? (api ? {} : {'bt-taught':true,'bt-best':{},'bt-sound':false,'bt-q':2}):
      {'xiaxia-live-1':{sound:false,music:false,tier:3}};
    for(const [k,v] of Object.entries(save))localStorage.setItem(k,JSON.stringify(v));
    window.keysBefore=Object.keys(localStorage).sort();
  },{slug,api:on?api:null});
  await page.route('**/js/main.js*',async route=>{
    const res=await route.fetch(), source=await res.text();
    const body=slug==='dragon-king-shrimp'
      ? source.replace('function frame(now) {','window.gameFrame=frame;function frame(now) { if(!window.fast)')
      : slug==='banquet-turf'
      ? source.replace('function frame(now) {',
          'window.runMatch=replay=>{if(!replay)start();go()};window.gameFrame=frame;function frame(now) { if(!window.fast)')
      : source.replace('for (const v of V.load()) await bar(v);',`
          for (const v of V.load()) {
            if (!V.bd) { window.earlyResize=true; dispatchEvent(new Event('resize')); }
            await bar(v);
          }`);
    await route.fulfill({response:res,body});
  });
  await page.goto(web.url+'/games/'+slug+'/');
  if(slug==='dragon-king-shrimp'){
    await page.waitForFunction(()=>window.G?.api?.state==='title' && document.querySelector('#load').hidden);
    await installDragon(page);
  } else await page.waitForFunction(()=>window.G?.dbg?.state==='title'||window.G?.ready===1 && G.api?.on()==='title',null,{timeout:90000});
  if(slug==='xiaxia-live'){
    assert.ok(await page.evaluate(()=>window.earlyResize && G.view.w===innerWidth && G.view.h===innerHeight));
    await page.addScriptTag({path:'games/xiaxia-live/tools/bots.js'});
  }
  await page.evaluate(()=>{
    window.calls=[];
    const submit=GameCabinet.submit;
    GameCabinet.submit=(...a)=>{calls.push(a);return window.pending=submit(...a)};
  });
  return {page,slug,errors,posts};
}
async function round({page,slug},index,mode) {
  await page.evaluate(()=>{calls.length=0;localStorage.removeItem('score:device');localStorage.removeItem('score:name')});
  if(slug==='banquet-turf'){
    return page.evaluate(banquetInPage,[index,mode]);
  }
  if(slug==='dragon-king-shrimp') return dragonRound(page,index);
  const n=await page.evaluate(broadcastInPage,[index,mode==='free']);
  await page.waitForFunction(n=>document.querySelector('#rn')?.textContent==='+'+n.toLocaleString('en-US'),n);
  return Number((await page.locator('#rn').innerText()).replaceAll(',',''));
}
async function check(slug) {
  const off=await open(slug,false);
  const score=await round(off,0);
  assert.ok(await off.page.evaluate(()=>Object.keys(localStorage).sort().join()===keysBefore.join()&&!document.querySelector('[data-game]')));
  assert.deepEqual([...off.posts,...off.errors],[]);
  await off.page.close();
  console.log('PASS',slug,'off',score,'no external requests/UI/new keys/errors');
  const ctx=await open(slug,true),{page,posts,errors}=ctx;
  if(slug==='dragon-king-shrimp') await exclusions(ctx);
  const expected=[];
  const rows=()=>JSON.parse(execFileSync('sqlite3',['-json',db,'SELECT slug,board,score FROM scores ORDER BY id'])||'[]');
  if(slug==='banquet-turf'){
    assert.deepEqual(await page.evaluate(()=>keysBefore),[]);
    const cells=await round(ctx,0,'tutorial');
    assert.deepEqual(await page.evaluate(()=>({calls,prompt:!!document.querySelector('[data-game]')})),{calls:[],prompt:false});
    assert.deepEqual([...posts,...errors],[]);
    console.log('PASS',slug,'fresh tutorial',cells,'cells, no submit or prompt');
    await page.keyboard.press('Enter');
    await page.waitForFunction(()=>G.dbg.state==='play' && !G.dbg.o.tut);
  }
  for(const [i,board] of Object.keys(slug==='xiaxia-live'?games[slug]:active[slug]).entries()) {
    const score=await round(ctx,i,slug==='banquet-turf' && i===0?'replay':undefined);
    if(slug==='xiaxia-live' && games[slug][board].hidden){
      await checkUnranked(page,slug,board,await page.evaluate(()=>calls));
      assert.equal(posts.length,expected.length);
      console.log('PASS',slug,board,'no submission or prompt');
      continue;
    }
    await page.locator('[data-game] input').tap();
    await page.locator('[data-game] input').fill('Tester');
    await page.getByText('送出分數').tap();
    await page.evaluate(()=>pending);
    assert.deepEqual(await page.evaluate(()=>calls),[[slug,score,{board}]]);
    assert.deepEqual(errors,[]);
    assert.equal(await page.evaluate(()=>localStorage.getItem('score:name')),'Tester');
    expected.push({slug,board,score});
    assert.deepEqual(rows().filter(r=>r.slug===slug),expected);
    assert.equal(posts.length,expected.length);
    console.log('PASS',slug,board,'screen = DB',score);
  }
  if(slug!=='xiaxia-live'){
    for(let i=1;i<(slug==='banquet-turf'?12:3);i++){
      await round(ctx,i);
      // The previous score's toast also has data-game. Only the form asks for a name.
      assert.deepEqual(await page.evaluate(()=>calls),[]);
      assert.equal(await page.locator('[data-game] form').count(),0);
      assert.equal(posts.length,expected.length);
    }
    console.log('PASS',slug,'other levels no submission or prompt');
  }
  if(slug==='xiaxia-live'){
    await round(ctx,2,'free');
    assert.equal(await page.locator('[data-game] input').count(),0);
    assert.deepEqual(await page.evaluate(()=>calls),[]);
    console.log('PASS',slug,'free no submission');
    await page.evaluate(()=>{
      G.api.free(false);
      G.api.go(0,G.NIGHTS[0].sub);
      document.querySelector('#pause').click();
    });
    await page.getByRole('button',{name:'收台',exact:true}).tap();
    assert.equal(await page.evaluate(()=>G.api.on()),'title');
    assert.deepEqual(await page.evaluate(()=>calls),[]);
    assert.equal(await page.locator('[data-game] input').count(),0);
    console.log('PASS',slug,'early exit no submission or prompt');
  }
  for(const width of [390,844]){
    await page.setViewportSize({width,height:width===390?844:390});
    await round(ctx,0);
    await page.locator('[data-game] input').tap({trial:true});
    await page.screenshot({path:join(tmp,slug+'-'+width+'.png')});
    if(slug==='banquet-turf'){
      const b=await page.evaluate(()=>G.dbg.hud.btn.find(b=>b.id==='again'));
      await page.touchscreen.tap(b.x+b.w/2,b.y+b.h/2);
      await page.waitForFunction(()=>G.dbg.state==='play');
    }else if(slug==='dragon-king-shrimp'){
      await page.locator('#r1').tap();
      assert.equal(await page.evaluate(()=>G.api.state),'play');
    }else{
      await page.getByText('再播一次',{exact:true}).tap();
      await page.waitForFunction(()=>G.api.on()==='count');
    }
    await page.locator('form').waitFor({state:'detached'});
    console.log('PASS',slug,width,'tap replay with prompt');
  }
  assert.deepEqual(errors,[]);
  assert.equal(posts.length,expected.length);
  await page.close();
}
const db=join(tmp,'scores.db'),web=await serve();
let backend,browser,api;
try{
  backend=await serve({DB_PATH:db,ALLOWED_ORIGINS:web.url});
  api=backend.url+'/games/api/';
  const graphics=process.platform==='darwin'?['--enable-gpu','--use-angle=metal']:['--enable-unsafe-swiftshader'];
  browser=await chromium.launch({args:[...localArgs,...graphics]});
  for(const slug of process.argv.length>2?process.argv.slice(2):Object.keys(games)) await check(slug);
} finally {await browser?.close();await backend?.stop();await web.stop()}
