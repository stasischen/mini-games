// Run at repo root. See docs/I18N.md for dependencies and custom scenarios.
import { compare, watchEnglish, auditEnglish } from './i18n-english.mjs';
import { parse } from '@babel/parser';
import { parse as html } from 'parse5';
import { chromium } from 'playwright';
import { existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, writeFileSync, rmSync } from 'node:fs';
import { execFileSync, spawn } from 'node:child_process';
import { once } from 'node:events';
import { resolve } from 'node:path';
import assert from 'node:assert/strict';

const [, , slug, ...flags] = process.argv;
if (!flags.includes('--static') && !flags.includes('--write-fallback')) await import('./test-lock.mjs');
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
// Read the registration as syntax, without running game code in Node.
function dictionary(file, scope, code='zh-Hant', raw=false) {
  if (!existsSync(file)) {
    fail('Missing dictionary:', file);
    return new Map(); // Still list hardcoded strings before the first extraction.
  }
  const body = parse(read(file)).program.body;
  const call = body.find(n => n.expression?.callee?.object?.name === 'MGI18N'
    && n.expression.callee.property.name === 'add')?.expression;
  const [id, lang, data] = call?.arguments || [];
  assert(id?.value === scope && lang?.value === code && data?.type === 'ObjectExpression',
    file + ': expected MGI18N.add with a '+code+' object literal for ' + scope);
  // A value may name a top-level `globalThis.X = {...}` table (survivor keeps its saved defaults that way).
  for (const prop of data.properties) if (prop.value?.type === 'Identifier') {
    const table = body.find(n => n.expression?.left?.object?.name === 'globalThis'
      && n.expression.left.property.name === prop.value.name)?.expression.right;
    if (table) prop.value = table;
  }
  if (raw) return data;
  const entries = new Map();
  for (const prop of data.properties) {
    const key = prop.key?.value ?? prop.key?.name;
    assert(typeof key === 'string' && !prop.computed, file + ': expected a literal key');
    entries.set(key, prop.value);
  }
  return entries;
}
const dictionaries = new Map([[slug, dictionary(dir+'/lang/zh-Hant.js', slug)]]);
if (home) dictionaries.set('score', dictionary('lang/score/zh-Hant.js','score'));
const english = read(dir+'/index.html').includes("MGI18N.load(['en'])") || existsSync(dir+'/lang/en.js');
if (english) {
  for (const [scope,path] of [[slug,dir+'/lang'],['score','lang/score']]) {
    const zh = dictionary(path+'/zh-Hant.js',scope,'zh-Hant',true);
    const en = dictionary(path+'/en.js',scope,'en',true);
    compare(zh,en,scope);
  }
}
const used = new Set();
function reportUnused() {
  for (const [scope, dict] of dictionaries) {
    const unused = [...dict.keys()].filter(k => !used.has(scope+'.'+k));
    if (unused.length) console.warn(scope, 'possibly unused keys:', unused.join(', '));
  }
}
// Keep old URLs for cached pages. A new document also carries its own emergency copy.
// Generate from the actual blocking scripts, never from translations maintained twice.
function fallbacks(src, file) {
  const backup = /\n<script data-mg-fallback>[\s\S]*?<\/script>/g;
  const clean = src.replace(backup, '');
  const seen = [];
  const output = clean.replace(/<script\s+src=["']([^"']+)["']\s*><\/script>/g, (tag, url) => {
    const path = resolve(dir, file, '..', url.split('?')[0]);
    const scope = path === resolve('i18n.js') ? null :
      path === resolve('lang/score/zh-Hant.js') ? 'score' :
      path === resolve(dir,'lang/zh-Hant.js') ? slug : undefined;
    if (scope === undefined) return tag;
    seen.push(scope);
    let condition = scope ? "!MGI18N.has('" + scope + "')" : '!window.MGI18N';
    const code = read(path).trimEnd().replace(/<\/script/gi, m => '<\\/' + m.slice(2));
    // A failed fetch may return a registered but older dictionary from the worker.
    if (scope === slug && code.includes('MGI18N.boardLabels ='))
      condition += " || MGI18N.boardLabels !== '" + slug + "'";
    const version = code.match(/MGI18N\.contentVersions\[['"]([^'"]+)['"]\]\s*=\s*['"]([^'"]+)['"]/);
    if (scope === slug && version)
      condition += ' || MGI18N.contentVersions?.[' + JSON.stringify(version[1]) + '] !== ' + JSON.stringify(version[2]);
    return tag + '\n<script data-mg-fallback>\nif (' + condition + ') {\n' + code + '\n}\n</script>';
  });
  if ((file === 'index.html' || seen.length) &&
      !(seen[0] === null && seen.at(-1) === slug &&
        (seen.length === 2 || (seen.length === 3 && seen[1] === 'score')))) {
    fail(file,'Expected blocking i18n.js, optional score, then game zh-Hant.js');
    return clean;
  }
  if (output !== src) {
    if (flags.includes('--write-fallback')) writeFileSync(dir+'/'+file, output);
    else fail(file,'Missing or stale fallback. Run node tools/i18n-check.mjs '+slug+' --write-fallback');
  }
  return clean;
}
// A cached document cannot provide the new HTML dialog or even the i18n API.
function recovery(src, file) {
  const marker = /^([ \t]*)\/\/ mg-recovery(?: begin\n[\s\S]*?^\1\/\/ mg-recovery end)?$/gm;
  const output = src.replace(marker, (_, indent) => {
    const message = dictionaries.get(slug).get('loadError')?.value;
    assert(typeof message === 'string' && han.test(message), file+': missing zh-Hant loadError');
    used.add(slug+'.loadError');
    return [
      '// mg-recovery begin',
      'function mgLoadFailed() {',
      '  if (window.mgLoadBlocked) return;',
      '  window.mgLoadBlocked = true;',
      "  const box = document.createElement('dialog');",
      "  box.id = 'mgLoadError';",
      '  box.textContent = '+JSON.stringify(message)+';',
      '  box.oncancel = e => e.preventDefault();',
      '  (document.body || document.documentElement).append(box);',
      '  box.showModal();',
      "  window.addEventListener('online', () => location.reload(), {once:true});",
      '}',
      '// mg-recovery end'
    ].map(line=>indent+line).join('\n');
  });
  if (output !== src) {
    if (flags.includes('--write-fallback')) writeFileSync(dir+'/'+file, output);
    else fail(file,'Stale recovery code. Run node tools/i18n-check.mjs '+slug+' --write-fallback');
  }
  if (src.includes('mgLoadFailed(') && !marker.test(src)) fail(file,'Missing // mg-recovery');
  return output.replace(marker, block => '\n'.repeat(block.split('\n').length-1));
}
for (const file of files) {
  const raw = read(dir + '/' + file);
  const src = file.endsWith('.html') ? fallbacks(raw, file) :
    /\.[cm]?js$/.test(file) ? recovery(raw, file) : raw;
  const scope = file === 'score-client.js' ? 'score' : slug;
  function reference(key, line) {
    const id = scope+'.'+key;
    used.add(id);
    if (!dictionaries.get(scope).has(key)) fail(file+':'+line,'Missing zh-Hant key:',id);
  }
  function check(value, line) {
    if (!han.test(value)) return;
    const match = allow.find(a => a.file === file && a.text === value && !a.seen);
    if (match) { match.seen = true; return; }
    fail(file + ':' + line, value.slice(0,140));
  }
  function js(code, line=1) {
    const tree = parse(code, {sourceType:'unambiguous', startLine:line,startColumn:0,startIndex:0});
    const aliases = new Set();
    const api = n => n?.name === 'MGI18N' || (n?.object?.name === 'window' && n.property.name === 'MGI18N');
    const method = n => api(n?.object) && ['get','t'].includes(n.property.name);
    function keyArg(arg) {
      if (arg?.type === 'ConditionalExpression') {
        keyArg(arg.consequent);
        keyArg(arg.alternate);
      } else if (arg?.type === 'StringLiteral') reference(arg.value,arg.loc.start.line);
      else if (arg?.type === 'TemplateLiteral' && !arg.expressions.length)
        reference(arg.quasis[0].value.cooked,arg.loc.start.line);
    }
    function visit(n) {
      if (!n || typeof n !== 'object') return;
      if (n.type === 'VariableDeclarator') {
        if (api(n.init) && n.id.type === 'ObjectPattern') {
          for (const prop of n.id.properties)
            if (['t','get'].includes(prop.key?.name)) aliases.add(prop.value.name);
        }
        if (method(n.init)) aliases.add(n.id.name);
        // Follow simple wrappers like key => MGI18N.t(key).replaceAll(...).
        if (n.init?.type === 'ArrowFunctionExpression') {
          let expr = n.init.body;
          while (expr?.type === 'CallExpression' && !method(expr.callee)) expr = expr.callee.object;
          if (expr?.type === 'CallExpression' && expr.arguments[0]?.type === 'Identifier'
              && expr.arguments[0].name === n.init.params[0]?.name) aliases.add(n.id.name);
        }
        // The third field supplies tr(rankKey), even for ranks not earned on this run.
        if (slug === 'breakout' && n.id.name === 'RANK')
          for (const row of n.init.elements) keyArg(row.elements[2]);
      }
      if ((n.type === 'CallExpression' || n.type === 'OptionalCallExpression') &&
          (method(n.callee) || aliases.has(n.callee.name)))
        keyArg(n.arguments[0]);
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
    const attrs = Object.fromEntries((n.attrs || []).map(a=>[a.name,a.value]));
    const key = attrs['data-i18n'];
    if (key !== undefined) reference(key,line);
    // Exempt only these exact fields and only when their decoded values match.
    const title = n.tagName === 'title' && n.namespaceURI === 'http://www.w3.org/1999/xhtml';
    const meta = n.tagName === 'meta' && ['description','apple-mobile-web-app-title'].includes(attrs.name);
    const canvas = n.tagName === 'canvas' && ('aria-label' in attrs || attrs['data-i18n-attr'] === 'aria-label');
    const field = meta ? 'content' : canvas ? 'aria-label' : undefined;
    const card = home && n.tagName === 'a' && attrs.class?.split(/\s+/).includes('game-card');
    if (card) {
      const id = /^\.?\/?games\/([a-z0-9-]+)\/?$/.exec(attrs.href)?.[1];
      for (const suffix of ['title','desc']) {
        const fields = n.childNodes.filter(c => c.tagName === 'span' &&
          c.attrs.some(a => a.name === 'class' && a.value === 'game-'+suffix));
        if (!id || fields.length !== 1 || !fields[0].attrs.some(a =>
            a.name === 'data-i18n' && a.value === id+'.'+suffix))
          fail(file+':'+line,'Missing or wrong game card field',attrs.href,suffix);
      }
    }
    const cardText = home && n.tagName === 'span' && ['game-title','game-desc'].includes(attrs.class);
    if (title || field || cardText) {
      const actual = title || cardText ? n.childNodes.map(c=>c.value).join('') : attrs[field];
      const entry = dictionaries.get(scope).get(key);
      const expected = entry?.type === 'TemplateLiteral' && !entry.expressions.length
        ? entry.quasis[0].value.cooked : entry?.value;
      if (!key || attrs['data-i18n-attr'] !== field || typeof expected !== 'string' || actual !== expected)
        fail(file+':'+line,'HTML default differs from zh-Hant:',key, {actual,expected});
    }
    for (const a of n.attrs || []) if (a.name !== field) check(a.value,line);
    if (title || cardText) return;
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
if (flags.includes('--static') || flags.includes('--write-fallback')) {
  reportUnused();
  process.exit(process.exitCode || 0);
}

mkdirSync('test-results',{recursive:true});
const out = mkdtempSync('test-results/'+slug+'-'), base = out+'/original';
console.log('Screenshots',out);
if (english) mkdirSync('test-results/en-shots',{recursive:true});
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
async function setupBreakout(page) {
  await page.route('**/game.js*',async r=>{
    const response=await r.fetch();
    const hook=`window.inspectGame=()=>{
      const b=G?.balls.slice().sort((a,b)=>b.y-a.y)[0];
      return {mode,x:b && (OX+b.x+Math.sin(clock*2)*13)*SC,serve:b?.on,
        buttons:Object.fromEntries(UI.map(o=>[o.id,[(o.x+o.w/2)*SC,(o.y+o.h/2)*SC]]))};
    };`;
    await r.fulfill({response,body:(await response.text()).replace(/\}\)\(\);\s*$/,()=>hook+'})();')});
  });
}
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
  // Other cards can land on main while a translation is under review.
  const baseline=english && !flags.includes('--cabinet') ? execFileSync('git',['merge-base','HEAD','origin/main'],{encoding:'utf8'}).trim() : 'origin/main';
  console.log('Baseline',baseline);
  execFileSync('git',['archive',baseline,'-o',resolve(out,'base.tar')]);
  execFileSync('tar',['-xf',out+'/base.tar','-C',base]);
  rmSync(out+'/base.tar');
  if (flags.includes('--cabinet')) {
    const { runCabinet } = await import('./cabinet-host-test.mjs');
    await runCabinet({ slug, base, out, scenes: scenes ?? {setup: setupBreakout, play: breakout}, serve, fixed });
  } else {
    await checkTranslations();
  }
} finally {
  reportUnused();
  await browser?.close();
  servers.forEach(p=>p.kill());
  rmSync(base,{recursive:true,force:true});
}

