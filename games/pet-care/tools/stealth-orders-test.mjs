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
const url='http://127.0.0.1:'+String(line).match(/port (\d+)/)[1]+'/games/pet-care/';
const browser=await chromium.launch({args:['--mute-audio']});
try{
  await mkdir(root+'test-results/stealth',{recursive:true});
  for(const [width,height,lang] of [[390,844,'zh-Hant'],[1280,800,'en']]){
    const page=await browser.newPage({viewport:{width,height},hasTouch:width===390,serviceWorkers:'block'});
    const errors=[];page.on('pageerror',e=>errors.push(e.message));
    await page.addInitScript(()=>{
      let ms=0,id=0,seed=31;const q=new Map();
      Math.random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
      Date.now=()=>1700000000000+ms;performance.now=()=>ms;
      window.requestAnimationFrame=fn=>{q.set(++id,fn);return id;};window.cancelAnimationFrame=i=>q.delete(i);
      window.advance=n=>{for(let i=0;i<n;i++){ms+=50;const batch=[...q.values()];q.clear();batch.forEach(fn=>fn(ms));}};
      localStorage.setItem('shop-cat-v1',JSON.stringify({stage:0,best:{0:400},star:{},total:400,seen:{soda:1},ranks:{},cat:0,sound:0,h:{},ep:0,runs:2,hell:0}));
      window.scores=[];window.GameCabinet={submit(...args){scores.push(args)}};
    });
    await page.route('**/score-client.js*',r=>r.fulfill({contentType:'text/javascript',body:''}));
    await page.route('**/game.js*',async r=>{
      const response=await r.fetch();
      const hook=`window.inspectGame=()=>({mode,paused,mission:G?.mission,safe:!!G?.it&&!watched()&&G.gm.s!=='pre'&&!G.frz&&!G.over,
        slot:G?.mission&&G.slots.indexOf(G.mission.target),act:G?.act,item:G?.it?.id,loss:G?.loss,count:G?.mission&&G.got[G.mission.target]||0,
        caught:G?.n.caught,time:G?.time,win:R?.win,cleared:stealth.cleared,save:localStorage.getItem('shop-cat-v1'),
        buttons:Object.fromEntries(UI.map(b=>[b.id,[(b.x+b.w/2)*SC+insetLeft,(b.y+b.h/2)*SC+insetTop]]))});`;
      await r.fulfill({response,body:(await response.text()).replace(/\}\)\(\);\s*$/,()=>hook+'})();')});
    });
    const tick=n=>page.evaluate(n=>advance(n),n),state=()=>page.evaluate(()=>inspectGame());
    const cd=width===390?await page.context().newCDPSession(page):null;
    let held=false;
    const hold=async on=>{
      if(held===on)return;
      if(cd)await cd.send('Input.dispatchTouchEvent',{type:on?'touchStart':'touchEnd',touchPoints:on?[{x:width*.22,y:height*.43}]:[]});
      else if(on)await page.keyboard.down('d');else await page.keyboard.up('d');
      held=on;
    };
    const click=async id=>{await hold(false);const b=(await state()).buttons[id];assert(b,id);if(cd)await page.touchscreen.tap(...b);else await page.mouse.click(...b);await tick(4);};
    const shot=name=>page.screenshot({path:root+'test-results/stealth/'+width+'-'+name+'.png'});
    await page.goto(url+'?lang='+lang);await tick(22);await shot('title');const base=(await state()).save;
    await click('stealth');await tick(24);const first=(await state()).mission;assert(first);await shot('play');
    await click('pause');assert((await state()).paused);await shot('pause');await click('resume');
    let s;
    for(let i=0;i<2600;i++){
      s=await state();if(s.mode==='result')break;
      if(s.safe&&s.count<first.need&&s.slot>=0&&s.slot!==s.act&&s.buttons['c'+s.slot])await click('c'+s.slot);
      await hold(s.safe);await tick(2);
    }
    await hold(false);await tick(60);s=await state();
    console.log(width,lang,first,'result',s.mode,s.win,s.count,s.caught,s.loss,s.time,errors);
    assert.equal(s.mode,'result');assert(s.win);assert(s.count>=first.need);assert(s.caught<=first.maxCaught);assert(s.loss>=first.goal);
    assert.equal(s.cleared,1);assert.equal(s.save,base);assert.deepEqual(await page.evaluate(()=>scores),[]);assert.deepEqual(errors,[]);
    await shot('result');await click('again');assert.deepEqual((await state()).mission,first);await click('pause');await click('quit');await click('stealth');assert.notDeepEqual((await state()).mission,first);
    await page.close();
  }
}finally{await browser.close();server.kill();}
