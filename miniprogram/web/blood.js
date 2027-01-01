// ⚠️ 自动生成：从 public/js 复制过来，不要在这里改。改 public/js 里的原文件，再运行 scripts/sync-core.sh
import { document } from '../dom/globals.js';
// 血条「血管」（2027-01-01 主人选的）：两头圆的玻璃管、细银边，血在管子里流。雾海传说（主角、气槽、大王）和万象进化共用这一份，在主包里；只管画，不引别的文件
//   const B = makeBlood({ c, px: () => 一个单位几个像素, lite: () => 要不要省电 });   c 是画布的 2d
//   每帧：B.flow(q, 真的血量 0～1, 秒, 几管, 打倒了没有);   B.draw(x, y, 宽, 高, q, { col: 颜色 }) 或 { cols: [颜色…], n: 几管 }。q 是一个空对象，一根一个，换一局就换新的；draw 回现在第几管（0 就是流完了）
//   颜色 = [正中, 亮的纹路, 上下两边, 液面那道亮边]，或者写 TONE 里的名字。一管一管换颜色的，第 k 管用 cols[k % 个数]，几种颜色亮度要差不多
//   还能给：rim 外框颜色 { line 外面深色, hi mid lo 银边上中下, bg 空管子里 }；sh 护盾 0～1（外圈一层亮边，不盖在血上），shC 护盾颜色 '190,234,255'；glow { col, a } 整管盖一层别的颜色（快没血时一亮一亮）；shine 0～1 跑过去的一道光；idle 平时一秒淌多远
//   flow 管血面走到哪儿：真的血量立刻扣，画面上的血面匀着往下流；连着挨打只改要流到哪儿，不停、不跳。一下打掉很多管就流得快，最多约一秒追上
//   draw 管画：管子、纹路都先画好存着，一帧只贴几次。纹路跟着血面走的方向淌（掉血往回，长血往前），平时慢、挨打时快
//   lite（旧手机、一直跑不动、孩子选了简单光效）：纹路不动、液面不晃，血面照样匀着流
const { min, max, sin, PI, ceil, round, abs, exp } = Math; const cl = (v, a = 0, b = 1) => min(b, max(a, v)); const sm = (u) => { const t = cl(u); return t * t * (3 - 2 * t); };
// 颜色：[正中, 亮的纹路, 上下两边, 液面那道亮边]。大王五种颜色亮度调成差不多的：大招一下流掉十几管时只看得到颜色在走，不会一闪一闪
export const TONE = {
  hp: ['#cb2b31', '#f4787a', '#7a0e19', '#ffc0b4'], sh: ['#3b9dff', '#a8deff', '#1a5aa6', '#effaff'], low: ['#e2332c', '#ff9a8a', '#8e1212', '#ffd6cc'], mp: ['#2f7fdc', '#86c0ff', '#163f86', '#d2e8ff'], full: ['#d99a26', '#ffe28a', '#8a5a12', '#fff6d0'], fire: ['#e0601e', '#ffb45e', '#93260f', '#ffe2b0'], hot: ['#f08a2c', '#ffe2a0', '#b0381a', '#ffffff'],
  b0: ['#c8303f', '#f4848c', '#760f22', '#ffccd0'], b1: ['#bd5f1a', '#f4ab66', '#6f3208', '#ffe0ba'], b2: ['#7d4bd6', '#b99af4', '#44208c', '#e4d6ff'], b3: ['#2a76cc', '#80b8f6', '#143f80', '#cfe6ff'], b4: ['#258a4c', '#76d49a', '#0e4f2a', '#cdf6dc'],
};
export const BOSS5 = ['b0', 'b1', 'b2', 'b3', 'b4'];
const P = 240; /* 纹路多长一个来回 */ const PAD = 5; /* 管子外面留多少画银边、护盾 */ const DARK = 0.44; /* 底下那一管压暗多少 */

