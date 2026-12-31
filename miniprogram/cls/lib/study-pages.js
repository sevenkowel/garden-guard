// ⚠️ 自动生成：从 public/js 复制过来，不要在这里改。改 public/js 里的原文件，再运行 scripts/sync-core.sh
// 课堂大厅、选课、讲解、复习和结算共用一个分包。游戏里只答题时无需加载这些页面。
import { ownArt } from '../../web/redraw.js';
import * as S from '../../web/store.js';
import { modal, toast, esc, openPage, openMakePage, posterHtml, subTop } from '../../web/app.js';
import { uiIcon, sunSvg, artIcon, starRow, medalSvg, seedSvg, plantSvg } from '../../web/art.js';
import { sfx } from '../../web/sound.js';
import { LESSON, BADGES, SUBJ_SEED, PLANTS, ARENA, arenaBox, MBOSS } from '../../web/data.js';
import { woodFrame, artBtn, ribbonTitle } from '../../web/kit.js';
import { confetti } from '../../web/fx.js';
import { podiumHtml } from '../../web/podium.js';
import { withLoad } from '../../web/loading.js';
import { progressOf } from '../../web/class-progress.js';
import { LESSONS, CURIO, lessonsOf, lessonById, thumb, askArt } from '../../web/lessons.js';
import { playVoice } from '../../web/platform.js';
import { worth } from '../../web/today.js';
import { gainHtml } from './gains.js';
import { openPapers } from './papers.js';
import { openAsk } from './ask.js';

import { fallbackQuiz, studyPos, learnedUnits, loadLearn, kidGrade, runQuiz, mixSet, canZh, zhSay, SAY_IMG, coverOf, coverHtml, owl } from '../../web/study.js';

let LEARN;
export function initStudy(book) { LEARN = book; }
const starsOf = (n) => (n >= 5 ? 3 : n >= 4 ? 2 : n >= 3 ? 1 : 0);
const stIc = (k, cls) => `<img class="${cls}" src="/sprites/study/ic_${k === 'review' ? 'review_v2' : k}.webp" alt="" draggable="false">`;
const MATH_BADGES = BADGES.filter((b) => b.key.startsWith('math_'));
const starTxt = (n, size = 16) => starRow(n, 3, size);
const CN_GRADE = '一二三四五六';
// ---------- 页面 ----------
let subj = 'math'; let showOld = false; // subj：正在看哪一科
const SUBJ_NAME = { math: '数学', eng: '英语', chn: '语文' };
const sparkIc = (size = 18) => `<img class="ms-spark" src="/sprites/lab/lab_spark.webp" width="${size}" height="${size}" alt="" draggable="false">`;
const unitRow = (u, m, progress) => {
  const st = m.units[u.id];
  const l = lessonsOf(u.id)[0];
  const saved = l && progress[l.id];
  const sub = [saved ? `学到第 ${saved.i + 1} 步` : st?.best === 3 ? '已拿三星' : st?.lesson ? '学过了' : st?.total ? '练习中' : '未开始',
    st?.total ? `答对 ${Math.round(st.right / st.total * 100)}%` : l ? '动手学' : ''].filter(Boolean).join(' · ');
  return `<button class="ms-unit ${st?.due ? 'due' : ''}" data-unit="${u.id}">${coverHtml({ ...u, subject: subj }, 'ms-ucover')}
    <span class="ms-umain"><b>${uName(u)}</b>${sub || st?.due ? `<small>${sub}${st?.due ? '<em class="ms-duetag">该复习</em>' : ''}</small>` : ''}</span>
    <span class="ms-stars">${starTxt(st?.best || 0)}</span></button>`;
};
// 年级没填时的课堂首页：整页欢迎 + 五个大年级按钮（每个写上这个年级学什么，孩子好认）
const GRADE_PICK = [
  ['#5aa83c', '#3f7f27', '数数 · 加减法 · 拼音 · 认字'],
  ['#3d93c9', '#2a6c97', '乘法口诀 · 生字 · 古诗'],
  ['#e0a21b', '#a8760c', '多位数乘除 · 分数初步 · 英语'],
  ['#e07b2a', '#a8561a', '大数 · 角 · 运算律'],
  ['#d2574a', '#9c3b31', '小数 · 分数 · 方程'],
];
const gradeAsk = () => `<div class="ms-gwel">
    <div class="ms-gw-hero"><img class="ms-gw-bg" src="/sprites/hall1/head_math.webp" alt="" data-fill="cover" draggable="false">${owl('explain', 'ms-gw-owl')}
      <span class="ms-gw-say"><b>欢迎来到课堂！</b><small>先告诉数数博士，你上几年级？</small></span></div>
    <div class="ms-gw-list">${GRADE_PICK.map(([c, d, t], i) => `<button class="ms-gw-btn" data-setgrade="${i + 1}" style="--gc:${c};--gd:${d}"><i>${i + 1}</i><span><b>${CN_GRADE[i]}年级</b><small>${t}</small></span><em>›</em></button>`).join('')}</div>
    <small class="ms-gw-foot">数学、语文、英语都按这个年级出题。选错了没关系，请爸爸妈妈改</small>
  </div>`;
