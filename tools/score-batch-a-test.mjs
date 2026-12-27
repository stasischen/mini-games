import { checkUnranked } from './score-one-board-b-test.mjs';
import { guard, localArgs } from './score-network.mjs';
// npm install --no-save --no-package-lock playwright@1.65.2
// SCORE_API=/path/to/api node tools/score-batch-a-test.mjs
import { configure, batchB } from './score-config.mjs';
import { chromium } from 'playwright';
import assert from 'node:assert/strict';
import { spawn, execFileSync } from 'node:child_process';
import { mkdtempSync, cpSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir, homedir } from 'node:os';
import { join } from 'node:path';
import { once } from 'node:events';
import { createServer } from 'node:net';
import { setTimeout as sleep } from 'node:timers/promises';

const tmp = mkdtempSync(join(tmpdir(), 'score-batch-a-')), db = join(tmp,'scores.db');
const source = process.env.SCORE_API || join(homedir(),'Dev/ops/games-site-social-20261226/work/api');

const [cat,delivery,pigeon,night,school]=['giant-cat','typhoon-delivery','pigeon-street','night-shift','survivor'];

const copy = join(tmp,'api'), config=join(copy,'games.json');
cpSync(source,copy,{recursive:true});
const games=[cat,delivery,pigeon,night,school];
const boards=configure(config,games);
const selected=process.argv.length>2 ? process.argv.slice(2) : games;
assert.ok(selected.every(g=>games.includes(g)));
const pass = (...args) => console.log('PASS', ...args);
console.log('Evidence', tmp);

async function serve(args, env={}) {
  const sock = createServer().listen(0,'127.0.0.1');
  await once(sock,'listening');
  const port = sock.address().port, url = 'http://127.0.0.1:'+port;
  sock.close();
  const proc = spawn('python3',args.map(x=>x || String(port)), {
    env:{...process.env,PORT:String(port),...env},stdio:'ignore'
  });
  for(let n=0;n<100 && proc.exitCode===null;n++) {
    try { await fetch(url); return {proc,url}; } catch { await sleep(50); }
  }
  proc.kill();
  throw Error('Server failed '+args[0]);
}

// 只在臨時網站副本開放封裝內的迴圈，瀏覽器由本機 HTTP 載入，保留實際送分與結算。
const site=join(tmp,'site');
for(const file of ['assets','i18n.js','lang/score','register-sw.js','score-client.js',...selected.map(g=>'games/'+g)])
  cpSync(file,join(site,file),{recursive:true});
