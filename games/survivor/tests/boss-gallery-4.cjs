// 石膏像、老電視、吉祥物：固定資料、操作、dt -> 可重複的結果。瀏覽器試玩另做。
const assert=require('node:assert/strict'),createRun=require('./maker-support.cjs');
const run=createRun(),json=code=>JSON.parse(run('JSON.stringify('+code+')'));
const close=(a,b,e=1e-6)=>assert.ok(Math.abs(a-b)<e,`${a} != ${b}`);
const IDS=['stone-hands','eye-cube','mask-statue'];
run('globalThis.blocks=SurvivorTrialBlocks;globalThis.arena={x:0,y:0,radius:200}');
assert.equal(run('SurvivorData.validate(SurvivorData.defaults()).valid'),true);
assert.equal(run('SurvivorArt.validate(SurvivorArtManifest)'),true);
for(const id of IDS)assert.equal(run(`!!SurvivorArtManifest.assets['character/${id}']&&GAME_DATA.gallery.bosses.find(b=>b.id==='${id}').moves.every(m=>SurvivorArtManifest.assets['move/'+m.id])`),true);
// 純函式：落點不超出手臂與場地；翻滾只走一格、選最近、不撞牆、不改輸入。
assert.deepEqual(json('blocks.slam({x:0,y:0},{x:60,y:0},100,arena)'),{x:60,y:0});
assert.deepEqual(json('blocks.slam({x:0,y:0},{x:160,y:0},100,arena)'),{x:100,y:0});
close(run('Math.hypot(...Object.values(blocks.slam({x:190,y:0},{x:400,y:0},300,arena)))'),200);
for(const [x,y,want]of [[150,10,[64,0]],[-150,10,[-64,0]],[10,150,[0,64]],[10,-150,[0,-64]]]){const s=json(`blocks.rollStep({x:0,y:0,r:28},{x:${x},y:${y}},64,arena)`);assert.deepEqual([s.x+0,s.y+0],want);}
const wall=json('blocks.rollStep({x:150,y:0,r:28},{x:190,y:0},64,arena)');assert.ok(Math.hypot(wall.x,wall.y)<=172);assert.notEqual(wall.x,214);
assert.deepEqual(json('blocks.rollStep({x:0,y:0,r:28},{x:50,y:0},64,{x:0,y:0,radius:40})'),{x:0,y:0,angle:0});
close(run("blocks.region({laser:{preview:2}},{type:'line',radius:14},{angle:0},{x:-100,y:0,r:28},arena).shape.length"),300);
function fresh(boss,id,phase=1,px=90,py=0){
 run(`startTrial('${boss}','candy-sword');state.trial.entry=0;state.bossIntro=0;state.player.damageDisabled=false;state.player.invincible=0;
  globalThis.b=state.boss;b.x=state.trial.arena.x-60;b.y=state.trial.arena.y;state.player.x=b.x+${px};state.player.y=b.y+${py};
  state.bossPhase=${phase};b.phase=${phase};b.hp=b.maxHp*${phase===2?.49:1};b.rest=999;state.bossRest=999;
  globalThis.s=state.trial.definition.moves.find(m=>m.id==='${id}').blocks.moves[0];
  globalThis.m={id:'${id}',kind:'${id}',owner:b.actorId,ai:blocks.start(s.timing,s.effect,${phase}),angle:0,dodged:false};
  b.moves=[m];state.bossMoves=b.moves;aimTrialBlock(b,m,s.effect,state.trial.arena);updateCamera();globalThis.hp=state.player.health;`);
}
// 左右手輪流；落點在預警開始時鎖定，走開就不會中，留在原地才會。
fresh('stone-hands','hand-slam');const first=json('m.target');assert.equal(run('m.hand'),-1);
run('state.player.x+=130;updateTrial(s.timing.windup-.01)');assert.deepEqual(json('m.target'),first);assert.equal(run('state.player.health===hp'),true);
run('updateTrial(.02)');assert.equal(run('m.ai.phase'),'active');assert.equal(run('state.player.health===hp'),true);
run('updateTrial(s.timing.active)');assert.equal(run('m.hand'),1);assert.notDeepEqual(json('m.target'),first);
run('updateTrial(s.timing.windup)');assert.equal(run('state.player.health<hp'),true);
for(const [phase,count]of [[1,4],[2,6]]){fresh('stone-hands','hand-slam',phase);run("state.player.damageDisabled=true;globalThis.hands=[];for(let i=0;i<1200&&b.moves.length;i++){updateTrial(.01);if(state.trial.events.some(e=>e.type==='strike'))hands.push(m.hand)}");assert.deepEqual(json('hands'),Array.from({length:count},(_,i)=>i%2?1:-1));}
// 胸口平常被護住，舉手才開；每次舉手都會重新亮，護甲與弱點傷害不同。
fresh('stone-hands','hand-slam');run('globalThis.before=b.hp;b.weakpointSignals={};updateBossWeakpoints(.01);hitBuildTarget(b,100)');close(run('before-b.hp'),15);
fresh('stone-hands','hand-slam');run('state.player.damageDisabled=true;globalThis.opened=0;for(let i=0;i<460;i++){updateTrial(.01);updateBossWeakpoints(.01);if(b.weakpoints.core.phase==="warning"&&b.weakpoints.core.left>.139)opened++}');assert.equal(run('opened')>=4,true);
fresh('stone-hands','hand-slam');run('updateBossWeakpoints(.01);updateBossWeakpoints(.2);globalThis.before=b.hp;hitBuildTarget(b,100)');assert.equal(run('b.weakpoints.core.phase'),'open');close(run('before-b.hp'),200);
// 翻滾：每次亮一格、移動剛好一格、永遠在場內；碰到才受傷；大小 dt 終點一致。
fresh('eye-cube','cube-roll',1,140);run('globalThis.x0=b.x;updateTrial(s.timing.windup)');assert.equal(run('b.x'),run('x0'));assert.equal(run('m.to.x-x0'),64);
run('updateTrial(s.timing.active/2)');close(run('b.x-x0'),32);run('updateTrial(s.timing.active/2)');close(run('b.x-x0'),64);
fresh('eye-cube','cube-roll',2,140,120);run('state.player.damageDisabled=true;globalThis.inside=true;for(let i=0;i<700;i++){updateTrial(.01);if(SurvivorTrialRules.boundary(b,state.trial.arena).hit&&Math.hypot(b.x-state.trial.arena.x,b.y-state.trial.arena.y)>172.01)inside=false}');assert.equal(run('inside'),true);
fresh('eye-cube','cube-roll',1,64);run('updateTrial(s.timing.windup-.01)');assert.equal(run('state.player.health===hp'),true);run('updateTrial(.1);updateTrial(.1);updateTrial(.1)');assert.equal(run('state.player.health<hp'),true);
fresh('eye-cube','cube-roll',1,140);run('updateTrial(.84)');const big=json('[b.x,b.y]');fresh('eye-cube','cube-roll',1,140);run('for(let i=0;i<84;i++)updateTrial(.01)');const small=json('[b.x,b.y]');close(big[0],small[0]);close(big[1],small[1]);
// 雷射：預告時不受傷，方向先鎖定；線外安全，線上受傷；眼睛只在瞄準時露出。
for(const [move,hit]of [[0,true],[60,false]]){fresh('eye-cube','eye-laser');run(`globalThis.a0=m.angle;updateBossWeakpoints(.01);updateBossWeakpoints(.2);globalThis.eye=b.weakpoints.core.phase;state.player.y+=${move};updateTrial(s.timing.windup-.01);globalThis.safe=state.player.health===hp;updateTrial(.02);updateTrial(.05)`);assert.equal(run('eye'),'open');assert.equal(run('safe'),true);assert.equal(run('m.angle===a0'),true);assert.equal(run('state.player.health<hp'),hit);}
// 出手中才走進光束也會受傷。
fresh('eye-cube','eye-laser');run('state.player.y+=60;updateTrial(s.timing.windup+.02);globalThis.safe=state.player.health===hp;state.player.y-=60;updateTrial(.05)');assert.equal(run('safe&&state.player.health<hp'),true);
// 衝撞：背對牆才引得到，撞牆暈眩，弱點只有從背後打得到；沒撞牆就正常收招。
run('globalThis.def=null');fresh('mask-statue','mask-rush',1,100);
run('state.player.y+=90;updateTrial(s.timing.windup);globalThis.moved=0;b.x=state.trial.arena.x+60;for(let i=0;i<60&&b.moves.length;i++)updateTrial(.01)');
assert.equal(run('b.moves.length'),0);close(run('b.posture.stun'),run('state.trial.config.wallStun'),.4);assert.ok(run('b.x-state.trial.arena.x')>150);
run('updateBossWeakpoints(.01);updateBossWeakpoints(.2)');assert.equal(run('b.weakpoints.core.phase'),'open');
const dealt=dx=>{run(`state.player.x=b.x+${dx};state.player.y=b.y;globalThis.before=b.hp;hitBuildTarget(b,20)`);return run('before-b.hp');};
const back=dealt(-60),front=dealt(60);assert.ok(back>=front*19,`back ${back} front ${front}`);
fresh('mask-statue','mask-rush',1,60);run('b.x=state.trial.arena.x-150;state.player.y+=100;updateTrial(s.timing.windup);for(let i=0;i<30;i++)updateTrial(.01)');assert.equal(run('b.posture.stun'),0);
run('for(let i=0;i<40;i++)updateTrial(.01)');assert.equal(run('b.posture.stun'),0);assert.equal(run('m.ai.phase'),'recovery');
// 慢幀一步跨過主角也算撞到。
fresh('mask-statue','mask-rush',1,100);run('updateTrial(s.timing.windup);updateTrial(.5)');assert.equal(run('state.player.health<hp'),true);
// 完美閃避：每招在接觸前都抓得到威脅，太早不算。
for(const [boss,id,px]of [['stone-hands','hand-slam',90],['stone-hands','hand-clap',90],['eye-cube','cube-roll',64],['eye-cube','eye-laser',90],['mask-statue','mask-hug',90]]){
 fresh(boss,id,1,px);assert.equal(run('teacherDodgeThreat()'),null,id);run('m.ai.left=.08');assert.equal(run('teacherDodgeThreat()===m'),true,id);
}
fresh('mask-statue','mask-rush',1,150);run('m.ai.phase="windup";m.ai.left=.05');assert.equal(run('teacherDodgeThreat()'),null);run('m.ai.phase="active";m.ai.left=.5;b.x=state.player.x-75');assert.equal(run('teacherDodgeThreat()===m'),true);
// 警示、碰撞、完美閃避是同一塊掃過的範圍：起點、途中、終點和改過的半徑都要一致。
const swept=(boss,id,radius)=>{
 fresh(boss,id);const original=run('s.shape.radius');
 // 用一格一格的站位逐點比對：預警有蓋到 <=> 站著不動真的受傷 <=> 出手前一刻算完美閃避的威脅。
 for(let px=-240;px<=300;px+=36)for(let py=-150;py<=150;py+=37){
  fresh(boss,id,1,120);run(`s.shape.radius=${radius};state.player.x=b.x+${px};state.player.y=b.y+${py};globalThis.area=trialBlockRegion(b,m,s);globalThis.warned=SurvivorTrialRules.contains(area.shape,area.origin,area.angle,state.player);globalThis.contact=trialBlockContact(b,m,s)`);
  const warned=run('warned');assert.equal(run('Number.isFinite(contact)'),warned,`${id} r${radius} 閃避 ${px},${py}`);
  // 走到接觸前一刻，威脅一定抓得到；受傷也一定發生在預估的那一刻附近。
  run('globalThis.hurtAt=null;globalThis.seen=false;globalThis.clock=0;for(let i=0;i<400&&b.moves.length&&["windup","active"].includes(m.ai.phase)&&m.ai.index===0;i++){if(teacherDodgeThreat()===m)seen=true;updateTrial(.01);clock+=.01;if(hurtAt===null&&state.player.health<hp)hurtAt=clock}');
  assert.equal(run('hurtAt!==null'),warned,`${id} r${radius} 碰撞 ${px},${py}`);assert.equal(run('seen'),warned,`${id} r${radius} 威脅 ${px},${py}`);
  if(warned)assert.ok(Math.abs(run('hurtAt-contact'))<=.021,`${id} ${px},${py}: ${run('hurtAt')} ${run('contact')}`);
 }
 run(`s.shape.radius=${original}`);
};
for(const r of [30,34,60])swept('eye-cube','cube-roll',r);
for(const r of [30,100])swept('mask-statue','mask-rush',r);
swept('eye-cube','eye-laser',14);
// Dot 的兩個反例。
assert.equal(run(`(()=>{const mv={from:{x:0,y:0},to:{x:64,y:0},angle:0},a=blocks.region({roll:{cell:64}},{type:'circle',radius:34},mv,{x:0,y:0,r:28},arena,.24,.24);return SurvivorTrialRules.contains(a.shape,a.origin,a.angle,{x:10,y:0,r:12})&&blocks.reach(blocks.motion({roll:{cell:64}},mv,{},arena,.24,.24),34,{x:10,y:0,r:12})===0})()`),true);
fresh('mask-statue','mask-rush',1,100);run('globalThis.kept=s.shape.radius;s.shape.radius=100;m.angle=0;state.player.r=12;state.player.x=b.x+90;state.player.y=b.y+80;updateTrial(s.timing.windup);updateTrial(.3);s.shape.radius=kept;state.player.r=18');assert.equal(run('state.player.health<hp'),true);
// 滾到一半：走過的地方不再是威脅，前面還是；大小 dt 掃過的範圍一樣。
fresh('eye-cube','cube-roll',1,140);run('updateTrial(s.timing.windup+s.timing.active*.75);state.player.invincible=0;state.player.x=b.x-70;state.player.y=b.y');assert.equal(run('m.ai.phase'),'active');assert.equal(run('teacherDodgeThreat()'),null);run('state.player.x=b.x+56');assert.equal(run('teacherDodgeThreat()===m'),true);
fresh('eye-cube','cube-roll',1,140);run('state.player.x=b.x+5;state.player.y=b.y+44;updateTrial(s.timing.windup+s.timing.active)');assert.equal(run('state.player.health<hp'),true,'一大步也要算到途中');
// 雷射出手中站進光束仍是威脅；砸地只在落下那一刻，之後不算。
fresh('eye-cube','eye-laser');run('state.player.y+=60;updateTrial(s.timing.windup+.02)');assert.equal(run('teacherDodgeThreat()'),null);run('state.player.y-=60');assert.equal(run('teacherDodgeThreat()===m'),true);run('m.dodged=true');assert.equal(run('teacherDodgeThreat()'),null);
fresh('stone-hands','hand-slam');run('state.player.damageDisabled=true;updateTrial(s.timing.windup+.02);state.player.damageDisabled=false');assert.equal(run('m.ai.phase'),'active');assert.equal(run('teacherDodgeThreat()'),null);
// 舊作品只有一、三、四隻魔王時補上新的，自訂值保留；數量不對仍拒絕。
for(const n of [1,3,4,7]){run(`globalThis.work=SurvivorData.defaults();work.gallery.bosses=work.gallery.bosses.slice(0,${n});work.gallery.bosses[0].hp=1900;globalThis.checked=SurvivorData.validate(work)`);assert.equal(run('checked.valid'),true);assert.equal(run('checked.data.gallery.bosses.length'),10);assert.equal(run('checked.data.gallery.bosses[0].hp'),1900);}
run('work=SurvivorData.defaults();work.gallery.bosses.pop()');assert.equal(run('SurvivorData.validate(work).valid'),false);
const edit=(code)=>{run(`work=SurvivorData.defaults();globalThis.mv=id=>work.gallery.bosses.flatMap(b=>b.moves).find(m=>m.id===id).blocks.moves[0];${code};checked=SurvivorData.validate(work)`);return run('checked.valid');};
assert.equal(edit("mv('hand-slam').effect.slam.reach=200;mv('hand-slam').effect.expose.seconds=.5;mv('cube-roll').effect.roll.cell=50;mv('eye-laser').effect.laser.preview=4;mv('eye-laser').shape.radius=10;mv('mask-rush').effect.rush.speed=500"),true);assert.deepEqual(json('checked.data.gallery'),json('work.gallery'));
for(const bad of ["mv('hand-slam').effect.slam.hands=3","mv('hand-slam').effect.expose.seconds=1.3","mv('cube-roll').effect.roll.cell=10","mv('eye-laser').effect.laser.preview=0","mv('mask-rush').effect.rush.speed=NaN","delete mv('mask-rush').effect.rush","mv('mask-hug').effect.rush={speed:300}","mv('eye-laser').shape.radius=3"])assert.equal(edit(bad),false,bad);
// 三種畫面大小持續運作：不出界、沒有一般小怪、每一招都畫得出來。
for(const [w,h]of [[740,360],[1024,461],[1180,820]])for(const id of IDS){
 run(`startTrial('${id}','candy-sword');state.trial.entry=0;state.bossIntro=0;Object.assign(state,worldViewport(${w},${h}));state.player.damageDisabled=true;globalThis.used={};for(let i=0;i<900;i++){tick(.02);if(state.bossMoves[0])used[state.bossMoves[0].id]=1;if(i%9===0)render()}`);
 assert.equal(run('Object.keys(used).length'),2,id);assert.equal(run('state.enemies.length'),0);
 assert.equal(run('trialBodies().every(b=>Math.hypot(b.x-state.trial.arena.x,b.y-state.trial.arena.y)<=state.trial.arena.radius-b.r+.001)'),true);
 run('state.trial.elapsed=21.25;finishRun(true)');assert.equal(run(`loadTrialRecords()['${id}']`),21.25);
}
console.log('PASS: alternating locked slams / core only while a hand is raised; one-cell rolls inside arena; laser preview, lock and beam; rush wall stun with back-only weakpoint; dodge timing; migration 1/3/4/7 to 10, roundtrip, rejection; three views');
