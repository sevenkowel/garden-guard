// ⚠️ 自动生成：从 public/js 复制过来，不要在这里改。改 public/js 里的原文件，再运行 scripts/sync-core.sh
import { window, Image, Event } from '../dom/globals.js';
// 课堂（2.0 D 组，2026-12-02 扩成数学 / 英语 / 语文 1～5 年级）：单元列表 → 知识卡（+ 难点分步讲解）→ 练 5 题 → 结算；做错的进错题本
// 四年级数学也在 learn/（math4.js，2026-12-03 挪进分包）；小程序里 learn/ 是分包，按需加载
// 记录在 store.js（recordLesson / fixMistake / recordQuiz）
// 判对错：填数题按数值比（差一点点算对），别的按字面比
export function checkAnswer(q, input) {
  if (q.type === 'num') { const v = Number(String(input).trim()); return Number.isFinite(v) && Math.abs(v - q.a) < 1e-6; }
  return String(input) === String(q.a);
}
// 课本没加载出来（没网、分包没下好）时垫底的题：简单的乘法口算，护盾 / 对战答题不至于卡住
const fallbackQuiz = (n) => Array.from({ length: n }, () => { const a = 2 + Math.floor(Math.random() * 8); const b = 2 + Math.floor(Math.random() * 8); return { q: `${a} × ${b} = ？`, type: 'num', a: a * b, why: `${a} × ${b} = ${a * b}` }; });
import * as S from './store.js';
import { modal, toast, esc, go, confirmBox } from './app.js';
import { enter } from './playtime.js';
import { sfx } from './sound.js';
import { LESSON } from './data.js';
import { withLoad, loadBlock, waitImgs } from './loading.js';
import { playVoice, playVoiceSeq, speakText, canSpeak, storageGet, storageSet, rectNow } from './platform.js';

export const mathOn = (kid) => S.mathOn(kid);
// 图：/sprites/study/ 数数博士（猫头鹰老师，4 个动作）；四年级数学每个单元一张封面 unit_4a_1…，
// 别的单元按主题共用一张封面 cover/<m_|e_|c_>*.webp（2026-12-03 round10，规则从上往下第一个对上的算数）
const owl = (pose, cls = 'ms-owl') => `<img class="${cls}" src="/sprites/study/owl_teacher_${pose}.webp" alt="" draggable="false">`;
const COVER_RULES = {
  m: [['decimal', /小数/], ['fraction', /分数/], ['money', /人民币/], ['weight', /克|找次品/], ['time', /时|年、月、日|优化/],
    ['chart', /统计|数据|可能性|规律|搭配/], ['angle', /角|位置|方向|观察物体/], ['length', /长度|测量|面积|单位|公顷|植树/],
    ['shape', /图形|方体|方形|多边形|三角形|平行四边形/], ['div', /除/], ['mul', /乘|倍/],
    ['big', /万以内数|100 以内数的认识|大数|因数/], ['count', /数一数|的认识/], ['add', /./]],
  e: [['abc', /字母|拼读/], ['time', /校历|一周|几点|一天|什么时候/], ['body', /脸|身体|什么样/], ['animal', /动物|农场|狗/],
    ['color', /数字|颜色|多彩|多少/], ['food', /水果|食物|饮料|晚饭|想要|生日/], ['family', /家人|家庭|朋友|男孩/],
    ['home', /房间|我的家|床|玩具/], ['clothes', /衣服/], ['weather', /天气|季节/], ['sport', /游戏|会做/],
    ['place', /社区|购物/], ['nature', /公园|植物/], ['school', /./]],
  c: [['pinyin', /拼音/], ['poem', /古诗/], ['char', /生字/], ['pair', /反义|近义/], ['measure', /量词/], ['poly', /多音/],
    ['look', /形近/], ['idiom', /成语/], ['word', /./]],
};
const coverOf = (u) => {
  if (/^4[ab]\d$/.test(u.id)) return `/sprites/study/unit_${u.id.slice(0, 2)}_${u.id.slice(2)}.webp`;
  const k = /^[ec]/.test(u.id) ? u.id[0] : 'm';
  const txt = k === 'e' ? `${u.zh || ''}${u.name}` : u.name;
  return `/sprites/hall1/${k}_${COVER_RULES[k].find(([, re]) => re.test(txt))[0]}.webp`;
};
const coverHtml = (u, cls) => `<img class="${cls}" data-fill="cover" src="${coverOf(u)}" alt="" draggable="false">`;

// ---------- 课堂内容：按需加载（网页 import()，小程序分包 require.async） ----------
let LEARN = null; let loading = null;
export function loadLearn() {
  if (LEARN) return Promise.resolve(LEARN);
  if (!loading) loading = require.async('../learn/lib/index.js').then((m) => { LEARN = m; return m; }).catch((e) => { loading = null; throw e; });
  return loading;
}
export const learnReady = () => !!LEARN;

