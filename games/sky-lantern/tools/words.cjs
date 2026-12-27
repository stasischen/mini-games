// 在 Node 裡讀遊戲的字典，不改動外面的 document 和語言。
const { readFileSync } = require('node:fs');
const { join } = require('node:path');
const { runInNewContext } = require('node:vm');
module.exports = (root = join(__dirname, '..'), document = { documentElement: {} }) => {
  const window = {};
  runInNewContext(readFileSync(join(__dirname, '../../../i18n.js'), 'utf8'), { window, document, URL, location: { href: 'http://localhost/' }, navigator: {} });
  runInNewContext(readFileSync(join(root, 'lang/zh-Hant.js'), 'utf8'), { MGI18N: window.MGI18N });
  globalThis.MGI18N = window.MGI18N;
};
