import '../../../tools/test-lock.mjs';
import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import {spawn} from 'node:child_process';
import {once} from 'node:events';
import {mkdir} from 'node:fs/promises';
import {fileURLToPath} from 'node:url';
const root=fileURLToPath(new URL('../../../',import.meta.url));
const server=spawn('python3',['-u','-m','http.server','0','--bind','127.0.0.1','--directory',root],{stdio:['ignore','pipe','ignore']});
const [line]=await once(server.stdout,'data');
const url='http://127.0.0.1:'+String(line).match(/port (\d+)/)[1]+'/games/survivor/';
const browser=await chromium.launch({args:['--mute-audio']});
try{
 await mkdir(root+'test-results/loadout-contract',{recursive:true});
 for(const [width,height,lang] of [[390,844,'zh-Hant'],[1280,800,'en']]){
  const page=await browser.newPage({viewport:{width,height},hasTouch:width===390,serviceWorkers:'block'});
  const errors=[];page.on('pageerror',e=>errors.push(e.message));
  await page.addInitScript(()=>{
   let seed=17;Math.random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);window.requestAnimationFrame=()=>0;
   localStorage.setItem('arcade-survivor-best-seconds-v1','100');localStorage.setItem('arcade-survivor-trial-best-seconds-v1',JSON.stringify({teacher:22}));window.scores=[];window.GameCabinet={submit(...args){scores.push(args)}};
  });
  await page.route('**/score-client.js*',r=>r.fulfill({contentType:'text/javascript',body:''}));
  await page.goto(url+'?lang='+lang,{waitUntil:'domcontentloaded'});await page.locator('#contractButton:visible').waitFor({timeout:120000});
  const cd=width===390?await page.context().newCDPSession(page):null;
  const click=async selector=>{const b=page.locator(selector);if(cd)await b.tap();else await b.click();};
  const snapshot=()=>page.evaluate(()=>{const p=state.player;let best=-Infinity,dir=[0,0];if(state.mode==='playing')for(let x=-1;x<=1;x++)for(let y=-1;y<=1;y++){
    const dx=x*35,dy=y*35;const distance=o=>Math.hypot(deltaX(o.x,p.x)-dx,deltaY(o.y,p.y)-dy);let score=0;
    const live=state.enemies.filter(e=>e.alive), close=state.contract?.weapons.some(k=>k==='candy-sword'||k==='candy-hammer');
    for(const e of live)score-=Math.max(0,(close?45:100)-distance(e))**2/1500;
    if(close&&live.length)score-=Math.abs(Math.min(...live.map(distance))-65)/28;
    for(const g of state.gems)if(g.alive)score+=110/(distance(g)+25);
    if(score>best){best=score;dir=[x,y];}
   }return{mode:state.mode,contract:state.contract,rankedStage:state.rankedStage,route:state.survivalRoute,time:state.elapsed,kills:state.schoolCombat?.kills,hp:p.health,loadout:state.loadout?.map(s=>s.weaponId),choices:state.pendingChoices?.map(c=>({id:c.id,weapon:!!c.weaponId})),dir};});
  const advance=n=>page.evaluate(n=>{for(let i=0;i<n&&state.mode==='playing';i++)tick(.05);render();},n);
  const shot=name=>page.screenshot({path:root+'test-results/loadout-contract/'+width+'-'+name+'.png'});
  const save=()=>page.evaluate(()=>['arcade-survivor-best-seconds-v1','arcade-survivor-trial-best-seconds-v1'].map(k=>localStorage.getItem(k)));
  await shot('title');const base=await save();await click('#contractButton');const seen=new Set();for(let round=0;round<6&&seen.size<3;round++){const first=(await snapshot()).contract; await advance(2);await shot('start-'+first.route);await click('#pauseButton');await shot('pause-'+first.route);await click('#startButton');
  let s;let held=false;const keys=new Set();const ox=width*.5,oy=height*.25;
  const release=async()=>{if(cd&&held){await cd.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});held=false;}for(const k of keys)await page.keyboard.up(k);keys.clear();};
  for(let i=0;i<1600;i++){
   s=await snapshot();if(['won','over'].includes(s.mode))break;
   if(s.mode==='levelup'){
    await release();const k=s.choices.findIndex(c=>c.weapon);if(k>=0)await click('#upgradeCards .upgrade-card:nth-child('+(k+1)+')');await click('#confirmUpgrade');continue;
   }
   if(s.mode==='playing'){
    const [x,y]=s.dir;
    if(cd){if(!held){await cd.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:ox,y:oy}]});held=true;}await cd.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:ox-y*50,y:oy+x*50}]});}
    else{const want=new Set([x<0?'a':x>0?'d':null,y<0?'w':y>0?'s':null].filter(Boolean));for(const k of keys)if(!want.has(k)){await page.keyboard.up(k);keys.delete(k);}for(const k of want)if(!keys.has(k)){await page.keyboard.down(k);keys.add(k);}}
    await advance(4);assert((await snapshot()).loadout.every(k=>first.weapons.includes(k)));
   }
  }
  await release();s=await snapshot();console.log(width,first,s.mode,s.time,s.kills,s.hp,errors);assert.equal(s.mode,'won');seen.add(first.route);assert.equal(await page.evaluate(()=>Number(localStorage.getItem('survivor-contract-clears'))),round+1);assert.deepEqual(await save(),base);assert.deepEqual(await page.evaluate(()=>scores),[]);assert.deepEqual(errors,[]);await shot('result-'+first.route);if(seen.size<3){await click('#contractButton');assert.notDeepEqual((await snapshot()).contract.weapons,first.weapons);}}assert.equal(seen.size,3);const last=(await snapshot()).contract;
  await click('#startButton');let replay=await snapshot();assert.deepEqual(replay.contract,last);assert.equal(replay.rankedStage,-1);
  // Exercise the failed receipt branch without advancing or submitting a score.
  await page.evaluate(()=>finishContract(false));assert.equal((await snapshot()).mode,'over');await click('#startButton');replay=await snapshot();assert.deepEqual(replay.contract,last);assert.equal(replay.rankedStage,-1);
  await page.evaluate(()=>finishContract(false));await click('#contractExitButton');assert.equal((await snapshot()).mode,'ready');assert.equal((await snapshot()).contract,null);
  assert.equal(await page.locator('#survivalRoute').inputValue(),'forest');await shot('normal-return');await click('#startButton');assert.equal((await snapshot()).rankedStage,0);assert.equal((await snapshot()).contract,null);assert.deepEqual(await save(),base);assert.deepEqual(await page.evaluate(()=>scores),[]);
  console.log('PASS contract retry, failed retry and normal exit',width);await page.close();
 }
}finally{await browser.close();server.kill();}
