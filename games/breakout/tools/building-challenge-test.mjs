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
const url='http://127.0.0.1:'+String(line).match(/port (\d+)/)[1]+'/games/breakout/';
const browser=await chromium.launch();
try {
  await mkdir(root+'test-results/building-challenge',{recursive:true});
  for(const [width,height,lang] of [[390,844,'zh-Hant'],[1280,800,'en']]){
    const page=await browser.newPage({viewport:{width,height},hasTouch:width===390,serviceWorkers:'block'});
    const errors=[];page.on('pageerror',e=>errors.push(e.message));
    await page.addInitScript(()=>{
      let seed=17, ms=0, id=0;
      Math.random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
      Date.now=()=>1700000000000+ms;performance.now=()=>ms;
      const queue=new Map();window.requestAnimationFrame=fn=>{queue.set(++id,fn);return id};
      window.cancelAnimationFrame=i=>queue.delete(i);
      window.advance=n=>{for(let i=0;i<n;i++){ms+=50;const batch=[...queue.values()];queue.clear();batch.forEach(fn=>fn(ms));}};
    });
    await page.route('**/game.js*',async route=>{
      const response=await route.fetch();
      const hook=`window.inspectGame=()=>{
        const b=G?.balls.slice().sort((a,b)=>b.y-a.y)[0];
        return { mode, paused, si:G?.si, stage:G?.challenge?.index, order:G?.challenge?.order,
          completed:G?.challenge?.completed, lives:G?.lives, area:G?.py, boss:G?.boss?.hp,
          x:b&&(OX+b.x+Math.sin(clock*2)*13)*SC+insetLeft,serve:b?.on,
          result:R?.completed, win:R?.win, save:SV,
          buttons:Object.fromEntries(UI.map(o=>[o.id,[(o.x+o.w/2)*SC+insetLeft,(o.y+o.h/2)*SC+insetTop]]))
        };
      };`;
      await route.fulfill({response,body:(await response.text()).replace(/\}\)\(\);\s*$/,()=>hook+'})();')});
    });
    const tick=n=>page.evaluate(n=>advance(n),n), state=()=>page.evaluate(()=>inspectGame());
    async function click(id){
      const point=(await state()).buttons[id];assert(point,id);
      if(width===390)await page.touchscreen.tap(...point);else await page.mouse.click(...point);
      await tick(8);
    }
    const shot=name=>page.screenshot({path:root+'test-results/building-challenge/'+width+'-'+name+'.png'});
    await page.goto(url+'?lang='+lang);await tick(20);await click('snd');await shot('title');
    const base=(await state()).save;
    await click('challenge');await page.keyboard.press('Enter');await tick(45);await shot('start');
    await page.keyboard.press('Escape');await tick(2);assert((await state()).paused);await page.keyboard.press('Escape');
    let stage=0,boss=false;
    for(let j=0;j<35&&(await state()).mode==='play';j++){
      const events=await page.evaluate(({stage,boss})=>{
        const canvas=document.querySelector('#game');
        for(let i=0;i<1000;i++){
          const s=inspectGame();
          if(s.mode==='result'||s.stage!==stage||!!s.boss!==boss)return s;
          if(s.serve)window.dispatchEvent(new KeyboardEvent('keydown',{key:'Enter'}));
          if(s.x!=null)canvas.dispatchEvent(new PointerEvent('pointermove',{pointerType:'mouse',clientX:s.x,clientY:300}));
          advance(1);
        }return inspectGame();
      },{stage,boss});
      if(events.mode==='result')break;
      if(events.stage!==stage){stage=events.stage;assert.equal(events.save.buildingChallenge.completed,stage);await shot('building-'+stage);}
      if(!!events.boss!==boss){boss=!!events.boss;if(boss)await shot('boss');}
    }
    await tick(65);
    const result=await state();console.log(width,lang,'stage',stage,'win',result.win,'completed',result.result,'area',result.area,'lives',result.lives,'errors',errors);
    assert.equal(result.mode,'result');
    assert(result.result>=2);
    assert.deepEqual(result.save.best,base.best);assert.deepEqual(result.save.win,base.win);
    assert.equal(result.save.open,base.open);assert.deepEqual(result.save.dex,base.dex);
    assert.deepEqual(errors,[]);
    await shot('result');
    await click('again');assert.equal((await state()).stage,0);assert.equal((await state()).lives,3);
    await page.close();
  }
} finally {await browser.close();server.kill();}
