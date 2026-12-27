// 手感和難度都在這裡調。s 是往前飛了幾公尺，y 是高度（公尺）。規則在 sim.js，每一段擺什麼在 course.js。
(function () {
  const G = (globalThis.G = globalThis.G || {}), { t } = MGI18N;
  G.rng = (s) => () => { s |= 0; s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };

  // burn 紙燒多快；hit 撞到少多少紙；wet 淋雨每秒少多少；aim 瞄準多久才撒網（秒）；gap 上下障礙再讓開幾公尺；speed 飛多快
  G.LEVELS = {
    easy: { name: t('level.easy'), burn: 0.7, hit: 9, wet: 8, aim: 1.65, gap: 0.8, speed: 0.94 },
    normal: { name: t('level.normal'), burn: 1, hit: 14, wet: 14, aim: 1.35, gap: 0, speed: 1 },
    hard: { name: t('level.hard'), burn: 1.2, hit: 20, wet: 20, aim: 1.22, gap: -0.35, speed: 1.12 },
  };
  G.CFG = {
    fwd: 6.3, // 平常往前飛的速度
    up: 5.6, down: -4.9, // 按住最快升多快、放開最快沉多快
    heatUp: 5.2, heatDn: 3.8, // 火變大、變小的快慢
    kUp: 3.3, kDn: 2.7, // 身體跟上火的快慢，越小越飄
    rx: 0.62, ry: 0.98, // 會撞到的大小（比看到的小一點）
    lo: 1.5, hi: 23, // 最低、最高
    burn0: 0.95, burn1: 1.95, // 每秒燒多少紙：平常、按到底再加
    pack: 16, safe: 1.3, // 一疊金紙補多少；撞到後幾秒不會再撞
  };
  // 畫質。會自己往下降，玩家也能指定
  G.TIERS = [
    { id: 'best', pr: 2, msaa: 4, swarm: 1, rain: 1, trees: 1, rays: true },
    { id: 'high', pr: 1.5, msaa: 4, swarm: 1, rain: 1, trees: 1, rays: true },
    { id: 'mid', pr: 1.2, msaa: 0, swarm: 0.8, rain: 0.7, trees: 0.8, rays: true },
    { id: 'low', pr: 1, msaa: 0, swarm: 0.5, rain: 0.5, trees: 0.6, rays: false },
    { id: 'least', pr: 0.75, msaa: 0, swarm: 0.35, rain: 0.35, trees: 0.45, rays: false },
  ];
})();