for(const slug of selected){
  if(slug===night||slug===delivery){
    const file=join(site,'games',slug,'index.html'),src=readFileSync(file,'utf8');
    const body=slug===night?src.replace('resize(); bake(); reset();',`
      window.shiftTest={get game(){return S},get buttons(){return UI},
        retry(){
          retryWave();
          for(let i=0;i<1000&&S.mode!=='result';i++){update(.03);hurtP(1000)}
          render();
        },
        play(h,count){
          start(h);E=[];S.ev=[[],[],[]];startFight();
          for(let i=0;i<8000&&S.mode!=='result';i++){
            update(.03);
            if(S.st.ko>=count)hurtP(1000);
            else if(S.mode==='fight'){
              const enemy=E.find(e=>!e.ko&&e.hp>0);
              if(enemy)hurtE(enemy,1,0,1,100,'charge');
            }
          }
          for(let i=0;i<50;i++)update(.03);
          render();
        }, point(b){const r=cv.getBoundingClientRect();return [r.x+(b.x+b.w/2)*r.width/VW,r.y+(b.y+b.h/2)*r.height/VH]}
      };
      resize(); bake(); reset();`):src.replace('function qv(r)',`
      q.drive=(index,worse,fail)=>{
        Qp(index,true);
        const a=q.S;
        for(let i=0;i<3000&&q.scr==='play';i++){
          if(i===(worse&&a.o.endless?30:100)){
            if(a.o.endless||fail)a.hurt(120,'crash');
            else {if(worse)a.hurt(45,'crash');a.p.s=a.len-1;a.p.v=15}
          }
          a.step(1/120);
          for(const event of a.q)Ew(...event);
          a.q.length=0;
        }
        for(let i=0;i<4;i++)zv(.6);
      };
      function qv(r)`);
    writeFileSync(file,body);
  }else if(slug===cat){
    const file=join(site,'games',slug,'js/main.js');
    const body=readFileSync(file,'utf8')
      .replace('function frame(now) {','G.advance=frame; function frame(now,manual) {')
      .replace('requestAnimationFrame(frame); if (!last)','if(!manual)requestAnimationFrame(frame); if (!last)');
    writeFileSync(file,body);
  }
}
let browser, web, api, backend;
const input=p=>p.getByPlaceholder('暱稱（1–12 字）');
async function open(slug,on,query='') {
  const p=await browser.newPage({viewport:{width:390,height:844},hasTouch:true,isMobile:true,serviceWorkers:'block'});
  await guard(p.context(),!on);
  p.setDefaultTimeout(60000);
  const errors=[],posts=[];
  p.on('pageerror',e=>{console.error(slug,e.message);errors.push(e.message)});
  p.on('console',m=>{if(m.type()==='error')errors.push(m.text())});
  p.on('request',r=>{
    if(/^https?:/.test(r.url())&&!r.url().startsWith(web.url+'/')&&!(on&&r.url()===api+'score')) errors.push(r.url());
    if(r.method()==='POST')posts.push(r.url());
  });
  const url=web.url+'/games/'+slug+'/'+query;
  await p.addInitScript(({api,keys})=>{
    if(api)window.__CABINET_TEST_API__=api;
    for(const [k,v] of Object.entries(keys))localStorage.setItem(k,JSON.stringify(v));
    window.before=Object.keys(localStorage).sort();
    window.lines=[];
    const ctx=CanvasRenderingContext2D.prototype, draw=ctx.fillText;
    ctx.fillText=function(t,...rest){
      if(lines.length>3000)lines.splice(0,2000);
      lines.push(String(t));return draw.call(this,t,...rest);
    };
  },{api:on?api:null,keys:{
    [cat]:{'gc-won':1,'gc-fish-normal':0},
    [delivery]:{'typhoon-delivery-v1':{}},
    [pigeon]:{'pigeon-arcade-v1':{}},
    [night]:{'arcade-night-shift':{ko:77,max:51,clear:1,hell:1,runs:3}},
    [school]:{'arcade-survivor-best-seconds-v1':0,'arcade-survivor-player-settings-v1':{}}
  }[slug]});
  await p.goto(url);
  await p.waitForFunction(()=>window.GameCabinet&&(window.G?.api?.on()==='title'||window.__app?.scr==='title'||window.shiftTest||typeof startGame==='function'));
  // 保留 HUD 與畫面輸入，略過兩次操作之間反覆繪製的 3D 背景。
  if([delivery,pigeon].includes(slug)) await p.locator('#l').waitFor({state:'hidden'});
  if(slug===pigeon){
    await p.waitForFunction(()=>__app.fr>0);
    await p.evaluate(()=>{__app.r.render=()=>{}});
  }
  if(slug===delivery)await p.evaluate(()=>{__app.v.render=()=>{}});
  await p.evaluate(()=>{
    window.calls=[];
    const submit=GameCabinet.submit;
    GameCabinet.submit=(...args)=>{calls.push(args);return window.pending=submit(...args)};
  });
  return {p,slug,errors,posts};
}

