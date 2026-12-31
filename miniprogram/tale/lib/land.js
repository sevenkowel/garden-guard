// ⚠️ 自动生成：从 public/js 复制过来，不要在这里改。改 public/js 里的原文件，再运行 scripts/sync-core.sh
// 木剑传说地图里不会动的那一层：地面、路、水、挡着的地方，和它们之间软软的边（2027-01-01）
//   哪里能走只看 maps.js 的格子，这里只管画：挡着的一律更深、边上长一圈草丛 / 石头，一眼分得清
//   新图叫 tale/ground_<哪种>_v2、path_<哪种>_v2、edge_<哪种>_v2；没下到就用原来的图，再没有就是一片纯色，不空着
import { S as TS } from './maps.js';
import { imgBusy } from '../../web/loading.js';

const { floor } = Math;
export const hash = (x, y) => { let n = (x * 374761393 + y * 668265263) >>> 0; n = Math.imul(n ^ (n >>> 13), 1274126177) >>> 0; return ((n ^ (n >>> 16)) >>> 0) / 4294967296; };
// 路边零件图 768×512：三段长边、四个弯（右下是左下翻过来的）和一整丛、五个小撮
const LONG = [[0, 0, 256, 128], [256, 0, 256, 128], [512, 0, 256, 128]]; const BEND = [[0, 128, 192, 192], [192, 128, 192, 192], [384, 128, 192, 192]]; const BUSH = [576, 128, 192, 192]; const TUFT = [0, 1, 2, 3, 4].map((i) => [i * 153.6, 320, 153.6, 192]);
// 图没到时先铺的颜色
const FLAT = { village: '#bfdd57', forest: '#467942', cave: '#866e74', market: '#726a8b', sea: '#a3dec9', sand: '#f8b868', snow: '#e6effd', cloud: '#f8e6e2' }; const FLATP = { village: '#f4b461', forest: '#93532c', cave: '#d7a58a', market: '#cf8c61', sea: '#facd86', sand: '#fabd6c', snow: '#d2e0f4', cloud: '#fbdbb7' };
const kind = (s) => s.match(/(?:ground|path)_([a-z]+)/)?.[1]; const flat = (s) => (s.includes('path_') ? FLATP : FLAT)[kind(s)] || '#5bb8dd';

