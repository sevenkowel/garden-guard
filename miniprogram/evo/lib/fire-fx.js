// ⚠️ 自动生成：从 public/js 复制过来，不要在这里改。改 public/js 里的原文件，再运行 scripts/sync-core.sh
// 万象进化的火（2027-01-02）：走过留下的火路、地上的火堆、抛出去的火球、炸开、怪身上的小火苗。只管画，烫到哪儿、烫多久都是 core.js 的规则
//   图由 scripts/ship-evofire.py 切：fr_fl 火苗（8 格一圈 × 5 种）、fr_sc 地上烧裂的痕（6 种，上排烧着、下排快灭）、fr_bu 炸开、fr_ba 火球、fr_sm 烟。后缀是颜色：_blue、_jade、_hot（大王的，更红）
//   先画所有的痕，再把所有火苗按远近一起画，所以连成一条，不是一团盖一团；火都画在怪、主角、红圈底下
const { min, max, floor, sin, cos, atan2, hypot, abs, PI } = Math; const TAU = PI * 2; const cl = (u) => max(0, min(1, u));
const FW = 112; const FH = 136; const SW = 220; const SH = 104; // 一格多大
export const fireImgs = (col = '') => ['fl', 'sc', 'bu', 'ba'].map((k) => `evo/fr_${k}${col && `_${col}`}`).concat('evo/fr_sm'); export const fireCol = (n) => (n === 5 ? 'blue' : n === 6 ? 'jade' : ''); // 5 号样子蓝火，6 号金绿火
const SPARK = { '': '#ffcf5a', blue: '#a9ecff', jade: '#e6f07a', hot: '#ff8a5a' };
export function makeFire({ c, img, ok }) {
  const im = (k, col) => { const a = col && img(`evo/fr_${k}_${col}`); if (a && ok(a)) return a; const b = img(`evo/fr_${k}`); return ok(b) ? b : null; }; // 这个颜色还没下到，先用橙的
  const one = (i, sx, sy, sw, sh, x, y, w, h, rot, a) => { c.save(); if (a < 1) c.globalAlpha *= a; c.translate(x, y); if (rot) c.rotate(rot); c.drawImage(i, sx, sy, sw, sh, -w / 2, -h / 2, w, h); c.restore(); };
  // 一朵火苗：(x, y) 是根，h 多高
  const lick = (i, kind, n, x, y, h, fl) => { const w = (h * FW) / FH; if (fl) { c.scale(-1, 1); c.drawImage(i, n * FW, kind * FH, FW, FH, -x - w / 2, y - h * 0.955, w, h); c.scale(-1, 1); } else c.drawImage(i, n * FW, kind * FH, FW, FH, x - w / 2, y - h * 0.955, w, h); };
  let recs = []; let stamp = 0; let last = null; const list = [];
  // 每一处火第一次画的时候定好：哪几朵、站哪儿、多高。一处一处都不一样，以后不变
  const born = (z, col, T) => { const hot = z.k === 'hot'; let s = (abs(floor(z.x * 13.7) * 31 + floor(z.y * 7.3) * 17 + recs.length * 101) % 2147483646) + 1; const r = () => (s = (s * 16807) % 2147483647) / 2147483647; r(); const way = z.way || hot; const p = way && last && last.z.k === z.k && T - last.at < 420 && hypot(z.x - last.z.x, z.y - last.z.y) < 110 ? last : null;
    const a = p ? atan2(z.y - p.z.y, z.x - p.z.x) : way ? 0 : (r() - 0.5) * 0.7; if (p) p.to = p.a0 == null ? a : mix(p.a0, a); const R = { z, col: hot ? 'hot' : col, at: T, a, a0: p ? a : null, to: a, way: !!way, p, sc: floor(r() * 6), fy: r() < 0.5 ? -1 : 1, L: [], end: 0, sm: r() < 0.6 ? 1 : 0, sp: r() }; const n = way ? 3 : 5; const gap = p ? hypot(z.x - p.z.x, z.y - p.z.y) : z.r; const t0 = r();
    for (let i = 0; i < n; i++) { let dx; let dy; if (way) { const u = ((i + 0.2 + r() * 0.6) / n - 0.5) * max(gap, z.r * 0.7); const v = (((i * 0.618 + t0) % 1) - 0.5) * 1.25 * z.r; dx = cos(a) * u - sin(a) * v; dy = sin(a) * u + cos(a) * v * 0.9; } else { const q = t0 * TAU + i * 1.57 + r() * 0.5; const d = i ? z.r * (0.5 + 0.22 * r()) : z.r * 0.1; dx = cos(q) * d; dy = sin(q) * d * 0.8; }
      const big = way ? r() : i ? 0.35 + r() * 0.45 : 0.95 + r() * 0.15; const k = big > 0.72 ? [0, 2, 4][floor(r() * 3)] : big < 0.3 ? [3, 1][floor(r() * 2)] : floor(r() * 5); R.L.push({ x: z.x + dx, y: z.y + dy + 5, k, h: (k === 3 ? 46 : 26 + (way ? 50 : 46) * big * big) * (0.8 + z.r / 200), n: floor(r() * 8), v: 72 + 26 * r(), fl: r() < 0.5, die: way ? 0.74 + 0.3 * r() : 0.78 + 0.26 * r(), up: r() * 0.12 }); }
    R.L[floor(r() * 2)].die = 1.06; /* 还会烫的时候，至少有一朵没灭 */ recs.push(R); last = R; return R; };
  const mix = (a, b) => { let d = b - a; while (d > PI) d -= TAU; while (d < -PI) d += TAU; return a + d / 2; };
  const AFTER = 0.9; // 灭了以后，红痕和烟再留一会儿（已经不烫了）
  const out = {
    clear() { recs = []; last = null; },
    // 地上所有的火：zones 这一局的地面东西，dt 毫秒，T 现在几毫秒，col 主角这会儿的火是什么颜色，me 主角在哪儿，see(x, y) 在不在屏幕里。画了回 true
    ground(zones, dt, T, col, see, me) {
      if (!recs.length && !zones.some((z) => z.k === 'burn' || z.k === 'hot')) return true; for (const q of new Set([...recs.map((R) => R.col), ...zones.map((z) => (z.k === 'hot' ? 'hot' : z.k === 'burn' ? col : null)).filter((q) => q != null)])) if (!im('fl', q) || !im('sc', q)) return false; /* 用到的颜色都下好了才画 */ stamp++;
      for (const z of zones) if ((z.k === 'burn' || z.k === 'hot') && z.t >= 0) { const R = z.fr || (z.fr = born(z, col, T)); R.on = stamp; }
      let gone = false; for (const R of recs) { if (R.on !== stamp) { if (!R.end && R.z.t < R.z.T - 0.05) { R.end = 9; } R.end += dt / 1000; if (R.end > AFTER) gone = true; } let d = R.to - R.a; while (d > PI) d -= TAU; while (d < -PI) d += TAU; R.a += d * min(1, dt / 90); } if (gone) recs = recs.filter((R) => R.end <= AFTER);
      const V = recs.filter((R) => see(R.z.x, R.z.y)); const many = V.length > 40 ? 2 : V.length > 26 ? 1 : 0; // 火太多时每处少一朵，地面才看得见
      for (const side of [0, 1]) { const S = V.filter((R) => (R.col === 'hot') === !!side); if (!S.length) continue; // 我放的先画，会烫到我的压在上面
        if (side) for (const [g, f] of [[2.5, '#ff4a30'], [0, '#82412f']]) { c.fillStyle = f; c.strokeStyle = f; for (const R of S) { const { z, p } = R; const al = (q) => (q.end ? 0 : min(1, (q.z.T - q.z.t) * 2, q.z.t * 8)); const a = al(R); if (!a) continue; c.globalAlpha = a; c.beginPath(); c.ellipse(z.x, z.y, z.r + g, z.r * 0.62 + g, 0, 0, 6.29); c.fill(); /* 圈就是真会烫到的那么大 */ const b = p ? min(a, al(p)) : 0; if (b) { c.save(); c.globalAlpha = b; c.scale(1, 0.62); c.lineWidth = z.r * 1.56 + g * 2; c.beginPath(); c.moveTo(p.z.x, p.z.y / 0.62); c.lineTo(z.x, z.y / 0.62); c.stroke(); c.restore(); } } c.globalAlpha = 1; } // 红边连成一圈：先画大一号的红，再画里面；两个圈中间的腰补一补，不然像一串珠子
        for (const R of S) { const { z } = R; const i = im('sc', R.col); const u = z.t / z.T; const cold = R.end ? 1 : cl((u - 0.55) / 0.45); const a = R.end ? 1 - R.end / AFTER : min(1, z.t * 7); const w = z.r * (R.way ? 2.7 : 2.5); const h = z.r * (R.way ? 1.9 : 1.75); c.save(); c.translate(z.x, z.y); c.rotate(R.a); c.scale(1, R.fy); if (cold < 1) { c.globalAlpha = a * (1 - cold * cold); c.drawImage(i, R.sc * SW, 0, SW, SH, -w / 2, -h / 2, w, h); } if (cold > 0) { c.globalAlpha = a * cold; c.drawImage(i, R.sc * SW, SH, SW, SH, -w / 2, -h / 2, w, h); } c.restore(); }
        list.length = 0; for (const R of S) { const { z } = R; const u = z.t / z.T; const n = max(2, R.L.length - many); for (let j = 0; j < n; j++) { const l = R.L[j]; const on = cl((z.t - l.up) / 0.16); const off = R.end ? cl(1 - R.end / 0.22) * 0.45 : 1; const t = cl((l.die - u) / 0.16); const k = on * (1 + 0.22 * sin(on * PI)) * (1 - 0.42 * u * u) * (R.end ? off : t) * (1 + 0.07 * sin(T / 90 + l.n)) * (1 - 0.62 * cl(1.8 - hypot(l.x - me.x, (l.y - me.y + 30) * 0.6) / 32)); /* 主角身后的火苗矮一点，脸看得清 */ if (k > 0.08) list.push(l, k, R); } }
        const ord = []; for (let q = 0; q < list.length; q += 3) ord.push(q); ord.sort((a, b) => list[a].y - list[b].y); for (const q of ord) { const l = list[q]; lick(im('fl', list[q + 2].col), l.k, (floor(T / l.v) + l.n) & 7, l.x, l.y, l.h * (0.35 + 0.65 * list[q + 1]) * min(1, list[q + 1] * 2.2), l.fl); }
        for (const R of S) { if (R.end) { const i = R.sm && R.end < 9 && img('evo/fr_sm'); if (i && ok(i)) { const u = R.end / AFTER; c.globalAlpha = 0.55 * (1 - u); c.drawImage(i, min(7, floor(u * 8)) * 72, 0, 72, 104, R.z.x - 15, R.z.y - 46 - 10 * u, 30, 43); } } else if (R.sp < 0.5) { const p = (T / (760 + 500 * R.sp) + R.sp * 7) % 1; c.globalAlpha = 1 - p * p; c.fillStyle = SPARK[R.col]; const d = 2.6 - 1.4 * p; c.fillRect(R.z.x + (R.sp - 0.25) * 90 + sin(p * 5 + R.sp * 20) * 7, R.z.y - 20 - p * 48, d, d); } } c.globalAlpha = 1;
      } return true; },
    // 抛出去的火球：从手里出去，划一道弧落到要炸的地方；落下的时刻还是规则定的那一刻
    path(z, g) { if (!z.o) z.o = [g.x + g.face * 20, g.y - 46]; const [ox, oy] = z.o; const u = cl(z.t / z.T); const dx = z.x - ox; const dy = z.y - 8 - oy; const H = 34 + hypot(dx, dy) * 0.24; return { x: ox + dx * u, y: oy + dy * u - 4 * H * u * (1 - u), a: atan2(dy - 4 * H * (1 - 2 * u), dx), u }; },
    ball(x, y, a, T, col, s = 1, k = 1) { const i = im('ba', col); if (!i) return false; k = max(0.22, k); const w = 104 * s; const h = (w * 56) / 176; c.save(); c.translate(x, y); c.rotate(a); if (cos(a) < 0) c.scale(1, -1); const n = (floor(T / 62) + floor(x / 50)) % 6; c.drawImage(i, ((n % 6) + 6) % 6 * 176, 0, 176, 56, -w * (0.84 * k), -h / 2, w * k, h); c.restore(); return true; },
    boom(f, u, a = 1) { const i = im('bu', f.col); if (!i) return; const n = u < 0.1 ? 0 : u < 0.26 ? 1 : u < 0.48 ? 2 : u < 0.68 ? 3 : u < 0.86 ? 4 : 5; const w = f.s * (0.94 + 0.16 * u); one(i, n * 200, 0, 200, 168, f.x, f.y, w, w * 0.84, 0, a * (u > 0.8 ? (1 - u) / 0.2 : 1)); },
    // 怪着火了：脚边一朵，身后一朵，不盖脸
    on(x, y, s, T, id, col, back) { const i = im('fl', col); if (!i) return false; const n = floor(T / 80) + id; if (back) lick(i, 4, n & 7, x + (id & 1 ? 1 : -1) * s * 0.3, y - s * 0.02, s * 0.62, id & 1); else lick(i, 1, (n + 3) & 7, x + (id & 1 ? -1 : 1) * s * 0.27, y + 3, s * 0.36, !(id & 1)); return true; },
  }; return out;
}
