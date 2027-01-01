// ⚠️ 自动生成：从 public/js 复制过来，不要在这里改。改 public/js 里的原文件，再运行 scripts/sync-core.sh
// 枪手四把枪共用的小东西：弹壳、枪口的烟、打中的火星、怪往后顿一下、火光图（2027-01-01）。左轮在 rev-view.js，手炮、步枪、弩在 big-view.js
//   规矩（主人、协调者看过定的）：打中的火星往怪身后飞，主角这边最多一颗小的，而且不许盖到主角身上；没有紫色
const { sin, exp, tan, atan, atan2, min, max, PI, random } = Math; export const D = PI / 180; export const cl = (v, a = 0, b = 1) => max(a, min(b, v));
const CORE = [[97, 123, 0], [70, 124, 25], [30, 132, 19]]; const CW = 293; // 火光图每一格：火从哪一点喷出来、画歪了几度
// 打中的光亮在怪身上哪儿（和 core.js 的 hitFoe 同一个算法：胸口，躺着的贴地）。枪、火、子弹都朝这里
export const mark = (f, face) => ({ x: f.x - face * (f.w || 24) * 0.35, y: f.y + 6, z: f.z + min((f.h || 100) * 0.55, 90) * (f.st === 'down' ? 0.25 : 1) });
const DOWN = 12; const LINE = 16; const UP = 38; // 枪最多往下压几度（再多就像打地）、子弹那条线最多斜几度（还不够的，最后一小段往下落）、打半空的最多抬几度
export function makeBits(V) {
  const { c } = V; let sh = []; let sm = []; let hits = []; const h = () => V.g.h;
  const clip = () => { const x = V.sx(h().x) + h().face * 24; c.beginPath(); c.rect(h().face > 0 ? x : x - 3000, -2000, 3000, 6000); c.clip(); }; // 打中的火星不许盖到主角身上
  const B = {
    // 枪要抬（正）或压（负）几度，才对着这只怪的胸口。h0：枪端平时离地多高
    aim(f, h0) { const q = h(); const m = mark(f, q.face); return cl(atan2(V.sy(q.y, q.z + h0) - V.sy(m.y, m.z), max(60, (m.x - q.x) * q.face - 10)) / D, -DOWN, UP); },
    // 子弹走的路：从枪口（x, y, z）笔直到 m；太陡了就先斜着直飞、后半段落下去。l：穿过去以后最后一只；flat：前面没有怪时平着飞多远；T：飞到 m 要几秒（跟规则掉血同一刻）；v：穿过去以后多快
    line(x, y, z, { m, l, flat = 100, T, v = 1000, over = 0 }) { const F = h().face; const y0 = V.sy(y, z); const s1 = m ? max(1, (m.x - x) * F) : flat; const up = m ? cl(y0 - V.sy(m.y, m.z), -s1 * 0.56, s1) : 0; /* 贴得很近时落在胸口偏上一点，别让子弹拐着弯往下掉 */ const k = tan(cl(atan2(up, max(s1, 30)) / D, -LINE, UP) * D); const rest = up - k * s1; const far = l && (l.x - x) * F > s1 + 20 ? (l.x - x) * F : 0; const k2 = far ? (y0 - V.sy(l.y, l.z) - k * s1 - rest) / (far - s1) : k + (rest * 2) / (s1 * 0.6); const S = far || s1 + over; const T1 = max(0.016, T ?? s1 / v);
      const rise = (s) => { const u = min(1, s / s1); const g = u < 0.4 ? 0 : ((u - 0.4) / 0.6) ** 2; return k * min(s, s1) + rest * g + (s > s1 ? (s - s1) * k2 : 0); }; const top = atan(up < 0 ? 0.62 : 0.9); const turn = (s) => { const u = min(1, s / s1); const k1 = k + (u < 0.4 ? 0 : (rest * 2 * (u - 0.4)) / (0.36 * s1)); return cl(atan(k1 + (k2 - k1) * cl((s - s1) / 65, 0, 1)), -top, top); }; /* 穿过第一只以后 65 像素里慢慢转平，不一下掰过去 */
      return { a: -atan(k), S, s1, hit: !!m, T: T1 + (S - s1) / v, x, y, z, F, rise, turn, at(t) { const s = t < T1 ? (s1 * t) / T1 : min(S, s1 + (t - T1) * v); return { s, x: x + F * s, up: rise(s), a: -turn(s) }; } }; },
    clip, clear() { sh = []; sm = []; hits = []; }, get n() { return sh.length + sm.length + hits.length; },
    shell(x, y, z, dir, late = 0.05, s = 1) { sh.push({ t: -late, x, y, z, s, vx: -dir * (8 + random() * 46), vz: 70 + random() * 50, r: random() * 6 }); }, // 往下掉在身前，别从脸上飞过去
    smoke(at, d, k, late = 0.055) { sm.push({ t: -late, at, d, k, r: random() * 6 }); },
    star(x, y, z, dir, w, d, red) { hits.push({ star: 1, t: 0, d, x, y, z, w, dir, r: (random() - 0.5) * 0.4, red }); },
    spark(x, y, z, dir, n, k, cols) { for (let i = 0; i < n; i++) hits.push({ t: 0, d: 0.16 + random() * 0.16, x, y, z, vx: dir * (i ? 60 + random() * 320 : -50) * k, vz: (random() - 0.3) * 330 * k, w: 1.3 + random() * 1.3, c: cols[i % 3] }); },
    nud(f, dir, v) { const soft = f.k === 'boss' ? 0.3 : f.elite ? 0.6 : 1; const left = (f.nud || 0) * exp(-(V.RT - (f.nudT || 0)) * 15); f.nud = max(-24, min(24, left + dir * v * soft)); f.nudT = V.RT; },
    step(k, dt) { for (const s of sm) s.t += k; sm = sm.filter((s) => s.t < s.d);
      for (const s of sh) { s.t += k; if (s.t < 0) continue; s.vz -= 900 * k; s.x += s.vx * k; s.z += s.vz * k; s.r += (s.set ? 0 : 16) * k; if (s.z < 2) { s.z = 2; if (s.vz < -90) { s.vz *= -0.34; s.vx *= 0.5; } else { s.vz = s.vx = 0; s.set = 1; } } } sh = sh.filter((s) => s.t < 0.85); for (const p of hits) { p.t += max(k, dt * 0.4); if (!p.star) { p.x += p.vx * k; p.z += p.vz * k; p.vz -= 700 * k; } } hits = hits.filter((p) => p.t < p.d); },
    // 弹壳：黄铜小圆筒，深色边
    shells() { const X = V.sx; const Y = V.sy; for (const s of sh) { if (s.t < 0) continue; c.globalAlpha = cl((0.85 - s.t) / 0.25); c.save(); c.translate(X(s.x), Y(s.y, s.z)); c.rotate(s.set ? 0.1 : s.r); if (s.s !== 1) c.scale(s.s, s.s); c.fillStyle = '#3a2408'; c.fillRect(-4.2, -2.3, 8.4, 4.6); c.fillStyle = '#d99a34'; c.fillRect(-3.2, -1.4, 6.4, 2.8); c.fillStyle = '#ffe39a'; c.fillRect(-3.2, -1.3, 6.4, 0.9); c.restore(); } },
    // 烟：从枪口往上飘，跟着枪走一小会儿
    smokes() { const X = V.sx; const Y = V.sy; const F = h().face; for (const s of sm) { if (s.t < 0) continue; if (s.t < 0.09 || s.x === undefined) { const m = s.at(); if (!m) continue; s.x = h().x + m.x; s.z = h().z - m.y; s.y = h().y + 7; } const u = s.t / s.d; for (let i = 0; i < 3; i++) { const v = cl(u * 1.25 - i * 0.12); if (v <= 0) continue; const x = X(s.x) + F * (3 + 12 * v) + sin(s.r + i * 2 + v * 4) * 4 * v; const y = Y(s.y, s.z + 30 * v * s.k + i * 3); const r = (3.5 + 8.5 * v) * s.k; const G = c.createRadialGradient(x, y, 0, x, y, r); const a = 0.72 * (1 - v) ** 1.1; G.addColorStop(0, `rgba(238,236,230,${a})`); G.addColorStop(0.6, `rgba(168,166,168,${a * 0.75})`); G.addColorStop(1, 'rgba(120,120,128,0)'); c.globalAlpha = 1; c.fillStyle = G; c.beginPath(); c.arc(x, y, r, 0, 7); c.fill(); } } },
    cell(i, w, x, y, a, f, al) { const im = V.img('fx_muzzle'); if (!V.ok(im)) return; const [ox, oy, tl] = CORE[i]; const k = w / CW; c.save(); c.globalAlpha = al; c.translate(x, y); c.scale(f, 1); c.rotate(a + tl * D); c.drawImage(im, i * CW, 0, CW, im.height, -ox * k, -oy * k, w, im.height * k); c.restore(); },
    stars() { const X = V.sx; const Y = V.sy; c.save(); clip(); for (const p of hits) if (p.star) B.cell(p.t < p.d * 0.62 ? 0 : 2, p.w * (1 + 0.25 * (p.t / p.d)), X(p.x), Y(p.y, p.z), p.r, p.dir, 1); c.restore(); },
    sparks(edge = 'rgba(92,40,6,.7)') { const X = V.sx; const Y = V.sy; c.save(); clip(); c.lineCap = 'round'; for (const p of hits) if (!p.star) { const a = 1 - p.t / p.d; const x = X(p.x); const y = Y(p.y, p.z); c.globalAlpha = min(1, a * 1.6); c.strokeStyle = edge; c.lineWidth = p.w + 1.6; c.beginPath(); c.moveTo(x, y); c.lineTo(x - p.vx * 0.028, y + p.vz * 0.028); c.stroke(); c.strokeStyle = p.c; c.lineWidth = p.w; c.beginPath(); c.moveTo(x, y); c.lineTo(x - p.vx * 0.028, y + p.vz * 0.028); c.stroke(); } c.restore(); },
  }; return B;
}
