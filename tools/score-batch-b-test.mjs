import { checkUnranked } from './score-one-board-b-test.mjs';
import { guard, localArgs } from './score-network.mjs';
import { configure, single, active } from './score-config.mjs';
// node tools/score-batch-b-test.mjs [slug ...]  (Playwright 1.65.2)
import assert from 'node:assert/strict';
import { spawn, execFileSync } from 'node:child_process';
import { cpSync, mkdtempSync } from 'node:fs';
import { tmpdir, homedir } from 'node:os';
import { join } from 'node:path';
import { once } from 'node:events';
import { createServer } from 'node:net';
import { setTimeout as sleep } from 'node:timers/promises';
import { createRequire } from 'node:module';

const work=process.env.SCORE_WORK || join(homedir(),'Dev/ops/games-site-social-20261226/work');
const require=createRequire(import.meta.url);
const {chromium}=require(require.resolve('playwright',{paths:[process.cwd(),work]}));
const tmp=mkdtempSync(join(tmpdir(),'score-b-')),db=join(tmp,'scores.db');
console.log('Evidence',tmp);
cpSync(join(work,'api'),join(tmp,'api'),{recursive:true});
const config=join(tmp,'api/games.json');
const games=configure(config,["ice-cream-stacker", "mario-like", "rhythm-memory", "pet-care", "piano"]);
const selected=process.argv.length>2?process.argv.slice(2):Object.keys(games);
const pass=(...a)=>console.log('PASS',...a);
async function serve(args, env={}) {
  const sock = createServer().listen(0,'127.0.0.1');
  await once(sock,'listening');
  const port = sock.address().port, url = 'http://127.0.0.1:'+port;
  sock.close();
  const proc = spawn('python3',args.map(x=>x || String(port)), {
    env:{...process.env,PORT:String(port),...env},stdio:'ignore'
  });
  for(let n=0;n<100 && proc.exitCode===null;n++) {
    try { await fetch(url,{headers:{Connection:"close"}}); return {proc,url}; } catch { await sleep(50); }
  }
  proc.kill();
  throw Error('Server failed '+args[0]);
}

// Only injected into the browser response. Drive the original update loop, never finish() or score fields.
function rig(slug) {
  window.state=()=>mode;
  window.button=id=>{
    const b=UI.find(b=>b.id===id);
    return b && [SC*(b.x+b.w/2),SC*(b.y+b.h/2)];
  };
  window.round=({level,diff,style})=>{
    // Reproducible reachable courses, including two different returns home.
    let seed=93;
    if(slug==='mario-like' && style!=='fail') seed=(style==='slow'?[1,9,1,2]:[8,22,10,1])[level];
    if(slug==='ice-cream-stacker' && level===3) seed=1;
    const course=seed,random=Math.random;
    Math.random=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296);
    const slow=style==='slow',fail=style==='fail';
    try {
      if(slug==='rhythm-memory') start(level);
      else newRun(level,diff);
      UI=[]; frame(.016);
      if(slug==='mario-like') seed=course; // Drawing the first frame may populate random scenery caches.
      for(let i=0;i<15000 && mode==='play';i++) {
        if(slug==='piano') {
          if(!fail && (!S.L.hell || (!slow && S.t<7)) && !S.over && !S.win) {
            for(let j=S.ni;j<S.notes.length;j++) {
              const n=S.notes[j];
              if(n.t>vt()-(slow ? .09 : 0)) break;
              if(n.st || n.k==='baby') continue;
              laneDown(n.l);
              if(!S.lane[n.l].hold) laneUp(n.l);
            }
          }
        } else if(slug==='ice-cream-stacker' && G.cur && (slow ? !G.cups : G.t<25)) {
          const o=G.cur.o;
          const next=G.it.filter(a=>!a.h && wants(a.k,o)).sort((a,b)=>b.y-a.y)[0];
          G.tx=next?.x ?? 88;
          if(judge(G.cup,o).E<=1) send(true);
          if(G.ph==='shake') shakeMove(i%2?70:-70);
        } else if(slug==='mario-like' && !fail && !G.st.loop) {
          if(G.ring) phone(true);
          if(G.talk || G.phase==='dash' || (G.p.gr && groundAt(G.p.x+55)==null)) {
            tapUp(); tapDown();
          }
        } else if(slug==='pet-care') {
          IN.hold=+(!slow && G.t<12 && !watched());
        } else if(slug==='rhythm-memory' && !slow && G.served<2) {
          if(G.call) callDone(G.call.ok);
          const k=G.slots.findIndex(c=>c && ['wait','say'].includes(c.st));
          if(k>=0) {
            if(!G.tray.length && !G.pans.some(Boolean)) G.slots[k].items.forEach(f=>addFood(f));
            G.pans.forEach((p,j)=>{if(p && p.t>=p.T) tapPan(j)});
            if(!G.pans.some(Boolean)) give(k);
          }
        }
        step(.02);
      }
      if(mode!=='result') throw Error('no result '+mode);
      const lines=[], draw=ctx.fillText;
      ctx.fillText=function(...args){lines.push(String(args[0])); draw.apply(this,args)};
      try {
        for(let i=0;i<45;i++){ UI=[]; lines.length=0; frame(.05); }
      } finally {delete ctx.fillText}
      return {lines,home:R.home,win:R.win,raw:slug==='piano'?S.sc:null};
    } finally {Math.random=random}
  };
}

