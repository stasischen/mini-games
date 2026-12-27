import assert from 'node:assert/strict';

export async function setup(page) {
  await page.route('**/score-client.js*', route => route.fulfill({
    contentType:'text/javascript', body:'window.GameCabinet={submit(){}}'
  }));
  await page.addInitScript(() => localStorage.setItem('gs-q','2'));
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
    if (MGI18N.lang !== 'qps') {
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

export async function play(page,shot) {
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
}
