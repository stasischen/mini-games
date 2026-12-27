// 版號由 games/survivor/version.json 管理；執行 tools/version.cjs --write 同步。
// 網站根目錄（sw.js 所在資料夾）底下的檔案一律先問網路並更新快取，確保 ?v= 新版會立即生效；
// 只有離線時才退回存過的檔案。存檔一律去掉 ?v=，同一個檔案只留最新一份。
// 第一次進來只存目錄頁的外殼；每個遊戲等到打開才存（見 saveForOffline），不會一次下載全部遊戲。
const CACHE_NAME = 'arcade-games-20261228g';
// 改名前留下的快取（四個字母開頭、後面接版號），換版時一起清掉。
const OLD_CACHE = /^(?!mini)[a-z]{4}-games-(?:v\d+|\d{8}[a-z])$/;
const ROOT = new URL('./', self.location.href).pathname;
// 各遊戲離線要用的檔案清單。打開某個遊戲時，會補存清單裡屬於它、但頁面還沒載入的檔案。
const PRECACHE_URLS = [
  'i18n.js', 'lang/zh-Hant.js', 'lang/en.js', 'lang/switch.js',
  'lang/score/zh-Hant.js', 'lang/score/en.js', 'assets/street.js',
  'score-client.js',
  'games/formosa-rush/',
  'games/formosa-rush/css/style.css',
  'games/formosa-rush/index.html',
  'games/formosa-rush/lang/zh-Hant.js',
  'games/formosa-rush/lang/en.js',
  'games/formosa-rush/js/app.js',
  'games/formosa-rush/js/assist.js',
  'games/formosa-rush/js/audio.js',
  'games/formosa-rush/js/car-body.js',
  'games/formosa-rush/js/career.js',
  'games/formosa-rush/js/carmesh.js',
  'games/formosa-rush/js/cars.js',
  'games/formosa-rush/js/core.js',
  'games/formosa-rush/js/fonts.js',
  'games/formosa-rush/js/fx.js',
  'games/formosa-rush/js/game.js',
  'games/formosa-rush/js/gauge.js',
  'games/formosa-rush/js/input.js',
  'games/formosa-rush/js/livery.js',
  'games/formosa-rush/js/locale.js',
  'games/formosa-rush/js/main.js',
  'games/formosa-rush/js/penghu-kit.js',
  'games/formosa-rush/js/people.js',
  'games/formosa-rush/js/perf.js',
  'games/formosa-rush/js/physics.js',
  'games/formosa-rush/js/podium.js',
  'games/formosa-rush/js/post.js',
  'games/formosa-rush/js/props.js',
  'games/formosa-rush/js/sky.js',
  'games/formosa-rush/js/stage-jiufen.js',
  'games/formosa-rush/js/stage-penghu.js',
  'games/formosa-rush/js/stage-taipei.js',
  'games/formosa-rush/js/stage-taroko.js',
  'games/formosa-rush/js/stage.js',
  'games/formosa-rush/js/taroko-kit.js',
  'games/formosa-rush/js/textures.js',
  'games/formosa-rush/js/track.js',
  'games/formosa-rush/js/ui.js',
  'games/formosa-rush/js/world.js',
  'games/formosa-rush/vendor/three.module.min.js',
  'games/banquet-turf/', 'games/banquet-turf/font/table.woff2', 'games/banquet-turf/lang/en.js',
  'games/xiaxia-live/', 'games/xiaxia-live/font/xia.woff2', 'games/xiaxia-live/game.css', 'games/xiaxia-live/js/main.js',
  'games/dragon-king-shrimp/', 'games/dragon-king-shrimp/font/shrimp.woff2', 'games/dragon-king-shrimp/js/main.js',
  'games/giant-cat/', 'games/giant-cat/js/main.js',
  'games/night-shift/', 'games/pigeon-street/', 'games/typhoon-delivery/',
  // 畫布依實際文字分批載入字型，首次開啟可能晚於 load，離線也要備齊各關用字。
  ...['ice-cream-stacker', 'mario-like', 'rhythm-memory', 'pet-care', 'piano',
      'garden', 'clown-catch', 'racing', 'memory-flip', 'neon-racer',
      'sea-survivor', 'tower-defense', 'breakout', 'block-grid', 'bubble-pop']
    .flatMap(game => Array.from({ length: game === 'mario-like' || game === 'block-grid' ? 3 : 4 },
      (_, i) => `games/${game}/font-${i}.woff2`)),
  'games/garbage-truck/',
  'games/dinosaur-judge/',
  'games/dog-run/assets/t0_d.webp',
  'games/dog-run/assets/t0_e.webp',
  'games/dog-run/assets/t1_d.webp',
  'games/dog-run/assets/t1_e.webp',
  'games/dog-run/assets/th_car_a.webp',
  'games/dog-run/assets/th_chair_a.webp',
  'games/dog-run/assets/th_cone_a.webp',
  'games/dog-run/assets/th_gas_a.webp',
  'games/dog-run/assets/th_pickup_a.webp',
  'games/dog-run/assets/th_potp_a.webp',
  'games/dog-run/assets/th_scooter_a.webp',
  'games/dog-run/assets/th_table_a.webp',
  'games/dog-run/assets/things.bin',
  'games/dog-run/assets/town.bin',
  'games/dog-run/fur.js',
  'games/dog-run/index.html',
  'games/dog-run/lang/en.js',
  'games/dog-run/lib/addons/BufferGeometryUtils.js',
  'games/dog-run/lib/addons/GLTFLoader.js',
  'games/dog-run/lib/addons/RoomEnvironment.js',
  'games/dog-run/lib/three.core.min.js',
  'games/dog-run/lib/three.module.min.js',
  'games/dog-run/models/dog.glb',
  'games/dog-run/models/girl.glb',
  'games/dog-run/models/props.glb',
  'games/survivor/data/gallery-frozen-lunch.js',
  'games/survivor/data/gallery-mimic-box.js',
  'games/survivor/data/gallery-snow-cone.js',
  'games/survivor/data/gallery-mask-statue.js',
  'games/survivor/data/gallery-eye-cube.js',
  'games/survivor/data/gallery-stone-hands.js',
  'games/survivor/data/gallery-assassin.js',
  'games/survivor/data/gallery-winged.js',
  'games/survivor/data/gallery-frostfire.js',
  'games/survivor/data/gallery-gatekeeper.js',
  'games/survivor/data/cards-thunder.js',
  'games/survivor/data/cards-wind.js',
  'games/survivor/data/cards-water.js',
  'games/survivor/data/old-names.js',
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
  'games/survivor/art/title.webp',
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
  'assets/site-icon-192.png',
  'assets/icon-512.png',
  'assets/site-icon-512.png',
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
  'games/breakout/', 'games/breakout/lang/zh-Hant.js', 'games/breakout/style.css', 'games/breakout/game.js',
  'games/block-grid/', 'games/block-grid/style.css', 'games/block-grid/game.js',
  'games/bubble-pop/', 'games/bubble-pop/style.css', 'games/bubble-pop/game.js',
  'games/survivor/preview.html', 'games/survivor/preview.js', 'games/survivor/preview-engine.js',
  'games/survivor/icons.js', 'games/survivor/data/defaults.js', 'games/survivor/data/schema.js',
  'games/survivor/maker/', 'games/survivor/maker/index.html', 'games/survivor/maker/style.css', 'games/survivor/maker/maker.js'
].map((path) => ROOT + path);

