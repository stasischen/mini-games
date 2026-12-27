import assert from 'node:assert/strict';
import { readFileSync, writeFileSync } from 'node:fs';

export const all = JSON.parse(readFileSync('coord/score-boards/all.json'));
assert.deepEqual(JSON.parse(readFileSync('coord/score-boards/scooter.json')),{'grandpa-scooter':all['grandpa-scooter']});
assert.equal(Object.keys(all).length,28);
assert.equal(Object.values(all).flatMap(Object.keys).length,142);
for (const [slug,boards] of Object.entries(all)) {
  assert.ok(boards.main,slug);
  if (slug==='dragon-king-shrimp') assert.deepEqual(Object.keys(boards),['main','easy','hard','best']);
  else if (!['giant-cat','survivor','piano','banquet-turf'].includes(slug)) {
    const ids=Object.keys(boards).filter(id=>id!=='best');
    assert.deepEqual(ids,ids.map((id,i)=>i===0?'main':i===ids.length-1 && !['pigeon-street','xiaxia-live'].includes(slug)?'hell':'lv'+(i+1)),slug);
  }
  for (const [id,b] of Object.entries(boards)) {
    assert.match(id,/^[a-z0-9-]{1,24}$/);
    assert.ok(['integer','seconds','tenths','time','money'].includes(b.format),slug+'/'+id);
    assert.ok(Number.isSafeInteger(b.min) && Number.isSafeInteger(b.max) && b.min<=b.max,slug+'/'+id);
    assert.ok(/\p{Script=Han}/u.test(b.name) && [...b.name].length<=12,b.name);
  }
}

export const batchA=JSON.parse(readFileSync('coord/score-boards/one-board-a.json'));
export const batchB=JSON.parse(readFileSync('coord/score-boards/one-board-b.json'));
assert.equal(Object.keys(batchA).length,7);
assert.equal(Object.keys(batchB).length,13);
export const batchC=JSON.parse(readFileSync('coord/score-boards/one-board-c.json'));
assert.equal(Object.keys(batchC).length,6);
export const single={...batchA,...batchB,...batchC};
for(const [slug,rule] of Object.entries(single)) {
  assert.deepEqual(Object.keys(all[slug]).filter(id=>!all[slug][id].hidden),[rule.public]);
  assert.deepEqual(rule.hidden,Object.keys(all[slug]).filter(id=>id!==rule.public));
}
export const active=Object.fromEntries(Object.entries(all).map(([slug,boards])=>{
  const id=single[slug]?.public;
  return [slug,id?{[id]:boards[id]}:boards];
}));

// Install the changes in the temporary copy. Keep the service's other visibility settings.
export function configure(file, slugs) {
  const rules=JSON.parse(readFileSync(file));
  for(const slug of [...Object.keys(single), 'grandpa-scooter']) rules.games[slug]=all[slug];
  writeFileSync(file,JSON.stringify(rules));
  return Object.fromEntries(slugs.map(slug=>{
    assert.ok(Object.hasOwn(all,slug),slug);
    return [slug,all[slug]];
  }));
}
