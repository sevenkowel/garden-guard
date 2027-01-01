// ⚠️ 自动生成：从 public/js 复制过来，不要在这里改。改 public/js 里的原文件，再运行 scripts/sync-core.sh
// 雾海传说：弑王套装背后的国王（01-01 主人从两种里选的：身后站着一个国王的虚影）
//   位置只跟着人的脚走，跟称号、名字、头抬多高都没关系，所以不会跳、不会挪。全部画在人、镇上的人、牌子后面
//   国王是十一张画好的姿势（scripts/ship-dunking.py 切，位置在 king-art.js）：呼吸、转身、挥剑、举剑，两张之间化过去，不拿一张图硬晃。朝左是翻过来的，中间一定经过正面那张，所以不像纸片翻面
//   挥剑、举剑只是好看，不打怪、不动规则
import { ART } from './king-art.js';
const { sin, cos, PI, min, max, abs, exp, ceil } = Math; const cl = (u, a = 0, b = 1) => max(a, min(b, u)); const mix = (a, b, u) => a + (b - a) * u; const io = (u) => { u = cl(u); return u * u * (3 - 2 * u); };
const S = 39 / ART.cw; // 国王多大：冠尖离脚底 212（人高 118），下巴在 162，称号牌子在 123～165，所以脸和王冠一直露在牌子上面
// 换到这一张要化多久（秒）
const FADE = { i0: 0.9, i1: 0.9, i2: 0.9, t1: 0.1, t0: 0.1, wind: 0.11, cut: 0.045, low: 0.07, back: 0.09, lift: 0.14, high: 0.12 };
const CALM = ['i0', 'i1', 'i0', 'i2']; // 一口气：平、吸、平、呼
export function makeKing({ c, pic, bin, cvs }) {
  let T = 0; let cur = null; let from = null; let u = 1; let dur = 1; let F = 1; let F1 = 1; let turnT = -1; let act = ''; let at = 0; let more = false; let calm = 0; let dx = 0; let dy = 0; let off = null; let eye = 0; let lastA = '';
  const go = (n, f) => { if (cur && cur[0] === n && cur[1] === f) return; from = u > 0.5 || !from ? cur : from; cur = [n, f]; u = from ? 0 : 1; dur = FADE[n] || 0.2; if (calm < 0.5 && n[0] === 'i') dur = 0.22; /* 收招回来快一点，平常呼吸才慢慢化 */ };
  // 现在该是哪一张：举剑 > 挥剑 > 转身 > 呼吸
  const think = (dt, v) => {
    if (v.act && v.act !== lastA) { if (v.act[0] === 'R') { act = 'raise'; at = 0; } else if (act !== 'raise') { if (act === 'cut' && at > 0.1) more = true; else if (act !== 'cut') { act = 'cut'; at = 0; more = false; } } } lastA = v.act || ''; at += dt;
    if (v.face !== F1 && act !== 'raise') { F1 = v.face; turnT = 0; if (act === 'cut' && at < 0.17) act = ''; }
    if (turnT >= 0) { turnT += dt; if (turnT > 0.44) { turnT = -1; } else if (!act) { const k = turnT / 0.11; F = k < 2 ? -F1 : F1; calm = 0; return go(k < 1 || k >= 3 ? 't1' : 't0', k < 1 ? -F1 : F1); } } F = F1;
    if (act === 'raise') { calm = 0; const n = at < 0.16 ? 'lift' : at < 1.05 ? 'high' : at < 1.25 ? 'lift' : ''; if (n) return go(n, F); act = ''; }
    if (act === 'cut') { calm = 0; if (at >= 0.5 && more) { more = false; at = 0.1; } const n = at < 0.15 ? 'wind' : at < 0.22 ? 'cut' : at < 0.38 ? 'low' : at < 0.56 ? 'back' : ''; if (n) return go(n, F); act = ''; }
    calm += dt; go(CALM[(calm / 1.25 | 0) % 4], F);
  };
  // 每个姿势先缩到正好的大小、脚底淡掉，存成一张小图（pose）；以后都是原样搬，不再每帧缩大图。最多到原图那么细，平板上再大也不更清楚
  //   只有一张、眼睛没亮：直接盖到画面上。两张化着过去、眼睛亮着：在一块小画板上拼好再盖，所以中间不会忽然变淡，浓淡也只有一个数。画板没变就不重拼
  //   简单版（旧手机、跑不动）：小图细六成，眼睛不闪，出招一张换一张不化；呼吸中间只化 2 档，每档拼好存着，以后每帧只盖一张
  const PAD = 1; const fit = (n, Z) => { const P = ART.P[n]; const im = P && pic(ART.img[P[0]]); if (!im) return null; const k = `k_${n}`; let q = bin.get(k); if (q?.Z === Z) return q; const s = S * Z; const l = ceil(P[5] * s) + PAD; const r = ceil((P[3] - P[5]) * s) + PAD; const h = ceil(P[6] * s) + PAD; q = cvs(l + r, h); const g = q[1]; g.setTransform(s, 0, 0, s, l, h); g.drawImage(im, P[1], P[2], P[3], P[4], -P[5], -P[6], P[3], P[4]); g.setTransform(1, 0, 0, 1, 0, 0); g.globalCompositeOperation = 'destination-out'; const gd = g.createLinearGradient(0, h - 62 * Z, 0, h - 2 * Z); gd.addColorStop(0, 'rgba(0,0,0,0)'); gd.addColorStop(1, '#000'); g.fillStyle = gd; g.fillRect(0, h - 62 * Z, l + r, 62 * Z + 1); Object.assign(q, { Z, l, r, h }); bin.set(k, q); return q; };
  // 眼睛的光：一小张，用的时候再定多亮
  const glow = (Z) => { let q = bin.get('k_eye'); if (q?.Z === Z) return q; const r = 4.6 * Z; const n = ceil(r) + 1; q = cvs(n * 2, n * 2); const gd = q[1].createRadialGradient(n, n, 0, n, n, r); gd.addColorStop(0, '#fff'); gd.addColorStop(0.3, 'rgba(226,190,255,.75)'); gd.addColorStop(1, 'rgba(170,90,255,0)'); q[1].fillStyle = gd; q[1].fillRect(0, 0, n * 2, n * 2); Object.assign(q, { Z, n }); bin.set('k_eye', q); return q; };
  // 空白的地方不搬：每个姿势 16 格一段记着左右各到哪儿（ART.B），两张拼一起就取宽的，再并成最多 8 条，回答 [[下边, 上边, 左, 右]…]（离脚底几格，朝右时）。算一次就记着
  const strips = new Map(); const bands = (a, fa, b, fb) => { const k = a + fa + b + fb; let l = strips.get(k); if (l) return l; const at = (n, f, j) => { const q = ART.B[n][j]; return !q || q[0] === q[1] ? null : f > 0 ? q : [-q[1], -q[0]]; }; l = []; for (let j = 0; j < max(ART.B[a].length, ART.B[b].length); j++) { const p = at(a, fa, j); const q = at(b, fb, j); if (!p && !q) continue; const e = p && q ? [min(p[0], q[0]), max(p[1], q[1])] : p || q; l.push([j * 16, j * 16 + 16, ...e]); }
    const join = (p, q) => [p[0], q[1], min(p[2], q[2]), max(p[3], q[3])]; const size = (p) => (p[1] - p[0]) * (p[3] - p[2]); while (l.length > 8) { let n = 0; let v = 1e9; for (let i = 1; i < l.length; i++) { const d = size(join(l[i - 1], l[i])) - size(l[i - 1]) - size(l[i]); if (d < v) { v = d; n = i; } } l.splice(n - 1, 2, join(l[n - 1], l[n])); } strips.set(k, l); return l; };
  // 一条在小图里是哪一块（整像素）
  const cut = (q, [lo, hi, x0, x1], f, Z) => { const y0 = max(0, q.h - Math.round(hi * Z)); const y1 = q.h - Math.round(lo * Z); const a = f > 0 ? x0 : -x1; const b = f > 0 ? x1 : -x0; const l = max(0, Math.floor(q.l + a * Z)); return [l, y0, min(q.l + q.r, ceil(q.l + b * Z)) - l, y1 - y0]; };
  // 拼好的一张：l r h 是脚底离左边、右边、上边多远。name 一样就用同一块画板，大小不够才换
  const mixed = (name, key, A, fa, B, fb, w, ey, E, Z, bs) => {
    const side = (q, f) => (f > 0 ? [q.l, q.r] : [q.r, q.l]); const [al, ar] = side(A, fa); const [bl, br] = side(B, fb); const l = max(al, bl); const r = max(ar, br); const h = max(A.h, B.h); let q = bin.get(name); if (q && q.key === key) return q; if (!q || q[0].width < l + r || q[0].height < h) { q = cvs(max(l + r, q?.[0].width || 0), max(h, q?.[0].height || 0)); bin.set(name, q); }
    const g = q[1]; g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1; for (const o of q.used || []) g.clearRect(...o); Object.assign(q, { key, l, r, h }); q.used = bs.map((o) => cut(q, o, 1, Z));
    const lay = (p, f, a) => { g.globalAlpha = a; if (f < 0) g.setTransform(-1, 0, 0, 1, l * 2, 0); for (const [x, y, w9, h9] of q.used) { /* 两张小图脚底对脚底，差的都是整像素 */ const X = f > 0 ? x : l * 2 - x - w9; const sx = X - l + p.l; const sy = y - h + p.h; const x0 = max(0, sx); const y0 = max(0, sy); const W = min(p.l + p.r, sx + w9) - x0; const H = min(p.h, sy + h9) - y0; if (W > 0 && H > 0) g.drawImage(p[0], x0, y0, W, H, X + x0 - sx, y + y0 - sy, W, H); } if (f < 0) g.setTransform(1, 0, 0, 1, 0, 0); };
    if (w < 1) lay(A, fa, 1 - w); g.globalCompositeOperation = 'lighter'; lay(B, fb, w); if (ey > 0) { const e = glow(Z); g.globalAlpha = ey; for (const [ex, yy] of E) g.drawImage(e[0], l + fb * ex * S * Z - e.n, h + yy * S * Z - e.n); } return q;
  };
  // 盖到画面上：一条一条盖。条和条的接缝要正好落在屏幕的整像素上，不然会露一道细线；斜着的、问不出来的（老微信）就整张盖
  const show = (q, f, Z, x, y, k, a, bs) => { c.save(); c.translate(x, y); let m = c.getTransform?.(); const t = !m ? 0 : abs(m.b) + abs(m.c) < 1e-6 ? m.d : abs(m.a) + abs(m.d) < 1e-6 ? m.c : 0; const O = m ? (m.d === t ? m.f : m.e) : 0;
    if (t && abs(abs(t) * k - Z) < 0.002) { /* 小图和屏幕一样细：挪到整像素上（最多挪半个像素），原样搬最快也最清楚 */ const X = Math.round(m.e) - m.e; const Y = Math.round(m.f) - m.f; if (m.d === t) c.translate(X / m.a, Y / m.d); else c.translate(Y / m.b, X / m.c); m = 0; }
    c.scale(f * k, k); c.globalAlpha *= a; if (!t) c.drawImage(q[0], 0, 0, q.l + q.r, q.h, -q.l / Z, -q.h / Z, (q.l + q.r) / Z, q.h / Z); else for (const o of bs) { const [sx, sy, w, h] = cut(q, o, 1, Z); const row = (v) => (m ? (Math.round(O + t * k * v) - O) / (t * k) : v); const y0 = row((sy - q.h) / Z); const y1 = row((sy + h - q.h) / Z); const s0 = max(0, y0 * Z + q.h); const s1 = min(q.h, y1 * Z + q.h); c.drawImage(q[0], sx, s0, w, s1 - s0, (sx - q.l) / Z, y0, w / Z, y1 - y0); } c.restore(); };
  const paint = (Z0, lite, x, y, k, a) => {
    const Z = min(Z0, 1 / S) * (lite ? 0.6 : 1); const [n, F9] = cur; const B = fit(n, Z); if (!B) return; const one = (q, [n9, f]) => show(q, f, Z, x, y, k, a, bands(n9, 1, n9, 1)); const still = /^i/.test(n) && /^i/.test(from?.[0] || 'i'); let w = from ? io(u) : 1; w = lite ? (still ? Math.round(w * 3) / 3 : 1) : Math.round(w * 32) / 32; const ey = lite ? 0 : Math.round(eye * 20) / 20; const E = ey > 0.02 ? ART.P[n][7] : null; const A = w < 1 ? fit(from[0], Z) : B; if (!A) w = 1; if (w === 0 && !E) return one(A, from); if (w === 1 && !E) return one(B, cur);
    if (lite && from[1] === F9) { /* 平着 → 吸气的一半，和吸气 → 平着的一半是同一张 */ const up = from[0] < n; const [p, r, v] = up ? [from[0], n, w] : [n, from[0], 1 - w]; const bs = bands(p, 1, r, 1); return show(mixed(`k_${p}${r}${v.toFixed(2)}`, Z, fit(p, Z), 1, fit(r, Z), 1, v, 0, null, Z, bs), F9, Z, x, y, k, a, bs); }
    const g = w < 1 ? from : cur; const f = g[1] === F9 ? F9 : 1; /* 两张朝同一边：画板上都朝右，盖的时候再翻 */ const fa = g[1] * f; const fb = F9 * f; const bs = bands(g[0], fa, n, fb); const is = (r) => r.test(n) || r.test(g[0]); show(mixed(is(/^(li|hi)/) ? 'k_mix3' : is(/^[^it]/) ? 'k_mix2' : 'k_mix', `${g}|${cur}|${w}|${ey}|${Z}`, A || B, fa, B, fb, w, E ? ey : 0, E, Z, bs), f, Z, x, y, k, a, bs);
  };
  const step = (dt, v) => { T += dt; u = min(1, u + dt / dur); think(dt, v); const e = 1 - exp(-dt * 16); const tx = act === 'cut' ? (at < 0.15 ? -5 : at < 0.38 ? 9 : 3) : 0; dx += (tx * F - dx) * e; off = off == null ? -7 * F : off + cl(-7 * F - off, -dt * 46, dt * 46); /* 站在人身后一点：转身时慢慢换到另一边，不一下子跳过去 */ dy += ((act === 'raise' && at < 1.1 ? 12 : 0) - dy) * e; const b = (T % 4.6) / 0.9; const e0 = act ? 0.95 : b < 1 ? sin(PI * b) * 0.9 : 0; eye += (e0 - eye) * (1 - exp(-dt * 12)); };
  // 背包、结算里地方窄，称号牌子一直全亮：国王小一点、站高一点，脸还是在牌子上面。戴不戴称号都一样。回答 [多大, 抬多高, 往右让多少]
  //   结算：左上角写着「打赢了谁」。名字长的会伸到王冠底下，国王就往右让到一个字都碰不到（o.hall 是 [大字到哪儿, 小字到哪儿]；冠半宽 21、肩半宽 54）。字是定的，所以站好以后不会挪
  const fitIn = (o) => { if (o.room) return [0.6, 160 * (o.tall || 1) - 97, 0]; if (!o.hall) return [1, 0, 0]; const [t, s] = o.hall; const z = 0.8; const x = o.x - 7 * o.k; return [z, 57, max(0, t + 7 - (x - 21 * z * o.k), s + 6 - (x - 54 * z * o.k)) / o.k]; }; let pos = null;
  return {
    king(dt, v, o, k, Z, a) { step(dt, v); pos = null; if (!cur || a < 0.01) return; const [z, up, rt] = fitIn(o); pos = { x: o.x + (dx + off + rt) * k, y: o.y - o.z * 0.9 + (dy - up) * k, z: k * z, a }; paint(Z * z, o.lite, pos.x, pos.y, k * z, a); },
    get see() { return { cur, from, u, act, F, dx, dy, pos }; }, // 自测用：pos 是国王脚底在哪儿、多大、多浓；冠尖在上面 212 × z，下巴在 162 × z
  };
}
