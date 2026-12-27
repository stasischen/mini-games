import '../../../tools/test-lock.mjs';
import assert from 'node:assert/strict';
import { chromium } from 'playwright';
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { mkdir } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
const root = fileURLToPath(new URL('../../../', import.meta.url));
const server = spawn('python3', ['-u','-m','http.server','0','--bind','127.0.0.1','--directory',root], { stdio:['ignore','pipe','ignore'] });
const [line] = await once(server.stdout,'data');
const url = 'http://127.0.0.1:' + String(line).match(/port (\d+)/)[1] + '/games/mario-like/';
const browser = await chromium.launch();
try {
  await mkdir(root+'test-results/missions',{recursive:true});
  for (const [width,height,lang,missions] of [[390,844,'zh-Hant',[0,1,2]],[1280,800,'en',[0,1,2]]]) {
    const page=await browser.newPage({viewport:{width,height},hasTouch:width===390,serviceWorkers:'block'});
    const errors=[];
    page.on('pageerror',e=>errors.push(e.message));
    await page.addInitScript(()=>{
      let seed=17, ms=0, id=0;
      Math.random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
      Date.now=()=>1700000000000+ms;
      performance.now=()=>ms;
      const queue=new Map();
      window.requestAnimationFrame=fn=>{queue.set(++id,fn);return id;};
      window.cancelAnimationFrame=i=>queue.delete(i);
      window.advance=n=>{ for(let i=0;i<n;i++){ ms+=50;const batch=[...queue.values()];queue.clear();batch.forEach(fn=>fn(ms)); } };
      localStorage.setItem('laundry-v1',JSON.stringify({missionRecords:{breeze:{n:120,m:999,win:1,target:70}}}));
    });
    await page.route('**/game.js*',async route=>{
      const response=await route.fetch();
      const hook=`window.inspectGame=()=>({
        mode, paused, mission:G?.mission?.id, win:R?.win, home:R?.home, target:R?.target, dry:R?.dry,
        wind:G?.wind, goal:G?.mission?.count, save:SV,
        buttons:Object.fromEntries(UI.map(b=>[b.id,[(b.x+b.w/2)*SC+insetLeft,(b.y+b.h/2)*SC+insetTop]]))
      });
      window.playMission=()=>{
        const key=k=>{dispatchEvent(new KeyboardEvent('keydown',{key:k}));dispatchEvent(new KeyboardEvent('keyup',{key:k}));};
        if(G.ring)key('Enter');
        const hazard=G.ob.some(o=>!o.off&&!o.done&&(NEEDJ[o.t]||o.t==='dog'||o.t==='aunt'||o.t==='radish')&&o.x>G.p.x&&o.x<G.p.x+85);
        if(G.talk||G.phase==='dash'||(G.p.gr&&(hazard||groundAt(G.p.x+30)==null))){
          dispatchEvent(new KeyboardEvent('keyup',{key:' '}));dispatchEvent(new KeyboardEvent('keydown',{key:' '}));
        }
      };`;
      await route.fulfill({response,body:(await response.text()).replace(/\}\)\(\);\s*$/,()=>hook+'})();')});
    });
    const tick=n=>page.evaluate(n=>advance(n),n);
    const state=()=>page.evaluate(()=>inspectGame());
    async function click(id){
      const point=(await state()).buttons[id];assert(point,id);
      if(width===390)await page.touchscreen.tap(...point);else await page.mouse.click(...point);
      await tick(8);
    }
    const shot=name=>page.screenshot({path:root+'test-results/missions/'+width+'-'+name+'.png'});
    await page.goto(url+'?lang='+lang);
    await tick(20);
    await click('sound');
    await click('missions'); await shot('menu');
    const base=(await state()).save;
    async function playToEnd(){
      let wind=false;
      for(let j=0;j<12&&(await state()).mode==='play';j++){
        const run=await page.evaluate(()=>{
          let wind=false;
          for(let k=0;k<750&&inspectGame().mode==='play';k++){
            playMission();advance(1);
            wind ||= (inspectGame().wind||0)>0;
          }
          return wind;
        });
        wind ||= run;
      }
      await tick(90);
      return wind;
    }
    let record;
    for (const i of missions) {
      await click('ms'+i);
      await tick(30);
      assert.equal((await state()).mode,'play');
      await shot('play-'+i);
      await page.keyboard.press('Escape'); await tick(2);
      assert((await state()).paused);
      await page.keyboard.press('Escape');
      const wind=await playToEnd();
      const result=await state();
      assert.equal(result.mode,'result');
      console.log(width,lang,'mission',i,'home',result.home,'win',result.win,'dry',result.dry,'target',result.target,'wind',wind);
      assert(result.win);assert(result.target>0);
      if(i===1)assert(wind);
      assert.deepEqual(result.save.best,base.best);
      assert.equal(result.save.stage,base.stage);
      assert.equal(result.save.wins,base.wins);
      assert.deepEqual(result.save.spec,base.spec);
      await shot('result-'+i);
      await click('title'); await click('missions');
      if(i===0) {
        assert(result.target<70);
        record=result.save.missionRecords.breeze;
        assert.equal(record.target,70);
      }
    }
    await click('ms0');await tick(30);
    for(let j=0;j<12&&(await state()).mode==='play';j++)await tick(750);
    await tick(90);
    const failed=await state();assert.equal(failed.mode,'result');assert.equal(failed.home,false);
    assert.deepEqual(failed.save.missionRecords.breeze,record);
    await click('title');await click('missions');
    let lower;
    for(let attempt=0;attempt<3;attempt++){
      await click('ms0');await tick(30);
      await playToEnd();lower=await state();
      assert.deepEqual(lower.save.missionRecords.breeze,record);
      await click('title');await click('missions');
      if(lower.win)break;
    }
    assert(lower.win);assert(lower.target<record.target);
    console.log(width,'existing best retained through success, failure and lower success',record.target);
    assert.deepEqual(errors,[]);
    await page.close();
  }
} finally { await browser.close(); server.kill(); }
