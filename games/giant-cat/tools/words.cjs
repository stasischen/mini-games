// Load the browser dictionary in Node without changing the host's DOM or locale.
const { readFileSync } = require('node:fs');
const { join } = require('node:path');
const { runInNewContext } = require('node:vm');
module.exports = (root = join(__dirname, '..'), document = { documentElement: {} }) => {
  const window = {};
  runInNewContext(readFileSync(join(__dirname, '../../../i18n.js'), 'utf8'), {
    window, document, URL, location: { href: 'http://localhost/' }, navigator: {}
  });
  const { MGI18N } = window;
  runInNewContext(readFileSync(join(__dirname, '../../../lang/score/zh-Hant.js'), 'utf8'), { MGI18N });
  runInNewContext(readFileSync(join(root, 'lang/zh-Hant.js'), 'utf8'), { MGI18N });
  globalThis.MGI18N = MGI18N;
};
