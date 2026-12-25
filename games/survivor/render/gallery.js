// 僅呈現規則輸出的世界座標；可替換的角色／招式皆透過美術清單。
function drawTrialArena() {
  const t=state.trial,a=t.arena;
  SurvivorArt.paint('scene/trial-arena',null,()=>{
    // 校門口前的水泥球場：外圈跑道、內圈草綠，白線是昨天才重畫的。
    ctx.save();ctx.fillStyle='#8f6a55';ctx.fillRect(state.cameraX,state.cameraY,state.width,state.height);
    const rx=Math.min(a.radius, state.width*.265), ry=Math.min(a.radius, state.height*.465);
    ctx.globalAlpha=.5;ctx.strokeStyle='#d8d0b8';ctx.lineWidth=2;for(const k of [1.18,1.36,1.54]){ctx.beginPath();ctx.ellipse(a.x,a.y,rx*k,ry*k,0,0,Math.PI*2);ctx.stroke();}ctx.globalAlpha=1;
    ctx.beginPath();ctx.ellipse(a.x,a.y,rx,ry,0,0,Math.PI*2);ctx.fillStyle='#6f8f6c';ctx.fill();
    ctx.strokeStyle=SurvivorNeon.INK;ctx.lineWidth=8;ctx.stroke();ctx.strokeStyle='#fff8e4';ctx.lineWidth=4;ctx.stroke();
    ctx.globalAlpha=.55;ctx.strokeStyle='#d8dcc0';ctx.lineWidth=3;ctx.beginPath();ctx.moveTo(a.x-rx+6,a.y);ctx.lineTo(a.x+rx-6,a.y);ctx.stroke();
    ctx.beginPath();ctx.ellipse(a.x,a.y,rx*.3,ry*.3,0,0,Math.PI*2);ctx.stroke();ctx.globalAlpha=1;
    if(t.entry>0)for(const b of trialBodies()){ctx.beginPath();ctx.arc(b.x,b.y,b.r+25+Math.sin(state.elapsed*8)*5,0,Math.PI*2);ctx.fillStyle='rgba(255,52,28,.28)';ctx.fill();ctx.lineWidth=4;SurvivorNeon.stroke(ctx,'orange');}
    ctx.restore();
  });
}
function drawTrialHud() {
  if(!state.trial)return;
  const width=state.screenWidth||state.width,height=state.screenHeight||state.height,y=height-42,name=state.trial.definition.name;
  ctx.save();ctx.translate(width/2,y);ctx.textAlign='center';ctx.textBaseline='middle';
  SurvivorNeon.lettering(ctx,name,0,-2,30,'#ffd23a');ctx.restore();
}
function drawTrialShape(shape,origin,angle,active) {
  ctx.save();ctx.translate(origin.x,origin.y);ctx.rotate(angle);ctx.beginPath();
  if(shape.type==='line')ctx.rect(0,-shape.radius,shape.length,shape.radius*2);
  else if(shape.type==='capsule'){ctx.arc(0,0,shape.radius,Math.PI/2,Math.PI*1.5);ctx.arc(shape.length,0,shape.radius,-Math.PI/2,Math.PI/2);ctx.closePath();}
  else if(shape.type==='sector'){ctx.moveTo(0,0);ctx.arc(0,0,shape.radius,-shape.angle*Math.PI/360,shape.angle*Math.PI/360);ctx.closePath();}
  else ctx.arc(0,0,shape.radius,0,Math.PI*2);
  ctx.lineWidth=3;SurvivorNeon.danger(ctx,active?.62:.4);SurvivorNeon.stroke(ctx,'orange');ctx.restore();
}
function drawTrialMoves() {
  if(state.trial.actors){drawTrialEncounter();return;}
  const t=state.trial,b=state.boss;
  for(const f of t.hazards){ctx.save();ctx.globalAlpha=Math.min(1,f.life);drawTrialShape({type:'circle',radius:f.radius},f,0,true);ctx.restore();}
  for(const enemy of state.enemies)if(enemy.emergeTimer>0){ctx.save();ctx.beginPath();ctx.arc(enemy.x,enemy.y,enemy.r*(1-enemy.emergeTimer/.6)+8,0,Math.PI*2);ctx.strokeStyle='#ffe1a0';ctx.lineWidth=4;SurvivorNeon.stroke(ctx,'orange');ctx.restore();}
  if(!b)return;
  if(t.entry>0) return;
  for(const m of state.bossMoves) {
    if(!['windup','active'].includes(m.ai.phase))continue;
    const def=t.definition.moves.find(d=>d.id===m.id),shape={...def.blocks.moves[0].shape};
    if(m.id==='charge')shape.length=SurvivorTrialRules.rayLength(b,m.angle,t.arena);
    const origin=m.id==='leap'?m.target:b;
    SurvivorArt.paint('move/gatekeeper-'+m.id,{context:ctx,...SurvivorArt.shapeOptions(shape,origin,m.angle),animation:m.ai.phase==='windup'?'windup':'active',time:state.elapsed,angle:m.angle,...SurvivorArt.phaseContext(m.ai,def.blocks.moves[0].timing)},()=>{
      ctx.save();drawTrialShape(shape,origin,m.angle,m.ai.phase==='active');
      // 舉盾／舉斧、旋轉武器：圖形動作與地面範圍同時蓄力，無文字橫幅。
      ctx.translate(b.x,b.y);ctx.rotate(m.angle+(m.id==='spin'?state.elapsed*10:0));
      const lift=m.ai.phase==='windup'?-22:0;
      const slab=(x,y,w,h,fill)=>{ctx.fillStyle=SurvivorNeon.INK;ctx.fillRect(x-2.6,y-2.6,w+5.2,h+5.2);ctx.fillStyle=fill;ctx.fillRect(x,y,w,h);};
      // 訪客登記簿，或是一支閃紅光的指揮棒。
      if(['shield','charge'].includes(m.id)){slab(20,-24+lift,24,36,'#c98f3f');ctx.fillStyle='#fff8e4';ctx.fillRect(23,-18+lift,18,27);ctx.fillStyle='#e23a2e';for(let i=0;i<4;i++)ctx.fillRect(25,-14+lift+i*6,14,2);slab(27,-28+lift,10,6,'#dfe6e4');}
      else {slab(24,0+lift,8,16,'#3a3340');slab(23,-42+lift,10,42,'#ff4a2b');ctx.fillStyle='#ffe39a';for(let i=0;i<3;i++)ctx.fillRect(23,-36+lift+i*13,10,5);}
      ctx.restore();
    });
  }
}

