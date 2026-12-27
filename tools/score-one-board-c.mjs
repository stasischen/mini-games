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

// Advance to each teacher in the short database fixtures. i18n-scenes also
// plays the entire route with normal inputs and verifies its final submission.
export async function schoolRun(p,board,worse,skip) {
  const trial=!['best','coast','garden'].includes(board);
  const {mode,score,text,record}=await p.evaluate(({board,worse,skip,trial})=>{
    const frozen=mode=>{
      const time=state.elapsed;
      if(state.mode!==mode)throw Error(state.mode+' expected '+mode);
      tick(.025);
      if(time!==state.elapsed)throw Error('timer advanced in '+mode);
    };
    if(trial){
      startTrial(board,'candy-sword');
      for(let i=0;i<3000 && state.mode==='playing';i++){
        tick(.025);
        if(state.trial?.elapsed>.5){
          if(skip==='loss')finishRun(false);
          else for(const body of trialBodies())hitBuildTarget(body,100000);
        }
      }
    }else{
      document.querySelector('#survivalRoute').value=board==='best'?'forest':board;
      startGame();
      if(state.pickingWeapon)applyUpgrade(0);
      tick(.025);
      if(skip==='loss')finishRun(false);
      else if(skip==='partial'){
        state.stageIndex=STAGES.length-1;
        finishRun(true);
      }else{
        togglePause(); frozen('paused'); togglePause();
        chooseUpgradeCards(); frozen('levelup'); applyUpgrade(0);
        for(let stage=0;stage<2;stage++){
          const lead=SurvivorWaves.bossTime()+(worse?1:0);
          state.elapsed+=lead;
          state.stageElapsed+=lead;
          if(skip==='range')state.elapsed=86401;
          summonTeacher();
          for(let i=0;i<300 && state.mode==='playing';i++){
            tick(.025);
            if(state.boss && state.bossIntro<=0){
              state.boss.x=state.player.x+55;state.boss.y=state.player.y;
              hitBuildTarget(state.boss,100000);
            }
          }
          if(stage===0){
            if(calls.length)throw Error('submitted after first stage');
            const time=state.elapsed;
            frozen('transition');
            while(state.mode==='transition')tick(.025);
            if(state.elapsed!==time)throw Error('transition counted');
          }
        }
      }
      if(!MAKER_MODE)frozen(skip==='loss'?'over':'won');
    }
    return {mode:state.mode,score:Math.round(state.elapsed*100),record:bestRecord,
      text:document.querySelector(trial?'#trialTitle':MAKER_MODE?'#makerStatus':'#messageText').innerText};
  },{board,worse,skip,trial});
  if(trial){
    assert.equal(mode,'trial-menu');
    assert.match(text,/試煉不上榜。/);
    assert.match(text,/\d+\.\d{2} 秒/);
    assert.match(text,skip==='loss'?/再試一次/:/挑戰成功/);
  }else if(skip==='maker'){
    assert.equal(mode,'maker');
    assert.match(text,/本局 [0-9.]+ 秒 試玩不上榜。/);
  }
  else{
    assert.ok(text.includes('本局 '+(score/100).toFixed(2)+' 秒'),text);
    if(skip)assert.match(text,skip==='range'?/超出排行榜範圍/:/完整通關教室路線/);
    else assert.doesNotMatch(text,/才上榜|超出排行榜範圍/);
    assert.equal(await p.evaluate(()=>Number(localStorage.getItem(RECORD_KEY))),record);
  }
  return score;
}
