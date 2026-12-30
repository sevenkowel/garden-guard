// ⚠️ 自动生成：从 public/js 复制过来，不要在这里改。改 public/js 里的原文件，再运行 scripts/sync-core.sh
// 我的创作里的「一节课」（2026-12-29）：孩子出课（讲一讲 + 题目 + 图），和上课的样子。规矩在 mk-rule.js，外壳和按钮是 make.js 传进来的 U
//   上课：第一次错给提示，第二次错才说答案；不发阳光、不算课堂的组数
import { esc } from '../../web/app.js';
import { sfx } from '../../web/sound.js';
import { confetti } from '../../web/fx.js';
import * as R from './mk-rule.js';
import { answerBox, shuffle } from './ans.js';
import { picHtml } from './ask.js';
import { clock, angle, row } from './pics.js';

const L = { toolDemo: (k, o) => (k === 'clock' ? clock(o.h, o.m, 150) : angle(o.deg, 80)) };
const pic = (p) => (!p ? '' : `<div class="ak-fig">${p.k === 'img' ? `<span class="mk-stk">${row(p.n[0], p.t[0])}</span>` : picHtml(p, L)}</div>`);
const TYPE = { num: '填数', choice: '选一选', tf: '对还是错' };
// 图要填什么：几个数（叫什么、起始几）、几个字
const PF = { dots: [['几行', 3], ['一行几个', 4]], clock: [['几时', 3], ['几分', 30]], rect: [['长', 8], ['宽', 5]], bar: [['第一段', 12], ['第二段', 24]], angle: [['多少度', 60]], vert: [['上面的数', 24], ['下面的数', 38]], img: [['几个', 5]] };
const PT = { rect: ['厘米'], bar: ['小明', '小红'], vert: ['+'], img: ['pea'] };

