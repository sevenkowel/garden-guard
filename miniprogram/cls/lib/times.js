// ⚠️ 自动生成：从 public/js 复制过来，不要在这里改。改 public/js 里的原文件，再运行 scripts/sync-core.sh
// 二年级数学小节课：摆花盆（乘法的意思）。先猜 → 自己摆 3 行 4 盆 → 转过来看 → 有一行少了 → 数一数写成乘法 → 当小老师
import { clamp } from './shell.js';
import { SOFT, BLUE, friend, guess, choose, ask } from './draw.js';

const POT = 'plants/sunflower';
const spot = (g, x, y, s, on = true) => { g.box(x + 2, y + 2, s - 4, s - 4, 10, on ? '#dff0c8' : '#fffdf5', on ? '#9cc77a' : '#d9bd84', 2); if (on) g.pic(POT, x + 5, y + 4, s - 10, s - 10); };
const grid = (g, rows, cols, s, cy = 150) => { const x = 195 - (cols * s) / 2; const y = cy - (rows * s) / 2; for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) spot(g, x + c * s, y + r * s, s); };
const plate = (g, x, y, n) => { g.dot(x, y, 50, '#fff', '#b9d3e6', 4); for (let i = 0; i < n; i++) { const a = (i / n) * 6.283; g.pic('cls/w_apple', x - 15 + 26 * Math.cos(a), y - 15 + 26 * Math.sin(a), 30, 30); } };
export const STEPS = [
  (K) => {
    K.head('先猜一猜', '哪一边，能用乘法算？'); K.canvas(290, { draw: (g) => { [3, 3, 3].forEach((n, i) => plate(g, 62 + i * 133, 70, n)); [4, 2, 5].forEach((n, i) => plate(g, 62 + i * 133, 212, n)); g.tag('上面', 195, 136, 14); g.tag('下面', 195, 274, 14); } });
    return guess(K, ['上面', '下面']);
  },
  (K) => {
    let r = 1; let c = 1; K.head('动手摆花盆', '摆 3 行，每行 4 盆');
    K.canvas(290, { draw: (g) => { grid(g, r, c, 50, 128); g.txt(`${r} 行，每行 ${c} 盆`, 195, 270, 22, BLUE); } });
    K.foot('<div class="cl-two"><button class="nq-op" data-l="r-">少一行</button><button class="nq-op" data-l="r+">多一行</button></div><div class="cl-two"><button class="nq-op" data-l="c-">每行少 1 盆</button><button class="nq-op" data-l="c+">每行多 1 盆</button></div><button class="btn big block sun" data-l="ok">摆好了</button>');
    const go = () => { if (r === 3 && c === 4) K.say('3 个 4，写成 3 × 4', '4 + 4 + 4，也是这么多。', { b: '转过来看看' }); else K.note(r !== 3 ? `现在是 ${r} 行，要 3 行。` : `每行 ${c} 盆，要 4 盆。`); };
    K.onClick((k) => { K.tip(''); K.sfx.tap(); if (k === 'ok') { go(); return; } if (k[0] === 'r') r = clamp(r + (k[1] === '+' ? 1 : -1), 1, 5); if (k[0] === 'c') c = clamp(c + (k[1] === '+' ? 1 : -1), 1, 7); K.st.draw(); });
    return { demo: () => { r = 2; c = 4; K.st.draw(); }, wrong: () => { r = 4; c = 3; K.st.draw(); go(); }, solve: () => { r = 3; c = 4; K.st.draw(); go(); }, play: ['l:r+', 'l:r+', 'l:c+', 'l:c+', 'l:c+', 'l:ok'] };
  },
  (K) => {
    let a = 0; let busy = false; let seen = false; K.head('转一转', '点一点花盆，把它们转过来');
    K.canvas(310, { draw: (g) => { const { c } = g; c.save(); c.translate(195, 136); c.rotate((a * Math.PI) / 2); for (let i = 0; i < 12; i++) { const x = -100 + (i % 4) * 50; const y = -75 + Math.floor(i / 4) * 50; c.save(); c.translate(x + 25, y + 25); c.rotate((-a * Math.PI) / 2); spot(g, -25, -25, 50); c.restore(); } c.restore(); g.txt(a < 0.5 ? '3 行，每行 4 盆' : '4 行，每行 3 盆', 195, 288, 22, BLUE); }, hand: (p) => { if (p === 'down') turn(); } });
    const end = () => { seen = true; K.say('转过来，还是 12 盆', '3 × 4 和 4 × 3，一样多。', { b: '少了一盆怎么办' }); };
    const turn = () => { if (busy || seen) return; busy = true; K.sfx.tap(); K.st.anim(600, (p) => { a = p; }, () => K.delay(end, 500)); };
    return { demo: () => { a = 0.3; K.st.draw(); }, solve: () => { a = 1; K.st.draw(); end(); }, play: [[195, 136]] };
  },
  (K) => {
    let on = false; const S2 = 54; const X = 195 - S2 * 2; const Y = 30; K.head('这样能用乘法吗？', '有一行不一样多。点空格补上');
    K.canvas(260, { draw: (g) => { for (let i = 0; i < 12; i++) spot(g, X + (i % 4) * S2, Y + Math.floor(i / 4) * S2, S2, i !== 11 || on); g.txt(on ? '4 + 4 + 4' : '4 + 4 + 3', 195, 226, 26, BLUE); }, hand: (p, x, y) => { if (p !== 'down' || on) return; if (x > X + 3 * S2 && x < X + 4 * S2 && y > Y + 2 * S2 && y < Y + 3 * S2) fill(); else K.note('这一盆已经有了，找空格。'); } });
    const fill = () => { on = true; K.sfx.coin?.(); K.st.draw(); K.delay(() => K.say('每行一样多了', '一样多，才能写成 3 × 4。', { b: '自己来一道' }), 400); };
    return { wrong: () => K.note('这一盆已经有了，找空格。'), solve: fill, play: [[X + 3.5 * S2, Y + 2.5 * S2]] };
  },
  (K) => {
    K.head('独立挑战', '看图，哪个算式对？'); K.canvas(230, { draw: (g) => { grid(g, 2, 5, 58, 90); g.txt('2 行，每行 5 盆', 195, 196, 20, SOFT); } });
    const h = choose(K, [['2 × 5', true], ['2 + 5', false, '2 加 5，只有 7 盆。'], ['5 × 5', false, '那是 5 行。图上几行？']], () => { K.head('独立挑战', '2 × 5，一共几盆？'); ask(K, 10, '5 加 5，是多少？', () => K.say('一共 10 盆', '2 个 5，二五一十。', { b: '去当小老师' })); });
    return { wrong: h.wrong, solve: () => K.say('一共 10 盆', '2 个 5，二五一十。', {}), play: ['pick', 'n:10'] };
  },
  (K) => {
    K.head('当小老师', '伙伴哪里没弄明白？', '伙伴说，3 行，每行 4 盆。3 加 4，是 7 盆。你怎么教他？');
    friend(K, ['3 行，每行 4 盆', '3 + 4 = 7 盆'], 270, (g) => grid(g, 3, 4, 46, 192));
    return choose(K, [['是 3 个 4，12 盆', true], ['对，加起来就好', false, '数一数，有 7 盆吗？'], ['应该是 3 × 3', false, '每行有几盆？再看看。']], () => K.say('你把它教会了', '几个几，用乘法。', { b: '看看今天学会了什么' }));
  },
];
