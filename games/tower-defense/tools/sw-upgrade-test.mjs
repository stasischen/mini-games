import '../../../tools/test-lock.mjs';
import assert from 'node:assert/strict';
import { chromium } from 'playwright';
import { createServer } from 'node:http';
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { resolve, extname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { once } from 'node:events';
const root=fileURLToPath(new URL('../../../',import.meta.url));
const base=process.argv[2] || execFileSync('git',['merge-base','HEAD','origin/main'],{cwd:root,encoding:'utf8'}).trim();
const prefix='/games/tower-defense/', dictionary=prefix+'lang/zh-Hant.js';
const oldFiles=new Map(['/sw.js',prefix+'index.html',prefix+'game.js',dictionary].map(file=>
  [file,execFileSync('git',['show',base+':'+file.slice(1)],{cwd:root})]));
const mime={'.html':'text/html; charset=utf-8','.js':'application/javascript','.css':'text/css','.woff2':'font/woff2','.png':'image/png','.webp':'image/webp','.json':'application/json'};
let phase='warm', failed=0;
const server=createServer((req,res)=>{
  let file=new URL(req.url,'http://localhost').pathname;
  if(file.endsWith('/'))file+='index.html';
  if(phase==='upgrade'&&file===dictionary){failed++;req.socket.destroy();return;}
  const path=resolve(root,'.'+file);
  if(!path.startsWith(root))return res.writeHead(403).end();
  try{
    const data=(phase==='warm'||file==='/sw.js')&&oldFiles.has(file)?oldFiles.get(file):readFileSync(path);
    res.writeHead(200,{'Content-Type':mime[extname(file)]||'application/octet-stream','Cache-Control':'no-store'}).end(data);
  }catch{res.writeHead(404).end();}
});
server.listen(0,'127.0.0.1');await once(server,'listening');
const url='http://127.0.0.1:'+server.address().port+prefix;
const browser=await chromium.launch();
try{
  const page=await browser.newPage({viewport:{width:390,height:844},locale:'zh-TW',serviceWorkers:'allow'});
  const errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  page.on('console',m=>{if(m.type()==='error'&&m.text().includes('Missing translation'))errors.push(m.text());});
  await page.addInitScript(()=>{
    window.painted=new Set();const proto=CanvasRenderingContext2D.prototype,draw=proto.fillText;
    proto.fillText=function(value,...args){if(this.canvas.isConnected)painted.add(String(value));return draw.call(this,value,...args);};
  });
  await page.goto(url,{waitUntil:'load'});
  await page.evaluate(()=>navigator.serviceWorker.ready);
  await page.reload({waitUntil:'load'});
  await page.waitForFunction(()=>!!navigator.serviceWorker.controller);
  await page.waitForFunction(()=>caches.match('/games/tower-defense/lang/zh-Hant.js',{ignoreSearch:true}).then(Boolean));
  phase='upgrade';
  const stale=page.waitForResponse(r=>new URL(r.url()).pathname===dictionary);
  await page.reload({waitUntil:'load'});
  const response=await stale;
  assert(response.fromServiceWorker());
  assert(failed>0);
  assert.equal(await response.text(),oldFiles.get(dictionary).toString());
  await page.waitForFunction(()=>MGI18N.contentVersions?.['tower-defense.zh-Hant']==='endless-1'&&painted.has(MGI18N.t('LEVELS.n.5')));
  assert.equal(await page.locator('#mgLoadError:visible, #loadError:visible').count(),0);
  assert(await page.evaluate(()=>MGI18N.t('endless.choose')!=='endless.choose'));
  console.log('PASS old worker + new HTML/game + old cached dictionary',failed);
  phase='restored';
  await page.reload({waitUntil:'load'});
  await page.waitForFunction(()=>MGI18N.contentVersions?.['tower-defense.zh-Hant']==='endless-1'&&painted.has(MGI18N.t('LEVELS.n.5')));
  assert.deepEqual(errors,[]);
  console.log('PASS online reload restores current assets');
}finally{await browser.close();server.close();}
