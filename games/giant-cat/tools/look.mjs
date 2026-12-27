// 看單一路口：node look.mjs 寬 高 名稱 路口... ；每個路口拍開場、拍中瞬間、撞上、結尾
// 要先有 playwright 和 Chrome；放在別處時用環境變數指：PLAYWRIGHT_DIR（裝 playwright 的 node_modules）、CHROME（執行檔）、SHOTS（截圖資料夾）
import { createRequire } from 'module'; const { chromium: pw } = createRequire(process.env.PLAYWRIGHT_DIR ? process.env.PLAYWRIGHT_DIR + '/' : import.meta.url)('playwright');
import http from 'http'; import fs from 'fs'; import path from 'path';
export async function open(w, h, dpr = 1, lang = '') {
  const root = process.env.ROOT || path.resolve(import.meta.dirname, '../../..'), srv = http.createServer((q, r) => { const f = path.join(root, decodeURIComponent(q.url.split('?')[0]).replace(/\/$/, '/index.html')); if (!fs.existsSync(f)) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'content-type': { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.woff2': 'font/woff2' }[path.extname(f)] || 'application/octet-stream' }); r.end(fs.readFileSync(f)); }).listen(0);
  const b = await pw.launch({ executablePath: process.env.CHROME || undefined, args: ['--no-sandbox', '--mute-audio', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--disable-accelerated-2d-canvas', '--autoplay-policy=no-user-gesture-required'], headless: true }), cx = await b.newContext({ serviceWorkers: 'block', viewport: { width: +w, height: +h }, hasTouch: true, isMobile: true, deviceScaleFactor: dpr }), p = await cx.newPage(), o = { b, cx, p, errs: 0 };
  p.on('console', (m) => { if (!/deprecated with r150|GPU stall/.test(m.text())) console.log('>', m.text().slice(0, 700)); }); p.on('pageerror', (e) => { if (o.errs++ < 4) console.log('ERR', e.stack.slice(0, 500)); }); p.on('requestfailed', (r) => console.log('REQ', r.url()));
  await p.goto(`http://localhost:${srv.address().port}/games/giant-cat/${lang ? '?lang=' + encodeURIComponent(lang) : ''}`); await p.waitForFunction(() => globalThis.G && G.api && G.api.on() === 'title', null, { timeout: 60000 }).catch(() => {});
  await p.addScriptTag({ content: fs.readFileSync(path.join(import.meta.dirname, 'bot.js'), 'utf8') });
  await p.evaluate(() => { const V = G.view, D = V.draw; V.draw = function (...a) { if (G.wantDraw) { for (const q of [V.sp.r, V.smoke.r, V.bits.r]) { q.lo = 0; q.hi = q.max - 1; q.flush && q.flush(); } D.apply(V, a); const r = G.wantDraw; G.wantDraw = null; setTimeout(r, 0); } }; G.opt.q = 1; G.view.quality(1); });
  o.end = async () => { await b.close(); srv.close(); }; return o;
}
if (process.argv[1].endsWith('look.mjs')) {
  const [, , w, h, tag, ...ids] = process.argv, o = await open(w, h), { p } = o;
  // 停住遊戲自己的時鐘，一步一步走
  await p.evaluate(() => { const V = G.view, F = V.frame; V.frame = function (dt, ...a) { if (G.go) F.call(V, dt, ...a); }; const S = G.Sim.prototype.step1; G.Sim.prototype.step1 = function (dt) { if (G.go) S.call(this, dt); }; });
  const run = (sec) => p.evaluate((sec) => new Promise((r) => { G.go = 1; setTimeout(() => { G.go = 0; r(); }, sec * 1000); }), sec), shot = async (n) => { await p.evaluate(() => new Promise((r) => { G.go = 1; G.wantDraw = () => { G.go = 0; r(); }; })); await p.screenshot({ path: `${process.env.SHOTS || '/tmp'}/${tag}-${n}.png` }); };
  if (ids[0] === 'title') { ids.shift(); await run(1); await shot('title'); }
  for (const id of ids) {
    await p.evaluate((id) => { const n = G.STAGES.findIndex((q) => q.id === id); G.api.begin(0); G.api.begin(n); if (!n) G.view.camK = 1; }, id); await run(2.4); await shot(id + '0');
    await p.evaluate(() => { const s = G.sim, R = Math.random; let b = G.bot(s, '一般', R); const f = s.step1.bind(s); G.stopAt = null; const S = G.Sim.prototype.step1; s.step1 = function (dt) { if (this !== s) return S.call(this, dt); if (!G.go) return; if (b) b(dt); S.call(this, dt); if (this.hold) b = null; }; });
    for (let i = 0; i < 400; i++) { await run(0.03); if (await p.evaluate(() => !!G.sim.hold || G.sim.mode !== 'aim')) break; } await shot(id + '1');
    await run(0.28); await shot(id + '2'); await run(0.5); await shot(id + '3');
  }
  console.log('錯誤', o.errs); await o.end();
}
