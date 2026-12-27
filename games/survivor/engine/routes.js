(function initSurvivorFile() {
  if (globalThis.document?.readyState === 'loading' && !globalThis.MGI18N?.has('survivor')) {
    globalThis.resumeSurvivor = initSurvivorFile;
    document.write('<script src="startup.js"><\/script>');
    return;
  }
// Per-run travel only: two existing stages, no save migration or extra bosses.
globalThis.SurvivorRoutes=(()=>{
  const all=[
    {id:'forest',name:MGI18N.t('routes.forest'),themes:[{id:'candy-forest',name:MGI18N.t('routes.candy-forest'),seed:23},{id:'cookie-forest',name:MGI18N.t('routes.cookie-forest'),seed:79}]},
    {id:'coast',name:MGI18N.t('routes.coast'),themes:[{id:'soda-coast',name:MGI18N.t('routes.soda-coast'),seed:137},{id:'icecream-snow',name:MGI18N.t('routes.icecream-snow'),seed:191}]},
    {id:'garden',name:MGI18N.t('routes.garden'),themes:[{id:'jam-garden',name:MGI18N.t('routes.jam-garden'),seed:263},{id:'caramel-lava',name:MGI18N.t('routes.caramel-lava'),seed:307}]}
  ];
  function selected(){const select=document.getElementById('survivalRoute');return !MAKER_MODE&&all.some(r=>r.id===select?.value)?select.value:'forest';}
  function route(){return all.find(r=>r.id===state.survivalRoute)||all[0];}
  function theme(index=state.stageIndex){return route().themes[Math.max(0,Math.min(1,index||0))];}
  function name(){return SurvivorWaves.enabled()?theme().name:currentStage().name;}
  function menu(mode){const box=document.getElementById('survivalRoutePicker');if(box)box.hidden=MAKER_MODE||!!state.trial||!!state.contract||!['ready','over','won'].includes(mode);}
  return {all,selected,route,theme,name,menu};
})();
Survivor.engine=Survivor.engine||{};Survivor.engine.routes=SurvivorRoutes;
})();
