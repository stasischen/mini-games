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
  if (window.cabinetHost) {
    window.testLobbyDispatch = () => onUI('home');
    window.testRound = () => typeof G === 'undefined' ? S : G;
    window.testHeld = () => held;
  }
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
    // Ignore only the asset version. Keep every other query field byte for byte.
    const query = target.search.slice(1).split('&').filter(field => !field.startsWith('v=')).join('&');
    requests.push([request.method(), target.pathname + (query ? '?' + query : ''), request.postData()]);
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

// Exercise the actual stale pointer event, then the same lobby handler directly.
// The clock is frozen: don't advance a frame between starting and releasing.
export function lobbyRegression(page, point, selector) {
  const navigations = [];
  page.on('request', request => {
    if (request.isNavigationRequest() && request.frame() === page.mainFrame()) navigations.push(request.url());
  });
  const url = page.url();
  async function remember() {
    if (selector) await page.evaluate(selector => {
      window.testLobbyElement = document.querySelector(selector);
      if (!testLobbyElement) throw Error('Missing lobby element: ' + selector);
    }, selector);
  }
  async function unchanged(state, action, label) {
    const before = await page.evaluate(() => {
      window.testRoundBefore = window.testRound?.();
      return {state:cabinetGame.state(), exits:exits.length, storage:{...localStorage}, scores:[...scores]};
    });
    assert.equal(before.state, state, label + ' before');
    const count = navigations.length;
    await action();
    // Yield to the browser's navigation task as well as the click handler.
    const after = await page.evaluate(async () => {
      await new Promise(resolve => setTimeout(resolve, 0));
      return {state:window.cabinetGame?.state(), exits:window.exits?.length,
        storage:{...localStorage}, scores:window.scores,
        sameRound:window.testRound?.() === window.testRoundBefore};
    }).catch(error => ({error:error.message}));
    assert.equal(navigations.length, count, label + ' navigated: ' + navigations.join(', '));
    assert.equal(page.url(), url, label + ' URL');
    assert.deepEqual(after, {...before,sameRound:true}, label);
    console.log('Lobby regression PASS', label, state, 'exit delta 0');
  }
  return {
    remember,
    async start(start) {
      await remember();
      const {x,y} = await point();
      await page.mouse.move(x,y);
      await page.mouse.down();
      if (await page.evaluate(() => typeof window.testHeld === 'function'))
        assert.equal(await page.evaluate(() => testHeld()), 'home');
      await start();
      await unchanged('play', () => page.mouse.up(), 'held lobby release');
    },
    async check(state) {
      await unchanged(state, () => page.evaluate(() => {
        if (window.testLobbyDispatch) testLobbyDispatch();
        else {
          if (!window.testLobbyElement) throw Error('Missing retained title lobby');
          testLobbyElement.click();
        }
      }), 'direct lobby event');
    }
  };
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
  const lobby = lobbyRegression(page, async () => {
    const {buttons, scale} = await read();
    const b = buttons.find(b => b.id === 'home');
    assert(b && !b.off);
    return {x:insets.left + (b.x+b.w/2)*scale, y:insets.top + (b.y+b.h/2)*scale};
  });
  const startWithLobby = async () => {
    await lobby.start(() => page.keyboard.press('Enter'));
    await page.evaluate(() => advance(3));
  };
  let exits = 0;
  async function verify(state) {
    if (state !== 'title') await lobby.check(state);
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
    await startWithLobby();
    assert.equal((await read()).mode, 'note');
    assert.equal(await page.evaluate(() => cabinetGame.state()), 'play');
    await click('ready');
    await page.evaluate(() => advance(14));
    await click('pause');
    await click('quit');
    await click('day0');
  }
  if (test.note) await click('go');
  else await startWithLobby();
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
  const dom = domGames[slug];
  const canvas = canvasGames[slug];
  const test = appCases[slug];
  if (canvas) scenes = canvasScenes(slug, scenes, [base, current]);
  else if (!dom) for (const root of [base,current]) instrument(root, slug);
  if (slug === 'survivor') {
    // http.server uses file times for Last-Modified. Give shared iframe resources
    // the same cache age in the temporary copy as in the extracted baseline.
    const {readdirSync, statSync, utimesSync, existsSync} = await import('node:fs');
    for (const file of readdirSync(current, {recursive:true})) {
      const original = join(base,file);
      if (!existsSync(original) || !statSync(original).isFile()) continue;
      const {mtime} = statSync(original);
      utimesSync(join(current,file), mtime, mtime);
    }
  }
  const folder = process.env.CABINET_SHOTS || out;
  const web = join(folder, 'web');
  mkdirSync(web, {recursive:true});
  const urls = [(await serve(base))+dir+'/', (await serve(current))+dir+'/'];
  const args = ['--mute-audio','--no-proxy-server',
    '--host-resolver-rules=MAP * ~NOTFOUND, EXCLUDE 127.0.0.1'];
  // Match survivor's layout suite for stable antialiasing on its rotated HUD.
  if (slug === 'survivor') args.push('--disable-gpu');
  const browser = await chromium.launch({args});
  try {
    if (!process.env.CABINET_REGRESSION_ONLY) for (const [width,height] of [[390,844],[844,390]]) {
      const options = {viewport:{width,height},fixed};
      if (dom) await compareDom(browser, urls, options, scenes, dom, web);
      else await compareWeb(browser, urls, options, scenes, web);
    }
    if (!dom && !canvas && !test) return;
    const viewport = dom ? {width:390,height:844} : {width:320,height:640};
    const options = {viewport,deviceScaleFactor:3,fixed};
    for (const label of ['回大廳','Lobby']) {
      if (dom) await checkDomApp(browser, urls[1], options, scenes, dom, label, folder);
      else if (canvas) await checkCanvasApp(open, browser, urls[1], options, scenes, label, folder, lobbyRegression);
      else await checkApp(browser, urls[1], options, scenes, label, folder, test);
    }
  } finally {
    await browser.close();
  }
}

