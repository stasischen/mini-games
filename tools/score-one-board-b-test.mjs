// Shared checks for the 35 retired boards. Always exercise the game's own settlement first.
import assert from 'node:assert/strict';
import { batchB } from './score-config.mjs';

export async function checkUnranked(page, slug, board, calls, text) {
  assert.ok(batchB[slug].hidden.includes(board), slug+'/'+board);
  assert.deepEqual(calls, []);
  assert.equal(await page.locator('[data-game] input').count(), 0);
  if (slug !== 'xiaxia-live') {
    const note = slug === 'typhoon-delivery' ? '這單不上榜' : '不列入排行';
    assert.ok(text.includes(note), slug+'/'+board+' '+text);
  }
  if (board === 'lv2')
    await page.screenshot({path: 'test-results/one-board-b/'+slug+'.png'});
}