async function checkTranslations() {
  // Only a first-time English rollout adds a switch absent from the baseline.
  const newSwitch = english && !existsSync(base+'/'+dir+'/lang/en.js');
  const boardChange = JSON.parse(read('coord/score-boards/one-board-a.json'))[slug] ??
    JSON.parse(read('coord/score-boards/one-board-b.json'))[slug];
  const batchC = JSON.parse(read('coord/score-boards/one-board-c.json'))[slug];
  const addedRow = boardChange?.public==='best' && !read(base+'/'+dir+'/game.js').includes("tr('board.value'");
  const urls=[await serve(base),await serve('.')];
  const args=['--mute-audio','--no-proxy-server','--host-resolver-rules=MAP * ~NOTFOUND, EXCLUDE 127.0.0.1'];
  // Partial raster can reuse antialiased edges from the preceding frame (dash rim, settings focus).
  // Rasterize whole tiles for both versions, keeping the exact PNG comparison.
  if(slug==='dog-run' || slug==='formosa-rush') args.push('--disable-partial-raster');
  browser=await chromium.launch({args});
  for(const [width,height] of [[390,844],[844,390]]) {
    let save, oldStorage;
    const originals=new Map();
    for(const version of ['before','after','qps',...(english?['en']:[])]) {
      const en=version==='en', before=version==='before', qps=version==='qps';
      const page=await browser.newPage({locale:'zh-TW',viewport:{width,height},deviceScaleFactor:1,serviceWorkers:'block'});
      page.on('pageerror',e=>fail(e.message));
      page.on('console',m=>{if(m.type()==='error')fail(m.text())});
      await page.addInitScript(fixed);
      if(en) await page.addInitScript(watchEnglish);
      if((boardChange || batchC) && !en) {
        // Compare the game itself. The score suites exercise the nickname overlay separately.
        await page.route('**/score-client.js*',r=>r.fulfill({contentType:'text/javascript',body:'window.GameCabinet={submit(){}}'}));
      }
      if(addedRow && version==='after') {
        // Only the new receipt line has no baseline. Keep qps and score screenshots intact.
        const labels=[...dictionaries.get(slug)].filter(([id])=>id.startsWith('board.')).map(([,node])=>node.value);
        await page.addInitScript(labels=>{
          const draw=CanvasRenderingContext2D.prototype.fillText;
          CanvasRenderingContext2D.prototype.fillText=function(text,...args){
            if(!labels.some(label=>label.replace(/\{\w+\}/,String(text).match(/[\d.]+/)?.[0])===text))
              return draw.call(this,text,...args);
          };
        },labels);
      }
      if(slug==='breakout') await setupBreakout(page);
      if(batchC && !qps && !en) await (await import('./one-board-c-i18n.mjs')).compare(page,slug,base);
      await scenes?.setup?.(page);
      await page.goto(urls[before?0:1]+(home?'':'games/'+slug+'/')+(qps||en?'?lang='+version:''),{waitUntil:'networkidle'});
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
        if(en) {
          const issues=await page.evaluate(auditEnglish,home);
          if(issues.length) fail(width,name,issues);
          await page.screenshot({path:'test-results/en-shots/'+slug+'-'+width+'-'+name+'.png',fullPage:home});
          console.log(width,name,'English',issues.length?'FAIL':'PASS');
          return;
        }
        const control=page.locator('#language:visible, #titleLang:visible');
        if(english && version==='after' && await control.isVisible()) {
          await page.screenshot({path:path+'-switch.png',fullPage:home});
          console.log(width,name,'switch',await control.boundingBox());
        }
        const buf=await page.screenshot({path:path+'.png',fullPage:home,
          style:newSwitch && version==='after'?'#language, #titleLang { visibility:hidden!important }':''});
        if(before) originals.set(name,buf);
        else if(!qps) {
          if(!originals.has(name) || !buf.equals(originals.get(name))) fail(width,name,'DIFF');
          else console.log(width,name,'identical');
        } else {
          const debug=await page.evaluate(audit);
          for (const id of debug.used) {
            if (used.has(id)) continue;
            used.add(id);
            const dot = id.indexOf('.'), dict = dictionaries.get(id.slice(0,dot));
            if (dict && !dict.has(id.slice(dot+1))) fail(name,'Missing zh-Hant key:',id);
          }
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
      } else if(scenes) await scenes.play(page,shot,{before});
      else if(!home) fail('Only title tested. Add '+custom+' for gameplay.');
      assert.deepEqual(names,[...originals.keys()]);
      await page.close();
    }
  }
}
