// ⚠️ 自动生成：从 public/js 复制过来，不要在这里改。改 public/js 里的原文件，再运行 scripts/sync-core.sh
import { window } from '../../dom/globals.js';
// 英语小节课：一起擦窗户（Let's clean the window.）。在画里找 → 听音找 → 拆句子 → 真的擦 → 换一个词 → 自己排 → 当小老师
// 四样东西在教室图里的位置（占整张图的几分之几）：换图要一起改
const SPOT = { window: [0.012, 0.165, 0.336, 0.36, '窗户'], blackboard: [0.362, 0.212, 0.402, 0.272, '黑板'], door: [0.786, 0.198, 0.206, 0.442, '门'], desk: [0.236, 0.55, 0.522, 0.358, '课桌'] };
const GLASS = [0.044, 0.198, 0.274, 0.274]; // 只有玻璃，擦窗户时放大用（外面的木框另外画）
const PW = 390; const PH = 351; const KS = Object.keys(SPOT);
const rect = (k) => { const [x, y, w, h] = SPOT[k]; return [x * PW, y * PH, w * PW, h * PH]; };
const at = (x, y) => KS.find((k) => { const [a, b, w, h] = rect(k); return x > a - 6 && x < a + w + 6 && y > b - 6 && y < b + h + 6; });
const ring = (g, k, col = '#ffd23f') => { const [x, y, w, h] = rect(k); g.box(x, y, w, h, 14, null, '#fff', 8); g.box(x, y, w, h, 14, null, col, 4); };
const label = (g, k, t = k) => { const [x, y, w, h] = rect(k); g.tag(t, Math.max(52, Math.min(334, x + w / 2)), y + h - 4, 16); };
const room = (g) => g.cover('cls/room', 0, 0, PW, PH);
const PARTS = [["Let's", '我们一起……吧'], ['clean', '擦干净', 1], ['the window', '窗户']];
// 一排能点的词：点了排上去，再点拿下来；排对了叫 fn
const orderUp = (K, words, right, fn, say) => {
  const picked = []; const draw = () => { K.ex(`<div class="cl-slot">${picked.length ? picked.map((n) => `<button class="cl-tok" data-l="d${n}">${words[n]}</button>`).join('') : '<i>按顺序点下面的词</i>'}</div>`); K.foot(`<div class="cl-toks">${words.map((w, n) => `<button class="cl-tok ${picked.includes(n) ? 'used' : ''}" data-l="u${n}" ${picked.includes(n) ? 'disabled' : ''}>${w}</button>`).join('')}</div>`); };
  K.onClick((k) => { const n = Number(k.slice(1)); K.sfx.tap(); K.tip(''); if (k[0] === 'u') picked.push(n); else if (k[0] === 'd') picked.splice(picked.indexOf(n), 1); draw(); if (picked.length < words.length) return; const s = picked.map((x) => words[x]).join(' '); if (s === right) fn(); else { K.note(say(s)); picked.length = 0; draw(); } }); draw();
  return (list) => { picked.length = 0; list.forEach((w) => picked.push(words.indexOf(w))); draw(); };
};

