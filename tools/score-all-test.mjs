// Run from the repository root. Optional arguments select suites for a retry.
import './test-lock.mjs';
import { execFileSync, spawnSync } from 'node:child_process';
import { setTimeout as sleep } from 'node:timers/promises';
import assert from 'node:assert/strict';
import { mkdtempSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { active, batchA, batchB, batchC } from './score-config.mjs';

const suites=['core','batch-a','batch-b','batch-c','batch-d','new','rush','scooter','offline'];
const which=process.argv.length===3 && process.argv[2];
const batch=which==='scooter' ? {scooter:[],offline:['grandpa-scooter']} : which==='one-board-c' ? {
  'batch-a':['giant-cat','night-shift','survivor'],
  'batch-d':['block-grid'],
  new:['banquet-turf','dragon-king-shrimp'],
  offline:Object.keys(batchC)
} : which==='one-board-a' ? {
  'batch-b':['rhythm-memory','pet-care','piano'],
  'batch-c':['racing','neon-racer'],
  'batch-d':['sea-survivor','tower-defense'],
  offline:Object.keys(batchA)
} : which==='one-board-b' ? {
  core:[],
  'batch-a':['typhoon-delivery','pigeon-street'],
  'batch-b':['ice-cream-stacker','mario-like'],
  'batch-c':['garden','clown-catch','memory-flip'],
  'batch-d':['breakout','bubble-pop'],
  new:['xiaxia-live'],
  offline:Object.keys(batchB)
} : null;
const all=batch ? Object.fromEntries(batch.offline.map(slug=>[slug,active[slug]])) : active;
const selected=batch ? Object.keys(batch) : process.argv.length>2 ? process.argv.slice(2) : suites;
assert.ok(selected.every(name=>suites.includes(name)),suites.join(', '));
console.log('Games',Object.keys(all).length,'boards',Object.values(all).flatMap(Object.keys).length);
const tmp=mkdtempSync(join(tmpdir(),'score-reports-'));
const boards=new Set();
let requests=0,missed=0,checked=0;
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
  const report=join(tmp,suite+'.json');
  const result=spawnSync(process.execPath,['tools/score-'+suite+'-test.mjs',...(batch?.[suite]||[])],{stdio:'inherit',env:{...process.env,SCORE_REPORT:report}});
  if(result.error) throw result.error;
  if(result.status!==0) process.exitCode=1;
  const data=JSON.parse(readFileSync(report));
  requests+=data.requests;
  checked+=data.checked;
  missed+=data.missed;
  for(const board of data.accepted) boards.add(board);
}

console.log('Total official',requests,'unintercepted',missed,'validated',checked,'local boards',boards.size);
assert.equal(missed,0);
if(batch || suites.every(name=>selected.includes(name))) {
  const expected=Object.entries(all).flatMap(([slug,b])=>Object.keys(b).map(id=>slug+'/'+id));
  assert.deepEqual([...boards].sort(),expected.sort());
}
