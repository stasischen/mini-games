import { checkUnranked } from './score-one-board-b-test.mjs';
import { guard, localArgs, checkScore } from './score-network.mjs';
// npm install --no-save --no-package-lock playwright@1.65.2
// SCORE_API_DIR=/path/to/api node tools/score-batch-d-test.mjs
import { configure, active, single } from './score-config.mjs';
import { chromium } from 'playwright';
import assert from 'node:assert/strict';
import { spawn, execFileSync } from 'node:child_process';
import { cpSync, mkdtempSync } from 'node:fs';
import { tmpdir, homedir } from 'node:os';
import { join } from 'node:path';
import { once } from 'node:events';
import { createServer } from 'node:net';
import { setTimeout as sleep } from 'node:timers/promises';

const tmp = mkdtempSync(join(tmpdir(),'batch-d-'));
const saves = ['it-flies-v1','night-stall-v1','demolition-v1','moms-fridge-v1','crooked-gun-v1'];
const apiDir = join(tmp,'api'), config = join(apiDir,'games.json');
cpSync(process.env.SCORE_API_DIR || join(homedir(),'Dev/ops/games-site-social-20261226/work/api'),apiDir,{recursive:true});
const games=configure(config,["sea-survivor", "tower-defense", "breakout", "block-grid", "bubble-pop"]);
console.log('Evidence',tmp);
const pass = (...a) => console.log('PASS',...a);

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

// 只在 Playwright 回應內掛進遊戲閉包。走原本的開局、碰撞、計分、勝負及結算，不寫分數。
function play(slug,level,invalid=false,seed=17) {
  const random=Math.random;
  Math.random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  function fridge(){
    if(G.ph!=='play'||G.barge||G.wait>0||G.dealT>0||G.rot.length) return;
    let best=-Infinity,move;
    for(const [i,p] of G.tray.entries()) if(p){
      const v=variant(p.k,p.v);
      for(let y=0;y<=8-v.h;y++) for(let x=0;x<=8-v.w;x++){
        if(!canPut(p.k,p.v,x,y)) continue;
        const rows=putRows(rowsNow(),maskOf(p),x,y);
        let value=0;
        for(let a=0;a<8;a++)for(let b=0;b<8;b++) if(rows[a]>>b&1){
          value-=10;
          if(!b || rows[a]>>(b-1)&1) value++;
          if(!a || rows[a-1]>>b&1) value++;
        }
        if(value>best){best=value;move=[i,x,y];}
      }
    }
    if(move) place('tray',...move);
    else {
      const i=G.tray.findIndex(Boolean);
      if(i<0) return;
      if(G.trash) toss('tray',i);
      else if(G.frz.includes(null)) store2('tray',i,G.frz.indexOf(null));
      else if(G.frz.some(anyPut)){
        for(let j=0;j<2;j++)for(let y=0;y<8;y++)for(let x=0;x<8;x++)if(place('frz',j,x,y))return;
      }
    }
  }
  try {
    newRun(level);
    let ticks=0;
    if(slug==='tower-defense'){
      for(let i=0;i<75;i++) step(.04); // three seconds before opening
      build(0,'sausage'); nextWave();
      paused=true; frame(.04); paused=false;
      SV.x2=1; frame(.04); ticks=2;
      if(Math.abs(G.t-3.08)>1e-7) throw Error('pause/speed '+G.t);
    }
    for(let i=0;i<16000 && mode!=='result';i++){
      if(slug==='sea-survivor'){
        if(mode==='level'){
          const order=['coil','racket','slipper','duster','amulet','fan','vacuum','soup','drink'];
          const ranks=G.cards.map(c=>c.t==='evo'?-1:order.includes(c.k)?order.indexOf(c.k):99);
          choose(invalid || level ? 0 : ranks.indexOf(Math.min(...ranks)));
        }
        if(!invalid && !level && i%4===0){
          callMom();
          let best=-Infinity;
          for(let dx=-1;dx<=1;dx++) for(let dy=-1;dy<=1;dy++){
            const x=G.p.x+44*dx,y=G.p.y+44*dy;
            if(x<35 || x>825 || y<80 || y>1080 || inItem(x,y,11)) continue;
            const dist=o=>Math.hypot(o.x-x,o.y-y);
            let score=-Math.hypot(x-430,y-560)/320;
            for(const b of G.bugs) score-=Math.max(0,115-dist(b))**2/1100;
            for(const d of G.drops) if(!d.mag) score+=160/(dist(d)+32);
            if(score>best){best=score; IN.x=dx; IN.y=dy;}
          }
        }
        fxTick(.04);
      }
      if(slug==='tower-defense'){
        if(!G.end) ticks++;
        if(!level && i%10===0){
          const spot=G.sp.find(s=>!s.k) || G.sp.find(s=>s.lv<3);
          if(spot && G.cash>=300){
            if(spot.k) upgrade(spot.i);
            else build(spot.i,G.L.st[Number('14355545545555'[spot.i])-1]);
          }
          for(const k of G.L.sk) if(!G.sk[k]) skill(k);
        }
        if(!G.armCd) grab(G.cust.find(c=>c.st==='walk'));
      }
      if(slug==='breakout'){
        launch();
        // 加速球的飛行，導向房間、頭目或落空，碰撞仍由 ballStep 處理。
        const b=G.balls[0],r=G.rooms.find(q=>q.st==='ok');
        if(b && !b.on && ['run','boss'].includes(G.phase)){
          if(invalid && (level===3 || G.py>0) || level===3 && G.py>=30) Object.assign(b,{x:30,y:FD.street,vy:420});
          else if(G.boss) Object.assign(b,{x:G.boss.x,y:FD.roof-30,vy:-420});
          else if(r) Object.assign(b,{x:rx(r)+CW/2,y:ry(r)+5,vy:-420});
          else Object.assign(b,{x:195,y:FD.pad-50,vy:-420});
        }
      }
      if(slug==='block-grid' && i%6===0) { if(invalid && !level && i===60) boom(); else fridge(); }
      if(slug==='bubble-pop'){
        if(G.ph==='out') more();
        if(G.ph==='play' && !G.cd && !G.shots.length && !G.newgun){
          const b=live().find(o=>!o.held && o.vis>.7);
          if(!invalid && b && G.w<(level===3?2:1)){
            const [x,y]=land(G.gun,b.x,b.y);
            G.rx=G.gun.k==='mir'?390+26*G.wind-b.x:2*b.x-x; G.ry=2*b.y-y;
          } else { G.rx=6; G.ry=Y.b0-44; }
          fire();
        }
      }
      step(.04);
    }
    if(mode!=='result') throw Error(JSON.stringify([slug,mode,G.phase,G.ph,G.py,G.day,G.score,G.w]));
    clock+=3;
    // 讓結算動畫走完，再從實際繪製的文字讀值。
    for(let i=0;i<4;i++){ UI=[]; frame(.8); }
    return {win:R.win,leak:R.leak,raw:slug==='tower-defense'?ticks*4:Math.round((slug==='block-grid'?G.time:G.t)*100)};
  } finally {Math.random=random;}
}

