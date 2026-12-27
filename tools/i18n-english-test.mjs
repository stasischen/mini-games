import assert from 'node:assert/strict';
import {parseExpression} from '@babel/parser';
import {compare} from './i18n-english.mjs';

const compareName = (key, code, zh, en) => {
  const tree = value => parseExpression(JSON.stringify({[key]: {[code]: value}}));
  compare(tree(zh), tree(en), 'formosa-rush');
};
compareName('settings.languages', 'zh-Hant', '繁體中文', '繁體中文');
for (const args of [
  ['settings.languages', 'zh-Hant', '繁體中文', '尚未翻譯'],
  ['settings.languages', 'zh-Hant', '回首頁', '回首頁'],
  ['settings.languages', 'en', '繁體中文', '繁體中文'],
  ['settings.help', 'zh-Hant', '繁體中文', '繁體中文'],
]) assert.throws(() => compareName(...args), /expected English/);
compareName('cue', 'jump', '', '');
assert.throws(() => compareName('cue', 'jump', '', 'Jump'), /expected English/);
console.log('PASS language self-name, empty cue preservation and 5 negative cases');

compareName('wish', 'stamp', 2, 2);
assert.throws(() => compareName('wish', 'stamp', 2, 1), /fixed value/);
