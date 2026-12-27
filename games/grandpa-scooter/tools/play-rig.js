// 畫面測試的底：node tools/play-rig.js 390x844 $PWD/tools/play.js river　圖存到 OUT（沒給就是 /tmp）
const {rig}=require('./rig.js');globalThis.G_RIG=1;
(async()=>{const [w,h]=(process.argv[2]||'390x844').split('x').map(Number);const R=rig({w,h,dpr:1});{const v=R.doc.getElementById("view");v.width=w;v.height=h;}R.load();globalThis.__R=R;
let n=0;const iv=setInterval(()=>{},50);await G.ready;clearInterval(iv);if(G.bootErr){console.log(G.bootErr.stack.slice(0,900));process.exit(1)}
let on=true;{const V=G.view,a=V.r.render.bind(V.r),b=V.post.run.bind(V.post);V.r.render=(...q)=>on&&a(...q);V.post.run=(...q)=>on&&b(...q);on=false}const run=(s)=>{for(let i=0;i<s*60;i++)R.tick()};const shot=(n)=>{on=true;R.tick();on=false;R.shot((process.env.OUT||'/tmp')+'/'+n+'.png',R.doc.getElementById('over'))};
globalThis.G_go={run,shot,R};await require(process.argv[3])({run,shot,R,w,h});console.log('err',R.doc.getElementById('err').textContent,'gl',R.gl.getError());process.exit(0)})().catch(e=>{console.log(e.stack.slice(0,1200));process.exit(1)});
