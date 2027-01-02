// ⚠️ 自动生成：从 public/js 复制过来，不要在这里改。改 public/js 里的原文件，再运行 scripts/sync-core.sh
// 剑客普攻重画的画面（2027-01-01 主人选了太刀「利落」那版）：站、跑、一套普攻。时间、伤害在 wk.js，图和曲线在 kat-art.js（scripts/kat/ship.py 出，别手改）
//   图里的人是空手的，手上是哪把剑由 wk-view.js 套上去，再盖一只手（h）；剑在身后的那几格写 b
//   姿势：一整套一条时间线，到第几毫秒用哪一格；两格之间照身子的曲线（盆骨、胸、头）把图一条一条挪过去，所以不是一格一格跳
//   刀光：照手和剑尖真的走过的地方现算，剑到哪儿光就到哪儿。深蓝外边 + 蓝 + 白芯，雪地和森林都看得清；身后那段画在人后面。按真的时间散，打中停顿时光继续收，不定住
//   停顿：人停在打中那格，往前再压一点、抖一下，身后的披风和头发还在飘
import { KAT } from './kat-art.js'; import { lowMem } from '../../web/platform.js'; import { cvs } from './rig.js';
const { sin, cos, exp, abs, min, max, PI, random, hypot, atan2 } = Math; const SC = 118 / 400; const SFX = lowMem ? '_s' : ''; const cl = (v, a, b) => max(a, min(b, v)); const mix = (a, b, u) => a + (b - a) * u;
// 哪种剑用哪一套
const OF = { kat: 'a', grt: 'g', mac: 'm', lit: 'l' }; export const katVer = (kind) => (KAT[OF[kind]] ? OF[kind] : '');
const MORE = (v, n) => (v === 'a' ? n : v + n); // 跑 r、跳和挨打闪身 x：太刀的就叫 r、x，别的剑前面带上自己的字母
export const katImg = (v) => (KAT[v] ? [v, MORE(v, 'r'), MORE(v, 'x')].filter((n) => KAT[n]).map((n) => `kt_${n}${SFX}`) : []);
// 停手不接了怎么收回来：[多少毫秒, 第几格]，最后回到站着。第四下自己带着收势，不用写
const RET = { a: [[[60, 6], [55, 5], [55, 4], [60, 28]], [[60, 12], [50, 26], [50, 27], [50, 28]], [[60, 18], [50, 17], [55, 16], [60, 28]]], g: [[[90, 9], [90, 27], [110, 28]], [[110, 17], [90, 28]]], m: [[[80, 5], [70, 27], [60, 28]], [[70, 11], [70, 27], [60, 28]], [[80, 20], [70, 27], [60, 28]]], l: [[[50, 6], [50, 13], [50, 22]], [[60, 12], [50, 22]]] };
const FROM = { a: [[34, 24]], g: [[30, 28]], m: [[14, 28]], l: [[12, 22]] }; // 一套接着一套打时，第一下从上一套的收势直接接过来（到第几毫秒为止还用哪一格），不回站姿
const ANG = { a: [-6, 10, -58, 42], g: [20, -8, 62], m: [34, 6, 24, 62], l: [-10, -38, 24] }; // 每一下砍过去的方向（度，往下是正的）：打中的光、怪歪向哪边照它
const POW = { a: [1, 1, 1.1, 1.5], g: [1.35, 1.4, 1.75], m: [1.2, 1.2, 1.25, 1.6], l: [0.75, 0.75, 1] }; // 打中的光多大、怪歪多少
export const katP = (f) => mk(f); const mk = (f) => ({ p: f.p, q: f.q, hq: f.h, c: f.c, z: [f.b ? -1 : 1, 0], K: 1, o: [0, 0], e: f.e, n: [...f.n, (atan2(f.t[1] - f.n[1], f.t[0] - f.n[0]) * 180) / PI], t: f.t });
const SETS = {}; const setOf = (n) => (SETS[n] ||= KAT[n] ? KAT[n].f.map(mk) : []); // 跑步六格；跳、挨打、闪身十八格
// 跳、挨打、打飞、闪身、后跳：这一刻用 x 里的第几格（-1 = 不归这里管，倒在地上、翻滚起身还是老的）
const stepX = (q) => { const { act: a, t, vz = 0, z = 0 } = q; switch (a) {
  case 'prej': return 0; case 'jump': return vz > 330 ? 1 : vz > 70 ? 2 : vz > -150 ? 3 : 4; case 'land': return abs(q.gx || 0) > 60 ? -1 : 5;
  case 'hurt': return t < 60 ? 6 : t < 180 ? 7 : 8; case 'float': return vz > 30 ? 9 : 10; case 'land2': return 11;
  case 'dodge': return t < 50 ? 12 : t < 265 ? 13 : 14; case 'back': return z > 2 ? 16 : t < 120 ? 15 : 17; case 'brake': return 14; default: return -1; } };
