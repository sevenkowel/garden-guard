// ⚠️ 自动生成：从 public/js 复制过来，不要在这里改。改 public/js 里的原文件，再运行 scripts/sync-core.sh
import { self } from '../../dom/globals.js';
// 我的创作（2026-12-29，方案第 5 步第一次）：孩子做卡牌、出一节课，家长点头以后兄弟能玩、点赞、照着改一个
//   第二次加了皮肤（make-skin.js，做好能穿上）、游戏关卡（make-level.js，四个小游戏的地图，自己先过一次才能分享）
//   作品是「配方」（数据），不是代码：规矩在 mk-rule.js，状态在 ../make-log.mjs（从 mk 记录推），对战在 mk-duel.js / mk-view.js，出课和上课在 make-lesson.js
//   不发阳光、不进排行榜；自创的卡只在创作对战里用。AI 帮忙是复制一段话给家长的 AI，再把回来的粘进来，这里不联网
import * as S from '../../web/store.js';
import { modal, esc, toast, confirmBox, posterHtml } from '../../web/app.js';
import { sfx } from '../../web/sound.js';
import { ownArt } from '../../web/redraw.js';
import { confetti } from '../../web/fx.js';
import { PLANTS } from '../../web/data.js';
import { PLANT_IMG, plantSvg, uiIcon } from '../../web/art.js';
import { cardFrame, elIcon } from '../../web/kit.js';
import { copyText, storageGet, storageSet } from '../../web/platform.js';
import { withLoad } from '../../web/loading.js';
import { enter } from '../../web/playtime.js';
import * as R from './mk-rule.js';
import { FOES } from './mk-duel.js';
import { lessonPages, playLesson } from './make-lesson.js';
import { skinPages, skinPic } from './make-skin.js';
import { levelPages } from './make-level.js';
import { LG, build, lvOf } from './mk-level.js';

const ST = { own: ['去分享', 'go'], wait: ['等爸妈看', 'wait'], ok: ['家里人能玩', 'ok'], no: ['先不分享', 'no'] };
const HELP = FOES[0].team; // 自己的卡不够三张时，新手队的来帮忙
const KIND = { card: '卡牌', lesson: '课', skin: '皮肤', level: '关卡' }; const ONE = { card: '一张卡牌', lesson: '一节课', skin: '一件皮肤', level: '一关游戏' };
export const facePic = (w, s) => (w.look ? skinPic({ plant: w.plant, ...w.look }, s) : plantSvg(w.plant, s, false, null)); // 卡牌的样子：穿着自己做的皮肤就画皮肤
export const cardHtml = (w, cls = '', attrs = '', extra = '') => faceCard('R', facePic(w, 84), w.name, cls, attrs, `${extra}`, `<i class="mk-el">${elIcon(w.el, 22)}</i>`);

// 作品的卡：卡牌用蓝框，皮肤用木框，一样大，摆在一起名字和底下的字才在一条线上
export function faceCard(rq, art, name, cls = '', attrs = '', extra = '', el = '') {
  const inner = `<span class="ck rq-${rq} mk-ck"><span class="ck-card">${cardFrame(rq, false)}<span class="ck-art">${art}</span>${el}<b class="ck-name${name.length >= 6 ? ' nl6' : name.length === 5 ? ' nl5' : ''}">${esc(name)}</b></span></span>${extra}`; return attrs ? `<button class="mk-c ${cls}" ${attrs}>${inner}</button>` : `<div class="mk-c ${cls}">${inner}</div>`;
}
export const gardenBg = () => '<img class="pd-bg" data-fill="cover" src="/sprites/ui/ob_bg_v2.webp" alt="" draggable="false">';

