import '../../../tools/test-lock.mjs';
import assert from 'node:assert/strict';
import { chromium } from 'playwright';
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { mkdir } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { setup, ready } from './i18n-scenes.mjs';
const root=fileURLToPath(new URL('../../../',import.meta.url));
const server=spawn('python3',['-u','-m','http.server','0','--bind','127.0.0.1','--directory',root],{stdio:['ignore','pipe','ignore']});
const [line]=await once(server.stdout,'data');
const url='http://127.0.0.1:'+String(line).match(/port (\d+)/)[1]+'/games/dragon-king-shrimp/';
const browser=await chromium.launch({args:['--enable-unsafe-swiftshader','--mute-audio']});
try {
  await mkdir(root+'test-results/stage-practice',{recursive:true});
  for(const [width,height,lang] of [[390,844,'zh-Hant'],[1280,800,'en']]){
    const page=await browser.newPage({viewport:{width,height},hasTouch:width===390,serviceWorkers:'block'});
    const errors=[];page.on('pageerror',e=>errors.push(e.message));
    await page.addInitScript(()=>{
      let ms=0,id=0,seed=17;const q=new Map();
      Math.random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
      performance.now=()=>ms;Date.now=()=>1700000000000+ms;
      window.requestAnimationFrame=fn=>{q.set(++id,fn);return id;};window.cancelAnimationFrame=i=>q.delete(i);
      window.advance=n=>{for(let i=0;i<n;i++){ms+=50;const batch=[...q.values()];q.clear();batch.forEach(fn=>fn(ms));}};
      localStorage.setItem('dk-best-easy','123.4');localStorage.setItem('dk-best-normal','88');
      window.scores=[];window.GameCabinet={submit(...args){scores.push(args)}};
    });
    await setup(page);
    await page.route('**/score-client.js*',r=>r.fulfill({contentType:'text/javascript',body:''}));
    await page.goto(url+'?lang='+lang);await ready(page);
    const click=async selector=>{if(width===390)await page.locator(selector).tap();else await page.locator(selector).click();await page.evaluate(()=>framesTo(4));};
    const status=()=>page.evaluate(()=>({
      state:G.api.state,stage:G.api.sim.stage,mode:G.api.sim.mode,trial:G.api.run?.practice,run:G.api.run,
      record:JSON.parse(localStorage.getItem('dk-practice-ledger')||'{}'),
      won:document.querySelector('#rg').textContent===MGI18N.t('practice.success')
    }));
    const shot=async name=>{await page.evaluate(()=>framesTo(2));await page.screenshot({path:root+'test-results/stage-practice/'+width+'-'+name+'.png'});};
    await click('#lv button:first-child');await shot('title');
    // Use the game's visible cues to plan ordinary gestures; no simulation state is changed.
    await page.evaluate(()=>{
      const W=innerWidth,H=innerHeight,cx=W/2,cy=H*.62,U=Math.min(W,H*.62)/390;
      const bot={a:0},events=[];
      const touch=(type,x,y)=>{bot.x=x;bot.y=y;events.push({type,x,y});};
      const dn=(x,y)=>{if(!bot.on){bot.on=true;touch('down',x,y);}};
      const mv=(x,y)=>{if(bot.on)touch('move',Math.max(4,Math.min(W-4,x)),Math.max(4,Math.min(H-4,y)));};
      const up=()=>{if(bot.on){bot.on=false;touch('up',bot.x,bot.y);}};
      const jumpNow=s=>{if(s.stage===3)return s.mode==='strike'?s.py<=0:s.t>s.len-.12;const r=s.rows.find(r=>r.k==='low'&&r.s>s.s);return r&&(r.s-s.s)/s.v<.4;};
      function good(dt) {
        const s=G.api.sim,c=s.cue,ck=c+s.mode;
        if(ck!==bot.ck){bot.ck=ck;bot.w=.19+Math.random()*.12;bot.ph=0;}
        bot.w-=dt;if(bot.w>0&&s.mode!=='ski')return;bot.ph+=dt;
        if(c==='left'||c==='right'){const d=c==='left'?-1:1;dn(cx,cy);if((bot.x-cx)*d<70*U)mv(bot.x+d*24*U,bot.y);}
        else if(c==='ready'){if(s.t>.3)up();}
        else if(c==='release')up();
        else if(c==='up'||c==='jump'){if(c!=='up'&&!jumpNow(s))return;dn(cx,cy);mv(bot.x,bot.y-34*U);if(bot.y<cy-170*U)up();}
        else if(c==='circle'){bot.a+=dt*9;const x=cx+Math.cos(bot.a)*60*U,y=cy+Math.sin(bot.a)*60*U;dn(x,y);mv(x,y);}
        else if(c==='down'){dn(cx,cy-60);mv(bot.x,Math.min(H*.86,bot.y+12));}
        else if(c==='steer'){dn(cx,cy);const r=s.rows.find(r=>r.k!=='bonus'&&!r.done&&r.s>s.s);const L=r&&r.block.length?r.free*G.CFG.lane:r&&r.k==='low'?0:s.px,e=L-s.px,q=Math.abs(e)<.5?0:Math.sign(e)*Math.min(1,Math.abs(e));mv((G.gest.f?.ax??bot.x)+q*53*U,bot.y);}
        else if(!c&&s.mode!=='cast')dn(cx,cy);
      }
      window.planGesture=()=>{events.length=0;if(G.api.state==='play')good(.05);else up();return {state:G.api.state,events:events.slice()};};
      window.resetGesture=()=>{events.length=0;up();bot.ck=null;bot.w=0;return events.slice();};
    });
    const cd=width===390?await page.context().newCDPSession(page):null;
    async function gesture(e){
      if(cd)await cd.send('Input.dispatchTouchEvent',{type:{down:'touchStart',move:'touchMove',up:'touchEnd'}[e.type],touchPoints:e.type==='up'?[]:[{x:e.x,y:e.y}]});
      else if(e.type==='down'){await page.mouse.move(e.x,e.y);await page.mouse.down();}
      else if(e.type==='move')await page.mouse.move(e.x,e.y);
      else await page.mouse.up();
    }
    async function play(){
      for(let i=0;i<4200;i++){
        const planned=await page.evaluate(()=>planGesture());
        for(const e of planned.events)await gesture(e);
        if(planned.state!=='play')break;
        await page.evaluate(()=>{window.fast=true;advance(1);});
      }
      for(const e of await page.evaluate(()=>resetGesture()))await gesture(e);
      await page.evaluate(()=>{window.fast=false;advance(3);});
      return status();
    }
    if(process.env.DRAGON_TEST_CAMPAIGN_ONLY){
      await click('#lv button:nth-child(2)');await click('#start');
      let end;
      for(let attempt=0;attempt<6;attempt++){
        end=await play();
        if(end.state==='result')break;
        assert.equal(end.state,'over');
        await click('#m1');
      }
      assert.equal(end.state,'result');assert.equal(end.run.practice,null);
      assert.equal(await page.evaluate(()=>G.api.sim.level),'normal');
      assert.equal(await page.evaluate(()=>localStorage.getItem('dk-practice-ledger')),null);
      const normalBest=await page.evaluate(()=>Number(localStorage.getItem('dk-best-normal')));
      assert(normalBest>0&&normalBest<=88);assert.deepEqual(errors,[]);
      console.log(width,'normal campaign finished',end.run.time,'tries',end.run.tries,'best',normalBest);
      await shot('campaign-result');await page.close();continue;
    }
    for(const stage of [1,2,3]){
      await click('#practice');
      if(stage>1)await click('#m2');
      await shot('select-'+stage);await click('#m1');assert.equal((await status()).trial.stage,stage);
      await shot('start-'+stage);
      await click('#pause');assert.equal((await status()).state,'pause');await click('#m1');
      let end;
      for(let attempt=0;attempt<3;attempt++){
        end=await play();console.log(width,lang,'stage',stage,'attempt',attempt+1,end.state,end.won,end.run?.snap,end.run?.hit,end.run?.time);
        assert.equal(end.state,'result');
        if(end.won)break;
        await click('#r1');
      }
      assert(end.won);assert(end.record['easy-'+stage]?.clears>=1);
      await shot('result-'+stage);await click('#r2');
    }
    assert.deepEqual(await page.evaluate(()=>[localStorage.getItem('dk-best-easy'),localStorage.getItem('dk-best-normal'),scores]),['123.4','88',[]]);
    assert.deepEqual(errors,[]);
    await page.close();
  }
}finally{await browser.close();server.kill();}
