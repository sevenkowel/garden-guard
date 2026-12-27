// ⚠️ 自动生成：从 public/js 复制过来，不要在这里改。改 public/js 里的原文件，再运行 scripts/sync-core.sh
// 五年级数学小节课：剪下来补过去（平行四边形、三角形、梯形的面积）。先猜 → 剪开补过去 → 底 × 高 → 推扁它 → 两个三角形 → 梯形自己来 → 当小老师
import { clamp } from './shell.js';
import { poly, dash, BLUE, SOFT, friend, guess, choose, ask } from './draw.js';

const G1 = '#a9d67c'; const G2 = '#ffe08a'; const U = 38;
const P = (x, y, b, h, lean) => [[x + lean, y], [x + lean + b, y], [x + b, y + h], [x, y + h]];
const height = (g, x, y, h, t) => { g.c.setLineDash([7, 6]); g.line(x, y, x, y + h, '#d1480a', 4); g.c.setLineDash([]); g.txt(t, x + 9, y + h / 2, 18, '#d1480a', 'left', 800, '#fff'); };
export const STEPS = [
  (K) => { K.head('先猜，不用算', '底 6 米，斜边 5 米，高 4 米。面积怎么算？'); K.canvas(240, { draw: (g) => { poly(g, P(24, 30, 6 * U, 4 * U, 3 * U), G1); height(g, 24 + 3 * U, 30, 4 * U, '高 4'); g.txt('底 6', 24 + 3 * U, 206, 20); g.txt('5', 50, 96, 20); } }); return guess(K, ['6 × 5', '6 × 4']); },
  (K) => {
    const x0 = 20; const y0 = 40; const b = 6 * U; const h = 4 * U; const l = 3 * U; let cut = false; let dx = 0; let dy = 0; let o = null; let end = false;
    K.head('变成会算的样子', '先点红线剪开，再把剪下的三角拖到右边');
    K.canvas(330, { draw: (g) => {
      poly(g, [[x0 + l, y0], [x0 + l + b, y0], [x0 + b, y0 + h], [x0 + l, y0 + h]], G1); if (cut && !end) { g.c.setLineDash([7, 6]); poly(g, [[x0 + l + b, y0], [x0 + b + l, y0 + h], [x0 + b, y0 + h]], null, '#b98249', 3); g.c.setLineDash([]); }
      poly(g, [[x0 + l + dx, y0 + dy], [x0 + l + dx, y0 + h + dy], [x0 + dx, y0 + h + dy]], cut ? G2 : G1); if (!cut) { dash(g, x0 + l, y0, x0 + l, y0 + h, '#d1480a', 5); g.tag('点这条线', x0 + l + 74, y0 + 70, 15); } g.txt(end ? '拼成了长方形，一点没多，一点没少' : cut ? '把黄色的拖过去，或点虚线框' : '', 195, 300, 18, SOFT);
    }, hand: (p, x, y) => {
      if (end) return; if (!cut) { if (p === 'down') { if (Math.abs(x - x0 - l) < 30 && y > y0 - 10 && y < y0 + h + 10) { cut = true; K.sfx.tap(); K.tip(''); } else K.tip('点那条红色的虚线'); } return; }
      if (p === 'down') { if (x > x0 + b && y > y0 && y < y0 + h + 10 && dx < b - 60) { fin(); return; } o = [x - dx, y - dy]; } if (!o) return; dx = clamp(x - o[0], -20, b + 20); dy = clamp(y - o[1], -40, 100); if (Math.abs(dx - b) < 26 && Math.abs(dy) < 26) fin(); if (p === 'up') o = null;
    } });
    const fin = () => { cut = true; end = true; dx = b; dy = 0; o = null; K.sfx.coin?.(); K.st.draw(); K.delay(() => K.say('变成长方形了', '剪下来补过去，<b>形状变了，面积没有变</b>。', { b: '看看长和宽' }), 450); };
    return { demo: () => { cut = true; dx = 90; dy = 40; K.st.draw(); }, solve: fin, play: [[x0 + l, y0 + 60], { drag: [[x0 + l - 20, y0 + 120], [x0 + l + 100, y0 + 130], [x0 + l + b - 22, y0 + 120]] }] };
  },
  (K) => {
    K.head('长方形的长和宽', '面积是多少平方米？'); K.canvas(230, { draw: (g) => { const x = 81; poly(g, [[x, 24], [x + 6 * U, 24], [x + 6 * U, 24 + 4 * U], [x, 24 + 4 * U]], G1); for (let i = 1; i < 6; i++) g.line(x + i * U, 26, x + i * U, 22 + 4 * U, 'rgba(255,255,255,.8)', 1.5); for (let i = 1; i < 4; i++) g.line(x + 2, 24 + i * U, x + 6 * U - 2, 24 + i * U, 'rgba(255,255,255,.8)', 1.5); g.txt('6，就是原来的底', 195, 200, 19); g.txt('4', x - 18, 100, 22, '#d1480a'); g.txt('4', x + 6 * U + 18, 100, 22, '#d1480a'); } });
    return ask(K, 24, '一排 6 块，有 4 排。', () => K.say('24 平方米', `长方形的宽，正好是原来的<b>高</b>。所以平行四边形的面积 = <b>底 × 高</b>。${K.G.guess === '6 × 5' ? '斜着的 5 用不上。' : '你一开始就猜对了。'}`, { b: '为什么不用斜边' }), { tips: { 30: '6 × 5 用的是斜边。数一数图里有几排？', 20: '20 是走一圈的长。里面有多少小方块？' } });
  },
  (K) => {
    let t = 90; let low = 4; const x0 = 30; const y1 = 226; K.head('推扁它', '按住上面的边往右推，边长不变。看看面积'); K.btn('我发现了');
    const hh = () => Math.sin((t * Math.PI) / 180) * 5; K.canvas(290, { draw: (g) => { const h = hh() * U; const l = Math.cos((t * Math.PI) / 180) * 5 * U; const w = 4 * U; poly(g, P(x0, y1 - h, w, h, l), G1); height(g, x0 + l + 6, y1 - h, h, `高 ${+hh().toFixed(1)}`); g.dot(x0 + l + w, y1 - h, 14, '#ffd95a', '#fff', 4); g.txt(`底 4，斜边 5，面积 ${+(4 * hh()).toFixed(1)}`, 195, 264, 21, BLUE); }, hand: (p, x) => { t = clamp(90 - (x - x0 - 4 * U) / 2.2, 20, 90); low = Math.min(low, hh()); K.tip(''); } });
    const go = () => { if (low > 3.6) { K.tip('先把黄点往右推，推得扁扁的'); return; } K.say('边没变，面积变小了', '推扁以后，<b>高变矮了</b>，面积跟着变小。所以算面积要看高，不看斜边。', { b: '换成三角形' }); };
    K.onClick(go); return { demo: () => { t = 45; low = 3; K.st.draw(); }, solve: () => { t = 35; low = 2; K.st.draw(); go(); }, play: [{ drag: [[182, 40], [230, 60], [300, 90]] }, 'l:ok'] };
  },
  (K) => {
    let r = 0; let on = false; const b = 168; const h = 105; const x = 16; const y = 40; const l = 2 * U;
    K.head('两个一样的三角形', '点黄色的，把它转过去拼上');
    K.canvas(240, { draw: (g) => { g.c.save(); g.c.translate(r * 58, 0); const A = [[x + l, y], [x + b, y + h], [x, y + h]]; poly(g, A, G1); const m = [(A[0][0] + A[1][0]) / 2, (A[0][1] + A[1][1]) / 2]; const { c } = g; c.save(); c.translate(m[0] + (1 - r) * 190, m[1]); c.rotate(r * Math.PI); poly(g, A.map(([a, d]) => [a - m[0], d - m[1]]), G2); c.restore(); c.restore(); g.txt(on ? '底 8，高 5' : '黄色和绿色一样大', 195, 212, 19, SOFT); }, hand: (p) => { if (p === 'down' && !on) turn(); } });
    const end = () => K.say('一个三角形是 20', '两个拼成平行四边形，8 × 5 = 40，<b>一个占一半</b>。所以三角形面积 = 底 × 高 ÷ 2。', { b: '梯形自己来' });
    const turn = () => { on = true; K.sfx.tap(); K.st.anim(700, (p) => { r = p; }, () => { K.head('拼成平行四边形了', '底 8 米、高 5 米。绿色三角形的面积是多少平方米？'); ask(K, 20, '先算整个平行四边形，绿色占多少？', end, { tips: { 40: '40 是两个三角形合起来的。' } }); }); };
    return { demo: () => { r = 0.5; on = true; K.st.draw(); }, solve: () => { r = 1; on = true; K.st.draw(); end(); }, play: [[270, 90], 'n:20'] };
  },
  (K) => {
    let show = false; const z = 26; K.head('独立挑战 · 梯形', '上底 3 米，下底 5 米，高 4 米。面积是多少平方米？');
    K.canvas(200, { draw: (g) => { const x = show ? 50 : 125; const y = 34; const h = 4 * z; poly(g, [[x + z, y], [x + 4 * z, y], [x + 5 * z, y + h], [x, y + h]], G1); if (show) poly(g, [[x + 4 * z, y], [x + 9 * z, y], [x + 8 * z, y + h], [x + 5 * z, y + h]], G2); height(g, x + z, y, h, '4'); g.txt('3', x + 2.5 * z, y - 16, 20); g.txt('5', x + 2.5 * z, y + h + 20, 20); if (show) g.txt('再拼一个，底是 3 + 5', 260, y + h + 20, 17, SOFT); } });
    return ask(K, 16, '拼成的平行四边形，底是 3 + 5，高是 4。梯形占一半。', () => K.say('面积是 16 平方米', '(3 + 5) × 4 ÷ 2 = 16。又是<b>拼成会算的样子</b>。', { b: '去当小老师' }), { tips: { 32: '32 是两个梯形，还要除以 2。' }, miss: () => { show = true; K.st.draw(); } });
  },
  (K) => {
    K.head('当小老师', '伙伴算三角形的面积，漏了什么？'); friend(K, ['底 6，高 4', '面积 24！'], 250, (g) => { poly(g, [[170, 130], [300, 232], [96, 232]], G1); height(g, 170, 130, 102, '4'); });
    return choose(K, [['24 是两个三角形的，还要除以 2', true], ['应该用斜边乘底', false, '刚才推扁过了，斜边不能决定面积。'], ['没有漏，就是 24', false, '24 是底 6、高 4 的平行四边形。']], () => K.say('你把它教会了', '这个三角形是 12。记不住公式时，就想想它能拼成什么。', { b: '看看今天学会了什么' }));
  },
];
