// node tools/i18n-check.mjs ice-cream-stacker --cabinet
// Reuse the existing deterministic clock, local servers, game drivers and browser lock.
import assert from 'node:assert/strict';
import { chromium } from 'playwright';
import { cpSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { canvasGames, canvasScenes, checkCanvasApp } from './cabinet-host-c.mjs';

function observe() {
  const clicks = [];
  const dispatch = onUI;
  onUI = id => {
    const result = dispatch(id);
    clicks.push([id, mode, paused, JSON.stringify(localStorage)]);
    return result;
  };
  window.snapshot = () => ({
    mode, paused, buttons: UI, scale: SC, clicks, storage: {...localStorage},
    scores: window.scores, exits: window.exits
  });
}

function instrument(root, slug) {
  const path = join(root, 'games', slug, 'game.js');
  const script = readFileSync(path, 'utf8');
  const hook = '(' + observe + ')();';
  assert.match(script, /\}\)\(\);\s*$/);
  writeFileSync(path, script.replace(/\}\)\(\);\s*$/, () => hook + '})();'));
}

async function open(browser, url, options, scenes, host) {
  const {fixed, ...context} = options;
  const page = await browser.newPage({...context, serviceWorkers: 'block'});
  const requests = [], errors = [];
  page.on('pageerror', error => errors.push(error.message));
  page.on('console', msg => { if (msg.type() === 'error') errors.push(msg.text()); });
  page.on('request', request => {
    const target = new URL(request.url());
    target.searchParams.delete('v');
    requests.push([request.method(), target.pathname + target.search, request.postData()]);
  });
  await page.route('**/*', route => {
    const target = new URL(route.request().url());
    if (target.origin !== new URL(url).origin || route.request().method() !== 'GET') {
      errors.push('Blocked ' + target);
      return route.abort();
    }
    return route.continue();
  });
  await page.addInitScript(fixed);
  await page.addInitScript(host => {
    // The score form otherwise creates a different random device ID on each run.
    localStorage.setItem('score:device', '1-2-3-4');
    window.scores = [];
    window.exits = [];
    if (!host) return;
    const {key, save, ...cabinet} = host;
    if (key) localStorage.setItem(key, JSON.stringify({runs:7, sound:0, ...save}));
    window.cabinetHost = {...cabinet, exit() {
      exits.push([cabinetGame.state(), scores.length, {...localStorage}]);
    }};
    const draw = CanvasRenderingContext2D.prototype.fillText;
    CanvasRenderingContext2D.prototype.fillText = function(text, x, y, ...rest) {
      if (text === host.lobbyLabel) {
        const m = this.measureText(text);
        window.labelBox = [x - m.actualBoundingBoxLeft, y - m.actualBoundingBoxAscent,
          x + m.actualBoundingBoxRight, y + m.actualBoundingBoxDescent];
      }
      return draw.call(this, text, x, y, ...rest);
    };
  }, host);
  await scenes?.setup?.(page);
  await page.goto(url, {waitUntil:'networkidle'});
  await page.evaluate(async () => {
    await Promise.all([...document.fonts].map(f => f.load()));
    await document.fonts.ready;
    const submit = GameCabinet.submit;
    GameCabinet.submit = (...args) => {
      scores.push(args);
      if (!window.cabinetHost) return submit(...args);
    };
    advance(42);
  });
  await scenes?.ready?.(page);
  return {page, requests, errors};
}