export function lessonPages(U) {
  const { q, qa, page, btn, two, hd, tip } = U; const D = () => U.draft.w; const inp = (cls, v, max, ph, lab, more = '') => `<label class="mk-f"><small>${lab}</small><input class="mk-in ${cls}" maxlength="${max}" placeholder="${ph}" value="${esc(v ?? '')}" ${more}></label>`; const area = (cls, v, max, ph, lab, rows = 3) => `<label class="mk-f"><small>${lab}</small><textarea class="mk-in ${cls}" rows="${rows}" maxlength="${max}" placeholder="${ph}">${esc(v ?? '')}</textarea></label>`;
  const line = (t, sub, k, i, bad) => `<button class="mk-row ${bad ? 'bad' : ''}" data-k="${k}" data-v="${i}"><i>${i + 1}</i><span><b>${esc(t)}</b><small>${esc(sub)}</small></span><em>›</em></button>`;

  function overview() {
    const w = D(); const grab = () => { w.title = R.str(q('.mk-tt').value, R.LIM.title); w.end = R.str(q('.mk-end').value, R.LIM.end); };
    page({ title: '出一节课', back: U.home, get: grab, body: `${inp('mk-tt', w.title, R.LIM.title, '比如：怎么看半点', '这节课叫什么')}<div class="mk-chips" data-long>${Object.entries(R.SUBJ).map(([k, n]) => `<button class="${k === w.subj ? 'on' : ''}" data-k="subj" data-v="${k}">${n}</button>`).join('')}</div>
      <h3 class="mk-h">先讲一讲</h3>${w.cards.map((c, i) => line(c.t || '一张图', c.pic ? '有图' : '讲解', 'card', i)).join('')}${w.cards.length < R.LIM.cards ? '<button class="mk-add" data-k="add-card">加一段讲解</button>' : ''}
      <h3 class="mk-h">再考一考</h3>${w.qs.map((x, i) => { const r = R.checkQ(x); return line(x.q || '还没写题目', r.bad ? r.bad.replace('这道题', '') : TYPE[x.type], 'q', i, r.bad); }).join('')}${w.qs.length < R.LIM.qs ? `<button class="mk-add" data-k="add-q">加一道题</button>` : ''}
      ${inp('mk-end', w.end, R.LIM.end, '比如：你学会了，真棒', '上完课，你想对 TA 说')}${U.sub('spark', '请 AI 出个主意', 'ai', 'mk-ai')}`, foot: two(btn('试上一遍', 'try', 'ghost'), btn('做好了', 'save')),
    on: { subj: (v) => { w.subj = v; qa('.mk-chips button').forEach((b) => b.classList.toggle('on', b.dataset.v === v)); }, card: (i) => { grab(); cardEdit(Number(i)); }, q: (i) => { grab(); qEdit(Number(i)); }, 'add-card': () => { grab(); w.cards.push({ t: '' }); cardEdit(w.cards.length - 1); }, 'add-q': () => { grab(); w.qs.push({ type: 'num', q: '', a: '', hint: '', why: '' }); qEdit(w.qs.length - 1); }, ai: () => { grab(); U.ai(); }, save: U.save,
      try: () => { grab(); U.keep(); const r = R.check('lesson', w); if (r.bad) { tip(r.bad[0]); return; } U.learn(null, r.w); } } });
  }
  const picBtn = (p) => `<div class="mk-pic">${p ? pic(p) : ''}<button class="mk-add" data-k="pic">${p ? '换一张图' : '配一张图'}</button></div>`;
  const tail = (l, i, name) => `<div class="mk-acts">${i ? U.sub('up', '往前挪', 'up') : ''}${U.sub('trash', `删掉这${name}`, 'del', 'mk-del')}</div>`; const acts = (l, i, grab) => ({ up: () => { grab(); [l[i - 1], l[i]] = [l[i], l[i - 1]]; overview(); }, del: () => { l.splice(i, 1); overview(); } });
  function cardEdit(i) {
    const l = D().cards; const c = l[i]; const grab = () => { c.t = R.str(q('.mk-ct').value, R.LIM.t); }; const leave = () => { if (!c.t && !c.pic) l.splice(l.indexOf(c), 1); overview(); };
    page({ title: `讲解第 ${i + 1} 段`, back: leave, get: grab, body: `${area('mk-ct', c.t, R.LIM.t, '比如：分针指着 6，就是半点', `一段只讲一件事，最多 ${R.LIM.t} 个字`, 4)}${picBtn(c.pic)}${tail(l, i, '段')}`, foot: btn('好了', 'ok'), on: { ...acts(l, i, grab), pic: () => { grab(); picEdit(c, () => cardEdit(i)); }, ok: () => { grab(); leave(); } } });
  }
  function qEdit(i) {
    const l = D().qs; const x = l[i]; const val = (s) => q(s)?.value ?? '';
    const grab = () => { x.q = R.str(val('.mk-q'), R.LIM.q); x.hint = R.str(val('.mk-hint'), R.LIM.hint); x.why = R.str(val('.mk-why'), R.LIM.why); if (x.type === 'num') x.a = R.str(val('.mk-a'), 12); else if (x.type === 'choice') { const o = qa('.mk-o').map((e) => R.str(e.value, R.LIM.opt)); [x.a] = o; x.opts = o.filter(Boolean); } };
    const leave = () => { if (!x.q && !x.a && !x.hint) l.splice(l.indexOf(x), 1); overview(); }; const o = x.type === 'choice' ? [x.a, ...(x.opts || []).filter((t) => t !== x.a)] : [];
    const ans = x.type === 'num' ? inp('mk-a', x.a, 12, '只写数', '对的答案', 'inputmode="decimal"') : x.type === 'tf' ? `<div class="mk-f"><small>这句话是</small><div class="mk-chips">${['对', '错'].map((t) => `<button class="${x.a === t ? 'on' : ''}" data-k="tf" data-v="${t}">${t === '对' ? '对的' : '错的'}</button>`).join('')}</div></div>`
      : `${inp('mk-o', o[0], R.LIM.opt, '写对的', '对的答案')}<div class="mk-f"><small>错的答案，写 1 到 3 个（要像真的）</small>${[1, 2, 3].map((n) => `<input class="mk-in mk-o" maxlength="${R.LIM.opt}" placeholder="写一个错的" value="${esc(o[n] ?? '')}" aria-label="错的答案 ${n}">`).join('')}</div>`;
    page({ title: `第 ${i + 1} 题`, back: leave, get: grab, body: `<div class="mk-chips" data-long>${Object.entries(TYPE).map(([k, n]) => `<button class="${k === x.type ? 'on' : ''}" data-k="type" data-v="${k}">${n}</button>`).join('')}</div>${area('mk-q', x.q, R.LIM.q, x.type === 'tf' ? '写一句话，让 TA 猜对还是错' : '比如：24 + 38 = ？', '题目', 2)}${ans}${area('mk-hint', x.hint, R.LIM.hint, '提醒怎么想，别说出答案', 'TA 答错了，你怎么提醒', 2)}${area('mk-why', x.why, R.LIM.why, '可以不写', '为什么是这个答案', 2)}${picBtn(x.pic)}${tail(l, i, '道题')}`, foot: btn('好了', 'ok'),
      on: { ...acts(l, i, grab), type: (v) => { if (v === x.type) return; grab(); x.type = v; if (v === 'tf' && !['对', '错'].includes(x.a)) x.a = ''; if (v !== 'tf' && ['对', '错'].includes(x.a)) x.a = ''; qEdit(i); }, tf: (v) => { x.a = v; qa('[data-k="tf"]').forEach((b) => b.classList.toggle('on', b.dataset.v === v)); }, pic: () => { grab(); picEdit(x, () => qEdit(i)); }, ok: () => { grab(); const r = R.checkQ(x); if (r.bad) { sfx.wrong?.(); tip(r.bad); return; } leave(); } } });
  }
  // 配图：选一种，填几个数，马上看到
  function picEdit(o, done) {
    let p = o.pic ? { k: o.pic.k, n: [...o.pic.n], t: [...(o.pic.t || [])] } : null; const good = () => (p ? R.checkPic(p) : null);
    const draw = () => {
      const f = p ? PF[p.k] : []; const fields = !p ? '' : `<div class="mk-nums">${f.map(([lab], i) => `${p.k === 'bar' ? `<input class="mk-in mk-t" maxlength="6" value="${esc(p.t[i] ?? '')}" aria-label="${lab}的名字">` : ''}<label class="mk-f"><small>${lab}</small><input class="mk-in mk-n" maxlength="5" inputmode="numeric" value="${p.n[i] ?? ''}"></label>`).join('')}</div>${p.k === 'vert' ? `<div class="mk-chips">${['+', '-', '×', '÷'].map((t) => `<button class="${p.t[0] === t ? 'on' : ''}" data-k="pt" data-v="${t}">${t}</button>`).join('')}</div>` : p.k === 'rect' ? inp('mk-t', p.t[0], 6, '厘米', '单位') : p.k === 'img' ? `<div class="mk-chips">${R.STICK.map((t) => `<button class="${p.t[0] === t ? 'on' : ''}" data-k="pt" data-v="${t}" aria-label="贴图">${row(1, t)}</button>`).join('')}</div>` : ''}`;
      page({ title: '配图', back: done, body: `<div class="mk-chips wrap"><button class="${p ? '' : 'on'}" data-k="kind" data-v="">不要图</button>${Object.entries(R.PICS).map(([k, v]) => `<button class="${p?.k === k ? 'on' : ''}" data-k="kind" data-v="${k}">${v[0]}</button>`).join('')}</div>${fields}<div class="mk-see"></div>`, foot: btn('就用这个', 'ok'),
        on: { kind: (k) => { p = k ? { k, n: PF[k].map((z) => z[1]), t: [...(PT[k] || [])] } : null; draw(); }, pt: (v) => { read(); p.t[0] = v; draw(); }, ok: () => { read(); const g = good(); if (g === false) { tip('数不对，再看看'); return; } if (g) o.pic = g; else delete o.pic; done(); } } });
      qa('.mk-n, .mk-t').forEach((e) => { e.oninput = () => { read(); see(); }; }); see(); /* 只听自己这几格：听整块的话，离开这一页以后每打一个字都会报错 */
    };
    const read = () => { if (!p) return; const n = qa('.mk-n'); if (n.length) p.n = n.map((e) => (e.value.trim() === '' ? NaN : Number(e.value))); const t = qa('.mk-t'); if (t.length) p.t = t.map((e) => R.str(e.value, 6)); };
    const see = () => { const g = good(); q('.mk-see').innerHTML = g ? pic(g) : g === false ? '<p class="mk-none">这几个数画不出来，改一改</p>' : ''; }; draw();
  }
  const info = (w) => ({ rows: [], bg: '<img class="pd-bg" data-fill="cover" src="/sprites/cls/room.webp" alt="" draggable="false">', art: `<div class="mk-les">${w.cards[0] ? `<p class="mk-txt">${esc(w.cards[0].t)}</p>${pic(w.cards[0].pic)}` : `<p class="mk-txt">${esc(w.qs[0].q)}</p>`}<small>${R.SUBJ[w.subj]}，${w.cards.length ? `讲 ${w.cards.length} 段，` : ''}${w.qs.length} 道题</small></div>` });
  return { overview, info };
}