// 课堂大厅（2026-12-25，和商店、游戏同一种海报）：三科、今日复习、口算、错题本、擂台各一张，点开各是一页；三科的单元列表在 subjPage
let studySec = ''; // '' 大厅 | math | eng | chn
export function setStudySec(k) { studySec = SUBJ_NAME[k] ? k : ''; if (studySec) subj = studySec; showOld = false; }
const nowUnit = (k) => { const p = studyPos(k); const l = LEARN.unitsOf(k, p.grade, p.book); return l.find((u) => u.n === p.n) || l[0] || null; };
const uName = (u) => `${u.n && !/^Unit /.test(u.name) ? `${u.n}. ` : ''}${esc(u.name)}`;
const lessonDone = id => S.derive().lessons.filter(l => l.cls === id || l.curio === id);
const FIRST = { 1: 'ten', 2: 'times', 3: 'walk', 4: 'field', 5: 'hundred' };
// 中断的课优先。随后照顾上次没独立完成的、当前进度和还没试过的课。
function todayLesson(d, progress) {
  const all = LESSONS.filter(x => x.grade === S.gradeNum());
  const paused = all.filter(x => progress[x.id]).sort((a, b) => progress[b.id].ts - progress[a.id].ts);
  if (paused.length) return paused[0];
  const learned = new Set(Object.keys(SUBJ_NAME).flatMap(k => learnedUnits(k)));
  const available = all.filter(x => learned.has(x.unit));
  const weak = d.math.due.map(id => {
    const u = d.math.units[id];
    const result = u.recall || u.check;
    if (result ? result !== 'first' : u.independent === false) return available.find(l => l.unit === id);
  }).find(Boolean);
  if (weak) return weak;
  const fresh = available.filter(l => !d.math.units[l.unit]?.lesson);
  const current = fresh.filter(l => nowUnit(l.subj)?.id === l.unit);
  const manual = current.find(l => studyPos(l.subj).set);
  if (manual) return manual;
  const first = fresh.find(l => l.id === FIRST[l.grade]); // 第一次来，先学一节能动手的
  if (first && !d.lessons.some(l => l.cls)) return first;
  const list = current.length ? current : fresh;
  if (list.length) return list[Number(d.day.slice(-2)) % list.length];
  return available.sort((a, b) => d.math.units[a.unit].lessonDay.localeCompare(d.math.units[b.unit].lessonDay))[0];
}
export function openLessonPage(id, after, step = null) {
  const l = lessonById(id); if (!l) return;
  const u = l.unit === 'curio' ? null : unitOfAny(l.unit);
  const kid = S.currentKid();
  const onDone = async r => {
    after?.();
    if (!r?.challenge || !u || kid !== S.currentKid()) return;
    const mod = await require.async('./courses.js').catch(() => null);
    const q = mod?.challenge(id);
    if (!q || kid !== S.currentKid()) { toast('这道题还没加载好，下次再试'); return; }
    runQuiz([{ ...q, unit: u.id }], { title: '独立挑战', onDone: res => {
      if (!res.answered.length || kid !== S.currentKid()) return;
      const result = res.correct ? 'first' : res.retryRight ? 'retry' : 'miss';
      S.recordGameQuiz({ src: 'class', check: { id, result }, ru: { [u.id]: [res.correct, 1] }, wrong: res.wrong });
      toast(res.correct ? '换了一道，你也独立答对了！' : res.retryRight ? '提示后改对了，明天再试' : '记进错题本了，明天再来练');
      after?.();
    } });
  };
  return withLoad('study', () => require.async('./shell.js'), { title: l.name, art: askArt(l), imgs: () => [`/sprites/${askArt(l)}.webp`],
    open: x => kid === S.currentKid() && x.openLesson(id, { step, hot: !!u && isHot(u), onDone, read: zhSay, canRead: canZh }) })
    .catch(() => null);
}
// 拍题讲解：单元表给服务器，好知道这道题对上课本哪一课
function askPage(after) { const g = S.gradeNum() || 4; const lessons = [g, g - 1].filter((x) => x > 0).flatMap((x) => LEARN?.unitsOf('math', x) || []).map((u) => ({ id: u.id, name: u.name })); return openAsk({ after, lessons, L: LEARN, read: zhSay, canRead: canZh, toLesson: S.isPlayOn('make') ? (raw, r) => require.async('./mk-rule.js').then((R) => openMakePage({ lesson: R.fromAsk(raw, r), after })) : null }); }
// 好奇屋分几类：从哪一个问题起，换成哪个小标题（顺序跟着 lessons.js 的 CURIO）
const CURIO_SET = { melon: '动手试一试', goose: '我们的身体', spider: '动物', sunfl: '植物', thunder: '天气和太空', oilfire: '遇到危险怎么办', wall: '世界那么大' };
function learningGarden(after) {
  const d = S.derive();
  const done = [...new Set(d.lessons.map(l => l.cls).filter(Boolean).reverse())].map(lessonById).filter(Boolean);
  const result = l => {
    const u = d.math.units[l.unit];
    const { check, recall } = u || {};
    const t = { first: '独立答对', retry: '提示后改对', miss: '再练练' };
    return [u?.independent ? '独立过关' : u?.independent === false ? '提示后过关' : '已完成',
      check ? '换题' + t[check] : '', recall ? '隔天' + t[recall] : '', u?.due ? '该复习了' : ''].filter(Boolean).join(' · ');
  };
  openPage('我的学习花园', () => `<div class="ms-book">学过 ${done.length} 节 · 点一下可以再学</div>
    ${done.length ? done.map(l => `<button class="ms-guide ms-les" data-lesson="${l.id}"><img class="ms-les-pic" data-fill="cover" src="${thumb(l)}" alt=""><span><b>${esc(l.name)}</b><small>${result(l)}</small></span></button>`).join('') : '<p class="cl-zh">学完一节互动课，这里就会记下你的进步。</p>'}
    ${CURIO.map(l => (CURIO_SET[l.id] ? `<div class="ms-book">好奇屋 · ${CURIO_SET[l.id]}</div>` : '') + lessonRow(l)).join('')}`,
    (b, rd) => { if (b.dataset.lesson) { openLessonPage(b.dataset.lesson, () => { rd(); after?.(); }); return true; } return false; });
}
const lessonRow = l => {
  const step = progressOf(S.currentKid())[l.id];
  const done = lessonDone(l.id).length;
  return `<button class="ms-guide ms-les ${done ? 'done' : ''}" data-lesson="${l.id}"><img class="ms-les-pic" data-fill="cover" src="${thumb(l)}" alt="" draggable="false">
      <span><small>小节课 · 约 ${l.mins} 分钟${step ? ' · 继续第 ' + (step.i + 1) + ' 步' : done ? ' · 学过了' : ''}</small><b>${esc(l.name)}</b><em>${esc(l.sub)} ›</em></span></button>`;
};
// 「今天这一节」的大图：整张卡是一幅画。清楚的封面在右边，左边是同一张封面翻过去放大、模糊、染成深色铺底，标题写在上面；两张在衔接线上是同一处，看不出缝
//   每张封面两个数（图宽的百分之几）：[左边那个人到哪儿为止都藏住, 从哪儿起完全清楚]，第三个是底色（TINT，不写是草绿），挑封面里最显眼的那种颜色
//   加了新封面要配一行，不配的按 [30, 42]；看样子：node scripts/check-ui.mjs --shots --size=390x844,1180x820 today_field
const TINT = { g: '30, 102, 48', b: '18, 92, 140', n: '16, 50, 112', w: '136, 66, 22', p: '122, 52, 92', r: '138, 30, 50' }; // 草绿、天蓝、夜蓝、暖棕、晚霞紫、莓红
const HERO = {
  c_char: [23, 36, 'w'], c_idiom: [37, 47], c_look: [27, 36], c_measure: [31, 37], c_pair: [57, 65, 'b'], c_pinyin: [60, 66, 'b'], c_poem: [0, 9, 'n'], c_poly: [30, 40],
  c_word: [30, 42], e_abc: [41, 47], e_animal: [55, 60], e_body: [37, 42, 'b'], e_clothes: [25, 34, 'w'], e_color: [28, 37, 'b'], e_family: [47, 50, 'w'],
  e_food: [34, 40, 'w'], e_home: [43, 50, 'w'], e_nature: [36, 46], e_place: [49, 57, 'b'], e_school: [33, 39, 'w'], e_sport: [35, 40], e_time: [29, 35, 'b'],
  e_weather: [24, 31, 'b'], m_add: [42, 50], m_angle: [33, 38], m_big: [22, 30], m_chart: [21, 26], m_count: [29, 34, 'b'], m_decimal: [39, 44, 'w'],
  m_div: [34, 40, 'w'], m_fraction: [25, 32, 'r'], m_length: [26, 36], m_money: [40, 45], m_mul: [29, 34], m_shape: [33, 38, 'b'], m_time: [0, 5], m_weight: [24, 31],
  room: [30, 42, 'w'], poem_1: [20, 40, 'p'], q_compass: [15, 35, 'b'], unit_4a_1: [16, 25, 'b'], unit_4a_2: [0, 5], unit_4a_5: [28, 42, 'b'], unit_4a_6: [32, 38, 'w'],
  unit_4a_7: [27, 31], unit_4a_8: [20, 38, 'w'], unit_4b_1: [27, 32, 'w'], unit_4b_2: [30, 36, 'w'], unit_4b_3: [34, 42], unit_4b_4: [15, 30], unit_4b_5: [15, 28],
  unit_4b_6: [39, 47, 'w'], unit_4b_7: [0, 8, 'b'], unit_4b_8: [3, 16, 'w'], unit_4b_9: [24, 28, 'w'],
};
// w 清楚的那张多宽、r 往右挪出去多少（标题占左边 48%，清楚的画从那儿才开始）；j 衔接线在卡上的哪儿、k 底下那张放大多少才铺得满；j2、k2 是竖着的平板（那里画只有七成宽）
function heroFit(art) {
  const [e, a0, c = 'g'] = HERO[art.split('/').pop()] || [30, 42]; const a = Math.max(a0, e + 9); const m = (e + a) / 2; const o = (100 - m) / 100;
  const w = Math.min(100, Math.max(76, 52 / (1 - e / 100))); const r = Math.max(0, w - 52 - w * e / 100); const w2 = w * 0.72;
  const j = 100 - w * o + r; const j2 = 100 - w2 * o; const k = (x, q) => Math.max(1.22, x / (q * o) * 1.06).toFixed(2); const n = (x) => `${x.toFixed(1)}%`;
  return `style="--w: ${n(w)}; --r: ${n(-r)}; --e: ${e}%; --a: ${a}%; --m: ${m}%; --j: ${n(j)}; --k: ${k(j, w)}; --j2: ${n(j2)}; --k2: ${k(j2, w2)}; --c: ${TINT[c]}"`;
}
export const heroHtml = (l, tag = '今天这一节') => { const pic = (c) => `<img class="${c}" data-fill="cover" src="/sprites/${l.art}.webp" alt="" draggable="false">`;
  return `<button class="lb-c sh-wide sh-today" data-lesson="${l.id}" ${heroFit(l.art)}>${pic('td-bl')}<i class="td-tn"></i>${pic('lb-bg')}<span class="lb-t"><b class="${l.name.length > 6 ? 'ln' : ''}">${l.name}</b><small>${tag} · 约 ${l.mins} 分钟</small></span><em class="lb-tag">${l.sub} ›</em></button>`; };
