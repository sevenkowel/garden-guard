// ⚠️ 自动生成：从 public/js 复制过来，不要在这里改。改 public/js 里的原文件，再运行 scripts/sync-core.sh
// 语文小节课：《暮江吟》（唐·白居易）。读一遍 → 残阳铺水 → 让太阳落下去 → 初三的月亮 → 把诗排好 → 写对容易混的字 → 当小老师
import { clamp } from './shell.js';

const LINES = ['一道残阳铺水中，', '半江瑟瑟半江红。', '可怜九月初三夜，', '露似真珠月似弓。'];
const PH = 248; const pic = (n) => ({ max: 390, draw: (g) => g.cover(`cls/poem_${n}`, 0, 0, 390, g.H) }); // 诗画四张都是方的，屏幕矮就裁上下
const poem = (hot = -1) => `<div class="cl-poem">${LINES.map((l, i) => `<p class="${i === hot ? 'on' : ''}">${l}</p>`).join('')}</div>`;
// 点有线的字看意思：segs = [[字, 意思], '字', …]；全点开了叫 fn
const gloss = (K, segs, fn) => {
  const seen = new Set(); let cur = -1; const need = segs.map((s, n) => (Array.isArray(s) ? n : -1)).filter((n) => n >= 0);
  const draw = () => K.ex(`<div class="cl-verse">${segs.map((s, n) => (Array.isArray(s) ? `<button class="cl-gl ${n === cur ? 'on' : ''}" data-l="g${n}">${s[0]}</button>` : s)).join('')}</div><p class="cl-zh">${cur >= 0 ? `<b>${segs[cur][0]}</b>：${segs[cur][1]}` : '点一点画了线的字'}</p>`);
  const tap = (n) => { cur = n; seen.add(n); K.sfx.tap(); draw(); if (seen.size === need.length) fn(); };
  K.onClick((k) => { if (k[0] === 'g') tap(Number(k.slice(1))); }); draw(); return () => need.forEach(tap);
};

