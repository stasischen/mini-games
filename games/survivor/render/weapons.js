// 只讀揮擊事件畫圖，碰撞與傷害在 engine/weapons.js。
function drawHammerSwing(v, progress) {
  return SurvivorArt.paint('layer/draw-hammer-swing', null, () => drawHammerSwingPlaceholder.apply(this, arguments));
}
function drawHammerSwingPlaceholder(v, progress) {
  const heavy=v.heavy || v.boosted, sword=v.weaponId==='candy-sword', width=sword?(heavy?12:7):(heavy?24:14);
  if(v.slash===false && !(state.practiceHitboxes)) return;
  ctx.save();ctx.translate(v.x,v.y);ctx.rotate(v.angle);
  const alpha=ctx.globalAlpha;
  if(v.slash===false) ctx.globalAlpha=0;
  const palette=SurvivorArtManifest.assets['layer/draw-hammer-swing'].schoolPalette;
  const schools=v.elementCharged?['thunder']:(v.colors||['water']);
  const ink=palette[schools[0]]||palette.water, color=ink.body;
  if(v.thrust) {
    // 尖細突刺光，沿出手方向伸長；不畫矩形判定區。
    const tip=v.radius*(.65+.35*progress), bladeWidth=Math.max(width*.4,v.width*.35);
    ctx.fillStyle=SurvivorMaterials.gradient(ctx,SurvivorMaterials.ink(schools[0]),tip);ctx.beginPath();ctx.moveTo(12,-bladeWidth);ctx.lineTo(tip,0);ctx.lineTo(12,bladeWidth);ctx.closePath();ctx.fill();
    ctx.lineWidth=heavy?4:2;ctx.beginPath();ctx.moveTo(18,0);ctx.lineTo(tip,0);SurvivorNeon.stroke(ctx,ink.neon);
  } else {
    const direction=v.reverse?-1:1, head=-v.arc/2+v.arc*(v.reverse?1-(.2+.8*progress):(.2+.8*progress));
    const tail=head-direction*Math.min(v.arc*(.2+.8*progress),1.8), outer=v.radius, inner=Math.max(1,outer-width);
    // 多片漸細的新月殘影，只有弧線邊緣發光，中心保持透明。
    for(let i=0;i<8;i++) {
      const a=tail+(head-tail)*i/8,b=tail+(head-tail)*(i+1)/8;
      ctx.fillStyle=SurvivorMaterials.gradient(ctx,SurvivorMaterials.ink(schools[0]),outer);ctx.globalAlpha=alpha*(i+1)/8;
      ctx.beginPath();ctx.arc(0,0,outer,a,b,direction<0);
      ctx.arc(0,0,outer-(outer-inner)*(i+1)/8,b,a,direction>0);ctx.closePath();ctx.fill();
    }
    ctx.globalAlpha=alpha*.65;ctx.lineWidth=heavy?3:1.5;
    ctx.beginPath();ctx.arc(0,0,outer,tail,head,direction<0);SurvivorNeon.stroke(ctx,ink.neon);
  }
  if(!sword && !v.thrust) {
    ctx.globalAlpha=alpha*(1-progress);ctx.lineWidth=heavy?4:2;
    ctx.beginPath();ctx.arc(0,0,v.radius*.7,-v.arc/2,v.arc/2);SurvivorNeon.stroke(ctx,ink.neon);
  }
  if(schools.length>1 || v.elementCharged) {
    ctx.globalAlpha=alpha*.8;ctx.lineWidth=2;ctx.beginPath();
    const second=palette[schools[1]]||ink;
    ctx.moveTo(v.radius*.35,-5);ctx.lineTo(v.radius*.58,4);ctx.lineTo(v.radius*.72,-5);ctx.lineTo(v.radius*.9,0);
    SurvivorNeon.stroke(ctx,second.neon);
  }
  ctx.restore();
  if(state.practiceHitboxes) {
    ctx.save();ctx.translate(v.x,v.y);ctx.rotate(v.angle);ctx.strokeStyle='#fff3a0';ctx.lineWidth=1;ctx.beginPath();
    if(v.thrust) ctx.rect(0,-v.width,v.radius,2*v.width);
    else {ctx.moveTo(0,0);ctx.arc(0,0,v.radius,-v.arc/2,v.arc/2);ctx.closePath();}
    ctx.stroke();ctx.restore();
  }
}

