// 子彈、經驗、預警和傷害數字。檔名沿用舊版；現在全部是平塗加黑邊，不發光。
globalThis.SurvivorNeon=(()=>{
  const sprites={};
  const INK='#221a24',PAPER='#fff8e4';
  // 原本的光暈改成一塊印刷色底：只墊色，不疊亮。
  const pads={blue:'#bfe6ff',green:'#d6f5c8',orange:'#ff4a2b',white:'#ffffff',pink:'#ffd0e2'};
  function glowAt(g,name,x,y,size,alpha=1){g.save();g.globalAlpha*=alpha*.32;g.fillStyle=pads[name]||pads.blue;g.beginPath();g.arc(x,y,size*.36,0,Math.PI*2);g.fill();g.restore();}
  // 沿用呼叫端的路徑：黑邊、色塊、細亮線三層。橘色保留給敵人的攻擊範圍。
  function stroke(g,name='blue') {
    const material=SurvivorArtManifest.elements[name],width=g.lineWidth;
    const [body,light]=material?[material.body,material.light]:name==='orange'?['#ff4a2b','#ffe39a']:name==='pink'?['#ff5f9a','#fff0f5']:['#3f9fe0','#ffffff'];
    g.save();g.lineJoin='round';g.lineCap='round';
    g.strokeStyle=INK;g.lineWidth=width+(name==='orange'?3.4:2.6);g.stroke();
    g.strokeStyle=body;g.lineWidth=width;g.stroke();
    if(width>=3){g.strokeStyle=light;g.lineWidth=Math.max(1,width*.26);g.stroke();}
    g.restore();
  }
  // 一顆裝滿水、口綁得很醜的水球。
  function balloon(){
    if(Object.prototype.hasOwnProperty.call(sprites,'bullet'))return sprites.bullet;
    const c=document.createElement('canvas');c.width=108;c.height=78;const g=c.getContext('2d');if(!g){sprites.bullet=null;return null;}
    g.scale(3,3);g.lineJoin='round';g.lineCap='round';
    const body=()=>{g.beginPath();g.moveTo(9,13);g.quadraticCurveTo(13,3.5,23,3.5);g.quadraticCurveTo(33,4,33,13);g.quadraticCurveTo(33,22,23,22.5);g.quadraticCurveTo(13,22.5,9,13);g.closePath();};
    body();g.moveTo(9,13);g.lineTo(3,8.5);g.lineTo(4.5,13);g.lineTo(3,17.5);g.closePath();g.strokeStyle=INK;g.lineWidth=4.4;g.stroke();
    g.fillStyle='#2f8fdb';g.fill();body();g.fillStyle='#45aef0';g.fill();
    g.beginPath();g.moveTo(14,17);g.quadraticCurveTo(22,21,31,16);g.quadraticCurveTo(28,21.6,22,21.6);g.quadraticCurveTo(17,21.6,14,17);g.fillStyle='#2a7fc6';g.fill();
    g.strokeStyle='#ffffff';g.lineWidth=2.2;g.beginPath();g.moveTo(17,9.5);g.quadraticCurveTo(20,6.6,24,7);g.stroke();
    sprites.bullet=c;return c;
  }
  function projectile(g,shot){
    const a=Math.atan2(shot.vy||0,shot.vx||1);g.save();g.translate(shot.x,shot.y);g.rotate(a);
    const wobble=1+.07*Math.sin((shot.x+shot.y)*.09),image=balloon();g.scale(wobble,2-wobble);
    if(image)g.drawImage(image,-21,-13,36,26);else{g.fillStyle='#45aef0';g.fillRect(-14,-8,28,16);}g.restore();
  }
  // 彈珠：三種花色，畫好一次就一直貼。
  function marble(kind){
    const key='marble'+kind;if(Object.prototype.hasOwnProperty.call(sprites,key))return sprites[key];
    const c=document.createElement('canvas');c.width=c.height=60;const g=c.getContext('2d');if(!g){sprites[key]=null;return null;}
    const [base,swirl]=[['#8fdcb0','#1f8f63'],['#9fd6f5','#e2574c'],['#f3e3a0','#2f7fc4']][kind];
    g.scale(3,3);g.beginPath();g.arc(10,10,7.6,0,Math.PI*2);g.fillStyle=base;g.fill();
    g.save();g.clip();g.beginPath();g.moveTo(3,13);g.quadraticCurveTo(9,2,17,8);g.quadraticCurveTo(12,18,3,13);g.fillStyle=swirl;g.fill();g.restore();
    g.beginPath();g.arc(10,10,7.6,0,Math.PI*2);g.strokeStyle=INK;g.lineWidth=2;g.stroke();g.beginPath();g.arc(7.4,6.8,1.9,0,Math.PI*2);g.fillStyle='#fff';g.fill();
    sprites[key]=c;return c;
  }
  function gem(g,item){const x=item.x,y=item.y+Math.sin(item.wobble)*2,image=marble(Math.abs(Math.floor(item.x*.37+item.y*.11)||0)%3);if(image)g.drawImage(image,x-9,y-9,18,18);else{g.fillStyle='#8fdcb0';g.fillRect(x-6,y-6,12,12);}}
  // 地板的危險斜紋：紅底加米白斜線，草綠色、灰色、藍色地板上都一眼看到。先走好路徑再呼叫。
  function danger(g,strength=.4){
    if(!Object.prototype.hasOwnProperty.call(sprites,'danger')){
      const c=document.createElement('canvas');c.width=c.height=32;const t=c.getContext('2d');sprites.danger=null;
      if(t&&g.createPattern){t.fillStyle='#ff3a22';t.fillRect(0,0,32,32);t.strokeStyle='#ffc2ad';t.lineWidth=7;for(const o of [-32,0,32]){t.beginPath();t.moveTo(o-8,40);t.lineTo(o+40,-8);t.stroke();}sprites.danger=g.createPattern(c,'repeat');}
    }
    g.save();g.globalAlpha*=strength;g.fillStyle=sprites.danger||'#ff3a22';g.fill();g.restore();
  }
  // 危險範圍：黑、紅、米三層圈加淡紅底，在草地、磁磚、鋼板上都看得到。
  function warning(g,x,y,r,progress=1){
    const p=Math.max(0,Math.min(1,progress));g.save();
    g.beginPath();g.arc(x,y,r,0,Math.PI*2);danger(g,.3+.2*p);
    g.strokeStyle=INK;g.lineWidth=6;g.stroke();g.strokeStyle='#ff4a2b';g.lineWidth=3.4;g.stroke();
    if(g.ellipse&&g.setLineDash){g.setLineDash([7,6]);g.strokeStyle='#ffe9b8';g.lineWidth=2;g.beginPath();g.ellipse(x,y,Math.max(1,r-6),Math.max(1,r-6),0,0,Math.PI*2);g.stroke();g.setLineDash([]);}
    if(p<1&&r>14){g.beginPath();g.arc(x,y,Math.max(1,r*p),0,Math.PI*2);g.fillStyle='rgba(255,52,28,.16)';g.fill();}
    g.restore();
  }
  // 直線衝過來的範圍：整條淡紅、兩側黑紅邊，中間箭頭指出方向。
  function lane(g,x1,y1,x2,y2,half,active){
    const length=Math.max(1,Math.hypot(x2-x1,y2-y1));g.save();g.translate(x1,y1);g.rotate(Math.atan2(y2-y1,x2-x1));
    g.beginPath();g.rect(0,-half,length,half*2);danger(g,active?.62:.4);g.lineWidth=3;stroke(g,'orange');
    g.lineCap='round';for(let x=30;x<length-10;x+=52){g.beginPath();g.moveTo(x-7,-half*.4);g.lineTo(x+7,0);g.lineTo(x-7,half*.4);g.strokeStyle='#ffe39a';g.lineWidth=4;g.stroke();}
    g.restore();
  }
  function hit(g,e,alpha){
    const p=1-alpha,c=SurvivorArtManifest.elements.blue;g.save();g.globalAlpha*=Math.min(1,alpha*1.6);
    for(let i=0;i<4;i++){const a=i*Math.PI/2+.4,len=7+p*14,r=3.2*(1-p*.4);g.save();g.translate(e.x+Math.cos(a)*len,e.y+Math.sin(a)*len);g.rotate(a);g.beginPath();g.ellipse(0,0,r*1.7,r,0,0,Math.PI*2);g.strokeStyle='#1f5f9c';g.lineWidth=1.8;g.stroke();g.fillStyle=c.light;g.fill();g.restore();}
    g.restore();
  }
  function lettering(g,text,x,y,size,fill){g.textAlign='center';g.font='900 '+size+'px "PingFang TC","Noto Sans TC","Microsoft JhengHei",sans-serif';g.lineJoin='round';g.strokeStyle=INK;g.lineWidth=Math.max(3.4,size*.2);g.strokeText(text,x,y);g.fillStyle=fill;g.fillText(text,x,y);}
  function damageNumber(g,e,alpha){const critical=(e.numberScale||1)>1.35,size=critical?34:16*(e.numberScale||1);g.save();g.globalAlpha=Math.min(1,alpha*1.6);lettering(g,critical?e.text+'!':e.text,e.x,e.y,size,critical?'#ffd23a':'#ffffff');g.restore();}
  function weakpointBurst(g,x,y,alpha=1){
    g.save();g.translate(x,y);g.globalAlpha*=Math.min(1,alpha);g.lineJoin='round';
    for(const [r,color,lw] of [[34,'#ffd23a',4],[21,'#fff8e4',0]]){g.beginPath();for(let i=0;i<20;i++){const a=i*Math.PI/10,k=i%2?r*.6:r;if(i)g.lineTo(Math.cos(a)*k,Math.sin(a)*k);else g.moveTo(Math.cos(a)*k,Math.sin(a)*k);}g.closePath();if(lw){g.strokeStyle=INK;g.lineWidth=lw;g.stroke();}g.fillStyle=color;g.fill();}
    g.restore();
  }
  const api={INK,PAPER,lettering,lane,danger,stroke,projectile,gem,warning,hit,damageNumber,glowAt,weakpointBurst};globalThis.Survivor=globalThis.Survivor||{};globalThis.Survivor.render=globalThis.Survivor.render||{};globalThis.Survivor.render.neon=api;return api;
})();
