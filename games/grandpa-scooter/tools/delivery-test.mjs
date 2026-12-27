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
const url='http://127.0.0.1:'+String(line).match(/port (\d+)/)[1]+'/games/grandpa-scooter/';
const browser=await chromium.launch({args:['--enable-unsafe-swiftshader','--mute-audio']});
try {
 await mkdir(root+'test-results/delivery',{recursive:true});
 for(const [width,height,lang] of [[390,844,'zh-Hant'],[1280,800,'en']]){
  const page=await browser.newPage({viewport:{width,height},hasTouch:width===390,serviceWorkers:'block'});
  const errors=[];page.on('pageerror',e=>errors.push(e.message));
  await page.addInitScript(()=>{
   let seed=17,ms=0,id=0;const q=new Map();Math.random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);Date.now=()=>1700000000000+ms;performance.now=()=>ms;
   window.requestAnimationFrame=fn=>{q.set(++id,fn);return id;};window.cancelAnimationFrame=i=>q.delete(i);window.advance=n=>{for(let i=0;i<n;i++){ms+=50;const b=[...q.values()];q.clear();b.forEach(fn=>fn(ms));}};
   localStorage.setItem('gs-medals','{"soy":7}');localStorage.setItem('gs-far','20');localStorage.setItem('gs-seen','1');window.scores=[];window.GameCabinet={submit(...args){scores.push(args)}};
  });
  await setup(page);await page.route('**/score-client.js*',r=>r.fulfill({contentType:'text/javascript',body:''}));
  await page.goto(url+'?lang='+lang);await ready(page);
  const tick=n=>page.evaluate(n=>window.tick(n),n);const tap=async ([x,y])=>{if(width===390)await page.touchscreen.tap(x,y);else await page.mouse.click(x,y);};
  const click=async id=>{const point=await page.evaluate(id=>{const b=G.hud.btn.find(b=>b.id===id);return b&&[b.x+b.w/2,b.y+b.h/2];},id);assert(point,id);await tap(point);await tick(28);};
  const state=()=>page.evaluate(()=>({state:G.api.state,delivery:G.api.delivery,goal:G.api.L.road,parts:G.api.build.list.map(q=>q.k),result:G.api.sh?.good,over:G.api.R?.over,kept:G.api.R?.P.filter(q=>q.on).length}));
  const save=()=>page.evaluate(()=>['medals','far','seen','builds'].map(k=>localStorage.getItem('gs-'+k)));
  const shot=name=>page.screenshot({path:root+'test-results/delivery/'+width+'-'+name+'.png'});
  await tick(30);await shot('title');const base=await save();await click('delivery');let seen=new Set();
  for(let i=0;i<6&&seen.size<3;i++){
   const plan=await page.evaluate(()=>G.TEACH[G.api.delivery.base]);const route=(await state()).delivery.base;
   if(seen.has(route)){await click('back');await click('delivery');continue;}
   for(const [part,mount] of plan){
    await click('c:'+part);
    const point=await page.evaluate(([part,mount])=>{const b=G.api.build;for(const e of G.mounts(G.api.L.who).filter(e=>e[6]===mount))for(const u of [.5,.3,.7,.15,.85]){const x=e[0]+(e[2]-e[0])*u,y=e[1]+(e[3]-e[1])*u,p=G.view.project(x,y),w=G.view.pick(...p),f=b.find({k:part,a:G.PARTS[part].a0},w[0],w[1],.6);if(f&&f.p<0&&G.mounts(G.api.L.who)[f.j][6]===mount)return p;}},[part,mount]);
    assert(point,part+' '+mount);await tap(point);await tick(20);assert((await state()).parts.includes(part));
   }
   await shot('build-'+route);await click('ride');await tick(140);await shot('ride-'+route);
   for(let j=0;j<60&&(await state()).state==='ride';j++)await tick(100);
   const s=await state();console.log(width,route,s.state,s.over,s.kept,s.result,errors);assert.equal(s.state,'end');assert(s.result);assert(s.kept>0);assert.deepEqual(await save(),base);assert.deepEqual(await page.evaluate(()=>scores),[]);assert.deepEqual(errors,[]);seen.add(route);await shot('result-'+route);if(seen.size<3)await click('delivery');
  }
  assert.equal(seen.size,3);assert.equal(await page.evaluate(()=>JSON.parse(localStorage.getItem('gs-deliveries'))),3);await page.close();
 }
}finally{await browser.close();server.kill();}
