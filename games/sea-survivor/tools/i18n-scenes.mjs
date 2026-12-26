import assert from 'node:assert/strict';

// Inspect positions and progress only. All play goes through keyboard or pointer input.
export async function setup(page) {
  await page.route('**/game.js*', async route => {
    const response = await route.fetch();
    const hook = `window.inspectGame = () => ({
      mode, paused, save: SV, win: R?.win,
      buttons: Object.fromEntries(UI.map(b => [b.id, [(b.x + b.w/2)*SC, (b.y + b.h/2)*SC]])),
      cards: G?.cards, ready: G?.cardT > .3, power: G?.ult,
      hp: G?.p.hp, time: G?.t, level: G?.lv, weapons: G?.w4, boss: !!G?.boss,
      player: G?.p, bugs: G?.bugs, drops: G?.drops, blocked: inItem
    });`;
    await route.fulfill({ response, body: (await response.text()).replace(/\}\)\(\);\s*$/, () => hook + '})();') });
  });
}

// The checker visits the original, current and pseudo pages in order per viewport.
let original;
async function checkSave(page) {
  const raw = await page.evaluate(() => localStorage.getItem('it-flies-v1'));
  assert(raw);
  const save = JSON.parse(raw);
  if (!await page.evaluate(() => window.MGI18N?.has('sea-survivor'))) {
    original = { save, storage: await page.context().storageState() };
    return;
  }
  assert.deepEqual(save, original.save);
  if (new URL(page.url()).searchParams.has('lang')) return;
  original.storage.origins[0].origin = new URL(page.url()).origin;
  const restored = await page.context().browser().newPage({
    locale: 'en-US', storageState: original.storage, viewport: page.viewportSize(), serviceWorkers: 'block'
  });
  const errors = [];
  restored.on('pageerror', e => errors.push(e.message));
  restored.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });
  try {
    await setup(restored);
    await restored.goto(page.url() + '?lang=en', { waitUntil: 'networkidle' });
    assert.equal(await restored.evaluate(() => MGI18N.lang), 'zh-Hant');
    assert.deepEqual(await restored.evaluate(() => JSON.parse(JSON.stringify(inspectGame().save))), original.save);
    assert.deepEqual(errors, []);
    console.log(page.viewportSize().width, 'old save and English fallback verified');
  } finally {
    await restored.close();
  }
}

export async function play(page, shot) {
  const tick = n => page.evaluate(n => advance(n), n);
  const key = async k => { await page.keyboard.press(k); await tick(4); };
  async function click(id) {
    const point = await page.evaluate(id => inspectGame().buttons[id], id);
    assert(point, id);
    await page.mouse.click(...point);
    await tick(6);
  }
  async function pause() {
    await key('p');
    assert(await page.evaluate(() => inspectGame().paused));
    await shot('pause');
    await key('p');
  }
  async function result(win) {
    await tick(100);
    const state = await page.evaluate(() => inspectGame());
    assert.equal(state.mode, 'result');
    assert.equal(!!state.win, win, JSON.stringify([state.time, state.level, state.weapons, state.save]));
    await shot(win ? 'win' : 'loss');
  }
  await page.evaluate(() => {
    window.input = (key, down) => dispatchEvent(new KeyboardEvent(down ? 'keydown' : 'keyup', { key }));
    window.tap = key => { input(key, true); input(key, false); };
  });
  await click('sound');
  await key('ArrowRight'); await shot('selection'); await key('ArrowLeft');
  await click('shop'); await shot('shop'); await click('back');
  await key('Enter'); await tick(42); await shot('tutorial'); await pause();
  await page.evaluate(() => {
    for (let i = 0; i < 3500 && inspectGame().mode !== 'result'; i++) {
      if (inspectGame().mode === 'level') tap('1');
      advance(1);
    }
  });
  await result(false); await key('Enter'); await tick(125); await shot('play');
  async function fight(stop) {
    await page.evaluate(stop => {
      const order = ['coil', 'racket', 'slipper', 'duster', 'amulet', 'fan', 'vacuum', 'soup', 'drink'];
      function move() {
        const { player, bugs, drops, blocked } = inspectGame();
        let best = -Infinity, direction = [0, 0];
        for (let dx = -1; dx <= 1; dx++) for (let dy = -1; dy <= 1; dy++) {
          const x = player.x + dx * 44, y = player.y + dy * 44;
          if (x < 35 || x > 825 || y < 80 || y > 1080 || blocked(x, y, 11)) continue;
          const distance = o => Math.hypot(o.x - x, o.y - y);
          let score = -Math.hypot(x - 430, y - 560) / 320;
          for (const bug of bugs) score -= Math.max(0, 115 - distance(bug)) ** 2 / 1100;
          for (const d of drops) if (!d.mag) score += 160 / (distance(d) + 32);
          if (score > best) { best = score; direction = [dx, dy]; }
        }
        const [x, y] = direction;
        input('a', x < 0); input('d', x > 0); input('w', y < 0); input('s', y > 0);
      }
      for (let i = 0; i < 8500; i++) {
        const { mode, ready, cards, power, boss } = inspectGame();
        if (mode === 'result' || stop === mode || (stop === 'boss' && boss)) break;
        if (mode === 'level' && ready) {
          const rank = cards.map(c => c.t === 'evo' ? -1 : order.includes(c.k) ? order.indexOf(c.k) : 99);
          tap(String(rank.indexOf(Math.min(...rank)) + 1));
        } else if (mode === 'play') {
          if (power >= 1) tap('Enter');
          if (i % 4 === 0) move();
        }
        advance(1);
      }
    }, stop);
  }
  await fight('level'); await tick(10); await shot('level');
  await fight('boss'); await tick(6); await shot('boss'); await fight('result'); await result(true);
  await checkSave(page);
}
