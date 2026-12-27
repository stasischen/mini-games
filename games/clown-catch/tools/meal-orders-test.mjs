import '../../../tools/test-lock.mjs';
import assert from 'node:assert/strict';
import { chromium } from 'playwright';
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { mkdir } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
const root = fileURLToPath(new URL('../../../',import.meta.url));
const server = spawn('python3',['-u','-m','http.server','0','--bind','127.0.0.1','--directory',root],{stdio:['ignore','pipe','ignore']});
const [line] = await once(server.stdout,'data');
const url = 'http://127.0.0.1:'+String(line).match(/port (\d+)/)[1]+'/games/clown-catch/';
const browser = await chromium.launch({args:['--mute-audio']});
try {
  await mkdir(root+'test-results/meal-orders',{recursive:true});
  for(const [width,height,lang] of [[390,844,'zh-Hant'],[1280,800,'en']]) {
    const page=await browser.newPage({viewport:{width,height},hasTouch:width===390,serviceWorkers:'block'});
    const errors=[];page.on('pageerror',e=>errors.push(e.message));
    await page.addInitScript(()=>{
      let ms=0,id=0,seed=41;const queue=new Map();
      Math.random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
      Date.now=()=>1700000000000+ms;performance.now=()=>ms;
      window.requestAnimationFrame=fn=>{queue.set(++id,fn);return id;};
      window.cancelAnimationFrame=i=>queue.delete(i);
      window.advance=n=>{for(let i=0;i<n;i++){ms+=50;const batch=[...queue.values()];queue.clear();batch.forEach(fn=>fn(ms));}};
      localStorage.setItem('grandma-feast-v1',JSON.stringify({lv:0,open:0,best:{dinner:20},medal:{},dex:{rice:1},bowl:0,sound:0,tut:0,runs:2,seen:0}));
      window.scores=[]; window.GameCabinet={submit(...args){scores.push(args)}};
    });
    await page.route('**/score-client.js*',r=>r.fulfill({contentType:'text/javascript',body:''}));
    await page.route('**/game.js*',async r=>{
      const response=await r.fetch();
      const hook=`window.inspectGame=()=>({
        mode,paused,order:G?.order,counts:G?.order&&orderCounts(G.order,G.list),win:R?.win, hp:G?.hp,
        target:G?.fall.find(f=>f.st==='fall')?.x, tx:G?.tx, sc:SC, ox:OX, served:G?.served,
        eat:G?.st.length&&!G.eatCd&&!G.choke,belt:G?.belly>=G?.cap-8&&G?.belts,
        answer:G?.ask&&!G.ask.done&&G.ask.T-G.ask.t>.4?'ans'+G.ask.ok:null,
        saved:localStorage.getItem('grandma-feast-v1'), cleared:orders.cleared,
        buttons:Object.fromEntries(UI.map(b=>[b.id,[(b.x+b.w/2)*SC+insetLeft,(b.y+b.h/2)*SC+insetTop]]))
      });`;
      await r.fulfill({response,body:(await response.text()).replace(/\}\)\(\);\s*$/,()=>hook+'})();')});
    });
    const state=()=>page.evaluate(()=>inspectGame()),tick=n=>page.evaluate(n=>advance(n),n);
    const cd=width===390?await page.context().newCDPSession(page):null;
    let held=false,px=width/2;
    const release=async()=>{if(held){await cd.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});held=false;}};
    const move=async s=>{
      if(s.target==null)return;
      if(!cd){await page.mouse.move((s.ox+s.target)*s.sc,300);return;}
      if(!held){px=width/2;await cd.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:px,y:height*.55}]});held=true;}
      const next=Math.min(width-8,Math.max(8,px+(s.target-s.tx)*s.sc/1.15));
      if(Math.abs(next-px)<1)return;
      await cd.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:next,y:height*.55}]});
      px=next;
      if(px<=8||px>=width-8)await release();
    };
    const click=async id=>{await release();const b=(await state()).buttons[id];assert(b,id);if(cd)await page.touchscreen.tap(...b);else await page.mouse.click(...b);await tick(2);};
    const shot=name=>page.screenshot({path:root+'test-results/meal-orders/'+width+'-'+name+'.png'});
    await page.goto(url+'?lang='+lang);await tick(30);await shot('title');
    const base=(await state()).saved;await click('order');await tick(26);await shot('start');
    const first=(await state()).order;assert(first);assert.equal(first.targets.length,2);
    await click('pause');assert((await state()).paused);await shot('pause');await click('resume');
    let s;
    for(let i=0;i<3400;i++){
      s=await state();if(s.mode==='result')break;
      if(s.answer)await click(s.answer);
      else if(s.belt)await click('belt');
      else if(s.eat)await click('eat');
      await move(await state());await tick(2);
    }
    await release();await tick(80);s=await state();
    console.log(width,lang,first.li,first.targets,s.counts,s.mode,s.win,s.hp,errors);
    assert.equal(s.mode,'result');assert(s.win);assert(s.counts.every(n=>n>=first.goal));
    assert.equal(s.saved,base);assert.equal(s.cleared,1);assert.deepEqual(await page.evaluate(()=>scores),[]);assert.deepEqual(errors,[]);
    await shot('result');
    await click('again');assert.deepEqual((await state()).order,first);
    await click('pause');await click('quit');await click('order');
    assert.notDeepEqual((await state()).order,first);
    await page.close();
  }
} finally {await browser.close();server.kill();}
