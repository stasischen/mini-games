// Browser and VM consume the same ordered default-data manifest.
const fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
const root=path.resolve(__dirname,'..'),manifest=vm.createContext({});
vm.runInContext(fs.readFileSync(path.join(root,'data/manifest.js'),'utf8'),manifest);
const files=Array.from(manifest.SurvivorDataManifest);
// Use the real formatter in a separate browser-like global so individual
// engine fixtures keep their own DOM, storage and location stubs.
function language(context) {
  const page=vm.createContext({URL, location:{href:'http://localhost/'}, navigator:{}, document:{documentElement:{}}});
  page.window=page;
  vm.runInContext(fs.readFileSync(path.join(root,'../../i18n.js'),'utf8'),page);
  context.MGI18N=page.MGI18N;
  vm.runInContext(fs.readFileSync(path.join(root,'lang/zh-Hant.js'),'utf8'),context);
}
function load(context) {
  language(context);
  for(const file of files)vm.runInContext(fs.readFileSync(path.join(root,file),'utf8'),context,{filename:file});
}
module.exports={files,load,language};
