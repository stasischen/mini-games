if (globalThis.document?.readyState === 'loading' && !globalThis.MGI18N?.has('survivor'))
  document.write('<script src="startup.js"><\/script>');
// 十二種武器打出去的樣子。位置和半徑全部照攻擊物件，這裡只管畫。
function survivalMaterial(name){return SurvivorArtManifest.survivalMaterials[name][1];}
// 每種東西先畫在小畫布上再重複貼：平塗、粗黑邊，跟尪仔標同一套。
const SURVIVAL_STAMPS={};
const SURVIVAL_DRAW={
  // 藍白拖：從上面看，白底藍帶。丟出去會自己回來，全台灣都知道。
  return(g,ink){ink(()=>{g.moveTo(-15,-4);g.bezierCurveTo(-15,-10,-6,-8,2,-9);g.bezierCurveTo(10,-10.5,16,-7,16,0);g.bezierCurveTo(16,7,10,10.5,2,9);g.bezierCurveTo(-6,8,-15,10,-15,4);g.closePath();},'#fff8e4');
    g.strokeStyle='#c9c2ae';g.lineWidth=1;g.beginPath();for(const x of [-11,-7,-3])g.ellipse(x,0,.8,3.6,0,0,Math.PI*2);g.stroke();
    ink(()=>{g.moveTo(3,-10.5);g.quadraticCurveTo(9,-2,11.5,0);g.quadraticCurveTo(9,2,3,10.5);g.quadraticCurveTo(9.5,12,12.5,8);g.quadraticCurveTo(14.5,3,14,0);g.quadraticCurveTo(14.5,-3,12.5,-8);g.quadraticCurveTo(9.5,-12,3,-10.5);g.closePath();},'#2f7fd0',2);},
  // 枝仔冰：紅豆口味，被咬了一口。
  fan(g,ink){ink(()=>{g.moveTo(-17,-2);g.lineTo(-7,-2);g.lineTo(-7,2);g.lineTo(-17,2);g.closePath();},'#e0b06a');
    ink(()=>{g.moveTo(-8,-7);g.lineTo(9,-7);g.quadraticCurveTo(10,-3.5,13,-3.5);g.quadraticCurveTo(12.5,-.5,16,1);g.quadraticCurveTo(17,7,10,7);g.lineTo(-8,7);g.closePath();},'#d9788c');
    g.fillStyle='#8c2f3d';for(const [x,y] of [[-4,-3],[1,3],[5,-2],[9,3]]){g.beginPath();g.ellipse(x,y,1.7,1.2,.5,0,Math.PI*2);g.fill();}g.fillStyle='#ffe3e6';g.fillRect(-6,-5.4,11,1.8);},
  // 作業紙摺的紙飛機，機翼上還有紅字。
  seek(g,ink){ink(()=>{g.moveTo(17,0);g.lineTo(-13,-11);g.lineTo(-8,0);g.lineTo(-13,11);g.closePath();},'#fff8e4');
    ink(()=>{g.moveTo(17,0);g.lineTo(-11,-2.6);g.lineTo(-11,2.6);g.closePath();},'#d8d2bd',1.2);g.strokeStyle='#e23a2e';g.lineWidth=1.8;g.beginPath();g.moveTo(-7,-6);g.lineTo(-4,-4.4);g.lineTo(-1,-6.6);g.stroke();},
  // 溜溜球：轉到只剩一圈一圈。
  orbit(g,ink){ink(()=>g.arc(0,0,14,0,Math.PI*2),'#e23a2e');g.strokeStyle='#ffd23a';g.lineWidth=3;g.beginPath();g.arc(0,0,9,0,Math.PI*2);g.stroke();ink(()=>g.arc(0,0,4.5,0,Math.PI*2),'#fff8e4',1.8);
    g.strokeStyle='#ffd9d2';g.lineWidth=2.4;g.beginPath();g.arc(0,0,11.4,Math.PI*1.05,Math.PI*1.45);g.stroke();},
  // 雙色彈力球。
  bounce(g,ink){ink(()=>g.arc(0,0,14,0,Math.PI*2),'#3f9f55');g.save();g.beginPath();g.arc(0,0,13,0,Math.PI*2);g.clip();g.fillStyle='#ffd23a';g.beginPath();g.moveTo(-15,2);g.bezierCurveTo(-5,-10,4,12,15,-3);g.lineTo(15,8);g.bezierCurveTo(4,20,-5,2,-15,12);g.closePath();g.fill();g.restore();g.fillStyle='#fff';g.beginPath();g.ellipse(-5,-7,3.6,2.2,-.6,0,Math.PI*2);g.fill();},
  // 摔炮：白紙包的一小顆，尾巴扭成一撮。
  popper(g,ink){ink(()=>{g.moveTo(-4,-4);g.quadraticCurveTo(-13,2,-7,11);g.quadraticCurveTo(0,16,7,11);g.quadraticCurveTo(13,2,4,-4);g.lineTo(8,-14);g.lineTo(1.5,-10);g.lineTo(-3,-15);g.lineTo(-7,-11);g.closePath();},'#fff8e4');g.strokeStyle='#e23a2e';g.lineWidth=2.6;g.beginPath();g.moveTo(-5,-3.4);g.lineTo(5,-3.4);g.stroke();g.fillStyle='#e23a2e';g.beginPath();g.arc(0,5,3.4,0,Math.PI*2);g.fill();},
  // 墊板：摩擦完頭髮，邊上的頭髮絲全部站起來。
  pad(g,ink){g.strokeStyle='#221a24';g.lineWidth=1.8;g.beginPath();for(let i=0;i<7;i++){g.moveTo(-10+i*3.4,-9);g.quadraticCurveTo(-11+i*3.4,-13,-13+i*4.4,-16);}g.stroke();ink(()=>{g.moveTo(-13,-9);g.lineTo(13,-9);g.lineTo(13,10);g.lineTo(-13,10);g.closePath();},'#5cc26a');g.strokeStyle='#d8f5c8';g.lineWidth=1.2;g.beginPath();for(let i=1;i<5;i++){g.moveTo(-13+i*5.2,-8);g.lineTo(-13+i*5.2,9);}g.moveTo(-12,-2.6);g.lineTo(12,-2.6);g.moveTo(-12,3.8);g.lineTo(12,3.8);g.stroke();}
};
function survivalStamp(kind){
  if(Object.prototype.hasOwnProperty.call(SURVIVAL_STAMPS,kind))return SURVIVAL_STAMPS[kind];
  const c=document.createElement('canvas');c.width=c.height=132;const g=c.getContext('2d');if(!g){SURVIVAL_STAMPS[kind]=null;return null;}
  g.scale(3,3);g.translate(22,22);g.lineJoin='round';g.lineCap='round';
  const ink=(path,fill,line=2.4)=>{g.beginPath();path();g.strokeStyle='#221a24';g.lineWidth=line*2;g.stroke();g.fillStyle=fill;g.fill();};
  SURVIVAL_DRAW[kind](g,ink);SURVIVAL_STAMPS[kind]=c;return c;
}
function drawSurvivalBody(kind,x,y,r,angle=0) {
  ctx.save();ctx.translate(x,y);ctx.fillStyle=SurvivorArtManifest.survivalMaterials.shadow;ctx.beginPath();ctx.ellipse(1,r*.85,r,r*.36,0,0,Math.PI*2);ctx.fill();ctx.rotate(angle);
  const image=survivalStamp(SURVIVAL_DRAW[kind]?kind:'bounce'),size=r*(kind==='fan'||kind==='seek'?3.4:3);
  if(image)ctx.drawImage(image,-size/2,-size/2,size,size);else{ctx.fillStyle='#fff8e4';ctx.fillRect(-r,-r,r*2,r*2);}
  ctx.restore();
}
function drawSurvivalWeapons() {
  if(!state.loadout)return;
  for(const g of state.weaponEffects||[]){
    ctx.save();ctx.globalAlpha=Math.min(1,g.life*5);
    if(g.kind==='beam'){
      ctx.globalAlpha*=SurvivorArtManifest.survivalMaterials.beamAlpha;
      for(const q of g.parts)SurvivorMaterials.beam(g.x,g.y,q.x,q.y,g.beamWidth,g.age);
    }else if(g.kind==='zap'){
      for(const q of g.parts){SurvivorMaterials.bolt(q.x,q.y-40,q.x,q.y,10);drawSurvivalBody('pad',q.x,q.y-54,13,Math.sin(g.age*40)*.16);}
    }else if(g.kind==='field'||g.kind==='bomb'){
      for(const q of g.parts){
        const waiting=g.age<g.delay;
        ctx.save();ctx.globalAlpha*=waiting?.22:.3;ctx.fillStyle=SurvivorMaterials.ink(g.kind==='bomb'?'thunder':'water').body;ctx.beginPath();ctx.arc(q.x,q.y,g.radius,0,Math.PI*2);ctx.fill();ctx.restore();
        if(waiting){
          ctx.lineWidth=2;ctx.beginPath();ctx.arc(q.x,q.y,Math.max(1,g.radius*g.age/g.delay),0,Math.PI*2);SurvivorNeon.stroke(ctx,g.kind==='bomb'?'thunder':'blue');
          if(g.kind==='bomb')drawSurvivalBody('popper',q.x,q.y-Math.abs(Math.cos(g.age/g.delay*Math.PI/2))*46,11,g.age*9);
        }
        else if(g.kind==='field'){drawWaterLobe(q.x,q.y,g.radius);for(let i=-1;i<=1;i++)drawWaterDrop(q.x+i*g.radius*.45,q.y-18-Math.sin(g.age*9+i)*10,6,0);}
        else {const p=Math.min(.9,Math.max(0,g.age-g.delay)/(g.seconds||1));SurvivorMaterials.burst(q.x,q.y,g.radius,'thunder',p);if(p<.6&&SurvivorNeon.lettering)SurvivorNeon.lettering(ctx,MGI18N.t('weapons-survival.drawSurvivalWeapons'),q.x,q.y+7,Math.min(26,g.radius*.5),'#e23a2e');}
      }
    }else for(const q of g.parts)if(q.alive!==false)drawSurvivalBody(g.kind,q.x,q.y,g.radius,q.angle||0);
    ctx.restore();
  }
  const bees=SurvivorLoadout.owned('honey-bees');
  if(bees){const count=SurvivorWeaponCatalog.level('honey-bees',bees.level).count,active=(state.weaponEffects||[]).filter(g=>g.kind==='seek').reduce((n,g)=>n+g.parts.filter(p=>p.alive).length,0);for(let i=active;i<count;i++){const a=state.elapsed*1.4+i*2.4;drawSurvivalBody('seek',state.player.x+Math.cos(a)*38,state.player.y-18+Math.sin(a)*18,8,a+.5);}}
}

Survivor.render['weapons-survival']={drawSurvivalWeapons,drawSurvivalBody,survivalMaterial};
