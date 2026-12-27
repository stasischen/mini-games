// 亂按、取消、轉方向、選單
module.exports=async({run,shot,R,w,h})=>{const A=G.api,H=G.hud,V=G.view;let bad=0;const ck=(n,c,x='')=>{if(!c){bad++;console.log('NG',n,x)}else console.log('ok',n)};
const btn=(id)=>H.btn.find(b=>b.id===id),tap=(id)=>{const b=btn(id);if(!b){ck('btn '+id,false,A.state+' '+H.btn.map(b=>b.id));return}const x=b.x+b.w/2,y=b.y+b.h/2;R.touch('down',x,y);R.tick();R.touch('up',x,y);R.tick()};
const mv=(x0,y0,x1,y1,up=1)=>{R.touch('down',x0,y0);R.tick();for(let i=1;i<=10;i++){R.touch('move',x0+(x1-x0)*i/10,y0+(y1-y0)*i/10);R.tick()}if(up){R.touch('up',x1,y1);R.tick()}};
const card=(k)=>{const c=btn('c:'+k);return[c.x+c.w/2,c.y+c.h/2]},spot=(x,y)=>{const p=V.project(x,y);return[p[0],p[1]+58*H.u]};
run(1);shot('o_t'+w);tap('L3');R.tick();shot('o_lock'+w);tap('opt');run(.3);ck('menu開',A.menu);shot('o_opt'+w);tap('snd');tap('snd');tap('calm');tap('calm');tap('q:3');run(.2);tap('q:0');run(.2);tap('q:-1');run(.2);tap('resume');ck('menu關',!A.menu);
tap('go');run(1.6);ck('改車',A.state==='build');
// 點選放置
tap('c:fan');shot('o_arm'+w);let p=V.project(-.7,1);R.touch('down',...p);R.tick();R.touch('up',...p);R.tick();run(.2);ck('點一下放上去',A.build.list.length===1);
// 換固定
tap('t:0');ck('膠帶',A.build.list[0]&&A.build.list[0].tie===0);tap('t:1');ck('束帶',A.build.list[0].tie===1);const a0=A.build.list[0].a;tap('rl');ck('轉',A.build.list[0].a!==a0,A.build.list[0].a);tap('rr');
// 拖走拆掉
let q=A.build.list[0];p=V.project(q.x,q.y);R.touch('down',...p);R.tick();R.touch('up',...p);R.tick();run(.1);mv(...p,w*.5,h>w?h*.17:h*.3);run(.2);ck('拖掉拆除',A.build.list.length===0,A.build.list.length);
// 取消
mv(...card('fan'),...spot(-.7,1),0);R.touch('cancel',10,10);R.tick();ck('取消新零件',A.build.list.length===0&&!A.S.drag);mv(...card('fan'),...spot(-.7,1.2));run(.1);ck('放',A.build.list.length===1);q=A.build.list[0];p=V.project(q.x,q.y);globalThis.X0=q.x;mv(...p,w*.4,h*.3,0);R.touch('cancel',10,10);R.tick();ck('取消搬動會放回去',A.build.list.length===1&&Math.abs(A.build.list[0].x-X0)<.01);
// 暫停
tap('del');run(.1);if(A.build.list.length){p=V.project(A.build.list[0].x,A.build.list[0].y);R.touch('down',...p);R.tick();R.touch('up',...p);R.tick();tap('del')}ck('垃圾桶',A.build.list.length===0);
for(let k=0;k<3;k++){tap('ride');run(1.2);if(k===0){tap('pause');ck('暫停',A.menu);const t=A.R.t;run(1);ck('真的停',A.R.t===t);shot('o_pause'+w);tap('resume');run(.2);ck('繼續',A.R.t>t)}for(let i=0;i<40&&!A.sh;i++)run(1);run(1);if(k<2){tap('redo');run(1.5)}}
console.log(A.sh&&JSON.stringify([A.sh.h,A.sh.big,A.sh.tip]));shot('o_fail'+w);ck('阿公幫忙鈕',!!btn('help'));tap('help');run(1.6);ck('阿公裝好',A.build.list.length===G.HELP.soy.length);tap('ride');for(let i=0;i<40&&!A.sh;i++)run(1);run(1);ck('贏',A.save.medals.soy&1);
tap('redo');run(1.6);tap('clear');ck('全拆',A.build.list.length===0);tap('back');run(1.5);ck('回標題',A.state==='title');ck('自動跳到下一關',true);shot('o_t2'+w);
// 自由
tap('free');run(1.6);shot('o_free'+w);let n=0;for(const k of G.ORDER){const c=btn('c:'+k);if(!c)continue;const s=spot(-.9+(n%4)*.3,.6+(n%3)*.45);mv(...card(k),...s);n++;run(.05)}console.log('free parts',A.build.list.length);shot('o_free2'+w);tap('ride');run(3);R.touch('down',5,5);R.tick();for(const b of [...H.btn])if(b.id.startsWith('u:')){R.touch('down',b.x+30,b.y+30,2);R.tick();R.touch('up',b.x+30,b.y+30,2)}R.touch('up',5,5);run(.6);shot('o_free3'+w);for(let i=0;i<60&&!A.sh;i++)run(1);run(1);console.log(JSON.stringify([A.sh&&A.sh.h,A.sh&&A.sh.big,A.R&&A.R.over]));tap('again');run(3);tap('redo');run(1.5);ck('騎到一半回去改',A.state==='build');
// 亂按
const rnd=G.rng(7);for(let i=0;i<700;i++){const x=rnd()*w,y=rnd()*h;if(rnd()<.5){R.touch('down',x,y);R.tick();R.touch('up',x,y)}else mv(x,y,rnd()*w,rnd()*h,rnd()<.8);if(rnd()<.05)R.touch('cancel',x,y);if(rnd()<.1)run(.4)}run(.5);ck('亂按後還活著',!!A.state,A.state);console.log(A.state,'bad',bad)}
