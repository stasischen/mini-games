// Individual canvas games share the frozen clock, network guard and web comparison.
import assert from 'node:assert/strict';
import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

export const canvasGames = {
  'sea-survivor': { start:'go', lobby:'home', back:'title', quit:'quit', overlay:['shop','back'] },
  'garbage-truck': { start:'go', lobby:'portal', back:'home', quit:'home' },
  'typhoon-delivery': { start:'go', lobby:'portal', back:'home', quit:'home', overlay:['list','close'] },
  'pigeon-street': { start:'start', lobby:'portal', back:'home', quit:'home' },
  'night-shift': { start:'start', lobby:'portal', back:'home', quit:'quit', overlay:['album','close'] },
};

// Read the complete hit regions from the two private closures in the temporary copies.
function exposeUI(root, slug) {
  const sea = slug === 'sea-survivor';
  const path = join(root, 'games', slug, sea ? 'game.js' : 'index.html');
  const marker = sea ? /\}\)\(\);\s*$/ : /resize\(\); bake\(\); reset\(\);/;
  const source = readFileSync(path,'utf8');
  assert.match(source, marker);
  const hook = sea
    ? 'window.readUI = () => ({mode, paused, UI, scale:SC}); window.testLobbyDispatch = () => onUI("home"); window.testRound = () => G; window.testHeld = () => held;'
    : `window.readUI = () => {
        const rect = cv.getBoundingClientRect();
        const transform = g.getTransform();
        return {mode:S.mode, paused, UI, scale:K*rect.width/cv.width,
          x:rect.x+transform.e*rect.width/cv.width, y:rect.y+transform.f*rect.height/cv.height};
      }; window.testStart = () => start(); window.testRound = () => S;`;
  writeFileSync(path, source.replace(marker, match => hook + match));
}

function observeCanvas(slug) {
  const clicks = [];
  function read() {
    const portal = document.getElementById('portal');
    let mode, buttons, paused = false, scale = 1, x0 = 0, y0 = 0;
    if (window.readUI) {
      const data = readUI();
      mode = data.mode;
      paused = data.paused;
      scale = data.scale;
      x0 = data.x ?? window.cabinetHost?.insets.left ?? 0;
      y0 = data.y ?? window.cabinetHost?.insets.top ?? 0;
      buttons = data.UI;
    } else if (slug === 'garbage-truck') {
      mode = __g.mode;
      paused = __g.paused;
      buttons = Object.entries(__g.hud.B).map(([id,b]) => ({id,...b}));
    } else {
      mode = __app.scr;
      buttons = __app.hud.btn;
    }
    const raw = mode;
    if (mode === 'res') mode = 'result';
    if (mode === 'pause') paused = true;
    if (!['title','result','pause','album','list','shop'].includes(mode)) mode = 'play';
    buttons = buttons.map(({fn, ...b}) => ({...b, x:x0+b.x*scale, y:y0+b.y*scale, w:b.w*scale, h:b.h*scale}));
    if (portal && !portal.hidden) {
      const {x,y,width:w,height:h} = portal.getBoundingClientRect();
      buttons.push({id:'portal', x,y,w,h, label:portal.textContent});
    }
    return {mode,raw,paused,buttons,scale:1,storage:{...localStorage},scores:window.scores,exits:window.exits};
  }
  window.snapshot = () => ({...read(),clicks});
  for (const type of ['pointerup','keydown']) {
    addEventListener(type, event => {
      if (!event.isTrusted) return;
      const {raw,paused,storage} = read();
      clicks.push([event.key || [event.clientX,event.clientY],raw,paused,storage]);
    });
  }
}

export function canvasScenes(slug, scenes, roots) {
  if (slug === 'garbage-truck') {
    for (const root of roots) {
      const path = join(root, 'games', slug, 'index.html');
      const source = readFileSync(path,'utf8');
      const marker = 'o.addEventListener("pointerdown",z=>';
      assert(source.includes(marker));
      writeFileSync(path, source.replace(marker, 's.testLobbyDispatch = () => _("portal"); s.testRound = () => v.hero; ' + marker));
    }
  }
  if (['sea-survivor','night-shift'].includes(slug)) {
    for (const root of roots) exposeUI(root,slug);
  }
  async function ready(page) {
    await scenes.ready?.(page);
    if (await page.locator('#portal').count()) await page.locator('#portal').waitFor({state:'visible'});
    await page.evaluate(observeCanvas,slug);
  }
  return {...scenes, slug, lobbyId:canvasGames[slug].lobby, ready, afterReload:ready};
}

