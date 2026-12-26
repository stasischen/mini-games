// Old HTML calls add/apply unconditionally before the entry can show its offline notice.
if (typeof MGI18N === 'undefined') window.MGI18N = {add() {}, apply() {}, has: () => false};
MGI18N.add('score', 'zh-Hant', {
  nickname: '暱稱（1–12 字）',
  skip: '不用了',
  send: '送出分數',
  retry: '請換個暱稱再試試',
  prompt: '上排行榜，取個暱稱吧！',
  lengthHint: '請輸入 1–12 字',
  rank: '本週第 {week} 名'
});
