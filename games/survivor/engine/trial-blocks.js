// 共用試煉效果積木；固定輸入、dt -> 狀態／事件，不依賴 DOM、時鐘、亂數或 Boss id。
globalThis.SurvivorTrialBlocks=(()=>{
 function count(effect,phase){return effect.sequence?(phase>=2?effect.sequence.phaseCount:effect.sequence.count):1;}
 function start(timing,effect,phase){return {...SurvivorBossAI.start(timing),index:0,count:count(effect,phase)};}
 function advance(previous,timing,dt){
  let state={...previous},seconds=Math.max(0,dt);const events=[],segments=[],timeline=[];
  // 上限由 schema 的最多八刀決定；保留跨階段的剩餘 dt，不能把慢幀變成漏刀。
  for(let i=0;i<64&&state.phase!=='select';i++){
   const used=Math.min(seconds,state.left);const segment={phase:state.phase,index:state.index,dt:used,left:state.left};segments.push(segment);timeline.push({type:'segment',...segment});
   state.left=Math.max(0,state.left-used);seconds=Math.max(0,seconds-used);
   if(state.left>1e-8)break;
   const next=SurvivorBossAI.advance(state,timing,0).state;
   if(next.phase==='recovery'&&state.index+1<state.count){state={phase:'windup',left:timing.windup,index:state.index+1,count:state.count};}
   else state={...next,index:state.index,count:state.count};
   const entered={type:'move-phase',phase:state.phase,index:state.index};events.push(entered);timeline.push(entered);
   if(state.phase==='active'){const strike={type:'strike',index:state.index};events.push(strike);timeline.push(strike);}
   if(seconds<=1e-8)break;
  }
  return {state,events,segments,timeline};
 }
 function behind(player,facing,distance,radius,arena){
  const length=Math.hypot(facing.x,facing.y)||1;
  return SurvivorTrialRules.boundary({x:player.x-facing.x/length*distance,y:player.y-facing.y/length*distance,r:radius},arena).position;
 }
 function slide(body,angle,speed,dt,arena){return SurvivorTrialRules.boundary({...body,x:body.x+Math.cos(angle)*speed*dt,y:body.y+Math.sin(angle)*speed*dt},arena).position;}
 // 砸地：落點鎖在主角腳下，最遠只到手臂長度，且留在場內。
 function slam(body,target,reach,arena){
  const dx=target.x-body.x,dy=target.y-body.y,d=Math.hypot(dx,dy),scale=d>reach?reach/d:1;
  return SurvivorTrialRules.boundary({x:body.x+dx*scale,y:body.y+dy*scale,r:0},arena).position;
 }
 // 翻滾：上下左右挑一格離主角最近、又不會撞牆的。四面都擋住時留在原地。
 function rollStep(body,target,cell,arena){
  const options=[0,1,2,3].map(i=>{const angle=i*Math.PI/2;return {x:body.x+Math.round(Math.cos(angle))*cell,y:body.y+Math.round(Math.sin(angle))*cell,angle};})
   .filter(p=>!SurvivorTrialRules.boundary({...p,r:body.r},arena).hit)
   .sort((a,b)=>Math.hypot(a.x-target.x,a.y-target.y)-Math.hypot(b.x-target.x,b.y-target.y));
  return options[0]||{x:body.x,y:body.y,angle:0};
 }
 // 身體沿直線走到貼牆還有多遠；用身體半徑算，和招式半徑無關。
 function wallDistance(body,angle,arena){
  const x=body.x-arena.x,y=body.y-arena.y,limit=Math.max(0,arena.radius-body.r),along=x*Math.cos(angle)+y*Math.sin(angle);
  return Math.max(0,-along+Math.sqrt(Math.max(0,along*along-(x*x+y*y-limit*limit))));
 }
 // 會移動的招式剩下的路：起點、方向、長度、速度。left 是出手剩餘秒數，total 是整段出手秒數。
 function motion(effect,move,body,arena,left,total){
  if(effect.roll){
   const dx=move.to.x-move.from.x,dy=move.to.y-move.from.y,full=Math.hypot(dx,dy),p=Math.max(0,Math.min(1,1-left/total));
   return {origin:{x:move.from.x+dx*p,y:move.from.y+dy*p},angle:move.angle,length:full*(1-p),speed:full/total};
  }
  if(effect.rush)return {origin:{x:body.x,y:body.y},angle:move.angle,length:Math.min(effect.rush.speed*left,wallDistance(body,move.angle,arena)),speed:effect.rush.speed};
  return null;
 }
 function sweep(shape,path,length=path.length){return {shape:{...shape,type:'capsule',length},origin:path.origin,angle:path.angle};}
 // 移動的圓多久後碰到目標；這段路碰不到就是 Infinity。
 function reach(path,radius,target){
  const seconds=SurvivorPosture.contact(path.origin.x-target.x,path.origin.y-target.y,Math.cos(path.angle)*path.speed,Math.sin(path.angle)*path.speed,radius+(target.r||0));
  return seconds*path.speed<=path.length+1e-6||seconds===0?seconds:Infinity;
 }
 // 預警、命中、閃避判定與繪圖共用同一塊範圍；移動的招式是從現在位置掃到終點。
 function region(effect,shape,move,body,arena,left=1,total=left){
  const path=motion(effect,move,body,arena,left,total);if(path)return sweep(shape,path);
  if(effect.slam)return {shape,origin:move.target,angle:move.angle};
  if(effect.laser)return {shape:{...shape,length:SurvivorTrialRules.rayLength(body,move.angle,arena)},origin:body,angle:move.angle};
  return {shape,origin:body,angle:move.angle};
 }
 function record(previous,id,seconds,won){
  const result={...previous};if(won&&Number.isFinite(seconds)&&seconds>0&&(!Number.isFinite(result[id])||seconds<result[id]))result[id]=seconds;
  return result;
 }
 return {count,start,advance,behind,slide,slam,rollStep,wallDistance,motion,sweep,reach,region,record};
})();
SurvivorEffectBlocks.trialMoves=SurvivorTrialBlocks;
Survivor.engine['trial-blocks']={rules:SurvivorTrialBlocks};

