// Run via node tools/score-all-test.mjs scooter (holds the shared browser lock).
import {homedir,tmpdir} from 'node:os';
import {join} from 'node:path';
import {configure} from './score-config.mjs';
import {chromium} from 'playwright';
import {spawn,execFileSync} from 'node:child_process';
import {once} from 'node:events';
import {mkdirSync,copyFileSync,mkdtempSync} from 'node:fs';
import assert from 'node:assert/strict';
import {guard,localArgs} from './score-network.mjs';
const server=spawn('python3',['-u','-m','http.server','0','--bind','127.0.0.1'],{stdio:['ignore','pipe','ignore']});
const slug='grandpa-scooter';
const posts=[], errors=[];
let browser,api;
try {
  const [line]=await once(server.stdout,'data');
  const origin='http://127.0.0.1:'+String(line).match(/port (\d+)/)[1];
  const src=process.env.SCORE_API_DIR || join(homedir(),'Dev/ops/games-site-social-20261226/work/api');
  const tmp=mkdtempSync(join(tmpdir(),'score-scooter-'));
  for(const f of ['games.json','server.py']) copyFileSync(join(src,f),join(tmp,f));
  configure(join(tmp,'games.json'),[slug]);
  api=spawn('python3',['-u',join(tmp,'server.py')],{stdio:['ignore','pipe','inherit'],
    env:{...process.env,DB_PATH:join(tmp,'scores.sqlite'),PORT:'0',ALLOWED_ORIGINS:origin}});
  const [ready]=await once(api.stdout,'data');
  const target='http://127.0.0.1:'+String(ready).match(/ready (\d+)/)[1]+'/games/api/';
  browser=await chromium.launch({channel:'chrome',args:localArgs});
  const page=await browser.newPage({locale:'zh-TW',viewport:{width:390,height:844},hasTouch:true,serviceWorkers:'block'});
  await guard(page.context());
  page.on('pageerror',e=>errors.push(e.message));
  await page.route('**/*',route=>{
    const r=route.request();
    if(new URL(r.url()).origin!==origin && r.url()!==target+'score'){ errors.push(r.url()); return route.abort(); }
    if(r.method()==='POST'){
      const {slug,score,board}=r.postDataJSON();
      posts.push([slug,score,board]);
      if(posts.length===2) return route.fulfill({status:503,json:{}});
    }
    return route.continue();
  });
  await page.addInitScript(target=>{
    window.__CABINET_TEST_API__=target;
    localStorage.setItem('gs-q','2');
    localStorage.setItem('gs-far','999');
    let now=0,frame;
    const raf=window.requestAnimationFrame.bind(window);
    window.requestAnimationFrame=f=>f.name==='frame' ? (frame=f,1) : raf(f);
    window.run=(hz,until,limit=60)=>{
      const render=G.view.frame;
      G.view.frame=()=>{};
      try {
        for(let i=0;i<hz*limit && !until();i++) frame(now+=1000/hz);
        if(!until()) throw Error('timeout '+G.api.state);
      } finally { G.view.frame=render; }
      frame(now+=1000/hz);
    };
  },target);
  await page.goto(origin+'/games/'+slug+'/');
  await page.evaluate(async()=>{
    await G.ready;
    if(G.bootErr) throw G.bootErr;
    const end=G.Ride.prototype.end;
    G.Ride.prototype.end=function(reason){
      if(!this.over) this.observed=this.maxX;
      end.call(this,reason);
    };
    window.calls=[];
    const submit=GameCabinet.submit;
    GameCabinet.submit=(s,n,o)=>{calls.push([s,n,o.board]);return window.pending=submit(s,n,o)};
    G.FREE.seed=66;
    run(30,()=>true);
  });
  await page.locator('#load').waitFor({state:'hidden'});
  const tap=async id=>page.touchscreen.tap(...await page.evaluate(id=>{
    const b=G.hud.btn.find(b=>b.id===id);
    return [b.x+b.w/2,b.y+b.h/2];
  },id));
  await tap('free');
  await page.evaluate(()=>run(30,()=>!G.api.wipe && G.api.state==='build'));
  await tap('ride');
  mkdirSync('test-results',{recursive:true});
  for(const [i,hz] of [30,60,120].entries()){
    const result=await page.evaluate(hz=>{
      const A=G.api;
      run(hz,()=>!A.wipe && A.sh?.t>0.5);
      return [A.R.over,A.R.observed,A.R.endCm,A.R.maxX,A.sh.big,A.sh.board,A.save.far,calls];
    },hz);
    console.log(hz,result);
    const [reason,x,cm,slide,big,label,far,calls]=result;
    assert.equal(reason,'crash');
    assert.equal(cm,Math.round(x*100));
    assert.equal(cm,9048);
    assert(slide>x+1 && big.includes('92'));
    assert.equal(label,'這趟最遠 90.48 公尺');
    assert.equal(far,999);
    assert.deepEqual(calls,Array(i+1).fill([slug,cm,'main']));
    if(!i){
      for(const [width,height] of [[390,844],[844,390],[360,740],[740,360]]){
        await page.setViewportSize({width,height});
        await page.evaluate(()=>{dispatchEvent(new Event('resize'));run(30,()=>true)});
        const box=await page.locator('[data-game] form').boundingBox();
        const buttons=await page.evaluate(()=>G.hud.btn.map(({id,x,y,w,h})=>({id,x,y,w,h})));
        assert.equal(buttons.length,3);
        console.log(width,'form bottom',box.y+box.height,'buttons top',Math.min(...buttons.map(b=>b.y)));
        for(const b of buttons) assert(b.y>=box.y+box.height && b.y+b.h<=height && b.x>=0 && b.x+b.w<=width);
        await page.screenshot({path:'test-results/scooter-'+width+'.png'});
      }
      await page.locator('[data-game] input').fill('Tester');
      const send=await page.locator('[data-game] button[type=submit]').boundingBox();
      await page.touchscreen.tap(send.x+10,send.y+10);
    }
    await page.evaluate(()=>window.pending);
    assert.equal(await page.evaluate(()=>localStorage.getItem('score:name')),'Tester');
    if(i<2) await tap('again');
  }
  assert.equal(await page.locator('[data-game] form').count(),0);
  assert.deepEqual(posts,Array(3).fill([slug,9048,'main']));
  const saved=execFileSync('python3',['-c',
    'import sqlite3,sys,json; print(json.dumps(sqlite3.connect(sys.argv[1]).execute("SELECT slug,score,board FROM scores").fetchall()))',
    join(tmp,'scores.sqlite')],{encoding:'utf8'});
  assert.deepEqual(JSON.parse(saved),[posts[0],posts[2]]);
  // The shared toast uses wall time. Let it close before accelerating into other modes.
  await page.waitForFunction(()=>!document.querySelector('[data-game]'));
  const extra=await page.evaluate(()=>{
    const A=G.api, finish=()=>run(20,()=>!A.wipe && A.sh?.t>0.45);
    GameCabinet.submit=(s,n,o)=>{calls.push([s,n,o.board]);throw Error('unavailable')};
    for(const m of [0,1340.01,0.01,1340,496.567]){
      A.ride(); A.R.maxX=m; A.R.end('crash'); A.R.end('pit'); finish();
    }
    const sample=A.sh.board;
    const notes=[];
    for(const L of G.LEVELS){
      A.enter(L); A.ride(); A.R.end('crash'); finish();
      notes.push(A.sh.board);
    }
    return {sample,notes,calls:calls.slice(3)};
  });
  assert.deepEqual(extra.calls,[1,134000,49657].map(n=>[slug,n,'main']));
  assert.equal(extra.sample,'這趟最遠 496.57 公尺');
  assert.equal(extra.notes.length,6);
  assert(extra.notes.every(s=>s.includes('不上榜')));
  await page.evaluate(()=>{G.api.enter(G.LEVELS[1]);G.api.ride();G.api.R.end('crash');run(20,()=>G.api.sh?.t>0.5)});
  await tap('help');
  await page.evaluate(()=>run(20,()=>!G.api.wipe && G.api.state==='build'));
  await tap('ride');
  const check=await page.evaluate(()=>{
    run(20,()=>!G.api.wipe && G.api.sh?.t>0.5,120);
    return [G.api.state,G.api.sh.board,calls.length];
  });
  console.log('grandpa',check);
  assert.equal(check[0],'check');
  assert.match(check[1],/驗車只影響/);
  assert.equal(check[2],6);
  await page.screenshot({path:'test-results/scooter-inspection.png'});
  const success=await page.evaluate(()=>{
    const A=G.api;
    A.enter(G.LEVELS[0]); A.ride(); A.R.end('win');
    run(20,()=>A.sh?.t>0.5);
    return [A.sh.board,calls.length];
  });
  assert.match(success[0],/不上榜/);
  assert.equal(success[1],6);
  await page.screenshot({path:'test-results/scooter-trip.png'});
  await page.route('**/score-client.js*',route=>route.abort());
  await page.reload();
  await page.evaluate(async()=>{
    await G.ready;
    G.api.enter(G.FREE); G.api.ride(); G.api.R.maxX=10; G.api.R.end('crash');
    run(20,()=>G.api.sh?.t>0.5);
  });
  assert(await page.locator('#err').isHidden());
  await tap('again');
  await page.evaluate(()=>run(20,()=>G.api.state==='ride' && !G.api.R.over));
  assert.deepEqual(errors,[]);
  console.log('PASS',posts);
} finally { await browser?.close(); api?.kill(); server.kill(); }
