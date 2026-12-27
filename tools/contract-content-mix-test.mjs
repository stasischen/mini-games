// Exercise the optional mode entry points under mixed locale/cache versions.
import './test-lock.mjs';
import assert from 'node:assert/strict';
import {execFileSync,spawn} from 'node:child_process';
import {once} from 'node:events';
import {readFileSync} from 'node:fs';
import {chromium} from 'playwright';
const games={
 survivor:{marker:'contract-1',label:'限武生存',ready:()=>document.querySelector('#startButton')?.getClientRects().length>0,entry:()=>!document.querySelector('#contractButton').hidden},
 'xiaxia-live':{marker:'marathon-1',label:'三連播挑戰',ready:()=>window.G?.api?.on()==='title',entry:()=>!!window.xiaxiaMarathon},
 'typhoon-delivery':{marker:'shift-1',label:'限時快單',ready:()=>window.__app?.scr==='title'&&document.querySelector('#l').style.display==='none',entry:()=>__app.hud.btn.some(b=>b.id==='shift')},
};
const server=spawn('python3',['-u','-m','http.server','0','--bind','127.0.0.1'],{stdio:['ignore','pipe','ignore']});
const [line]=await once(server.stdout,'data');const origin='http://127.0.0.1:'+String(line).match(/port (\d+)/)[1];
const browser=await chromium.launch({args:['--enable-unsafe-swiftshader','--mute-audio']});
try{
 for(const [slug,game] of Object.entries(games).filter(([slug])=>!process.env.MIX_GAME||slug===process.env.MIX_GAME)){
  const prefix='games/'+slug+'/',oldZh=execFileSync('git',['show','d23997f:'+prefix+'lang/zh-Hant.js']);
  const staleEn=readFileSync(prefix+'lang/en.js','utf-8').split('\n').filter(line=>!line.includes('MGI18N.contentVersions')).join('\n');
  for(const [kind,lang] of [['old-zh','zh-Hant'],['missing-zh','zh-Hant'],['old-en-retry','en'],['old-en-all','en'],['missing-en','en']]){
   const p=await browser.newPage({viewport:{width:390,height:844},serviceWorkers:'block'}),errors=[];p.on('pageerror',e=>errors.push(e.message));
   p.on('console',m=>{if(m.type()==='error'&&m.text().includes('Missing translation'))errors.push(m.text());});
   if(kind==='old-zh'||kind==='missing-zh')await p.route('**/'+prefix+'lang/zh-Hant.js*',r=>kind==='missing-zh'?r.abort('failed'):r.fulfill({body:oldZh,contentType:'application/javascript'}));
   else await p.route('**/'+prefix+'lang/en.js*',r=>{
    if(kind==='missing-en')return r.abort('failed');
    if(kind==='old-en-retry'&&new URL(r.request().url()).searchParams.has('v'))return r.continue();
    return r.fulfill({body:staleEn,contentType:'application/javascript'});
   });
   await p.goto(origin+'/'+prefix+'?lang='+lang,{waitUntil:'domcontentloaded'});
   if(kind==='old-en-all'&&slug!=='survivor'){
    await p.waitForFunction(slug=>document.querySelector('dialog[open]')||(slug==='typhoon-delivery'&&document.querySelector('#m')?.textContent===MGI18N.t('shift.loading')),slug,{timeout:120000});
   }else{
    await p.waitForFunction(game.ready,null,{timeout:120000});
    if(kind==='old-en-all')assert.equal(await p.evaluate(game.entry),false);
    else {
     await p.waitForFunction(game.entry,null,{timeout:120000});
     assert.equal(await p.evaluate(slug=>MGI18N.contentVersions[slug+'.'+MGI18N.lang],slug),game.marker);
     if(kind==='missing-en')assert.equal(await p.evaluate(()=>MGI18N.lang),'zh-Hant');
    }
   }
   assert.deepEqual(errors,[],slug+' '+kind);console.log('PASS',slug,kind);await p.close();
  }
 }
}finally{await browser.close();server.kill();}