async function compareWeb(browser, urls, options, scenes, out) {
  const expected = [];
  let baseline;
  for (const [index, url] of urls.entries()) {
    const before = index === 0;
    const {page, requests, errors} = await open(browser, url, options, scenes);
    const snapshots = [];
    const shot = async name => {
      const state = await page.evaluate(() => snapshot());
      const path = join(out, [options.viewport.width, before ? 'before' : 'after', name].join('-') + '.png');
      const png = await page.screenshot({path});
      if (before) expected.push(png);
      else assert(png.equals(expected[snapshots.length]), name + ' pixels differ');
      snapshots.push({name, ...state});
    };
    await shot('title');
    await scenes.play(page, shot, {before});
    const states = new Set(snapshots.map(s => s.paused ? 'pause' : s.mode));
    for (const state of ['title','play','pause','result']) assert(states.has(state), state);
    assert.deepEqual(errors, []);
    // Exercise the actual home handler while keeping the destination local.
    await page.reload({waitUntil:'networkidle'});
    await page.evaluate(() => advance(42));
    await scenes.afterReload?.(page);
    const {buttons, scale} = await page.evaluate(() => snapshot());
    const home = buttons.find(b => b.id === (scenes.lobbyId || 'home'));
    const root = new URL('/', url).href;
    await page.route(root, r => r.fulfill({contentType:'text/html',body:'<title>Home</title>'}));
    await Promise.all([page.waitForURL(root), page.mouse.click(
      (home.x+home.w/2)*scale, (home.y+home.h/2)*scale)]);
    assert.deepEqual(errors, []);
    const report = {snapshots, home: await page.evaluate(() => ({...localStorage})), requests: requests.sort()};
    if (before) baseline = report;
    else {
      assert.deepEqual(report, baseline);
      console.log('Web identical', options.viewport, snapshots.length, 'screens,',
        snapshots.at(-1).clicks.length, 'actions,', requests.length, 'requests');
    }
    await page.close();
  }
}

const appCases = {
  'ice-cream-stacker': { key:'half-sugar-v1', save:{tut:2}, overlay:'card', result:['again','title','card'], scores:1 },
  'mario-like': { key:'laundry-v1', save:{wins:1}, overlay:'closet', back:'title', result:['again','title'], scores:0 },
  'rhythm-memory': { key:'breakfast-v1', save:{tut:1, snd:0, day:1}, overlay:'album', note:true, result:['again','album','title'], scores:1 },
  'pet-care': { key:'shop-cat-v1', overlay:'book', result:['again','book','title'], scores:1 },
  piano: { key:'alley-band-v1', save:{tut:3}, overlay:'album', back:'title', free:true, pauseExtra:['om','op'], result:['again','title','album'], scores:0 },
  garden: { key:'onion-king-v1', save:{tut:1}, overlay:'clip', shop:true, result:['again','title','clip'], scores:1 },
  'clown-catch': { overlay:'dex', result:['again','home2','dex'], resultBack:'home2', scores:1 },
  racing: { overlay:'album', back:'title', result:['again','title'], scores:0, idle:true, startKey:'ArrowUp' },
  'memory-flip': { overlay:'book', result:['again','quit','book'], resultBack:'quit', scores:0 },
  'neon-racer': { overlay:'shop', result:['again','titles','shop','quit'], resultBack:'quit', scores:0, idle:true, startKey:'h' },
  'tower-defense': { key:'night-stall-v1', save:{tut:2}, overlay:'wall', result:['again','title','wall'], scores:0, startWave:true },
  breakout: { key:'demolition-v1', save:{tut:2}, overlay:'dex', result:['again','home2','dex'], resultBack:'home2', scores:0, sound:'snd', serve:true },
  'block-grid': { key:'moms-fridge-v1', save:{tut:{drag:1}}, overlay:'book', result:['again','title','book'], scores:0 },
  'bubble-pop': { key:'crooked-gun-v1', save:{tut:2}, overlay:'book', result:['again','quit','book'], resultBack:'quit', scores:0 },
};

