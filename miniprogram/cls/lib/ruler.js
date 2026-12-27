// ⚠️ 自动生成：从 public/js 复制过来，不要在这里改。改 public/js 里的原文件，再运行 scripts/sync-core.sh
// 二年级数学小节课：尺子怎么用（量厘米）。先猜 → 把 0 对齐 → 读数 → 没有 0 的断尺 → 画 4 厘米 → 选单位 → 当小老师
import { clamp } from './shell.js';
import { INK, SOFT, BLUE, friend, guess, choose, ask } from './draw.js';

const U = 36; // 1 厘米画多宽
const ruler = (g, x, y, a = 0, b = 9, hi = -1) => {
  g.box(x - 14, y, (b - a) * U + 28, 62, 8, '#ffe9a8', '#b9852a', 2.5);
  for (let i = 0; i <= (b - a) * 10; i++) { const k = x + (i * U) / 10; g.line(k, y + 2, k, y + (i % 10 ? (i % 5 ? 8 : 13) : 21), '#7a4a22', i % 10 ? 1 : 2); }
  for (let n = a; n <= b; n++) g.txt(n, x + (n - a) * U, y + 38, n === hi ? 24 : 18, n === hi ? '#c23f05' : INK, 'center', 800);
};
const pencil = (g, x, y, cm) => { const w = cm * U; g.box(x, y, 16, 24, 6, '#f08a7a', '#a8412f', 2); g.box(x + 14, y, w - 36, 24, 2, '#f6b62c', '#a5682c', 2); const { c } = g; c.beginPath(); c.moveTo(x + w - 22, y); c.lineTo(x + w, y + 12); c.lineTo(x + w - 22, y + 24); c.closePath(); c.fillStyle = '#ffe3b8'; c.fill(); c.strokeStyle = '#a5682c'; c.lineWidth = 2; c.stroke(); };
const HOPS = (g, x, y, n) => { for (let i = 0; i < n; i++) { g.c.beginPath(); g.c.arc(x + (i + 0.5) * U, y, U / 2 - 2, Math.PI, 0); g.c.strokeStyle = '#c23f05'; g.c.lineWidth = 3; g.c.stroke(); g.txt(i + 1, x + (i + 0.5) * U, y - 28, 16, '#c23f05'); } };
export const STEPS = [
  (K) => {
    K.head('先猜一猜', '这支铅笔有几厘米长？'); K.canvas(200, { draw: (g) => { pencil(g, 87, 60, 6); g.line(87, 122, 87 + U, 122, '#c23f05', 5); g.txt('这么长是 1 厘米', 87, 150, 18, SOFT, 'left'); } });
    return guess(K, ['大约 4 厘米', '大约 6 厘米', '大约 9 厘米'], false);
  },
  (K) => {
    const X = 70; let x = 22 + 14; let o = null; let ok = false;
    K.head('第一步', '拖动尺子，把 0 对齐左边'); K.btn('对齐了');
    K.canvas(230, { draw: (g) => { pencil(g, X, 62, 6); g.c.setLineDash([5, 5]); g.line(X, 30, X, 190, '#c23f05', 2); g.c.setLineDash([]); ruler(g, x, 100, 0, 8, 0); g.txt('← 拖动尺子 →', 195, 200, 18, SOFT); }, hand: (p, a) => { if (ok) return; if (p === 'down') { o = a - x; K.tip(''); } if (o == null) return; x = clamp(a - o, 24, 130); if (Math.abs(x - X) < 6) x = X; if (p === 'up') o = null; } });
    const go = () => { if (x === X) { ok = true; K.say('0 对齐了', '左边在 0，量出来才准。', { b: '读一读' }); } else K.note(x < X ? '0 跑到左边去了，往右拖。' : '0 太靠右了，往左拖。'); };
    K.onClick(go); return { wrong: go, solve: () => { x = X; K.st.draw(); go(); }, play: [{ drag: [[200, 130], [215, 130], [234, 130]] }, 'l:ok'] };
  },
  (K) => {
    let hi = -1; K.head('第二步', '看右边的笔尖，指着几？'); K.canvas(200, { draw: (g) => { pencil(g, 60, 50, 6); ruler(g, 60, 88, 0, 8, hi); if (hi > 0) { g.c.setLineDash([5, 5]); g.line(60 + 6 * U, 40, 60 + 6 * U, 112, '#c23f05', 3); g.c.setLineDash([]); } } });
    return ask(K, 6, '从笔尖往下看，对着几？', () => { hi = 6; K.st.draw(); K.say('铅笔长 6 厘米', `从 0 到 6，有 6 大格。${K.G.guess?.includes('6') ? '你猜得真准。' : ''}`, { b: '尺子断了怎么办' }); }, { miss: () => { hi = 6; K.st.draw(); } });
  },
  (K) => {
    let hop = false; K.head('尺子断了一截', '没有 0，纸条长几厘米？'); const X = 66;
    K.canvas(230, { draw: (g) => { g.box(X, 72, 5 * U, 26, 4, '#8ccf6b', '#3f7f27', 2.5); ruler(g, X, 104, 3, 10); if (hop) HOPS(g, X, 70, 5); } });
    return ask(K, 5, '数一数，中间有几大格？', () => { hop = true; K.st.draw(); K.say('长 5 厘米', '从 3 到 8，有 5 格。8 减 3 是 5。', { b: '画一条线' }); }, { tips: { 8: '不是从 0 开始的，数格子。' }, miss: () => { hop = true; K.st.draw(); } });
  },
  (K) => {
    let e = 0; const X = 40; K.head('画一条线', '从 0 开始，画 4 厘米长'); K.btn('画好了');
    K.canvas(220, { draw: (g) => { ruler(g, X, 100, 0, 8); g.line(X, 82, X + e * U, 82, BLUE, 7); g.dot(X, 82, 9, BLUE); g.dot(X + e * U, 82, 15, '#ffd95a', '#fff', 4); g.txt(e ? '' : '拖黄点，或点一点刻度', 195, 36, 18, SOFT); }, hand: (p, x) => { e = clamp(Math.round((x - X) / U), 0, 8); if (p === 'down') K.tip(''); } });
    const go = () => { if (e === 4) K.say('画对了，4 厘米', '从 0 到 4，一格都不多。', { b: '选一选' }); else K.note(e ? `现在是 ${e} 厘米，再改一改。` : '先拖一拖黄点。'); };
    K.onClick(go); return { demo: () => { e = 2; K.st.draw(); }, wrong: () => { e = 6; K.st.draw(); go(); }, solve: () => { e = 4; K.st.draw(); go(); }, play: [{ drag: [[40, 82], [100, 82], [40 + 4 * U, 82]] }, 'l:ok'] };
  },
  (K) => {
    let i = 0; const Q = [['手指大约宽 1……', [['厘米', true], ['米', false, '1 米比你的胳膊还长。']], '1 厘米和手指差不多宽。'], ['教室的门高 2……', [['米', true], ['厘米', false, '2 厘米，只有橡皮那么长。']], '1 米就是 100 厘米。']];
    K.canvas(190, { max: 260, draw: (g) => { g.cover('cls/room', 0, 0, 390, g.H, 0.4); g.tag(i ? '量长的，用米' : '量短的，用厘米', 195, g.H - 30, 19); } });
    const next = () => { K.head('用厘米，还是米？', Q[i][0]); choose(K, Q[i][1], () => K.say('选对了', Q[i][2], { b: i ? '去当小老师' : '再选一个', go: () => { if (i) K.next(); else { i++; next(); } } }), true); };
    next(); return { wrong: () => K.note(Q[0][1][1][2]), solve: () => { i = 1; K.say('选对了', Q[1][2], { go: K.next }); }, play: ['pick', 'dr', 'pick'] };
  },
  (K) => {
    K.head('当小老师', '伙伴哪里量错了？', '伙伴从 1 开始量，说纸条长 6 厘米。哪里量错了？');
    friend(K, ['右边到 6', '长 6 厘米！'], 250, (g) => { g.box(40 + U, 140, 5 * U, 24, 4, '#8ccf6b', '#3f7f27', 2.5); ruler(g, 40, 168, 0, 8, 1); });
    return choose(K, [['从 1 开始的，是 5 厘米', true], ['没有错', false, '看左边，对着几？'], ['尺子放反了', false, '尺子没放反。看看左边。']], () => K.say('你把它教会了', '不从 0 开始，就数格子。', { b: '看看今天学会了什么' }));
  },
];
