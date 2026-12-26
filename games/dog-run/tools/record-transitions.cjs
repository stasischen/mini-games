// node games/dog-run/tools/record-transitions.cjs（Playwright、本機 Chrome 快取、Python Pillow）
const {chromium}=require('playwright');
const {serve}=require('./chrome.cjs');
const fs=require('node:fs'), path=require('node:path'), os=require('node:os');
const {execFileSync}=require('node:child_process');
const out=path.join(os.homedir(),'Dev/games/runs/belly-shots/transitions');
const shots=path.join(out,'stages');
fs.mkdirSync(shots,{recursive:true});
// 兩條出口間只有 30 公尺。第三局再拍一次水管直通太空的組合。
const cuts=[
  {300:'01-market',520:'02-tea',860:'03-banquet',1080:'04-pipe',1420:'05-hatch',1450:'06-swallow',1800:'07-burp-pot',2136:'08-sprint'},
  {1080:'09-swallow',1420:'10-burp-street',1450:'11-launch',1800:'12-fall'},
  {1420:'13-hatch',1450:'14-launch'}
];
function install(){
  window.__manual=true;
  let seed=37;
  Math.random=()=> (seed=seed*16807%2147483647)/2147483647;
  const starts=new WeakMap();
  window.advance=()=>{
    const g=window.__game;
    for(let i=0;i<15 && g.st!=='done';i++){
      if(g.st==='push') g.tapPush();
      if(g.s>=g.POT0 && g.s<g.POT1){
        const next=g.pads.find(p=>p.d>g.s+(g.y<=0?3:0));
        if(next) g.steer(next.m.position.x);
        if(!g.y && (!next || next.d-g.s<=14)) g.jump();
      }else{
        const f=g.foods.find(f=>f.on && f.s>g.s+5);
        if(f) g.steer(f.x);
        if(f?.y>2.4 && f.s-g.s<9 && !g.y) g.jump();
        if(g.gas>=50 && g.s<1600) g.doDash();
      }
      g.update(1/60);
    }
    // 手動步進時讓正在播放的 CSS 動畫與模擬秒數一致。
    for(const a of document.getAnimations()){
      if(!starts.has(a)){starts.set(a,g.runT);a.pause();}
      a.currentTime=1000*(g.runT-starts.get(a));
    }
    const r={s:g.s,time:g.runT,state:g.st,route:g.route};
    if(g.st!=='run') return r;
    const {truck,cam,THREE}=window.__dbg;
    cam.updateMatrixWorld(); truck.updateMatrixWorld(true);
    const v=new THREE.Vector3(), m=new THREE.Matrix4(), box=new THREE.Box3();
    // 以每個實際可見零件的頂點求投影範圍，包含馬桶、招牌和浮圈。
    truck.traverseVisible(o=>{
      if(!o.isMesh) return;
      const a=o.geometry.attributes.position;
      m.multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse).multiply(o.matrixWorld);
      for(let i=0;i<a.count;i++) box.expandByPoint(v.fromBufferAttribute(a,i).applyMatrix4(m));
    });
    const x=(1+box.min.x)*innerWidth/2, y=(1-box.max.y)*innerHeight/2;
    const right=(1+box.max.x)*innerWidth/2, bottom=(1-box.min.y)*innerHeight/2;
    r.bounds=[x,y,right,bottom].map(Math.round);
    r.conflicts=[];
    if(box.isEmpty() || box.min.z< -1 || box.max.z>1 || x<0 || y<0 || right>innerWidth || bottom>innerHeight) r.conflicts.push('viewport');
    for(const id of ['bar','mark','goal','dist','time','mute','banner','pop','gsay','hint','bl','dash']){
      const el=document.getElementById(id), b=el.getBoundingClientRect(), style=getComputedStyle(el);
      if(b.width && b.height && style.visibility==='visible' && +style.opacity>.01 &&
          x<b.right && right>b.left && y<b.bottom && bottom>b.top) r.conflicts.push(id);
    }
    return r;
  };
}
const compose=`
import sys,pathlib
from PIL import Image
folder=pathlib.Path(sys.argv[1])
frames=[Image.open(p) for p in sorted(folder.glob('*.png'))]
assert len(frames)==27
def sheet(indices,w,cols,name):
    img=Image.new('RGB',(cols*w,((len(indices)+cols-1)//cols)*2*w))
    for i,n in enumerate(indices):
        img.paste(frames[n].resize((w,2*w)),(i%cols*w,i//cols*2*w))
    img.save(folder.parent/(folder.name+name+'.png'))
sheet(range(9,17),390,8,'')
sheet(range(27),120,9,'-all')
`;
async function record(b,width,errors){
  const p=await b.newPage({viewport:{width,height:width===390?780:390}});
  p.on('pageerror',e=>errors.push(String(e)));
  p.on('console',m=>{if(m.type()==='error') errors.push(m.text());});
  await p.addInitScript(install);
  await p.goto('http://127.0.0.1:'+server.address().port+'/games/dog-run/');
  await p.waitForFunction(()=>window.__game?.st==='title');
  await p.locator('#go').click();
  for(const [route,edges] of cuts.entries()){
    if(route) await p.locator('#again').click();
    const stages={street:[110,205,271],market:[338,400,474],tea:[586,693,797],banquet:[910,966,1025],
      [route===1?'belly':'pipe']:[1125,1230,1360],[route===0?'belly':'space']:[1505,1615,1732],
      bridge:[1420,1428,1436],hotpot:[1850,1940,2056],sprint:[2174,2230,2290]};
    const events=Object.entries(edges).map(([distance,name])=>({distance:+distance,name}));
    const samples=[], frames=new Map();
    for(let tick=0;tick<600;tick++){
      const r=await p.evaluate(()=>advance());
      if(r.route!==route) throw Error('路線不符');
      if(r.state==='done'){
        await p.locator('#result').waitFor({state:'visible'});
        console.log(width,route,r.time.toFixed(2),'秒',samples.length,'次投影檢查');
        break;
      }
      if(tick===599) throw Error('未到結算');
      if(r.state!=='run') continue;
      if(r.conflicts.length) errors.push([width,route,r.s,...r.conflicts]);
      samples.push(r);
      const stage=Object.keys(stages).find(k=>r.s>=stages[k][0]);
      if(stage){stages[stage].shift();r.stage=stage;}
      for(const e of events) if(e.tick===undefined && r.s>=e.distance) e.tick=tick;
      const capture=width===390 && events.some(e=>e.tick===undefined?e.distance-r.s<225:tick-e.tick<=13);
      if(capture || stage){
        r.render=await p.evaluate(()=>{
          __game.render();
          const {calls,triangles}=__game.info;
          return {calls,triangles};
        });
        const img=await p.screenshot();
        if(capture) frames.set(tick,img);
        if(stage) fs.writeFileSync(path.join(shots,width+'-'+route+'-'+stage+'-'+(3-stages[stage].length)+'.png'),img);
      }
    }
    if(Object.values(stages).some(a=>a.length)) throw Error('缺少場景取樣');
    fs.writeFileSync(path.join(shots,width+'-'+route+'.json'),JSON.stringify(samples));
    if(width===390) for(const e of events){
      const dir=path.join(out,e.name); fs.mkdirSync(dir,{recursive:true});
      for(let i=0;i<27;i++) fs.writeFileSync(path.join(dir,String(i).padStart(2,'0')+'.png'),frames.get(e.tick-13+i));
      execFileSync('python3',['-c',compose,dir]);
    }
  }
  await p.close();
}
let server;
(async()=>{
  const errors=[];
  server=await serve();
  let browser;
  try{
    browser=await chromium.launch({args:['--use-angle=metal','--mute-audio']});
    for(const w of [390,844]) await record(browser,w,errors);
    if(errors.length) throw Error(errors.length+' 項錯誤 '+JSON.stringify(errors.slice(0,10)));
    console.log('PASS 六局結算、所有車身投影與 HUD 檢查，無頁面錯誤');
  }finally{await browser?.close(); server.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
