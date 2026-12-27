import { checkUnranked } from './score-one-board-b-test.mjs';
import { guard, localArgs } from './score-network.mjs';
// npm install --no-save --no-package-lock playwright@1.65.2
// SCORE_SERVER=/path/to/api/server.py node tools/score-batch-c-test.mjs
import { configure, active, single } from './score-config.mjs';
import { chromium } from 'playwright';
import assert from 'node:assert/strict';
import { spawn, execFileSync } from 'node:child_process';
import { mkdtempSync, cpSync } from 'node:fs';
import { tmpdir, homedir } from 'node:os';
import { join, dirname } from 'node:path';
import { once } from 'node:events';
import { createServer } from 'node:net';
import { setTimeout as sleep } from 'node:timers/promises';

const tmp = mkdtempSync(join(tmpdir(), 'score-batch-c-')), db = join(tmp,'scores.db');
const server = process.env.SCORE_SERVER || join(homedir(),'Dev/ops/games-site-social-20261226/work/api/server.py');
const copy=join(tmp,'api');
cpSync(dirname(server),copy,{recursive:true});
const config=join(copy,'games.json');
const boards=configure(config,["garden", "clown-catch", "racing", "memory-flip", "neon-racer"]);
const games=Object.keys(boards);
assert.equal(games.length,5);
assert.equal(Object.values(boards).flatMap(Object.keys).length,23);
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

// Playwright 在遊戲閉包內附加操作器。從標題開局，加速 step，不呼叫 finish 或寫入成績。
function play(slug,style) {
  const weak=style==='weak', fail=style==='fail';
  if(mode!=='play') throw Error(mode);
  window.resetSeed(53);
  const full=style==='full' || style==='latePunch';
  if(full){
    clock=0; // Crossing traffic oscillates with the animation clock, independent of G.gt.
    // Both queues consume random draws across runs, so start with a fresh deck.
    VQ.length=0;
    for(const key of Object.keys(MQ)) delete MQ[key];
    window.resetSeed(1);
    newRun(0);
  } else if(slug==='racing' && !G.st.loop && !fail) {
    G.goal=650;
    if(style==='fine') Object.assign(G.Js[0],{y:450,seen:1,st:0,n:5});
  }
  if(slug==='neon-racer' && !G.st.hell && !fail) {
    G.endX=G.dist0+320;
    if(weak) G.gt=G.st.T+14;
  }
  const dt=slug==='clown-catch' ? .016 : .04;
  for(let i=0;i<30000 && mode!=='result';i++) {
    if(mode==='shop') onKey('Enter');
    if(slug==='garden') {
      if(!G.end && G.round===0 && G.t<14 && i%6===0) {
        for(let j=0;j<(weak?1:6);j++) { G.cur=j; onKey(' '); }
        if(G.n) onKey('Enter');
      }
    } else if(slug==='clown-catch') {
      const f=G.fall.find(f=>f.st==='fall');
      if(f) G.tx=!weak && G.caught<6 ? f.x : f.x>195 ? 56 : 334;
    } else if(slug==='memory-flip') {
      if(fail) onKey('x');
      else if(G.r>=(weak?1:G.L.hell?3:5)) {
        if(G.ph==='poke' && !G.press) {
          const cell=G.cells.find(c=>!c.open && c.k==='blank') ||
            G.cells.find(c=>!c.open && NORMAL.includes(c.k));
          if(cell) pressCell(cell); else onKey('x');
        }
      } else if(G.st?.ph==='take' || G.stolen) onKey('x');
      else if(G.ph==='poke') pressCell(G.cells.find(c=>c.k==='jack'));
    } else if(slug==='racing') {
      G.hold=!fail || i<20;
      if(G.st.loop && weak && i>45) G.hold=false;
      if(full){
        const j=G.Js.find(q=>!q.done);
        G.tx=j?.t && j.y-G.y<800?275:62;
        if(j && !j.x && j.st===0 && j.y-G.y<75+G.v**2/1250) G.hold=false;
        if(G.v>320 && G.ents.some(e=>e.k==='cam' && e.y>G.y && e.y-G.y<185)) G.hold=false;
        if(G.offer) onUI('helpY');
      }
      if(G.phase==='park' && (!full || Math.abs(G.F.x-slotX(G.F.gap)+CX)<15)
          || G.phase==='lift' || (G.phase==='punch' && (style!=='latePunch' || G.F.t>2) && Math.abs(G.F.x)<12)) onKey(' ');
    } else {
      G.gas=(!fail && !(weak && G.st.hell && i>30)) || i<15;
      if(weak && !G.st.hell && i%7===0) onKey('h');
      if(weak && G.st.hell && i>30) G.brk=1;
    }
    clock+=dt;
    fxStep(dt);
    step(dt);
  }
  if(mode!=='result') throw Error([mode,G.ph,G.phase,G.r,G.coin,G.t].join('/'));
  // 讓結算動畫跑完，反覆重繪，讀最後一幀實際送到 canvas 的文字。
  const text=[], draw=ctx.fillText;
  ctx.fillText=function(s,...a){text.push(String(s));draw.call(this,s,...a)};
  try {
    for(let j=0;j<5;j++) { text.length=0; UI=[]; frame(.8); }
  } finally { delete ctx.fillText; }
  return {elapsed:slug==='racing'?G.punchT-T0:null,fine:R.fine,text:text.join(' ').replaceAll(',',''),win:!!R.win,level:R.li??R.si};
}