const trialPlaceholders={};
function trialPicture() {
  const id=state.boss.artId||state.trial.definition.artId,m=state.bossMoves[0],timing=m&&state.trial.definition.moves.find(d=>d.id===m.id).blocks.moves[0].timing;
  const context=actorArtContext(state.boss,m&&{...m.ai,angle:m.angle},timing);
  if(state.boss.impactFlash||state.boss.flash>0||m&&m.ai.phase==='windup'&&m.teleported&&state.trial.definition.moves.find(d=>d.id===m.id).blocks.moves[0].effect.relocate&&m.ai.left<=state.trial.definition.moves.find(d=>d.id===m.id).blocks.moves[0].effect.relocate.flash)context.tint='#ffffff';
  const animation=state.trial.entry>0?'spawn':!m&&state.bossPhase===2?'phase2':m&&m.ai.phase==='cooldown'?'idle':trialAnimation();
  const frame=SurvivorArt.picture(id,animation,state.elapsed,context);
  if(frame)return frame;
  let trialPlaceholder=trialPlaceholders[id];
  if(!trialPlaceholder) {
    const art=SurvivorArt.lookup(id);trialPlaceholder=document.createElement('canvas');trialPlaceholder.width=art.frameSize[0];trialPlaceholder.height=art.frameSize[1];
    const colors=SurvivorArtManifest.assets[id].placeholder;const g=trialPlaceholder.getContext('2d');g.fillStyle=colors.outline;g.fillRect(4,1,8,14);g.fillStyle=colors.body;g.fillRect(5,2,6,5);g.fillRect(3,8,10,4);g.fillStyle=colors.eyes;g.fillRect(6,5,4,1);
    trialPlaceholders[id]=trialPlaceholder;
  }return trialPlaceholder;
}
globalThis.Survivor=globalThis.Survivor||{};globalThis.Survivor.render=globalThis.Survivor.render||{};
globalThis.Survivor.render.gallery={drawTrialArena,drawTrialMoves,drawTrialBodies,drawTrialHud};

