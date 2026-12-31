// ⚠️ 自动生成：从 public/js 复制过来，不要在这里改。改 public/js 里的原文件，再运行 scripts/sync-core.sh
import { document } from '../../dom/globals.js';
// 雾海传说：套装展示（12-31，主人看过样片定的「流光」）。背包格子外面绕着转的光、人物脚下的光环、背后的虚影，都从这里画
//   用法：view.js 建一个 makeAura，交给镇上和各页（K.aura）。画人之前叫 bag / town / fight / res，画完人叫一声 over(哪儿)（转到身前的小东西）
//   别人的地方不管：武器外面一圈光是强化的（rig.js 的 GLOW），头顶的牌子是称号的（wear.js）；这里只管脚下和背后，都画在人和牌子后面
//   由淡变实（主人 12-31 定稿）：走着就看得到，停下来慢慢变实再淡回去；打怪淡一档也看得到，怪抬手、红圈到脚边再让一让；放大招时全收，打赢大王完整亮一次。红圈、大王的格子画在它上面。只下身上这一套的图，换下来的过一会儿放掉。旧手机（lowMem）和跑不动时用简单的：光环照转，不飘小东西，虚影只轻轻动
//   图是黑底换透明的发光画（scripts/ship-dunaura.py 出）：光环是正上方看的圆，现转、现压扁；虚影每一帧现弯，不是几张图换来换去
import { SUITS, LOOK, auraImgs } from './aura-rule.js'; import { PARTS } from './aura-art.js'; import { auraOn } from '../../web/sound.js'; import { lowMem } from '../../web/platform.js';
const { sin, cos, PI, min, max, abs, hypot, round, ceil, floor, exp } = Math; const cl = (u, a = 0, b = 1) => max(a, min(b, u)); const mix = (a, b, u) => a + (b - a) * u; const io = (u) => { u = cl(u); return u * u * (3 - 2 * u); }; const eo = (u) => 1 - (1 - cl(u)) ** 3; const back = (u) => { u = cl(u) - 1; return 1 + 2.2 * u * u * u + 1.2 * u * u; };
const rgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16)); const lite = (h, u) => rgb(h).map((v) => round(mix(v, 255, u))).join(','); const base = (h) => rgb(h).join(',');
const cvs = (w, h) => { const c = document.createElement('canvas'); c.width = max(1, ceil(w)); c.height = max(1, ceil(h)); return [c, c.getContext('2d')]; };
// ---------- 背包格子外面转的光：一道光绕着走，集齐了是两道 ----------
const PAD = 11; const OUT = 2.6; const R0 = 7; // 光走在格子外面 2.6，不碰品质的线、+N、图标
const makeSlots = (c) => {
  let T = 0; const buf = new Map(); const st = {}; const paths = new Map();
  const path = (z) => { let p = paths.get(z); if (p) return p; const a = z + OUT * 2; const seg = a - 2 * R0; const arc = (PI * R0) / 2; const L = (seg + arc) * 4; const side = (k, d) => { const q = [[R0 + d, 0], [a, R0 + d], [a - R0 - d, a], [0, a - R0 - d]][k]; return [q[0] - OUT, q[1] - OUT]; }; const ctr = (k) => { const o = [[a - R0, R0], [a - R0, a - R0], [R0, a - R0], [R0, R0]][k]; return [o[0] - OUT, o[1] - OUT]; }; const turn = (k, d) => { const A = -PI / 2 + (k * PI) / 2 + d / R0; const o = ctr(k); return [o[0] + cos(A) * R0, o[1] + sin(A) * R0]; };
    // 四条直边、四个圆角，各画一笔，接缝看不出来
    p = { L, parts(from, to, f) { let d0 = floor(from / L) * L; for (let i = 0; i < 24 && d0 < to; i++) { const k = floor((i % 8) / 2); const bow = i % 2; const len = bow ? arc : seg; const u0 = max(from, d0) - d0; const u1 = min(to, d0 + len) - d0; if (u1 - u0 > 0.01) f(d0 + u0, d0 + u1, bow ? turn(k, u0) : side(k, u0), bow ? turn(k, u1) : side(k, u1), (g) => { g.beginPath(); if (bow) g.arc(...ctr(k), R0, -PI / 2 + (k * PI) / 2 + u0 / R0, -PI / 2 + (k * PI) / 2 + u1 / R0); else { g.moveTo(...side(k, u0)); g.lineTo(...side(k, u1)); } }); d0 += len; } },
      at(s) { let d = (((s % 1) + 1) % 1) * L; for (let k = 0; k < 4; k++) { if (d < seg) return side(k, d); d -= seg; if (d < arc) return turn(k, d); d -= arc; } return side(0, 0); } }; paths.set(z, p); return p; };
  const comet = (g, P, s, len, c1, a, c2) => { const h = ((((s % 1) + 1) % 1) + 1) * P.L; const n = len * P.L; g.lineCap = 'butt'; for (const [lw, al, li] of [[8, 0.12, 0], [5.4, 0.2, 0.05], [3.2, 0.5, 0.2], [1.7, 1, 0.65]]) P.parts(h - n, h, (d0, d1, p, q, go) => { const gd = g.createLinearGradient(p[0], p[1], q[0], q[1]); for (let i = 0; i <= 4; i++) { const u = cl((d0 + ((d1 - d0) * i) / 4 - h + n) / n); gd.addColorStop(i / 4, `rgba(${lite(c2 && u < 0.45 ? c2 : c1, li * (0.35 + 0.65 * u))},${al * u ** 1.6 * a})`); } g.strokeStyle = gd; g.lineWidth = lw; go(g); g.stroke(); }); const [x, y] = P.at(s); const gd = g.createRadialGradient(x, y, 0, x, y, 6.5); gd.addColorStop(0, `rgba(255,255,255,${0.95 * a})`); gd.addColorStop(0.3, `rgba(${lite(c1, 0.6)},${0.75 * a})`); gd.addColorStop(1, `rgba(${base(c1)},0)`); g.fillStyle = gd; g.fillRect(x - 7, y - 7, 14, 14); };
  const box = (g, x, y, w, r) => { g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + w, r); g.arcTo(x + w, y + w, x, y + w, r); g.arcTo(x, y + w, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); }; const line = (g, z, col, a, lw) => { box(g, -OUT, -OUT, z + OUT * 2, R0); g.strokeStyle = `rgba(${col},${a})`; g.lineWidth = lw; g.stroke(); };
  return {
    // list：[{ x, y, z, s 哪一套 }]，cnt：{ 哪一套: 穿了几件 }。一套每帧只画一次，再贴到它的每一格
    draw(list, cnt, dt, px) {
      T += dt; const by = {}; for (const q of list) if (SUITS[q.s] && cnt[q.s] >= 2) (by[q.s] ||= []).push(q); let k = 0;
      for (const s in by) {
        const S = SUITS[s]; const n = min(cnt[s], S.of); const full = n >= S.of; const m = st[s] || (st[s] = { n, f: 9, on: 0 }); if (m.n !== n) { if (n > m.n) m.f = full ? 0 : 0.35; m.n = n; } m.f += dt; m.on = min(1, m.on + dt * 3); const v = (full ? 1 : 0.8 + 0.14 * ((n - 2) / max(1, S.of - 2))) * m.on; /* 件数越多越亮 */ const z = by[s][0].z; const P = path(z); const ph = k++ * 0.31;
        const N = ceil((z + PAD * 2) * px); let b = buf.get(s); if (!b || b[0].width !== N) buf.set(s, b = cvs(N, N)); const g = b[1]; g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, N, N); g.setTransform(px, 0, 0, px, PAD * px, PAD * px);
        line(g, z, base(S.c), 0.55 * v, 1.5); if (S.c2) { g.save(); g.beginPath(); g.rect(-PAD, -PAD, PAD + z / 2, z + PAD * 2); g.clip(); line(g, z, base(S.c2), 0.75 * v, 1.6); g.restore(); } const u = T / 2.5 + ph; const len = full ? 0.36 : 0.26 + 0.05 * n; comet(g, P, u, len, S.c, v, full ? null : S.c2); if (full) comet(g, P, u + 0.5, len, S.c2 || S.c, v);
        if (m.f < 0.75) { const f = m.f / 0.75; line(g, z, lite(S.c, 0.75), (1 - f) ** 1.5, 1.5 + 1.8 * (1 - f)); line(g, z, lite(S.c, 0.35), 0.4 * (1 - f) ** 1.5, 6); }
        const o = z + PAD * 2; for (const q of by[s]) { c.drawImage(b[0], q.x - PAD, q.y - PAD, o, o); if (full && m.f < 0.6) { /* 集齐那一下：每件往外推一圈光 */ const f = m.f / 0.6; const e = 9 * eo(f); box(c, q.x - e, q.y - e, z + e * 2, 8 + e * 0.6); c.strokeStyle = `rgba(${lite(S.c, 0.4)},${0.8 * (1 - f)})`; c.lineWidth = 2.2 * (1 - f) + 0.4; c.stroke(); } }
      } for (const s in st) if (!by[s]) delete st[s];
    }, drop() { for (const b of buf.values()) b[0].width = 1; buf.clear(); }, bytes() { let n = 0; for (const b of buf.values()) n += b[0].width ** 2 * 4; return n; },
  };
};
// ---------- 人物身上 ----------
const FLAT = 0.31; // 从斜上方看，圆压成多扁
const makeBody = ({ c, img, ok }) => {
  let T = 0; let id = null; let q = null; let aR = 0; let aP = 0; let open = 0; let ph = 0; let turn = 1; let away = 0; let wside = 1; let cr = 1; let tilt = 0; let flare = 0; let fl = 0; let lv = 0; let rest = 0; let lx = null; let sw0 = 0; let wx = null; let wy = 0; let upK = 0; let pK = null; /* 带着小狐狸：它就跟在身后，占着腿那么高。背后的虚影往上让，0～1 */ let bkK = 0; let seat = null; let go0 = -1; let war = 0; let o = null; let L = null; const pre = new Map(); const off = new Map();
  const pic = (n) => { const i = img(n); return ok(i) ? i : null; }; const wipe = () => { for (const a of pre.values()) a.width = 1; pre.clear(); for (const a of off.values()) a[0].width = 1; off.clear(); };
  // 图先缩到正好的大小存着，弯的时候一列一列原样搬，不糊、不出缝
  const fit = (n, w, Z) => { const im = pic(n); if (!im) return null; const W = round(w * Z); const k = `${n}|${W}`; let a = pre.get(k); if (!a) { const H = round((W * im.height) / im.width); const [cv, g] = cvs(W, H); g.imageSmoothingQuality = 'high'; g.drawImage(im, 0, 0, W, H); pre.set(k, a = cv); if (pre.size > 4) { const f = pre.keys().next().value; pre.get(f).width = 1; pre.delete(f); } } return a; };
  const buf = (k, w, h) => { let b = off.get(k); if (!b || b[0].width !== w || b[0].height !== h) off.set(k, b = cvs(w, h)); b[1].clearRect(0, 0, w, h); return b; };
  const bit = (i, x, y, z, a, rot = 0, sx = 1) => { const im = pic(`sa_bit_${id}`); if (!im || a < 0.02) return; const n = im.height; c.save(); c.globalAlpha *= cl(a); c.translate(x, y); if (rot) c.rotate(rot); if (sx !== 1) c.scale(sx, 1); c.drawImage(im, i * n, 0, n, n, -z / 2, -z / 2, z, z); c.restore(); };
  const spot = (x, y, r, col, a) => { const gd = c.createRadialGradient(x, y, 0, x, y, r); gd.addColorStop(0, `rgba(${lite(col, 0.5)},${0.8 * a})`); gd.addColorStop(0.35, `rgba(${base(col)},${0.34 * a})`); gd.addColorStop(1, `rgba(${base(col)},0)`); c.fillStyle = gd; c.fillRect(x - r, y - r, r * 2, r * 2); };
  // 小东西：转到身后的先画，转到身前的后画；身前的只到膝盖那么高，不挡脸
  //   每种一个动法：给第 i 个、走到第几成 v，回答 [绕到哪个角度, 多高, 第几格, 转多少, 压多窄, 多大, 多亮, 离中间多远]
  const LIFE = { leaf: [3.6, 0.7], bubble: [3.6, 0.7], fly: [6.5, 1], fall: [4.6, 0.8], puff: [7, 1.1], star: [1.9, 0.35], mote: [3.4, 0.6], hop: [6.4, 0.9], sway: [6.2, 0.8], pole: [2.6, 0.5], snow: [5.2, 0.8], spark: [1.5, 0.35], shard: [7.4, 1], petal: [4.4, 0.7], bell: [8, 0] };
  const MOVE = {
    leaf: (i, v, s, a0, H) => [a0 + v * 2.6, v * H, i % 3, sin(T * 1.6 + s) * 0.8 + (a0 + v * 2.6) * 0.5, 0.5 + 0.5 * abs(cos(T * 1.9 + s)), 1, 1, 0.92 - 0.12 * v],
    bubble: (i, v, s, a0, H) => [a0 + v * 2.6 + sin(T * 2.4 + s) * 0.05, v * H, i % 3, 0, 1, [1, 0.74, 0.5][i % 3] * (0.8 + 0.3 * v), 1, 0.92 - 0.12 * v],
    fall: (i, v, s, a0, H) => { const D = i % 3 === 2; /* 树脂珠子贴着地亮一亮，叶子和翅果打着转落下来 */ return D ? [a0 + v * 0.9, 5 + 5 * sin(PI * v), 2, 0, 1, 0.8 + 0.12 * sin(T * 2 + s), 0.9, 0.9] : [a0 + v * 1.8 + 0.22 * sin(T * 1.7 + s), (1 - v) * H * 0.9, i % 3, i % 3 ? T * 3.4 + s : 0.9 * sin(T * 1.7 + s), 0.45 + 0.55 * abs(cos(T * 1.5 + s)), 1, 1, 0.8 + 0.12 * v]; },
    puff: (i, v, s, a0, H, fr) => [a0 + v * 2.2, 5 + (fr ? 3 : 16) * (0.5 + 0.5 * sin(T * 0.7 + s)), i % 3, 0.05 * sin(T + s), 1, 0.85 + 0.2 * sin(PI * v), 0.75, 0.98],
    star: (i, v, s, a0, H) => [a0 + v * 1.1, (1 - v) ** 1.25 * H * 1.05, i % 3, v * 2.2, 1, 1.1 - 0.35 * v, 1, 0.62 + 0.34 * v],
    mote: (i, v, s, a0, H) => [a0, v * H * 0.85, i % 3, i % 3 ? 0 : T * 0.9, 1, 0.75 + 0.35 * abs(sin(T * 2.2 + s)), 0.9, 0.9],
    hop: (i, v, s, a0) => { const b = abs(sin(T * 2.5 + s)); return [a0 + v * 2.4, 4 + 21 * b, i % 3, 0, 1 + 0.16 * (1 - b) ** 4, [1.15, 0.85, 0.62][i % 3], 1, 0.9]; },
    sway: (i, v, s, a0) => [a0 + v * 1.9, 7 + 7 * sin(T * 1.3 + s), i % 3, 0.5 * sin(T * 1.8 + s), 1, 1, 1, 0.94],
    pole: (i, v, s, a0, H) => { const hot = i % 2; /* 右边火往上蹿，左边冰往下落 */ const e = hot ? 0.75 * sin(s * 3.1) : PI + 0.75 * sin(s * 2.3); return hot ? [e + 0.15 * sin(T * 3 + s), v * H, 1 + (i % 4 === 3 ? 1 : 0), 0.2 * sin(T * 6 + s), 1, (1.05 - 0.55 * v) * (0.9 + 0.1 * sin(T * 11 + s)), 1, 0.9 - 0.18 * v] : [e, (1 - v) * H * 0.9, 0, 0.35 * sin(T * 1.1 + s), 1, 0.8 + (i % 3) * 0.12, 1, 0.78 + 0.14 * v]; },
    snow: (i, v, s, a0, H) => [a0 + v * 0.7 + 0.16 * sin(T * 1.1 + s), (1 - v) * H * 1.1, i % 3, T * (i % 2 ? 0.7 : -0.6) + s, 1, [1.05, 0.8, 0.62][i % 3], 1, 0.62 + 0.3 * ((i * 0.37) % 1)],
    spark: (i, v, s, a0, H) => { const r = i % 3 === 1; /* 石头渣蹦起来又掉回去，火星一直往上窜 */ return r ? [a0 + v * 0.5, 74 * v * (1 - v), 1, T * 4 + s, 1, 0.75, 1, 0.84 + 0.12 * v] : [a0 + 0.3 * sin(T * 2.6 + s) * v, v ** 0.8 * H, i % 3, 0.25 * sin(T * 5 + s), 1, (1 - 0.6 * v) * (0.85 + 0.15 * sin(T * 13 + s * 5)), 1, 0.86 - 0.2 * v]; },
    shard: (i, v, s, a0, H, fr) => [a0 + v * 2, (fr ? 8 : 26) + 6 * sin(T * 1.2 + s), i % 3, s + 0.35 * sin(T * 0.8 + s), 1, 1, 0.95, 0.96],
    petal: (i, v, s, a0, H) => [a0 + v * 3.1, (1 - v) * H * 0.95, i % 3, T * 1.3 + s, 0.35 + 0.65 * abs(cos(T * 2.1 + s)), 1, 1, 0.7 + 0.24 * v],
    bell: (i, v, s, a0) => { const w = sin(T * 3.2 + s); return [(i / 3) * 2 * PI + T * 0.34, 12 + 3 * sin(T * 1.1 + s), 1 + round(w * 1.15), w * 0.16, 1, 1, 1, 0.95]; },
  };
  const bits = (front, k) => {
    if (!L || o.lite || aR < 0.03) return; const N = L.n; const f = MOVE[L.bit]; const [D0, D1] = LIFE[L.bit]; const R1 = (L.ring / 2) * (o.rk || k);
    for (let i = 0; i < N; i++) {
      const s = i * 2.399; const D = D0 + (i % 3) * D1; const w = T / D + i / N; const v = w % 1; const a1 = s + floor(w) * 1.7;
      if (!f) { /* 萤火虫：自己一亮一亮，翅膀一直扇 */ const a0 = a1 + v * 4.2; const d = sin(a0); if (d > 0 !== front) continue; const X = o.x + cos(a0) * R1 * (0.86 + 0.16 * sin(T * 0.9 + s)); const Y = o.y + d * R1 * 0.92 * FLAT - (13 + 16 * (0.5 + 0.5 * sin(T * 1.1 + s * 3)) + (front ? 0 : 26 * (0.5 + 0.5 * sin(T * 0.6 + s)))) * k; const al = aR * sin(PI * v) ** 0.6; const g = 0.7 + 0.3 * sin(T * 2.6 + s * 2); spot(X, Y, (13 + 4 * g) * k, '#ffd83c', al * g); const dir = -sin(a0) > 0 ? 1 : -1; bit([0, 1, 2, 1][floor(T * 22 + i) % 4], X - dir * 1.5 * k, Y - 3 * k, L.z * k, al, 0, -dir); continue; }
      let r = f(i, v, s, a1, 74, false); if (sin(r[0]) > 0) r = f(i, v, s, a1, 40, true); const d = sin(r[0]); if (d > 0 !== front) continue; const X = o.x + cos(r[0]) * R1 * r[7]; const Y = o.y + d * R1 * r[7] * FLAT - r[1] * k; const al = aR * (L.bit === 'bell' ? 1 : sin(PI * v) ** 0.6) * (front ? 0.95 : 0.8) * r[6];
      if (L.bit === 'star') { /* 流星拖一条尾巴 */ const l = f(i, max(0, v - 0.13), s, a1, front ? 40 : 74, front); const x0 = o.x + cos(l[0]) * R1 * l[7]; const y0 = o.y + sin(l[0]) * R1 * l[7] * FLAT - l[1] * k; const gd = c.createLinearGradient(x0, y0, X, Y); gd.addColorStop(0, `rgba(${base(SUITS[id].c)},0)`); gd.addColorStop(1, `rgba(${lite(SUITS[id].c, 0.4)},${0.75 * al})`); c.strokeStyle = gd; c.lineCap = 'round'; c.lineWidth = 2.6 * k; c.beginPath(); c.moveTo(x0, y0); c.lineTo(X, Y); c.stroke(); }
      bit(r[2], X, Y, L.z * r[5] * k, al, r[3], r[4]);
    }
  };
  // 往外推的一圈光：平常一圈；heart 像心跳连着两下；echo、wave 一圈追一圈
  const RIPS = { heart: [[0, 1], [0.3, 0.7]], echo: [[0, 1], [0.34, 0.8], [0.68, 0.6]], wave: [[0, 1], [0.5, 0.7]] };
  const ring = (k) => {
    const red = L.edge ? war : 0; const im = pic(`sa_ring_${id}`); if (!im || aR < 0.02) return; const up = cl(o.z / 160); const R = (L.ring / 2) * (o.rk || k) * (0.6 + 0.4 * back(open)) * (1 - 0.18 * up); const a = aR * (1 - 0.35 * up); c.save(); c.translate(o.x, o.y + 1); c.scale(1, FLAT);
    if (o.dark) { const g = c.createRadialGradient(0, 0, R * 0.3, 0, 0, R * 1.12); const v = (0.34 + 0.08 * war + 0.04 * red) * a * o.dark; g.addColorStop(0, `rgba(${L.under},${v * 0.35})`); g.addColorStop(0.72, `rgba(${L.under},${v})`); g.addColorStop(1, `rgba(${L.under},0)`); c.fillStyle = g; c.beginPath(); c.arc(0, 0, R * 1.12, 0, 7); c.fill(); }
    c.save(); c.rotate(L.tick ? ((floor(T) + io((T % 1) * 2.6)) * 2 * PI) / L.tick : T * L.spin); const lub = L.beat === 'heart' ? 0.1 * (exp(-((T % 3.2) * 5)) + 0.7 * exp(-(max(0, (T % 3.2) - 0.3) * 5)) * (T % 3.2 > 0.3 ? 1 : 0)) : 0; c.globalAlpha *= a * (1 - 0.14 * red) * (1 - (L.br?.[1] ?? 0.1) * (1 - sin(T * (L.br?.[0] ?? 2.2)))); const r = R * (1 + lub * 0.35); c.drawImage(im, -r, -r, r * 2, r * 2); const gl = ((L.glow || 0) + war * (0.16 - 0.1 * red)) + lub * 2 * (1 - red) + fl * 0.7; if (gl > 0.02) { c.globalCompositeOperation = 'lighter'; c.globalAlpha *= gl; c.drawImage(im, -r, -r, r * 2, r * 2); } c.restore();
    if (war > 0.02) for (const [d, lw, al] of L.edge ? [[1, 1, 0.9], [0.72, 0.7, 0.55]] : [[1, 0.8, 0.45]]) { /* 细细一道亮边：花的地面上也找得到圈在哪儿 */ c.strokeStyle = `rgba(${L.edge || lite(SUITS[id].c, 0.5)},${al * a * war})`; c.lineWidth = lw; c.beginPath(); c.arc(0, 0, R * d, 0, 7); c.stroke(); }
    if (flare > 0.02) { const u = 1 - flare; c.strokeStyle = `rgba(${L.edge || lite(SUITS[id].c, 0.45)},${0.9 * flare * aR})`; c.lineWidth = 7 * flare + 0.6; c.beginPath(); c.arc(0, 0, R * (0.8 + 0.75 * eo(u)), 0, 7); c.stroke(); }
    if (!o.lite) for (const [d, al] of RIPS[L.beat] || [[0, 1]]) { const u = ((T % 3.2) - d) / 1.1; if (u <= 0 || u >= 1) continue; c.strokeStyle = `rgba(${red > 0.4 ? L.edge : lite(SUITS[id].c2 && floor(T / 3.2) % 2 ? SUITS[id].c2 : SUITS[id].c, 0.35)},${0.34 * al * a * (1 - u) * cl(u * 6)})`; c.lineWidth = 2.6 * (1 - u) * k + 0.5; c.beginPath(); c.arc(0, 0, R * (0.35 + 0.72 * eo(u)), 0, 7); c.stroke(); } c.restore();
  };
  // 转身：这一边淡下去的同时，另一边淡出来，中间两边都有一点，不会整个不见
  const both = (one) => { const a = io(cr / 0.75); const b = io((1 - cr) / 0.75); if (b > 0.01) one(-wside, b); if (a > 0.01) one(wside, a); };
  // 画多浓：1 以上就再盖一遍，颜色更实，不发白
  const ink = (a, f) => { const g = c.globalAlpha; for (let n = a; n > 0.01; n -= 1) { c.globalAlpha = g * min(1, n); f(); } c.globalAlpha = g; };
  // 一条往后飘的（羽毛、鬃毛、尾巴）：图里是横着的，根在右边。先一列一列原样搬着弯，再整条转过去。dy(u)：离根几成的地方偏多少
  const strand = (g, im, f, U, Z, p, X, Y, rot, dy, sx) => {
    const N = strand.n ||= {}; const n = (N[id] ||= max(...Object.values(PARTS[id]).filter((v) => v[8] != null).map((v) => v[2]))); const nh = (N[`${id}h`] ||= max(...Object.values(PARTS[id]).filter((v) => v[8] != null).map((v) => v[3]))); const pd = ceil(8 * Z); const [cv, h] = buf('strand', ceil(n * f) + 4, ceil(nh * f) + pd * 2); const x0 = round(p[0] * f); const y0 = round(p[1] * f); const w = min(round(p[2] * f), im.width - x0); const hh = min(round(p[3] * f), im.height - y0); const st = max(2, round(Z)); const ax = p[4] * f;
    for (let x = 0; x < w; x += st) { const ww = min(st, w - x); h.drawImage(im, x0 + x, y0, ww, hh, x + 2, pd + dy(cl(1 - (x + ww / 2) / ax)) * Z, ww, hh); }
    g.setTransform(Z, 0, 0, Z, X * Z, Y * Z); g.rotate(p[8] + rot); g.scale(sx, 1); g.drawImage(cv, 0, 0, w + 4, hh + pd * 2, -(ax + 2) / Z, -p[5] * U - pd / Z, (w + 4) / Z, (hh + pd * 2) / Z); g.setTransform(1, 0, 0, 1, 0, 0);
  };
  const PH = {
    // 一片一片叶子的翅膀（侧着看）：都长在背后，往身后伸。肩膀先动，叶子从上到下一片跟着一片；远处那只立着一点、淡一点
    leaf(k, Z) {
      const P = PARTS[id]; const U = 72 / 326; const im = fit(L.pic, 512 * U, Z); if (!im) return; const f = im.width / 512; const [cv, g] = buf('leaf', ceil(108 * Z), ceil(122 * Z)); const RX = 92; const RY = 76; const [, , , , , , SX, SY] = P.v; const e = back(open); const sp = cl(abs(q.vx) / 240); const amp = o.lite ? 0.07 : 0.17 + 0.06 * sp;
      const at = (n, i) => { const [x, y, w, h, ax, ay, px, py] = P[n]; const w0 = amp * 0.8 * sin(ph + 0.25); const wi = amp * 1.25 * sin(ph - 0.34 * i) - (1 - e) * (1.15 - 0.11 * i); const a0 = w0 - (1 - e) * 0.7; const dx = (px - SX) * U; const dy = (py - SY) * U; const X = dx * cos(a0) - dy * sin(a0); const Y = dx * sin(a0) + dy * cos(a0); g.setTransform(Z, 0, 0, Z, (RX + X) * Z, (RY + Y) * Z); g.rotate(n === 'v' ? a0 : wi); g.scale(1, n === 'v' ? 1 : 0.93 + 0.07 * cos(ph - 0.34 * i - 0.9)); g.drawImage(im, x * f, y * f, w * f, h * f, -ax * U, -ay * U, w * U, h * U); };
      [['a', 0], ['b', 1], ['c', 2], ['d', 3], ['e', 4], ['f', 5], ['g', 6], ['h', 7], ['o', 5], ['n', 3], ['m', 1.6], ['v', 0]].forEach((x) => at(...x)); g.setTransform(1, 0, 0, 1, 0, 0);
      const tw = o.title ? 1 : 0; /* 戴着称号：翅膀低一点、往后收一点，尖不伸到牌子后面 */ both((F, m) => { const one = (far, al) => { c.save(); c.translate(q.x - F * (far ? -4 : 5) * k, q.y + ((far ? 11 : 13) + tw * 9 - 9 * pK) * k); const rz = o.room ? 0.88 : 1 - 0.08 * pK; c.scale(F * k * rz * (far ? 0.84 : 1), k * rz * (far ? 0.88 : 1)); c.rotate((far ? 0.5 : 0.06) - 0.2 * sp - tw * (far ? 0.5 : 0.3)); ink(al, () => c.drawImage(cv, -RX, -RY, cv.width / Z, cv.height / Z)); c.restore(); }; one(true, aP * 0.55 * m); one(false, aP * m); });
    },
    // 鲸（侧着游在背后）：一道波从头传到尾，尾巴跟在最后上下拍，鳍慢慢划
    swim(k, Z) {
      const P = PARTS[id]; const U = 95 / 430; const im = fit(L.pic, 512 * U, Z); if (!im) return; const f = im.width / 512; const [bx, by, bw, bh, , my] = P.body; const W = 144; const H = 84; const X0 = 32; const Y0 = 38; const [cv, g] = buf('swim', ceil(W * Z), ceil(H * Z)); const A = o.lite ? 0.35 : 1; const y = (x) => { const u = 1 - x / bw; return A * (0.7 + 6.6 * u ** 1.7) * sin(ph - u * 2.3); }; const sl = (x) => Math.atan2(y(x + 14) - y(x), 14 * U);
      const part = (p, x, yy, r, sy) => { g.setTransform(Z, 0, 0, Z, (X0 + x * U) * Z, (Y0 + yy) * Z); g.rotate(r); g.scale(1, sy); g.drawImage(im, p[0] * f, p[1] * f, p[2] * f, p[3] * f, -p[4] * U, -p[5] * U, p[2] * U, p[3] * U); g.setTransform(1, 0, 0, 1, 0, 0); };
      part(P.tail, 5, y(0), sl(0) * 1.1 + A * 0.4 * cos(ph - 2.9), 0.72 + 0.14 * sin(ph - 2.6)); const st = max(2, round(Z)); const n = bw * f; for (let x = 0; x < n; x += st) { const w = min(st, n - x); g.drawImage(im, bx * f + x, by * f, w, bh * f, round(X0 * Z) + x, (Y0 + y((x + w / 2) / f) - my * U) * Z, w, bh * f); }
      const fx = P.fin0[0]; part(P.fin, fx, y(fx) + (P.fin0[1] + 14) * U, sl(fx) + 0.12 + A * 0.3 * sin(ph * 0.5 + 0.8), -(0.8 + 0.12 * cos(ph * 0.5 + 0.8)));
      const e = io(open); const sw = o.room ? (o.title ? 0.68 : 0.8) : 1 - (o.title ? 0.14 : 0) * pK; /* 平常在头顶后上方慢慢前后游；戴着称号就下到肩后，头尾都露在身子两边 */ const tt = o.title; const go = 0.5 - 0.5 * cos(sw0 * 0.56); const X1 = tt ? (o.room ? 29 : 74) - go * (o.room ? 5 : 12) : mix(o.room ? 26 : 38, o.room ? 2 : 6, go); const Y1 = tt ? (o.room ? 4 : 2 - 9 * pK) : o.room ? -29 : -42; if (wx == null) { wx = X1; wy = Y1; } { const g = 1 - exp(-(o.dt || 0) * 2.5); wx += (X1 - wx) * g; wy += (Y1 - wy) * g; } const X = wx; const Yy = wy; both((F, m) => { c.save(); c.translate(q.x - F * X * k, q.y + (Yy + 30 * (1 - e) + 3.5 * sin(T * 0.9)) * k); c.scale(F * k * sw, k * sw); c.rotate(-0.07 + 0.05 * sin(T * 0.9 + 1.3) + 0.45 * (1 - e)); ink(aP * e * m, () => c.drawImage(cv, -X0 - 47, -Y0, cv.width / Z, cv.height / Z)); c.restore(); });
    },
    // 云做的翅膀：不扇。羽毛像雾一样一道一道往后流、一伸一缩，上边的云团一个接一个鼓起来翻过去，梢上偶尔掉下一小朵慢慢散掉
    cloud(k, Z) {
      const P = PARTS[id]; const U = 0.2; const im = fit(L.pic, 512 * U, Z); if (!im) return; const f = im.width / 512; const RX = 96; const RY = 72; const [cv, g] = buf('cloud', ceil(116 * Z), ceil(122 * Z)); const [SX, SY] = [P.r[6], P.r[7]]; const e = back(open); const sp = cl(abs(q.vx) / 240); const A = o.lite ? 1.2 : 3.4 + 1.2 * sp; const p0 = ph * 0.85; const wv = (i) => (u) => A * u ** 1.35 * sin(p0 - u * 3.3 - i * 0.5); const at = (p) => [RX + (p[6] - SX) * U, RY + (p[7] - SY) * U];
      ['h', 'g', 'f', 'e', 'd', 'c', 'b', 'a', 'i', 'j', 'l'].forEach((n, j) => { const i = j > 7 ? 9 - j * 0.4 : 7 - j; strand(g, im, f, U, Z, P[n], ...at(P[n]), -(1 - e) * 0.13 * i, wv(i), (0.55 + 0.45 * e) * (1 + 0.055 * sin(ph * 0.55 - i * 0.8) + 0.05 * sp)); });
      const blob = (p, X, Y, r, z, al = 1) => { g.save(); g.setTransform(Z, 0, 0, Z, X * Z, Y * Z); g.globalAlpha = al; g.rotate(r); g.scale(z, z); g.drawImage(im, p[0] * f, p[1] * f, p[2] * f, p[3] * f, -p[4] * U, -p[5] * U, p[2] * U, p[3] * U); g.restore(); };
      blob(P.r, ...at(P.r), 0.12 * sin(ph * 0.5), 1); const w0 = wv(0); const a = P.a; const ca = cos(a[8]); const sa = sin(a[8]); const len = a[4]; for (let i = 6; i >= 0; i--) { const p = P[`p${i}`]; const [X, Y] = at(p); const u = cl(((a[6] - p[6]) * ca + (a[7] - p[7]) * sa) / len); const y = w0(u); const s = sin(ph * 0.6 + i * 0.95); if (e > 0.6) blob(p, X - y * sa, Y + y * ca, 0.13 * sin(ph * 0.6 + i * 0.95 - 1.2), 1.01 + 0.14 * max(0, s)); }
      if (!o.lite) for (let i = 0; i < 2; i++) { const w = T / 4.6 + i / 2; const v = w % 1; const p = P[floor(w) % 2 ? 'p0' : 'p3']; const [X, Y] = at([0, 0, 0, 0, 0, 0, ...[[60, 105], [52, 200]][(floor(w) + i) % 2]]); blob(p, X + 4 - 15 * v, Y + 3 - 7 * v + 1.5 * sin(T + i), 0.5 * v, 0.45 + 0.35 * v, 0.85 * sin(PI * v) ** 0.8 * cl(e)); }
      g.setTransform(1, 0, 0, 1, 0, 0); const tw = o.title ? 1 : 0; both((F, m) => { const one = (far, al) => { c.save(); c.translate(q.x - F * (far ? -4 : 5) * k, q.y + ((far ? 10 : 13) + tw * 9 + 1.6 * sin(ph * 0.42 + (far ? 0.8 : 0)) - 9 * pK) * k); const rz = o.room ? 0.86 : 1 - 0.08 * pK; c.scale(F * k * rz * (far ? 0.82 : 1), k * rz * (far ? 0.86 : 1)); c.rotate((far ? 0.46 : 0.04) - 0.24 * sp - tw * (far ? 0.48 : 0.3) - (1 - e) * 0.5); ink(al, () => c.drawImage(cv, -RX, -RY, cv.width / Z, cv.height / Z)); c.restore(); }; one(true, aP * 0.5 * m); one(false, aP * m); });
    },
    // 一冰一火两只狼：跟在身后跑，一前一后换着领头。头是稳的，鬃毛和尾巴一道波往后飘；火的快、烧得高，冰的慢、长长的
    pack(k, Z) {
      const P = PARTS[id]; const U = 0.2; const im = fit(L.pic, 512 * U, Z); if (!im) return; const f = im.width / 512; const RX = 78; const RY = 44; const e = back(open); const sp = cl(abs(q.vx) / 240); const cvs2 = [];
      for (const w of ['i', 'f']) {
        const hot = w === 'f'; const [cv, g] = buf(`pack${w}`, ceil(112 * Z), ceil(100 * Z)); const H = P[`${w}h`]; const p = ph * (hot ? 1.75 : 1.05) + (hot ? 0 : 2); const A = (o.lite ? 0.35 : 1) * (hot ? 4.4 : 3.2) * (1 + 0.35 * sp); const nod = (o.lite ? 0 : 1) * 0.055 * sin(ph * 0.9 + (hot ? 0 : PI)); const at = (q9) => [RX + (q9[6] - H[6]) * U, RY + (q9[7] - H[7]) * U];
        strand(g, im, f, U, Z, P[`${w}t`], ...at(P[`${w}t`]), 0.42 + 0.22 * sp - 0.5 * (1 - e), (u) => A * 1.25 * u ** 1.3 * sin(p * 0.8 - 0.7 - u * 3.4), 1 + 0.06 * sp);
        const fl9 = (i) => 1 + (hot ? 0.07 * sin(p * 1.3 - i) + 0.03 * sin(p * 2.9 + i * 2) : 0.03 * sin(p * 0.6 - i)) + 0.08 * sp; strand(g, im, f, U, Z, P[`${w}u`], ...at(P[`${w}u`]), nod * 0.6 + 0.05 * sin(p * 0.5), (u) => A * u ** 1.2 * sin(p - u * 4.2), fl9(0)); strand(g, im, f, U, Z, P[`${w}l`], ...at(P[`${w}l`]), nod * 0.5 + 0.05 * sin(p * 0.5 - 0.9), (u) => A * u ** 1.2 * sin(p - 0.9 - u * 4.2), fl9(1.4));
        g.setTransform(Z, 0, 0, Z, RX * Z, RY * Z); g.rotate(nod); g.drawImage(im, H[0] * f, H[1] * f, H[2] * f, H[3] * f, -H[4] * U, -H[5] * U, H[2] * U, H[3] * U); g.setTransform(1, 0, 0, 1, 0, 0); cvs2.push([hot, cv]);
      }
      const go = (o.lite ? 0 : 1) * sin(ph * 0.3); const tw = o.title ? 1 : 0; const rz = o.room ? 0.75 : mix(1.06, 0.88, pK); both((F, m) => { for (const [hot, cv] of cvs2) { const s = hot ? 1 : -1; const X = -(mix(hot ? 45 : 41, hot ? 40 : 100, pK) - 5 * s * go) * rz; const Y = mix(hot ? 31 : -15 + tw * 5, (hot ? -7 : -11) + tw * 2, pK) + /* 带着小狐狸：一前一后排成一条，从它头顶上跑过去 */ 2.2 * sin(ph * 0.9 + (hot ? 0 : PI)) + 12 * (1 - e); c.save(); c.translate(q.x + F * (X - 16 * (1 - e)) * k, q.y + Y * k); c.scale(F * k * rz * (0.6 + 0.4 * e), k * rz * (0.6 + 0.4 * e)); c.rotate(-0.05 * s * go - 0.05 * sp); ink(aP * m, () => c.drawImage(cv, -RX, -RY, cv.width / Z, cv.height / Z)); c.restore(); } });
    },
    // 裂开的王冠：浮在头顶后上方，慢慢左右转一点，两半合上又裂开，隔几秒一道光扫过去
    crown(k, Z) {
      const im = fit(L.pic, 70, Z); if (!im) return; const w = im.width; const h = im.height; const pd = ceil(8 * Z); const [cv, g] = buf('crown', w + pd * 2, h + pd * 2); const lt = o.lite ? 0 : 1; const e = back(open); const th = lt * 0.5 * sin(T * 0.62); const gap = ((1 - e) * 7 + lt * (0.7 + 0.8 * sin(T * 0.95))) * Z; const st = max(2, round(Z)); const cx = pd + w / 2;
      for (let x = 0; x < w; x += st) { const ww = min(st, w - x); const v = (x + ww / 2) / w - 0.5; const m = v < 0 ? -1 : 1; const hs = 1 + 0.26 * sin(th) * v; const X = cx + (x - w / 2) * cos(th) + sin(th) * w * 0.07 * (1 - 4 * v * v) + m * gap; g.drawImage(im, x, 0, ww, h, X, pd + (h * (1 - hs)) / 2 + m * lt * 0.7 * Z * sin(T * 0.95 + 0.5), ww * cos(th) + 0.7, h * hs); }
      const u = ((T + 1) % 4.6) / 1.2; if (lt && u < 1) { const X = mix(-0.2, 1.2, u) * cv.width; g.save(); g.globalCompositeOperation = 'source-atop'; const gd = g.createLinearGradient(X - 9 * Z, 0, X + 9 * Z, 5 * Z); gd.addColorStop(0, 'rgba(255,240,255,0)'); gd.addColorStop(0.5, 'rgba(255,246,255,.85)'); gd.addColorStop(1, 'rgba(255,240,255,0)'); g.fillStyle = gd; g.fillRect(0, 0, cv.width, cv.height); g.restore(); }
      const F = turn; const tg = o.tag; const g9 = 1 - exp(-(o.dt || 0) * 5);
      /* 戴着称号：王冠一直坐在牌子板的上沿，像戴在牌子上（试过牌子淡了就落回头顶：每 6 秒上下跑一趟，还压着淡淡的字）。牌子没了才回头顶；上面有名字、血条就退到脑后 */ upK += ((tg && !tg.no ? io((tg.a - 0.03) / 0.1) : 0) - upK) * (1 - exp(-(o.dt || 0) * 8)); bkK += ((tg?.no && tg.a > 0.1 ? 1 : 0) - bkK) * g9;
      const z = k * (o.room ? 0.66 : 1) * mix(mix(1, 0.84, bkK), 0.8, upK); const hh = (h / Z) * z; let X = q.x - F * mix(10, 37, bkK) * k; let Y = q.y + mix(o.room ? -27 : -46, -5, bkK) * k; if (tg) { X = mix(X, o.x + tg.x, upK); Y = mix(Y, o.y - o.z + tg.y - hh / 2 + 5 * k * (1 - fl), upK); } seat = { y: Y + hh / 2, x: X, k: upK };
      c.save(); c.translate(X, Y + (14 * (1 - e) + lt * mix(2, 0.8, upK) * sin(T * 1.25)) * k); c.rotate(-F * mix(mix(0.1, 0.3, bkK), 0, upK) + tilt * 0.3 * (1 - upK)); c.scale(z, z); ink(aP * cl(open * 1.6), () => c.drawImage(cv, -cv.width / Z / 2, -cv.height / Z / 2, cv.width / Z, cv.height / Z)); c.restore();
    },
  };
  const ghost = () => { const k = o.k; const pt = o.pet && !o.room ? 1 : 0; pK = pK == null ? pt : pK + (pt - pK) * (1 - exp(-(o.dt || 0) * 5)); if (!L.ph || aP < 0.015 || !q) return; PH[L.ph](k, min(o.px * k, 4)); };
  const under = () => { if (!id || !L || !o) return; const k = o.k; c.save(); ring(k); bits(false, k); if (!(o.top && flare > 0)) ghost(); c.restore(); };
  return {
    // v：x y 脚在哪儿，z 跳多高，k 人放大几倍，rk 光环放大几倍，face，vx 横着多快，bx by 身子正中比脚偏多少，id 哪一套（null 就没有），full 有没有虚影，r p 光环、虚影要多亮，dark 底下垫多深，lite 简单版
    draw(dt, v) {
      T += dt; o = v; if (v.flare) go0 = v.late || 0; if (go0 >= 0) { go0 -= dt; if (go0 <= 0) { flare = 1; go0 = -1; } } else flare = max(0, flare - dt / 1.5); { const u = 1 - flare; fl = flare > 0 ? min(1, u / 0.12) * (1 - io((u - 0.75) / 0.25)) : 0; } /* 完整亮一次，约 1 秒；打赢大王要等那一下白光过去 */
      { /* 像呼吸：走着是最淡的，停下来才慢慢变实、再淡回去，一轮 5.6 秒 */ const mv = abs(v.vx || 0) > 4 || v.z > 2 || v.busy || (lx && hypot(v.x - lx[0], v.y - lx[1]) > 0.8 && !v.vx && hypot(v.x - lx[0], v.y - lx[1]) < 60); lx = [v.x, v.y]; rest = mv ? 0 : rest + dt; const u = (rest - 0.15) % 5.6; const t = rest > 0.15 ? io(u / 1.4) * (1 - io((u - 3) / 2)) : 0; /* 1.4 秒变实，停一会儿，再慢慢淡回去 */ sw0 = rest > 0.15 ? rest - 0.15 : 0; lv += (t - lv) * (1 - exp(-dt * (t > lv ? 9 : 4))); } v = { ...v, r: mix(v.r[0], v.r[1], lv), p: mix(v.p[0] * (LOOK[v.id]?.lo || 1), max(v.p[1], v.p[0] * (LOOK[v.id]?.lo || 1)), lv), dt }; o = v; war += ((v.war || 0) - war) * (1 - exp(-dt * 6)); if (v.id !== id) { if (aR < 0.04 || !id) { if (v.id !== id) wipe(); id = v.id; lv = 0; rest = 0; open = 0; q = null; } else v = { ...v, r: 0, p: 0 }; } L = LOOK[id]; if (!L) return; const e = (n, t, up, dn) => n + (t - n) * (1 - exp(-dt * (t > n ? up : dn))); aR = e(aR, v.r, 5, 11); aP = e(aP, v.full ? v.p * (L.pa || 1) : 0, 5, 11); if (fl > 0) { aR = max(aR, fl); if (v.full) aP = max(aP, fl * 1.75); } const got = pic(`sa_ring_${id}`) && (!L.ph || !v.full || pic(L.pic)); /* 图到了才打开，不会先空转完 */ if (got) open = min(1, open + dt * (flare > 0 ? 5 : v.full && L.ph ? 1.5 : 2)); if (aP < 0.03 && v.full && L.ph && !v.p) open = min(open, 0.35); /* 收起来过的，再出来时重新展开 */
      const X = v.x + v.bx; const Y = v.y - v.z + v.by; if (!q || hypot(X - q.x, Y - q.y) > 260 * v.k) { q = { x: X, y: Y, face: v.face, vx: 0 }; wside = v.face; cr = 1; } const slow = L.ph === 'swim' ? 7 : 20; q.x += (X - q.x) * (1 - exp(-dt * slow)); q.y += (Y - q.y) * (1 - exp(-dt * slow * 0.8)); q.vx = v.vx || 0; q.face = v.face; turn += cl(v.face - turn, -dt * 5.2, dt * 5.2); away = v.face !== wside ? away + dt : 0; if (away > 0.06) { wside = v.face; away = 0; cr = 1 - cr; } cr = min(1, cr + dt * 2); const sp = cl(abs(q.vx) / 240); tilt += (cl(q.vx / 240, -1, 1) * 0.1 - tilt) * (1 - exp(-dt * 6)); ph += dt * (L.ph === 'swim' ? 2.2 + sp * 1.6 : 2.2 + sp * 1.9 + (v.z > 12 ? 3 : 0)); under();
    },
    over() { if (!id || !L || !o) return; c.save(); bits(true, o.k); c.restore(); },
    /* 画人之前叫：亮的那一下，挨着身子的（翅膀）画在大王前面、人后面；浮在头顶的（鲸、王冠）等爆炸的光画完再画 */ front() { if (id && L && o?.top && flare > 0 && !L.up) { c.save(); ghost(); c.restore(); } },
    top() { if (id && L && o?.top && flare > 0 && L.up) { c.save(); ghost(); c.restore(); } },
    get a() { return [aR, aP, open]; }, get id() { return id; }, /* 自测用：王冠底边在哪儿、坐稳了几成 */ get crown() { return seat; }, get foot() { return { x: o.x, y: o.y - o.z }; }, get flare() { return flare; }, drop() { wipe(); id = null; aR = aP = 0; }, bytes() { let n = 0; for (const a of pre.values()) n += a.width * a.height * 4; for (const a of off.values()) n += a[0].width * a[0].height * 4; return n; },
  };
};
// 挂在哪儿：背后的虚影挂在脖子根上，别的挂在身子正中
const mid = (rig, s) => { if (LOOK[s]?.ph) { for (const l of rig?.list || []) if (l[0].startsWith('head')) return [l[1][4], l[1][5]]; return [0, -86]; } for (const l of rig?.list || []) if (l[0] === 'torso') return [l[1][4], l[1][5]]; return [0, -56]; };
// o：{ c, st, img, ok, SP(图名 → 网址), look(职业) → 身上的样子（suit 是露哪一套）}
const WAR = 0.66; const LOW = 0.36; // 副本里背后的有多浓：打着怪、怪抬手或脚边有红圈时
export function makeAura({ c, st, img, ok, SP, look, title, tag, pet }) {
  const B = {}; const SL = makeSlots(c); const used = new Map(); let now = 0; let slow = 0; let easy = lowMem; let lastT = -1; let hot = false; let big0 = false; let m9 = null; let log = null; let was = null; let lit = null;
  const get = (n) => { used.set(n, now); return img(n); }; const body = (k) => (B[k] ||= { b: makeBody({ c, img: get, ok }), at: 0 }); const suit = (F) => (auraOn() ? look(F)?.suit || null : null);
  // 过一会儿没人用的图、没在画的地方，放掉
  const tidy = () => { for (const k in B) if (now - B[k].at > 3) { B[k].b.drop(); delete B[k]; } const old = [...used].filter(([, t]) => now - t > 12).map(([n]) => n); if (old.length) { old.forEach((n) => used.delete(n)); st.drop?.(old.map(SP)); } };
  const go = (k, dt, F, v) => { if (dt > 0) { now += dt; /* 一直跑不动（不到 28 帧）：换简单的，不再换回来 */ slow += ((dt > 1 / 28 ? 1 : 0) - slow) * min(1, dt); if (slow > 0.75) easy = true; if (floor(now) !== floor(now - dt)) tidy(); } const s = suit(F); const q = body(k); q.at = now; q.b.draw(dt, { id: s?.s ?? null, full: !!s?.full, lite: easy, z: 0, face: 1, vx: 0, title: !!title?.(), pet: !!pet?.(), ...v, tag: v.title === false ? null : tag?.() || null, p: look(F)?.glow >= 18 ? v.p.map((x) => x * 0.75) : v.p /* 武器上盘着光龙：虚影让一让 */ }); if (log) log.push({ k, s: s?.s, why: v.why, a: q.b.a.map((x) => +x.toFixed(2)) }); };
  return {
    // 背包十二格：list 是 [{ x, y, z, s }]
    slots(list, cnt, dt, px) { const n = cnt || {}; if (was) for (const s in n) if (SUITS[s] && n[s] >= SUITS[s].of && (was[s] || 0) < SUITS[s].of) lit = s; was = { ...n }; if (auraOn()) SL.draw(list, n, dt, px); },
    // 背包、换人页里的人。w 是能占多宽，别碰到两边的格子、隔壁的卡
    bag(k, v) { const s = suit(v.cls)?.s; const K = min(v.h / 118, v.w / 150); const [bx, by] = mid(v.rig, suit(v.cls)?.s); const a = v.a ?? 1; const flare = !!lit && lit === s; lit = null; /* 刚集齐：完整亮一次 */ go(k, v.dt, v.cls, { x: v.x, y: v.y, k: K, rk: min((v.h / 118) * 0.92, v.w / 158, v.rk || 1.2), bx: bx * 0.6, by, r: [0.6 * a, 0.85 * a], p: [0.7 * a, 1.3 * a], title: v.title && !!title?.(), dark: 0, px: v.px, flare, room: 80 /* 左右只有这么宽，别压到格子 */ }); },
    town(v) { const [bx, by] = mid(v.rig, suit(v.cls)?.s); go('town', v.dt, v.cls, { x: v.x, y: v.y, k: 1, face: v.h.face, vx: v.h.gx, bx, by, r: v.hide ? [0, 0] : [0.46, 0.72], p: v.hide ? [0, 0] : [0.62, 1.4], dark: 1, px: v.px }); },
    // 副本：先看现在该多亮。why 只有自测时看
    fight(v) {
      const { g } = v; const h = g.h; const dt = v.T === lastT ? 0 : v.dt; lastT = v.T; let r = 0.72; let p = 1.4; let why = ''; const dim = (a, b, w) => { if (a < r || b < p) why = w; r = min(r, a); p = min(p, b); }; let n = 0; let big = false; const red = !!LOOK[suit(v.cls)?.s]?.edge; const rest = g.st === 'win' || g.st === 'out';
      for (const f of g.foes) { if (f.dead) continue; n++; const up = f.st === 'atk' && f.atk && f.t < (f.atk.hit ?? 0) + 60; if (f.k !== 'boss') { if (up && abs(f.x - h.x) < 150 && abs(f.y - h.y) < 40) dim(1, LOW, '怪抬手'); continue; } big = true; if (up) dim(0.58, LOW, '大王出招'); }
      if (n && !rest) dim(0.64, WAR, big ? '打大王' : '打怪'); /* 打起来也一直看得到，只是淡一档 */ if (n) hot = true; let flare = false; if (hot && (rest || (!n && !g.lock))) { hot = false; flare = big0 && g.st === 'win'; } big0 = n ? big : big0; /* 只有打赢大王才完整亮一次 */
      if (!rest) { for (const z of g.zones) { const w = z.r || 60; const near = z.own || z.art || (abs((z.y ?? h.y) - h.y) < w + 40 && (z.len ? abs(z.x + ((z.dir || 1) * z.len) / 2 - h.x) < z.len / 2 + 110 : abs(z.x - h.x) < w + 110)); if (near) { const at = abs((z.y ?? h.y) - h.y) < w * 0.5 + 24 && (z.len ? abs(z.x + ((z.dir || 1) * z.len) / 2 - h.x) < z.len / 2 + 40 : abs((z.x ?? 1e9) - h.x) < w + 40); dim(red ? 0.36 : 0.52, at ? LOW : 9, at ? '圈在脚边' : '地上有圈'); if (at) break; } } if (v.play) dim(red ? 0.38 : 0.54, 9, '大王的玩法'); for (const s of g.shots) if (!s.me && abs(s.x - h.x) < 170) { dim(0.58, LOW, '子弹'); break; } }
      if (v.whole) dim(0.6, LOW, '整张画的姿势'); if (v.gone) dim(0, 0, '大招、瞄准镜'); if (h.act === 'down') dim(0.45, LOW, '倒下'); if (h.st === 'ko' || g.st === 'boss') dim(0, 0, '出场、没血了'); if (!v.whole || !m9) m9 = mid(v.rig, suit(v.cls)?.s); /* 整张画的姿势量不到脖子：先停在刚才的地方 */ const [bx, by] = m9;
      go('fight', dt, v.cls, { x: v.sx(h.x), y: v.sy(h.y), z: h.z, k: 1, face: h.face, vx: h.gx || 0, bx, by, r: [r * 0.72, r], p: p > WAR ? [0.62, p] : [p, p], busy: !!h.act, dark: 1, war: n && !rest ? 1 : 0, flare, late: 0.3, top: true, px: v.px, why });
    },
    // 结算：人摆好了再亮；没打赢只留淡淡一圈
    res(v) { const u = v.h / 118; c.save(); c.beginPath(); c.rect(0, 0, v.r, v.H); c.clip(); go('res', v.dt, v.cls, { pet: false /* 台子上小狐狸离得低，不用让；让了会躲到评分的字后面 */, x: v.x, y: v.y, k: u * 0.8, rk: u * 0.65, bx: v.art && v.cls === 'gun' ? -10 * u : 0 /* 枪手那张画身子往左靠 */, by: (LOOK[suit(v.cls)?.s]?.ph ? -88 : -66) * u, r: v.T < 0.35 ? [0, 0] : v.win ? [0.5, 0.75] : [0.2, 0.3], p: v.T < 0.9 || !v.win ? [0, 0] : [0.6, 1.2], dark: 0.8, px: v.px }); c.restore(); },
    over(k) { B[k]?.b.over(); }, front(k) { B[k]?.b.front(); }, top(k) { B[k]?.b.top(); },
    imgs(F) { const s = suit(F); return s ? auraImgs(s.s, easy).filter((n) => s.full || !n.includes('_ph')) : []; },
    drop() { for (const k in B) { B[k].b.drop(); delete B[k]; } SL.drop(); st.drop?.([...used.keys()].map(SP)); used.clear(); },
    get had() { return [...used.keys()]; }, get easy() { return easy; }, set easy(v) { easy = v; }, get logs() { return log; }, set log(v) { log = v ? [] : null; }, bodies: B, bytes: () => SL.bytes() + Object.values(B).reduce((n, q) => n + q.b.bytes(), 0),
  };
}
