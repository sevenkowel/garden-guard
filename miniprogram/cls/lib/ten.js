// ⚠️ 自动生成：从 public/js 复制过来，不要在这里改。改 public/js 里的原文件，再运行 scripts/sync-core.sh
// 一年级数学小节课：装满十格（9 + 4，凑十）。先猜 → 送一颗进盒子 → 8 + 5 自己装 → 拆成两份 → 自己来 → 当小老师
import { tenBox, PEA, SUN, BLUE, INK, SOFT, friend, guess, choose, ask, type } from './draw.js';

const S = 58; const BX = 50; const BY = 22; // 盒子
const slot = (n) => [BX + (n % 5) * S + S / 2, BY + Math.floor(n / 5) * S + S / 2];
const out = (i, n) => [195 + (i - (n - 1) / 2) * 56, 212]; // 盒子外面的豆子
// 把外面的豆子一颗颗送进盒子：a 盒子里几颗，b 外面几颗
function carry(K, a, b, H, done) {
  let n = a; const left = Array.from({ length: b }, (_, i) => i); let on = null; let at = null; let end = false;
  K.canvas(H, { draw: (g) => {
    tenBox(g, BX, BY, S, n); g.box(20, 176, 350, 72, 16, '#fff8e6', '#d9bd84'); left.forEach((i) => { if (i === on && at) return; const [x, y] = out(i, b); g.pic(PEA, x - 23, y - 23, 46, 46); });
    if (at) g.pic(PEA, at[0] - 26, at[1] - 26, 52, 52); if (n === 10) { g.txt(`10 和 ${left.length}`, 195, H - 24, 28, BLUE); } else g.txt(`盒子里 ${n} 颗，外面 ${left.length} 颗`, 195, H - 24, 20, SOFT);
  }, hand: (p, x, y) => {
    if (end) return;
    if (p === 'down') { const hit = left.find((i) => { const [a1, b1] = out(i, b); return Math.hypot(x - a1, y - b1) < 30; }); on = hit ?? null; at = on == null ? null : [x, y]; if (on == null) return; }
    if (on == null) return; at = [x, y]; if (p !== 'up') return;
    // 点一下也行，拖进盒子也行；拖到别处就回到原位
    const [ox, oy] = out(on, b); if (y < 160 || Math.hypot(x - ox, y - oy) < 14) { left.splice(left.indexOf(on), 1); n++; K.sfx.tap(); K.tip(''); if (n === 10) { end = true; K.sfx.coin?.(); K.delay(() => done(left.length), 600); } } on = null; at = null;
  } }, false);
  return { drag: Array.from({ length: 10 - a }, (_, i) => (i ? out(i, b) : { drag: [out(0, b), [200, 170], slot(a)] })), demo: () => { if (10 - n > 1) { n++; left.shift(); K.st.draw(); } } };
}
export const STEPS = [
  (K) => {
    K.head('先猜一猜', '9 颗加 4 颗，会超过 10 吗？'); K.canvas(260, { draw: (g) => { tenBox(g, BX, BY, S, 9); for (let i = 0; i < 4; i++) { const [x, y] = out(i, 4); g.pic(PEA, x - 23, y - 23, 46, 46); } } });
    return guess(K, ['会', '不会']);
  },
  (K) => {
    K.head('动手装一装', '盒子空了一格。送一颗进去');
    const end = () => K.say('盒子满了，是 10', '外面还剩 3 颗。10 加 3，是 13。', { b: '再装一盒' }); const c = carry(K, 9, 4, 300, end);
    return { solve: end, play: c.drag };
  },
  (K) => {
    K.head('8 + 5', '再装几颗才满？动手装'); let hook = {};
    const c = carry(K, 8, 5, 300, () => { K.head('8 + 5', '一共有几颗？'); hook = ask(K, 13, '盒子里 10 颗，外面 3 颗。', () => K.say('8 + 5 = 13', '8 借走 2 颗，凑满 10。', { b: '不用豆子试试' }), { tips: { 15: '5 颗里借走 2 颗，剩 3 颗。' } }); });
    return { demo: c.demo, solve: () => K.say('8 + 5 = 13', '8 借走 2 颗，凑满 10。', {}), play: [...c.drag, 'n:13'], get wrong() { return hook.wrong; } };
  },
  (K) => {
    let st = 0; K.head('拆一拆：9 + 6', '9 差 1。6 拆成 1 和几？');
    K.canvas(230, { draw: (g) => {
      const n = (t, x, y, f = '#fff8e6') => { g.dot(x, y, 29, f, '#d9a441', 3); g.txt(t, x, y + 1, 28, INK, 'center', 900); };
      g.line(250, 60, 205, 128, '#d9a441', 4); g.line(250, 60, 300, 128, '#d9a441', 4); n('9', 100, 48); g.txt('+', 175, 48, 32); n('6', 250, 48); n('1', 205, 140, SUN); n(st ? '5' : '?', 300, 140);
      g.c.beginPath(); g.c.arc(152, 122, 64, 0.5, 2.6); g.c.strokeStyle = '#5fae34'; g.c.lineWidth = 5; g.c.stroke(); g.txt('凑成 10', 140, 205, 20, '#2f6312');
    } });
    const end = () => K.say('9 + 6 = 15', '先凑 10，再加剩下的 5。', { b: '自己来一道' });
    ask(K, 5, '1 和几，合起来是 6？', () => { st = 1; K.st.draw(); K.sfx.coin?.(); K.head('拆一拆：9 + 6', '10 加 5，是多少？'); ask(K, 15, '10 再加 5。', end); });
    return { wrong: () => type(K, 7), solve: () => { type(K, 5); type(K, 15); }, play: ['n:5', 'n:15'] };
  },
  (K) => {
    let show = false; K.head('独立挑战', '7 + 5 等于几？');
    K.canvas(220, { draw: (g) => { if (show) { tenBox(g, BX, BY, S, 7); for (let i = 0; i < 5; i++) g.pic(PEA, 60 + i * 56, 160, 46, 46); } else { g.box(70, 50, 250, 110, 22, '#fff8e6', '#d9bd84', 3); g.txt('7 + 5', 195, 107, 48, BLUE); } } });
    return ask(K, 12, '看盒子：7 差 3 满 10。', () => K.say('7 + 5 = 12', '借 3 颗凑满 10，还剩 2 颗。', { b: '去当小老师' }), { miss: () => { show = true; K.st.draw(); } });
  },
  (K) => {
    K.head('当小老师', '伙伴算错在哪里？', '伙伴说，9 加 5 是 15。错在哪里？'); friend(K, ['9 差 1 到 10', '10 加 5', '是 15！']);
    return choose(K, [['借走 1，5 只剩 4', true], ['没有错，就是 15', false, '1 已经借给 9 了。'], ['应该用减法', false, '合起来，还是用加法。']], () => K.say('你把它教会了', '10 加 4，是 14。', { b: '看看今天学会了什么' }));
  },
];
