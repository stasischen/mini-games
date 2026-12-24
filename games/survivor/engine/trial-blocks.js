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
 // 反彈：從所在位置沿著方向走，撞牆就照鏡面方向彈，回傳每個轉折點。最後一點是最後一次撞牆。
 function bouncePath(body,angle,walls,arena){
  const inner={x:arena.x,y:arena.y,radius:Math.max(1,arena.radius-body.r)},points=[{x:body.x,y:body.y}];let heading=angle;
  for(let i=0;i<walls;i++){
   const from=points[i],length=SurvivorTrialRules.rayLength(from,heading,inner),to={x:from.x+Math.cos(heading)*length,y:from.y+Math.sin(heading)*length};points.push(to);
   const normal=Math.atan2(to.y-inner.y,to.x-inner.x);heading=2*normal+Math.PI-heading;
  }
  return points;
 }
 // 沿折線走一段距離；segments 是這一步真的掃過的線，慢幀跨過轉角也不會漏。
 function travel(points,done,distance){
  let skip=done,left=Math.max(0,distance),at=points[0],angle=0,wall=0;const segments=[];
  for(let i=0;i+1<points.length;i++){
   const a=points[i],b=points[i+1],length=Math.hypot(b.x-a.x,b.y-a.y);
   if(skip>=length-1e-8){skip-=length;at=b;wall=i+1;angle=Math.atan2(b.y-a.y,b.x-a.x);continue;}
   angle=Math.atan2(b.y-a.y,b.x-a.x);
   const start=Math.max(0,skip),step=Math.min(left,length-start);skip=0;left-=step;
   const from={x:a.x+Math.cos(angle)*start,y:a.y+Math.sin(angle)*start};at={x:a.x+Math.cos(angle)*(start+step),y:a.y+Math.sin(angle)*(start+step)};
   if(step>0)segments.push({from,angle,length:step});
   if(start+step<length-1e-8)break;
   wall=i+1;at=b;if(left<=1e-8)break;
  }
  return {position:{x:at.x,y:at.y},angle,wall,finished:wall===points.length-1,segments};
 }
 // 蒸氣口：每個輪流錯開，先冒煙預告，再噴。
 function vents(config,arena,seconds){
  const cycle=config.rest+config.warning+config.active;
  return Array.from({length:config.count},(_,i)=>{
   const turn=i/config.count,angle=-Math.PI/2+turn*Math.PI*2,at=(seconds+turn*cycle)%cycle;
   // 開場時排到正在噴的先不噴，一定要冒過完整的煙才會燙人。
   const unwarned=seconds<at-config.rest;
   const phase=at<config.rest||unwarned?'rest':at<config.rest+config.warning?'warning':'active';
   return {x:arena.x+Math.cos(angle)*config.distance,y:arena.y+Math.sin(angle)*config.distance,r:config.radius,phase,progress:phase==='warning'?(at-config.rest)/config.warning:0};
  });
 }
 // 預警、命中、閃避判定與繪圖共用同一塊範圍。
 function region(effect,shape,move,body,arena,active=1){
  if(effect.slam||effect.lob||effect.leap)return {shape,origin:move.target,angle:move.angle};
  if(effect.roll)return {shape,origin:move.to,angle:move.angle};
  if(effect.laser)return {shape:{...shape,length:SurvivorTrialRules.rayLength(body,move.angle,arena)},origin:body,angle:move.angle};
  const dash=effect.rush||effect.slip;
  if(dash)return {shape:{...shape,length:Math.min(SurvivorTrialRules.rayLength(body,move.angle,arena),dash.speed*active+body.r)},origin:body,angle:move.angle};
  return {shape,origin:body,angle:move.angle};
 }
 function record(previous,id,seconds,won){
  const result={...previous};if(won&&Number.isFinite(seconds)&&seconds>0&&(!Number.isFinite(result[id])||seconds<result[id]))result[id]=seconds;
  return result;
 }
 return {count,start,advance,behind,slide,slam,rollStep,bouncePath,travel,vents,region,record};
})();
SurvivorEffectBlocks.trialMoves=SurvivorTrialBlocks;
Survivor.engine['trial-blocks']={rules:SurvivorTrialBlocks};

