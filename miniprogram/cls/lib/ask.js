// ⚠️ 自动生成：从 public/js 复制过来，不要在这里改。改 public/js 里的原文件，再运行 scripts/sync-core.sh
import { confirm, URL } from '../../dom/globals.js';
// 拍题讲解（2026-12-29，方案第 3 步）：拍一道不会的题 → 盖住姓名 → 对一对认得对不对 → 一步一步问着做 → 换一道自己做
//   讲解是服务器给的「配方」（ask-ai.js 出，ask-recipe.js 查过），这里只管画；第一次错给提示，第二次错才演示。版式借小节课的（.cl-* / .nq-*）
//   卡住过的，把同类题放进错题本，隔几天再出；问过什么记成 ask 记录，家长中心「学习」里看得到
import * as S from '../../web/store.js';
import { modal, esc, toast, confirmBox } from '../../web/app.js';
import { sfx } from '../../web/sound.js';
import { confetti } from '../../web/fx.js';

const TIPS = ['一次只拍一道题', '靠近一点，把字拍清楚', '图也要拍进来'];
const shuffle = (l) => l.map((x) => [Math.random(), x]).sort((a, b) => a[0] - b[0]).map((x) => x[1]);
const right = (q, v) => (q.type === 'num' ? Math.abs(Number(v) - q.a) < 1e-6 : v === q.a);
const box = (x, y, w, h, body) => `<svg viewBox="${x} ${y} ${w} ${h}" width="${w}" height="${h}" xmlns="http://www.w3.org/2000/svg">${body}</svg>`;

// 配方里的图：线段图、一排排的点、钟面、角、长方形、竖式
export function picHtml(p, L) {
  if (!p) return ''; const { k, n, t = [], hide = [] } = p; const T = (x, y, s, size = 16) => `<text x="${x}" y="${y}" text-anchor="middle" font-size="${size}" font-weight="700" fill="#3d2817">${esc(s)}</text>`;
  if (k === 'clock' || k === 'angle') return L?.toolDemo ? L.toolDemo(k, k === 'clock' ? { h: n[0], m: n[1] } : { deg: n[0] }) : '';
  if (k === 'dots') { const s = Math.min(30, 300 / n[1], 190 / n[0]); let b = ''; for (let r = 0; r < n[0]; r++) for (let c = 0; c < n[1]; c++) b += `<circle cx="${c * s + s / 2}" cy="${r * s + s / 2}" r="${s * 0.34}" fill="#f0a63a" stroke="#b8741a" stroke-width="1.5"/>`; return box(0, 0, Math.round(n[1] * s), Math.round(n[0] * s), b); }
  if (k === 'bar') { const sum = n.reduce((a, v) => a + v, 0) || 1; const min = 0.16; const ws = n.map((v) => Math.max(min, v / sum)); const all = ws.reduce((a, v) => a + v, 0); let x = 2; const C = ['#9ccf6b', '#f6c667', '#8ec5ea', '#f0a08a', '#c7b0e8'];
    return box(0, 0, 324, 74, n.map((v, i) => { const w = (ws[i] / all) * 320; const s = `<rect x="${x}" y="26" width="${w}" height="24" fill="${C[i]}" stroke="#7a4a22" stroke-width="2"/>${T(x + w / 2, 44, hide.includes(i) ? '？' : v, 15)}${T(x + w / 2, 18, t[i].slice(0, Math.max(2, Math.floor(w / 14))), 13)}`; x += w; return s; }).join('')); }
  if (k === 'rect') { const r = Math.min(200 / n[0], 92 / n[1]); const w = Math.max(46, n[0] * r); const h = Math.max(34, n[1] * r); return box(0, 0, 324, Math.round(h + 34), `<rect x="${162 - w / 2}" y="4" width="${w}" height="${h}" fill="#e5f3d2" stroke="#4d7d27" stroke-width="3"/>${T(162, h + 26, `${n[0]} ${t[0]}`)}${T(162 + w / 2 + 28, h / 2 + 10, `${n[1]} ${t[0]}`)}`); }
  if (k === 'vert') { const f = (v) => String(v); const R = (y, s) => `<text x="150" y="${y}" text-anchor="end" font-size="26" font-weight="700" letter-spacing="4" fill="#3d2817">${s}</text>`; return t[0] === '÷' ? box(0, 0, 200, 44, T(100, 32, `${n[0]} ÷ ${n[1]}`, 26)) : box(0, 0, 200, 86, `${R(28, f(n[0]))}${R(62, f(n[1]))}<text x="30" y="62" font-size="26" font-weight="700" fill="#3d2817">${t[0]}</text><path d="M22 74H160" stroke="#3d2817" stroke-width="3"/>`); }
  return '';
}

