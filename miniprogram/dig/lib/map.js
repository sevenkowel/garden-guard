// ⚠️ 自动生成：从 public/js/dig 复制过来，不要在这里改
// 青青世界的地图。三层放在同一张大格子纸上，靠 k 分开：地面 k<240、天上 k 300～411、地下 k 440～559，一次只画一层
//   地面中间 64×228 是最早的地图：四道大墙分成五段，每段左、中、右三种风景。**这一块一格都不能动**，孩子的存档按它的顺序记
//   两边（x<0、x>=64）是六块盆地，一块一座地标，中间隔着爬不上去的山，各有一条路通进来（AREAS）
import { B, cube, box, beam, newMesh, put, make, drop, hex, clamp, lerp } from './gl.js';
export const W = 64, END = 228, X0 = -64, X1 = W + 64, K0 = -14, K1 = END + 12;
// 每一格的编号：id(x,k)，反过来 xOf / kOf
export const OX = 64, KN = 1000, NN = 192 * KN; export const id = (x, k) => (x + OX) * KN + k; export const kOf = (i) => i % KN; export const xOf = (i) => Math.floor(i / KN) - OX; const inn = (x, k) => x >= X0 && x < X1 && k >= 0 && k < KN;
export const LAYERS = [{ n: '地面', x0: X0, x1: X1, k0: K0, k1: K1 }, { n: '天上', x0: -48, x1: 64, k0: 300, k1: 412 }, { n: '地下', x0: -8, x1: 72, k0: 434, k1: 566 }, { n: '海底', x0: -16, x1: 80, k0: 600, k1: 720 }, { n: '冰雪国', x0: -16, x1: 80, k0: 740, k1: 860 }, { n: '月亮上', x0: -16, x1: 80, k0: 880, k1: 1000 }]; export const layerOf = (k) => (k < 270 ? 0 : k < 425 ? 1 : k < 580 ? 2 : k < 730 ? 3 : k < 870 ? 4 : 5);
// 3 海底（会游，SEATOP 是水面）、4 冰雪国（冰面打滑、雪道自己往下滑）、5 月亮上（跳得高、落得慢）。SLIP：哪些方块滑：1 冰面，2 雪道，3 水晶跑道
export const SEATOP = 27, SLIP = new Map();
// 六块盆地：中心、半宽、半长、路从哪几格进来
export const AREAS = [{ x: -28, k: 28, rx: 22, rk: 26, p: [8, 13] }, { x: 92, k: 28, rx: 23, rk: 26, p: [24, 29] }, { x: -29, k: 120, rx: 25, rk: 25, p: [108, 113] }, { x: 92, k: 120, rx: 25, rk: 25, p: [108, 113] }, { x: -28, k: 180, rx: 22, rk: 24, p: [154, 158] }, { x: 92, k: 180, rx: 24, rk: 24, p: [154, 158] }];
// 离盆地、路的边还有几格：正数在里面
const inArea = (a, x, k) => { const e = Math.hypot(x - a.x, k - a.k) || 1, q = Math.pow(Math.pow(Math.abs(x - a.x) / a.rx, 3) + Math.pow(Math.abs(k - a.k) / a.rk, 3), 1 / 3), room = (1 - q) * Math.min(e / Math.max(q, 0.01), 40) + Math.sin(x * 0.7 + k * 0.4) * 0.5; const l = a.x < 0; return Math.max(room, Math.min(k - a.p[0] + 1, a.p[1] + 1 - k, l ? x - a.x : a.x - x)); };
export const areaAt = (x, k) => { if (k < 0 || k >= END || (x >= 0 && x < W)) return -1; for (let i = 0; i < 6; i++) if ((AREAS[i].x < 0) === (x < 0) && inArea(AREAS[i], x, k) > 0) return i; return -1; };
const openD = (x, k) => { let b = -99; for (const a of AREAS) if (Math.abs(k - a.k) < a.rk + 14 && (a.x < 0) === (x < 0)) b = Math.max(b, inArea(a, x, k)); return b; };
export const hash = (x, k) => { const s = Math.sin(x * 127.1 + k * 311.7) * 43758.5453; return s - Math.floor(s); };
let seed = 11; const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
export const GATES = [{ k: 36, d: 4, h: 3, t: 'log', name: '木头墙' }, { k: 92, d: 5, h: 4, t: 'stone', name: '石头墙' }, { k: 149, d: 5, h: 5, t: 'ore', name: '铜矿墙' }, { k: 204, d: 6, h: 6, t: 'crystal', name: '水晶墙' }];
export const ZONES = ['小树林', '小河湾', '石头坡', '沙漠', '竹林', '铜矿山', '蘑菇谷', '雪山', '水晶洞', '花海', '彩虹城堡', '世界树', '恐龙化石谷', '大火山', '海盗沉船', '睡着的石巨人', '海角灯塔', '云海', '地下', '海底', '冰雪国', '月亮上'];
export const stageOf = (k) => (k >= 204 ? 4 : k >= 149 ? 3 : k >= 92 ? 2 : k >= 36 ? 1 : 0);
export const zoneOf = (x, k) => { const s = stageOf(k); return !s ? 0 : s > 3 ? 10 : (s - 1) * 3 + (x < 21 ? 1 : x < 43 ? 2 : 3); };
// 走到哪儿了：中间是十一种风景，两边是地标，天上 17，地下 18
export const placeOf = (x, k) => { const l = layerOf(k); if (l) return 16 + l; const a = areaAt(Math.floor(x), Math.floor(k)); return a >= 0 ? 11 + a : zoneOf(clamp(x, 0, W - 1), k); };
// 这里的东西有多值钱：0～4，和大墙分的段一样；天上算 2，地下、海底算 3，冰雪国、月亮上算 4
export const tierOf = (x, k) => { const l = layerOf(k); return l ? [0, 2, 3, 3, 4, 4][l] : stageOf(k); };
const zoneSoft = (x, k) => zoneOf(x + Math.sin(k * 0.55) * 1.8 + Math.sin(k * 0.21 + 2) * 1.6, k); // 地面颜色的边弯一点，不像切出来的
export const riverX = (k) => 8 + Math.round(2.4 * Math.sin(k * 0.13)); const inRiver = (x, k) => k >= 41 && k < 91 && (Math.abs(x - riverX(k)) <= 2 || (x < 8 && k > 65 && k < 70)); export const BRIDGE = [55, 78];
// ---- 高低：两边的山 ----
const MT = [0.55, 0.6, 0.6, 0.5, 0.55, 0.85, 0.6, 1.15, 0.95, 0.5, 0.6]; const N = KN - K0 + 2; const hgt = new Int8Array((X1 - X0 + 2) * N).fill(-99); const hi = (x, k) => (x - X0 + 1) * N + k - K0 + 1;
const rawH = (x, k) => { if (x >= 0 && x < W) return k < -4 ? Math.round((-4 - k) * 0.9 + hash(x, k)) : k >= END ? 1 + Math.round((k - END) * 0.8 + hash(x, k)) : inRiver(x, k) ? -1 : 0; const d = x < 0 ? -x : x - W + 1; if (x < 0 && k > 64 && k < 71 && d < 3) return 5; const o = openD(x, k); if (o > 0) return pool(x, k) ? -1 : 0; const e = Math.min(d, -o, 14); return Math.max(2, Math.round(e * MT[zoneOf(clamp(x, 0, W - 1), k)] + 1.6 + Math.sin(k * 0.45 + x) * 0.9 + hash(x, k) * 0.5)); };
// 岩浆湖（火山前面）、海（沉船、灯塔四周）：1 水，2 岩浆。灯塔的小岛、沉船的沙滩留着
export const pool = (x, k) => { const a = areaAt(x, k); if (a === 2) return x < -19 && k > 97 && k < 108 && inArea(AREAS[2], x, k) > 1.5 ? 2 : 0; if (a === 3) return k > 118 + Math.sin(x * 0.4) * 1.6 && inArea(AREAS[3], x, k) > 2.5 ? 1 : 0; if (a === 5) return k > 163 + Math.sin(x * 0.35) * 1.2 && inArea(AREAS[5], x, k) > 1.6 && Math.hypot(x - 92, k - 184) > 13.2 && !(Math.abs(x - 92) < 2 && k < 174) ? 1 : 0; return 0; };
const deepH = (x, k) => (x > 1 && x < 62 && k > 442 && k < 558 ? 0 : 9 + Math.round(hash(x, k) * 4));
// 三片新地图的边：不是一条直线，弯弯曲曲的山
const newH = (L, x, k) => { const R = LAYERS[L], d = Math.min(x - R.x0, R.x1 - 1 - x, k - R.k0, R.k1 - 1 - k), e = d - 4.5 - Math.sin(x * 0.21 + k * 0.13) * 1.8 - Math.sin(x * 0.47 - k * 0.39) * 1.2; return e > 0 ? 0 : [0, 0, 0, 13, 7, 5][L] + Math.round(Math.min(9, -e) * [0, 0, 0, 1.1, 1.3, 0.7][L] + hash(x >> 1, k >> 1) * 3); };
for (let L = 3; L < 6; L++) for (let x = LAYERS[L].x0; x < LAYERS[L].x1; x++) for (let k = LAYERS[L].k0; k < LAYERS[L].k1; k++) hgt[hi(x, k)] = newH(L, x, k);
for (let x = X0; x < X1; x++) for (let k = K0; k < K1; k++) hgt[hi(x, k)] = rawH(x, k); for (let x = LAYERS[2].x0; x < LAYERS[2].x1; x++) for (let k = LAYERS[2].k0; k < LAYERS[2].k1; k++) hgt[hi(x, k)] = deepH(x, k);
export const hg = (x, k) => { if (x < X0 || x >= X1 || k < K0 || k >= KN) return -9; const h = hgt[hi(x, k)]; return h === -99 ? -9 : h; };
// 爬不上去的山：多高都挡
export const rim = (x, k) => { if (!inn(x, k)) return true; const l = layerOf(k); if (l === 1) return x < LAYERS[1].x0 || x >= LAYERS[1].x1 || k < LAYERS[1].k0 || k >= LAYERS[1].k1; return hgt[hi(x, k)] > 0 || hgt[hi(x, k)] === -99; };
// 走不过去的格子：1 石头、树根这些不会变的，2 水，3 盖好的房子
export const fix = new Uint8Array(NN); export const setFix = (x, k, v) => { if (inn(x, k)) fix[id(x, k)] = v; };
export const key = (x, y, z) => (x + 80) * 524288 + (y + 40) * 4096 + (z + 1100);
// 站得住、撞得到的方块（不会变的摆设 + 地标 + 盖好的房子），走路和跳都看它
export const vox = new Set();
// ---- 车走的路：给几个点，连成滑的线，每半格取一个点 ----
export function path(pts, loop) { const n = pts.length, g = (i) => pts[loop ? (i + n) % n : clamp(i, 0, n - 1)], R = []; for (let i = 0; i < (loop ? n : n - 1); i++) { const a = g(i - 1), b = g(i), c = g(i + 1), d = g(i + 2); for (let j = 0; j < 40; j++) { const t = j / 40; R.push([0, 1, 2].map((q) => 0.5 * (2 * b[q] + (c[q] - a[q]) * t + (2 * a[q] - 5 * b[q] + 4 * c[q] - d[q]) * t * t + (3 * b[q] - a[q] - 3 * c[q] + d[q]) * t * t * t))); } } R.push(loop ? pts[0] : pts[n - 1]);
  const S = [R[0]]; let acc = 0; for (let i = 1; i < R.length; i++) { const p = R[i - 1], q = R[i], l = Math.hypot(q[0] - p[0], q[1] - p[1], q[2] - p[2]); let u = 0.5 - acc; while (u <= l) { S.push([lerp(p[0], q[0], u / l), lerp(p[1], q[1], u / l), Math.max(0, lerp(p[2], q[2], u / l))]); u += 0.5; } acc = l - (u - 0.5); } return S; }