const keys={'ice-cream-stacker':'half-sugar-v1','mario-like':'laundry-v1','rhythm-memory':'breakfast-v1',
  'pet-care':'shop-cat-v1',piano:'alley-band-v1'};
let browser,web,backend,api;
async function open(slug,on,width=390,tutorial=false) {
  const p=await browser.newPage({locale:'zh-TW',serviceWorkers:'block',viewport:{width,height:width===390?844:390},hasTouch:true,isMobile:true});
  await guard(p.context(),!on);
  p.setDefaultTimeout(6000);
  const errors=[],posts=[];
  p.on('pageerror',e=>errors.push(e.message));
  p.on('console',m=>{if(m.type()==='error') errors.push(m.text())});
  p.on('request',r=>{
    if(!r.url().startsWith(web.url+'/') && !(on && r.url()===api+'score')) errors.push(r.url());
    if(r.method()==='POST') posts.push(r.url());
  });
  await p.addInitScript(({api,key,tutorial})=>{
    if(api) window.__CABINET_TEST_API__=api;
    if(!tutorial) localStorage.setItem(key,JSON.stringify({tut:3,open:5,stage:3,day:6,wins:1,sound:0,snd:0}));
    window.before=Object.keys(localStorage);
  },{api:on?api:null,key:keys[slug],tutorial});
  await p.route('**/game.js*',async route=>{
    const response=await route.fetch(),s=await response.text();
    const i=s.lastIndexOf('})();');
    assert.ok(i>0);
    await route.fulfill({response,body:s.slice(0,i)+'('+rig+')('+JSON.stringify(slug)+');'+s.slice(i)});
  });
  await p.goto(web.url+'/games/'+slug+'/');
  await p.evaluate(()=>{
    window.calls=[];
    const orig=GameCabinet.submit;
    GameCabinet.submit=(...args)=>{calls.push(args);return window.pending=orig(...args)};
  });
  return {p,errors,posts,slug,input:p.getByPlaceholder('暱稱（1–12 字）')};
}

async function play({p,slug},board=single[slug]?.public || 'main',style='fast') {
  const spec=games[slug][board];
  const tracks=['elise','nakasi','crossing','rain','piano','hell'];
  const [song,difficulty]=(board==='best'?'elise-normal':board).split('-');
  const level=slug==='piano'?tracks.indexOf(song):Object.keys(games[slug]).indexOf(board);
  const diff=['easy','normal','hard'].indexOf(difficulty);
  const {lines,home,win,raw}=await p.evaluate(o=>round(o),{level,diff,style});
  const calls=await p.evaluate(()=>window.calls.splice(0));
  if(single[slug]?.hidden.includes(board)) {
    if(slug==='ice-cream-stacker' || slug==='mario-like')
      return checkUnranked(p,slug,board,calls,lines.join('|'));
    assert.deepEqual(calls,[]);
    assert.equal(await p.locator('[data-game]').count(),0);
    return;
  }
  if(style==='fail') {
    assert.equal(await p.locator('[data-game] input').count(),0);
    assert.ok(slug==='piano'?!win:!home);
    assert.deepEqual(calls,[]);
    return;
  }
  const pattern=slug==='ice-cream-stacker'?/^\$(\d+)/:slug==='mario-like'?
    (level===3?/跑了 (\d+) 公尺/:/乾的 (\d+) 件/):spec.format==='time'?/撐了 (\d+) 秒/:
    slug==='rhythm-memory'?/合計 \$(\d+)/:slug==='pet-care'?/^([\d,]+) 元$/:
    /^演奏總分 (\d+) 分$/;
  const match=lines.map(s=>s.match(pattern)).filter(Boolean).at(-1);
  assert.ok(match,lines.join(' '));
  const score=Math.round(Number(match[1].replaceAll(',',''))*({seconds:100,tenths:10}[spec.format]||1));
  if(slug==='piano') {
    assert.ok(win);
    assert.equal(score,Math.round(raw));
    console.log('piano raw',raw);
  }
  assert.deepEqual(calls,[[slug,score,{board}]]);
  return score;
}

async function off(slug) {
  const a=await open(slug,false),{p,errors,posts}=a;
  const score=await play(a);
  assert.equal(await p.locator('[data-game]').count(),0);
  assert.ok(await p.evaluate(()=>JSON.stringify(before)===JSON.stringify(Object.keys(localStorage))));
  assert.deepEqual([...posts,...errors],[]);
  pass(slug,'off',score,'no external requests/UI/new keys/errors');
  await p.context().close();
}

