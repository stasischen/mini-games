import '../../../tools/test-lock.mjs';
import assert from 'node:assert/strict';
import {execFileSync,spawn} from 'node:child_process';
import {once} from 'node:events';
import {chromium} from 'playwright';
import {fileURLToPath} from 'node:url';
const root=fileURLToPath(new URL('../../../',import.meta.url));
const old=file=>execFileSync('git',['show','2fe8403:games/banquet-turf/'+file],{cwd:root});
const server=spawn('python3',['-u','-m','http.server','0','--bind','127.0.0.1','--directory',root],{stdio:['ignore','pipe','ignore']});
const [line]=await once(server.stdout,'data');
const url='http://127.0.0.1:'+String(line).match(/port (\d+)/)[1]+'/games/banquet-turf/';
const browser=await chromium.launch({args:['--enable-unsafe-swiftshader','--mute-audio']});
try {
 for(const [name,lang,file,version,recover] of [
   ['stale Chinese','zh-Hant','lang/zh-Hant.js','old',false],['missing Chinese','zh-Hant','lang/zh-Hant.js','missing',false],
   ['stale English retry','en','lang/en.js','retry',false],['stale English both','en','lang/en.js','old',true],['stale main','zh-Hant','js/main.js','old',true],['stale sim','zh-Hant','js/sim.js','old',true],['stale HUD','zh-Hant','js/hud.js','old',true],['stale view','zh-Hant','js/view.js','old',true]
 ]){
   const page=await browser.newPage({locale:lang,viewport:{width:390,height:844},serviceWorkers:'block'});
   const errors=[];page.on('pageerror',e=>errors.push(e.message));
   page.on('console',m=>{if(m.type()==='error'&&m.text().includes('Missing translation'))errors.push(m.text());});
   const data=version==='missing'?null:old(file);
   await page.route('**/games/banquet-turf/'+file+'*',r=>{
     if(version==='missing')return r.abort('failed');
     if(version==='retry'&&new URL(r.request().url()).searchParams.has('v'))return r.continue();
     return r.fulfill({body:data,contentType:'application/javascript'});
   });
   await page.goto(url+'?lang='+lang,{waitUntil:'domcontentloaded'});
   if(recover)await page.locator('#loadError:visible,#mgLoadError:visible').waitFor({timeout:60000});
   else{
     await page.waitForFunction(()=>window.G?.dbg?.state==='title'&&G.dbg.hud.btn.some(b=>b.id==='trial'),null,{timeout:120000});
     assert.equal(await page.evaluate(()=>MGI18N.contentVersions['banquet-turf.'+MGI18N.lang]),'venue-1');
   }
   if(recover){await page.waitForTimeout(300);assert.equal(await page.locator('#loadError:visible,#mgLoadError:visible').count(),1);}
   console.log('PASS',name,recover?'recovery':'ready');assert.deepEqual(errors,[],name);await page.close();
 }
}finally{await browser.close();server.kill();}
