// ⚠️ 自动生成：从 public/js 复制过来，不要在这里改。改 public/js 里的原文件，再运行 scripts/sync-core.sh
// 剑客「崩山裂地斩」的时间表和规则（12-31）：压低攒劲 → 蹬上去、越高越慢 → 最高处停一下 → 整个人砸下去（落得最快）→ 地裂开，岩浆从近到远一柱接一柱
//   go 离地，top 到最高，drop 开始往下，hit 落地，end 收完（毫秒）；落地以后几毫秒能接招和原来一样
export const T4 = { s4: { go: 90, top: 370, drop: 490, hit: 600, end: 1090 }, s4x: { go: 50, top: 380, drop: 570, hit: 680, end: 1430 } };
const cl = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
export const Z4 = (q) => (q ? 126 + 22 * q : 108);
export const zAt4 = (T, t, H) => (t <= T.go ? 0 : t < T.top ? H * (1 - (1 - (t - T.go) / (T.top - T.go)) ** 2.3) : t < T.drop ? H + 4 * Math.sin(Math.PI * (t - T.top) / (T.drop - T.top)) : H * (1 - cl((t - T.drop) / (T.hit - T.drop)) ** 2.2));
// 岩浆：先从近到远排着队喷（和伤害往前漫的快慢一样，柱子不会喷在还没伤害的地方），越远越高；排完以后零零星星再冒几下
export const lavaN = (s) => (s.q ? 6 + Math.round(3 * s.q) : 5);
export const lavaNext = (s, R, u) => { const n = lavaN(s); const k = s.k4 = (s.k4 ?? -1) + 1; if (k < n) { s.next += s.q ? 0.088 : 0.092; const a = k / (n - 1); return { f: 0.1 + 0.86 * a, y: k % 2 ? 9 : -7, main: 1, a, last: k === n - 1 }; } s.next += 0.1 + 0.1 * u; return { f: 0.08 + R() * 0.9, y: (R() - 0.5) * 46, main: 0, a: R() }; };
