import '../../../tools/test-lock.mjs';
import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import {spawn} from 'node:child_process';
import {once} from 'node:events';
import {mkdir} from 'node:fs/promises';
import {fileURLToPath} from 'node:url';
import {setup,ready} from './i18n-scenes.mjs';
const root=fileURLToPath(new URL('../../../',import.meta.url));
const server=spawn('python3',['-u','-m','http.server','0','--bind','127.0.0.1','--directory',root],{stdio:['ignore','pipe','ignore']});
const [line]=await once(server.stdout,'data');
const url='http://127.0.0.1:'+String(line).match(/port (\d+)/)[1]+'/games/banquet-turf/';
const browser=await chromium.launch({args:['--enable-unsafe-swiftshader','--mute-audio']});
try {
 await mkdir(root+'test-results/venue-challenge',{recursive:true});
 for(const [width,height,lang] of [[390,844,'zh-Hant'],[1280,800,'en']]){
   const page=await browser.newPage({viewport:{width,height},hasTouch:width===390,serviceWorkers:'block'});
   const errors=[];page.on('pageerror',e=>errors.push(e.message));
   await page.addInitScript(()=>{
     let ms=0,id=0,seed=17;const q=new Map();
     Math.random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);Date.now=()=>1700000000000+ms;performance.now=()=>ms;
     window.requestAnimationFrame=fn=>{q.set(++id,fn);return id;};window.cancelAnimationFrame=i=>q.delete(i);
     window.advance=n=>{for(let i=0;i<n;i++){ms+=50;const batch=[...q.values()];q.clear();batch.forEach(fn=>fn(ms));}};
     window.AudioContext=window.webkitAudioContext=undefined;
     localStorage.setItem('bt-best',JSON.stringify({lanenormal:{rank:2,n:8}}));localStorage.setItem('bt-taught','false');localStorage.setItem('bt-level','easy');
     window.scores=[];window.GameCabinet={submit(...args){scores.push(args)}};
   });
   await setup(page);await page.route('**/score-client.js*',r=>r.fulfill({contentType:'text/javascript',body:''}));
   await page.goto(url+'?lang='+lang);await ready(page);
   const tick=n=>page.evaluate(n=>framesTo(n),n);
   const click=async id=>{const point=await page.evaluate(id=>{const b=G.dbg.hud.btn.find(q=>q.id===id);return b&&[b.x+b.w/2,b.y+b.h/2];},id);assert(point,id);if(width===390)await page.touchscreen.tap(...point);else await page.mouse.click(...point);await tick(24);};
   const shot=async name=>{await tick(2);await page.screenshot({path:root+'test-results/venue-challenge/'+width+'-'+name+'.png'});};
   const status=()=>page.evaluate(()=>{const {state,sim,view,o,res}=G.dbg;return{state,challenge:o.challenge,res,clears:o.trialClears,area:sim.area,tables:sim.slots.length,venue:[sim.v.hx,sim.v.hz,sim.v.r],render:[view.v.hx,view.v.hz,view.v.r],base:[G.VENUES[sim.venue].hx,G.VENUES[sim.venue].hz,G.VENUES[sim.venue].r]}});
   await shot('title');const base=await page.evaluate(()=>({best:localStorage.getItem('bt-best'),taught:localStorage.getItem('bt-taught')}));
   await click('trial');let first=(await status()).challenge;
   const desired=process.env.VENUE_TEST_KIND;
   for(let i=0;desired&&first.kind!==desired&&i<16;i++){
     await click('pause');await click('home');await click('trial');first=(await status()).challenge;
   }
   assert(first);if(desired)assert.equal(first.kind,desired);await shot('start');
   let initial=await status();assert.notDeepEqual(initial.venue,initial.base);assert.deepEqual(initial.venue,initial.render);
   await click('pause');await shot('pause');await click('resume');
   await page.evaluate(()=>{
     let ai=null,seed=37017;
     window.planSteering=()=>{
       const {sim,o,hud,state}=G.dbg;
       if(state!=='play'||o.over)return{state,over:o.over};
       const copy=Object.assign(Object.create(Object.getPrototypeOf(sim)),sim);
       const player={...sim.me,ai:ai||structuredClone(sim.me.ai)};
       copy.run=sim.run.map(r=>r===sim.me?player:r);copy.me=player;copy.seed=seed;
       copy.o={...sim.o,auto:{bite:1,care:1.15,react:.11,greed:1.18}};
       copy.think(player,.05);ai=player.ai;seed=copy.seed;
       const origin=o.stick||{ox:innerWidth/2,oy:innerHeight*.65},r=Math.min(42,48*hud.u);
       return{state,point:[origin.ox+Math.cos(player.want)*r,origin.oy+Math.sin(player.want)*r]};
     };
     window.resetSteering=()=>{ai=null;seed=37017;};
   });
   const cd=width===390?await page.context().newCDPSession(page):null;
   async function play(){
     const x=width/2,y=height*.65;
     if(cd)await cd.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x,y}]});
     else{await page.mouse.move(x,y);await page.mouse.down();}
     for(let i=0;i<3400;i++){
       const p=await page.evaluate(()=>planSteering());if(p.state!=='play')break;
       if(p.point){
         if(cd)await cd.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:p.point[0],y:p.point[1]}]});
         else await page.mouse.move(...p.point);
       }
       await page.evaluate(()=>{window.fast=true;advance(1);});
     }
     if(cd)await cd.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});else await page.mouse.up();
     await tick(36);return status();
   }
   let end;
   for(let attempt=0;attempt<3;attempt++){
     end=await play();console.log(width,lang,first.kind,first.goal,initial.venue,end.state,end.res?.challenge?.win,end.res?.challenge?.value);
     assert.equal(end.state,'result');
     if(end.res.challenge.win)break;
     await click('home');await click('trial');first=(await status()).challenge;
     for(let i=0;desired&&first.kind!==desired&&i<16;i++){await click('pause');await click('home');await click('trial');first=(await status()).challenge;}initial=await status();await page.evaluate(()=>resetSteering());
   }
   assert(end.res.challenge.win);assert.equal(end.clears,1);assert.deepEqual(await page.evaluate(()=>({best:localStorage.getItem('bt-best'),taught:localStorage.getItem('bt-taught')})),base);assert.deepEqual(await page.evaluate(()=>scores),[]);assert.deepEqual(errors,[]);
   await shot('result');await click('again');assert.deepEqual((await status()).challenge,first);
   await click('pause');await click('home');await click('trial');assert.notDeepEqual((await status()).challenge,first);
   await page.close();
 }
}finally{await browser.close();server.kill();}
