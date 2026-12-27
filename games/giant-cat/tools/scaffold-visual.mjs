import '../../../tools/test-lock.mjs';
import assert from 'node:assert/strict';
import {mkdir} from 'node:fs/promises';
import {open} from './look.mjs';
await mkdir('test-results/open-scaffold',{recursive:true});
for(const [width,height] of [[390,844],[1280,800]]){
 const o=await open(width,height);const p=o.p;
 try{
  for(const n of [0,1,2]){
   await p.evaluate(n=>{G.api.begin(0);G.api.begin(n);G.view.camK=1;},n);
   await p.evaluate(()=>new Promise(r=>{G.wantDraw=r}));
   await p.screenshot({path:`test-results/open-scaffold/${width}-${n}.png`});
   const props=await p.evaluate(()=>G.sim.props.filter(p=>p.n===G.sim.n&&p.k==='shed').map(p=>({visual:p.visual,x:p.x,y:p.y})));
   console.log(width,n,props,o.errs);assert.equal(props.length,2);assert.equal(props.filter(p=>p.visual==='shedOpen').length,1);assert.equal(o.errs,0);
  }
 }finally{await o.end();}
}
