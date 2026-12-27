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
const url='http://127.0.0.1:'+String(line).match(/port (\d+)/)[1]+'/games/bubble-pop/';
const browser=await chromium.launch();
try{
  await mkdir(root+'test-results/precision',{recursive:true});
  for(const [width,height,lang] of [[390,844,'zh-Hant'],[1280,800,'en']]){
    const page=await browser.newPage({viewport:{width,height},hasTouch:width===390,serviceWorkers:'block'});
    const errors=[];page.on('pageerror',e=>errors.push(e.message));
    await page.addInitScript(()=>{
      let seed=17,ms=0,id=0;
      Math.random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
      Date.now=()=>1700000000000+ms;performance.now=()=>ms;
      const queue=new Map();window.requestAnimationFrame=fn=>{queue.set(++id,fn);return id;};window.cancelAnimationFrame=i=>queue.delete(i);
      window.advance=n=>{for(let i=0;i<n;i++){ms+=50;const batch=[...queue.values()];queue.clear();batch.forEach(fn=>fn(ms));}};
    });
    await page.route('**/game.js*',async route=>{
      const response=await route.fetch();
      const hook=`window.inspectGame=()=>({mode,phase:G?.ph,wall:G?.w,need:G?.need,got:G?.got,ammo:G?.ammo,challenge:G?.challenge,
        result:R?.completed,win:R?.win,save:SV,buttons:Object.fromEntries(UI.map(b=>[b.id,[(b.x+b.w/2)*SC+insetLeft,(b.y+b.h/2)*SC+insetTop]]))});
        window.targetPoint=(want,touch)=>{
          if(G.ph!=='play'||G.cd>0||G.shots.length)return null;
          const b=live().find(o=>!!o.target===want&&!o.held&&o.vis>.8&&G.wt>o.bt&&o.x>25&&o.x<365);
          if(!b)return null;
          const x=b.x+(b.vx||0)*flight(G.gun), y=b.y+(b.vy||0)*flight(G.gun), [tx,ty]=land(G.gun,x,y);
          const ax=G.gun.k==='mir'?390+26*G.wind-x:2*x-tx;
          return [(OX+ax)*SC+insetLeft,(2*y-ty+(touch?84:0))*SC+insetTop];
        };`;
      await route.fulfill({response,body:(await response.text()).replace(/\}\)\(\);\s*$/,()=>hook+'})();')});
    });
    const tick=n=>page.evaluate(n=>advance(n),n), state=()=>page.evaluate(()=>inspectGame());
    async function point(coords){if(width===390)await page.touchscreen.tap(...coords);else await page.mouse.click(...coords);await tick(11);}
    async function click(id){const coords=(await state()).buttons[id];assert(coords,id);await point(coords);}
    const shot=name=>page.screenshot({path:root+'test-results/precision/'+width+'-'+name+'.png'});
    await page.goto(url+'?lang='+lang);await tick(20);await click('sound');await shot('title');
    const base=(await state()).save;
    await click('precision');await tick(50);await shot('play');
    const start=await state();
    const decoy=await page.evaluate(touch=>targetPoint(false,touch),width===390);assert(decoy);
    await point(decoy);assert.equal((await state()).challenge.total,0);
    assert.equal((await state()).ammo,start.ammo-1);
    let previousWall=0;
    for(let i=0;i<250&&(await state()).mode==='play';i++){
      const s=await state();
      if(s.wall!==previousWall){previousWall=s.wall;await shot('round-'+s.wall);}
      const coords=await page.evaluate(touch=>targetPoint(true,touch),width===390);
      if(coords)await point(coords);else await tick(10);
    }
    await tick(55);
    const result=await state();
    console.log(width,lang,'win',result.win,'rounds',result.result,'targets',result.challenge.total,'streak',result.challenge.bestStreak,'errors',errors);
    assert.equal(result.mode,'result');assert.equal(result.result,3);assert(result.win);
    assert.deepEqual(result.save.best,base.best);assert.deepEqual(result.save.got,base.got);assert.deepEqual(result.save.star,base.star);
    assert.equal(result.save.open,base.open);assert.equal(result.save.precisionBest.total,18);
    assert.deepEqual(errors,[]);await shot('result');
    await click('again');assert.equal((await state()).wall,0);
    await page.close();
  }
}finally{await browser.close();server.kill();}
