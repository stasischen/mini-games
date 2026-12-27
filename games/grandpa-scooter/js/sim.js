// 規則和物理，不碰畫面，node 可以單獨跑。整台車是一個剛體，零件用「撐得住多少力」綁在上面，撐不住就掉。
(function () {
  const G = globalThis.G, D = G.D, B = G.BIKE, clamp = G.clamp, g = 9.8, DT = 1 / 240;

  // ── 路：一段一段接成折線
  G.road = function (list, seed) {
    const P = [[-30, 0]], F = { dogs: [], low: [], gaps: [], ramps: [], rough: [] }, R = G.rng(seed || 7); let x = 0, y = 0; P.push([0, 0]); const go = (dx, dy) => { x += dx; y += dy; P.push([x, y]); };
    for (const s of list) {
      const [k, a, b] = s;
      if (k === 'flat') go(a, 0);
      else if (k === 'up') { const n = Math.max(6, Math.round(a)), y0 = y, x0 = x; for (let i = 1; i <= n; i++) { const u = i / n; x = x0 + a * u; y = y0 + b * (u < 0.2 ? (u * u) / 0.36 * 0.9 : u > 0.8 ? 1 - ((1 - u) * (1 - u)) / 0.4 : 0.1 + (u - 0.2) * 1.3333); P.push([x, y]); } }
      else if (k === 'ramp') { const x0 = x, y0 = y; for (let i = 1; i <= 6; i++) { const u = i / 6; x = x0 + a * u; y = y0 + b * (0.35 * u * u + 0.65 * u); P.push([x, y]); } F.ramps.push([x0, y0, x, y]); }
      else if (k === 'gap') { const x0 = x, y0 = y, r = F.ramps.length && F.ramps[F.ramps.length - 1][2] === x ? F.ramps[F.ramps.length - 1] : null, base = r ? r[1] : y; P.push([x + 0.02, base - 9]); x += a; P.push([x - 0.02, base - 9]); y = base + b; P.push([x, y]); F.gaps.push([x0, x, base, y, y0]); }
      else if (k === 'bumps') { const x0 = x, y0 = y, n = Math.round(a / 0.55); for (let i = 1; i <= n; i++) { x = x0 + (a * i) / n; y = y0 + (i === n ? 0 : (R() - 0.62) * b * (i % 5 === 0 ? 2 : 1)); P.push([x, y]); } y = y0; F.rough.push([x0, x]); }
      else if (k === 'dogs') F.dogs.push(x);
      else if (k === 'low') F.low.push([x, y + a]);
    }
    const goal = x - 9; P.push([x + 60, y]); let i0 = 0;
    const at = (q) => { let i = clamp(i0, 0, P.length - 2); while (i > 0 && P[i][0] > q) i--; while (i < P.length - 2 && P[i + 1][0] < q) i++; i0 = i; return i; };
    const h = (q) => { const i = at(q), a = P[i], b = P[i + 1], w = b[0] - a[0]; return w < 0.05 ? Math.max(a[1], b[1]) : a[1] + ((b[1] - a[1]) * (q - a[0])) / w; };
    // 圓（半徑 r）碰到路：回傳最深的那一點
    const hit = (cx, cy, r) => { let best = null, i = at(cx - r - 0.3); const under = cy < h(cx); for (; i < P.length - 1 && P[i][0] <= cx + r + 0.3; i++) { const a = P[i], b = P[i + 1], ex = b[0] - a[0], ey = b[1] - a[1], L = ex * ex + ey * ey, u = ((cx - a[0]) * ex + (cy - a[1]) * ey) / L, U = clamp(u, 0, 1), px = a[0] + ex * U, py = a[1] + ey * U, l = Math.sqrt(L), d = Math.hypot(cx - px, cy - py); let nx = -ey / l, ny = ex / l, pen; if (under) { if (u < 0 || u > 1) continue; pen = r + d; if (pen < 1.2 && (!best || pen < best.pen)) best = { pen, nx, ny, px, py }; } else { pen = r - d; if (pen <= 0) continue; if (d > 1e-5) { nx = (cx - px) / d; ny = (cy - py) / d; } if (!best || pen > best.pen) best = { pen, nx, ny, px, py }; } } return best; };
    return { P, F, h, hit, goal, end: x };
  };
  // 隨便改的路：越遠越難
  G.freeRoad = function (seed) { const R = G.rng(seed || 20261), L = [['flat', 24]]; let y = 0; for (let i = 0; i < 46; i++) { const d = Math.min(1, i / 30), q = i ? (i < 6 ? R() * 0.7 : R()) : 0; if (q < 0.34) { const w = 4 + d * 15 + R() * 4; L.push(['ramp', 4, 0.8 + d * 0.5], ['gap', w, -0.5 * R() - d * 1.2], ['flat', 14]); } else if (q < 0.52) L.push(['bumps', 12 + 10 * d, 0.1 + 0.08 * d]); else if (q < 0.7) { const s = y > 3 ? -1 : R() < 0.6 ? 1 : -1, v = s * (2 + 4 * d * R()); y += v; L.push(['up', 10 + 6 * R(), v]); } else if (q < 0.8) L.push(['dogs'], ['flat', 12]); else if (q < 0.9) L.push(['flat', 5], ['low', 1.95 - d * 0.1], ['flat', 7]); else L.push(['flat', 10]); } return L; };

  // ── 裝零件用的幾何
  // 零件中心：盒子貼著裝的那一邊，棍子從那一點伸出去
  G.seat = function (q) { const d = G.PARTS[q.k], c = Math.cos(q.a * D), s = Math.sin(q.a * D); if (d.kind === 'rod') { q.x = q.at[0] + (c * d.len) / 2; q.y = q.at[1] + (s * d.len) / 2; } else { const o = d.kind === 'disc' ? d.r : Math.abs(d.hx * (c * q.n[0] + s * q.n[1])) + Math.abs(d.hy * (-s * q.n[0] + c * q.n[1])); q.x = q.at[0] + q.n[0] * o; q.y = q.at[1] + q.n[1] * o; } return q; };
  // 零件自己可以再裝東西的邊
  G.edges = function (q) { const d = G.PARTS[q.k]; if (d.nokid) return []; const c = Math.cos(q.a * D), s = Math.sin(q.a * D), hx = d.kind === 'rod' ? d.len / 2 : d.hx, hy = d.kind === 'rod' ? 0.03 : d.hy, w = (x, y) => [q.x + x * c - y * s, q.y + x * s + y * c], v = [w(-hx, -hy), w(hx, -hy), w(hx, hy), w(-hx, hy)]; return v.map((a, i) => { const b = v[(i + 1) % 4], ex = b[0] - a[0], ey = b[1] - a[1], l = Math.hypot(ex, ey) || 1; return [a[0], a[1], b[0], b[1], ey / l, -ex / l, q.k]; }); };
  G.mounts = function (who) { const M = G.MOUNTS.slice(); if (who === 'ama' || who === 'agong') { M[2] = [-0.84, 0.83, -0.97, 0.83, 0, 1, 'rack']; M.push([-0.54, 1.62, -0.76, 1.62, 0, 1, who === 'ama' ? 'helmetAma' : 'helmetAgong']); } else if (who === 'box') { M[2] = [-0.45, 1.24, -0.93, 1.24, 0, 1, 'box']; } return M; };
  // 找離 (x,y) 最近、可以裝的地方；skip 是正在拖的那幾個
  G.snap = function (list, who, x, y, skip) { let best = null; const f = (e, p) => { const ex = e[2] - e[0], ey = e[3] - e[1], u = clamp(((x - e[0]) * ex + (y - e[1]) * ey) / (ex * ex + ey * ey), 0, 1), px = e[0] + ex * u, py = e[1] + ey * u, q = Math.hypot(x - px, y - py) + (p < 0 ? 0 : 0.03); if (!best || q < best.d) best = { d: q, at: [px, py], n: [e[4], e[5]], p, name: e[6] }; }; for (const e of G.mounts(who)) f(e, -1); list.forEach((q, i) => { if (!skip || !skip.has(i)) for (const e of G.edges(q)) f(e, i); }); return best; };
  G.kids = function (list, i) { const s = new Set([i]); let n; do { n = s.size; list.forEach((q, j) => { if (s.has(q.p)) s.add(j); }); } while (s.size > n); return s; };

  const WHO = { ama: [42, -0.62, 1.08], agong: [55, -0.62, 1.1], box: [16, -0.69, 1.03] };
  // 重心，給改車畫面看的
  G.mass = function (list, who) { let m = B.m + B.rider.m, x = B.m * B.com[0] + B.rider.m * B.rider.at[0], y = B.m * B.com[1] + B.rider.m * B.rider.at[1]; if (who) { const [w, a, b] = WHO[who]; m += w; x += w * a; y += w * b; } for (const q of list) { const d = G.PARTS[q.k]; m += d.m; x += d.m * q.x; y += d.m * q.y; } return { m, x: x / m, y: y / m, swag: list.reduce((s, q) => s + G.PARTS[q.k].swag, 0) }; };

  // ── 騎出去
  G.Ride = class {
    constructor(L, build, o = {}) {
      this.L = L; this.road = o.road || G.road(L.road || G.freeRoad(L.seed), L.seed); this.t = 0; this.ev = []; this.over = null; this.win = false; this.acc = 0; this.maxX = 0; this.maxH = 0; this.air = 0; this.airT = 0; this.bigAir = 0; this.stuck = 0; this.beatT = 0.4; this.scare = -9; this.dogs = this.road.F.dogs.map((x) => ({ x, gone: 0, bark: 0 })); this.spin = 0;
      this.P = build.map((q, i) => { const d = G.PARTS[q.k]; return { ...q, i, d, m: d.m, s: 1 / G.TIES[q.tie].hold, dmg: 0, load: 0, on: 1, left: d.use || 0, run: 0, open: 0, fx: 0, fy: 0, ft: 0, sx: 0, sy: 0, sm: 0, kids: [], why: '' }; }); this.P.forEach((q) => { if (q.p >= 0) this.P[q.p].kids.push(q.i); });
      this.free = []; this.a = 0; this.w = 0; this.vx = 0; this.vy = 0; this.ox = 0; this.oy = 0.0; this.crash = 0; this.who = L.who; this.mass(); { let lo = 0; for (const q of this.P) for (const t of q.d.kind === 'disc' ? [[0, q.y - q.d.r]] : q.d.free ? [] : this.tips(q)) lo = Math.min(lo, t[1] - 0.04); this.x = this.cx; this.y = this.cy - lo; } this.wheel = [{ on: 0, rot: 0, v: 0 }, { on: 0, rot: 0, v: 0 }]; this.gas = 0; this.swag = 0; this.count();
    }
    // 重算重心；(ox,oy) 是車身原點在世界的位置
    mass() { const L = [[B.m, B.com[0], B.com[1], B.I], [B.rider.m, B.rider.at[0], B.rider.at[1], 3]]; if (this.who) L.push([...WHO[this.who], 2.5]); for (const q of this.P) if (q.on) L.push([q.m, q.x, q.y, q.m * 0.03]); let m = 0, x = 0, y = 0; for (const l of L) { m += l[0]; x += l[0] * l[1]; y += l[0] * l[2]; } x /= m; y /= m; let I = 0; for (const l of L) I += l[3] + l[0] * ((l[1] - x) ** 2 + (l[2] - y) ** 2); this.m = m; this.cx = x; this.cy = y; this.I = I; this.pow = this.P.reduce((s, q) => s * (q.on && q.d.power ? q.d.power : 1), 1); }
    count() { this.swag = this.P.reduce((s, q) => s + (q.on ? q.d.swag : 0), 0); }
    pos(lx, ly) { const c = this.c, s = this.s, x = lx - this.cx, y = ly - this.cy; return [this.x + x * c - y * s, this.y + x * s + y * c]; }
    origin() { this.c = Math.cos(this.a); this.s = Math.sin(this.a); return this.pos(0, 0); }
    use(i) { const q = this.P[i]; if (!q || q.left <= 0 || q.run > 0 || this.over) return false; q.left--; if (q.d.chute) { q.open = 1; } else q.run = q.d.dur; if (q.k === 'horn') this.scare = this.t; this.ev.push({ t: 'use', i, k: q.k }); return true; }
    step(dt) { this.acc = Math.min(this.acc + dt, 0.1); while (this.acc >= DT) { this.acc -= DT; this.tick(DT); } }
    end(r) { if (this.over) return; this.endCm = Math.round(this.maxX * 100); this.over = r; this.overT = this.t; this.ev.push({ t: 'end', r }); }

    tick(h) {
      this.t += h; const R = this.road, c = (this.c = Math.cos(this.a)), s = (this.s = Math.sin(this.a)); let Fx = 0, Fy = -this.m * g, T = 0;
      const v0 = Math.hypot(this.vx, this.vy), vel = (rx, ry) => [this.vx - this.w * ry, this.vy + this.w * rx];
      const push = (fx, fy, rx, ry, q) => { Fx += fx; Fy += fy; T += rx * fy - ry * fx; if (q) { q.fx += fx; q.fy += fy; const [px, py] = this.loc(q); q.ft += (rx - px) * fy - (ry - py) * fx; } };
      for (const q of this.P) { q.fx = q.fy = q.ft = 0; }
      // 碰到路：一個小圓
      const touch = (rx, ry, r, mu, drive, q, k = B.k, cd = B.c) => { const H = R.hit(this.x + rx, this.y + ry, r); if (!H) return null; const px = rx - H.nx * r, py = ry - H.ny * r, [ux, uy] = vel(px, py), vn = ux * H.nx + uy * H.ny, tx = H.ny, ty = -H.nx, vt = ux * tx + uy * ty; let N = k * H.pen * (1 + (H.pen / 0.09) ** 2) - cd * vn; if (N <= 0) return { N: 0, vn, vt, H }; N = Math.min(N, 16000); let ft; if (drive === null) ft = clamp(-vt * 260, -mu * N, mu * N); else ft = clamp(drive - B.roll * Math.sign(vt) * Math.min(1, Math.abs(vt)) * 0.5, -mu * N, mu * N); push(H.nx * N + tx * ft, H.ny * N + ty * ft, px, py, q); return { N, vn, vt, H }; };
      const rot = (lx, ly) => { const x = lx - this.cx, y = ly - this.cy; return [x * c - y * s, x * s + y * c]; }; let any = 0;
      // 兩個輪子
      const go = !this.over && !this.hold ? 1 : 0, brake = this.win || this.hold ? 1 : 0; this.gas += (go - this.gas) * Math.min(1, h * 3);
      [B.rear, B.front].forEach((W, i) => { const [rx, ry] = rot(W[0], W[1]), [ux, uy] = vel(rx, ry), vt = ux * c + uy * s, w = this.wheel[i], dr = i === 0 ? this.gas * Math.min(B.Fmax * this.pow, (B.P * this.pow) / Math.max(2, Math.abs(vt))) : 0, bk = brake ? -clamp(vt * 140, -380, 380) : 0, q = touch(rx, ry, B.r, B.mu, dr + bk, null); if (q && q.N > 0) { any++; if (!w.on && q.vn < -2.2) this.ev.push({ t: 'land', v: -q.vn, x: this.x + rx, y: this.y + ry - B.r }); w.on = 1; w.v = q.vt; } else { w.on = 0; w.v += (i === 0 ? this.gas * 30 * h * (w.v < 16 ? 1 : 0) : 0) - w.v * h * 0.3; } w.rot += (w.v / B.r) * h; });
      // 車身和頭
      for (const [lx, ly] of B.hull) { const [rx, ry] = rot(lx, ly), q = touch(rx, ry, 0.05, 0.5, null, null, 26000, 700); if (q && q.N > 0) { any++; if (q.vn < -3) this.ev.push({ t: 'scrape', x: this.x + rx, y: this.y + ry, v: -q.vn }); } }
      { const [hx, hy] = rot(B.rider.head[0], B.rider.head[1]), q = touch(hx, hy, B.rider.hr, 0.5, null, null, 16000, 700); if (q && q.N > 0) { any++; if (!this.crash) { this.crash = 1; this.ev.push({ t: 'crash', x: this.x + hx, y: this.y + hy }); if (!this.win) this.end('crash'); } } }
      if (v0 > 0.01) { const f = B.drag * v0; Fx -= f * this.vx; Fy -= f * this.vy * 0.5; }
      // 飛在空中的時候，騎士會自己穩住一點點
      if (!any) { const e = Math.atan2(Math.sin(this.a), Math.cos(this.a)); T += -this.w * 26 - clamp(e, -0.6, 0.6) * 70; this.airT += h; if (this.airT > this.bigAir) this.bigAir = this.airT; } else this.airT = 0; T -= this.w * 6;
      // 重低音的拍子，大家一起
      this.beatT -= h; const beat = this.beatT <= 0; if (beat) { this.beatT += 0.52; }
      for (const q of this.P) {
        if (!q.on) continue; const d = q.d, [rx, ry] = rot(q.x, q.y), wa = this.a + q.a * D, dx = Math.cos(wa), dy = Math.sin(wa), [ux, uy] = vel(rx, ry), sp = Math.hypot(ux, uy); let ax = 0, ay = 0;
        if (d.thrust) { const k = this.over && this.over !== 'crash' ? 0 : 1; ax += dx * d.thrust * k; ay += dy * d.thrust * k; }
        if (d.lift) { const un = -(ux * -dy + uy * dx), sn = sp > 0.1 ? un / sp : 0, a = Math.abs(sn), f = Math.sign(sn) * (a < 0.36 ? a : 0.36 + (a - 0.36) * 0.16), F = clamp(d.lift * sp * sp * f, -3800, 3800); ax += -dy * F; ay += dx * F; q.lift = F; }
        if (d.up) ay += d.up;
        if (d.beat && beat && !this.win) { const J = (d.beat / h) * 1; q.pulse = 0.05; q.pf = d.beat / 0.05; this.ev.push({ t: 'beat', i: q.i }); } if (q.pulse > 0) { q.pulse -= h; ax -= dx * q.pf; ay -= dy * q.pf; }
        if (q.run > 0) { q.run -= h; const sg = q.k === 'horn' ? -1 : 1; ax += sg * dx * d.burst; ay += sg * dy * d.burst; }
        if (d.chute) { const al = ux * dx + uy * dy, C = q.open === 1 ? d.chute : q.open === 2 ? 2 : 0.6; const F = clamp(-C * al * Math.abs(al) * (al < 0 ? 1 : 0.35), -3000, 3000); ax += dx * F; ay += dy * F; if (q.open === 1) { ax -= ux * sp * 0.5; ay -= uy * sp * 0.5; if (sp > 17 && al < -9) { q.open = 2; this.ev.push({ t: 'flip', i: q.i }); } } }
        if (ax || ay) { if (d.kind === 'rod' && (d.up || d.chute)) { const e = d.up ? rot(q.at[0], q.at[1]) : [rx + dx * d.len * 0.4, ry + dy * d.len * 0.4]; push(ax, ay, e[0], e[1], q); } else push(ax, ay, rx, ry, q); }
        // 碰地
        if (d.kind === 'disc') { const e = touch(rx, ry, d.r, 0.9, 0, q, 24000, 900); if (e && e.N > 0) { any++; q.rot = (q.rot || 0) + (e.vt / d.r) * h; } }
        else if (!d.free) for (const [lx, ly] of this.tips(q)) { const [ex, ey] = rot(lx, ly), e = touch(ex, ey, 0.03, 0.55, null, q, 22000, 600); if (e && e.N > 0) { any++; if (e.vn < -2 || (Math.abs(e.vt) > 3 && Math.random() < 0.12)) this.ev.push({ t: 'scrape', x: this.x + ex, y: this.y + ey, v: Math.max(-e.vn, 2) }); } }
        // 掛很低的招牌
        for (const [bx, by] of R.F.low) { if (Math.abs(this.x + rx - bx) > 1.6) continue; const pts = d.free ? [[q.at[0], q.at[1]]] : d.kind === 'disc' ? [[q.x, q.y + d.r]] : this.tips(q); for (const [lx, ly] of pts) { const [ex, ey] = rot(lx, ly); let X = this.x + ex, Y = this.y + ey; if (d.free) { X -= 0.1; Y += 0.75; } if (Y > by && Y < by + 0.75 && X > bx && X < bx + 0.45) { if (d.free) { this.lose(q, 'torn'); this.ev.push({ t: 'pop', x: X, y: Y }); break; } const [wx] = vel(ex, ey); push(-16000 * Math.min(0.12, X - bx) - 700 * Math.max(0, wx), 0, ex, ey, q); if (!q.hitT || this.t - q.hitT > 0.5) { q.hitT = this.t; this.ev.push({ t: 'clang', x: X, y: Y, i: q.i, b: bx }); } q.why = 'sign'; } } }
      }
      // 狗
      for (const o of this.dogs) { if (o.gone) continue; const d = o.x - this.x; if (d < 15 && (this.t - this.scare < 0.6 || this.swag >= 90)) { if (this.t - this.scare < 0.6 || d < 6) { o.gone = this.t; this.hold = 0; this.ev.push({ t: 'dogrun', x: o.x, horn: this.t - this.scare < 0.6 }); } } else if (d < 9 && d > 0) { if (!o.bark) { o.bark = this.t; this.ev.push({ t: 'bark', x: o.x }); } if (d < 7) this.hold = 1; if (this.L.free && this.t - o.bark > 2.4) { o.gone = this.t; this.hold = 0; this.ev.push({ t: 'dogrun', x: o.x, bored: 1 }); } else if (this.t - o.bark > 5) this.end('dogs'); } }
      // 動起來
      const ax = Fx / this.m, ay = Fy / this.m, al = T / this.I; this.joints(ax, ay, al, h, any);
      this.vx += ax * h; this.vy += ay * h; this.w = clamp(this.w + al * h, -14, 14); this.x += this.vx * h; this.y += this.vy * h; this.a += this.w * h; this.any = any;
      this.maxX = Math.max(this.maxX, this.x); const gp = R.F.gaps.find((q) => this.x > q[0] && this.x < q[1]); this.maxH = Math.max(this.maxH, this.y - this.cy - (gp ? Math.min(gp[2], gp[3]) : R.h(this.x)));
      if (!this.over) {
        if (!this.L.free && this.x >= R.goal) { this.win = true; this.end('win'); }
        const gp = R.F.gaps.find((q) => this.x > q[0] - 0.5 && this.x < q[1] + 0.5); if (gp && this.y < Math.min(gp[2], gp[3]) - 1.6) this.end('pit');
        this.stuck = Math.abs(this.vx) < 0.35 && this.t > 2 && !this.hold ? this.stuck + h : Math.max(0, this.stuck - h * 2); if (this.stuck > 2.4) this.end('stuck'); if (this.x < -14) this.end('home'); if (this.t > 75 && !this.L.free) this.end('stuck');
        if (this.L.free && this.x > R.end - 6) { this.win = true; this.end('win'); }
      }
      for (const f of this.free) this.loose(f, h);
    }
    loc(q) { const x = q.x - this.cx, y = q.y - this.cy; return [x * this.c - y * this.s, x * this.s + y * this.c]; }
    tips(q) { const d = q.d; if (q._t && q._ta === q.a) return q._t; const c = Math.cos(q.a * D), s = Math.sin(q.a * D), w = (x, y) => [q.x + x * c - y * s, q.y + x * s + y * c]; q._ta = q.a; return (q._t = d.kind === 'rod' ? [w(d.len / 2, 0), w(0, 0)] : [w(-d.hx, -d.hy), w(d.hx, -d.hy), w(d.hx, d.hy), w(-d.hx, d.hy)]); }
    // 每個接點現在要出多少力。從最外面往裡加
    joints(ax, ay, al, h, any) {
      const w2 = this.w * this.w, v = Math.hypot(this.vx, this.vy), rough = any && this.road.F.rough.some((r) => this.x > r[0] && this.x < r[1]); const k = Math.min(1, h / 0.045);
      const sum = (q) => { const [rx, ry] = this.loc(q), px = ax - al * ry - w2 * rx, py = ay + al * rx - w2 * ry; let fx = q.m * px - q.fx, fy = q.m * (py + g) - q.fy, t = -q.ft; for (const j of q.kids) { const e = this.P[j]; if (!e.on) continue; const [kx, ky, kt] = sum(e), [ex, ey] = this.loc(e); fx += kx; fy += ky; t += kt + (ex - rx) * ky - (ey - ry) * kx; } q.sx += (fx - q.sx) * k; q.sy += (fy - q.sy) * k; q.sm += (t - q.sm) * k; return [fx, fy, t]; };
      for (const q of this.P) if (q.on && q.p < 0) sum(q);
      for (const q of this.P) { if (!q.on) continue; const gx = (q.at[0] - q.x) * this.c - (q.at[1] - q.y) * this.s, gy = (q.at[0] - q.x) * this.s + (q.at[1] - q.y) * this.c, M = q.sm - (gx * q.sy - gy * q.sx); q.load = (Math.hypot(q.sx, q.sy) + Math.abs(M) / 0.34) * q.s; if (this.t < 0.35 || this.over === 'win') continue; if (q.load > 1) { q.dmg += (Math.min(q.load, 6) - 1) * h * 3.2; if (!q.why) q.why = q.d.lift ? 'wind' : 'shaken'; } if (rough) q.dmg += v * h * 0.0011 * (4 + q.m) * q.s * 150; if (q.dmg > 0.4 && !q.warn) { q.warn = 1; this.ev.push({ t: 'loose', i: q.i }); } if (q.dmg >= 1) this.lose(q, q.why || 'shaken'); }
    }
    lose(q, why) { if (!q.on) return; const go = (q, first) => { if (!q.on) return; q.on = 0; q.lost = why; const [rx, ry] = this.loc(q); this.free.push({ q, x: this.x + rx, y: this.y + ry, vx: this.vx - this.w * ry + (Math.random() - 0.5) * 1.5, vy: this.vy + this.w * rx + 1.2, a: this.a + q.a * D, w: this.w + (Math.random() - 0.5) * 8, t: 0 }); if (first) this.ev.push({ t: 'off', i: q.i, why, x: this.x + rx, y: this.y + ry }); q.kids.forEach((j) => go(this.P[j], 0)); }; const [ox, oy] = this.pos(this.cx, this.cy); go(q, 1); const cx = this.cx, cy = this.cy; this.mass(); const dx = this.cx - cx, dy = this.cy - cy, wx = dx * this.c - dy * this.s, wy = dx * this.s + dy * this.c; this.x = ox + wx; this.y = oy + wy; this.vx -= this.w * wy; this.vy += this.w * wx; this.count(); }
    // 掉下來的零件自己滾、自己飛
    loose(f, h) { const q = f.q, d = q.d; f.t += h; if (f.y < -40 || f.y > 90 || f.x < this.x - 60) return; let ax = 0, ay = -g; const dx = Math.cos(f.a), dy = Math.sin(f.a); if (d.up) { ay += 16; ax += 1; f.vx *= 1 - h; f.vy = Math.min(f.vy, 4); } if (d.thrust) { ax += (dx * d.thrust) / d.m * 0.5; ay += (dy * d.thrust) / d.m * 0.5; f.w += Math.sin(f.t * 5) * h * 10; } if (d.use === 1 && d.burst && f.t < 1.6) { ax += dx * 40; ay += dy * 40; f.w += h * 6; } if (d.lift) { f.vx *= 1 - h * 0.8; f.vy *= 1 - h * 1.2; } f.vx += ax * h; f.vy += ay * h; f.x += f.vx * h; f.y += f.vy * h; f.a += f.w * h; if (d.up) { f.a += (Math.PI / 2 - f.a) * h * 3; return; } const r = d.kind === 'disc' ? d.r : d.kind === 'rod' ? 0.08 : Math.min(d.hx, d.hy) + 0.02, H = this.road.hit(f.x, f.y, r); if (H) { f.x += H.nx * H.pen; f.y += H.ny * H.pen; const vn = f.vx * H.nx + f.vy * H.ny; if (vn < 0) { if (vn < -1.5) this.ev.push({ t: 'clunk', x: f.x, y: f.y, v: -vn, k: q.k }); f.vx -= 1.4 * vn * H.nx; f.vy -= 1.4 * vn * H.ny; } if (d.kind === 'disc') { f.w = -(f.vx * H.ny - f.vy * H.nx) / r; } else { const e = Math.exp(-h * 3.2); f.vx *= e; f.vy *= e; f.w *= Math.exp(-h * 5); const flat = Math.atan2(H.ny, H.nx) - Math.PI / 2 + (d.hy > d.hx ? Math.PI / 2 : 0), e2 = Math.sin(2 * (flat - f.a)); f.a += e2 * h * 6; } } }
  };
})();
