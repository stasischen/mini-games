// Same parser-time loading convention as the game entry point.
(function () {
  if (globalThis.mgLoadBlocked) return;
  const version = new URL(document.currentScript.src).search;
  if (globalThis.queueSurvivorFiles) return queueSurvivorFiles(SurvivorMakerManifest, version);
  for (const file of SurvivorMakerManifest) document.write('<script src="' + file + version + '"><\/script>');
})();