function hallHtml() {
  if (!S.gradeNum()) return gradeAsk(); // 年级还没填：先问一次（以前没填就按四年级出题，一年级的孩子一上来全是四年级的题）
  const d = S.derive(); const m = d.math;
  const p = (k, cls, attrs, name, sub, tag) => posterHtml(cls, `${/^(review|sprint|wrong|arena|ask)$/.test(k) ? 'hall1' : 'study'}/hall_${k === 'boss' ? 'boss_n' : k}`, attrs, name, sub, tag);
  const sj = (k, cls) => { const u = nowUnit(k); return p(k, cls, `data-studysec="${k}"`, SUBJ_NAME[k], u ? esc(u.zh || '') || uName(u) : '去看看'); };
  const multi = S.rankKids().length > 1; const mb = S.mbossState();
  const mine = multi && d.lessons.find((l) => l.arena && l.week === S.arenaWeek(d.day));
  const bad = m.mistakes.length; const papers = d.papers.filter((x) => !x.done); // 家长传过卷子、还没补完的才有这张
  const progress = progressOf(S.currentKid());
  const tl = todayLesson(d, progress);
  const cu = CURIO.find(l => progress[l.id]) || CURIO[Math.floor(Date.parse(d.day) / 86400000) % CURIO.length];
  const stage = tl && progress[tl.id];
  const tag = tl && (stage ? `继续第 ${stage.i + 1} 步` : nowUnit(tl.subj)?.id === tl.unit ? '校内同步' : m.units[tl.unit]?.due ? '回顾难点' : '今天这一节');
  const learned = new Set(d.lessons.map(l => l.cls).filter(Boolean)).size;
  const current = nowUnit('math');
  const askOn = S.settings().askOn === true; // 拍题默认关着：关着时整张海报不出现
  return `<div class="lb sh-hall cw-hall ${!!papers.length !== askOn ? 'sh-pap' : ''}">
    <button class="gh-tip" data-rules="1">${stIc('rules', 'gh-tip-ic')}<span>${m.leftToday ? `<b>今天还剩 ${m.leftToday} 组有奖</b>过关一组：阳光、种子，还有 1 把学习钥匙` : '<b>今天的奖励领完了</b>还想学照样能学，记得更牢'}</span><em>›</em></button>
    ${tl ? heroHtml(tl, tag)
      : current ? posterHtml('sh-wide sh-warm', 'study/hall_math', `data-unit="${current.id}"`, uName(current), '今天学数学', '打开课本 ›') : ''}
    ${p('review', 'sh-half sh-warm', 'data-review="1"', '今日复习', m.reviewToday ? '今天做完啦' : m.due.length ? `${m.due.length} 个单元到期` : `${LESSON.reviewN} 题，拿阳光`)}
    ${posterHtml('sh-half sh-curio', cu.art, `data-lesson="${cu.id}"`, '好奇屋', cu.name + '？')}
    <div class="cw-subjects">${sj('math', 'cw-sub') }${sj('eng', 'cw-sub')}${sj('chn', 'cw-sub sh-warm')}</div>
    ${p('sprint', 'sh-half', 'data-sprint="1"', '口算', m.sprintBest ? `最好 ${m.sprintBest} 题` : '60 秒能对几题')}
    ${p('wrong', 'sh-half sh-net', 'data-wrong="1"', '错题本', bad ? `还有 ${bad} 道` : '一道都没有')}
    ${askOn ? p('ask', 'sh-wide sh-low sh-ask', 'data-ask="1"', '拍一道不会的题', '一步一步陪你做') : ''}
    ${papers.length ? posterHtml('sh-wide sh-low sh-warm sh-paper', 'study/hall_paper', 'data-papers="1"', '试卷错题', `还有 ${papers.reduce((a, x) => a + x.items.filter((i) => !i.back).length, 0)} 道没补上`) : ''}
    ${posterHtml(multi ? 'sh-half sh-w2' : 'sh-wide sh-low sh-w4', 'study/hall_chn_top', 'data-garden="1"', '学习花园', learned ? `已学 ${learned} 节 · 看进步` : '选好奇屋问题')}
    ${multi ? p('arena', 'sh-half sh-w2', 'data-arena="1"', '知识擂台', mine ? `这周答对 ${mine.correct}/${mine.total}` : '这周还没比') : ''}
    ${mb.open ? p('boss', 'sh-wide sh-low sh-boss', 'data-mboss="1"', '错题大王', mb.beaten ? '这周打倒啦' : `还剩 ${mb.left} 格血`) : ''}
  </div>`;
}
// 一科一页：顶上一张「正在学」，下面是上册、下册、以前的年级
function subjPage(k) {
  const m = S.derive().math; const p = LEARN ? studyPos(k) : null;
  const gift = `<button class="sp-star sh-gift" data-rules="1" aria-label="今天还有 ${m.leftToday} 组有奖励">${stIc('rules', 'sh-gift-ic')}×${m.leftToday}</button>`;
  const top = subTop(p ? `${CN_GRADE[p.grade - 1]}年级${SUBJ_NAME[k]}` : SUBJ_NAME[k], gift);
  const progress = progressOf(S.currentKid());
  const g = p.grade; const book = (b) => LEARN.unitsOf(k, g, b); const u = nowUnit(k);
  const older = [];
  for (let gg = g - 1; gg >= 1; gg--) for (const b of ['b', 'a']) { const l = LEARN.unitsOf(k, gg, b); if (l.length) older.push([`${CN_GRADE[gg - 1]}年级${b === 'a' ? '上' : '下'}册`, l]); }
  const now = u ? `<button class="lb-c sh-now" data-unit="${u.id}"><img class="lb-bg" data-fill="cover" src="/sprites/study/hall_${k === 'math' ? 'math' : `${k}_top`}.webp" alt="" draggable="false"><i class="lb-sh"></i><span class="lb-t"><small>正在学</small><b>${uName(u)}</b></span><em class="lb-tag">${m.units[u.id]?.total ? '接着学' : '开始学'} ›</em></button>` : '';
  const sec = (name, l) => `<div class="ms-book">${name}</div><div class="ms-list">${l.map((x) => unitRow(x, m, progress)).join('')}</div>`;
  return `${top}<div class="sh-sub">${now}
    ${(p.book === 'b' ? ['b', 'a'] : ['a', 'b']).map((b) => (book(b).length ? sec(`${CN_GRADE[g - 1]}年级${b === 'a' ? '上' : '下'}册`, book(b)) : '')).join('')}
    ${older.length ? `<button class="btn ghost block ms-oldbtn" data-oldtoggle="1">${showOld ? '收起 ▴' : `以前的年级（${older.length} 册）▾`}</button>
      ${showOld ? older.map(([n, l]) => sec(n, l)).join('') : ''}` : ''}</div>`;
}
// ---------- 学习做进玩法（2026-12-08 第 4 步）：兄弟知识擂台、错题大王 ----------
// 擂台题目：自己年级学过的三科，各出一些（教具、连线这种慢题不出）
async function arenaQs(n) {
  await loadLearn();
  const per = ['math', 'eng', 'chn'].map((sj) => learnedUnits(sj)).filter((l) => l.length);
  const out = [];
  for (let t = 0; out.length < n && t < n * 8 && per.length; t++) {
    const ids = per[t % per.length]; const recent = ids.slice(-Math.ceil(ids.length / 2));
    const q = LEARN.quickFrom(recent, 1)[0];
    if (q && !out.some((x) => x.q === q.q)) out.push(q);
  }
  if (out.length < n) out.push(...fallbackQuiz(n - out.length));
  return out.slice(0, n);
}
const mdTxt = (day, add = 0) => { const t = new Date(`${day}T12:00:00`); t.setDate(t.getDate() + add); return `${t.getMonth() + 1}/${t.getDate()}`; };
const boxImg = (box, open = false, cls = '') => `<img class="${cls}" src="/sprites/icons/chest_${box}_${!open ? 'closed' : box === 'wood' ? 'open' : 'open_v2'}.webp" alt="" draggable="false">`;
// 知识擂台（2026-12-26 第三版，和家庭榜同一套整屏领奖台）：比过的孩子按正确率上台，还没比的在草地上等。
//   宝箱按自己答对几题开（木 / 银 / 金），大家都能拿好箱子，冠军只多一顶王冠 —— 年级高的哥哥不会把奖全拿走
const ARENA_BG = 'arena'; // 露天课堂
function arenaHtml(week) {
  const me = S.currentKid(); const board = S.arenaBoard(week); const mine = board.find((r) => r.kid === me); const myBox = mine && arenaBox(mine.correct).box;
  const kids = S.rankKids(); const of = (r) => kids.find((k) => k.id === r.kid); const same = (a, b) => a !== b && a.rate === b.rate && a.streak === b.streak;
  const rows = [...board.filter(of).map((r) => ({ id: r.kid, name: of(r).nickname, avatar: of(r).avatar, n: r.correct + 1, show: `${r.correct} 题`, tie: board.some((x) => same(r, x)) })),
    ...kids.filter((k) => !board.some((r) => r.kid === k.id)).map((k) => ({ id: k.id, name: k.nickname, avatar: k.avatar, n: 0 }))];
  const boxes = ARENA.boxes.slice().reverse().map((b) => `<span class="pz-d ${myBox === b.box ? 'hot' : ''}">${boxImg(b.box, myBox === b.box)}<b>${b.name}</b><small>${myBox === b.box ? '你开的' : b.min ? `答对 ${b.min} 题` : '比完就有'}</small></span>`).join('');
  return podiumHtml({ sign: ['每人答 ' + ARENA.n + ' 题', `${mdTxt(week)} 到 ${mdTxt(week, 6)}，做自己年级的题`], rows, me, bg: ARENA_BG, boxes,
    tip: mine ? `这周你答对了 ${mine.correct} 题` : board.length ? `${esc(of(board[0])?.nickname || '')}答对 ${board[0].correct} 题，来比一比` : '还没有人上台，你先来', say: mine ? '下周一再来' : '答对越多，宝箱越好',
    go: mine ? '' : '<button class="btn sun" data-arenago="1">开始比</button>' });
}
function openArena(after) {
  const week = S.arenaWeek(S.derive().day);
  const pg = openPage('兄弟知识擂台', () => arenaHtml(week), (b) => {
    if (!b.dataset.arenago) return false;
    sfx.tap(); pg.m.close(); startArena(week, after); return true;
  }, { full: true });
}
async function startArena(week, after) {
  const qs = await arenaQs(ARENA.n);
  runQuiz(qs, {
    title: '知识擂台',
    onDone: (res) => {
      // 中途关掉：答了 3 题以上算这周比过了（不让不顺手就重开），不到 3 题不算
      if (res.answered.length < (res.quit ? 3 : 1)) { if (res.quit) toast('没比完，这次不算'); return; }
      let run = 0; let best = 0; for (const a of res.answered) { run = a.ok ? run + 1 : 0; best = Math.max(best, run); }
      const ru = {}; for (const a of res.answered) { if (!/^[ce]?\d[ab]\d+$/.test(a.q.unit || '')) continue; const x = (ru[a.q.unit] ||= [0, 0]); x[1]++; if (a.ok) x[0]++; }
      S.recordGameQuiz({ src: 'arena', ru, wrong: res.wrong });
      try { S.recordArena({ correct: res.correct, total: ARENA.n, streak: best }); } catch (err) { toast(err.message); return; }
      arenaChest(res.correct, after);
    },
  });
}
// 擂台成绩 → 开宝箱（和派遣回来开箱同一套：关着的箱子抖 → 点「打开宝箱」→ 弹开、转光、东西一格格落下）
function arenaChest(correct, after) {
  const bx = arenaBox(correct);
  const m = modal(`${woodFrame()}<div class="exr">
    ${ribbonTitle(`答对 ${correct} / ${ARENA.n}`)}
    <div class="exr-stage"><img class="exr-rays" src="/sprites/cards/aw_burst_light_v2.webp" alt="" draggable="false">${boxImg(bx.box, false, 'exr-chest shake')}</div>
    <div class="exr-hint">拿到一个${bx.name}，打开看看</div>
    ${artBtn('yellow', '打开宝箱', 'data-a="open"')}
  </div>`, { dismissible: false, className: 'art-panel exr-modal' });
  m.el.addEventListener('click', (ev) => {
    const b = ev.target.closest('button[data-a]'); if (!b) return;
    if (b.dataset.a === 'ok') { m.close(); after?.(); openArena(after); return; }
    if (b.dataset.a !== 'open') return;
    const tone = bx.box === 'gold' ? 'gold' : bx.box === 'silver' ? 'big' : '';
    if (tone) { sfx.levelup?.(); setTimeout(() => sfx.win(), 500); confetti(tone === 'gold' ? 60 : 36); } else sfx.win();
    const slots = [
      { art: seedSvg(SUBJ_SEED.math, 32), name: '种子', n: bx.seeds },
      { art: uiIcon('puzzle', 32), name: '万能碎片', n: bx.wild, cls: tone === 'gold' ? 'gold' : '' },
    ];
    let t = 0.35;
    m.el.innerHTML = `${woodFrame()}<div class="exr opened ${tone}">
      ${ribbonTitle(bx.box === 'gold' ? '金宝箱！' : bx.box === 'silver' ? '银宝箱！' : '打开啦')}
      <div class="exr-stage"><img class="exr-rays spin" src="/sprites/cards/aw_burst_light_v2.webp" alt="" draggable="false">${boxImg(bx.box, true, 'exr-chest pop')}</div>
      <div class="exr-grid">${slots.map((it) => `<span class="exr-slot ${it.cls || ''}" style="--d:${(t += 0.16).toFixed(2)}s"><img class="exr-slot-bg" src="/sprites/ui/bag_slot_v2.webp" alt="" draggable="false">
        <span class="exr-slot-art">${it.art}</span><b class="exr-n">+${it.n}</b><small>${esc(it.name)}</small></span>`).join('')}</div>
      ${bx.box !== 'gold' ? `<div class="exr-hint">下周答对 ${ARENA.boxes[ARENA.boxes.indexOf(bx) - 1].min} 题就是${ARENA.boxes[ARENA.boxes.indexOf(bx) - 1].name}</div>` : ''}
      ${artBtn('green', '收下', 'data-a="ok"')}
    </div>`;
  });
}
// 错题大王：拿错题本里的题（今天没改对过的优先），血剩几格出几题（最少 3 题）；答对一题打掉一格，也算错题改对一次
function openMBoss(after) {
  const st = S.mbossState();
  if (st.beaten) { toast('这周的错题大王已经被你打倒了！'); return; }
  const all = S.derive().math.mistakes;
  const list = [...all.filter((w) => !w.fixedToday), ...all.filter((w) => w.fixedToday)].slice(0, Math.max(3, Math.min(st.left, 6)));
  const m = modal(`<div class="ms-mboss"><img class="ms-mb-img" src="${ownArt('/sprites/zombies/boss_giant.webp')}" alt="" draggable="false">
      <b>错题大王</b><i class="ms-hp big"><em style="width:${Math.round((st.left / st.hp) * 100)}%"></em></i><small>血 ${st.left} / ${st.hp}：这周你做错的题变成了它的血</small>
      <p>每答对一道错题，打掉它 1 格血。周六、周日都能打，打倒有万能碎片 ×${MBOSS.wild}。</p>
      ${list.length ? `<button class="btn big block sun" data-a="go">开打（${list.length} 题）</button>` : '<p class="muted">错题都改完了！大王没血了</p>'}</div>`, { close: true, className: 'ms-mboss-modal' });
  m.el.addEventListener('click', (e) => {
    const b = e.target.closest('button[data-a="go"]'); if (!b) return;
    m.close();
    runQuiz(list.map((w) => ({ ...w })), {
      title: '打错题大王',
      onDone: (res) => {
        if (!res.answered.length) return;
        res.rightIds.forEach((id) => S.fixMistake(id));
        if (res.wrong.length) S.recordGameQuiz({ src: 'mboss', wrong: res.wrong });
        const win = S.hitMBoss(res.correct);
        const now = S.mbossState();
        if (win) { sfx.win(); modal(`<div class="ms-result">${owl('happy', 'ms-result-owl')}<b>打倒错题大王！</b><div class="ms-got"><span class="hot">${uiIcon('puzzle', 22)}<b>+${MBOSS.wild}</b></span><span>${seedSvg(SUBJ_SEED.math, 22)}<b>+${MBOSS.seeds}</b></span></div><small>这周的错都变成你会的了</small></div>`, { close: true, className: 'ms-result-modal' }); } else toast(res.correct ? `打掉 ${res.correct} 格！大王还剩 ${now.left} 格血` : '没打中，看看解析再来');
        after?.();
      },
    });
  });
}

