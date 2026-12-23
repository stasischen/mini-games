// Edit version.json, then run: node games/survivor/tools/version.cjs --write
// Local review check (no writes): node games/survivor/tools/version.cjs
const fs = require('node:fs'), path = require('node:path'), vm = require('node:vm'), assert = require('node:assert/strict');
const root = path.resolve(__dirname, '..'), repo = path.resolve(root, '../..');
const {version} = JSON.parse(fs.readFileSync(path.join(root, 'version.json'), 'utf8'));
assert.match(version, /^[a-zA-Z0-9-]+$/);
const manifestContext = vm.createContext({});
vm.runInContext(fs.readFileSync(path.join(root, 'manifest.js'), 'utf8'), manifestContext);
const files = Array.from(manifestContext.SurvivorManifest);
assert.equal(new Set(files).size, files.length, 'duplicate manifest entry');
for (const file of files) {
  assert.match(file, /^(?:engine\/|render\/|ui\/)?[a-z-]+\.js$/);
  assert.ok(fs.existsSync(path.join(root, file)), `missing ${file}`);
}
const makerContext = vm.createContext({});
vm.runInContext(fs.readFileSync(path.join(root, 'maker/manifest.js'), 'utf8'), makerContext);
const makerFiles = ['maker/manifest.js', 'maker/load.js', ...makerContext.SurvivorMakerManifest];
for (const file of makerFiles) {
  assert.match(file, /^maker\/[a-z-]+\.js$/);
  assert.ok(fs.existsSync(path.join(root, file)), `missing ${file}`);
}
const dataContext = vm.createContext({});
vm.runInContext(fs.readFileSync(path.join(root, 'data/manifest.js'), 'utf8'), dataContext);
const dataFiles = ['data/manifest.js', 'data/load.js', ...dataContext.SurvivorDataManifest];
for (const file of dataFiles) {
  assert.match(file, /^data\/[a-z-]+\.js$/);
  assert.ok(fs.existsSync(path.join(root, file)), `missing ${file}`);
}
// 美術路徑也由同一份清單加入離線快取；換圖不必手改 sw.js。
const artContext = vm.createContext({});
vm.runInContext(fs.readFileSync(path.join(root, 'art-manifest.js'), 'utf8'), artContext);
vm.runInContext(fs.readFileSync(path.join(root, 'render/art.js'), 'utf8'), artContext);
const artFiles = Array.from(artContext.SurvivorArt.sheetPaths());
for (const file of artFiles) {
  assert.match(file, /^art\/(?:[a-z0-9-]+\/)*[a-z0-9-]+\.png$/);
  assert.ok(fs.existsSync(path.join(root,file)), `art file missing: ${file}`);
}
const writing = process.argv.includes('--write');
for (const file of ['index.html', 'preview.html', 'preview.js', 'practice.html', 'practice-host.js']) {
  const target = path.join(root, file), before = fs.readFileSync(target, 'utf8');
  const after = before.replace(/\?v=[a-zA-Z0-9-]+/g, `?v=${version}`);
  if (writing) fs.writeFileSync(target, after);
  else assert.equal(before, after, `${file}: run version.cjs --write`);
}
const swPath = path.join(repo, 'sw.js');
let sw = fs.readFileSync(swPath, 'utf8');
if (writing) {
  sw = sw.replace(/const CACHE_NAME = '[^']+';/, `const CACHE_NAME = 'arcade-games-${version}';`);
  const dependencies = ['manifest.js', 'practice.html', 'practice.css', 'upgrade.css', 'practice-rules.js', 'practice-host.js', 'practice-engine.js', ...files, ...makerFiles, ...dataFiles, ...artFiles].map(file => `games/survivor/${file}`);
  for (const file of dependencies) if (!sw.includes(`'${file}'`)) {
    sw = sw.replace('const PRECACHE_URLS = [', `const PRECACHE_URLS = [\n  '${file}',`);
  }
  fs.writeFileSync(swPath, sw);
}
const cacheContext = vm.createContext({URL, self: {addEventListener() {}, location: {href: 'http://localhost/mini-games/sw.js'}}});
vm.runInContext(sw + '\nglobalThis.cacheName = CACHE_NAME; globalThis.urls = PRECACHE_URLS;', cacheContext);
assert.equal(cacheContext.cacheName, `arcade-games-${version}`, 'CACHE_NAME differs from version.json');
for (const file of ['manifest.js', 'game.js', 'practice.html', 'practice.css', 'upgrade.css', 'practice-rules.js', 'practice-host.js', 'practice-engine.js', ...files, ...makerFiles, ...dataFiles, ...artFiles]) {
  assert.ok(cacheContext.urls.includes(`/mini-games/games/survivor/${file}`), `not precached: ${file}`);
}
for (const url of cacheContext.urls) {
  const target = path.join(repo, url.replace(/^\/mini-games\//, ''));
  assert.ok(fs.existsSync(target), `precache file missing: ${url}`);
}
for (const page of ['index.html', 'preview.html', 'practice.html']) {
  const html = fs.readFileSync(path.join(root, page), 'utf8');
  const dataManifestIndex = html.indexOf(`data/manifest.js?v=${version}`), dataLoadIndex = html.indexOf(`data/load.js?v=${version}`), schemaIndex = html.indexOf(`data/schema.js?v=${version}`);
  assert.ok(dataManifestIndex >= 0 && dataLoadIndex > dataManifestIndex && schemaIndex > dataLoadIndex, `${page}: data manifest/loader must precede schema`);
  const manifestIndex = html.indexOf(`manifest.js?v=${version}`), gameIndex = html.indexOf(`game.js?v=${version}`);
  assert.ok(manifestIndex >= 0 && gameIndex > manifestIndex, `${page}: manifest must load first`);
}
console.log(`PASS: version ${version}; both pages, preview URL, CACHE_NAME and ${files.length} manifest scripts / precache paths`);
