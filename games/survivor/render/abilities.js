if (globalThis.document?.readyState === 'loading' && !globalThis.MGI18N?.has('survivor'))
  document.write('<script src="startup.js"><\/script>');
// 秘技和大招。位置與半徑都讀正在生效的物件；敵人的預警另外用紅色畫。
function drawSurvivalAbilities(){
  if(!state.abilities||!state.loadout)return;
  const palette=SurvivorArtManifest.elements,INK=SurvivorNeon.INK;
  // 只塗一層淡色，再用黑邊加色邊標出範圍，怪物站在上面還看得清楚。
  const disc=(x,y,r,ink,alpha=.3)=>{ctx.save();ctx.translate(x,y);ctx.beginPath();ctx.ellipse(0,0,r,r*.8,0,0,Math.PI*2);ctx.save();ctx.globalAlpha*=alpha;ctx.fillStyle=ink.body;ctx.fill();ctx.restore();ctx.strokeStyle=INK;ctx.lineWidth=4.4;ctx.stroke();ctx.strokeStyle=ink.body;ctx.lineWidth=2.2;ctx.stroke();ctx.restore();};
  const solid=(path,fill,line=2.2)=>{ctx.beginPath();path();ctx.strokeStyle=INK;ctx.lineWidth=line*2;ctx.stroke();ctx.fillStyle=fill;ctx.fill();};
  const at=(x,y,turn,draw)=>{ctx.save();ctx.translate(x,y);ctx.rotate(turn);draw();ctx.restore();};
  const chalk=(x,y,turn,color,k=1)=>at(x,y,turn,()=>solid(()=>ctx.rect(-10*k,-4*k,20*k,8*k),color));
  const flake=(x,y,r,turn)=>at(x,y,turn,()=>{ctx.beginPath();for(let i=0;i<3;i++){const a=i*Math.PI/3;ctx.moveTo(Math.cos(a)*r,Math.sin(a)*r);ctx.lineTo(-Math.cos(a)*r,-Math.sin(a)*r);}ctx.strokeStyle=INK;ctx.lineWidth=5.4;ctx.stroke();ctx.strokeStyle='#ffffff';ctx.lineWidth=2.6;ctx.stroke();});
  for(const e of state.abilities.effects){
    const ink=palette[e.school==='water'?'blue':e.school==='wind'?'green':'thunder'];ctx.save();ctx.globalAlpha=Math.min(1,e.age/.12,Math.max(0,(e.duration-e.age)/.3));ctx.lineCap='round';ctx.lineJoin='round';ctx.strokeStyle=ink.body;ctx.fillStyle=ink.body;ctx.lineWidth=4;
    if(e.kind==='wave'){
      // The wave hits a circle of radius .55, not the old full-height line.
      const r=e.radius*.55;
      ctx.translate(e.drawX??e.x,e.drawY??e.y);ctx.rotate(e.angle);
      disc(0,0,r,ink,.18);
      ctx.strokeStyle=INK;ctx.lineWidth=5;ctx.beginPath();
      ctx.moveTo(0,-r*.95);
      ctx.bezierCurveTo(r*.9,-r*.65,r*.9,r*.65,0,r*.95);
      ctx.bezierCurveTo(-r*.75,r*.7,-r*.8,-r*.3,-r*.25,-r*.5);
      ctx.bezierCurveTo(r*.1,-r*.7,r*.55,-r*.25,r*.22,0);
      ctx.bezierCurveTo(r*.25,-r*.3,-r*.2,-r*.4,-r*.25,-r*.12);
      ctx.bezierCurveTo(-r*.35,r*.3,r*.25,r*.55,r*.4,r*.12);
      ctx.bezierCurveTo(r*.55,-r*.35,r*.2,-r*.65,0,-r*.95);
      ctx.closePath();ctx.stroke();ctx.fill();
      ctx.strokeStyle=ink.light;ctx.lineWidth=3;ctx.beginPath();
      ctx.moveTo(r*.12,-r*.7);ctx.bezierCurveTo(r*.65,-r*.3,r*.65,r*.4,r*.05,r*.7);ctx.stroke();
    }else if(e.kind==='orbit'){
      // 三片扇葉的教室吊扇，開到最強。
      for(const p of e.points||[]){disc(p.x,p.y,e.radius,ink,.22);at(p.x,p.y,e.age*9,()=>{for(let i=0;i<3;i++){ctx.rotate(Math.PI*2/3);solid(()=>{ctx.moveTo(5,-3);ctx.lineTo(e.radius*.9,-e.radius*.2);ctx.lineTo(e.radius*.9,e.radius*.14);ctx.lineTo(5,3);ctx.closePath();},i?'#dff3dc':'#8fd39a');}solid(()=>ctx.arc(0,0,Math.max(5,e.radius*.2),0,Math.PI*2),'#fff8e4');});}
    }else if(e.kind==='strike'){
      SurvivorMaterials.cloud(e.x,e.y-55,22);if(e.fired){SurvivorMaterials.bolt(e.x,e.y-45,e.x,e.y,12);SurvivorMaterials.burst(e.x,e.y,28,'thunder',Math.min(.9,e.age/e.duration));}
    }else if(e.kind==='meteor'){
      // 整盒粉筆從天花板倒下來。
      const tones=['#fff8e4','#ffb3c7','#ffe066','#9fd6f5'];disc(e.x,e.y,e.radius,ink,.18);
      if(!e.fired){const h=Math.max(0,(e.delay-e.age)*120);for(let i=0;i<4;i++)chalk(e.x-18+i*12,e.y-h-(i%2)*16,e.age*8+i,tones[i],1.1);}
      else for(let i=0;i<6;i++){const q=i*Math.PI/3+.4;chalk(e.x+Math.cos(q)*e.radius*.55,e.y+Math.sin(q)*e.radius*.44,q*2,tones[i%4],.8);}
    }else if(e.kind==='ice'){
      // 冷氣 16 度：遙控器上的數字就是範圍中心。
      disc(e.x,e.y,e.radius,ink,.2);for(let i=0;i<5;i++){const q=i*Math.PI*2/5+e.age*.3;flake(e.x+Math.cos(q)*e.radius*.66,e.y+Math.sin(q)*e.radius*.53,Math.min(11,e.radius*.16),q);}
      SurvivorNeon.lettering(ctx,'16°C',e.x,e.y+7,Math.min(24,e.radius*.4),'#eaf8ff');
    }else if(e.kind==='garden'){
      // 午休趴一下：一顆午睡枕，旁邊的呼聲比誰都大。
      disc(e.x,e.y,e.radius,ink,.2);at(e.x,e.y+4,-.08,()=>{solid(()=>{ctx.moveTo(-22,-11);ctx.quadraticCurveTo(0,-16,22,-11);ctx.quadraticCurveTo(26,0,22,12);ctx.quadraticCurveTo(0,16,-22,12);ctx.quadraticCurveTo(-26,0,-22,-11);ctx.closePath();},'#fff8e4');ctx.fillStyle='#5cc26a';ctx.fillRect(-19,-2,38,5);});
      for(let i=0;i<3;i++){const q=(e.age*.7+i/3)%1;ctx.save();ctx.globalAlpha*=1-q*.8;SurvivorNeon.lettering(ctx,'Z',e.x+16+i*7+q*10,e.y-12-q*26,12+i*4,'#ffffff');ctx.restore();}
    }else if(e.kind==='clone'){
      // 被你拜託幫忙喊「有」的同學。
      const active=e.level<5||Math.floor(e.age)%2===e.phase;ctx.globalAlpha*=active?1:.5;disc(e.x,e.y+16,22,ink,.25);
      solid(()=>{ctx.moveTo(-13+e.x,e.y+18);ctx.lineTo(e.x-9,e.y+4);ctx.lineTo(e.x+9,e.y+4);ctx.lineTo(e.x+13,e.y+18);ctx.closePath();},'#fff8e4');solid(()=>ctx.arc(e.x,e.y-5,12,0,Math.PI*2),'#ffd9b0');
      solid(()=>{ctx.arc(e.x,e.y-8,12.5,Math.PI,0);ctx.closePath();},'#ffcf33');ctx.fillStyle=INK;for(const x of [-4.5,4.5]){ctx.beginPath();ctx.arc(e.x+x,e.y-2,1.9,0,Math.PI*2);ctx.fill();}
      if(active)SurvivorNeon.lettering(ctx,MGI18N.t('abilities.drawSurvivalAbilities2'),e.x+20,e.y-22,16,'#ffd23a');
    }else if(e.kind==='magnet'){
      SurvivorMaterials.vortex(e.x,e.y,e.radius,e.age*2,'wind');
      at(e.x,e.y,Math.sin(e.age*5)*.25,()=>{const u=()=>{ctx.beginPath();ctx.moveTo(-13,14);ctx.lineTo(-13,-2);ctx.arc(0,-2,13,Math.PI,0);ctx.lineTo(13,14);};ctx.lineCap='butt';u();ctx.strokeStyle=INK;ctx.lineWidth=14;ctx.stroke();u();ctx.strokeStyle='#e23a2e';ctx.lineWidth=9.6;ctx.stroke();ctx.fillStyle='#fff8e4';ctx.fillRect(-17.8,7,9.6,6);ctx.fillRect(8.2,7,9.6,6);});
    }else if(e.kind==='shield'||e.kind==='fortress'){
      if(state.abilities.shield===e){disc(state.player.x,state.player.y,35,ink,.25);ctx.lineWidth=4;ctx.beginPath();ctx.arc(state.player.x,state.player.y,35,-Math.PI/2,-Math.PI/2+Math.PI*2*Math.max(0,e.remaining/e.shield));SurvivorNeon.stroke(ctx,e.school==='water'?'blue':e.school==='wind'?'green':'thunder');}
    }else if(e.kind==='corridor'){
      ctx.translate(e.x,e.y);ctx.rotate(e.angle);
      const r=e.radius;
      // Segment-distance collision is a capsule, including both round ends.
      ctx.globalAlpha=.24;ctx.beginPath();ctx.moveTo(0,-r);ctx.lineTo(e.range,-r);
      ctx.arc(e.range,0,r,-Math.PI/2,Math.PI/2);ctx.lineTo(0,r);ctx.arc(0,0,r,Math.PI/2,Math.PI*1.5);ctx.closePath();ctx.fill();
      ctx.globalAlpha=.9;ctx.strokeStyle=INK;ctx.lineWidth=5;ctx.stroke();ctx.strokeStyle=ink.body;ctx.lineWidth=2.6;ctx.stroke();
      // 走廊上的風：一排往前跑的箭頭。
      for(let i=0;i<4;i++){const x=((i/4+e.age*.9)%1)*e.range;ctx.beginPath();ctx.moveTo(x-r*.25,-r*.45);ctx.lineTo(x+r*.25,0);ctx.lineTo(x-r*.25,r*.45);ctx.strokeStyle=INK;ctx.lineWidth=8;ctx.stroke();ctx.strokeStyle=ink.light;ctx.lineWidth=4;ctx.stroke();}
      if(e.level>=5)for(const y of [-r*.8,r*.8])for(let i=1;i<4;i++){
        const x=i*e.range/4;SurvivorMaterials.vortex(x,y,Math.min(24,r*.3),e.age*2,'wind');
      }
    }else if(e.kind==='frenzy'){
      // 下課鐘在身邊狂響。
      for(let i=0;i<3;i++){const a=e.age*3+i*Math.PI*2/3;SurvivorMaterials.ribbon(state.player.x,state.player.y,35,'thunder',a);}
      for(let i=0;i<3;i++){const a=e.age*3+i*Math.PI*2/3;at(state.player.x+Math.cos(a)*37,state.player.y+Math.sin(a)*37,Math.sin(e.age*30+i)*.35,()=>{solid(()=>ctx.arc(0,9,3,0,Math.PI*2),'#a8660a',1.8);solid(()=>{ctx.moveTo(-10,8);ctx.quadraticCurveTo(-7,4,-7,-2);ctx.quadraticCurveTo(-6,-10,0,-10);ctx.quadraticCurveTo(6,-10,7,-2);ctx.quadraticCurveTo(7,4,10,8);ctx.closePath();},'#ffcf33');});}
    }else if(e.kind==='freeze'||e.kind==='slow'){
      // 一二三木頭人：範圍裡誰都不准動。
      SurvivorMaterials.volume(e.x,e.y,e.radius,'water',.16);
      for(let i=0;i<8;i++){const a=i*Math.PI/4,r=e.radius*.74;flake(e.x+Math.cos(a)*r,e.y+Math.sin(a)*r,Math.min(13,e.radius*.12),a);}
      if(e.kind==='freeze')SurvivorNeon.lettering(ctx,MGI18N.t('abilities.drawSurvivalAbilities'),e.x,e.y-e.radius*.38,Math.min(26,e.radius*.22),'#ffffff');
    }else {const r=e.kind==='ring'?e.radius*(.55+.45*e.age/e.duration):e.radius;SurvivorMaterials.burst(e.x,e.y,r,e.school,Math.min(.9,e.age/e.duration));}
    ctx.restore();
  }
}
Survivor.render=Survivor.render||{};Survivor.render.abilities={drawSurvivalAbilities};
