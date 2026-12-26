// npm install --no-save --no-package-lock playwright@1.65.2
// SCORE_SERVER=/path/to/api/server.py node tools/score-core-test.mjs
import { configure } from './score-config.mjs';
import { chromium } from 'playwright';
import assert from 'node:assert/strict';
import { spawn, execFileSync } from 'node:child_process';
import { mkdtempSync, readFileSync, cpSync } from 'node:fs';
import { tmpdir, homedir } from 'node:os';
import { join } from 'node:path';
import { once } from 'node:events';
import { createServer } from 'node:net';
import { setTimeout as sleep } from 'node:timers/promises';

const tmp = mkdtempSync(join(tmpdir(), 'score-core-')), db = join(tmp,'scores.db');
const source = process.env.SCORE_SERVER || join(homedir(),'Dev/ops/games-site-social-20261226/work/api/server.py');
const server=join(tmp,'api/server.py'), config=join(tmp,'api/games.json');
cpSync(join(source,'..'),join(tmp,'api'),{recursive:true});
const games = ['dog-run','garbage-truck','dinosaur-judge'];
configure(config,games);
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

// 用遊戲的更新迴圈加速，每局從起點玩到結算。只送操作，不指定成績或呼叫結算。
function play(style) {
  const g=window.__game || window.__g;
  if (window.__game) {
    for(let i=0;i<16000 && g.st!=='done';i++) {
      if(g.st==='run' && style!=='slow') {
        const food=g.foods.find(f=>f.on && f.s>g.s+4);
        if(food) g.steer(food.x);
      }
      if(g.st==='push' && i%5===0) g.tapPush();
      g.update(.035);
    }
    g.update(.035); g.render();
    return g.st;
  }
  if (g.tr) {
    const random=Math.random;
    try {
      for(let i=0;i<6000 && g.mode!=='res';i++) {
        if(g.mode==='run') {
          if(style==='fast') g.btn(true);
          // 提早讓車抵達停靠站，仍由遊戲倒數、開走並判定逾時。
          if(style==='D' && !g.arr) g.tS=g.tr.sec.stop+7;
        }
        if(g.mode==='fin') {
          if(g.fin.t>.68) g.tap();
          // 第二局起，非 S 完賽有 14% 機率抽到 W。
          Math.random=()=>style==='W' ? .05 : .5;
        }
        g.update(.04);
      }
    } finally { Math.random=random; }
    for(let i=0;i<50;i++) g.update(.04);
    g.render();
    return g.res?.k;
  }
  for(let i=0;i<25000 && g.mode!=='final';i++) {
    if(['card','news','title','power','fail'].includes(g.mode)) {
      g.hud.draw(g,.05); g.key(' ');
    } else if(g.mode==='verdict') {
      const best=g.C.v.findIndex(v=>v[3]===3);
      g.key(String(style==='slow' ? (best+1)%3+1 : best+1 || 1));
    } else if(g.mode==='debate') {
      const k=g.boards.filter(n=>n.ph<2 && n.t>.2)
        .sort((a,b)=>b.t/b.hold-a.t/a.hold).findIndex(n=>n.e.L);
      if(k>=0) g.key(String(k+1));
    } else if(['riot','rally'].includes(g.mode)) g.key(' ');
    g.update(.05);
  }
  // 等到結算報紙轉正再讀畫面與點按重玩。
  for(let i=0;i<30 && g.mode==='final' && g.mt<1;i++) g.update(.05);
  g.render();
  return g.ci===10 && g.mode;
}

async function round(p,slug,style='fast') {
  const end=await p.evaluate(play,style);
  if(['D','W'].includes(style)) { assert.equal(end,style); return; }
  assert.match(end||'',/^(done|final|[SABC])$/);
  if(slug==='dog-run') await p.locator('#result').waitFor();
  const screen=await p.evaluate(()=>{
    if(window.__game) return document.querySelector('#stats').textContent;
    // 讀取真正畫到 HUD 的文字，重繪也不應觸發第二次送分。
    const g=window.__g, ctx=document.querySelector('#hud').getContext('2d');
    const lines=[], draw=ctx.fillText;
    ctx.fillText=function(...args){lines.push(String(args[0]));draw.apply(this,args)};
    try {
      for(let i=0;i<3;i++) {
        g.update(.04);
        if(g.tr) {g.hud.dirty=1;g.hud.draw()} else g.hud.draw(g,.04);
      }
    } finally { delete ctx.fillText; }
    return lines.join(' ');
  });
  const match=screen.match(/吃了 (\d+)|([\d.]+) 秒|總分 (\d+)/);
  assert.ok(match,screen.slice(0,350));
  const score=match[2]?Math.round(+match[2]*100):Number(match[1]||match[3]);
  assert.deepEqual(await p.evaluate(()=>calls.splice(0)),[[slug,score]]);
  return score;
}

