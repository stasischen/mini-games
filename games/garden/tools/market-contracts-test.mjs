import '../../../tools/test-lock.mjs';
import assert from 'node:assert/strict';
import { chromium } from 'playwright';
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { mkdir } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
const root=fileURLToPath(new URL('../../../',import.meta.url));
const server=spawn('python3',['-u','-m','http.server','0','--bind','127.0.0.1','--directory',root],{stdio:['ignore','pipe','ignore']});
const [line]=await once(server.stdout,'data');
const url='http://127.0.0.1:'+String(line).match(/port (\d+)/)[1]+'/games/garden/';
const browser=await chromium.launch({args:['--mute-audio']});
try{
  await mkdir(root+'test-results/market',{recursive:true});
  for(const [width,height,lang] of [[390,844,'zh-Hant'],[1280,800,'en']]){
    const page=await browser.newPage({viewport:{width,height},hasTouch:width===390,serviceWorkers:'block'});
    const errors=[];page.on('pageerror',e=>errors.push(e.message));
    await page.addInitScript(()=>{
      let ms=0,id=0,seed=17;const q=new Map();
      Math.random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
      Date.now=()=>1700000000000+ms;performance.now=()=>ms;
      window.requestAnimationFrame=fn=>{q.set(++id,fn);return id;};window.cancelAnimationFrame=i=>q.delete(i);
      window.advance=n=>{for(let i=0;i<n;i++){ms+=50;const batch=[...q.values()];q.clear();batch.forEach(fn=>fn(ms));}};
      localStorage.setItem('onion-king-v1',JSON.stringify({lv:0,open:0,best:{lo:400},clip:{},sound:0,tut:0,seen:{hi:1},runs:2,rounds:5}));
      window.scores=[];window.GameCabinet={submit(...args){scores.push(args)}};
    });
    await page.route('**/score-client.js*',r=>r.fulfill({contentType:'text/javascript',body:''}));
    await page.route('**/game.js*',async r=>{
      const response=await r.fetch();
      const hook=`window.inspectGame=()=>{
        const coord=(x,y)=>[x*SC+insetLeft,y*SC+insetTop];
        return {mode,paused,market:G?.market,round:G?.round,orderSold:G?.orderSold,completed:G?.completed,cash:G?.cash,rent:G?.rent,
          n:G?.n,p:G?.p,end:G?.end,win:R?.win,cleared:marketBest.cleared,save:localStorage.getItem('onion-king-v1'),
          boxes:G?.box.map((b,i)=>({i,action:!b.gone&&(b.lift||b.e||b.poop||!b.c||ripe(b)||b.w<.7),point:coord(bxx(i),bxy(i)-32)})),
          buttons:Object.fromEntries(UI.map(b=>[b.id,coord(b.x+b.w/2,b.y+b.h/2)]))};
      };`;
      await r.fulfill({response,body:(await response.text()).replace(/\}\)\(\);\s*$/,()=>hook+'})();')});
    });
    const tick=n=>page.evaluate(n=>advance(n),n),state=()=>page.evaluate(()=>inspectGame());
    const tap=async point=>{if(width===390)await page.touchscreen.tap(...point);else await page.mouse.click(...point);};
    const click=async id=>{const b=(await state()).buttons[id];assert(b,id);await tap(b);await tick(4);};
    const shot=name=>page.screenshot({path:root+'test-results/market/'+width+'-'+name+'.png'});
    await page.goto(url+'?lang='+lang);await tick(24);await shot('title');const base=(await state()).save;
    await click('market');await tick(25);const first=(await state()).market;assert(first);assert.equal(first.orders.length,4);await shot('day1');
    await click('pause');assert((await state()).paused);await shot('pause');await click('resume');
    let s,logged=-1;
    for(let i=0;i<1600;i++){
      s=await state();if(s.mode==='result')break;
      if(s.mode==='shop'){
        if(s.round!==logged){logged=s.round;console.log(width,'settled',s.round,s.completed,s.orderSold,s.cash);await shot('settled'+s.round);}
        if(s.buttons.next)await click('next');else await tick(20);
        continue;
      }
      if(!s.end&&s.n&&(s.n>=6||s.p>.8))await click('sell');
      if(!s.end)for(const b of s.boxes.filter(b=>b.action)){await tap(b.point);await tick(1);}
      await tick(6);
    }
    await tick(60);s=await state();
    console.log(width,lang,first.orders,s.mode,s.win,s.completed,s.orderSold,s.cash,s.rent,errors);
    assert.equal(s.mode,'result');assert(s.win);assert.equal(s.completed,4);assert.equal(s.cleared,1);assert.equal(s.save,base);assert.deepEqual(await page.evaluate(()=>scores),[]);assert.deepEqual(errors,[]);
    await shot('result');await click('again');assert.deepEqual((await state()).market,first);await click('pause');await click('quit');await click('market');assert.notDeepEqual((await state()).market,first);
    if(width===390){
      for(let k=0;k<350&&((await state()).mode!=='result');k++)await tick(20);
      const failure=await state();assert.equal(failure.mode,'result');assert.equal(failure.win,false);assert.equal(failure.cleared,1);assert.equal(failure.save,base);
    }
    await page.close();
  }
}finally{await browser.close();server.kill();}
