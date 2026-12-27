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
const url='http://127.0.0.1:'+String(line).match(/port (\d+)/)[1]+'/games/memory-flip/';
const browser=await chromium.launch({args:['--mute-audio']});
try{
 await mkdir(root+'test-results/prize-trials',{recursive:true});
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
   localStorage.setItem('poke-box-v1',JSON.stringify({lv:0,open:0,best:{uncle:200},medal:{},got:{robot:1},gun:0,sound:1,tut:{},runs:2}));
   window.scores=[];window.GameCabinet={submit(...args){scores.push(args)}};
  });
  await page.route('**/score-client.js*',r=>r.fulfill({contentType:'text/javascript',body:''}));
  await page.route('**/game.js*',async r=>{
   const response=await r.fetch();
   const hook=`window.inspectTrial=()=>({
    mode,paused,trial,phase:G?.ph,pt:G?.pt,round:G?.r,win:R?.win,value:R?.value,clears:trialSave.clears,
    save:localStorage.getItem('poke-box-v1'),stolen:G?.stolen,steal:G?.st?.ph,cam:!!G?.cam&&!G?.cam?.back,
    jack:G?.cells.find(c=>c.k==='jack')?[ (OX+G.cells.find(c=>c.k==='jack').x)*SC,G.cells.find(c=>c.k==='jack').y*SC]:null,
    boss:G?[(OX+bossX())*SC,bossY()*SC]:null,
    buttons:Object.fromEntries(UI.map(b=>[b.id,[(b.x+b.w/2)*SC,(b.y+b.h/2)*SC]]))
   });`;
   await r.fulfill({response,body:(await response.text()).replace(/\}\)\(\);\s*$/,hook+'})();')});
  });
  const state=()=>page.evaluate(()=>inspectTrial()),tick=n=>page.evaluate(n=>advance(n),n);
  const tap=async p=>{if(width===390)await page.touchscreen.tap(...p);else await page.mouse.click(...p);};
  const click=async id=>{const p=(await state()).buttons[id];assert(p,id);await tap(p);await tick(3);};
  const shot=name=>page.screenshot({path:root+'test-results/prize-trials/'+width+'-'+name+'.png'});
  await page.goto(url+'?lang='+lang);await tick(60);await shot('title');const base=(await state()).save;
  await click('trial');const seen=new Set();
  for(let pass=0;pass<9&&seen.size<3;pass++){
   let s=await state();const kind=s.trial.kind;let shown=false;
   for(let i=0;i<2000&&s.mode!=='result';i++){
    if(s.phase==='poke'&&s.jack&&!s.stolen){await tap(s.jack);await tick(12);}
    else if((s.steal==='take'||s.stolen)&&s.buttons.grab){await click('grab');await tick(4);}
    else if(s.phase==='shoot'){await tap(s.boss);await tick(5);}
    else if(s.cam){await tap([width/2,height/2]);await tick(5);}
    else {await tick(s.phase==='shuf'?3:15);}
    s=await state();
    if(!shown&&s.phase==='show'){await shot(kind+'-play');shown=true;}
   }
   console.log(width,lang,kind,s.mode,s.win,s.round,s.value,s.clears,errors);
   assert.equal(s.mode,'result');assert(s.win);assert.equal(s.round,3);assert.equal(s.save,base);assert.deepEqual(errors,[]);assert.deepEqual(await page.evaluate(()=>scores),[]);
   await shot(kind+'-result');seen.add(kind);await click('trial');assert.notEqual((await state()).trial.kind,kind);
  }
  assert.equal(seen.size,3);
  await click('pause');await shot('pause');await click('quit');assert.equal((await state()).save,base);
  await page.close();
 }
}finally{await browser.close();server.kill();}