const rp = []; for (let k = 45; k <= 88; k += 3) rp.push([riverX(k) + 0.5, k + 0.5, -0.55]);
// smash：撞不撞碎路上的方块；free：走完自己回起点；look：镜头远近
export const RIDES = {
  balloon: { n: '热气球', loop: true, v: 11, fog: 1, cam: 1.25, p: [[44, 13, 0.4], [46, 24, 9], [52, 52, 14], [54, 92, 16], [47, 132, 18], [32, 168, 19], [14, 136, 18], [10, 84, 15], [18, 42, 13], [30, 20, 9], [38, 9, 3]] },
  raft: { n: '木筏', v: 4.4, smash: 1, cam: 0.35, p: rp },
  coaster: { n: '过山车', loop: true, v: 13, g: 1, smash: 1, cam: 0.45, p: [[50, 45, 0.3], [50, 53, 3], [52, 61, 9], [57, 70, 10.5], [60, 80, 5], [54, 87, 7], [43, 87, 4], [31, 85, 8], [23, 77, 4], [28, 69, 9], [38, 66, 3], [43, 58, 6], [44, 48, 4], [47, 41.6, 1.6]] },
  cart: { n: '矿车', v: 11, smash: 2, cam: 0.4, p: [[37.5, 105, 0], [35, 111, 0], [28, 115, 0], [23.5, 121, 0], [27, 128, 0], [33.5, 126, 0], [39, 121, 0], [42.5, 126, 0], [39, 133, 0], [31, 135, 0], [25, 140, 0], [28, 145.5, 0], [37.5, 145, 0]] },
  sled: { n: '雪橇', v: 9, g: 1, smash: 1, free: true, cam: 0.45, p: [[18.5, 156, 0.1], [12, 158, 1.5], [5, 163, 6], [4, 172, 10], [6.5, 180, 12], [12, 184, 8.5], [17, 189, 5], [15, 196, 1.6], [9, 200.5, 0.1]] },
};
for (const r of Object.values(RIDES)) { r.p = path(r.p, r.loop); r.len = (r.p.length - 1) / 2; }
export function rideAt(r, s) { const q = clamp(s, 0, r.len) * 2, i = Math.min(r.p.length - 2, Math.floor(q)), t = q - i, a = r.p[i], b = r.p[i + 1]; const dx = b[0] - a[0], dk = b[1] - a[1], dy = b[2] - a[2]; return { x: lerp(a[0], b[0], t), k: lerp(a[1], b[1], t), y: lerp(a[2], b[2], t), a: Math.atan2(dx, dk), pit: Math.atan2(dy, Math.hypot(dx, dk)) }; }
// ---- 不会变的摆设 ----
const edge = new Map(), deco = new Map(); const E = (x, y, k, t) => edge.set(key(x, y, -k - 1), [x, y, -k - 1, t]); const D = (x, y, k, t) => { deco.set(key(x, y, -k - 1), [x, y, -k - 1, t]); vox.add(key(x, y, -k - 1)); if (y < 2) setFix(x, k, 1); };
const solE = (x, y, z) => y < hg(x, -z - 1) || edge.has(key(x, y, z)); const solD = (x, y, z) => y < 0 || deco.has(key(x, y, z));
function treeAt(put_, x, y, k, z) {
  const r = rnd(); const crown = (t, h, w = 1) => { for (let a = -w; a <= w; a++) for (let b = -w; b <= w; b++) for (let c = 0; c < 2; c++) if (!(c && Math.abs(a) === w && Math.abs(b) === w)) put_(x + a, y + h + c, k + b, t); put_(x, y + h + 2, k, t); };
  if (z === 7) { const h = 2 + (r > 0.5 ? 1 : 0); for (let i = 0; i < h; i++) put_(x, y + i, k, 'log'); for (let L = 0; L < 3; L++) { const w = 2 - L; for (let a = -w; a <= w; a++) for (let b = -w; b <= w; b++) if (Math.abs(a) + Math.abs(b) <= w + (w === 2 ? 1 : 0)) put_(x + a, y + h + L * 2, k + b, L % 2 ? 'leaf' : 'snow'); put_(x, y + h + L * 2 + 1, k, 'snow'); } return; }
  if (z === 6) { const h = 2 + Math.floor(r * 4), w = r > 0.6 ? 2 : 1; for (let i = 0; i < h; i++) put_(x, y + i, k, 'snow'); crown(r > 0.35 ? 'shroom' : 'blossom', h, w); return; }
  if (z === 8) { const h = 2 + Math.floor(r * 5); for (let i = 0; i < h; i++) put_(x, y + i, k, 'crystal'); if (r > 0.4) for (let i = 0; i < h - 2; i++) put_(x + 1, y + i, k, 'crystal'); return; }
  if (z === 4) { const h = 5 + Math.floor(r * 4); for (let i = 0; i < h; i++) put_(x, y + i, k, 'bamboo'); for (const [a, b] of [[1, 0], [-1, 0], [0, 1]]) if (rnd() > 0.3) put_(x + a, y + h - 1 - Math.floor(rnd() * 2), k + b, 'leaf'); return; }
  if (z === 3) { const h = 2 + Math.floor(r * 3); for (let i = 0; i < h; i++) put_(x, y + i, k, 'cactus'); if (r > 0.3) { put_(x + 1, y + 1, k, 'cactus'); put_(x + 1, y + 2, k, 'cactus'); } if (r > 0.6) put_(x - 1, y + 2, k, 'cactus'); return; }
  if (z === 5) { if (r < 0.5) { for (let i = 0; i < 2; i++) put_(x, y + i, k, 'dark'); put_(x, y + 2, k, 'ore'); return; } }
  const h = 2 + Math.floor(r * 2); for (let i = 0; i < h; i++) put_(x, y + i, k, 'log'); crown(z === 9 || z === 10 ? 'blossom' : 'leaf', h);
}
export const PYR = { x: 57, k: 71 }; export const PLATES = [[50, 63], [57, 62], [63, 64]].map(([x, k]) => ({ x: x + 0.5, k: k + 0.5 })); const GIANT = [[4, 26, 0], [16, 130, 4], [60, 122, 6], [47, 142, 6], [23, 196, 8], [41, 172, 8]];
function decorate() {
  for (let i = 0; i < 330; i++) { const l = i % 2, d = 2 + Math.floor(rnd() * 8), x = l ? W - 1 + d : -d, k = -5 + Math.floor(rnd() * (K1 + 2)); if (x < 0 && k > 62 && k < 73) continue; treeAt(openD(x, k) > -3.5 ? () => {} : E, x, hg(x, k), k, zoneOf(clamp(x, 0, W - 1), k)); }
  for (let x = 1; x < W; x += 5) treeAt(E, x, hg(x, END + 4), END + 4, 9); // 城堡后面
  for (let y = 0; y < 5; y++) for (let k = 66; k < 70; k++) { E(-1, y - 1, k, 'water'); if (y > 2) E(-2, y, k, 'water'); } // 瀑布
  // 金字塔：里面是空的，前面有一扇门
  for (let y = 0; y < 6; y++) { const r = 6 - y; for (let a = -r; a <= r; a++) for (let b = -r; b <= r; b++) { if (y < 3 && Math.abs(a) < 4 && Math.abs(b) < 4) continue; if (y < 3 && Math.abs(a) < 2 && b < 0) continue; D(PYR.x + a, y, PYR.k + b, y > 4 ? 'goldb' : 'sstone'); } }
  for (const [x, k] of [[52, 80], [61, 47]]) for (let y = 0; y < 4; y++) D(x, y, k, 'sstone'); // 石柱
  // 天然石拱，木筏从底下穿过去
  for (let a = -4; a <= 4; a++) { const h = Math.round(5.5 - a * a * 0.12); for (let y = Math.abs(a) > 3 ? 0 : h - 1; y <= h; y++) for (let b = 0; b < 2; b++) D(riverX(72) + a, y, 72 + b, y === h ? 'moss' : 'stone'); }
  // 大蘑菇、水晶柱、老树：好看，也挡路
  for (const [x, k, z] of GIANT) { if (z === 0) { for (let y = 0; y < 6; y++) for (let a = 0; a < 2; a++) for (let b = 0; b < 2; b++) D(x + a, y, k + b, 'log'); for (let a = -3; a < 5; a++) for (let b = -3; b < 5; b++) for (let y = 5; y < 9; y++) if (Math.hypot(a - 0.5, b - 0.5, (y - 6) * 1.4) < 4.2) D(x + a, y, k + b, 'leaf'); }
    else if (z === 6) { for (let y = 0; y < 7; y++) for (let a = 0; a < 2; a++) for (let b = 0; b < 2; b++) D(x + a, y, k + b, 'snow'); for (let a = -4; a < 6; a++) for (let b = -4; b < 6; b++) { const d = Math.hypot(a - 0.5, b - 0.5); if (d < 4.8) D(x + a, 7, k + b, 'shroom'); if (d < 3.6) D(x + a, 8, k + b, 'shroom'); if (d < 2) D(x + a, 9, k + b, 'shroom'); } }
    else if (z === 8) for (const [a, b, h] of [[0, 0, 8], [1, 0, 6], [0, 1, 5], [-1, 0, 4], [2, 0, 3], [0, -1, 2]]) for (let y = 0; y < h; y++) D(x + a, y, k + b, 'crystal'); }
  // 雪橇道：雪堆出来的一条山梁
  for (const [x, k, y] of RIDES.sled.p) if (y > 0.9) for (let a = -1; a < 2; a++) for (let b = -1; b < 2; b++) { const cx = Math.floor(x) + a, ck = Math.floor(k) + b; for (let h = 0; h < Math.floor(y); h++) if (cx >= 0) D(cx, h, ck, h > 8 || h === Math.floor(y) - 1 ? 'snow' : h % 4 === 3 ? 'ice' : 'dark'); }
  for (let i = 0; i < 26; i++) { const x = 2 + Math.floor(rnd() * 60), k = 158 + Math.floor(rnd() * 42), z = zoneOf(x, k); if (z === 9 && hash(x, k) > 0.5 && !(x > 47 && x < 59 && k < 170)) treeAt(D, x, 0, k, 9); }
  for (const k of BRIDGE) for (let x = riverX(k) - 3; x <= riverX(k) + 3; x++) for (let b = 0; b < 3; b++) setFix(x, k + b, 0); setFix(9, 45, 0); setFix(9, 46, 0);
}
const GROUND = ['grass', 'grass', 'pave', 'sand', 'jungle', 'clay', 'moss', 'snow', 'dark', 'flower', 'pave']; const EDGE = ['grass', 'grass', 'stone', 'sstone', 'jungle', 'clay', 'moss', 'snow', 'dark', 'flower', 'grass'];
export const roadX = (k) => 32 + Math.round(Math.sin(k * 0.09) * 2.4);
// 盆地里的地：[常见的, 少见的, 占多少]
const FLOOR = [['grass', 'flower', 0.16], ['sand', 'sstone', 0.1], ['basalt', 'dark', 0.4], ['sand', 'grass', 0.12], ['grass', 'moss', 0.3], ['grass', 'flower', 0.2]];
// 冰雪国的两块冰湖
export const ice = (x, k) => layerOf(k) === 4 && hg(x, k) === 0 && (Math.hypot((x - 34) / 1.3, k - 768 + Math.sin(x * 0.5)) < 8 || Math.hypot(x - 33, (k - 838) / 1.2) < 6.5);
const NEWG = [0, 0, 0, ['seabed', 'seadeep', 0.3, 'mossrock'], ['snowg', 'snowg', 0.1, 'frost'], ['moon', 'moonr', 0.26, 'moondark']];
function gtile(x, k) { const l = layerOf(k); if (l > 2) { const g = NEWG[l]; return hg(x, k) > 0 ? (l === 4 && hash(x >> 1, k >> 1) > 0.4 ? 'snowg' : g[3]) : ice(x, k) ? 'icefloor' : Math.sin(x * 0.33 + Math.sin(k * 0.21) * 2) + Math.sin(k * 0.29 + Math.sin(x * 0.17) * 2) + hash(x, k) * 0.5 > 1.75 - g[2] ? g[1] : g[0]; } if (l === 2) { const v = hash(Math.floor(x / 3), Math.floor(k / 3)); return hg(x, k) > 0 ? 'dark' : k < 480 ? (v < 0.3 ? 'dirt' : 'clay') : k < 520 ? (v < 0.3 ? 'ice' : 'dark') : v < 0.3 ? 'moss' : 'dark'; }
  const a = areaAt(x, k); if (a >= 0) { const q = pool(x, k); if (q) return q === 2 ? 'lava' : 'water'; const A = AREAS[a]; if (k >= A.p[0] + 1 && k < A.p[1] && Math.abs(x - A.x) > A.rx * 0.45) return 'pave'; const F = FLOOR[a]; return hash(Math.floor(x / 3), Math.floor(k / 3)) < F[2] ? F[1] : F[0]; }
  if (x < 0 || x >= W || k >= END) return EDGE[zoneOf(clamp(x, 0, W - 1), k)]; if (inRiver(x, k)) return 'water'; const z = zoneSoft(x, k); if (Math.abs(x - roadX(k)) < 1.5) return z === 8 ? 'ice' : z === 0 || z === 2 ? 'sand' : 'pave'; const v = hash(Math.floor(x / 3), Math.floor(k / 3)); if (z === 2) return v < 0.45 ? 'pave' : 'grass'; if (z === 0) return v < 0.12 ? 'flower' : 'grass'; if (z === 5) return v < 0.25 ? 'dirt' : 'clay'; if (z === 7) return v < 0.22 ? 'ice' : 'snow'; if (z === 8) return v < 0.3 ? 'ice' : 'dark'; if (z === 9) return v < 0.8 ? 'flower' : 'grass'; if (z === 4) return v < 0.2 ? 'grass' : 'jungle'; if (z === 1) return k > 84 && v < 0.3 ? 'sand' : v < 0.15 ? 'flower' : 'grass'; return GROUND[z]; }