export function makeKat(V) {
  const Z0 = V.still ? 1 : lowMem ? 0.5 : 1; const { c } = V; let v = ''; let D = null; let P = []; let hold = 0; let ret = null; let end = 0; let rib = []; let last = null; let hits = []; let bits = []; let now = 0; let was = ''; let cur = null; let hop = 0; let px = null;
  const use = (k) => { if (k === v) return; v = k; D = KAT[k] || null; P = D ? D.f.map(mk) : []; rib = []; ret = null; };
  const pic = () => V.img(`kt_${v}${SFX}`);
  const at = (t) => { const f = D.f; let i = 0; while (i < f.length - 2 && t >= (f[i].at + f[i + 1].at) / 2) i++; return i; };
  const row = (t) => { const x = cl(t / 8, 0, D.c.length - 1.001); const i = x | 0; const a = D.c[i]; const b = D.c[i + 1]; return a.map((q, j) => mix(q, b[j], x - i)); };
  // 刀光一截一截记下来：每截是手、剑尖在哪儿（离脚底多远）、在身前还是身后、什么时候画出来的
  const emit = (t0, t1, dt) => { D.sw.forEach(([a, b], i) => { const w = D.w[i]; const x0 = max(a, t0); const x1 = min(b, t1); if (x1 <= x0) return; const p = rib[rib.length - 1]; const b0 = p && p.i === i ? p.b : now - dt - 0.03; /* 新的一截从上一截的「年纪」慢慢接过来：越靠剑越新越宽，中间没有台阶 */ for (let t = x0; t <= x1; t += 2) { const r = w[cl(Math.round((t - a) / 2), 0, w.length - 1)]; if (rib[rib.length - 1]?.r === r) continue; rib.push({ r, i, u: (t - a) / (b - a), b: mix(b0, now, (t - x0 + 2) / (x1 - x0 + 2)), s: p && p.i === i ? p.s : now }); } }); };
  // 先是一整片实心的白（剑糊成一片），马上收成绕着身子的一圈细亮线，由白变青变蓝，再散掉
  const LIFE = () => ({ g: 0.3, m: 0.2, l: 0.26 })[v] || 0.19; const WIDE = () => ({ g: 0.058, m: 0.05, l: 0.026 })[v] || 0.036;
  const COL = { g: ['#141a2e', '#6f86b4', '#c9d8ee', '#ffffff'], m: ['#3a1e06', '#e0932a', '#ffd98a', '#ffffff'], l: ['#101a66', '#3d6bff', '#8ff0ff', '#ffffff'] }; /* 巨剑钢灰、钝器琥珀、光剑亮青，和太刀的蓝分开 */
  const SK = [['#0b1c4a', 1, 0.92], ['#2b7ae4', 1, 1], ['#8fdcff', 0.78, 0.96], ['#ffffff', 0.56, 0.74]]; // 从外到里：颜色、多宽、活多久
  const STRS = { m: [[1.1, 2, 1, 1.05], [0.6, 0.6, 0.5, 0]], g: [[1.03, 1.3, 1, 0.72], [0.7, 0.6, 0.6, 0]], l: [[1.03, 0.7, 1, 0.34], [0.8, 0.35, 0.8, 0]] }; const STR = [[1.03, 1, 1, 0.8], [0.76, 0.42, 0.62, 0]]; // 两股：在剑身几成的地方、多粗、活多久、挥出那下铺多宽
  const newest = (i) => { for (let j = rib.length - 1; j >= 0; j--) if (rib[j].i === i) return rib[j].b; return 0; }; // 这一刀最新的那截是什么时候画的（身前身后分两段画，要看同一个）
  // 剑挥得快，两截之间隔二十来个像素，直着连有棱有角；剑尖贴地那几截是平的，也有拐角。左右各匀两截（两头不动，还接在剑尖上），再用弧线连
  const even = (l) => l.map((p, i) => { const b = min(2, i, l.length - 1 - i); if (!b) return p; let x = 0; let y = 0; for (let j = i - b; j <= i + b; j++) { x += l[j][0]; y += l[j][1]; } return [x / (b * 2 + 1), y / (b * 2 + 1)]; });
  const curve = (l, on) => { const n = l.length; if (on) c.lineTo(l[0][0], l[0][1]); else c.moveTo(l[0][0], l[0][1]); for (let i = 1; i < n - 1; i++) { const p = l[i]; const q = l[i + 1]; if (i === n - 2) c.quadraticCurveTo(p[0], p[1], q[0], q[1]); else c.quadraticCurveTo(p[0], p[1], (p[0] + q[0]) / 2, (p[1] + q[1]) / 2); } if (n === 2) c.lineTo(l[1][0], l[1][1]); };
  const band = (l, F, X, Y, lay, st) => { if (l.length < 8 || (st && !lay)) return; const [c0, wd, lf] = SK[lay]; const col = COL[v]?.[lay] || c0; const [kt, th, sl, fat] = (STRS[v] || STR)[st]; const L = LIFE() * sl * lf; const wide = WIDE(); const out = []; const inn = []; const O = lay === 0 ? 1.7 : 0; const n = l.length;
    const gone = cl((now - newest(l[0].i)) / 0.03, 0, 1); /* 剑离开多久了：一离开，两头都收成尖，外边那条线不动 */
    const Q = []; for (let i = 0; i < n; i++) { const q = l[i]; const a = now - q.b; const L1 = max(L * 0.55, L - 0.7 * (q.b - q.s)); /* 后画的那头不多留，整条一起细下去，不剩一小截 */ if (a >= L1) continue;
      const e = q.u > 0.45 ? 1 - gone * ((q.u - 0.45) / 0.55) ** 1.6 : 1; const f = exp(-((a / wide) ** 2.2)) * min(1, q.u * 5) * (1 - 0.55 * gone); const thin = 0.17 * th * (1 - (a / L1) ** 2) * min(1, 0.25 + q.u * 1.6); Q.push([q.r, max(fat * f, thin) * e, f]); }
    const sum = [[0, 0]]; for (const q of Q) { const z = sum[sum.length - 1]; sum.push([z[0] + q[1], z[1] + q[2]]); } const m = Q.length; // 左右各匀几截：粗细没有台阶
    for (let i = 0; i < m; i++) { const [r] = Q[i]; const b = min(9, i, m - 1 - i); const full = (sum[i + b + 1][0] - sum[i - b][0]) / (b * 2 + 1); const f = (sum[i + b + 1][1] - sum[i - b][1]) / (b * 2 + 1); const [hx, hy, tx, ty] = r; const dx = tx - hx; const dy = ty - hy; const len = hypot(dx, dy) || 1; const w = full * (lay === 2 ? mix(0.62, wd, cl(f / 0.3, 0, 1)) : wd); const mid = kt - full / 2; const k1 = mid + w / 2; const k0 = max(0.14, mid - w / 2); const o = O * min(1, (w * len) / 5); const ex = (dx / len) * o; const ey = (dy / len) * o; out.push([X + F * (hx + dx * k1 + ex), Y + hy + dy * k1 + ey]); inn.push([X + F * (hx + dx * k0 - ex), Y + hy + dy * k0 - ey]); }
    if (out.length < 2) return; c.fillStyle = col; c.beginPath(); curve(even(out), 0); curve(even(inn).reverse(), 1); c.closePath(); c.fill(); };
  const ribbon = (front) => { if (!rib.length) return; const h = V.g.h; const X = V.sx(h.x); const Y = V.sy(h.y, h.z) - (cur?.up || 0); const F = h.face; const runs = []; let r = null; for (const q of rib) { const f = q.r[4] > -6; if (f !== front) { if (r) { if (r[0].i === q.i) r.push(q); /* 上一刀的尾巴别连到下一刀 */ r = null; } continue; } if (!r || r[0].i !== q.i) runs.push((r = [])); r.push(q); } const dimmed = V.g.zones.length ? 0.6 : 1; c.save(); c.globalAlpha = dimmed; for (let t = 1; t >= 0; t--) for (let y = 0; y < 4; y++) for (const l of runs) band(l, F, X, Y, y, t); c.restore(); };
  // 打中：顺着砍的方向一道长口子 + 往外炸的尖角，深边、暖黄、白芯；再崩几粒碎屑
  const burst = (q) => { const u = q.t / q.d; const X = V.sx(q.x); const Y = V.sy(q.y, q.z); const s = q.s * (u < 0.25 ? 0.72 + u * 1.4 : 1.07 + 0.1 * u); const k = u < 0.4 ? 1 : 1 - (u - 0.4) / 0.6; c.save(); c.translate(X, Y); c.scale(q.f, 1); c.rotate((q.a * PI) / 180);
    const star = (R, th, col) => { c.fillStyle = col; c.beginPath(); for (let i = 0; i < q.n.length; i++) { const [a, l] = q.n[i]; const b = q.n[(i + 1) % q.n.length][0] + (i === q.n.length - 1 ? PI * 2 : 0); const e = R * l * (0.35 + 0.65 * k); c.lineTo(cos(a) * e * 1.25, sin(a) * e * 0.72); const m = (a + b) / 2; c.lineTo(cos(m) * th * 1.3 * k, sin(m) * th * k); } c.closePath(); c.fill(); }; const cut = (l, w, col) => { c.fillStyle = col; c.beginPath(); c.moveTo(-l, 0); c.quadraticCurveTo(0, -w, l * 1.15, 0); c.quadraticCurveTo(0, w, -l, 0); c.fill(); };
    star(46 * s + 4, 17 * s + 3, '#4a1c0c'); cut(78 * s + 6, (15 * s + 5) * k, '#4a1c0c'); star(46 * s, 17 * s, '#ffb02e'); cut(78 * s, 14 * s * k, '#ffd75e'); star(33 * s, 13 * s, '#fff3b8'); cut(68 * s, 8 * s * k, '#ffffff'); c.restore(); };
  const drawBits = () => { for (const q of bits) { const X = V.sx(q.x); const Y = V.sy(q.y, q.z); const a = atan2(-q.vz, q.vx); const l = q.l * (1 - (q.t / q.d) ** 2); c.save(); c.translate(X, Y); c.rotate(a); c.fillStyle = '#4a1c0c'; c.fillRect(-l - 0.9, -q.w - 0.9, l * 2 + 1.8, q.w * 2 + 1.8); c.fillStyle = q.c; c.fillRect(-l, -q.w, l * 2, q.w * 2); c.restore(); } };
  // 两格之间身子差多少：离脚底多高的那一条该挪几个像素
  const bend = (s) => { const a = row(D.f[s.i].at); const b = row(s.t); const K = [[0, 0, 0], [a[1], b[0] - a[0], b[1] - a[1]], [a[3], b[2] - a[2], b[3] - a[3]], [a[5] - 14, b[4] - a[4], b[5] - a[5]]].map(([y, x, z]) => [y / SC, cl(x, -9, 9) / SC, cl(z, -7, 7) / SC]); return (y) => { if (y >= 0) return [0, 0]; let i = 1; while (i < 3 && y < K[i][0]) i++; const u = cl((y - K[i - 1][0]) / (K[i][0] - K[i - 1][0] || -1), 0, 1); return [mix(K[i - 1][1], K[i][1], u), mix(K[i - 1][2], K[i][2], u)]; }; };
  const W = {
    on: (k) => { if (!KAT[k]) return false; use(k); return V.ok(pic()); }, get tv() { return cur?.tv; }, get hold() { return hold; }, clear() { rib = []; hits = []; bits = []; ret = null; last = null; },
    // 打中的星、碎屑、刀光自己走时间：每一帧都要叫，双刀开着、不归这里摆姿势时也一样，不然星会停在半空
    tick(dt) { now += dt; for (const x of hits) x.t += dt; hits = hits.filter((x) => x.t < x.d); for (const x of bits) { x.t += dt; x.x += x.vx * dt; x.z += x.vz * dt; x.vz -= 620 * dt; x.vx *= 1 - 2.5 * dt; } bits = bits.filter((x) => x.t < x.d); rib = rib.filter((x) => now - x.b < LIFE()); },
    // 这一刻站成什么样。返回 null = 这个动作不归这里管
    pose(q, dt) {
      const g = V.g; const atk = /^a[1-4]$/.test(q.act); const N = D.a.length; const i = atk ? +q.act[1] - 1 : -1; const idle = !q.act && abs(q.gx || 0) + abs(q.gy || 0) <= 60;
      hold = atk && g.hold > 0 ? hold + dt : 0; const mv = px === null ? 0 : abs(q.x - px); px = q.x; hop += ((atk && mv > 0.8 && q.z < 2 ? 1 : 0) - hop) * min(1, dt * 38); if (q.act !== was) { if (atk) { const A = D.a[i]; end = A[2] - A[0]; ret = null; last = null; W.loop = i === 0 && was === `a${N}`; } was = q.act; }
      if (atk) { const [s, hit, , ...h2] = D.a[i]; let t = s + q.t; if (hold && t >= hit) { /* 一下打中两次的，停在刚打中的那次 */ let w = hit; for (const x of h2) if (t >= x) w = x; t = min(t, w + 6); } const tail = i < N - 1 && q.t > end; if (tail) t = s + end - 1; let n = at(t); if (i === 0 && W.loop) for (const [m, f] of FROM[v]) if (q.t < m) { n = f; t = D.f[f].at; } { const to = hold > dt * 1.5 ? last ?? t : D.f[n].at; /* 刚打中的那一帧刀光也要跟到剑上 */ const fr = last ?? max(s, to - 24); if (to > fr) { emit(fr, to, dt || 0.016); last = to; } } if (tail) { ret ||= { i, t: 0 }; }
        return (cur = { i: n, t, tv: t, hold, up: hop * 4 }); }
      if (!idle) { ret = null; cur = null; return null; }
      if (ret) { ret.t += dt * 1000; let t = ret.t; for (const [m, f] of RET[v][ret.i]) { if (t < m) return (cur = { i: f, t: D.f[f].at, tv: D.f[f].at, hold: 0, up: 0, back: 1 }); t -= m; } ret = null; }
      if (was === 'a4x') was = ''; if (cur && cur.t > D.a[N - 1][1] && cur.t < D.end - 12 && (cur.fin || cur.t > D.a[N - 1][0])) { const t = cur.t + dt * 1000; return (cur = { i: at(t), t, tv: t, hold: 0, up: 0, fin: 1 }); }
      return (cur = { i: P.length - 1, t: D.end, tv: D.end, hold: 0, up: 0, idle: 1 });
    },
    P: (s) => (V.still ? V.still.P : s.k ? setOf(s.k)[s.i] : P[s.i]),
    // 跑到第几步、或者跳和挨打那几格；没有图就返回 null，还用老的
    more(q, step) { const has = (n) => setOf(n).length && V.ok(V.img(`kt_${n}${SFX}`)); const x = MORE(v, 'x'); const i = stepX(q); if (i >= 0 && has(x)) return { k: x, i }; const r = MORE(v, 'r'); if (abs(q.gx || 0) + abs(q.gy || 0) > 60 && (!q.act || q.act === 'land' || q.act === 'brake') && has(r)) return { k: r, i: step % 6, run: 1 }; return null; },
    pic: (s) => (s?.k ? V.img(`kt_${s.k}${SFX}`) : pic()),
    // 一条一条画：横着切成条，每条照这一刻身子的曲线挪一点；停顿时换成竖条，只让身后的披风、头发飘
    body(s, al, g = c) { const run = !!s.k; const q = W.P(s); const im = W.pic(s); const [sx, sy, sw, sh] = q.q; const [dx, dy, dw, dh] = q.p; g.globalAlpha = al; const kx = sw / dw; const ky = sh / dh; const Z = Z0; const one = (x, y, w, h, ox, oy, e = 1) => g.drawImage(im, (sx + (x - dx) * kx) * Z, (sy + (y - dy) * ky) * Z, w * kx * Z, h * ky * Z, x + ox, y + oy, w, h + e);
      if (run) { g.drawImage(im, sx * Z0, sy * Z0, sw * Z0, sh * Z0, dx, dy, dw, dh); return; }
      if (s.hold || s.idle || s.back) { const x1 = cl(-52, dx, dx + dw); const n = 6; const amp = s.hold ? 7 : 3.2; const w = (x1 - dx) / n; const bad = q.n[0] < -40; /* 手伸到身后时别把手也弄弯 */ if (w > 3 && !bad) { for (let i = 0; i < n; i++) { const d = (n - i - 0.5) / n; one(dx + i * w, dy, w + 0.6, dh, 0, amp * d * sin(now * (s.hold ? 46 : 7) + i * 0.9), 0); } one(x1, dy, dx + dw - x1, dh, 0, 0, 0); } else g.drawImage(im, sx * Z, sy * Z, sw * Z, sh * Z, dx, dy, dw, dh); return; }
      const off = bend(s);
      const n = 14; const hh = dh / n; for (let i = 0; i < n; i++) { const y = dy + i * hh; const o0 = off(y); const o1 = off(y + hh); const h2 = hh + o1[1] - o0[1]; g.save(); g.transform(1, 0, (o1[0] - o0[0]) / hh, h2 / hh, o0[0] - ((o1[0] - o0[0]) / hh) * y, y + o0[1] - (h2 / hh) * y); one(dx, y, dw, min(hh + 1.2, dy + dh - y), 0, 0, 0); g.restore(); } },
    // 套上去的剑、盖在剑上的手跟着身子一起挪
    off: (s, y) => (s.k || s.hold || s.idle || s.back ? [0, 0] : bend(s)(y)),
    hand(s, al, g = c) { const a = W.P(s).hq; const q = W.P(s); if (!a) return; const [x, y] = W.off(s, q.n[1]); g.globalAlpha = al; g.drawImage(W.pic(s), a[0] * Z0, a[1] * Z0, a[2] * Z0, a[3] * Z0, a[4] + x, a[5] + y, a[6], a[7]); },
    under() { ribbon(false); },
    mid() { ribbon(true); }, over() { c.globalAlpha = 1; /* 别用上一笔剩下的浓淡 */ for (const q of hits) burst(q); drawBits(); },
    hit(e) { const q = V.g.h; const i = +q.act[1] - 1; const a = ANG[v][i]; const w = POW[v][i]; const n = []; const N = 9; for (let j = 0; j < N; j++) n.push([((j + (random() - 0.5) * 0.7) / N) * PI * 2, 0.55 + random() * 0.6]); hits.push({ x: q.x + q.face * max(i === D.a.length - 1 ? 102 : 74, (e.x - q.x) * q.face + 10), /* 怪贴得再近，光也不盖住自己的脸 */ y: e.y + 10, z: e.z, a, f: q.face, s: 0.46 * w * (e.crit ? 1.12 : 1), t: 0, d: 0.13 + 0.02 * w, n }); if (hits.length > 6) hits.shift();
      const m = Math.round(4 + 3 * w); for (let j = 0; j < m; j++) { const r = ((a + (random() - 0.5) * 80) * PI) / 180; const sp = (180 + random() * 300) * w; bits.push({ x: e.x, y: e.y + 11, z: e.z, vx: q.face * cos(r) * sp, vz: -sin(r) * sp + 60, t: 0, d: 0.2 + random() * 0.2, l: 2.5 + random() * 5 * w, w: 0.6 + random() * 0.6, c: random() < 0.5 ? '#fff6cf' : '#ffc23e' }); } if (bits.length > 60) bits.splice(0, bits.length - 60);
      if (e.f && !e.big) e.f.katLean = { t: 0, a: q.face * (i === D.a.length - 1 ? 15 : 9 + 3 * (w - 1)) * (a < -40 ? 1.15 : 1), w }; },
    press: (s) => (s.hold ? [2.2 * (1 - exp(-s.hold * 40)) + 1.1 * sin(now * 88) * exp(-s.hold * 14), 0.9 * sin(now * 71) * exp(-s.hold * 14)] : [0, 0]),
  };
  return W;
}