async function round({p,slug},board='main',worse=false,skip='') {
  const index=({
    [delivery]:['main','lv2','lv3','lv4','lv5','hell'],
    [pigeon]:['main','lv2','lv3','lv4'],
    [night]:['main','hell']
  }[slug]||[]).indexOf(board);
  await p.evaluate(()=>{lines.length=0});
  let score;
  if(slug===cat){
    await p.evaluate(({board,worse,skip})=>{
      G.view.draw=()=>{};G.view.frame=()=>{};
      G.opt.level=board==='main'?'normal':board;
      G.api.begin(0);
      const s=G.sim;
      for(let i=0;i<20000;i++){
        s.step1(G.DT);
        if(s.mode==='aim'){
          if(skip){s.lives=1;s.paw=0;continue}
          if(worse)s.paw=0;
          for(const e of s.items.filter(e=>e.goal))s.fell(e,s.items[0]);
        }
        if(s.mode==='ready'){s.leap();break}
        if(s.mode==='over')break;
      }
      const now=performance.now();
      for(let i=1;i<=150&&G.api.on()==='play';i++)G.advance(now+i*50,true);
      if(G.api.on()==='play')throw Error([s.mode,s.n,s.paw,s.left]);
    },{board,worse,skip});
    await p.waitForFunction(end=>G.api.on()===end,skip?'over':'result');
    if(!skip)score=parseInt(await p.locator('#rd dd.sum').innerText());
  }else if(slug===delivery){
    await p.evaluate(args=>__app.drive(...args),[index,worse,skip]);
    await p.waitForFunction(()=>__app.scr==='result'&&__app.rt>=2);
    const lines=await p.evaluate(()=>window.lines);
    const match=lines.filter(t=>board==='hell'?/^\d+ 公尺$/.test(t):/^\d+ 元$/.test(t)).at(-1);
    assert.ok(match||skip,lines.slice(-30).join('|'));
    score=parseInt(match);
  }else if(slug===pigeon){
    await p.evaluate(({index,worse,skip})=>{
      const a=__app;
      a.begin(skip?-1:index);
      for(let i=0;i<30;i++)a.frame(.04,true);
      a.G.deed('notice',a.G.p);
      if(skip){a.home();return}
      if(worse)a.G.t=a.G.D.time-.1;
      else for(let i=0;i<300&&a.G.mode==='play';i++)a.G.deed('notice',a.G.p);
      for(let i=0;i<500&&a.scr==='play';i++)a.frame(.04,true);
    },{index,worse,skip});
    if(!skip){
      await p.evaluate(()=>{
        const a=__app;
        if(a.scr!=='result')throw Error([a.scr,a.G.mode,a.G.over,a.G.san,a.G.t]);
        for(let i=0;i<12;i++)a.hud.draw(a.o.hud,a.W,a.H,.05,a.sf);
      });
      score=await p.evaluate(()=>Number(lines[lines.lastIndexOf('投訴')+1]));
    }
  }else if(slug===night){
    const prior=await p.evaluate(k=>JSON.parse(localStorage.getItem('arcade-night-shift'))[k]||0,index?'hellKO':'normalKO');
    await p.evaluate(args=>shiftTest.play(...args),[index,worse?0:index+2]);
    const lines=await p.evaluate(()=>window.lines);
    score=Number(lines[lines.lastIndexOf('位飛出去')-1]);
    const save=await p.evaluate(()=>JSON.parse(localStorage.getItem('arcade-night-shift')));
    assert.equal(save.ko,77);
    assert.equal(save[board==='hell'?'hellKO':'normalKO'],Math.max(prior,score));
    assert.ok(lines.includes((index?'地獄':'普通')+'最佳'+(score>prior?'破紀錄':'')),lines.slice(-40).join('|'));
  }else{
    const trial=boards[school][board].format==='seconds';
    const end=await p.evaluate(({board,trial,worse,skip})=>{
      if(trial)startTrial(board,'candy-sword');
      else {document.querySelector('#survivalRoute').value=board==='main'?'forest':board;startGame();if(state.pickingWeapon)applyUpgrade(0)}
      for(let i=0;i<3000&&state.mode==='playing';i++){
        tick(.025);
        if(state.mode!=='playing')break;
        if(trial&&skip!=='loss'){
          if(state.trial.elapsed>(worse?2:.5)){
            const b=trialBodies()[0];
            if(b)hitBuildTarget(b,100000);
          }
        }else if(i>(worse?50:160)){
          state.player.invincible=0;
          state.player.health=1;
          const enemy=state.enemies.find(e=>e.alive);
          if(enemy){enemy.x=state.player.x;enemy.y=state.player.y}
        }
      }
      return state.mode;
    },{board,trial,worse,skip});
    if(!skip){
      assert.equal(end,trial?'trial-menu':'over');
      const t=await p.locator(trial?'#trialTitle':'#messageText').innerText();
      const m=t.match(/(?:本次|撐了) ([\d.]+) 秒/);
      assert.ok(m,t);
      score=Math.round(+m[1]*(trial?100:1));
    }else if(!trial)assert.equal(end,'maker');
    else assert.match(await p.locator('#trialTitle').innerText(),skip==='loss'?/再試一次/:/挑戰成功/);
  }
  if(!skip)assert.ok(Number.isSafeInteger(score)&&score>=0,slug+' '+board+' '+score);
  const calls=await p.evaluate(()=>calls.splice(0));
  if(!skip && batchB[slug]?.hidden.includes(board)) {
    await checkUnranked(p,slug,board,calls,await p.evaluate(()=>lines.join('|')));
  } else if(skip) {
    assert.deepEqual(calls,[]);
    if([delivery,pigeon].includes(slug)) assert.equal(await input(p).count(),0);
  } else assert.deepEqual(calls,[[slug,score,{board}]]);
  return score;
}

