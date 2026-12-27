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
const url='http://127.0.0.1:'+String(line).match(/port (\d+)/)[1]+'/games/night-shift/';
const browser=await chromium.launch({args:['--mute-audio']});
function strategy(count,anger,comp,goal){
  if(count===goal.count)return anger<=goal.anger&&comp<=goal.comp?[]:null;
  const candidates=[[anger+22,comp],[anger+10,comp+1],[Math.max(0,anger-8),comp+2]];
  for(let i=0;i<3;i++){
    const [a,b]=candidates[i];if(a>=100||b>goal.comp)continue;
    const tail=strategy(count+1,a,b,goal);if(tail)return[i,...tail];
  }
  return null;
}
try{
  await mkdir(root+'test-results/service',{recursive:true});
  for(const [width,height,lang] of [[390,844,'zh-Hant'],[1280,800,'en']]){
    const page=await browser.newPage({viewport:{width,height},hasTouch:width===390,serviceWorkers:'block'});
    const errors=[];page.on('pageerror',e=>errors.push(e.message));
    await page.addInitScript(()=>{
      window.AudioContext=window.webkitAudioContext=undefined;
      let ms=0,id=0,seed=17;const q=new Map();
      Math.random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
      Date.now=()=>1700000000000+ms;performance.now=()=>ms;
      window.requestAnimationFrame=fn=>{q.set(++id,fn);return id;};window.cancelAnimationFrame=i=>q.delete(i);
      window.advance=n=>{for(let i=0;i<n;i++){ms+=34;const batch=[...q.values()];q.clear();batch.forEach(fn=>fn(ms));}};
      localStorage.setItem('arcade-night-shift',JSON.stringify({g:{micro:1},r:{},runs:2,clear:0,hell:0,ko:10,max:5,normalKO:10,hellKO:0,le:[],lb:''}));
      window.scores=[];window.GameCabinet={submit(...args){scores.push(args)}};
    });
    await page.route('**/score-client.js*',r=>r.fulfill({contentType:'text/javascript',body:''}));
    await page.route('**/games/night-shift/*',async r=>{
      const response=await r.fetch();
      if(r.request().resourceType()!=='document')return r.fulfill({response});
      const hook=`window.inspectService=()=>({
        mode:S.mode,phase:S.talk?.ph,service:S.service,win:S.serviceWin,count:S.st.served,anger:S.anger,comp:S.comp,best:serviceBest,save:localStorage.getItem(SVK),
        buttons:Object.fromEntries(UI.map(b=>{const r=cv.getBoundingClientRect();return[b.id,[r.x+(b.x+b.w/2)*r.width/VW,r.y+(b.y+b.h/2)*r.height/VH]]}))
      });`;
      await r.fulfill({response,body:(await response.text()).replace('resize(); bake(); reset();',hook+'resize(); bake(); reset();')});
    });
    const state=()=>page.evaluate(()=>inspectService()),tick=n=>page.evaluate(n=>advance(n),n);
    const click=async id=>{const p=(await state()).buttons[id];assert(p,id);if(width===390)await page.touchscreen.tap(...p);else await page.mouse.click(...p);await tick(5);};
    const shot=name=>page.screenshot({path:root+'test-results/service/'+width+'-'+name+'.png'});
    await page.goto(url+'?lang='+lang);await tick(25);await shot('title');const base=(await state()).save;
    await click('service');const first=(await state()).service;assert(first);assert.equal(new Set(first.guests).size,first.count);
    let s;
    for(let i=0;i<800;i++){
      s=await state();if(s.mode==='result')break;
      if(s.buttons.o0&&s.phase==='say'){
        if(!s.count&&i<100){await shot('talk');await click('pause');await shot('pause');await click('resume');}
        const choices=strategy(s.count,s.anger,s.comp,first);assert(choices?.length);
        await click('o'+choices[0]);
      }else await tick(35);
    }
    await tick(15);s=await state();
    console.log(width,lang,{count:first.count,anger:first.anger,comp:first.comp},s.mode,s.win,s.count,s.anger,s.comp,errors);
    assert.equal(s.mode,'result');assert(s.win);assert.equal(s.count,first.count);assert.equal(s.best,1);assert.equal(s.save,base);assert.deepEqual(await page.evaluate(()=>scores),[]);assert.deepEqual(errors,[]);
    await shot('result');await click('again');assert.deepEqual((await state()).service,first);
    for(let i=0;i<500;i++){
      s=await state();if(s.mode==='result')break;
      if(s.phase==='say'&&s.buttons.o0)await click('o0');else await tick(35);
    }
    s=await state();assert.equal(s.mode,'result');assert.equal(s.win,false);assert.equal(s.best,1);assert.equal(s.save,base);
    await shot('loss');await click('service');assert.notDeepEqual((await state()).service,first);
    await page.close();
  }
}finally{await browser.close();server.kill();}
