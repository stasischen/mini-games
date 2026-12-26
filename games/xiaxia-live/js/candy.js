// 糖葫蘆：串（拖到竹籤上放手、往下壓、點水果再點竹籤都行）→ 轉糖（畫圈，變金黃就放手）→ 咬（按住，到綠色就放手）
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
  const G = (globalThis.G = globalThis.G || {}), T = THREE, { mix, clamp, ss, rr, ease, lin } = G, K = 0.86;
  const X0 = -0.12, BASE = 0.7, TIP = 4.42;
  G.Candy = class {
    constructor(L) { this.L = L; const g = (this.g = new T.Group()), M = G.mdl; G.view.scene.add(g); this.tray = M.tray(); this.tray.position.set(0, 0, 3.05); this.tray.scale.set(0.72, 0.8, 0.98); this.stand = M.stand(); this.stand.position.set(X0, 0, 1); this.wok = M.wok(); this.syr = M.syrup(); this.wok.add(this.syr); this.ice = M.ice(); g.add(this.tray, this.stand, this.wok, this.ice); this.out = new T.Group(); this.sk = new T.Group(); this.out.add(this.sk); g.add(this.out); this.st = M.stick(); this.st.scale.set(1, 0.74, 1); this.st.position.y = 1.96; this.sk.add(this.st); this.slots = []; this.on = []; this.n = 0; this.made = 0;
      this.covA = new Float32Array(32); this.covT = new T.DataTexture(this.covA, 32, 1, T.RedFormat, T.FloatType); this.covT.wrapS = T.RepeatWrapping; this.covT.magFilter = T.LinearFilter; this.covT.minFilter = T.LinearFilter; this.mat = G.shell('#ffa21a', { base: 0.32, rim: 0.75, cov: this.covT, m: { envMapIntensity: 2.1 } }); this.next(); }
    // ── 新的一串
    next() {
      const L = this.L, H = G.view.host, P = L.pool; this.ph = 'pierce'; this.t = 0; for (const o of this.on) this.sk.remove(o.g); this.on = []; this.covA.fill(0); this.covT.needsUpdate = true; this.mat.color.set('#ffa21a'); const n = this.made < 1 && L.n === 0 ? 3 : L.n < 4 ? 3 + (Math.random() < 0.45 ? 1 : 0) : 3 + (Math.random() < 0.7 ? 1 : 0); this.want = []; for (let i = 0; i < n; i++) { let k; do k = G.pick(P); while (i && k === this.want[i - 1]); this.want.push(k); } if (this.L.ask && P.includes(this.L.ask)) this.want[n - 1] = this.L.ask;
      const S = G.shuf([...new Set(this.want), ...G.shuf(P.filter((k) => !this.want.includes(k)))].slice(0, Math.min(6, Math.max(P.length, 5)))); this.slots.forEach((s) => this.g.remove(s.m)); this.slots = S.map((k, i) => { const m = G.mdl.food(k), c = S.length > 4 ? 3 : 2, r = (i / c) | 0, last = S.length - r * c < c ? S.length - r * c : c; const s = { k, m, a: ((i % c) - (last - 1) / 2) * 1.02, r, b: i - (S.length - 1) / 2, x: 0, y: 0.62, z: 0, sp: new G.Spring(0, 200, 13), d: i * 0.05 }; this.g.add(m); return s; }); this.lay(); this.set(['tray', 'stand', 'out']); this.out.position.set(X0, 0.36, 1); this.out.rotation.set(0, 0, 0); this.sk.rotation.y = 0; this.held = null; G.view.camTo('pierce', this.made === 0); H.g.position.set(1.45, 0, -1.7); H.g.scale.setScalar(1); H.g.rotation.y = -0.2; H.mood('ok', 'smile'); this.order(); G.ui.tip(MGI18N.t('candy1'));
    }
    lay() { const p = (this.pt = G.view.port); for (const s of this.slots) { s.x = p ? s.a : s.b * 1.14; s.z = p ? 2.62 + s.r * 0.98 : 3; } this.tray.scale.set(p ? 0.72 : 1.5, 0.8, p ? 0.98 : 0.56); }
    set(v) { for (const k of ['tray', 'stand', 'out', 'wok', 'ice']) this[k].visible = v.includes(k); for (const s of this.slots) s.m.visible = v.includes('tray'); }
    order() { G.ui.order(this.want.map((k, i) => ({ k, s: i < this.on.length ? (this.on[i].k === k ? 1 : -1) : i === this.on.length ? 2 : 0 }))); }
    topY() { let y = BASE; for (const o of this.on) y += G.ING[o.k].h * 2 * K - 0.02; return y; }
    safe() { return this.ph === 'pierce' && !this.held; }
    hide(v) { this.g.visible = !v; if (v) G.ui.few(0); if (v) this.up({ x: 0, y: 0 }, 1); else { const p = this.ph; G.view.camTo(p === 'pierce' ? 'pierce' : p === 'bite' ? 'bite' : 'coat'); this.order(); const H = G.view.host; H.g.position.set(1.45, 0, -1.7); H.g.rotation.y = -0.2; } }
    end() { G.ui.few(0); G.view.scene.remove(this.g); G.ui.order(null); G.ui.ring(null); G.snd.loop('sizzle', 0); G.snd.loop('creak', 0); }
    // ── 手指
    down(p) {
      if (this.ph === 'pierce') { let h = this.held; if (h && h.pin) { h.y = this.topY() + G.ING[h.k].h * K; this.seat(h); h = null; if (this.ph !== 'pierce') return; } if (h && h.hop != null) { h.pin = 1; h.e = h.he; this.poke(h); h.y = this.topY() + G.ING[h.k].h * K; this.seat(h); h = null; if (this.ph !== 'pierce') return; }
        this.p0 = [p.x, p.y, 0]; let b = null, bd = 74; const tr = G.view.px(0, 1.25, 2.1)[1]; for (const s of this.slots) { const q = G.view.px(s.x, s.y, s.z), d = Math.hypot(q[0] - p.x, q[1] - p.y) + (p.y < tr ? 40 : 0); if (d < bd) { bd = d; b = s; } }
        if (h) { if (b && b !== h.s) this.back(h); else { if (b) { h.rdy = 0; h.y0 = 1; h.fast = 0; } else this.onto(h); return; } }
        if (b) { this.held = { k: b.k, m: b.m, s: b, x: b.x, y: b.y, z: b.z, pin: 0, vx: 0 }; G.snd.play('pick'); G.view.host.look = b.m.position; } }
      else if (this.ph === 'coat') { this.grab = 1; this.pa = null; }
      else if (this.ph === 'bite') this.hold = 1;
    }
    move(p) { if (this.p0) this.p0[2] = Math.max(this.p0[2], Math.hypot(p.x - this.p0[0], p.y - this.p0[1])); if (this.ph === 'coat' && this.grab) { const c = G.view.px(0, 1.3, 0), a = Math.atan2(p.y - c[1], (p.x - c[0]) * 0.9), r = Math.hypot(p.x - c[0], p.y - c[1]); if (this.pa != null && r > 18) { let d = a - this.pa; if (d > Math.PI) d -= 6.2832; if (d < -Math.PI) d += 6.2832; this.sv += clamp(d, -0.7, 0.7); this.stir = [(p.x - c[0]) / c[0], (p.y - c[1]) / c[0]]; } this.pa = a; } }
    up(p, quiet) {
      if (this.ph === 'pierce') this.drop(p, quiet);
      else if (this.ph === 'coat' && this.grab) { this.grab = 0; if (this.av > 0.34 && !quiet) this.lift(); }
      else if (this.ph === 'bite' && this.hold) { this.hold = 0; if (!quiet) this.crunch(); else this.p = 0; }
    }
    // 放手：點一下是選，拖出盤子就串上去，還在盤子裡就停在尖端等下一點。從竹籤拉到水果也算串
    drop(p, quiet) {
      const h = this.held, V = G.view, d = this.p0 ? this.p0[2] : 0; if (quiet) { if (h) { if (h.pin) h.auto = 1; else this.back(h); } return; }
      if (!h) { if (d < 40) return; let b = null, bd = 60; for (const s of this.slots) { const q = V.px(s.x, s.y, s.z), r = Math.hypot(q[0] - p.x, q[1] - p.y); if (r < bd) { bd = r; b = s; } } if (b) { this.held = { k: b.k, m: b.m, s: b, x: b.x, y: b.y, z: b.z, pin: 0, vx: 0 }; G.snd.play('pick'); this.onto(this.held, 0); } return; }
      if (h.pin) { h.auto = 1; return; } if (h.hop != null || h.rdy) return; if (d < 14) { if (h.y0) this.onto(h, 0); else { h.rdy = 1; h.rt = 0; } return; }
      const q = V.px(h.s.x, h.s.y, h.s.z); if (p.y > q[1] - 34) { h.rdy = 1; h.rt = 0; return; } this.onto(h);
    }
    // 自己跳到竹籤尖端再插下去；偏多少看放手時離竹籤多遠
    onto(h, e = clamp((h.x - X0) / 1.3, -1, 1)) { h.rdy = 0; h.hop = 0; h.he = e; h.fx = h.x; h.fy = h.y; h.fz = h.z; }
    back(h) { h.s.fly = { x: h.x, y: h.y, z: h.z, t: 0 }; this.held = null; G.view.host.look = null; }
    // ── 每一格
    step(dt, P) {
      this.t += dt; G.ui.few(this.ph === 'pierce'); const L = this.L, V = G.view, H = V.host; if (this.pt !== V.port) this.lay(); for (const s of this.slots) { if (this.held && this.held.s === s) continue; s.d -= dt; const k = s.d < 0 ? s.sp.step(dt) : 0; if (s.d < 0) s.sp.t = 1; if (s.fly) { s.fly.t += dt * 5; const u = clamp(s.fly.t); s.m.position.set(mix(s.fly.x, s.x, u), mix(s.fly.y, s.y, u) + Math.sin(u * 3.14) * 0.3, mix(s.fly.z, s.z, u)); if (u >= 1) s.fly = null; } else s.m.position.set(s.x, s.y + Math.abs(Math.sin(this.t * 2.4 + s.x * 2)) * 0.05, s.z); const need = this.ph === 'pierce' && s.k === this.want[this.on.length]; s.m.scale.setScalar(Math.max(0.001, k * 0.84 * (need ? 1.06 + 0.05 * Math.sin(this.t * 7) : 1))); s.m.rotation.set(-0.3, Math.sin(this.t * 1.3 + s.x) * 0.2, need ? Math.sin(this.t * 7) * 0.08 : 0); }
      if (this.ph === 'pierce') this.sPierce(dt, P); else if (this.ph === 'toCoat') { const u = clamp(this.t / 0.6), e = u * u * (3 - 2 * u); this.out.position.set(mix(X0, 0, e), mix(0.36, 1.72, e) + Math.sin(u * 3.14) * 1.2, mix(1, 0, e)); this.pose(e); this.wok.position.x = mix(7, 0, e); if (u >= 1) { this.ph = 'coat'; this.t = 0; this.sv = this.w = 0; this.av = 0; this.th = 0; this.grab = P.on; this.pa = null; G.ui.tip(MGI18N.t('candy2')); } }
      else if (this.ph === 'coat') this.sCoat(dt); else if (this.ph === 'dunk') this.sDunk(dt); else if (this.ph === 'bite') this.sBite(dt); else if (this.ph === 'done') { const u = clamp(this.t / 0.5); this.out.position.y -= dt * 5 * u; if (u >= 1) this.next(); }
      for (const o of this.on) { o.sq.step(dt); o.f.scale.set(K * (1 + o.sq.x * 0.5), K * (1 - o.sq.x), K * (1 + o.sq.x * 0.5)); }
    }
    // e：0 直立、1 橫躺。橫躺時讓整串置中
    pose(e) { this.out.rotation.z = -1.5708 * e; this.sk.position.y = -e * ((BASE + this.topY()) / 2); }
    sPierce(dt, P) {
      const h = this.held, V = G.view, H = V.host; this.arrow(h, dt); if (!h) { G.ui.tip(MGI18N.t('candy1')); return; } const I = G.ING[h.k], y0 = this.topY() + I.h * K; let tx, ty; if (P.on && !h.auto && h.hop == null && !h.rdy) { const q = V.at(P.x, P.y - 46, 1); tx = q.x; ty = q.y; } else { tx = X0; ty = y0; } if (!h.pin) G.ui.tip(h.rdy ? MGI18N.t('candy3') : h.hop == null ? MGI18N.t('candy4') : '');
      if (h.rdy) { h.rt += dt; const e = ease(dt, 12); h.x += (X0 + Math.sin(h.rt * 2.6) * 0.42 - h.x) * e; h.y += (TIP + I.h * K + 0.08 - h.y) * e; h.z += (1 - h.z) * e; h.vx = Math.cos(h.rt * 2.6) * 0.5; }
      else if (h.hop != null) { h.hop += dt / 0.17; const u = clamp(h.hop), top = TIP + I.h * K * 0.7; h.x = mix(h.fx, X0 + h.he * 0.3, u); h.z = mix(h.fz, 1, u); h.y = mix(h.fy, top, u) + Math.sin(u * 3.14) * 0.45; if (u >= 1) { h.pin = 1; h.auto = 1; h.e = h.he; h.hop = null; this.poke(h); } }
      else if (!h.pin) { const e = ease(dt, 26), oy = h.y; h.vx = tx - h.x; h.x += (tx - h.x) * e; h.y += (ty - h.y) * e; h.z += (1 - h.z) * e; const dx = h.x - X0; if (Math.abs(dx) < 1.1 && h.y > TIP - 0.4) h.x += (X0 + dx * 0.45 - h.x) * ease(dt, 7); // 靠近時輕輕吸過去
        const low = h.y - I.h * K; h.dn = Math.abs(dx) < 0.75 && h.y > BASE + 0.4 ? Math.max(0, (h.dn || 0) + oy - h.y) : 0;
        if (Math.abs(dx) < 0.72 && low < TIP && h.y > TIP - 0.55 && h.y <= oy + 0.004 && h.up) { h.pin = 1; h.e = clamp(dx / 0.62, -1, 1); this.poke(h); } else if (h.dn > 0.45 && h.y < TIP - 0.3) this.onto(h, clamp(dx / 0.75, -1, 1)); if (h.y > 2) h.up = 1; }
      else { const dn = Math.min(h.y, ty), lim = Math.max(y0, dn), sp = h.auto ? 13 : 20; const o = h.y; h.y += (lim - h.y) * ease(dt, sp); if (h.auto) h.y = Math.max(y0, h.y - dt * 5); h.x += (X0 + h.e * 0.1 - h.x) * ease(dt, 18); h.dr = (h.dr || 0) + o - h.y; if (h.dr > 0.35) { h.dr = 0; G.snd.play('slide'); V.pop(X0, h.y - I.h * 0.8, 1.2, 2, lin(I.c), 1, 0.07, 3, 0.4); } if (h.y - y0 < 0.05) this.seat(h); }
      if (this.held) { h.m.position.set(h.x, h.y, h.z); h.m.scale.setScalar(K * 1.04); h.m.rotation.set(0, 0, clamp(-(h.vx || 0) * 0.25, -0.4, 0.4) * (h.pin ? 0 : 1) + (h.pin ? h.e * -0.22 : 0)); }
    }
    // 拿著水果時，竹籤尖端上方有個箭頭
    arrow(h, dt) { if (!this.ar) { const b = new G.Builder(); b.add(new T.ConeGeometry(0.3, 0.42, 20), { r: [Math.PI, 0, 0], c: '#ffd83a' }).cyl(0.12, 0.42, 0, 0.36, 0, '#ffd83a'); this.ar = new T.Mesh(b.build(), new T.MeshBasicMaterial({ vertexColors: true })); this.out.add(this.ar); this.ak = 0; } const on = h && !h.pin && h.hop == null && this.made < 2; this.ak += ((on ? 1 : 0) - this.ak) * ease(dt, 14); this.ar.visible = this.ak > 0.02; this.ar.scale.setScalar(this.ak); this.ar.position.set(0, TIP - 0.36 + (h && h.rdy ? 1.25 : 0.4) + Math.abs(Math.sin(this.t * 5)) * 0.22, 0); }
    poke(h) { const I = G.ING[h.k], V = G.view, q = Math.abs(h.e); G.snd.play('pierce', { p: 1 + this.on.length * 0.08 }); V.pop(X0, TIP - 0.1, 1.2, 9, () => lin(G.pick([I.c, '#ffffff'])), 3.2, 0.1, 3, 0.5, 9); V.shake(0.05); V.host.face(q < 0.3 ? 'star' : 'shock', 'o', 0.5); }
    seat(h) {
      const L = this.L, i = this.on.length, ok = h.k === this.want[i], q = Math.abs(h.e), g = new T.Group(), s = h.s, y = this.topY() + G.ING[h.k].h * K; this.g.remove(h.m); g.add(h.m); h.m.position.set(0, 0, 0); h.m.rotation.set(0, 0, h.e * -0.22); g.position.set(h.e * 0.1, y - 0.36, 0); this.sk.add(g); const o = { k: h.k, g, f: h.m, sq: new G.Spring(0, 260, 11), y: y - 0.36 }; o.sq.v = 6; this.on.push(o); for (const r of this.on) r.sq.v += 1.5;
      const sh = G.mdl.sugar(h.k, this.mat); h.m.add(sh); sh.visible = false; o.sh = sh; const nm = G.mdl.food(h.k); s.m = nm; s.sp.x = 0; s.sp.v = 0; s.d = 0.15; this.g.add(nm); this.held = null; G.view.host.look = null; const p = G.view.px(X0, y, 1); G.snd.play('seat', { p: 1 + i * 0.1 });
      if (!ok) L.miss({ x: p[0], y: p[1], txt: MGI18N.t('candy5'), say: 'wrong', soft: 1 }); else if (q < 0.34) L.hit(1, { x: p[0], y: p[1], pts: 10, txt: MGI18N.t('candy6'), say: 'pierce' }); else L.hit(0.5, { x: p[0], y: p[1], pts: 6, txt: q > 0.75 ? MGI18N.t('candy7') : MGI18N.t('candy8'), say: q > 0.75 ? 'crooked' : null }); if (Math.random() < 0.3) L.say(null, G.pick(G.ING[h.k].say)); this.order();
      if (this.on.length >= this.want.length) { this.ph = 'toCoat'; this.t = 0; this.okN = this.on.filter((o, j) => o.k === this.want[j]).length; if (this.okN === this.want.length) { L.hit(1, { x: p[0], y: p[1] - 50, pts: 12, txt: MGI18N.t('candy9'), big: 1 }); G.view.host.hop(0.8); } this.set(['stand', 'out', 'wok']); this.stand.visible = false; for (const o of this.on) o.sh.visible = true; G.view.camTo('coat', 0, 5); const H = G.view.host; H.g.position.set(0.9, 0, -3.3); H.look = this.wok.position; G.ui.tip(''); }
    }
    sCoat(dt) {
      const V = G.view, H = V.host, c = this.covA, w0 = this.sv / Math.max(dt, 0.001); this.sv = 0; this.w += (clamp(w0, -16, 16) * 0.9 - this.w) * ease(dt, this.grab ? 12 : 3); this.th += this.w * dt * 1.0; const sp = Math.abs(this.w); this.sk.rotation.y = this.th; const u0 = Math.atan2(Math.cos(this.th), Math.sin(this.th)) / 6.28318 + 0.5, rate = dt * (0.25 + Math.min(1, sp / 6) * 0.95) * this.spd(); let a = 0, mn = 9; for (let i = 0; i < 32; i++) { let d = Math.abs((i + 0.5) / 32 - u0); d = Math.min(d, 1 - d); if (d < 0.21) c[i] += rate * 1.02 * (1 - d / 0.24) * (this.grab || c[i] < 0.4 ? 1 : 0.3); a += Math.min(c[i], 2.4); mn = Math.min(mn, c[i]); } this.av = a / 32; this.mn = mn; this.covT.needsUpdate = true;
      const e = this.syr.material.userData.u.uHit.value; e.set(this.stir ? this.stir[0] * 1.2 : 0, 0.2, mix(e.z, Math.min(1, sp / 7), ease(dt, 6)), 0); this.out.position.y = 1.72 + Math.sin(this.th * 2) * 0.05; this.out.position.z = Math.sin(this.th) * 0.16; G.snd.loop('sizzle', 0.25 + Math.min(0.75, sp / 8), 0.9 + this.av * 0.3);
      if (Math.random() < dt * (4 + sp * 3)) V.pop(rr(-1.3, 1.3), 1.25, rr(-0.5, 0.7), 1, lin('#ffb52e'), 1.7, 0.08, 3, 0.5, 6); if (Math.random() < dt * 5) V.puff.add(rr(-1.4, 1.4), 1.4, rr(-0.8, 0.6), 0, 0.7, 0, 1.1, [1, 0.97, 0.9], 0.4, 4, -0.2);
      const k = ss(1.25, 1.9, this.av); this.mat.color.set('#ffa21a').lerp(new T.Color('#7a2c08'), k); const p = V.px(0, 1.55, 0), z = this.zone(); G.ui.ring({ x: p[0], y: p[1], r: Math.min(V.w * 0.4, V.h * 0.38, 190), p: this.av / 1.8, a: z[0] / 1.8, b: z[1] / 1.8, t: this.av < z[0] ? '' : this.av <= z[1] ? MGI18N.t('candy10') : MGI18N.t('candy11') });
      H.look = null; if (this.av > z[0] && !this.gl) { this.gl = 1; G.snd.play('ready'); H.face('star', 'open', 0.9); V.ringFx(0, 1.7, 0, [1, 0.8, 0.3], 2.4); } if (this.av > 1.85) this.lift();
    }
    spd() { return 1 + Math.min(0.5, this.L.n * 0.07); }
    zone() { return [0.78, 1.26 - Math.min(0.16, this.L.n * 0.025)]; }
    lift() {
      const L = this.L, z = this.zone(), a = this.av, p = G.view.px(0, 2.6, 0); this.gl = 0; this.ph = 'dunk'; this.t = 0; this.hs = 0; this.grab = 0; G.ui.ring(null); G.ui.tip(''); G.snd.loop('sizzle', 0); G.snd.play('lift'); let q; if (a < z[0]) { q = a < 0.55 ? 0.2 : 0.5; L.hit(q, { x: p[0], y: p[1], pts: 8, txt: a < 0.55 ? MGI18N.t('candy12') : MGI18N.t('candy13'), say: 'thin' }); } else if (a <= z[1]) { q = this.mn > 0.42 ? 1 : 0.7; L.hit(q, { x: p[0], y: p[1], pts: 22, txt: q === 1 ? MGI18N.t('candy14') : MGI18N.t('candy15'), say: 'lift', big: q === 1 }); if (q === 1) G.view.glowUp = 1; } else { q = a > 1.7 ? 0.1 : 0.4; L.miss({ x: p[0], y: p[1], txt: a > 1.7 ? MGI18N.t('candy16') : MGI18N.t('candy17'), say: a > 1.7 ? 'burnt' : 'thick', soft: 1 }); } this.q = q; this.thick = a > z[1]; for (let i = 0; i < 32; i++) this.covA[i] = Math.max(this.covA[i], q > 0.6 ? 0.8 : 0); this.covT.needsUpdate = true; }
    sDunk(dt) {
      const V = G.view, t = this.t; if (t < 0.4) { const u = t / 0.4; this.out.position.y = mix(1.72, 3.6, G.back(u) * 0.9 + 0.1 * u); this.sk.rotation.y += dt * 9; if (Math.random() < dt * 40) V.puff.add(rr(-1.2, 1.2), this.out.position.y - 0.5, 0, 0, 0, 0, 0.6, lin('#ffb52e'), 0.09, 3, 9); }
      const s = ss(0.1, 0.5, t); this.wok.position.x = -7 * s; this.ice.visible = true; this.wok.visible = s < 0.98; this.ice.position.set(7 * (1 - s), 0, 0); if (t > 0.5) { const u = clamp((t - 0.5) / 0.14); this.out.position.y = mix(3.5, 1.45, u * u); if (u >= 1 && !this.hs) { this.hs = 1; G.snd.play('hiss'); V.smoke(0, 1.7, 0.5, 22, [0.95, 0.98, 1], 1.5, 0.75); V.pop(0, 1.6, 0.4, 22, [0.8, 0.95, 1], 4, 0.11, 3, 0.7, 9); V.shake(0.12); this.L.say('hiss'); V.host.face('shock', 'o', 0.5); } }
      if (t > 1.05) { this.ph = 'bite'; this.t = 0; this.i = this.on.length - 1; this.p = 0; this.hold = 0; this.cd = 0; this.ic = 1; V.camTo('bite', 0, 6); const H = V.host; H.g.position.set(0, 0, -1.5); H.g.rotation.y = 0; H.look = null; H.mood('star', 'open'); H.act('cheek', 0.8); this.slideX = 6; G.ui.tip(MGI18N.t('candy18')); this.sk.rotation.y = 1.5708 * 0; }
    }
    sBite(dt) {
      const V = G.view, H = V.host, o = this.on[this.i]; this.ice.position.x += dt * 14; if (this.ice.position.x > 7) this.ice.visible = false; if (this.cd > 0) { this.cd -= dt; if (this.cd <= 0) { this.i--; this.p = 0; if (this.i < 0) return this.finish(); } }
      // 橫著拿，要咬的那顆對準嘴巴；臉要朝前：料的正面朝玩家
      const tx = o ? -(o.y - (BASE + this.topY()) / 2) : 0, e = ease(dt, 13); this.slideX += (tx - this.slideX) * e; const near = this.cd > 0 ? 0 : 1; this.out.rotation.z = -1.5708; this.sk.rotation.y += (0 - this.sk.rotation.y) * e; this.out.position.x += (this.slideX - this.out.position.x) * e; this.out.position.y += (2.36 + Math.sin(this.t * 2) * 0.03 - this.out.position.y) * e; this.out.position.z += (0.62 - this.p * 0.16 * near - this.out.position.z) * e;
      if (!o || this.cd > 0) { G.ui.ring(null); G.snd.loop('creak', 0); return; } const I = G.ING[o.k], hard = I.hard * (this.thick ? 1.25 : 1) / (1 + this.L.n * 0.04);
      if (this.hold) { this.p += (dt / hard) * 0.92; if (!this.ct) { this.ct = 1; H.mood('squint', 'grit'); } G.snd.loop('creak', 0.3 + this.p * 0.6, 0.8 + this.p * 0.7); if (Math.random() < dt * (4 + this.p * 26)) { G.snd.play('tick', { p: 1 + this.p * 0.5 }); V.sugar.add(rr(-0.4, 0.4), 2.4 + rr(-0.3, 0.4), 0.95, rr(-1.4, 1.4), rr(0.5, 2.2), rr(0.5, 1.5), 0.6, [1, 0.8, 0.45], rr(0.03, 0.06)); } } else { this.p = Math.max(0, this.p - dt * 3); G.snd.loop('creak', 0); if (this.ct && this.p <= 0) { this.ct = 0; H.mood('star', 'open'); } }
      this.mat.userData.crack.value = 0; if (!o.own) { o.own = 1; const m = G.shell('#ffa21a', { base: 0.32, rim: 0.75, cov: this.covT, m: { envMapIntensity: 2.1 } }); m.color.copy(this.mat.color); o.sh.material = m; } o.sh.material.userData.crack.value = Math.min(1, this.p * 1.02); o.sq.t = Math.min(0.13, this.p * 0.13); const j = this.hold ? this.p * 0.02 : 0; o.f.position.set(rr(-j, j), rr(-j, j), 0); H.sq.t = -0.02 * this.p;
      const z = this.bz(), p = V.px(this.out.position.x + 0 - tx + tx, 2.36, 0.9), c = V.px(0, 2.36, 0.9); G.ui.ring({ x: c[0], y: c[1], r: 0.86 / V.unit(0.9), p: this.p / 1.15, a: z[0] / 1.15, b: z[1] / 1.15, t: this.p > z[0] && this.p <= z[1] ? MGI18N.t('candy10') : '' }); if (this.p > z[0] && !this.rd) { this.rd = 1; G.snd.play('ready', { p: 1.3 }); } if (this.p < 0.1) this.rd = 0; if (this.p >= 1.15) { this.hold = 0; this.crunch(); }
    }
    bz() { const w = (this.q > 0.6 ? 0.26 : 0.18) - Math.min(0.06, this.L.n * 0.01); return [1.0 - w, 1.03]; }
    crunch() {
      const L = this.L, V = G.view, H = V.host, o = this.on[this.i], p = this.p; if (!o || this.cd > 0) return; const I = G.ING[o.k], z = this.bz(), s = V.px(0, 3.4, 0.9), C = lin(I.c); this.ct = 0; if (p < 0.3) { G.snd.play('kiss'); H.face('love', 'o', 0.5); if (p > 0.05) L.say('soft'); return; }
      const good = p >= z[0] && p <= z[1], over = p > z[1], q = good ? 1 : over ? 0.25 : 0.45; G.snd.play('crack', { q: good ? 1 : over ? 0.3 : 0.45, thick: this.thick, hard: I.hard }); const n = good ? 46 : 16; for (let i = 0; i < n; i++) { const a = rr(0, 6.283), v = rr(1.5, good ? 6.5 : 3); V.sugar.add(Math.cos(a) * 0.3, 2.4 + Math.sin(a) * 0.3, 1.0, Math.cos(a) * v, Math.sin(a) * v + 1.6, rr(0.5, 4), rr(0.7, 1.3), G.pick([[1, 0.72, 0.3], [1, 0.85, 0.5], [1, 0.6, 0.18]]), rr(0.05, good ? 0.17 : 0.1)); } for (let i = 0; i < (good ? 14 : 6); i++) V.meat.add(rr(-0.3, 0.3), 2.4, 1, rr(-3, 3), rr(1, 4), rr(1, 3), rr(0.6, 1), C, rr(0.05, 0.11)); V.pop(0, 2.4, 1.1, good ? 18 : 6, C, 4.2, 0.13, 3, 0.7, 9);
      if (good) { V.ringFx(0, 2.4, 1.1, [1, 0.85, 0.4], 2); V.shake(0.34); L.stop(0.07); } else V.shake(0.1); if (over) { L.miss({ x: s[0], y: s[1], txt: this.thick ? MGI18N.t('candy19') : MGI18N.t('candy20'), say: 'stuck', soft: 1 }); H.face('x', 'wavy', 0.9); } else { L.hit(q, { x: s[0], y: s[1], pts: (I.v + (this.q > 0.9 ? 8 : 0)) * (good ? 1.6 : 0.7), txt: good ? MGI18N.t('candy21') : MGI18N.t('candy22'), say: good ? 'crack' : null, big: good }); this.react(o.k, good); }
      o.g.visible = false; H.chew = 0.7; H.hop(good ? 0.6 : 0.2); this.cd = good ? 0.52 : 0.42; this.p = 0; G.ui.ring(null); if (this.L.ask === o.k) L.asked(o.k); if (Math.random() < 0.45) L.say(null, G.pick(I.say));
    }
    react(k, good) { const V = G.view, H = V.host, R = { stinky: ['x', 'tongue'], egg: ['shock', 'wavy'], bitter: ['tear', 'wavy'], chili: ['mad', 'big'], cori: ['love', 'chew'], mochi: ['happy', 'chew'], pine: ['star', 'chew'], rice: ['happy', 'chew'], ball: ['happy', 'chew'], guava: ['squint', 'chew'] }[k] || (good ? ['happy', 'chew'] : ['ok', 'chew']); H.face(R[0], R[1], 0.95); if (k === 'stinky') for (let i = 0; i < 8; i++) V.puff.add(rr(-0.8, 0.8), 3, 0.4, rr(-0.7, 0.7), rr(0.6, 1.6), 0, rr(0.8, 1.4), [0.62, 0.8, 0.3], 0.4, 4, -0.4); if (k === 'chili') { G.snd.play('steam'); for (const s of [-1, 1]) for (let i = 0; i < 9; i++) V.puff.add(s * 1.1, 3, 0, s * rr(2, 5), rr(-0.2, 1), 0, rr(0.4, 0.9), [1, 0.92, 0.88], 0.36, 4, -0.5, 0, i * 0.03); } if (good) V.pop(0, 3.6, 0.3, 5, () => G.pick([[1, 0.35, 0.5], [1, 0.6, 0.7]]), 1.7, 0.17, 2, 1, -0.6); }
    finish() { const L = this.L, H = G.view.host; this.made++; L.count('candy'); const p = G.view.px(0, 3.7, 0); L.hit(1, { x: p[0], y: p[1], pts: 14, txt: MGI18N.t('candy23'), say: 'good' }); H.mood('ok', 'smile'); H.act('up', 0.5); this.ph = 'done'; this.t = 0; G.ui.tip(''); }
    // 新手看的手勢
    hint() {
      const V = G.view; if (this.ph === 'pierce' && !this.held) { const s = this.slots.find((q) => q.k === this.want[this.on.length]); if (!s) return; const a = V.px(s.x, s.y, s.z), b = V.px(X0, TIP - 0.5, 1); return { kind: 'drag', pts: [a, b] }; } if (this.ph === 'pierce' && this.held && this.held.rdy) return { kind: 'hold', pts: [V.px(X0, TIP - 0.5, 1)] }; if (this.ph === 'coat') { const c = V.px(0, 1.3, 0); return { kind: 'circle', c, r: 74 }; } if (this.ph === 'bite') { const c = V.px(0, 1.9, 0.9); return { kind: 'hold', pts: [c] }; }
    }
  };
})();
