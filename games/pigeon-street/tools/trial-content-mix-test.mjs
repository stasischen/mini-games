import '../../../tools/test-lock.mjs';
import assert from 'node:assert/strict';
import {execFileSync,spawn} from 'node:child_process';
import {once} from 'node:events';
import {chromium} from 'playwright';
import {fileURLToPath} from 'node:url';
const root=fileURLToPath(new URL('../../../',import.meta.url));
const old=file=>execFileSync('git',['show','01d2b90:games/pigeon-street/'+file],{cwd:root});
const server=spawn('python3',['-u','-m','http.server','0','--bind','127.0.0.1','--directory',root],{stdio:['ignore','pipe','ignore']});
const [line]=await once(server.stdout,'data');
const url='http://127.0.0.1:'+String(line).match(/port (\d+)/)[1]+'/games/pigeon-street/';
const browser=await chromium.launch({args:['--enable-unsafe-swiftshader','--mute-audio']});
try {
 for(const [name,lang,file,version,recover] of [
   ['stale Chinese','zh-Hant','lang/zh-Hant.js','old',false],['missing Chinese','zh-Hant','lang/zh-Hant.js','missing',false],
   ['stale English retry','en','lang/en.js','retry',false],['stale English both','en','lang/en.js','old',true],['missing English','en','lang/en.js','missing',false]
 ]){
   const page=await browser.newPage({locale:lang,viewport:{width:390,height:844},serviceWorkers:'block'});
   const errors=[];page.on('pageerror',e=>errors.push(e.message));
   page.on('console',m=>{if(m.type()==='error'&&m.text().includes('Missing translation'))errors.push(m.text());});
   const data=version==='missing'?null:old(file);
   await page.route('**/games/pigeon-street/'+file+'*',r=>{
     if(version==='missing')return r.abort('failed');
     if(version==='retry'&&new URL(r.request().url()).searchParams.has('v'))return r.continue();
     return r.fulfill({body:data,contentType:'application/javascript'});
   });
   await page.goto(url+'?lang='+lang,{waitUntil:'domcontentloaded'});
   if(recover)await page.waitForFunction(()=>document.querySelector('#m')?.textContent===MGI18N.t('trial.loading'),null,{timeout:60000});
   else{
     await page.waitForFunction(()=>window.__app&&document.querySelector('#l').style.display==='none',null,{timeout:120000});
     assert.equal(await page.evaluate(()=>MGI18N.contentVersions['pigeon-street.'+MGI18N.lang]),'prank-1');
   }
   if(name==='missing English')assert.equal(await page.evaluate(()=>MGI18N.lang),'zh-Hant');
   console.log('PASS',name,recover?'recovery':'ready');assert.deepEqual(errors,[],name);await page.close();
 }
}finally{await browser.close();server.kill();}
