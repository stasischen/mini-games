import '../../../tools/test-lock.mjs';
import assert from 'node:assert/strict';
import { mkdir } from 'node:fs/promises';
import { open } from './look.mjs';

const path = 'test-results/challenge';
await mkdir(path, { recursive: true });
for (const [w,h] of [[390,844],[1280,800]]) {
  const o = await open(w,h,1,w===390?'zh-Hant':'en'), { p, cx } = o;
  try {
    const errors = [];
    p.on('pageerror', e => errors.push(e.message));
    const info = () => p.evaluate(() => {
      const s = G.sim;
      return { challenge:s.challenge, mode:s.mode, n:s.n, lives:s.lives, paw:s.paw, left:s.left, busy:!!s.hold||!!s.acts.length,
        stages:s.stages.map(q=>({ id:q.id, pin:q.pin, paws:q.paws })), state:G.api.on() };
    });
    const wait = (fn, arg) => p.waitForFunction(fn, arg, { timeout: 18000 });
    await wait(() => G.api.on()==='title' && document.querySelector('#load').hidden);
    await p.screenshot({ path: path+'/'+w+'-title.png' });
    const normal = await info();
    assert.equal(normal.challenge,false);
    const challengeButton = p.locator('#challenge');
    const bounds = await challengeButton.boundingBox();
    assert(bounds && bounds.y > 0 && bounds.y+bounds.height < h);
    await challengeButton.click();
    await wait(() => G.api.on()==='play' && G.sim.mode==='aim' && G.view.camK>.95);
    const first = await info();
    assert(first.challenge && first.lives===5);
    assert.notDeepEqual(first.stages,normal.stages);
    assert.equal(first.stages.length,10);
    await p.screenshot({ path:path+'/'+w+'-play.png' });
    const touch = await cx.newCDPSession(p);
    async function moveTo(a) {
      const x = w/2+a[0]*h/2, y = h/2-a[1]*h/2;
      return { x, y };
    }
    let actions = 0, loops = 0;
    while (actions++ < 42 && loops++ < 150) {
      const s = await info();
      if (s.n >= 7 || s.state!=='play') break;
      if (s.mode!=='aim' || !s.paw || s.busy) { await p.waitForTimeout(450); actions--; continue; }
      await p.waitForTimeout(350);
      const points = await p.evaluate(attempt => {
        const a=G.pickShot(G.sim,Object.keys(G.BOTS).at(-1),G.rng(81+G.sim.n*3+G.sim.paw+G.sim.fails*101+attempt*13));
        if(!a) return null;
        // Follow the visible round gesture near the center of the play area.
        if (a.m==='tail') {
          return {name:a.m,duration:.8,points:Array.from({length:21},(_,i)=>{
            const angle=-a.dir*i*7/20-1.57;
            return [Math.cos(angle)*.17,-.12+Math.sin(angle)*.17];
          })};
        }
        const path=G.path(G.sim,a), n=Math.max(5,Math.ceil(path.T*35));
        return { name:a.m, duration:path.T, points:Array.from({length:n+1},(_,i)=>path.at(i*path.T/n)) };
      }, actions);
      if(!points) break;
      const coords = [];
      for (const a of points.points) coords.push(await moveTo(a));
      const delay = Math.max(10,1000*points.duration/(coords.length-1));
      if (w===390) {
        await touch.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[coords[0]]});
        for (const point of coords.slice(1)) { await p.waitForTimeout(delay); await touch.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[point]}); }
        await touch.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
      } else {
        await p.mouse.move(coords[0].x,coords[0].y);
        await p.mouse.down();
        for (const point of coords.slice(1)) { await p.waitForTimeout(delay); await p.mouse.move(point.x,point.y); }
        await p.mouse.up();
      }
      await p.waitForTimeout(900);
      const after=await info();if(after.n===s.n&&after.paw===s.paw&&after.left===s.left) console.log(w,'gesture no change',s.n,points.name);
    }
    const played=await info();
    const best=await p.evaluate(() => Number(localStorage.getItem('gc-challenge-best')||0));
    console.log(w,'actions',actions,'block',played.n,'lives',played.lives,'best',best,'errors',errors.length);
    assert(best>=4,JSON.stringify(played));
    if (played.state==='play') {
      await p.click('#pause');
      await wait(()=>G.api.on()==='pause');
      await p.click('#m3');
    } else await p.click('#m3');
    await wait(()=>G.api.on()==='title');
    assert(!(await info()).challenge);
    assert((await p.locator('#challengeBest').innerText()).includes(String(best)));
    await p.click('#challenge');
    await wait(()=>G.api.on()==='play' && G.sim.mode==='aim');
    const replay=await info();
    assert(replay.challenge && replay.lives===5);
    assert.notDeepEqual(replay.stages,first.stages);
    assert.deepEqual(errors,[]);
    assert.equal(await p.evaluate(()=>localStorage.getItem('gc-fish-normal')),null);
  } finally {
    await o.end();
  }
}
