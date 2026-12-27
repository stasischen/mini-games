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
const url='http://127.0.0.1:'+String(line).match(/port (\d+)/)[1]+'/games/block-grid/';
const browser=await chromium.launch({args:['--mute-audio']});
try {
  await mkdir(root+'test-results/restock',{recursive:true});
  for(const [width,height,lang] of [[390,844,'zh-Hant'],[1280,800,'en']]){
    const page=await browser.newPage({viewport:{width,height},hasTouch:width===390,serviceWorkers:'block'});
    const errors=[];page.on('pageerror',e=>errors.push(e.message));
    await page.addInitScript(()=>{
      let ms=0,id=0,seed=17;const q=new Map();
      Math.random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
      Date.now=()=>1700000000000+ms;performance.now=()=>ms;
      window.requestAnimationFrame=fn=>{q.set(++id,fn);return id;};window.cancelAnimationFrame=i=>q.delete(i);
      window.advance=n=>{for(let i=0;i<n;i++){ms+=50;const batch=[...q.values()];q.clear();batch.forEach(fn=>fn(ms));}};
      localStorage.setItem('moms-fridge-v1',JSON.stringify({lv:0,open:0,best:{week:40},medal:{week:2},got:{pot:1},sound:0,tut:{},runs:3}));
      window.scores=[];window.GameCabinet={submit(...args){scores.push(args)}};
    });
    await page.route('**/score-client.js*',r=>r.fulfill({contentType:'text/javascript',body:''}));
    await page.route('**/game.js*',async r=>{
      const response=await r.fetch();
      const hook=`window.inspectGame=()=>{
        const toScreen=([x,y])=>[x*SC+insetLeft,y*SC+insetTop];
        let best=-Infinity,move=null;
        if(mode==='play'&&G.ph==='play'&&!G.barge&&G.wait<=0&&!(G.dealT>0)&&!G.rot.length){
          for(const [src,items] of [['tray',G.tray],['frz',G.frz]]) for(const [i,p] of items.entries()){
            if(!p||p.t<0)continue;
            const v=variant(p.k,p.v);
            for(let y=0;y<8;y++)for(let x=0;x<8;x++){
              if(!canPut(p.k,p.v,x,y))continue;
              const rows=putRows(rowsNow(),maskOf(p),x,y);let score=0;
              for(let a=0;a<8;a++)for(let b=0;b<8;b++)if(rows[a]>>b&1){score-=10;if(!b||rows[a]>>(b-1)&1)score++;if(!a||rows[a-1]>>b&1)score++;}
              if(G.orderCount<G.order.need&&p.k===G.order.target)score+=6;
              if(score>best){best=score;const [cx,cy]=BC(x+v.w/2,y+v.h/2),f=FZ(i);move={from:toScreen(src==='tray'?trayXY(i):[f[0]+f[2]/2,f[1]+f[3]/2]),to:toScreen([cx,cy]),touch:toScreen([cx,cy+34+v.h*U/2]),src,i};}
            }
          }
          if(!move&&G.tray.some(Boolean)){
            const i=G.tray.findIndex(Boolean),t=TB(),f=FZ(G.frz.findIndex(p=>!p));
            if(G.trash>0)move={from:toScreen(trayXY(i)),to:toScreen([t[0]+t[2]/2,t[1]+t[3]/2])};
            else if(G.frz.includes(null))move={from:toScreen(trayXY(i)),to:toScreen([f[0]+f[2]/2,f[1]+f[3]/2])};
          }
        }
        return {mode,paused,order:G?.order,count:G?.orderCount,score:G?.score,phase:G?.ph,win:R?.win,move,day:G?.day,cleared:restocks.cleared,save:localStorage.getItem('moms-fridge-v1'),
          buttons:Object.fromEntries(UI.map(b=>[b.id,toScreen([b.x+b.w/2,b.y+b.h/2])]))};
      };`;
      await r.fulfill({response,body:(await response.text()).replace(/\}\)\(\);\s*$/,()=>hook+'})();')});
    });
    const tick=n=>page.evaluate(n=>advance(n),n),state=()=>page.evaluate(()=>inspectGame());
    const cd=width===390?await page.context().newCDPSession(page):null;
    const click=async id=>{const b=(await state()).buttons[id];assert(b,id);if(cd)await page.touchscreen.tap(...b);else await page.mouse.click(...b);await tick(8);};
    const shot=name=>page.screenshot({path:root+'test-results/restock/'+width+'-'+name+'.png'});
    async function drag(m){
      const dest=cd?(m.touch||m.to):m.to;
      if(cd){
        const touch=xy=>({x:xy[0],y:xy[1]});
        await cd.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[touch(m.from)]});
        for(let i=1;i<=4;i++){const p=m.from.map((v,j)=>v+(dest[j]-v)*i/4);await cd.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[touch(p)]});await tick(1);}
        await cd.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
      }else{
        await page.mouse.move(...m.from);await page.mouse.down();await page.mouse.move(...dest,{steps:5});await tick(2);await page.mouse.up();
      }
      await tick(9);
    }
    await page.goto(url+'?lang='+lang);await tick(22);await shot('title');const base=(await state()).save;
    await click('restock');await tick(24);const first=(await state()).order;assert(first);await shot('play');
    await click('pause');assert((await state()).paused);await shot('pause');await click('resume');
    let s;
    for(let i=0;i<500;i++){
      s=await state();if(s.mode==='result')break;
      if(s.move)await drag(s.move);else await tick(15);
    }
    await tick(85);s=await state();
    console.log(width,lang,first,'result',s.mode,s.win,s.count,s.score,s.day,errors);
    assert.equal(s.mode,'result');assert(s.win);assert(s.count>=first.need);assert(s.score>=first.goal);
    assert.equal(s.cleared,1);assert.equal(s.save,base);assert.deepEqual(await page.evaluate(()=>scores),[]);assert.deepEqual(errors,[]);
    await shot('result');await click('again');assert.deepEqual((await state()).order,first);await click('pause');await click('quit');await click('restock');assert.notDeepEqual((await state()).order,first);
    await page.close();
  }
}finally{await browser.close();server.kill();}
