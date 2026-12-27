import '../../../tools/test-lock.mjs';
import assert from 'node:assert/strict';
import { execFileSync, spawn } from 'node:child_process';
import { once } from 'node:events';
import { chromium } from 'playwright';
import { fileURLToPath } from 'node:url';
const root=fileURLToPath(new URL('../../../',import.meta.url));
const old=(file,base)=>execFileSync('git',['show',base+':games/sky-lantern/'+file],{cwd:root});
const server=spawn('python3',['-u','-m','http.server','0','--bind','127.0.0.1','--directory',root],{stdio:['ignore','pipe','ignore']});
const [line]=await once(server.stdout,'data');
const url='http://127.0.0.1:'+String(line).match(/port (\d+)/)[1]+'/games/sky-lantern/';
const browser=await chromium.launch({args:['--enable-unsafe-swiftshader','--mute-audio']});
try{
  for(const [scenario,lang,file,version,recover] of [
    ['stale Chinese','zh-Hant','lang/zh-Hant.js','stale',false],
    ['missing Chinese','zh-Hant','lang/zh-Hant.js','missing',false],
    ['stale English retry','en','lang/en.js','retry',false],
    ['stale English including retry','en','lang/en.js','stale',true],
    ['stale simulation','zh-Hant','js/sim.js','stale',true],
    ['stale HUD','zh-Hant','js/hud.js','stale',true],
    ['stale main','zh-Hant','js/main.js','stale',true],
  ]){
    const page=await browser.newPage({viewport:{width:390,height:844},locale:lang,serviceWorkers:'block'});
    const errors=[];page.on('pageerror',e=>errors.push(e.message));
    page.on('console',m=>{if(m.type()==='error'&&m.text().includes('Missing translation'))errors.push(m.text());});
    const body=version==='missing'?null:old(file,file==='lang/zh-Hant.js'?'054ea64':'242746e');
    await page.route('**/games/sky-lantern/'+file+'*',r=>{
      if(version==='missing')return r.abort('failed');
      if(version==='retry'&&new URL(r.request().url()).searchParams.has('v'))return r.continue();
      return r.fulfill({body,contentType:'application/javascript'});
    });
    await page.goto(url+'?lang='+lang,{waitUntil:'domcontentloaded'});
    if(recover)await page.locator('#loadError:visible').waitFor({timeout:60000});
    else {
      await page.waitForFunction(()=>window.G?.api?.state==='title'&&!document.querySelector('#mission').hidden,null,{timeout:120000});
      assert.equal(await page.evaluate(()=>MGI18N.contentVersions['sky-lantern.'+MGI18N.lang]),'flight-1');
      assert.equal(await page.locator('#loadError:visible').count(),0);
    }
    console.log('PASS',scenario,recover?'recovery':'ready');
    assert.deepEqual(errors,[],scenario);
    await page.close();
  }
}finally{await browser.close();server.kill();}
