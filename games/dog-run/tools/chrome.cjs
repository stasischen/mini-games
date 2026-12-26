// 測試共用：開一個本機伺服器和無頭 Chrome，載入《汪汪衝馬桶》（手動步進模式），把 evaluate 交給測試。
// 不需要安裝套件；需要 Chrome，找不到時用 CHROME_PATH 指定。聲音一律關掉（--mute-audio），不會真的播出來。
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
// run(test)：test 收到 { evaluate, check, sleep, errors }；回傳後依 check 的結果設定結束碼
async function run(test) {
  const server = await serve(), port = server.address().port, profile = fs.mkdtempSync(path.join(os.tmpdir(), 'dog-run-test-'));
  const chrome = spawn(chromePath(), ['--headless=new', '--no-sandbox', '--mute-audio', '--autoplay-policy=no-user-gesture-required', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--remote-debugging-port=0', `--user-data-dir=${profile}`, 'about:blank'], { stdio: ['ignore', 'ignore', 'pipe'] });
  let failed = false;
  const check = (ok, text) => { console.log((ok ? 'PASS' : 'FAIL') + ': ' + text); if (!ok) failed = true; };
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
    await test({ evaluate, check, sleep, errors });
    check(errors.length === 0, `沒有頁面錯誤${errors.length ? '：' + errors[0] : ''}`);
    ws.close();
  } catch (e) { console.error('FAIL: ' + e.message); failed = true; }
  finally { chrome.kill(); server.close(); await sleep(300); try { fs.rmSync(profile, { recursive: true, force: true }); } catch {} }
  process.exitCode = failed ? 1 : 0;
}
module.exports = { run, serve };