async function advanceGame(page, frames) {
  await page.evaluate(n => {
    if (window.__g) {
      for (let i=0;i<n;i++) __g.update(.04);
      __g.render();
    } else if (window.__app?.G) {
      for (let i=0;i<n;i++) __app.frame(.05,true);
      __app.render(Math.min(.6,n*.05));
    } else if (window.__app?.v && __app.scr !== 'pause' && n>1) {
      const v = __app.v, render = v.render;
      try {
        v.render = () => {};
        advance(n-1);
      } finally { v.render = render; }
      advance(1);
    } else advance(n);
  },frames);
}

async function finish(page,slug) {
  if (slug === 'typhoon-delivery') {
    await page.keyboard.down('ArrowUp');
    await advanceGame(page,2500);
    await page.keyboard.up('ArrowUp');
  } else if (slug === 'night-shift') {
    await page.evaluate(() => {
      for (let i=0;i<2000 && inspectGame().mode !== 'result';i++) {
        const {buttons} = inspectGame();
        if (buttons.o0 || buttons.s0) dispatchEvent(new KeyboardEvent('keydown',{key:'1'}));
        advance(4);
      }
      advance(70);
    });
  } else await advanceGame(page,slug === 'pigeon-street' ? 3900 : 5050);
}

export async function checkCanvasApp(open,browser,url,options,scenes,lobbyLabel,out,lobbyRegression) {
  const {slug} = scenes, game = canvasGames[slug];
  const {page,errors} = await open(browser,url,{...options,hasTouch:true},scenes,
    {version:1,lobbyLabel,insets:{top:0,bottom:0,left:0,right:0}});
  const read = () => page.evaluate(() => snapshot());
  const state = () => page.evaluate(() => cabinetGame.state());
  const pause = () => page.evaluate(() => cabinetGame.pause());
  const selector = ['sea-survivor','garbage-truck'].includes(slug) ? null : '#portal';
  const lobby = lobbyRegression(page, async () => {
    const b = (await read()).buttons.find(b => b.id === game.lobby);
    assert(b);
    return {x:b.x+b.w/2,y:b.y+b.h/2};
  }, selector);
  await page.evaluate(slug => {
    if (slug === 'pigeon-street') window.testRound = () => __app.G;
    if (slug === 'typhoon-delivery') window.testRound = () => __app.S;
  }, slug);
  let exits = 0;
  async function click(id,frames=8) {
    const {buttons} = await read();
    const b = buttons.find(b => b.id === id);
    assert(b && !b.off, id+' missing '+JSON.stringify(buttons));
    await page.touchscreen.tap(b.x+b.w/2,b.y+b.h/2);
    await advanceGame(page,frames);
  }
  async function verify(expected) {
    if (expected !== 'title') await lobby.check(expected);
    const initial = await read();
    for (const [width,height] of [[320,640],[390,844],[1080,2340],[844,390]]) {
      if (page.viewportSize().width !== width) {
        await page.evaluate(() => {
          window.resized = new Promise(resolve => addEventListener('resize',resolve,{once:true}));
        });
        await page.setViewportSize({width,height});
        await page.evaluate(async () => { await resized; });
      }
      const insets = width>height ? {left:45,right:18,top:6,bottom:16} : {left:0,right:0,top:45,bottom:24};
      await page.evaluate(insets => {
        window.labelBox = null;
        cabinetHost.insets = insets;
        dispatchEvent(new Event('cabinetinsets'));
      },insets);
      await advanceGame(page,2);
      const before = await read(), {buttons} = before;
      const ids = buttons.map(b => b.id);
      if (expected === 'title' && width === 320) assert.notDeepEqual(buttons,initial.buttons);
      const covered = await page.evaluate(() => {
        const canvas = document.querySelector('#game, #gl, #g');
        const rect = canvas.getBoundingClientRect();
        if (rect.x || rect.y || rect.width !== innerWidth || rect.height !== innerHeight) return false;
        if (canvas.id !== 'game') return canvas.width > 0 && canvas.height > 0;
        const ctx = canvas.getContext('2d');
        return [0,canvas.width-1].every(x => [0,canvas.height-1].every(y =>
          ctx.getImageData(x,y,1,1).data[3] === 255));
      });
      assert(covered, slug+' '+expected+' '+width+' canvas coverage');
      assert.equal(await state(),expected, JSON.stringify([expected,before.raw,ids]));
      assert.equal(before.exits.length,exits);
      assert.equal(ids.filter(id => id === game.lobby).length,expected === 'title' ? 1 : 0);
      if (expected === 'play') assert(ids.includes('pause') && !ids.includes(game.quit),JSON.stringify(ids));
      else assert.equal(await pause(),false);
      if (expected === 'pause') assert(ids.includes('resume') && ids.includes(game.quit));
      if (expected === 'result') assert(ids.includes(game.back));
      const path = join(out,[width,lobbyLabel,expected].join('-')+'.png');
      await page.screenshot({path});
      for (const b of buttons) {
        assert(b.x >= insets.left-.01 && b.y >= insets.top-.01 &&
          b.x+b.w <= width-insets.right+.01 && b.y+b.h <= height-insets.bottom+.01, path+' '+JSON.stringify(b));
      }
      const box = await page.evaluate(() => window.labelBox);
      if (expected !== 'title') {
        assert.equal(box,null);
        continue;
      }
      const b = buttons.find(b => b.id === game.lobby);
      if (b.label) {
        assert.equal(b.label,lobbyLabel);
        for (const other of buttons) {
          if (other === b) continue;
          assert(b.x+b.w <= other.x || other.x+other.w <= b.x || b.y+b.h <= other.y ||
            other.y+other.h <= b.y, 'Lobby overlaps '+other.id+' at '+width);
        }
        assert(await page.locator('#portal').evaluate(el => el.scrollWidth <= el.clientWidth && el.scrollHeight <= el.clientHeight));
      } else {
        const [x,y,right,bottom] = box;
        const scale = await page.evaluate(() => window.readUI?.().scale || 1);
        const left = slug === 'sea-survivor' ? insets.left : 0;
        const top = slug === 'sea-survivor' ? insets.top : 0;
        assert(x*scale+left >= b.x && y*scale+top >= b.y && right*scale+left <= b.x+b.w && bottom*scale+top <= b.y+b.h);
      }
      await click(game.lobby,2);
      const after = await read();
      assert.equal(after.exits.length,++exits);
      assert.deepEqual(after.exits.at(-1),['title',before.scores.length,before.storage]);
      assert.deepEqual(after.storage,before.storage);
      assert.deepEqual(after.scores,before.scores);
      assert.equal(await state(),'title');
    }
  }
  async function returnToTitle(id) {
    const before = await read();
    await click(id,18);
    const after = await read();
    assert.equal(await state(),'title');
    assert.equal(after.exits.length,exits);
    assert.deepEqual(after.scores,before.scores);
    assert.deepEqual(after.storage,before.storage);
    assert(after.buttons.some(b => b.id === game.lobby));
  }
  await verify('title');
  if (game.overlay) {
    await click(game.overlay[0]);
    assert.equal(await state(),'title');
    await click(game.overlay[1]);
  }
  await lobby.start(async () => {
    if (slug === 'sea-survivor' || slug === 'garbage-truck') await page.keyboard.press('Enter');
    else await page.evaluate(slug => {
      if (slug === 'night-shift') testStart();
      else __app.act(slug === 'pigeon-street' ? 'start' : 'go');
    }, slug);
  });
  await advanceGame(page,65);
  await verify('play');
  assert.equal(await pause(),true);
  await advanceGame(page,2);
  await verify('pause');
  assert.equal((await read()).scores.length,0);
  await click('resume');
  assert.equal(await state(),'play');
  await click('pause');
  assert.equal(await state(),'pause');
  if (slug === 'sea-survivor') await click('quit',95);
  else {
    await returnToTitle(game.quit);
    await click(game.start,65);
    await finish(page,slug);
  }
  await verify('result');
  // The unattended truck run can still catch the truck. Check the actual finish.
  const scores = (await read()).scores;
  if (slug === 'garbage-truck') {
    const {k,time} = await page.evaluate(() => __g.res);
    assert.deepEqual(scores, 'SABC'.includes(k) ? [[slug,Math.round(time*100)]] : []);
  } else {
    assert.equal(scores.length,slug === 'pigeon-street' ? 1 : 0);
  }
  if (slug === 'night-shift') {
    await click('more');
    assert.equal((await read()).raw,'album');
    assert.equal(await state(),'result');
    await click('close');
  }
  await returnToTitle(game.back);
  assert.deepEqual(errors,[]);
  console.log('App PASS',slug,lobbyLabel,exits,'exits');
  await page.close();
}
