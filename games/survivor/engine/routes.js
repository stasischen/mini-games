// Per-run travel only: two existing stages, no save migration or extra bosses.
globalThis.SurvivorRoutes=(()=>{
  const all=[
    {id:'forest',name:'教室路線',themes:[{id:'candy-forest',name:'放學後的教室',seed:23},{id:'cookie-forest',name:'曬到發燙的操場',seed:79}]},
    {id:'coast',name:'福利社路線',themes:[{id:'soda-coast',name:'東西賣光的福利社',seed:137},{id:'icecream-snow',name:'沒換水的游泳池',seed:191}]},
    {id:'garden',name:'走廊路線',themes:[{id:'jam-garden',name:'不准奔跑的走廊',seed:263},{id:'caramel-lava',name:'燙到冒煙的蒸飯室',seed:307}]}
  ];
  function selected(){const select=document.getElementById('survivalRoute');return !MAKER_MODE&&all.some(r=>r.id===select?.value)?select.value:'forest';}
  function route(){return all.find(r=>r.id===state.survivalRoute)||all[0];}
  function theme(index=state.stageIndex){return route().themes[Math.max(0,Math.min(1,index||0))];}
  function name(){return SurvivorWaves.enabled()?theme().name:currentStage().name;}
  function menu(mode){const box=document.getElementById('survivalRoutePicker');if(box)box.hidden=MAKER_MODE||!!state.trial||!['ready','over','won'].includes(mode);}
  return {all,selected,route,theme,name,menu};
})();
Survivor.engine=Survivor.engine||{};Survivor.engine.routes=SurvivorRoutes;