// ---------- 孩子学到哪了 ----------
// 年级：档案里的「几年级」（六年级先按五年级的内容）；没填按四年级（课堂页会先问一次）
export function kidGrade(kid = S.currentKid()) { return S.gradeNum(kid) || 4; }

// ---------- 中文读题（2026-12-08 第 2 步）：learn/zhvoice.js 拆段，录好的读音一段段接着放；没录全的网页版用浏览器朗读 ----------
function zhSay(html) {
  const Z = LEARN?.ZH; if (!Z) return false;
  const urls = Z.zhUrls(html);
  if (urls) { playVoiceSeq(urls); return true; }
  const t = Z.zhPlain(html).replace(/[a-zA-Z]+/g, ' ').replace(/\s+/g, ' ').trim();
  return !!t && speakText(t);
}
// 读题的小喇叭：木头圆钮，和弹框的叉（ui_close）是一套，scripts/say-button.py 出的
const SAY_IMG = '<img src="/sprites/icons/ui_say.webp" alt="" draggable="false">';
const canZh = (html) => !!LEARN?.ZH && LEARN.ZH.zhHasText(html) && (!!LEARN.ZH.zhUrls(html) || canSpeak());
// 现在是上册还是下册：2～7 月下册，其余上册
const curBook = (day) => { const m = Number(day.slice(5, 7)); return m >= 2 && m <= 7 ? 'b' : 'a'; };
// 学期第几周（估计学到第几单元用）
function semWeek(day) {
  const y = Number(day.slice(0, 4)); const m = Number(day.slice(5, 7));
  const start = curBook(day) === 'b' ? `${y}-02-20` : `${m >= 8 ? y : y - 1}-09-01`;
  return Math.max(0, Math.floor((Date.parse(day) - Date.parse(start)) / 6048e5));
}
// 某一科现在学到的位置：家长在家长中心设了就用设的单元，不然按年级 + 日期估（大约两周半一个单元）
export function studyPos(subject, kid = S.currentKid()) {
  const at = (S.settings(kid).studyAt || {})[subject];
  const u = at && LEARN?.unitById(at);
  if (u) return { grade: LEARN.gradeOf(u), book: LEARN.bookOf(u), n: u.n, set: true };
  const day = S.dayOf();
  const book = curBook(day);
  const g = kidGrade(kid);
  const list = LEARN ? LEARN.unitsOf(subject, g, book) : [];
  const n = list.length ? list[Math.min(list.length - 1, Math.floor(semWeek(day) / 2.5))].n : 1;
  return { grade: g, book, n, set: false };
}
// 学过的单元：以前年级的全部 + 这一年级上册（现在是下册时）+ 这一册到「学到的位置」
const before = (u, p) => { const g = LEARN.gradeOf(u); const b = LEARN.bookOf(u); return g < p.grade || (g === p.grade && (b < p.book || (b === p.book && u.n <= p.n))); };
export function learnedUnits(subject, kid = S.currentKid()) {
  if (!LEARN) return [];
  const p = studyPos(subject, kid);
  return LEARN.SUBJECTS.find((s) => s.key === subject).units.filter((u) => before(u, p)).map((u) => u.id);
}

// 游戏里出过的题（护盾、口算炮）：记在这台设备上，每个孩子最近 400 道，出题时跳过（2026-12-11：孩子说老是同一道题）
const seenKey = (kid) => `garden-guard-seenq-${kid || 'x'}`;
function seenQs(kid) {
  const v = storageGet(seenKey(kid));
  try { return Array.isArray(v) ? v : typeof v === 'string' ? JSON.parse(v) : []; } catch { return []; }
}
export function markSeenQ(qs, kid = S.currentKid()) {
  const add = qs.filter(Boolean);
  if (!add.length) return;
  const l = seenQs(kid).filter((x) => !add.includes(x));
  l.push(...add);
  storageSet(seenKey(kid), JSON.stringify(l.slice(-400)));
}
export const seenQSet = (kid = S.currentKid()) => new Set(seenQs(kid));
// 游戏里的口算题：按档案里的年级出，出过的不再出（试 40 次都撞上了才放过）
export async function gameSprintQ(kid = S.currentKid()) {
  const L = await loadLearn();
  const seen = seenQSet(kid);
  let x = null;
  for (let i = 0; i < 40; i++) { x = L.sprintQ(kidGrade(kid)); if (!seen.has(`${x.q} = ？`)) break; }
  markSeenQ([`${x.q} = ？`], kid);
  return { q: `${x.q} = ？`, type: 'num', a: Number(x.a), why: `${x.q} = ${x.a}` };
}