async function again(p,slug) {
  if(slug==='dog-run') await p.locator('#again').tap();
  else {
    const b=await p.evaluate(()=>{
      const h=window.__g.hud, b=h.B?.again || h.b.find(b=>b.id==='again');
      return [b.x+b.w/2,b.y+b.h/2];
    });
    await p.touchscreen.tap(...b);
  }
  await p.waitForFunction(()=>window.__game ? __game.st==='run' : !['res','final'].includes(__g.mode));
  await p.locator('form').waitFor({state:'detached'});
}

const rows=slug=>JSON.parse(execFileSync('sqlite3',['-json',db,
  `SELECT board,score FROM scores WHERE slug='${slug}' ORDER BY id`],{encoding:'utf8'})||'[]').map(r=>{assert.equal(r.board,'main');return r.score});
let browser,web,backend,api;
// 保留真實頁面來源，僅以本機程式和攔截回應測試，不連外。
async function overrides() {
  const source=readFileSync(new URL('../score-client.js',import.meta.url),'utf8');
  const published='https://stasischen.github.io', remote='http://scores.invalid/api/';
  const official='https://microphonetw.duckdns.org/games/api/score';
  const cases=[
    [published,api], [published,remote], [web.url,remote],
    [web.url,'http://127.0.0.1.evil.com/'], [web.url,'http://localhost@evil.com/'],
    [web.url,'not a URL'], [web.url,'https://localhost/'], ['https://localhost',api],
    ['http://example.invalid',api], ['http://localhost','http://[::1]/api/',true],
    ['http://[::1]','http://localhost/api/',true], [web.url,api,true]
  ];
  for(const [origin,value,allowed] of cases) {
    for(const enabled of allowed ? [false] : [false,true]) {
      const page=await browser.newPage();
      const base=origin+'/mini-games/', requests=[], errors=[];
      page.on('pageerror',e=>errors.push(e.message));
      await page.addInitScript(v=>{window.__CABINET_TEST_API__=v},value);
      await page.route('**/*',route=>{
        const req=route.request();
        if(req.url()===base) return route.fulfill({contentType:'text/html',
          body:'<!doctype html><meta charset="utf-8"><body><script src="score-client.js"></script>'});
        if(req.url()===base+'score-client.js') return route.fulfill({contentType:'text/javascript',
          body:enabled ? source.replace('const ENABLED = false','const ENABLED = true') : source});
        requests.push([req.method(),req.url()]);
        return route.fulfill({json:{week:1},headers:{'Access-Control-Allow-Origin':'*'}});
      });
      await page.goto(base);
      const expected=allowed ? value+'score' : enabled ? official : null;
      await page.evaluate(()=>{window.pending=GameCabinet.submit('dog-run',42)});
      assert.equal(await page.locator('form').count(),expected ? 1 : 0);
      if(expected) {
        await page.locator('input').fill('test');
        await page.getByText('送出分數').click();
      }
      await page.evaluate(()=>window.pending);
      if(!expected) {
        assert.equal(await page.locator('[data-game]').count(),0);
        assert.deepEqual(await page.evaluate(()=>Object.keys(localStorage)),[]);
      }
      assert.deepEqual(errors,[]);
      assert.deepEqual(requests,expected ? [['POST',expected]] : []);
      await page.context().close();
    }
    pass('override',origin,value,allowed ? 'local POST' : 'off: no UI/keys/requests, on: official only');
  }
}

async function open(slug,on) {
  const p=await browser.newPage({viewport:{width:390,height:844},hasTouch:true,isMobile:true});
  p.setDefaultTimeout(45000);
  const errors=[],posts=[];
  p.on('pageerror',e=>errors.push(e.message));
  p.on('console',m=>{if(m.type()==='error') errors.push(m.text())});
  p.on('request',r=>{
    if(/^https?:/.test(r.url()) && new URL(r.url()).origin!==web.url && !(on && r.url()===api+'score')) errors.push(r.url());
    if(r.method()==='POST') posts.push(r.url());
  });
  await p.addInitScript(({api,slug})=>{
    if(api) window.__CABINET_TEST_API__=api;
    // 保留遊戲既有存檔鍵，確認結算沒有增加其他鍵。
    const keys={'dog-run':['wangwang3d-best'],'garbage-truck':['gtruck_best','gtruck_rank','gtruck_plays'],
      'dinosaur-judge':['dinojudge_best','dinojudge_run']}[slug];
    for(const k of keys) localStorage.setItem(k,'');
    window.before=Object.keys(localStorage).sort();
    window.__manual=true;
  },{api:on?api:null,slug});
  await p.goto(web.url+'/games/'+slug+'/');
  await p.waitForFunction(()=>window.__game?.st==='title'||(window.__g && document.querySelector('#load.off')));
  await p.evaluate(()=>{
    window.calls=[];
    const orig=GameCabinet.submit;
    GameCabinet.submit=(...args)=>{calls.push(args);return window.pending=orig(...args)};
  });
  if(slug==='dog-run') await p.locator('#go').tap();
  else await p.keyboard.press('Enter');
  return {p,errors,posts};
}