// 手上那支掃具只畫一次就快取；選單圖示另外在 icons.js。
const CLAY_WEAPON_IMAGES={};
function clayWeaponImage(id) {
  if(CLAY_WEAPON_IMAGES[id])return CLAY_WEAPON_IMAGES[id];
  const image=document.createElement('canvas');image.width=192;image.height=112;
  const g=image.getContext('2d'), INK=SurvivorNeon.INK;
  g.scale(2,2);g.translate(12,28);g.lineJoin='round';g.lineCap='round';
  const shape=(points,fill,line=2.4)=>{g.beginPath();points.forEach((q,i)=>i?g.lineTo(q[0],q[1]):g.moveTo(q[0],q[1]));g.closePath();if(line){g.strokeStyle=INK;g.lineWidth=line*2;g.stroke();}g.fillStyle=fill;g.fill();};
  const rod=(x1,x2,width,fill,light)=>{shape([[x1,-width/2],[x2,-width/2],[x2,width/2],[x1,width/2]],fill);g.fillStyle=light;g.fillRect(x1+1,-width/2+.6,x2-x1-2,1.4);};
  if(id==='candy-hammer') {
    // 濕拖把：木柄、鐵夾，一整把垂下來的棉線，還在滴水。
    rod(-10,33,6,'#d99a4e','#f6cf8a');shape([[31,-11],[37,-11],[37,11],[31,11]],'#3b8fd0');
    const strands=[-13,-8.5,-4,.5,5,9.5,14];
    for(const pass of [0,1])strands.forEach((y,i)=>{g.beginPath();g.moveTo(37,y*.72);g.quadraticCurveTo(48,y*1.05,56+(i%3)*3,y*1.25+(i%2?2:-2));g.lineWidth=pass?5:9;g.strokeStyle=pass?(i%2?'#fff8e4':'#dfe6e4'):INK;g.stroke();});
    g.beginPath();g.arc(66,-13,2.6,0,Math.PI*2);g.arc(69,8,2.1,0,Math.PI*2);g.strokeStyle=INK;g.lineWidth=2.4;g.stroke();g.fillStyle='#45aef0';g.fill();
  } else {
    // 竹掃把：一把細竹枝，用紅色塑膠繩綁兩圈。
    rod(-10,30,5.5,'#7fa04a','#c3d98a');for(const x of [2,16]){g.fillStyle=INK;g.fillRect(x,-2.8,1.4,5.6);}
    shape([[26,-4.5],[42,-9],[68,-13],[64,-7],[73,-5],[67,0],[74,4],[65,7],[69,13],[42,9],[26,4.5]],'#c98f3f');
    g.strokeStyle='#7a4f1c';g.lineWidth=1.3;for(const y of [-8,-4.5,-1,2.5,6,9]){g.beginPath();g.moveTo(32,y*.42);g.lineTo(65,y);g.stroke();}
    g.fillStyle='#e23a2e';g.fillRect(29,-6,3.4,12);g.fillRect(35,-7.4,3.4,14.8);
  }
  g.beginPath();g.ellipse(1,0,5.6,5.6,0,0,Math.PI*2);g.strokeStyle=INK;g.lineWidth=4.4;g.stroke();g.fillStyle='#ffd9b0';g.fill();
  CLAY_WEAPON_IMAGES[id]=image;return image;
}
function drawClayHeldWeapon(weapon) {
  const p=state.player, hop=(p.moving?Math.abs(Math.sin(p.walkPhase))*2:0)+(p.airHeight||0);
  const scale=SurvivorArtManifest.assets['character/player'].worldScale||1;
  const swing=state.vfx.slice().reverse().find(v=>v.kind==='hammer-swing' && v.weaponId===weapon.id && v.life>0);
  const charge=weapon.chargeSeconds?Math.min(1,(state.weaponAttack?.charge||0)/weapon.chargeSeconds):0;
  let angle=-1.05-charge*.65, side=p.facing||1, extension=0;
  if(swing) {
    const progress=1-swing.life/swing.maxLife;
    angle=swing.thrust?swing.angle:swing.angle-swing.arc/2+swing.arc*(swing.reverse?1-progress:progress);
    side=Math.cos(swing.angle)<0?-1:1;extension=swing.thrust?Math.sin(progress*Math.PI)*14:0;
  }
  ctx.save();ctx.imageSmoothingEnabled=true;
  ctx.translate(p.x+side*22*scale+(swing?Math.cos(swing.angle)*extension:0),p.y-23*scale-hop+(swing?Math.sin(swing.angle)*extension:0));
  ctx.scale(scale,scale);
  if(!swing)ctx.scale(side,1);
  ctx.rotate(angle);ctx.drawImage(clayWeaponImage(weapon.id),-12,-28,96,56);ctx.restore();
}

function drawHeldWeapon() {
  return SurvivorArt.paint('layer/draw-held-weapon', null, () => drawHeldWeaponPlaceholder.apply(this, arguments));
}
function drawHeldWeaponPlaceholder() {
  const weapon=activeWeapon(), a=state.weaponAttack;
  if(a) {
    ctx.save();ctx.strokeStyle=a.charge>=weapon.chargeSeconds?'#ffe28a':'#8bdcff';ctx.lineWidth=3;
    if(weapon.chargeEnabled && a.charge>0 && moveFeedback(weapon,'charge').hint) {ctx.beginPath();ctx.arc(state.player.x,state.player.y,state.player.r+9,-Math.PI/2,-Math.PI/2+Math.PI*2*a.charge/weapon.chargeSeconds);SurvivorNeon.stroke(ctx,'blue');}
    if(weapon.comboEnabled && a.number && moveFeedback(weapon,'combo').hint) {SurvivorNeon.lettering(ctx,String(a.number)+' / '+weapon.comboEvery,state.player.x,state.player.y-94-(state.player.airHeight||0),13,'#fff');}
    ctx.restore();
  }
  if(typeof drawManualAim === 'function') drawManualAim();
  if(weapon.kind!=='melee') return;
  drawClayHeldWeapon(weapon);
}
Survivor.render = Survivor.render || {};
Survivor.render.weapons = {drawHammerSwing,drawHeldWeapon};
