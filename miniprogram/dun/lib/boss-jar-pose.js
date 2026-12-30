// ⚠️ 自动生成：从 public/js 复制过来，不要在这里改。改 public/js 里的原文件，再运行 scripts/sync-core.sh
// 罐子精的动作时间表（格式和 boss-mush-pose.js 一样）。毫秒是照这份时间表定的，写规则时照着 HIT 里的数
import { ART } from './boss-jar-art.js'; const { PI, floor, abs, min, max } = Math; const cl = (v, a = 0, b = 1) => max(a, min(b, v));
export const HIT = { slam: { d: 1650, warn: 380, hit: 800 }, dash: { d: 1900, warn: 260, hit: 780, run: [700, 1340] }, orbs: { d: 2050, warn: 420, hit: [1010, 1200, 1390] }, spin: { d: 3000, warn: 300, hit: 520, stop: 2150 }, rain: { d: 2400, warn: 200, hit: [330, 730, 1130, 1530] } };
export const ROLL = { tuck: 620, spin: 900, back: 560, up: 620, miss: 1500 }; // 缩进去、原地转、弹回来、立起来再转、没撞到自己停
const seqOf = (n, a, b, step, names, o = {}) => { const l = []; for (let i = 0, t = a; t < b; i++, t += step) l.push([Math.round(t), names[i % names.length], { in: step * 0.8, ...o }]); return l; };
const SEQ = {
  idle: [[0, 'i0', { in: 260 }], [620, 'i1', { in: 280 }], [1320, 'i0', { in: 260 }], [1820, 'i2', { in: 260 }], [2380, 'i0', { in: 240 }]],
  fid1: [[0, 'f0', { in: 150 }], [260, 'f1', { in: 90 }], [480, 'f0', { in: 90 }], [700, 'f1', { in: 90 }], [920, 'f0', { in: 90 }], [1140, 'f1', { in: 90, s: -0.02 }], [1560, 'i0', { in: 190 }]],
  fid2: [[0, 'f2', { in: 160, s: -0.03 }], [620, 'f2', { sh: 0.8, s: 0.03 }], [1050, 'g0', { in: 120 }], [1330, 'i0', { in: 200 }]],
  slam: [[0, 'a0', { s: -0.03 }], [200, 'a1', { l: -8 }], [430, 'a2', { l: -16, s: 0.03 }], [715, 'a3', { in: 55, l: 10 }], [792, 'a4', { in: 45, s: -0.05 }], [1140, 'a5', { sh: 0.6 }], [1560, 'i2', { in: 170 }]],
  dash: [[0, 'c0', { l: 6 }], [170, 'c1', { l: -4 }], [300, 'c0', { l: 8, in: 80 }], [430, 'c1', { l: -16, s: -0.04 }], [690, 'c2', { in: 60 }], ...seqOf('dash', 790, 1330, 92, ['c3', 'c4']), [1340, 'c5', { in: 80, l: -14 }], [1700, 'i2', { in: 190 }]],
  orbs: [[0, 'b0', { l: -12, s: 0.03 }], [420, 'b1', { s: 0.04, sh: 1.1, in: 120 }], [850, 'b2', { l: -12 }], [990, 'b3', { in: 50, l: 8 }], [1090, 'b2', { in: 60 }], [1180, 'b4', { in: 50 }], [1280, 'b2', { in: 60 }], [1370, 'b3', { in: 50, l: 8 }], [1600, 'b5', { in: 150 }], [1960, 'i0', { in: 180 }]],
  spin: [[0, 'n0', { l: -12, s: -0.04 }], ...seqOf('spin', 430, 2130, 70, ['n1', 'n2', 'n3', 'n4']), [2150, 'n5', { in: 120, l: 8 }], [2480, 'n5', { l: -12 }], [2860, 'i2', { in: 170 }]],
  rain: [[0, 'g0', { s: -0.04, sh: 1 }], [180, 'r0', { in: 90 }], [330, 'r1', { in: 50, s: -0.04 }], [580, 'r2', { in: 90 }], [730, 'r1', { in: 50, s: -0.04 }], [980, 'r0', { in: 90 }], [1130, 'r1', { in: 50, s: -0.04 }], [1380, 'r2', { in: 90 }], [1530, 'r1', { in: 50, s: -0.05 }], [1900, 'b5', { in: 170 }], [2300, 'i2', { in: 170 }]],
  mad: [[0, 'g0', { s: -0.06, sh: 1.8 }], [480, 'g1', { l: -10, s: 0.04, sh: 0.6 }], [860, 'g2', { l: 10, in: 60 }], [1010, 'g3', { in: 80 }], [1140, 'g2', { in: 80 }], [1270, 'g3', { in: 80 }], [1400, 'g2', { in: 80 }], [1620, 'i2', { in: 190 }]],
  hurt: [[0, 'o1', { l: -12, in: 50 }], [330, 'o2', { in: 120 }], [760, 'i0', { in: 190 }]],
  intro: [[0, 'h0', {}], [620, 'h0', { sh: 1.4 }], [800, 'h0', {}], [1000, 'h1', { in: 90 }], [1700, 'h2', { in: 110 }], [2020, 'g1', { s: 0.03 }], [2300, 'g2', { l: 8, in: 60 }], [2440, 'g3', { in: 80 }], [2570, 'g2', { in: 80 }], [2700, 'g3', { in: 80 }], [2920, 'i2', { in: 190 }]],
  burst: [[0, 'v0', { in: 40 }]], weakhit: [[0, 'l3', { in: 50, s: -0.05 }], [300, 'l1', { in: 120 }]],
  getup: [[0, 'e2', { in: 100, sh: 1.2 }], [460, 'e3', { in: 90, sh: 1.6 }], [900, 'e4', { in: 60, s: 0.05 }], [1160, 'g0', { in: 110, sh: 1 }], [1420, 'i2', { in: 180 }]],
  dead: [[0, 'o1', { l: -10, in: 50 }], [300, 'k0', { sh: 0.8 }], [800, 'k1', { in: 120, s: -0.04 }], [1200, 'k2', { in: 90, br: 1 }]] /* 掉落在 1.85 秒出来：碎片要在那之前淡掉 */, deadL: [[0, 'l3', { in: 50, s: -0.05 }], [380, 'l1', { in: 150 }], [980, 'k2', { in: 180, br: 1 }]],
  tuck: [[0, 'i2', { s: -0.05 }], [90, 'j0', { in: 110, s: -0.08, sh: 0.8 }], [360, 'j1', { in: 60, s: -0.04 }], [500, 'j2', { in: 50 }]],
  miss: [[0, 'm0', { in: 90 }], [480, 'm1', { in: 130, l: -8 }], [1000, 'm2', { in: 140, sh: 0.7 }], [1420, 'i2', { in: 170 }]],
};
const SUB = {}; for (const n of ['j1', 'j2', 's0', 's1', 's2', 'z0', 'z1', 'z2', 'z3', 'y0', 'y1', 'y2', 'y3', 'x0', 'x1', 'x2', 'h0']) SUB[n] = 'j2'; for (const n of ['l0', 'l1', 'l2', 'l3', 'e2', 'k2', 'v0']) SUB[n] = 'l0'; // 大图没下好时先用小图里的这三张顶着
// 滚：四个方向各画了一张（罐口朝上、朝前、朝下、朝后），中间的角度拿最近的那张转，最多转 45 度，光还是从上面来
const FACES = [['z3', 'z0', 'z1', 'z2'], ['y3', 'y0', 'y1', 'y2']];
export const rollPose = (a, crack) => { const q = floor(a / 90 + 0.5); return [FACES[crack ? 1 : 0][((q % 4) + 4) % 4], a - q * 90]; };
const RART = ART.P.z1[3] * (192.5 / 394); // 罐身半径（图里的单位）
const low = (n) => (RART - ART.P[n][6] * 0.9) * (214 / ART.H); // 每张图的圆心不一样高，补上差的，罐子才一直贴着地滚
const SPIN = [['j2', 's0', 's1', 's2'], ['x2', 's0', 's1', 's2']];
const high = (l) => Math.max(...l.map((n) => ART.P[n]?.[4] || 0));
export default {
  tall: high(['i0', 'i1', 'i2', 'f0', 'f1', 'f2', 't0', 't1', 'w0', 'w1', 'w2', 'w3', 'w4', 'w5']), top: (e) => (e.st === 'move' || e.st === 'hurt' ? 0 : high(['getup'].flatMap((k) => SEQ[k].map((q) => q[1])))), // 走动时最高多高；玩法里、爬起来时最高多高：镜头照着它让出头顶
  art: ART, SEQ, stand: 'bp_jar_s', sub: (n) => SUB[n] || 'i0', any: 'rain', fall: 'v0',
  AIR: new Set(['z0', 'z1', 'z2', 'z3', 'y0', 'y1', 'y2', 'y3', 'x0', 'x1', 'v0']), LIE: new Set(['h0', 'h1', 'j1', 'j2', 's0', 's1', 's2', 'x2', 'l0', 'l1', 'l2', 'l3', 'e2', 'e3', 'k1', 'k2', 'm0', 'm1']),
  weak: { first: 'burst', ms: 340, loop: ['l0', 'l1', 'l0', 'l2'], each: 420 }, dash: (e) => e.act === 'dash' && e.t > 690 && e.t < 1360,
  own: { roll(s, e, { play, one }) { const t = e.t; const j = e.jp; const c = e.crack ? 1 : 0; s.up = 0;
    if (j === 'tuck') play('tuck', t); else if (j === 'miss') play('miss', t);
    else if (j === 'spin') { const u = cl(t / e.spinT); const turn = e.spinT * (0.35 * u + 0.65 * u * u) / 1000 * 4.2; const n = SPIN[c][floor(turn * 4) % 4]; one(n, 40); s.q = { l: Math.sin(t / 60) * 9 * u, s: 0.02 }; s.hold = 1; }
    else if (j === 'roll') { const [n, d] = rollPose(e.ang, c); one(n, 20); s.rot = (d * PI) / 180 / 1.6; s.up = low(n); } else if (j === 'hit') { one('x0', 20); s.up = low('x0'); }
    else if (j === 'back') { one('x1', 40); s.up = low('x1'); s.rot = -0.5 * (1 - cl(t / ROLL.back)); } else if (j === 'up') { one('x2', 60); s.q = { l: 26 * Math.exp(-t / 260) * Math.sin(t / 55) }; s.hold = 1; } } },
};
