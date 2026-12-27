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
const url='http://127.0.0.1:'+String(line).match(/port (\d+)/)[1]+'/games/ice-cream-stacker/';
const browser=await chromium.launch({args:['--mute-audio']});
try{
 await mkdir(root+'test-results/drink-shifts',{recursive:true});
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
   localStorage.setItem('half-sugar-v1',JSON.stringify({lv:0,open:0,best:{day:200},medal:{},stamps:{},skin:0,sound:1,tut:2,runs:2}));
   window.scores=[];window.GameCabinet={submit(...args){scores.push(args)}};
  });
  await page.route('**/score-client.js*',r=>r.fulfill({contentType:'text/javascript',body:''}));
  await page.route('**/game.js*',async r=>{
   const response=await r.fetch();
   const hook=`window.inspectTrial=()=>{
     const falling=G?.it.filter(a=>!a.h).sort((a,b)=>b.y-a.y)||[];
     const o=G?.cur?.o,next=o?falling.find(a=>wants(a.k,o)||o.any):null;
     const gap=G?.noz.length?(G.noz[0].x+G.noz[1].x)/2:195;let x=next?.x??gap;
     for(const a of falling){if(a===next)break;if(Y.rim-a.y<85&&Math.abs(a.x-x)<55)x=gap;}
     return {mode,paused,trial:shift,phase:G?.ph,win:R?.win,clears:shiftSave.clears,value:shift&&G?shiftValue():0,
      save:localStorage.getItem('half-sugar-v1'),target:(OX+x)*SC,tx:G?(G.tx+OX)*SC:0,ratio:SC,center:(OX+195)*SC,y:Y.rim*SC,
      ready:o&&G.ph==='catch'&&judge(G.cup,o).E<=(shift.kind==='cups'?1:0)&&G.cup.born>.15,
      dump:o&&shift.kind!=='cups'&&G.ph==='catch'&&G.cup.born>.15&&(()=>{const r=judge(G.cup,o);return r.extra||r.eS>0||r.eI>0;})(),
      buttons:Object.fromEntries(UI.map(b=>[b.id,[(b.x+b.w/2)*SC,(b.y+b.h/2)*SC]]))
     };
   };`;
   await r.fulfill({response,body:(await response.text()).replace(/\}\)\(\);\s*$/,hook+'})();')});
  });
  const state=()=>page.evaluate(()=>inspectTrial()),tick=n=>page.evaluate(n=>advance(n),n);
  const tap=async p=>{if(width===390)await page.touchscreen.tap(...p);else await page.mouse.click(...p);};
  const click=async id=>{const p=(await state()).buttons[id];assert(p,id);await tap(p);await tick(3);};
  const shot=name=>page.screenshot({path:root+'test-results/drink-shifts/'+width+'-'+name+'.png'});
  await page.goto(url+'?lang='+lang);await tick(60);await shot('title');const base=(await state()).save;
  await click('shift');const seen=new Set(),cd=width===390?await page.context().newCDPSession(page):null;
  for(let pass=0;pass<9&&seen.size<3;pass++){
   let s=await state();const kind=s.trial.kind;let finger=null;
   if(seen.has(kind)){await click('pause');await click('quit');await click('shift');continue;}
   const release=async()=>{if(finger!==null){await cd.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});finger=null;}};
   const move=async x=>{
    if(!cd){await page.mouse.move(x,s.y);return;}
    if(finger===null){finger=s.center;await cd.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:finger,y:s.y}]});}
    let aim=finger+(x-s.tx)/1.15;
    if(aim<15||aim>width-15){await release();finger=s.center;await cd.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:finger,y:s.y}]});aim=finger+(x-s.tx)/1.15;}
    finger=Math.max(10,Math.min(width-10,aim));await cd.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:finger,y:s.y}]});
   };
   await shot(kind+'-play');
   for(let i=0;i<2600&&s.mode!=='result';i++){
    if(s.dump&&s.buttons.dump){await release();await click('dump');}
    else if(s.ready&&s.buttons.send){await release();await click('send');}
    else if(s.phase==='shake'){
      if(cd){await release();for(const x of [s.center-60,s.center+60,s.center-60]){if(finger===null){finger=x;await cd.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x,y:s.y}]});}else await cd.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x,y:s.y}]});}await release();}
      else await page.keyboard.press(i%2?'ArrowLeft':'ArrowRight');
    }else if(s.phase==='catch')await move(s.target);
    else await release();
    await tick(1);s=await state();
   }
   await release();
   console.log(width,lang,kind,s.mode,s.win,s.value,s.clears,errors);
   assert.equal(s.mode,'result');assert(s.win);assert.equal(s.save,base);assert.deepEqual(errors,[]);assert.deepEqual(await page.evaluate(()=>scores),[]);
   await shot(kind+'-result');seen.add(kind);await click('shift');assert.notEqual((await state()).trial.kind,kind);
  }
  assert.equal(seen.size,3);
  await click('pause');await shot('pause');await click('quit');assert.equal((await state()).save,base);
  await page.close();
 }
}finally{await browser.close();server.kill();}
