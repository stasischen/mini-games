if (globalThis.document?.readyState === 'loading' && !globalThis.MGI18N?.has('survivor'))
  document.write('<script src="startup.js"><\/script>');
// 尪仔標造型：舊印刷的平塗色塊、粗黑線、網點，外圈一道米色紙邊。
// 全部姿勢只在第一次用到時預繪，遊戲逐幀只貼圖。檔名與對外名稱沿用舊版，存檔和其他模組不必改。
(function(root) {
  'use strict';
  const INK='#221a24',PAPER='#fbefcf',W=64,H=80,PAD=22,VPAD=20,CW=W+PAD*2,CH=H+VPAD*2,S=3;
  const RED='#e23a2e',YELLOW='#f8c331',GREEN='#3f9f55',BLUE='#3b8fd0',PINK='#f0679c',ORANGE='#f2852c',CREAM='#fff8e4',STEEL='#b7c3cb',NAVY='#2c4a7c';
  const cache={};
  const clamp=n=>Math.max(0,Math.min(1,n));
  let supported=false;
  try {
    const probe=document.createElement('canvas').getContext('2d').createRadialGradient(0,0,0,1,1,1);
    supported=!!probe&&typeof probe.addColorStop==='function'&&typeof Path2D==='function';
  } catch {}
  function sheet(w,h) {const c=document.createElement('canvas');c.width=Math.ceil(w);c.height=Math.ceil(h);return c;}
  // 平塗色塊刻意偏一點點，像套色沒對準的舊印刷品。
  function pen(g) {
    const api={g};
    api.p=(d,fill,lw=3,ink=INK)=>{const path=new Path2D(d);if(fill){g.save();g.translate(.9,.9);g.fillStyle=fill;g.fill(path);g.restore();}if(lw){g.strokeStyle=ink;g.lineWidth=lw;g.lineJoin='round';g.lineCap='round';g.stroke(path);}};
    api.l=(d,lw=3,color=INK)=>{g.strokeStyle=color;g.lineWidth=lw;g.lineJoin='round';g.lineCap='round';g.stroke(new Path2D(d));};
    api.f=(d,fill)=>{g.fillStyle=fill;g.fill(new Path2D(d));};
    api.e=(x,y,rx,ry,fill,lw=3)=>{g.beginPath();g.ellipse(x+(lw?.9:0),y+(lw?.9:0),rx,ry,0,0,Math.PI*2);if(fill){g.fillStyle=fill;g.fill();}if(lw){g.beginPath();g.ellipse(x,y,rx,ry,0,0,Math.PI*2);g.strokeStyle=INK;g.lineWidth=lw;g.stroke();}};
    api.t=(text,x,y,size,color=INK,angle=0)=>{g.save();g.translate(x,y);g.rotate(angle);g.font='900 '+size+'px "PingFang TC","Noto Sans TC","Microsoft JhengHei",sans-serif';g.textAlign='center';g.textBaseline='middle';g.fillStyle=color;g.fillText(text,0,0);g.strokeStyle=color;g.lineWidth=size*.045;g.strokeText(text,0,0);g.restore();};
    // 圓眼配粗眉：mood 1 兇、0 普通、-1 委屈。
    api.face=(x,y,closed,o={})=>{
      const gap=o.gap||9,r=o.r||5.6,mood=o.mood===undefined?1:o.mood;
      if(closed){for(const s of [-1,1]){api.l('M'+(x+s*gap-4)+' '+(y-4)+' L'+(x+s*gap+4)+' '+(y+4)+' M'+(x+s*gap+4)+' '+(y-4)+' L'+(x+s*gap-4)+' '+(y+4),2.8);}}
      else for(const s of [-1,1]){
        api.e(x+s*gap,y,r,r*1.12,'#fff',2.4);
        g.beginPath();g.arc(x+s*gap-s*1.2,y+.8,r*.46,0,Math.PI*2);g.fillStyle=INK;g.fill();
        if(!o.plain)api.l('M'+(x+s*(gap+r+1))+' '+(y-r-2-mood*3.4)+' L'+(x+s*(gap-r+1))+' '+(y-r-2+mood*2.4),3.4);
      }
      if(o.mouth!==false){const my=y+(o.my||13),mw=o.mw||8;
        if(closed)api.e(x,my,3.4,4.2,INK,0);
        else if(o.teeth){api.p('M'+(x-mw)+' '+(my-3)+' Q'+x+' '+(my+1)+' '+(x+mw)+' '+(my-3)+' Q'+(x+mw-1)+' '+(my+6)+' '+x+' '+(my+7)+' Q'+(x-mw+1)+' '+(my+6)+' '+(x-mw)+' '+(my-3)+'Z','#8d1f2b',2.4);
          api.f('M'+(x-mw+2)+' '+(my-2)+' l3.4 4 l3 -3.2 l'+(mw-5.8)+' 3.6 l'+(mw-5.8)+' -3.6 l3 3.2 l2 -3.4 Q'+x+' '+(my+1.6)+' '+(x-mw+2)+' '+(my-2)+'Z','#fff');}
        else api.l('M'+(x-mw*.6)+' '+my+' q'+mw*.3+' '+(mood<0?-4:4)+' '+mw*.6+' 0 q'+mw*.3+' '+(mood<0?-4:4)+' '+mw*.6+' 0',2.6);
      }
    };
    return api;
  }
  let dotPattern=null;
  function halftone(g,x,y,w,h) {
    if(!dotPattern){dotPattern=sheet(15,15);const d=dotPattern.getContext('2d');d.fillStyle='rgba(34,20,40,.30)';for(const [a,b] of [[4,4],[11.5,11.5]]){d.beginPath();d.arc(a,b,2.5,0,Math.PI*2);d.fill();}}
    g.save();g.setTransform(1,0,0,1,0,0);g.globalCompositeOperation='source-atop';g.beginPath();g.moveTo(x+w*.98,y+h*.22);g.quadraticCurveTo(x+w*.80,y+h*.78,x+w*.12,y+h);g.lineTo(x+w,y+h);g.closePath();g.fillStyle=g.createPattern(dotPattern,'repeat');g.fill();g.restore();
  }
  // 沿外形裁一圈米色紙邊，再壓一條細黑邊：雜亂的地面上也看得出輪廓。
  function dieCut(source,paper,edge,border=PAPER,edgeColor=INK) {
    const out=sheet(source.width,source.height),g=out.getContext('2d');
    const stamp=(color,r)=>{const m=sheet(source.width,source.height),q=m.getContext('2d');for(let i=0;i<20;i++){const a=i*Math.PI/10;q.drawImage(source,Math.cos(a)*r,Math.sin(a)*r);}q.globalCompositeOperation='source-in';q.fillStyle=color;q.fillRect(0,0,m.width,m.height);g.drawImage(m,0,0);};
    stamp(edgeColor,paper+edge);stamp(border,paper);g.drawImage(source,0,0);return out;
  }
  function whiten(source) {const image=sheet(source.width,source.height),ink=image.getContext('2d');ink.drawImage(source,0,0);ink.globalCompositeOperation='source-in';ink.fillStyle='#fff';ink.fillRect(0,0,image.width,image.height);return image;}
  function star(q,x,y,r) {let d='';for(let i=0;i<10;i++){const a=-Math.PI/2+i*Math.PI/5,k=i%2?r*.45:r;d+=(i?'L':'M')+(x+Math.cos(a)*k)+' '+(y+Math.sin(a)*k);}q.p(d+'Z',YELLOW,1.8);}

  // 主角：放學後溜回教室的小學生。黃帽子是全場最亮的一塊，擠滿怪也找得到。
  function makePose(name,step=0) {
    const canvas=sheet(CW*S,CH*S),g=canvas.getContext('2d');g.scale(S,S);g.translate(PAD,VPAD);
    let shiftX=0,tilt=0,sx=1,sy=1,armL=14,armR=-14,liftL=0,liftR=0,closed=false;
    if(name==='run'){tilt=step?-5:5;sx=1.02;sy=.98;armL=step?48:-34;armR=step?34:-48;liftL=step?0:6;liftR=step?6:0;}
    if(name==='windup'){sx=1.10;sy=.88;armL=140;armR=-140;}
    if(name==='active'){sx=.92;sy=1.10;armL=20;armR=-78;}
    if(name==='hurt'||name==='stun'){shiftX=3.2;tilt=10;sx=1.04;sy=.94;armL=70;armR=-70;closed=true;}
    if(name==='recovery'){const t=step/4;sx=1.10-.18*t;sy=.88+.22*t;armL=140*(1-t)+14*t;armR=-armL;}
    g.translate(W/2+shiftX,H);g.rotate(tilt*Math.PI/180);g.scale(sx,sy);g.translate(-W/2,-H);
    const q=pen(g);
    q.p('M8 46 Q6 40 14 40 H50 Q58 40 56 46 L55 66 Q54 70 48 70 H16 Q10 70 9 66Z',RED);
    for(const [x,lift] of [[22,liftL],[42,liftR]]){q.l('M'+x+' 66 V'+(73-lift),6.5);q.l('M'+x+' 66 V'+(73-lift),3,'#f3c79c');q.p('M'+(x-6)+' '+(74-lift)+' q0 -4 6 -4 q7 0 7 6 h-13Z','#fff',2.4);}
    q.p('M18 58 H46 L48 69 H34 L32 64 L30 69 H16Z',NAVY);
    q.p('M17 44 Q32 38 47 44 L47 60 H17Z','#fff');
    q.l('M22 43 V59 M42 43 V59',3.6,RED);q.p('M27 42 L32 49 L37 42',BLUE,2);
    for(const [x,a] of [[16,armL],[48,armR]]){g.save();g.translate(x,46);g.rotate(a*Math.PI/180);q.p('M-4.5 -2 H4.5 L4 9 H-4Z','#fff',2.6);q.e(0,13,4.4,4.8,'#f3c79c',2.6);g.restore();}
    q.p('M10 26 Q9 48 32 48 Q55 48 54 26Z','#f3c79c');
    q.p('M9 28 Q8 38 13 38 L16 28Z M55 28 Q56 38 51 38 L48 28Z','#3a2a2c',2.4);
    q.p('M11 23 Q12 -2 32 -2 Q52 -2 53 23Z',YELLOW);
    q.l('M32 -2 V20 M21 2 Q17 10 17 21 M43 2 Q47 10 47 21',1.8,'#b97a10');
    q.p('M3 25 Q6 18 32 18 Q58 18 61 25 Q60 30 53 28 Q32 23 11 28 Q4 30 3 25Z','#ffd95a');
    q.e(32,-2,3,2.4,YELLOW,2.2);
    if(closed)q.l('M18 32 l7 6 M25 32 l-7 6 M39 32 l7 6 M46 32 l-7 6',2.8);
    else{for(const x of [22,42]){q.e(x,35,3.3,4.6,INK,0);q.e(x+1.2,33.4,1.2,1.4,'#fff',0);}}
    q.f('M12 41 a4 2.6 0 1 0 8 0 a4 2.6 0 1 0 -8 0 M44 41 a4 2.6 0 1 0 8 0 a4 2.6 0 1 0 -8 0','#ee8a7a');
    if(closed)q.e(32,43,3,3,INK,0);else q.l('M28 42 q4 4 8 0',2.2);
    q.p('M47 44 l7 -3 l1 8 l-6 2Z','#fff',1.6);q.f('M49.4 46 h4 v1.2 h-4Z',RED);
    if(name==='stun'){star(q,10,2,6);star(q,32,-7,6);star(q,54,2,6);}
    halftone(g,PAD*S,VPAD*S,W*S,H*S);
    return dieCut(canvas,3.4*S,1.5*S,'#ffffff');
  }
  function ready() {
    if(cache.idle||!supported)return;
    cache.run=[makePose('run',0),makePose('run',1)];
    cache.windup=makePose('windup');cache.active=makePose('active');cache.hurt=makePose('hurt');cache.stun=makePose('stun');
    cache.recovery=Array.from({length:5},(_,i)=>makePose('recovery',i));cache.idle=makePose('idle');
    cache.flash={};
    for(const [name,frames] of Object.entries(cache))if(name!=='flash')cache.flash[name]=(Array.isArray(frames)?frames:[frames]).map(whiten);
  }
  function drawPlayer(g,options={}) {
    if(!supported)return false;
    ready();
    let name=options.animation||'idle';if(name==='dodge')name='run';
    let index=0,frames=cache[name]||cache.idle;
    if(name==='run')index=Math.floor((options.elapsed||0)/.18)%2;
    if(name==='recovery')index=Math.round(4*clamp((options.phaseElapsed||0)/Math.max(.15,options.phaseDuration||.15)));
    if(!Array.isArray(frames))frames=[frames];
    const sprite=frames[index]||cache.idle,y=-H-VPAD+(options.groundOffset||0);
    g.save();g.imageSmoothingEnabled=true;
    const scale=options.worldScale||1;g.scale(scale,scale);
    if(name==='idle')g.scale(1,1+.03*Math.sin((options.elapsed||0)*Math.PI*2/.8));
    if(name==='run')g.translate(0,-2);
    g.drawImage(sprite,-W/2-PAD,y,CW,CH);
    if(options.flash){const flash=cache.flash[name]||cache.flash.idle;g.globalAlpha=.72;g.drawImage(flash[index]||flash[0],-W/2-PAD,y,CW,CH);}
    g.restore();return true;
  }

  // 小怪畫在 96×96，腳底 y≈88；大隻的畫在 96×126，腳底 y≈115。
  const legs=(q,step,xs,y=80,color=INK)=>xs.forEach((x,i)=>{const up=(i%2===step?4:0);q.l('M'+x+' '+(y-4)+' V'+(87-up),4,color);q.p('M'+(x-5)+' '+(88-up)+' q1 -5 6 -4 q5 0 5 4Z','#fff',2);});
  const painters={
    // 作業簿：封面還是新的，一次都沒寫。
    'gummy-bear':(q,c,s)=>{legs(q,s,[36,58]);
      q.p('M70 13 L79 18 L83 75 L74 79Z',CREAM);q.l('M74 20 L78 74 M77 20 L81 73',1.2,'#a08d6c');
      q.p('M20 17 L71 12 L76 78 L23 82Z','#46b0b8');q.p('M31 20 L61 17 L62.5 34 L32.5 37Z','#fff',2.2);q.t(MGI18N.t('clay.gummy-bear'),47,27.5,14,INK,-.09);
      q.l('M22 46 L10 40 M75 44 L87 36',4.4);q.p('M84 40 L93 22 L97 24 L89 42Z',YELLOW,2);q.f('M93 22 l4 2 l1 -6Z',INK);
      q.face(49,52,c,{teeth:true,my:14,mw:12,gap:11,r:6.6});},
    // 聯絡簿：張開翅膀追著你要家長簽名。
    dandelion:(q,c,s)=>{legs(q,s,[40,56],78);const f=s?-5:3;
      q.p('M48 32 C34 '+(20+f)+' 16 '+(20+f)+' 3 '+(26+f)+' L7 '+(70+f)+' C22 '+(63+f)+' 36 65 48 76 C60 65 74 '+(63+f)+' 89 '+(70+f)+' L93 '+(26+f)+' C80 '+(20+f)+' 62 '+(20+f)+' 48 32Z',RED);
      q.p('M48 28 C36 '+(17+f)+' 20 '+(17+f)+' 8 '+(22+f)+' L11 '+(62+f)+' C24 '+(57+f)+' 37 59 48 70Z',CREAM,2.4);
      q.p('M48 28 C60 '+(17+f)+' 76 '+(17+f)+' 88 '+(22+f)+' L85 '+(62+f)+' C72 '+(57+f)+' 59 59 48 70Z',CREAM,2.4);
      q.l('M13 '+(32+f)+' h11 M13 '+(39+f)+' h9 M14 '+(46+f)+' h10 M14 '+(53+f)+' h8',1.8,'#8fb6d6');
      q.t(MGI18N.t('clay.dandelion'),76,34+f,12,RED,.1);q.l('M68 '+(47+f)+' h15',2,RED);
      q.face(48,42,c,{my:13,mw:9,gap:9,teeth:true});},
    // 鐵便當：放了一個週末，蓋子自己打開了。
    pudding:(q,c,s)=>{legs(q,s,[28,68],82);
      q.l('M30 22 q-7 -6 0 -11 q6 -5 1 -10 M66 18 q7 -6 0 -10 q-5 -4 0 -8',3,'#8ab53f');
      q.p('M10 38 L82 22 L88 32 L16 50Z','#d9e2e6');q.l('M24 40 L76 29',2,'#fff');
      q.p('M13 47 H83 V56 H13Z','#4a3b2a');q.p('M16 50 q5 -9 11 -3 q6 -9 13 -2 q8 -8 14 0 q7 -7 12 0 q7 -5 14 4 q1 9 -4 5 q-3 12 -8 1 h-12 q-3 14 -9 0 H26 q-8 9 -10 -5Z','#9cc53c',2.2);
      q.p('M11 54 H85 L80 85 H16Z',STEEL);q.l('M18 60 L20 80',2.6,'#fff');
      q.p('M56 73 l19 -3 l2 11 l-19 3Z','#fff4c8',1.8);q.t(MGI18N.t('clay.pudding'),66.5,77.5,8.5,RED,-.14);
      q.face(43,66,c,{my:12,mw:9,gap:10,r:6});},
    // 電子雞：餓了二十年。
    'mushroom-hopper':(q,c,s)=>{legs(q,s,[36,60],82);
      q.e(48,8,6,6,null,3.4);q.e(48,8,6,6,null,0);q.l('M48 14 V19',4);
      q.p('M48 17 C70 17 84 42 82 61 C80 80 64 86 48 86 C32 86 16 80 14 61 C12 42 26 17 48 17Z',PINK);q.l('M26 38 Q31 27 40 24',3.4,'#ffd0e2');
      q.p('M25 36 Q48 31 71 36 L70 65 Q48 69 26 65Z','#cfe3a8');
      for(const [x,y,w,h] of c?[[33,43,3,3],[39,49,3,3],[36,46,3,3],[39,43,3,3],[33,49,3,3],[54,43,3,3],[60,49,3,3],[57,46,3,3],[60,43,3,3],[54,49,3,3],[44,55,8,6]]:[[33,41,9,3],[36,44,6,8],[55,41,9,3],[55,44,6,8],[42,53,12,3],[45,56,6,3],[30,56,3,3],[63,56,3,3]])q.f('M'+x+' '+y+' h'+w+' v'+h+' h-'+w+'Z','#26401f');
      for(const x of [34,48,62])q.e(x,75,4.2,3.6,YELLOW,2.2);},
    // 戰鬥陀螺：發射器早就不見了。
    'donut-spinner':(q,c,s)=>{q.p('M40 74 H56 L48 91Z','#8b98a3');
      let d='';for(let i=0;i<8;i++){const a=i*Math.PI/4+(s?.3:0);const P=(r,b)=>(48+Math.cos(b)*r)+' '+(58+Math.sin(b)*r*.52);d+=(i?'L':'M')+P(44,a)+' L'+P(43,a+.42)+' L'+P(32,a+.5)+' ';}
      q.p(d+'Z',BLUE);q.e(48,54,31,16,STEEL);q.l('M22 50 Q28 42 40 40',2.6,'#fff');
      q.p('M27 50 Q26 24 48 23 Q70 24 69 50 Q48 62 27 50Z',RED);q.p('M41 24 L48 12 L55 24 Q48 27 41 24Z',YELLOW,2.6);
      q.face(48,42,c,{my:11,mw:9,gap:9,teeth:true});
      q.l('M4 44 q-3 10 5 18 M92 46 q3 10 -5 18',2.6,INK);},
    // 水鴛鴦：引信點了才在找人。
    'pop-candy':(q,c,s)=>{legs(q,s,[40,58],80);q.g.save();q.g.translate(48,56);q.g.rotate(.16);q.g.translate(-48,-56);
      q.p('M29 34 Q48 28 67 34 V78 Q48 86 29 78Z','#5dbb63');q.p('M29 60 Q48 67 67 60 V70 Q48 77 29 70Z','#fff',2.2);q.t(MGI18N.t('clay.pop-candy'),48,69.5,9,RED);
      q.p('M36 32 Q35 17 48 16 Q61 17 60 32 Q48 36 36 32Z','#8c2f2b');q.g.restore();
      const big=s?1:.82;let d='';for(let i=0;i<16;i++){const a=i*Math.PI/8,r=(i%2?7:15)*big;d+=(i?'L':'M')+(55+Math.cos(a)*r)+' '+(14+Math.sin(a)*r);}q.p(d+'Z',YELLOW,2.2);q.e(55,14,4.4*big,4.4*big,ORANGE,0);
      q.face(47,48,c,{my:10,mw:7,gap:9,mood:1});},
    // 桌底口香糖：上一屆學長留下來的。
    'jelly-slime':(q,c,s)=>{const w=s?3:-1;
      q.p('M10 82 Q5 '+(66+w)+' 19 60 Q17 '+(44-w)+' 30 41 L33 '+(23+w)+' Q36 16 39 '+(24+w)+' L41 36 Q50 31 57 35 L61 '+(16-w)+' Q65 10 68 '+(18-w)+' L69 42 Q80 47 78 60 Q93 64 88 82 Q80 91 70 85 Q61 92 50 86 Q38 92 28 85 Q17 91 10 82Z','#f58fb4');
      q.l('M25 54 Q28 47 36 46',4,'#ffd3e2');q.l('M70 66 q8 -2 9 6 M66 72 q3 -3 6 0 M73 75 q3 -3 6 0',2,'#b8466f');
      q.l('M16 74 q8 -7 5 -14',1.6);q.p('M76 78 l9 -5 l2 4 l-9 5Z','#c9d2d8',1.8);
      q.face(47,59,c,{my:13,mw:9,gap:11,r:6.4,mood:-1});},
    // 傳紙條：專門通風報信。
    'marshmallow-fairy':(q,c,s)=>{const f=s?-8:6;
      q.p('M28 48 Q14 '+(26+f)+' 1 '+(30+f)+' Q3 '+(42+f)+' 12 '+(47+f)+' Q8 '+(56+f)+' 28 62Z','#bfe3f5');q.p('M68 48 Q82 '+(26+f)+' 95 '+(30+f)+' Q93 '+(42+f)+' 84 '+(47+f)+' Q88 '+(56+f)+' 68 62Z','#bfe3f5');
      q.p('M24 34 L72 30 L75 78 L27 82Z','#fffdf0');q.p('M24 34 L50 54 L72 30Z','#ffe9a8',2.6);q.p('M50 47 c-4 -6 -12 -1 -6 5 l6 6 l6 -6 c6 -6 -2 -11 -6 -5Z',RED,2);
      q.t(MGI18N.t('clay.marshmallow-fairy'),66,72,10,BLUE,-.06);q.face(48,64,c,{my:10,mw:7,gap:10,r:5,mood:-1});},
    // 兔子橡皮擦：只剩最後一個角。
    'marshmallow-rabbit':(q,c,s)=>{legs(q,s,[36,60]);
      q.p('M28 40 Q19 8 31 7 Q41 8 40 38Z','#fff');q.p('M56 38 Q56 8 66 7 Q77 9 68 40Z','#fff');q.l('M32 15 L35 34 M66 15 L62 34',3,PINK);
      q.p('M22 36 L62 34 Q76 36 75 52 L76 62 L22 64Z','#fff');q.p('M20 60 L77 58 L78 82 L22 84Z',GREEN);q.p('M20 60 L77 58 L77.5 66 L20.6 68Z',RED,2);q.p('M21.5 77 L78 75 L78 82 L22 84Z',RED,2);
      q.face(48,48,c,{my:9,mw:7,gap:10,plain:true});},
    // 彈珠汽水：彈珠就是眼睛。
    'soda-bubble':(q,c,s)=>{legs(q,s,[40,56],82);
      q.p('M39 6 H57 V18 Q58 26 54 31 Q70 36 70 52 V78 Q70 85 62 85 H34 Q26 85 26 78 V52 Q26 36 42 31 Q38 26 39 18Z','#a9e2e0');q.p('M37 5 H59 V13 H37Z',RED,2.6);q.l('M33 50 V74',4,'#fff');
      if(c)q.l('M40 42 l16 14 M56 42 l-16 14',4);else{q.e(48,49,12,12,'#fff');q.e(47,50,6,6,BLUE,2);q.l('M34 34 L60 38',4);}
      q.p('M28 66 H69 V77 H28Z',YELLOW,2.2);q.t(MGI18N.t('clay.soda-bubble'),48.5,72,10,RED);},
    // 尪仔標：圓圓一張，專拍地板。
    'macaron-knight':(q,c,s)=>{legs(q,s,[40,58],82);let d='';for(let i=0;i<=36;i++){const a=i*Math.PI/18,r=i%2?36:39;d+=(i?'L':'M')+(48+Math.cos(a)*r)+' '+(47+Math.sin(a)*r);}
      q.p(d+'Z',ORANGE);q.e(48,47,30,30,YELLOW,2.6);q.p('M26 40 Q28 20 48 19 Q68 20 70 40 Q48 32 26 40Z',NAVY);q.p('M44 20 L48 8 L52 20Z',RED,2.2);
      q.face(48,47,c,{my:14,mw:10,teeth:true,gap:10});q.t(MGI18N.t('clay.macaron-knight2'),22,64,9,RED);q.t(MGI18N.t('clay.macaron-knight'),74,64,9,RED);},
    // 爆滿鉛筆盒。
    'hedgehog-ball':(q,c,s)=>{legs(q,s,[32,64],82);const colors=[RED,YELLOW,GREEN,BLUE,ORANGE,PINK,YELLOW];
      for(let i=0;i<7;i++){q.g.save();q.g.translate(48,66);q.g.rotate((-66+i*22)*Math.PI/180);q.p('M-5 -20 V-46 L0 -58 L5 -46 V-20Z',colors[i],2.4);q.f('M-2 -53 L0 -58 L2 -53Z',INK);q.l('M-5 -46 H5',1.6);q.g.restore();}
      q.p('M13 56 Q14 48 24 48 H72 Q82 48 83 56 V76 Q82 84 72 84 H24 Q14 84 13 76Z',NAVY);q.l('M15 56 H81',2.4,'#f5d480');q.face(48,65,c,{my:11,mw:9,teeth:true,gap:11});},
    // 發霉吐司。
    'moss-rock':(q,c,s)=>{legs(q,s,[34,62]);q.p('M20 42 Q8 24 28 20 Q48 12 68 20 Q88 24 76 42 L78 78 Q78 84 72 84 H24 Q18 84 18 78Z','#c98a45');q.p('M26 42 Q16 29 31 26 Q48 19 65 26 Q80 29 70 42 L71 76 H25Z','#ffe7b4',2);
      q.p('M26 30 q8 -7 15 0 q2 8 -6 10 q-11 1 -9 -10Z','#6fa257',2);q.p('M62 64 q9 -4 9 5 q-2 9 -10 6 q-7 -6 1 -11Z','#6fa257',2);q.e(66,34,4,3.4,'#6fa257',1.8);q.face(48,53,c,{my:12,mw:9,mood:-1,gap:10});},
    // 元宵燈籠。
    'firefly-lantern':(q,c,s)=>{q.l('M48 12 V4 M48 82 V90 M42 82 V89 M54 82 V89',3,INK);q.p('M34 12 H62 V20 H34Z',YELLOW,2.6);q.p('M35 19 Q10 28 10 48 Q10 68 35 76 H61 Q86 68 86 48 Q86 28 61 19Z',RED);
      q.l('M36 20 Q22 34 22 48 Q22 62 36 75 M60 20 Q74 34 74 48 Q74 62 60 75',2,'#9b1f1d');q.p('M35 75 H61 V82 H35Z',YELLOW,2.6);q.e(48,48,19,20,'#ffe88a',2.4);q.face(48,45,c,{my:12,mw:7,gap:8,r:4.8});},
    // 板擦灰：拍一次咳三天。
    'little-cloud':(q,c,s)=>{q.p('M18 84 Q2 80 8 66 Q6 52 22 52 Q28 40 44 46 Q58 36 70 49 Q88 48 88 64 Q95 80 78 84 Q48 91 18 84Z','#f4f1ea');q.l('M16 70 q4 -6 10 -4 M72 72 q6 -4 10 0',2.4,'#b9b3a7');
      q.p('M20 28 L72 20 L76 34 L24 43Z',ORANGE);q.p('M24 42 L76 33 L78 42 L26 52Z','#3a4148');q.face(48,65,c,{my:11,mw:8,gap:11});}
  };
  const bosses={
    // 超重書包：二十公斤，裡面沒有一本明天要用。
    'chocolate-bear':(q,c,s)=>{const L=s?3:0;q.p('M20 106 q0 -8 10 -8 q12 0 12 14 H20Z','#fff');q.p('M54 '+(106-L)+' q0 -8 10 -8 q12 0 12 14 H54Z','#fff');
      q.p('M30 34 L28 8 L41 6 L43 33Z',GREEN);q.p('M42 32 L43 2 L56 4 L54 32Z',YELLOW);q.p('M54 34 L60 9 L72 12 L66 36Z',PINK);q.p('M69 38 L78 10 L83 12 L75 40Z','#e9d8a6');q.e(78,20,1.2,1.2,INK,0);q.e(76,26,1.2,1.2,INK,0);
      q.p('M8 60 Q-1 66 4 88 L14 86 Q12 72 17 66Z',NAVY);q.p('M88 60 Q97 66 92 88 L82 86 Q84 72 79 66Z',NAVY);q.e(8,90,7,7,'#fff');q.e(88,90,7,7,'#fff');
      q.p('M14 52 Q14 28 48 27 Q82 28 82 52 L85 96 Q84 106 74 106 H22 Q12 106 11 96Z',BLUE);q.p('M14 50 Q14 28 48 27 Q82 28 82 50 Q66 60 48 60 Q30 60 14 50Z','#2f73ae');q.l('M22 42 Q28 33 42 32',3.6,'#9fd0f0');
      q.face(48,50,c,{gap:14,r:8.4,mouth:false});
      q.p('M20 72 Q48 66 76 72 L77 98 Q48 102 19 98Z','#5fb0e6');q.p('M24 78 Q48 73 72 78 L72 86 Q48 90 24 86Z','#7c1d27',2.6);if(!c)q.f('M26 79 l5 6 l5 -7 l6 7 l6 -8 l6 8 l6 -7 l5 7 l5 -6 Q48 74 26 79Z','#fff');
      q.p('M66 60 l17 -3 l3 13 l-17 4Z','#fff4c8',2.2);q.t(MGI18N.t('clay.chocolate-bear'),76,65.6,6.8,RED,-.18);},
    // 校門口警衛：訪客請登記。
    gatekeeper:(q,c,s)=>{q.p('M26 100 H46 V114 H24Z','#2b3350');q.p('M50 100 H70 L72 114 H50Z','#2b3350');
      q.l('M84 112 V34',4.6,'#e9e3d2');q.l('M84 112 V34',1.6);let d='';for(let i=0;i<8;i++){const a=(i+.5)*Math.PI/4;d+=(i?'L':'M')+(83+Math.cos(a)*15)+' '+(22+Math.sin(a)*15);}q.p(d+'Z',RED);q.t(MGI18N.t('clay.gatekeeper3'),83,22.5,17,'#fff');
      q.p('M24 62 Q48 50 72 62 L76 104 Q48 110 20 104Z','#6fa6cf');q.l('M48 58 V104',2);q.p('M21 88 H75 V96 H21Z',INK,1);q.p('M43 87 H53 V97 H43Z',YELLOW,2);
      q.l('M70 66 Q82 68 83 76',9);q.l('M70 66 Q82 68 83 76',4.6,'#6fa6cf');q.e(83,79,5.6,5.6,'#eab78c');
      q.p('M28 34 Q28 62 48 62 Q68 62 68 34Z','#eab78c');q.p('M22 33 Q20 16 48 13 Q76 16 74 33 Q48 26 22 33Z',NAVY);q.p('M25 34 Q48 27 71 34 L70 41 Q48 34 26 41Z',INK,1.6);q.p('M43 17 L48 12 L53 17 L51 25 H45Z',YELLOW,2);
      if(c)q.l('M34 41 l9 7 M43 41 l-9 7 M53 41 l9 7 M62 41 l-9 7',3);else{q.p('M31 41 H46 V48 Q38 52 32 48Z M50 41 H65 L64 48 Q58 52 50 48Z','#2a2a33',2);q.l('M46 43 H50',2.4);q.l('M34 43 l5 0 M53 43 l5 0',1.8,'#fff');}
      q.p('M36 53 Q42 49 48 52 Q54 49 60 53 Q54 58 48 56 Q42 58 36 53Z','#5b4a42',2);q.l('M52 60 q8 4 6 12',1.8,RED);q.p('M54 72 h9 v6 h-9Z',YELLOW,1.8);
      q.p('M2 58 L34 54 L36 100 L4 104Z','#c88d4c');q.p('M6 64 L31 61 L32 96 L8 99Z','#fffdf0',1.8);q.p('M12 55 H24 V62 H12Z',STEEL,2);q.t(MGI18N.t('clay.gatekeeper2'),19,71,10,RED,-.06);q.t(MGI18N.t('clay.gatekeeper'),19.6,82,10,RED,-.06);q.l('M10 91 L30 89',1.6,'#8fb6d6');},
    // 營養午餐：冰的那桶。
    'frost-twin':(q,c,s)=>bucket(q,c,s,{body:'#c4d6df',band:'#3b8fd0',liquid:'#7fae57',label:MGI18N.t('twin.frost'),ice:true}),
    // 營養午餐：燙的那桶。
    'fire-twin':(q,c,s)=>bucket(q,c,s,{body:'#d3c4b4',band:RED,liquid:'#e8b25a',label:MGI18N.t('twin.fire'),ice:false}),
    // 朝會校長：我再補充三點。
    winged:(q,c,s)=>{const f=s?-4:4;
      for(const k of [-1,1]){const X=n=>48+k*n;for(let i=0;i<3;i++){const y=34+i*17+f*(1-i*.3);q.p('M'+X(16)+' '+(56+i*6)+' L'+X(30-i)+' '+(y-10)+' L'+X(49-i*5)+' '+(y-4)+' L'+X(43-i*5)+' '+(y+13)+' L'+X(20)+' '+(70+i*7)+'Z',i===1?'#ffe9a8':'#fffdf0',2.4);q.l('M'+X(31-i)+' '+(y-3)+' L'+X(42-i*5)+' '+y+' M'+X(29-i)+' '+(y+4)+' L'+X(39-i*5)+' '+(y+7),1.8,'#8fb6d6');}}
      q.p('M34 98 H46 V114 H31Z','#4a3a35');q.p('M50 98 H62 L65 114 H50Z','#4a3a35');
      q.p('M26 66 Q48 54 70 66 L72 102 H24Z','#8b6a4e');q.p('M40 60 L48 82 L56 60Z','#fff',2.4);q.p('M46 63 h4 l3 15 l-5 6 l-5 -6Z',RED,2);
      q.l('M28 70 Q18 84 30 88',9);q.l('M28 70 Q18 84 30 88',4.6,'#8b6a4e');
      q.p('M29 36 Q29 62 48 62 Q67 62 67 36 Q66 14 48 14 Q30 14 29 36Z','#f0c08f');q.p('M28 40 Q23 30 29 26 L32 40Z M68 40 Q73 30 67 26 L64 40Z','#4b4246',2);q.l('M31 24 Q46 10 64 23 M34 20 Q48 8 62 18',2.4,'#4b4246');q.l('M56 19 q4 2 6 6',2.6,'#fff');
      q.face(48,39,c,{gap:9,r:5.2,mood:.4,mouth:false});q.l('M43.5 39 h9',2);
      if(c)q.e(48,54,4,4,INK,0);else q.p('M38 50 Q48 47 58 50 Q57 60 48 60 Q39 60 38 50Z','#8d1f2b',2.4);
      q.l('M34 88 L42 66',4.4);q.e(43,62,5.4,6,'#555c66',2.4);q.e(31,88,5.4,5.4,'#f0c08f');
      q.p('M58 70 l11 2 l-2 9 l-11 -2Z',RED,1.8);q.t(MGI18N.t('clay.winged'),62.6,75.6,6,'#fff',.18);},
    // 風紀股長：已經把你的名字記下來了。
    assassin:(q,c,s)=>{const L=s?4:0;q.p('M34 100 H46 V114 H32Z',NAVY);q.p('M50 '+(100-L)+' H62 L64 '+(114-L)+' H50Z',NAVY);
      for(const k of [-1,1]){q.g.save();q.g.translate(48+k*31,82);q.g.rotate(k*.34);q.p('M-4.5 6 V-58 H4.5 V6Z','#ffd76a',2.4);for(let i=0;i<9;i++)q.l('M-4.5 '+(-54+i*6)+' h'+(i%2?3:5),1.3);q.g.restore();}
      q.p('M29 66 Q48 56 67 66 L69 102 H27Z','#fff');q.l('M48 62 V102',1.8);q.e(48,76,1.4,1.4,INK,0);q.e(48,88,1.4,1.4,INK,0);q.p('M41 61 L48 68 L55 61',NAVY,2.4);
      for(const k of [-1,1]){q.l('M'+(48+k*18)+' 68 Q'+(48+k*32)+' 70 '+(48+k*31)+' 80',10);q.l('M'+(48+k*18)+' 68 Q'+(48+k*32)+' 70 '+(48+k*31)+' 80',5.4,'#fff');q.e(48+k*31,83,5.4,5.4,'#f6cfa4');}
      q.p('M14 68 l14 -3 l3 11 l-14 4Z',RED,2);q.t(MGI18N.t('clay.assassin'),22.5,72.6,7.6,'#fff',-.2);
      q.p('M27 36 Q27 62 48 62 Q69 62 69 36Z','#f6cfa4');q.p('M22 46 Q17 10 48 10 Q79 10 74 46 L68 46 V35 H28 V46Z','#2b2430');q.l('M34 18 Q42 13 52 14',3,'#7b6a86');
      if(c)q.l('M33 42 l9 7 M42 42 l-9 7 M54 42 l9 7 M63 42 l-9 7',3);else{q.p('M29 40 H46 V50 H31Z M50 40 H67 L65 50 H50Z','#e9f6ff',2.6);q.l('M46 43 H50',2.6);q.l('M32 48 L38 41 M53 48 L59 41',2.6,'#8ecbf0');}
      q.l('M42 56 H54',2.6);},
    // 美術教室石膏像：畫了三年還是沒人畫得像。
    'stone-hands':(q,c)=>{const G='#c9c3b4',L='#f1ede2';
      q.p('M18 100 H78 V114 H14Z','#8b6a4e');q.p('M30 92 H66 L70 102 H26Z',G);q.t(MGI18N.t('clay.stone-hands'),48,107.4,8,'#fff4c8');
      q.p('M10 92 Q8 66 32 62 L64 62 Q88 66 86 92 Q48 100 10 92Z',L);q.f('M70 66 Q84 70 83 90 L70 93Z',G);
      q.p('M38 50 H58 V66 Q48 74 38 66Z',G);
      q.p('M28 32 Q26 58 48 60 Q70 58 68 32 Q66 16 48 16 Q30 16 28 32Z',L);
      for(const [x,y,r] of [[27,28,8],[31,17,8],[42,11,8],[54,11,8],[65,17,8],[69,28,8]]){q.e(x,y,r,r*.92,L);q.l('M'+(x-3)+' '+y+' q3 -4 6 0',1.8,'#8f897b');}
      q.e(38.5,37,6,5,'#fff',2.4);q.e(57.5,37,6,5,'#fff',2.4);q.l('M30 30 L44 32 M66 30 L52 32',3.2);if(c)q.l('M34 34 l9 6 M43 34 l-9 6 M53 34 l9 6 M62 34 l-9 6',2.6);
      q.p('M48 36 L43 48 H52Z',G,2);q.l('M41 53 Q48 '+(c?50:55)+' 55 53',2.6);q.l('M62 20 l-5 7 l5 4 l-4 7',1.8,'#6d6759');
      q.p('M48 91 Q32 81 34 74 Q38 67 48 74 Q58 67 62 74 Q64 81 48 91Z',RED,2.6);q.l('M39 75 q2 -2 4 -1',2,'#ffb0a6');},
    // 石膏手：平常護在胸前，舉起來就要小心頭頂。
    'plaster-hand':(q)=>{const L='#f1ede2',G='#c9c3b4';
      q.p('M32 92 H66 L70 114 H28Z',G);q.p('M24 60 Q24 46 34 46 H66 Q76 48 76 62 L72 90 Q70 98 60 98 H38 Q28 98 26 88Z',L);
      for(const [x,h] of [[25,20],[38,10],[51,12],[64,22]])q.p('M'+x+' 56 V'+(h+6)+' Q'+(x+6)+' '+(h-4)+' '+(x+12)+' '+(h+6)+' V56Z',L);
      q.p('M26 74 Q10 68 8 54 Q12 44 20 50 Q24 58 32 62Z',L);q.l('M36 66 Q48 74 64 66 M40 78 Q50 84 62 78',2,'#8f897b');},
    // 視聽教室老電視：遙控器十年前就不見了。
    'eye-cube':(q,c)=>tv(q,c,false),
    'eye-cube-open':(q,c)=>tv(q,c,true),
    // 校慶吉祥物：頭套很硬，拉鍊在背後。
    'mask-statue':(q,c,s)=>{const L=s?4:0;q.p('M26 98 H46 V114 H20Z',ORANGE);q.p('M50 '+(98-L)+' H70 L76 '+(114-L)+' H50Z',ORANGE);
      q.p('M20 78 Q4 74 6 94 Q14 100 24 92Z',YELLOW);q.p('M76 78 Q92 74 90 94 Q82 100 72 92Z',YELLOW);
      q.p('M22 74 Q48 62 74 74 L76 102 Q48 110 20 102Z',YELLOW);q.p('M24 72 L36 68 L74 98 L68 106Z',RED,2.4);q.t(MGI18N.t('clay.mask-statue'),51,87.4,9.4,'#fff',.66);
      q.p('M40 10 Q36 -2 46 2 Q48 -6 54 2 Q62 0 57 11Z',RED,2.6);
      q.p('M8 44 Q6 8 48 8 Q90 8 88 44 Q88 78 48 78 Q8 78 8 44Z',YELLOW);q.l('M18 30 Q24 17 38 14',3.6,'#fff2b0');
      q.e(21,54,7,4.6,'#ff9c7a',0);q.e(75,54,7,4.6,'#ff9c7a',0);
      if(c)q.l('M26 32 l14 13 M40 32 l-14 13 M56 32 l14 13 M70 32 l-14 13',4);else for(const x of [32,64]){q.e(x,38,10,12,'#fff');q.e(x+(x<48?2:-2),40,5.4,7,INK,0);q.e(x-1,36,2,2.4,'#fff',0);}
      if(!c)q.l('M20 23 L40 28 M76 23 L56 28',4.4);
      q.p('M36 52 Q48 44 60 52 Q58 62 48 63 Q38 62 36 52Z',ORANGE,2.6);q.l('M38 54 Q48 58 58 54',2.2);},
    'mask-statue-open':(q)=>{q.p('M26 98 H46 V114 H20Z',ORANGE);q.p('M50 98 H70 L76 114 H50Z',ORANGE);
      q.p('M20 78 Q4 74 6 94 Q14 100 24 92Z',YELLOW);q.p('M76 78 Q92 74 90 94 Q82 100 72 92Z',YELLOW);
      q.p('M22 74 Q48 62 74 74 L76 102 Q48 110 20 102Z',YELLOW);
      q.p('M40 10 Q36 -2 46 2 Q48 -6 54 2 Q62 0 57 11Z',RED,2.6);
      q.p('M8 44 Q6 8 48 8 Q90 8 88 44 Q88 78 48 78 Q8 78 8 44Z',YELLOW);q.l('M18 30 Q24 17 38 14',3.6,'#fff2b0');
      q.p('M48 34 Q36 62 42 100 H54 Q60 62 48 34Z','#5b2f36');q.p('M41 66 Q48 60 55 66 L54 96 H42Z','#f6cfa4',2);q.l('M44 74 h8 M44 82 h8',2,'#c9925f');
      for(let i=0;i<8;i++){const y=42+i*7,w=3+Math.sin(i/7*Math.PI)*5;q.l('M'+(48-w-3)+' '+y+' h4 M'+(48+w-1)+' '+(y+3)+' h4',2.2,STEEL);}
      q.p('M45 30 h6 v9 h-6Z',STEEL,2);
      star(q,14,8,6);star(q,48,-6,6);star(q,82,8,6);},
    // 福利社剉冰：夏天排隊排到操場，冬天沒人理他。
    'snow-cone':(q,c,s)=>{const L=s?3:0;q.p('M30 104 h13 v10 h-16Z',NAVY);q.p('M53 '+(104-L)+' h13 l3 10 h-16Z',NAVY);
      q.l('M14 74 Q2 80 6 92',9);q.l('M14 74 Q2 80 6 92',4.4,'#eafaff');q.l('M82 74 Q94 80 90 92',9);q.l('M82 74 Q94 80 90 92',4.4,'#eafaff');q.e(6,94,6,6,'#eafaff');q.e(90,94,6,6,'#eafaff');
      iceTop(q);q.p('M20 40 Q30 26 48 24 Q66 26 76 40 Q70 48 62 42 Q56 52 48 44 Q40 52 34 42 Q26 48 20 40Z',RED,2.6);
      q.e(48,14,7.5,7.5,'#b3202c');q.l('M48 8 Q50 0 58 -2',2.6);q.e(45.6,11.6,2,2,'#ffc2c2',0);
      q.face(48,60,c,{gap:13,r:7.2,my:14,mw:9,teeth:!c});
      bowl(q);q.t(MGI18N.t('clay.snow-cone'),48,95.4,11,RED);},
    'snow-cone-open':(q)=>{q.p('M30 104 h13 v10 h-16Z',NAVY);q.p('M53 104 h13 l3 10 h-16Z',NAVY);
      q.l('M14 74 Q2 80 6 92',9);q.l('M14 74 Q2 80 6 92',4.4,'#eafaff');q.l('M82 74 Q94 80 90 92',9);q.l('M82 74 Q94 80 90 92',4.4,'#eafaff');
      iceTop(q);q.p('M20 40 Q30 26 48 24 Q66 26 76 40 Q70 48 62 42 Q56 52 48 44 Q40 52 34 42 Q26 48 20 40Z',RED,2.6);
      q.p('M34 58 Q48 48 62 58 Q66 72 58 78 Q48 82 38 78 Q30 72 34 58Z','#7d4a2c',2.6);for(const [x,y] of [[42,62],[52,60],[58,68],[46,71],[38,69],[53,75]])q.e(x,y,3.4,2.8,'#a3202a',1.6);
      bowl(q);star(q,14,18,6);star(q,48,2,6);star(q,82,18,6);},
    // 縮成一顆的樣子：只看得到冰、糖漿和氣到轉圈的眼睛。
    'snow-ball':(q)=>{q.e(48,70,40,40,'#eafaff');q.p('M12 58 Q22 30 48 30 Q74 30 84 58 Q72 66 62 56 Q54 68 46 56 Q36 68 28 57 Q20 64 12 58Z',RED,2.6);q.l('M20 88 Q34 104 56 102 M70 90 l8 -8',3,'#9fd6ef');q.face(48,78,false,{gap:12,r:6.4,my:12});},
    // 沒收箱：進去的東西，學期末再說。
    'mimic-box-sleep':(q)=>{boxBody(q,0);q.t(MGI18N.t('clay.mimic-box'),48,86,13,RED);q.p('M42 62 h12 v12 h-12Z',YELLOW,2.4);q.e(48,68,2,2.6,INK,0);},
    'mimic-box':(q,c)=>{boxBody(q,6);q.p('M10 60 H86 V68 H10Z','#4a1420',2);for(let i=0;i<8;i++)q.p('M'+(12+i*9.4)+' 60 h7 l-3.5 9Z','#fff',1.8);
      q.face(48,44,c,{gap:16,r:8,mouth:false});q.t(MGI18N.t('clay.mimic-box'),48,90,12,RED);},
    'mimic-box-open':(q)=>{boxBody(q,26);q.p('M10 40 H86 V70 Q48 78 10 70Z','#4a1420',2.6);for(let i=0;i<8;i++){q.p('M'+(12+i*9.4)+' 40 h7 l-3.5 9Z','#fff',1.8);}
      q.p('M36 58 Q48 52 60 58 L64 98 Q62 112 48 112 Q34 112 32 98Z',PINK);q.l('M48 64 V100',2.6,'#b3426c');q.face(48,22,true,{gap:16,r:8,mouth:false});},
    // 忘記蒸的便當：從冷凍庫直接來上學。
    'frozen-lunch':(q,c,s)=>{lunch(q,c,s);q.p('M6 34 L20 20 L46 24 L70 16 L92 32 L90 78 L94 98 L74 108 L46 104 L20 110 L4 96 L10 64Z','rgba(150,214,246,.42)',3);
      q.l('M18 34 L30 52 M76 28 L64 44 M16 84 L28 76 M82 84 L70 94',3,'#fff');q.p('M14 108 l6 10 l5 -9Z M70 107 l5 11 l6 -11Z','#dff6ff',2);},
    'frozen-lunch-open':(q)=>{q.p('M26 104 h14 v10 h-17Z',INK,1);q.p('M56 104 h14 l3 10 h-17Z',INK,1);
      q.p('M10 44 H86 L80 100 Q48 108 16 100Z','#dfe7eb');q.p('M8 40 H88 V50 H8Z','#c3ced4');
      q.p('M12 42 Q20 26 32 34 Q40 22 50 32 Q62 22 68 34 Q80 28 84 42Z','#fffdf0',2.6);q.p('M58 40 Q56 24 72 24 Q86 28 82 40Z','#c9803f',2.6);q.p('M12 41 Q14 30 26 32 Q34 36 32 42Z',GREEN,2.4);
      q.e(48,66,18,18,'#c98f5a');q.e(48,66,12,12,'#fff',2);q.e(48,66,7,7,'#f6b13a',2);
      q.l('M18 16 q-6 -8 0 -15 M48 12 q-6 -7 0 -13 M78 16 q-6 -8 0 -15',4.4,'#fff');q.l('M18 16 q-6 -8 0 -15 M48 12 q-6 -7 0 -13 M78 16 q-6 -8 0 -15',1.8);q.t(MGI18N.t('clay.frozen-lunch-open'),48,94,9,RED);}
  };
  function iceTop(q) {q.p('M12 82 Q4 66 16 58 Q12 44 26 40 Q28 24 48 22 Q68 24 70 40 Q84 44 80 58 Q92 66 84 82Z','#eafaff');q.l('M20 66 q3 -5 8 -4 M74 52 q-3 -5 -8 -3',2.4,'#9fd6ef');}
  function bowl(q) {q.p('M8 80 H88 L78 104 Q48 112 18 104Z','#3b8fd0');q.p('M8 80 H88 V87 H8Z','#fff',2.4);}
  function boxBody(q,gap) {
    q.p('M10 '+(58)+' H86 V108 H10Z','#c98f4f');q.p('M8 '+(56-gap)+' L16 '+(30-gap)+' H80 L88 '+(56-gap)+'Z','#b9824a');q.p('M8 '+(54-gap)+' H88 V'+(61-gap)+' H8Z','#8b5a2e',2.6);
    q.l('M14 100 H40 M62 100 H82',1.8,'#8b5a2e');q.p('M66 '+(36-gap)+' l14 -2 l2 10 l-14 2Z','#fff4c8',1.8);q.t(MGI18N.t('clay.boxBody'),74,40-gap,5,RED,-.12);
  }
  function lunch(q,c,s) {
    const L=s?3:0;q.p('M26 104 h14 v10 h-17Z',INK,1);q.p('M56 '+(104-L)+' h14 l3 10 h-17Z',INK,1);
    q.p('M12 36 H84 L80 100 Q48 108 16 100Z','#dfe7eb');q.p('M10 30 Q48 20 86 30 V42 H10Z','#c3ced4');q.p('M30 20 h36 v8 h-36Z','#b7c3cb',2.2);
    q.l('M20 50 L23 92',3.4,'#fff');q.face(48,60,c,{gap:14,r:7.6,my:15,mw:9,mood:.6});q.t(MGI18N.t('clay.lunch'),48,92,9.4,NAVY);
  }
  function tv(q,c,open) {
    q.l('M40 26 L24 2 M56 26 L74 4',3.4);q.e(24,2,3.4,3.4,RED,2);q.e(74,4,3.4,3.4,RED,2);
    q.p('M16 104 H30 L26 114 H14Z','#5a3c26');q.p('M66 104 H80 L82 114 H70Z','#5a3c26');
    q.p('M6 32 Q6 25 14 25 H82 Q90 25 90 32 V98 Q90 105 82 105 H14 Q6 105 6 98Z','#a9713f');q.l('M12 34 H84',2.4,'#d09a63');
    q.p('M13 40 Q42 34 70 40 Q74 66 70 92 Q42 98 13 92 Q9 66 13 40Z',open?'#fff4c8':'#4f6a63');
    q.e(80,46,4.6,4.6,CREAM,2);q.e(80,60,4.6,4.6,CREAM,2);q.l('M76 74 H84 M76 80 H84 M76 86 H84',2);
    if(open){q.p('M16 66 Q42 34 68 66 Q42 98 16 66Z','#fff');q.e(42,66,14,14,RED);q.e(42,66,6.4,6.4,INK,0);q.e(37,60,3,3,'#fff',0);q.l('M18 58 l6 3 M66 58 l-6 3 M24 82 l5 -5 M60 82 l-5 -5',1.8,RED);}
    else {for(let i=0;i<7;i++)q.l('M16 '+(44+i*7.4)+' h'+(i%2?50:46),1.6,'#86a89d');
      if(c)q.l('M26 56 l12 12 M38 56 l-12 12 M46 56 l12 12 M58 56 l-12 12',4,'#fff');else{q.l('M20 66 Q42 80 64 66',5,INK);q.l('M26 72 l-4 7 M36 75 l-2 8 M48 75 l2 8 M58 72 l4 7',3.4,INK);}}
    q.p('M10 97 h22 v8 h-22Z','#fff4c8',1.8);q.t(MGI18N.t('clay.tv'),21,101,6.6,RED);
  }
  function bucket(q,c,s,o) {
    const up=s?3:0;q.p('M27 104 h14 v10 h-17Z',INK,1);q.p('M55 104 h14 l3 10 h-17Z',INK,1);
    q.l('M12 60 Q2 74 12 86',9);q.l('M12 60 Q2 74 12 86',4.4,o.body);q.e(13,88,5.6,5.6,'#f3c79c');
    q.l('M82 62 Q95 56 90 '+(44-up),9);q.l('M82 62 Q95 56 90 '+(44-up),4.4,o.body);q.l('M89 '+(48-up)+' V'+(14-up),4.6);q.l('M89 '+(48-up)+' V'+(16-up),2,'#dfe7eb');q.p('M76 '+(6-up)+' H96 Q95 '+(20-up)+' 86 '+(20-up)+' Q77 '+(19-up)+' 76 '+(6-up)+'Z','#dfe7eb',2.6);
    if(o.ice){q.p('M24 36 L20 16 L38 11 L42 32Z','#e6f8ff');q.p('M42 34 L46 7 L63 14 L58 36Z','#bfe9ff');q.p('M58 36 L66 20 L78 28 L72 40Z','#e6f8ff');q.l('M26 20 L34 17 M49 13 L57 16',2.4,'#fff');}
    else{q.l('M30 16 q-7 -7 0 -13 M48 12 q-7 -6 0 -12 M66 16 q-7 -7 0 -13',4,'#fff');q.l('M30 16 q-7 -7 0 -13 M48 12 q-7 -6 0 -12 M66 16 q-7 -7 0 -13',1.6);q.e(30,31,11,10,'#b98f79');q.e(50,27,12,11,'#c79c85');q.e(69,32,10,9,'#b98f79');q.l('M44 21 q4 -4 8 -2',2.4,'#f1d9cb');}
    q.p('M10 40 Q48 27 86 40 Q87 49 80 50 H16 Q9 49 10 40Z',o.liquid);
    q.p('M10 44 Q48 56 86 44 L80 104 Q48 113 16 104Z',o.body);q.l('M19 56 L23 96',4,'#fff');
    q.p('M8 40 Q48 56 88 40 V47 Q48 63 8 47Z',o.band,2.6);
    q.face(48,68,c,{gap:14,r:8,my:0,mouth:false,mood:o.ice?-.2:1.1});
    if(c)q.e(48,82,5,5,INK,0);else q.p('M35 78 Q48 83 61 78 Q59 90 48 90 Q37 90 35 78Z','#7c1d27',2.6);
    if(!c&&!o.ice)q.f('M38 80 l4 5 l5 -4 l5 4 l6 -5 Q48 84 38 80Z','#fff');
    q.p('M27 92 H69 V104 Q48 108 27 104Z','#fff4c8',2.2);q.t(o.label,48,98.6,11,o.ice?'#2f6b2c':RED);
  }
  // 老師：52×68，手上那根是教鞭，不是打人的。
  function paintTeacher(g,pose) {
    const q=pen(g),c=pose==='hurt'||pose==='stun';
    g.save();if(pose==='windup'){g.translate(26,68);g.scale(1.06,.92);g.translate(-26,-68);}if(pose==='active'){g.translate(26,68);g.scale(.95,1.06);g.translate(-26,-68);}if(c){g.translate(26,60);g.rotate(.12);g.translate(-26,-60);}
    q.p('M18 58 H25 V66 H16Z M28 58 H35 L37 66 H28Z','#f3c79c',1.6);q.p('M15 64 h10 v4 h-11Z M28 64 h9 l1 4 h-10Z',RED,1.4);
    q.p('M13 38 Q26 32 39 38 L42 61 Q26 65 10 61Z','#c0417a',1.8);q.f('M18 46 a1.6 1.6 0 1 0 .1 0 M30 50 a1.6 1.6 0 1 0 .1 0 M22 56 a1.6 1.6 0 1 0 .1 0 M35 57 a1.4 1.4 0 1 0 .1 0','#ffd2e2');
    const up=pose==='windup'||pose==='active';
    q.l('M38 41 L'+(up?'46 33':'46 46'),6);q.l('M38 41 L'+(up?'46 33':'46 46'),3,'#c0417a');q.l(up?'M46 33 L51 10':'M46 46 L51 24',2.6);q.l(up?'M46 33 L51 10':'M46 46 L51 24',1.2,'#e8c07a');q.e(46,up?33:46,2.8,2.8,'#f3c79c',1.6);
    q.l('M14 41 L6 50',6);q.l('M14 41 L6 50',3,'#c0417a');q.p('M1 47 L11 45 L12.5 56 L2.5 58Z','#3b6f4d',1.6);q.t(MGI18N.t('clay.paintTeacher'),7,51.6,4.4,'#fff',-.18);
    q.p('M10 24 Q9 38 26 38 Q43 38 42 24 Q42 14 26 14 Q10 14 10 24Z','#f7d2a8',1.8);
    q.p('M8 30 Q2 27 5 21 Q1 14 8 11 Q9 4 17 5 Q22 0 28 3 Q36 0 39 7 Q47 8 46 15 Q51 21 46 26 Q47 31 43 31 L41 22 Q34 20 31 15 Q22 22 12 21Z','#3b2b33',1.8);q.l('M12 11 q4 -3 8 -1 M27 7 q5 -2 8 2',1.4,'#8a6f7c');
    if(c)q.l('M15 24 l6 5 M21 24 l-6 5 M31 24 l6 5 M37 24 l-6 5',1.8);
    else{q.p('M12 23.5 H24 L22.5 31 H14.5Z M28 23.5 H40 L37.5 31 H29.5Z','#e9f6ff',1.8);q.l('M24 25 H28',1.6);q.l('M13 20.5 L22 23 M39 20.5 L30 23',1.7);q.e(19.5,27.4,1.5,1.7,INK,0);q.e(32.5,27.4,1.5,1.7,INK,0);}
    if(up)q.p('M20 33 Q26 31.5 32 33 Q31 37.6 26 37.6 Q21 37.6 20 33Z','#8d1f2b',1.4);else q.l('M22 35 q4 -2 8 0',1.8,RED);
    if(pose==='stun'){star(q,10,3,4);star(q,26,0,4);star(q,43,3,4);}
    g.restore();
  }
  const teacherCache={};
  function teacher(animation='idle',flash=false) {
    if(!supported)return null;
    const pose=['windup','active','hurt','stun'].includes(animation)?animation:'idle',key=pose+(flash?'!':'');if(teacherCache[key])return teacherCache[key];
    // 四周留 6 單位給紙邊，縮進原本 52×68 的位置，碰撞和字的位置不變。
    const T=6,P=5,canvas=sheet(52*T,68*T),g=canvas.getContext('2d');g.scale(T,T);g.translate(26,68);g.scale(42/52,58/68);g.translate(-26,-68-P);paintTeacher(g,pose);halftone(g,0,30*T,52*T,38*T);
    const image=dieCut(canvas,1.7*T,.7*T);teacherCache[key]=flash?whiten(image):image;return teacherCache[key];
  }

  const EDGE=13;
  const monsterCache={},tintedCache=new WeakMap();
  const monsterIds=Object.keys(painters).concat(Object.keys(bosses));
  const sizes={'jelly-slime':[50,46],pudding:[54,54],'gummy-bear':[50,54],'marshmallow-rabbit':[46,54],'marshmallow-fairy':[52,48],'pop-candy':[50,52],'soda-bubble':[48,54],'macaron-knight':[50,50],'donut-spinner':[52,52],'mushroom-hopper':[52,54],'hedgehog-ball':[54,52],dandelion:[52,50],'moss-rock':[52,50],'firefly-lantern':[48,54],'little-cloud':[54,48]};
  function monsterFrames(id) {
    if(monsterCache[id])return monsterCache[id];
    if(!supported||!monsterIds.includes(id))return null;
    const big=Object.prototype.hasOwnProperty.call(bosses,id),paint=big?bosses[id]:painters[id],h=big?126:96,foot=big?115:88,scale=big?4:2;
    const make=(pose,step=0)=>{
      const canvas=sheet((96+EDGE*2)*scale,(h+EDGE*2)*scale),g=canvas.getContext('2d'),closed=pose==='hurt'||pose==='stun';
      let sx=1,sy=1,tilt=0,dx=0;
      if(pose==='run'){sx=1.03;sy=.97;tilt=step?5:-5;}
      if(pose==='windup'){sx=1.08;sy=.90;}
      if(pose==='active'){sx=.93;sy=1.08;tilt=-3;}
      if(closed){sx=1.02;sy=.95;tilt=9;dx=2;}
      if(pose==='recovery'){const t=step/4;sx=1.08-.15*t;sy=.90+.18*t;}
      // 四周多留 EDGE，紙邊、搖晃和星星才不會被切掉。
      g.scale(scale,scale);g.translate(48+EDGE+dx,foot+EDGE);g.rotate(tilt*(big?.5:1)*Math.PI/180);g.scale(sx*.9,sy*.9);g.translate(-48,-foot);
      const q=pen(g);paint(q,closed,pose==='run'?step:0);
      if(pose==='stun')for(let i=0;i<3;i++)star(q,28+i*20,8+(i%2)*4,7);
      halftone(g,(EDGE+4)*scale,(EDGE+8)*scale,86*scale,(foot-6)*scale);
      return dieCut(canvas,(big?2.6:3.2)*scale,(big?1.1:1.5)*scale);
    };
    const frames={idle:make('idle'),run:[make('run',0),make('run',1)],windup:make('windup'),active:make('active'),recovery:Array.from({length:5},(_,i)=>make('recovery',i)),hurt:make('hurt'),stun:make('stun')};
    monsterCache[id]=frames;return frames;
  }
  function drawMonster(g,id,options={}) {
    let name=options.animation||'run';if(name==='dodge')name='run';const frames=monsterFrames(id);if(!frames)return false;
    let list=frames[name]||frames.idle,index=name==='run'?Math.floor((options.elapsed||0)/.18)%2:name==='recovery'?Math.round(4*clamp((options.phaseElapsed||0)/Math.max(.15,options.phaseDuration||.15))):0;
    if(!Array.isArray(list))list=[list];let image=list[index]||frames.idle;
    if(options.tint){let map=tintedCache.get(image);if(!map){map={};tintedCache.set(image,map);}if(!map[options.tint]){const tint=sheet(image.width,image.height),tg=tint.getContext('2d');tg.drawImage(image,0,0);tg.globalCompositeOperation='source-atop';tg.globalAlpha=/^#f{3,6}$/i.test(options.tint)?.9:.62;tg.fillStyle=options.tint;tg.fillRect(0,0,tint.width,tint.height);map[options.tint]=tint;}image=map[options.tint];}
    const big=Object.prototype.hasOwnProperty.call(bosses,id),scale=!big&&Number.isFinite(options.displayScale)?options.displayScale:1,size=big?[96,126]:sizes[id],w=size[0]*scale,h=size[1]*scale,ex=EDGE*w/96,ey=EDGE*h/(big?126:96),x=-w/2-ex,y=-h*.92-ey,dw=w+ex*2,dh=h+ey*2;
    g.save();g.imageSmoothingEnabled=true;if(name==='idle')g.scale(1,1+.025*Math.sin((options.elapsed||0)*Math.PI*2/.8));g.drawImage(image,x,y,dw,dh);
    if(options.flash){g.globalCompositeOperation='lighter';g.globalAlpha=.72;g.drawImage(frames.hurt,x,y,dw,dh);}g.restore();return true;
  }
  const api=Object.freeze({drawPlayer,drawMonster,teacher,poses:Object.freeze(['idle','run','windup','active','recovery','hurt','stun'])});
  root.SurvivorClay=api;root.Survivor=root.Survivor||{};root.Survivor.render=root.Survivor.render||{};root.Survivor.render.clay=api;
})(globalThis);
