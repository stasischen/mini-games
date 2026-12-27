// From the repo root: node games/banquet-turf/tools/i18n-parts.mjs <slug>
// Extra Chrome checks for the five games that share this migration.
import '../../../tools/test-lock.mjs';
import { chromium } from 'playwright';
import { execFileSync, spawn } from 'node:child_process';
import { once } from 'node:events';
import { readFileSync } from 'node:fs';
import assert from 'node:assert/strict';

const [, , slug, rev = 'a451367'] = process.argv;
assert(['banquet-turf','xiaxia-live','dog-run','giant-cat','dragon-king-shrimp'].includes(slug));
const root = 'games/' + slug + '/';
const read = file => readFileSync(root + file, 'utf8');
const previous = file => execFileSync('git', ['show', rev + ':' + file], {maxBuffer: 5e6});
const scripts = [...read('index.html').matchAll(/<script src="(js\/[^"?]+\.js)/g)].map(m => m[1]);
const readers = scripts.filter(file => read(file).includes('MGI18N') || file === 'js/sim.js' && slug === 'giant-cat');
assert(readers.length || slug === 'dog-run');
const old = new Map(['score-client.js',root+'index.html',...scripts.map(file => root+file)]
  .map(file => [file,previous(file)]));
const server = spawn('python3', ['-u','-m','http.server','0','--bind','127.0.0.1'], {stdio:['ignore','pipe','ignore']});
let browser;
try {
  const [line] = await once(server.stdout,'data');
  const base = 'http://127.0.0.1:' + String(line).match(/port (\d+)/)[1] + '/';
  browser = await chromium.launch({channel:'chrome',args:['--mute-audio','--no-proxy-server',
    '--host-resolver-rules=MAP * ~NOTFOUND, EXCLUDE 127.0.0.1']});
  async function test(mode, target, entry = 'index.html') {
    const page = await browser.newPage({viewport:{width:390,height:844},serviceWorkers:'block'});
    const errors = [], seen = new Set();
    let fault = mode === 'drop';
    page.on('pageerror', e => errors.push(e.message));
    page.on('console', m => {
      if (m.type() !== 'error') return;
      if (m.text().startsWith('Failed to load resource:') && m.location().url.split('?')[0] === base+root+target) return;
      errors.push(m.text());
    });
    await page.route('**/*', route => {
      const file = new URL(route.request().url()).pathname.slice(1);
      const hit = file === root + target;
      if (file.startsWith(root)) seen.add(file.slice(root.length));
      if (hit && fault) return route.fulfill({status:503,body:''});
      const useOld = mode === 'one-new' ? !hit : mode === 'one-old' ? hit :
        mode === 'cached' && (hit || file === root + 'index.html');
      if (useOld && old.has(file)) return route.fulfill({body:old.get(file),
        contentType:file.endsWith('.html') ? 'text/html; charset=utf-8' : 'application/javascript'});
      return route.continue();
    });
    try {
      await page.goto(base + root + entry);
      if (fault) {
        const dialog = page.locator('#loadError');
        await dialog.waitFor({timeout:12000});
        assert.equal(await dialog.innerText(), await page.evaluate(() => MGI18N.t('loadError')));
        assert.equal(await page.evaluate(() => !!(window.G?.api || window.G?.dbg || window.__game)), false);
        if (target !== 'js/main.js') assert(!seen.has('js/main.js'));
        await page.context().setOffline(true);
        await page.waitForFunction(() => !navigator.onLine);
        fault = false;
        await Promise.all([page.waitForEvent('load'), page.context().setOffline(false)]);
      }
      await page.waitForFunction(([game,entry]) => {
        if (entry !== 'index.html') return window.G?.ready;
        if (game === 'dog-run') return window.__game?.st === 'title';
        if (game === 'banquet-turf') return window.G?.dbg?.state === 'title';
        if (game === 'xiaxia-live') return window.G?.ready && G.api.on() === 'title';
        return document.querySelector('#load').hidden &&
          (game === 'giant-cat' ? window.G?.api?.on() : window.G?.api?.state) === 'title';
      }, [slug,entry], {timeout:60000});
      assert(seen.has(target), target);
      if (entry === 'index.html') {
        if (mode !== 'one-new' || target !== 'js/sim.js')
          assert(await page.evaluate(game => window.MGI18N?.has(game),slug));
        assert.match(await page.title(),/\p{Script=Han}/u);
        if (slug === 'banquet-turf') {
          const [x,y] = await page.evaluate(() => {
            const b = G.dbg.hud.btn.find(b => b.id === 'go');
            return [b.x+b.w/2,b.y+b.h/2];
          });
          await page.mouse.click(x,y);
        } else if (slug === 'dog-run') await page.keyboard.press('Enter');
        else if (slug === 'xiaxia-live') await page.locator('#scr button').first().click();
        else {
          const levels = await page.locator('#lv button').allTextContents();
          assert.equal(levels.length,3);
          assert(levels.every(t => /\p{Script=Han}/u.test(t)));
          await page.click('#start');
        }
        await page.waitForFunction(game => {
          if (game === 'dog-run') return __game.st === 'run';
          if (game === 'banquet-turf') return G.dbg.state !== 'title';
          return (game === 'dragon-king-shrimp' ? G.api.state : G.api.on()) !== 'title';
        },slug);
      }
      assert.deepEqual(errors,[]);
      console.log('PASS',slug,mode,target,entry);
    } catch(e) {
      console.error('FAIL',slug,mode,target,entry,errors);
      throw e;
    } finally { await page.close(); }
  }
  for (const file of readers)
    for (const mode of ['one-new','one-old','cached']) await test(mode,file);
  const required = slug === 'dog-run' ? ['lib/three.module.min.js','fur.js'] :
    ['lib/three.min.js','js/config.js','js/main.js'];
  for (const file of required) await test('drop',file);
  if (slug === 'xiaxia-live') await test('drop','js/config.js','tools/peek.html');
} finally {
  await browser?.close();
  server.kill();
}
