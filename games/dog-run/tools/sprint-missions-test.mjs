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
const url='http://127.0.0.1:'+String(line).match(/port (\d+)/)[1]+'/games/dog-run/';
const browser=await chromium.launch({args:['--enable-unsafe-swiftshader','--mute-audio']});
try{
 await mkdir(root+'test-results/sprints',{recursive:true});
 for(const [width,height,lang] of [[390,844,'zh-Hant'],[1280,800,'en']]){
   const page=await browser.newPage({viewport:{width,height},hasTouch:width===390,serviceWorkers:'block'});
   const errors=[];page.on('pageerror',e=>errors.push(e.message));
   await page.addInitScript(()=>{
     let seed=17;Math.random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
     localStorage.setItem('wangwang3d-best','100');localStorage.setItem('wangwang-belly-next','1');
     window.scores=[];window.GameCabinet={submit(...args){scores.push(args)}};
   });
   await setup(page);await page.route('**/score-client.js*',r=>r.fulfill({contentType:'text/javascript',body:''}));
   await page.goto(url+'?lang='+lang);await ready(page);
   const cd=width===390?await page.context().newCDPSession(page):null;
   let held=false,px=width/2,py=height*.63,direction=0;
   const release=async()=>{
     if(cd&&held){await cd.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});held=false;}
     else if(direction){await page.keyboard.up(direction>0?'ArrowRight':'ArrowLeft');direction=0;}
   };
   const click=async selector=>{await release();if(cd)await page.locator(selector).tap();else await page.locator(selector).click();};
   const shot=async name=>{await page.evaluate(()=>__game.render());await page.screenshot({path:root+'test-results/sprints/'+width+'-'+name+'.png'});};
   const state=()=>page.evaluate(()=>({st:__game.st,mission:__game.mission,route:__game.route,s:__game.s,eaten:__game.eaten}));
   const tick=n=>page.evaluate(n=>{for(let i=0;i<n;i++)__game.update(.04);},n);
   await shot('title');await click('#mission');await click('#mute');const first=(await state()).mission;assert(first);await shot('start');
   assert.equal(await page.evaluate(()=>__game.foods.filter(f=>f.s<__game.mission.finish&&f.o.userData.m.name===__game.mission.food).length>=__game.mission.need),true);
   const plan=()=>page.evaluate(()=>{
     const g=__game,m=g.mission,x=g.x,y=g.y,now=g.s;
     const ahead=g.foods.filter(f=>f.on&&f.s>now-.5&&f.s<now+60);
     const wanted=ahead.filter(f=>f.o.userData.m.name===m.food);
     const candidates=wanted.length?wanted:ahead;
     const nearby=g.obs.filter(o=>o.on&&!o.bounce&&o.s>now-.5&&o.s<now+18);
     let best=null,weight=Infinity;
     for(const f of candidates){
       const threat=nearby.some(o=>Math.abs(o.x-f.x)<o.hx+1&&Math.abs(o.s-f.s)<o.hz+4);
       const score=(f.s-now)+Math.abs(f.x-x)*1.4+(f.y>3?7:0)+(threat?16:0);
       if(score<weight){weight=score;best=f;}
     }
     let goal=best?best.x:g.targetX;
     const hazard=nearby.find(o=>o.s-now<9&&Math.abs(o.x-goal)<o.hx+.7);
     let jump=!!best&&best.s-now<12&&best.y>1.8&&y<best.y-1&&g.jumps<2;
     let dash=false;
     if(hazard){
       if(hazard.h<2.8&&g.jumps<2&&y<hazard.h*.8)jump=true;
       else if(g.gas>=30)dash=true;
       else goal=[...g.LANES].sort((a,b)=>Math.abs(a-goal)-Math.abs(b-goal)).find(a=>nearby.every(o=>Math.abs(o.x-a)>o.hx+.65))??goal;
     }
     return {st:g.st,target:goal,tx:g.targetX,jump,dash};
   });
   async function steer(p){
     if(cd){
       if(!held){px=width/2;py=height*.63;await cd.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:px,y:py}]});held=true;}
       const dx=(p.target-p.tx)*Math.min(width,620)/17,goal=Math.max(10,Math.min(width-10,px+dx));
       if(Math.abs(goal-px)>1){px=goal;await cd.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:px,y:py}]});}
       if(px<=10||px>=width-10){await release();return;}
       if(p.jump){await cd.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:px,y:py-42}]});await cd.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:px,y:py}]});}
       if(p.dash){await release();await page.locator('#dash').tap();}
     }else{
       const d=Math.abs(p.target-p.tx)<.45?0:Math.sign(p.target-p.tx);
       if(d!==direction){await release();direction=d;if(d)await page.keyboard.down(d>0?'ArrowRight':'ArrowLeft');}
       if(p.jump)await page.keyboard.press('Space');
       if(p.dash)await page.keyboard.press('ShiftLeft');
     }
   }
   async function play(){
     for(let i=0;i<5200;i++){const p=await plan();if(p.st!=='run')break;await steer(p);await tick(2);}
     await release();return state();
   }
   let end;
   for(let attempt=0;attempt<3;attempt++){
     end=await play();console.log(width,lang,'sprint',first.food,first.finish,'result',end.st,end.mission?.win,end.mission?.count,end.mission?.need,end.eaten);
     assert.equal(end.st,'sprintDone');if(end.mission.win)break;await click('#again');
   }
   assert(end.mission.win);assert.equal(end.mission.clears,1);await shot('result');
   assert.deepEqual(await page.evaluate(()=>[localStorage.getItem('wangwang3d-best'),localStorage.getItem('wangwang-belly-next'),scores]),['100','1',[]]);
   await click('#again');assert.equal((await state()).mission.food,first.food);
   await page.evaluate(()=>{for(let i=0;i<6000&&__game.st==='run';i++)__game.update(.04);});
   assert.equal((await state()).st,'sprintDone');
   await click('#missionBack');assert.equal((await state()).route,1);assert.equal((await state()).mission,null);
   await click('#mission');const next=(await state()).mission;assert.notEqual(next.food,first.food);assert.notEqual(next.route,first.route);
   assert.deepEqual(errors,[]);await page.close();
 }
}finally{await browser.close();server.kill();}
