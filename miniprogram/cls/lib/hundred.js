// ⚠️ 自动生成：从 public/js 复制过来，不要在这里改。改 public/js 里的原文件，再运行 scripts/sync-core.sh
// 五年级数学小节课：涂一涂百格图（小数乘小数）。先猜 → 竖着涂 0.3 → 横着涂 0.4 → 数双层的格 → 小数点往回走 → 位数不够补 0 → 自己来 → 当小老师
import { BLUE, SOFT, WOOD, INK, friend, guess, choose, ask } from './draw.js';

const S = 26; const X = 65; const Y = 14;
const board = (g, a, b, hi = false) => { g.box(X - 5, Y - 5, S * 10 + 10, S * 10 + 10, 6, WOOD); for (let i = 0; i < 100; i++) { const c = i % 10; const r = Math.floor(i / 10); const v = c < a; const h = r < b; g.box(X + c * S + 1, Y + r * S + 1, S - 2, S - 2, 2, v && h ? (hi ? '#d1480a' : '#e58a3a') : v ? '#ffd36b' : h ? '#a9d3f0' : '#fffdf5'); } };
// 小数点往左走：digits 是整数积的数字，need 走几步
function pointer(K, { digits, need, tag, step = '', done, far }) {
  let n = 0; const D = String(digits).split(''); const zeros = Math.max(0, need + 1 - D.length) + 1; const cells = [...Array(zeros).fill('0'), ...D]; const W = 40; const x0 = 195 - (cells.length * W) / 2;
  const text = () => { const k = cells.length - n; const a = cells.slice(0, k).join('').replace(/^0+(?=\d)/, '') || '0'; const b = cells.slice(k).join(''); return b ? `${a}.${b}` : a; };
  K.canvas(200, { draw: (g) => { g.txt(tag, 195, 26, 21, SOFT); cells.forEach((c, i) => { const shown = i >= zeros || i >= cells.length - n - 1; if (!shown) return; g.box(x0 + i * W + 2, 56, W - 4, 58, 10, i < zeros ? '#eef6e4' : '#fff8e6', '#d9bd84', 2); g.txt(c, x0 + i * W + W / 2, 86, 32, i < zeros ? '#2f6312' : INK, 'center', 900); }); const px = x0 + (cells.length - n) * W; g.dot(px, 114, 7, '#d1480a'); g.txt(text(), 195, 166, 30, BLUE); } });
  K.foot('<div class="cl-two"><button class="nq-op" data-l="left">‹ 往左一步</button><button class="nq-op" data-l="right">往右一步 ›</button></div><button class="btn big block sun" data-l="ok">就停在这里</button>');
  const go = () => { if (n === need) done(); else K.note(n > need ? far || `走了 ${n} 步，走多了。再数一数一共有几位小数。` : `才走了 ${n} 步。${step}`); };
  K.onClick((k) => { K.tip(''); K.sfx.tap(); if (k === 'ok') { go(); return; } n = Math.max(0, Math.min(need + 1, n + (k === 'left' ? 1 : -1))); K.st.draw(); });
  return { demo: () => { n = 1; K.st.draw(); }, wrong: () => { n = 1; K.st.draw(); go(); }, solve: () => { n = need; K.st.draw(); go(); }, play: [...Array(need).fill('l:left'), 'l:ok'] };
}
export const STEPS = [
  (K) => { K.head('先猜，不用算', '0.3 × 0.4 的积，和 0.3 比，谁大？'); K.canvas(150, { draw: (g) => { g.box(50, 20, 290, 104, 22, '#fff8e6', '#d9bd84', 3); g.txt('0.3 × 0.4', 195, 73, 44, BLUE); } }); return guess(K, ['积比 0.3 大', '积比 0.3 小'], false); },
  (K) => {
    let a = 0; let b = 0; let st = 0; K.head('整块地是 1', '竖着涂出 0.3：在图上从左往右拖'); K.btn('涂好了');
    K.canvas(320, { draw: (g) => { board(g, a, b); g.txt(st ? `横着涂了 ${b} 行，是 ${b % 10 ? `0.${b}` : b / 10}` : `竖着涂了 ${a} 列，是 ${a % 10 ? `0.${a}` : a / 10}`, 195, 300, 20, SOFT); }, hand: (p, x, y) => { if (p === 'down') K.tip(''); if (st === 0) a = Math.max(0, Math.min(10, Math.ceil((x - X) / S))); else if (st === 1) b = Math.max(0, Math.min(10, Math.ceil((y - Y) / S))); } });
    const go = () => {
      if (!st) { if (a !== 3) { K.note('一列是 0.1，0.3 是几列？'); return; } st = 1; K.sfx.coin?.(); K.head('再横着涂 0.4', '在图上从上往下拖，涂出 0.4'); return; }
      if (b !== 4) { K.note('一行是 0.1，0.4 是几行？'); return; } st = 2; K.say('涂了两次的，是 0.3 的 0.4', '深色的那一片，就是 <b>0.3 × 0.4</b>。', { b: '数一数' });
    };
    K.onClick(go); return { demo: () => { a = 3; st = 1; b = 2; K.st.draw(); }, wrong: () => { a = 5; K.st.draw(); go(); }, solve: () => { a = 3; go(); b = 4; K.st.draw(); go(); }, play: [{ drag: [[70, 60], [100, 60], [135, 60]] }, 'l:ok', { drag: [[100, 20], [100, 60], [100, 110]] }, 'l:ok'] };
  },
  (K) => {
    K.head('数一数', '深色的有几小格？'); K.canvas(285, { draw: (g) => board(g, 3, 4, true) });
    const end = () => K.say('12 个 0.01，就是 0.12', `${K.G.guess?.includes('小') ? '你猜对了，' : ''}0.12 比 0.3 小：只取了它的 0.4，还不到一半。`, { b: '不画图怎么算' });
    ask(K, 12, '一行 3 格，有 4 行。', () => { K.head('一共 100 小格', '一小格是多少？'); choose(K, [['0.01', true], ['0.1', false, '0.1 是一整列，有 10 小格。']], end, true); });
    return { wrong: () => K.note('一行 3 格，有 4 行。'), solve: end, play: ['n:12', 'pick'] };
  },
  (K) => { K.head('2.4 × 0.8', '先当成 24 × 8 = 192，再把小数点送回去'); return pointer(K, { digits: 192, need: 2, tag: '2.4 有 1 位小数，0.8 也有 1 位', step: '两个乘数一共有 2 位小数。', done: () => K.say('2.4 × 0.8 = 1.92', '2.4 乘 10，0.8 乘 10，积就变成原来的 100 倍，所以<b>要往回走 2 位</b>。', { b: '位数不够呢' }) }); },
  (K) => { K.head('0.05 × 0.3', '5 × 3 = 15，小数点往左走几步？'); return pointer(K, { digits: 15, need: 3, tag: '0.05 有 2 位小数，0.3 有 1 位', step: '两个乘数一共有 3 位小数，不够就用 0 补。', done: () => K.say('0.05 × 0.3 = 0.015', '位数不够，<b>前面用 0 补上</b>。', { b: '自己来一道' }) }); },
  (K) => { K.head('独立挑战 · 1.5 × 0.6', '15 × 6 = 90，把小数点放好'); return pointer(K, { digits: 90, need: 2, tag: '1.5 × 0.6', step: '数一数，两个乘数一共有几位小数？', done: () => K.say('0.90，也就是 0.9', '先点小数点，<b>再去掉末尾的 0</b>。顺序反了就会错。', { b: '去当小老师' }) }); },
  (K) => {
    K.head('当小老师', '伙伴哪里没弄明白？'); friend(K, ['2 × 3 = 6', '0.2 × 0.3 = 0.6'], 260, (g) => { const s = 12; for (let i = 0; i < 100; i++) { const c = i % 10; const r = Math.floor(i / 10); g.box(135 + c * s, 124 + r * s, s - 1, s - 1, 1, c < 2 && r < 3 ? '#d1480a' : c < 2 ? '#ffd36b' : r < 3 ? '#a9d3f0' : '#fff'); } });
    return choose(K, [['一共两位小数，是 0.06', true], ['对，点一个小数点就行', false, '看图：深色的有 6 小格，每格是 0.01。'], ['应该是 6', false, '0.2 和 0.3 都不到 1，积不会比 1 大。']], () => K.say('你把它教会了', '算完估一估：0.2 的 0.3 倍，一定比 0.2 小。0.6 就不对了。', { b: '看看今天学会了什么' }));
  },
];