export const land = []; export const deck = []; export const rails = []; /* 铁轨、滑道、木桥：永远看得见，不能跟着「挡镜头就化掉」 */ // 地面、会挡镜头的摆设，都切成 16×16 一块
// 一步搭一点，中间能画进度条
export const layerOn = [0, 0, 0, 0, 0, 0]; // 哪几层已经搭好了
export function layout() { // 只算格子，不画：哪里挡路、摆设在哪儿
  seed = 11; edge.clear(); deco.clear(); vox.clear(); fix.fill(0); for (let x = X0; x < X1; x++) for (let k = 0; k < END; k++) if (x >= 0 && x < W ? inRiver(x, k) : pool(x, k)) fix[id(x, k)] = 2; decorate(); layerOn.fill(0); land.length = deck.length = rails.length = 0;
}
export function* buildLand(L) {
  if (layerOn[L]) return; layerOn[L] = 1; if (L === 1) return; const R = LAYERS[L], cx0 = Math.floor(R.x0 / 16), cx1 = Math.ceil(R.x1 / 16), ck0 = Math.floor(R.k0 / 16), ck1 = Math.ceil(R.k1 / 16);
  const bag = (m) => { const g = new Map(); if (L) return g; for (const q of m.values()) { const b = Math.floor(q[0] / 16) * 1000 + Math.floor((-q[2] - 1) / 16); if (!g.has(b)) g.set(b, []); g.get(b).push(q); } return g; }; const eg = bag(edge), dg = bag(deco);
  for (let cx = cx0; cx < cx1; cx++) { for (let ck = ck0; ck < ck1; ck++) { const x0 = cx * 16, k0 = ck * 16, b = cx * 1000 + ck;
    const m = make(() => {
      for (let x = Math.max(R.x0, x0); x < Math.min(R.x1, x0 + 16); x++) for (let k = Math.max(R.k0, k0); k < Math.min(R.k1, k0 + 16); k++) { const h = hg(x, k); let low = Math.min(h, Math.max(hg(x + 1, k), -1), Math.max(hg(x - 1, k), -1), Math.max(hg(x, k + 1), -1), Math.max(hg(x, k - 1), -1)); const g = gtile(x, k); for (let y = Math.min(low, h - 1); y < h; y++) { const t = y === h - 1 ? g : g === 'grass' || g === 'flower' || g === 'jungle' ? 'dirt' : g === 'snow' || g === 'moss' ? 'dark' : L === 2 && hash(x + y * 3, k - y) > 0.86 ? ['ore', 'coal', 'crystal', 'iron'][(x + y + k) & 3] : g; cube(x, y, -k - 1, B[t], solE, 1, t === 'lava' ? 1.25 : 1); } }
      for (const [x, y, z, t] of eg.get(b) || []) cube(x, y, z, B[t], solE); }); if (m.n) land.push({ x: x0 + 8, k: k0 + 8, m, L });
    if (L) continue; const d = make(() => { for (const [x, y, z, t] of dg.get(b) || []) cube(x, y, z, B[t], solD); }); if (d.n) deck.push({ x: x0 + 8, k: k0 + 8, m: d, L }); const w = make(() => tracks(x0, k0)); if (w.n) rails.push({ x: x0 + 8, k: k0 + 8, m: w, L }); } yield (cx - cx0 + 1) / (cx1 - cx0); }
}
const STEEL = hex('#dbe3ee'), WOOD = hex('#7a4b22'), RED = hex('#e2503f'), POST = hex('#f3e3c0');
function tracks(x0, k0) {
  const inn = (p) => p[0] >= x0 && p[0] < x0 + 16 && p[1] >= k0 && p[1] < k0 + 16;
  for (const id of ['cart', 'coaster', 'sled']) { const r = RIDES[id]; for (let i = 0; i < r.p.length - 1; i++) { const a = r.p[i], b = r.p[i + 1]; if (!inn(a)) continue; const n = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, sx = (b[1] - a[1]) / n, sk = -(b[0] - a[0]) / n; const q = (p, s, y) => [p[0] + sx * s, p[2] + y, -(p[1] + sk * s)]; const col = id === 'coaster' ? RED : id === 'sled' ? hex('#8fc7f0') : STEEL;
    for (const s of [-0.55, 0.55]) beam(q(a, s, id === 'sled' ? 0.02 : 0.05), q(b, s, id === 'sled' ? 0.02 : 0.05), 0.12, 0.09, col); if (id !== 'sled' && i % 2 === 0) beam(q(a, -0.85, 0), q(a, 0.85, 0), 0.3, 0.05, id === 'cart' ? WOOD : POST); if (id === 'coaster' && i % 9 === 0 && a[2] > 1.2 && !(Math.abs(a[0] - PYR.x - 0.5) < 4 && Math.abs(a[1] - PYR.k - 0.5) < 4)) { const p = q(a, 0, 0); box(p[0] - 0.14, 0, p[2] - 0.14, 0.28, a[2], 0.28, POST, null, 30); } } }
  for (const k of BRIDGE) if (inn([riverX(k), k])) for (let x = riverX(k) - 3; x <= riverX(k) + 3; x++) box(x + 0.04, -0.12, -k - 3, 0.92, 0.18, 3, hex(x % 2 ? '#b9793c' : '#a8692f'));
  if (inn([13, 45])) for (let i = 0; i < 4; i++) box(9.04 + i, -0.12, -47, 0.92, 0.2, 2, hex(i % 2 ? '#b9793c' : '#a8692f'));
}
// ---- 挖得动的 ----
export const HP = { log: 3, clay: 3, shroom: 2, bomb: 1, pumpkin: 4, sand: 4, stone: 8, coal: 8, crate: 6, honey: 6, bamboo: 9, cactus: 6, ore: 24, dark: 21, iron: 60, ice: 44, snow: 20, crystal: 130, lock: 1e9 };
export const GIVE = { log: 'wood', shroom: 'wood', pumpkin: 'wood', bamboo: 'wood', cactus: 'wood', honey: 'wood', clay: 'stone', sand: 'stone', stone: 'stone', dark: 'stone', ice: 'stone', snow: 'stone', coal: 'coal', ore: 'copper', iron: 'iron', crystal: 'crystal' };
export const COL = new Array(NN).fill(null); export const hc = new Uint8Array(NN); export const CK = [], CK2 = [], CK3 = []; /* CK：中间那块老地图的柱子（存档按它的顺序）；CK2：飞天遁地的；CK3：海底、冰雪国、月亮上的。各存各的，加新地图不会把旧存档挤乱 */ export const dset = LAYERS.map(() => new Set()); // 每层一份：哪几块要重画
 export const chunks = new Map(); export const live = new Set();