export function playLesson(U, w, { by = '', done, back, like } = {}) {
  const { q, page, btn, two, tip } = U; const N = w.cards.length + w.qs.length; let good = 0; let next = null; const top = (i) => ({ title: w.title, top: i / N, rt: `${i + 1} / ${N}`, back });
  const tell = (h, p, go, b = '下一题') => { q('.cl-foot').innerHTML = ''; tip(''); q('.cl-dr').innerHTML = `<section class="nq-dr ms-fb ok"><img class="nq-owl" src="/sprites/study/owl_teacher_happy.webp" alt="" draggable="false"><h3>${esc(h)}</h3><p>${esc(p)}</p>${btn(b, 'dr')}</section>`; next = go; };
  const card = (i) => { const c = w.cards[i]; if (!c) { ask(0); return; } page({ ...top(i), body: `<div class="cl-hd"><small>${esc(by ? `${by}讲给你听` : w.title)}</small></div><p class="mk-talk">${esc(c.t)}</p>${pic(c.pic)}`, foot: btn(i + 1 < w.cards.length ? '往下讲' : '来做题', 'go'), on: { go: () => { sfx.tap(); card(i + 1); } } }); };
  const ask = (i) => {
    const x = w.qs[i] && { ...w.qs[i], opts: w.qs[i].type === 'choice' ? shuffle(w.qs[i].opts) : w.qs[i].opts }; if (!x) { end(); return; } let miss = 0; let box = null; const last = i + 1 === w.qs.length;
    page({ ...top(w.cards.length + i), body: `<div class="cl-hd"><small>${esc(by ? `${by}考考你` : `第 ${i + 1} 题`)}</small><b>${esc(x.q)}</b></div>${pic(x.pic)}`, on: { send: () => box?.run(), dr: () => { const f = next; next = null; q('.cl-dr').innerHTML = ''; f?.(); }, any: (b) => { if (b.dataset.n) box?.key?.(b.dataset.n); else if (b.dataset.o) box?.run(b); } } });
    box = answerBox(q, x, (ok) => { const go = () => ask(i + 1); if (ok) { if (!miss) good++; sfx.coin?.(); box = null; tell(miss ? '想通了' : '对了', x.why || (by ? `${by}说：答得好` : '答得好'), go, last ? '上完了' : '下一题'); return; } sfx.wrong?.(); miss++; if (miss === 1) { tip(x.hint); return; } box = null; tell(`是 ${x.a}`, x.why || x.hint, go, last ? '记住了' : '下一题'); }, { btn, tip });
  };
  const end = () => { done?.(); sfx.win(); if (good === w.qs.length) confetti?.(); let liked = false; const draw = () => page({ title: w.title, back, body: `<div class="ak-wait"><img src="/sprites/study/owl_teacher_happy.webp" alt="" draggable="false"><p class="mk-talk mid">${esc(w.end || '上完了')}</p><p class="mk-num">${w.qs.length} 道题，第一次就对的有 ${good} 道</p></div>`, foot: like ? two(btn(liked ? '赞过了' : '点个赞', 'like', 'ghost', liked ? 'disabled' : ''), btn('好了', 'ok')) : btn('好了', 'ok'), on: { ok: back, like: () => { liked = true; like(); sfx.win(); draw(); } } }); draw(); };
  card(0);
}
