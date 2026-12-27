import '../../../tools/test-lock.mjs';
import assert from 'node:assert/strict';
import { chromium } from 'playwright';
import { spawn, execFileSync } from 'node:child_process';
import { once } from 'node:events';
import { fileURLToPath } from 'node:url';
const root=fileURLToPath(new URL('../../../',import.meta.url));
const base=process.argv[2] || execFileSync('git',['merge-base','HEAD','origin/main'],{cwd:root,encoding:'utf8'}).trim();
const old=file=>execFileSync('git',['show',base+':games/tower-defense/'+file],{cwd:root});
const server=spawn('python3',['-u','-m','http.server','0','--bind','127.0.0.1','--directory',root],{stdio:['ignore','pipe','ignore']});
const [line]=await once(server.stdout,'data');
const url='http://127.0.0.1:'+String(line).match(/port (\d+)/)[1]+'/games/tower-defense/';
const browser=await chromium.launch();
try {
  for(const [scenario,html,game,dict,expected] of [
    ['fresh','new','new','new','endless'],
    ['stale dictionary','new','new','old','endless'],
    ['missing dictionary','new','new','missing','endless'],
    ['old document with new scripts','old','new','new','endless'],
    ['old document and stale dictionary','old','new','old','recover'],
    ['new document and old game','new','old','new','campaign'],
    ['missing game','new','missing','new','recover'],
  ]){
    const context=await browser.newContext({viewport:{width:390,height:844},locale:'zh-TW',serviceWorkers:'block'});
    const page=await context.newPage(), errors=[];
    page.on('pageerror',e=>errors.push(e.message));
    page.on('console',m=>{if(m.type()==='error' && m.text().includes('Missing translation'))errors.push(m.text());});
    await page.addInitScript(()=>{
      window.painted=new Set();
      const proto=CanvasRenderingContext2D.prototype, draw=proto.fillText;
      proto.fillText=function(value,...args){if(this.canvas.isConnected)painted.add(String(value));return draw.call(this,value,...args);};
    });
    async function use(pattern,file,version,contentType){
      if(version==='new')return;
      await page.route(pattern,route=>version==='old'?route.fulfill({body:old(file),contentType}):route.abort('failed'));
    }
    await use('**/tower-defense/','index.html',html,'text/html; charset=utf-8');
    await use('**/tower-defense/game.js*','game.js',game,'application/javascript');
    await use('**/tower-defense/lang/zh-Hant.js*','lang/zh-Hant.js',dict,'application/javascript');
    await page.goto(url,{waitUntil:'domcontentloaded'});
    if(expected==='recover'){
      await page.locator('#mgLoadError:visible, #loadError:visible').waitFor();
      assert(!(await page.evaluate(()=>painted.has('LEVELS.n.5'))));
    }else{
      await page.waitForFunction(()=>painted.size>10);
      if(expected==='endless'){
        await page.waitForFunction(()=>MGI18N.contentVersions?.['tower-defense.zh-Hant']==='endless-1'&&painted.has(MGI18N.t('LEVELS.n.5')));
        assert(await page.evaluate(()=>['LEVELS.n.5','endless.choose','endless.food','endless.speed','endless.cash.desc'].every(k=>MGI18N.t(k)!==k)));
      }
      assert(!(await page.evaluate(()=>painted.has('LEVELS.n.5'))));
      assert.equal(await page.locator('#mgLoadError:visible, #loadError:visible').count(),0);
    }
    assert.deepEqual(errors,[],scenario);
    console.log('PASS',scenario,expected);
    await context.close();
  }
}finally{await browser.close();server.kill();}
