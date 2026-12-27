// ⚠️ 自动生成：从 public/js 复制过来，不要在这里改。改 public/js 里的原文件，再运行 scripts/sync-core.sh
// 极速赛车的 50 关（12-26）：10 条赛道 × 5 关。前三关正常比、第四关换个比法、第五关是车王；怎么开在 race.js
import { rng, soft } from './kit.js';
import { bossAt } from './bosses.js';
const { floor, sin } = Math; export const TOP = 9400; const pick = (R, l) => l[floor(R() * l.length)];
export const MODES = { race: '前三名过关', king: '跑赢车王就过关', time: '在时间里跑完', clean: '前三名，最多撞 4 次', last: '别当最后一名' };
// 车王的脾气：st 直道多快，cv 弯道多快；第二次见面都会放氮气，再多一样本事
export const KINGS = [
  { st: 1.03, cv: 0.9, say: '直道飞快，弯道慢，弯里超它', two: 'block' }, { st: 1, cv: 0.985, act: 'block', say: '它爱堵路，晃一下再超', two: 'drop' },
  { st: 0.995, cv: 1, act: 'drop', say: '它会往后丢石头', two: 'nitro' }, { st: 1, cv: 1, act: 'ball', say: '小心滚过来的大球', two: 'block' }, { st: 0.985, cv: 1, act: 'nitro', say: '它的氮气特别多', two: 'ball' },
];
const PLACE = [0, 1, 2, 3, 4, 5, 8, 7, 6, 9]; export const NAMES = ['小鸡', '坚果', '稻草人', '雪球', '小猪', '田鼠', '学霸豆', '胡萝卜'];
export function build(lv, easy) {
  const p = floor((lv - 1) / 5); const n = (lv - 1) % 5; const st = floor((lv - 1) / 10); const R = rng(p * 977 + 41); const hard = soft(lv, 20, 0.45) / 32; const mir = n % 2 ? -1 : 1; const mode = n < 3 ? 'race' : n === 4 ? 'king' : ['time', 'clean', 'last'][p % 3];
  // 赛道：一条道五关都一样，单双关左右反过来；弯道一左一右、有急有缓，急弯从第 21 关开始
  const curves = [[24, 40, 20, 0, 0]]; let z = 84; let side = 1; const cuts = []; const jumps = []; const soils = []; const rough = [500, 300, 900, 1100, 300, 700, 1200, 900, 400, 900][p]; const hair = st === 2 || st === 4;
  while (z < 1540) { const big = R(); const c = big < 0.2 ? 0 : side * (4 + R() * 2.4 + (hair && big > 0.72 ? 3 : 0) + p * 0.12); const a = 18 + floor(R() * 12); const b = c ? 34 + floor(R() * 44) : 50; const h = (R() - 0.5) * 2 * rough; if (!c && st >= 1) jumps.push((z + a) * 200); if (c && st >= 1 && cuts.length < 2 && R() < 0.4) cuts.push([(z + a - 6) * 200, (z + a + b) * 200, Math.sign(c)]); else if (c && st >= 3 && soils.length < 4) soils.push([(z + a) * 200, (z + a + b) * 200]); curves.push([a, b, a, c * mir, h]); z += a * 2 + b; side = R() < 0.84 ? -side : side; }
  const lap = (z + 180) * 200; const D = lap * 2; const q = rng(lv * 53 + 9); const list = []; const LANES = [-0.62, 0, 0.62]; const step = (9800 - hard * 1900) * (mode === 'clean' ? 1.6 : 1);
  for (let at = 15000, i = 0; at < D - 9000; at += step * (0.8 + q() * 0.4), i++) { const x = pick(q, LANES); const k = i % 7; if (k === 1 || k === 4) list.push({ z: at, x, t: 'nit' }); else if (k === 3 && lv > 2) list.push({ z: at, x, t: 'pad' }); else if (k === 6) list.push({ z: at, x, t: 'gear' }); else { list.push({ z: at, x, t: 'bad', k: floor(q() * 3) + (q() < 0.3 ? 1 : 0) }); if (q() < 0.1 + hard * 0.22) list.push({ z: at + 260, x: x ? -x : 0.62, t: 'bad', k: 1 }); } const cx = pick(q, LANES.filter((v) => v !== x)); for (let c = 0; c < 4; c++) list.push({ z: at + 2300 + c * 640, x: cx + sin(c) * 0.08, t: 'coin' }); }
  for (const L of [0, lap]) { for (const j of jumps) list.push({ z: L + j, x: 0, t: 'ramp' }); for (const c of cuts) { list.push({ z: L + c[0] + 1400, x: c[2] * mir * 1.7, t: 'pad' }); for (let i = 0; i < 6; i++) list.push({ z: L + c[0] + 3000 + i * 900, x: c[2] * mir * 1.7, t: 'coin' }); } }
  list.sort((a, b) => a.z - b.z); const B = bossAt('race', lv); const K0 = B && KINGS[B.i];
  const base = 0.895 + hard * 0.05 - (easy ? 0.03 : 0) - (p === 8 ? (n === 4 ? 0.075 : 0.032) : p === 9 && n === 4 ? 0.027 : p === 5 || p === 9 ? 0.017 : 0); const order = Array.from({ length: 8 }, (_, i) => (i * 3 + lv) % 8);
  const cars = mode === 'time' ? [] : Array.from({ length: mode === 'king' ? 4 : 4 }, (_, i) => ({ i: order[i], n: NAMES[order[i]], k: base + [0.03, 0.014, 0, -0.02][i] - (st === 4 && i < 2 ? 0.015 : 0), nitro: st === 4 && i < 2, x: [-0.5, 0.15, 0.55, -0.15][i] })); if (B) cars[0] = { king: 1, i: B.i, n: B.n, k: base + 0.045 + B.round * 0.004 - (B.round || K0.act === 'nitro' ? 0.03 : 0), x: 0, ...K0, acts: [K0.act, ...(B.round ? ['nitro', K0.two] : [])].filter(Boolean) };
  return { lv, p, n, st, mode, curves, cuts: cuts.map((c) => [c[0], c[1], c[2] * mir]), soils, soil: p % 2 ? 'sand' : 'ice', lap, D, list, cars, hard, place: PLACE[p], B, sec: mode === 'time' ? Math.round((D / TOP) * (1.09 - hard * 0.06) * (easy ? 1.08 : 1)) + 5 : 0 };
}
