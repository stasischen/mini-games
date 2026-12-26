import {readFileSync} from 'node:fs';

// Compare everything except the new result text. Pseudo-localized screenshots and
// score tests retain the full receipt, including the actual timing and reasons.
export async function compare(page,slug,base){
  if(readFileSync(base+'/games/'+slug+'/lang/zh-Hant.js','utf8').includes('MGI18N.boardLabels')) return;
  await page.addInitScript(game=>{
    document.addEventListener('DOMContentLoaded',()=>{
      const style=document.createElement('style');
      style.textContent='.board-time {display:none!important}';
      document.head.append(style);
    });
    const draw=CanvasRenderingContext2D.prototype.fillText;
    CanvasRenderingContext2D.prototype.fillText=function(text,...args){
      if(game==='night-shift' && /^(交班紀錄|戰鬥 \d+\.\d{2} 秒)/.test(text))return;
      if(game==='block-grid' && /^(教學局不上榜|平日晚上通關才上榜|(?:\d+ 分 )?\d+(?:\.\d{2})? 秒)$/.test(text))return;
      if(game==='banquet-turf' && /^占地 \d+ 格/.test(text))return;
      return draw.call(this,text,...args);
    };
  },slug);
}
