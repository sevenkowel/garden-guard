// ⚠️ 自动生成：从 public/js 复制过来，不要在这里改。改 public/js 里的原文件，再运行 scripts/sync-core.sh
// 登山越野车的 50 关（12-26）：5 个地方 × 10 关，一段一段拼出来；每 10 关是追赶关。怎么开在 hill.js
import { rng, soft } from './kit.js';
import { bossAt } from './bosses.js';
const { floor, sin, cos, min, max, abs, round } = Math; export const D = 14; export const X0 = -300;
// 每一种路：[多长, 高低变化, 起伏多大, 起伏几次]，h 是难度 0～1
const KIND = {
  flat: () => [420, 0, 6, 1], up: (h) => [820, -190 - h * 170, 14, 1], down: (h) => [860, 210 + h * 170, 16 + h * 10, 2], wave: (h) => [1180, 0, 20 + h * 24, 4], bump: (h) => [640, 0, 9 + h * 11, 4 + round(h)], steep: (h) => [760, -250 - h * 170, 8, 1],
  jump: () => [480, 0, 0, 1, 'jump'], pit: (h) => [560 + h * 120, 0, 0, 1, 'pit'], sand: (h) => [900, -30 - h * 60, 8, 2, 'sand'], ice: (h) => [900, -40 - h * 90, 8, 2, 'ice'], bridge: (h) => [760, 0, 14 + h * 22, 2, 'bridge'], logs: (h) => [760, 0, 11 + h * 9, 7, 'logs'], drop: (h) => [620, 260 + h * 160, 0, 1],
};
export const ZONES = [
  { n: '果园山坡', kinds: ['up', 'down', 'wave', 'bump', 'jump', 'steep'], g: 1 }, { n: '沙漠', kinds: ['sand', 'up', 'down', 'pit', 'wave', 'jump', 'steep'], g: 1 }, { n: '雪山', kinds: ['ice', 'steep', 'down', 'drop', 'pit', 'bump', 'up'], g: 1 }, { n: '丛林', kinds: ['bridge', 'logs', 'steep', 'pit', 'down', 'wave', 'jump'], g: 1 }, { n: '月亮', kinds: ['jump', 'steep', 'drop', 'wave', 'pit', 'up', 'bump'], g: 0.7, soft: 0.72 },
];
const RISE = { up: 1, steep: 1, down: -1, drop: -1 };
export function build(lv, easy) {
  const R = rng(lv * 211 + 17); const p = floor((lv - 1) / 10); const n = (lv - 1) % 10; const Z = ZONES[p]; const hard = min(1, soft(lv, 20, 0.45) / 32 + n * 0.02) * (easy ? 0.7 : 1); const B = bossAt('hill', lv); const N = 17 + floor(n * 0.7) + p * 2; const parts = [['flat', KIND.flat(0)]]; let last = ''; let alt = 0;
  for (let i = 0; i < N; i++) { const pool = Z.kinds.slice(0, min(Z.kinds.length, 3 + floor(n * 0.7) + (i > 3 ? 1 : 0))).filter((k) => k !== last && !(alt > 1 && RISE[k] > 0) && !(alt < -1 && RISE[k] < 0)); let k = pool[floor(R() * pool.length)] || 'flat'; if (i === 1 && n < 7) k = Z.kinds[min(Z.kinds.length - 1, floor(n * 0.9))]; last = k; alt += RISE[k] || 0; parts.push([k, KIND[k](hard * (0.7 + R() * 0.5))]); if (k === 'pit' || k === 'drop') parts.push(['flat', [300, 0, 6, 1]]); }
  parts.push(['flat', [900, 0, 0, 1]]);
  const pts = []; const soil = []; const pits = []; const jumps = []; let y = 0; let x = X0; for (; x < 0; x += D) { pts.push(-160 + (300 + x) * 0.53); soil.push(''); } x = 0;
  for (const [k, [w, dy0, a0, f, sp]] of parts) {
    const dy = dy0 * (Z.soft || 1); const a = a0 * (Z.soft || 1);
    const c = round(w / D); const y0 = y; if (sp === 'pit') pits.push([x + w * 0.42, x + w * 0.42 + 130 + hard * 60, y0]); if (sp === 'jump' || sp === 'pit') jumps.push(x + w * 0.4);
    for (let i = 0; i < c; i++) { const u = i / c; const e = 0.5 - cos(u * 3.14159) / 2; const env = min(1, u * 5, (1 - u) * 5); let h = y0 + dy * e + sin(u * 6.283 * f) * a * env + sin(u * 6.283 * f * 2.3 + 1) * a * 0.13 * env; if (sp === 'jump') h = u < 0.55 ? y0 - 92 * (u / 0.55) ** 1.8 : u < 0.72 ? y0 - 92 + ((u - 0.55) / 0.17) * 100 : y0 + 8 * (1 - (u - 0.72) / 0.28); if (sp === 'logs') h = y0 - abs(sin(u * 3.1416 * f)) * a * env; if (sp === 'pit') h = u < 0.42 ? y0 - 56 * (u / 0.42) ** 2 : y0; pts.push(h); soil.push(sp && sp !== 'jump' && sp !== 'pit' ? sp : ''); x += D; } y = y0 + dy; }
  const END = x - 560; for (let i = 0; i < 90; i++) { pts.push(y); soil.push(''); }
  // 路上的东西：油瓶越往后离得越远；叶子币一串一串，跳台后面的在空中；零件一关三个
  const items = []; const ok = (q) => !pits.some((b) => q > b[0] - 60 && q < b[1] + 60); const gap = 3300 + hard * 1500; for (let q = 2200; q < END - 400; q += gap) items.push({ k: 'fuel', x: ok(q) ? q : q + 320 }); for (let q = 620; q < END - 200; q += 620) { if (R() < 0.25) continue; for (let i = 0; i < 4; i++) if (ok(q + i * 62)) items.push({ k: 'coin', x: q + i * 62, up: 30 }); } for (const j of jumps) for (let i = 0; i < 4; i++) items.push({ k: 'coin', x: j + 90 + i * 60, up: 130 + sin((i + 1) / 5 * 3.14) * 40 }); for (const u of [0.28, 0.55, 0.82]) { let q = END * u; if (!ok(q)) q += 340; items.push({ k: 'gear', x: q, up: 34 }); }
  return { lv, p, n, Z, hard, pts, soil, pits, END, items, B, chase: B ? END * 0.42 : 0 };
}
