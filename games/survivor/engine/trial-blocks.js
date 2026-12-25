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
 function pathLength(points){return points.slice(1).reduce((sum,p,i)=>sum+Math.hypot(p.x-points[i].x,p.y-points[i].y),0);}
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
 // 這段時間內，第 index 個蒸氣口真的在噴的時段；和 vents 用同一套時間表。
 function ventBursts(config,index,start,end){
  const cycle=config.rest+config.warning+config.active,offset=index/config.count*cycle,bursts=[];
  for(let k=Math.max(offset>config.rest?1:0,Math.floor((start+offset)/cycle));k*cycle-offset<end;k++){
   const from=Math.max(start,k*cycle+config.rest+config.warning-offset),to=Math.min(end,(k+1)*cycle-offset);if(to>from)bursts.push({from,to});
  }
  return bursts;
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
  const dash=effect.rush||effect.slip;
  if(dash)return {origin:{x:body.x,y:body.y},angle:move.angle,length:Math.min(dash.speed*left,wallDistance(body,move.angle,arena)),speed:dash.speed};
  return null;
 }
 // 反彈是好幾段直線，其他移動招式只有一段，不會移動的是空陣列。
 function motions(effect,move,body,arena,left,total){
  if(effect.bounce)return travel(move.path,move.travelled||0,effect.bounce.speed*left).segments.map(q=>({origin:q.from,angle:q.angle,length:q.length,speed:effect.bounce.speed}));
  const path=motion(effect,move,body,arena,left,total);return path?[path]:[];
 }
 function sweep(shape,path,length=path.length){return {shape:{...shape,type:'capsule',length},origin:path.origin,angle:path.angle};}
 // 移動的圓多久後碰到目標；這段路碰不到就是 Infinity。
 function reach(path,radius,target){
  const seconds=SurvivorPosture.contact(path.origin.x-target.x,path.origin.y-target.y,Math.cos(path.angle)*path.speed,Math.sin(path.angle)*path.speed,radius+(target.r||0));
  return seconds*path.speed<=path.length+1e-6||seconds===0?seconds:Infinity;
 }
 // 真的會飛出去的零錢離缺口中央的最小和最大角度；一發都沒有時 outer 小於 half，代表沒有危險。
 function coinSpan(shots,shape){
  const offs=SurvivorGalleryRules.volley({x:0,y:0},0,shots.count,shape.angle*Math.PI/180,1,shots.gap*Math.PI/180).map(q=>Math.abs(Math.atan2(q.vy,q.vx)));
  return offs.length?{half:Math.min(...offs),outer:Math.max(...offs)}:{half:Math.PI,outer:0};
 }
 // 預警、命中、閃避判定與繪圖共用同一塊範圍；移動的招式是從現在位置掃到終點。
 function region(effect,shape,move,body,arena,left=1,total=left){
  const path=motion(effect,move,body,arena,left,total);if(path)return sweep(shape,path);
  const shots=effect.projectiles;
  if(shots&&shots.gap)return {shape:{type:'gap',radius:shots.speed*shots.life+shots.radius,...coinSpan(shots,shape),inset:shots.radius},origin:body,angle:move.gapAngle};
  if(effect.slam||effect.lob||effect.leap)return {shape,origin:move.target,angle:move.angle};
  if(effect.laser)return {shape:{...shape,length:SurvivorTrialRules.rayLength(body,move.angle,arena)},origin:body,angle:move.angle};
  return {shape,origin:body,angle:move.angle};
 }
 function record(previous,id,seconds,won){
  const result={...previous};if(won&&Number.isFinite(seconds)&&seconds>0&&(!Number.isFinite(result[id])||seconds<result[id]))result[id]=seconds;
  return result;
 }
 return {count,start,advance,behind,slide,slam,rollStep,bouncePath,pathLength,travel,vents,ventBursts,wallDistance,motion,motions,sweep,reach,region,record};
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
 const p=state.player,at={x:p.x,y:p.y},leg={from:t.ventPlayer||at,to:at,start:0,end:dt};t.ventPlayer=at;
 if(t.vents.some((vent,i)=>ventTouches(i,vent,leg,p.r,dt)))withTrialBody(trialBodies()[0],()=>bossHurtPlayer(config.damage));
}
// 這一步走過的一段路，在蒸氣真的在噴的時段裡有沒有碰到；魔王融冰和主角燙傷共用。leg 的秒數從這一步開頭算起。
function ventTouches(index,vent,leg,radius,dt){
 const t=state.trial,start=t.ventSeconds-dt,span=leg.end-leg.start;
 return SurvivorTrialBlocks.ventBursts(t.definition.vents,index,start+leg.start,start+leg.end).some(burst=>{
  const at=seconds=>{const p=(seconds-start-leg.start)/span;return {x:leg.from.x+(leg.to.x-leg.from.x)*p,y:leg.from.y+(leg.to.y-leg.from.y)*p};},from=at(burst.from),to=at(burst.to);
  return SurvivorTrialRules.contains({type:'capsule',radius,length:Math.hypot(to.x-from.x,to.y-from.y)},from,Math.atan2(to.y-from.y,to.x-from.x),{x:vent.x,y:vent.y,r:vent.r});
 });
}
// 在魔王移動之後檢查。trail 是這一步每段路的起訖位置與秒數，只拿蒸氣真的在噴的那幾段來比，畫面再慢也不會提早融或漏掉。
function meltTrialBodies(dt){
 const t=state.trial,config=t.definition.vents;if(!config)return;
 for(const body of trialBodies()){
  if(trialMelted(body)||body.posture.stun>0)continue;
  const legs=body.trail&&body.trail.length?body.trail:[{from:body,to:body,start:0,end:dt}];
  if(t.vents.some((vent,i)=>legs.some(leg=>ventTouches(i,vent,leg,body.r*.6,dt))))withTrialBody(body,()=>{
   triggerBossWeakpoint(body,'environment',.5);body.flash=.3;clearBossMoves();state.bossRest=1.6;t.events.push({type:'melted',id:body.actorId});burst(body.x,body.y,'#bfe9ff',22);
  });
 }
}
function trialMelted(body){return !!(body.weakpointSignals&&body.weakpointSignals.environment>0)||Object.values(body.weakpoints||{}).some(w=>w.phase!=='closed');}
// 反彈的出手秒數由路線長度和速度決定，不管怎麼調都一定撞得完、會暈。多留一點給浮點誤差。
function trialBlockTiming(m,s){return s.effect.bounce&&m.path?{...s.timing,active:SurvivorTrialBlocks.pathLength(m.path)/s.effect.bounce.speed+.05}:s.timing;}
function trialBlockLeft(m,s){return m.ai.phase==='active'?m.ai.left:trialBlockTiming(m,s).active;}
function trialBlockRegion(b,m,s){return SurvivorTrialBlocks.region(s.effect,s.shape,m,b,state.trial.arena,trialBlockLeft(m,s),trialBlockTiming(m,s).active);}
// 這一招接下來會打到的全部範圍；反彈有好幾段，其他招式一塊。
function trialBlockAreas(b,m,s){
 const paths=SurvivorTrialBlocks.motions(s.effect,m,b,state.trial.arena,trialBlockLeft(m,s),s.timing.active);
 return paths.length?paths.map(path=>SurvivorTrialBlocks.sweep(s.shape,path)):s.effect.bounce?[]:[trialBlockRegion(b,m,s)];
}
function trialAreaHits(areas){return areas.some(area=>SurvivorTrialRules.contains(area.shape,area.origin,area.angle,state.player));}
// 距離這一招打到主角還有幾秒；打不到是 Infinity。只在一瞬間判定的招式，出手後就不算威脅。
function trialBlockContact(b,m,s){
 const e=s.effect,active=m.ai.phase==='active',paths=SurvivorTrialBlocks.motions(e,m,b,state.trial.arena,trialBlockLeft(m,s),s.timing.active);
 let wait=active?0:m.ai.left;
 if(e.projectiles&&e.projectiles.gap){
  if(active||!trialAreaHits([trialBlockRegion(b,m,s)]))return Infinity;
  // 站在兩發中間也算在危險範圍裡，用整圈零錢掃到的時間當接觸時間。
  const p=state.player,q=e.projectiles,direct=Math.min(...trialVolley(b,m,s).map(shot=>SurvivorPosture.contact(shot.x-p.x,shot.y-p.y,shot.vx,shot.vy,q.radius+p.r)));
  return wait+(direct<=q.life?direct:Math.max(0,Math.hypot(p.x-b.x,p.y-b.y)-p.r-q.radius)/q.speed);
 }
 for(const path of paths){const seconds=SurvivorTrialBlocks.reach(path,s.shape.radius,state.player);if(Number.isFinite(seconds))return wait+seconds;wait+=path.length/path.speed;}
 if(paths.length||e.bounce||active&&!e.laser&&!e.leap)return Infinity;
 // 跳砸是落地那一刻才打。
 return trialAreaHits([trialBlockRegion(b,m,s)])?wait+(e.leap?trialBlockLeft(m,s):0):Infinity;
}
function updateTrialBlockActor(dt){
 const t=state.trial,b=state.boss,def=t.definition;
 let clock=0;const trail=(from,seconds)=>{if(seconds>0)b.trail.push({from,to:{x:b.x,y:b.y},start:clock,end:clock+seconds});clock+=seconds;};
 if(!state.bossMoves.length){
  const from={x:b.x,y:b.y};b.recoveryLeft=0;state.bossRest=countdown(state.bossRest,dt);
  Object.assign(b,SurvivorTrialRules.pursue(b,state.player,def.speed*def.phases[state.bossPhase-1].speed*(b.slowTimer>0?BUILD_TUNING.slowMultiplier:1),dt,140));clampToMap(b);trail(from,dt);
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
 const result=SurvivorTrialBlocks.advance(m.ai,trialBlockTiming(m,s),dt);
 for(const event of result.timeline){
  if(event.type==='segment'){
   const from={x:b.x,y:b.y};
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
   if(event.phase==='active'&&(e.rush||e.slip)){
    // 慢幀一步可能跨過主角，整段掃過的路徑都算撞到。
    const path=SurvivorTrialBlocks.motion(e,m,b,t.arena,event.dt,event.dt),area=SurvivorTrialBlocks.sweep(s.shape,path),blocked=path.length<path.speed*event.dt-1e-6;
    b.x+=Math.cos(m.angle)*path.length;b.y+=Math.sin(m.angle)*path.length;
    if(SurvivorTrialRules.contains(area.shape,area.origin,area.angle,state.player))bossHurtPlayer(e.damage,s.feedback);
    if(state.trial!==t)return;
    if(blocked&&e.rush){trialWallStun(b,m.angle);return;}
   }
   if(event.phase==='active'&&e.bounce){
    const paths=SurvivorTrialBlocks.motions(e,m,b,t.arena,event.dt,event.dt),step=SurvivorTrialBlocks.travel(m.path,m.travelled,e.bounce.speed*event.dt);m.travelled+=e.bounce.speed*event.dt;Object.assign(b,step.position);m.angle=step.angle;
    if(trialAreaHits(paths.map(path=>SurvivorTrialBlocks.sweep(s.shape,path))))bossHurtPlayer(e.damage,s.feedback);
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
   trail(from,event.dt);
   continue;
  }
  t.events.push({...event,id:b.actorId,moveId:m.id});
  if(event.phase==='windup'){m.dodged=false;m.ai={...m.ai,index:event.index};aimTrialBlock(b,m,e,t.arena);playSound('warning');}
  if(event.type==='strike'){
   if(e.projectiles){for(const shot of trialVolley(b,m,s))trialField(b,shot,{...shot,kind:'kunai',projectile:true,artId:e.projectiles.artId,radius:e.projectiles.radius,life:e.projectiles.life,damage:e.damage});}
   else if(!e.roll&&!e.rush&&!e.slip&&!e.bounce&&!e.laser&&!e.leap){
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
