import assert from 'node:assert/strict';
import { readFileSync, writeFileSync } from 'node:fs';

export const all = JSON.parse(readFileSync('coord/score-boards/all.json'));
assert.equal(Object.keys(all).length,26);
assert.equal(Object.values(all).flatMap(Object.keys).length,130);
for (const [slug,boards] of Object.entries(all)) {
  assert.ok(boards.main,slug);
  if (slug==='dragon-king-shrimp') assert.deepEqual(Object.keys(boards),['main','easy','hard']);
  else if (!['giant-cat','survivor','piano','banquet-turf'].includes(slug)) {
    const ids=Object.keys(boards);
    assert.deepEqual(ids,ids.map((id,i)=>i===0?'main':i===ids.length-1 && !['pigeon-street','xiaxia-live'].includes(slug)?'hell':'lv'+(i+1)),slug);
  }
  for (const [id,b] of Object.entries(boards)) {
    assert.match(id,/^[a-z0-9-]{1,24}$/);
    assert.ok(['integer','seconds','tenths','time','money'].includes(b.format),slug+'/'+id);
    assert.ok(Number.isSafeInteger(b.min) && Number.isSafeInteger(b.max) && b.min<=b.max,slug+'/'+id);
    assert.ok(/\p{Script=Han}/u.test(b.name) && [...b.name].length<=12,b.name);
  }
}

// Only the temporary backend copy receives the full configuration.
export function configure(file, slugs) {
  const rules=JSON.parse(readFileSync(file));
  rules.games=all;
  writeFileSync(file,JSON.stringify(rules));
  return Object.fromEntries(slugs.map(slug=>{
    assert.ok(Object.hasOwn(all,slug),slug);
    return [slug,all[slug]];
  }));
}
