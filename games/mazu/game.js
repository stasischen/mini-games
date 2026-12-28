'use strict';
const menu=$('section'),go=$('#go'),quit=$('#quit'),pause=$('#pause'),shield=$('#shield');
const saveKey='mazu.best.v1', clamp=x=>Math.max(-1,Math.min(1,x));
let state='home',leg=1,n=5,power=1,charge=0,ward=0,best=0,points=0,offline=false;
let time=0,x=0,target=0,rows=[],shots=[],sparks=[],note='',ttl=0,fire=0,drag=null,keys=new Set();
function readBest(){
  try{
    const stored=Number(localStorage.getItem(saveKey));
    if(Number.isSafeInteger(stored)&&stored>best)best=stored;
  }catch{offline=true}
}
function showBest(){
  $('#best').textContent=offline?tr('saved'):tr('best',{n:best});
}
readBest();
window.addEventListener('storage',e=>{
  if(e.key===saveKey){readBest();showBest()}
});
function panel(mode){
  state=mode;
  const home=mode==='home',playing=mode==='play',paused=mode==='pause',win=mode==='win';
  pause.hidden=shield.hidden=!playing;
  menu.hidden=playing;
  $('a').hidden=!home;
  $('#language').hidden=!home||MGI18N.languages().length<2||MGI18N.lang==='qps';
  keys.clear();drag=null;
  if(playing)return;
  $('h2').textContent=home?'':tr(mode);
  $('#guide').textContent=home||paused?tr('guide'):tr('result',{n:leg,s:points});
  $('#hint').textContent=home||paused?tr('hint'):tr('count',{n});
  $('#tip').textContent=home||paused?tr('shieldHint'):'';
  go.textContent=tr(home?'start':paused?'resume':win?'next':'retry');
  quit.hidden=home;
  showBest();
}
function gate(kind,value){return {kind,value}}
function start(level){
  leg=level;n=5;power=1;charge=ward=points=time=x=target=fire=0;
  rows=[];shots=[];sparks=[];
  const factor=1+.13*(level-1);
  for(let i=0;i<10;i++){
    const row={age:-i*3.5};
    if(i===9||i%2){
      row.big=i===9;
      row.side=Math.random()<.5?-1:1;
      row.hp=row.max=Math.ceil((row.big?78:10+i*3)*factor);
    }else{
      const a=gate('join',i?12+Math.floor(Math.random()*16):20);
      const b=i===0?gate('gift',-6):i===2?gate('boost',.6):i===4?gate('double',2):
        [gate('rice',.5),gate('gift',-12),gate('boost',.6)][Math.floor(Math.random()*3)];
      row.gates=Math.random()<.5?[a,b]:[b,a];
    }
    rows.push(row);
  }
  notify(tr('notice'));panel('play');
}
go.onclick=()=>state==='pause'?panel('play'):start(state==='win'?leg+1:state==='loss'?leg:1);
quit.onclick=()=>{time=0;panel('home')};
pause.onclick=()=>panel('pause');
function protect(){
  if(state==='play'&&charge>=100&&!ward){charge=0;ward=4;notify(tr('active'))}
}
shield.onclick=protect;
document.addEventListener('visibilitychange',()=>{if(document.hidden&&state==='play')panel('pause')});
window.onblur=()=>{if(state==='play')panel('pause')};
window.onkeydown=e=>{
  if(e.key==='Escape'&&!e.repeat&&['play','pause'].includes(state))panel(state==='play'?'pause':'play');
  if(state!=='play')return;
  if(e.code==='Space'){e.preventDefault();protect()}
  keys.add(e.key);
};
window.onkeyup=e=>keys.delete(e.key);
function steer(e){
  const r=c.canvas.getBoundingClientRect();
  target=clamp(((e.clientX-r.left)/r.width-.5)*3.4);
}
c.canvas.onpointerdown=e=>{
  if(state!=='play')return;
  c.canvas.setPointerCapture(e.pointerId);drag=e.pointerId;steer(e);
};
c.canvas.onpointermove=e=>{if(drag===e.pointerId)steer(e)};
c.canvas.onlostpointercapture=()=>drag=null;
function notify(text){note=text;ttl=1.2}
function burst(px,py){
  for(let i=0;i<28;i++)sparks.push({px,py,u:Math.random()*340-170,v:Math.random()*320-220,t:.55});
}
function finish(won){
  if(won){points+=n*10;burst(120,300);burst(300,330)}
  readBest();
  if(points>best){
    best=points;
    try{localStorage.setItem(saveKey,String(best))}catch{offline=true}
  }
  panel(won?'win':'loss');
}
function pass(r){
  let before=n;
  if(r.gates){
    const g=r.gates[x<0?0:1];
    if(g.kind==='boost')power+=g.value;
    else if(g.kind==='double')n*=2;
    else if(g.kind==='rice')n+=Math.ceil(n*.5);
    else n+=g.value;
    notify(tr(g.kind)+' '+(g.kind==='boost'?'+60%':(n>=before?'+':'')+(n-before)));
    burst(210+x*110,528);
  }else if(r.hp>0){
    if(!ward)n-=r.big?Math.ceil(r.hp*1.4):Math.ceil(r.hp*.8);
    notify(ward?tr('active'):String(n-before));
    burst(210+x*110,590);
  }
  if(n<=0){n=0;finish(false)}
}
function step(dt){
  time+=dt;ttl-=dt;ward=Math.max(0,ward-dt);
  target=clamp(target+dt*2.8*(Number(keys.has('ArrowRight'))-Number(keys.has('ArrowLeft'))));
  x+=clamp((target-x)*6)*Math.min(dt*5,.16);
  for(const r of rows){
    r.age+=dt;
    r.k=Math.min(1,Math.max(0,r.age/4.8));
    r.y=205+345*r.k*r.k;
    r.s=depth(r.k);
    r.x=r.big?.83*Math.sin(r.age*1.7):r.side;
    if(!r.gates&&r.hp>0&&!r.warned&&r.age>=1.3){notify(tr(r.big?'boss':'warning'));r.warned=true}
  }
  shots=shots.filter(b=>(b.age+=dt)<.22);
  const r=rows[0];
  if(!r){if(time>38.5)finish(true);return}
  fire-=dt;
  if(fire<=0){
    fire=.135;
    const aim=x;
    const tx=r.gates?(aim<0?-1:1)*104*(.36+.64*r.k):aim*110*r.s;
    shots.push({aim,tx,age:0,to:r.y-20});
    if(r.gates){
      const g=r.gates[aim<0?0:1];
      if(g.kind==='gift'&&Math.abs(aim)>.22)g.value+=2;
    }else if(r.hp>0&&Math.abs(aim-r.x)<(r.big?.62:.53)){
      r.hp-=power*(1+Math.min(n,140)/38)*(ward?2:1);
      charge=Math.min(100,charge+5);
      if(r.hp<=0){points+=r.big?500:100;burst(210+r.x*r.s*110,r.y-23)}
    }
  }
  if(r.age>=4.8){rows.shift();pass(r)}
}
function drawRow(r){
  if(r.age<0)return;
  const s=.36+.64*r.k;
  if(r.gates){
    r.gates.forEach((g,i)=>{
      const px=210+(i?1:-1)*104*s;
      at(px,r.y,s,()=>{
        const bad=g.value<0;
        rect(-95,-89,190,89,ink);
        rect(-92,-86,184,83,bad?'#bc2841':i?'#136b8a':'#087664');
        rect(-90,-85,180,4,bad?'#ff8868':gold);
        label(tr(g.kind),0,-64,20,ivory,170);
        const v=g.kind==='double'?'×2':g.kind==='boost'?'+60%':g.kind==='rice'?'+50%':(bad?'':'+')+g.value;
        label(v,0,-29,41,gold,170,4);
      });
    });
  }else if(r.hp>0){
    const px=210+r.x*110*r.s,sz=s*(r.big?1.95:1.24);
    spirit(px,r.y,sz,r.big);
    rect(px-43,r.y-75*sz-9,86,10,ink);
    rect(px-41,r.y-75*sz-7,82*r.hp/r.max,6,'#ff5361');
  }
}
function parade(home){
  const total=home?44:Math.min(108,n),cols=Math.ceil(Math.sqrt(total*1.7));
  const size=Math.min(1.18,11/cols),mid=210+(home?0:x*(144-cols*size*6));
  const base=home?406:597;
  if(!home&&ward)oval(mid,base+35,118,108,'#ffcf5466');
  for(let i=0;i<total;i++){
    const row=Math.floor(i/cols),col=i%cols;
    const dx=total<12?(i%2?1:-1)*(51+Math.floor(i/2)%2*21):
      (col-(Math.min(cols,total-row*cols)-1)/2)*20*size;
    const phase=Math.sin(time*15+i*2);
    pilgrim(mid+dx,base+(total<12?Math.floor(i/4)*26:row*17*size)+phase*2,size,phase*2,i);
  }
  at(mid,base+35+Math.sin(time*9)*2,home?1.35:.87,shrine);
}
function draw(){
  const home=state==='home';
  street(time,home?.32:Math.min(1,Math.max(0,(time-36.3)/2.2)));
  if(home){
    label(tr('name'),210,112,54,gold,366,9);
    label(tr('tag'),210,162,16,ivory,325,5);
    for(const d of [-1,1])lantern(210+161*d,181,1.48);
  }else{
    for(let i=rows.length-1;i>=0;i--)drawRow(rows[i]);
    for(const b of shots){
      const k=1-b.age/.22;
      for(let j=-1;j<=1;j++){
        const px=210+b.tx*(1-k)+(b.aim*101+j*18)*k;
        rect(px,b.to+(565-b.to)*k,3,14,gold);
      }
    }
    rect(0,0,420,76,'#32122ee8');
    label(tr('stage',{n:leg}),54,26,17,gold,91);
    label(tr('count',{n}),195,26,23,ivory,174);
    label(tr('power',{n:power.toFixed(1)}),65,56,16,ivory,112);
    rect(137,52,171,8,'#784045');rect(137,52,171*Math.min(1,time/38.5),8,gold);
    if(ttl>0)label(note,210,103,22,gold,350,6);
    shield.disabled=charge<100||ward>0;
    const caption=ward?tr('active'):tr('guard')+' '+Math.floor(charge)+'%';
    if(shield.textContent!==caption)shield.textContent=caption;
  }
  parade(home);
  if(state==='play'&&rows[0]?.gates){
    const px=210+(x<0?-1:1)*104*(.36+.64*rows[0].k);
    const y=rows[0].y+5;
    poly(gold,px-10,y,px+10,y,px,y+10);
  }
  if(!home)for(const b of sparks)rect(b.px,b.py,5,6,b.t>.25?gold:red);
}
let last=performance.now();
function frame(now){
  const dt=Math.min(.05,(now-last)/1000);last=now;
  if(state==='play')step(dt);
  if(state==='home')time+=dt;
  if(state==='play'||state==='win')sparks=sparks.filter(b=>{
    b.px+=b.u*dt;b.py+=b.v*dt;b.v+=450*dt;return (b.t-=dt)>0;
  });
  draw();requestAnimationFrame(frame);
}
panel('home');requestAnimationFrame(frame);