const keys={garden:'onion-king-v1','clown-catch':'grandma-feast-v1',racing:'clock-in-v1',
  'memory-flip':'poke-box-v1','neon-racer':'cabbage-truck-v1'};
let web,backend,browser,api;
async function open(slug,on,index=0,width=390,tutorial=false) {
  const p=await browser.newPage({locale:'zh-TW',serviceWorkers:'block',viewport:{width,height:width===390?844:390},isMobile:true,hasTouch:true});
  await guard(p.context(),!on);
  p.setDefaultTimeout(8000);
  const errors=[],posts=[];
  p.on('pageerror',e=>errors.push(e.message));
  p.on('console',m=>{if(m.type()==='error') errors.push(m.text())});
  await p.route('**/*',async route=>{
    const req=route.request(), u=new URL(req.url());
    if(req.method()==='POST') posts.push(req.url());
    if(u.origin!==web.url && !(on && req.url()===api+'score')) {
      errors.push(req.url()); return route.abort();
    }
    if(!u.pathname.endsWith('/game.js')) return route.fallback();
    const res=await route.fetch();
    const hook=`window.play=${play}; window.state=()=>mode;
      window.buttons=()=>UI.map(b=>({id:b.id,x:(b.x+b.w/2)*SC,y:(b.y+b.h/2)*SC}));`;
    const body=(await res.text()).replace(/\}\)\(\);\s*$/,()=>hook+'})();');
    await route.fulfill({response:res,body});
  });
  await p.addInitScript(({api,key,tutorial})=>{
    if(api) window.__CABINET_TEST_API__=api;
    localStorage.setItem(key,JSON.stringify({open:key==='cabbage-truck-v1'?5:3,stage:3,sound:0,tut:key==='poke-box-v1'?{steal:!tutorial}:Number(!tutorial)}));
    if(key==='clock-in-v1') window.AudioContext=window.webkitAudioContext=undefined;
    window.RIG=true;
    let seed=41;
    window.resetSeed=value=>{ seed=value; };
    for(const type of ['keydown','pointerup']) addEventListener(type,()=>resetSeed(41),true);
    Math.random=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/2**32);
  },{api:on?api:null,key:keys[slug],tutorial});
  await p.goto(web.url+'/games/'+slug+'/');
  await p.waitForFunction(()=>window.buttons?.().length);
  await p.evaluate(()=>{
    window.calls=[];
    const submit=GameCabinet.submit;
    GameCabinet.submit=(...a)=>{calls.push(a);return window.pending=submit(...a)};
  });
  const delta=slug==='racing'?index-3:index;
  for(let i=0;i<Math.abs(delta);i++) await p.keyboard.press(delta<0?'ArrowLeft':'ArrowRight');
  await p.keyboard.press('Enter');
  return {slug,index,p,errors,posts,input:p.locator('input')};
}