// These games draw their scenery on canvas and use HTML navigation.
const domGames = {
  'xiaxia-live': {home:'#scr .row .lobby, #scr a', start:'#scr .row button', pause:'#pause', quit:'#scr .row button:last-child', back:'#scr .menu', result:'win'},
  'survivor': {home:'.cabinet-lobby, .topbar .back', start:'#startButton', pause:'#pauseButton', quit:'.cabinet-menu', back:'.cabinet-menu', play:'play', result:'over'},
  'dinosaur-judge': {home:'#portal', play:'debate', result:'final'},
  'dragon-king-shrimp': {home:'#title .portal', start:'#start', pause:'#pause', quit:'#m3', back:'#r2', result:'win'},
  'giant-cat': {home:'#title .portal', start:'#start', pause:'#pause', quit:'#m3', back:'#r2', result:'win', introFrames:80},
};

function observeDom() {
  const actions = [];
  const mode = () => window.__g?.mode ?? window.G?.api?.on?.() ?? window.G?.api?.state ?? window.Survivor?.engine.state.state.mode;
  for (const type of ['click', 'change', 'keydown']) {
    document.addEventListener(type, event => {
      const target = event.target.closest?.('button,a,input,select,summary,canvas') || event.target;
      const id = target.id || target.textContent?.slice(0, 30);
      queueMicrotask(() => actions.push([type, id, event.key, mode(), {...localStorage}]));
    }, true);
  }
  window.snapshot = () => ({
    mode: mode(), actions, scores, storage: {...localStorage},
    buttons: [...document.querySelectorAll('button,a,input,select,summary')]
      .filter(el => el.getClientRects().length)
      .map(el => [el.id, el.textContent, el.getAttribute('aria-label'), el.disabled,
        el.checked, el.value, el.getAttribute('href'), el.getBoundingClientRect().toJSON()]),
    canvasButtons: window.__g?.hud?.b?.map(({fn, ...button}) => button)
  });
}

