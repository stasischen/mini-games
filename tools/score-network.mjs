import assert from 'node:assert/strict';
import { readFileSync, writeFileSync } from 'node:fs';
import { all } from './score-config.mjs';

const source=readFileSync('score-client.js','utf8');
assert.match(source,/const ENABLED = true;/);
export const disabledSource=source.replace('const ENABLED = true;', 'const ENABLED = false;');
export const localArgs=['--mute-audio','--no-proxy-server','--host-resolver-rules=MAP * ~NOTFOUND, EXCLUDE 127.0.0.1'];
const official=r=>new URL(r.url()).hostname==='microphonetw.duckdns.org';
const requests=new Set(), intercepted=new Set(), accepted=new Set();
let checked=0, unexpected=0;
export function markMock(r) {
  if (official(r)) intercepted.add(r);
}
export function checkScore({slug,board='main',score}) {
  const spec=all[slug]?.[board];
  assert.ok(spec && Number.isSafeInteger(score) && score>=spec.min && score<=spec.max,
    JSON.stringify({slug,board,score}));
  checked++;
  return slug+'/'+board;
}

// Register first, before navigating or adding the core suite's explicit mocks.
export async function guard(ctx,off=false) {
  const scores=new Map();
  ctx.on('request',r=>{
    if(official(r)) requests.add(r);
    if(r.method()==='POST' && new URL(r.url()).pathname.endsWith('/score')) {
      scores.set(r,checkScore(r.postDataJSON()));
    }
  });
  ctx.on('response',res=>{
    const r=res.request();
    if(scores.has(r) && res.ok() && new URL(r.url()).hostname==='127.0.0.1'
        && new URL(r.url()).pathname==='/games/api/score') accepted.add(scores.get(r));
  });
  await ctx.route(url=>url.hostname==='microphonetw.duckdns.org',route=>{
    markMock(route.request());
    unexpected++;
    return route.abort();
  });
  if(off) await ctx.route('**/score-client.js*',route=>route.fulfill({
    contentType:'text/javascript',body:disabledSource
  }));
}
process.on('exit',()=>{
  const missed=[...requests].filter(r=>!intercepted.has(r)).length;
  const report={requests:requests.size,missed,unexpected,checked,accepted:[...accepted]};
  console.log('Network official',requests.size,'unintercepted',missed,'unexpected',unexpected,'validated',checked,'local boards',accepted.size);
  if(process.env.SCORE_REPORT) writeFileSync(process.env.SCORE_REPORT,JSON.stringify(report));
  if(missed || unexpected) process.exitCode=1;
});