// 知识护盾 / 对战答题用的单元：档案年级学过的；不到 3 个就补上一年级下册
// 2026-12-11：只认档案里的年级。家长在课堂里把「学到哪」设到别的年级时，游戏里还是按档案年级出（以前跟着设的位置走，出了别的年级的题）
function quizPos(subject, kid) {
  const p = studyPos(subject, kid);
  const g = kidGrade(kid);
  if (p.grade === g) return p;
  const book = curBook(S.dayOf());
  const list = LEARN.unitsOf(subject, g, book);
  return { grade: g, book, n: list.length ? list[Math.min(list.length - 1, Math.floor(semWeek(S.dayOf()) / 2.5))].n : 1, set: false };
}
function quizUnits(subject, kid) {
  const p = quizPos(subject, kid);
  const ids = LEARN.SUBJECTS.find((x) => x.key === subject).units.filter((u) => before(u, p)).map((u) => u.id);
  const cur = ids.filter((id) => LEARN.gradeOf(LEARN.unitById(id)) === p.grade);
  if (cur.length >= 3) return cur;
  const prev = ids.filter((id) => { const u = LEARN.unitById(id); return LEARN.gradeOf(u) === p.grade - 1 && LEARN.bookOf(u) === 'b'; });
  return [...prev, ...cur];
}

// ---------- 知识护盾 / 对战答题：从学过的内容里出题，错题本里的优先 ----------
// 返回 Promise<题目数组>；内容加载失败就退回四年级数学
export async function learnQuiz(n = 1, kid = S.currentKid()) {
  const d = S.derive(kid);
  const out = [];
  // 今天已经改对过一次的错题今天先不出（要隔天再对一次）；排序、连线、教具题在游戏里太慢，不出
  const seen = seenQSet(kid);
  try {
    await loadLearn();
    // 错题本里的题：只出档案年级的（单元查得到年级时），今天出过的不再出
    const g = kidGrade(kid);
    const gradeOk = (w) => { const u = w.unit && LEARN.unitById(w.unit); return !u || LEARN.gradeOf(u) === g; };
    const wrong = d.math.mistakes.filter((w) => !w.fixedToday && ['choice', 'tf', 'num'].includes(w.type) && gradeOk(w) && !seen.has(w.q)).sort(() => Math.random() - 0.5);
    for (const w of wrong) { if (out.length >= Math.ceil(n / 2) || Math.random() < 0.4) break; out.push({ ...w }); }
    // 三科轮着出（先随机挑一科，再挑单元）；最近学的三分之一单元多出一些
    // 只出本年级学过的（2026-12-07：以前「学过的」包括所有低年级，四年级还会问一年级的拼音）；本年级学得还少（< 3 个单元）时补上一年级下册
    const per = ['math', 'eng', 'chn'].map((sj) => quizUnits(sj, kid)).filter((l) => l.length);
    const big = kidGrade(kid) >= 3; // 三年级以上不出纯拼音题（「××的拼音是？」「读拼音，选词语」）
    // 出过的题跳过；试了很多次都是出过的（题库小），最后几次才放过
    for (let t = 0; out.length < n && t < n * 30 && per.length; t++) {
      const ids = per[Math.floor(Math.random() * per.length)];
      const recent = ids.slice(-Math.ceil(ids.length / 3));
      const q = LEARN.quickFrom([...ids, ...recent, ...recent], 1)[0];
      if (!q || (big && /的拼音是|读拼音/.test(q.q))) continue;
      if (seen.has(q.q) && t < n * 24) continue;
      if (!out.some((x) => x.q === q.q)) out.push(q);
    }
  } catch (e) {
    out.push(...fallbackQuiz(n - out.length));
  }
  // src: 'game'：runQuiz 做完会把这几题记进错题本和复习计划（2026-12-08，以前游戏里答的题都没记）
  const res = out.slice(0, n).map((q) => ({ ...q, src: 'game' }));
  markSeenQ(res.map((q) => q.q), kid);
  return res;
}

// 游戏、对战也要用答题页。只有打开课堂才加载选课、单元、擂台等页面。
let pages = null; let pending = null; let studySec = ''; let subj = 'math';
const loadPages = () => {
  if (pages) return Promise.resolve(pages);
  if (!pending) pending = withLoad('study', () => Promise.all([loadLearn(), require.async('../cls/lib/study-pages.js')]), { quiet: true }).then(([book, views]) => {
    views.initStudy(book);
    views.setStudySec(studySec);
    pages = views; return views;
  }).catch(e => { pending = null; throw e; });
  return pending;
};
export const studySecNow = () => studySec;
export function setStudySec(k) {
  studySec = ['math', 'eng', 'chn'].includes(k) ? k : '';
  if (studySec) subj = studySec;
  pages?.setStudySec(studySec);
}
const unavailable = () => { go('home'); }; // 课本没下到、孩子选了先不去：回花园，别停在一直转圈的页面上
export function studyTabHtml() {
  if (pages) return pages.studyTabHtml();
  if (!pending) {
    loadPages().then(() => waitImgs(['math', 'eng', 'chn', 'review', 'sprint', 'wrong', 'arena'].map(k => `/sprites/${/^(review|sprint|wrong|arena)$/.test(k) ? 'hall1' : 'study'}/hall_${k}.webp`), { ms: 4000 }))
      .then(() => window.dispatchEvent(new Event('learn-ready'))).catch(unavailable);
  } else pending.then(() => window.dispatchEvent(new Event('learn-ready'))).catch(unavailable);
  return loadBlock('study');
}
export const onStudyClick = (b, rd) => pages?.onStudyClick(b, rd) || false;
const withPages = fn => {
  const kid = S.currentKid();
  return loadPages().then(v => kid === S.currentKid() && fn(v), () => null);
};
export const openLessonPage = (...args) => withPages(v => v.openLessonPage(...args));
export const openStudyAt = (...args) => withPages(v => v.openStudyAt(...args));
export const openReview = after => withPages(v => v.openReview(after));
const basicQ = w => !!w.type;

