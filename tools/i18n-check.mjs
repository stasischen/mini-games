// Run at repo root. See docs/I18N.md for dependencies and custom scenarios.
import { parse } from '@babel/parser';
import { parse as html } from 'parse5';
import { chromium } from 'playwright';
import { existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, writeFileSync, rmSync } from 'node:fs';
import { execFileSync, spawn } from 'node:child_process';
import { once } from 'node:events';
import { resolve } from 'node:path';
import assert from 'node:assert/strict';

const [, , slug, ...flags] = process.argv;
assert(slug && /^[a-z0-9-]+$/.test(slug), 'Expected home or game slug');
const home = slug === 'home', dir = home ? '.' : 'games/' + slug;
const read = f => readFileSync(f, 'utf8');
const han = /\p{Script=Han}/u;
const fail = (...args) => { console.error(...args); process.exitCode = 1; };
const allowFile = dir + '/lang/allow.json';
const allow = existsSync(allowFile) ? JSON.parse(read(allowFile)) : [];
for (const item of allow) assert(item.reason?.trim() && item.file && item.text);
const files = home ? ['index.html','style.css','assets/street.js','score-client.js','register-sw.js','i18n.js'] :
  readdirSync(dir,{recursive:true}).filter(f => !f.startsWith('lang/') && /\.(?:[cm]?js|html|css|json|svg)$/.test(f));
for (const file of files) {
  const src = read(dir + '/' + file);
  if (!han.test(src) && !src.includes('\\u')) continue;
  function check(value, line) {
    if (!han.test(value)) return;
    const match = allow.find(a => a.file === file && a.text === value && !a.seen);
    if (match) { match.seen = true; return; }
    fail(file + ':' + line, value.slice(0,140));
  }
  function js(code, line=1) {
    const tree = parse(code, {sourceType:'unambiguous', startLine:line,startColumn:0,startIndex:0});
    function visit(n) {
      if (!n || typeof n !== 'object') return;
      if (n.type === 'StringLiteral') check(n.value,n.loc.start.line);
      else if (n.type === 'TemplateElement') check(n.value.cooked ?? n.value.raw,n.loc.start.line);
      else for (const key in n) if (!['loc','extra','comments'].includes(key)) visit(n[key]);
    }
    visit(tree.program);
  }
  function css(code,line=1) {
    if (!han.test(code)) return;
    const parts = /\/\*[\s\S]*?\*\/|"(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*'/g;
    for (const m of code.matchAll(parts)) if (!m[0].startsWith('/') && han.test(m[0]))
      check(m[0].slice(1,-1),line+code.slice(0,m.index).split('\n').length-1);
  }
  function node(n) {
    const line = n.sourceCodeLocation?.startLine || 1;
    for (const a of n.attrs || []) check(a.value,line);
    if (n.nodeName === '#text') {
      const tag = n.parentNode.tagName;
      if (tag === 'script') {
        const type = n.parentNode.attrs.find(a=>a.name==='type')?.value || '';
        if (['','module','text/javascript','application/javascript'].includes(type)) js(n.value,line);
        else if (type.includes('json') || type==='importmap') js('('+n.value+')',line);
        else check(n.value,line);
      }
      else if (tag === 'style') css(n.value,line);
      else check(n.value.trim(),line);
    }
    for (const child of n.childNodes || []) node(child);
    if (n.content) node(n.content);
  }
  if (/\.(html|svg)$/.test(file)) node(html(src,{sourceCodeLocationInfo:true}));
  else if (file.endsWith('.css')) css(src);
  else js(file.endsWith('.json') ? '('+src+')' : src);
}
for (const item of allow) if (!item.seen) fail('Unused exception',item);
console.log(slug,'static',files.length,'files',allow.length,'exceptions',process.exitCode ? 'FAIL' : 'PASS');
if (flags.includes('--static')) process.exit(process.exitCode || 0);

