import {readFileSync} from 'node:fs';
import assert from 'node:assert/strict';

export async function setup(page) {
  // Use the same real score dependencies on both sides. With a legacy page
  // the shared client otherwise awaits its dynamic imports even when loaded,
  // so submitRun measures the prompt one microtask before it exists.
  const deps = ['i18n.js', 'lang/score/zh-Hant.js'].map(file => readFileSync(file, 'utf8'));
  await page.addInitScript({content: `if (location.search !== '?lang=qps') {
${deps.join('\n')}
}`});
  await page.emulateMedia({ reducedMotion: 'reduce' });
}

// The shared DOM audit includes hidden nodes. Park only the out-of-scope editor
// while playing, then restore it to open the actual practice iframe.
export async function ready(page) {
  // Keep each rounded HUD item on its own layer across frames. Otherwise
  // Chromium occasionally repaints the same rounded edges on a different grid.
  await page.addStyleTag({
    content:
      '*, *::before, *::after { transition: none !important; animation: none !important; } .health-wrap, .health-track, .health-fill, .hud-counter, .topbar, .back, .pause-button { will-change: transform; }',
  });
  if (!/lang=(qps|en)/.test(page.url())) return;
  await page.evaluate(() => {
    const panel = document.querySelector('#makerPanel');
    if (!panel.hidden) throw Error('Expected a hidden editor');
    const slot = document.createComment('editor');
    panel.replaceWith(slot);
    window.restoreEditor = () => slot.replaceWith(panel);
  });
}

