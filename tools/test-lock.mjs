// 這台機器一次只跑一組瀏覽器測試，其餘排隊。多個工作資料夾同時測會把機器拖垮。
// 用系統檔案鎖（flock）：鎖跟著本程序開著的檔案走，正常結束、當掉或被強制關閉都由系統釋放，沒有舊鎖要回收。
// 鎖檔會一直留著，不要刪；檔案存在不代表有人持鎖。要略過排隊：MG_TEST_NO_LOCK=1
import { openSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
if (!process.env.MG_TEST_NO_LOCK) {
  const fd = openSync(process.env.MG_TEST_LOCK_FILE || '/tmp/mini-games-browser-test.flock', 'a'); // 不關，持有到程序結束
  const lock = (...args) => {
    const r = spawnSync('/usr/bin/lockf', ['-s', ...args, '3'], { stdio: ['ignore', 'inherit', 'inherit', fd] });
    if (r.error) throw r.error;
    return r.status;
  };
  let status = lock('-t', '0');
  if (status === 75) { // 有人持鎖
    console.error('另一組瀏覽器測試在跑，排隊中…');
    status = lock();
  }
  if (status !== 0) throw new Error('取得測試鎖失敗，lockf 結束碼 ' + status);
}