async function checkApp(browser, url, options, scenes, lobbyLabel, out, test) {
  let insets;
  const {page, errors} = await open(browser, url, options, scenes,
    {key:test.key, save:test.save, version:1, lobbyLabel, insets:{top:0,bottom:0,left:0,right:0}});
  const read = () => page.evaluate(() => snapshot());
  const click = async id => {
    const {buttons, scale} = await read();
    const b = buttons.find(b => b.id === id);
    assert(b && !b.off, id);
    await page.mouse.click(insets.left + (b.x + b.w/2)*scale, insets.top + (b.y + b.h/2)*scale);
    await page.evaluate(() => advance(3));
  };
  let exits = 0;
  async function verify(state) {
    for (const [width,height] of [[320,640],[390,844],[1080,2340],[844,390]]) {
      if (page.viewportSize().width !== width) {
        // A native resize resets the canvas. Finish it before advancing the frozen clock.
        await page.evaluate(() => {
          window.resized = new Promise(resolve => addEventListener('resize', resolve, {once:true}));
        });
        await page.setViewportSize({width,height});
        await page.evaluate(async () => { await window.resized; });
      }
      insets = width > height ? {left:45,right:18,top:6,bottom:16} :
        {left:0,right:0,top:45,bottom:24};
      await page.evaluate(insets => {
        window.labelBox = null;
        cabinetHost.insets = insets;
        dispatchEvent(new Event('cabinetinsets'));
        advance(2);
      }, insets);
      await verifyScreen(state, width, height);
    }
  }
  async function verifyScreen(state, width, height) {
    const {buttons, scale, storage, scores} = await read();
    assert.equal(await page.evaluate(() => cabinetGame.state()), state);
    assert.equal((await read()).exits.length, exits);
    const ids = buttons.map(b => b.id);
    assert.equal(ids.filter(id => id === 'home').length, state === 'title' ? 1 : 0);
    if (state !== 'title') assert.equal(await page.evaluate(() => labelBox), null);
    if (state === 'play') assert(ids.includes('pause') && !ids.includes('quit'));
    if (state === 'pause') {
      const controls = ['resume','again',test.sound ?? 'sound','quit', ...(test.pauseExtra ?? [])];
      assert.deepEqual(ids.slice(-controls.length), controls);
    }
    if (state === 'result') assert.deepEqual(ids, test.result);
    for (const b of buttons) {
      assert(b.x >= 0 && b.y >= 0 && (b.x+b.w)*scale <= width-insets.left-insets.right+0.01 &&
        (b.y+b.h)*scale <= height-insets.top-insets.bottom+0.01, JSON.stringify(b));
    }
    const opaque = await page.evaluate(() => {
      const canvas = document.getElementById('game');
      const ctx = canvas.getContext('2d');
      return [0, canvas.width-1].every(x => [0, canvas.height-1].every(y =>
        ctx.getImageData(x, y, 1, 1).data[3] === 255));
    });
    assert(opaque, state + ' has unpainted corners');
    const path = join(out, [width,lobbyLabel,state].join('-')+'.png');
    await page.screenshot({path});
    if (state === 'play') return;
    assert.equal(await page.evaluate(() => cabinetGame.pause()), false);
    if (state !== 'title') return;
    const b = buttons.find(b => b.id === 'home');
    const [x,y,right,bottom] = await page.evaluate(() => labelBox);
    assert(x >= b.x && y >= b.y && right <= b.x+b.w && bottom <= b.y+b.h);
    await click('home');
    const after = await read();
    assert.equal(after.exits.length, ++exits);
    assert.deepEqual(after.exits.at(-1), [state, scores.length, storage]);
    assert.deepEqual(after.storage, storage);
    assert.deepEqual(after.scores, scores);
    assert.equal(await page.evaluate(() => cabinetGame.state()), state);
  }
  const original = await read();
  await page.evaluate(() => {
    cabinetHost.insets.top = 45;
    dispatchEvent(new Event('cabinetinsets'));
    advance(2);
  });
  assert.notDeepEqual((await read()).buttons, original.buttons);
  await verify('title');
  await click(test.overlay);
  assert.equal(await page.evaluate(() => cabinetGame.state()), 'title');
  await click(test.back ?? 'back');
  if (test.free) {
    await click('free');
    await click('frec');
    await page.keyboard.press('1');
    assert.equal(await page.evaluate(() => cabinetGame.state()), 'play');
    assert(!(await read()).buttons.some(b => ['title','home','quit'].includes(b.id)));
    assert.equal(await page.evaluate(() => cabinetGame.pause()), true);
    await page.evaluate(() => advance(2));
    assert.equal(await page.evaluate(() => cabinetGame.state()), 'pause');
    await click('resume');
    await click('pause');
    await click('quit');
    assert.equal(await page.evaluate(() => cabinetGame.state()), 'title');
  }
  if (test.note) {
    await click('go');
    assert.equal((await read()).mode, 'note');
    assert.equal(await page.evaluate(() => cabinetGame.state()), 'play');
    await click('ready');
    await page.evaluate(() => advance(14));
    await click('pause');
    await click('quit');
    await click('day0');
  }
  await click('go');
  async function startRide() {
    if (!test.startKey) return;
    await page.keyboard.down(test.startKey);
    await page.evaluate(() => advance(60));
    await page.keyboard.up(test.startKey);
  }
  await startRide();
  await page.evaluate(() => advance(35));
  await verify('play');
  assert.equal(await page.evaluate(() => cabinetGame.pause()), true);
  await page.evaluate(() => advance(2));
  await verify('pause');
  assert.equal((await read()).scores.length, 0);
  await click('resume');
  await click('pause');
  assert.equal(await page.evaluate(() => cabinetGame.state()), 'pause');
  async function returnToTitle(id) {
    const before = await read();
    await click(id);
    const after = await read();
    assert.equal(await page.evaluate(() => cabinetGame.state()), 'title');
    assert.equal(after.exits.length, exits);
    assert.deepEqual(after.scores, before.scores);
    assert.deepEqual(after.storage, before.storage);
    assert(after.buttons.some(b => b.id === 'home'));
  }
  await returnToTitle('quit');
  if (test.note) await click('day0');
  await click('go');
  async function finishRound() {
    await startRide();
    if (test.startWave) await page.keyboard.press('Space');
    await page.evaluate(({idle, startWave, serve}) => {
      const done = window.finished ?? (() => inspectGame().mode === 'result');
      for (let i = 0; i < 9000 && !done(); i++) {
        if (serve) {
          if (inspectGame().serve) {
            dispatchEvent(new KeyboardEvent('keydown', {key:'Enter'}));
            dispatchEvent(new KeyboardEvent('keyup', {key:'Enter'}));
          }
        } else if (!idle && !startWave) {
          window.playFrame?.(i, false);
        }
        advance(1);
      }
      advance(85);
    }, test);
    assert.equal((await read()).mode, 'result');
    assert.equal(await page.evaluate(() => cabinetGame.state()), 'result');
  }
  await finishRound();
  await verify('result');
  assert.equal((await read()).scores.length, test.scores);
  await returnToTitle(test.resultBack ?? 'title');
  if (lobbyLabel === 'Lobby' && test.result.includes(test.overlay)) {
    if (test.note) await click('day0');
    await click('go');
    await finishRound();
    await click(test.overlay);
    assert.equal(await page.evaluate(() => cabinetGame.state()), 'result');
    if (test.result.includes('titles')) {
      await click('back');
      assert.equal((await read()).mode, 'result');
      await click('titles');
      assert.equal(await page.evaluate(() => cabinetGame.state()), 'result');
    }
  }
  if (test.shop && lobbyLabel === '回大廳') {
    await click('go');
    await page.evaluate(() => {
      for (let i = 0; i < 9000 && inspectGame().mode === 'play'; i++) {
        playFrame(i, true);
        advance(1);
      }
      advance(50);
    });
    assert.equal((await read()).mode, 'shop');
    assert.equal(await page.evaluate(() => cabinetGame.state()), 'play');
    assert(!(await read()).buttons.some(b => b.id === 'home'));
  }
  assert.deepEqual(errors, []);
  console.log('App PASS', lobbyLabel, exits, 'exits');
  await page.close();
}

