// ⚠️ 自动生成：从 public/js 复制过来，不要在这里改。改 public/js 里的原文件，再运行 scripts/sync-core.sh
// 三年级数学小节课：分一块饼（几分之几）。切成一半 → 涂出 3/4 → 1/4 和 1/8 谁大 → 哪些是四分之一 → 合起来 → 吃剩多少 → 当小老师
import { poly, BLUE, SOFT, WOOD, SUN, friend, choose } from './draw.js';

const HOT = '#e5793a';
const slice = (g, cx, cy, r, i, n, fill) => { const { c } = g; const a = (i / n) * 6.2832 - 1.5708; c.beginPath(); c.moveTo(cx, cy); c.arc(cx, cy, r, a, a + 6.2832 / n); c.closePath(); c.fillStyle = fill; c.fill(); c.strokeStyle = WOOD; c.lineWidth = 3; c.stroke(); };
const pie = (g, cx, cy, r, n, on) => { g.dot(cx, cy, r + 6, '#c98a4a'); for (let i = 0; i < n; i++) slice(g, cx, cy, r, i, n, on(i) ? HOT : SUN); };
const frac = (g, a, b, x, y, s = 28, col = BLUE) => { g.txt(a, x, y - s * 0.62, s, col); g.line(x - s * 0.6, y, x + s * 0.6, y, col, 3); g.txt(b, x, y + s * 0.68, s, col); };
export const STEPS = [
  (K) => {
    let x = 130; let ok = false; K.head('两个人分一块饼', '拖动小刀，切得一样大'); K.btn('就切这里');
    K.canvas(300, { draw: (g) => { g.dot(195, 140, 112, '#c98a4a'); g.dot(195, 140, 105, SUN, WOOD, 3); const h = Math.sqrt(Math.max(0, 105 * 105 - (x - 195) ** 2)); g.line(x, 140 - h, x, 140 + h, '#fff', 6); g.line(x, 140 - h, x, 140 + h, HOT, 3); g.dot(x, 268, 20, '#ffd95a', '#fff', 5); g.txt('↔', x, 268, 20, WOOD); }, hand: (p, a) => { if (ok) return; x = Math.max(100, Math.min(290, a)); if (Math.abs(x - 195) < 6) x = 195; K.tip(''); } });
    const go = () => { if (x === 195) { ok = true; K.say('一样大，这叫平均分', '平均分成 2 份，每份是这块饼的<b>二分之一，写成 1/2</b>。', { b: '多分几份' }); } else K.note(x < 195 ? '左边小，右边大。拿到左边的人不高兴了。' : '右边小，左边大。再挪一挪。'); };
    K.onClick(go); return { wrong: go, solve: () => { x = 195; K.st.draw(); go(); }, play: [{ drag: [[130, 268], [160, 268], [195, 268]] }, 'l:ok'] };
  },
  (K) => {
    let n = 2; let on = new Set(); K.head('涂出这块饼的 3/4', '先选平均分几份，再点要涂的份');
    const inSlice = (x, y) => { const d = Math.hypot(x - 195, y - 118); if (d > 104 || d < 4) return -1; const a = (Math.atan2(y - 118, x - 195) + 1.5708 + 6.2832) % 6.2832; return Math.floor((a / 6.2832) * n); };
    K.canvas(270, { draw: (g) => { pie(g, 195, 118, 98, n, (i) => on.has(i)); g.txt(`平均分成 ${n} 份，涂了 ${on.size} 份`, 195, 250, 20, SOFT); }, hand: (p, x, y) => { if (p !== 'down') return; const i = inSlice(x, y); if (i < 0) return; if (on.has(i)) on.delete(i); else on.add(i); K.tip(''); K.sfx.tap(); } });
    K.foot('<div class="cl-two"><button class="nq-op" data-l="less">少分一份</button><button class="nq-op" data-l="more">多分一份</button></div><button class="btn big block sun" data-l="ok">涂好了</button>');
    const go = () => { if (n === 4 && on.size === 3) K.say('这就是 3/4', '下面的 <b>4</b> 是平均分成几份，上面的 <b>3</b> 是取了几份。', { b: '比一比大小' }); else K.note(n !== 4 ? `下面的数是 4，要平均分成 4 份。现在是 ${n} 份。` : `分对了。上面的数是 3，要涂 3 份，现在涂了 ${on.size} 份。`); };
    K.onClick((k) => { K.sfx.tap(); K.tip(''); if (k === 'ok') { go(); return; } n = Math.max(2, Math.min(6, n + (k === 'more' ? 1 : -1))); on = new Set(); K.st.draw(); });
    return { demo: () => { n = 4; on = new Set([0]); K.st.draw(); }, wrong: () => { n = 3; on = new Set([0, 1, 2]); K.st.draw(); go(); }, solve: () => { n = 4; on = new Set([0, 1, 2]); K.st.draw(); go(); }, play: ['l:more', 'l:more', [235, 80], [235, 156], [155, 156], 'l:ok'] };
  },
  (K) => {
    let show = 0; K.head('先猜', '两块一样大的饼，1/4 和 1/8，哪一份大？');
    K.canvas(240, { draw: (g) => { pie(g, 105, 105, 80, 4, (i) => show && !i); pie(g, 285, 105, 80, 8, (i) => show && !i); g.txt('分成 4 份', 105, 218, 19, SOFT); g.txt('分成 8 份', 285, 218, 19, SOFT); } });
    const end = (n) => { show = 1; K.st.draw(); K.delay(() => K.say(n ? '看，1/4 更大' : '你猜对了，1/4 大', '人越多，每人分到的越少。<b>分的份数越多，每一份越小。</b>', { b: '找四分之一' }), 500); };
    K.pick([['1/4 大', true], ['1/8 大', true]], end, true); return { solve: () => end(0), play: ['pick'] };
  },
  (K) => {
    const B = [[40, 20], [220, 20], [40, 180], [220, 180]]; const good = [0, 2, 3]; const got = [];
    K.head('哪些涂的是 1/4？', '把对的都点出来，一共 3 个');
    const parts = [([x, y]) => [[x, y], [x + 65, y], [x, y + 65], [x + 65, y + 65]].map(([a, b]) => [[a, b], [a + 65, b], [a + 65, b + 65], [a, b + 65]]), ([x, y]) => [[0, 20], [20, 55], [55, 95], [95, 130]].map(([a, b]) => [[x + a, y], [x + b, y], [x + b, y + 130], [x + a, y + 130]]), ([x, y]) => { const m = [x + 65, y + 65]; const c = [[x, y], [x + 130, y], [x + 130, y + 130], [x, y + 130]]; return c.map((p, i) => [p, c[(i + 1) % 4], m]); }, ([x, y]) => [0, 1, 2, 3].map((i) => [[x, y + i * 32.5], [x + 130, y + i * 32.5], [x + 130, y + i * 32.5 + 32.5], [x, y + i * 32.5 + 32.5]])];
    K.canvas(330, { draw: (g) => B.forEach((b, i) => { if (got.includes(i)) g.box(b[0] - 9, b[1] - 9, 148, 148, 14, '#cdeab0', '#5fae34', 4); parts[i](b).forEach((p, j) => poly(g, p, j === 0 ? HOT : SUN)); }), hand: (p, x, y) => { if (p !== 'down') return; const i = B.findIndex(([a, b]) => x > a - 8 && x < a + 138 && y > b - 8 && y < b + 138); if (i < 0 || got.includes(i) || got.length === 3) return; if (!good.includes(i)) { K.note('这一个分成了 4 份，可每份不一样大。'); return; } got.push(i); K.tip(''); K.sfx.coin?.(); if (got.length === 3) K.delay(fin, 400); } });
    const fin = () => K.say('三个都是 1/4', '形状可以不同，只要<b>平均分成 4 份</b>，每份就是 1/4。', { b: '合起来看看' });
    return { demo: () => { got.push(0); K.st.draw(); }, wrong: () => K.note('这一个分成了 4 份，可每份不一样大。'), solve: () => { got.splice(0, 9, 0, 2, 3); K.st.draw(); fin(); }, play: [[105, 85], [105, 245], [285, 245]] };
  },
  (K) => {
    K.head('上午吃 2/8，下午吃 3/8', '一共吃了几分之几？'); K.canvas(250, { draw: (g) => { g.dot(195, 112, 104, '#c98a4a'); for (let i = 0; i < 8; i++) slice(g, 195, 112, 98, i, 8, i < 2 ? HOT : i < 5 ? '#8cc46a' : SUN); g.txt('橙色是上午，绿色是下午', 195, 236, 18, SOFT); } });
    return choose(K, [['5/8', true], ['5/16', false, '饼没有变成 16 份，还是 8 份。'], ['6/8', false, '数一数，涂了颜色的有几块？']], () => K.say('一共 5/8', '每份都一样大，2 份加 3 份是 5 份。<b>分母不变，只加分子。</b>', { b: '自己来一道' }));
  },
  (K) => {
    let show = false; K.head('独立挑战', '一块饼吃了 3/8，还剩几分之几？'); K.canvas(230, { draw: (g) => { pie(g, 195, 112, 96, 8, (i) => show && i >= 3); if (!show) { g.dot(195, 112, 48, '#fff8e6', WOOD, 3); frac(g, 3, 8, 195, 112, 34, WOOD); } } });
    const h = choose(K, [['5/8', true], ['3/8', false, '那是吃掉的。剩下的呢？'], ['5/3', false, '整块饼是 8 份，下面写 8。']], () => { show = true; K.st.draw(); K.say('还剩 5/8', '整块饼是 8/8，8 份吃掉 3 份，剩 5 份。', { b: '去当小老师' }); }); return h;
  },
  (K) => {
    K.head('当小老师', '伙伴哪里没弄明白？'); friend(K, ['8 比 4 大，', '所以 1/8 比 1/4 大'], 240, (g) => { pie(g, 130, 172, 56, 4, (i) => !i); pie(g, 270, 172, 56, 8, (i) => !i); });
    return choose(K, [['分的份数越多，每一份越小', true], ['对，看下面的数就行', false, '看图：哪块橙色大？'], ['1/8 和 1/4 一样大', false, '看图：两块橙色一样大吗？']], () => K.say('你把它教会了', '下面的数大，说明分得多，每份就小。', { b: '看看今天学会了什么' }));
  },
];