export const STEPS = [
  (K) => { // 1 在画里找
    const seen = new Set(); let cur = '';
    K.head('教室里有什么', '点一点画里的窗户、黑板、门和课桌');
    K.canvas(PH, { draw: (g) => { room(g); if (cur) ring(g, cur); for (const k of KS) { if (seen.has(k)) label(g, k); else { const [x, y, w, h] = rect(k); g.dot(x + w / 2, y + h / 2, 13, 'rgba(255,255,255,.92)', '#f0a21c', 5); } } }, hand: (p, x, y) => { if (p === 'down') hitOn(at(x, y)); } });
    const show = () => { const n = KS.length - seen.size; K.ex(cur ? `<div class="cl-word"><b>${cur}</b><span>${SPOT[cur][4]}</span></div>` : ''); K.foot(n ? `<p class="cl-left">还有 ${n} 样没点</p>` : '<button class="btn big block sun" data-l="ok">我都认识了</button>'); };
    const hitOn = (k) => { if (!k) return; cur = k; seen.add(k); K.voice(k); K.st.draw(); show(); };
    K.onClick((k) => { if (k === 'ok') K.next(); }); show(); return { demo: () => { hitOn('blackboard'); hitOn('window'); }, solve: () => K.next() };
  },
  (K) => { // 2 听音找
    const Q = ['door', 'window', 'blackboard']; let i = 0; let hot = ''; let lock = false;
    K.canvas(PH, { draw: (g) => { room(g); if (hot) { ring(g, hot, '#5fae34'); label(g, hot); } }, hand: (p, x, y) => {
      if (p !== 'down' || lock) return; const k = at(x, y); if (!k) return; if (k !== Q[i]) { K.note(`这是 ${k}，${SPOT[k][4]}。再听一遍，找一找`); K.voice(Q[i]); return; }
      hot = k; lock = true; K.sfx.coin?.(); K.tip(''); K.delay(() => { hot = ''; lock = false; i++; if (i < Q.length) ask(); else K.say('三样都找对了', '黑板是 <b>blackboard</b>：black 是黑色，board 是板子，合起来就是黑板。', { b: '学一句话' }); }, 800);
    } });
    const ask = () => { K.head(`听一听，找一找（${i + 1} / ${Q.length}）`, K.G.readMode ? `请在画里找到 ${Q[i]}` : '听到的是哪一样？在画里点它'); K.foot('<div class="cl-two"><button class="btn big block ghost" data-l="say">再听一遍</button><button class="btn big block ghost" data-l="read">看文字</button></div>'); K.st.draw(); if (!K.G.readMode) K.delay(() => K.voice(Q[i]), 250); };
    K.onClick((k) => { if (k === 'say') K.voice(Q[i]); if (k === 'read' && !lock) { K.G.readMode = true; K.save(); ask(); } }); ask(); return { wrong: () => K.note('这是 desk，课桌。再听一遍，找一找'), solve: () => { i = Q.length; K.say('三样都找对了', '', {}); } };
  },
  (K) => { // 3 拆句子
    const seen = new Set(); let cur = -1;
    K.head('大家约好一起擦窗户', '这句话有三块，一块一块点开'); K.canvas(230, { max: PH, draw: (g) => { g.cover('cls/room', 0, 0, PW, g.H, 0); const [x, y, w, h] = rect('window'); g.box(x, y, w, h, 14, null, '#fff', 8); g.box(x, y, w, h, 14, null, '#ffd23f', 4); } });
    const draw = () => { K.ex(`<div class="nq-parts cl-parts">${PARTS.map(([w, z], n) => `<button class="${n === cur ? 'hi' : ''}" data-l="p${n}">${w}<small>${seen.has(n) ? z : '点一下'}</small></button>`).join('')}</div><p class="cl-zh">${seen.size === 3 ? '我们来擦窗户吧。' : '&nbsp;'}</p>`); K.foot(`<div class="cl-two"><button class="btn big block ghost" data-l="say">听整句</button><button class="btn big block sun" data-l="ok" ${seen.size < 3 ? 'disabled' : ''}>会了</button></div>`); };
    K.onClick((k) => { if (k === 'say') { K.voice("Let's clean the window."); return; } if (k === 'ok') { K.next(); return; } cur = Number(k.slice(1)); seen.add(cur); K.sfx.tap(); if (cur === 2) K.voice('window'); draw(); }); draw(); K.delay(() => K.voice("Let's clean the window."), 250);
    return { demo: () => { [0, 1, 2].forEach((n) => seen.add(n)); cur = 1; draw(); }, solve: () => K.next() };
  },
  (K) => { // 4 听懂了就真的擦
    const GX = 9; const GY = 8; const dirt = Array.from({ length: GX * GY }, () => 1); let can = false; let hand = null; let ok = false; const B = [25, 20, 340, 320];
    K.head("Let's clean the window.", '这句话叫你做什么？');
    K.canvas(360, { draw: (g) => {
      g.box(B[0] - 9, B[1] - 9, B[2] + 18, B[3] + 18, 20, '#a5682c', '#5a3414', 3); g.part('cls/room', GLASS, B); g.c.save(); g.rr(...B, 10); g.c.clip();
      dirt.forEach((d, n) => { if (d > 0) g.pic('cls/dust', B[0] + ((n % GX) + 0.5) * (B[2] / GX) - 55, B[1] + (Math.floor(n / GX) + 0.5) * (B[3] / GY) - 55, 110, 110, { a: 0.6 * d, rot: n * 1.7 }); }); g.c.restore();
      const at0 = hand || (can && !ok ? [195, 160] : null); if (at0) g.pic('cls/cloth', at0[0] - 50, at0[1] - 56, 130, 114); if (at0 && !hand) g.tag('按住抹布擦一擦', 195, 246, 16);
    }, hand: (p, x, y) => {
      if (!can || ok) return; hand = p === 'up' ? null : [x, y]; if (p !== 'up') dirt.forEach((d, n) => { if (d > 0 && Math.hypot(B[0] + ((n % GX) + 0.5) * (B[2] / GX) - x, B[1] + (Math.floor(n / GX) + 0.5) * (B[3] / GY) - y) < 42) dirt[n] = 0; });
      if (dirt.filter((d) => d > 0).length <= 5) done();
    } });
    const go = () => { can = true; K.foot(''); K.head('对，擦窗户', '拿起抹布，把窗户擦亮'); K.st.draw(); };
    const done = () => { if (ok) return; ok = true; hand = null; dirt.fill(0); K.st.draw(); K.voice("Let's clean the window."); K.say('窗户擦亮了', 'clean 是「擦干净、打扫」。擦窗户、擦黑板、打扫房间，都用它。', { b: '换一个词' }); };
    K.pick([['打开窗户', false, '打开是 open。clean 是另一个动作，再想想'], ['擦窗户', true], ['擦黑板', false, '动作对了，东西不对：window 是哪一样？']], go); K.delay(() => K.voice("Let's clean the window."), 250);
    return { demo: () => { go(); dirt.fill(0, 0, 36); hand = [250, 170]; K.st.draw(); }, solve: () => { go(); done(); } };
  },
  (K) => { // 5 换一个词
    const Q = [["Let's clean the", '', 'blackboard', '看画里圈出来的，选对的词', [['blackboard', true], ['window', false, 'window 是窗户。圈出来的是哪一样？'], ['door', false, 'door 是门。圈出来的是哪一样？']]], ["Let's clean the", '', 'desk', '这次圈的是什么？', [['door', false, 'door 是门。圈出来的是哪一样？'], ['desk', true], ['blackboard', false, 'blackboard 是黑板。圈出来的是哪一样？']]], ["Let's", 'the door', 'door', '教室里太热，想把门打开。选哪个词？', [['clean', false, 'clean 是擦干净。现在是想「打开」门'], ['close', false, 'close 是关上，正好反过来'], ['open', true]]]]; let i = 0;
    K.canvas(PH, { draw: (g) => { room(g); if (Q[i]) ring(g, Q[i][2]); } });
    const ask = () => { const [a, b, , t, list] = Q[i]; K.head(`换一个词，就能说新的话（${i + 1} / 3）`, t); K.ex(`<div class="cl-line">${a} <u>&nbsp;?&nbsp;</u> ${b}</div>`); K.st.draw();
      K.pick(list, (n) => { K.ex(`<div class="cl-line">${a} <u>${list[n][0]}</u> ${b}</div>`); K.delay(() => { i++; if (i < 3) ask(); else { i = 2; K.say('换个词，就是新的一句', "Let's 后面换动作，the 后面换东西。你已经会说好多句了。", { b: '自己排一句' }); } }, 500); }); K.foot(q3(list)); };
    const q3 = (list) => `<div class="cl-three">${list.map(([w], n) => `<button class="nq-op" data-lo="${n}">${w}</button>`).join('')}</div>`;
    ask(); return { wrong: () => K.note('window 是窗户。圈出来的是哪一样？'), solve: () => { i = 2; K.say('换个词，就是新的一句', '', {}); } };
  },
  (K) => { // 6 自己排
    K.head('先说一遍，再把词排好', '我们来擦黑板吧。'); K.canvas(210, { max: 300, draw: (g) => { const h = g.H / 351; g.cover('cls/room', 0, 0, 390, g.H); g.part('cls/room', [0.313, 0.35 - 0.25 * h, 0.5, 0.5 * h], [0, 0, 390, g.H]); } });
    const R = "Let's clean the blackboard."; const end = () => K.say('你自己拼出来了', '把 blackboard 换成 desk，再说一遍试试。', { b: '去当小老师', parts: [["Let's", '我们一起……吧'], ['clean', '擦干净'], ['the blackboard', '黑板', 1]] });
    let set; K.ex('<p class="cl-zh">自己说一遍。这里不录音。</p>');
    const start = () => { set = orderUp(K, ['the', 'clean', 'blackboard.', "Let's"], R, end, (s) => (s.startsWith("Let's") ? '先说动作，再说东西：擦 → 黑板' : "约大家一起做事，用 Let's 开头")); };
    K.speak(start);
    return { demo: () => { start(); set(["Let's", 'clean']); }, solve: end };
  },
  (K) => { // 7 小老师
    let fixing = false; const W = ["Let's", 'open', 'the', 'blackboard.'];
    const draw = (hi = -1, w = W) => K.ex(`<p class="cl-zh">「我们来擦黑板吧」，我写的是：</p><div class="cl-toks mid">${w.map((x, n) => `<button class="cl-tok ${n === hi ? 'hi' : ''}" data-l="w${n}">${x}</button>`).join('')}</div>`);
    K.head('你的伙伴在做题，帮 TA 看看', '哪个词写错了？点它'); K.canvas(190, { max: 330, draw: (g) => { g.cover('ui/ob_bg_v2', 0, 0, 390, g.H, 0.7); g.pic(`plants/${K.me}`, 105, g.H - 190, 180, 176); } });
    K.onClick((k) => { if (fixing) return; const n = Number(k.slice(1)); if (n !== 1) { K.note([`Let's 是「我们一起……吧」，没写错`, '', 'the 后面跟着东西，没写错', 'blackboard 是黑板，没写错'][n]); return; } fix(); }); draw();
    const fix = () => { fixing = true; K.tip(''); K.sfx.tap(); draw(1); K.head('open 是「打开」，黑板可打不开', '换成哪个词才是「擦」？'); K.pick([['clean', true], ['close', false, 'close 是「关上」'], ['clear', false, '长得很像，可 clear 是「清楚的」']], () => { draw(1, ["Let's", 'clean', 'the', 'blackboard.']); K.say('你把 TA 教会了', "Let's clean the blackboard. 能教会别人，才是真的会。", { b: '看看今天学会了什么' }); }); };
    return { demo: fix, solve: () => K.say('你把 TA 教会了', '', {}) };
  },
];
