// Parser-time loader shared by game, preview and practice entry pages.
(function () {
  const version = new URL(document.currentScript.src).search;
  if (globalThis.queueSurvivorFiles) return queueSurvivorFiles(SurvivorDataManifest, version);
  if (document.readyState === 'loading' && !globalThis.MGI18N?.has('survivor'))
    document.write('<script src="startup.js"><\/script>');
  for (const file of SurvivorDataManifest) document.write('<script src="' + file + version + '"><\/script>');
})();
