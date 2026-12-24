// Survival-only catalog. Each row is a complete level; Maker's three authored weapons stay separate.
globalThis.SurvivorWeaponCatalog=(()=>{
  const levels=(base,rows)=>rows.map(row=>({...base,...row}));
  const catalog=[
    {id:'water-ball',name:'水球',icon:'water-ball',handler:'original',note:'扇形連射，彈數可再疊加共用多重。',levels:levels({power:1,interval:.72,size:1,count:1},[{},{power:1.18},{power:1.2,count:3},{power:1.4,count:3},{power:1.45,count:5}])},
    {id:'candy-hammer',name:'濕拖把',icon:'candy-hammer',handler:'original',note:'重招追加震波；與共用水花合成一次附傷。',levels:levels({power:1,interval:.7,size:1,wave:0,branches:1},[{},{power:1.2},{power:1.25,wave:28},{power:1.45,wave:28},{power:1.5,wave:65}])},
    {id:'candy-sword',name:'竹掃把',icon:'candy-sword',handler:'original',note:'收尾掃出一道風，穿過前方；滿級三個方向，同一隻只中一次。',levels:levels({power:1,interval:.45,size:1,wave:0,branches:1},[{},{power:1.18},{power:1.2,wave:40},{power:1.35,wave:40},{power:1.4,wave:55,branches:3}])},
    {id:'orbit-cookie',name:'溜溜球',icon:'orbit-cookie',handler:'orbit',note:'繞著你轉，重疊每輪只傷一次。',levels:levels({power:.65,interval:.6,radius:18,range:65,speed:2.2,count:1,size:1},[{},{power:.8},{power:.85,count:2},{power:1,count:2},{power:1.05,count:3}])},
    {id:'return-donut',name:'藍白拖',icon:'return-donut',handler:'return',note:'丟出去自己會回來，跟阿嬤丟的一樣準；來回可各命中一次。',levels:levels({power:.8,interval:1.65,radius:13,range:190,speed:240,count:1,size:1},[{},{power:1},{power:1.05,count:2},{power:1.2,count:2},{power:1.25,count:3}])},
    {id:'bounce-bean',name:'彈力球',icon:'bounce-bean',handler:'bounce',note:'命中後找下一隻，同顆不回打舊目標。',levels:levels({power:.7,interval:1.25,radius:8,range:180,speed:280,count:1,bounces:2,size:1},[{},{power:.85},{power:.9,bounces:4},{power:1.05,bounces:4},{power:1.1,bounces:6}])},
    {id:'popcorn-bomb',name:'摔炮',icon:'popcorn-bomb',handler:'bomb',note:'落點亮起後爆開；滿級留下短暫熱區。',levels:levels({power:1.3,interval:2.5,radius:42,range:190,count:1,delay:.65,seconds:.1,pulse:.5,size:1},[{},{power:1.55},{power:1.6,count:3},{power:1.85,count:3},{power:1.9,count:3,seconds:1.1}])},
    {id:'soda-fountain',name:'飲水機噴水',icon:'soda-fountain',handler:'field',note:'噴在原地反覆傷敵，重疊同輪只計一次。',levels:levels({power:.45,interval:2.8,radius:34,range:155,count:1,delay:.15,seconds:2,pulse:.5,size:1},[{},{power:.6},{power:.65,count:2},{power:.8,count:2},{power:.85,count:3}])},
    {id:'ice-spikes',name:'枝仔冰',icon:'ice-spikes',handler:'fan',note:'扇形丟出去，穿透並緩速；滿級覆蓋半圓。',levels:levels({power:.55,interval:1.65,radius:8,range:230,speed:280,count:3,spread:.22,pierce:1,slow:1,size:1},[{},{power:.7},{power:.75,count:5,spread:.3},{power:.9,count:5,spread:.3},{power:.95,count:7,spread:Math.PI/6}])},
    {id:'cotton-cloud',name:'靜電墊板',icon:'cotton-cloud',handler:'zap',note:'專電最強的那隻；同輪不重複點名。',levels:levels({power:1.1,interval:2.1,radius:20,range:300,count:1,size:1},[{},{power:1.35},{power:1.4,count:2},{power:1.6,count:2},{power:1.65,count:3}])},
    {id:'honey-bees',name:'紙飛機',icon:'honey-bees',handler:'seek',note:'在身旁飛，輪流衝向不同敵人，再飛回來。',levels:levels({power:.95,interval:1.8,radius:10,range:240,speed:260,count:1,size:1},[{},{power:1.15},{power:1.2,count:2},{power:1.4,count:2},{power:1.45,count:3}])},
    {id:'rainbow-straw',name:'老師的雷射筆',icon:'rainbow-straw',handler:'beam',note:'一條直線射穿；升級後前後都有，再變十字。',levels:levels({power:1,interval:2,radius:12,range:200,count:1,size:1},[{},{power:1.25},{power:1.3,count:2},{power:1.5,count:2},{power:1.55,count:4}])}
  ];
  function get(id){return catalog.find(w=>w.id===id);}
  function level(id,n){return get(id).levels[Math.max(0,Math.min(4,n-1))];}
  function change(id,current){
    const w=get(id), next=level(id,current+1), old=current?level(id,current):null;
    const number=n=>Math.round(n*100)/100, before=key=>old?number(old[key]||0):0;
    const parts=[`基礎威力 ${before('power')} → ${next.power}倍`,`出手 ${next.interval}秒`];
    const labels={count:'數量',bounces:'最多連撞',wave:'重招延伸',branches:'掃出方向',seconds:'持續秒數'};
    for(const [key,label] of Object.entries(labels))if(next[key] && (!old || old[key]!==next[key]))parts.push(`${label} ${before(key)} → ${number(next[key])}`);
    return parts.join('；');
  }
  return {all:catalog,get,level,change};
})();

Survivor.engine=Survivor.engine||{};Survivor.engine['weapon-catalog']=SurvivorWeaponCatalog;