function trialUsesBlocks(def){return def.moves.some(m=>{const e=m.blocks.moves[0].effect;return e.sequence||e.relocate||e.projectiles||e.slide||e.slam||e.roll||e.laser||e.rush;});}
// 每次預警開始時鎖定落點／方向；左右手輪流，舉手或睜眼時才露出弱點。
function aimTrialBlock(b,m,e,arena){
 m.angle=Math.atan2(state.player.y-b.y,state.player.x-b.x);
 if(e.slam){m.target=SurvivorTrialBlocks.slam(b,state.player,e.slam.reach,arena);m.hand=m.ai.index%2?1:-1;}
 if(e.roll){const step=SurvivorTrialBlocks.rollStep(b,state.player,e.roll.cell,arena);m.from={x:b.x,y:b.y};m.to={x:step.x,y:step.y};m.angle=step.angle;}
 if(e.expose)triggerBossWeakpoint(b,'bait',e.expose.seconds);
}
function trialBlockLeft(m,s){return m.ai.phase==='active'?m.ai.left:s.timing.active;}
function trialBlockRegion(b,m,s){return SurvivorTrialBlocks.region(s.effect,s.shape,m,b,state.trial.arena,trialBlockLeft(m,s),s.timing.active);}
// 距離這一招打到主角還有幾秒；打不到是 Infinity。只在一瞬間判定的招式，出手後就不算威脅。
function trialBlockContact(b,m,s){
 const e=s.effect,active=m.ai.phase==='active',path=SurvivorTrialBlocks.motion(e,m,b,state.trial.arena,trialBlockLeft(m,s),s.timing.active);
 if(active&&!path&&!e.laser)return Infinity;
 const wait=active?0:m.ai.left;
 if(path)return wait+SurvivorTrialBlocks.reach(path,s.shape.radius,state.player);
 const area=trialBlockRegion(b,m,s);return SurvivorTrialRules.contains(area.shape,area.origin,area.angle,state.player)?wait:Infinity;
}
function updateTrialBlockActor(dt){
 const t=state.trial,b=state.boss,def=t.definition;
 if(!state.bossMoves.length){
  b.recoveryLeft=0;state.bossRest=countdown(state.bossRest,dt);
  Object.assign(b,SurvivorTrialRules.pursue(b,state.player,def.speed*def.phases[state.bossPhase-1].speed*(b.slowTimer>0?BUILD_TUNING.slowMultiplier:1),dt,140));clampToMap(b);
  if(state.bossRest>0)return;
  const distance=Math.hypot(state.player.x-b.x,state.player.y-b.y),id=SurvivorGalleryRules.choose(def,b.role,state.bossPhase,b.previous||[],Math.random(),distance);
  if(!id){state.bossRest=.3;return;}
  const s=def.moves.find(m=>m.id===id).blocks.moves[0];
  state.bossMoves.push({id,kind:id,owner:b.actorId,ai:SurvivorTrialBlocks.start(s.timing,s.effect,state.bossPhase),angle:Math.atan2(state.player.y-b.y,state.player.x-b.x),dodged:false,teleported:false,slideSide:(b.slideCount||0)%2?-1:1});
  aimTrialBlock(b,state.bossMoves[0],s.effect,t.arena);
  b.previous=[id];if(s.effect.slide)b.slideCount=(b.slideCount||0)+1;
  b.vanished=!!s.effect.relocate;playSound('warning');return;
 }
 const m=state.bossMoves[0],s=def.moves.find(move=>move.id===m.id).blocks.moves[0],e=s.effect;
 const result=SurvivorTrialBlocks.advance(m.ai,s.timing,dt);
 for(const event of result.timeline){
  if(event.type==='segment'){
   if(event.phase==='windup'&&e.relocate&&!m.teleported&&s.timing.windup-event.left+event.dt>=e.relocate.vanish-1e-8){
    Object.assign(b,SurvivorTrialBlocks.behind(state.player,{x:state.faceX,y:state.faceY},e.relocate.distance,b.r,t.arena));
    m.angle=Math.atan2(state.player.y-b.y,state.player.x-b.x);m.teleported=true;b.vanished=false;
    t.events.push({type:'relocated',id:b.actorId,x:b.x,y:b.y});
   }
   if(event.phase==='active'&&e.slide)Object.assign(b,SurvivorTrialBlocks.slide(b,m.angle+m.slideSide*Math.PI/2,e.slide.speed,event.dt,t.arena));
   if(event.phase==='active'&&e.roll){
    const path=SurvivorTrialBlocks.motion(e,m,b,t.arena,event.left,s.timing.active),end=SurvivorTrialBlocks.motion(e,m,b,t.arena,event.left-event.dt,s.timing.active).origin;
    const area=SurvivorTrialBlocks.sweep(s.shape,path,Math.hypot(end.x-path.origin.x,end.y-path.origin.y));
    Object.assign(b,end);if(SurvivorTrialRules.contains(area.shape,area.origin,area.angle,state.player))bossHurtPlayer(e.damage,s.feedback);
   }
   if(event.phase==='active'&&e.laser){const beam=trialBlockRegion(b,m,s);if(SurvivorTrialRules.contains(beam.shape,beam.origin,beam.angle,state.player))bossHurtPlayer(e.damage,s.feedback);}
   if(event.phase==='active'&&e.rush){
    // 慢幀一步可能跨過主角，整段掃過的路徑都算撞到。
    const path=SurvivorTrialBlocks.motion(e,m,b,t.arena,event.dt,event.dt),area=SurvivorTrialBlocks.sweep(s.shape,path),hit=path.length<e.rush.speed*event.dt-1e-6;
    b.x+=Math.cos(m.angle)*path.length;b.y+=Math.sin(m.angle)*path.length;
    if(SurvivorTrialRules.contains(area.shape,area.origin,area.angle,state.player))bossHurtPlayer(e.damage,s.feedback);
    if(state.trial!==t)return;
    if(hit){b.posture={value:0,stun:t.config.wallStun};b.flash=.3;b.facingAngle=m.angle;triggerBossWeakpoint(b,'wall-stun',t.config.wallStun);t.events.push(...SurvivorTrialRules.wallStun(true,t.config.wallStun));clearBossMoves();return;}
   }
   if(state.trial!==t||!state.bossMoves.includes(m))return;
   if(event.phase==='cooldown')Object.assign(b,SurvivorTrialRules.pursue(b,state.player,def.speed*def.phases[state.bossPhase-1].speed,event.dt,140));
   continue;
  }
  t.events.push({...event,id:b.actorId,moveId:m.id});
  if(event.phase==='windup'){m.dodged=false;m.ai={...m.ai,index:event.index};aimTrialBlock(b,m,e,t.arena);playSound('warning');}
  if(event.type==='strike'){
   if(e.projectiles){for(const shot of SurvivorGalleryRules.volley(b,m.angle,e.projectiles.count,s.shape.angle*Math.PI/180,e.projectiles.speed))trialField(b,shot,{...shot,kind:'kunai',projectile:true,artId:e.projectiles.artId,radius:e.projectiles.radius,life:e.projectiles.life,damage:e.damage});}
   else if(!e.roll&&!e.rush&&!e.laser){
    const area=trialBlockRegion(b,m,s);
    if(SurvivorTrialRules.contains(area.shape,area.origin,area.angle,state.player))bossHurtPlayer(e.damage,s.feedback);
    if(e.slam&&state.trial===t)burst(area.origin.x,area.origin.y,'#efe9dc',14);
   }
   if(state.trial!==t||!state.bossMoves.includes(m))return;
  }
  if(event.phase==='recovery')noteBossRecovery(b,m.id,s.timing.recovery);
 }
 m.ai=result.state;
 // 方向以弧度獨立傳入，不能覆蓋 shape.angle 的扇形度數。
 m.warning=m.ai.phase==='windup'?m.ai.left:0;m.active=m.ai.phase==='active';m.recovery=m.ai.phase==='recovery'?m.ai.left:0;b.recoveryLeft=m.recovery;
 if(m.ai.phase==='select'){clearBossMoves();state.bossRest=.4;}
}
