// 測試鎖的隔離測試：每個情境用自己的空閒埠，不碰現役的 47613。執行：node tools/test-lock-test.mjs
import { spawn } from 'node:child_process';
import { createServer } from 'node:net';
import { setTimeout as sleep } from 'node:timers/promises';
import assert from 'node:assert/strict';

const LIVE = 47613, RETRY = 3200; // 排隊者最多 3 秒重試一次，等過這段才能確定沒有第二個人進入
const url = new URL('./test-lock.mjs', import.meta.url).href;
const started = new Set();
// 每個程序拿到鎖後印 IN；收到 stdin 的指令才結束。
function run(port, after = '') {
  assert.notEqual(Number(port), LIVE);
  const env = { ...process.env, MG_TEST_LOCK_PORT: String(port) };
  delete env.MG_TEST_NO_LOCK;
  const code = `await import(${JSON.stringify(url)}); console.log('IN'); ${after};
    process.stdin.once('data', d => { if (String(d).trim() === 'throw') throw new Error('boom'); process.exit(0); });`;
  const p = spawn(process.execPath, ['--input-type=module', '-e', code], { env, stdio: ['pipe', 'pipe', 'pipe'] });
  const o = { p, out: '', err: '', ended: false };
  p.stdout.on('data', d => o.out += d); p.stderr.on('data', d => o.err += d);
  p.stdin.on('error', () => {});
  o.done = new Promise(r => p.on('close', (c, s) => { o.ended = true; r(c ?? s); }));
  started.add(o);
  return o;
}
const until = async (what, f) => { for (let i = 0; i < 400; i++) { if (f()) return; await sleep(50); } assert.fail('逾時：' + what); };
const inside = o => o.out.includes('IN'), queued = o => o.err.includes('排隊中');
const exit = async o => { o.p.stdin.write('exit\n'); assert.equal(await o.done, 0); };

// 一次向系統要多個空閒埠，全部拿到後才放開，保證彼此不同
async function freePorts(count) {
  const servers = await Promise.all(Array.from({ length: count }, () => new Promise((ok, fail) => {
    const s = createServer().once('error', fail).listen({ port: 0, host: '127.0.0.1', exclusive: true }, () => ok(s));
  })));
  const ports = servers.map(s => s.address().port);
  await Promise.all(servers.map(s => new Promise(r => s.close(r))));
  return ports;
}

async function release(name, port, end, code) {
  const a = run(port);
  await until('第一個持鎖', () => inside(a));
  const waiters = [run(port), run(port)];
  await until('兩個都排隊', () => waiters.every(queued));
  await sleep(RETRY);
  assert(!waiters.some(inside), name + '：持有者還在時不能進入');
  end(a.p); assert.equal(await a.done, code, name + '：持有者的結束方式');
  await until('其中一個接手', () => waiters.some(inside));
  await sleep(RETRY);
  assert.equal(waiters.filter(inside).length, 1, name + '：兩個等待者只能進一個');
  const [first, second] = inside(waiters[0]) ? waiters : [waiters[1], waiters[0]];
  await exit(first);
  await until('最後一個接手', () => inside(second));
  await exit(second);
}

const scenarios = {
  '正常結束': port => release('正常結束', port, p => p.stdin.write('exit\n'), 0),
  '未處理的錯誤': port => release('未處理的錯誤', port, p => p.stdin.write('throw\n'), 1),
  'SIGTERM': port => release('SIGTERM', port, p => p.kill('SIGTERM'), 'SIGTERM'),
  'SIGKILL': port => release('SIGKILL', port, p => p.kill('SIGKILL'), 'SIGKILL'),
  '沒人持鎖時三個同時搶': async port => {
    const all = [run(port), run(port), run(port)];
    await until('一進兩等', () => all.filter(inside).length === 1 && all.filter(queued).length === 2);
    await sleep(RETRY);
    assert.equal(all.filter(inside).length, 1);
  },
  '持有者留下的子程序不佔鎖': async port => {
    const a = run(port, `const { spawn } = await import('node:child_process');
      const c = spawn('/bin/sleep', ['15'], { stdio: 'ignore', detached: true }); c.unref(); console.log('CHILD=' + c.pid + ';')`);
    await until('子程序啟動', () => /CHILD=\d+;/.test(a.out));
    const child = Number(a.out.match(/CHILD=(\d+);/)[1]);
    try {
      a.p.kill('SIGKILL'); await a.done;
      const b = run(port);
      await until('接手', () => inside(b));
      process.kill(child, 0); // 子程序還活著，才證明不是等它結束才拿到鎖
      assert(!queued(b), '子程序佔住了鎖');
      await exit(b);
    } finally { try { process.kill(child, 'SIGKILL'); } catch (e) { if (e.code !== 'ESRCH') throw e; } }
  },
  '排隊者中途被關閉': async port => {
    const a = run(port); await until('持鎖', () => inside(a));
    const b = run(port); await until('排隊', () => queued(b));
    b.p.kill('SIGKILL'); await b.done;
    const c = run(port); await until('排隊', () => queued(c));
    await exit(a); await until('接手', () => inside(c));
    await exit(c);
  },
  '不同埠互不排隊': async (port, other) => {
    const a = run(port); await until('持鎖', () => inside(a));
    const b = run(other); await until('另一個埠直接進入', () => inside(b));
    assert(!queued(b));
    await exit(a); await exit(b);
  },
  '佔不到埠的其他錯誤直接失敗': async () => { // 1 號埠一般帳號沒有權限；其餘是無效設定
    for (const [port, message] of [[1, 'EACCES'], [0, '埠不正確'], ['', '埠不正確'], ['abc', '埠不正確'], [65536, '埠不正確']]) {
      const o = run(port);
      assert.equal(await o.done, 1, '應立刻失敗：' + port);
      assert(o.err.includes(message), o.err); assert(!inside(o) && !queued(o));
    }
  },
};

const cleanup = async () => {
  for (const o of started) if (!o.ended) o.p.kill('SIGKILL');
  await Promise.all([...started].map(o => o.done));
};
const timer = setTimeout(async () => { console.error('FAIL 逾時'); await cleanup(); process.exit(1); }, 60000);
const names = Object.keys(scenarios), ports = await freePorts(names.length * 2);
const results = await Promise.allSettled(names.map(async (name, i) => {
  await scenarios[name](ports[i * 2], ports[i * 2 + 1]);
  console.log('PASS', name);
}));
clearTimeout(timer); await cleanup();
results.forEach((r, i) => { if (r.status === 'rejected') { console.error('FAIL', names[i], r.reason.message); process.exitCode = 1; } });
console.log(process.exitCode ? 'FAIL' : 'ALL PASS');
