// node games/dog-run/tools/test-foods.cjs
// 用自動玩家跑一局《汪汪衝馬桶》，檢查每一段（街道、珍奶河、水管、太空）的食物都吃得到，而且能跑到結算。
// 需要 Chrome；找不到時用 CHROME_PATH 指定。
const fs = require('node:fs'), os = require('node:os'), path = require('node:path'), http = require('node:http'), { spawn, spawnSync } = require('node:child_process');
const ROOT = path.resolve(__dirname, '..', '..', '..');
const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.json': 'application/json', '.webp': 'image/webp', '.png': 'image/png' };
const sleep = ms => new Promise(r => setTimeout(r, ms));
function chromePath() {
  for (const c of [process.env.CHROME_PATH, '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome']) if (c && fs.existsSync(c)) return c;
  for (const c of ['google-chrome', 'chromium', 'chromium-browser']) { const f = spawnSync('which', [c], { encoding: 'utf8' }).stdout.trim(); if (f) return f; }
  throw new Error('找不到 Chrome；可用 CHROME_PATH 指定。');
}
function serve() {
  const server = http.createServer((req, res) => {
    let file = path.resolve(ROOT, '.' + decodeURIComponent(new URL(req.url, 'http://localhost').pathname));
    if (file !== ROOT && !file.startsWith(ROOT + path.sep)) { res.writeHead(403).end(); return; }
    if (fs.existsSync(file) && fs.statSync(file).isDirectory()) file = path.join(file, 'index.html');
    fs.readFile(file, (err, data) => { if (err) { res.writeHead(404).end(); return; } res.writeHead(200, { 'Content-Type': MIME[path.extname(file)] || 'application/octet-stream', 'Cache-Control': 'no-store' }); res.end(data); });
  });
  return new Promise(resolve => server.listen(0, '127.0.0.1', () => resolve(server)));
}
// 在頁面裡跑：追最近的食物、高的就跳、閃開不會彈的障礙、有屁氣就衝
const BOT = `(async () => {
  const g = window.__game; g.start(); let n = 0, tgt = 0; const dt = 1 / 60;
  while (g.st === 'run' && n < 15000) { n++;
    let best = null; for (const f of g.foods) { if (!f.on) continue; const d = f.s - g.s; if (d < 4) continue; if (d > 22) break; if (!best || Math.abs(f.x - g.x) < Math.abs(best.x - g.x)) best = f; }
    if (best) tgt = best.x;
    for (const o of g.obs) { if (!o.on || o.bounce) continue; const d = o.s - g.s; if (d > 2 && d < 16 && Math.abs(o.x - tgt) < 1.6) tgt = o.x + (o.x > 0 ? -3.2 : 3.2); }
    g.steer(tgt);
    for (const f of g.foods) { if (!f.on) continue; const d = f.s - g.s; if (d < 0) continue; if (d > 8) break; if (f.y > 2.4 && Math.abs(f.x - g.x) < 2) { if (g.y <= 0) g.jump(); else if (g.jumps < 2 && g.vy < 1) g.jump(); break; } }
    if (g.gas >= 50) g.doDash();
    g.update(dt); }
  let k = 0; while (g.st !== 'done' && k < 4000) { if (g.st === 'push' && k % 5 === 0) g.tapPush(); g.update(dt); k++; }
  return JSON.stringify({ st: g.st, eaten: g.eaten, total: g.total, sections: g.sections });
})()`;
(async () => {
  const server = await serve(), port = server.address().port, profile = fs.mkdtempSync(path.join(os.tmpdir(), 'dog-run-test-'));
  const chrome = spawn(chromePath(), ['--headless=new', '--no-sandbox', '--mute-audio', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--remote-debugging-port=0', `--user-data-dir=${profile}`, 'about:blank'], { stdio: ['ignore', 'ignore', 'pipe'] });
  let failed = false;
  try {
    const wsUrl = await new Promise((resolve, reject) => { let buf = ''; const t = setTimeout(() => reject(new Error('Chrome 沒有啟動')), 20000); chrome.stderr.on('data', d => { buf += d; const m = buf.match(/DevTools listening on (ws:\/\/\S+)/); if (m) { clearTimeout(t); resolve(m[1]); } }); });
    const debugPort = new URL(wsUrl).port; let page;
    for (let i = 0; i < 40 && !page; i++) { page = (await (await fetch(`http://127.0.0.1:${debugPort}/json/list`)).json()).find(p => p.type === 'page'); if (!page) await sleep(250); }
    const ws = new WebSocket(page.webSocketDebuggerUrl); await new Promise((res, rej) => { ws.addEventListener('open', res); ws.addEventListener('error', rej); });
    let seq = 0; const pending = new Map(), errors = [];
    ws.addEventListener('message', ev => { const m = JSON.parse(String(ev.data)); if (m.method === 'Runtime.exceptionThrown') errors.push(m.params.exceptionDetails.exception?.description || m.params.exceptionDetails.text); if (m.id && pending.has(m.id)) { const p = pending.get(m.id); pending.delete(m.id); m.error ? p.reject(new Error(m.error.message)) : p.resolve(m.result || {}); } });
    const send = (method, params = {}) => new Promise((resolve, reject) => { const id = ++seq; pending.set(id, { resolve, reject }); ws.send(JSON.stringify({ id, method, params })); });
    const evaluate = async expression => { const r = await send('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true }); if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description || r.exceptionDetails.text); return r.result.value; };
    await send('Runtime.enable'); await send('Page.enable');
    await send('Emulation.setDeviceMetricsOverride', { width: 390, height: 780, deviceScaleFactor: 1, mobile: true });
    await send('Page.addScriptToEvaluateOnNewDocument', { source: 'window.__manual = true;' });
    await send('Page.navigate', { url: `http://127.0.0.1:${port}/games/dog-run/` });
    let ready = false; for (let i = 0; i < 240 && !ready; i++) { ready = await evaluate('!!(window.__game && window.__game.st === "title")').catch(() => false); if (!ready) await sleep(500); }
    if (!ready) throw new Error('遊戲沒有載入到標題畫面');
    const r = JSON.parse(await evaluate(BOT));
    const check = (ok, text) => { console.log((ok ? 'PASS' : 'FAIL') + ': ' + text); if (!ok) failed = true; };
    check(r.st === 'done', `跑到結算（狀態 ${r.st}）`);
    for (const [key, name] of [['street', '街道'], ['boba', '珍奶河'], ['pipe', '水管'], ['space', '太空']]) {
      const s = r.sections[key];
      if (!s) { if (key !== 'space') check(false, `${name}沒有食物`); else console.log('SKIP: 這一版沒有太空段'); continue; }
      check(s[0] >= s[1] * 0.2, `${name}吃到 ${s[0]} / ${s[1]}（至少要兩成）`);
    }
    check(errors.length === 0, `沒有頁面錯誤${errors.length ? '：' + errors[0] : ''}`);
    console.log(`合計吃到 ${r.eaten} / ${r.total}`);
    ws.close();
  } catch (e) { console.error('FAIL: ' + e.message); failed = true; }
  finally { chrome.kill(); server.close(); await sleep(300); try { fs.rmSync(profile, { recursive: true, force: true }); } catch {} }
  process.exitCode = failed ? 1 : 0;
})();