/** 血面往哪儿流。q 自己记着：v 现在画到哪（0～1），to 要去哪，s 多快；n 一共分几管；end 打倒了，快点流完 */
export function flow(q, to, dt, n = 1, end = false) {
  if (q.v == null) Object.assign(q, { v: to, to, s: 0, sp: 0, hot: 0, sl: 0, ph: 0, w: 0, dF: 0 });
  if (to !== q.to || (end && !q.end)) {
    const d = (to - q.v) * n; const T = end ? 0.34 : 0.38 + 0.3 * cl((abs(d) - 1) / 8); /* 一管以内约半秒，再多也在一秒左右追上 */
    if (to < q.to - 1e-5) { q.hot = 1; q.sl = min(1, q.sl + 0.35 + 0.4 * cl(abs(to - q.to) * n)); } q.sp = (d < 0) === (q.s < 0) ? max(q.sp, abs(d) / T) : abs(d) / T; q.to = to; q.end = end; }
  q.hot = max(0, q.hot - dt * 4); const d = (q.to - q.v) * n; const dir = d < 0 ? -1 : 1; const top = min(q.sp, abs(d) * 11 + (n > 1 ? 0.3 : 0.06)); /* 快到了慢慢停，不一下子刹住 */
  q.s += (dir * top - q.s) * (1 - exp(-dt * 20)); if (q.s * dir > top) q.s = dir * top; const go = q.s * dt; const was = q.v;
  if (abs(d) < 0.0006 * n || (go * dir >= abs(d) && dt > 0)) { q.v = q.to; q.s = 0; q.sp = 0; } else if (go * dir > 0) q.v += go / n;
  q.dF = (q.v - was) * n; /* 这一帧走了几管 */ const sp = dt > 0 ? abs(q.dF) / dt : 0; const wv = sp > 0.02 ? min(1, 0.3 + sp * 0.3) : 0; q.sl += (wv - q.sl) * (1 - exp(-dt * (wv > q.sl ? 14 : 2.6))); q.w += dt * (2.6 + 8 * q.sl); q.dt = dt; return q;
}

