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
const url='http://127.0.0.1:'+String(line).match(/port (\d+)/)[1]+'/games/pigeon-street/';
const browser=await chromium.launch({args:['--enable-unsafe-swiftshader','--mute-audio']});
try{
 await mkdir(root+'test-results/pranks',{recursive:true});
 for(const [width,height,lang] of [[390,844,'zh-Hant'],[1280,800,'en']]){
  const page=await browser.newPage({viewport:{width,height},hasTouch:width===390,serviceWorkers:'block'});
  const errors=[];page.on('pageerror',e=>errors.push(e.message));
  await page.addInitScript(()=>{
   let seed=17,ms=0,id=0;const q=new Map();Math.random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);Date.now=()=>1700000000000+ms;performance.now=()=>ms;
   window.requestAnimationFrame=fn=>{q.set(++id,fn);return id;};window.cancelAnimationFrame=i=>q.delete(i);window.advance=n=>{for(let i=0;i<n;i++){ms+=50;const b=[...q.values()];q.clear();b.forEach(fn=>fn(ms));}};
   localStorage.setItem('pigeon-arcade-v1',JSON.stringify({days:[1,0,0,0],hi:[150,0,0,0],best:{car:2},mute:1}));window.scores=[];window.GameCabinet={submit(...args){scores.push(args)}};
  });
  await setup(page);await page.route('**/score-client.js*',r=>r.fulfill({contentType:'text/javascript',body:''}));
  await page.goto(url+'?lang='+lang);await ready(page);
  const tick=n=>page.evaluate(n=>{const a=__app;for(let i=0;i<n;i++)a.frame(.05,true);a.hud.draw(a.o.hud,a.W,a.H,Math.min(.6,n*.05),a.sf);},n);
  const state=()=>page.evaluate(()=>{const a=__app,g=a.G;return{scr:a.scr,mode:g.mode,trial:g.trial,clears:a.trialClears,time:g.t,cnt:g.cnt,score:g.score,combo:g.maxCombo,y:g.p.y,near:!!g.near,scale:a.hud.u,buttons:Object.fromEntries(a.hud.btn.map(b=>[b.id,[b.x+b.w/2,b.y+b.h/2]]))};});
  const cd=width===390?await page.context().newCDPSession(page):null;
  const click=async id=>{const p=(await state()).buttons[id];assert(p,id);if(cd)await page.touchscreen.tap(...p);else await page.mouse.click(...p);await tick(6);};
  const shot=async name=>{await page.evaluate(()=>__app.render(.6));await page.screenshot({path:root+'test-results/pranks/'+width+'-'+name+'.png'});};
  const saves=()=>page.evaluate(()=>localStorage.getItem('pigeon-arcade-v1'));
  await shot('title');const base=await saves();await click('trial');let first=(await state()).trial;const desired=process.env.PRANK_TEST_KIND;for(let i=0;desired&&first.kind!==desired&&i<10;i++){await click('pause');await click('home');await click('trial');first=(await state()).trial;}if(desired)assert.equal(first.kind,desired);await shot('start');await click('pause');await shot('pause');await click('resume');
  async function run(){let s;const held=new Set();
   for(let i=0;i<1000;i++){
    s=await state();if(s.scr==='result')break;
    if(s.mode!=='play'){await tick(12);continue;}
    const fly=s.y<2.2,dash=s.near&&i%2===0,poop=i%5===0,right=!s.near&&i%16<6;
    if(cd){
      let p=[];if(right)p.push({x:90,y:height*.65,id:1});
      for(const [flag,k,id] of [[fly,'fly',2],[dash,'dash',3],[poop,'poop',4]])if(flag&&s.buttons[k])p.push({x:s.buttons[k][0],y:s.buttons[k][1],id});
      if(p.length){await cd.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:p});if(right){p[0].x+=44*s.scale;await cd.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:p});}}
      await tick(4);if(p.length)await cd.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
    }else{
      const want=new Set([fly?'Space':null,dash?'k':null,poop?'j':null,right?'d':null].filter(Boolean));for(const k of held)if(!want.has(k)){await page.keyboard.up(k);held.delete(k);}for(const k of want)if(!held.has(k)){await page.keyboard.down(k);held.add(k);}await tick(4);
    }
   }
   for(const k of held)await page.keyboard.up(k);await tick(25);return state();
  }
  let end;for(let attempt=0;attempt<3;attempt++){
    end=await run();console.log(width,lang,first,end.scr,end.mode,end.cnt,end.combo,end.score,end.clears,errors);assert.equal(end.scr,'result');if(end.mode==='win')break;await click('again');
  }
  assert.equal(end.mode,'win');assert.equal(end.clears,1);assert.equal(await saves(),base);assert.deepEqual(await page.evaluate(()=>scores),[]);assert.deepEqual(errors,[]);await shot('result');await click('trial');assert.notEqual((await state()).trial.kind,first.kind);await click('pause');await click('home');assert.equal(await saves(),base);await page.close();
 }
}finally{await browser.close();server.kill();}
