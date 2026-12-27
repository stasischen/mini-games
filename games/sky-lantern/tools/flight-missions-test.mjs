import '../../../tools/test-lock.mjs';
import assert from 'node:assert/strict';
import { chromium } from 'playwright';
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { mkdir } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
const root = fileURLToPath(new URL('../../../', import.meta.url));
const server = spawn('python3', ['-u', '-m', 'http.server', '0', '--bind', '127.0.0.1', '--directory', root], {stdio:['ignore','pipe','ignore']});
const [line] = await once(server.stdout,'data');
const url = 'http://127.0.0.1:' + String(line).match(/port (\d+)/)[1] + '/games/sky-lantern/';
const browser = await chromium.launch({args:['--mute-audio','--enable-unsafe-swiftshader','--no-proxy-server']});
try {
  await mkdir(root+'test-results/flight-missions',{recursive:true});
  for (const [width,height,lang] of [[390,844,'zh-Hant'],[1280,800,'en']]) {
    const page = await browser.newPage({viewport:{width,height},hasTouch:width===390,serviceWorkers:'block'});
    const errors = []; page.on('pageerror',e=>{errors.push(e.message);console.log('page error',e.message);});
    await page.addInitScript(() => {
      let ms=0, id=0; const queue=new Map();
      window.requestAnimationFrame=fn=>{queue.set(++id,fn);return id;};
      window.cancelAnimationFrame=id=>queue.delete(id);
      window.advance=n=>{for(let i=0;i<n;i++){ms+=50;const batch=[...queue.values()];queue.clear();batch.forEach(fn=>fn(ms));}};
      localStorage.setItem('sky-run',JSON.stringify({n:2,level:'normal',mine:0,got:[0],fall:0,hit:2,time:12}));
      localStorage.setItem('sky-book','[0,2]');
    });
    await page.goto(url+'?lang='+lang);
    await page.waitForFunction(()=>G.api?.state==='title'&&document.getElementById('load').hidden,null,{polling:50,timeout:120000}).catch(async e=>{console.log(await page.evaluate(()=>({state:G.api?.state,error:document.getElementById('err').textContent,load:document.getElementById('lt').textContent})));throw e;});
    await page.evaluate(()=>{
      const render=G.view.r.render.bind(G.view.r);
      G.view.r.render=(...args)=>{if(!window.fast)render(...args);};
      advance(5);
    });
    const snapshot=()=>page.evaluate(()=>({run:localStorage.getItem('sky-run'),book:localStorage.getItem('sky-book')}));
    const base=await snapshot();
    const status=()=>page.evaluate(()=>({state:G.api.state,wait:G.api.wait,mission:G.api.run?.mission,cue:G.api.sim.cue,stat:G.api.sim.stat,mode:G.api.sim.mode,s:G.api.sim.s,paper:G.api.sim.paper}));
    const idle=()=>page.waitForFunction(()=>!G.api.busy,null,{polling:50,timeout:30000});
    const step=n=>page.evaluate(n=>{window.fast=true;advance(n);window.fast=false;},n);
    const shot=async name=>{await step(1);await page.evaluate(()=>advance(1));await page.screenshot({path:root+'test-results/flight-missions/'+width+'-'+name+'.png'});};
    const click=async selector=>{const el=page.locator(selector);if(width===390)await el.tap();else await el.click();};
    await shot('title');
    const rect=await page.locator('#mission').boundingBox();assert(rect.y+rect.height<=height);
    await click('#mission');await idle();
    const desired=process.env.SKY_TEST_KIND;
    let first=await status();
    for(let attempt=0;desired&&first.mission?.kind!==desired&&attempt<14;attempt++){
      await click('#pause');await click('#m2');await idle();first=await status();
    }
    assert(first.mission);
    if(desired)assert.equal(first.mission.kind,desired);
    await shot('start');
    assert.equal(await page.evaluate(()=>G.api.sim.obs.some(o=>o.s===G.api.run.mission.center&&(o.k==='cloud'||o.k==='wind'))),true);
    await click('#pause');await shot('pause');await click('#m1');
    const cd=width===390?await page.context().newCDPSession(page):null;
    let held=false;
    const hold=async on=>{
      if(held===on)return;
      if(cd) await cd.send('Input.dispatchTouchEvent',{type:on?'touchStart':'touchEnd',touchPoints:on?[{x:width/2,y:height*.72}]:[]});
      else if(on) await page.keyboard.down('Space'); else await page.keyboard.up('Space');
      held=on;
    };
    let info;
    for(let i=0;i<1300;i++){
      info=await status();if(info.state==='over')break;
      await hold(info.wait||info.cue==='hold');await step(3);
    }
    await hold(false);
    console.log(width,lang,first.mission,info.state,info.mode,info.stat,info.paper);
    assert.equal(info.state,'over');assert.equal(info.mode,'clear');assert(info.stat[first.mission.kind]>=first.mission.target);
    assert.equal(await page.locator('#mh').textContent(),await page.evaluate(()=>MGI18N.t('mission.success')));
    assert.equal(await page.evaluate(()=>JSON.parse(localStorage.getItem('sky-missionBest'))),1);
    assert.deepEqual(await snapshot(),base);assert.deepEqual(errors,[]);
    await shot('result');await click('#m1');await idle();assert.deepEqual((await status()).mission,first.mission);
    await click('#pause');await click('#m2');await idle();
    const second=(await status()).mission;assert.notDeepEqual(second,first.mission);
    await click('#pause');await click('#m3');await idle();
    assert.deepEqual(await snapshot(),base);
    assert.match(await page.locator('#mission').textContent(),/1/);
    await page.close();
  }
} finally {await browser.close();server.kill();}
