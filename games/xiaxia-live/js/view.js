// 畫面：鏡頭、燈光、後面的房間（先畫一次再糊掉，像真的直播鏡頭的景深）、粒子。
(function init() {
  if (globalThis.mgLoadBlocked) return;
  // Any one parser-blocking script can be the first new file on a cached page.
  // mg-recovery begin
  function mgLoadFailed() {
    if (window.mgLoadBlocked) return;
    window.mgLoadBlocked = true;
    const box = document.createElement('dialog');
    box.id = 'mgLoadError';
    box.textContent = "遊戲尚未載入完成，請連上網路後重新整理。";
    box.oncancel = e => e.preventDefault();
    (document.body || document.documentElement).append(box);
    box.showModal();
    window.addEventListener('online', () => location.reload(), {once:true});
  }
  // mg-recovery end
  if (!globalThis.MGI18N?.has('xiaxia-live') || (!MGI18N.has('score') && !location.pathname.endsWith('/tools/peek.html'))) {
    if (window.resumeGame || document.readyState !== 'loading') return mgLoadFailed();
    window.resumeGame = init;
    const root = document.currentScript.getAttribute('src').startsWith('../') ? '../' : '';
    document.write('<script src="' + root + 'js/legacy.js" onerror="window.resumeGame()"><\/script>');
    return;
  }
  const G = (globalThis.G = globalThis.G || {}), T = THREE, { mix, clamp, rr, ease } = G;
  // 色調：保住飽和度，只壓最亮的地方
  T.ShaderChunk.tonemapping_pars_fragment = T.ShaderChunk.tonemapping_pars_fragment.replace('vec3 CustomToneMapping( vec3 color ) { return color; }', 'vec3 CustomToneMapping( vec3 color ) { color*=toneMappingExposure; float x=min(color.r,min(color.g,color.b)); float o=x<.08?x-6.25*x*x:.04; color-=o; float p=max(color.r,max(color.g,color.b)); if(p<.76) return color; float d=.24; float n=1.-d*d/(p+d-.76); color*=n/p; float g=1.-1./(.15*(p-n)+1.); return mix(color,vec3(n),g); }');
  G.TIERS = [{ pr: 2, sh: 1024 }, { pr: 1.5, sh: 1024 }, { pr: 1.15, sh: 512 }, { pr: 0.85, sh: 0 }];
  const CP = new T.Vector3(0, 4, 11.5), HALF = 12.25;

  // ── 四種題材的背景。只畫一次，所以可以放很多東西
  const bulbs = (b, a, c, n, sag, cols, k = 7, r = 0.11) => { for (let i = 0; i <= n; i++) { const u = i / n; b.lo(r, mix(a[0], c[0], u), mix(a[1], c[1], u) - sag * 4 * u * (1 - u), mix(a[2], c[2], u), cols[i % cols.length], [1, 1, 1], [0, 0, 0], k); } };
  const plane = (S, w, h, x, y, z, map, k = 1, ry = 0) => { const m = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ map, color: new T.Color(k, k, k) })); m.position.set(x, y, z); m.rotation.y = ry; S.add(m); return m; };
  const grille = (b, x, y, w, h, z) => { const c = '#e9f4ee', bar = (X, Y, W, H) => b.box(W, H, 0.09, X, Y, z, c); bar(x, y + h / 2, w, 0.12); bar(x, y - h / 2, w, 0.12); bar(x - w / 2, y, 0.12, h); bar(x + w / 2, y, 0.12, h); for (let i = 1; i < 6; i++) bar(x - w / 2 + (w * i) / 6, y, 0.05, h); for (const s of [-0.3, 0.3]) bar(x, y + s * h, w, 0.05); // 鐵窗花：中間一朵、旁邊兩個山形
    for (let i = 0; i < 6; i++) { const a = (i / 6) * 6.283; b.add(G.geo.tor(0.1), { p: [x + Math.cos(a) * 0.5, y + Math.sin(a) * 0.5, z + 0.06], s: [0.36, 0.36, 0.5], c }); } b.add(G.geo.tor(0.14), { p: [x, y, z + 0.08], s: 0.24, c: '#ffd35c' }); for (const s of [-1, 1]) for (const v of [-1, 1]) b.add(G.geo.tor(0.09, 3.1416), { p: [x + s * w * 0.33, y + v * h * 0.4, z + 0.06], s: [0.42, 0.42 * v, 0.5], c }); };
  // 觀眾寄來的東西，擺在架子上
  G.giftModel = (k) => { const b = new G.Builder();
    if (k === 'snack') { b.add(G.rbox(0.9, 1.15, 0.4, 0.14), { p: [0, 0.6, 0], c: '#3fae4a' }); b.box(0.92, 0.1, 0.12, 0, 1.18, 0, '#e8f6da'); b.ball(0.26, 0, 0.62, 0.16, '#ffe9a6', [1, 1, 0.4]); b.ball(0.05, -0.08, 0.68, 0.27, '#4a1c14').ball(0.05, 0.08, 0.68, 0.27, '#4a1c14'); }
    if (k === 'pot') { b.add(G.lathe([[0, 0], [0.52, 0], [0.56, 0.08], [0.56, 0.66], [0.6, 0.7], [0.58, 0.74]]), { c: '#2f9a63' }); b.add(G.lathe([[0.58, 0.74], [0.5, 0.84], [0.16, 0.92], [0, 0.93]]), { c: '#dfe6e8' }); b.ball(0.09, 0, 0.98, 0, '#2a2422'); for (const s of [-1, 1]) b.box(0.16, 0.08, 0.22, s * 0.64, 0.56, 0, '#2a2422'); b.box(0.2, 0.16, 0.06, 0, 0.2, 0.55, '#f4f4ee'); b.box(0.06, 0.1, 0.06, 0, 0.16, 0.6, '#d8232f'); }
    if (k === 'slipper') for (const s of [-1, 1]) { b.add(G.rbox(0.42, 0.1, 0.95, 0.05), { p: [s * 0.27, 0.5, 0], r: [1.2, 0, s * 0.12], c: '#f6f9fc' }); b.add(G.geo.tor(0.24, 3.1416), { p: [s * 0.27, 0.62, 0.1], r: [1.2, 0, 0], s: [0.2, 0.22, 0.6], c: '#2b6fd0' }); }
    if (k === 'coil') { b.add(G.tube([...Array(60)].map((_, i) => { const t = i * 0.32, r = 0.1 + i * 0.0085; return [Math.cos(t) * r, 0.62 + Math.sin(t) * r, 0]; }), 0.04, 140, 6), { c: '#3f8a4a' }); b.ball(0.07, 0.62, 0.62, 0, '#ff6a2e', [1, 1, 1], [0, 0, 0], 4); b.box(0.5, 0.07, 0.4, 0, 0.03, 0, '#c9d2d8'); b.box(0.05, 0.6, 0.05, 0, 0.3, 0, '#c9d2d8'); }
    if (k === 'amulet') { b.add(G.rbox(0.72, 0.94, 0.12, 0.05), { p: [0, 0.56, 0], c: '#d8232f' }); b.box(0.5, 0.66, 0.04, 0, 0.54, 0.07, '#ffd35c'); b.box(0.36, 0.5, 0.05, 0, 0.54, 0.075, '#d8232f'); b.add(G.geo.tor(0.1), { p: [0, 1.12, 0], s: 0.18, c: '#ffd35c' }); b.box(0.06, 0.36, 0.06, 0, -0.02, 0, '#ffd35c'); }
    if (k === 'chair') { b.add(G.rbox(0.92, 0.12, 0.92, 0.05), { p: [0, 0.92, 0], c: '#e0342c' }); b.add(G.geo.tor(0.3), { p: [0, 0.98, 0], r: [1.571, 0, 0], s: [0.16, 0.16, 0.1], c: '#b8241e' }); for (const x of [-1, 1]) for (const z of [-1, 1]) b.box(0.14, 0.9, 0.14, x * 0.4, 0.45, z * 0.4, '#e0342c', [z * 0.1, 0, -x * 0.1]); }
    if (k === 'invoice') { b.add(G.rbox(1, 0.8, 0.6, 0.05), { p: [0, 0.4, 0], c: '#ff8f5a' }); b.box(0.62, 0.05, 0.1, 0, 0.8, 0, '#6a2a14'); for (let i = 0; i < 3; i++) b.box(0.4, 0.62, 0.02, -0.12 + i * 0.12, 1.0, i * 0.03, '#ffffff', [0, 0, (i - 1) * 0.2]); b.box(0.6, 0.3, 0.02, 0, 0.42, 0.31, '#fff6dc'); }
    if (k === 'fan') { b.cyl(0.36, 0.08, 0, 0.04, 0, '#2f7f6a'); b.cyl(0.05, 0.6, 0, 0.35, 0, '#e8eef0'); b.add(G.geo.tor(0.05), { p: [0, 0.92, 0.08], s: 0.46, c: '#e8eef0' }); for (let i = 0; i < 4; i++) b.ball(0.24, Math.cos(i * 1.571) * 0.2, 0.92 + Math.sin(i * 1.571) * 0.2, 0.06, '#4fc0a0', [1, 0.7, 0.12], [0, 0, i * 1.571]); b.ball(0.1, 0, 0.92, 0.1, '#2f7f6a'); }
    return b; };
  const shelf = (b, S, gifts, x, y, z) => { b.add(G.rbox(4.6, 0.16, 1.1, 0.04), { p: [x, y, z], c: '#b8804a' }); gifts.slice(0, 4).forEach((k, i) => { const m = new T.Mesh(G.giftModel(k).build(), G.M.soft); m.position.set(x - 1.7 + i * 1.14, y + 0.08, z + 0.1); S.add(m); }); };
  const SETS = {
    candy(S, b, w, N, gifts, tx) {
      b.box(40, 12, 0.4, 0, 9.4, -8.2, '#f7e6c4'); b.box(40, 8, 0.5, 0, -0.4, -8.1, '#7fcdb0'); b.box(40, 0.18, 0.6, 0, 3.6, -8.05, '#3f9a86');
      plane(S, 6.2, 5.2, -3.6, 6.7, -7.9, tx(G.tex.window(N.sky)), 1.25); b.box(6.8, 0.3, 0.5, -3.6, 9.45, -7.8, '#fffaf0').box(7, 0.34, 0.9, -3.6, 4.0, -7.6, '#fffaf0').box(0.3, 5.4, 0.5, -6.85, 6.7, -7.8, '#fffaf0').box(0.3, 5.4, 0.5, -0.35, 6.7, -7.8, '#fffaf0'); grille(b, -3.6, 6.7, 6.2, 5.2, -7.6);
      const ct = tx(G.tex.cloth()); ct.repeat.set(1, 2.4); for (const s of [-7.3, 0.35]) { const m = new T.Mesh(new T.PlaneGeometry(1.5, 6.6, 12, 1), new T.MeshStandardMaterial({ map: ct, roughness: 0.9 })), p = m.geometry.attributes.position; for (let i = 0; i < p.count; i++) p.setZ(i, Math.sin(p.getX(i) * 11) * 0.14); m.geometry.computeVertexNormals(); m.position.set(s, 6.4, -7.2); S.add(m); }
      plane(S, 1.9, 2.5, 5.2, 7.7, -7.8, tx(G.tex.calendar(w + 1, N.short))); shelf(b, S, gifts, 4.4, 4.7, -7.2); bulbs(b, [-9, 10.6, -7], [9, 10.4, -7], 26, 0.5, ['#ffcf6a', '#ff8a5a', '#7fe0d0'], 9, 0.13);
      { const m = new T.Mesh(new T.PlaneGeometry(1.5, 1.5), new T.MeshBasicMaterial({ map: tx(G.tex.sign(MGI18N.t('sign.luck'), '#d8232f', '#ffd35c', 256, 256)) })); m.position.set(1.9, 8.4, -7.7); m.rotation.z = 0.785; S.add(m); }
      b.cyl(1.2, 0.5, 7.7, 10.2, -5.5, '#fff0c0', [0, 0, 0], 5); b.add(G.lathe([[0.4, 0.9], [1.5, 0]]), { p: [7.7, 10.1, -5.5], c: '#2f9a86' }); },
    tea(S, b, w, N, gifts, tx) {
      b.box(40, 20, 0.4, 0, 6, -8.4, '#f3a45e'); for (let i = 0; i < 24; i++) for (let j = 0; j < 4; j++) b.box(1.36, 0.82, 0.1, -16 + i * 1.44, 0.6 + j * 0.9, -8.1, (i + j) % 2 ? '#fff6e2' : '#5fc0ac');
      plane(S, 7.6, 1.9, 0.6, 9.2, -7.6, tx(G.tex.sign(MGI18N.t('sign.shop'), '#c8231e', '#ffe49a')), 1.5); plane(S, 3.1, 4.1, -5.2, 6.4, -7.8, tx(G.tex.menu()), 1.2); plane(S, 1.2, 4.6, 7.9, 6.6, -6.4, tx(G.tex.sign(MGI18N.t('sign.drink'), '#ffd84a', '#c8231e', 128, 512, true)), 1.4);
      for (let i = 0; i < 18; i++) b.box(1.02, 0.12, 2.4, -9 + i * 1.02, 10.9, -6.6, i % 2 ? '#fffaf0' : '#e8432e', [0.5, 0, 0]).add(G.geo.cyl, { p: [-9 + i * 1.02, 10.3, -5.55], s: [0.51, 0.1, 0.3], r: [1.57, 0, 0], c: i % 2 ? '#fffaf0' : '#e8432e' });
      shelf(b, S, gifts, 4.0, 4.9, -7.2); b.add(G.rbox(5, 0.16, 1.1, 0.04), { p: [4, 7.1, -7.2], c: '#b8804a' }); for (let i = 0; i < 6; i++) { const x = 2 + i * 0.8, n = 4 + ((i * 7) % 3); for (let j = 0; j < n; j++) b.cyl(0.3, 0.2, x, 7.3 + j * 0.16, -7.2, j % 2 ? '#ffffff' : ['#ff9a7a', '#7fd0b8', '#ffd35c'][i % 3]); }
      for (let i = 0; i < 4; i++) { b.cyl(0.55, 1.3, -7.6 + i * 1.4, 3.5, -6.8, ['#f2c12e', '#b86a2e', '#8a5fb8', '#e8522e'][i]); b.cyl(0.58, 0.16, -7.6 + i * 1.4, 4.2, -6.8, '#dfe6e8'); } bulbs(b, [-9, 9.7, -6], [9, 9.7, -6], 20, 0.25, ['#ffe0a0'], 11, 0.15); },
    zap(S, b, w, N, gifts, tx) {
      b.box(40, 24, 0.4, 0, 6, -8.4, '#5a6fb0'); for (let i = 0; i < 20; i++) b.box(0.08, 24, 0.1, -14 + i * 1.5, 6, -8.15, '#6f86c8'); plane(S, 5.2, 4.6, 4.4, 7.4, -8.1, tx(G.tex.window(N.sky)), 1.6); grille(b, 4.4, 7.4, 5.2, 4.6, -7.9); b.box(5.8, 0.26, 0.6, 4.4, 5.0, -7.8, '#e8eef6').box(5.8, 0.26, 0.6, 4.4, 9.8, -7.8, '#e8eef6');
      // 蚊帳
      for (let i = 0; i < 26; i++) { const u = i / 25; b.add(G.tube([[-3.6, 12, -7], [-3.6 - 5.4 * (0.5 - u) * 0.4, 9, -6.8], [-3.6 + 9.5 * (u - 0.5), 1, -6.4]], 0.035, 10, 4), { c: '#dfeaff' }); } b.add(G.geo.tor(0.05), { p: [-3.6, 9.4, -6.9], r: [1.45, 0, 0], s: [1.3, 1.3, 1.6], c: '#ff9ab0' });
      b.add(G.rbox(9, 2.0, 2, 0.3), { p: [-3.6, 1.2, -7.2], c: '#e0506a' }); for (let i = 0; i < 9; i++) b.ball(0.35, -7.4 + i * 0.95, 1.9, -6.3, i % 2 ? '#ffd0dc' : '#fff2e4', [1, 0.7, 0.3]); shelf(b, S, gifts, 5.0, 3.6, -7.2);
      b.add(G.geo.tor(0.13), { p: [0.4, 11.2, -6], r: [1.25, 0, 0], s: 1.25, c: '#eafcff', k: 7 }); bulbs(b, [-9, 10.6, -7.6], [9, 8.9, -7.6], 24, 0.4, ['#ffd86a', '#ff8fb0', '#8fd8ff'], 6, 0.12); },
    lion(S, b, w, N, gifts, tx) {
      const sk = plane(S, 40, 26, 0, 10, -26, tx(G.tex.window(N.sky)), 1.1); sk.material.map.repeat.set(1, 0.42); sk.material.map.offset.set(0, 0.58); b.box(60, 0.2, 30, 0, -0.1, -18, '#c9b49a');
      b.box(26, 9, 1, 0, 4.4, -12, '#b8392a'); for (const x of [-9, -5.2, -1.9, 1.9, 5.2, 9]) { b.cyl(0.52, 8.4, x, 4.2, -10.4, '#d8452e'); b.add(G.tube([...Array(16)].map((_, i) => [x + Math.cos(i * 0.9) * 0.58, 0.6 + i * 0.5, -10.4 + Math.sin(i * 0.9) * 0.58]), 0.15, 60, 6), { c: '#4fae8a' }); b.cyl(0.8, 0.5, x, 0.25, -10.4, '#d8cbb4'); }
      for (const s of [-1, 1]) { b.box(1.75, 6.2, 0.2, s * 0.92, 3.1, -11.4, '#1f3f5a'); b.ball(0.5, s * 0.92, 4.9, -11.2, '#ffd9b0', [1, 1.1, 0.3]); b.ball(0.62, s * 0.92, 3.2, -11.2, s > 0 ? '#d8452e' : '#2f9a86', [1, 1.9, 0.3]); b.ball(0.5, s * 0.92, 5.5, -11.2, '#ffd35c', [1, 0.5, 0.3]); b.box(0.12, 5, 0.12, s * 1.55, 3.2, -11.1, '#ffd35c'); }
      // 燕尾屋頂
      for (const [y, W, z] of [[8.9, 13, -9.6], [11.4, 9, -10.6]]) { for (let i = 0; i < 40; i++) { const u = i / 39 - 0.5; b.box((W * 2) / 40 + 0.04, 0.4, 3.4, u * W * 2, y + Math.pow(Math.abs(u) * 2, 4) * 1.6, z, i % 2 ? '#e8823a' : '#d86a2a', [0.55, 0, u * 0.5]); } b.add(G.tube([[-W - 0.6, y + 3.4, z - 1], [-W + 1, y + 1.9, z - 1], [0, y + 1.2, z - 1], [W - 1, y + 1.9, z - 1], [W + 0.6, y + 3.4, z - 1]], 0.26, 50, 8), { c: '#3fa88a' }); for (const s of [-1, 1]) b.add(G.tube([[s * 1.2, y + 1.5, z - 1], [s * 2, y + 2.4, z - 1], [s * 2.8, y + 1.9, z - 1], [s * 3.6, y + 2.7, z - 1], [s * 4.1, y + 2.3, z - 1]], 0.22, 30, 6), { c: '#4fc0a0' }); b.ball(0.4, 0, y + 2.0, z - 1, '#ffcf3a', [1, 1, 1], [0, 0, 0], 3); }
      const lt = tx(G.tex.lantern(MGI18N.t('sign.safe'))), lm = new T.MeshBasicMaterial({ map: lt, color: new T.Color(2.1, 2.1, 2.1) }); for (let i = 0; i < 9; i++) { const m = new T.Mesh(new T.SphereGeometry(0.62, 18, 12), lm); m.scale.y = 0.85; m.position.set(-8.4 + i * 2.1, 8.1 - Math.sin((i / 8) * 3.14) * 0.6, -7.6); m.rotation.y = 0.8; S.add(m); }
      plane(S, 5.4, 1.35, 0, 8.0, -9.1, tx(G.tex.sign(MGI18N.t('sign.temple'), '#1f3a6a', '#ffd35c')), 1.3); bulbs(b, [-12, 9.6, -7], [12, 9.6, -7], 34, 0.8, ['#ffcf6a', '#ff6a4a'], 8, 0.1); for (const s of [-1, 1]) { b.add(G.lathe([[0, 0], [0.9, 0], [1.1, 0.5], [0.8, 1.0], [1.0, 1.5]]), { p: [s * 6.6, 0, -7.6], c: '#8a6a3a' }); for (let i = 0; i < 5; i++) { b.cyl(0.03, 1, s * 6.6 + (i - 2) * 0.16, 2, -7.6, '#c8503a'); b.lo(0.06, s * 6.6 + (i - 2) * 0.16, 2.5, -7.6, '#ff8a3a', [1, 1, 1], [0, 0, 0], 8); } } },
  };
  // 每個題材的燈：[天光, 地光, 強度], [主燈色, 強度, 位置], [輪廓光色, 強度]
  const LIT = { candy: [['#fff1dc', '#e8a87a', 1.15], ['#fff0d8', 2.5, [-4, 9, 7]], ['#ffb070', 1.5]], tea: [['#fff4e2', '#f0a070', 1.2], ['#fff4e0', 2.5, [4, 9, 7]], ['#7fe0d0', 1.3]], zap: [['#a8c0ff', '#5a5aa8', 1.15], ['#dce8ff', 1.7, [3, 9, 7]], ['#ff9ad0', 1.4]], lion: [['#ffe0c0', '#c08a6a', 1.05], ['#fff0d0', 2.6, [-5, 9, 7]], ['#ff8a4a', 1.8]] };
  // 鏡頭：[看哪裡 x,y,z, 多遠, 俯角, 畫面要裝得下的半寬, 半高]，第一個直放、第二個橫放
  G.CAMS = {
    title: [[0.0, 2.9, -1, 12, 0.08, 2.3, 4.3], [0.75, 2.2, -1, 12, 0.08, 4, 2.7]],
    prep: [[0.0, 2.9, -1, 12, 0.08, 2.3, 4.3], [4.5, 2.2, -1, 12, 0.08, 4, 2.7]],
    pierce: [[0, 2.95, 0, 12, 0.2, 2.2, 5.3], [0, 2.45, 0, 12, 0.16, 3.6, 3.95]], coat: [[0, 1.9, 0, 12, 0.5, 2.45, 4.6], [0, 1.9, 0, 12, 0.46, 3.8, 3.2]], bite: [[0, 2.55, 0, 11, 0.06, 1.62, 3.0], [0, 3.3, 0, 11, 0.06, 3.2, 2.45]],
    tea: [[0, 2.6, 0, 12, 0.13, 2.2, 4.75], [0, 2.8, 0, 12, 0.11, 3.6, 3.4]], straw: [[0, 3.0, 0, 12, 0.24, 2.1, 4.4], [0, 3.3, 0, 12, 0.2, 3.6, 3.3]],
    zap: [[0, 3.0, 0, 12, 0.05, 2.5, 4.9], [0, 2.9, 0, 12, 0.05, 4.6, 3.1]], lion: [[0, 2.75, 0, 13, 0.16, 2.65, 5.0], [0, 2.45, 0, 13, 0.14, 4.4, 3.0]], event: [[0, 2.8, 0, 12, 0.12, 2.6, 4.8], [0, 2.4, 0, 12, 0.1, 4.6, 3.1]],
  };

  G.View = class {
    constructor(canvas, opt) {
      this.opt = opt; this.canvas = canvas; const r = (this.r = new T.WebGLRenderer({ canvas, antialias: true, alpha: false, powerPreference: 'high-performance', stencil: false })); r.toneMapping = T.CustomToneMapping; r.toneMappingExposure = 1; r.shadowMap.enabled = true; r.shadowMap.type = T.PCFSoftShadowMap; r.setClearColor(0x2a1a2a);
      this.scene = new T.Scene(); this.cam = new T.PerspectiveCamera(40, 1, 0.5, 60); this.tier = opt.tier; this.c = { v: G.CAMS.title[0].slice() }; this.camN = 'title'; this.shk = 0; this.k = 4; this.ray = new T.Raycaster(); this.tmp = new T.Vector3(); this.dim = 1; this.port = true;
    }
    *load() {
      const S = this.scene, st = new T.Scene(); st.background = new T.Color(0.42, 0.36, 0.34); const eb = (x, y, z, w, h, d, c, k) => { const m = new T.Mesh(G.geo.box, new T.MeshBasicMaterial({ color: new T.Color(c).multiplyScalar(k) })); m.position.set(x, y, z); m.scale.set(w, h, d); st.add(m); };
      eb(-5, 5, 5, 3.6, 4.4, 0.4, '#fff4e4', 7); eb(6, 4, 4, 1.4, 5, 0.4, '#ffe0c0', 5); eb(0, 8.5, 0, 10, 0.3, 10, '#fff6ea', 1.5); eb(0, -5, 0, 16, 0.3, 16, '#c88a5a', 0.7); eb(-8, 1, -4, 0.4, 4, 4, '#ff9a5a', 2); eb(8, 1, -5, 0.4, 5, 3, '#7fd8d0', 1.8); eb(1.5, 3, 8, 1.2, 1.2, 0.3, '#ffffff', 10);
      const pm = new T.PMREMGenerator(this.r); this.env = pm.fromScene(st, 0.02).texture; yield 0.1; G.crackTex = G.tex.crack(); G.makeMats(this.env); yield 0.15;
      this.hemi = new T.HemisphereLight(0xffffff, 0xffffff, 1); this.key = new T.DirectionalLight(0xffffff, 2); this.key.castShadow = true; const c = this.key.shadow.camera; c.left = -6.5; c.right = 6.5; c.top = 7.5; c.bottom = -5; c.near = 1; c.far = 30; this.key.shadow.bias = -0.0006; this.key.shadow.normalBias = 0.03; this.key.shadow.radius = 4; this.rim = new T.DirectionalLight(0xffffff, 1); this.rim.position.set(5, 6, -7); S.add(this.hemi, this.key, this.key.target, this.rim); this.key.target.position.set(0, 1.5, 0);
      // 背景
      const o = { type: T.HalfFloatType, depthBuffer: true }; this.rt0 = new T.WebGLRenderTarget(1024, 1024, { ...o, samples: 0 }); this.rt1 = new T.WebGLRenderTarget(768, 768, { ...o, depthBuffer: false }); this.rt2 = new T.WebGLRenderTarget(768, 768, { ...o, depthBuffer: false });
      this.fs = new T.Scene(); this.fc = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1); this.fm = new T.ShaderMaterial({ uniforms: { t: { value: null }, R: { value: 0.01 } }, vertexShader: 'varying vec2 u; void main(){ u=uv; gl_Position=vec4(position.xy,0.,1.); }', fragmentShader: 'varying vec2 u; uniform sampler2D t; uniform float R; void main(){ vec3 s=vec3(0.); float w=0.; for(int i=0;i<72;i++){ float f=float(i)+.5; float r=sqrt(f/72.); float a=f*2.39996; vec3 c=texture2D(t,u+vec2(cos(a),sin(a))*r*R).rgb; c=min(c,vec3(9.)); float k=1.+dot(c,vec3(.2)); s+=c*k; w+=k; } gl_FragColor=vec4(s/w,1.); }', depthTest: false, depthWrite: false, toneMapped: false }); this.fs.add(new T.Mesh(new T.PlaneGeometry(2, 2), this.fm));
      this.bd = new T.Mesh(new T.PlaneGeometry(HALF * 2, HALF * 2), new T.ShaderMaterial({ uniforms: { t: { value: this.rt2.texture }, k: { value: 1 }, tint: { value: new T.Color(1, 1, 1) } }, vertexShader: 'varying vec2 u; void main(){ u=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }', fragmentShader: 'varying vec2 u; uniform sampler2D t; uniform float k; uniform vec3 tint; void main(){ gl_FragColor=vec4(texture2D(t,u).rgb*k*tint,1.);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n }', depthWrite: false })); this.bd.position.set(0, 4, -6); this.bd.renderOrder = -10; S.add(this.bd);
      this.rcam = new T.PerspectiveCamera(70, 1, 0.5, 80); this.rcam.position.copy(CP);
      // 桌面
      this.desks = {}; const dk = (k, map, rough, metal = 0) => { const m = new T.Mesh(new T.PlaneGeometry(26, 14).rotateX(-1.5708), new T.MeshStandardMaterial({ map, roughness: rough, metalness: metal, envMap: this.env, envMapIntensity: 0.7 })); m.position.set(0, 0, 0.9); m.receiveShadow = true; m.visible = false; S.add(m); this.desks[k] = m; }; dk('candy', G.tex.table(), 0.32); dk('tea', G.tex.steel(), 0.34, 0.35); dk('zap', G.tex.mat(), 0.8); dk('lion', G.tex.stone(), 0.62); yield 0.3;
      this.glow = new G.Puffs(500, true); this.puff = new G.Puffs(420, false); S.add(this.glow.mesh, this.puff.mesh);
      { const b = new G.Builder(); b.add(new T.TetrahedronGeometry(1), { s: [1, 0.35, 0.8], c: '#ffffff' }); const g = b.build(); this.sugarM = G.shell('#ffc65a', { base: 0.5, rim: 0.5 }); this.sugarM.vertexColors = true; this.sugar = new G.Shards(260, g, this.sugarM); this.meat = new G.Shards(160, new G.Builder().add(G.geo.lo, { c: '#fff', s: [1, 0.8, 0.9] }).build(), G.M.wet); S.add(this.sugar.mesh, this.meat.mesh); }
      yield 0.4; this.host = new G.Host(); this.host.g.scale.setScalar(1); S.add(this.host.g); yield 0.6; this.set('candy', 0, []); yield 0.7; this.quality(this.tier);
    }
    // 把模型拍成小圖示
    icon(o, k = 0.72, ry = 0.25, y = 0) { if (!this.irt) { this.irt = new T.WebGLRenderTarget(128, 128, { samples: 4 }); this.is = new T.Scene(); const h = new T.HemisphereLight('#fff4e4', '#e8a878', 1.5), d = new T.DirectionalLight('#fff4e0', 2.6); d.position.set(-2, 3, 4); this.is.add(h, d); this.ic = new T.OrthographicCamera(-1, 1, 1, -1, 0.1, 40); this.ib = new Uint8Array(128 * 128 * 4); } const c = this.ic; c.left = c.bottom = -k; c.right = c.top = k; c.position.set(0, y + 2.6, 9); c.lookAt(0, y, 0); c.updateProjectionMatrix(); o.rotation.y += ry; this.is.add(o); const r = this.r; r.setClearColor(0, 0); r.setRenderTarget(this.irt); r.clear(); r.render(this.is, c); r.readRenderTargetPixels(this.irt, 0, 0, 128, 128, this.ib); r.setRenderTarget(null); r.setClearColor(0x2a1a2a, 1); this.is.remove(o); return G.tex.cv(128, 128, (x) => { const im = x.createImageData(128, 128), a = im.data, b = this.ib; for (let j = 0; j < 128; j++) for (let i = 0; i < 128; i++) { const p = (j * 128 + i) * 4, q = ((127 - j) * 128 + i) * 4, al = b[q + 3]; for (let n = 0; n < 3; n++) a[p + n] = 255 * Math.pow(Math.min(1, b[q + n] / Math.max(1, al)), 1 / 2.2); a[p + 3] = al; } x.putImageData(im, 0, 0); }); }
    // 換布景
    set(sub, night, gifts) {
      const N = G.NIGHTS[night], R = new T.Scene(), b = new G.Builder(), used = [], tx = (t) => { used.push(t); return t; }; SETS[sub](R, b, night, N, gifts, tx); const L = LIT[sub]; const m = new T.Mesh(b.build(), G.M.soft); R.add(m); const h = new T.HemisphereLight(L[0][0], L[0][1], L[0][2] * 1.2), d = new T.DirectionalLight(L[1][0], L[1][1] * 0.6); d.position.set(...L[1][2]); R.add(h, d); R.background = new T.Color('#3a2a3a');
      const r = this.r; r.setRenderTarget(this.rt0); r.render(R, this.rcam); this.fm.uniforms.t.value = this.rt0.texture; this.fm.uniforms.R.value = 0.006; r.setRenderTarget(this.rt1); r.render(this.fs, this.fc); this.fm.uniforms.t.value = this.rt1.texture; this.fm.uniforms.R.value = 0.003; r.setRenderTarget(this.rt2); r.render(this.fs, this.fc); r.setRenderTarget(null);
      R.traverse((o) => { if (o.geometry && !o.geometry.keep) o.geometry.dispose(); }); used.forEach((t) => t.dispose());
      for (const k in this.desks) this.desks[k].visible = k === sub; this.hemi.color.set(L[0][0]); this.hemi.groundColor.set(L[0][1]); this.hI = this.hemi.intensity = L[0][2]; this.key.color.set(L[1][0]); this.kI = this.key.intensity = L[1][1]; this.key.position.set(...L[1][2]); this.rim.color.set(L[2][0]); this.rI = this.rim.intensity = L[2][1]; this.sub = sub; this.night = night;
    }
    lights(k) { this.dim = k; }
    camTo(n, now, k = 4) { this.camN = n; this.k = k; if (now) this.c.v = G.CAMS[n][this.port ? 0 : 1].slice(); }
    shake(k) { if (!this.opt.calm) this.shk = Math.max(this.shk, k); }
    quality(i) { this.tier = i; const q = G.TIERS[i]; this.key.castShadow = q.sh > 0; if (q.sh && this.key.shadow.mapSize.x !== q.sh) { this.key.shadow.mapSize.set(q.sh, q.sh); if (this.key.shadow.map) { this.key.shadow.map.dispose(); this.key.shadow.map = null; } } this.resize(); }
    resize(w = this.w || innerWidth, h = this.h || innerHeight) { this.w = w; this.h = h; const pr = Math.min(globalThis.devicePixelRatio || 1, G.TIERS[this.tier].pr); this.r.setPixelRatio(pr); this.r.setSize(w, h, false); this.canvas.style.width = w + 'px'; this.canvas.style.height = h + 'px'; this.port = w / h < 1; this.place(0); }
    place(dt) {
      const V = this.c.v, t = G.CAMS[this.camN][this.port ? 0 : 1], k = dt ? ease(dt, this.k) : 1; for (let i = 0; i < 7; i++) V[i] += (t[i] - V[i]) * k; const c = this.cam, a = this.w / this.h, hh = Math.max(V[6], V[5] / a); this.shk = Math.max(0, this.shk - dt * (0.6 + this.shk * 3)); const s = this.shk * 0.5;
      c.position.set(V[0] + rr(-s, s), V[1] + Math.sin(V[4]) * V[3] + rr(-s, s), V[2] + Math.cos(V[4]) * V[3]); c.lookAt(V[0], V[1], V[2]); c.fov = (2 * Math.atan(hh / V[3]) * 180) / Math.PI; c.aspect = a; if (this.port) c.clearViewOffset(); else c.setViewOffset(this.w, this.h, -this.w * 0.13, 0, this.w, this.h); c.updateProjectionMatrix(); c.updateMatrixWorld(); this.bd.position.x = V[0]; this.bd.scale.x = this.port ? 1 : 1.35;
    }
    // 3D 點在螢幕上的位置
    px(x, y, z) { const v = this.tmp.set(x, y, z).project(this.cam); return [((v.x + 1) / 2) * this.w, ((1 - v.y) / 2) * this.h]; }
    // 手指在某個 z 平面上的位置
    at(px, py, z = 0) { const v = this.tmp.set((px / this.w) * 2 - 1, 1 - (py / this.h) * 2, 0.5).unproject(this.cam), c = this.cam.position, k = (z - c.z) / (v.z - c.z); return new T.Vector3(c.x + (v.x - c.x) * k, c.y + (v.y - c.y) * k, z); }
    unit(z = 0) { const c = this.cam; return ((c.position.z - z) * Math.tan((c.fov * Math.PI) / 360) * 2) / this.h; } // 一個像素有多寬
    frame(dt) { this.dk = (this.dk || 1) + (this.dim - (this.dk || 1)) * ease(dt || 1, 14); const k = this.dk; this.hemi.intensity = this.hI * k; this.key.intensity = this.kI * k; this.rim.intensity = this.rI * k; this.bd.material.uniforms.k.value = k; for (const m in G.M) if (G.M[m].isMeshStandardMaterial) { const q = G.M[m]; if (q.e0 == null) q.e0 = q.envMapIntensity; q.envMapIntensity = q.e0 * k; } this.place(dt); this.glow.r.flush(); this.puff.r.flush(); this.sugar.r.flush(); this.meat.r.flush(); this.r.render(this.scene, this.cam); }
    // 特效
    pop(x, y, z, n, c, v = 3, size = 0.12, kind = 1, life = 0.7, g = 5) { for (let i = 0; i < n; i++) { const a = rr(0, 6.283), u = rr(-0.3, 1); this.puff.add(x, y, z, Math.cos(a) * v * rr(0.4, 1), u * v, Math.sin(a) * v * 0.5, life * rr(0.7, 1.2), typeof c === 'function' ? c() : c, size * rr(0.7, 1.3), kind, g, rr(-5, 5)); } }
    ringFx(x, y, z, c, s = 1) { this.glow.add(x, y, z, 0, 0, 0, 0.4, c, s, 7); this.glow.add(x, y, z, 0, 0, 0, 0.25, c, s * 1.2, 0); }
    smoke(x, y, z, n, c = [1, 1, 1], v = 0.7, s = 0.5) { for (let i = 0; i < n; i++) this.puff.add(x + rr(-0.2, 0.2), y + rr(-0.1, 0.2), z + rr(-0.2, 0.2), rr(-v, v), rr(0.3, 1.2) * v * 1.6, rr(-v, v) * 0.5, rr(0.6, 1.3), c, s * rr(0.7, 1.3), 4, -0.3, rr(-1, 1)); }
  };
})();