function trialUsesBlocks(def){return def.moves.some(m=>{const e=m.blocks.moves[0].effect;return e.sequence||e.relocate||e.projectiles||e.slide||e.slam||e.roll||e.laser||e.rush||e.lob||e.leap||e.bounce||e.slip;});}
// 每次預警開始時鎖定落點／方向；左右手輪流，舉手或睜眼時才露出弱點。
function aimTrialBlock(b,m,e,arena){
 m.angle=Math.atan2(state.player.y-b.y,state.player.x-b.x);
 const aimed=e.slam||e.lob||e.leap;
 if(aimed){m.from={x:b.x,y:b.y};m.target=SurvivorTrialBlocks.slam(b,state.player,aimed.reach,e.leap?{...arena,radius:arena.radius-b.r}:arena);m.hand=m.ai.index%2?1:-1;}
 if(e.bounce){m.path=SurvivorTrialBlocks.bouncePath(b,m.angle,e.bounce.walls,arena);m.travelled=0;}
 // 缺口偏在主角旁邊，左右輪流；站著不動會被打到，移過去就安全。
 if(e.projectiles&&e.projectiles.gap)m.gapAngle=m.angle+(m.ai.index%2?-1:1)*e.projectiles.gap*Math.PI/180;
 if(e.roll){const step=SurvivorTrialBlocks.rollStep(b,state.player,e.roll.cell,arena);m.from={x:b.x,y:b.y};m.to={x:step.x,y:step.y};m.angle=step.angle;}
 if(e.expose)triggerBossWeakpoint(b,'bait',e.expose.seconds);
}
function trialVolley(b,m,s){const q=s.effect.projectiles;return SurvivorGalleryRules.volley(b,m.gapAngle===undefined?m.angle:m.gapAngle,q.count,s.shape.angle*Math.PI/180,q.speed,(q.gap||0)*Math.PI/180);}
function trialWallStun(b,angle){
 const t=state.trial,seconds=t.config.wallStun;b.posture={value:0,stun:seconds};b.flash=.3;b.facingAngle=angle;triggerBossWeakpoint(b,'wall-stun',seconds);t.events.push(...SurvivorTrialRules.wallStun(true,seconds));clearBossMoves();
}
// 場邊蒸氣口：主角碰到會燙；魔王滑過正在噴的，冰融化、停下來露出弱點，之後自己結冰。
function updateTrialVents(dt){
 const t=state.trial,config=t.definition.vents;if(!config)return;
 t.ventSeconds=(t.ventSeconds||0)+dt;t.vents=SurvivorTrialBlocks.vents(config,t.arena,t.ventSeconds);
 for(const vent of t.vents.filter(v=>v.phase==='active')){
  for(const body of trialBodies())if(Math.hypot(body.x-vent.x,body.y-vent.y)<vent.r+body.r*.6&&!trialMelted(body)&&!(body.posture.stun>0))withTrialBody(body,()=>{
   triggerBossWeakpoint(body,'environment',.5);body.flash=.3;clearBossMoves();state.bossRest=1.6;t.events.push({type:'melted',id:body.actorId});burst(body.x,body.y,'#bfe9ff',22);
  });
  if(Math.hypot(state.player.x-vent.x,state.player.y-vent.y)<vent.r+state.player.r*.4)withTrialBody(trialBodies()[0],()=>bossHurtPlayer(config.damage));
  if(state.trial!==t)return;
 }
}
function trialMelted(body){return !!(body.weakpointSignals&&body.weakpointSignals.environment>0)||Object.values(body.weakpoints||{}).some(w=>w.phase!=='closed');}
function trialBlockRegion(b,m,s){return SurvivorTrialBlocks.region(s.effect,s.shape,m,b,state.trial.arena,s.timing.active);}
function dashing(e){return !!(e.rush||e.slip||e.bounce);}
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
    const p=1-Math.max(0,event.left-event.dt)/s.timing.active;b.x=m.from.x+(m.to.x-m.from.x)*p;b.y=m.from.y+(m.to.y-m.from.y)*p;
    if(SurvivorTrialRules.contains(s.shape,b,m.angle,state.player))bossHurtPlayer(e.damage,s.feedback);
   }
   if(event.phase==='active'&&e.laser){const beam=trialBlockRegion(b,m,s);if(SurvivorTrialRules.contains(beam.shape,beam.origin,beam.angle,state.player))bossHurtPlayer(e.damage,s.feedback);}
   const dash=e.rush||e.slip;
   if(event.phase==='active'&&dash){
    const from={x:b.x,y:b.y},length=dash.speed*event.dt,wall=SurvivorTrialRules.boundary({...b,x:b.x+Math.cos(m.angle)*length,y:b.y+Math.sin(m.angle)*length},t.arena);
    Object.assign(b,wall.position);
    // 慢幀一步可能跨過主角，整段掃過的路徑都算撞到。
    if(SurvivorTrialRules.contains({type:'line',radius:b.r,length:Math.hypot(b.x-from.x,b.y-from.y)+b.r},from,m.angle,state.player))bossHurtPlayer(e.damage,s.feedback);
    if(state.trial!==t)return;
    if(wall.hit&&e.rush){trialWallStun(b,m.angle);return;}
   }
   if(event.phase==='active'&&e.bounce){
    const step=SurvivorTrialBlocks.travel(m.path,m.travelled,e.bounce.speed*event.dt);m.travelled+=e.bounce.speed*event.dt;Object.assign(b,step.position);m.angle=step.angle;
    if(step.segments.some(q=>SurvivorTrialRules.contains({type:'line',radius:b.r,length:q.length},q.from,q.angle,state.player)))bossHurtPlayer(e.damage,s.feedback);
    if(state.trial!==t)return;
    if(step.wall>(m.wall||0)){m.wall=step.wall;burst(b.x,b.y,'#dff6ff',12);t.events.push({type:'bounced',id:b.actorId,wall:step.wall});}
    if(step.finished){trialWallStun(b,m.angle);return;}
   }
   if(event.phase==='active'&&e.leap){
    const left=Math.max(0,event.left-event.dt),p=1-left/s.timing.active;b.x=m.from.x+(m.target.x-m.from.x)*p;b.y=m.from.y+(m.target.y-m.from.y)*p;
    if(left<=1e-8){if(SurvivorTrialRules.contains(s.shape,m.target,0,state.player))bossHurtPlayer(e.damage,s.feedback);if(state.trial===t)burst(b.x,b.y,'#d9b98c',16);}
   }
   if(state.trial!==t||!state.bossMoves.includes(m))return;
   if(event.phase==='cooldown')Object.assign(b,SurvivorTrialRules.pursue(b,state.player,def.speed*def.phases[state.bossPhase-1].speed,event.dt,140));
   continue;
  }
  t.events.push({...event,id:b.actorId,moveId:m.id});
  if(event.phase==='windup'){m.dodged=false;m.ai={...m.ai,index:event.index};aimTrialBlock(b,m,e,t.arena);playSound('warning');}
  if(event.type==='strike'){
   if(e.projectiles){for(const shot of trialVolley(b,m,s))trialField(b,shot,{...shot,kind:'kunai',projectile:true,artId:e.projectiles.artId,radius:e.projectiles.radius,life:e.projectiles.life,damage:e.damage});}
   else if(!e.roll&&!dashing(e)&&!e.laser&&!e.leap){
    const area=trialBlockRegion(b,m,s);
    if(SurvivorTrialRules.contains(area.shape,area.origin,area.angle,state.player))bossHurtPlayer(e.damage,s.feedback);
    if((e.slam||e.lob)&&state.trial===t)burst(area.origin.x,area.origin.y,e.lob?'#dff6ff':'#efe9dc',14);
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
