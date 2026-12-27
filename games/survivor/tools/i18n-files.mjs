// Run from the repo root. The shared mix test covers SW transitions. Here one
// script at a time crosses the release boundary, including both embedded pages.
import '../../../tools/test-lock.mjs';
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {readFileSync, readdirSync, existsSync} from 'node:fs';
import {createServer} from 'node:http';
import {once} from 'node:events';
import {extname} from 'node:path';
import {chromium} from 'playwright';

const root = 'games/survivor/';
const rev = process.argv[2] || 'a451367';
const git = (...args) => execFileSync('git',args,{encoding:'utf8'}).trim();
const commit = git('rev-parse','--verify','--end-of-options',rev+'^{commit}');
const old = new Set(git('ls-tree','-r','--name-only',commit,root,'score-client.js').split('\n'));
const files = readdirSync(root,{recursive:true}).filter(f => f.endsWith('.js') &&
  old.has(root+f) && /\b(MGI18N|SurvivorZh|survivorArgs)\b/.test(readFileSync(root+f,'utf8')));
assert(files.includes('data/defaults.js') && files.includes('engine/state.js'));
const types = {'.html':'text/html; charset=utf-8','.css':'text/css','.js':'text/javascript',
  '.webp':'image/webp','.svg':'image/svg+xml','.png':'image/png'};
const cache = new Map();
let single, legacy, fault, requested;
const server = createServer((req,res) => {
  let file = new URL(req.url,'http://localhost').pathname.slice(1);
  if (file.endsWith('/')) file += 'index.html';
  if (!/^(games\/survivor\/|lang\/score\/|assets\/|[\w.-]+$)/.test(file) || !existsSync(file))
    return res.writeHead(404).end();
  requested.add(file);
  if (file === fault) return res.writeHead(503).end();
  const useOld = (file === root+single ? !legacy : legacy) && old.has(file);
  const key = (useOld ? 'old:' : 'new:') + file;
  if (!cache.has(key)) cache.set(key, useOld ? execFileSync('git',['show',commit+':'+file],
    {maxBuffer:16000000}) : readFileSync(file));
  res.writeHead(200,{'Content-Type':types[extname(file)] || 'application/octet-stream',
    'Cache-Control':'no-store'}).end(cache.get(key));
});
server.listen(0,'127.0.0.1');
await once(server,'listening');
const url = 'http://127.0.0.1:'+server.address().port+'/'+root;
let browser;
try {
  browser = await chromium.launch({channel:'chrome',args:['--mute-audio','--no-proxy-server',
    '--host-resolver-rules=MAP * ~NOTFOUND, EXCLUDE 127.0.0.1']});
  const page = await browser.newPage({serviceWorkers:'block',viewport:{width:844,height:390}});
  const errors = [];
  page.on('pageerror',e => errors.push(e.message));
  page.on('console',m => {
    if (m.type()==='error' && !m.text().startsWith('Failed to load resource:')) errors.push(m.text());
  });
  async function run(file, oldPage, drop, frame, maker=false) {
    const isolatedData = oldPage && drop && file?.startsWith('data/');
    single=file; legacy=oldPage; fault=isolatedData && frame ? null : drop; requested=new Set();
    const label=[oldPage?'old':'new',file,drop,frame,maker?'maker':''].filter(Boolean).join(' ');
    try {
      await page.goto(url+(maker?'maker/':''));
      if (maker) await page.waitForSelector('#makerPanel:not([hidden])',{timeout:5000});
      let target=page;
      if (frame) {
        // Let the host supply a real payload before failing the child's own bootstrap.
        if (isolatedData) { requested.clear(); fault=drop; }
        await page.evaluate(name=>{
          const data=SurvivorData.defaults();
          if (name==='practice') SurvivorPractice.open(data,document.body);
          else SurvivorPreview.mount(document.body.appendChild(document.createElement('div')),data,
            {kind:'card',id:'water-attack',level:1});
        },frame);
        const el=await page.waitForSelector('iframe[src*="'+frame+'.html"]',{state:'attached',timeout:5000});
        target=await el.contentFrame();
        await target.waitForURL('**/'+frame+'.html*',{timeout:5000});
      }
      if (file) assert(requested.has(root+file),file);
      if (drop) assert(requested.has(drop),drop);
      if (isolatedData || (drop && file===frame+'.html')) {
        const dialog=target.locator('#mgLoadError');
        assert(await dialog.isVisible());
        const notice=await dialog.innerText();
        assert(await dialog.evaluate(el=>el.matches(':modal')));
        assert(await target.evaluate(()=>window.mgLoadBlocked && !window.SurvivorData &&
          !window.Survivor && !window.updatePracticeData && !window.setPreviewVisible));
        if (!isolatedData || file==='data/defaults.js')
          assert(await target.evaluate(()=>!window.SURVIVOR_DEFAULTS));
        assert.deepEqual(errors,[]);
        await page.context().setOffline(true);
        await target.waitForFunction(()=>!navigator.onLine);
        fault=null;
        const reload=target.waitForNavigation({timeout:10000});
        await page.context().setOffline(false);
        await reload;
        assert(!await dialog.count());
        assert.equal(notice,await target.evaluate(()=>MGI18N.t('loadError')));
      } else if (drop && !drop.includes('zh-Hant') && drop!=='i18n.js') {
        const dialog=target.locator('#loadError');
        assert(await dialog.isVisible());
        assert.equal(await dialog.innerText(),await target.evaluate(()=>MGI18N.t('loadError')));
        assert(!requested.has(root+'input.js'));
        fault=null;
        await Promise.all([page.waitForEvent('load'),page.evaluate(()=>dispatchEvent(new Event('online')))]);
      }
      assert.deepEqual(errors,[]);
      const reader = file==='practice-host.js' ? page : target;
      assert(await reader.evaluate(()=>globalThis.MGI18N?.has('survivor')));
      if (frame) {
        assert(await target.evaluate(name => typeof window[name]==='function',
          frame==='practice'?'updatePracticeData':'setPreviewVisible'));
      } else if (!maker) {
        assert(await page.locator('#startButton').isVisible());
        await page.click('#startButton',{timeout:3000});
        assert(await page.locator('#overlay').isHidden());
      }
      assert.deepEqual(errors,[]);
      console.log('PASS',label);
    } catch(e) { console.error('FAIL',label,errors); throw e; }
  }
  // Legacy data/load.js already wrote the rest of the manifest into the parser.
  for (const frame of [null,'practice','preview'])
    for (const drop of [root+'startup.js','i18n.js','lang/score/zh-Hant.js',root+'lang/zh-Hant.js'])
      await run('data/defaults.js',true,drop,frame);
  for (const file of files) {
    if (file.startsWith('data/') && file!=='data/defaults.js')
      await run(file,true,root+'startup.js');
    const frame=file==='preview-engine.js'?'preview':file.startsWith('practice-')?'practice':null;
    for (const oldPage of [true,false]) await run(file,oldPage,null,frame);
  }
  await run('data/defaults.js',true,null,null,true);
  for (const file of ['startup.js','data/defaults.js','engine/state.js','render/hud.js'])
    await run(null,false,root+file);
  for (const frame of ['practice','preview']) {
    await run('data/load.js',true,null,frame);
    for (const drop of ['i18n.js','lang/score/zh-Hant.js',root+'lang/zh-Hant.js'])
      await run(frame+'.html',false,drop,frame);
    for (const drop of ['i18n.js',root+'lang/zh-Hant.js']) await run(null,false,drop,frame);
  }
  console.log(files.length,'scripts in both directions PASS');
} finally {
  await browser?.close();
  server.close();
}
