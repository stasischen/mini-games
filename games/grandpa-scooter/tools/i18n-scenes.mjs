import assert from 'node:assert/strict';

export async function setup(page) {
  await page.route('**/score-client.js*', route => route.fulfill({
    contentType:'text/javascript', body:'window.GameCabinet={submit(){}}'
  }));
  await page.addInitScript(() => localStorage.setItem('gs-q','2'));
  // Music and effects draw from Math.random according to the real audio clock, so a slower
  // run picks different lines. Play the comparison without audio.
  await page.addInitScript(() => { window.AudioContext = window.webkitAudioContext = undefined; });
  // Same generator as the checker's, installed before the game keeps a reference, plus a reset.
  await page.addInitScript(() => {
    let seed = 17;
    window.reseed = value => { seed = value; };
    Math.random = () => ((seed = Math.imul(seed, 1664525) + 1013904223 >>> 0) / 4294967296);
  });
}

export async function ready(page) {
  await page.evaluate(async () => {
    await G.ready;
    if (G.bootErr) throw G.bootErr;
    // Tick the real game clock, rendering 3D only at the photographed frames.
    window.tick = n => {
      const frame = G.view.frame;
      G.view.frame = () => {};
      try { advance(n-1); } finally { G.view.frame = frame; }
      advance(1);
    };
    if (MGI18N.lang === 'zh-Hant') {
      // Compare the original receipt without the extra line. qps retains the full layout.
      const sheet = G.hud.sheet;
      G.hud.sheet = function(o) {
        const board = o.board;
        try { o.board = ''; return sheet.call(this,o); } finally { o.board = board; }
      };
    }
    tick(2);
  });
  await page.locator('#load').waitFor({state:'hidden'});
}

let originalSave;
export async function play(page,shot,{before}) {
  const click = async id => {
    const point = await page.evaluate(id => {
      const b = G.hud.btn.find(b => b.id === id);
      return [b.x+b.w/2,b.y+b.h/2];
    },id);
    await page.mouse.click(...point);
    await page.evaluate(() => tick(25));
  };
  await click('free');
  await shot('build');
  // Speech draws one random number per syllable, so the stream differs by language here.
  // Restart it so every version rolls the same Free Build road before comparing saved distance.
  await page.evaluate(() => reseed(29));
  await click('ride');
  await shot('ride');
  await click('pause');
  await shot('pause');
  await click('resume');
  await page.evaluate(() => {
    for (let i=0; i<50 && !G.api.sh; i++) tick(20);
    // With intermediate 3D frames skipped, the crash particles have not aged out.
    // Compare the receipt over the scene without transient particles. Preserve qps.
    if (MGI18N.lang !== 'qps')
      for (const k of ['sm','sp','bi']) G.view.fx[k].r.clear();
    tick(12);
  });
  assert.equal(await page.evaluate(()=>G.api.state),'end');
  await shot('result');
  await click('title');
  const dragPart = async ([k,x,y,a,tie]) => {
    const pos = await page.evaluate(({k,x,y}) => {
      const c = G.hud.btn.find(b => b.id === 'c:'+k), p = G.view.project(x,y);
      return [c.x+c.w/2,c.y+c.h/2,p[0],p[1]+58*G.hud.u];
    },{k,x,y});
    await page.evaluate(([x0,y0,x1,y1])=>{
      const canvas=document.getElementById('view');
      const event=(type,x,y)=>canvas.dispatchEvent(new PointerEvent('pointer'+type,{pointerId:7,pointerType:'touch',clientX:x,clientY:y,bubbles:true,button:0,isPrimary:true}));
      event('down',x0,y0);tick(1);
      for(let i=1;i<=12;i++){event('move',x0+(x1-x0)*i/12,y0+(y1-y0)*i/12);tick(1);}
      tick(2);event('up',x1,y1);tick(5);
    },pos);
    assert.equal(await page.evaluate(()=>G.api.build.list.at(-1)?.k),k);
    const ring = await page.evaluate(a=>{
      const r=G.hud.ring;
      if (!r || G.api.build.list.at(-1).a===a) return null;
      const start=Math.atan2(r.hy-r.y,r.hx-r.x), goal=-a*Math.PI/180;
      const delta=Math.atan2(Math.sin(goal-start),Math.cos(goal-start));
      return [r.hx,r.hy,...Array.from({length:10},(_,i)=>[r.x+Math.cos(start+delta*(i+1)/10)*r.r,r.y+Math.sin(start+delta*(i+1)/10)*r.r])];
    },a);
    if(ring){await page.mouse.move(ring[0],ring[1]);await page.mouse.down();for(const [px,py] of ring.slice(2)){await page.mouse.move(px,py);await page.evaluate(()=>tick(1));}await page.mouse.up();await page.evaluate(()=>tick(4));}
    if(await page.evaluate(t=>G.api.build.list.at(-1).tie!==t,tie)) await click('t:'+tie);
    assert.equal(await page.evaluate(()=>G.api.build.list.at(-1).tie),tie);
  };
  async function rideTrip(index,id){
    await click('L'+index);await click('go');
    const build = await page.evaluate(id => G.HELP[id], id);
    for(const part of build) await dragPart(part);
    await shot(id+'-built');
    await click('ride');
    await page.evaluate(()=>{for(let i=0;i<150&&!G.api.sh&&G.api.state!=='check';i++)tick(20);});
    assert.equal(await page.evaluate(()=>G.api.R.over),'win',id);
  }
  await rideTrip(0,'soy');
  await shot('soy-win');
  await click('title');
  await rideTrip(1,'hill');
  assert.equal(await page.evaluate(()=>G.api.state),'check');
  await shot('inspection');
  // Let the inspector see the remaining parts; the receipt must explain the result.
  await page.evaluate(()=>{for(let i=0;i<150&&!G.api.sh;i++)tick(20);});
  assert(await page.evaluate(()=>!!G.api.sh));
  await shot('inspection-result');
  const save=await page.evaluate(()=>Object.fromEntries(Object.entries(localStorage).filter(([k])=>k.startsWith('gs-'))));
  assert(save['gs-medals'] && save['gs-builds'] && save['gs-far']);
  if(before) originalSave=save;
  else if(await page.evaluate(()=>MGI18N.lang!=='qps')) {
    const {['gs-builds']:builds,...other}=save;
    const {['gs-builds']:oldBuilds,...oldOther}=originalSave;
    assert.deepEqual(other,oldOther);
    const actual=JSON.parse(builds), expected=JSON.parse(oldBuilds);
    assert.deepEqual(Object.keys(actual),Object.keys(expected));
    for(const level of Object.keys(expected)) {
      assert.equal(actual[level].length,expected[level].length);
      actual[level].forEach((part,i)=>{
        // Pointer drags may differ by a few thousandths of a mount fraction.
        assert(Math.abs(part[3]-expected[level][i][3])<0.005);
        assert.deepEqual(part.filter((_,j)=>j!==3),expected[level][i].filter((_,j)=>j!==3));
      });
    }
  }
}