export const at = (x, k) => (inn(x, k) ? COL[id(x, k)] : null); export const count = () => { let n = 0; for (const c of COL) if (c) n += c.length; return n; };
export const mark = (x, k) => { for (let a = -1; a < 2; a += 2) for (let b = -1; b < 2; b += 2) if (inn(x + a, k + b)) dset[layerOf(k)].add(((x + a + OX) >> 3) * 128 + ((k + b) >> 3)); };
export const settle = (x, k) => { const c = at(x, k); let n = 0; while (c && n < c.length && !c[n].off) n++; hc[id(x, k)] = n; }; const solC = (x, y, z) => { const k = -z - 1; return y < 0 || (inn(x, k) && y < hc[id(x, k)]); };
export function putCol(x, k, list, force) { if (!inn(x, k) || (fix[id(x, k)] && !force)) return; COL[id(x, k)] = list.map((t) => ({ t, hp: HP[t], off: 0, fl: 0, v: 0 })); hc[id(x, k)] = list.length; mark(x, k); }
export function mound(cx, k0, r, h, mix, hole) { for (let x = cx - r; x <= cx + r; x++) for (let k = k0 - r; k <= k0 + r; k++) { const q = Math.hypot(x - cx, k - k0), d = q + hash(x, k) * 0.9; if (d > r || (hole && q < hole)) continue; putCol(x, k, Array.from({ length: Math.max(1, Math.round(h * (1 - (d / r) ** 2) + 0.4)) }, (_, y) => mix(x, y, k, hash(x * 3 + y, k * 2 - y)))); } }
const vein = (x, y, k, f) => Math.sin(x * 0.9 + k * 0.5 + y * 0.8 + f) + Math.sin(k * 0.8 - x * 0.4 + f * 2) > 1.05; const field = (x0, x1, k0, k1, p, fn) => { for (let x = x0; x <= x1; x++) for (let k = k0; k <= k1; k++) if (hash(x * 1.7, k * 2.3) < p) putCol(x, k, fn(x, k, hash(k, x))); }; const rep = (t, n) => Array(n).fill(t);
export const TREES = [[20, 5], [44, 5], [12, 7], [50, 9], [24, 10], [8, 13], [38, 11], [56, 6], [29, 13], [18, 25], [45, 28], [28, 28], [36, 26], [58, 27], [10, 20], [30, 33], [55, 33], [14, 52], [18, 66], [15, 84], [22, 54], [42, 70], [12, 146], [44, 186]];
export function layBlocks() {
  COL.fill(null); hc.fill(0); CK.length = CK2.length = CK3.length = 0; live.clear(); for (const d of dset) d.clear(); for (const c of chunks.values()) c.n = 0;
  const speck = [0.012, 0.02, 0.03, 0.03]; const rich = [(h) => (h > 0.94 ? 'clay' : h < 0.05 ? 'pumpkin' : 'log'), (h, x, y, k) => (vein(x, y, k, 2) ? 'iron' : h > 0.88 ? 'coal' : 'stone'), (h, x, y, k) => (vein(x, y, k, 4) ? 'iron' : h > 0.9 ? 'crystal' : h > 0.45 ? 'ore' : 'dark'), (h) => (h > 0.6 ? 'crystal' : 'ice')];
  GATES.forEach((w, i) => { for (let x = 0; x < W; x++) for (let k = w.k; k < w.k + w.d; k++) putCol(x, k, Array.from({ length: w.h + (hash(x, k) > 0.8 ? 1 : 0) }, (_, y) => (hash(x + y * 7, k * 5) < speck[i] ? 'bomb' : rich[i](hash(x * 2 + y, k + y * 3), x, y, k)))); });
  // 小树林：南瓜地、蘑菇丛、小煤山
  for (let x = 4; x < 13; x += 2) for (let k = 30; k < 35; k += 2) putCol(x, k, ['pumpkin']); for (const [x, k] of [[2, 16], [40, 31], [60, 21]]) for (let a = 0; a < 3; a++) for (let b = 0; b < 3; b++) putCol(x + a, k + b, rep('shroom', a === 1 && b === 1 ? 3 : 2)); mound(57, 13, 4, 3, (x, y, k, h) => (h > 0.75 ? 'coal' : h > 0.4 ? 'clay' : 'stone'));
  // 小河湾：黏土坡、蜂蜜树、河上漂的木箱木桶
  mound(16, 75, 4, 4, (x, y, k, h) => (h > 0.8 ? 'coal' : 'clay')); for (const [x, k] of [[17, 59], [3, 60]]) { putCol(x, k, ['log', 'log', 'honey', 'honey']); putCol(x + 1, k, ['honey', 'honey']); } for (let k = 50; k < 88; k += 4) if (k !== 54 && k !== 58 && k !== 78) putCol(riverX(k) + (k % 8 ? -1 : 1), k, [k % 8 ? 'log' : 'crate'], true); mound(3, 84, 3, 3, (x, y, k, h) => (h > 0.6 ? 'ore' : 'clay'));
  // 石头坡
  mound(27, 63, 7, 6, (x, y, k, h) => (vein(x, y, k, 0) ? 'ore' : h > 0.86 ? 'coal' : h < 0.05 ? 'bomb' : 'stone'), 1.6); mound(38, 57, 5, 5, (x, y, k, h) => (vein(x, y, k, 1) ? 'coal' : h > 0.9 ? 'ore' : 'stone')); mound(33, 82, 5, 5, (x, y, k, h) => (vein(x, y, k, 3) ? 'ore' : h < 0.08 ? 'bomb' : 'clay'));
  // 沙漠：一碰就塌的沙丘、仙人掌、金字塔的门和里面的箱子
  mound(48, 73, 4, 4, () => 'sand'); mound(59, 55, 4, 4, (x, y, k, h) => (h > 0.92 ? 'ore' : 'sand')); mound(60, 86, 4, 4, (x, y, k, h) => (vein(x, y, k, 2) ? 'iron' : 'sand')); field(45, 62, 48, 90, 0.035, (x, k, h) => rep('cactus', 1 + Math.round(h * 2)));
  for (let a = -1; a < 2; a++) putCol(PYR.x + a, PYR.k - 5, rep('lock', 3), true); for (const [a, b] of [[-3, 3], [3, 3], [-3, 0], [3, 0], [0, 2]]) putCol(PYR.x + a, PYR.k + b, ['crate'], true); for (let a = -1; a < 2; a++) for (let b = -1; b < 2; b++) putCol(9 + a, 128 + b, rep('bamboo', a || b ? 4 : 2));
  // 竹林
  field(2, 19, 113, 145, 0.3, (x, k, h) => rep('bamboo', 4 + Math.round(h * 3))); mound(6, 106, 3, 3, (x, y, k, h) => (h > 0.7 ? 'coal' : 'stone'));
  // 铜矿山
  mound(30, 126, 9, 8, (x, y, k, h) => (vein(x, y, k, 0) ? 'iron' : vein(x, y, k, 2) ? 'ore' : h > 0.9 ? 'coal' : 'dark')); mound(40, 121, 4, 4, (x, y, k, h) => (vein(x, y, k, 1) ? 'iron' : h > 0.8 ? 'coal' : 'dark')); mound(24, 142, 4, 4, (x, y, k, h) => (vein(x, y, k, 3) ? 'coal' : 'dark'));
  // 蘑菇谷：满山炸果子
  mound(53, 116, 6, 6, (x, y, k, h) => (h < 0.16 ? 'bomb' : vein(x, y, k, 5) ? 'crystal' : vein(x, y, k, 1) ? 'iron' : 'dark'), 1.6); mound(58, 138, 5, 5, (x, y, k, h) => (h < 0.1 ? 'bomb' : vein(x, y, k, 2) ? 'ore' : 'shroom')); field(44, 62, 125, 131, 0.16, (x, k, h) => rep('shroom', 1 + Math.round(h * 2))); putCol(46, 110, ['log', 'honey', 'honey']);
  // 雪山、水晶洞、花海
  mound(17, 178, 3, 4, (x, y, k, h) => (h > 0.7 ? 'crystal' : 'ice')); mound(3, 193, 4, 4, (x, y, k, h) => (vein(x, y, k, 0) ? 'crystal' : 'snow')); field(17, 22, 160, 172, 0.12, (x, k, h) => rep('snow', 1 + Math.round(h * 2)));
  mound(29, 180, 7, 7, (x, y, k, h) => (vein(x, y, k, 0) ? 'crystal' : h > 0.85 ? 'iron' : 'ice'), 1.6); mound(38, 190, 5, 6, (x, y, k, h) => (vein(x, y, k, 2) ? 'crystal' : h < 0.06 ? 'bomb' : 'dark'));
  mound(56, 190, 5, 5, (x, y, k, h) => (vein(x, y, k, 1) ? 'crystal' : h > 0.8 ? 'iron' : 'clay')); for (let x = 46; x < 62; x += 2) for (const k of [176, 178]) putCol(x, k, ['pumpkin']); for (const [x, k] of [[61, 170], [46, 172]]) putCol(x, k, ['log', 'honey', 'honey', 'honey']);
  for (const [x, k] of [[27, 63], [53, 116], [29, 180], [61, 50], [3, 104], [62, 146], [2, 156], [62, 200], [3, 72]]) putCol(x, k, ['crate']);
  for (let x = 0; x < W; x++) for (let k = 0; k < END; k++) if (COL[id(x, k)]) CK.push(id(x, k));
  extra(); for (let i = 0; i < NN; i++) if (COL[i] && !(xOf(i) >= 0 && xOf(i) < W && kOf(i) < END)) (kOf(i) < 580 ? CK2 : CK3).push(i);
}
let extra = () => {}; export const setExtra = (f) => { extra = f; }; // 地标那边要挖的（marks.js 给）
export function rebuildChunk(q) { const cx = (q >> 7) * 8 - OX, c0 = (q & 127) * 8; dset[layerOf(c0)].delete(q); let m = chunks.get(q); if (!m) { m = newMesh(); m.x = cx + 4; m.k = c0 + 4; m.L = layerOf(c0); chunks.set(q, m); }
  put(m, () => { for (let x = cx; x < cx + 8; x++) for (let k = c0; k < c0 + 8; k++) { const c = at(x, k); if (!c) continue; for (let y = 0; y < c.length; y++) { const b = c[y]; if (b.off || b.hp < HP[b.t]) cube(x, y + b.off, -k - 1, B[b.t], null, b.off ? 1 : 0.86 + 0.14 * b.hp / HP[b.t], b.fl > 0 ? 1.5 : 1); else cube(x, y, -k - 1, B[b.t], solC); } } }); }
