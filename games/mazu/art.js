'use strict';
const $ = s => document.querySelector(s), {t:tr} = MGI18N;
const c = $('#game').getContext('2d');
c.scale(2,2);
const gold='#ffda72', ink='#37162b', red='#d93229', ivory='#fff4cd';
function rect(x,y,w,h,color){ c.fillStyle=color;c.fillRect(x,y,w,h); }
function oval(x,y,w,h,color){
  c.fillStyle=color;c.beginPath();c.ellipse(x,y,w,h,0,0,Math.PI*2);c.fill();
}
function poly(color,...v){
  c.beginPath();c.fillStyle=color;
  for(let i=0;i<v.length;i+=2)c.lineTo(v[i],v[i+1]);
  c.closePath();c.fill();
}
function label(text,x,y,size,color=ivory,max=400,line=0){
  c.textAlign='center';c.textBaseline='middle';c.font='1000 '+size+'px system-ui';
  c.lineJoin='round';c.lineWidth=line;c.strokeStyle=ink;
  if(line)c.strokeText(text,x,y,max);
  c.fillStyle=color;c.fillText(text,x,y,max);
}
function at(x,y,s,draw){
  c.save();c.translate(x,y);c.scale(s,s);draw();c.restore();
}
function lantern(x,y,s){
  at(x,y,s,()=>{
    rect(-1,-24,2,20,ink);rect(-2,10,4,14,gold);
    oval(0,0,13,14,'#9d2030');oval(0,-1,11,13,'#ff4825');oval(-2,-2,5,11,'#ff872d');
    for(const a of [-14,11])rect(-7,a,14,3,gold);
  });
}
function roof(w,y){
  for(const side of [-1,1]){
    c.save();c.scale(side,1);
    poly(ink,0,y-26,w*.33,y-26,w*.73,y-9,w,y-18,w*.9,y+2,0,y+6);
    poly('#196164',0,y-25,w*.32,y-25,w*.67,y-8,w*.94,y-13,w*.84,y-3,0,y);
    for(let i=0;i<6;i++)poly('#358881',i*w*.05,y-23,i*w*.12,y-2,i*w*.12+3,y-2);
    poly(gold,0,y-2,w*.8,y-5,w,y-19,w*.92,y-6,w*.82,y,0,y+3);
    poly('#ff9436',0,y-29,w*.26,y-29,w*.44,y-38,w*.37,y-25,0,y-23);
    c.restore();
  }
}
function temple(x,y,s){
  at(x,y,s,()=>{
    rect(-78,-65,156,65,'#872333');
    for(let i=-2;i<=2;i++){
      rect(i*31-12,-43,24,43,ink);rect(i*31-16,-50,5,50,red);
      rect(i*31-16,-48,5,4,gold);
    }
    roof(105,-50);roof(74,-76);
    rect(-22,-54,44,19,ink);label(tr('luck'),0,-44,16,gold);
    lantern(-58,-33,.85);lantern(58,-33,.85);
  });
}
function shrine(){
  oval(0,2,47,12,'#49182d77');
  for(const x of [-27,27]){
    rect(x-4,-45,8,65,ink);rect(x-2,-45,4,64,'#af542c');
    rect(x-4,12,8,6,gold);
  }
  rect(-34,-63,68,61,ink);rect(-31,-59,62,54,red);
  rect(-23,-54,46,41,'#771734');
  for(let x=-18;x<=18;x+=6)rect(x,-51,2,33,'#c53b2c');
  for(const x of [-31,26])rect(x,-58,5,52,gold);
  rect(-33,-12,66,5,gold);
  poly('#ffad3f',0,-50,17,-33,0,-16,-17,-33);
  label(tr('luck'),0,-33,20,'#a3172d');
  roof(53,-60);
  for(let i=-3;i<=3;i++)rect(i*12-1,-57,3,8,gold);
  lantern(-41,-46,.51);lantern(41,-46,.51);
  oval(0,-94,7,9,'#ff982e');oval(-2,-97,4,5,gold);
  poly(gold,0,-116,-4,-99,4,-99);
}
function pilgrim(x,y,s,step,i){
  at(x,y,s,()=>{
    oval(0,0,11,4,'#40143166');
    rect(-6,-9,5,9+step,ink);rect(2,-9,5,9-step,ink);
    rect(-10,-15,20,7,'#f09a64');
    rect(-8,-19,16,13,i%3?'#ffefcf':'#249999');
    poly('#df3028',-8,-19,-4,-19,8,-9,8,-6);
    oval(0,-21,9,8,ink);oval(0,-23,12,5,'#a71933');
    oval(0,-25,11,5,'#ff755d');oval(0,-27,8,5,'#fa3c35');
    rect(-2,-30,4,5,gold);
  });
}
function spirit(x,y,s,big){
  at(x,y,s,()=>{
    oval(0,0,32,8,'#320f3966');
    const color=big?'#ad2344':'#523471';
    poly(color,-24,-32,-44,-24,-26,-17,-35,-5,0,-10,36,-5,27,-20,44,-24,23,-37);
    oval(0,-33,31,28,ink);oval(0,-35,29,25,color);
    for(const d of [-1,1]){
      c.save();c.scale(d,1);
      poly('#ffbc53',12,-54,28,-73,25,-46);
      poly(ivory,4,-31,24,-43,18,-29,8,-27);
      poly(ivory,6,-20,14,-22,9,-11);
      c.restore();
    }
    if(big)label('◆',0,-48,15,gold);
  });
}
// Scale and position share a vanishing point at the temple.
function depth(k){return .14+.86*k*k}
function street(time,arrival=0){
  const sky=c.createLinearGradient(0,0,0,210);
  sky.addColorStop(0,'#75305e');sky.addColorStop(.55,'#fe8761');sky.addColorStop(1,'#ffe5a1');
  rect(0,0,420,215,sky);
  oval(263,125,51,51,'#ffde89');
  for(let i=0;i<11;i++)oval((i*133+time*3)%535-50,82+i%4*21,45,2,'#ffe59988');
  for(let i=0;i<2;i++)for(let j=-1;j<7;j++)
    oval(j*82,206,86,36+Math.sin(j*4+i*7)*22+i*8,i?'#794054':'#bb5260');
  rect(0,202,420,598,'#9b5350');
  poly('#da9266',179,202,241,202,510,800,-90,800);
  poly('#61344a',182,202,238,202,485,800,-65,800);
  poly('#955055',184,202,236,202,477,800,-57,800);
  for(let i=0;i<16;i++){
    const k=((time*.27+i/16)%1),s=depth(k),y=202+k*k*610;
    rect(210-252*s,y,504*s,2*s,'#67344488');
    for(const d of [-1,1])rect(210+d*187*s,y,4*s,17*s,'#ffd38299');
  }
  for(let i=0;i<9;i++){
    const k=((time*.27)% (1/9))+i/9,s=depth(k),y=202+k*k*610;
    for(const d of [-1,1])at(210+d*239*s,y,s,()=>{
      c.scale(d,1);
      const style=(i+3-Math.floor(time*.27*9)%3+(d+1))%3;
      rect(-14,-272,330,272,'#58283a');rect(-9,-266,320,145,['#bb5841','#dc8654','#467479'][style]);
      for(let n=0;n<5;n++)rect(5+n*37,-236,25,65,'#ffb356');
      rect(-6,-104,206,89,'#361b35');
      rect(-11,-110,12,110,red);rect(-14,-112,18,11,gold);
      poly('#1d434e',-43,-113,-12,-156,220,-156,220,-107);
      rect(-43,-114,250,6,'#f38c42');
      rect(-26,-239,36,77,ink);rect(-24,-237,32,73,[red,'#236362','#964565'][style]);
      c.scale(d,1);label(tr(['shop','bakery','tea'][style]),-8*d,-203,26,ivory,30);
      lantern(-32*d,-83,1.25);
    });
  }
  temple(210,207+arrival*299,.68+arrival*1.4);
}
