// Run from the repository root. Optional arguments select suites for a retry.
import { execFileSync, spawnSync } from 'node:child_process';
import { setTimeout as sleep } from 'node:timers/promises';
import assert from 'node:assert/strict';
import { all } from './score-config.mjs';

const suites=['core','batch-a','batch-b','batch-c','batch-d','offline'];
const selected=process.argv.length>2 ? process.argv.slice(2) : suites;
assert.ok(selected.every(name=>suites.includes(name)),suites.join(', '));
console.log('Games',Object.keys(all).length,'boards',Object.values(all).flatMap(Object.keys).length);
for (const suite of selected) {
  for (;;) {
    const uptime=execFileSync('uptime',{encoding:'utf8',env:{...process.env,LC_ALL:'C'}}).trim();
    console.log(uptime);
    const load=uptime.match(/load averages?:\s*([\d.]+)/);
    assert.ok(load,'Cannot read one-minute load');
    if (Number(load[1])<=40) break;
    await sleep(30000);
  }
  console.log('Running',suite);
  const result=spawnSync(process.execPath,['tools/score-'+suite+'-test.mjs'],{stdio:'inherit'});
  if(result.error) throw result.error;
  if(result.status!==0) process.exitCode=1;
}