export async function play(page, shot) {
  const click = (selector) => page.evaluate((s) => document.querySelector(s).click(), selector);
  const tick = (n) => page.evaluate((n) => advance(n), n);
  const capture = async (name) => {
    await page.evaluate(async () => {
      for (const a of document.getAnimations()) if (a.effect.getTiming().iterations !== Infinity) a.finish();
      await Promise.all([...document.images].map((i) => i.decode()));
    });
    await shot(name);
  };
  await page.selectOption('#survivalRoute', 'garden', { force: true });
  await capture('route');
  await page.selectOption('#survivalRoute', 'forest', { force: true });
  await click('#settingsButton');
  await click('#soundToggle');
  await click('#musicToggle');
  await capture('settings');
  await click('#closeSettingsButton');
  await page.evaluate(()=>{
    if (MGI18N.boardLabels==='survivor') {
      window.runScores=[];
      GameCabinet.submit=(...args)=>runScores.push(args);
    }
  });
  await click('#startButton');

  // Steer away from nearby threats and collect gems. Send normal gameplay
  // inputs at the shared clock's 50ms steps, including consecutive rewards.
  const drive = async (start, stop) =>
    page.evaluate(
      ([start, stop]) => {
        const key = (key, down = true) =>
          window.dispatchEvent(new KeyboardEvent(down ? 'keydown' : 'keyup', { key }));
        const priority = [
          'auto-heal',
          'item-cookie',
          'active-fortress',
          'active-ice',
          'active-tide',
          'big-water',
          'rapid-water',
          'multi-water',
          'water-ball',
          'cotton-cloud',
          'bounce-bean',
          'return-donut',
          'rainbow-straw',
          'honey-bees',
          'splash-water',
          'item-wall',
          'magnet',
          'water-bubble',
        ];
        for (let i = start; i < 10000; i++) {
          if (
            (stop === 'play' && i === 40) ||
            (stop === 'upgrade' && state.mode === 'levelup') ||
            (stop === 'boss' && state.boss && state.bossIntro <= 0) ||
            (stop === 'transition' && state.mode === 'transition')
          )
            return i;
          if (state.mode === 'levelup') {
            const order = state.pendingChoices.map((c) => {
              const v = priority.indexOf(c.id);
              return v >= 0 ? v : c.ability ? 17 : c.weaponId ? 21 : 22;
            });
            const n = order.indexOf(Math.min(...order));
            key(String(n + 1));
          }
          if (state.mode === 'levelup') continue;
          if (!['playing', 'transition'].includes(state.mode)) break;
          if (i % 6 === 0) {
            const p = state.player;
            let x = 0,
              y = 0;
            for (const e of [...state.enemies, ...state.enemyShots, ...(state.boss ? [state.boss] : [])]) {
              const dx = deltaX(e.x, p.x),
                dy = deltaY(e.y, p.y),
                d = Math.hypot(dx, dy) || 1;
              const r = e === state.boss ? 130 : 90;
              if (d < r) {
                x += (dx / d) * (r - d) * 2;
                y += (dy / d) * (r - d) * 2;
              }
              if (e === state.boss && d > 200) {
                x -= (dx / d) * 80;
                y -= (dy / d) * 80;
              }
            }
            if (!state.boss) {
              const gems = state.gems
                .map((g) => [deltaX(g.x, p.x), deltaY(g.y, p.y)])
                .sort((a, b) => Math.hypot(...a) - Math.hypot(...b));
              if (gems.length) {
                const [dx, dy] = gems[0];
                x -= (dx / Math.hypot(dx, dy)) * 55;
                y -= (dy / Math.hypot(dx, dy)) * 55;
              }
            }
            for (const k of ['a', 'd', 'w', 's']) key(k, false);
            if (Math.abs(x) > 25) key(x > 0 ? 'a' : 'd');
            if (Math.abs(y) > 25) key(y > 0 ? 'w' : 's');
            if (state.boss && i % 30 === 0) key(' ');
            if (state.skillCooldown <= 0 && (state.boss || Math.hypot(x, y) > 35)) key('e');
          }
          advance(1);
        }
        return state.mode;
      },
      [start, stop],
    );
  let frame = 0;
  for (const name of ['play', 'upgrade', 'boss', 'transition']) {
    frame = await drive(frame, name);
    assert.equal(typeof frame, 'number', name + ' stopped at ' + frame);
    await capture(name);
  }
  assert.equal(await drive(frame, 'won'), 'won');
  const skipScore = () =>
    page.evaluate(() =>
      document
        .querySelector('[data-game="survivor"]')
        ?.shadowRoot.querySelector('button[type=button]')
        ?.click(),
    );
  const run = await page.evaluate(()=>window.runScores && {elapsed:state.elapsed,calls:runScores});
  if (run) {
    assert.deepEqual(run.calls,[['survivor',Math.round(run.elapsed*100),{board:'best'}]]);
    console.log('Classroom win',run.elapsed,run.calls[0][1]);
  }
  await capture('won');
  await skipScore();
  await click('#startButton');
  await tick(20);
  await click('#pauseButton');
  await capture('pause');
  await click('#pauseBuild summary');
  await page.evaluate(() => {
    const tree = document.querySelector('#settingsSkillTree');
    tree.scrollIntoView({ block: 'start' });
    if (!tree.clientHeight || !tree.textContent) throw Error('Empty skill tree');
  });
  await capture('tree');
  await click('#pauseBuild summary');
  await page.evaluate(() => document.querySelector('.message-card').scrollTop = 0);
  await click('#trialEntry');
  await capture('confirm');
  await click('#trialConfirmNo');
  // Use a real pointer so Chromium applies the same focus-visible policy.
  await page.click('#startButton');
  assert.equal(
    await page.evaluate(() => {
      for (let i = 0; i < 4000 && ['levelup', 'playing'].includes(state.mode); i++) {
        if (state.mode === 'levelup') window.dispatchEvent(new KeyboardEvent('keydown', { key: '1' }));
        advance(1);
      }
      return state.mode;
    }),
    'over',
  );
  await capture('over');
  await skipScore();
  await click('#trialEntry');
  await capture('gallery');
  await click('.trial-choice');
  await capture('weapons');
  await page.keyboard.press('1');
  await tick(65);
  await capture('trial');
  const fight = (attack) =>
    page.evaluate((attack) => {
      for (let i = 0; i < 2000 && state.mode === 'playing'; i++) {
        if (attack && i % 4 === 0)
          for (const id of ['attackButton', 'specialButton', 'skillButton'])
            document.getElementById(id).click();
        advance(1);
      }
      return [state.mode, state.player.health > 0];
    }, attack);
  assert.deepEqual(await fight(true), ['trial-menu', true]);
  await capture('trial-win');
  await skipScore();
  await click('.trial-choice');
  await page.keyboard.press('1');
  assert.deepEqual(await fight(false), ['trial-menu', false]);
  await capture('trial-loss');
  await click('#trialBack');
  await page.evaluate(() => {
    window.restoreEditor?.();
    document.querySelector('#settingsButton').click();
    document.querySelector('#makerLink').click();
    document.querySelector('.maker-item-heading button').click();
  });
  const iframe = await page.waitForSelector('.practice-dock iframe', { state: 'attached' });
  const practice = await iframe.contentFrame();
  await practice.waitForFunction(() => window.updatePracticeData !== undefined, null, { polling: 100 });
  await practice.evaluate(() => advance(42));
  // The host editor is behind the practice dock. Audit its child independently.
  if (/lang=(qps|en)/.test(page.url()))
    await page.evaluate(() => document.querySelector('#makerPanel').remove());
  for (const name of ['practice', 'moves']) {
    if (name === 'moves') await practice.evaluate(() => document.querySelector('#practiceMenu').click());
    if (page.url().includes('lang=qps'))
      await practice.evaluate(() => {
        const bare = (s) => /\p{Script=Han}/u.test(s.replace(/［[^］]*］/g, ''));
        for (const el of document.querySelectorAll(':not(script,style)')) {
          for (const n of [...el.attributes, ...el.childNodes])
            if ([2, 3].includes(n.nodeType) && bare(n.nodeValue)) throw Error(n.nodeValue);
        }
        if (MGI18N.debug.drawn.size) throw Error([...MGI18N.debug.drawn].join(', '));
      });
    await capture(name);
  }
}
