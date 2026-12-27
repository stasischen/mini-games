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
const url='http://127.0.0.1:'+String(line).match(/port (\d+)/)[1]+'/games/neon-racer/';
const browser=await chromium.launch();
try{
  await mkdir(root+'test-results/contracts',{recursive:true});
  for(const [width,height,lang] of [[390,844,'zh-Hant'],[1280,800,'en']]){
    const page=await browser.newPage({viewport:{width,height},hasTouch:width===390,serviceWorkers:'block'});
    const errors=[];page.on('pageerror',e=>errors.push(e.message));
    await page.addInitScript(()=>{
      let seed=17,ms=0,id=0;
      Math.random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
      Date.now=()=>1700000000000+ms;performance.now=()=>ms;
      const queue=new Map();window.requestAnimationFrame=fn=>{queue.set(++id,fn);return id;};window.cancelAnimationFrame=i=>queue.delete(i);
      window.advance=n=>{for(let i=0;i<n;i++){ms+=50;const batch=[...queue.values()];queue.clear();batch.forEach(fn=>fn(ms));}};
    });
    await page.route('**/game.js*',async route=>{
      const response=await route.fetch();
      const hook=`window.inspectGame=()=>({mode,paused,contract:G?.contract,cargo:G?.st.cg.k,mods:G?.st.mods,phase:G?.phase,
        speed:G?.tr.vx, air:G?.tr.air, loaded:G?.N, left:G&&bed(), need:G?.st.cg.need, time:G?.gt,
        win:R?.win, score:R?.score, delivered:R?.n, bonus:R?.bonus, save:SV,
        buttons:Object.fromEntries(UI.map(b=>[b.id,[(b.x+b.w/2)*SC+insetLeft,(b.y+b.h/2)*SC+insetTop]]))
      });`;
      await route.fulfill({response,body:(await response.text()).replace(/\}\)\(\);\s*$/,()=>hook+'})();')});
    });
    const tick=n=>page.evaluate(n=>advance(n),n), state=()=>page.evaluate(()=>inspectGame());
    async function click(id){const coords=(await state()).buttons[id];assert(coords,id);if(width===390)await page.touchscreen.tap(...coords);else await page.mouse.click(...coords);await tick(8);}
    const shot=name=>page.screenshot({path:root+'test-results/contracts/'+width+'-'+name+'.png'});
    await page.goto(url+'?lang='+lang);await tick(20);await click('sound');await shot('title');
    const base=(await state()).save;
    await click('contract');await tick(75);await shot('start');
    const first=await state();assert(first.contract);assert(first.need<=first.loaded);
    await page.keyboard.press('p');await tick(2);assert((await state()).paused);await click('resume');assert(!(await state()).paused);
    const cd=width===390?await page.context().newCDPSession(page):null;
    let held=null;
    for(let i=0;i<300&&(await state()).mode==='play';i++){
      const s=await state(), next=s.phase==='run'||s.phase==='ready'?(s.speed<205?'gas':s.speed>260?'brk':null):null;
      if(next!==held){
        if(held){if(cd)await cd.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});else await page.keyboard.up(held==='gas'?'ArrowRight':'ArrowLeft');}
        if(next){const coord=s.buttons[next];if(cd){assert(coord,next);await cd.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:coord[0],y:coord[1]}]});}else await page.keyboard.down(next==='gas'?'ArrowRight':'ArrowLeft');}
        held=next;
      }
      await tick(15);
    }
    if(held){if(cd)await cd.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});else await page.keyboard.up(held==='gas'?'ArrowRight':'ArrowLeft');}
    await tick(80);
    const result=await state();
    console.log(width,lang,first.cargo,'win',result.win,'delivered',result.delivered,'required',result.need,'score',result.score,'bonus',result.bonus,'errors',errors);
    assert.equal(result.mode,'result');assert(result.win);assert(result.score>0);
    assert.deepEqual(result.save.best,base.best);assert.deepEqual(result.save.up,base.up);assert.equal(result.save.cash,base.cash);assert.equal(result.save.open,base.open);
    assert.equal(result.save.contractBest,result.score);assert.deepEqual(errors,[]);
    await shot('result');await click('again');await tick(70);
    const replay=await state();assert(replay.contract);assert.notEqual(replay.cargo,first.cargo);assert.notDeepEqual(replay.mods,first.mods);
    await page.close();
  }
}finally{await browser.close();server.kill();}