// 奖励规则（点三科页面右上角的礼物）：一行一条，图标 + 短句
function openRules() {
  const d = S.derive();
  const seed = SUBJ_SEED[subj];
  const row = (ic, t, v) => `<div class="ms-rule"><span class="ms-rule-ic">${ic}</span><b>${t}</b><em>${v}</em></div>`;
  const m = modal(`<div class="bm-head"><h3>课堂奖励</h3></div>
    <p class="ms-rule-top">每天前 ${LESSON.perDay} 组、答对 ${LESSON.pass} 题以上有奖 · 今天还剩 <b>${d.math.leftToday}</b> 组</p>
    ${row(sunSvg(26), '阳光', `${LESSON.base} + 每题 ${LESSON.perRight}`)}
    ${row(sparkIc(26), '灵感', `答对 3 / 4 / 5 题：${LESSON.insp[3]} / ${LESSON.insp[4]} / ${LESSON.insp[5]} 点`)}
    ${row(seedSvg(seed, 26), `${PLANTS[seed].name}种子`, `过关 ${LESSON.seedPass} 颗 · 全对 ${LESSON.seedPerfect} 颗`)}
    ${row(artIcon('ui_key_study', 'key', 26), '学习钥匙', '一组 1 把，地下城、棋局用')}
    ${row(uiIcon('puzzle', 26), '万能碎片', `单元第一次 3 星：${LESSON.starWild} 个`)}
    <p class="muted ms-rule-foot">灵感、种子拿去实验室；万能碎片给卡牌升级。今日复习每天一次，也给阳光和灵感。</p>
    <button class="btn ghost block sh-medals" data-a="medals">${uiIcon('medal', 20)} 课堂勋章 ${MATH_BADGES.filter((b) => d.badges.includes(b.key)).length}/${MATH_BADGES.length}</button>`, { close: true, className: 'ms-rules' });
  m.el.addEventListener('click', (e) => { if (e.target.closest('[data-a="medals"]')) { m.close(); sfx.tap(); openBadges(); } });
}
// 课堂勋章（「课堂奖励」里点开）：全部列出来，没拿到的写进度
function openBadges() {
  const d = S.derive();
  modal(`<div class="bm-head"><h3>课堂勋章</h3></div>
    <div class="ms-bgrid">${MATH_BADGES.map((b) => {
      const on = d.badges.includes(b.key); const [cur, goal] = b.goal(d.stats);
      return `<div class="ms-bd ${on ? 'on' : ''}">${medalSvg(b, on, 54)}<b>${esc(b.name)}</b><small>${on ? '已拿到' : `${Math.min(cur, goal)}/${goal}`}</small><i>${esc(b.desc)}</i></div>`;
    }).join('')}</div>`, { close: true, wide: true, className: 'ms-badges-modal' });
}
function classClick(b, rd) {
  if (b.dataset.setgrade) { S.setProfile({ grade: `${CN_GRADE[Number(b.dataset.setgrade) - 1]}年级` }); sfx.tap(); toast('好的，按这个年级出题'); rd(); return true; }
  if (b.dataset.arena) { sfx.tap(); openArena(rd); return true; }
  if (b.dataset.garden) { sfx.tap(); learningGarden(rd); return true; }
  if (b.dataset.mboss) { sfx.tap(); openMBoss(rd); return true; }
  if (b.dataset.oldtoggle) { showOld = !showOld; sfx.tap(); rd(); return true; }
  if (b.dataset.unit) { sfx.tap(); openUnit(b.dataset.unit, rd); return true; }
  if (b.dataset.lesson) { sfx.tap(); openLessonPage(b.dataset.lesson, rd); return true; }
  if (b.dataset.wrong) { sfx.tap(); openMistakes(rd); return true; }
  if (b.dataset.ask) { sfx.tap(); askPage(rd); return true; }
  if (b.dataset.papers) { sfx.tap(); openPapers((id) => LEARN?.unitById(id), resultModal, rd); return true; }
  if (b.dataset.review) { sfx.tap(); openReview(rd); return true; }
  if (b.dataset.sprint) { sfx.tap(); openSprintGame(rd); return true; }
  if (b.dataset.rules) { sfx.tap(); openRules(); return true; }
  return false;
}
// 底部菜单「课堂」那一页；家长关掉了就说关了
export function studyTabHtml() {
  if (S.mathOn()) return studySec ? subjPage(studySec) : `<div class="ms-tab">${hallHtml()}</div>`;
  // 家长没关、只是档案里没填年级：先问年级（选了以后课堂就开了）
  if (S.settings().mathClass !== false && !S.gradeNum()) {
    return `<div class="ms-tab">${gradeAsk()}</div>`;
  }
  return `<div class="ms-wait">${owl('idle', 'ms-wait-owl')}
    <b>课堂现在关着</b><small>想学的话，请爸爸妈妈在家长中心 →「规则」里打开</small></div>`;
}
export const onStudyClick = (b, rerender) => classClick(b, rerender);

