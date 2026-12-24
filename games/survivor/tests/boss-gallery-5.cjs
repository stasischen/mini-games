// 剉冰、沒收箱、忘記蒸的便當：固定資料、操作、dt -> 可重複的結果。瀏覽器試玩另做。
const assert=require('node:assert/strict'),createRun=require('./maker-support.cjs');
const run=createRun(),json=code=>JSON.parse(run('JSON.stringify('+code+')'));
const close=(a,b,e=1e-6)=>assert.ok(Math.abs(a-b)<e,`${a} != ${b}`);
const IDS=['snow-cone','mimic-box','frozen-lunch'];
run('globalThis.blocks=SurvivorTrialBlocks;globalThis.arena={x:0,y:0,radius:200}');
assert.equal(run('SurvivorData.validate(SurvivorData.defaults()).valid'),true);
assert.deepEqual(json('SurvivorData.validate(SurvivorData.defaults()).data.gallery'),json('SurvivorData.defaults().gallery'));
assert.equal(run('SurvivorArt.validate(SurvivorArtManifest)'),true);
for(const id of IDS)assert.equal(run(`!!SurvivorArtManifest.assets['character/${id}']&&!!SurvivorArtManifest.assets['character/${id}-open']&&GAME_DATA.gallery.bosses.find(b=>b.id==='${id}').moves.every(m=>SurvivorArtManifest.assets['move/'+m.id])`),true);
// 反彈路線：每個轉折都剛好在牆上，入射角等於反射角；分幾次走結果都一樣，走過的線不漏。
const path=json('globalThis.path=blocks.bouncePath({x:-60,y:20,r:30},.4,3,arena)');assert.equal(path.length,4);
for(const p of path.slice(1))close(Math.hypot(p.x,p.y),170);
for(const i of [1,2]){const [a,b,c]=path.slice(i-1,i+2),n=[b.x/170,b.y/170],unit=(p,q)=>{const d=Math.hypot(q.x-p.x,q.y-p.y);return [(q.x-p.x)/d,(q.y-p.y)/d];},u=unit(a,b),v=unit(b,c);close(u[0]*n[0]+u[1]*n[1],-(v[0]*n[0]+v[1]*n[1]));}
const total=path.slice(1).reduce((s,p,i)=>s+Math.hypot(p.x-path[i].x,p.y-path[i].y),0);
const one=json(`blocks.travel(path,0,500)`);let done=0,last;for(let i=0;i<50;i++){last=json(`blocks.travel(path,${done},10)`);done+=10;}
close(one.position.x,last.position.x);close(one.position.y,last.position.y);close(one.segments.reduce((s,q)=>s+q.length,0),500);
assert.equal(json(`blocks.travel(path,0,${total-1})`).finished,false);const end=json(`blocks.travel(path,0,${total+50})`);assert.equal(end.finished,true);assert.equal(end.wall,3);close(end.position.x,path[3].x);
assert.equal(json(`blocks.travel(path,${total-5},50)`).finished,true);
// 蒸氣口輪流噴；任何一次噴之前都冒過完整的煙，開場也一樣。
run("globalThis.vc=GAME_DATA.gallery.bosses.find(b=>b.id==='frozen-lunch').vents");
for(let i=0;i<3;i++){let warned=0,seen=0;for(let t=0;t<30;t+=.05){const v=json(`blocks.vents(vc,arena,${t})[${i}]`);if(v.phase==='warning')warned+=.05;else{if(v.phase==='active'){seen=1;assert.ok(warned>=.8,`vent ${i} at ${t} warned ${warned}`);}else warned=0;}}assert.equal(seen,1);}
function fresh(boss,id,phase=1,px=90,py=0){
 run(`startTrial('${boss}','candy-sword');state.trial.entry=0;state.bossIntro=0;state.player.damageDisabled=false;state.player.invincible=0;
  globalThis.b=state.boss;b.x=state.trial.arena.x-60;b.y=state.trial.arena.y;state.player.x=b.x+${px};state.player.y=b.y+${py};
  state.bossPhase=${phase};b.phase=${phase};b.hp=b.maxHp*${phase===2?.49:1};b.rest=999;state.bossRest=999;
  globalThis.s=state.trial.definition.moves.find(m=>m.id==='${id}').blocks.moves[0];
  globalThis.m={id:'${id}',kind:'${id}',owner:b.actorId,ai:blocks.start(s.timing,s.effect,${phase}),angle:0,dodged:false};
  b.moves=[m];state.bossMoves=b.moves;aimTrialBlock(b,m,s.effect,state.trial.arena);updateCamera();globalThis.hp=state.player.health;`);
}
// 丟冰：落點鎖定，走開沒事，留著會中；前後半場次數不同。
fresh('snow-cone','snow-throw');run('state.player.y+=120;updateTrial(s.timing.windup+.01)');assert.equal(run('state.player.health===hp'),true);
fresh('snow-cone','snow-throw');run('updateTrial(s.timing.windup-.01);globalThis.safe=state.player.health===hp;updateTrial(.02)');assert.equal(run('safe&&state.player.health<hp'),true);
for(const [phase,n]of [[1,3],[2,5]]){fresh('snow-cone','snow-throw',phase);run("state.player.damageDisabled=true;globalThis.count=0;for(let i=0;i<900&&b.moves.length;i++){updateTrial(.01);count+=state.trial.events.filter(e=>e.type==='strike').length}");assert.equal(run('count'),n);}
// 反彈：照預告路線走，正好第三次撞牆才暈，弱點只從背後打得到；大小 dt 停在同一點。
const ends=[];for(const dt of [.01,.05]){fresh('snow-cone','snow-bounce',1,90,40);run(`state.player.damageDisabled=true;globalThis.path=JSON.stringify(m.path);globalThis.walls=[];globalThis.off=0;for(let i=0;i<600&&!(b.posture.stun>0);i++){updateTrial(${dt});walls.push(...state.trial.events.filter(e=>e.type==='bounced').map(e=>e.wall));off=Math.max(off,Math.hypot(b.x-state.trial.arena.x,b.y-state.trial.arena.y))}`);
 assert.deepEqual(json('walls'),[1,2,3]);assert.ok(run('off')<=170.001);assert.equal(run('JSON.stringify(m.path)===path'),true);const last=JSON.parse(run('path'))[3];close(run('b.x'),last.x);close(run('b.y'),last.y);ends.push(run('b.x'));}
