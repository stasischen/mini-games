// 測試鎖的隔離測試：用自己的暫存鎖檔，不碰現役的鎖。執行：node tools/test-lock-test.mjs
import { spawn } from 'node:child_process';
import { mkdtempSync, rmSync, writeFileSync, existsSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { setTimeout as sleep } from 'node:timers/promises';
import assert from 'node:assert/strict';

const root = mkdtempSync(join(tmpdir(), 'mg-lock-test-'));
const url = new URL('./test-lock.mjs', import.meta.url).href;
const started = new Set();
let n = 0;
// 每個程序拿到鎖後印 IN；收到 stdin 的指令才結束。
function run(file, before = '') {
  const env = { ...process.env, MG_TEST_LOCK_FILE: file };
  delete env.MG_TEST_NO_LOCK;
  const code = `${before}; await import(${JSON.stringify(url)}); console.log('IN');
    process.stdin.once('data', d => { if (String(d).trim() === 'throw') throw new Error('boom'); process.exit(0); });`;
  const p = spawn(process.execPath, ['--input-type=module', '-e', code], { env, stdio: ['pipe', 'pipe', 'pipe'] });
  const o = { p, out: '', err: '' };
  p.stdout.on('data', d => o.out += d); p.stderr.on('data', d => o.err += d);
  o.done = new Promise(r => p.on('close', (c, s) => r(c ?? s)));
  started.add(p);
  return o;
}
const until = async (what, f) => { for (let i = 0; i < 200; i++) { if (f()) return; await sleep(50); } assert.fail('逾時：' + what); };
const inside = o => o.out.includes('IN'), queued = o => o.err.includes('排隊中');
const newFile = () => join(root, 'lock-' + ++n);

async function release(name, end) {
  const file = newFile(), a = run(file);
  await until('第一個持鎖', () => inside(a));
  const waiters = [run(file), run(file)];
  await until('兩個都排隊', () => waiters.every(queued));
  await sleep(300);
  assert(!waiters.some(inside), name + '：持有者還在時不能進入');
  end(a.p); await a.done;
  await until('其中一個接手', () => waiters.some(inside));
  await sleep(500);
  assert.equal(waiters.filter(inside).length, 1, name + '：兩個等待者只能進一個');
  const [first, second] = inside(waiters[0]) ? waiters : [waiters[1], waiters[0]];
  first.p.stdin.write('exit\n'); await first.done;
  await until('最後一個接手', () => inside(second));
  second.p.stdin.write('exit\n'); assert.equal(await second.done, 0);
  console.log('PASS', name);
}

const tests = [
  release('正常結束', p => p.stdin.write('exit\n')),
  release('未處理的錯誤', p => p.stdin.write('throw\n')),
  release('SIGTERM', p => p.kill('SIGTERM')),
  release('SIGKILL', p => p.kill('SIGKILL')),
  (async () => { // 先前中斷留下的鎖檔不算有人持鎖，兩個同時搶仍只進一個
    const file = newFile(); writeFileSync(file, '99999999');
    const two = [run(file), run(file)];
    await until('一進一等', () => two.some(inside) && two.some(queued));
    await sleep(500);
    assert.equal(two.filter(inside).length, 1);
    const [first, second] = inside(two[0]) ? two : [two[1], two[0]];
    first.p.kill('SIGKILL'); await until('接手', () => inside(second));
    second.p.stdin.write('exit\n'); await second.done;
    console.log('PASS 留下舊鎖檔時兩個同時搶');
  })(),
  (async () => { // 持有者留下的子程序不能繼續佔鎖
    const file = newFile(), a = run(file);
    a.p.kill('SIGKILL'); await a.done;
    const b = run(file, `const { spawn } = await import('node:child_process');
      process.stdin.once('data', () => {}); globalThis.later = () => spawn('/bin/sleep', ['5'], { stdio: 'ignore', detached: true }).unref();
      setTimeout(() => { later(); console.log('CHILD'); }, 1500)`);
    await until('子程序啟動', () => inside(b) && b.out.includes('CHILD'));
    b.p.kill('SIGKILL'); await b.done;
    const t = Date.now(), c = run(file);
    await until('接手', () => inside(c));
    assert(Date.now() - t < 3000, '子程序佔住了鎖');
    c.p.stdin.write('exit\n'); await c.done;
    console.log('PASS 子程序不佔鎖');
  })(),
  (async () => { // 排隊者被強制關閉，不影響後面的人
    const file = newFile(), a = run(file);
    await until('持鎖', () => inside(a));
    const b = run(file); await until('排隊', () => queued(b));
    b.p.kill('SIGKILL');
    const c = run(file); await until('排隊', () => queued(c));
    a.p.stdin.write('exit\n'); await until('接手', () => inside(c));
    c.p.stdin.write('exit\n'); await c.done;
    console.log('PASS 排隊者中途被關閉');
  })(),
  (async () => { // 鎖檔開不了要立刻報錯，不能無限排隊
    for (const [file, code] of [[join(root, 'missing', 'lock'), 'ENOENT'], [root, 'EISDIR']]) {
      const o = run(file);
      assert.equal(await o.done, 1); assert(o.err.includes(code)); assert(!inside(o) && !queued(o));
    }
    assert(!existsSync(join(root, 'missing')));
    console.log('PASS 鎖檔開不了直接失敗');
  })(),
];
const timer = setTimeout(() => { console.error('FAIL 逾時'); cleanup(); process.exit(1); }, 50000);
const cleanup = () => { for (const p of started) if (p.exitCode === null && p.signalCode === null) p.kill('SIGKILL'); rmSync(root, { recursive: true, force: true }); };
const results = await Promise.allSettled(tests);
clearTimeout(timer); cleanup();
for (const r of results) if (r.status === 'rejected') { console.error('FAIL', r.reason.message); process.exitCode = 1; }
console.log(process.exitCode ? 'FAIL' : 'ALL PASS');
