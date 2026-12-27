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
const url='http://127.0.0.1:'+String(line).match(/port (\d+)/)[1]+'/games/piano/';
const browser=await chromium.launch({args:['--mute-audio']});
try {
  await mkdir(root+'test-results/chart-challenge',{recursive:true});
  for(const [width,height,lang] of [[390,844,'zh-Hant'],[1280,800,'en']]){
    const page=await browser.newPage({viewport:{width,height},hasTouch:width===390,serviceWorkers:'block'});
    const errors=[];page.on('pageerror',e=>errors.push(e.message));
    await page.addInitScript(()=>{
      window.AudioContext=window.webkitAudioContext=undefined;
      let ms=0,id=0,seed=19;const q=new Map();
      Math.random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
      Date.now=()=>1700000000000+ms;performance.now=()=>ms;
      window.requestAnimationFrame=fn=>{q.set(++id,fn);return id;};window.cancelAnimationFrame=i=>q.delete(i);
      window.advance=n=>{for(let i=0;i<n;i++){ms+=33;const batch=[...q.values()];q.clear();batch.forEach(fn=>fn(ms));}};
      localStorage.setItem('alley-band-v1',JSON.stringify({li:0,open:0,diff:1,best:{elise1:70},star:{},hh:{chop:4},ttl:{},sound:0,tut:0,off:0,runs:3}));
      window.scores=[];window.GameCabinet={submit(...args){scores.push(args)}};
    });
    await page.route('**/score-client.js*',r=>r.fulfill({contentType:'text/javascript',body:''}));
    await page.route('**/game.js*',async r=>{
      const response=await r.fetch();
      const hook=`window.inspectGame=()=>{
        const time=S?vt():0,coord=(x,y)=>[x*SC+insetLeft,y*SC+insetTop],
          point=l=>coord(OX()+(S.lane[l].pos+.5)*LW,Y.bell+28);
        const due=mode==='play'&&!paused&&!resume&&!S.over&&!S.win?S.notes.filter(n=>!n.st&&n.k!=='baby'&&(n.k==='mash'?time>=n.t&&time<n.t+n.d:time>=n.t&&time<n.t+.09)).map(n=>({id:n.l,kind:n.k,lane:S.lane[n.l].pos,point:point(n.l)})):[];
        return {mode,paused,challenge:S?.challenge,due,holds:S?.lane.map(l=>!!l.hold),positions:S?.lane.map(l=>l.pos),
          accuracy:S?accOf():0,combo:S?.maxc,win:R?.win,cleared:chartBest.cleared,save:localStorage.getItem('alley-band-v1'),
          buttons:Object.fromEntries(UI.map(b=>[b.id,coord(b.x+b.w/2,b.y+b.h/2)]))};
      };`;
      await r.fulfill({response,body:(await response.text()).replace(/\}\)\(\);\s*$/,()=>hook+'})();')});
    });
    const tick=n=>page.evaluate(n=>advance(n),n),state=()=>page.evaluate(()=>inspectGame());
    const cd=width===390?await page.context().newCDPSession(page):null,held=new Map(),keys='dfjk';
    const release=async id=>{
      const h=held.get(id);if(!h)return;
      if(cd)await cd.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
      else await page.keyboard.up(h.key);
      held.delete(id);
    };
    const tap=async note=>{if(cd)await page.touchscreen.tap(...note.point);else await page.keyboard.press(keys[note.lane]);};
    const click=async id=>{for(const h of held.keys())await release(h);const p=(await state()).buttons[id];assert(p,id);if(cd)await page.touchscreen.tap(...p);else await page.mouse.click(...p);await tick(6);};
    const shot=name=>page.screenshot({path:root+'test-results/chart-challenge/'+width+'-'+name+'.png'});
    await page.goto(url+'?lang='+lang);await tick(25);await shot('title');const base=(await state()).save;
    await click('chart');await tick(18);
    let first=(await state()).challenge;
    const desired=process.env.CHART_TEST_KIND;
    for(let i=0;desired&&first.kind!==desired&&i<12;i++){
      await click('pause');await click('quit');await click('chart');await tick(18);first=(await state()).challenge;
    }
    assert(first);if(desired)assert.equal(first.kind,desired);
    assert(first.pos.some((v,i)=>v!==i));assert.deepEqual((await state()).positions,first.pos);
    await shot('play');await click('pause');assert((await state()).paused);await shot('pause');await click('resume');
    let s;
    for(let i=0;i<8000;i++){
      s=await state();if(s.mode==='result')break;
      for(const id of held.keys())if(!s.holds[id])await release(id);
      for(const n of s.due.filter(n=>n.kind!=='hold')){
        if(cd&&held.size)continue;
        if(!held.has(n.id))await tap(n);
      }
      for(const n of s.due.filter(n=>n.kind==='hold')){
        if(held.has(n.id)||cd&&held.size)continue;
        if(cd)await cd.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:n.point[0],y:n.point[1]}]});
        else await page.keyboard.down(keys[n.lane]);
        held.set(n.id,{key:keys[n.lane]});
      }
      await tick(s.due.length||held.size?1:2);
    }
    for(const id of held.keys())await release(id);
    await tick(60);s=await state();
    console.log(width,lang,{li:first.li,kind:first.kind,goal:first.goal,positions:first.pos},s.mode,s.win,s.accuracy,s.combo,errors);
    assert.equal(s.mode,'result');assert(s.win);assert.equal(s.cleared,1);assert.equal(s.save,base);assert.deepEqual(await page.evaluate(()=>scores),[]);assert.deepEqual(errors,[]);
    await shot('result');await click('again');assert.deepEqual((await state()).challenge,first);
    await click('pause');await click('quit');await click('chart');assert.notDeepEqual((await state()).challenge,first);
    await page.close();
  }
}finally{await browser.close();server.kill();}
