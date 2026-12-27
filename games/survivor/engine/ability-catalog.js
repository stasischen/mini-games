(function initSurvivorFile() {
  if (globalThis.document?.readyState === 'loading' && !globalThis.MGI18N?.has('survivor')) {
    globalThis.resumeSurvivor = initSurvivorFile;
    document.write('<script src="startup.js"><\/script>');
    return;
  }
// Survival ability data. The only level table; UI and combat read the same rows.
globalThis.SurvivorAbilityCatalog=(()=>{
  const secret=(id,name,school,kind,shape,base={})=>({id,name,school,kind,shape,ability:'secret',icon:id,base:{damage:1.5,radius:95,cooldown:10,duration:3,pulse:.7,...base}});
  const active=(id,name,school,kind,shape,base={})=>({id:'active-'+id,name,school,kind,shape,ability:'active',icon:'active-'+id,base:{damage:2.5,radius:140,cooldown:1,duration:3,pulse:.6,...base}});
  const all=[
    secret('water-ultimate',MGI18N.get('ability.water-ultimate').name,'water','wave',MGI18N.get('ability.water-ultimate').shape,{radius:100,duration:1.3}),
    secret('wind-ultimate',MGI18N.get('ability.wind-ultimate').name,'wind','orbit',MGI18N.get('ability.wind-ultimate').shape,{radius:40,duration:5,pulse:.6}),
    secret('thunder-ultimate',MGI18N.get('ability.thunder-ultimate').name,'thunder','cloud',MGI18N.get('ability.thunder-ultimate').shape,{radius:260,duration:.5}),
    secret('secret-ice',MGI18N.get('ability.secret-ice').name,'water','ice',MGI18N.get('ability.secret-ice').shape,{radius:65,duration:4}),
    secret('secret-meteor',MGI18N.get('ability.secret-meteor').name,'thunder','meteor',MGI18N.get('ability.secret-meteor').shape,{radius:65,duration:2.8}),
    secret('secret-jelly',MGI18N.get('ability.secret-jelly').name,'water','shield',MGI18N.get('ability.secret-jelly').shape,{shield:30,radius:110,duration:5}),
    secret('secret-magnet',MGI18N.get('ability.secret-magnet').name,'wind','magnet',MGI18N.get('ability.secret-magnet').shape,{radius:95,duration:4}),
    secret('secret-garden',MGI18N.get('ability.secret-garden').name,'water','garden',MGI18N.get('ability.secret-garden').shape,{heal:2,radius:90,duration:4}),
    secret('secret-clone',MGI18N.get('ability.secret-clone').name,'wind','clone',MGI18N.get('ability.secret-clone').shape,{radius:180,duration:4}),
    active('tide',MGI18N.get('ability.active-tide').name,'water','tide',MGI18N.get('ability.active-tide').shape),
    active('thunder',MGI18N.get('ability.active-thunder').name,'thunder','judgment',MGI18N.get('ability.active-thunder').shape,{radius:300}),
    active('wind',MGI18N.get('ability.active-wind').name,'wind','corridor',MGI18N.get('ability.active-wind').shape,{radius:65,range:300,duration:4}),
    active('ice',MGI18N.get('ability.active-ice').name,'water','freeze',MGI18N.get('ability.active-ice').shape,{duration:2.5}),
    active('jelly',MGI18N.get('ability.active-jelly').name,'water','fortress',MGI18N.get('ability.active-jelly').shape,{shield:65,duration:4}),
    active('candy',MGI18N.get('ability.active-candy').name,'thunder','frenzy',MGI18N.get('ability.active-candy').shape,{duration:4,haste:1.4,damage:0})
  ];
  function get(id){return all.find(c=>c.id===id);}
  function level(id,n=1){const c=get(id);if(!c)return null;const lv=Math.max(1,Math.min(5,n)),b=c.base,boost=lv>=2?1.25:1;return {...b,level:lv,damage:b.damage*boost,shield:(b.shield||0)*boost,heal:(b.heal||0)*boost,haste:b.haste?b.haste+(lv>=2?.15:0):1,radius:b.radius*(lv>=2?1.1:1),cooldown:b.cooldown*(lv>=4?.8:1),shape:c.shape[lv>=5?2:lv>=3?1:0]};}
  return {all,get,level};
})();
Survivor.engine=Survivor.engine||{};Survivor.engine['ability-catalog']=SurvivorAbilityCatalog;
})();
