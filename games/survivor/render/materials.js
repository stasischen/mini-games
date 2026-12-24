// 我方特效的共用畫法：平塗色塊加粗黑邊，跟尪仔標同一種印刷感。
globalThis.SurvivorMaterials=(()=>{
  const ink=school=>SurvivorArtManifest.elements[school==='water'?'blue':school==='wind'?'green':school]||SurvivorArtManifest.elements.blue;
  const INK='#221a24';
  // 平塗：顏色本身就是材質，不再做漸層。簽名留著給其他繪圖檔共用。
  function gradient(g,c){return c.body;}
  function volume(x,y,r,school,alpha=.55,squash=1){
    const c=ink(school);ctx.save();ctx.translate(x,y);
    ctx.save();ctx.globalAlpha*=alpha;ctx.fillStyle=c.body;ctx.beginPath();ctx.ellipse(0,0,r,r*squash,0,0,Math.PI*2);ctx.fill();ctx.restore();
    ctx.globalAlpha*=Math.min(1,alpha*1.8);ctx.strokeStyle=INK;ctx.lineWidth=Math.max(1.4,Math.min(3,r*.13));ctx.beginPath();ctx.ellipse(0,0,r,r*squash,0,0,Math.PI*2);ctx.stroke();
    if(r>4){ctx.strokeStyle=c.light;ctx.lineWidth=Math.max(1.4,r*.09);ctx.beginPath();ctx.ellipse(0,0,r*.68,r*squash*.68,0,Math.PI*1.08,Math.PI*1.5);ctx.stroke();}ctx.restore();
  }
  // 漫畫式的風線：一筆有粗細的弧，外面一圈黑邊。
  function ribbon(x,y,r,school,phase=0){
    const c=ink(school);ctx.save();ctx.translate(x,y);ctx.rotate(phase);ctx.lineJoin='round';
    ctx.beginPath();ctx.ellipse(0,0,r,r*.8,0,0,Math.PI*1.35);ctx.ellipse(r*.08,r*.1,r*.8,r*.6,0,Math.PI*1.3,0,true);ctx.closePath();
    ctx.strokeStyle=INK;ctx.lineWidth=Math.max(2,Math.min(4,r*.12));ctx.stroke();ctx.fillStyle=c.body;ctx.fill();
    ctx.strokeStyle=c.light;ctx.lineWidth=Math.max(1.2,r*.05);ctx.beginPath();ctx.ellipse(0,0,r*.92,r*.72,0,Math.PI*.2,Math.PI*.95);ctx.stroke();ctx.restore();
  }
  function vortex(x,y,r,phase=0,school='wind'){
    ctx.save();ctx.globalAlpha*=.92;volume(x,y,r,school,.14,.8);
    for(let i=0;i<3;i++)ribbon(x,y-r*i*.1,r*(.98-i*.27),school,phase*(1+i*.25)+i*2.1);ctx.restore();
  }
  // 尪仔標上的爆炸框：尖角、黑邊、白心。
  function spikes(r,inner,points,turn=0){ctx.beginPath();for(let i=0;i<points*2;i++){const a=turn+i*Math.PI/points,k=i%2?inner:r;if(i)ctx.lineTo(Math.cos(a)*k,Math.sin(a)*k);else ctx.moveTo(Math.cos(a)*k,Math.sin(a)*k);}ctx.closePath();}
  function burst(x,y,r,school,progress=.5){
    const c=ink(school);ctx.save();ctx.translate(x,y);ctx.globalAlpha*=Math.min(1,(1-progress)*2.2);ctx.lineJoin='round';
    ctx.save();ctx.globalAlpha*=SurvivorArtManifest.effectMaterials.surfaceAlpha;ctx.fillStyle=c.body;ctx.beginPath();ctx.arc(0,0,r,0,Math.PI*2);ctx.fill();ctx.restore();
    ctx.strokeStyle=INK;ctx.lineWidth=2;ctx.beginPath();ctx.arc(0,0,r,0,Math.PI*2);ctx.stroke();
    const k=r*(.42+.4*progress);spikes(k,k*.62,9,progress*.5);ctx.strokeStyle=INK;ctx.lineWidth=Math.min(5,r*.1+1.5);ctx.stroke();ctx.fillStyle=c.body;ctx.fill();
    spikes(k*.6,k*.36,9,progress*.5);ctx.fillStyle=c.light;ctx.fill();ctx.restore();
  }
  function bolt(x,y,x2,y2,width=9){
    const dx=deltaX(x2,x),dy=deltaY(y2,y),length=Math.max(1,Math.hypot(dx,dy)),c=ink('thunder');
    ctx.save();ctx.translate(x,y);ctx.rotate(Math.atan2(dy,dx));ctx.lineJoin='round';
    ctx.beginPath();ctx.moveTo(0,-width*.35);ctx.lineTo(length*.36,-width);ctx.lineTo(length*.4,width*.1);ctx.lineTo(length*.68,-width*.7);ctx.lineTo(length,0);ctx.lineTo(length*.62,width*.9);ctx.lineTo(length*.58,-width*.02);ctx.lineTo(length*.28,width*.8);ctx.closePath();
    ctx.strokeStyle=INK;ctx.lineWidth=Math.min(5,width*.45+1);ctx.stroke();ctx.fillStyle=c.body;ctx.fill();
    ctx.strokeStyle=c.light;ctx.lineWidth=1.6;ctx.beginPath();ctx.moveTo(3,0);ctx.lineTo(length*.33,-width*.55);ctx.stroke();ctx.restore();
    ctx.save();ctx.translate(x+dx,y+dy);spikes(width*1.5,width*.7,7);ctx.strokeStyle=INK;ctx.lineWidth=2.4;ctx.stroke();ctx.fillStyle=c.light;ctx.fill();ctx.restore();
  }
  // 雷射筆：一條紅線，線頭一個光點。寬度照判定畫成淡淡的光帶。
  function beam(x,y,x2,y2,width,phase=0){
    const dx=deltaX(x2,x),dy=deltaY(y2,y),length=Math.hypot(dx,dy);
    ctx.save();ctx.translate(x,y);ctx.rotate(Math.atan2(dy,dx));ctx.lineCap='round';
    ctx.save();ctx.globalAlpha*=.3;ctx.fillStyle='#ff5fa0';ctx.beginPath();ctx.moveTo(0,-width);ctx.lineTo(length,-width);
    ctx.arc(length,0,width,-Math.PI/2,Math.PI/2);ctx.lineTo(0,width);ctx.arc(0,0,width,Math.PI/2,Math.PI*1.5);ctx.closePath();ctx.fill();ctx.restore();
    const pulse=1+.18*Math.sin(phase*30);
    for(const [color,lw] of [[INK,width*.62+2.5],['#ff3f8e',width*.62*pulse],['#fff2f8',width*.2]]){ctx.strokeStyle=color;ctx.lineWidth=lw;ctx.beginPath();ctx.moveTo(0,0);ctx.lineTo(length,0);ctx.stroke();}
    ctx.beginPath();ctx.arc(length,0,width*.72*pulse,0,Math.PI*2);ctx.fillStyle='#ff3f8e';ctx.fill();ctx.strokeStyle=INK;ctx.lineWidth=2;ctx.stroke();
    ctx.beginPath();ctx.arc(length,0,width*.32,0,Math.PI*2);ctx.fillStyle='#fff2f8';ctx.fill();
    ctx.restore();
  }
  function cloud(x,y,r){
    const c=ink('thunder');ctx.save();ctx.translate(x,y);const path=()=>{ctx.beginPath();for(const [dx,dy,k] of [[-r*.85,r*.12,r*.55],[0,-r*.22,r*.78],[r*.85,r*.12,r*.55],[0,r*.25,r*.6]]){ctx.moveTo(dx+k,dy);ctx.arc(dx,dy,k,0,Math.PI*2);}};
    path();ctx.strokeStyle=INK;ctx.lineWidth=5;ctx.stroke();path();ctx.fillStyle='#6d7690';ctx.fill();
    ctx.strokeStyle='#c9d0de';ctx.lineWidth=2;ctx.beginPath();ctx.arc(-r*.1,-r*.25,r*.5,Math.PI*1.05,Math.PI*1.5);ctx.stroke();ctx.restore();
  }
  return {INK,spikes,ink,gradient,volume,ribbon,vortex,burst,bolt,beam,cloud};
})();
Survivor.render=Survivor.render||{};Survivor.render.materials=SurvivorMaterials;