async function test(slug) {
  const off=await open(slug,false);
  const score=await round(off);
  assert.equal(await off.p.locator('[data-game]').count(),0);
  assert.deepEqual(await off.p.evaluate(()=>Object.keys(localStorage).sort()),await off.p.evaluate(()=>before));
  assert.deepEqual([...off.posts,...off.errors],[]);
  pass(slug,'off',score,'no external requests/UI/new keys/errors');
  await off.p.context().close();
}
async function again({p,slug},trial=false) {
  if(slug===cat)await p.locator('#r1').tap();
  else if(slug===school)await p.locator(trial?'.trial-choice':'#startButton').first().tap();
  else {
    const point=await p.evaluate(()=>{
      if(window.shiftTest)return shiftTest.point(shiftTest.buttons.find(b=>b.id==='again'));
      const buttons=__app.hud.btn,b=buttons.find(b=>b.id==='again');
      if(!b)throw Error(JSON.stringify(buttons));
      return [b.x+b.w/2,b.y+b.h/2];
    });
    await p.touchscreen.tap(...point);
  }
  await p.waitForFunction(()=>window.shiftTest?shiftTest.game.mode!=='result':window.__app?__app.scr==='play':
    window.G?.api?G.api.on()==='play':['playing','levelup'].includes(state.mode));
  await input(p).waitFor({state:'detached'});
}

