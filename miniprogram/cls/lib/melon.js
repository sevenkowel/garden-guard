// ⚠️ 自动生成：从 public/js 复制过来，不要在这里改。改 public/js 里的原文件，再运行 scripts/sync-core.sh
// 好奇屋：西瓜会沉吗。先猜 → 一样样放进水里 → 和一样大的水比 → 剥了皮的橙子 → 想一想 → 当小老师
//   哪个浮哪个沉核对过：西瓜、苹果、带皮橙子浮；熟的猕猴桃、剥了皮的橙子沉（橙子皮里的气泡是经典实验）
import { FRUIT } from './shell.js';

const IT = { melon: ['西瓜', FRUIT('a', 0), 132, true], apple: ['苹果', FRUIT('a', 2), 78, true], kiwi: ['猕猴桃', FRUIT('a', 3), 66, false], orange: ['橙子', FRUIT('a', 1), 76, true], peeled: ['剥了皮的橙子', 'cls/orange_in', 62, false] };
// 水缸：里外两层，水面在 wy
const TK = { x: 34, y: 60, w: 322, h: 290, wy: 118 };
const tankBack = (g) => { g.cover('cls/lab', 0, 0, 390, g.H); if (g.H > 400) { g.cover('cls/lab', 0, 0, 390, 380); g.part('cls/lab', [0, 0.775, 1, 0.14], [0, 294, 390, g.H - 294]); } /* 画布高：桌面一直铺到底，缸才站在桌上 */ g.box(TK.x, TK.y, TK.w, TK.h, 18, 'rgba(255,255,255,.35)'); g.box(TK.x + 5, TK.wy, TK.w - 10, TK.y + TK.h - TK.wy - 5, 14, 'rgba(70,170,225,.5)'); };
const tankFront = (g, t) => { const { c } = g; c.save(); c.globalAlpha = 0.45; g.box(TK.x + 5, TK.wy, TK.w - 10, TK.y + TK.h - TK.wy - 5, 14, 'rgba(70,170,225,.55)'); c.restore(); c.beginPath(); for (let x = 0; x <= TK.w - 12; x += 8) c[x ? 'lineTo' : 'moveTo'](TK.x + 6 + x, TK.wy + Math.sin(x / 22 + t / 500) * 2.5); c.strokeStyle = 'rgba(255,255,255,.9)'; c.lineWidth = 4; c.stroke(); g.box(TK.x, TK.y, TK.w, TK.h, 18, null, 'rgba(255,255,255,.95)', 6); };
// 停在哪：浮着的露出一截，沉的到缸底
const restY = (k) => { const [, , s, up] = IT[k]; return up ? TK.wy + s * (k === 'melon' ? 0.36 : 0.26) : TK.y + TK.h - 8 - s / 2; };
const fallTo = (K, o, done) => { // 掉下去：先冲下去一点，再慢慢到该停的地方
  const y1 = restY(o.k); const deep = IT[o.k][3] ? Math.min(TK.y + TK.h - 50, y1 + 90) : y1; const y0 = o.y;
  K.st.anim(420, (p) => { o.y = y0 + (deep - y0) * p * p; }, () => K.st.anim(IT[o.k][3] ? 700 : 60, (p) => { o.y = deep + (y1 - deep) * (1 - (1 - p) ** 2); }, done));
};