const web=await serve(), browser=await chromium.launch({args:localArgs});
async function open(slug,api,width=390,tutorial=false){
  const page=await browser.newPage({locale:'zh-TW',serviceWorkers:'block',viewport:{width,height:width===390?844:390},hasTouch:true,isMobile:true});
  await guard(page.context(),!api);
  page.setDefaultTimeout(5000);
  const errors=[],outside=[],posts=[];
  page.on('pageerror',e=>errors.push(e.message));
  page.on('console',m=>{if(m.type()==='error')errors.push(m.text());});
  page.on('request',r=>{
    if(new URL(r.url()).origin!==web.url)outside.push(r.url());
    if(r.method()==='POST')posts.push(r.postDataJSON());
  });
  await page.addInitScript(([api,key,tutorial])=>{
    if(api)window.__CABINET_TEST_API__=api;
    // 先放比實測更好的舊紀錄，誤送歷史最佳會與畫面不符。
    const old={
      'it-flies-v1':{best:{flat:{k:800,t:500}}},
      'night-stall-v1':{tut:+!tutorial,best:{alley:100000}},
      'demolition-v1':{win:{apt:10}},
      'moms-fridge-v1':{tut:{drag:!tutorial},best:{week:30}},
      'crooked-gun-v1':{best:{school:900}}
    };
    localStorage.setItem(key,JSON.stringify(old[key]));
    const draw=CanvasRenderingContext2D.prototype.fillText;
    window.lines=[];
    CanvasRenderingContext2D.prototype.fillText=function(s,...args){
      if(this.canvas.id==='game') lines.push(String(s));
      return draw.call(this,s,...args);
    };
  },[api,saves[Object.keys(games).indexOf(slug)],tutorial]);
  await page.route('**/game.js*',async route=>{
    const res=await route.fetch();
    const hook=`window.play=${play}; window.state=()=>mode;
      window.buttons=()=>UI.map(({id,x,y,w,h})=>({id,x:x*SC,y:y*SC,w:w*SC,h:h*SC}));`;
    await route.fulfill({response:res,body:(await res.text()).replace(/\}\)\(\);\s*$/,()=>hook+'})();')});
  });
  await page.goto(web.url+'/games/'+slug+'/');
  await page.evaluate(async()=>{await document.fonts.ready;const submit=GameCabinet.submit;
    window.calls=[]; GameCabinet.submit=(...args)=>{calls.push(args);return submit(...args);};});
  return {page,errors,outside,posts};
}
function readScore(slug,level,lines){
  const after=label=>{const i=lines.lastIndexOf(label);assert.ok(i>=0,label+JSON.stringify(lines));return lines[i+1];};
  const match=re=>lines.join('|').match(re).slice(1).map(Number);
  const endless=level===3;
  if(slug==='breakout'){
    if(endless)return parseInt(after('拆除面積'));
    const [m,s,t]=match(/施工時間\|(\d+) 分 (\d+)\.(\d) 秒/);return m*600+s*10+t;
  }
  if(slug==='block-grid')return endless?match(/吃了 (\d+) 口/)[0]:parseInt(after('撐了幾天'));
  return endless?match(/撐過 (\d+) 面牆/)[0]:Number(after('兌換券'));
}
async function round(page,slug,level=0,invalid=false){
  const seed=slug==='tower-defense' && !level ? (invalid?3:1) : level===2&&!invalid?({'block-grid':19,'bubble-pop':22}[slug]||17):17;
  const {win,text,leak,raw}=await page.evaluate(args=>{
    const result=play(...args);lines.length=0;
    return new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>resolve({...result,text:lines}))));
  },[slug,level,invalid,seed]);
  assert.equal(await page.evaluate(()=>state()),'result');
  if(slug==='block-grid'){
    const time=text.join('|').match(/(\d+\.\d{2}) 秒/);
    assert.ok(time,text.join('|'));
    assert.equal(Math.round(Number(time[1])*100),raw);
    if(level || invalid || text.includes('教學局不上榜')){
      if(invalid) assert.ok(!win);
      if(level || invalid) assert.ok(text.includes('平日晚上通關才上榜'));
      assert.equal(await page.locator('[data-game]').count(),0);
      assert.deepEqual(await page.evaluate(()=>calls),[]);
    }else assert.ok(win);
    return raw;
  }
  if(level && !invalid && single[slug]?.public==='main'){
    if(slug==='breakout' && level!==3) assert.ok(win);
    return checkUnranked(page,slug,Object.keys(games[slug])[level],await page.evaluate(()=>calls),text.join('|'));
  }
  if(single[slug]?.public==='best'){
    const sea=slug==='sea-survivor';
    if(level || invalid) {
      if(invalid) assert.ok(sea?!win:win && leak>0);
      assert.ok(text.includes(sea?'打倒三樓套房的頭目才會上榜':'小巷夜市全收通關才上榜'),text.join('|'));
      assert.equal(await page.locator('[data-game]').count(),0);
      assert.deepEqual(await page.evaluate(()=>calls),[]);
      return;
    }
    assert.ok(win && !leak,text.join('|'));
    if(text.includes('教學局不上榜')) return;
    const match=text.join('|').match(sea?/通關時間 (\d+\.\d{2}) 秒/:/全收通關 (\d+\.\d{2}) 秒/);
    assert.ok(match,text.join('|'));
    assert.equal(Math.round(Number(match[1])*100),raw);
    return raw;
  }
  if(invalid){
    assert.equal(await page.locator('[data-game]').count(),0);
    assert.ok(!win);
    if(slug==='breakout')assert.equal(parseInt(text[text.lastIndexOf('拆除面積')+1])>0,level===0);
    return;
  }
  if(level!==3 && ['block-grid','breakout'].includes(slug))assert.ok(win,slug+level);
  return readScore(slug,level,text);
}
async function replay(page){
  const boxes=await page.evaluate(()=>buttons());
  const form=await page.locator('form').count() ? await page.locator('form').boundingBox() : null;
  for(const b of boxes){
    if(form)assert.ok(b.y>=form.y+form.height || b.x+b.w<=form.x || b.x>=form.x+form.width,b.id);
    assert.equal(await page.evaluate(b=>document.elementFromPoint(b.x+b.w/2,b.y+b.h/2)?.id,b),'game',b.id);
  }
  const b=boxes.find(b=>b.id==='again');
  await page.touchscreen.tap(b.x+b.w/2,b.y+b.h/2);
  await page.waitForFunction(()=>state()==='play');
  assert.equal(await page.locator('form').count(),0);
}
async function check(slug){
  const db=join(tmp,slug+'.db'),server=await serve({DB_PATH:db,ALLOWED_ORIGINS:web.url});
  const api=server.url+'/games/api/';
  const rows=()=>JSON.parse(execFileSync('python3',['-c',
    'import sqlite3,sys,json;print(json.dumps(sqlite3.connect(sys.argv[1]).execute("SELECT slug,board,score FROM scores ORDER BY id").fetchall()))',db]));
  try{
    const off=await open(slug);
    const keys=()=>off.page.evaluate(()=>Object.keys(localStorage));
    const before=await keys();
    await round(off.page,slug);
    assert.deepEqual(await keys(),before);
    assert.equal(await off.page.locator('[data-game]').count(),0);
    assert.deepEqual(off.outside,[]);assert.deepEqual(off.errors,[]);
    await off.page.close();pass(slug,'off: external=0 prompt=0 newKeys=0 errors=0');
    if(['block-grid','tower-defense'].includes(slug)){
      const {page,posts,errors}=await open(slug,api,390,true);
      await round(page,slug);
      assert.deepEqual(await page.evaluate(()=>calls),[]);
      assert.equal(await page.locator('[data-game]').count(),0);
      assert.deepEqual([...errors,...posts],[]);
      await page.close();
      pass(slug,'tutorial no submission');
    }
    const expected=[];
    if(single[slug]){
      for(const level of single[slug].public==='best'?[0,1,2,3]:[1,2,3]){
        const {page,errors,posts}=await open(slug,api);
        await round(page,slug,level,!level);
        assert.deepEqual([...errors,...posts],[]);
        await page.close();
        pass(slug,level?'other stage '+level:'ineligible','no submission or prompt');
      }
    }
    for(const [level,board] of Object.keys(active[slug]).entries()){
      const {page,posts,errors}=await open(slug,api);
      const score=await round(page,slug,level);
      const input=page.locator('input');
      assert.equal(await input.evaluate(e=>e.matches(':focus')),false);
      await input.tap();
      await input.fill('Tester');
      await input.press('Enter');
      await page.getByText(/本週第/).waitFor();
      assert.deepEqual(await page.evaluate(()=>calls),[[slug,score,{board}]]);
      assert.equal(posts.length,1);assert.deepEqual(errors,[]);
      expected.push([slug,board,score]);assert.deepEqual(rows(),expected);
      const worse=score+(games[slug][board].higher?-1:1);
      checkScore({slug,board,score:worse});
      const res=await fetch(api+'score',{method:'POST',headers:{Origin:web.url,'Content-Type':'application/json'},
        body:JSON.stringify({...posts[0],score:worse})});
      assert.ok(res.ok,await res.text());
      expected.push([slug,board,worse]);assert.deepEqual(rows(),expected);
      const result=await (await fetch(api+'scores?slug='+slug+'&period=all&board='+board,{headers:{Origin:web.url}})).json();
      assert.deepEqual(result.scores.map(r=>r.score),[score]);
      await page.close();pass(slug,board,'canvas=DB',score,'once, worse kept out',worse);
    }
    for(const level of ({breakout:[0,3],'block-grid':[2],'bubble-pop':[0,3]}[slug]||[])){
      const {page,posts,errors}=await open(slug,api);
      await round(page,slug,level,true);
      assert.deepEqual(await page.evaluate(()=>calls),[]);assert.deepEqual(posts,[]);
      assert.deepEqual(errors,[]);assert.deepEqual(rows(),expected);await page.close();pass(slug,'invalid level index',level,'no submit');
    }
    for(const width of [390,844]){
      const {page,errors,posts}=await open(slug,api,width);
      await round(page,slug);
      await page.locator('input').tap();
      await page.locator('input').fill('Test');
      await page.keyboard.press('Space');
      assert.equal(await page.evaluate(()=>state()),'result');
      await page.locator('form').waitFor();
      await page.screenshot({path:join(tmp,slug+'-'+width+'.png')});
      await replay(page);assert.deepEqual(errors,[]);assert.deepEqual(posts,[]);
      await page.close();pass(slug,width,'prompt, buttons, touch replay');
    }
  }finally{await server.stop();}
  const {page,errors}=await open(slug,api);
  await page.evaluate(()=>localStorage.setItem('score:name','Tester'));
  const failed=page.waitForEvent('requestfailed',r=>r.url()===api+'score');
  await round(page,slug);await failed;await replay(page);
  assert.deepEqual(errors.filter(e=>!e.includes('ERR_CONNECTION_REFUSED')),[]);
  await page.close();pass(slug,'backend stopped, result + replay');
}
try{
  for(const slug of process.argv.length>2?process.argv.slice(2):Object.keys(games)){
    try{await check(slug);}catch(e){console.error('FAIL',slug,e);process.exitCode=1;}
  }
}finally{await browser.close();await web.stop();}
