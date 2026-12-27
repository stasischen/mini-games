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
const url='http://127.0.0.1:'+String(line).match(/port (\d+)/)[1]+'/games/garbage-truck/';
const browser=await chromium.launch({args:['--enable-unsafe-swiftshader','--mute-audio']});
try{
 await mkdir(root+'test-results/district',{recursive:true});
 for(const [width,height,lang] of [[390,844,'zh-Hant'],[1280,800,'en'],[390,844,'en'],[1280,800,'zh-Hant']]){
  const page=await browser.newPage({viewport:{width,height},hasTouch:width===390,serviceWorkers:'block'});
  const errors=[];page.on('pageerror',e=>errors.push(e.message));
  await page.addInitScript(()=>{
   let seed=17;Math.random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
   window.advance=()=>{};const raf=window.requestAnimationFrame;window.requestAnimationFrame=fn=>window.__g?0:raf.call(window,fn);
   localStorage.setItem('gtruck_best','50');localStorage.setItem('gtruck_rank','A');localStorage.setItem('gtruck_plays','2');localStorage.setItem('gtruck_mute','1');window.scores=[];window.GameCabinet={submit(...args){scores.push(args)}};
  });
  await setup(page);await page.route('**/score-client.js*',r=>r.fulfill({contentType:'text/javascript',body:''}));
  await page.goto(url+'?lang='+lang);await ready(page);
  const tick=n=>page.evaluate(n=>{const g=__g;for(let i=0;i<n;i++)g.update(.04);g.hud.draw();},n);
  const state=()=>page.evaluate(()=>{const g=__g,kind=g.trial?.kind;
    const food=g.L.T.find(f=>!f.got&&f.s>=g.s&&f.s<g.s+45&&f.h<g.h+1.5);
    const o=g.L.O.slice(g.po_i).find(o=>!o.st&&o.s1>g.s+2&&o.s1<g.s+30&&o.k!=='dog');
    let target=kind==='collect'&&food?food.x:0;
    if(o&&Math.abs(target-o.x)<o.d[0]+1&&kind!=='speed')target=o.x>0?-3.5:3.5;
    return{mode:g.mode,trial:g.trial,time:g.time,kg:g.kg,hits:g.hits,tx:g.tx,w:g.tr.at(g.s).w,target,jump:!!o&&g.h<.05&&Math.abs(g.x-o.x)<o.d[0]+1,fire:g.fire,
      buttons:Object.fromEntries(Object.entries(g.hud.B).map(([k,b])=>[k,[b.x+b.w/2,b.y+b.h/2]]))};});
  const cd=width===390?await page.context().newCDPSession(page):null;
  const tap=async p=>{if(cd)await page.touchscreen.tap(...p);else await page.mouse.click(...p);};
  const click=async id=>{const p=(await state()).buttons[id];assert(p,id);await tap(p);await tick(4);};
  const shot=async name=>{await page.evaluate(()=>__g.render());await page.screenshot({path:root+'test-results/district/'+width+'-'+lang+'-'+name+'.png'});};
  const saves=()=>page.evaluate(()=>['gtruck_best','gtruck_rank','gtruck_plays'].map(k=>localStorage.getItem(k)));
  await tick(20);await shot('title');const base=await saves();await click('trial');const seen=new Set();
  for(let pass=0;pass<9&&seen.size<3;pass++){
   let s=await state();const kind=s.trial.kind;if(seen.has(kind)){await click('pause');await click('home');await click('trial');continue;}await shot(kind+'-start');
   let x=width*.5,y=height*.45,held=false,dash=false;
   const release=async()=>{if(cd&&held){await cd.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});held=false;}else if(!cd&&held){await page.mouse.up();held=false;}if(dash&&!cd){await page.keyboard.up('Shift');dash=false;}};
   for(let i=0;i<600&&s.mode!=='res';i++){
    if(!held){x=width*.5;if(cd)await cd.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x,y,id:1}]});else{await page.mouse.move(x,y);await page.mouse.down();}held=true;}
    let next=Math.max(8,Math.min(width-8,x+(s.target-s.tx)*Math.min(width,560)*.46/(2*s.w)));
    if(cd){const p=[{x:next,y,id:1}];if(kind==='speed'&&s.fire>=10&&s.buttons.dash){p.push({x:s.buttons.dash[0],y:s.buttons.dash[1],id:2});if(!dash){await cd.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:p});dash=true;}}else if(dash){await release();dash=false;continue;}await cd.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:p});if(s.jump&&!dash){await cd.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:next,y:y-50,id:1}]});await cd.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:p});}}
    else{await page.mouse.move(next,y);if(kind==='speed'&&!dash&&s.fire>=10){await page.keyboard.down('Shift');dash=true;}if(s.jump)await page.keyboard.press('Space');}
    x=next;await tick(2);s=await state();
   }
   await release();await tick(30);s=await state();console.log(width,lang,kind,s.mode,s.trial.win,s.kg,s.hits,s.time,errors);assert.equal(s.mode,'res');assert(s.trial.win);assert.deepEqual(await saves(),base);assert.deepEqual(await page.evaluate(()=>scores),[]);assert.deepEqual(errors,[]);await shot(kind+'-result');seen.add(kind);await click('trial');assert.notEqual((await state()).trial.kind,kind);
  }
  assert.equal(seen.size,3);await click('pause');await click('home');assert.deepEqual(await saves(),base);await page.close();
 }
}finally{await browser.close();server.kill();}
