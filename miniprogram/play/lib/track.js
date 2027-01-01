// ⚠️ 自动生成：从 public/js 复制过来，不要在这里改。改 public/js 里的原文件，再运行 scripts/sync-core.sh
// 从车后往前看的路（12-26）：花园摩托和极速赛车共用。只管路怎么弯、怎么起伏、怎么画、东西在路上哪儿；怎么打、怎么比在 moto.js / race.js
//   路是一节一节的（一节 200），首尾相连成一圈；x：0 路中间，-1 / 1 左右路边。每一节：y 多高、c 弯多急（正数往右）、d 路边的摆件、k 这一节特别的地面（ice / sand / bridge）、cut 旁边有近道（-1 左 / 1 右）
//   风景 PLACES：五个地方，白天夜里各一套颜色；图 track_far<n>[n]（远景 1500×500）、track_side<n>（4×2 个摆件）
import { gdPic } from './gd.js';
const { min, max, abs, floor, cos, sin, PI } = Math; export const SEG = 200; export const HALF = 820; const FAR = 150;
const P = (n, o) => ({ n, hor: 438, side: [[0, 800], [1, 430], [2, 420], [3, 560], [4, 270], [5, 520], [6, 340], [7, 330]], ...o });
const DAY = [
  P(1, { name: '花田', sky: '#2fa7fc', g: ['#7cc142', '#74b83c'], edge: ['#6aa832', '#5f9b2e'], road: ['#c99a62', '#c2925a'], rut: ['#b98850', '#b17f48'] }),
  P(2, { name: '海边', side: [[0, 780], [1, 560], [2, 900], [3, 820], [4, 330], [5, 480], [6, 460], [7, 330]], sky: '#0a9ffc', g: ['#fbdd78', '#f5d56c'], edge: ['#ecc75c', '#e2bb50'], road: ['#c9a878', '#c1a06f'], rut: ['#b89464', '#b08c5c'] }),
  P(3, { name: '沙漠', side: [[0, 620], [1, 980], [2, 430], [3, 520], [4, 380], [5, 400], [6, 430], [7, 330]], sky: '#fd9350', g: ['#f8c83a', '#f2bf30'], edge: ['#e0a52c', '#d49a24'], road: ['#c98f56', '#c1874e'], rut: ['#b57a42', '#ac723b'] }),
  P(4, { name: '雪山', side: [[0, 760], [1, 500], [2, 900], [3, 520], [4, 380], [5, 430], [6, 400], [7, 330]], sky: '#08a3fb', g: ['#f1f8fc', '#e3eff6'], edge: ['#cfe0ec', '#bcd2e2'], road: ['#a8b8c6', '#9fb0bf'], rut: ['#93a5b5', '#8a9cad'] }),
  P(5, { name: '夜城', side: [[2, 680], [0, 620], [1, 880], [3, 480], [4, 400], [5, 330], [6, 560], [7, 330]], sky: '#290377', g: ['#4b1886', '#441479'], edge: ['#7a45c4', '#5f32a0'], road: ['#4d4668', '#474061'], rut: ['#423b5a', '#3c3653'], dark: 1 }),
];
const NIGHT = [['#45a010', '#3f970e'], ['#e8c862', '#dfbe58'], ['#6c42aa', '#653ca0'], ['#a6d0f2', '#9ac6ea']]; // 夜里的地面，跟着画里的颜色
const dim = (c, f = 0.36, b = [4, 8, 30]) => { const v = [1, 3, 5].map((i, k) => Math.round(parseInt(c.slice(i, i + 2), 16) * f + b[k])); return `#${v.map((q) => min(255, q).toString(16).padStart(2, '0')).join('')}`; };
// 第几个地方：0～4 白天的五个，5～8 夜里的花田、海边、沙漠、雪山，9 怪物车队老家（夜城换成红的）
export function placeOf(i) {
  if (i < 5) return { ...DAY[i], far: `track_far${DAY[i].n}`, i }; if (i === 9) return { ...DAY[4], far: 'track_far5n', name: '车队老家', side: [[4, 480], [0, 620], [5, 420], [4, 380], [4, 400], [5, 330], [4, 360], [7, 330]], sky: '#500014', g: ['#7a0a20', '#70081c'], edge: ['#c4482c', '#8a2c20'], road: ['#55444c', '#4e3e46'], rut: ['#48383f', '#423239'], dark: 1, i };
  const d = DAY[i - 5]; return { ...d, name: `${d.name}夜路`, far: `track_far${d.n}n`, sky: '#011a72', g: NIGHT[i - 5], edge: d.edge.map((c) => dim(c, 0.5)), road: d.road.map((c) => dim(c, 0.42)), rut: d.rut.map((c) => dim(c, 0.42)), dark: 1, i };
}
export const placePics = (i) => { const p = placeOf(i); return [p.far, `track_side${p.n}`, 'track_item'].map((n) => `/sprites/play/${n}.webp`); };
// 赛道是柏油路、红白路肩、虚线
export const paved = (p) => ({ ...p, rut: null, edge: p.dark ? ['#c9c6d8', '#a8392c'] : ['#ffffff', '#e2553a'], road: p.dark ? ['#4a4c5c', '#454756'] : ['#7d8088', '#777a82'], dash: p.dark ? '#b8b4c8' : '#e9e4d2' });
const GROUND = { ice: { road: ['#bfe6f7', '#aedbf0'], edge: ['#e4f6fd', '#d2ecf7'] }, sand: { road: ['#dcae62', '#d4a456'], edge: ['#c8974a', '#be8d42'] }, bridge: { road: ['#a8703a', '#93602f'], edge: ['#6d4320', '#5f3a1b'], g: ['#2f6f96', '#2a678d'], bare: 1 } };
const ease = (a, b, u) => a + (b - a) * (0.5 - cos(u * PI) / 2);
export function makeRoad(K, o) {
  const s = []; let bgx = 0; const poly = (a, b, c, d, y1, y2, col) => { const { ctx } = K; ctx.fillStyle = col; ctx.beginPath(); ctx.moveTo(a, y1 + 0.9); ctx.lineTo(b, y1 + 0.9); ctx.lineTo(c, y2 - 0.8); ctx.lineTo(d, y2 - 0.8); ctx.fill(); };
  const T = {
    s, o, line: -9, v: null, bands: [], get len() { return s.length * SEG; },
    // n1 节慢慢弯进去、n2 节一直弯、n3 节直回来；c 弯多急，h 爬多高
    add(n1, n2, n3, c = 0, h = 0) { const y0 = s.length ? s[s.length - 1].y : 0; const N = n1 + n2 + n3; for (let i = 0; i < N; i++) s.push({ y: ease(y0, y0 + h, (i + 1) / N), c: i < n1 ? c * (i / n1) ** 2 : i < n1 + n2 ? c : ease(c, 0, (i - n1 - n2) / n3), d: [] }); return T; },
    at(z) { return s[((floor(z / SEG) % s.length) + s.length) % s.length]; },
    yAt(z) { const u = (((z % SEG) + SEG) % SEG) / SEG; const a = T.at(z - SEG).y; return a + (T.at(z).y - a) * u; },
    ground(from, to, k) { for (let i = floor(from / SEG); i < to / SEG; i++) { const g = s[((i % s.length) + s.length) % s.length]; g.k = k; if (GROUND[k]?.bare) g.d = []; } return T; },
    shortcut(from, to, side) { for (let i = floor(from / SEG); i < to / SEG; i++) { const g = s[i % s.length]; g.cut = side; g.d = g.d.filter((d) => Math.sign(d.x) !== side); } return T; },
    // 路边的摆件：every 几节一棵。第 0 样是大树，多放一点；第 5～7 样贴着路
    deco(R, every = 3) { s.forEach((g, i) => { if (i % every || GROUND[g.k]?.bare) return; for (const e of [-1, 1]) { const q = R() < 0.34 ? 0 : floor(R() * 8); const [n, w] = o.side[q]; const near = q > 3; if (g.cut === e) continue; g.d.push({ n, w, x: e * ((near ? 1.3 : 1.5) + R() * (near ? 0.4 : 2.4)) }); } }); return T; },
    view() { const L = K.land; const v = { hz: K.H * (L ? 0.44 : 0.36), foot: K.H * (L ? 0.88 : 0.74) }; v.f = L ? 470 : 372; v.pz = L ? 1250 : 1330; v.camH = ((v.foot - v.hz) * v.pz) / v.f; return v; },
    // 画一遍。pos 车在哪儿，px 偏左偏右；bands：铺在路上的色带 [{ x0, x1, z0, z1, col }]（Boss 要打哪儿）。things：[{ z 离我多远, x, w, n 图 或 cell [图名, 第几格, 列, 行], up 离地, flat 贴地（没影子、不立起来）, a, rot, flip, sx, after(x, y, 宽) }]
    draw(pos, px, things, dt, spd) {
      const { ctx } = K; const W = K.W; const H = K.H; const v = (T.v = T.view()); const cz = pos - v.pz; const base = floor(cz / SEG); const cy = T.yAt(pos) + v.camH; const camX = px * HALF * 0.86; const cx = W / 2; const part = ((cz % SEG) + SEG) % SEG;
      bgx += T.at(pos).c * spd * (min(40, dt) / 16) * 0.011; const tilt = max(-14, min(14, (T.yAt(pos + 3000) - T.yAt(pos)) * 0.02)); const bh = v.hz * (K.land ? 1.35 : 1.12) * 1.08; const i = K.img(`/sprites/play/${o.far}.webp`); const q = bh / 500; const bw = 1500 * q; const by = v.hz - o.hor * q + tilt;
      ctx.fillStyle = o.sky; ctx.fillRect(-20, -20, W + 40, v.hz + 60); if (K.st.ok(i)) { let x = -(((bgx % (bw * 2)) + bw * 2) % (bw * 2)); for (let k = 0; x < W + 20; k++, x += bw) if (x + bw > -20) { if (k % 2) { ctx.save(); ctx.translate(x + bw, by); ctx.scale(-1, 1); ctx.drawImage(i, 0, 0, bw + 1, bh); ctx.restore(); } else ctx.drawImage(i, x, by, bw + 1, bh); } }
      ctx.fillStyle = o.g[0]; ctx.fillRect(-20, v.hz + 16, W + 40, H - v.hz + 20);
      const Q = []; let x = 0; let dx = -T.at(cz).c * (part / SEG); let top = H + 30;
      for (let n = 0; n <= FAR; n++) { const z = (base + n) * SEG - cz; const sc = v.f / max(60, z); const g = T.at((base + n) * SEG + 1); Q.push({ s: sc, z, x: cx + (x - camX) * sc, y: v.hz + (cy - T.at((base + n - 1) * SEG + 1).y) * sc, g, k: base + n }); x += dx; dx += g.c; }
      const N = s.length;
      for (let n = 0; n < FAR; n++) {
        const a = Q[n]; const b = Q[n + 1]; a.top = top; if (b.z < 140 || b.y >= top || b.y >= a.y) continue; const odd = floor(a.k / 4) % 2; const w1 = HALF * a.s; const w2 = HALF * b.s; const y1 = min(a.y, H + 60) + 0.6; const idx = ((a.k % N) + N) % N; const G = GROUND[a.g.k]; const p2 = G ? { ...o, ...G, g: G.g || o.g } : o;
        ctx.fillStyle = p2.g[odd]; ctx.fillRect(-20, b.y - 0.8, W + 40, y1 - b.y + 0.8); if (a.g.cut) { const e = a.g.cut; poly(a.x + e * w1 * 1.34, a.x + e * w1 * 2.06, b.x + e * w2 * 2.06, b.x + e * w2 * 1.34, a.y, b.y, o.dark ? '#7a5a3c' : odd ? '#c2925a' : '#c99a62'); }
        poly(a.x - w1 * 1.13, a.x + w1 * 1.13, b.x + w2 * 1.13, b.x - w2 * 1.13, a.y, b.y, p2.edge[odd]); poly(a.x - w1, a.x + w1, b.x + w2, b.x - w2, a.y, b.y, p2.road[odd]);
        if (!G && o.dash && odd) for (const l of [-0.33, 0.33]) poly(a.x + (l - 0.014) * w1, a.x + (l + 0.014) * w1, b.x + (l + 0.014) * w2, b.x + (l - 0.014) * w2, a.y, b.y, o.dash);
        if (!G && o.rut) for (const l of [-0.62, -0.2, 0.2, 0.62]) poly(a.x + (l - 0.07) * w1, a.x + (l + 0.07) * w1, b.x + (l + 0.07) * w2, b.x + (l - 0.07) * w2, a.y, b.y, o.rut[odd]);
        for (const r of T.bands) { const z = a.z - v.pz; if (z > r.z0 && z < r.z1) poly(a.x + r.x0 * w1, a.x + r.x1 * w1, b.x + r.x1 * w2, b.x + r.x0 * w2, a.y, b.y, r.col); }
        if (idx === T.line || idx === T.line + 1) for (let c = 0; c < 10; c++) poly(a.x + (c / 5 - 1) * w1, a.x + ((c + 1) / 5 - 1) * w1, b.x + ((c + 1) / 5 - 1) * w2, b.x + (c / 5 - 1) * w2, a.y, b.y, (c + idx) % 2 ? '#fff' : '#3a2a1c');
        top = b.y;
      }
      // 夜里的车灯：一片暖光照在前面的路上（只提亮，不压暗）
      if (o.dark) { const g = ctx.createRadialGradient(cx, v.foot, 20, cx, v.foot - (v.foot - v.hz) * 0.45, (v.foot - v.hz) * 0.95); g.addColorStop(0, 'rgba(255,226,150,.5)'); g.addColorStop(1, 'rgba(255,226,150,0)'); ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(cx - 34, v.foot); ctx.lineTo(cx - W * 0.42, v.hz + (v.foot - v.hz) * 0.18); ctx.lineTo(cx + W * 0.42, v.hz + (v.foot - v.hz) * 0.18); ctx.lineTo(cx + 34, v.foot); ctx.fill(); }
      // 从远到近放东西；被前面的坡挡住的部分裁掉；夜里远处的先看不清，照到了才亮
      const bin = new Map(); for (const t of things) { const n = floor((t.z + v.pz + part) / SEG); if (n < 0 || n >= FAR) continue; (bin.get(n) || bin.set(n, []).get(n)).push(t); }
      const spr = (t, u, a, b, z) => { const sc = a.s + (b.s - a.s) * u; const w = t.w * sc; if (w < 1.5) return; const X = a.x + (b.x - a.x) * u + t.x * HALF * sc; const y0 = a.y + (b.y - a.y) * u; const Y = y0 - (t.up || 0) * sc; if (X < -w || X > W + w || Y - w * 1.6 > H) return; if (t.t) { t.t.sx = X; t.t.sy = Y; t.t.sw = w; } const cut = y0 > a.top + 1; if (cut) { ctx.save(); ctx.beginPath(); ctx.rect(-20, -20, W + 40, a.top + 20); ctx.clip(); }
        if (!t.d && !t.flat) { ctx.fillStyle = 'rgba(40,22,6,.22)'; ctx.beginPath(); ctx.ellipse(X, y0, w * 0.4, w * 0.09, 0, 0, 6.29); ctx.fill(); } const o2 = { foot: 1, rot: t.rot, a: (t.a ?? 1) * (o.dark && z > 2600 ? max(0.3, 1 - (z - 2600) / 5000) : 1), flip: t.flip, sx: t.sqx, sy: t.sqy }; t.under?.(X, Y, w); if (t.gd && gdPic(K, t.gd[0], t.gd[1], X, Y, w * t.gd[2], { face: t.gd[3] || 1, r: ((t.rot || 0) * 180 * (t.gd[3] || 1)) / 3.1416, a: o2.a, sx: t.sqx || 1, sy: t.sqy || 1 })) void 0; else if (t.cell) K.cell(t.cell[0], t.cell[1], t.cell[2], t.cell[3], X, Y, w, o2); else if (t.n) K.pic(t.n, X, Y, w, o2); t.after?.(X, Y, w); if (cut) ctx.restore(); };
      const side = `track_side${o.n}`; for (let n = FAR - 1; n >= 0; n--) { const a = Q[n]; const b = Q[n + 1]; if (b.z < 200) break; for (const d of a.g.d) spr({ cell: [side, d.n, 4, 2], w: d.w, x: d.x, d: 1 }, 0, a, b, a.z - v.pz); const l = bin.get(n); if (l) { l.sort((p, r) => (r.flat ? 1 : 0) - (p.flat ? 1 : 0) || r.z - p.z); for (const t of l) spr(t, ((t.z + part + SEG * 2 + v.pz) % SEG) / SEG, a, b, t.z); } }
    },
  };
  return T;
}
// 快的时候两边往后飞的线
export function speedLines(K, v, t, a = 0.5) { const { ctx } = K; ctx.strokeStyle = `rgba(255,255,255,${a})`; ctx.lineWidth = 2.5; for (let i = 0; i < 14; i++) { const g = (i / 14) * 6.28 + (t % 97) / 60; const r = K.W * 0.42 + ((t * 0.9 + i * 71) % (K.W * 0.4)); const x = K.W / 2; ctx.beginPath(); ctx.moveTo(x + cos(g) * r, v.hz + sin(g) * r); ctx.lineTo(x + cos(g) * (r + 46), v.hz + sin(g) * (r + 46)); ctx.stroke(); } }
export const ITEM = (n) => ['track_item', n, 5, 3];