// kit、games：主包传进来的小游戏外壳和四个游戏（分包之间不能直接引）；lesson：拍题讲解做好的一节课，直接打开来改；after：关掉以后
export const now = { game: null }; // 正在打的那一局，自测要用
export function openMake({ kit, games, lesson = null, after } = {}) {
  const me = S.currentKid(); const grade = S.gradeNum(me) || 4; const family = S.kids().length > 1; const plants = {}; for (const k of S.derive(me).unlockedPlants) if (PLANT_IMG.has(k) && PLANTS[k]) plants[k] = PLANTS[k].name;
  const m = modal('', { className: 'cp-page cl mk', dismissible: false, onBack: () => { if (!up) return false; back(); return true; }, onClose: () => { halt(); keep(); after?.(); } });
  m.el.parentElement.classList.add('cp-bg'); m.el.insertAdjacentHTML('beforebegin', '<img class="cp-paper" src="/sprites/ui/page_paper.webp" alt="" data-fill draggable="false">');
  const q = (s) => m.el.querySelector(s); const qa = (s) => [...m.el.querySelectorAll(s)]; let K = {}; let up = null; let read = null; let draft = null; let team = null; let stop = null; const halt = () => { stop?.(); stop = null; }; // stop：这一屏有画布的，换屏时停掉
  // read：离开这一屏之前，把输入框里的字收进草稿
  const all = () => S.makes(); const mk = (o) => S.addEvent({ type: 'mk', kid: me, sun: 0, label: '我的创作', ...o });

  // 一屏：上面返回和名字，中间内容，底下按钮。on 是这一屏的按钮：data-k 是名字，data-v 是值
  function page({ title, body, foot = '', on = {}, back: b = home, rt = '', top = null, get = null, cls = '' }) {
    halt(); K = on; up = b; read = get; m.el.innerHTML = `<header class="cp-top ${top == null ? '' : 'mk-pt'}"><img class="tp-bg" src="/sprites/ui/topwood.webp" alt="" data-fill draggable="false"><button class="cp-back ic" data-k="back" aria-label="返回"><img src="/sprites/icons/ui_back.webp" width="40" height="40" alt="" draggable="false"></button>${top == null ? `<b class="cp-name">${esc(title)}</b><span class="cp-rt">${rt}</span>` : `<div class="nq-prog"><i style="width:${Math.round(top * 100)}%"></i></div><b class="nq-n">${rt}</b>`}</header>
      <div class="cl-b ${cls}">${body}</div><div class="cl-note"></div><footer class="nq-foot cl-foot ${cls ? 'mk-ft' : ''}">${foot}</footer><div class="cl-dr"></div>`; const c = q('.cl-b'); if (c) c.scrollTop = 0;
  }
  const btn = (t, k, cls = 'sun', more = '') => `<button class="btn big block ${cls}" data-k="${k}" ${more}>${t}</button>`; const two = (a, b) => `<div class="cl-two">${a}${b}</div>`;
  const sub = (ic, t, k, cls = '') => `<button class="btn ghost block ${cls}" data-k="${k}">${uiIcon(ic, 20)}${t}</button>`; // 页面中间的次要按钮：改一改、删掉、请 AI 出个主意（以前是一行灰字，看不出能点）
  const hd = (small, big) => `<div class="cl-hd"><small>${small}</small><b>${esc(big)}</b></div>`;
  m.el.addEventListener('input', () => { if (q('.cl-note .nq-tip')) tip(''); }); // 一动手改，上一句提醒就收掉（「皮肤还没有名字」写了名字还留着）
  const tip = (t) => { q('.cl-note').innerHTML = t ? `<p class="nq-tip">${esc(t)}</p>` : ''; };
  const back = () => { const f = up; read?.(); keep(); if (f) f(); else m.close(); };

  // ---------- 草稿：做到一半关掉，下次接着做 ----------
  const DK = `mk_draft_${me}`; const some = (x) => !!(x && (x.id || x.w.name || x.w.title || x.w.cards?.length || x.w.qs?.length || x.w.rows || x.w.parts?.length || x.w.glow || (x.w.tint && x.w.tint !== 't0'))); const keep = () => { try { storageSet(DK, some(draft) ? JSON.stringify(draft) : ''); } catch { /* 存不下就算了 */ } };
  const load = () => { try { const x = JSON.parse(storageGet(DK) || 'null'); return x && KIND[x.k] && x.w && some(x) ? x : null; } catch { return null; } };
  const newCard = () => ({ name: '', plant: Object.keys(plants)[0] || 'pea', el: 'fire', hp: 4, atk: 4, spd: 4, move: 'heavy', lines: ['', ''] }); const newLesson = () => ({ title: '', subj: 'math', cards: [], qs: [], end: '' }); const newSkin = () => ({ name: '', plant: S.profile()?.avatar && plants[S.profile().avatar] ? S.profile().avatar : Object.keys(plants)[0] || 'pea', tint: 't0', glow: '', parts: [] });
  const edit = async (k, x = null, from = '', w0 = null) => { // x：改自己的哪一件；from：照着谁的改；w0：从这一份开始（关卡的底图）
    if (!x && all().mine(me, k).length >= S.MK_MAX) { toast(`${KIND[k]}最多留 ${S.MK_MAX} 件，先删掉几件不要的`); return; }
    const old = some(draft) ? draft : load(); if (old && !(x && old.id === x.id) && !await confirmBox({ title: '上次做到一半的不要了？', body: `「${esc(old.w.name || old.w.title || '还没起名字')}」还没做好。想接着做，在首页点「接着做」。`, ok: '不要了' })) return; if (x && old?.id === x.id) { draft = old; open(); return; }
    draft = { k, id: x?.id || '', from: from?.id || '', w: JSON.parse(JSON.stringify(x ? x.w : from ? from.pub : w0 || (k === 'card' ? newCard() : k === 'skin' ? newSkin() : newLesson()))) }; if ((k === 'card' || k === 'skin') && !plants[draft.w.plant]) draft.w.plant = Object.keys(plants)[0] || 'pea'; keep(); open();
  };
  const open = (step = 0) => { const { k } = draft; if (k === 'card') cardStep(step); else if (k === 'skin') SP.step(step); else if (k === 'level') { if (step) VP.set(); else VP.draw(); } else LP.overview(); };
  const save = () => { // 查一遍，合格才存
    read?.(); const r = R.check(draft.k, draft.w, { plants }); if (r.bad) { sfx.wrong?.(); tip(r.bad[0] + (r.bad.length > 1 ? `（还有 ${r.bad.length - 1} 处）` : '')); return; }
    const id = draft.id || `mk${Date.now().toString(36)}${Math.random().toString(36).slice(2, 7)}`; const { k, from, won } = draft; const e = mk({ key: id, op: 'save', k, w: r.w, ...(from ? { from } : {}), label: `做了${ONE[k]}` }); if (k === 'level' && won?.[0] === VP.mark(draft.w)) mk({ key: id, op: 'clear', v: e.id, s: won[1], label: '自己过了自己做的关' }); draft = null; keep(); sfx.win(); confetti?.(); show(id, true);
  };

  // ---------- 首页 ----------
  const face = (x, w) => { const st = ST[x.st]; const own = x.kid === me; const tag = own ? `<em class="mk-st ${x.off || !family ? 'no' : st[1]}">${x.off ? '管理员收起来了' : !family ? '做好了' : x.st === 'own' && x.k === 'level' && x.clear !== x.v ? '先自己过关' : st[0]}</em>` : `<em class="mk-st by">${esc(S.kidName(x.kid))}做的</em>`; const like = x.likes.size ? `<i class="mk-lk"><img src="/sprites/icons/ui_star_gold.webp" alt="">${x.likes.size}</i>` : '';
    if (x.k === 'card' || x.k === 'skin') return (x.k === 'card' ? cardHtml(w, '', `data-k="see" data-v="${x.id}"`, tag + like) : faceCard('N', skinPic(w, 84), w.name, '', `data-k="see" data-v="${x.id}"`, tag + like)); if (x.k === 'level') return `<button class="mk-l" data-k="see" data-v="${x.id}"><img src="${ownArt(`/sprites/play/${w.game}.webp`)}" alt="" draggable="false"><span><b>${esc(w.name)}</b><small>${VP.line(w)}</small></span>${tag}${like}</button>`; return `<button class="mk-l" data-k="see" data-v="${x.id}"><img src="/sprites/study/${{ math: 'hall_math', eng: 'hall_eng', chn: 'hall_chn', curio: 'hall_review' }[w.subj]}.webp" alt="" draggable="false"><span><b>${esc(w.title)}</b><small>${R.SUBJ[w.subj]}，${w.qs.length} 道题</small></span>${tag}${like}</button>`; };
  const shelf = (t, l, pick) => { const c = l.filter((x) => x.k === 'card' || x.k === 'skin'); const s = l.filter((x) => x.k === 'lesson' || x.k === 'level'); return l.length ? `<h3 class="mk-h">${t}</h3>${c.length ? `<div class="mk-cs">${c.map((x) => face(x, pick(x))).join('')}</div>` : ''}${s.length ? `<div class="mk-ls">${s.map((x) => face(x, pick(x))).join('')}</div>` : ''}` : ''; };
  function home() {
    const A = all(); const mine = A.mine(me); const old = some(draft) ? draft : load(); if (!some(draft)) draft = null; const P = (cls, k, name, sub) => `<div class="mk-p ${cls}">${posterHtml('', `hall1/make_${k}${/^(skin|duel)$/.test(k) ? '_v2' : ''}`, `data-k="new-${k}"`, name, sub)}</div>`; team = null;
    page({ title: '我的创作', back: null, body: `<div class="mk-ps" data-long>${P('', 'card', '做一张卡牌', '样子、绝招、台词')}${P('', 'lesson', '出一节课', '你来当老师')}${P('', 'skin', '做一件皮肤', '换颜色、戴帽子')}${P('', 'level', '做一关游戏', '画地图，自己先闯')}${P('big', 'duel', '卡牌对战', '三张对三张')}</div>
      ${old ? `<button class="mk-go" data-k="go"><span><b>上次做到一半</b><small>${esc(old.w.name || old.w.title || ONE[old.k])}</small></span><em>接着做</em></button>` : ''}
      ${shelf('我做的', mine, (x) => x.w)}${shelf('家里人做的', A.others(me), (x) => x.pub)}${mine.length ? '' : '<p class="mk-none">做好的作品会摆在这里</p>'}`,
    on: { 'new-card': () => start('card'), 'new-lesson': () => start('lesson'), 'new-skin': () => start('skin'), 'new-level': () => VP.games(), 'new-duel': () => pickTeam(), go: () => { draft = old; open(); }, see: (id) => show(id) } });
  }
  function start(k) { // 自己做，还是先找 AI 出个主意
    page({ title: { card: '做一张卡牌', lesson: '出一节课', skin: '做一件皮肤' }[k], body: `${hd('两种办法都行', k === 'lesson' ? '你想教什么？' : '你想怎么做？')}<div class="nq-ops"><button class="nq-op" data-k="self">自己做</button><button class="nq-op" data-k="ai">说个想法，请 AI 帮忙</button></div>
      <div class="ak-wait"><img src="/sprites/study/owl_teacher_explain.webp" alt="" draggable="false"></div>`, on: { self: () => edit(k), ai: async () => { const was = draft; await edit(k); if (draft !== was) ai(true); } } });
  }

  // ---------- 看一件作品 ----------
  function show(id, fresh = false) {
    const x = all().get(id); if (!x) { home(); return; } const own = x.kid === me; const w = own ? x.w : x.pub; if (!w || (!own && x.off)) { toast('这件收起来了'); home(); return; } const isCard = x.k === 'card'; const use = x.k === 'skin' ? '穿' : '玩'; const st = x.st; const skin = x.k === 'skin'; const level = x.k === 'level'; const cleared = !level || x.clear === x.v; const nm = R.nameOf({ k: x.k, w }); const wearing = skin && S.wornSkin(w.plant) === id;
    const liked = x.likes.has(me); const say = !own ? '' : x.off ? '管理员把它收起来了，只有你自己看得到。' : own && !cleared ? `自己先过一次关${family ? '，才能给爸爸妈妈看' : '，证明它过得去'}。` : !family ? '' : st === 'own' ? `给爸爸妈妈看过，家里人就能${use}了。` : st === 'wait' ? `等爸爸妈妈看过，家里人就能${use}了。` : st === 'ok' ? `家里人能${use}了。` : `爸爸妈妈说：${x.why || '再改一改'}`; const via = own && x.via === 'cli' && st === 'own' ? '从电脑上传来的，先自己试试。' : ''; const older = own && x.pub && st !== 'ok' && !x.off ? `家里人现在${use}的是上一版。` : '';
    const go = skin ? (plants[w.plant] ? btn(wearing ? '脱下来' : '穿上', 'wear') : '') : level ? btn('玩一玩', 'try') : isCard ? btn('用它对战', 'duel') : btn(own ? '试上一遍' : '去上课', 'play');
    const win = [...x.wins].map((k) => esc(S.kidName(k))); const heard = [win.length ? `过关的有${win.join('、')}` : '', x.likes.size ? `${[...x.likes].map((k) => esc(S.kidName(k))).join('、')}点了赞` : '', x.plays ? `家里人${use}过 ${x.plays} 次` : ''].filter(Boolean).join('，');
    const row = (ic, b, s = '', cls = '') => `<div class="pd-ab ${cls}"><span class="pd-ab-ic">${ic}</span><div>${b ? `<b>${b}</b>` : ''}${s ? `<small>${s}</small>` : ''}</div></div>`; const V = isCard ? cardInfo(w) : skin ? SP.info(w) : level ? VP.info(w) : LP.info(w); const from = S.kids().find((k) => k.id === x.kid)?.avatar || 'pea';
    // 上面舞台、中间纸卡、底下按钮，和植物详情页（.pd-*）同一种排法；这一屏自己能滚，图占满剩下的地方
    page({ title: nm, cls: `mk-show mk-k-${x.k}`, body: `<section class="pd-stage">${V.bg}<div class="mk-in1">${fresh ? `<p class="pd-try">做好了<b>${{ card: '一张新卡牌！', lesson: '一节新的课！', skin: '一件新皮肤！', level: '一关新游戏！' }[x.k]}</b></p>` : ''}${V.art}</div></section>
      <div class="pd-panel"><div class="pd-in">${V.rows.map((r) => row(...r)).join('')}${say || via ? row(uiIcon('friends', 40), esc(st === 'no' && !x.off ? '爸爸妈妈说' : say || via), esc(st === 'no' && !x.off ? `${x.why || '再改一改'}${older ? `。${older}` : ''}` : (say ? via : '') + older), (st === 'own' || st === 'no') && !x.off ? 'sp' : '') : ''}${own ? (heard ? row(uiIcon('heart', 40), heard) : '') : row(plantSvg(from, 40, false, null), `${esc(S.kidName(x.kid))}做的`, heard)}${skin && !plants[w.plant] ? row(uiIcon('lock', 40), '你还没有这株植物，有了就能穿。') : ''}
      <div class="mk-acts">${own ? `${sub('pencil', '改一改', 'edit')}${sub('trash', '删掉', 'del', 'mk-del')}` : sub('pencil', '照着改一个', 'copy')}</div></div></div>`,
    foot: own && family && !x.off && cleared && (st === 'own' || st === 'no') ? two(go.replace('sun', 'ghost'), btn('请爸妈看看', 'ask')) : !own ? (go ? two(btn(liked ? '赞过了' : '点个赞', 'like', 'ghost'), go) : btn(liked ? '赞过了' : '点个赞', 'like')) : go,
    on: { wear: () => { S.equipSkin(w.plant, wearing ? null : id); if (!wearing) { sfx.win(); confetti?.(); played([id]); } else sfx.tap(); show(id); }, try: () => playMade(w, { par: own ? x.par : x.pubPar, title: nm, onWin: (s) => { mk({ key: id, op: 'clear', ...(own ? { v: x.v, s } : {}), label: '过了一关自己家做的' }); }, onEnd: () => played([id]), onClose: () => show(id) }), duel: () => pickTeam(id), play: () => learn(x, w), edit: () => edit(x.k, x), copy: () => edit(x.k, null, x), like: () => { mk({ key: id, op: 'like', label: '给作品点赞' }); if (!liked) sfx.win(); show(id); }, ask: () => { mk({ key: id, op: 'ask', label: '请爸妈看作品' }); sfx.win(); show(id); toast('告诉爸爸妈妈：家长中心里能看到'); },
      async del() { if (!await confirmBox({ title: `删掉「${esc(nm)}」？`, body: '删掉就找不回来了，家里人也看不到了。', ok: '删掉', danger: true })) return; mk({ key: id, op: 'del', label: '删掉一件作品' }); home(); } } }); if (level) VP.show(w);
  }
  const bars = (w) => `<div class="mk-bars">${R.STATS.map(([k, n]) => `<span><small>${n}</small><i class="${k}"><u style="width:${w[k] * 12.5}%"></u></i><b>${w[k]}</b></span>`).join('')}</div>`;
  const lineBox = (w) => (w.lines.some(Boolean) ? `<div class="mk-lines">${w.lines[0] ? `<p><small>出场</small>${esc(w.lines[0])}</p>` : ''}${w.lines[1] ? `<p><small>放绝招</small>${esc(w.lines[1])}</p>` : ''}</div>` : '');
  const oneCard = (w) => { const v = R.MOVES[w.move]; return `<div class="mk-one">${cardHtml(w, 'big')}<div>${bars(w)}<p class="mk-mv"><b>${v[0]}</b>${v[2]}</p></div></div>`; };
  const cardInfo = (w) => ({ bg: gardenBg(), art: `${oneCard(w)}${lineBox(w)}`, rows: [] });
  const learn = (x, w) => playLesson(U, w, { by: x && x.kid !== me ? S.kidName(x.kid) : '', done: () => { if (x && x.kid !== me) played([x.id]); }, back: () => (x ? show(x.id) : LP.overview()), like: x && x.kid !== me && !x.likes.has(me) ? () => mk({ key: x.id, op: 'like', label: '给作品点赞' }) : null });
  const played = (ids) => { const A = all(); for (const id of new Set(ids)) { const x = A.get(id); if (x && x.kid !== me && !x.today(me, S.derive(me).day)) mk({ key: id, op: 'play', label: '玩了家里人的作品' }); } }; // 一件一天只记一次

  // ---------- 做卡牌：样子和名字 → 绝招 → 点数和属性 → 台词 ----------
  function cardStep(i) {
    const w = draft.w; const N = 4; const step = (n) => { read?.(); keep(); cardStep(n); }; const base = { title: '做卡牌', top: (i + 1) / N, rt: `${i + 1} / ${N}`, back: i ? () => cardStep(i - 1) : home }; const next = btn('下一步', 'next'); const nav = { next: () => { if (i === 0) { read(); if (!w.name) { tip('先给它起个名字'); return; } } sfx.tap(); step(i + 1); } };
    if (i === 0) {
      const skins = S.madeSkins(null, me).filter((x) => plants[x.plant]); const cut = ({ tint, glow, parts }) => ({ tint, glow, parts }); const on = (x) => x.plant === w.plant && JSON.stringify(cut(x.made)) === JSON.stringify(w.look || 0); const lit = (b) => qa('.mk-pl button').forEach((o) => o.classList.toggle('on', o === b));
      page({ ...base, get: () => { w.name = R.str(q('.mk-name').value, 8); }, body: `${hd('用你的伙伴当样子，本事你来定', '它长什么样，叫什么？')}<input class="mk-in mk-name" maxlength="8" placeholder="起个名字，最多 8 个字" value="${esc(w.name)}" aria-label="名字">${skins.length ? `<h3 class="mk-h">穿着我做的皮肤</h3><div class="mk-pl">${skins.map((x) => `<button class="${on(x) ? 'on' : ''}" data-k="sk" data-v="${x.key}" aria-label="${esc(x.name)}">${skinPic(x.made, 58)}</button>`).join('')}</div><h3 class="mk-h">伙伴原来的样子</h3>` : ''}<div class="mk-pl">${Object.keys(plants).map((k) => `<button class="${k === w.plant && !w.look ? 'on' : ''}" data-k="pl" data-v="${k}" aria-label="${esc(plants[k])}">${plantSvg(k, 58, false, null)}</button>`).join('')}</div>`, foot: next,
        on: { ...nav, pl: (v, b) => { w.plant = v; delete w.look; lit(b); }, sk: (v, b) => { const x = skins.find((o) => o.key === v); w.plant = x.plant; w.look = JSON.parse(JSON.stringify(cut(x.made))); lit(b); } } }); return;
    }
    if (i === 1) {
      const trim = () => { while (R.spent(w) > R.POWER) { const k = ['hp', 'atk', 'spd'].sort((a, b) => w[b] - w[a])[0]; if (w[k] <= 1) break; w[k]--; } }; // 换了更贵的绝招：从最多的那样里拿回几点
      page({ ...base, body: `${hd('攒满了点一下就放，越厉害花的点越多', '它的绝招是什么？')}<div class="mk-mvs">${Object.entries(R.MOVES).map(([k, v]) => `<button class="${k === w.move ? 'on' : ''}" data-k="mv" data-v="${k}"><span><b>${v[0]}</b><small>${v[2]}</small></span><em>${v[1]} 点</em></button>`).join('')}</div>`, foot: next, on: { ...nav, mv: (v) => { w.move = v; trim(); qa('.mk-mvs button').forEach((b) => b.classList.toggle('on', b.dataset.v === v)); } } }); return;
    }
    if (i === 2) {
      const draw = () => { const left = R.POWER - R.spent(w); q('.mk-left').innerHTML = left ? `还能加 <b>${left}</b> 点` : '点数用完了，想加这样就减那样'; qa('.mk-step').forEach((r) => { const k = r.dataset.s; r.querySelector('u').style.width = `${w[k] * 12.5}%`; r.querySelector('b').textContent = w[k]; const [a, b] = r.querySelectorAll('button'); a.disabled = w[k] <= 1; b.disabled = w[k] >= 8 || left <= 0; }); };
      page({ ...base, body: `${hd(`绝招用掉 ${R.MOVES[w.move][1]} 点，剩下的分一分`, '它哪里最厉害？')}<p class="mk-left"></p>${R.STATS.map(([k, n, s]) => `<div class="mk-step" data-s="${k}"><button data-k="dec" data-v="${k}" aria-label="${n}减 1">−</button><span><small><strong>${n}</strong>${s}</small><i class="${k}"><u></u></i></span><b></b><button data-k="inc" data-v="${k}" aria-label="${n}加 1">+</button></div>`).join('')}<h3 class="mk-h">属性</h3><div class="mk-els">${Object.entries(R.EL).map(([k, n]) => `<button class="${k === w.el ? 'on' : ''}" data-k="el" data-v="${k}">${elIcon(k, 30)}<b>${n}</b></button>`).join('')}</div><p class="mk-num mk-beat"></p>`, foot: next,
        on: { ...nav, inc: (k) => { w[k]++; sfx.tap(); draw(); }, dec: (k) => { w[k]--; sfx.tap(); draw(); }, el: (v) => { w.el = v; qa('.mk-els button').forEach((b) => b.classList.toggle('on', b.dataset.v === v)); beat(); } } }); const beat = () => { const lose = Object.keys(R.BEAT).find((k) => R.BEAT[k] === w.el); q('.mk-beat').textContent = R.BEAT[w.el] ? `${R.EL[w.el]}打${R.EL[R.BEAT[w.el]]}更疼，怕${R.EL[lose]}` : '光谁都不怕，也不会打得更疼'; }; draw(); beat(); return;
    }
    page({ ...base, get: () => { w.lines = qa('.mk-line').map((e) => R.str(e.value, 16)); }, body: `${hd('不写也行', '它会说什么？')}<label class="mk-f"><small>出场的时候</small><input class="mk-in mk-line" maxlength="16" placeholder="比如：轮到我上场了" value="${esc(w.lines[0] || '')}"></label><label class="mk-f"><small>放绝招的时候</small><input class="mk-in mk-line" maxlength="16" placeholder="比如：接招吧" value="${esc(w.lines[1] || '')}"></label>${oneCard(w)}${sub('spark', '请 AI 出个主意', 'ai', 'mk-ai')}`, foot: btn('做好了', 'save'), on: { save, ai: () => { read(); ai(); } } });
  }

  // ---------- 请 AI 帮忙：复制一段话，拿去给家长的 AI，再把回来的粘进来 ----------
  function ai(first = false, idea = '') {
    const k = draft.k; const old = first ? null : draft.w; const from = () => (first ? (k === 'level' ? VP.games() : start(k)) : open(3));
    page({ title: '请 AI 帮忙', back: from, get: null, body: `${hd('和爸爸妈妈一起，用他们手机里的 AI', '先说说你的想法')}<textarea class="ak-edit mk-idea" rows="3" maxlength="200" placeholder="${{ card: '比如：一个爱睡觉的坚果，一醒来就很生气', lesson: '比如：教弟弟认识半点和整点', skin: '比如：把豌豆打扮成海盗船长', level: '比如：先难后简单，最后有一大堆小太阳' }[k]}" aria-label="想法">${esc(idea)}</textarea>
      <ol class="mk-ol"><li>点「复制给 AI 的话」</li><li>打开 AI，粘贴，发出去</li><li>把它回的整段复制，回来粘到下一页</li></ol>`, foot: two(btn('复制给 AI 的话', 'copy', 'ghost'), btn('它回了', 'next')),
    on: { copy: async () => { idea = q('.mk-idea').value; const t = R.prompt(k, idea, { plants, grade, old, game: draft.w.game }); const ok = await copyText(t); if (ok) { sfx.win(); tip('复制好了，去 AI 那里粘贴'); } else tip('这台设备不让复制，换一台试试'); }, next: () => { idea = q('.mk-idea').value; paste(); } } });
    const paste = (bad = null, text = '') => page({ title: '请 AI 帮忙', back: () => ai(first, idea), body: `${hd('不用挑，整段粘进来就行', '把 AI 回的粘在这里')}<textarea class="ak-edit mk-paste" rows="7" maxlength="12000" placeholder="长按，选「粘贴」" aria-label="AI 回的内容">${esc(text)}</textarea>${bad ? `<div class="mk-bad"><b>有 ${bad.length} 处要改</b>${bad.slice(0, 5).map((t) => `<p>${esc(t)}</p>`).join('')}${sub('spark', '复制这些问题，让 AI 再改', 'fix', 'mk-ai')}</div>` : ''}`, foot: btn('看看行不行', 'go'), on: {
      go: () => { const t = q('.mk-paste').value; const o = R.parse(t); if (!o) { tip(t.trim() ? '没看懂，把 AI 回的整段都粘进来' : '还没粘贴'); return; } if (R.kindOf(o) !== k) { tip(`这不是${ONE[k]}，看看是不是粘错了`); return; } const r = R.check(k, o, { plants }); if (r.bad) { sfx.wrong?.(); paste(r.bad, t); return; } if (k === 'level' && r.w.game !== draft.w.game) { tip(`这是「${LG[r.w.game].name}」的地图，你选的是「${LG[draft.w.game].name}」`); return; } draft.w = r.w; keep(); sfx.win(); if (k === 'level') VP.draw(); else open(3); toast('做好了，看看要不要改'); },
      fix: async () => { const ok = await copyText(`这几处不对，改好以后把整段 JSON 重新给我：\n${bad.map((t) => `- ${t}`).join('\n')}`); tip(ok ? '复制好了，发给刚才那个 AI' : '这台设备不让复制，换一台试试'); },
    } });
  }

  // ---------- 创作对战 ----------
  function pickTeam(first = '') {
    const A = all(); const pool = [...A.mine(me, 'card').map((x) => [x.id, x.w, x.st]), ...A.others(me, 'card').map((x) => [x.id, x.pub, x.kid])]; const map = new Map(pool.map(([id, w]) => [id, w])); HELP.forEach((w, i) => map.set(`h${i}`, w));
    if (!team) { team = (A.decks[me] || []).filter((id) => map.has(id)); if (first && map.has(first)) team = [first, ...team.filter((id) => id !== first)]; for (const id of map.keys()) if (team.length < 3 && !team.includes(id)) team.push(id); team = team.slice(0, 3); }
    const cell = (id) => cardHtml(map.get(id), team.includes(id) ? 'on' : '', `data-k="t" data-v="${id}"`, team.includes(id) ? `<em class="mk-no">${team.indexOf(id) + 1}</em>` : '');
    const draw = () => page({ title: '卡牌对战', body: `${hd('排在前面的站左边', '选三张上场')}<div class="mk-cs">${[...map.keys()].map(cell).join('')}</div>${pool.length < 3 ? '<p class="mk-none">自己的不够三张，先请三个帮手</p>' : ''}`, foot: btn(team.length === 3 ? '选好了' : `还差 ${3 - team.length} 张`, 'go', 'sun', team.length === 3 ? '' : 'disabled'),
      on: { t: (id) => { sfx.tap(); if (team.includes(id)) team = team.filter((x) => x !== id); else if (team.length < 3) team.push(id); else { tip('满三张了，先点一张拿下来'); return; } const y = q('.cl-b').scrollTop; draw(); q('.cl-b').scrollTop = y; }, go: () => { if (String(A.decks[me]) !== String(team)) mk({ key: 'deck', op: 'deck', ids: team, label: '换出战的卡' }); foes(map); } } }); draw();
  }
  function foes(map) {
    const A = all(); const l = FOES.map((f) => ({ ...f, ids: [] })); const pub = A.others(me, 'card');
    for (const k of S.kids()) { if (k.id === me) continue; const own = pub.filter((x) => x.kid === k.id); if (!own.length) continue; const ids = [...(A.decks[k.id] || []).filter((id) => own.some((x) => x.id === id)), ...own.map((x) => x.id)].filter((id, i, a) => a.indexOf(id) === i).slice(0, 3); l.push({ name: `${k.nickname}的队`, tip: '用 TA 自己做的卡', wit: 1200, ids, team: [...ids.map((id) => A.see(id, me)), ...HELP].slice(0, 3) }); }
    page({ title: '卡牌对战', back: () => pickTeam(), body: `${hd('先打简单的也行', '和谁打？')}<div class="mk-fs">${l.map((f, i) => `<button data-k="fight" data-v="${i}"><span><b>${esc(f.name)}</b><small>${esc(f.tip)}</small></span><em>${f.team.map((w) => facePic(w, 46)).join('')}</em></button>`).join('')}</div>`, on: { fight: (i) => fight(map, l[i]) } });
  }
    async function fight(map, f) {
    if (!kit || !enter('make', 'duel', '创作对战')) return; const mine = team.map((id) => map.get(id)); let mod = null; now.game = null; const opt = { a: mine, b: f.team, wit: f.wit, an: '我的队', bn: f.name };
    await withLoad('make', () => Promise.all([kit(), require.async('./mk-view.js')]).then((x) => { mod = x; return x; }), { title: '创作对战', sub: '两队正在排好', imgs: () => mod[1].need(1, opt), open: async ([G, V]) => { now.game = await G.openGame(V.DEF, V, { lv: 1, opt, onLevel: (r) => { if (!r.quit) played([...team, ...f.ids]); return { sun: 0 }; }, onClose: () => foes(map) }); } }).catch(() => null);
  }

  // 玩一关做好的（自己试玩、家里人来闯都走这里）：和别的游戏一样算游戏时间，不发阳光、不进排行榜
  async function playMade(w, { par = 0, title = '', onWin, onEnd, onClose }) {
    const g = w.game; if (!kit || !games?.[g] || !enter('make', 'level', '自己做的关卡')) return; halt(); let mod = null; let end = false; now.game = null; const opt = { map: () => ({ ...build(w), par }), easy: grade <= 2, fair: true, best: 0 }; const lv = lvOf(w); const done = () => { onClose(); };
    await withLoad('make', () => Promise.all([kit(), games[g]()]).then((x) => { mod = x; return x; }), { title: title || w.name || '试玩', sub: LG[g].name, imgs: () => [...(mod[1].IMGS || []), ...(mod[1].need?.(lv, opt) || [])], open: async ([G, V]) => { now.game = await G.openGame({ key: g, name: title || w.name || '试玩', sub: LG[g].name, levels: 1, per: 1, cat: 'chess' }, V, { lv, opt, onLevel: (r) => { if (!r.quit && !end) { end = true; onEnd?.(); } if (r.win) onWin?.(r.push || 0); return { sun: 0 }; }, onClose: done }); } }).catch(() => done());
  }
  const begin = async (w, byAi) => { const was = draft; await edit('level', null, '', w); if (byAi && draft !== was) ai(true); };

  const U = { play: playMade, begin, plants, sub, stopper: (f) => { stop = f; }, m, q, qa, page, btn, two, hd, tip, home, save, ai, keep, learn, grade, L: null, get draft() { return draft; } }; const LP = lessonPages(U); const SP = skinPages(U); const VP = levelPages(U);
  m.el.addEventListener('click', (e) => { const b = e.target.closest('button'); if (!b || b.disabled) return; const { k, v } = b.dataset; if (k === 'back') { sfx.tap(); back(); return; } if (k) K[k]?.(v, b); else K.any?.(b); });
  if (lesson) { draft = { k: 'lesson', id: '', from: '', w: lesson }; keep(); LP.overview(); } else home();
  return { m, home, show, edit, back, SP, VP, get draft() { return draft; } };
}