// 家长中心：设置一个孩子每一科学到哪个单元（不设就按年级和日期估）
export async function openStudyAt(kid, scope) {
  await loadLearn();
  const at = { ...(S.settings(kid).studyAt || {}) };
  const m = modal('', { close: true, wide: true, className: 'pc-studyat' });
  const draw = () => {
    m.el.innerHTML = `<div class="bm-head"><h3>${esc(S.kidName(kid))}学到哪了</h3></div>
      <p class="muted">知识护盾、对战答题只从学过的单元出题。不设就按档案年级和日期估。</p>
      ${['math', 'eng', 'chn'].map((k) => {
        const p = studyPos(k, kid);
        const opts = LEARN.SUBJECTS.find((s) => s.key === k).units.filter((u) => Math.abs(LEARN.gradeOf(u) - kidGrade(kid)) <= 1)
          .sort((a, b) => a.id.localeCompare(b.id));
        return `<label class="pc-sa-row"><b>${SUBJ_NAME[k]}</b><select data-sa="${k}"><option value="">自动（现在估到：${CN_GRADE[p.grade - 1]}年级${p.book === 'a' ? '上' : '下'}册第 ${p.n} 单元）</option>
          ${opts.map((u) => `<option value="${u.id}" ${at[k] === u.id ? 'selected' : ''}>${CN_GRADE[LEARN.gradeOf(u) - 1]}年级${u.book}册 · ${esc(u.name)}</option>`).join('')}</select></label>`;
      }).join('')}
      <button class="btn block" data-sasave="1">保存</button>`;
  };
  draw();
  m.el.addEventListener('click', (e) => {
    const b = e.target.closest('button[data-sasave]');
    if (!b) return;
    m.el.querySelectorAll('select[data-sa]').forEach((sel) => { if (sel.value) at[sel.dataset.sa] = sel.value; else delete at[sel.dataset.sa]; });
    S.setScopedSettings(scope, { studyAt: at });
    sfx.tap(); toast('已保存'); m.close();
  });
}

