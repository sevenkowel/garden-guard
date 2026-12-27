// ⚠️ 自动生成：从 public/js 复制过来，不要在这里改。改 public/js 里的原文件，再运行 scripts/sync-core.sh
// 花园摩托的 50 关（12-26）：10 个地方 × 5 关。这里只排：路怎么弯、前面有什么、来哪些车手、最后是谁；怎么打在 moto.js
import { rng, soft } from './kit.js';
import { bossAt } from './bosses.js';
const { floor, min } = Math; export const TOP = 6600; const pick = (R, l) => l[floor(R() * l.length)];
// 车手：hp 血（一拳 10），w 多大，cd 隔多久打一次，wind 举手举多久（越短越难），score
export const FOES = [
  { n: '普通车手', hp: 20, cd: 1700, wind: 850, score: 60 },
  { n: '铁头车手', hp: 34, cd: 1900, wind: 900, score: 90 },
  { n: '扔瓶车手', hp: 20, cd: 2300, wind: 700, score: 80, far: 1 },
  { n: '双人车', hp: 40, cd: 1500, wind: 800, score: 110, both: 1 },
  { n: '冲刺车手', hp: 20, cd: 2600, wind: 900, score: 90, dash: 1 },
];
// 小头目：大一号的车手，两样招
export const MINIS = [{ n: '大个子车手', k: 0, do: ['swing', 'toss'] }, { n: '铁头队长', k: 1, do: ['swing', 'charge'] }, { n: '瓶子大王', k: 2, do: ['toss', 'lane'] }, { n: '双人大车', k: 3, do: ['swing', 'roll'] }, { n: '冲刺队长', k: 4, do: ['charge', 'swing'] }];
// 每个地方的脾气：弯多急、坡多高、地上有什么、路上会冒出来的
const LAND = [
  { c: 3.2, h: 500, ob: [0, 1, 2], tr: ['ramp'] }, { c: 3.8, h: 300, ob: [1, 2, 4], tr: ['wave'] },
  { c: 4.2, h: 700, ob: [2, 3, 4], tr: ['sand', 'ramp'] }, { c: 4.4, h: 900, ob: [2, 3], tr: ['ice'] },
  { c: 4.2, h: 300, ob: [0, 1, 4], tr: ['cross'] }, { c: 4.6, h: 700, ob: [0, 1, 2], tr: ['ramp', 'cross'] },
  { c: 4.4, h: 300, ob: [1, 2, 4], tr: ['bridge', 'wave'] }, { c: 4.8, h: 900, ob: [2, 3, 4], tr: ['sand', 'bridge', 'ramp'] },
  { c: 5, h: 1100, ob: [2, 3, 4], tr: ['ice', 'bridge'] }, { c: 5, h: 700, ob: [0, 1, 3, 4], tr: ['cross', 'ice', 'wave', 'ramp'] },
];
export function build(lv, easy) {
  const R = rng(lv * 131 + 7); const p = floor((lv - 1) / 5); const n = (lv - 1) % 5; const L = LAND[p]; const hard = soft(lv, 20, 0.45) / 32; const D = TOP * (56 + n * 4 + p * 1.2); const big = bossAt('moto', lv);
  // 弯道：先一段直路，左右换着来，越往后越急
  const curves = [[24, 20, 20, 0, 0]]; let side = R() < 0.5 ? 1 : -1; let z = 64; while (z < 900) { const a = 20 + floor(R() * 14); const b = 26 + floor(R() * 36); const c = R() < 0.18 ? 0 : side * (L.c * (0.62 + R() * 0.5)); curves.push([a, b, a, c, (R() - 0.5) * 2 * L.h]); z += a * 2 + b; side = R() < 0.8 ? -side : side; }
  // 一路上的东西：一排一排往前摆；一排里永远留得出一条路
  const list = []; const kinds = [0, ...(lv >= 3 ? [1] : []), ...(lv >= 6 ? [2] : []), ...(lv >= 9 ? [4] : []), ...(lv >= 11 ? [3] : [])]; const gap = 9800 - hard * 2600; let at = 9000; let foe = 14000; let trick = 30000; let gear = 24000; const LANES = [-0.62, 0, 0.62];
  while (at < D - 8000) {
    const x = pick(R, LANES); if (at > trick) { const t = pick(R, L.tr); trick = at + 34000 + R() * 12000; list.push({ z: at, t, x, s: x || (R() < 0.5 ? -1 : 1), n: 1 + floor(R() * 2) }); at += t === 'bridge' ? 15000 : t === 'ice' || t === 'sand' ? 11000 : 8000; continue; }
    const k = R(); if (k < 0.62) { list.push({ z: at, t: 'ob', x, k: pick(R, L.ob) }); if (R() < 0.18 + hard * 0.4) list.push({ z: at + 300, t: 'ob', x: x === 0 ? pick(R, [-0.62, 0.62]) : -x, k: pick(R, L.ob) }); const free = LANES.filter((q) => Math.abs(q - x) > 0.3); const cx = pick(R, free); for (let i = 0; i < 4; i++) list.push({ z: at + 2600 + i * 620, t: 'coin', x: cx }); } else if (k < 0.8) list.push({ z: at, t: 'ammo', x }); else for (let i = 0; i < 5; i++) list.push({ z: at + i * 560, t: 'coin', x: x + Math.sin(i) * 0.12 });
    if (at > gear) { gear += 40000; list.push({ z: at + 5200, t: R() < 0.4 ? 'heart' : 'gear', x: pick(R, LANES) }); } at += gap * (0.8 + R() * 0.45);
  }
  while (foe < D - 14000) { const m = 1 + (foe > D * 0.3 && R() < 0.35 + hard * 0.5 ? 1 : 0) + (lv > 24 && R() < 0.22 ? 1 : 0); for (let i = 0; i < m; i++) list.push({ z: foe + i * 700, t: 'foe', x: LANES[(i + floor(R() * 3)) % 3], k: i === 0 && lv >= 3 && foe < 40000 && n < 3 ? kinds[kinds.length - 1] : pick(R, kinds) }); foe += (easy ? 25000 : 21500) - hard * 5000 + m * 2500; }
  list.sort((a, b) => a.z - b.z); const mini = MINIS[(lv * 3 + p) % 5];
  return { lv, p, n, D, curves, list, hard, land: L, boss: big ? { ...big, big: 1, hp: 330 + big.i * 26 + big.round * 150, armor: big.round } : { ...mini, hp: 110 + min(110, lv * 2.6) }, windK: 1 - hard * 0.32 };
}
