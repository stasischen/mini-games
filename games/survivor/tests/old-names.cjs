// 改名以前存的作品：沒動過的名字換成新的，玩家自己取的名字和數值留著。
const assert=require('node:assert/strict'),create=require('./maker-support.cjs'),run=create();
const val=s=>JSON.parse(run(`JSON.stringify(${s})`));
// 把預設資料倒回舊名字，當成以前的存檔。
run(`globalThis.old=SurvivorData.defaults();(function back(d,names){for(const k in names){if(typeof names[k]==='string'){d[k]=names[k];continue;}
 const next=Array.isArray(d)?d.find(x=>x&&x.id===k)||d[k]:d[k];if(next)back(next,names[k]);}})(old,SURVIVOR_OLD_NAMES);globalThis.saved=SurvivorData.validate(JSON.parse(JSON.stringify(old)));`);
assert.notDeepEqual(val('old'),val('SurvivorData.defaults()'),'舊名字真的不一樣');
assert.equal(run('saved.valid'),true,val('saved.errors||[]').join());
assert.deepEqual(val('saved.data'),val('SurvivorData.validate(SurvivorData.defaults()).data'),'舊預設讀進來等於新預設');
run(`old.cards[0].name='我的卡';old.enemies[0].name='我的怪';old.enemies[0].hp=222;globalThis.mine=SurvivorData.validate(old);`);
assert.equal(run('mine.valid'),true);
assert.deepEqual(val('[mine.data.cards[0].name,mine.data.enemies[0].name,mine.data.enemies[0].hp]'),['我的卡','我的怪',222]);
assert.equal(run('mine.data.cards[1].name===SurvivorData.defaults().cards[1].name'),true);
// 編號一個都沒改，舊的解鎖紀錄照樣對得上。
assert.deepEqual(val('GAME_DATA.weapons.map(w=>w.id)').slice(0,3),['water-ball','candy-hammer','candy-sword']);
console.log('PASS: old default names migrate, player names and numbers stay, ids unchanged');