close(ends[0],ends[1]);
run('updateBossWeakpoints(.01);updateBossWeakpoints(.2)');assert.equal(run('b.weakpoints.core.phase'),'open');
const dealt=side=>{run(`state.player.x=b.x+Math.cos(b.facingAngle)*${side};state.player.y=b.y+Math.sin(b.facingAngle)*${side};globalThis.before=b.hp;hitBuildTarget(b,20)`);return run('before-b.hp');};
close(dealt(-60)/dealt(60),15,.01);
fresh('snow-cone','snow-bounce');run('updateTrial(s.timing.windup-.01);globalThis.safe=state.player.health===hp;updateTrial(.4)');assert.equal(run('safe&&state.player.health<hp'),true);
// 零錢：一圈留缺口，缺口偏在主角旁邊、左右輪流；站著不動會中，移到缺口就安全。
fresh('mimic-box','coin-burst');run('globalThis.shots=trialVolley(b,m,s);globalThis.wrap=a=>Math.atan2(Math.sin(a),Math.cos(a))');
assert.ok(run('shots.length')>=12);assert.equal(run('shots.every(q=>Math.abs(wrap(Math.atan2(q.vy,q.vx)-m.gapAngle))>35*Math.PI/180)'),true);close(Math.abs(run('wrap(m.gapAngle-m.angle)')),70*Math.PI/180);
const g0=run('m.gapAngle');run('state.player.damageDisabled=true;updateTrial(s.timing.windup+.01)');assert.equal(run('state.trial.fields.length'),run('shots.length'));assert.equal(run('state.trial.fields.every(f=>f.artId==="move/coin"&&f.x===b.x)'),true);run('updateTrial(s.timing.active)');assert.ok(run('m.gapAngle')*g0<0);
for(const [where,hurt]of [['m.angle',true],['m.gapAngle',false]]){fresh('mimic-box','coin-burst');run(`globalThis.a=${where};state.player.x=b.x+Math.cos(a)*90;state.player.y=b.y+Math.sin(a)*90;s={...s};for(let i=0;i<170;i++){updateTrial(.01);if(m.ai.index===1)break}for(let i=0;i<40;i++)state.trial.fields=state.trial.fields.flatMap(f=>{const r=SurvivorGalleryRules.field(f,state.player,.01);if(r.events.length)state.player.health-=1;return [r.state]})`);assert.equal(run('state.player.health<hp'),hurt,where);}
// 跳砸：空中不受傷，落地那一刻才算；第二次落地後才張嘴，時間很短。
fresh('mimic-box','box-leap');run('state.player.damageDisabled=true;globalThis.target=JSON.stringify(m.target);updateTrial(s.timing.windup+s.timing.active-.02);updateBossWeakpoints(.01)');assert.equal(run('b.weakpoints.core.phase'),'closed');
run('updateTrial(.02)');close(run('b.x'),run('JSON.parse(target).x'));assert.equal(run('m.ai.index'),1);run('updateBossWeakpoints(.01)');assert.equal(run('b.weakpoints.core.phase'),'closed');
run('updateTrial(s.timing.windup+s.timing.active);updateBossWeakpoints(.01);updateBossWeakpoints(.2)');assert.equal(run('m.ai.phase'),'recovery');assert.equal(run('b.weakpoints.core.phase'),'open');run('updateBossWeakpoints(1.1);updateBossWeakpoints(.3)');assert.equal(run('b.weakpoints.core.phase'),'closed');
fresh('mimic-box','box-leap');run('updateTrial(s.timing.windup+s.timing.active-.03);globalThis.safe=state.player.health===hp;updateTrial(.04)');assert.equal(run('safe&&state.player.health<hp'),true);
// 滑行撞牆不會暈；滑過正在噴的蒸氣口才融化，停下來露出弱點，過一陣子結回去。沒在噴就沒事。
fresh('frozen-lunch','ice-slide',1,60);run('b.x=state.trial.arena.x+60;state.player.damageDisabled=true;state.trial.definition.vents.active;for(let i=0;i<250&&b.moves.length&&m.ai.phase!=="cooldown";i++){state.trial.ventSeconds=0;updateTrial(.01)}');assert.equal(run('b.posture.stun'),0);
for(const [seconds,melts]of [[3.3,true],[.2,false]]){
 fresh('frozen-lunch','ice-slide');run(`state.player.damageDisabled=true;state.trial.ventSeconds=0;updateTrial(.01);globalThis.v=state.trial.vents[0];b.x=v.x;b.y=v.y;state.trial.ventSeconds=${seconds};updateTrial(.01);globalThis.melted=state.trial.events.some(e=>e.type==='melted');updateBossWeakpoints(.01);updateBossWeakpoints(.2)`);
 assert.equal(run('melted'),melts);assert.equal(run('b.weakpoints.core.phase'),melts?'open':'closed');assert.equal(run('b.moves.length'),melts?0:1);
 if(melts){run('globalThis.before=b.hp;hitBuildTarget(b,10)');close(run('before-b.hp'),20);run('updateTrial(.01)');assert.equal(run("state.trial.events.some(e=>e.type==='melted')"),false,'不能一直重複融化');run('b.x=state.trial.arena.x;b.y=state.trial.arena.y;b.feedbackFrozen=false;for(let i=0;i<40;i++)updateBossWeakpoints(.1)');assert.equal(run('b.weakpoints.core.phase'),'closed');}
}
// 主角踩到正在噴的會燙，冒煙時不會；別的魔王沒有蒸氣口。
for(const [seconds,hurt]of [[3.3,true],[2.6,false]]){fresh('frozen-lunch','ice-slide');run(`state.trial.ventSeconds=0;updateTrial(.01);state.player.x=state.trial.vents[0].x;state.player.y=state.trial.vents[0].y;state.trial.ventSeconds=${seconds};updateTrial(.01)`);assert.equal(run('state.player.health<hp'),hurt);}
fresh('snow-cone','snow-throw');run('updateTrial(.01)');assert.equal(run('state.trial.vents'),undefined);
// 完美閃避：接觸前才算。
for(const [boss,id]of [['snow-cone','snow-throw'],['frozen-lunch','ice-drop']]){fresh(boss,id);assert.equal(run('teacherDodgeThreat()'),null,id);run('m.ai.left=.08');assert.equal(run('teacherDodgeThreat()===m'),true,id);}
fresh('mimic-box','box-leap');run('m.ai.left=.08');assert.equal(run('teacherDodgeThreat()'),null);run("m.ai.phase='active';m.ai.left=.08");assert.equal(run('teacherDodgeThreat()===m'),true);
for(const [boss,id]of [['snow-cone','snow-bounce'],['frozen-lunch','ice-slide']]){fresh(boss,id,1,170);run("m.ai.phase='active';m.ai.left=.7");assert.equal(run('teacherDodgeThreat()'),null,id);run('state.player.x=b.x+72;state.player.y=b.y');assert.equal(run('teacherDodgeThreat()===m'),true,id);}
// 警示、碰撞、完美閃避是同一塊範圍：逐點站位比對，包含改過的半徑。
const swept=(boss,id,radius,px0=120)=>{
 fresh(boss,id);const original=run('s.shape.radius');let covered=0;
 for(let px=-240;px<=300;px+=45)for(let py=-150;py<=150;py+=50){
  fresh(boss,id,1,px0,40);run(`s.shape.radius=${radius};state.trial.definition.vents&&(state.trial.ventSeconds=-60);state.player.x=b.x+${px};state.player.y=b.y+${py};globalThis.warned=trialAreaHits(trialBlockAreas(b,m,s));globalThis.contact=trialBlockContact(b,m,s)`);
  const warned=run('warned'),at=`${id} r${radius} ${px},${py}`;covered+=warned;assert.equal(run('Number.isFinite(contact)'),warned,at);
  run('globalThis.hurtAt=null;globalThis.seen=false;globalThis.clock=0;for(let i=0;i<600&&b.moves.length&&["windup","active"].includes(m.ai.phase)&&m.ai.index===0&&hurtAt===null;i++){if(teacherDodgeThreat()===m)seen=true;updateTrial(.01);clock+=.01;if(state.player.health<hp)hurtAt=clock}');
  assert.equal(run('hurtAt!==null'),warned,'碰撞 '+at);assert.equal(run('seen'),warned,'威脅 '+at);
  if(warned)assert.ok(Math.abs(run('hurtAt-contact'))<=.021,at);
 }
 assert.ok(covered>0,id);run(`s.shape.radius=${original}`);
};
for(const r of [30,60]){swept('snow-cone','snow-bounce',r);swept('frozen-lunch','ice-slide',r);}
swept('snow-cone','snow-throw',50);swept('mimic-box','box-leap',62);swept('frozen-lunch','ice-drop',50);
// 零錢缺口：標示安全的地方真的不會中，標示危險的地方才算威脅；包含 Dot 的反例和改過的缺口、零錢大小。
const outcome=()=>{run(`globalThis.warned=trialAreaHits(trialBlockAreas(b,m,s));globalThis.threat=Number.isFinite(trialBlockContact(b,m,s));m.ai.count=1;for(let i=0;i<225&&state.player.health===hp;i++)updateTrial(.01);globalThis.hurt=state.player.health<hp`);return json('[warned,threat,hurt]');};
const stand=(deg,d)=>run(`globalThis.a=m.gapAngle+${deg}*Math.PI/180;state.player.x=b.x+Math.cos(a)*${d};state.player.y=b.y+Math.sin(a)*${d}`);
fresh('mimic-box','coin-burst');stand(-13.7,50);const near=outcome();fresh('mimic-box','coin-burst');stand(13.7,50);const far=outcome();
assert.ok(near[2]||far[2],'反例要重現得出來');for(const o of [near,far]){assert.equal(o[0],true);assert.equal(o[1],true);}
for(const [gap,radius]of [[70,7],[40,7],[120,16]])for(const d of [40,60,90,140])for(let deg=-180;deg<180;deg+=15){
 fresh('mimic-box','coin-burst');run(`globalThis.kept=[s.effect.projectiles.gap,s.effect.projectiles.radius];s.effect.projectiles.gap=${gap};s.effect.projectiles.radius=${radius};aimTrialBlock(b,m,s.effect,state.trial.arena)`);stand(deg,d);
 const [warned,threat,hurt]=outcome();run('[s.effect.projectiles.gap,s.effect.projectiles.radius]=kept');assert.equal(threat,warned,`${gap} ${radius} ${d} ${deg}`);if(!warned)assert.equal(hurt,false,`安全區被打到 ${gap} ${radius} ${d} ${deg}`);
}
fresh('mimic-box','coin-burst');stand(0,90);assert.deepEqual(outcome(),[false,false,false],'缺口中央要是安全的');
// 反彈：每個合法的場地大小、速度、撞牆次數、出手秒數都撞得完、會暈。
for(const radius of [200,300])for(const speed of [250,600])for(const walls of [1,3,4])for(const active of [.1,3.6])for(const dt of [.013,.05]){
 run(`globalThis.old=GAME_DATA.gallery.arenaRadius;GAME_DATA.gallery.arenaRadius=${radius}`);fresh('snow-cone','snow-bounce',1,70,50);
 run(`globalThis.keep=JSON.stringify([s.effect.bounce,s.timing]);s.effect.bounce.speed=${speed};s.effect.bounce.walls=${walls};s.timing.active=${active};aimTrialBlock(b,m,s.effect,state.trial.arena);state.player.damageDisabled=true;globalThis.hits=0;for(let i=0;i<1200&&!(b.posture.stun>0)&&b.moves.length;i++){updateTrial(${dt});hits+=state.trial.events.filter(e=>e.type==='bounced').length}`);
 const at=[radius,speed,walls,active,dt].join();assert.equal(run('hits'),walls,at);assert.equal(run('b.posture.stun>0'),true,at);run('updateBossWeakpoints(.01);updateBossWeakpoints(.2)');assert.equal(run('b.weakpoints.core.phase'),'open',at);
 run('[s.effect.bounce,s.timing]=JSON.parse(keep);GAME_DATA.gallery.arenaRadius=old');
}
// 滑再快、畫面再慢，經過正在噴的蒸氣口都會融化；離得夠遠就不會。
for(const speed of [150,380,600])for(const dt of [.01,.05,.2])for(const [side,melts]of [[0,true],[51.5,true],[53,false]]){
 fresh('frozen-lunch','ice-slide');run(`globalThis.keep=s.effect.slip.speed;s.effect.slip.speed=${speed};state.player.damageDisabled=true;state.trial.ventSeconds=0;updateTrial(.001);globalThis.v=state.trial.vents[0];b.x=v.x-60;b.y=v.y+${side};m.angle=0;m.ai.phase='active';m.ai.left=.9;state.trial.ventSeconds=3.2;globalThis.melted=false;for(let t=0;t<120/${speed};t+=${dt}){updateTrial(${dt});if(state.trial.events.some(e=>e.type==='melted'))melted=true}s.effect.slip.speed=keep`);
 assert.equal(run('melted'),melts,`${speed} ${dt} ${side}`);
}
// 合法設定可能一發零錢都沒有：沒有彈就沒有警示、也不算威脅。有彈時，每一發都在警示範圍裡。
for(const count of [1,2,3,5,22,32])for(const arc of [0,60,180,360])for(const gap of [30,70,140]){
 fresh('mimic-box','coin-burst');run(`globalThis.kept=JSON.stringify([s.effect.projectiles,s.shape]);Object.assign(s.effect.projectiles,{count:${count},gap:${gap}});s.shape.angle=${arc};aimTrialBlock(b,m,s.effect,state.trial.arena);globalThis.shots=trialVolley(b,m,s)`);
 const at=[count,arc,gap].join(),n=run('shots.length');
 for(let deg=-180;deg<180;deg+=20){stand(deg,90);const warned=run('trialAreaHits(trialBlockAreas(b,m,s))');assert.equal(run('Number.isFinite(trialBlockContact(b,m,s))'),warned,at);if(!n)assert.equal(warned,false,at);}
 for(let i=0;i<n;i++){run(`state.player.x=b.x+shots[${i}].vx*.4;state.player.y=b.y+shots[${i}].vy*.4`);assert.equal(run('trialAreaHits(trialBlockAreas(b,m,s))'),true,at);}
 run('render();[s.effect.projectiles,s.shape]=JSON.parse(kept)');
}
// 蒸氣口的時間表：噴的時段和畫面上的階段一致。
for(let i=0;i<3;i++)for(let t=0.005;t<20;t+=.05)assert.equal(json(`blocks.ventBursts(vc,${i},${t}-.0001,${t}+.0001)`).length>0,json(`blocks.vents(vc,arena,${t})[${i}]`).phase==='active',`${i} ${t}`);
// Dot 的反例：還沒噴就滑走不能融；噴到一半才停的那一段要融。大步和小步結果一樣。
for(const [start,melts]of [[3.06,false],[5.46,true],[5.51,false],[3.2,true]])for(const parts of [1,2,5,50]){
 fresh('frozen-lunch','ice-slide');run(`state.player.damageDisabled=true;globalThis.keep=s.effect.slip.speed;s.effect.slip.speed=600;state.trial.ventSeconds=0;updateTrial(.001);globalThis.v=state.trial.vents[0];b.x=v.x;b.y=v.y+45;m.angle=Math.PI/2;m.ai.phase='active';m.ai.left=.5;state.trial.ventSeconds=${start};globalThis.melted=false;for(let i=0;i<${parts};i++){updateTrial(.05/${parts});if(state.trial.events.some(e=>e.type==='melted'))melted=true}s.effect.slip.speed=keep`);
 assert.equal(run('melted'),melts,`${start} ${parts}`);
}
// 主角燙傷也一樣：蒸氣停了才走進去不燙，噴的時候走過去就算這一步已經離開也燙；大步小步結果相同。
for(const [start,y0,y1,burnt]of [[5.49,51,46,false],[5.44,51,46,true],[3.06,46,60,false],[3.2,60,-60,true],[5.44,46,60,true]])for(const parts of [1,2,5,50]){
 fresh('frozen-lunch','ice-slide');run(`globalThis.v=blocks.vents(vc,state.trial.arena,0)[0];b.x=state.trial.arena.x;b.y=state.trial.arena.y+100;m.ai.left=2;state.player.r=15;state.player.x=v.x;state.player.y=v.y+${y0};state.trial.ventSeconds=0;updateTrial(1e-6);state.trial.ventSeconds=${start};for(let i=1;i<=${parts};i++){state.player.y=v.y+${y0}+(${y1}-${y0})*i/${parts};updateTrial(.05/${parts})}globalThis.burnt=state.player.health<hp;state.player.r=18`);
 assert.equal(run('burnt'),burnt,`${start} ${y0} ${parts}`);
}
// 資料：可調的值存得回來，超出範圍或放錯招式都拒絕。
const edit=code=>{run(`globalThis.work=SurvivorData.defaults();globalThis.mv=id=>work.gallery.bosses.flatMap(b=>b.moves).find(m=>m.id===id).blocks.moves[0];globalThis.boss=id=>work.gallery.bosses.find(b=>b.id===id);${code};globalThis.checked=SurvivorData.validate(work)`);return run('checked.valid');};
assert.equal(edit("mv('snow-bounce').effect.bounce.walls=2;mv('coin-burst').effect.projectiles.gap=90;mv('coin-burst').effect.projectiles.count=30;mv('box-leap').effect.leap.reach=200;mv('ice-slide').effect.slip.speed=300;mv('snow-throw').effect.lob.reach=200;boss('frozen-lunch').vents.count=4"),true);assert.deepEqual(json('checked.data.gallery'),json('work.gallery'));
for(const bad of ["mv('snow-bounce').effect.bounce.walls=1.5","mv('coin-burst').effect.projectiles.gap=10","mv('kunai-slide').effect.projectiles.gap=90","mv('kunai-slide').effect.projectiles.count=30","mv('snow-throw').effect.lob.artId='move/kunai'","mv('box-leap').effect.leap.reach=NaN","mv('ice-slide').effect.slip.speed=9999","boss('frozen-lunch').vents.warning=.1","delete boss('frozen-lunch').vents","boss('snow-cone').vents={count:1}"])assert.equal(edit(bad),false,bad);
// 三種畫面大小持續運作。
for(const [w,h]of [[740,360],[1024,461],[1180,820]])for(const id of IDS){
 run(`startTrial('${id}','candy-sword');render();state.trial.entry=0;state.bossIntro=0;Object.assign(state,worldViewport(${w},${h}));state.player.damageDisabled=true;globalThis.used={};for(let i=0;i<900;i++){tick(.02);if(state.bossMoves[0])used[state.bossMoves[0].id]=1;if(i%9===0)render()}`);
 assert.equal(run('Object.keys(used).length'),2,id);assert.equal(run('state.enemies.length'),0);assert.ok(run('state.trial.fields.length')<=96);
 assert.equal(run('trialBodies().every(b=>Math.hypot(b.x-state.trial.arena.x,b.y-state.trial.arena.y)<=state.trial.arena.radius-b.r+.001)'),true);
 run('state.trial.elapsed=21.25;finishRun(true)');assert.equal(run(`loadTrialRecords()['${id}']`),21.25);
}
console.log('PASS: locked lobs; mirrored bounce path, third-wall stun, back-only weakpoint, dt independence; coin gap beside the player; second-landing mouth; vent warning, melt once, refreeze; dodge timing; roundtrip and rejection; three views');
