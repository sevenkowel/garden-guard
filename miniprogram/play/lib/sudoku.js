// ⚠️ 自动生成：从 public/js 复制过来，不要在这里改。改 public/js 里的原文件，再运行 scripts/sync-core.sh
// 数独（12-25）：4 格起步，用水果摆；再到 6 格、9 格用数字。放重了会变红，不扣东西；想不出来能点提示
import { gen, boxOf, BOX } from './sudoku-gen.js'; import { W, FX } from './kit.js';
const { min, max, floor, ceil } = Math;
// 31 关起：每三关一个难一点的六宫水果格换换脑子，其余九宫越挖越多
export const plan = (lv) => (lv > 30 ? (lv % 3 === 1 ? { n: 6, holes: 21 + floor((lv - 30) / 8), fruit: true } : { n: 9, holes: 40 + floor((lv - 30) * 0.42), fruit: false }) : lv <= 8 ? { n: 4, holes: 5 + floor(lv * 0.7), fruit: true } : lv <= 18 ? { n: 6, holes: 12 + floor((lv - 9) * 0.9), fruit: lv < 12 } : { n: 9, holes: 30 + floor((lv - 19) * 1.7), fruit: false });
export function make(K, lv) {
  const P = plan(lv); const { n } = P; const { q, ans } = gen(n, P.holes, lv * 97 + 11); const g = q.slice(); let sel = q.indexOf(0); let hints = 3; let endT = 0; let t = 0; const pop = new Map(); const [bw, bh] = BOX[n];
  const same = (i, j) => i !== j && (floor(i / n) === floor(j / n) || i % n === j % n || boxOf(n, i) === boxOf(n, j)); const bad = (i) => g[i] && g.some((v, j) => v === g[i] && same(i, j)); const left = () => g.filter((v) => !v).length;
  const set = (i, v) => { if (i < 0 || q[i] || endT) return; g[i] = g[i] === v ? 0 : v; pop.set(i, 220); if (g[i] && bad(i)) { K.sfx.wrong(); return; } K.sfx.plant(); if (!g[i]) return; const row = (f) => g.every((x, j) => !f(j) || x) && !g.some((x, j) => f(j) && bad(j)); if (row((j) => floor(j / n) === floor(i / n)) || row((j) => j % n === i % n) || row((j) => boxOf(n, j) === boxOf(n, i))) K.sfx.coin(); if (!left() && !g.some((_, j) => bad(j))) { endT = 900; K.sfx.levelup(); for (let j = 0; j < n * n; j += n + 1) K.fx({ i: FX('fx_poof'), x: xy(j)[0], y: xy(j)[1], s: 60, T: 500 }); } };
  const per = () => (n === 9 ? (K.H < 780 ? 9 : 5) : n === 6 ? 6 : 4); const rest = () => (n === 9 && per() === 5 ? 270 : 206); // 矮屏九个数字排一行，棋盘才够大
  const geo = () => { const s = min(W - 24, K.y1 - K.y0 - rest()); return [s / n, W / 2 - s / 2, K.y0 + 62 + max(0, (K.y1 - K.y0 - rest() - s) / 2.4), s]; }; const xy = (i) => { const [c, X, Y] = geo(); return [X + ((i % n) + 0.5) * c, Y + (floor(i / n) + 0.5) * c]; };
  const sym = (v, x, y, s, col, a = 1) => { if (P.fruit) K.cell('match_set', v - 1, 6, 1, x, y, s, { a }); else K.tx(String(v), x, y - s * 0.015, s * 0.74, col); };
  const keys = () => { const [, , Y, s] = geo(); const p = per(); const k = min(66, (W - 10) / p); const y = Y + s + 20; return Array.from({ length: n }, (_, i) => { const r = floor(i / p); const m = min(p, n - r * p); return [W / 2 + ((i % p) - (m - 1) / 2) * k, y + k / 2 + r * (k + 2), k - (p === 9 ? 3 : 6)]; }); };
  return {
    now: () => ({ time: 1, of: (r) => 300 - r.s }), dbg: { g, q, ans, set, xy, get sel() { return sel; } },
    step(dt) { t += dt; for (const [k, v] of pop) if (v - dt <= 0) pop.delete(k); else pop.set(k, v - dt); if (endT && (endT -= dt) <= 0) K.end({ win: true, score: max(10, 300 - floor(t / 1000)), text: `用了 ${floor(t / 60000) ? `${floor(t / 60000)} 分 ` : ''}${ceil((t % 60000) / 1000)} 秒${hints < 3 ? `，看了 ${3 - hints} 次提示` : '，没看提示'}` }); },
    draw() {
      const { ctx } = K; if (!K.cover(K.src('fruit_bg'), 0, 0, W, K.H)) { ctx.fillStyle = '#b98d5b'; ctx.fillRect(0, 0, W, K.H); } const [c, X, Y, s] = geo(); const tip = P.fruit ? '每行、每列、每个粗框里，水果都不能一样' : `每行、每列、每个粗框里，1 到 ${n} 各一个`; K.pill(W / 2 - 176, K.y0 + 14, 352, 34, 'rgba(255,250,236,.96)'); K.tx(tip, W / 2, K.y0 + 31, 15.5, '#5a3414');
      K.rr(X - 8, Y - 8, s + 16, s + 16, 16); ctx.fillStyle = '#6d4320'; ctx.fill(); ctx.fillStyle = '#fffaf0'; ctx.fillRect(X, Y, s, s); const sv = sel >= 0 ? g[sel] : 0;
      for (let i = 0; i < n * n; i++) { const x = X + (i % n) * c; const y = Y + floor(i / n) * c; const b = bad(i); ctx.fillStyle = b ? '#ffd0c2' : i === sel ? '#ffe48a' : sv && g[i] === sv ? '#ffefb8' : sel >= 0 && same(i, sel) ? '#f6efd6' : q[i] ? '#f3e2bb' : '#fffaf0'; ctx.fillRect(x, y, c, c); if (g[i]) sym(g[i], x + c / 2, y + c / 2, c * 0.8 * (1 + (pop.get(i) || 0) / 900), b ? '#c8321e' : q[i] ? '#4a2c10' : '#2372b8'); }
      ctx.lineWidth = 1; ctx.strokeStyle = '#c9a876'; ctx.beginPath(); for (let i = 1; i < n; i++) { ctx.moveTo(X + i * c, Y); ctx.lineTo(X + i * c, Y + s); ctx.moveTo(X, Y + i * c); ctx.lineTo(X + s, Y + i * c); } ctx.stroke(); ctx.lineWidth = 4; ctx.strokeStyle = '#8a5426'; ctx.beginPath(); for (let i = bw; i < n; i += bw) { ctx.moveTo(X + i * c, Y); ctx.lineTo(X + i * c, Y + s); } for (let i = bh; i < n; i += bh) { ctx.moveTo(X, Y + i * c); ctx.lineTo(X + s, Y + i * c); } ctx.stroke();
      keys().forEach(([x, y, k], i) => { const full = g.filter((v) => v === i + 1).length >= n; K.rr(x - k / 2, y - k / 2, k, k, 13); ctx.fillStyle = full ? '#e3d3ac' : '#fffaf0'; ctx.fill(); ctx.lineWidth = 3; ctx.strokeStyle = '#8a5a2b'; ctx.stroke(); sym(i + 1, x, y, k * 0.8, full ? '#a08c68' : '#5a3414', full && P.fruit ? 0.45 : 1); K.hit(x - k / 2 - 2, y - k / 2 - 2, k + 4, k + 4, () => set(sel, i + 1)); });
      const by = K.y1 - 50; K.btn(W / 2 - 150, by, 140, 46, '擦掉', () => { if (sel >= 0 && !q[sel] && g[sel]) set(sel, g[sel]); }, 'cream', 17); K.btn(W / 2 + 10, by, 140, 46, `提示（${hints}）`, () => { if (endT || hints <= 0) return; const l = g.map((v, i) => (v !== ans[i] ? i : -1)).filter((i) => i >= 0); const i = l.includes(sel) ? sel : l[0]; if (i == null) return; hints--; sel = i; g[i] = 0; set(i, ans[i]); }, hints ? 'yellow' : 'cream', 17);
    },
    down(x, y) { const [c, X, Y] = geo(); const a = floor((x - X) / c); const e = floor((y - Y) / c); if (a < 0 || e < 0 || a >= n || e >= n) return; sel = e * n + a; K.sfx.tap(); },
    key(k) { const v = Number(k); if (v >= 1 && v <= n) set(sel, v); },
  };
}