// 一个单元：封面 + 难点卡（有的话）+ 知识卡（英语是单词表、语文是古诗 / 词语）+ 开始练习
const unitOfAny = (id) => LEARN?.unitById(id) || null;
function knowHtml(u, expanded = false) {
  // 自然拼读：一组发音一张卡，点单词听读音
  if (u.groups) return u.groups.map((g) => `<div class="ms-card"><div class="ms-ct">${uiIcon('sound', 22)} ${esc(g[1])}</div><div class="lq-words">${g[2].map(([e, z]) => `<button class="lq-word" data-say="${voiceOf(e)}"><b>${esc(e)}</b><small>${esc(z)}</small></button>`).join('')}</div></div>`).join('');
  if (u.words && u.words[0] && u.words[0].length === 2 && /[a-z]/i.test(u.words[0][0])) {
    return `<div class="ms-card"><div class="ms-ct">${uiIcon('mail', 22)} 单词</div><div class="lq-words">${(expanded ? u.words : u.words.slice(0, 4)).map(([e, z]) => `<button class="lq-word" data-say="${voiceOf(e)}"><b>${esc(e)}</b><small>${esc(z)}</small></button>`).join('')}</div></div>
      ${u.sents?.length ? `<div class="ms-card"><div class="ms-ct">${uiIcon('sound', 22)} 句子</div>${u.sents.map(([e, z]) => `<button class="lq-sent" data-say="${voiceOf(e)}"><b>${esc(e)}</b><small>${esc(z)}</small></button>`).join('')}</div>` : ''}`;
  }
  if (u.poems) return u.poems.map((p) => `<div class="ms-card lq-poem"><b>${esc(p.t)}</b><small>${p.d === '汉' || p.d === '北朝' ? esc(p.a) : `${esc(p.d)} · ${esc(p.a)}`}</small><p>${p.l.map(esc).join('<br>')}</p></div>`).join('');
  if (u.words) return `<div class="ms-card"><div class="ms-ct">${uiIcon('book', 22)} 词语</div><div class="lq-cwords">${u.words.map(([w, py]) => `<span><small>${esc(py)}</small><b>${esc(w)}</b></span>`).join('')}</div></div>`;
  // 生字：一格一个字（拼音在上，词在下）；专项：一格一条（反义词对、多音字、成语……）
  // 2026-12-08：一、二年级的生字点一下读出来（「天，天空的天」）
  if (u.chars) {
    const say = LEARN.gradeOf(u) <= 2;
    return `<div class="ms-card"><div class="ms-ct">${uiIcon('pencil', 22)} 生字${say ? '<small>点一下听读音</small>' : ''}</div><div class="lq-chars">${u.chars.map(([c, py, ws]) => (say
      ? `<button class="lq-char" data-zsay="${esc(`${c}，${ws[0]}的${c}`)}"><small>${esc(py)}</small><b>${esc(c)}</b><i>${esc(ws[0])}</i></button>`
      : `<span><small>${esc(py)}</small><b>${esc(c)}</b><i>${esc(ws[0])}</i></span>`)).join('')}</div></div>`;
  }
  if (u.chips) return `<div class="ms-card"><div class="ms-ct">${uiIcon(u.icon || 'book', 22)} ${esc(u.points[0])}</div><div class="lq-chips">${(expanded ? u.chips : u.chips.slice(0, 4)).map((x) => `<span>${esc(x)}</span>`).join('')}</div></div>`;
  // 知识卡：一次只看一条，点卡片翻下一条（一屏一句，低年级也读得完）
  const n = u.points.length; const i = ((kp % n) + n) % n;
  // 低年级：知识卡旁边一个小喇叭，读这一条
  const say = kidGrade() <= 2 && canZh(u.points[i]) ? `<button class="ms-ksay" data-zsay="${esc(u.points[i])}" aria-label="读一读">${SAY_IMG}</button>` : '';
  return `<div class="ms-kwrap">${say}<button class="ms-card ms-kcard" data-kp="1"><img class="ms-ktape" src="/sprites/ui/kc_tape.webp" alt="" draggable="false"><span class="ms-ct">${artIcon('ui_math_star', 'star', 26)} 知识卡<small>${i + 1}/${n}</small></span>
    <span class="ms-kp">${esc(u.points[i])}</span>
    <span class="ms-kdots">${u.points.map((_, j) => `<i class="${j === i ? 'on' : ''}"></i>`).join('')}<em>${i < n - 1 ? '下一条 ›' : '从头看'}</em></span></button></div>`;
}
let kp = 0; // 知识卡看到第几条
const voiceOf = (text) => `/sprites/voice/en/${String(text).toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_|_$/g, '').slice(0, 60)}.m4a`;
export function openUnit(id, after) {
  const u = unitOfAny(id);
  if (!u) { toast('这个单元还没加载出来'); return; }
  const subjName = id[0] === 'e' ? '英语' : id[0] === 'c' ? '语文' : '数学';
  kp = 0; let expanded = false;
  const count = u.chips?.length || (/[a-z]/i.test(u.words?.[0]?.[0] || "") ? u.words.length : 0);
  openPage(`${u.n && !/^Unit /.test(u.name) ? `${u.n}. ` : ''}${u.name.replace(/^Unit \d+\s+/, '')}`, () => {
    const learned = S.derive().math.guides.has(u.id);
    return `<img class="ms-banner" data-fill="cover" src="${coverOf(u)}" alt="" draggable="false">
    ${lessonsOf(u.id).map(lessonRow).join('')}
    ${u.steps ? `<button class="ms-guide ${learned ? 'done' : ''}" data-guide="1">${owl(learned ? 'happy' : 'explain', 'ms-guide-owl')}
      <span><small>${uiIcon('spark', 16)} 难点讲解${learned ? ' · 已学会' : ''}</small><b>${esc(u.steps.title)}</b><em>${learned ? '再学一遍 ›' : '一步步学 ›'}</em></span></button>` : ''}
    ${knowHtml(u, expanded)}
    ${count > 4 ? `<button class="btn ghost block" data-expand-list="1">${expanded ? '收起词表' : `查看全部 ${count} 项`}</button>` : ''}`;
  }, (b, rd) => {
    if (b.dataset.say) { playVoice(b.dataset.say); return true; }
    if (b.dataset.zsay) { zhSay(b.dataset.zsay); return true; }
    if (b.dataset.expandList) { expanded = !expanded; rd(); return true; }
    if (b.dataset.kp) { kp++; sfx.tap(); rd(); return true; }
    if (b.dataset.lesson) { sfx.tap(); openLessonPage(b.dataset.lesson, () => { rd(); after?.(); }); return true; }
    if (b.dataset.guide) { sfx.tap(); openGuide(u, () => { rd(); after?.(); }); return true; }
    if (b.dataset.goPractice) { sfx.tap(); startPractice({ ...u, subjName }, () => { rd(); after?.(); }); return true; }
    return false;
  }, { foot: () => '<button class="btn big block sun" data-go-practice="1">开始练习（5 题）</button>' });
}
// 练一组：按这个单元的水平出题（level 1 多出难题，-1 多出基础题），答错的末尾再来同类题；没过关可以直接再练一次
function startPractice(u, after) {
  const level = S.derive().math.units[u.id]?.level || 0;
  const qs = LEARN.makeSet(u.id, 5, { level });
  // 英语单元名太长（Unit 1 My classroom），答题框标题只放「Unit 1」，单元名做小字
  const title = u.name.replace(/^(Unit \d+)\s+(.+)$/, '$1：$2');
  runQuiz(qs, { title, again: true, onDone: (res) => finishLesson(u, res, after) });
}
// 正在学的单元：进度上的这一个和前一个（阳光 ×1.5，鼓励学新的，不鼓励刷早就会的）
function isHot(u) {
  const p = studyPos(u.subject || subjOf(u.id));
  return LEARN.gradeOf(u) === p.grade && LEARN.bookOf(u) === p.book && (u.n === p.n || u.n === p.n - 1);
}
const subjOf = (id) => (id[0] === 'e' ? 'eng' : id[0] === 'c' ? 'chn' : 'math');

