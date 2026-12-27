// Usage: node tools/i18n-content-version-test.mjs <worktree> <slug> <marker> <old-zh-commit> <old-en-commit>
import './test-lock.mjs';
import assert from 'node:assert/strict';
import { execFileSync, spawn } from 'node:child_process';
import { once } from 'node:events';
import { chromium } from 'playwright';
const [root,slug,marker,zhBase,enBase]=process.argv.slice(2);
assert(root && slug && marker && zhBase && enBase);
const giant=slug==='giant-cat';
const old=(file,base)=>execFileSync('git',['show',base+':games/'+slug+'/'+file],{cwd:root});
const server=spawn('python3',['-u','-m','http.server','0','--bind','127.0.0.1','--directory',root],{stdio:['ignore','pipe','ignore']});
const [line]=await once(server.stdout,'data');
const url='http://127.0.0.1:'+String(line).match(/port (\d+)/)[1]+'/games/'+slug+'/';
const browser=await chromium.launch(giant?{args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']}:{});
try{
  const scenarios=[
    ['stale zh','zh-Hant','zh-Hant','old','ready'],
    ['missing zh','zh-Hant','zh-Hant','missing','ready'],
    ['fresh en','en','en','current','ready'],
    ['stale unversioned en','en','en','retry','ready'],
    ['stale en including retry','en','en','old','recover'],
  ];
  if(giant)scenarios.push(['stale config','zh-Hant','config','old','recover'],['stale sim','zh-Hant','sim','old','recover']);
  for(const [scenario,lang,file,version,expected] of scenarios){
    const page=await browser.newPage({viewport:{width:390,height:844},locale:lang,serviceWorkers:'block'});
    const errors=[];
    page.on('pageerror',e=>errors.push(e.message));
    page.on('console',m=>{if(m.type()==='error'&&m.text().includes('Missing translation'))errors.push(m.text());});
    if(!giant)await page.addInitScript(()=>{
      window.painted=new Set();const proto=CanvasRenderingContext2D.prototype, draw=proto.fillText;
      proto.fillText=function(value,...args){if(this.canvas.isConnected)painted.add(String(value));return draw.call(this,value,...args);};
    });
    if(version!=='current'){
      const dict=file==='en'||file==='zh-Hant';
      const relative=dict?'lang/'+file+'.js':'js/'+file+'.js';
      const pattern='**/games/'+slug+'/'+relative+'*';
      const data=version==='missing'?null:old(relative,file==='en'?enBase:zhBase);
      await page.route(pattern,route=>{
        if(version==='missing')return route.abort('failed');
        if(version==='retry' && new URL(route.request().url()).searchParams.has('v'))return route.continue();
        return route.fulfill({body:data,contentType:'application/javascript'});
      });
    }
    await page.goto(url+'?lang='+lang,{waitUntil:'domcontentloaded'});
    if(expected==='recover'){
      await page.locator('#mgLoadError:visible, #loadError:visible').waitFor({timeout:30000});
    }else{
      const key=slug+'.'+lang;
      await page.waitForFunction(({key,marker,giant,lang})=>
        window.MGI18N?.contentVersions?.[key]===marker && MGI18N.lang===lang &&
        (giant ? globalThis.G?.api?.on()==='title' && document.querySelector('#load').hidden && !document.querySelector('#challenge').hidden : painted.size>10),
        {key,marker,giant,lang},{timeout:90000});
      assert.equal(await page.locator('#mgLoadError:visible, #loadError:visible').count(),0);
    }
    assert.deepEqual(errors,[],scenario);
    console.log('PASS',slug,scenario,expected);
    await page.close();
  }
}finally{await browser.close();server.kill();}
