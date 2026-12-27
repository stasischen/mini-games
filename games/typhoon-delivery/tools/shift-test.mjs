import '../../../tools/test-lock.mjs';
import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import {spawn} from 'node:child_process';
import {once} from 'node:events';
import {mkdir} from 'node:fs/promises';
import {fileURLToPath} from 'node:url';
const root=fileURLToPath(new URL('../../../',import.meta.url));
const server=spawn('python3',['-u','-m','http.server','0','--bind','127.0.0.1','--directory',root],{stdio:['ignore','pipe','ignore']});
const [line]=await once(server.stdout,'data');
const url='http://127.0.0.1:'+String(line).match(/port (\d+)/)[1]+'/games/typhoon-delivery/';
const browser=await chromium.launch({args:['--enable-unsafe-swiftshader','--mute-audio']});
try{
 await mkdir(root+'test-results/shift',{recursive:true});
 for(const [width,height,lang] of [[390,844,'zh-Hant'],[1280,800,'en']].filter(([w])=>!process.env.SHIFT_WIDTH||w===Number(process.env.SHIFT_WIDTH))){
  const page=await browser.newPage({viewport:{width,height},hasTouch:width===390,serviceWorkers:'block'});const errors=[];page.on('pageerror',e=>errors.push(e.message));
  await page.addInitScript(()=>{
   let seed=17;Math.random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);window.AudioContext=window.webkitAudioContext=undefined;
   window.freezeClock=()=>{let ms=performance.now(),id=0;const q=new Map();window.requestAnimationFrame=fn=>{q.set(++id,fn);return id;};window.cancelAnimationFrame=i=>q.delete(i);window.advance=n=>{for(let i=0;i<n;i++){ms+=50;const b=[...q.values()];q.clear();b.forEach(fn=>fn(ms));}};};window.scores=[];window.GameCabinet={submit(...args){scores.push(args)}};
  });
  await page.route('**/score-client.js*',r=>r.fulfill({contentType:'text/javascript',body:''}));await page.goto(url+'?lang='+lang);await page.waitForFunction(()=>window.__app?.scr==='title'&&document.querySelector('#l').style.display==='none',null,{timeout:120000}).catch(async e=>{console.log('boot failure',errors,await page.evaluate(()=>({status:window.__app?.scr,message:document.querySelector('#m')?.textContent,lang:MGI18N.lang,versions:MGI18N.contentVersions})));throw e;});await page.evaluate(()=>freezeClock());await page.waitForTimeout(200);await page.evaluate(()=>advance(3));await page.waitForFunction(()=>__app.hud.btn.some(b=>b.id==='shift'),null,{timeout:30000});
  const cd=width===390?await page.context().newCDPSession(page):null;
  const step=n=>page.evaluate(n=>{const v=__app.v,r=v.render;v.render=()=>{};try{advance(n-1);}finally{v.render=r;}advance(1);},n);
  const point=id=>page.evaluate(id=>{const b=__app.hud.btn.find(b=>b.id===id);return b&&{x:b.x+b.w/2,y:b.y+b.h/2};},id);
  const click=async id=>{const p=await point(id);assert(p,id);if(cd)await page.touchscreen.tap(p.x,p.y);else await page.mouse.click(p.x,p.y);await step(15);};
  const state=()=>page.evaluate(()=>{let a=__app,S=a.S;return{scr:a.scr,item:S?.o.id,len:S?.len,par:S?.o.par,c:S?.cg,dist:S?.p.s,t:S?.t,R:a.R};});
  const save=()=>page.evaluate(()=>JSON.stringify(__app.save));const shot=name=>page.screenshot({path:root+'test-results/shift/'+width+'-'+name+'.png'});
  const original=await save();await shot('title');await click('shift');let prior;
  const rounds=Number(process.env.SHIFT_ROUNDS||3);for(let round=0;round<rounds;round++){
   await step(40);let st=await state();assert.notEqual(st.item,prior);prior=st.item;await shot('ride-'+round);let held=false,keys=new Set();
   const careful=st.item!=='chicken';const gas=cd?await point(careful?'hold':'gas'):null;assert(!cd||gas);
   const release=async()=>{if(cd&&held){await cd.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});held=false;}for(const k of keys)await page.keyboard.up(k);keys.clear();};
   for(let i=0;i<850;i++){
    const s=await page.evaluate(()=>{const a=__app,S=a.S,{p,obs}=S;const risk=x=>obs.reduce((r,o)=>{const dt=(o.s-p.s)/Math.max(4,p.v-(o.vs||0));if(o.dead||dt<0||dt>1.5)return r;return r+Math.max(0,(o.w||.6)+1.25-Math.abs(o.x-x))*14/(dt+.2);},Math.abs(x-1.5)*.35+Math.abs(x-p.x)*1.4);const target=[-5,-3,-1,1,3,5].sort((x,y)=>risk(x)-risk(y))[0];return{scr:a.scr,dx:target-p.x-p.vx*.24,ride:S.mode==='ride'};});if(s.scr==='result')break;
    if(!s.ride){await release();await step(15);continue;}
    if(cd){const base={x:width*.32,y:height*.66,id:1};if(!held){await cd.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[base,{...gas,id:2}]});held=true;}const dx=Math.max(-48,Math.min(48,s.dx*(careful?12:26)));await cd.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{...base,x:base.x+dx},{...gas,id:2}]});}else{const want=new Set([careful?'Space':'ArrowUp',s.dx>(careful?.65:.3)?'ArrowRight':s.dx<-(careful?.65:.3)?'ArrowLeft':null].filter(Boolean));for(const k of keys)if(!want.has(k)){await page.keyboard.up(k);keys.delete(k);}for(const k of want)if(!keys.has(k)){await page.keyboard.down(k);keys.add(k);}}
    await step(4);
   }
   await release();await step(55);st=await state();console.log(width,round,st,errors);assert.equal(st.scr,'result');assert(st.R.ok);assert.deepEqual(await save(),original);assert.deepEqual(await page.evaluate(()=>scores),[]);assert.deepEqual(errors,[]);await shot('result-'+round);if(round<rounds-1)await click('shift');
  }
  assert.equal(await page.evaluate(()=>localStorage.getItem('typhoon-shifts-v1')),String(rounds));await page.close();
 }
}finally{await browser.close();server.kill();}
