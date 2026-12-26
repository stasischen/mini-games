// 這台機器一次只跑一組瀏覽器測試，其餘排隊。多個工作資料夾同時測會把機器拖垮。
// 用佔住本機一個固定連接埠當鎖：由作業系統保證同時只有一個程序佔得到，
// 程序結束（含當掉、被砍）就自動放開，不會留下過期的鎖。
// 要略過排隊：MG_TEST_NO_LOCK=1。MG_TEST_LOCK_PORT 只給 test-lock-test.mjs 換成隔離的埠，平常不要設。
import { createServer } from 'node:net';
import { setTimeout as sleep } from 'node:timers/promises';
const PORT = Number(process.env.MG_TEST_LOCK_PORT ?? 47613);
// 0 會讓系統隨機給埠，等於沒有鎖，所以一併擋下
if (!Number.isInteger(PORT) || PORT < 1 || PORT > 65535) throw new Error('測試鎖的埠不正確：' + process.env.MG_TEST_LOCK_PORT);
const grab = () => new Promise((ok, fail) => {
  const s = createServer();
  s.once('error', fail);
  s.listen({ port: PORT, host: '127.0.0.1', exclusive: true }, () => { s.unref(); ok(s); });
});
if (!process.env.MG_TEST_NO_LOCK) {
  for (let told = false; ;) {
    try { globalThis.__mgTestLock = await grab(); break; }
    catch (e) {
      if (e.code !== 'EADDRINUSE') throw e;
      if (!told) { told = true; console.error('另一組瀏覽器測試在跑，排隊中…'); }
      await sleep(2000 + Math.random() * 1000);
    }
  }
}