const rows=slug=>JSON.parse(execFileSync('sqlite3',['-json',db,
  `SELECT board,score FROM scores WHERE slug='${slug}' ORDER BY id`],{encoding:'utf8'})||'[]');

async function startBackend() {
  backend=await serve([join(tmp,'api/server.py')],{ALLOWED_ORIGINS:web.url,DB_PATH:db});
  api=backend.url+'/games/api/';
}

async function enabled(slug) {
  if(slug!=='pet-care'){
    const {p,errors,posts}=await open(slug,true,390,true);
    const result=await p.evaluate(()=>round({level:0,diff:1,style:'fast'}));
    if(slug==='piano') assert.ok(result.win);
    if(slug==='mario-like') assert.ok(result.home);
    assert.deepEqual(await p.evaluate(()=>calls),[]);
    assert.equal(await p.locator('[data-game]').count(),0);
    assert.deepEqual([...errors,...posts],[]);
    await p.context().close();
    pass(slug,'tutorial no submission');
  }
  // Fresh device per board, same player for both attempts. Separate server per game for IP limits.
  const expected=[];
  if(single[slug]) {
    const a=await open(slug,true);
    for(const id of single[slug].hidden) {
      if(slug==='piano' && id==='main') continue; // same song and difficulty as best
      await play(a,id);
    }
    if(slug==='piano') await play(a,'best','fail');
    assert.deepEqual([...a.posts,...a.errors],[]);
    await a.p.context().close();
    pass(slug,'other stages and difficulties skipped');
  }
  for(const board of Object.keys(active[slug])) {
    const a=await open(slug,true),{p,errors,posts,input}=a;
    const first=await play(a,board);
    await input.tap();
    await input.pressSequentially('m1 r');
    await input.press('Enter');
    await p.evaluate(()=>window.pending);
    assert.equal(await p.evaluate(()=>state()),'result');
    expected.push({board,score:first});
    assert.deepEqual(rows(slug),expected);
    pass(slug,board,'screen = DB',first);
    const second=await play(a,board,'slow');
    await p.evaluate(()=>window.pending);
    expected.push({board,score:second});
    assert.deepEqual(rows(slug),expected);
    assert.ok(second<first,[first,second]);
    const result=await (await fetch(api+'scores?period=week&slug='+slug+'&board='+board)).json();
    assert.deepEqual(result.scores.map(r=>r.score),[first]);
    pass(slug,board,'worse',second,'weekly best',first);
    if(board==='main' && slug==='mario-like') {
      await play(a,board,'fail');
      assert.deepEqual(rows(slug),expected);
      pass(slug,'failed run skipped');
    }
    assert.deepEqual(posts,Array(2).fill(api+'score'));
    assert.deepEqual(errors,[]);
    await p.context().close();
  }
  pass(slug,'no duplicates/errors');
}

async function replay(slug,width,down=false,board=single[slug]?.public || 'main') {
  const a=await open(slug,true,width),{p,input,errors,posts}=a;
  await play(a,board);
  await input.waitFor();
  if(down) {
    await input.fill('test');
    const failed=p.waitForEvent('requestfailed',r=>r.url()===api+'score');
    await p.getByText('送出分數').tap();
    await failed;
    await p.evaluate(()=>window.pending);
  } else {
    await p.screenshot({path:join(tmp,slug+'-'+board+'-'+width+'.png')});
    assert.equal(await input.evaluate(el=>el.matches(':focus')),false);
    await input.tap({trial:true});
    const rect=await p.locator('form').boundingBox();
    const centers=await p.evaluate(()=>['again','nextL','nextst','next','title'].map(button).filter(Boolean));
    for(const [x,y] of centers) {
      assert.ok(x>0 && x<width && y>rect.y+rect.height && y<p.viewportSize().height);
    }
  }
  const xy=await p.evaluate(()=>button('again'));
  assert.ok(xy);
  await p.touchscreen.tap(...xy);
  await p.waitForFunction(()=>['play','note'].includes(state()));
  await input.waitFor({state:'detached'});
  assert.deepEqual(posts,down?[api+'score']:[]);
  assert.deepEqual(errors.filter(e=>!down || !e.includes('ERR_CONNECTION_REFUSED')),[]);
  pass(slug,board,down?'server down':width+' prompt open','tap replay');
  await p.context().close();
}

try {
  web=await serve(['-m','http.server','','--bind','127.0.0.1']);
  browser=await chromium.launch({args:localArgs});
  for(const slug of selected) {
    assert.ok(Object.hasOwn(games,slug));
    await startBackend();
    try {
      await off(slug);
      await enabled(slug);
      for(const w of [390,844]) await replay(slug,w);
      backend.proc.kill(); await once(backend.proc,'exit');
      await replay(slug,390,true);
    } catch(e) {console.error('FAIL',slug,e);process.exitCode=1}
    finally {backend.proc.kill()}
  }
} finally {backend?.proc.kill();web?.proc.kill();await browser?.close()}