// 花园行动（12-22）：数学、英语、语文学过的单元出题，本身在 learn/raid.js；先选课堂里正在看的那一科
let raidOpening = false;
// 入口在「游戏 → 冒险」最上面（12-23 从课堂搬过来）
export function raidPacks() {
  const get = (k) => learnedUnits(k).map((id) => LEARN.unitById(id)).filter(Boolean);
  const eng = get('eng').filter((u) => u.words?.length && !u.groups);
  return { math: get('math'), eng: eng.reduce((n, u) => n + u.words.length, 0) >= 8 ? eng : [], chn: get('chn') };
}
export async function openRaidGame(rd, from = null) {
  if (raidOpening || !enter('raid')) return; raidOpening = true;
  try {
    const at = rectNow(from); for (const p of ['/sprites/hall1/home_day_wide_v2.webp', '/sprites/lobby/raid.webp']) new Image().src = p; // 先量好那张卡片在哪、图先下着
    const { openRaid } = await withLoad('raid', async () => { await loadLearn(); return require.async('../learn/lib/raid.js'); }, { imgs: () => ['/sprites/hall1/home_day_wide_v2.webp', '/sprites/lobby/raid.webp'] });
    const packs = raidPacks(); const sub = [subj, 'math', 'eng', 'chn'].find((k) => packs[k]?.length); if (!sub) { toast('先去课堂学一个单元，再来行动'); return; }
    openRaid({ packs, subj: S.derive().papers.some((p) => !p.done) ? 'paper' : sub, grade: kidGrade(), zh: { can: canZh, say: zhSay }, from: await at, onClose: rd, goClass: (id) => goLearn(id, rd) });
  } catch (e) { if (!e?.quit) console.error(e); } finally { raidOpening = false; }
}
// 青青世界（12-26）：局数、进度在 learn/dig-gate.js，玩的部分在 js/dig/
export const openDigGame = (rd) => enter('dig') && withLoad('dig', () => loadLearn().then(() => require.async('../learn/lib/dig-gate.js')), { open: (x) => x.openGate(rd) }).catch(() => null);
// 新地下城（12-27 试玩，只在测试版看得到入口）：时间算在「地下城」里
export const openDunGame = (rd, more = {}) => enter('dungeon', 'dun', '雾海传说') && withLoad('dun', () => require.async('../dun/lib/gate.js'), { imgs: (x) => x.firstImgs(more), open: (x) => x.openGate(rd, more) }).catch(() => null);
// 万象进化（12-26）：局数在 evo/gate.js
export const openEvoGame = (rd) => enter('evo') && withLoad('evo', () => loadLearn().then(() => require.async('../evo/lib/gate.js')), { open: (x) => x.openGate(rd) }).catch(() => null);
// 木剑传说（12-26）：局数、存档在 tale/gate.js
export const openTaleGame = (rd) => enter('tale') && withLoad('tale', () => loadLearn().then(() => Promise.all([require.async('../tale/lib/gate.js'), require.async('../play/lib/man.js').catch(() => null), require.async('../play/lib/pup.js').catch(() => null), require.async('../play/lib/gd.js').catch(() => null)])), { open: ([x, man, pup, gd]) => x.openGate(rd, { man, pup, gd }) }).catch(() => null);
// 带去学：单元编号，或 wrong 错题本、review 今日复习、class 课堂、task 任务、workshop 花园工坊（花园行动和工坊的「去…」按钮用）
export async function goLearn(to, after) {
  if (to === 'task') go('tasks'); else if (to === 'class') go('study'); else if (to === 'workshop') openWorkshop(after);
  else if (to === 'review') openReview(after); else if (to === 'wrong') { if (S.derive().math.mistakes.some((w) => !w.fixedToday)) { await withPages(v => v.openMistakes(after)); } else openReview(after); } else { await withPages(v => v.openUnit(to, after)); }
}
export const openWorkshop = (after) => withLoad('workshop', () => loadLearn().then(() => require.async('../learn/lib/workshop.js'))).then((x) => x.openWorkshop({ after, raid: () => openRaidGame(after) }), () => null);
// 今日复习：错题本里的（最多 2 道）+ 该复习的单元（最久没碰的在前，每个单元 1 题）+ 学过的单元里补满
// 每天第一次过关给阳光和灵感；答过的单元记下来，下次隔更久再问
// 混着出一组：错题本 2 道、该复习的单元、学过的单元（今日复习、小游戏屋换局都用它）
export function mixSet(n, courses = null) {
  const d = S.derive();
  const out = d.math.mistakes.filter((w) => !w.fixedToday).sort(() => Math.random() - 0.5).slice(0, 2).map((w) => ({ ...w }));
  const add = (q) => { if (q && !out.some((x) => x.q === q.q)) out.push(q); };
  for (const id of d.math.due) {
    if (out.length >= n) break;
    if (!LEARN.unitById(id)) continue;
    const unit = d.math.units[id];
    const variant = unit.recallDue && courses?.challenge(unit.lesson, true);
    if (variant && !out.some(x => x.q === variant.q)) add({ ...variant, unit: id, delayed: true });
    else add(LEARN.quickFrom([id], 1)[0]);
  }
  const per = ['math', 'eng', 'chn'].map((sj) => learnedUnits(sj)).filter((l) => l.length);
  for (let t = 0; out.length < n && t < n * 6 && per.length; t++) {
    const ids = per[t % per.length];
    const recent = ids.slice(-Math.ceil(ids.length / 3));
    add(LEARN.quickFrom([...ids, ...recent, ...recent], 1)[0]);
  }
  if (out.length < n) out.push(...fallbackQuiz(n - out.length));
  return out.slice(0, n).sort(() => Math.random() - 0.5);
}
// 小游戏屋：做一组题换一局（12-25）。不给阳光，对错照样进错题本和复习计划；done(null) 是中途不做了
export async function playQuiz(done, title = '做一组题，玩一局') {
  try { await withLoad('study', loadLearn, { quiet: true }); } catch { done(null); return; }
  const qs = mixSet(5);
  runQuiz(qs, { title, again: true, onDone: (res) => {
    const ru = {}; for (const a of res.answered) { if (!a.q.unit || a.q.unit === 'review' || !qs.includes(a.q)) continue; const x = (ru[a.q.unit] ||= [0, 0]); x[1]++; if (a.ok) x[0]++; }
    S.recordGameQuiz({ src: 'play', ru, rightIds: res.rightIds, wrong: res.wrong.filter(basicQ) }); done(res.quit ? null : res);
  } });
}
// 对战前答 3 题：全对，今天的对战开局多选 1 次
export async function openBattleQuiz(onDone) {
  runQuiz(await learnQuiz(3), {
    title: '答题拿开局加成',
    onDone: (res) => {
      if (res.quit) return;
      S.recordQuiz(res.correct);
      if (res.correct >= 3) { sfx.win(); toast('3 题全对！今天的对战开局多选 1 次', 'badge'); } else toast(`答对 ${res.correct} 题，全对才有加成，明天再来`);
      onDone?.(res);
    },
  });
}