export const RIM = { line: 'rgba(16,13,20,.9)', hi: '#f2f5f9', mid: '#7f8798', lo: '#c9ced8', bg: '#1a141d' };
const make = (w, h) => { const e = document.createElement('canvas'); e.width = max(1, w); e.height = max(1, h); return [e, e.getContext('2d')]; };
export function makeBlood({ c, px = () => 2, lite = () => false, cvs = make }) {
  const col = (t) => (typeof t === 'string' ? TONE[t] : t) || TONE.hp;
  let bag = new Map(); let key = 0; let calls = 0; const pic = (id, w, h, draw) => { const k = px(); if (k !== key) { key = k; bag = new Map(); } let s = bag.get(id); if (!s) { const [cv, g] = cvs(ceil(w * k), ceil(h * k)); g.scale(k, k); draw(g); bag.set(id, (s = cv)); } return s; };
  const pipe = (g, x, y, w, h) => { const r = h / 2; g.beginPath(); g.moveTo(x + r, y); g.lineTo(x + w - r, y); g.arc(x + w - r, y + r, r, -PI / 2, PI / 2); g.lineTo(x + r, y + h); g.arc(x + r, y + r, r, PI / 2, PI * 1.5); g.closePath(); };
  // 管子：外面一道深色（雪地上也看得清），一圈细银边，里面是空的暗红黑
  const back = (w, h, K) => pic(`管${w}|${h}|${K === RIM ? '' : [K.line, K.hi, K.mid, K.lo, K.bg]}`, w + PAD * 2, h + PAD * 2, (g) => { g.translate(PAD, PAD); pipe(g, 0, 0, w, h); g.lineWidth = 5; g.strokeStyle = K.line; g.stroke(); const m = g.createLinearGradient(0, -1.5, 0, h + 1.5); for (const [u, k] of [[0, K.hi], [0.5, K.mid], [1, K.lo]]) m.addColorStop(u, k); g.lineWidth = 2.8; g.strokeStyle = m; g.stroke(); g.fillStyle = K.bg; g.fill(); g.save(); g.clip(); const q = g.createLinearGradient(0, 0, 0, h); q.addColorStop(0, 'rgba(0,0,0,.55)'); q.addColorStop(0.5, 'rgba(0,0,0,0)'); q.addColorStop(1, 'rgba(120,104,132,.3)'); g.fillStyle = q; g.fillRect(0, 0, w, h); g.restore(); });
  // 玻璃：上面短短一道反光，往右淡掉；贴着管壁压暗一圈，看得出是圆的。不画成一整条，免得又像盖了一条灰的
  const glass = (w, h) => pic(`玻璃${w}|${h}`, w + PAD * 2, h + PAD * 2, (g) => { g.translate(PAD, PAD); g.save(); pipe(g, 0, 0, w, h); g.clip(); pipe(g, 0, 0, w, h); g.lineWidth = h * 0.16; g.strokeStyle = 'rgba(20,4,12,.34)'; g.stroke(); const L = min(w * 0.42, 90); const q = g.createLinearGradient(h * 0.4, 0, h * 0.4 + L, 0); q.addColorStop(0, 'rgba(255,255,255,0)'); q.addColorStop(0.16, 'rgba(255,255,255,.5)'); q.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = q; g.beginPath(); g.ellipse(h * 0.4 + L / 2, h * 0.2, L / 2, h * 0.065, 0, 0, 7); g.fill(); g.restore(); });
  // 护盾：管子外圈一层淡淡的亮边，不盖在血上
  const ring = (w, h, C) => pic(`盾${w}|${h}|${C}`, w + PAD * 2, h + PAD * 2, (g) => { g.translate(PAD, PAD); pipe(g, -2.3, -2.3, w + 4.6, h + 4.6); g.lineWidth = 4.6; g.strokeStyle = `rgba(${C},.24)`; g.stroke(); g.lineWidth = 1.7; g.strokeStyle = `rgba(${C},.95)`; g.stroke(); });
  // 会淌的纹路：一长条，头尾接得上，比管子长一个来回。0 慢的那层（底色加宽的深浅），1 快的那层（细的亮丝、血里的小颗粒，透明的）
  const tid = (C, i, w, h) => `血${C[0]}${C[1]}${C[2]}${C[3]}${i}|${w}|${h}`; const tape = (C, i, w, h) => pic(tid(C, i, w, h), w + P, h, (g) => { const W = w + P; if (!i) { const q = g.createLinearGradient(0, 0, 0, h); q.addColorStop(0, C[2]); q.addColorStop(0.26, C[0]); q.addColorStop(0.62, C[0]); q.addColorStop(1, C[2]); g.fillStyle = q; g.fillRect(0, 0, W, h); }
    g.lineCap = 'butt'; const wave = (y, a, n, o, lw, col, al) => { g.beginPath(); for (let x = -4; x <= W + 4; x += 4) { const u = (x / P) * PI * 2; const Y = h * (y + a * sin(u * n + o) + a * 0.55 * sin(u * (n + 2) + o * 2.3)); if (x < 0) g.moveTo(x, Y); else g.lineTo(x, Y); } g.strokeStyle = col; g.globalAlpha = al; g.lineWidth = h * lw; g.stroke(); };
    if (!i) { wave(0.3, 0.09, 1, 0.4, 0.2, C[1], 0.3); wave(0.74, 0.08, 2, 1.7, 0.17, C[2], 0.5); wave(0.52, 0.12, 1, 3.3, 0.11, C[2], 0.34); wave(0.62, 0.1, 3, 5.1, 0.07, C[1], 0.34); } else { wave(0.4, 0.15, 2, 2.2, 0.06, C[1], 0.6); wave(0.68, 0.1, 1, 0.9, 0.05, C[3], 0.3); for (let k = 0; k < 15; k++) { const x0 = (k * 97 + 31) % P; const y = h * (0.2 + ((k * 29) % 61) / 100); const r = h * (0.055 + ((k * 13) % 5) * 0.012); g.globalAlpha = 0.34 + ((k * 7) % 4) * 0.1; g.fillStyle = k % 3 ? C[1] : C[3]; for (let x = x0 - P; x < W + P; x += P) { g.beginPath(); g.ellipse(x, y, r * 1.9, r, ((k % 5) - 2) * 0.22, 0, 7); g.fill(); } } } g.globalAlpha = 1; });
  const put = (cv, x, y, w, h) => { calls++; c.drawImage(cv, x, y, w, h); };
  // 贴一段纹路：从管子的 a 到 b，off 淌到哪儿了
  const lay = (t, i, x, y, w, h, off, a = 0, b = w) => { const cv = tape(t, i, w, h); const k = cv.width / (w + P); const o = ((off % P) + P) % P; a = max(0, a); b = min(w, b); if (b - a < 0.05) return; calls++; c.drawImage(cv, (o + a) * k, 0, (b - a) * k, cv.height, x + a, y, b - a, h); };
  const edge = (q, X, y, h, flat) => { const A = flat ? 0 : h * (0.045 + 0.15 * q.sl); const B = h * (0.1 + (flat ? 0 : 0.16 * q.sl)); const l = []; for (let i = -1; i <= 7; i++) { const u = i / 6; l.push([X + A * (sin(q.w + u * 4.2) + 0.55 * sin(q.w * 1.7 - u * 6.6)) + B * (u * 2 - 1) ** 2, y + u * h]); } return l; };
  const curve = (l) => { for (let i = 1; i < l.length - 1; i++) { const a = l[i]; const b = l[i + 1]; c.quadraticCurveTo(a[0], a[1], (a[0] + b[0]) / 2, (a[1] + b[1]) / 2); } };
  /** 画一根：(x, y) 是管子左上角，银边画在外面（四边各多 3 左右，有护盾多 5） */
  const draw = (x, y, w, h, q, o = {}) => {
    const k = px(); const K = o.rim ? { ...RIM, ...o.rim } : RIM; const flat = lite(); w = round(w); x = round(x * k) / k; y = round(y * k) / k; const W = w + PAD * 2; const H = h + PAD * 2; if (o.sh > 0.004) { const s = ring(w, h, o.shC || '190,234,255'); const u = (PAD + (w + PAD) * min(1, o.sh) - (o.sh >= 1 ? 0 : PAD)) / W; calls++; c.globalAlpha = o.shA ?? 1; c.drawImage(s, 0, 0, s.width * u, s.height, x - PAD, y - PAD, W * u, H); c.globalAlpha = 1; } put(back(w, h, K), x - PAD, y - PAD, W, H);
    const n = o.n || 1; const F = cl(q.v) * n; const N = F <= 0 ? 0 : max(1, ceil(F - 1e-6)); const v = N ? F - (N - 1) : 0; const at = (i) => col(o.cols ? o.cols[((i % o.cols.length) + o.cols.length) % o.cols.length] : o.col);
    q.ph += (q.dt || 0) * (o.idle ?? 13) - cl((q.dF || 0) * w, -7, 7) * 0.85; q.dt = 0; const ph = flat ? 0 : q.ph; const fast = abs(q.dF || 0); c.save(); pipe(c, x, y, w, h); c.clip();
    if (fast > 0.14 && o.cols) { /* 一帧流过去一小半管以上：把这一帧里走过的几步叠在一起，看得出颜色在往前淌，不会一闪一闪 */ const S = min(8, ceil(fast / 0.06)); for (let j = 0; j < S; j++) { const f = max(0, F - (q.dF * (j + 0.5)) / S); const m = max(1, ceil(f - 1e-6)); const X = (f - (m - 1)) * w; c.globalAlpha = 1 / (j + 1); if (m > 1) lay(at(m - 1), 0, x, y, w, h, ph, X, w); else { calls++; c.fillStyle = K.bg; c.fillRect(x + X, y, w - X, h); } if (f > 0) lay(at(m), 0, x, y, w, h, ph, 0, X); } c.globalAlpha = 1; } else if (N) {
      if (N > 1) { lay(at(N - 1), 0, x, y, w, h, ph * 0.5); c.fillStyle = `rgba(12,6,18,${DARK * sm(v / 0.22) * (1 - sm((fast - 0.05) / 0.09))})`; calls++; c.fillRect(x, y, w, h); } /* 上面这管快流完了，底下那管慢慢亮起来，换过去时不会忽然一亮 */
      const X = x + w * v + h * 0.5 * sm((v - 0.985) / 0.015) - h * 0.5 * (1 - sm(v / 0.02)); const l = edge(q, X, y, h, flat); const full = v > 0.9995; if (!full) { c.save(); c.beginPath(); c.moveTo(x - 9, l[0][1]); c.lineTo(l[0][0], l[0][1]); curve(l); c.lineTo(x - 9, l[l.length - 1][1]); c.closePath(); c.clip(); }
      lay(at(N), 0, x, y, w, h, ph); if (o.glow?.a > 0.01) { c.globalAlpha = o.glow.a; lay(col(o.glow.col), 0, x, y, w, h, ph); c.globalAlpha = 1; } if (!flat) lay(at(N), 1, x, y, w, h, ph * 1.75); if (o.shine != null) { const sx = x + w * o.shine; c.fillStyle = 'rgba(255,255,255,.5)'; c.beginPath(); c.moveTo(sx, y); c.lineTo(sx + h, y); c.lineTo(sx + h * 0.5, y + h); c.lineTo(sx - h * 0.5, y + h); c.fill(); }
      if (!full) { c.restore(); c.beginPath(); c.moveTo(l[0][0] - 1, l[0][1]); curve(l.map((p) => [p[0] - 1, p[1]])); c.strokeStyle = at(N)[3]; c.globalAlpha = (0.72 + 0.28 * q.sl) * (1 - 0.6 * sm((fast - 0.05) / 0.09)); c.lineWidth = 1.5 + q.sl * 0.9; c.stroke(); c.globalAlpha = 1; calls++; } }
    c.restore(); put(glass(w, h), x - PAD, y - PAD, W, H); return N;
  };
  return { draw, flow, /* 提前画好：一次一张，别挤在同一帧 */ warm(list, w, h) { w = round(w); for (const t of list) for (const i of lite() ? [0] : [0, 1]) if (key !== px() || !bag.has(tid(col(t), i, w, h))) { tape(col(t), i, w, h); return false; } return true; }, free() { bag = new Map(); }, get size() { let n = 0; for (const s of bag.values()) n += s.width * s.height * 4; return { n: bag.size, bytes: n }; }, get calls() { return calls; }, set calls(v) { calls = v; } };
}
