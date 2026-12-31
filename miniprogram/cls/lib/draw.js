// ⚠️ 自动生成：从 public/js 复制过来，不要在这里改。改 public/js 里的原文件，再运行 scripts/sync-core.sh
// 专门课共用的画法和小步骤（2026-12-28）。一节课一个文件，画布坐标都是 390 宽
//   每一步除了 solve / wrong / demo（拍照用），再交一个 play：照着点一遍就能做对，bg-lesson.mjs 用真手指照着走
//   play 里：[x, y] 点画布；{ drag: [[x, y], …] } 拖；'l:ok' 点按钮；'n:13' 按数字；'pick' 选对的那个；'dr' 讲解看完，点下一步
export const INK = '#3d2817'; export const SOFT = '#74553a'; export const BLUE = '#1f4f8a'; export const WOOD = '#7a4a22'; export const SUN = '#ffd36b';
export const poly = (g, pts, fill, line = WOOD, lw = 3) => { const { c } = g; c.beginPath(); pts.forEach(([x, y], i) => c[i ? 'lineTo' : 'moveTo'](x, y)); c.closePath(); if (fill) { c.fillStyle = fill; c.fill(); } if (line) { c.strokeStyle = line; c.lineWidth = lw; c.lineJoin = 'round'; c.stroke(); } };
export const dash = (g, x, y, a, b, col = '#fff', w = 4) => { g.c.setLineDash([9, 7]); g.line(x, y, a, b, col, w); g.c.setLineDash([]); };
// 十格盒子：左上角 x、y，一格多大，放了 n 颗；blink 是空格的颜色
export const PEA = 'icons/seed_pea';
export const tenBox = (g, x, y, s, n, k = PEA) => {
  g.box(x - 8, y - 8, s * 5 + 16, s * 2 + 16, 16, '#b98249', WOOD, 3);
  for (let i = 0; i < 10; i++) { const a = x + (i % 5) * s; const b = y + Math.floor(i / 5) * s; g.box(a + 2, b + 2, s - 4, s - 4, 10, i < n ? '#fff3cf' : '#fffdf5', '#d9bd84', 2); if (i < n) g.pic(k, a + 6, b + 6, s - 12, s - 12); }
};
// 硬币：1 元、5 角、1 角，写着多少
export const COIN = { 10: ['1元', 31, '#e6e9ec', '#8a949c'], 5: ['5角', 27, '#ffd97a', '#b9852a'], 1: ['1角', 23, '#eef1f3', '#9aa4ab'] };
export const coin = (g, v, x, y, big = 1) => { const [t, r, fill, line] = COIN[v]; g.dot(x, y, r * big, fill, line, 4); g.dot(x, y, (r - 5) * big, null, line, 1); g.txt(t, x, y + 1, (v === 1 ? 15 : 17) * big, INK, 'center', 900); };
// 当小老师：伙伴站左边，说的话写在右边的白牌子上（一行最多 9 个字）；extra(g) 再画点别的
export const friend = (K, lines, H = 230, extra = null) => K.canvas(H, { max: H + 60, draw: (g) => {
  g.cover('ui/ob_bg_v2', 0, 0, 390, g.H, 0.7); const y = extra ? 6 : g.H - 178; g.pic(`plants/${K.me}`, extra ? 8 : 14, y, extra ? 110 : 160, extra ? 110 : 160); const x = extra ? 124 : 178; const w = 390 - x - 12; const h = 24 + lines.length * 28;
  g.box(x, extra ? 16 : 34, w, h, 16, '#fff', '#e3cfa6'); lines.forEach((t, i) => g.txt(t, x + w / 2, (extra ? 16 : 34) + 26 + i * 28, 18)); extra?.(g);
} });
// 先猜：选哪个都能往下走，记下猜的是什么
export const guess = (K, list, two = true) => { K.pick(list.map((x) => [x, true]), (n) => { K.G.guess = list[n]; K.next(); }, two); return { solve: () => { K.G.guess = list[0]; K.next(); }, play: ['pick'] }; };
// 选一选，配好自测；list 里第一个是对的，显示时打乱
export const choose = (K, list, done, two = false) => { const l = [...list]; for (let i = l.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [l[i], l[j]] = [l[j], l[i]]; } K.pick(l, done, two); return { solve: done, wrong: () => K.note(list.find((x) => !x[1])[2]), play: ['pick'] }; };
export const type = (K, n) => { for (const c of String(n)) K.key(c); K.key('好'); };
// 填数：a 是得数，tips 是 { 填成什么: 说什么 }，help 是别的错；miss() 每错一次叫一下（把提示画出来）
export const ask = (K, a, help, done, { tips = {}, miss = null } = {}) => { K.pad((v) => { if (v === a) { done(); return; } miss?.(v); K.note(tips[v] || help); }); return { solve: () => type(K, a), wrong: () => type(K, a + 1), play: [`n:${a}`] }; };