async function round({p,slug,index},style='good') {
  const {text,win,level,elapsed,fine}=await p.evaluate(a=>window.play(...a),[slug,style]);
  assert.equal(level,index,slug+' '+text);
  const board=Object.keys(active[slug])[index];
  const calls=await p.evaluate(()=>calls.splice(0));
  if(!board || style==='fine') {
    if(['garden','clown-catch','memory-flip'].includes(slug))
      return checkUnranked(p,slug,Object.keys(boards[slug])[index],calls,text);
    if(style==='fine') assert.ok(win && fine>0,text);
    if(slug==='racing') assert.match(text,/週一零罰款打卡才會上榜/);
    assert.deepEqual(calls,[]);
    assert.equal(await p.locator('input').count(),0);
    return;
  }
  if(style==='fail') {
    assert.ok(!win);
    if(slug==='memory-flip') assert.match(text,/得意程度 0/);
    assert.deepEqual(calls,[]);
    return;
  }

  const re={
    garden:/總共賣了 \$(\d+)/,'clown-catch':/飯塔最高 (\d+) 公分/,
    racing:/打卡用時 (\d+\.\d{2}) 遊戲秒/,'memory-flip':/得意程度 (\d+)/,'neon-racer':/實領 \$(\d+)/
  }[slug];
  const n=Number(text.match(re)?.[1]);
  assert.ok(Number.isFinite(n),text);
  if(['racing','neon-racer'].includes(slug)) assert.ok(win,text);
  const score=slug==='racing'?Math.round(n*100):n;
  if(slug==='racing') {
    assert.equal(fine,0);
    assert.equal(score,Math.round(elapsed*100));
  }
  assert.deepEqual(calls,[[slug,score,{board}]],text);
  return score;
}
async function replay({p,input},id='again') {
  const b=await p.evaluate(id=>buttons().find(b=>b.id===id),id);
  assert.ok(b,id);
  await p.touchscreen.tap(b.x,b.y);
  await p.waitForFunction(()=>state()==='play');
  await input.waitFor({state:'detached'});
}
async function close({p,errors,posts},count=0) {
  await p.context().close();
  assert.deepEqual(errors,[]);
  assert.deepEqual(posts,Array(count).fill(api+'score'));
}
const rows=slug=>JSON.parse(execFileSync('sqlite3',['-json',db,
  `SELECT board,score FROM scores WHERE slug='${slug}' ORDER BY id`],{encoding:'utf8'})||'[]');