// ---- 踏板盖出来的房子 ----
const house = (hx, hk, wall = 'plank', post = 'log', roof = 'roof') => { const o = [], add = (x, y, k, t) => o.push([hx + x, y, hk + k, t]); for (let y = 0; y < 3; y++) for (let x = 0; x < 5; x++) for (let k = 0; k < 4; k++) { if ((x > 0 && x < 4 && k > 0 && k < 3) || (k === 0 && x === 2 && y < 2)) continue; add(x, y, k, y === 1 && k === 0 && (x === 1 || x === 3) ? 'ice' : (x === 0 || x === 4) && (k === 0 || k === 3) ? post : wall); } for (let r = 0; r < 3; r++) for (let x = -1 + r; x < 6 - r; x++) for (let k = -1; k < 5; k++) if (r === 2 || x === -1 + r || x === 5 - r || k === 0 || k === 3) add(x, 3 + r, k, roof); return o; };
function well(hx, hk) { const o = []; for (let x = 0; x < 4; x++) for (let k = 0; k < 4; k++) o.push([hx + x, 0, hk + k, x % 3 && k % 3 ? 'water' : 'stone']); for (let y = 1; y < 4; y++) for (const [x, k] of [[0, 0], [3, 0], [0, 3], [3, 3]]) o.push([hx + x, y, hk + k, 'log']); for (let x = 0; x < 4; x++) for (let k = 0; k < 4; k++) o.push([hx + x, 4, hk + k, 'roof']); for (let x = 1; x < 3; x++) for (let k = 1; k < 3; k++) o.push([hx + x, 5, hk + k, 'roof']); return o; }
function smith(hx, hk) { const o = []; for (let y = 0; y < 4; y++) for (let x = 0; x < 6; x++) for (let k = 0; k < 4; k++) { if ((x > 0 && x < 5 && k > 0 && k < 3) || (k === 0 && x > 0 && x < 4 && y < 3)) continue; o.push([hx + x, y, hk + k, y === 0 || x === 5 ? 'stone' : 'brick']); } for (let x = -1; x < 7; x++) for (let k = -1; k < 5; k++) o.push([hx + x, 4, hk + k, 'dark']); for (let y = 5; y < 8; y++) o.push([hx + 4, y, hk + 2, 'brick']); return o; }
function pavilion(hx, hk) { const o = []; for (let y = 0; y < 4; y++) for (const [x, k] of [[0, 0], [4, 0], [0, 4], [4, 4]]) o.push([hx + x, y, hk + k, 'bamboo']); for (let r = 0; r < 4; r++) for (let x = -1 + r; x < 6 - r; x++) for (let k = -1 + r; k < 6 - r; k++) o.push([hx + x, 4 + r, hk + k, r === 3 ? 'goldb' : 'leaf']); return o; }
function shroomHut(hx, hk) { const o = []; for (let y = 0; y < 4; y++) for (let x = 0; x < 4; x++) for (let k = 0; k < 4; k++) if ((x % 3 === 0 || k % 3 === 0) && !(k === 0 && x > 0 && x < 3 && y < 2)) o.push([hx + x, y, hk + k, 'snow']); for (let r = 0; r < 3; r++) for (let x = -2 + r; x < 6 - r; x++) for (let k = -2 + r; k < 6 - r; k++) o.push([hx + x, 4 + r, hk + k, 'shroom']); return o; }
function mill(hx, hk) { const o = []; for (let y = 0; y < 8; y++) { const r = y < 4 ? 0 : 1; for (let x = r; x < 5 - r; x++) for (let k = r; k < 5 - r; k++) if ((x === r || x === 4 - r || k === r || k === 4 - r) && !(k === 0 && x === 2 && y < 2)) o.push([hx + x, y, hk + k, y < 4 ? 'pave' : 'plank']); } for (let r = 0; r < 3; r++) for (let x = r; x < 5 - r; x++) for (let k = r; k < 5 - r; k++) o.push([hx + x, 8 + r, hk + k, 'roof']); return o; }
function castle(hx, hk) { const o = [], add = (x, y, k, t) => o.push([hx + x, y, hk + k, t]); for (let y = 0; y < 5; y++) for (let x = 0; x < 17; x++) for (let k = 0; k < 7; k++) { if ((x > 0 && x < 16 && k > 0 && k < 6) || (k === 0 && x > 6 && x < 10 && y < 4)) continue; if (y === 4 && (x + k) % 2) continue; add(x, y, k, y === 2 && x % 4 === 2 ? 'ice' : 'pave'); } for (const [x, k, h] of [[0, 0, 8], [14, 0, 8], [0, 4, 7], [14, 4, 7], [7, 3, 11]]) { for (let y = 0; y < h; y++) for (let a = 0; a < 3; a++) for (let b = 0; b < 3; b++) if (a !== 1 || b !== 1) add(x + a, y, k + b, y === h - 2 && (a === 1 || b === 1) ? 'goldb' : y === 0 ? 'stone' : 'pave'); for (let r = 0; r < 2; r++) for (let a = r ? 0 : -1; a < (r ? 3 : 4); a++) for (let b = r ? 0 : -1; b < (r ? 3 : 4); b++) add(x + a, h + r, k + b, 'roof'); add(x + 1, h + 2, k + 1, 'goldb'); } return o; }
export const builds = {}; export const clearMeshes = () => { chunks.clear(); land.length = deck.length = rails.length = 0; for (const n in builds) delete builds[n]; }; // 换了一块画布：上一块的都不能再用，用了手机会直接崩
// 手机说内存不够：不在的那几层先还掉，回去时再搭
export function dropLayer(L) { layerOn[L] = 0; for (const a of [land, deck, rails]) for (let i = a.length; i--;) if (a[i].L === L) { drop(a[i].m); a.splice(i, 1); } for (const [q, c] of [...chunks]) if (c.L === L) { drop(c); chunks.delete(q); dset[L].add(q); } }
export function layBuilds() { const old = { ...builds }; Object.assign(builds, { 小屋: { l: house(22, 20) }, 水井: { l: well(24, 47) }, 铁匠铺: { l: smith(23, 104) }, 凉亭: { l: pavilion(8, 104) }, 蘑菇屋: { l: shroomHut(51, 104) }, 风车: { l: mill(51, 161), hub: [53.5, 7.5, 161] }, 城堡: { l: castle(24, 215) } }); for (const n in builds) { const b = builds[n]; b.n = 0; b.m = old[n] ? old[n].m : newMesh(); b.m.n = 0; b.x = b.l[0][0] + 3; b.k = b.l[0][2] + 2; } }
export function growBuild(b, n) { b.n = n; const s = new Set(); for (let i = 0; i < n; i++) { const [x, y, k] = b.l[i]; s.add(key(x, y, -k - 1)); vox.add(key(x, y, -k - 1)); if (y < 2 && !fix[id(x, k)]) setFix(x, k, 3); } const sol = (x, y, z) => y < 0 || s.has(key(x, y, z)); put(b.m, () => { const seen = new Set(); for (let i = n; i--;) { const [x, y, k, t] = b.l[i], q = key(x, y, -k - 1); if (seen.has(q)) continue; seen.add(q); cube(x, y, -k - 1, B[t], sol); } }); }
export const clearBuildFix = () => { for (let i = 0; i < fix.length; i++) if (fix[i] === 3) fix[i] = 0; for (const n in builds) for (const [x, y, k] of builds[n].l) if (!deco.has(key(x, y, -k - 1))) vox.delete(key(x, y, -k - 1)); };