export const STEPS = [
  (K) => { // 1 读一遍
    K.head('唐 · 白居易', '暮江吟'); K.canvas(PH, pic(1)); K.ex(`${poem()}<p class="cl-zh">「暮江吟」就是：傍晚在江边写的诗。</p>`); K.btn('江水怎么会一半绿一半红？去看看'); K.onClick(() => K.next()); return { solve: () => K.next() };
  },
  (K) => { // 2 第一句
    K.head('第一句', '诗人先看见了什么？'); K.canvas(PH, pic(1)); let asked = false;
    const ask = () => { if (asked) return; asked = true; K.head('太阳快落山了', '诗人为什么说「铺」，不说「照」？'); K.pick([['太阳很低，光贴着江面，像一条带子平平地铺开', true], ['太阳很高，光从头顶直直地照下来', false, '「残阳」是快落山的太阳，它在很低的地方'], ['太阳掉进水里，把水盖住了', false, '太阳还在天边。铺在水上的是它的光']], () => K.say('一个「铺」字，很厉害', '太阳快落山，光斜斜地贴着江面过来，像铺开一条长长的红带子。换成「照」，就看不出太阳有多低了。', { b: '看第二句' })); };
    const all = gloss(K, ['一道', ['残阳', '快要落山的太阳'], ['铺', '展开，平平地盖在上面'], '水中，'], ask); return { demo: all, wrong: () => { all(); K.note('「残阳」是快落山的太阳，它在很低的地方'); }, solve: () => K.say('一个「铺」字，很厉害', '', {}) };
  },
  (K) => { // 3 让太阳落下去：江水一点点红起来
    let s = 0; let done = false; const X = 300; const Y0 = 34; const Y1 = 116; const HZ = 0.326; /* 图里水天相接的那条线 */ const red = () => clamp((s - 0.25) / 0.75, 0, 1);
    K.head('第二句：半江瑟瑟半江红', '拖着太阳往下落，看看江水怎么变');
    K.canvas(330, { max: 430, draw: (g) => {
      const { c } = g; const r = red(); const WY = HZ * Math.max(390, g.H); const wh = g.H - WY; g.cover('cls/poem_2', 0, 0, 390, g.H, 0); const sky = c.createLinearGradient(0, 0, 0, WY); sky.addColorStop(0, `rgba(255,170,110,${0.1 + r * 0.25})`); sky.addColorStop(1, `rgba(255,120,60,${0.1 + r * 0.45})`); c.fillStyle = sky; c.fillRect(0, 0, 390, WY);
      if (r > 0) { const w = c.createLinearGradient(390, 0, 390 - 230 * r - 40, 0); w.addColorStop(0, `rgba(244,72,36,${0.84 * r})`); w.addColorStop(0.75, `rgba(246,96,44,${0.74 * r})`); w.addColorStop(1, 'rgba(240,110,50,0)'); c.fillStyle = w; c.fillRect(0, WY, 390, wh); }
      for (let n = 0; n * 21 < wh - 20; n++) { const y = WY + 14 + n * 21; const l = 26 + n * 5; if (r > 0.1) for (let k = 0; k < 3; k++) { const px = X + Math.sin(n * 2.3 + k * 2.1) * l * 0.55; c.beginPath(); c.ellipse(px, y + k * 6, l * (0.62 - k * 0.14), 2.6 + n * 0.12, 0, 0, 6.2832); c.fillStyle = `rgba(255,${214 + k * 12},130,${(0.62 - k * 0.12) * r})`; c.fill(); } }
      const y = Y0 + (Y1 - Y0) * s; const gl = c.createRadialGradient(X, y, 6, X, y, 62); gl.addColorStop(0, 'rgba(255,240,180,.95)'); gl.addColorStop(1, 'rgba(255,190,90,0)'); c.fillStyle = gl; c.fillRect(X - 64, y - 64, 128, 128); c.save(); c.beginPath(); c.rect(0, 0, 390, WY); c.clip(); g.dot(X, y, 25, s > 0.6 ? '#ff7a3c' : '#ffc94a', '#fff3cf', 3); c.restore();
      if (!s) g.tag('按住太阳，往下拖', 195, 56, 16, 'right'); if (r > 0.75) { g.tag('瑟瑟（碧绿）', 98, 250, 17); g.tag('红', 300, 250, 17); }
    }, hand: (p, x, y) => { if (done) return; s = clamp((y - Y0) / (Y1 - Y0), 0, 1); if (p === 'up') { if (s > 0.86) ask(); else K.tip(s < 0.3 ? '太阳还高高的，江水全是绿的。再往下拖' : '江面红起来一点了，再往下，贴近江面'); } else K.tip(''); } });
    K.ex('<p class="cl-zh"><b>瑟瑟</b>：在这首诗里，是碧绿的颜色。</p>');
    const ask = () => { done = true; s = 1; K.st.draw(); K.head('江水一半碧绿，一半通红', '为什么只红了一半？'); K.pick([['太阳很低，斜着照，只有一部分江面映着霞光', true], ['有人把红颜料倒进了江里', false, '刚才你没倒东西，只是让太阳落下去了'], ['江水太浅，露出了红色的泥', false, '刚才变的是太阳的位置，江水深浅没变过']], () => K.say('是你让江水红起来的', '照得到霞光的那边通红，照不到的那边还是<b>碧绿</b>。诗人把两种颜色写在一句里。', { b: '天黑了，往下看' })); };
    return { demo: () => { s = 1; K.st.draw(); }, wrong: () => { ask(); K.note('刚才变的是太阳的位置，江水深浅没变过'); }, solve: () => { s = 1; K.say('是你让江水红起来的', '', {}); } };
  },
  (K) => { // 4 初三的月亮
    let pk = -1; let step = 0; const MOON = ['满月', '半个月亮', '弯弯的月牙', '没有月亮'];
    const moon = (g, x, y, r, k) => { const { c } = g; if (k === 3) { c.setLineDash([5, 5]); g.dot(x, y, r, null, 'rgba(255,255,255,.7)', 2); c.setLineDash([]); return; } c.beginPath(); if (k === 0) c.arc(x, y, r, 0, 6.2832); else if (k === 1) c.arc(x, y, r, -Math.PI / 2, Math.PI / 2); else { c.arc(x, y, r, -Math.PI / 2, Math.PI / 2); c.ellipse(x, y, r * 0.62, r, 0, Math.PI / 2, -Math.PI / 2, true); } c.closePath(); c.fillStyle = '#ffeaa6'; c.fill(); };
    K.head('第三、四句', '「月似弓」：初三的月亮是哪一个？');
    K.canvas(300, { max: 400, draw: (g) => { g.cover('cls/poem_3', 0, 0, 390, g.H, 0.3); for (let k = 0; k < 4; k++) { const x = 54 + k * 94; if (k === pk) g.box(x - 42, 26, 84, 118, 16, 'rgba(255,255,255,.22)', '#ffd23f', 4); moon(g, x, 74, 27, k); g.tag(MOON[k], x, 126, 13); } },
      hand: (p, x, y) => { if (p !== 'down' || step || y > 150) return; pk = clamp(Math.floor((x - 8) / 94), 0, 3); if (pk === 2) { step = 1; K.sfx.coin?.(); K.tip(''); K.delay(two, 500); } else K.note(['满月是圆的，要到十五前后才有', '半个月亮要到初七、初八', '', '初三已经看得到月亮了，又细又弯'][pk]); } });
    K.ex('<div class="cl-verse">可怜九月初三夜，<br>露似真珠月似弓。</div><p class="cl-zh">弓是射箭用的，弯弯的。</p>');
    const two = () => { K.head('月亮像一把弯弓', '「露似真珠」：诗人觉得露水像什么？'); K.pick([['一颗颗圆圆亮亮的珍珠', true], ['一根根细细的针', false, '「真珠」就是珍珠，圆圆的，亮亮的'], ['一片片白白的雪', false, '「真珠」就是珍珠，圆圆的，亮亮的']], () => K.say('「可怜」是可爱', '这里的<b>可怜</b>不是「让人同情」，是「可爱、惹人喜欢」。露水像珍珠，月亮像弯弓，诗人觉得这个晚上真可爱。', { b: '把诗排好' })); };
    return { demo: () => { pk = 2; K.st.draw(); }, wrong: () => { pk = 0; K.note('满月是圆的，要到十五前后才有'); K.st.draw(); }, solve: () => { step = 1; K.say('「可怜」是可爱', '', {}); } };
  },
  (K) => { // 5 把诗排好
    const mix = [2, 0, 3, 1]; const got = []; K.head('先看太阳落山，再看月亮升起', '按先后把四句诗点出来'); K.canvas(150, { draw: (g) => { g.cover('cls/poem_4', 0, 0, 390, 150); g.cover('cls/poem_1', 0, 0, 195, 150); g.part('cls/poem_3', [0.1, 0.1, 0.8, 0.62], [195, 0, 195, 150]); g.tag('傍晚', 97, 126, 15); g.tag('夜里', 292, 126, 15); } });
    const draw = () => { K.ex(`<div class="cl-poem slot">${LINES.map((_, i) => `<p>${got[i] != null ? LINES[got[i]] : '<i>&nbsp;</i>'}</p>`).join('')}</div>`); K.foot(`<div class="nq-ops">${mix.filter((n) => !got.includes(n)).map((n) => `<button class="nq-op" data-l="v${n}">${LINES[n]}</button>`).join('')}</div>`); };
    const end = () => K.say('整首诗都在这里了', '前两句是<b>傍晚</b>的江，后两句是<b>夜里</b>的月。诗人在江边一直看到了天黑。', { b: '写对容易混的字' });
    K.onClick((k) => { const n = Number(k.slice(1)); if (n !== got.length) { K.note(got.length < 2 ? '太阳还没落山呢，先找写太阳和江水的句子' : '「九月初三夜」告诉你天黑了，再看露水和月亮'); return; } got.push(n); K.sfx.tap(); K.tip(''); draw(); if (got.length === 4) end(); }); draw();
    return { demo: () => { got.push(0); draw(); }, wrong: () => K.note('太阳还没落山呢，先找写太阳和江水的句子'), solve: () => { got.splice(0, 9, 0, 1, 2, 3); draw(); end(); } };
  },
  (K) => { // 6 写对容易混的字
    const Q = [['一道（ ）阳铺水中', '快落山、只剩一点的太阳', [['残', true], ['浅', false, '三点水的「浅」说的是水不深'], ['线', false, '绞丝旁的「线」是缝衣服的线']]], ['半江（ ）瑟半江红', '两个字上面都有两个「王」', [['琴', false, '「琴」下面是「今」。瑟瑟的下面是「必」'], ['瑟', true], ['惑', false, '「惑」下面是心，是「迷惑」的惑']]], ['露似（ ）珠月似弓', '古人写「珍珠」用的是这个字', [['直', false, '「直」是笔直的直，下面没有两点'], ['真', true], ['具', false, '「具」是工具的具']]]]; let i = 0;
    K.canvas(180, { max: 390, draw: (g) => g.cover('cls/poem_4', 0, 0, 390, g.H, 0.1) });
    const ask = () => { const [l, h, list] = Q[i]; K.head(`写对容易混的字（${i + 1} / 3）`, h); K.ex(`<div class="cl-verse big">${l}</div>`); K.pick(list, (n) => { K.ex(`<div class="cl-verse big">${l.replace('（ ）', `<b>${list[n][0]}</b>`)}</div>`); K.delay(() => { i++; if (i < 3) ask(); else { i = 2; K.say('三个字都写对了', '写的时候想想意思，偏旁就不会错。', { b: '去当小老师' }); } }, 500); }); K.foot(`<div class="cl-three">${list.map(([w], n) => `<button class="nq-op" data-lo="${n}">${w}</button>`).join('')}</div>`); };
    ask(); return { wrong: () => K.note('三点水的「浅」说的是水不深'), solve: () => { i = 2; K.say('三个字都写对了', '', {}); } };
  },
  (K) => { // 7 小老师
    K.head('你的伙伴读完说：「九月初三的晚上，月亮好可怜呀！」', '你怎么告诉 TA？'); K.canvas(190, { max: 340, draw: (g) => { g.cover('cls/poem_3', 0, 0, 390, g.H); g.pic(`plants/${K.me}`, 110, g.H - 178, 170, 170); } });
    const clues = ['一道残阳', '露似真珠', '九月初三', '月似弓'];
    const chosen = new Set();
    K.ex('<p class="cl-zh">先找两处比喻，说说诗人喜欢什么。</p>');
    const draw = () => K.foot(`<div class="cl-toks">${clues.map((x,n) => `<button class="cl-tok ${chosen.has(n) ? 'hi' : ''}" data-l="proof${n}" ${chosen.has(n) ? 'disabled' : ''}>${x}</button>`).join('')}</div>`);
    draw();
    K.onClick(k => {
      const n = Number(k.slice(-1));
      if (n !== 1 && n !== 3) { K.note(n === 0 ? '这里写傍晚的太阳。找一找“像”的意思。' : '这句告诉你日期。哪个字有“像”的意思？'); return; }
      chosen.add(n); draw(); K.tip(n === 1 ? '露珠像珍珠。另一个比喻呢？' : '月牙像弓。另一个比喻呢？');
      if (chosen.size === 2) { K.tip(''); K.ex('<p class="cl-zh">露似真珠，月似弓。诗人是什么心情？</p>'); ask(); }
    });
    const ask = () => K.pick([['这里的「可怜」是「可爱」，诗人很喜欢这个晚上', true], ['对，月亮只剩一个牙，真让人同情', false, '想想诗人把露水比成珍珠，他是难过还是喜欢？'], ['「可怜」是说晚上很冷', false, '诗里没有说冷。诗人把露水比成了珍珠，他是什么心情？']], () => K.say('你把 TA 教会了', '同一个词，古时候和现在的意思可能不一样。读古诗时多想一步。', { b: '看看今天学会了什么' }));
    return { solve: () => K.say('你把 TA 教会了', '', {}) };
  },
];