async function disabled(slug) {
  const {p,errors,posts}=await open(slug,false);
  const score=await round(p,slug);
  assert.equal(await p.locator('[data-game]').count(),0);
  assert.deepEqual(await p.evaluate(()=>Object.keys(localStorage).sort()),await p.evaluate(()=>before));
  assert.deepEqual([...posts,...errors],[]);
  pass(slug,'off',score,'no requests/UI/new keys/errors');
  await p.waitForFunction(async()=>navigator.serviceWorker.controller &&
    await caches.match(location.href) && await caches.match('/score-client.js'));
  await p.context().setOffline(true);
  const res=p.waitForResponse(r=>r.url().endsWith('/score-client.js'));
  await p.reload();
  assert.ok((await res).fromServiceWorker());
  await p.waitForFunction(()=>window.GameCabinet && (window.__game?.st==='title'||window.__g?.mode==='title'));
  assert.deepEqual(errors,[]);
  pass(slug,'offline title + cached client');
  await p.context().close();
}

async function enabled(slug) {
  const {p,errors,posts}=await open(slug,true);
  const first=await round(p,slug);
  const input=p.getByPlaceholder('暱稱（1–12 字）');
  await input.waitFor();
  await input.tap();
  await input.pressSequentially('m1 r');
  await input.press('Enter');
  await p.getByText('本週第 1 名').waitFor();
  assert.deepEqual(rows(slug),[first]);
  pass(slug,'rank 1, screen = DB',first);
  await again(p,slug);
  const second=await round(p,slug,'slow');
  await p.evaluate(()=>window.pending);
  assert.deepEqual(rows(slug),[first,second]);
  assert.ok(slug==='garbage-truck'?second>first:second<first,[first,second]);
  const board=await (await fetch(api+'scores?period=week&slug='+slug)).json();
  assert.deepEqual(board.scores.map(r=>r.score),[first]);
  pass(slug,'worse accepted',second,'weekly best',first);
  if(slug==='garbage-truck') for(const style of ['D','W']) {
    await again(p,slug); await round(p,slug,style);
    assert.deepEqual(await p.evaluate(()=>calls),[]);
    pass(slug,style,'no submit');
  }
  await p.evaluate(()=>localStorage.removeItem('score:name'));
  for(const [width,height] of [[390,844],[844,390]]) {
    if(width===390) await again(p,slug);
    await p.setViewportSize({width,height});
    await round(p,slug);
    await input.waitFor();
    await p.screenshot({path:join(tmp,slug+'-'+width+'.png')});
    await again(p,slug);
    pass(slug,width,height,'replay with prompt open');
  }
  await round(p,slug);
  await p.getByText('不用了').tap();
  await input.waitFor({state:'detached'});
  await again(p,slug);
  assert.deepEqual(posts,[api+'score',api+'score']);
  assert.deepEqual(rows(slug),[first,second]);
  assert.deepEqual(errors,[]);
  pass(slug,'skip + replay, no duplicates/errors');
  await p.context().close();
}

try {
  web=await serve(['-m','http.server','','--bind','127.0.0.1']);
  backend=await serve([server],{ALLOWED_ORIGINS:web.url,DB_PATH:db});
  api=backend.url+'/games/api/';
  // Mac 上使用 Metal，避免三款 3D 遊戲和其他測試爭用 CPU 繪圖。
  const args=process.platform==='darwin' ? ['--enable-gpu','--use-angle=metal'] : ['--enable-unsafe-swiftshader'];
  browser=await chromium.launch({args});
  await overrides();
  for(const slug of selected) {
    await disabled(slug);
    await enabled(slug);
  }
  backend.proc.kill(); await once(backend.proc,'exit');
  for(const slug of selected) {
    const {p,errors}=await open(slug,true);
    await round(p,slug);
    await p.locator('input').fill('test');
    const failed=p.waitForEvent('requestfailed',r=>r.url()===api+'score');
    await p.getByText('送出分數').tap();
    await failed;
    await again(p,slug);
    assert.deepEqual(errors.filter(e=>!e.includes('ERR_CONNECTION_REFUSED')),[]);
    pass(slug,'server down, replay');
    await p.context().close();
  }
} catch(e) { console.error('FAIL',e); process.exitCode=1; }
finally { backend?.proc.kill(); web?.proc.kill(); await browser?.close(); }