mkdirSync('test-results',{recursive:true});
const out = mkdtempSync('test-results/'+slug+'-'), base = out+'/original';
console.log('Screenshots',out);
const servers = [];
async function serve(path) {
  const p = spawn('python3',['-u','-m','http.server','0','--bind','127.0.0.1','--directory',path],{stdio:['ignore','pipe','ignore']});
  servers.push(p);
  const [line] = await Promise.race([once(p.stdout,'data'),once(p,'exit')]);
  return 'http://127.0.0.1:'+String(line).match(/port (\d+)/)[1]+'/';
}
function fixed() {
  let seed=17, ms=0, id=0;
  Math.random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  Date.now=()=>1700000000000+ms;
  performance.now=()=>ms;
  const queue=new Map();
  window.requestAnimationFrame=fn=>{queue.set(++id,fn);return id};
  window.cancelAnimationFrame=i=>queue.delete(i);
  window.advance=n=>{
    for(let i=0;i<n;i++) {
      ms+=50;
      const batch=[...queue.values()];
      queue.clear();
      for(const fn of batch) fn(ms);
    }
  };
}
// Read coordinates only. Send normal input, never edit balls, timers, saves or scores.
async function breakout(page, shot) {
  const tick=n=>page.evaluate(n=>advance(n),n);
  async function click(id) {
    const point=await page.evaluate(id=>inspectGame().buttons[id],id);
    assert(point,id);
    await page.mouse.click(...point);
    await tick(8);
  }
  await click('dex'); await shot('dex'); await click('back');
  await click('snd'); await click('go');
  await page.keyboard.press('Enter'); await tick(45); await shot('play');
  await page.keyboard.press('Escape'); await tick(2); await shot('pause');
  await page.keyboard.press('Escape');
  const result=await page.evaluate(()=>{
    const canvas=document.querySelector('#game');
    for(let i=0;i<6000;i++) {
      const {mode,x,serve}=inspectGame();
      if(mode==='result') break;
      if(serve) window.dispatchEvent(new KeyboardEvent('keydown',{key:'Enter'}));
      if(x!=null) canvas.dispatchEvent(new PointerEvent('pointermove',{pointerType:'mouse',clientX:x,clientY:300}));
      advance(1);
    }
    advance(50);
    return [inspectGame().mode,JSON.parse(localStorage['demolition-v1'])];
  });
  await shot('result');
  console.log('Result',result[0],JSON.stringify(result[1]));
  assert(result[0]==='result' && result[1].open===1 && result[1].win.apt && !result[1].sound);
  return result[1];
}
function audit() {
  const missing=[];
  function scan(root) {
    for(const el of root.querySelectorAll('*')) {
      if(['SCRIPT','STYLE'].includes(el.tagName)) continue;
      for(const n of [...el.attributes,...el.childNodes]) {
        if(n.nodeType!==2 && n.nodeType!==3) continue;
        const text=n.nodeValue;
        if(/\p{Script=Han}/u.test(text.replace(/［[^］]*］/g,''))) missing.push(text);
      }
      if(el.shadowRoot) scan(el.shadowRoot);
    }
  }
  scan(document);
  const {used,drawn}=MGI18N.debug;
  return {used:[...used],drawn:[...drawn],missing};
}
const custom=dir+'/tools/i18n-scenes.mjs';
const scenes=existsSync(custom) ? await import(resolve(custom)) : null;
let browser;
try {
  mkdirSync(base);
  execFileSync('git',['archive','origin/main','-o',resolve(out,'base.tar')]);
  execFileSync('tar',['-xf',out+'/base.tar','-C',base]);
  rmSync(out+'/base.tar');
  const urls=[await serve(base),await serve('.')];
  browser=await chromium.launch({args:['--mute-audio','--no-proxy-server','--host-resolver-rules=MAP * ~NOTFOUND, EXCLUDE 127.0.0.1']});
  for(const [width,height] of [[390,844],[844,390]]) {
    let save, oldStorage;
    const originals=new Map();
    for(const version of ['before','after','qps']) {
      const before=version==='before', qps=version==='qps';
      const page=await browser.newPage({viewport:{width,height},deviceScaleFactor:1,serviceWorkers:'block'});
      page.on('pageerror',e=>fail(e.message));
      page.on('console',m=>{if(m.type()==='error')fail(m.text())});
      await page.addInitScript(fixed);
      if(slug==='breakout') await page.route('**/game.js*',async r=>{
        const response=await r.fetch();
        const hook=`window.inspectGame=()=>{
          const b=G?.balls.slice().sort((a,b)=>b.y-a.y)[0];
          return {mode,x:b && (OX+b.x+Math.sin(clock*2)*13)*SC,serve:b?.on,
            buttons:Object.fromEntries(UI.map(o=>[o.id,[(o.x+o.w/2)*SC,(o.y+o.h/2)*SC]]))};
        };`;
        await r.fulfill({response,body:(await response.text()).replace(/\}\)\(\);\s*$/,()=>hook+'})();')});
      });
      await scenes?.setup?.(page);
      await page.goto(urls[before?0:1]+(home?'':'games/'+slug+'/')+(qps?'?lang=qps':''),{waitUntil:'networkidle'});
      await page.evaluate(async()=>{
        for(const img of document.images) img.loading='eager';
        await Promise.all([...document.images].map(img=>img.decode()));
        if (window.inspectGame) await Promise.all([...document.fonts].map(f=>f.load()));
        await document.fonts.ready;
        advance(42);
      });
      const names=[];
      async function shot(name) {
        names.push(name);
        const path=out+'/'+width+'-'+version+'-'+name;
        const buf=await page.screenshot({path:path+'.png',fullPage:home});
        if(before) originals.set(name,buf);
        else if(!qps) {
          if(!originals.has(name) || !buf.equals(originals.get(name))) fail(width,name,'DIFF');
          else console.log(width,name,'identical');
        } else {
          const debug=await page.evaluate(audit);
          writeFileSync(path+'.json',JSON.stringify(debug,null,2));
          if(debug.missing.length) fail(name,'DOM',debug.missing);
          console.log(width,name,'qps keys',debug.used.length,'canvas candidates',debug.drawn);
        }
      }
      await scenes?.ready?.(page);
      await shot(home?'home':'title');
      if(slug==='breakout') {
        const result=await breakout(page,shot);
        if(before) {
          save=result;
          oldStorage=await page.context().storageState();
          oldStorage.origins[0].origin=new URL(urls[1]).origin;
        }
        else assert.deepEqual(result,save);
        if(version==='after') {
          // Restore the old origin's actual stored bytes in an otherwise fresh profile.
          const restored=await browser.newPage({storageState:oldStorage,viewport:{width,height},serviceWorkers:'block'});
          await restored.route('**/game.js*',async r=>{
            const response=await r.fetch();
            const body=(await response.text()).replace(/\}\)\(\);\s*$/, 'window.loadedSave=SV;})();');
            await r.fulfill({response,body});
          });
          await restored.goto(urls[1]+'games/breakout/');
          assert.deepEqual(await restored.evaluate(()=>window.loadedSave),save);
          console.log(width,'old save read by game: identical');
          await restored.close();
        }
      } else if(scenes) await scenes.play(page,shot);
      else if(!home) fail('Only title tested. Add '+custom+' for gameplay.');
      assert.deepEqual(names,[...originals.keys()]);
      await page.close();
    }
  }
} finally {
  await browser?.close();
  servers.forEach(p=>p.kill());
  rmSync(base,{recursive:true,force:true});
}
