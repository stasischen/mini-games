import assert from 'node:assert/strict';

// Inject into the temporary page to drive combat and independently count steps.
export function shiftRun(hell, slower, action) {
  let expected=0;
  const check=()=>{
    if(Math.abs(S.night.combat-expected)>1e-7)throw Error([S.mode,S.night.combat,expected]);
  };
  if(action==='retry'){
    expected=S.night.combat;
    retryWave();
  }else{
    start(hell);
    for(let i=0;i<20;i++)update(.03);
    check();
    E=[];S.ev=[[],[],[]];startFight();
    if(slower)S.spawnT+=12;
  }
  const phases=new Set();
  for(let i=0;i<8000 && S.mode!=='result';i++){
    phases.add(S.mode);
    const dt=hs>0?0:slowT>0?.03*slow:.03;
    if(S.call==null && (S.mode==='fight'||S.mode==='boss'))expected+=dt;
    update(.03);
    check();
    if(action==='loss'){hurtP(1000);continue}
    if(S.mode==='soup')pickSoup(0);
    if(S.mode==='fight'){
      for(const e of E)if(!e.ko&&e.hp>0)hurtE(e,1,0,1,100,'charge');
    }
    if(S.mode==='boss'){
      for(const b of S.bosses){
        if(b.st==='grow')phases.add('grow');
        if(b.hp>0)hurtE(b,1,0,1,1000,'charge');
      }
    }
  }
  if(S.mode!=='result'||Boolean(S.lost)!==(action==='loss'))throw Error([S.mode,S.lost]);
  if(!S.lost)for(const name of ['fight','soup','boss','grow','finish','star'])
    if(!phases.has(name))throw Error('missing '+name);
  for(let i=0;i<50;i++)update(.03);
  check();render();
  return Math.round(expected*100);
}

export async function checkPause(p){
  await p.evaluate(()=>{shiftTest.begin();});
  await p.waitForFunction(()=>shiftTest.game.night.combat>0);
  await p.keyboard.press('Escape');
  const value=()=>p.evaluate(()=>shiftTest.game.night.combat);
  const paused=await value();
  await p.evaluate(()=>new Promise(ok=>requestAnimationFrame(()=>requestAnimationFrame(()=>ok()))));
  assert.equal(await value(),paused);
  await p.keyboard.press('Escape');
  await p.waitForFunction(t=>shiftTest.game.night.combat>t,paused);
  const hidden=await p.evaluate(()=>{
    Object.defineProperty(document,'hidden',{configurable:true,value:true});
    document.dispatchEvent(new Event('visibilitychange'));
    return shiftTest.game.night.combat;
  });
  await p.evaluate(()=>new Promise(ok=>requestAnimationFrame(()=>requestAnimationFrame(()=>ok()))));
  assert.equal(await value(),hidden);
  await p.evaluate(()=>{
    delete document.hidden;
    document.dispatchEvent(new Event('visibilitychange'));
  });
  assert.ok(await p.evaluate(()=>shiftTest.paused));
  await p.keyboard.press('Escape');
  await p.waitForFunction(t=>shiftTest.game.night.combat>t,hidden);
  console.log('PASS night-shift pause and visibilitychange',paused,hidden);
}

export function catRun({board,worse,skip}){
  G.view.draw=G.view.frame=()=>{};
  G.opt.level=board==='best'?'normal':board;
  G.api.begin(0);
  let time=0;
  function play(stop){
    const s=G.sim;
    for(let i=0;i<20000;i++){
      s.step1(G.DT);
      if(s.mode==='aim'){
        if(s.n>=stop){s.lives=1;s.paw=0;continue}
        if(worse && s.mt<.25)continue;
        for(const e of s.items.filter(e=>e.goal))s.fell(e,s.items[0]);
      }
      if(s.mode==='ready'){s.leap();break}
      if(s.mode==='over')break;
    }
    time+=s.t;
    const now=performance.now();
    for(let i=1;i<=160&&G.api.on()==='play';i++)G.advance(now+i*50,true);
    if(G.api.on()==='play')throw Error([s.mode,s.n,s.paw,s.left]);
  }
  if(skip==='retry'){
    play(4);
    document.querySelector('#m1').click();
    if(G.sim.n!==3)throw Error('checkpoint '+G.sim.n);
  }
  play(skip==='loss'?0:Infinity);
  const text=document.querySelector(skip==='loss'?'#mp':'#rp').innerText;
  const score=Math.round(time*100);
  if(!text.includes((score/100).toFixed(2)+' 秒') || (skip==='retry'&&!text.includes('續關不上榜')))
    throw Error([text,score]);
  return score;
}
