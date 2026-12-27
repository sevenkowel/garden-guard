// ⚠️ 自动生成：从 public/js 复制过来，不要在这里改。改 public/js 里的原文件，再运行 scripts/sync-core.sh
// 一年级数学小节课：去小店买糖（元和角）。先猜 → 1 元换几角 → 付钱找钱 → 自己凑钱 → 自己来 → 当小老师
import { coin, COIN, INK, SOFT, BLUE, friend, guess, choose, ask } from './draw.js';

const money = (n) => (n >= 10 ? `${Math.floor(n / 10)} 元${n % 10 ? ` ${n % 10} 角` : ''}` : `${n} 角`);
const goods = (g, pic, name, price) => { g.box(110, 8, 170, 112, 18, '#fff8e6', '#d9bd84', 2); g.pic(pic, 122, 22, 72, 72); g.txt(name, 236, 42, 21, INK); g.box(196, 62, 76, 38, 12, '#ffd36b', '#c98a1c', 2); g.txt(price, 234, 82, 17, INK, 'center', 900); };
const SWEET = 'icons/seed_star';
export const STEPS = [
  (K) => {
    K.head('先猜一猜', '哪个钱更大？'); K.canvas(220, { draw: (g) => { g.box(20, 20, 350, 180, 20, '#fff8e6', '#d9bd84'); coin(g, 5, 115, 110, 2); coin(g, 10, 275, 110, 2); } });
    return guess(K, ['5 角', '1 元']);
  },
  (K) => {
    let n = 0; const at = (i) => [55 + (i % 5) * 70, 176 + Math.floor(i / 5) * 62];
    K.head('换零钱', '1 元，能换几个 1 角？');
    K.canvas(290, { draw: (g) => { coin(g, 10, 195, 62, 1.5); g.txt('=', 195, 134, 34, SOFT); for (let i = 0; i < n; i++) coin(g, 1, ...at(i), 1.15); if (!n) g.txt('点下面，放 1 角', 195, 210, 20, SOFT); } });
    K.foot('<div class="cl-two"><button class="nq-op" data-l="less">拿走一个</button><button class="nq-op" data-l="more">放一个</button></div><button class="btn big block sun" data-l="ok">换好了</button>');
    const end = () => { n = 10; K.st.draw(); K.say('1 元就是 10 角', '所以 1 元比 5 角大。', { b: '去买糖' }); };
    K.onClick((k) => { K.tip(''); K.sfx.tap(); if (k === 'more' && n < 12) n++; else if (k === 'less' && n) n--; else if (k === 'ok') { if (n === 10) { end(); return; } K.note(n < 10 ? `有 ${n} 个了，还不够。` : '多了，数一数，要 10 个。'); } K.st.draw(); });
    return { demo: () => { n = 6; K.st.draw(); }, wrong: () => { n = 5; K.st.draw(); K.note('有 5 个了，还不够。'); }, solve: end, play: [...Array(10).fill('l:more'), 'l:ok'] };
  },
  (K) => {
    let n = 0; const at = (i) => [50 + (i % 5) * 72, 206 + Math.floor(i / 5) * 60]; const paid = new Set(); let end = false;
    K.head('糖 6 角一颗', '你有 1 元。点 6 个 1 角付钱');
    K.canvas(330, { draw: (g) => { goods(g, SWEET, '星星糖', '6 角'); g.txt(`付了 ${n} 角`, 195, 146, 22, BLUE); for (let i = 0; i < 10; i++) { if (paid.has(i)) { g.dot(...at(i), 22, '#efe4cb', '#d9bd84', 2); } else coin(g, 1, ...at(i), 1.15); } g.txt(end ? '剩下的，就是找回的钱' : '', 195, 312, 18, SOFT); },
      hand: (p, x, y) => { if (p !== 'down' || end) return; const i = Array.from({ length: 10 }, (_, j) => j).find((j) => !paid.has(j) && Math.hypot(x - at(j)[0], y - at(j)[1]) < 34); if (i == null) return; paid.add(i); n++; K.sfx.tap(); if (n === 6) fin(); } });
    const fin = () => { end = true; K.st.draw(); K.head('付好了', '找回几角？'); ask(K, 4, '数一数，还剩几个？', () => K.say('找回 4 角', '1 元是 10 角。10 减 6 是 4。', { b: '自己凑钱' })); };
    return { demo: () => { for (let i = 0; i < 4; i++) paid.add(i); n = 4; K.st.draw(); }, solve: () => K.say('找回 4 角', '1 元是 10 角。10 减 6 是 4。', {}), play: [...Array.from({ length: 6 }, (_, i) => at(i)), 'n:4'] };
  },
  (K) => {
    const all = [10, 5, 5, 1, 1, 1]; const at = [[50, 292], [118, 292], [182, 292], [242, 292], [296, 292], [348, 292]]; const on = [];
    K.head('买一个苹果', '付 1 元 2 角，正好不找钱'); K.btn('付钱');
    const sum = () => on.reduce((a, i) => a + all[i], 0);
    K.canvas(336, { draw: (g) => { goods(g, 'cls/w_apple', '苹果', '1元2角'); g.box(20, 138, 350, 92, 18, '#e5f6d3', '#8fc46a', 3); if (on.length) on.forEach((i, j) => coin(g, all[i], 55 + j * 56, 172)); else g.txt('点下面的钱', 195, 170, 19, SOFT); g.txt(`一共 ${money(sum())}`, 195, 212, 19, '#24570d'); all.forEach((v, i) => { if (on.includes(i)) g.dot(...at[i], COIN[v][1], '#efe4cb', '#d9bd84', 2); else coin(g, v, ...at[i]); }); },
      hand: (p, x, y) => { if (p !== 'down') return; if (y > 250) { const i = at.findIndex(([a, b]) => Math.hypot(x - a, y - b) < 33); if (i >= 0 && !on.includes(i)) on.push(i); else if (i >= 0) on.splice(on.indexOf(i), 1); } else if (y > 138 && y < 206) { const j = Math.round((x - 55) / 56); if (j in on) on.splice(j, 1); } K.tip(''); K.sfx.tap(); } });
    const go = () => { const s = sum(); if (s === 12) K.say('正好 1 元 2 角', on.includes(0) ? '先付 1 元，再付 2 角。' : '5 角加 5 角，也是 1 元。', { b: '自己来一道' }); else K.note(s < 12 ? `还差 ${12 - s} 角。` : `多了 ${s - 12} 角，拿回来一点。`); };
    K.onClick(go);
    return { demo: () => { on.push(1, 2); K.st.draw(); }, wrong: () => { on.push(0, 1); K.st.draw(); go(); }, solve: () => { on.splice(0, 9, 0, 3, 4); K.st.draw(); go(); }, play: [at[0], at[3], at[4], 'l:ok'] };
  },
  (K) => {
    let show = false; K.head('独立挑战', '1 元 6 角，一共是几角？');
    K.canvas(200, { draw: (g) => { if (show) { for (let i = 0; i < 10; i++) coin(g, 1, 45 + (i % 5) * 42, 60 + Math.floor(i / 5) * 56, 0.85); g.txt('1 元', 130, 166, 18, SOFT); } else coin(g, 10, 120, 90, 1.6); for (let i = 0; i < 6; i++) coin(g, 1, 262 + (i % 3) * 46, 62 + Math.floor(i / 3) * 56, 0.9); } });
    return ask(K, 16, '1 元换成 10 角，再加 6 角。', () => K.say('一共 16 角', '10 角加 6 角，是 16 角。', { b: '去当小老师' }), { tips: { 7: '1 元不是 1 角，是 10 角。' }, miss: () => { show = true; K.st.draw(); } });
  },
  (K) => {
    K.head('当小老师', '伙伴哪里没弄明白？', '伙伴说，5 比 1 大。所以 5 角比 1 元大。你怎么教他？'); friend(K, ['5 比 1 大', '所以 5 角', '比 1 元大']);
    return choose(K, [['1 元有 10 角，更大', true], ['对，看数字就行', false, '一个是角，一个是元。'], ['两个一样大', false, '两个 5 角才是 1 元。']], () => K.say('你把它教会了', '先看是元还是角，再看数。', { b: '看看今天学会了什么' }));
  },
];
