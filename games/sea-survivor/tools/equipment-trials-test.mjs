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
const url='http://127.0.0.1:'+String(line).match(/port (\d+)/)[1]+'/games/sea-survivor/';
const browser=await chromium.launch({args:['--mute-audio']});
try{
 await mkdir(root+'test-results/equipment-trials',{recursive:true});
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
   localStorage.setItem('it-flies-v1',JSON.stringify({stage:0,best:{flat:{k:10,t:5}},cash:100,up:{hp:2},seen:{},sound:1,runs:2,evos:{}}));
   window.scores=[];window.GameCabinet={submit(...args){scores.push(args)}};
  });
  await page.route('**/score-client.js*',r=>r.fulfill({contentType:'text/javascript',body:''}));
  await page.route('**/game.js*',async r=>{
   const response=await r.fetch();
   const hook=`window.inspectTrial=()=>{
    const p=G?.p;let direction=[0,0],best=-Infinity;
    if(p&&mode==='play')for(let dx=-1;dx<=1;dx++)for(let dy=-1;dy<=1;dy++){
      const x=p.x+dx*44,y=p.y+dy*44;
      if(x<35||x>G.w-35||y<80||y>G.h-40||inItem(x,y,11))continue;
      const distance=o=>Math.hypot(o.x-x,o.y-y);
      let score=-Math.hypot(x-G.w/2,y-G.h/2)/320;
      for(const bug of G.bugs)score-=Math.max(0,110-distance(bug))**2/1000;
      for(const d of G.drops)if(!d.mag)score+=180/(distance(d)+32);
      if(score>best){best=score;direction=[dx,dy];}
    }
    const order=['racket','coil','slipper','trap','gecko','spray','amulet','fan','vacuum','soup','drink'];
    const rank=G?.cards?.map(c=>c.t==='evo'?-1:c.t==='w'?order.indexOf(c.k):order.includes(c.k)?order.indexOf(c.k)+9:99)||[];
    return{mode,paused,trial,win:R?.win,clears:trialClears,kills:G?.kills,time:G?.t,hp:G?.p.hp,ready:G?.cardT>.3,power:G?.ult,
      weapons:Object.keys(G?.w4||{}),cards:G?.cards,card:rank.indexOf(Math.min(...rank)),direction,
      save:localStorage.getItem('it-flies-v1'),
      buttons:Object.fromEntries(UI.map(b=>[b.id,[(b.x+b.w/2)*SC,(b.y+b.h/2)*SC]]))
    };
   };`;
   await r.fulfill({response,body:(await response.text()).replace(/\}\)\(\);\s*$/,hook+'})();')});
  });
  const state=()=>page.evaluate(()=>inspectTrial()),tick=n=>page.evaluate(n=>advance(n),n);
  const tap=async p=>{if(width===390)await page.touchscreen.tap(...p);else await page.mouse.click(...p);};
  const click=async id=>{const p=(await state()).buttons[id];assert(p,id);await tap(p);await tick(3);};
  const shot=name=>page.screenshot({path:root+'test-results/equipment-trials/'+width+'-'+name+'.png'});
  await page.goto(url+'?lang='+lang);await tick(60);await shot('title');const base=(await state()).save;
  await click('trial');const seen=new Set(),cd=width===390?await page.context().newCDPSession(page):null;
  let held=false,keys=new Set();
  const release=async()=>{if(cd&&held){await cd.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});held=false;}for(const k of keys)await page.keyboard.up(k);keys.clear();};
  const move=async([x,y])=>{
    if(cd){const ox=width*.5,oy=height*.63;
      if(!held){await cd.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:ox,y:oy}]});held=true;}
      await cd.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:ox+x*36,y:oy+y*36}]});
    }else{
      const want=new Set([x<0?'a':x>0?'d':null,y<0?'w':y>0?'s':null].filter(Boolean));
      for(const k of keys)if(!want.has(k))await page.keyboard.up(k);for(const k of want)if(!keys.has(k))await page.keyboard.down(k);keys=want;
    }
  };
  for(let pass=0;pass<9&&seen.size<3;pass++){
   let s=await state();const id=s.trial.si;if(seen.has(id)){await click('pause');await click('quit');await click('trial');continue;}await shot(id+'-play');await click('pause');await shot('pause');await click('resume');
   for(let i=0;i<1800&&s.mode!=='result';i++){
    if(s.mode==='level'){await release();if(s.ready&&s.buttons['card'+s.card])await click('card'+s.card);else await tick(4);}
    else if(s.mode==='play'){
      if(s.power>=1&&s.buttons.mom){await release();await click('mom');}
      await move(s.direction);await tick(5);
    }else await tick(3);
    s=await state();
    assert(s.weapons.every(k=>s.trial.tools.includes(k)));
   }
   await release();
   console.log(width,lang,id,s.mode,s.win,s.kills,s.time,s.hp,s.clears,errors);
   assert.equal(s.mode,'result');assert(s.win);assert.equal(s.save,base);assert.deepEqual(errors,[]);assert.deepEqual(await page.evaluate(()=>scores),[]);
   await shot(id+'-result');seen.add(id);await click('trial');assert.notEqual((await state()).trial.si,id);
  }
  assert.equal(seen.size,3);await click('pause');await click('quit');await click('title');assert.equal((await state()).save,base);
  await page.close();
 }
}finally{await browser.close();server.kill();}
