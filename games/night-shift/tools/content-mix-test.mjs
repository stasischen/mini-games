import '../../../tools/test-lock.mjs';
import assert from 'node:assert/strict';
import {execFileSync,spawn} from 'node:child_process';
import {once} from 'node:events';
import {chromium} from 'playwright';
import {fileURLToPath} from 'node:url';
const root=fileURLToPath(new URL('../../../',import.meta.url));
const old=(file,base)=>execFileSync('git',['show',base+':games/night-shift/'+file],{cwd:root});
const server=spawn('python3',['-u','-m','http.server','0','--bind','127.0.0.1','--directory',root],{stdio:['ignore','pipe','ignore']});
const [line]=await once(server.stdout,'data');
const url='http://127.0.0.1:'+String(line).match(/port (\d+)/)[1]+'/games/night-shift/';
const browser=await chromium.launch();
try{
 for(const [name,lang,file,version,recover] of [
   ['stale Chinese','zh-Hant','zh-Hant','stale',false],['missing Chinese','zh-Hant','zh-Hant','missing',false],
   ['fresh English','en','en','current',false],['stale English retry','en','en','retry',false],['stale English both','en','en','stale',true]
 ]){
   const page=await browser.newPage({viewport:{width:390,height:844},locale:lang,serviceWorkers:'block'});
   const errors=[];page.on('pageerror',e=>errors.push(e.message));
   page.on('console',m=>{if(m.type()==='error'&&m.text().includes('Missing translation'))errors.push(m.text());});
   if(version!=='current'){
     const relative='lang/'+file+'.js',body=version==='missing'?null:old(relative,file==='en'?'b67325f':'054ea64');
     await page.route('**/games/night-shift/'+relative+'*',r=>{
       if(version==='missing')return r.abort('failed');
       if(version==='retry'&&new URL(r.request().url()).searchParams.has('v'))return r.continue();
       return r.fulfill({body,contentType:'application/javascript'});
     });
   }
   await page.route('**/games/night-shift/?*',async r=>{
     const response=await r.fetch(),body=await response.text();
     await r.fulfill({response,body:body.replace('resize(); bake(); reset();','window.serviceButtonReady=()=>S.mode==="title"&&UI.some(b=>b.id==="service");resize(); bake(); reset();')});
   });
   await page.goto(url+'?lang='+lang,{waitUntil:'domcontentloaded'});
   if(recover)await page.locator('#loadError:visible').waitFor({timeout:30000});
   else{
     await page.waitForFunction(()=>window.serviceButtonReady?.(),null,{timeout:60000});
     assert.equal(await page.evaluate(()=>MGI18N.contentVersions['night-shift.'+MGI18N.lang]),'service-1');
   }
   console.log('PASS',name,recover?'recovery':'ready');
   assert.deepEqual(errors,[],name);await page.close();
 }
}finally{await browser.close();server.kill();}