export function makeLand({ img, ok }) {
  let c = null; let miss = 0; const get = (s) => { const i = img(s); if (ok(i)) return i; if (imgBusy(i)) miss++; return null; };
  const tile = (s, X, Y, w, h) => {
    const old = !/_v2$/.test(s); const i = get(s) || (s.includes('path_') && !imgBusy(img(s)) ? get(OLDP[kind(s)]) : null); if (!i) { c.fillStyle = flat(s); c.fillRect(X, Y, w, h); return; }
    const z = old ? 128 : 256; for (let a = floor(X / z) * z; a < X + w; a += z) for (let b = floor(Y / z) * z; b < Y + h; b += z) c.drawImage(i, a - 0.25, b - 0.25, z + 0.5, z + 0.5);
  };
  const lay = (s, tint, X, Y, w, h) => { tile(s, X, Y, w, h); if (tint) { c.fillStyle = tint; c.fillRect(X, Y, w, h); } };
  // 一片格子连成的形状：外角圆、里角也圆（以前里角是直的，树底下会露出一块块深色方块）
  const shape = (is, b, e, r) => {
    c.beginPath(); for (let y = b[1]; y <= b[3]; y++) for (let x = b[0]; x <= b[2]; x++) {
      const X = x * TS; const Y = y * TS; const z = TS;
      const n = is(x, y - 1); const s = is(x, y + 1); const w = is(x - 1, y); const a = is(x + 1, y);
      if (is(x, y)) { const A = X - e; const B = Y - e; const p = X + z + e; const q = Y + z + e; const k = (o) => (o ? 0 : r); const r1 = k(n || w); const r2 = k(n || a); const r3 = k(s || a); const r4 = k(s || w); c.moveTo(A + r1, B); c.lineTo(p - r2, B); c.quadraticCurveTo(p, B, p, B + r2); c.lineTo(p, q - r3); c.quadraticCurveTo(p, q, p - r3, q); c.lineTo(A + r4, q); c.quadraticCurveTo(A, q, A, q - r4); c.lineTo(A, B + r1); c.quadraticCurveTo(A, B, A + r1, B); c.closePath(); continue; } // 只有真的拐角才圆
      const l = X + e - 1; const t = Y + e - 1; const q = X + z - e + 1; const u = Y + z - e + 1; const R = r + 5;
      if (n && w) { c.moveTo(l, t); c.lineTo(l + R, t); c.quadraticCurveTo(l, t, l, t + R); c.closePath(); }
      if (n && a) { c.moveTo(q, t); c.lineTo(q, t + R); c.quadraticCurveTo(q, t, q - R, t); c.closePath(); }
      if (s && a) { c.moveTo(q, u); c.lineTo(q - R, u); c.quadraticCurveTo(q, u, q, u - R); c.closePath(); }
      if (s && w) { c.moveTo(l, u); c.lineTo(l, u - R); c.quadraticCurveTo(l, u, l + R, u); c.closePath(); }
    }
  };
  // 只要外面那一圈边，不要格子和格子中间的线（形状是一格一格拼的，直接描会描出一张网）
  const rim = (is, b, e) => { c.beginPath(); for (let y = b[1]; y <= b[3]; y++) for (let x = b[0]; x <= b[2]; x++) { if (!is(x, y)) continue; const l = x * TS - e; const t = y * TS - e; const q = l + TS + e * 2; const u = t + TS + e * 2; if (!is(x, y - 1)) { c.moveTo(l, t); c.lineTo(q, t); } if (!is(x, y + 1)) { c.moveTo(l, u); c.lineTo(q, u); } if (!is(x - 1, y)) { c.moveTo(l, t); c.lineTo(l, u); } if (!is(x + 1, y)) { c.moveTo(q, t); c.lineTo(q, u); } } };
  const soft = (col, l) => { c.strokeStyle = col; c.lineJoin = 'round'; for (const w of l) { c.lineWidth = w; c.stroke(); } };
  const put = (i, [a, b, w, h], x, y, z, flip) => { c.save(); c.translate(x, y); if (flip) c.scale(-1, 1); c.drawImage(i, a, b, w, h, (-w * z) / 2, (-h * z) / 2, w * z, h * z); c.restore(); };
  // 沿着「里面 / 外面」的分界零零散散放：横的放长边，竖的放小撮，拐角放弯；much 放多密
  const fringe = (s, is, b, much, seed, z = 0.26) => {
    const i = get(s); if (!i) return;
    for (let y = b[1]; y <= b[3]; y++) for (let x = b[0]; x <= b[2]; x++) {
      const me = is(x, y); const r = hash(x + seed, y * 3 + seed); const r2 = hash(y + seed * 7, x + 11); const X = x * TS; const Y = y * TS;
      if (me !== is(x, y + 1) && r < much) put(i, LONG[floor(r2 * 3)], X + TS / 2 + (r2 - 0.5) * 16, Y + TS + (me ? 2 : -3), z * (0.85 + r2 * 0.3), r2 > 0.5);
      if (me !== is(x + 1, y) && r2 < much) { put(i, TUFT[floor(r * 5)], X + TS + (r - 0.5) * 7, Y + TS * (0.25 + r * 0.5), z * 1.15); if (r2 < much * 0.45) put(i, TUFT[floor(r2 * 50) % 5], X + TS + (r2 - 0.5) * 9, Y + TS * (0.8 - r * 0.4), z, true); }
      if (!me) continue; const n = is(x, y - 1); const d = is(x, y + 1); const w = is(x - 1, y); const e = is(x + 1, y); const o = 13;
      if (r < much * 1.3) { if (!n && !w) put(i, BEND[0], X + o, Y + o, z); if (!d && !e) put(i, BEND[2], X + TS - o, Y + TS - o, z, true); }
      if (r2 < much * 1.3) { if (!n && !e) put(i, BEND[1], X + TS - o, Y + o, z); if (!d && !w) put(i, BEND[2], X + o, Y + TS - o, z); }
    }
  };
  // 孤零零的一小格挡路（一棵树、一块石头）不再铺深色的底，只在脚下长一丛；上面一定站着东西，照样看得出过不去
  const thin = (M, x, y) => M.at(x, y) === '#' && ![[0, 0], [-1, 0], [0, -1], [-1, -1]].some(([a, b]) => [[0, 0], [1, 0], [0, 1], [1, 1]].every(([p, q]) => M.at(x + a + p, y + b + q) === '#'));
  // 画一块。还有图在路上时返回 false，下一帧再来
  const draw = (cx, M, th, X, Y, w, h) => {
    c = cx; miss = 0; const b = [floor(X / TS) - 1, floor(Y / TS) - 1, floor((X + w) / TS) + 1, floor((Y + h) / TS) + 1]; const sea = th.b === 'play/water'; const wet = (x, y) => !sea && M.at(x, y) === '~'; /* 海边：水和外面的海连成一片 */ const go = (x, y) => { const q = M.at(x, y); return sea && q === '~' ? false : q !== '#' || (thin(M, x, y) && !(sea && [[0, 1], [1, 0], [0, -1], [-1, 0]].some(([i, j]) => M.at(x + i, y + j) === '~'))); }; const way = (x, y) => M.at(x, y) === '='; const [eg, eb] = th.e;
    lay(th.b, th.c[2], X, Y, w, h);
    c.save(); shape(go, b, 7, 17); soft('rgba(20,16,40,.13)', [30, 21, 13, 6]); c.clip(); lay(th.g, th.c[0], X, Y, w, h); c.restore();
    c.save(); shape(way, b, 3, 15); soft(th.c[3] || 'rgba(120,70,20,.2)', [9, 4]); c.clip(); lay(th.p, th.c[1], X, Y, w, h); c.restore();
    // 水：岸边先垫一圈深的土坎，再一圈浅水，水里靠岸的地方暗一点，看得出是凹下去的；雪地里的水冷一些，不是热带的颜色
    const cold = th.g.includes('snow'); c.save(); shape(wet, b, 4, 15); soft('rgba(40,50,80,.16)', [22, 15]); soft(cold ? 'rgba(214,232,250,1)' : 'rgba(255,246,214,.9)', [8]); c.clip(); lay('play/water', M.d.th === 'ghost' || M.d.th === 'tomb' ? 'rgba(20,40,90,.4)' : cold ? 'rgba(92,140,196,.5)' : '', X, Y, w, h); rim(wet, b, 4); soft('rgba(16,58,104,.16)', [26, 17, 9]); soft('rgba(255,255,255,.55)', [3]); c.restore();
    fringe(eg, way, b, 0.42, 5); fringe(eg, wet, b, 0.85, 17, 0.3); fringe(eb, go, b, 0.8, 31, 0.32);
    // 挡着的地方里面也零零散散长几丛，不是空空一片
    const t = get(eb); if (t && th.b !== 'play/water') for (let y = b[1]; y <= b[3]; y++) for (let x = b[0]; x <= b[2]; x++) if (!go(x, y) && !go(x, y - 1) && !go(x, y + 1) && !go(x - 1, y) && !go(x + 1, y) && hash(x + 3, y + 5) < 0.4) { c.globalAlpha = th.a || 0.5; put(t, BUSH, x * TS + hash(y, x) * TS, y * TS + hash(x, y + 9) * TS, 0.34, hash(x, y) > 0.5); c.globalAlpha = 1; }
    if (t) for (let y = b[1]; y <= b[3]; y++) for (let x = b[0]; x <= b[2]; x++) if (M.at(x, y) === '#' && go(x, y)) put(t, BUSH, x * TS + TS / 2, y * TS + TS * 0.7, 0.3, hash(x, y) > 0.5);
    return miss === 0;
  };
  return { draw, thin };
}
const OLDP = { village: 'play/ground', forest: 'play/ground', cave: 'tale/ground_cave', market: 'tale/ground_market', sea: 'tale/ground_sand', sand: 'tale/ground_sand', snow: 'tale/ground_snow', cloud: 'tale/ground_cloud' };
