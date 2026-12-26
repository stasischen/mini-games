// 網站改名後，舊名字（四個字母開頭）的存檔要接得上；新名字已有資料就不能被蓋掉。
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),assert=require('node:assert/strict');
const loadSchema=context=>{
  require('./load-defaults.cjs').language(context);
  vm.runInContext(fs.readFileSync(path.join(__dirname,'../data/schema.js'),'utf8'),context);
};
const tails=['maker-v1','settings-v3','player-settings-v1','best-seconds-v1','trial-best-seconds-v1','maker-best-seconds-v1','maker-trial-best-seconds-v1'];
function load(saved){
  const store={...saved};
  Object.defineProperty(store,'getItem',{value:key=>Object.hasOwn(store,key)?store[key]:null});
  Object.defineProperty(store,'setItem',{value:(key,value)=>{store[key]=String(value);}});
  loadSchema(vm.createContext({localStorage:store}));
  return store;
}
const old=Object.fromEntries(tails.map((tail,index)=>[`abcd-survivor-${tail}`,`old${index}`]));
const moved=load(old);
tails.forEach((tail,index)=>{assert.equal(moved[`arcade-survivor-${tail}`],`old${index}`,tail);assert.equal(moved[`abcd-survivor-${tail}`],`old${index}`,'舊的不刪');});
assert.equal(load({...old,'arcade-survivor-best-seconds-v1':'new'})['arcade-survivor-best-seconds-v1'],'new');
assert.deepEqual(Object.keys(load({'abcd-other-v1':'x','abcd-survivor-settings-v2':'x'})),['abcd-other-v1','abcd-survivor-settings-v2']);
loadSchema(vm.createContext({}));
console.log('PASS: 改名前的存檔會搬到新名字，新資料不被覆蓋');