const GAMES_ROOT = `${ROOT}games/`;
const SHELL_URLS = PRECACHE_URLS.filter((path) => !path.startsWith(GAMES_ROOT));

// 存檔用的名字：只留路徑，不含 ?v= 和 #。
const cacheKey = (url) => url.origin + url.pathname;
const isOurs = (url) => url.origin === self.location.origin && url.pathname.startsWith(ROOT);

// pageUrl 是剛打開的頁面，loaded 是它已經載入的檔案。只存這一個遊戲的東西。
async function saveForOffline(pageUrl, loaded) {
  const page = new URL(pageUrl);
  if (!isOurs(page)) return;
  const [folder] = page.pathname.startsWith(GAMES_ROOT) ? page.pathname.slice(GAMES_ROOT.length).split('/') : [''];
  const listed = folder ? PRECACHE_URLS.filter((path) => path.startsWith(`${GAMES_ROOT}${folder}/`)) : [];
  const wanted = new Map();
  for (const item of [page.href, ...loaded, ...listed]) {
    const url = new URL(item, self.location.href);
    if (isOurs(url) && !wanted.has(cacheKey(url))) wanted.set(cacheKey(url), url.href);
  }
  const cache = await caches.open(CACHE_NAME);
  await Promise.all([...wanted].map(async ([key, href]) => {
    try {
      if (await cache.match(key)) return;
      const response = await fetch(href);
      if (response.status === 200) await cache.put(key, response);
    } catch (_) { /* 少一個檔案不影響其他檔案；下次打開會再補。 */ }
  }));
}

self.addEventListener('install', (event) => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE_NAME);
    // An upgrade must not fill the new offline cache from stale HTTP responses.
    await cache.addAll(SHELL_URLS.map((url) => new Request(url, { cache: 'reload' })));
    await self.skipWaiting();
  })());
});

self.addEventListener('activate', (event) => {
  event.waitUntil((async () => {
    const names = await caches.keys();
    await Promise.all(names.filter((name) => (name.startsWith('arcade-games-') || OLD_CACHE.test(name)) && name !== CACHE_NAME).map((name) => caches.delete(name)));
    await self.clients.claim();
  })());
});

self.addEventListener('message', (event) => {
  const data = event.data || {};
  if (data.type !== 'save-for-offline' || !event.source || !Array.isArray(data.loaded)) return;
  event.waitUntil(saveForOffline(event.source.url, data.loaded.slice(0, 400)));
});

self.addEventListener('fetch', (event) => {
  const request = event.request;
  const url = new URL(request.url);
  if (request.method !== 'GET' || !isOurs(url)) return;
  event.respondWith((async () => {
    const key = cacheKey(url);
    try {
      // no-cache：先問伺服器有沒有新版，沒變就用手上的，所以改版後重新整理就看得到。
      const response = await fetch(request, { cache: 'no-cache' });
      if (response.status === 200) {
        const copy = response.clone();
        event.waitUntil(caches.open(CACHE_NAME).then((cache) => cache.put(key, copy)).catch(() => {}));
      }
      return response;
    } catch (error) {
      const saved = (await caches.match(key)) || (await caches.match(request, { ignoreSearch: true }));
      if (saved) return saved;
      // 離線又沒打開過這個遊戲：回到目錄頁。
      if (request.mode === 'navigate' && url.pathname !== ROOT) return Response.redirect(ROOT);
      throw error;
    }
  })());
});
