// 手指的動作翻成「往哪邊拉、有沒有按著、往上甩、畫了幾圈」。不碰畫面，測試也用這一份。
(function () {
  if (globalThis.mgLoadBlocked) return;
  const G = (globalThis.G = globalThis.G || {}), clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  G.Gest = class {
    constructor(on) { this.on = on; this.size(390, 844); this.f = null; this.lean = 0; this.touch = false; this.down = 0; this.drag = 0; }
    size(w, h) { this.w = w; this.h = h; this.u = Math.min(w, h * 0.62) / 390; }
    start(id, x, y, t) { this.f = { id, x, y, ax: x, ay: y, t, t0: t, moved: false, P: [[x, y, t]], hx: x, hy: y, ha: null, lo: y, loT: t, lock: 0, top: y }; this.touch = true; this.down++; this.aim(); }
    // 按在左半邊就是往左拉；拖曳的話，看從起點拖了多遠，兩種都認
    aim() {
      const f = this.f, u = this.u, dx = f.x - f.ax, R = 74 * u; if (Math.abs(dx) > 16 * u) f.moved = true;
      if (f.moved) { if (dx > R) f.ax = f.x - R; if (dx < -R) f.ax = f.x + R; this.lean = clamp((f.x - f.ax) / (R * 0.72), -1, 1); }
      else { const a = (f.x - this.w / 2) / (this.w * 0.3); this.lean = Math.abs(a) < 0.3 ? 0 : clamp(a, -1, 1); }
      this.drag = clamp((f.y - f.top) / (150 * u), 0, 1);
    }
    move(id, x, y, t) {
      const f = this.f; if (!f || f.id !== id) return; f.x = x; f.y = y; f.top = Math.min(f.top, y); f.P.push([x, y, t]); while (f.P.length > 2 && t - f.P[0][2] > 200) f.P.shift(); this.aim(); const u = this.u;
      // 往上甩：快快一劃，或慢慢往上推一大段
      if (y > f.lo || t - f.loT > 1100) { f.lo = y; f.lox = x; f.loT = t; }
      const a = f.P[0], up = a[1] - y, sd = Math.abs(x - a[0]);
      if (t > f.lock) { if (up > 52 * u && up > sd * 1.15) this.flick(f, t, clamp(up / (190 * u), 0.3, 1)); else if (f.lo - y > 100 * u && f.lo - y > Math.abs(x - (f.lox ?? x)) * 1.3) this.flick(f, t, 0.35, true); }
      // 畫圈：看手指前進的方向總共轉了多少
      const hx = x - f.hx, hy = y - f.hy, d = Math.hypot(hx, hy);
      if (d > 11 * u) { const an = Math.atan2(hy, hx); if (f.ha != null) { let da = an - f.ha; da = Math.atan2(Math.sin(da), Math.cos(da)); if (Math.abs(da) < 2.3) this.on('turn', da); } f.ha = an; f.hx = x; f.hy = y; }
    }
    flick(f, t, k, slow) { f.lock = t + 260; f.lo = f.y; f.loT = t; f.P = [[f.x, f.y, t]]; this.on(slow ? 'rise' : 'flick', k); }
    end(id) { if (this.f && (id == null || this.f.id === id)) { this.f = null; this.touch = false; this.drag = 0; } }
  };
})();
