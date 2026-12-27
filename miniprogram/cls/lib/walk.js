// ⚠️ 自动生成：从 public/js 复制过来，不要在这里改。改 public/js 里的原文件，再运行 scripts/sync-core.sh
// 三年级数学小节课：绕菜地走一圈（周长）。先猜 → 手指沿边走 → 两组长和宽 → 缺一角的地 → 拼起来少了边 → 靠墙的篱笆 → 当小老师
import { poly, BLUE, SOFT, WOOD, friend, guess, choose, ask } from './draw.js';

const G1 = '#a9d67c'; const RED = '#d1480a';
const path = (g, pts, col, w = 7) => { for (let i = 1; i < pts.length; i++) g.line(...pts[i - 1], ...pts[i], col, w); };
const L = [[60, 60], [240, 60], [240, 130], [330, 130], [330, 240], [60, 240]]; const R = [[60, 60], [330, 60], [330, 240], [60, 240]]; // 缺一角的地和原来的地
export const STEPS = [
  (K) => {
    K.head('先猜一猜', '两块地，绕边走一圈，哪块走得远？'); K.canvas(270, { draw: (g) => { const m = (pts, dx) => pts.map(([x, y]) => [(x - 60) * 0.55 + dx, (y - 60) * 0.72 + 50]); poly(g, m(R, 24), G1); poly(g, m(L, 216), G1); g.tag('1 号', 98, 115, 16); g.tag('2 号', 262, 130, 16); g.txt('2 号被切走了一个角', 195, 225, 18, SOFT); } });
    return guess(K, ['1 号', '2 号', '一样远'], false);
  },
  (K) => {
    const C = [[70, 60], [320, 60], [320, 240], [70, 240], [70, 60]]; let n = 0; let at = C[0]; let on = false; let end = false;
    K.head('走一圈', '手指按住小伙伴，沿着边走，回到起点');
    K.canvas(310, { draw: (g) => { poly(g, C.slice(0, 4), G1, WOOD, 5); path(g, [...C.slice(0, n + 1), at], RED, 8); C.slice(0, 4).forEach(([x, y], i) => g.dot(x, y, 13, i <= n ? '#ffd95a' : '#fff', WOOD, 3)); g.pic(`plants/${K.me}`, at[0] - 24, at[1] - 24, 48, 48); g.txt(end ? '走完了 4 条边' : `走过了 ${n} 条边`, 195, 284, 21, BLUE); },
      hand: (p, x, y) => {
        if (end) return; if (p === 'down') { on = Math.hypot(x - at[0], y - at[1]) < 46; const t = C[n + 1]; if (!on && Math.hypot(x - t[0], y - t[1]) < 34) { arrive(); return; } if (!on) K.tip('从小伙伴那里开始，也可以点下一个角'); else K.tip(''); }
        if (!on) return; const a = C[n]; const b = C[n + 1]; at = a[0] === b[0] ? [a[0], Math.max(Math.min(a[1], b[1]), Math.min(Math.max(a[1], b[1]), y))] : [Math.max(Math.min(a[0], b[0]), Math.min(Math.max(a[0], b[0]), x)), a[1]];
        if (Math.hypot(at[0] - b[0], at[1] - b[1]) < 14) arrive(); if (p === 'up') on = false;
      } });
    const arrive = () => { n++; at = C[n]; K.sfx.tap(); if (n === 4) fin(); K.st.draw(); };
    const fin = () => { end = true; n = 4; at = C[0]; K.st.draw(); K.sfx.coin?.(); K.delay(() => K.say('这一圈的长，就是周长', '四条边都走到，<b>回到起点</b>才算一圈。', { b: '算一算有多长' }), 350); };
    return { demo: () => { n = 2; at = [200, 240]; K.st.draw(); }, solve: fin, play: [{ drag: [C[0], [150, 62], [240, 62], C[1], [322, 120], [322, 200], C[2], [220, 240], [140, 240], C[3], [70, 160], [70, 100], C[0]] }] };
  },
  (K) => {
    let half = 0; K.head('长 6 米，宽 4 米', '走一圈是多少米？');
    K.canvas(230, { draw: (g) => { const c = [[85, 40], [305, 40], [305, 187], [85, 187]]; poly(g, c, G1, null); path(g, [c[0], c[1], c[2]], RED, 8); path(g, [c[2], c[3], c[0]], half ? BLUE : RED, 8); for (const [t, x, y] of [['6', 195, 20], ['6', 195, 210], ['4', 330, 114], ['4', 60, 114]]) g.txt(t, x, y, 24); g.txt(half ? '红的一组，蓝的一组' : '', 195, 114, 19, '#24570d'); } });
    const h = ask(K, 20, '一条长加一条宽是 10 米，这样的有几组？', () => K.say('一圈 20 米', '一长一宽是一组，有两组：<b>(6 + 4) × 2 = 20</b>。', { b: '回头看缺角的地' }), { tips: { 10: '10 米只走了半圈，还有两条边。', 24: '6 × 4 算的是里面有多大，不是走一圈。' }, miss: () => { half = 1; K.st.draw(); } });
    return h;
  },
  (K) => {
    let a = 0; let b = 0; let end = false;
    K.head('缺了一个角', '点红边和蓝边，把它们推到外面去');
    K.canvas(290, { draw: (g) => { poly(g, L, G1); g.c.setLineDash([7, 6]); path(g, [[240, 60], [330, 60], [330, 130]], '#b98249', 3); g.c.setLineDash([]); const dy = -70 * a; const dx = 90 * b; g.line(240, 130 + dy, 330, 130 + dy, RED, 9); g.line(240 + dx, 60, 240 + dx, 130, BLUE, 9); g.txt(end ? '正好补成原来的那一圈' : '缺口里有两条边', 195, 268, 19, SOFT); },
      hand: (p, x, y) => { if (p !== 'down' || end) return; if (x > 252 && y > 104 && y < 160 && !a) push('a'); else if (x > 210 && x < 268 && y > 40 && y < 128 && !b) push('b'); else K.tip('点缺口那里的红边，或者蓝边'); } });
    const push = (w) => { K.tip(''); K.sfx.tap(); K.st.anim(400, (p) => { if (w === 'a') a = p; else b = p; }, () => { if (a >= 1 && b >= 1 && !end) fin(); }); };
    const fin = () => { a = b = 1; end = true; K.st.draw(); K.delay(() => K.say('走的路一样长', `${K.G.guess === '一样远' ? '你猜对了。' : '和你猜的不一样？'}切走一个角，<b>地变小了，一圈却没变短</b>。`, { b: '拼一拼' }), 350); };
    return { demo: () => { a = 1; K.st.draw(); }, solve: fin, play: [[300, 131], [240, 80]] };
  },
  (K) => {
    let on = false; let x2 = 236; K.head('两块正方形拼起来', '边长都是 4 米。点一下，把它们推到一起');
    K.canvas(230, { draw: (g) => { poly(g, [[70, 40], [190, 40], [190, 160], [70, 160]], G1); poly(g, [[x2, 40], [x2 + 120, 40], [x2 + 120, 160], [x2, 160]], '#ffe08a'); if (on) { dashLine(g, 190); g.txt('这里挨着的两条边不用走了', 195, 196, 18, SOFT); } else g.txt('每块走一圈是 16 米', 195, 196, 18, SOFT); }, hand: (p) => { if (p === 'down' && !on) join(); } });
    const dashLine = (g, x) => { g.c.setLineDash([8, 7]); g.line(x, 44, x, 156, '#fff', 5); g.c.setLineDash([]); };
    const end = () => K.say('一圈 24 米', '两块一共 32 米，<b>挨着的两条边藏进里面了</b>，少走 8 米。', { b: '自己来一道' });
    const join = () => { on = true; K.sfx.tap(); K.st.anim(400, (p) => { x2 = 236 - 46 * p; }, () => { K.head('拼成一个大长方形', '绕着外面走一圈，是多少米？'); ask(K, 24, '数一数外面，有几条 4 米的边？', end, { tips: { 32: '挨着的那两条边，走在外面能走到吗？' } }); }); };
    return { demo: () => { on = true; x2 = 190; K.st.draw(); }, solve: () => { x2 = 190; on = true; K.st.draw(); end(); }, play: [[300, 100], 'n:24'] };
  },
  (K) => {
    K.head('独立挑战', '菜地长 8 米、宽 5 米，一条长边靠墙。围篱笆要多少米？');
    K.canvas(210, { draw: (g) => { g.box(50, 14, 290, 30, 4, '#c98a5a', WOOD, 3); for (let i = 0; i < 9; i++) g.line(74 + i * 30, 16, 74 + i * 30, 42, WOOD, 2); g.txt('墙', 195, 30, 18, '#fff', 'center', 800, WOOD); g.box(80, 46, 230, 128, 2, G1); path(g, [[80, 46], [80, 174], [310, 174], [310, 46]], RED, 8); g.txt('8 米', 195, 194, 19); g.txt('5 米', 48, 112, 19); } });
    return ask(K, 18, '只有红色的三条边要围，一条一条加。', () => K.say('要 18 米', '8 + 5 + 5 = 18。先看清<b>哪几条边要算</b>，再动手。', { b: '去当小老师' }), { tips: { 26: '26 米是整整一圈。靠墙的那边还要围吗？', 13: '宽有两条，左右都要围。' } });
  },
  (K) => {
    K.head('当小老师', '长 7 米、宽 3 米，伙伴说周长是 10 米。它漏了什么？');
    friend(K, ['7 + 3 = 10', '一圈 10 米！'], 240, (g) => { poly(g, [[110, 132], [300, 132], [300, 212], [110, 212]], G1, '#b98249', 3); path(g, [[110, 132], [300, 132], [300, 212]], RED, 8); });
    return choose(K, [['只走了半圈，还要再走 10 米', true], ['应该用 7 × 3', false, '7 × 3 算的是里面有多大。'], ['没有漏，就是 10 米', false, '看红线，回到起点了吗？']], () => K.say('你把它教会了', '(7 + 3) × 2 = 20 米。算完想一想：<b>走回起点了吗？</b>', { b: '看看今天学会了什么' }));
  },
];
