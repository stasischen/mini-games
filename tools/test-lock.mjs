// 這台機器一次只跑一組瀏覽器測試，其餘排隊。多個工作資料夾同時測會把機器拖垮。
// 要略過排隊：MG_TEST_NO_LOCK=1
import { mkdirSync, rmSync, writeFileSync, readFileSync, statSync } from 'node:fs';
const dir = '/tmp/mini-games-browser-test.lock';
const nap = ms => Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, ms);
if (!process.env.MG_TEST_NO_LOCK) {
  let told = false;
  for (;;) {
    try { mkdirSync(dir); writeFileSync(dir + '/pid', String(process.pid)); break; } catch {}
    let alive = true;
    try { process.kill(Number(readFileSync(dir + '/pid', 'utf8')), 0); }
    catch (e) {
      if (e.code === 'ESRCH') alive = false; // 持有者已結束
      else if (e.code === 'ENOENT') { try { alive = Date.now() - statSync(dir).mtimeMs < 10000; } catch { alive = false; } }
    }
    if (!alive) { try { rmSync(dir, { recursive: true }); } catch {} continue; }
    if (!told) { told = true; console.error('另一組瀏覽器測試在跑，排隊中…'); }
    nap(3000);
  }
  const free = () => { try { if (readFileSync(dir + '/pid', 'utf8') === String(process.pid)) rmSync(dir, { recursive: true }); } catch {} };
  process.on('exit', free);
  for (const s of ['SIGINT', 'SIGTERM', 'SIGHUP']) process.on(s, () => process.exit(130));
}