export async function runCabinet({slug, base, out, scenes, serve, fixed}) {
  const current = join(base, 'candidate');
  const dir = 'games/' + slug;
  for (const file of [dir,'assets','i18n.js','score-client.js','register-sw.js','lang/score'])
    cpSync(file, join(current,file), {recursive:true});
  const game = canvasGames[slug];
  if (game) scenes = canvasScenes(slug, scenes, [base, current]);
  else for (const root of [base,current]) instrument(root, slug);
  const urls = [(await serve(base))+dir+'/', (await serve(current))+dir+'/'];
  const browser = await chromium.launch({args:['--mute-audio','--no-proxy-server',
    '--host-resolver-rules=MAP * ~NOTFOUND, EXCLUDE 127.0.0.1']});
  try {
    for (const [width,height] of [[390,844],[844,390]]) {
      await compareWeb(browser, urls, {viewport:{width,height},fixed}, scenes, out);
    }
    const test = appCases[slug];
    if (!game && !test) return;
    const folder = process.env.CABINET_SHOTS || out;
    mkdirSync(folder,{recursive:true});
    const options = {viewport:{width:320,height:640},deviceScaleFactor:3,fixed};
    for (const label of ['回大廳','Lobby']) {
      if (game) await checkCanvasApp(open, browser, urls[1], options, scenes, label, folder);
      else await checkApp(browser, urls[1], options, scenes, label, folder, test);
    }
  } finally {
    await browser.close();
  }
}
