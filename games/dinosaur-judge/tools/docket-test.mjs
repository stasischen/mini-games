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
const url='http://127.0.0.1:'+String(line).match(/port (\d+)/)[1]+'/games/dinosaur-judge/';
const browser=await chromium.launch({args:['--enable-unsafe-swiftshader','--mute-audio']});
try{
 await mkdir(root+'test-results/docket',{recursive:true});
 for(const [width,height,lang] of [[390,844,'zh-Hant'],[1280,800,'en']]){
  const page=await browser.newPage({viewport:{width,height},hasTouch:width===390,serviceWorkers:'block'});
  const errors=[];page.on('pageerror',e=>errors.push(e.message));
  await page.addInitScript(()=>{
   let seed=17;Math.random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
   window.advance=()=>{};const realRAF=window.requestAnimationFrame;let frames=0;window.requestAnimationFrame=f=>{if(frames++<10)return realRAF.call(window,f);return 0;};
   localStorage.setItem('dinojudge_best','123');localStorage.setItem('dinojudge_run',JSON.stringify({ci:2,score:500,res:[],ate:0}));
   window.scores=[];window.GameCabinet={submit(...args){scores.push(args)}};
  });
  await setup(page);await page.route('**/score-client.js*',r=>r.fulfill({contentType:'text/javascript',body:''}));
  await page.goto(url+'?lang='+lang);await ready(page);
  const tick=n=>page.evaluate(n=>{const g=__g;for(let i=0;i<n;i++){g.update(.05);if(i%4===3)g.hud.draw(g,.2);}g.hud.draw(g,.05);},n);
  const state=()=>page.evaluate(()=>{const g=__g;
   const boards=g.boards.filter(b=>b.ph<2&&b.t>.2).sort((a,b)=>b.t/b.hold-a.t/a.hold),target=boards.find(b=>b.tut?!!g.tut:!!b.e.L);
   const items=g.items.filter(b=>!b.dead&&b.t>.1).sort((a,b)=>b.t/b.d-a.t/a.d);
   return{mode:g.mode,mt:g.mt,trial:g.trial,anger:g.anger,score:g.score,ci:g.ci,paused:g.paused,
    point:target?g.pj(target.m.position).slice(0,2):null,number:target?boards.indexOf(target)+1:null,
    item:items.length?g.pj(g.mid(items[0])).slice(0,2):null,
    verdict:g.C?.v?.reduce((best,v,i,a)=>v[3]>a[best][3]?i:best,0),
    buttons:Object.fromEntries(g.hud.b.map(b=>[b.id,[b.x+b.w/2,b.y+b.h/2]]))};});
  const tap=async p=>{if(width===390)await page.touchscreen.tap(...p);else await page.mouse.click(...p);};
  const click=async id=>{const p=(await state()).buttons[id];assert(p,id);await tap(p);await tick(3);};
  const shot=async name=>{await page.evaluate(()=>__g.render());await page.screenshot({path:root+'test-results/docket/'+width+'-'+name+'.png'});};
  const saves=()=>page.evaluate(()=>['dinojudge_best','dinojudge_run'].map(k=>localStorage.getItem(k)));
  await shot('title');const base=await saves();await click('trial');const first=(await state()).trial.cases;assert.equal(new Set(first).size,3);
  let s;const seen=new Set();
  for(let i=0;i<8000;i++){
   s=await state();if(s.mode==='final')break;
   if(!seen.has(s.mode)&&['card','debate','verdict','news','riot'].includes(s.mode)&&s.mt>1){await shot(s.mode);seen.add(s.mode);}
   if(s.mode==='debate'&&s.point){if(width===390){await page.evaluate(()=>__g.cam.updateMatrixWorld());await tap((await state()).point);}else await page.keyboard.press(String(s.number));await tick(2);}
   else if(s.mode==='verdict'&&s.mt>.65&&s.buttons['v'+s.verdict])await click('v'+s.verdict);
   else if(['riot','rally'].includes(s.mode)&&s.item){if(width===390)await tap(s.item);else await page.keyboard.press('Space');await tick(2);}
   else if(['card','news','power','fail'].includes(s.mode)&&s.mt>1.25){const id=['go','hit','next','re'].find(k=>s.buttons[k]);if(id)await click(id);else await tick(4);}
   else await tick(5);
  }
  s=await state();console.log(width,lang,first,s.mode,s.trial?.win,s.trial?.rows.length,s.trial?.stars,s.anger,errors);
  assert.equal(s.mode,'final');assert(s.trial.win);assert.deepEqual(await saves(),base);assert.deepEqual(await page.evaluate(()=>scores),[]);assert.deepEqual(errors,[]);
  await tick(30);await shot('result');await click('again');await tick(12);assert.equal((await state()).mode,'title');assert.deepEqual(await saves(),base);await click('trial');assert.notDeepEqual((await state()).trial.cases,first);
  await page.close();
 }
}finally{await browser.close();server.kill();}
