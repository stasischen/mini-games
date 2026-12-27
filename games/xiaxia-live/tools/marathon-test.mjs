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
const url='http://127.0.0.1:'+String(line).match(/port (\d+)/)[1]+'/games/xiaxia-live/';
const browser=await chromium.launch({args:['--enable-unsafe-swiftshader','--mute-audio']});
try{
 await mkdir(root+'test-results/marathon',{recursive:true});
 for(const [width,height,lang] of [[390,844,'zh-Hant'],[1280,800,'en']]){
  const page=await browser.newPage({viewport:{width,height},hasTouch:width===390,serviceWorkers:'block'});
  const errors=[];page.on('pageerror',e=>errors.push(e.message));
  await page.addInitScript(()=>{
   let seed=17,ms=0,id=0;const q=new Map();Math.random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);Date.now=()=>1700000000000+ms;performance.now=()=>ms;
   window.requestAnimationFrame=fn=>{q.set(++id,fn);return id;};window.cancelAnimationFrame=i=>q.delete(i);window.advance=n=>{for(let i=0;i<n;i++){ms+=34;const b=[...q.values()];q.clear();b.forEach(fn=>fn(ms));}};
   localStorage.setItem('xiaxia-live-1',JSON.stringify({n:2,stars:[2,1],gifts:['chair'],last:'tea',seen:{},best:{tea:20},sound:false,music:false,calm:false,tier:2,done:false}));window.scores=[];window.GameCabinet={submit(...args){scores.push(args)}};
  });
  await setup(page);await page.route('**/score-client.js*',r=>r.fulfill({contentType:'text/javascript',body:''}));
  await page.goto(url+'?lang='+lang);await ready(page);
  const cd=width===390?await page.context().newCDPSession(page):null;
  const click=async key=>{const label=await page.evaluate(key=>MGI18N.t(key),key);const b=page.getByRole('button',{name:label,exact:true});if(cd)await b.tap();else await b.click();await page.evaluate(()=>runLive(.2));};
  const state=()=>page.evaluate(()=>{const L=G.api.live();return{mode:G.api.on(),marathon:G.api.marathon(),sub:L?.sub,fans:L?.fans,need:L?.need,left:L?.left,raw:L?.raw};});
  const shot=async name=>{await page.evaluate(()=>G.view.frame(.001));await page.screenshot({path:root+'test-results/marathon/'+width+'-'+name+'.png'});};
  const save=()=>page.evaluate(()=>localStorage.getItem('xiaxia-live-1'));
  await shot('title');const base=await save();await click('marathon.title');let first=(await state()).marathon.subs;if(process.env.MARATHON_TEA&&!first.includes('tea')){await click('back');await click('marathon.title');first=(await state()).marathon.subs;assert(first.includes('tea'));}assert.equal(new Set(first).size,3);await shot('brief');await click('marathon.start');
  for(let round=0;round<3;round++){
   await page.evaluate(()=>{window.bot=new Bot(1,7);window.moves=[];window.fire=(type,x,y)=>moves.push({type,x,y});runLive(2);});
   await shot('round-'+round);let held=false;
   for(let frame=0;frame<4200;frame++){
    const out=await page.evaluate(()=>{moves.length=0;bot.step(1/30);return{mode:G.api.on(),moves:moves.slice()};});if(out.mode==='result')break;
    for(const p of out.moves){const x=Math.max(1,Math.min(width-1,p.x)),y=Math.max(1,Math.min(height-1,p.y));if(cd){if(p.type==='pointerdown'){await cd.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x,y}]});held=true;}else if(p.type==='pointermove'&&held)await cd.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x,y}]});else if(p.type==='pointerup'&&held){await cd.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});held=false;}}else{if(p.type==='pointerdown'){await page.mouse.move(x,y);await page.mouse.down();held=true;}else if(p.type==='pointermove')await page.mouse.move(x,y);else if(p.type==='pointerup'&&held){await page.mouse.up();held=false;}}}
    await page.evaluate(()=>{G.step(1/30);G.view.place(1/30);advance(1);});
   }
   if(held){if(cd)await cd.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});else await page.mouse.up();}
   const s=await state();console.log(width,round,s.sub,s.mode,s.fans,s.need,s.raw,s.marathon.completed,errors);assert.equal(s.mode,'result');assert(s.fans>=s.need);assert.equal(s.marathon.completed,round+1);assert.equal(await save(),base);assert.deepEqual(errors,[]);assert.deepEqual(await page.evaluate(()=>scores),[]);await shot('result-'+round);
   if(round<2)await click('marathon.next');
  }
  assert.equal(await page.evaluate(()=>localStorage.getItem('xiaxia-marathon-v1')),'1');await click('marathon.new');assert.notDeepEqual((await state()).marathon.subs,first);await page.close();
 }
}finally{await browser.close();server.kill();}