// 难点讲解（互动）：数数博士一条条说，讲完关键的一步再问「你来试试」，答对了再往下讲；
// 2026-12-08：以前是先问后讲（还没讲就问，答错说「看看上面我讲的」，上面什么都没有），改成先讲这一步、再问这一步
// 有教具示意图的步骤（learn/tools.js 的 GUIDE_TOOL）配一张图；答错先把这一步再说一遍
// 底下只有一个按钮：继续 / 选答案 / 我学会了
function openGuide(u, done) {
  const shuffle = (a) => a.map((x) => [Math.random(), x]).sort((p, q) => p[0] - q[0]).map((p) => p[1]);
  const asks = (LEARN.GUIDE_ASK[u.id] || []).map((a) => ({ ...a, ans: a.opts[0], opts: shuffle(a.opts), done: false, wrong: [] }));
  const items = u.steps.items;
  const tools = LEARN.GUIDE_TOOL?.[u.id] || {};
  const log = []; // { who: 'owl' | 'kid', html, cls }
  let shown = 0; let asking = null; let finished = false; let mood = 'explain'; let fresh = 0;
  const say = (html, cls = '') => { log.push({ who: 'owl', html, cls }); fresh++; };
  const next = () => {
    // 刚讲完的那一步有问题：先问
    const ask = asks.find((a) => a.at < shown && !a.done);
    if (ask) { asking = ask; mood = 'think'; say(`<b>你来试试</b>${esc(ask.q)}`, 'ask'); return; }
    if (shown >= items.length) { finished = true; mood = 'happy'; say('讲完啦！这道难点你已经会了，去练一练吧。', 'end'); return; }
    mood = 'explain';
    const tl = tools[shown] && LEARN.toolDemo ? `<div class="mg-tool">${LEARN.toolDemo(...tools[shown])}</div>` : '';
    const at0 = shown; say(`<i>第 ${shown + 1} 步</i>${esc(items[shown])}${tl}`);
    if (kidGrade() <= 2) setTimeout(() => zhSay(items[Math.min(at0, items.length - 1)]), 350); // 低年级：讲到哪一步读哪一步
    shown++;
  };
  say(`今天我们来学：<b>${esc(u.steps.title)}</b>`, 'title');
  next();
  const { m } = openPage(`难点 · ${u.n}. ${esc(u.name)}`, () => {
    const newFrom = log.length - fresh; fresh = 0;
    return `<div class="mg-head">${owl(mood, 'mg-owl')}<div><b>${esc(u.steps.title)}</b>
        <span class="mg-dots">${items.map((_, i) => `<i class="${i < shown ? 'on' : ''}"></i>`).join('')}</span></div></div>
      <div class="mg-chat">${log.map((x, i) => `<div class="mg-msg ${x.who} ${x.cls} ${i >= newFrom ? 'new' : ''}">${x.who === 'owl' ? owl('idle', 'mg-av') : ''}<div class="mg-bub">${x.html}</div></div>`).join('')}</div>`;
  }, (b, rd) => {
    const scroll = () => { rd(); const body = m.el.querySelector('.cp-body'); if (body) body.scrollTop = 99999; };
    if (b.dataset.gnext) { sfx.tap(); next(); scroll(); return true; }
    if (b.dataset.gopt != null && asking) {
      const pick = asking.opts[Number(b.dataset.gopt)];
      log.push({ who: 'kid', html: esc(pick), cls: pick === asking.ans ? 'ok' : 'no' }); fresh++;
      if (pick === asking.ans) {
        sfx.coin?.(); mood = 'happy'; asking.done = true; asking = null;
        say(['答对了！', '真棒，就是这样！', '没错！'][Math.floor(Math.random() * 3)], 'ok');
        next();
      } else {
        sfx.wrong?.(); mood = 'think'; asking.wrong.push(pick);
        const at = Math.min(items.length - 1, asking.at);
        say(`再想想～我再说一遍第 ${at + 1} 步：${esc(items[at])}`, 'no');
      }
      scroll(); return true;
    }
    if (b.dataset.gdone) {
      const ev = S.recordGuide(u.id, u.steps.title);
      sfx.win();
      toast(ev ? '学会了一个难点！' : '又复习了一遍，记得更牢了', ev ? 'badge' : undefined);
      m.close(); done?.(); return true;
    }
    return false;
  }, {
    // 按钮放在页脚、不垫底色：以前钉在聊天上面，要垫一块米色挡字，在信纸背景上看着像一块白板（12-27）
    footCls: 'mg-foot',
    foot: () => `${asking ? `<div class="mg-opts">${asking.opts.map((o, i) => `<button class="mg-opt ${asking.wrong.includes(o) ? 'no' : ''}" data-gopt="${i}" ${asking.wrong.includes(o) ? 'disabled' : ''}>${esc(o)}</button>`).join('')}</div>`
        : finished ? '<button class="btn big block sun" data-gdone="1">我学会了！</button>' : '<button class="btn big block" data-gnext="1">继续 ›</button>'}`,
  });
}