export function openAsk({ after, lessons = [], L = null, read = null, canRead = null, photo = null } = {}) {
  const kid = S.currentKid(); const grade = S.gradeNum(kid) || 4; let on = true; let quota = null; let url = ''; let it = null; let recipe = null; let job = null; let turn = 0; let mine = null; let run = null; let after1 = null; let key = null; const stuck = [];
  const m = modal('', { className: 'cp-page nq cl ak', onClose: () => { on = false; turn++; if (url) URL.revokeObjectURL(url); after?.(); } });
  m.el.parentElement.classList.add('cp-bg'); m.el.insertAdjacentHTML('beforebegin', '<img class="cp-paper" src="/sprites/ui/page_paper.webp" alt="" data-fill draggable="false">');
  const q = (s) => m.el.querySelector(s); const live = () => on && kid === S.currentKid(); const sleep = (ms) => new Promise((r) => { setTimeout(r, ms); });
  const say = (t) => (canRead?.(t) ? `<button class="cw-read" data-k="read" aria-label="读题"><img src="/sprites/icons/ui_say.webp" alt=""></button>` : ''); let said = '';
  // 一屏：上面进度，中间内容，底下按钮
  function page({ small = '', big = '', body = '', foot = '', p = 0, n = '' }) {
    after1 = null; key = null; run = null; said = big; m.el.innerHTML = `<header class="cp-top nq-top"><img class="tp-bg" src="/sprites/ui/topwood.webp" alt="" data-fill draggable="false"><button class="cp-back ic" data-k="quit" aria-label="关闭"><img src="/sprites/icons/ui_close.webp" width="40" height="40" alt="" draggable="false"></button><div class="nq-prog"><i style="width:${Math.round(p * 100)}%"></i></div><b class="nq-n">${n}</b></header>
      <div class="cl-b"><div class="cl-hd">${say(big)}<small>${small}</small><b>${esc(big)}</b></div>${body}</div><div class="cl-note"></div><footer class="nq-foot cl-foot">${foot}</footer><div class="cl-dr"></div>`;
  }
  const tip = (t) => { q('.cl-note').innerHTML = t ? `<p class="nq-tip">${esc(t)}</p>` : ''; };
  const card = () => `<div class="ak-q"><small>题目</small><p>${esc(it.raw)}</p>${url && it.fig ? `<img src="${url}" alt="题目的照片" draggable="false">` : ''}</div>`;
  const btn = (t, k, cls = 'sun') => `<button class="btn big block ${cls}" data-k="${k}">${t}</button>`;
  const wait = (big, small) => page({ big, small, body: '<div class="ak-wait"><img src="/sprites/study/owl_teacher_think.webp" alt="" draggable="false"><i class="pp-spin"></i></div>', foot: btn('不等了', 'home', 'ghost') });

  // ---------- 一、拍 ----------
  function home(msg = '') {
    turn++; it = null; recipe = null; job = null; mine = null; stuck.length = 0; if (url) URL.revokeObjectURL(url); url = '';
    const no = quota && (quota.off ? '没连上网，等一会儿再拍' : !quota.on ? '爸爸妈妈把拍题关了' : !quota.ready ? '拍题还没准备好，请爸爸妈妈看一下' : quota.left <= 0 ? `今天的 ${quota.max} 道用完了，明天再来` : '');
    page({ small: quota && !no ? `今天还能问 ${quota.left} 道` : '数学题', big: '拍一道不会的题', n: '', body: `<div class="ak-home"><img src="/sprites/study/owl_teacher_explain.webp" alt="" draggable="false"><ul>${TIPS.map((t) => `<li>${t}</li>`).join('')}</ul><p>照片会发给豆包看一眼，看完就丢，不会存。</p></div>`,
      foot: no ? btn(no, 'none', 'ghost').replace('data-k', 'disabled data-k') : quota ? '<label class="btn big block sun ak-pick">拍照或选图<input type="file" accept="image/*" data-full="1" hidden></label>' : btn('正在看今天还剩几道', 'none', 'ghost').replace('data-k', 'disabled data-k') });
    if (msg) tip(msg);
  }
  async function ask(name, opt) { // 发出去，再隔一会儿来问；走开了就不管了
    const t = turn; const { job: id } = await S.askApi(name, { kid, grade, ...opt }); const t0 = Date.now(); let miss = 0;
    while (turn === t && live() && Date.now() - t0 < 150_000) { await sleep(Date.now() - t0 < 12_000 ? 700 : 1600); let r; try { r = await S.askApi('job', { kid, id, method: 'GET' }); miss = 0; } catch (e) { if (e.status === 404 || ++miss > 5) throw e; continue; } if (r.state === 'ok') return r.out; if (r.state === 'err') throw new Error(r.error); }
    throw new Error('等太久了，再试一次');
  }
  async function shoot(file) {
    let pic; try { const one = photo || (await require.async('../../learn/lib/paper.js')).onePhoto; if (!live()) return; pic = await one(file); } catch (e) { if (live()) tip(e.message || '这张照片打不开，换一张试试'); return; }
    if (!live() || !pic) return; if (url) URL.revokeObjectURL(url); url = pic.url; const t = ++turn; wait('正在认题', '几秒钟就好');
    try { const r = await ask('photo', { body: await pic.blob.arrayBuffer() /* 小程序只会发二进制，不认 Blob */, type: pic.blob.type || 'image/jpeg' }); if (turn !== t || !live()) return; if (r.bad) { home(r.bad); return; } it = r; confirm(); } catch (e) { if (turn === t && live()) home(e.message); }
  }
  // ---------- 二、对一对 ----------
  function confirm(edit = false) {
    page({ small: it.many ? '照片里有好几道，我看的是这一道' : it.sure ? '看看和你的题一样吗' : '有的字我没看清，仔细对一对', big: '是这道题吗？', p: 0.08,
      body: `<div class="ak-pic"><img src="${url}" alt="你拍的照片" draggable="false"></div>${edit ? `<textarea class="ak-edit" rows="4" maxlength="400" aria-label="题目">${esc(it.raw)}</textarea>${it.fig ? `<small class="ak-lab">图上的信息</small><textarea class="ak-edit fig" rows="2" maxlength="300" aria-label="图上的信息">${esc(it.fig)}</textarea>` : ''}` : `<div class="ak-q ${it.sure ? '' : 'doubt'}"><p>${esc(it.raw)}</p>${it.fig ? `<small>图：${esc(it.fig)}</small>` : ''}</div>`}`,
      foot: `<div class="cl-two">${edit ? btn('重新拍', 'home', 'ghost') : btn('改一改', 'edit', 'ghost')}${btn(edit ? '改好了' : '一样', 'same')}</div>${edit ? '' : '<button class="ak-link" data-k="home">不是这道，重新拍</button>'}` });
  }
  function same() {
    const e = q('.ak-edit'); if (e) { it.raw = e.value.trim(); const f = q('.ak-edit.fig'); if (f) it.fig = f.value.trim(); if (it.raw.length < 3) { tip('题目不能空着'); return; } }
    turn++; const p = ask('teach', { body: JSON.stringify({ raw: it.raw, fig: it.fig, lessons }), type: 'application/json' }); p.catch(() => {}); job = p; // 孩子想一想的时候，后台已经在写了
    page({ small: '不会也没关系', big: '你想到哪一步了？', p: 0.12, body: card(), foot: `<div class="nq-ops"><button class="nq-op" data-k="start">还没想好，陪我一步一步做</button><button class="nq-op" data-k="mine">我算出来了，帮我看看</button></div>` });
  }
  async function ready() {
    if (recipe) return true; const t = turn; wait('正在想怎么讲', '我会先自己算两遍，对了才讲');
    try { const r = await job; if (turn !== t || !live()) return false; if (quota) quota.left = Math.max(0, quota.left - (r.recipe ? 1 : 0)); if (!r.recipe) { sad(r.bad); return false; } recipe = r.recipe; for (const s of [...recipe.steps, ...recipe.similar]) if (s.type === 'choice') s.opts = shuffle(s.opts); return true; } catch (e) { if (turn === t && live()) sad(e.message, true); return false; }
  }
  function sad(t, again = false) { page({ small: '没有讲错的，才讲给你听', big: t || '这道我拿不准，问问爸爸妈妈吧', body: `${card()}<div class="ak-wait"><img src="/sprites/study/owl_teacher_think.webp" alt="" draggable="false"></div>`, foot: `<div class="cl-two">${again ? btn('再试一次', 'same', 'ghost') : btn('好的', 'quit', 'ghost')}${btn('换一道拍', 'home')}</div>` }); }
  // ---------- 答一道 ----------
  // fn(对不对, 填的)；选错的那个灰掉，键盘自己清空
  function answer(x, fn) {
    if (x.type === 'num') {
      let v = ''; q('.cl-foot').innerHTML = `<div class="nq-in"></div><div class="nq-keys cl-keys">${['1', '2', '3', '4', '5', '⌫', '6', '7', '8', '9', '0', '.'].map((k) => `<button data-n="${k}">${k}</button>`).join('')}</div>${btn('交答案', 'send')}`;
      const show = () => { q('.nq-in').innerHTML = esc(v) || '<i>点下面的数字</i>'; q('[data-k="send"]').disabled = !v || v === '.'; }; show();
      key = (k) => { if (k === '⌫') v = v.slice(0, -1); else if (k === '.' ? v && !v.includes('.') : v.length < 9) v += k; sfx.tap(); tip(''); show(); }; run = () => { const w = v; v = ''; show(); fn(right(x, w), w); };
    } else { q('.cl-foot').innerHTML = `<div class="nq-ops ${x.type === 'tf' ? 'tf' : ''}">${x.opts.map((o, i) => `<button class="nq-op" data-o="${i}">${esc(o)}</button>`).join('')}</div>`; run = (b) => { const w = x.opts[Number(b.dataset.o)]; const ok = right(x, w); b.classList.add(ok ? 'ok' : 'no'); b.disabled = true; fn(ok, w); }; }
  }
  function tell(h, p, go, b = '下一步') { run = null; key = null; tip(''); q('.cl-foot').innerHTML = ''; q('.cl-dr').innerHTML = `<section class="nq-dr ms-fb ok"><img class="nq-owl" src="/sprites/study/owl_teacher_happy.webp" alt="" draggable="false"><h3>${esc(h)}</h3><p>${esc(p)}</p>${btn(b, 'dr')}</section>`; after1 = go; }
  async function check() { // 「我算出来了」：先填自己的得数
    if (!await ready()) return; const z = recipe.steps.at(-1); page({ small: '写上你的得数', big: '你算出来是多少？', p: 0.16, body: card() }); if (recipe.unit) q('.cl-hd small').textContent = `单位是「${recipe.unit}」，只写数`;
    answer(z, (ok) => { mine = ok; if (ok) { sfx.win(); tell('你算对了！', recipe.end || '再看看有没有别的想法', () => again(), '换一道试试'); } else { sfx.wrong?.(); tell('和我算的不一样', '没关系，我们一步一步看看差在哪里', () => step(0), '好'); } });
  }
  // ---------- 三、一步一步 ----------
  function step(i) {
    const s = recipe.steps[i]; const N = recipe.steps.length; let miss = 0; page({ small: `第 ${i + 1} 步`, big: s.q, p: 0.2 + 0.6 * (i / N), n: `${i + 1} / ${N}`, body: `${card()}${s.pic ? `<div class="ak-fig">${picHtml(s.pic, L)}</div>` : ''}` });
    const next = () => (i + 1 < N ? step(i + 1) : tell2());
    answer(s, (ok) => { if (ok) { sfx.coin?.(); tell(miss ? '想通了' : '对了', s.show, next); return; } sfx.wrong?.(); miss++; if (miss === 1) { stuck.push(i); tip(s.hint); return; } tell(`是 ${s.a}`, s.show, next, '看懂了'); });
  }
  function tell2() { page({ small: '这道题做出来了', big: `答案是 ${recipe.a} ${recipe.unit}`.trim(), p: 0.85, body: `${card()}<section class="cl-card ak-end"><b>这类题的窍门</b><p>${esc(recipe.end || '先想先算什么，再一步一步算')}</p></section>`, foot: btn(recipe.similar.length ? '换一道，自己做' : '好的', 'again') }); sfx.win(); }
  // ---------- 四、换一道 ----------
  function again() {
    const x = recipe.similar[0]; if (!x) { finish(null); return; } let miss = 0; page({ small: '换一道，自己试试', big: x.q, p: 0.92 });
    answer(x, (ok) => { if (ok) { if (!miss) confetti?.(); sfx.win(); tell(miss ? '改对了' : '你自己做对了！', x.why || recipe.end || '真棒', () => finish(!miss), '好的'); return; } sfx.wrong?.(); miss++; if (miss === 1) { tip(recipe.end || '再想一想'); return; } tell(`是 ${x.a}`, x.why || recipe.end || '下次再试', () => finish(false), '记住了'); });
  }
  function finish(won) {
    const help = stuck.length > 0 || mine === false || won === false; const back = recipe.similar[1] || recipe.similar[0]; S.recordAsk({ raw: it.raw, a: `${recipe.a} ${recipe.unit}`.trim(), point: recipe.point, unit: recipe.lesson, n: recipe.steps.length, stuck: stuck.map((i) => recipe.steps[i].q), mine, won, wrong: help && back ? [{ ...back, unit: recipe.lesson || 'ask' }] : [] });
    page({ small: recipe.point, big: help ? '这道弄明白了' : '你真会想', p: 1, body: `<div class="ak-wait"><img src="/sprites/study/owl_teacher_happy.webp" alt="" draggable="false"></div>${help && back ? '<p class="ak-line">错题本里放了一道差不多的，过几天再来做，看看还记不记得。</p>' : ''}`, foot: `<div class="cl-two">${btn('好了', 'quit', 'ghost')}${btn('再拍一道', 'home')}</div>` });
  }
  const K = {
    async quit() { if (recipe && stuck.length && q('.nq-prog i')?.style.width !== '100%' && !await confirmBox({ title: '先不做了？', body: '这道题就不记下来了。', ok: '先不做了' })) return; m.close(); },
    home: () => home(), edit: () => confirm(true), same, async start() { if (await ready()) step(0); }, mine: check, again, send: () => run?.(), dr() { const f = after1; after1 = null; q('.cl-dr').innerHTML = ''; f?.(); }, read: () => read?.(said), none() {},
  };
  m.el.addEventListener('click', (e) => { const b = e.target.closest('button'); if (!b || b.disabled) return; const d = b.dataset; if (d.n) { key?.(d.n); return; } if (d.o) { run?.(b); return; } if (d.k) { if (d.k !== 'send') sfx.tap(); K[d.k]?.(); } });
  m.el.addEventListener('change', (e) => { const f = e.target.files?.[0]; if (f) { shoot(f); e.target.value = ''; } });
  home(); S.askApi('state', { kid, method: 'GET' }).then((r) => { quota = r; }, () => { quota = { off: 1 }; }).then(() => { if (live() && !it && !url) home(); });
  void toast; return { m, set: (r, x) => { recipe = r; it = x; }, step, tell2, again, confirm, get it() { return it; } };
}