async function tapDom(page, selector) {
  const point = await page.locator(selector).evaluate(el => {
    const r = el.getBoundingClientRect();
    const x = r.x + r.width / 2, y = r.y + r.height / 2;
    if (!el.contains(document.elementFromPoint(x, y))) throw Error('Covered: ' + el.outerHTML.slice(0,120));
    return {x,y};
  });
  await page.mouse.click(point.x, point.y);
}

async function compareDom(browser, urls, options, scenes, game, out) {
  const expected = [], width = options.viewport.width;
  let baseline;
  for (const [i,url] of urls.entries()) {
    const {page, requests, errors} = await open(browser, url, options, scenes);
    await page.evaluate(observeDom);
    const snapshots = [];
    async function shot(name) {
      const path = join(out, [width, i ? 'after' : 'before', name].join('-') + '.png');
      const png = await page.screenshot({path});
      if (!i) expected.push(png);
      else assert(png.equals(expected[snapshots.length]), name + ' pixels differ at ' + width);
      snapshots.push([name, await page.evaluate(() => snapshot())]);
    }
    await shot('title');
    // Both pages take exactly the same path, including save writes.
    await scenes.play(page, shot, {before:true});
    for (const name of ['title', game.play || 'tutorial', game.result, ...(game.pause ? ['pause'] : [])])
      assert(snapshots.some(([key]) => key === name), name);
    if (game.start === '#startButton') {
      // Close the practice frame before navigating the outer page.
      await page.evaluate(() => {
        SurvivorPractice.close();
        document.getElementById('makerClose').click();
        document.getElementById('closeSettingsButton').click();
      });
      await tapDom(page, game.start);
      await page.evaluate(() => advance(2));
      await shot('restart');
    } else {
      await page.reload({waitUntil:'networkidle'});
      await page.evaluate(() => advance(42));
      await scenes.ready(page);
    }
    const root = new URL('/',url).href;
    await page.route(root, route => route.fulfill({body:'<title>Home</title>',contentType:'text/html'}));
    await Promise.all([page.waitForURL(root), tapDom(page, game.home)]);
    assert.deepEqual(errors, []);
    writeFileSync(join(out, width + (i ? '-after' : '-before') + '-requests.json'), JSON.stringify(requests));
    const report = {snapshots, requests:requests.sort(), home:await page.evaluate(() => ({...localStorage}))};
    if (!i) baseline = report;
    else {
      assert.deepEqual(report, baseline);
      console.log('Web identical', width, snapshots.length, 'screens', snapshots.at(-1)[1].actions.length, 'actions', requests.length, 'requests');
    }
    await page.close();
  }
}

async function resizeDom(page, width, height) {
  if (page.viewportSize().width !== width) {
    await page.evaluate(() => {
      window.resized = new Promise(resolve => addEventListener('resize', resolve, {once:true}));
    });
    await page.setViewportSize({width,height});
    await page.evaluate(async () => { await window.resized; });
  }
  await page.evaluate(() => {
    cabinetHost.insets = innerWidth > innerHeight ? {left:45,right:18,top:6,bottom:16} :
      {left:0,right:0,top:45,bottom:24};
    dispatchEvent(new Event('cabinetinsets'));
    if (window.__g) { __g.update(.05); __g.render(); }
    else if (window.runLive) G.view.frame(.001);
    else advance(2);
  });
}

