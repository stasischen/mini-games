// node games/dog-run/tools/test-audio.cjs
// 檢查《汪汪衝馬桶》的靜音和進背景：量總輸出的實際波形（Chrome 以 --mute-audio 執行，不會真的播出來）。
// 重點：靜音之後，先前排好的配樂音量變化、音符和回音都不能再讓聲音冒出來。
const { run } = require('./chrome.cjs');
run(async ({ evaluate, check, sleep }) => {
  // 取樣 ms 毫秒，回傳這段時間總輸出的最大振幅
  const peak = async ms => { let m = 0; for (const end = Date.now() + ms; Date.now() < end;) { m = Math.max(m, await evaluate('__game.audioPeak()')); await sleep(40); } return m; };
  const state = async () => JSON.parse(await evaluate('JSON.stringify(__game.audioState)'));
  const mute = () => evaluate('document.getElementById("mute").click()');
  const steps = n => evaluate(`(() => { for (let i = 0; i < ${n}; i++) __game.update(1 / 60); })()`);
  await evaluate('__game.audio(); __game.audioPeak();');
  check(await peak(1500) > 0.01, '標題畫面有配樂');

  // 1. 換場景會預先排一個之後才生效的音量變化；在它生效前靜音，跨過那個時間點仍然要是零
  await evaluate('__game.start()'); await sleep(60); await mute();
  let s = await state(); check(s.muted && !s.music, '靜音後配樂整組拆掉');
  await sleep(200);   // 量測視窗和限幅器裡還留著靜音前幾十毫秒的波形，等它流完再量
  check(await peak(2500) === 0, '剛換場景就靜音，0.2 秒後起算 2.5 秒輸出都是零');

  // 2. 解除靜音，照目前場景恢復
  await mute(); await sleep(300); s = await state();
  check(!s.muted && s.music, '解除靜音後配樂重建'); check(await peak(1500) > 0.01, '解除靜音後有聲音');

  // 3. 快速開關，最後停在靜音
  for (let i = 0; i < 7; i++) { await mute(); await sleep(35); }
  s = await state(); check(s.muted && !s.music, '快速開關七次後是靜音'); check(await peak(2000) === 0, '快速開關後輸出是零');

  // 4. 靜音中換場景（跑進珍奶河），仍然是零；解除後是新場景的配樂
  await steps(60 * 30); check(await peak(1500) === 0, '靜音中換場景，輸出仍是零');
  await mute(); await sleep(1200); s = await state(); check(s.music && s.style !== 'title', `解除靜音後接上目前場景的配樂（${s.style}）`); check(await peak(1200) > 0.01, '解除靜音後有聲音');

  const hide = h => evaluate(`(() => { Object.defineProperty(document, 'hidden', { configurable: true, get: () => ${h} }); document.dispatchEvent(new Event('visibilitychange')); })()`);
  await mute();
  await evaluate('for(let i=0;i<7000 && __game.s<__game.bellyStart+25;i++) __game.update(1/60)');
  await mute(); await sleep(400); s=await state();
  check(s.style==='belly' && await peak(900)>.01,'肚子裡有專屬配樂');
  await steps(105);
  await hide(true); await sleep(300); s=await state();
  check(s.ctx==='suspended' && !s.music,'肚子裡進背景會停聲');
  await hide(false); await sleep(400); s=await state();
  check(s.style==='belly' && s.music && await peak(900)>.01,'回前景恢復肚子配樂');
  await steps(100); await mute(); await sleep(200);
  check(await peak(900)===0,'肚子裡靜音後配樂和咕嚕聲都歸零');
  await hide(true); await sleep(250); await hide(false); await sleep(300);
  check(await peak(800)===0,'肚子裡靜音進出背景無殘音');
  await evaluate('for(let i=0; i<7000 && __game.s < __game.POT0+30; i++) __game.update(1/60)');
  await mute(); await sleep(400); s = await state();
  check(s.style === 'hotpot' && await peak(900) > .01, '大火鍋有專屬配樂');
  await mute(); await sleep(200);
  check(await peak(800) === 0, '鍋內靜音後無殘音');
  await mute(); await sleep(300);

  // 5. 進背景暫停，回來繼續；靜音狀態下進出背景仍是零
  await hide(true); await sleep(300); s = await state(); check(s.ctx === 'suspended' && !s.music, '進背景時聲音暫停');
  await hide(false); await sleep(400); s = await state(); check(s.ctx === 'running' && s.music && s.style === 'hotpot', '回前景時恢復'); check(await peak(1500) > 0.01, '回前景後配樂繼續');
  await mute(); await hide(true); await sleep(200); await hide(false); await sleep(300);
  check(await peak(2000) === 0, '靜音狀態下進出背景，輸出仍是零');

  // 目前為靜音。跑遍所有排列，在每一個交界之後量實際輸出。
  for(let i=0;i<3;i++){
    const route=await evaluate('__game.reset(true); __game.route');
    for(const d of [300,520,860,1080,1420,1450,1800,2136]){
      const reached=await evaluate(`(() => {
        const g=__game;
        for(let n=0;n<3000 && g.s<${d}+5;n++) g.update(1/60);
        return g.st==='run' && g.s>=${d} && g.audioState.muted && !g.audioState.music;
      })()`);
      check(reached && await peak(260)===0,`路線 ${route+1}，${d} 公尺轉場靜音無殘音`);
    }
  }
});
