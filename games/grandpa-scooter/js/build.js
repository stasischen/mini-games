// 改車的規則：東西能裝在哪、會不會打架、父子零件一起動、剩幾條束帶。不碰畫面。
(function () {
  const G = globalThis.G, D = G.D, clamp = G.clamp, { t: tr } = MGI18N;
  // 零件佔的地方，縮小一點點，輕輕碰到不算打架
  const poly = (q, k = 0.74) => { const d = G.PARTS[q.k], c = Math.cos(q.a * D), s = Math.sin(q.a * D), hx = d.kind === 'rod' ? d.len / 2 : d.kind === 'disc' ? d.r * 0.9 : d.hx, hy = d.kind === 'rod' ? 0.03 : d.kind === 'disc' ? d.r * 0.9 : d.hy; return [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([a, b]) => { const x = a * hx * k, y = b * hy * k; return [q.x + x * c - y * s, q.y + x * s + y * c]; }); };
  const cross = (A, B) => { for (const P of [A, B]) for (let i = 0; i < P.length; i++) { const a = P[i], b = P[(i + 1) % P.length], nx = b[1] - a[1], ny = a[0] - b[0]; let a0 = 1e9, a1 = -1e9, b0 = 1e9, b1 = -1e9; for (const p of A) { const v = p[0] * nx + p[1] * ny; a0 = Math.min(a0, v); a1 = Math.max(a1, v); } for (const p of B) { const v = p[0] * nx + p[1] * ny; b0 = Math.min(b0, v); b1 = Math.max(b1, v); } if (a1 <= b0 || b1 <= a0) return false; } return true; };
  const rect = (a, b, c, d) => [[a, b], [c, b], [c, d], [a, d]], MAN = [rect(-0.3, 0.88, 0.02, 1.66)], BACK = rect(-0.74, 0.9, -0.5, 1.56), BOX = rect(-0.92, 0.86, -0.46, 1.2), HULL = rect(-0.85, 0.42, 0.05, 0.74);

  // 照 G.TEACH 看這台車還差什麼：off 要拆的、put 要裝的、fix 裝歪或沒綁牢的
  G.advice = (L, b) => { const T = G.TEACH[L.id]; if (!T) return null; const M = G.mounts(L.who), used = new Set(), o = { off: [], put: [], fix: [] };
    for (const [k, m, t] of T) { const i = b.list.findIndex((q, n) => q.k === k && !used.has(n)), q = b.list[i]; if (q) used.add(i); if (!q || q.p >= 0 || M[q.j][6] !== m) { o.put.push([k, m, t]); continue; } if (!G.PARTS[k].free && Math.cos((q.a - G.PARTS[k].a0) * D) < 0.95) o.fix.push([k, i, 'a']); else if (q.tie < t) o.fix.push([k, i, t]); }
    b.list.forEach((q, i) => { if (!used.has(i)) o.off.push([q.k, i]); }); return o; };
  G.adviceText = (L, b) => { const o = G.advice(L, b); if (!o) return ''; const n = (k) => tr('quote', { name: G.PARTS[k].name }), A = []; if (o.off.length) A.push(o.off.length > 2 ? tr('advice.clear') : tr('advice.remove', { parts: o.off.map((q) => n(q[0])).join('') }));
    // 後座的人也有安全帽，所以要說是前面的
    const at = (m) => (m === 'helmet' && G.mounts(L.who).some((e) => /^helmet./.test(e[6])) ? tr('advice.front', { place: G.place(m) }) : G.place(m));
    if (o.put.length) A.push(o.put.map(([k, m]) => tr('advice.put', { part: n(k), place: at(m) })).join(tr('advice.comma')) + (o.put.every((q) => q[2] < 2) ? tr('advice.zip') : '')); for (const q of [...o.put.filter((e) => e[2] === 2), ...o.fix]) A.push(q[2] === 'a' ? tr('advice.turn', { part: n(q[0]) }) : tr('advice.tie', { part: n(q[0]), tie: G.TIES[q[2]].name }));
    return (A.length ? A.join(tr('advice.stop')) : tr('advice.right')) + tr('advice.stop') + (G.TEACH_USE[L.id] || ''); };

  G.Build = class {
    constructor(L, list) { this.L = L; this.who = L.who; this.list = []; if (list) this.load(list); }
    left(k) { return (this.L.parts[k] || 0) - this.list.filter((q) => q.k === k).length; }
    ties(i) { return i === 0 ? Infinity : (this.L.ties[G.TIES[i].id] || 0) - this.list.filter((q) => q.tie === i).length; }
    kids(i) { return G.kids(this.list, i); }
    edges(p) { return p < 0 ? G.mounts(this.who) : G.edges(this.list[p]); }
    // 把 q 擺到第 p 個零件（-1 是車）的第 j 條邊、比例 u 的地方
    seat(q, p, j, u) { const e = this.edges(p)[j]; q.p = p; q.j = j; q.u = u; q.at = [e[0] + (e[2] - e[0]) * u, e[1] + (e[3] - e[1]) * u]; q.n = [e[4], e[5]]; q.on = e[6]; return G.seat(q); }
    clash(q, skip) { const d = G.PARTS[q.k]; if (d.free) return false; const A = poly(q), rod = d.kind === 'rod'; if (!rod) for (const M of [...MAN, HULL, ...(this.who === 'box' ? [BOX] : this.who ? [BACK] : [])]) if (cross(A, M)) return true; for (let i = 0; i < this.list.length; i++) { const o = this.list[i]; if (o === q || i === q.p || (skip && skip.has(i)) || G.PARTS[o.k].free) continue; if (rod && G.PARTS[o.k].kind === 'rod') { if (Math.abs(Math.sin((o.a - q.a) * D)) < 0.3 && Math.hypot(o.x - q.x, o.y - q.y) < 0.1) return true; continue; } if (cross(A, poly(o, rod ? 0.5 : 0.74))) return true; } return false; }
    // 離 (x,y) 最近又放得下的地方。skip：正在拖的那幾個
    find(q, x, y, max = 0.6, skip) { const C = []; for (let p = -1; p < this.list.length; p++) { if (p >= 0 && ((skip && skip.has(p)) || this.list[p] === q)) continue; this.edges(p).forEach((e, j) => { const ex = e[2] - e[0], ey = e[3] - e[1], L = ex * ex + ey * ey || 1, u0 = clamp(((x - e[0]) * ex + (y - e[1]) * ey) / L, 0, 1), n = Math.max(2, Math.ceil(Math.sqrt(L) / 0.05)); for (let k = -1; k <= n; k++) { const u = k < 0 ? u0 : k / n, d = Math.hypot(x - e[0] - ex * u, y - e[1] - ey * u) + (p < 0 ? 0 : 0.03); if (d < max) C.push([d, p, j, u]); } }); } C.sort((a, b) => a[0] - b[0]); const t = { k: q.k, a: q.a }; for (const [d, p, j, u] of C) { this.seat(t, p, j, u); if (!this.clash(t, skip)) return { d, p, j, u, name: t.on }; } return null; }
    add(k, f, a) { const q = { k, a: a === undefined ? G.PARTS[k].a0 : a, tie: this.ties(1) > 0 ? 1 : 0 }; this.seat(q, f.p, f.j, f.u); this.list.push(q); return this.list.length - 1; }
    // 父零件動了，上面的跟著
    follow(i, da = 0) { this.list.forEach((q, n) => { if (q.p === i) { q.a = norm(q.a + da); this.seat(q, i, q.j, q.u); this.follow(n, da); } }); }
    move(i, f) { this.seat(this.list[i], f.p, f.j, f.u); this.follow(i); }
    turn(i, a) { const q = this.list[i], da = a - q.a; q.a = norm(a); this.seat(q, q.p, q.j, q.u); this.follow(i, da); }
    tie(i, t) { if (this.list[i].tie !== t && this.ties(t) <= 0) return false; this.list[i].tie = t; return true; }
    remove(i) { const s = this.kids(i), m = new Map(); let n = 0; this.list.forEach((q, k) => { if (!s.has(k)) m.set(k, n++); }); this.list = this.list.filter((q, k) => !s.has(k)); for (const q of this.list) if (q.p >= 0) q.p = m.get(q.p); return s.size; }
    save() { return this.list.map((q) => [q.k, q.p, q.j, Math.round(q.u * 1000) / 1000, Math.round(q.a), q.tie]); }
    load(L) { this.list = []; for (const [k, p, j, u, a, t] of L) { if (!G.PARTS[k] || this.left(k) <= 0 || p >= this.list.length) continue; const E = this.edges(p); if (!E || !E[j]) continue; const q = { k, a, tie: t && this.ties(t) > 0 ? t : 0 }; this.seat(q, p, j, u); this.list.push(q); } }
    // 點到哪個零件（公尺）。m 是手指的寬容
    hit(x, y, m = 0.05) { let b = -1, bd = 1e9; this.list.forEach((q, i) => { const d = G.PARTS[q.k], dx = x - q.x, dy = y - q.y, c = Math.cos(q.a * D), s = Math.sin(q.a * D), lx = dx * c + dy * s, ly = -dx * s + dy * c, hx = d.kind === 'rod' ? d.len / 2 : d.kind === 'disc' ? d.r : d.hx, hy = d.free ? 0.25 : d.kind === 'rod' ? 0.05 : d.kind === 'disc' ? d.r : d.hy, o = Math.hypot(Math.max(0, Math.abs(lx) - hx), Math.max(0, Math.abs(ly) - hy)); if (o < m) { const w = o + Math.hypot(lx / hx, ly / hy) * 0.02; if (w < bd) { bd = w; b = i; } } }); return b; }
    // 起步和爬坡的時候，前輪會不會離地
    lift() { const M = G.mass(this.list, this.who); let F = G.BIKE.Fmax, T = 0, up = 0; for (const q of this.list) { const d = G.PARTS[q.k]; if (d.power) F *= d.power; if (d.thrust) { const c = Math.cos(q.a * D), s = Math.sin(q.a * D); T += (q.x + 0.62) * s * d.thrust - q.y * c * d.thrust; } if (d.up) T += (q.at[0] + 0.62) * d.up; } let sl = 0; for (const r of this.L.road || []) if (r[0] === 'up' && r[2] > 0) sl = Math.max(sl, (r[2] / r[1]) * 1.33); const g = 9.8, th = Math.atan(sl); up = Math.max(F, M.m * g * Math.sin(th)); const f = M.m * g * Math.cos(th) * (M.x + 0.62) - up * M.y - Math.max(0, -T) * 0 + T; return { M, front: f / (M.m * g * 1.24) }; }
  };
  const norm = (a) => { a = a % 360; return a > 180 ? a - 360 : a <= -180 ? a + 360 : a; };
})();
