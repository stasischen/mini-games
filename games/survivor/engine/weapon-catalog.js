(function initSurvivorFile() {
  if (globalThis.document?.readyState === 'loading' && !globalThis.MGI18N?.has('survivor')) {
    globalThis.resumeSurvivor = initSurvivorFile;
    document.write('<script src="startup.js"><\/script>');
    return;
  }
// Survival-only catalog. Each row is a complete level; Maker's three authored weapons stay separate.
globalThis.SurvivorWeaponCatalog=(()=>{
  const levels=(base,rows)=>rows.map(row=>({...base,...row}));
  const catalog=[
    {id:'water-ball',...MGI18N.get('weapon.water-ball'),icon:'water-ball',handler:'original',levels:levels({power:1,interval:.72,size:1,count:1},[{},{power:1.18},{power:1.2,count:3},{power:1.4,count:3},{power:1.45,count:5}])},
    {id:'candy-hammer',...MGI18N.get('weapon.candy-hammer'),icon:'candy-hammer',handler:'original',levels:levels({power:1,interval:.7,size:1,wave:0,branches:1},[{},{power:1.2},{power:1.25,wave:28},{power:1.45,wave:28},{power:1.5,wave:65}])},
    {id:'candy-sword',...MGI18N.get('weapon.candy-sword'),icon:'candy-sword',handler:'original',levels:levels({power:1,interval:.45,size:1,wave:0,branches:1},[{},{power:1.18},{power:1.2,wave:40},{power:1.35,wave:40},{power:1.4,wave:55,branches:3}])},
    {id:'orbit-cookie',...MGI18N.get('weapon.orbit-cookie'),icon:'orbit-cookie',handler:'orbit',levels:levels({power:.65,interval:.6,radius:18,range:65,speed:2.2,count:1,size:1},[{},{power:.8},{power:.85,count:2},{power:1,count:2},{power:1.05,count:3}])},
    {id:'return-donut',...MGI18N.get('weapon.return-donut'),icon:'return-donut',handler:'return',levels:levels({power:.8,interval:1.65,radius:13,range:190,speed:240,count:1,size:1},[{},{power:1},{power:1.05,count:2},{power:1.2,count:2},{power:1.25,count:3}])},
    {id:'bounce-bean',...MGI18N.get('weapon.bounce-bean'),icon:'bounce-bean',handler:'bounce',levels:levels({power:.7,interval:1.25,radius:8,range:180,speed:280,count:1,bounces:2,size:1},[{},{power:.85},{power:.9,bounces:4},{power:1.05,bounces:4},{power:1.1,bounces:6}])},
    {id:'popcorn-bomb',...MGI18N.get('weapon.popcorn-bomb'),icon:'popcorn-bomb',handler:'bomb',levels:levels({power:1.3,interval:2.5,radius:42,range:190,count:1,delay:.65,seconds:.1,pulse:.5,size:1},[{},{power:1.55},{power:1.6,count:3},{power:1.85,count:3},{power:1.9,count:3,seconds:1.1}])},
    {id:'soda-fountain',...MGI18N.get('weapon.soda-fountain'),icon:'soda-fountain',handler:'field',levels:levels({power:.45,interval:2.8,radius:34,range:155,count:1,delay:.15,seconds:2,pulse:.5,size:1},[{},{power:.6},{power:.65,count:2},{power:.8,count:2},{power:.85,count:3}])},
    {id:'ice-spikes',...MGI18N.get('weapon.ice-spikes'),icon:'ice-spikes',handler:'fan',levels:levels({power:.55,interval:1.65,radius:8,range:230,speed:280,count:3,spread:.22,pierce:1,slow:1,size:1},[{},{power:.7},{power:.75,count:5,spread:.3},{power:.9,count:5,spread:.3},{power:.95,count:7,spread:Math.PI/6}])},
    {id:'cotton-cloud',...MGI18N.get('weapon.cotton-cloud'),icon:'cotton-cloud',handler:'zap',levels:levels({power:1.1,interval:2.1,radius:20,range:300,count:1,size:1},[{},{power:1.35},{power:1.4,count:2},{power:1.6,count:2},{power:1.65,count:3}])},
    {id:'honey-bees',...MGI18N.get('weapon.honey-bees'),icon:'honey-bees',handler:'seek',levels:levels({power:.95,interval:1.8,radius:10,range:240,speed:260,count:1,size:1},[{},{power:1.15},{power:1.2,count:2},{power:1.4,count:2},{power:1.45,count:3}])},
    {id:'rainbow-straw',...MGI18N.get('weapon.rainbow-straw'),icon:'rainbow-straw',handler:'beam',levels:levels({power:1,interval:2,radius:12,range:200,count:1,size:1},[{},{power:1.25},{power:1.3,count:2},{power:1.5,count:2},{power:1.55,count:4}])}
  ];
  function get(id){return catalog.find(w=>w.id===id);}
  function level(id,n){return get(id).levels[Math.max(0,Math.min(4,n-1))];}
  function change(id,current){
    const w=get(id), next=level(id,current+1), old=current?level(id,current):null;
    const number=n=>Math.round(n*100)/100, before=key=>old?number(old[key]||0):0;
    const parts=[MGI18N.t('weapon-catalog.parts2', survivorArgs({ value: before('power'), power: next.power })),MGI18N.t('weapon-catalog.parts', survivorArgs({ interval: next.interval }))];
    const labels={count:MGI18N.t('weapon-catalog.count'),bounces:MGI18N.t('weapon-catalog.bounces'),wave:MGI18N.t('weapon-catalog.wave'),branches:MGI18N.t('weapon-catalog.branches'),seconds:MGI18N.t('weapon-catalog.seconds')};
    for(const [key,label] of Object.entries(labels))if(next[key] && (!old || old[key]!==next[key]))parts.push(`${label} ${before(key)} → ${number(next[key])}`);
    return parts.join('；');
  }
  return {all:catalog,get,level,change};
})();

Survivor.engine=Survivor.engine||{};Survivor.engine['weapon-catalog']=SurvivorWeaponCatalog;
})();
