// 版號由 games/survivor/version.json 管理；執行 tools/version.cjs --write 同步。
// 網站根目錄（sw.js 所在資料夾）底下的檔案一律先問網路並更新快取，確保 ?v= 新版會立即生效；
// 只有離線時才忽略查詢字串，退回已快取的同名檔案。
const CACHE_NAME = 'erin-games-20261126a';
const ROOT = new URL('./', self.location.href).pathname;
const PRECACHE_URLS = [
  'games/survivor/data/gallery-assassin.js',
  'games/survivor/data/gallery-winged.js',
  'games/survivor/data/gallery-frostfire.js',
  'games/survivor/data/gallery-gatekeeper.js',
  'games/survivor/data/cards-thunder.js',
  'games/survivor/data/cards-wind.js',
  'games/survivor/data/cards-water.js',
  'games/survivor/data/stages.js',
  'games/survivor/data/gallery.js',
  'games/survivor/data/boss.js',
  'games/survivor/data/enemies.js',
  'games/survivor/data/cards-support.js',
  'games/survivor/data/weapons.js',
  'games/survivor/data/load.js',
  'games/survivor/data/manifest.js',
  'games/survivor/maker/rules.js',
  'games/survivor/maker/stages.js',
  'games/survivor/maker/actors.js',
  'games/survivor/maker/cards-weapons.js',
  'games/survivor/maker/widgets.js',
  'games/survivor/maker/load.js',
  'games/survivor/maker/manifest.js',
  'games/survivor/engine/run-lifecycle.js',
  'games/survivor/engine/camera-viewport.js',
  'games/survivor/engine/player-actions.js',
  'games/survivor/engine/element-combat.js',
  'games/survivor/engine/maker-effects.js',
  'games/survivor/engine/combat-damage.js',
  'games/survivor/render/projectiles.js',
  'games/survivor/render/enemy-warnings.js',
  'games/survivor/render/boss-effects.js',
  'games/survivor/render/actors.js',
  'games/survivor/render/background.js',
  'games/survivor/engine/routes.js',
  'games/survivor/engine/survival-waves.js',
  'games/survivor/render/materials.js',
  'games/survivor/render/environment.js',
  'games/survivor/engine/ability-catalog.js',
  'games/survivor/engine/abilities.js',
  'games/survivor/engine/ability-actions.js',
  'games/survivor/render/abilities.js',
  'games/survivor/render/weapons-survival.js',
  'games/survivor/engine/weapon-attacks.js',
  'games/survivor/engine/loadout.js',
  'games/survivor/engine/weapon-catalog.js',
  'games/survivor/ui/upgrade-view.js',
  'games/survivor/render/effects.js',
  'games/survivor/engine/upgrade-info.js',
  'games/survivor/engine/mode.js',
  'games/survivor/upgrade.css',
  'games/survivor/render/neon.js',
  'games/survivor/render/clay.js',
  'games/survivor/art/characters/assassin.png',
  'games/survivor/engine/trial-blocks.js',
  'games/survivor/render/weakpoint.js',
  'games/survivor/engine/weakpoint.js',
  'games/survivor/art/samples/player-directions.png',
  'games/survivor/art/characters/winged.png',
  'games/survivor/art/characters/fire-twin.png',
  'games/survivor/art/characters/frost-twin.png',
  'games/survivor/engine/gallery-encounters.js',
  'games/survivor/art/characters/gatekeeper.png',
  'games/survivor/render/gallery.js',
  'games/survivor/engine/gallery.js',
  'games/survivor/render/art.js',
  'games/survivor/art-manifest.js',
  'games/survivor/engine/boss-ai.js',
  'games/survivor/engine/posture.js',
  'games/survivor/engine/feedback.js',
  'games/survivor/engine/debug-tools.js',
  'games/survivor/engine/timing.js',
  'games/survivor/manual-attack.js',
  'games/survivor/practice-engine.js',
  'games/survivor/practice-host.js',
  'games/survivor/practice-rules.js',
  'games/survivor/practice.css',
  'games/survivor/practice.html',
  'games/survivor/engine/body-separation.js',
  'games/survivor/engine/effect-blocks.js',
  'games/survivor/render/weapons.js',
  'games/survivor/engine/weapons.js',
  'games/survivor/engine/pacing.js',
  'games/survivor/engine/neutral.js',
  'games/survivor/engine/school-combat.js',
  'games/survivor/engine/schools.js',
  'games/survivor/engine/encounters.js',
  'games/survivor/engine/music.js',
  'games/survivor/engine/audio.js',
  'games/survivor/engine/zzfx.js',
  'games/survivor/render/monsters.js',
  'games/survivor/input.js',
  'games/survivor/ui/settings.js',
  'games/survivor/ui/levelup.js',
  'games/survivor/render/hud.js',
  'games/survivor/render/world.js',
  'games/survivor/stages.js',
  'games/survivor/engine/boss.js',
  'games/survivor/engine/spawn.js',
  'games/survivor/engine/combat.js',
  'games/survivor/engine/loop.js',
  'games/survivor/engine/state.js',
  'games/survivor/manifest.js',
  '',
  'style.css',
  'manifest.webmanifest',
  'register-sw.js',
  'assets/icon-192.png',
  'assets/icon-512.png',
  'games/ice-cream-stacker/',
  'games/ice-cream-stacker/style.css',
  'games/ice-cream-stacker/game.js',
  'games/ice-cream-stacker/assets/audio/click1.ogg',
  'games/ice-cream-stacker/assets/audio/switch33.ogg',
  'games/ice-cream-stacker/assets/audio/switch7.ogg',
  'games/ice-cream-stacker/assets/kenney/ui/Kenney Future.ttf',
  'games/ice-cream-stacker/assets/kenney/ui/arrow_basic_e.svg',
  'games/ice-cream-stacker/assets/kenney/ui/arrow_basic_w.svg',
  'games/ice-cream-stacker/assets/kenney/ui/icon_play_light.svg',
  'games/ice-cream-stacker/assets/kenney/ui/icon_repeat_light.svg',
  'games/ice-cream-stacker/assets/kenney/ui/star.svg',
  'games/ice-cream-stacker/assets/kenney/ui/star_outline.svg',
  'games/rhythm-memory/', 'games/rhythm-memory/style.css', 'games/rhythm-memory/game.js',
  'games/clown-catch/', 'games/clown-catch/style.css', 'games/clown-catch/game.js',
  'games/racing/', 'games/racing/style.css', 'games/racing/game.js',
  'games/garden/', 'games/garden/style.css', 'games/garden/game.js',
  'games/mario-like/', 'games/mario-like/style.css', 'games/mario-like/game.js',
  'games/piano/', 'games/piano/style.css', 'games/piano/game.js',
  'games/pet-care/', 'games/pet-care/style.css', 'games/pet-care/game.js',
  'games/survivor/', 'games/survivor/style.css', 'games/survivor/game.js',
  'games/memory-flip/', 'games/memory-flip/style.css', 'games/memory-flip/game.js',
  'games/neon-racer/', 'games/neon-racer/style.css', 'games/neon-racer/game.js', 'games/neon-racer/three.module.min.js',
  'games/sea-survivor/', 'games/sea-survivor/style.css', 'games/sea-survivor/game.js',
  'games/tower-defense/', 'games/tower-defense/style.css', 'games/tower-defense/game.js',
  'games/breakout/', 'games/breakout/style.css', 'games/breakout/game.js',
  'games/block-grid/', 'games/block-grid/style.css', 'games/block-grid/game.js',
  'games/bubble-pop/', 'games/bubble-pop/style.css', 'games/bubble-pop/game.js',
  'games/survivor/preview.html', 'games/survivor/preview.js', 'games/survivor/preview-engine.js',
  'games/survivor/icons.js', 'games/survivor/data/defaults.js', 'games/survivor/data/schema.js',
  'games/survivor/maker/', 'games/survivor/maker/index.html', 'games/survivor/maker/style.css', 'games/survivor/maker/maker.js'
].map((path) => ROOT + path);

self.addEventListener('install', (event) => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE_NAME);
    // An upgrade must not fill the new offline cache from stale HTTP responses.
    await cache.addAll(PRECACHE_URLS.map((url) => new Request(url, { cache: 'reload' })));
    await self.skipWaiting();
  })());
});

self.addEventListener('activate', (event) => {
  event.waitUntil((async () => {
    const names = await caches.keys();
    await Promise.all(names.filter((name) => name.startsWith('erin-games-') && name !== CACHE_NAME).map((name) => caches.delete(name)));
    await self.clients.claim();
  })());
});

self.addEventListener('fetch', (event) => {
  const request = event.request;
  const url = new URL(request.url);
  if (request.method !== 'GET' || url.origin !== self.location.origin || !url.pathname.startsWith(ROOT)) return;
  event.respondWith((async () => {
    try {
      const response = await fetch(request);
      if (response.ok) (await caches.open(CACHE_NAME)).put(request, response.clone());
      return response;
    } catch (_) {
      return (await caches.match(request, { ignoreSearch: true })) || (await caches.match(ROOT));
    }
  })());
});
