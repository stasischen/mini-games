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
const url='http://127.0.0.1:'+String(line).match(/port (\d+)/)[1]+'/games/rhythm-memory/';
const browser=await chromium.launch({args:['--mute-audio']});
try{
 await mkdir(root+'test-results/regulars',{recursive:true});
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
   localStorage.setItem('breakfast-v1',JSON.stringify({lv:0,open:0,best:[200],grade:[],snd:1,aff:{},call:{},met:{},sec:{},yest:{},tut:1,runs:2,day:0}));
   window.scores=[];window.GameCabinet={submit(...args){scores.push(args)}};
  });
  await page.route('**/score-client.js*',r=>r.fulfill({contentType:'text/javascript',body:''}));
  await page.route('**/game.js*',async r=>{
   const response=await r.fetch();
   const hook=`window.inspectTrial=()=>{
    const customer=G?.slots.find(c=>c&&['say','wait'].includes(c.st)),seat=G?.slots.indexOf(customer);
    const need=customer?customer.items.slice():[];
    for(const f of [...(G?.tray||[]),...(G?.pans||[]).filter(Boolean)]){const i=need.indexOf(f.f);if(i>=0)need.splice(i,1);}
    const pan=G?.pans.findIndex(p=>p&&p.t>=p.T);
    return{mode,paused,trial,win:R?.win,clears:trialSave.clears,value:trial&&G?trialValue():null,
     save:localStorage.getItem('breakfast-v1'),call:G?.call?.ok,pan,need,seat,customer:!!customer,
     hasPans:G?.pans.some(Boolean),flying:!!G?.fly,burn:G?.st.burn,lost:G?.st.lost,
     buttons:Object.fromEntries(UI.map(b=>[b.id,[(b.x+b.w/2)*SC,(b.y+b.h/2)*SC]]))
    };
   };`;
   await r.fulfill({response,body:(await response.text()).replace(/\}\)\(\);\s*$/,hook+'})();')});
  });
  const state=()=>page.evaluate(()=>inspectTrial()),tick=n=>page.evaluate(n=>advance(n),n);
  const tap=async p=>{if(width===390)await page.touchscreen.tap(...p);else await page.mouse.click(...p);};
  const click=async id=>{const p=(await state()).buttons[id];assert(p,id);await tap(p);await tick(3);};
  const shot=name=>page.screenshot({path:root+'test-results/regulars/'+width+'-'+name+'.png'});
  await page.goto(url+'?lang='+lang);await tick(60);await shot('title');const base=(await state()).save;
  await click('trial');const seen=new Set();
  for(let attempt=0;attempt<2;attempt++){
   let s=await state();const kind=s.trial.kind,roster=s.trial.roster;await shot(kind+'-brief');await click('trialStart');await shot(kind+'-play');
   await click('pause');await shot('pause');await click('resume');
   for(let i=0;i<2500&&s.mode!=='result';i++){
    if(s.call!=null&&s.buttons['call'+s.call])await click('call'+s.call);
    else if(s.customer&&!s.flying){
      if(s.pan>=0&&s.buttons['p'+s.pan])await click('p'+s.pan);
      else if(s.need.length&&s.buttons['f'+s.need[0]])await click('f'+s.need[0]);
      else if(!s.need.length&&!s.hasPans&&s.buttons['c'+s.seat])await click('c'+s.seat);
      else await tick(1);
    }else await tick(3);
    s=await state();
   }
   console.log(width,lang,kind,s.mode,s.win,s.value,s.clears,s.lost,s.burn,errors);
   assert.equal(s.mode,'result');assert(s.win);assert.equal(s.save,base);assert.deepEqual(errors,[]);assert.deepEqual(await page.evaluate(()=>scores),[]);
   await shot(kind+'-result');seen.add(kind);
   await click('trial');assert.notEqual((await state()).trial.kind,kind);assert.notDeepEqual((await state()).trial.roster,roster);
  }
  assert.equal(seen.size,2);await click('title');assert.equal((await state()).save,base);
  await page.close();
 }
}finally{await browser.close();server.kill();}
