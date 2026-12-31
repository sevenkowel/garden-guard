// ⚠️ 自动生成：从 public/js 复制过来，不要在这里改。改 public/js 里的原文件，再运行 scripts/sync-core.sh
// 断翅石像的动作时间表（格式和 boss-mush-pose.js 一样）。他清高、轻巧：踮着脚走，像白鹭；翅膀总是慢半拍到。毫秒是照这份时间表定的，写规则时照着 HIT、FLY 里的数
import { ART } from './boss-wing-art.js'; const { sin, min, max } = Math;
export const HIT = { sweep: { d: 1800, warn: 360, hit: 800 }, dash: { d: 1900, warn: 320, hit: 760, run: [760, 1180] }, leap: { d: 2100, warn: 420, hit: 1080, up: [400, 1080] }, orbs: { d: 1800, warn: 300, hit: 820 }, waves: { d: 1900, warn: 340, hit: 860 } };
export const FLY = { up: 900, toss: 620, back: 520, hit: 340, fall: 430, crash: 620, z: 196, dive: 300, rest: 1500 }; // 飞起来、甩羽毛（第几毫秒甩出去）、甩完、被扎中愣一下、掉下来、趴着缓一缓；z 胸口离地多高；dive 累了自己落下来要多久、rest 落地喘多久
const SEQ = {
  idle: [[0, 'i0', { in: 300 }], [560, 'i1', { in: 340 }], [1300, 'i0', { in: 300 }], [1780, 'i2', { in: 300 }], [2380, 'i0', { in: 260 }]],
  fid1: [[0, 'f0', { in: 260 }], [1100, 'f0', { l: 8, s: -0.03 }], [1900, 'i2', { in: 280 }], [2500, 'i0', { in: 260 }]],
  fid2: [[0, 'f1', { in: 240 }], [500, 'f1', { l: -7 }], [900, 'f1', { l: 7 }], [1300, 'f1', { l: -7 }], [1750, 'i1', { in: 260 }], [2250, 'i0', { in: 240 }]],
  sweep: [[0, 'a0', { in: 150, l: -6 }], [310, 'a1', { in: 150, l: -12, s: -0.03 }], [650, 'a2', { in: 70, l: 6 }], [765, 'a3', { in: 50, l: 14 }], [960, 'a4', { in: 100, l: 8 }], [1240, 'a5', { in: 170 }], [1620, 'i1', { in: 210 }]],
  dash: [[0, 'd0', { in: 150, s: -0.04 }], [330, 'd1', { in: 140, l: -14, s: -0.03 }], [740, 'd2', { in: 60 }], [1180, 'd3', { in: 70, l: -14 }], [1560, 'a5', { in: 170 }], [1760, 'i0', { in: 200 }]],
  leap: [[0, 'c0', { in: 130, s: -0.05 }], [300, 'c1', { in: 80, s: 0.05 }], [450, 'c2', { in: 90 }], [860, 'c3', { in: 60 }], [1075, 'c4', { in: 40, s: -0.05 }], [1500, 'c5', { in: 190 }], [1900, 'i2', { in: 220 }]],
  orbs: [[0, 'b0', { in: 170, s: -0.03 }], [500, 'b0', { sh: 0.7, s: -0.05 }], [790, 'b1', { in: 60, l: 12 }], [1160, 'b2', { in: 170 }], [1620, 'i0', { in: 220 }]],
  waves: [[0, 'v0', { in: 180, s: 0.04 }], [560, 'v0', { l: -14, s: 0.03 }], [810, 'v1', { in: 55, s: -0.05 }], [1230, 'v2', { in: 180 }], [1640, 'i2', { in: 220 }]],
  mad: [[0, 'g0', { in: 190, s: -0.04, sh: 1.1 }], [640, 'g1', { in: 190, s: 0.05, sh: 0.5 }], [1060, 'g2', { in: 70, l: 12 }], [1220, 'g3', { in: 90 }], [1380, 'g2', { in: 90 }], [1540, 'g3', { in: 90 }], [1760, 'i1', { in: 240 }]],
  hurt: [[0, 'o1', { l: -10, in: 60 }], [380, 'o0', { in: 160 }], [800, 'i0', { in: 220 }]],
  intro: [[0, 'h0', {}], [700, 'h0', { sh: 1 }], [950, 'h1', { in: 130 }], [1700, 'h2', { in: 190, s: 0.03 }], [2500, 'g1', { in: 200, s: 0.03 }], [2820, 'g2', { in: 70, l: 12 }], [2980, 'g3', { in: 90 }], [3140, 'g2', { in: 90 }], [3300, 'g3', { in: 90 }], [3540, 'i1', { in: 240 }]],
  crash: [[0, 'j2', { in: 40, s: -0.06 }], [420, 'l0', { in: 150 }]], weakhit: [[0, 'l2', { in: 50 }], [280, 'l0', { in: 150 }]],
  getup: [[0, 'e2', { in: 160, sh: 0.6 }], [520, 'e3', { in: 190 }], [1300, 'e4', { in: 130, sh: 1.2 }], [1740, 'i2', { in: 230 }]],
  dead: [[0, 'o1', { l: -10, in: 60 }], [320, 'k0', { in: 150, sh: 0.5 }], [880, 'k1', { in: 190, s: -0.03 }], [1500, 'k2', { in: 220, br: 1 }]], deadL: [[0, 'l2', { in: 50 }], [380, 'l1', { in: 150 }], [900, 'k1', { in: 200 }], [1560, 'k2', { in: 230, br: 1 }]],
  takeoff: [[0, 'c0', { in: 130, s: -0.05 }], [210, 'm0', { in: 150, s: 0.04 }]],
};
const SUB = {}; for (const n of ['m1', 'n0', 'n1', 'n2', 'n3', 'c2', 'c3', 'd2', 'j0']) SUB[n] = 'n0'; for (const n of ['j1', 'j2', 'l0', 'l1', 'l2', 'e2', 'k1', 'k2', 'h0']) SUB[n] = 'l0'; // 大图没下好时先用小图里的这三张顶着
const high = (l) => Math.max(...l.map((n) => ART.P[n]?.[4] || 0));
const lift = (s, e, n, cz) => { s.up = cz - ART.P[n][6] * 0.9 * (e.h / ART.H) * 1.05 - (e.z || 0); }; // 空中的图都按胸口的蓝宝石对齐，补到「胸口离地 cz」，扇翅膀时身子才不会上下乱跳
export const FLAP = 330; // 一下翅膀多少毫秒
export default {
  tall: high(['i0', 'i1', 'i2', 'f0', 'f1', 't0', 't1', 'w0', 'w1', 'w2', 'w3', 'w4', 'w5']), top: (e) => (e.st === 'move' || e.st === 'hurt' ? 0 : high(['m0', 'n0', 'e4', 'g1'])),
  art: ART, SEQ, stand: 'bp_wing_s', sub: (n) => SUB[n] || 'i0', any: 'orbs', fall: 'j1',
  AIR: new Set(['d2', 'c2', 'c3', 'm1', 'n0', 'n1', 'n2', 'n3', 'j0', 'j1']), LIE: new Set(['h0', 'h1', 'j2', 'l0', 'l1', 'l2', 'e2', 'e3', 'c4', 'k1', 'k2']),
  weak: { first: 'crash', ms: 760, loop: ['l0', 'l0', 'l1'], each: 560 }, dash: (e) => e.act === 'dash' && e.t > 740 && e.t < 1200,
  own: { fly(s, e, { play, one }) { const t = e.t; const j = e.jp; const L = (n, z, inn) => { one(n, inn); lift(s, e, n, z); };
    if (j === 'up') { if (t < 460) { play('takeoff', t); s.up = 0; } else { const u = min(1, (t - 460) / (FLY.up - 460)); L('m1', 184 + (FLY.z - 184) * u + 14 * sin(u * 3.14), 50); s.rot = 0.06 * sin(t / 60) * (1 - u); } }
    else if (j === 'hover') { const p = (t % FLAP) / FLAP; const dn = p > 0.45; L(dn ? 'n1' : 'n0', FLY.z + (dn ? 9 : -5) + 5 * sin(t / 420), 90); s.rot = 0.05 * sin(t / 300); }
    else if (j === 'toss') { if (t < FLY.toss) { const u = t / FLY.toss; L('n2', FLY.z + 12 * u, 120); s.rot = -0.1 * u; } else { const u = min(1, (t - FLY.toss) / 160); L('n3', FLY.z + 12 - 20 * sin(u * 1.57), 40); s.rot = 0.09 * u; } }
    else if (j === 'hit') { L('j0', FLY.z - 6 * sin(min(1, t / 120) * 3.14), 30); s.rot = -0.12 * Math.exp(-t / 90); }
    else if (j === 'down') { if (t < FLY.dive) { const u = t / FLY.dive; L('c3', FLY.z - (FLY.z - 62) * u * u, 90); s.rot = 0; } else { play('leap', 1075 + t - FLY.dive); s.up = 0; } } // 累了，自己落下来喘一会儿
    else if (j === 'fall') { const u = min(1, t / FLY.fall); L('j1', max(46, FLY.z - (FLY.z - 46) * u * u), 60); s.rot = -0.25 + 0.5 * u; } } },
};