async function live(slug){
  backend=await serve([join(copy,'server.py')],{ALLOWED_ORIGINS:web.url,DB_PATH:db});
  api=backend.url+'/games/api/';
  const ctx=await open(slug,true), {p,errors,posts}=ctx;
  let count=0;
  // Test unranked results before the first rank toast appears.
  for(const board of batchB[slug]?.hidden ?? []){
    await round(ctx,board);
    assert.equal(posts.length,0);
    pass(slug,board,'no submission or prompt');
  }
  for(const board of batchB[slug]?['main']:Object.keys(boards[slug])){
    // 每個榜使用一個乾淨的測試裝置，兩局共用同一個身分。
    await p.evaluate(()=>{localStorage.removeItem('score:device');localStorage.removeItem('score:name')});
    const first=await round(ctx,board);
    if(slug===night)await p.screenshot({path:join(tmp,slug+'-'+board+'-record.png')});
    await input(p).tap();
    await input(p).fill('test');
    await p.getByText('送出分數').tap();
    await input(p).waitFor({state:'detached'});
    await p.evaluate(()=>pending);
    assert.equal(await p.evaluate(()=>localStorage.getItem("score:name")),"test",JSON.stringify([errors,posts]));
    const second=await round(ctx,board,true);
    await p.evaluate(()=>pending);
    const rows=JSON.parse(execFileSync('sqlite3',['-json',db,
      `SELECT score FROM scores WHERE slug='${slug}' AND board='${board}' ORDER BY id`],{encoding:'utf8'})||'[]');
    assert.deepEqual(rows.map(r=>r.score),[first,second]);
    assert.ok(boards[slug][board].higher?first>second:first<second,[first,second].join('/'));
    const rank=await (await fetch(api+'scores?period=week&slug='+slug+'&board='+board)).json();
    assert.deepEqual(rank.scores.map(r=>r.score),[first]);
    count+=2;
    assert.equal(posts.length,count);
    pass(slug,board,'screen = DB',first,second,'weekly best',first);
  }
  if(slug===night){
    await p.evaluate(()=>shiftTest.retry());
    assert.equal(await p.evaluate(()=>shiftTest.game.mode),'result');
    assert.deepEqual(await p.evaluate(()=>calls),[]);
    assert.equal(posts.length,count);
    pass(slug,'old save preserved, separate records, same night retry not submitted');
  }else{
    await round(ctx,slug===school?'gatekeeper':'main',false,'loss');
    assert.equal(posts.length,count);
    pass(slug,'no submit',slug===pigeon?'free':'loss');
  }
  if(slug===school){
    const won=await p.evaluate(()=>{
      document.querySelector("#survivalRoute").value="forest";
      startGame();
      const modes=[];
      for(let stage=0;stage<2;stage++){
        for(let i=0;i<100&&state.mode==='transition';i++)tick(.025);
        summonTeacher();
        for(let i=0;i<300&&state.mode==='playing';i++){
          tick(.025);
          if(state.boss&&state.bossIntro<=0){
            state.boss.x=state.player.x+55;state.boss.y=state.player.y;
            hitBuildTarget(state.boss,100000);
          }
        }
        modes.push(state.mode,calls.length);
      }
      return modes;
    });
    assert.deepEqual(won,['transition',0,'won',1]);
    const time=Number((await p.locator('#messageText').innerText()).match(/撐了 (\d+) 秒/)[1]);
    assert.deepEqual(await p.evaluate(()=>calls.splice(0)),[[slug,time,{board:'main'}]]);
    await p.evaluate(()=>pending);
    count++;
    pass(slug,'no stage submission, one final win',time);
    const m=await open(slug,true,'?maker=1');
    await round(m,'main',false,'maker');
    await round(m,'gatekeeper',false,'maker');
    assert.deepEqual([...m.errors,...m.posts],[]);
    await m.p.context().close();
    pass(slug,'no maker submissions');
  }
  await p.evaluate(()=>localStorage.removeItem('score:name'));
  for(const [width,height] of [[390,844],[844,390]]){
    await p.setViewportSize({width,height});
    for(const board of slug===school?['main','gatekeeper']:['main']){
      await round(ctx,board);
      await input(p).waitFor();
      await input(p).tap({trial:true});
      if(slug===cat)await p.locator('#slip').evaluate(el=>Promise.all(el.getAnimations().map(a=>a.finished)));
      await p.screenshot({path:join(tmp,slug+'-'+board+'-'+width+'.png')});
      await again(ctx,board!=='main');
      pass(slug,board,width,height,'tap replay with prompt');
    }
  }
  assert.equal(posts.length,count);
  assert.deepEqual(errors,[]);
  backend.proc.kill();await once(backend.proc,'exit');
  await round(ctx);
  await input(p).fill('test');
  const failed=p.waitForEvent('requestfailed',r=>r.url()===api+'score');
  await input(p).press('Enter');
  await failed;
  await again(ctx);
  assert.deepEqual(errors.filter(e=>!e.includes('ERR_CONNECTION_REFUSED')),[]);
  pass(slug,'server down, replay');
  await p.context().close();
}

try {
  web=await serve(['-m','http.server','','--bind','127.0.0.1','--directory',site]);
  browser=await chromium.launch({args:[...localArgs,'--enable-unsafe-swiftshader','--disable-accelerated-2d-canvas','--use-angle=swiftshader']});
  for(const slug of selected){
    try {await test(slug);await live(slug)}catch(e){
      backend?.proc.kill();console.error('FAIL',slug,e);process.exitCode=1;
      for(const ctx of browser.contexts())await ctx.close();
    }
  }
} finally {backend?.proc.kill();web?.proc.kill();await browser?.close()}