// ---------- 做题弹框：一题一题做，马上告诉对错和解析 ----------
// 填数题用自己的数字键盘（小程序里系统键盘会挡住题目）
// 2026-12-08（学习加强第 1、2 步）：
//   · 答错第一次：先给一步提示（选择题把选错的划掉），可以再试一次；第二次还错才出答案和解析。判断题只有两个选项，不给重试
//     第一次就对才算「答对」（星级、奖励、错题改对）；再试对了记 retryRight，不进错题本
//   · again：这一题最后还是错了，本组末尾再来一道同一单元的同类题（最多 LESSON.bonusMax 道，不算分）
//   · 题目带 src: 'game'（learnQuiz 出的，游戏里的护盾 / 答题）：做完记进错题本和复习计划（store.recordGameQuiz）
//   · 一、二年级：题目自动读出来（中文读题），题目右上角小喇叭可以再听；选项、按钮大一号（ms-low）
const PRAISE = ['就是这个', '答对了', '没错', '对，就是它'];
const unitId = (id) => /^[ce]?\d[ab]\d+$/.test(String(id || ''));
const hintOf = (q, pick, low = false) => {
  if (q.hints?.[pick]) return q.hints[pick];
  if (q.hint) return q.hint;
  if (q.type === 'num') { const s = LEARN?.diagnose?.(q, Number(pick)); if (s) return s; }
  if (low && LEARN?.LOW_HINT) return LEARN.LOW_HINT[q.type] || LEARN.LOW_HINT.other; // 一、二年级：短一点，还会读出来（learn/low-hint.js）
  if (q.type === 'choice') return '圈出题目里最关键的词，再把剩下的选项放回去读一遍。';
  if (q.type === 'order') return q.sep ? '先找句子开头，再找句末有标点的词。' : '慢慢读一遍，先找出开头的音。';
  if (q.type === 'listen') return '再听一遍，跟着读音排';
  if (q.type === 'angle') return '从和固定边重合的 0° 开始数，看清是内圈还是外圈';
  if (q.type === 'clock') return '短的是时针，长的是分针；分针走一大格是 5 分钟';
  if (q.type === 'abacus') return '从右往左是个位、十位、百位……一位一位数珠子';
  if (q.type === 'grid') return '一个小方格的面积是 1，一格一格数清楚';
  if (q.type === 'build') return '先找左边的偏旁，再找右边的部件';
  return '差一点，再试一次';
};
export function runQuiz(qs0, { title = '练习', onDone, again = false } = {}) {
  if (!qs0.length) { toast('没有题目'); return; }
  const qs = qs0.slice(); const nMain = qs.length;
  let i = 0; let input = ''; let shown = null; // shown：这题已经交了 { ok, pick }
  let tried = null; // 这题第一次答错了：{ pick, hint }
  let xs = null; // 新题型（排序、连线、教具：learn/qx.js）这一题的状态
  let bonusN = 0; let spoke = -1;
  const out = new Set(); // 这题第一次选错、划掉的选项
  let again1 = false; // 看完提示，点了「再选一次」
  const grade = kidGrade();
  const game = qs.some((q) => q.src === 'game');
  const xOf = (q) => LEARN?.QX?.[q.type];
  const res = { correct: 0, total: nMain, wrong: [], rightIds: [], retryRight: 0, bonusRight: 0, answered: [] };
  let ended = false;
  const end = (r) => {
    if (ended) return; ended = true;
    if (game) {
      const ru = {};
      for (const a of r.answered) { if (!unitId(a.q.unit)) continue; const x = (ru[a.q.unit] ||= [0, 0]); x[1]++; if (a.ok) x[0]++; }
      try { S.recordGameQuiz({ src: 'game', ru, rightIds: r.rightIds, wrong: r.wrong }); } catch (e) { /* 记不上不影响游戏 */ }
    }
    onDone?.(r);
  };
  // 12-26 重做：整屏一页（题目、选项、底下讲解），选项是干净的白纸条；样式在 styles.css 末尾「答题页」那一段（.nq-*）
  //   题目可以带讲解要用的几样：parts [[词, 意思, 1=重点], …] 拆开看；mean { 选项: 它是什么意思 }；more 换一个词还能怎么说；say 答对了读一遍
  const m = modal('', { dismissible: false, className: `cp-page nq ${grade <= 2 ? 'nq-low' : ''}`, onClose: () => { if (i < qs.length) end({ ...res, quit: true }); } });
  m.el.parentElement.classList.add('cp-bg'); m.el.insertAdjacentHTML('beforebegin', '<img class="cp-paper" src="/sprites/ui/page_paper.webp" alt="" data-fill draggable="false">');
  // 判断题、连线（自带容错）、竖式（格子里已经当场改过）不再整题重来
  const canRetry = (q) => !['tf', 'match', 'vertical'].includes(q.type) && !(q.type === 'choice' && q.opts.length - out.size < 3);
  const draw = () => {
    const q = qs[i]; const X = xOf(q); if (X && !xs) xs = X.init(q);
    const opts = (q.type === 'choice' || q.type === 'tf') ? `<div class="nq-ops ${q.type}">${q.opts.map((o) => {
      const gone = !shown && out.has(String(o)); const ok = shown && String(o) === String(q.a); const bad = gone || (shown && String(shown.pick) === String(o));
      return `<button class="nq-op ${ok ? 'ok' : bad ? 'no' : shown ? 'dim' : ''}" data-opt="${esc(o)}" ${shown || gone ? 'disabled' : ''}>${esc(o)}${bad ? '<small class="cw-rethink">再想想</small>' : ''}${ok ? '<img src="/sprites/ui/lv_check_v2.webp" alt="" draggable="false">' : ''}</button>`;
    }).join('')}</div>` : '';
    const keypad = q.type === 'num' && !shown && !(tried && !again1) ? `<footer class="nq-foot"><div class="nq-in">${esc(input) || '<i>点下面的数字</i>'}</div>
      <div class="nq-keys">${['1', '2', '3', '4', '5', '⌫', '6', '7', '8', '9', '0', '.'].map((k) => (k === '.' && grade <= 2 && !String(q.a).includes('.') ? '<i></i>' : `<button data-k="${k}">${k}</button>`)).join('')}</div>
      <button class="btn big block sun" data-submit="1" ${input ? '' : 'disabled'}>交答案</button></footer>` : '';
    const parts = (list) => (list?.length ? `<div class="nq-parts">${list.map(([w, z, hi]) => `<span class="${hi ? 'hi' : ''}">${esc(w)}<small>${esc(z)}</small></span>`).join('')}</div>` : '');
    // 答错了：把孩子自己答的写出来（两次都错就写两个），和正确答案对着看。选择题上面已经标出来了；竖式格子里标过、连线没有单个答案，都不写
    const mine = shown && !shown.ok && !['vertical', 'match', 'choice', 'tf'].includes(q.type)
      ? [...new Set([tried?.pick, shown.pick].map((v) => String(v ?? '').trim()).filter(Boolean))] : [];
    const again2 = grade <= 2 && (shown ? !shown.ok : tried) && drawerText(q); const hear = again2 ? `<button class="ms-zsay nq-hear" data-zsay="${esc(again2)}" aria-label="再读一遍">${SAY_IMG}</button>` : '';
    const drawer = shown ? `<section class="nq-dr ms-fb ${shown.ok ? 'ok' : 'no'}">${owl(shown.ok ? 'happy' : 'explain', 'nq-owl')}<h3>${shown.ok ? (tried ? '改对了' : PRAISE[i % PRAISE.length]) : `应该是 ${esc(String(q.a))}`}${hear}</h3>
        ${mine.length ? `<p class="nq-mine">你的答案：${mine.map((v) => `<s>${esc(v)}</s>`).join('、')}</p>` : ''}${!shown.ok && q.mean?.[shown.pick] ? `<p>${esc(shown.pick)} 对应的是「${esc(q.mean[shown.pick])}」。</p>` : ''}${parts(q.parts)}${q.why && !q.parts ? `<p>${esc(q.why)}</p>` : ''}${q.more ? `<p>${esc(q.more)}</p>` : ''}
        <button class="btn big block sun" data-next="1">${i < qs.length - 1 ? '下一题' : '看结果'}</button></section>`
      : tried && !again1 ? `<section class="nq-dr ms-fb try">${owl('think', 'nq-owl')}<h3>${q.mean?.[tried.pick] ? '差一点' : '再想想'}${hear}</h3>${q.mean?.[tried.pick] ? `<p>你选的这个是「<b>${esc(q.mean[tried.pick])}</b>」。</p>` : ''}<p>${esc(tried.hint)}</p><div class="cl-two">${q.say && q.focus ? `<button class="btn big block ghost" data-say="${esc(q.say)}">再听一次</button>` : ''}
        <button class="btn big block sun" data-again="1">${q.type === 'choice' ? '再选一次' : '再试一次'}</button></div></section>` : '';
    // 标题「主标题：小字」拆两层；加练的题写「加练」
    const [tMain, tSub] = String(title).split(/[：:]/); const zh = canZh(q.q);
    const u = window.innerHeight >= 800 && q.type !== 'num' && !X && !/<(img|svg|button)/.test(q.q) && LEARN && unitId(q.unit) ? LEARN.unitById(q.unit) : null;
    m.el.innerHTML = `<header class="cp-top nq-top"><img class="tp-bg" src="/sprites/ui/topwood.webp" alt="" data-fill draggable="false"><button class="cp-back ic" data-quit="1" aria-label="关闭"><img src="/sprites/icons/ui_close.webp" width="40" height="40" alt="" draggable="false"></button><div class="nq-prog"><i style="width:${Math.round((Math.min(i + (shown ? 1 : 0), nMain) / nMain) * 100)}%"></i></div>${nMain > 1 ? `<b class="nq-n">${Math.min(i + 1, nMain)} / ${nMain}</b>` : ''}</header>
      <div class="cp-body nq-body"><div class="nq-in1">${u ? coverHtml(u, 'nq-cov') : ''}<div class="nq-hd"><small>${esc(tMain)}${tSub ? ` · ${esc(tSub)}` : ''}${q.bonus ? ' · 加练一道同类题' : ''}</small>${zh ? `<button class="ms-zsay" data-zq="1" aria-label="读题目">${SAY_IMG}</button>` : ''}</div>
      <div class="ms-q nq-q">${q.q}</div>${tried && again1 && !shown ? `<p class="nq-tip">${esc(tried.hint)}</p>` : ''}${opts}${X ? X.html(q, xs, shown) : ''}</div></div>${keypad}${drawer}`;
    // 听力题：题目一出来先读一遍；一、二年级的中文题自动读
    if (spoke !== i && !shown && !tried) {
      spoke = i;
      const say = /<button class="lq-say[^"]*" data-(z?)say="([^"]+)"/.exec(q.q);
      if (say) setTimeout(() => { if (!ended && qs[i] === q && !shown) say[1] ? zhSay(say[2]) : playVoice(say[2]); }, 250);
      else if (zh && grade <= 2) setTimeout(() => zhSay(q.q), 250);
    }
  };
  // 一、二年级还不大认字：答错的提示、讲解自动读一遍（2.32）。没录全的读不了整句，就只读读得了的那一半
  const drawerText = (q) => (shown ? [`${LEARN?.LOW_TELL || ''}，应该是${q.a}${q.why ? `，${q.why}` : ''}`, q.why, LEARN?.LOW_TELL] : [tried?.hint]).filter(Boolean).find((t) => canZh(t)) || '';
  const lowSay = (q) => { if (grade > 2) return; const st = shown || tried; setTimeout(() => { const t = drawerText(q); if (t && !ended && qs[i] === q && (shown || tried) === st) zhSay(t); }, 450); };
  const maybeBonus = (q) => {
    if (!again || q.bonus || bonusN >= LESSON.bonusMax || !LEARN || !unitId(q.unit) || !LEARN.unitById(q.unit)) return;
    if (q.focus && q.mean) {
      const [en, zh] = q.focus;
      const a = q.a === en ? zh : en;
      const prompt = q.a === en ? `${en} 是什么意思？` : `「${zh}」用英语怎么说？`;
      const opts = [...new Set([a, ...Object.values(q.mean)])];
      if (opts.length >= 3 && !qs.some(x => x.q === prompt)) {
        for (let j = opts.length - 1; j > 0; j--) {
          const k = Math.floor(Math.random() * (j + 1));
          [opts[k], opts[j]] = [opts[j], opts[k]];
        }
        qs.push({ type: 'choice', q: prompt, opts, a, why: `${en} 的意思是「${zh}」。`, unit: q.unit, say: q.say, hint: q.hint, bonus: true });
        bonusN++; return;
      }
    }
    const pool = LEARN.makeSet(q.unit, 5).filter((x) => x.q !== q.q && !qs.some((y) => y.q === x.q));
    const nq = pool.find((x) => x.type === q.type) || pool[0];
    if (nq) { qs.push({ ...nq, bonus: true }); bonusN++; }
  };
  const finish = (ok, val) => {
    const q = qs[i];
    if (!ok && !tried && canRetry(q)) {
      tried = { pick: val, hint: hintOf(q, val, grade <= 2) };
      if (q.type === 'choice') out.add(String(val));
      input = ''; xs = null; again1 = false; sfx.wrong?.(); draw(); lowSay(q); return;
    }
    shown = { ok, pick: val };
    if (q.bonus) { if (ok) res.bonusRight++; } else {
      res.answered.push({ q, ok: ok && !tried, retried: !!tried && ok });
      if (ok && !tried) { res.correct++; if (q.id) res.rightIds.push(q.id); } else if (ok) res.retryRight++;
      else { res.wrong.push({ ...q, pick: String(val ?? '').slice(0, 60) }); maybeBonus(q); }
    }
    if (ok) sfx.coin?.(); else sfx.wrong?.();
    if (q.say) setTimeout(() => { if (!ended && qs[i] === q) playVoice(q.say); }, 350);
    draw(); if (!ok && !q.say) lowSay(q);
  };
  // 叉：已经做过题了先问一句，免得手一滑白做（一题没做的直接关）
  let asking = false;
  const askQuit = async () => {
    if (asking) return; const n = res.answered.length; if (!n && !shown && !tried) { m.close(); return; }
    asking = true; const left = Math.max(1, qs.length - i - (shown ? 1 : 0)); const stay = await confirmBox({ title: '先停在这里吗？', body: `再做 ${left} 题就做完这一组了`, ok: '接着做', cancel: '先停下' }); asking = false;
    if (!stay && !ended) m.close();
  };
  const submit = (val) => finish(checkAnswer(qs[i], val), val);
  draw();
  m.el.addEventListener('click', (e) => {
    const b = e.target.closest('button');
    if (!b || b.disabled) return;
    if (b.dataset.quit) { askQuit(); return; }
    if (b.dataset.again) { again1 = true; sfx.tap(); draw(); return; }
    if (b.dataset.say) { playVoice(b.dataset.say); return; }
    if (b.dataset.zsay) { zhSay(b.dataset.zsay); return; }
    if (b.dataset.zq) { zhSay(qs[i].q); return; }
    const X = !shown && xOf(qs[i]);
    if (X) { const r = X.click(b, qs[i], xs); if (r) { if (r.done) finish(r.ok, r.pick); else { sfx.tap(); draw(); } return; } }
    if (b.dataset.k) {
      const k = b.dataset.k;
      if (k === '⌫') input = input.slice(0, -1);
      else if (input.length < 12 && !(k === '.' && input.includes('.'))) input += k;
      sfx.tap(); draw(); return;
    }
    if (b.dataset.submit) { submit(input); return; }
    if (b.dataset.opt != null) { submit(b.dataset.opt); return; }
    if (b.dataset.next) {
      i++; input = ''; shown = null; xs = null; tried = null; again1 = false; out.clear();
      if (i >= qs.length) { m.close(); end(res); return; }
      draw();
    }
  });
}

export { fallbackQuiz, canZh, zhSay, SAY_IMG, coverOf, coverHtml, owl };