function drawTrialEncounter(){
 const t=state.trial;
 for(const f of t.fields){
   const owner=t.actors.find(b=>b.actorId===f.owner);if(!owner)continue;
   SurvivorArt.paint(f.artId||'move/'+f.kind,{context:ctx,...SurvivorArt.shapeOptions({type:'circle',radius:f.radius},f,Math.atan2(f.vy||0,f.vx||1)),animation:f.warning>0?'windup':'active',time:state.elapsed,angle:Math.atan2(f.vy||0,f.vx||1)},()=>{
     ctx.save();ctx.translate(f.x,f.y);
     if(f.kind==='feather'||f.projectile){
       ctx.rotate(Math.atan2(f.vy,f.vx));
       if(f.artId==='move/coin'){ctx.beginPath();ctx.arc(0,0,f.radius+2.5,0,Math.PI*2);ctx.fillStyle='#ffd23a';ctx.fill();ctx.strokeStyle=SurvivorNeon.INK;ctx.lineWidth=2.4;ctx.stroke();ctx.fillStyle='#a8650f';ctx.fillRect(-1.4,-4,2.8,8);}
       else if(f.projectile){const palette=SurvivorArt.lookup(f.artId).palette;ctx.beginPath();ctx.ellipse(0,0,11,8,0,0,Math.PI*2);ctx.fillStyle='#fff8e4';ctx.fill();ctx.strokeStyle=SurvivorNeon.INK;ctx.lineWidth=2.4;ctx.stroke();ctx.beginPath();ctx.ellipse(0,0,7,5,0,0,Math.PI*2);ctx.fillStyle=palette[2];ctx.fill();ctx.fillStyle=palette[0];ctx.fillRect(-1,-3,5,2.4);}
       else {ctx.fillStyle=SurvivorNeon.INK;ctx.fillRect(-15,-11,30,22);ctx.fillStyle='#fff8e4';ctx.fillRect(-12.5,-8.5,25,17);ctx.fillStyle='#e23a2e';ctx.fillRect(-9,-5.5,12,2.6);ctx.fillStyle='#8f8a79';ctx.fillRect(-9,-.5,18,1.8);ctx.fillRect(-9,3.5,15,1.8);}
     }else {
       ctx.beginPath();ctx.arc(0,0,f.radius,0,Math.PI*2);ctx.fillStyle=f.warning>0?'rgba(255,52,28,.22)':f.kind==='ice'?'rgba(150,226,255,.7)':'rgba(255,248,228,.6)';ctx.fill();ctx.lineWidth=3;SurvivorNeon.stroke(ctx,'orange');
       if(f.kind==='tornado')for(let i=0;i<3;i++){ctx.beginPath();ctx.ellipse(0,-i*8,f.radius*(1-i*.2),8,state.elapsed*3,0,Math.PI*2);SurvivorNeon.stroke(ctx,'orange');}
       if(f.kind==='ice'&&f.warning<=0){ctx.fillStyle=SurvivorNeon.INK;ctx.fillRect(-14,-17,28,28);ctx.fillStyle='#eafaff';ctx.fillRect(-11,-14,22,22);ctx.fillStyle='#8fd4f0';ctx.fillRect(-11,2,22,6);ctx.fillStyle='#fff';ctx.fillRect(-7,-10,5,8);}
     }ctx.restore();
   });
 }
 if(t.entry>0)return;
 drawTrialVents();
 for(const b of trialBodies())for(const m of b.moves){
   if(!['windup','active'].includes(m.ai.phase))continue;
   const s=t.definition.moves.find(d=>d.id===m.id).blocks.moves[0],active=m.ai.phase==='active';
   if(s.effect.relocate&&m.teleported&&m.ai.phase==='windup'&&m.ai.left<=s.effect.relocate.flash)SurvivorArt.paint('move/white-flash',{context:ctx,x:b.x-30,y:b.y-60,width:60,height:60,time:state.elapsed},()=>{const palette=SurvivorArt.lookup('move/white-flash').palette;ctx.save();ctx.fillStyle=palette[0];ctx.fillRect(b.x-24,b.y-34,48,6);ctx.fillRect(b.x-3,b.y-55,6,48);ctx.restore();});
   if(s.effect.slam||s.effect.roll||s.effect.laser||s.effect.rush||s.effect.lob||s.effect.leap||s.effect.bounce||s.effect.slip||m.gapAngle!==undefined){drawTrialBlockWarning(b,m,s,active);continue;}
   const origin=['dive','icefall','meteor'].includes(m.id)?m.target:b,shape=trialUsesBlocks(t.definition)?{...s.shape}:encounterShape(m,s.shape);
   if(m.id==='frost-dash')shape.length=SurvivorTrialRules.rayLength(b,m.angle,t.arena);
   const angle=['ring','cross'].includes(shape.type)?shape.angle:m.angle;
   const rays=m.id==='spiral'?SurvivorGalleryRules.volley(b,m.angle+(active?m.elapsed*s.effect.rotation:0),s.effect.count,Math.PI*2,1,s.shape.angle*Math.PI/180):null;
   const regions=rays?rays.map(shot=>SurvivorArt.shapeOptions({type:'line',radius:active?3:1,length:s.shape.radius},b,Math.atan2(shot.vy,shot.vx))):undefined;
   SurvivorArt.paint('move/'+m.id,{context:ctx,...SurvivorArt.shapeOptions(shape,origin,angle),regions,animation:m.ai.phase,time:state.elapsed,...SurvivorArt.phaseContext(m.ai,s.timing)},()=>{
     if(['nova','cross'].includes(m.id)){
       ctx.save();ctx.translate(b.x,b.y);ctx.rotate(shape.angle);ctx.fillStyle=active?'rgba(255,52,28,.5)':'rgba(255,52,28,.2)';
       if(m.id==='nova'){
         ctx.beginPath();ctx.arc(0,0,Math.max(1,shape.radius),shape.gap/2,Math.PI*2-shape.gap/2);ctx.lineWidth=active?shape.thickness*2:3;SurvivorNeon.stroke(ctx,'orange');
         // 細同心弧預告火環會擴散，缺口方向整招固定。
         if(!active)for(let radius=45;radius<shape.radius;radius+=45){ctx.beginPath();ctx.arc(0,0,radius,shape.gap/2,Math.PI*2-shape.gap/2);ctx.lineWidth=1;SurvivorNeon.stroke(ctx,'orange');}
       }else {for(let i=0;i<2;i++){ctx.rotate(i*Math.PI/2);if(active)ctx.fillRect(-shape.radius,-shape.thickness,shape.radius*2,shape.thickness*2);else {ctx.beginPath();ctx.moveTo(-shape.radius,0);ctx.lineTo(shape.radius,0);ctx.lineWidth=2;SurvivorNeon.stroke(ctx,'orange');}}}
       ctx.restore();
     }else if(m.id==='spiral'){
       for(const shot of rays)drawTrialShape({type:'line',radius:active?3:1,length:s.shape.radius},b,Math.atan2(shot.vy,shot.vx),active);
     }else drawTrialShape(shape,origin,m.angle,active);
     if(['dive','icefall','meteor'].includes(m.id)){
       ctx.save();ctx.fillStyle='rgba(42,38,56,.35)';ctx.beginPath();ctx.ellipse(m.target.x,m.target.y,s.shape.radius*.65,18,0,0,Math.PI*2);ctx.fill();
       if(active&&m.id!=='dive'){const height=100*m.ai.left/s.timing.active,bx=m.target.x,by=m.target.y-height-18;ctx.strokeStyle=SurvivorNeon.INK;ctx.lineWidth=5;ctx.beginPath();if(m.id==='icefall')ctx.rect(bx-15,by-15,30,30);else ctx.arc(bx,by,18,0,Math.PI*2);ctx.stroke();ctx.fillStyle=m.id==='icefall'?'#dff6ff':'#b98a6a';ctx.fill();ctx.fillStyle='#fff';ctx.fillRect(bx-9,by-10,7,5);}ctx.restore();
     }
   });
 }
}
// 砸地陰影、亮格、預告線與箭頭；範圍直接取自命中判定用的同一塊積木。
function drawTrialVents(){
 for(const v of state.trial.vents||[])SurvivorArt.paint('move/steam-vent',{context:ctx,...SurvivorArt.shapeOptions({type:'circle',radius:v.r},v,0),animation:v.phase==='active'?'active':v.phase==='warning'?'windup':'idle',time:state.elapsed},()=>{
  ctx.save();ctx.translate(v.x,v.y);
  if(v.phase!=='rest'){ctx.beginPath();ctx.arc(0,0,v.r*(v.phase==='active'?1:.4+.6*v.progress),0,Math.PI*2);ctx.fillStyle=v.phase==='active'?'rgba(255,120,40,.5)':'rgba(255,170,70,.3)';ctx.fill();ctx.beginPath();ctx.arc(0,0,v.r,0,Math.PI*2);ctx.lineWidth=3;SurvivorNeon.stroke(ctx,'orange');}
  ctx.fillStyle=SurvivorNeon.INK;ctx.fillRect(-20,-14,40,28);ctx.fillStyle='#b7c3cb';ctx.fillRect(-17,-11,34,22);ctx.fillStyle='#5b6670';for(let i=0;i<4;i++)ctx.fillRect(-13,-8+i*5,26,2.4);
  const puffs=v.phase==='active'?6:v.phase==='warning'?2:0;
  for(let i=0;i<puffs;i++){const k=(state.elapsed*(v.phase==='active'?1.5:.7)+i/puffs)%1,x=Math.sin(i*2.4+state.elapsed*3)*12*(1-k*.3),y=-4-k*(v.phase==='active'?70:34),r=(v.phase==='active'?13:7)*(.5+k);ctx.globalAlpha=1-k;ctx.beginPath();ctx.arc(x,y,r,0,Math.PI*2);ctx.fillStyle=v.phase==='active'?'#fff3df':'#f1f1ec';ctx.fill();ctx.strokeStyle=SurvivorNeon.INK;ctx.lineWidth=1.8;ctx.stroke();}
  ctx.restore();
 });
}
function drawTrialBlockWarning(b,m,s,active){
 const e=s.effect,area=trialBlockRegion(b,m,s),{shape,origin,angle}=area,p=active?1:1-m.ai.left/s.timing.windup;
 SurvivorArt.paint('move/'+m.id,{context:ctx,...SurvivorArt.shapeOptions(shape,origin,angle),animation:m.ai.phase,time:state.elapsed,...SurvivorArt.phaseContext(m.ai,trialBlockTiming(m,s))},()=>{
  ctx.save();
  if(e.bounce){
   // 照實際會走到的路畫；快撞到的牆依序編號，第三下就會暈。
   const areas=trialBlockAreas(b,m,s),ends=areas.map(q=>({x:q.origin.x+Math.cos(q.angle)*q.shape.length,y:q.origin.y+Math.sin(q.angle)*q.shape.length}));
   if(areas.length){
    ctx.lineJoin=ctx.lineCap='round';ctx.beginPath();ctx.moveTo(areas[0].origin.x,areas[0].origin.y);for(const q of ends)ctx.lineTo(q.x,q.y);
    ctx.lineWidth=s.shape.radius*2;ctx.strokeStyle=active?'rgba(255,52,28,.18)':'rgba(255,52,28,.24)';ctx.stroke();
    if(!active||Math.floor(state.elapsed*10)%2){ctx.lineWidth=4;SurvivorNeon.stroke(ctx,'orange');}
   }
   ends.forEach((q,i)=>{const at=(m.wall||0)+i+1,wall=m.path[at];if(!wall||Math.hypot(q.x-wall.x,q.y-wall.y)>1)return;ctx.beginPath();ctx.arc(q.x,q.y,13,0,Math.PI*2);ctx.fillStyle='#ffd23a';ctx.fill();ctx.strokeStyle=SurvivorNeon.INK;ctx.lineWidth=2.4;ctx.stroke();ctx.fillStyle=SurvivorNeon.INK;ctx.font='900 16px sans-serif';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(at,q.x,q.y+1);});
  }else if(e.projectiles){
   // 場內全部標紅，只留下整個人站進去就不會中的缺口。
   const arena=state.trial.arena;ctx.beginPath();ctx.arc(arena.x,arena.y,arena.radius,0,Math.PI*2);ctx.clip();
   ctx.translate(origin.x,origin.y);ctx.rotate(angle);ctx.beginPath();SurvivorArt.gapPath(ctx,shape);SurvivorNeon.danger(ctx,active?.5:.16+.2*p);ctx.lineWidth=3;SurvivorNeon.stroke(ctx,'orange');
  }else if(e.slam||e.lob||e.leap){
   drawTrialShape(shape,origin,angle,active);
   ctx.fillStyle='rgba(42,38,56,.42)';ctx.beginPath();ctx.ellipse(origin.x,origin.y,shape.radius*(.25+.7*p),shape.radius*(.2+.56*p),0,0,Math.PI*2);ctx.fill();
  }else if(e.roll){
   const r=e.roll.cell/2,step=1-Math.pow(1-p,2);drawTrialShape(shape,origin,angle,active);ctx.translate(m.to.x,m.to.y);
   // 方格只表示會停在哪一格，用淺藍虛線，和會受傷的紅色範圍分開。
   ctx.beginPath();ctx.rect(-r,-r,r*2,r*2);ctx.setLineDash([10,7]);ctx.lineWidth=3;ctx.strokeStyle='#dff6ff';ctx.stroke();ctx.setLineDash([]);
   ctx.beginPath();ctx.rect(-r*step,-r*step,r*2*step,r*2*step);ctx.fillStyle='rgba(223,246,255,.22)';ctx.fill();
  }else if(e.laser){
   if(active)drawTrialShape(shape,origin,angle,true);
   ctx.translate(origin.x,origin.y);ctx.rotate(angle);
   if(active){ctx.fillStyle='#ff5a3c';ctx.fillRect(0,-shape.radius*.7,shape.length,shape.radius*1.4);ctx.fillStyle='#fff8e4';ctx.fillRect(0,-shape.radius*.3,shape.length,shape.radius*.6);}
   else {ctx.fillStyle='rgba(255,52,28,.14)';ctx.fillRect(0,-shape.radius,shape.length,shape.radius*2);ctx.fillStyle='#ff3a1f';ctx.fillRect(0,-e.laser.preview,shape.length,e.laser.preview*2);}
  }else {
   drawTrialShape(shape,origin,angle,active);
   ctx.translate(origin.x,origin.y);ctx.rotate(angle);ctx.lineWidth=7;
   if(!active)for(let x=b.r+18+(state.elapsed*90%34);x<shape.length+shape.radius-10;x+=34){ctx.beginPath();ctx.moveTo(x-9,-14);ctx.lineTo(x+7,0);ctx.lineTo(x-9,14);SurvivorNeon.stroke(ctx,'orange');}
  }
  ctx.restore();
 });
}
// 石膏手、滾動的電視、露出拉鍊的背面：依招式積木決定姿勢，不看魔王名字。
function drawTrialBlockBody(body,m,x,y){
 const moves=state.trial.definition.moves,effects=moves.map(d=>d.blocks.moves[0].effect),s=m&&moves.find(d=>d.id===m.id).blocks.moves[0],e=s&&s.effect;
 if(!effects.some(f=>f.slam||f.roll||f.rush||f.lob||f.leap||f.bounce||f.slip))return false;
 const fit=Math.min(1/(state.zoom||1),Math.max(.1,(state.height/2-14)/(116*2.5)))*2.5,live=m&&['windup','active'].includes(m.ai.phase);
 const paint=(id,px,py,scale,animation,rotate=0,flip=1)=>{ctx.save();ctx.translate(px,py);if(rotate){ctx.translate(0,-54*scale);ctx.rotate(rotate);ctx.translate(0,54*scale);}ctx.scale(scale*flip,scale);SurvivorArt.drawCharacter(id,{context:ctx,animation,elapsed:state.elapsed,flash:!!body.impactFlash});ctx.restore();};
 const stunned=body.posture.stun>0,open=body.artId+'-open',weak=Object.values(body.weakpoints||{}).some(w=>w.phase!=='closed'),showOpen=SurvivorArtManifest.assets[open]&&(e&&e.laser&&live||weak);
 const asleep=state.trial.entry>0&&SurvivorArtManifest.assets[body.artId+'-sleep']?body.artId+'-sleep':null;
 const ball=e&&e.bounce&&(m.ai.phase==='active'||m.ai.phase==='windup'&&m.ai.left<s.timing.windup*.6),hop=e&&e.leap&&m.ai.phase==='active'?Math.sin((1-m.ai.left/s.timing.active)*Math.PI)*70:0;
 const rolling=e&&e.roll&&m.ai.phase==='active'?1-m.ai.left/s.timing.active:0;
 const turn=rolling?(Math.cos(m.angle)<-.5||Math.sin(m.angle)<-.5?-1:1)*(rolling-1)*Math.PI/2:0;
 // 弱點（胸口、眼睛、拉鍊）畫在碰撞中心，雷射才會從眼睛射出來。
 const size=fit*(effects.some(f=>f.roll)?.62:.8),feet=y+(115-(effects.some(f=>f.slam)?80:66))*size*.9;
 if(ball)paint('character/snow-ball',x,y+45*size*.9,size*.85,'idle',m.ai.phase==='active'?state.elapsed*13:0);
 else paint(asleep||(showOpen?open:body.artId),x,feet-Math.sin(rolling*Math.PI)*12-hop,size,body.impactFlash?'hurt':stunned&&!showOpen?'stun':effects.some(f=>f.slam)||showOpen||e&&e.roll?'idle':m&&m.ai.phase||'idle',turn);
 if(live&&e.lob)drawTrialThrown(e.lob.artId,m.from,m.target,m.ai.phase==='active'?1:Math.max(0,(1-m.ai.left/s.timing.windup-.35)/.65),m.ai.phase==='active');
 if(effects.some(f=>f.slam)){
  const hand=fit*.42,progress=live&&m.ai.phase==='windup'?1-m.ai.left/s.timing.windup:1;
  for(const side of [-1,1]){
   const rest={x:x+side*15,y:y+24},busy=live&&e.slam&&(e.slam.hands===2||m.hand===side);
   if(!busy){paint('character/plaster-hand',stunned?x+side*62:rest.x+(live?side*48:0),stunned?y+34:rest.y+(live?8:0),hand,'idle',side*(live||stunned?.2:-.5),side);continue;}
   // 前四分之三舉高到落點上空，最後四分之一砸下；落地那一刻正好是命中。
   const to={x:m.target.x+(e.slam.hands===2?side*28:0),y:m.target.y+24},lift=Math.min(1,progress/.6),drop=m.ai.phase==='active'?1:Math.max(0,(progress-.8)/.2),height=95*(1-drop*drop);
   paint('character/plaster-hand',rest.x+(to.x-rest.x)*lift,rest.y+(to.y-rest.y)*lift-height*lift,hand*1.15,'idle',e.slam.hands===2?side*-.35:0,side);
  }
 }
 return true;
}
// 丟出去的東西沿拋物線飛，落地那一刻就是命中。
function drawTrialThrown(id,from,to,p,landed){
 if(p<=0||landed)return;
 const x=from.x+(to.x-from.x)*p,y=from.y-30+(to.y-from.y+30)*p-Math.sin(p*Math.PI)*90;
 SurvivorArt.paint(id,{context:ctx,x:x-16,y:y-16,width:32,height:32,time:state.elapsed},()=>{
  ctx.save();ctx.translate(x,y);ctx.rotate(state.elapsed*9);ctx.lineWidth=3;ctx.strokeStyle=SurvivorNeon.INK;ctx.beginPath();
  if(id==='move/ice-cube')ctx.rect(-13,-13,26,26);else ctx.arc(0,0,15,0,Math.PI*2);
  ctx.fillStyle='#eafaff';ctx.fill();ctx.stroke();ctx.fillStyle=id==='move/ice-cube'?'#8fd4f0':'#e23a2e';ctx.beginPath();if(id==='move/ice-cube')ctx.rect(-10,3,20,7);else ctx.arc(0,-2,11,Math.PI,0);ctx.fill();ctx.restore();
 });
}
function drawTrialBodies(){
 for(const body of trialBodies())withTrialBody(body,()=>{
   if(body.vanished)return;
   const m=body.moves[0],air=m&&m.id==='dive'&&['windup','active'].includes(m.ai.phase)?m.ai.phase==='windup'?60:60*m.ai.left/m.duration:0,art=SurvivorArt.lookup(body.artId);
   const x=body.x,y=body.y,scale=body.r/32*(m&&m.ai.phase==='windup'?1+Math.sin(state.elapsed*12)*.05:1);
   drawGroundShadow(x,y+(state.trial.definition.moves.some(d=>{const f=d.blocks.moves[0].effect;return f.slam||f.roll||f.rush||f.lob||f.leap||f.bounce||f.slip;})?body.r*.5:0),body.r,air);
   if(art&&art.renderId&&drawTrialBlockBody(body,m,x,y)){}
   else if(art&&art.renderId){const fit=Math.min(1/(state.zoom||1),Math.max(.1,(state.height/2-14)/(116*2.5)))*(state.trial.definition.id==='frostfire'?.5:1);ctx.save();ctx.translate(x,y-air);ctx.scale(fit*2.5,fit*2.5);SurvivorArt.drawCharacter(body.artId,{context:ctx,animation:body.impactFlash?'hurt':m&&m.ai.phase||'idle',elapsed:state.elapsed,flash:!!body.impactFlash});ctx.restore();}
   else drawOutlinedSprite(ctx,trialPicture(),...SurvivorArt.bounds(body.artId,x-32*scale,y-air-36*scale,64*scale,64*scale,{displayScale:scale}),undefined,art.outline);
   drawBossWeakpoints(body,air);
   const weak=body.posture.stun>0;
   if(weak||body.posture.value>=GAME_DATA.boss.posture.maximum*.75){ctx.fillStyle=weak?'#fff0a5':'#ffb95c';ctx.fillRect(x-16,y-air-70,32,32);SurvivorIcons.draw(ctx,weak?'weakpoint':'posture',x-12,y-air-66,24);}
   ctx.fillStyle='#fff0a5';ctx.fillRect(x-34,y+49,68*body.posture.value/GAME_DATA.boss.posture.maximum,3);
 });
}