export const STEPS = [
  (K) => { // 1 先猜
    K.head('先猜一猜', '西瓜这么重，放进水里会怎样？'); let t = 0;
    K.canvas(380, { live: true, draw: (g) => { t = Date.now(); tankBack(g); g.pic(IT.melon[1], 133, 6, 124, 124); tankFront(g, t); } });
    K.pick([['沉到底', true], ['浮起来', true]], (n) => { K.G.guess = n ? '浮起来' : '沉到底'; K.next(); }, true);
    return { solve: () => { K.G.guess = '沉到底'; K.next(); } };
  },
  (K) => { // 2 一样样放进去
    const all = ['melon', 'apple', 'kiwi', 'orange']; const slot = { melon: 116, apple: 302, kiwi: 230, orange: 222 }; const on = []; let busy = false; let end = false;
    K.head(K.G.guess ? `你猜：${K.G.guess}` : '自己试一试', '点下面的，一样一样放进水里');
    K.canvas(470, { live: true, draw: (g) => {
      tankBack(g); for (const o of on) g.pic(IT[o.k][1], o.x - IT[o.k][2] / 2, o.y - IT[o.k][2] / 2, IT[o.k][2], IT[o.k][2]); tankFront(g, Date.now()); for (const o of on) if (o.ok) g.tag(IT[o.k][3] ? '浮' : '沉', o.x, IT[o.k][3] ? TK.wy + 74 : o.y - 52, 15);
      all.forEach((k, i) => { const x = 14 + i * 92; const gone = on.some((o) => o.k === k); g.box(x, 368, 86, 92, 16, gone ? '#e9dcc0' : '#fff8e6', '#d9bd84'); if (!gone) g.pic(IT[k][1], x + 13, 372, 60, 60); g.txt(IT[k][0], x + 43, 446, 15, '#5b3a1e', 'center', 700); });
    }, hand: (p, x, y) => { if (p === 'down' && y > 360) put(all[Math.floor((x - 14) / 92)]); } });
    const put = (k) => { if (!k || busy || on.some((o) => o.k === k)) return; busy = true; const o = { k, x: slot[k], y: 20 }; on.push(o); K.sfx.tap(); fallTo(K, o, () => { o.ok = true; busy = false; if (on.length === all.length && !end) { end = true; K.delay(done, 500); } }); };
    const done = () => K.say('最重的西瓜浮着，小小的猕猴桃沉了', `${K.G.guess === '浮起来' ? '你猜对了。' : K.G.guess ? '和你猜的不一样？没关系，猜错的记得最牢。' : ''}看来沉不沉，不是看有多重。那是看什么？`, { b: '找找原因', owl: 'think' });
    return { demo: () => { for (const k of ['melon', 'kiwi']) on.push({ k, x: slot[k], y: restY(k), ok: true }); }, solve: () => { for (const k of all) if (!on.some((o) => o.k === k)) on.push({ k, x: slot[k], y: restY(k), ok: true }); done(); } };
  },
  (K) => { // 3 和一样大的水比
    const R = [['melon', '西瓜', '一样大的水更重，西瓜就被水托起来', true], ['kiwi', '猕猴桃', '猕猴桃比一样大的水重，水托不住它', false]]; let i = 0; let tilt = 0; let open = false;
    const ask = () => { open = false; tilt = 0; K.head('秘密在这里', `天平一边放${R[i][1]}，另一边放<b class="cl-in">一样大的一团水</b>。哪边重？`); K.st?.draw(); K.pick([[R[i][1], !R[i][3], '想想刚才：它在水里是浮着的。水托得住它，说明谁更重？'], ['一样大的水', R[i][3], '想想刚才：它沉到了缸底。水托不住它，说明谁更重？']], show, true); };
    const show = () => { open = true; const to = R[i][3] ? 1 : -1; K.st.anim(600, (p) => { tilt = to * p; }, () => K.say(R[i][3] ? '水更重' : '猕猴桃更重', R[i][2] + (i ? '。<b>沉不沉，要和一样大的水比。</b>' : '。'), { b: i ? '再看一个怪事' : '再称一个', go: () => { if (i) K.next(); else { i++; ask(); } } })); };
    K.canvas(330, { draw: (g) => {
      g.cover('cls/lab', 0, 0, 390, 330); const a = tilt * 0.16; const px = 195; const py = 118; const arm = 120; const ends = [-1, 1].map((s) => [px + s * arm * Math.cos(a), py + s * arm * Math.sin(a)]);
      g.box(px - 9, py, 18, 170, 6, '#a5682c', '#5a3414', 3); g.box(px - 62, 282, 124, 22, 10, '#a5682c', '#5a3414', 3); g.line(...ends[0], ...ends[1], '#5a3414', 15); g.line(...ends[0], ...ends[1], '#d99a45', 9); g.dot(px, py, 12, '#ffd95a', '#5a3414', 3);
      ends.forEach(([x, y], s) => { g.line(x, y, x - 46, y + 96, '#7a4a22', 2.5); g.line(x, y, x + 46, y + 96, '#7a4a22', 2.5); g.box(x - 56, y + 94, 112, 15, 7, '#d99a45', '#5a3414', 3); const z = i ? 62 : 84; if (!s) g.pic(IT[R[i][0]][1], x - z / 2, y + 96 - z, z, z); else { g.dot(x, y + 94 - z / 2 + 2, z * 0.43, 'rgba(80,175,230,.85)', '#2f7fb0', 3); g.dot(x - z * 0.14, y + 94 - z * 0.66, z * 0.07, 'rgba(255,255,255,.9)'); } g.tag(s ? '水' : R[i][1], x, y + 134, 15); });
      if (!open) g.tag('先猜，天平才会动', 195, 32, 15);
    } }); ask();
    return { solve: () => { i = 1; show(); } };
  },
  (K) => { // 4 剥了皮的橙子
    const a = { k: 'orange', x: 125, y: restY('orange'), ok: true }; let b = null;
    K.head('橙子带着皮，浮在水上', '把皮剥掉，它变轻了。放进水里会怎样？');
    K.canvas(380, { live: true, draw: (g) => { tankBack(g); g.pic(IT.orange[1], a.x - 38, a.y - 38, 76, 76); if (b) g.pic(IT.peeled[1], b.x - 31, b.y - 31, 62, 62); else g.pic(IT.peeled[1], 234, 6, 62, 62); tankFront(g, Date.now()); if (b?.ok) g.tag('沉了', b.x, b.y - 52, 15); } });
    const drop = (n) => { b = { k: 'peeled', x: 265, y: 37 }; fallTo(K, b, () => { b.ok = true; K.delay(() => K.say(n ? '变轻了，反而沉下去' : '你猜到了，真的沉了', '橙子皮里有很多小气泡，像<b>穿了救生衣</b>。剥掉皮，救生衣没了，里面的果肉比一样大的水重一点，就沉了。', { b: '想一想' }), 350); }); };
    K.pick([['沉下去', true], ['还是浮着', true]], drop, true);
    return { solve: () => drop(1) };
  },
  (K) => { // 5 想一想
    const Q = [['小石子和大西瓜，都放进水里', '谁会沉下去？', [['小石子', true], ['大西瓜', false, '西瓜刚才试过了，它浮着'], ['两个都沉', false, '西瓜刚才试过了，它浮着']], '小石子很轻，可它比<b>一样大的水</b>重，所以沉。'], ['大轮船是铁做的，比一万个西瓜还重', '它为什么能浮着？', [['船里面有很多空的地方，整个算下来，比一样大的水轻', true], ['因为船开得很快', false, '停在码头的船也浮着呢'], ['因为海水是咸的', false, '河里的水不咸，也有大轮船']], '船肚子里大多是空的，装着空气，和橙子皮里的小气泡一个道理。']]; let i = 0;
    const ask = () => { K.head(Q[i][0], Q[i][1]); K.pick(Q[i][2], () => K.say('就是这样', Q[i][3], { b: i ? '去当小老师' : '再想一个', go: () => { if (i) K.next(); else { i++; ask(); } } })); };
    K.canvas(220, { max: 330, draw: (g) => { g.cover('cls/curio', 0, 0, 390, g.H, 0.75); } }); ask();
    return { solve: () => { i = 1; K.say('就是这样', '', { go: K.next }); } };
  },
  (K) => { // 6 小老师
    K.head('你的伙伴说：「重的东西就会沉」', '拿哪件事告诉 TA，这句话不对？');
    K.canvas(230, { max: 340, draw: (g) => { g.cover('ui/ob_bg_v2', 0, 0, 390, g.H, 0.7); g.pic(`plants/${K.me}`, 16, g.H - 178, 164, 164); g.box(180, 34, 196, 72, 18, '#fff', '#e3cfa6'); g.txt('重的东西', 278, 58, 19); g.txt('就会沉，对吧？', 278, 84, 19); } });
    K.pick([['西瓜那么重，却浮在水上', true], ['猕猴桃沉到了缸底', false, '猕猴桃是沉了，可它很轻。要找一个「很重却不沉」的'], ['剥了皮的橙子沉了', false, '这件事也很怪，不过它不重。要找一个「很重却不沉」的']], () => K.say('你把 TA 教会了', '一个反过来的例子，就能说明一句话不对。科学家也是这样做的。', { b: '看看今天弄明白了什么' }));
    return { solve: () => K.say('你把 TA 教会了', '', {}) };
  },
];