async function check(slug) {
  assert.ok(boards[slug].main);
  const off=await open(slug,false);
  const score=await round(off);
  assert.equal(await off.p.locator('[data-game]').count(),0);
  assert.deepEqual(await off.p.evaluate(()=>Object.keys(localStorage)),[keys[slug]]);
  await close(off);
  pass(slug,'off',score,'no external requests, prompt, new keys or errors');
  if(['garden','racing','memory-flip','neon-racer'].includes(slug)){
    const game=await open(slug,true,0,390,true);
    const result=await game.p.evaluate(slug=>window.play(slug,'good'),slug);
    assert.equal(result.level,0);
    if(['racing','neon-racer'].includes(slug)) assert.ok(result.win);
    assert.deepEqual(await game.p.evaluate(()=>calls),[]);
    assert.equal(await game.input.count(),0);
    await close(game);
    pass(slug,'tutorial no submission');
  }
  const expected=[];
  if(single[slug]) {
    for(const [index,id] of Object.keys(boards[slug]).entries()) {
      if(id==='best' || (!index && slug!=='racing')) continue;
      const game=await open(slug,true,index);
      await round(game,index?'good':'fine');
      await close(game);
      pass(slug,index?'other stage '+id:'fined win','no submission or prompt');
    }
  }
  for(const [index,board] of Object.keys(active[slug]).entries()) {
    const game=await open(slug,true,index), {p,input}=game;
    const first=await round(game,slug==='racing'?'full':'good');
    await input.pressSequentially('C1 r');
    await input.press('Enter');
    await p.evaluate(()=>window.pending);
    expected.push({board,score:first});
    assert.deepEqual(rows(slug),expected);
    pass(slug,board,'screen = DB',first);
    await replay(game);
    const second=await round(game,slug==='racing'?'latePunch':'weak');
    await p.evaluate(()=>window.pending);
    expected.push({board,score:second});
    assert.deepEqual(rows(slug),expected);
    assert.ok(boards[slug][board].higher?first>second:first<second,[first,second].join('/'));
    const result=await (await fetch(api+'scores?period=week&slug='+slug+'&board='+board)).json();
    assert.deepEqual(result.scores.map(r=>r.score),[first]);
    await close(game,2);
    pass(slug,board,'worse',second,'weekly best',first,'no duplicates');
  }
  if(['memory-flip','racing','neon-racer'].includes(slug)) {
    const game=await open(slug,true);
    await round(game,'fail');
    assert.equal(await game.input.count(),0);
    await close(game);
    pass(slug,'ineligible, no submission');
  }
  for(const width of [390,844]) {
    const game=await open(slug,true,0,width);
    await round(game);
    await game.input.waitFor();
    const buttons=await game.p.evaluate(()=>window.buttons().map(({id,x,y})=>
      [id,document.elementFromPoint(x,y)?.tagName]));
    for(const [id,target] of buttons) assert.equal(target,'CANVAS',id);
    assert.ok(await game.input.evaluate(el=>!el.matches(':focus')));
    const form=await game.p.locator('form').boundingBox();
    if(width===844) assert.ok(form.x>width/2+115,JSON.stringify(form));
    await game.p.screenshot({path:join(tmp,slug+'-'+width+'.png')});
    await game.input.tap();
    await game.input.pressSequentially('C1 r');
    assert.equal(await game.input.inputValue(),'C1 r');
    assert.equal(await game.p.evaluate(()=>state()),'result');
    await replay(game,slug==='neon-racer' && width===844?'next':'again');
    await close(game);
    pass(slug,width,'prompt, accessible buttons',buttons.map(b=>b[0]).join('/'));
  }
  assert.deepEqual(rows(slug),expected);
}
try {
  web=await serve(['-m','http.server','','--bind','127.0.0.1']);
  browser=await chromium.launch({args:localArgs});
  for(const slug of selected) {
    // 分款啟停，避免加速多局觸發同 IP 每分鐘 30 次的限制。
    backend=await serve([join(copy,'server.py')],{ALLOWED_ORIGINS:web.url,DB_PATH:db});
    api=backend.url+'/games/api/';
    try { await check(slug); }
    catch(e) { console.error('FAIL',slug,e); process.exitCode=1; continue; }
    finally { backend.proc.kill(); await once(backend.proc,'exit'); }
    const game=await open(slug,true);
    await round(game);
    await game.input.fill('test');
    const failed=game.p.waitForEvent('requestfailed',r=>r.url()===api+'score');
    await game.p.getByText('送出分數').tap();
    await failed;
    await replay(game);
    game.errors=game.errors.filter(e=>!e.includes('ERR_CONNECTION_REFUSED'));
    await close(game,1);
    pass(slug,'backend down, replay');
  }
} finally { web?.proc.kill(); await browser?.close(); }