async function checkDomApp(browser, url, options, scenes, game, label, out) {
  const host = {version:1, lobbyLabel:label, menuLabel:label === 'Lobby' ? 'Main Menu' : '回主選單',
    insets:{left:0,right:0,top:0,bottom:0}};
  const {page, errors} = await open(browser, url, options, scenes, host);
  const status = () => page.evaluate(() => ({state:cabinetGame.state(), exits, storage:{...localStorage}, scores}));
  const lobby = lobbyRegression(page, () => page.locator(game.home).evaluate(el => {
    const r = el.getBoundingClientRect();
    return {x:r.x+r.width/2,y:r.y+r.height/2};
  }), game.home);
  await page.evaluate(() => {
    window.testRound = () => window.__g ?? window.G?.api?.sim ?? window.G?.api?.live?.() ??
      (typeof state === 'object' ? state.player : undefined);
  });
  async function verify(state, name = state) {
    if (state !== 'title') await lobby.check(state);
    for (const [width,height] of [[320,640],[1080,2340],[844,390],[390,844]]) {
      await resizeDom(page,width,height);
      const path = join(out, [width,label,name].join('-') + '.png');
      await page.screenshot({path});
      const before = await status();
      assert.equal(before.state, state, path);
      const issues = await page.evaluate(({state,game}) => {
        const {left,right,top,bottom} = cabinetHost.insets;
        const problems = [];
        const visible = el => el.getClientRects().length && getComputedStyle(el).visibility !== 'hidden';
        const labels = [...document.querySelectorAll('a,button')].filter(el => visible(el) && el.textContent === cabinetHost.lobbyLabel);
        if (labels.length !== Number(state === 'title')) problems.push('lobby count');
        if (document.querySelector('a[href="../../"]:not([hidden])')) problems.push('web exit');
        const comment = document.querySelector('#scr .card .m p');
        if (comment && comment.getBoundingClientRect().right > comment.closest('.card').getBoundingClientRect().right)
          problems.push('result comment overflows card');
        const selector = state === 'title' ? game.home : state === 'play' ? game.pause :
          state === 'pause' || nameIsLoss() ? game.quit : game.back;
        function nameIsLoss() { return !!document.querySelector('#menu:not([hidden])'); }
        if (selector) {
          const button = document.querySelector(selector);
          if (!button || !visible(button) || !button.checkVisibility({opacityProperty:true})) return ['missing ' + selector];
          const r = button.getBoundingClientRect();
          const inside = box => box.left >= left && box.top >= top &&
            box.right <= innerWidth-right && box.bottom <= innerHeight-bottom;
          if (!inside(r)) problems.push([selector,r.toJSON()]);
          if (!button.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2))) problems.push('covered ' + selector);
          if (button.textContent.trim()) {
            const range = document.createRange();
            range.selectNodeContents(button);
            const text = range.getBoundingClientRect();
            if (!inside(text) || text.left < r.left || text.right > r.right ||
                text.top < r.top || text.bottom > r.bottom) problems.push(['clipped',text.toJSON(),r.toJSON()]);
          }
        }
        const card = document.querySelector('.cabinet .message-card');
        if (card && (state === 'pause' || state === 'result')) {
          const content = card.querySelector(state === 'pause' ? '.pause-build' : '.survival-route');
          const rect = content.getBoundingClientRect();
          for (const el of card.querySelectorAll('.start-button,.cabinet-menu')) {
            const b = el.getBoundingClientRect();
            if (b.left < rect.right && b.right > rect.left && b.top < rect.bottom && b.bottom > rect.top)
              problems.push('action overlaps card content');
          }
        }
        const canvas = document.querySelector('canvas');
        const box = canvas.getBoundingClientRect();
        if (box.width < innerWidth - 1 || box.height < innerHeight - 1) problems.push(['canvas',box.toJSON()]);
        return problems;
      }, {state,game});
      assert.deepEqual(issues, [], path + ' ' + JSON.stringify(issues));
      if (game.pause && state !== 'play') assert.equal(await page.evaluate(() => cabinetGame.pause()), false);
      if (!game.pause) assert.equal(await page.evaluate(() => typeof cabinetGame.pause), 'undefined');
      if (state === 'title') {
        await tapDom(page, game.home);
        before.exits.push(['title',before.scores.length,before.storage]);
        assert.deepEqual(await status(), before);
      }
    }
    console.log('App', label, name, '4 sizes');
  }
  async function back(selector) {
    const before = await status();
    await tapDom(page, selector);
    assert.deepEqual(await status(), {...before,state:'title'});
  }
  await verify('title');
  await lobby.remember();
  if (!game.pause) {
    // The lobby button consumes keydown while focused. Use the canvas controls.
    async function tapCanvas(id) {
      const point = await page.evaluate(id => {
        const b = __g.hud.b.find(button => button.id === id);
        return [b.x+b.w/2, b.y+b.h/2];
      }, id);
      await page.mouse.click(...point);
    }
    await lobby.start(() => page.evaluate(() => __g.hud.b.find(b => b.id === 'start').fn()));
    await scenes.play(page, async name => {
      if (name === 'debate') await verify('play');
      if (name === 'final') await verify('result');
    });
    await tapCanvas('again');
    await page.evaluate(() => { __g.update(.05); __g.render(); });
    await page.locator('#portal').waitFor({state:'visible'});
    assert.equal((await status()).state, 'title');
  } else if (game.start === '#startButton') {
    await lobby.start(() => page.locator(game.start).evaluate(el => el.click()));
    await page.evaluate(() => advance(20));
    await verify('play');
    await checkPause();
    await tapDom(page, game.start);
    await page.evaluate(() => {
      for (let i = 0; i < 4000 && ['levelup','playing'].includes(state.mode); i++) {
        if (state.mode === 'levelup') window.dispatchEvent(new KeyboardEvent('keydown', {key:'1'}));
        advance(1);
      }
    });
    await verify('result');
    await back(game.back);
    await checkSurvivorFrames(page);
  } else if (game.pause === '#pause' && game.back === '#scr .menu') {
    const start = async () => {
      await tapDom(page, '#scr .row:first-of-type button');
      await tapDom(page, '#scr > button');
      await page.evaluate(() => runLive(3));
    };
    await lobby.start(async () => {
      await page.locator('#scr .row:first-of-type button').first().evaluate(el => el.click());
      await page.locator('#scr > button').evaluate(el => el.click());
    });
    await page.evaluate(() => runLive(3));
    await verify('play');
    await checkPause();
    await start();
    await page.evaluate(() => { runLive(160); advance(30); });
    await verify('result', 'loss');
    await back(game.back);
    await start();
    await page.evaluate(() => { runLive(160, new Bot(1,7)); advance(30); });
    await page.waitForFunction(() => document.querySelector('.stars .on') &&
      document.querySelectorAll('.stars .on').length === G.save.stars[0], null, {polling:50});
    await verify('result');
    await back(game.back);
  } else {
    await scenes.play(page, async name => {
      if (name === 'loss') await verify('result', 'loss');
      if (name === game.result) await verify('result');
    }, {before:true});
    await back(game.back);
    await lobby.start(async () => {
      await page.locator(game.start).evaluate(el => el.click());
      // Giant Cat schedules the start on its next frame.
      if (game.introFrames) await page.evaluate(() => advance(1));
      await page.waitForFunction(() => cabinetGame.state() === 'play', null, {polling:50});
    });
    if (!game.introFrames) await page.evaluate(() => advance(1));
    if (game.introFrames) await page.evaluate(n => framesTo(n), game.introFrames);
    await verify('play');
    await checkPause();
  }
  async function checkPause() {
    assert.equal(await page.evaluate(() => cabinetGame.pause()), true);
    await verify('pause');
    await back(game.quit);
  }
  assert.equal((await status()).exits.length, 4);
  assert.deepEqual(errors, []);
  await page.close();
}

async function checkSurvivorFrames(page) {
  await page.evaluate(() => {
    const host = document.createElement('section');
    document.body.append(host);
    SurvivorPreview.mount(host, GAME_DATA, {kind:'move', id:GAME_DATA.boss.moves[0].id});
    SurvivorPractice.open(SurvivorData.defaults(), document.body);
  });
  for (const [file,ready] of [['preview','setPreviewVisible'], ['practice','updatePracticeData']]) {
    const iframe = await page.waitForSelector('iframe[src*="' + file + '.html"]', {state:'attached'});
    const frame = await iframe.contentFrame();
    await frame.waitForFunction(key => typeof window[key] === 'function', ready, {polling:50});
    assert(await frame.evaluate(() => {
      advance(10);
      return !!window.cabinetHost && !window.cabinetGame && !document.querySelector('.cabinet-lobby,.cabinet-menu') &&
        document.querySelector('canvas').width > 0;
    }), file);
  }
}