// 2026-12-08：排序、连线、教具题也进错题本（store.js 的 clipWrong 把它们的参数一起存下）
const basicQ = (w) => !!w.type;
const CHEER = ['没关系，错的题就是要学的地方。', '每错一题，就离学会近一步！', '数数博士也是这样一点点学会的。', '再练一次，你会比刚才更厉害。'];
// 练完一组：记下来，弹结果（星级 + 这次拿到的东西：阳光、灵感、种子、万能碎片）
// 没过关：一句鼓励 +「再练一次」+「看讲解」（有难点讲解的单元）；过关了也能再练
function resultModal(res, ev, { after, note = '', title = '', retry = null, guide = null, was = null, say } = {}) {
  const st = starsOf(res.correct);
  const seeds = Object.entries(ev.seeds || {});
  const got = [
    ev.sun ? `<span>${sunSvg(22)}<b>+${ev.sun}</b></span>` : '',
    ev.insp ? `<span>${sparkIc(22)}<b>+${ev.insp}</b></span>` : '',
    ...seeds.map(([k, n]) => `<span>${seedSvg(k, 22)}<b>+${n}</b></span>`),
    ev.wild ? `<span class="hot">${uiIcon('puzzle', 22)}<b>+${ev.wild}</b></span>` : '',
  ].filter(Boolean).join('');
  const fail = !title && res.correct < LESSON.pass;
  const lines = [
    say || '',
    ev.wild ? '第一次 3 星！万能碎片到手' : '',
    ev.hot ? '正在学的单元，阳光 ×1.5' : '',
    ev.repeat ? '今天这个单元领过奖了，这次减半' : '',
    res.retryRight ? `又自己改对了 ${res.retryRight} 道` : '',
    res.bonusRight ? `加练的同类题对了 ${res.bonusRight} 道` : '',
    res.wrong.some(basicQ) ? `${res.wrong.filter(basicQ).length} 道进了错题本，在两天里各做对一次就划掉` : '',
  ].filter(Boolean);
  const m = modal(`<div class="ms-result ${fail ? 'fail' : ''}">
      ${owl(st ? 'happy' : 'think', 'ms-result-owl')}
      <div class="ms-rstars">${starTxt(st, 44)}</div>
      <b>${title || `答对 ${res.correct} / ${res.total}`}</b>
      ${fail ? `<p class="ms-cheer">${CHEER[Math.floor(Math.random() * CHEER.length)]}</p>` : ''}
      ${got ? `<div class="ms-got">${got}</div>` : `<p>${res.correct >= LESSON.pass ? note || '今天的奖励领完了，这组是多练的' : title ? '算对 9 题以上才有奖励' : `答对 ${LESSON.pass} 题就有奖励`}</p>`}
      ${was ? gainHtml(was) : ''}
      ${lines.length ? `<small>${lines.join('<br>')}</small>` : ''}
      <div class="ms-rbtns">
        ${fail && retry ? '<button class="btn block sun" data-a="retry">再练一次</button>' : ''}
        ${fail && guide ? '<button class="btn block" data-a="guide">去看难点讲解</button>' : ''}
        <button class="btn block ${fail ? 'ghost' : ''}" data-a="ok">${fail ? '先休息一下' : '好的'}</button>
        ${!fail && retry && st < 3 ? '<button class="btn block ghost" data-a="retry">再练一组</button>' : ''}
      </div></div>`, { dismissible: false, className: 'ms-result-modal' });
  if (ev.sun || ev.wild) sfx.win(); else sfx.tap();
  m.el.querySelector('[data-a="ok"]').onclick = () => { m.close(); after?.(); };
  const r = m.el.querySelector('[data-a="retry"]'); if (r) r.onclick = () => { m.close(); retry(); };
  const g = m.el.querySelector('[data-a="guide"]'); if (g) g.onclick = () => { m.close(); guide(); };
}
function finishLesson(u, res, after) {
  if (res.quit) return; // 中途关掉：不记
  const was = worth();
  const ev = S.recordLesson({ unit: u.id, name: u.name, subj: u.subjName, correct: res.correct, total: res.total, wrong: res.wrong.filter(basicQ), hot: isHot(u) });
  resultModal(res, ev, { after, was, retry: () => startPractice(u, after), guide: u.steps ? () => openGuide(u, after) : null });
}

// 口算冲刺（learn/sprint.js）：60 秒限时口算，算完弹结果
function openSprintGame(after) {
  if (!LEARN) return;
  LEARN.openSprint(kidGrade(), (r) => {
    if (!r) { after?.(); return; }
    resultModal({ correct: r.ev.correct, total: 5, wrong: [] }, r.ev, { after, title: `${r.record ? '新纪录！' : ''}60 秒算对 ${r.right} 题`, note: '今天的奖励领完了，这次是多练的' });
  });
}

export async function openReview(after) {
  try { await withLoad('study', loadLearn, { quiet: true }); } catch { return; }
  const kid = S.currentKid();
  const courses = await require.async('./courses.js').catch(() => null);
  if (kid !== S.currentKid()) return;
  const qs = mixSet(LESSON.reviewN, courses);
  runQuiz(qs, {
    title: '今日复习', again: true,
    onDone: (res) => {
      res.rightIds.forEach((id) => S.fixMistake(id)); // 错题本里的做对了：划掉
      if (res.quit) { after?.(); return; }
      const ru = {};
      const recall = {};
      // wrong 保存的是副本。只用正题的首次作答，提示后改对、加练都不算首答正确。
      for (const { q, ok, retried } of res.answered) {
        if (q.delayed && !q.id) recall[q.transfer] = ok ? 'first' : retried ? 'retry' : 'miss';
        if (!q.unit || q.unit === 'review') continue;
        const x = (ru[q.unit] ||= [0, 0]); x[1]++; if (ok) x[0]++;
      }
      const was = worth();
      const ev = S.recordReview({ recall, correct: res.correct, total: res.total, wrong: res.wrong.filter(basicQ), ru }); // 本来就在错题本里的，store 记成「又错了」，不重复进本
      resultModal(res, ev, { after, was, note: '今天复习过了，这次是多练的' });
    },
  });
}

// 错题本：没改对的一道道再做。2026-12-08 起要在两个不同的日子各做对一次才划掉；今天已经对过一次的排到最后
export function openMistakes(after) {
  const all = S.derive().math.mistakes;
  const list = [...all.filter((w) => !w.fixedToday), ...all.filter((w) => w.fixedToday)].slice(0, 5);
  if (!list.length) { toast('错题都改对啦！'); return; }
  runQuiz(list.map((w) => ({ ...w })), {
    title: '错题本',
    onDone: (res) => {
      if (res.quit && !res.rightIds.length && !res.wrong.length) return;
      res.rightIds.forEach((id) => S.fixMistake(id));
      if (res.wrong.length) S.recordGameQuiz({ src: 'book', wrong: res.wrong }); // 又错了：隔天两次的进度清零
      const left = S.derive().math.mistakes;
      const gone = res.rightIds.filter((id) => !left.some((w) => w.id === id)).length;
      const half = res.rightIds.length - gone;
      toast(gone ? `划掉了 ${gone} 道！${half ? `还有 ${half} 道明天再对一次就划掉` : ''}` : half ? `改对了 ${half} 道，明天再对一次就划掉` : '还没改对，看看解析再试');
      after?.();
    },
  });
}
