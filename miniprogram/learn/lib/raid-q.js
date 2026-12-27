// ⚠️ 自动生成：从 public/js 复制过来，不要在这里改。改 public/js 里的原文件，再运行 scripts/sync-core.sh
// 花园行动（12-22）出题：换弹、开锁都要答题。英语用词库现出（下面 engAsker），数学、语文用课堂单元的出题器（bankAsker）
//   一、二年级：听音 / 看中文选单词；三年级起一半以上是拼写（点字母），开保险箱是连词成句
//   12-22 压弹：kind 'mag' 压弹题（可以慢慢想）、'urgent' 应急题（只出一眼能答的，加上这个孩子练熟的）；focus：正在做的部门任务单元，约一半的题出它；
//   lv：0 普通混着出、1 机密多出最近两个单元、2 绝密再加综合题；skipped：上一局「换一题」换掉的，这局先还回来
//   scene()：局里摆在地图上的题（12-24）：英语 = 三个挂牌子的箱子，数学 = 两扇挂得数的门。字要短，边跑边看得清
//   答错的词过两三题再出一次；错题本里的英语题也会混进来（做对了会按错题本的规则划掉）
import { pick, shuffle, others, voiceUrl, nearNums } from './util.js';
import { glance, typeOf, needWork } from './raid-calc.js';

const SPELL = /^[a-z]{3,8}$/i;
const strip = (h) => String(h).replace(/<button[\s\S]*?<\/button>/g, '').replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim();
const twoWays = (e) => (e.match(/[^.!?]+[.!?]/g) || []).length >= 2 || /\b\w+ and \w+[.!?]$/.test(e);

function engAsker({ units, mistakes = [], grade = 3, lostWords = [], focus = null, lv = 0 }) {
  const low = grade <= 2;
  const all = units.filter((u) => u.words?.length && !u.groups);
  const words = all.flatMap((u, i) => u.words.filter(([en]) => low || en.length > 1).map(([en, zh]) => ({ en, zh, unit: u.id, w: i >= all.length - 2 ? (lv ? 9 : 4) : i >= all.length - 5 ? 2 : 1 })));
  const byEn = new Map(words.map((x) => [x.en, x]));
  const sents = all.slice(-6).flatMap((u) => (u.sents || []).map(([en, zh]) => ({ en, zh, unit: u.id }))).filter(({ en }) => { const n = en.split(' ').length; return n >= 3 && n <= 6 && !twoWays(en); });
  const old = shuffle(mistakes.filter((w) => /^e\d/.test(w.unit || '') && w.type === 'choice' && !w.fixedToday && w.opts?.length >= 2)).slice(0, 4);
  const again = []; let n = 0; const used = [];
  const roll = (all1 = false) => {
    const mine = !all1 && focus && Math.random() < 0.5 ? words.filter((x) => x.unit === focus) : []; const from = mine.length ? mine : words; const fresh = from.filter((x) => !used.includes(x.en)); const pool = fresh.length > (mine.length ? 1 : 4) ? fresh : from;
    let r = Math.random() * pool.reduce((a, x) => a + x.w, 0);
    for (const x of pool) { r -= x.w; if (r <= 0) return x; }
    return pool[0];
  };
  const wrongs = (x, key, k) => { const own = words.filter((y) => y.unit === x.unit && y.en !== x.en && y.zh !== x.zh).map((y) => y[key]); const more = words.filter((y) => y.en !== x.en && y.zh !== x.zh).map((y) => y[key]); return [...new Set([...others(own, x[key], k), ...others(more, x[key], k)])].filter((v) => v !== x[key]).slice(0, k); };
  // rec：做错时记进错题本的样子（和课堂里的选择题一样，以后课堂、复习里能再出）
  const rec = (x) => ({ q: `「${x.zh}」用英语怎么说？`, type: 'choice', a: x.en, opts: shuffle([x.en, ...wrongs(x, 'en', 3)]), why: `${x.zh}：${x.en}`, unit: x.unit });
  const spell = (x) => {
    const own = x.en.split(''); const abc = 'abcdefghijklmnoprstuwy'.split('').filter((c) => !x.en.toLowerCase().includes(c));
    return { mode: 'spell', zh: x.zh, en: x.en, voice: voiceUrl(x.en), tiles: shuffle([...own, ...shuffle(abc).slice(0, grade >= 4 ? 3 : 2)]), ans: own, item: x, rec: rec(x) };
  };
  const choose = (x) => {
    const t = Math.random(); const k = low ? 2 : 3;
    if (t < 0.4) return { mode: 'pick', title: '听一听，是哪个单词？', voice: voiceUrl(x.en), a: x.en, opts: shuffle([x.en, ...wrongs(x, 'en', k)]), en: x.en, zh: x.zh, item: x, rec: rec(x) };
    if (t < 0.75) return { mode: 'pick', title: x.zh, voice: null, a: x.en, opts: shuffle([x.en, ...wrongs(x, 'en', k)]), en: x.en, zh: x.zh, item: x, rec: rec(x) };
    return { mode: 'pick', title: x.en, voice: voiceUrl(x.en), a: x.zh, opts: shuffle([x.zh, ...wrongs(x, 'zh', k)]), en: x.en, zh: x.zh, item: x, rec: rec(x) };
  };
  const sentence = (s) => { const parts = s.en.split(' '); return { mode: 'sent', zh: s.zh, en: s.en, voice: voiceUrl(s.en), tiles: shuffle(parts), ans: parts, item: s, rec: { q: `连词成句：${s.zh}`, type: 'choice', a: s.en, opts: shuffle([s.en, ...others(sents.map((x) => x.en), s.en, 3)]), why: s.en, unit: s.unit } }; };
  const make = (x) => (!low && SPELL.test(x.en) && Math.random() < (grade >= 4 ? 0.7 : 0.55) ? spell(x) : choose(x));
  // 对讲机说英语，箱子上写中文；三年级起一半反过来
  const scene = () => {
    const ws = words.filter((x) => x.en.length <= 10 && x.zh.length <= 6 && !/[（(，,；;/]/.test(x.zh)); if (ws.length < 3) return null; let r = Math.random() * ws.reduce((a, x) => a + x.w, 0); const x = ws.find((y) => (r -= y.w) <= 0) || ws[0];
    const rev = !low && Math.random() < 0.5; const key = rev ? 'en' : 'zh'; const far = ws.filter((y) => y.en !== x.en && y.zh !== x.zh); const own = far.filter((y) => y.unit === x.unit); const no = [...new Set([...shuffle(own), ...shuffle(far)].map((y) => y[key]))].filter((v) => v !== x[key]).slice(0, 2); if (no.length < 2) return null;
    return { mode: 'pick', scene: true, rev, title: rev ? x.zh : x.en, voice: voiceUrl(x.en), a: x[key], opts: shuffle([x[key], ...no]), en: x.en, zh: x.zh, item: x, rec: rec(x) };
  };
  return {
    count: words.length, scene,
    // kind：mag 换弹、easy / lock / hard 保险箱三档（和别的锁）、lost 上次丢的箱子（考上次错的词）、lever 拉闸
    next(kind = 'mag') {
      n++; if (kind === 'easy' || kind === 'urgent') { const x = roll(kind === 'urgent'); used.push(x.en); return choose(x); }
      if (kind === 'hard') { // 挑战题：连词成句，或者最近学的长单词拼写
        if (sents.length && Math.random() < (low ? 0.4 : 0.65)) return sentence(pick(sents));
        const top = words.filter((x) => x.w >= 2 && SPELL.test(x.en) && !used.includes(x.en)).sort((a, b) => b.en.length - a.en.length).slice(0, 12); if (top.length && !low) { const x = pick(top); used.push(x.en); return spell(x); }
      }
      if (kind === 'lost') { const x = lostWords.map((w) => byEn.get(w)).filter(Boolean); if (x.length) { const y = pick(x); return low || !SPELL.test(y.en) ? choose(y) : spell(y); } }
      if ((kind === 'lock' || kind === 'lever' || kind === 'hard') && !low && sents.length && Math.random() < 0.6) return sentence(pick(sents));
      const i = again.findIndex((q) => q.at <= n);
      if (i >= 0) return make(again.splice(i, 1)[0].x);
      if (kind === 'mag' && old.length && n % 4 === 2) {
        const w = old.shift(); const v = /data-say="([^"]+)"/.exec(w.q);
        return { mode: 'pick', title: strip(w.q) || '听一听，选一选', voice: v ? v[1] : null, a: String(w.a), opts: shuffle(w.opts.map(String)), en: String(w.a), zh: strip(w.why || ''), old: true, item: { en: String(w.a), zh: strip(w.why || ''), unit: w.unit }, rec: { ...w } };
      }
      const x = roll(); used.push(x.en); if (used.length > Math.min(20, words.length / 2)) used.shift();
      return make(x);
    },
    // 答错：过两题再出一次
    miss(q) { if (!q.old && q.mode !== 'sent' && !again.some((a) => a.x.en === q.item.en)) again.push({ x: q.item, at: n + 3 }); },
  };
}

// ---------- 数学、语文 ----------
// 画布上只能写字：带图、带统计图、带教具的题不出；换弹只出短题，保险箱、拉闸可以长一点
//   数学：换弹一、二年级三选一，三年级起按数字键盘；开锁多出填数题（像输密码）。语文：开锁多出排成语、排词
//   错题本里这一科的题会混进来；上次丢的箱子考上次做错的题；答错的过三题再出一次
const text = (h) => String(h).replace(/<br\s*\/?>/g, '　').replace(/<small/g, ' <small').replace(/<\/?[a-z][^>]*>/gi, '').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&').replace(/&nbsp;/g, ' ').replace(/ {2,}/g, ' ').trim();
const hearOf = (h) => /data-zsay="([^"]+)"/.exec(h)?.[1] || null;
const order = (u) => [Number(/\d/.exec(u.id)[0]), u.book === '下' ? 1 : 0, u.n];
export function plainQ(q, long = false) {
  if (!q || !['choice', 'tf', 'num', 'order'].includes(q.type) || /<(img|div)|lq-dots|lq-ten/.test(q.q)) return false;
  const h = hearOf(q.q); const t = text(h ? q.q.replace(/<button[\s\S]*?<\/button>/g, '') : q.q); if (/<button/.test(q.q) && !h) return false;
  if (!t || t.length > (long ? 64 : 34)) return false;
  if (q.type === 'num') return Number.isFinite(q.a) && String(q.a).length <= (long ? 8 : 5);
  if (q.type === 'order') return q.tokens.length <= 8 && q.tokens.every((x) => String(x).length <= 4) && (q.sep ? q.a.split(q.sep) : [...q.a]).length === q.n;
  return q.opts?.length >= 2 && q.opts.every((o) => String(o).length <= 18) && q.opts.map(String).includes(String(q.a));
}
// 题库的一道题 → 画布上的一道题
function bankQ(rec, kind, { subj, low, zh }) {
  if (kind === 'easy') kind = 'mag';
  const h = hearOf(rec.q); const title = text(rec.q.replace(/<button[\s\S]*?<\/button>/g, '')); const why = text(rec.why || ''); const a = String(rec.a); const play = h ? () => zh?.say(h) : low && zh?.can(rec.q) ? () => zh.say(rec.q) : null;
  const base = { subj, title, zh: title, why, a, play, hear: !!play, old: !!rec.id, item: { unit: rec.unit }, rec, en: title, ans: [] };
  if (rec.type === 'order') return { ...base, mode: 'spell', tiles: rec.tokens.map(String), ans: rec.sep ? a.split(rec.sep) : [...a] };
  if (rec.type === 'num') return low && kind === 'mag' && Number.isInteger(rec.a) ? { ...base, mode: 'pick', opts: shuffle([a, ...nearNums(rec.a, 2, 3).map(String)]) } : { ...base, mode: 'num' };
  return { ...base, mode: 'pick', opts: rec.type === 'tf' ? rec.opts.map(String) : shuffle(rec.opts.map(String)) };
}
function bankAsker({ subj, units, mistakes = [], grade = 3, lost = [], zh = null, focus = null, lv = 0, fast = null, skipped = [] }) {
  const low = grade <= 2; const mine = subj === 'math' ? /^\d/ : /^c\d/; const cmp = (a, b) => { const x = order(a); const y = order(b); return x[0] - y[0] || x[1] - y[1] || x[2] - y[2]; };
  const list = units.filter((u) => mine.test(u.id) && u.gens?.length).sort(cmp); const w = list.map((u, i) => (i >= list.length - 2 ? (lv ? 9 : 4) : i >= list.length - 6 ? 2 : order(u)[0] >= grade - 1 ? 0.8 : 0.25)); const sum = w.reduce((a, b) => a + b, 0);
  const old = shuffle(mistakes.filter((m) => mine.test(m.unit || '') && !m.fixedToday && plainQ(m, true))).slice(0, 4);
  const back = shuffle(lost.filter((x) => mine.test(x.unit || '') && plainQ(x, true)).map((x) => mistakes.find((m) => m.q === x.q) || x));
  const again = []; const used = []; let n = 0; const fu = list.find((u) => u.id === focus); const nameOf = (id) => list.find((u) => u.id === id)?.name; const owe = shuffle(skipped.filter((x) => mine.test(x.unit || '') && plainQ(x, true))).slice(0, 3);
  const canSay = (q) => !(hearOf(q.q) && !zh?.can(hearOf(q.q)));
  // 应急题：一眼能答的，或者这个孩子练熟了的那种
  const quick = () => { for (let t = 0; t < 220; t++) { const u = unit(); const q = pick(u.gens)(); if (!plainQ(q) || used.includes(q.q) || !canSay(q)) continue; const rec = { ...q, unit: u.id }; const x = make(rec, 'mag'); if (glance(x) || fast?.(typeOf(x, nameOf)[0])) return rec; } const a = 2 + Math.floor(Math.random() * 8); const b = 2 + Math.floor(Math.random() * 8); return low ? { q: `${a} + ${b} = ？`, type: 'num', a: a + b, why: `${a} + ${b} = ${a + b}`, unit: list[0]?.id } : { q: `${a} × ${b} = ？`, type: 'num', a: a * b, why: `${a} × ${b} = ${a * b}`, unit: list[0]?.id }; };
  // 答错过的：出一道同类的（同一个单元、同一种题），找不到就还是那一道
  const alike = (rec) => { const u = list.find((x) => x.id === rec.unit); if (!u) return rec; const k = typeOf(make(rec, 'mag'), nameOf)[0]; for (let t = 0; t < 40; t++) { const q = pick(u.gens)(); if (!plainQ(q, true) || q.q === rec.q || used.includes(q.q) || !canSay(q)) continue; const r2 = { ...q, unit: u.id }; if (typeOf(make(r2, 'mag'), nameOf)[0] === k) return r2; } return rec; };
  const unit = () => { let r = Math.random() * sum; for (let i = 0; i < list.length; i++) { r -= w[i]; if (r <= 0) return list[i]; } return list[0]; };
  const make = (rec, kind) => bankQ(rec, kind, { subj, low, zh });
  // 三档：easy 出早一点学的短题；hard 从最近学的几个单元里挑，几道里取最难的（题目长、答案位数多）
  const weigh = (q) => text(q.q).length + String(q.a).length * 4 + (q.type === 'num' || q.type === 'order' ? 8 : 0);
  const fresh = (kind) => {
    if (kind === 'hard') { const top = list.slice(-4); const c = []; for (let t = 0; t < 60 && c.length < 6; t++) { const u = pick(top); const q = pick(u.gens)(); if (plainQ(q, true) && !used.includes(q.q) && !(hearOf(q.q) && !zh?.can(hearOf(q.q)))) c.push({ ...q, unit: u.id }); } if (c.length) return c.sort((a, b) => weigh(b) - weigh(a))[0]; }
    if (kind === 'easy') { const back2 = list.slice(0, Math.max(1, list.length - 2)).slice(-8); for (let t = 0; t < 60; t++) { const u = pick(back2); const q = pick(u.gens)(); if (plainQ(q) && !used.includes(q.q) && !(hearOf(q.q) && !zh?.can(hearOf(q.q)))) return { ...q, unit: u.id }; } }
    const long = kind !== 'mag' && kind !== 'easy'; const want = long && Math.random() < 0.7 ? (subj === 'math' ? 'num' : 'order') : null; let spare = null;
    const only = fu && kind !== 'hard' && Math.random() < 0.5 ? fu : null;
    for (let t = 0; t < 90; t++) {
      const u = (t < 50 && only) || unit(); const q = u.bank?.length && Math.random() < 0.15 ? pick(u.bank) : pick(u.gens)(); if (!plainQ(q, long || t > 60) || used.includes(q.q)) continue; if (hearOf(q.q) && !zh?.can(hearOf(q.q))) continue;
      const rec = { ...q, unit: u.id }; if (!want || q.type === want) return rec; spare ||= rec; if (t > 40) break;
    }
    return spare || { q: '3 + 5 = ？', type: 'num', a: 8, why: '3 + 5 = 8', unit: list[0]?.id };
  };
  // 对这个年级来说太简单的（带 0 带 1 的；三年级以上一位数加减、二年级十以内加减）
  const baby = (s) => { const ns = (s.match(/\d+/g) || []).map(Number); if (!ns.length || grade < 2) return false; if (ns.some((x) => x <= 1)) return true; return !/[×÷]/.test(s) && Math.max(...ns) < (grade >= 3 ? 20 : 10); };
  // 岔路口：只要一个短算式，口算得出来；错的那个是常见的错法（差 10、差 1）
  const scene = () => {
    if (subj !== 'math') return null; let got = null;
    for (let t = 0; t < 300 && !got; t++) { const u = unit(); const q = pick(u.gens)(); const s = q.type === 'num' && Number.isInteger(q.a) && q.a >= 0 && plainQ(q) ? text(q.q).replace(/\s*=\s*[？?]?\s*$/, '') : ''; if (!s || s.length > 12 || (t < 240 && baby(s)) || !/^\d[\d\s+\-−×÷()（）]*$/.test(s) || !/[+\-−×÷]/.test(s)) continue; const x = make({ ...q, unit: u.id }, 'lock'); if (!needWork(x)) got = [s, x]; }
    if (!got) { const rec = quick(); got = [text(rec.q).replace(/\s*=\s*[？?]?\s*$/, ''), make(rec, 'lock')]; if (got[0].length > 12 || !/^[\d\s+\-−×÷()（）]+$/.test(got[0])) return null; }
    const [t, x] = got; const a = Number(x.a); const d = a >= 20 && Math.random() < 0.6 ? 10 : 1; const no = a - d >= 0 && Math.random() < 0.5 ? a - d : a + d; return { ...x, mode: 'pick', scene: true, sum: t, opts: shuffle([String(a), String(no)]) };
  };
  return {
    count: list.length, scene,
    next(kind = 'mag') {
      n++; if (kind === 'urgent') { const rec = quick(); used.push(rec.q); return make(rec, 'mag'); }
      if (kind === 'lost' && back.length) return make(back.shift(), kind);
      const i = again.findIndex((x) => x.at <= n); if (i >= 0) { const rec = alike(again.splice(i, 1)[0].rec); used.push(rec.q); return make(rec, kind); }
      if (kind === 'mag' && owe.length && n % 4 === 3) return make(owe.shift(), kind);
      if (kind === 'mag' && lv >= 2 && Math.random() < 0.35) { const rec = fresh('hard'); used.push(rec.q); return { ...make(rec, 'hard'), big: true }; }
      if (kind === 'mag' && old.length && n % 4 === 2) return make(old.shift(), kind);
      const rec = fresh(kind); used.push(rec.q); if (used.length > 40) used.shift(); return make(rec, kind);
    },
    miss(q) { if (!q.old && !again.some((x) => x.rec.q === q.rec.q)) again.push({ rec: q.rec, at: n + 3 }); },
  };
}

// ---------- 试卷专练：只考这张卷子上还没补上的错题 ----------
// 原题、AI 出的同类题（家长看过）、课堂里同一个单元的题轮着来；练得少的先考；答错的过三题再考一道
function paperAsker({ subj, paper, units, grade = 3, zh = null, fast = null, mistakes = [] }) {
  const book = new Map(mistakes.filter((w) => !w.fixedToday).map((w) => [w.q, w.id])); // 错题本里也有的：答对了两边都算
  const spare = units.some((u) => u.gens?.length) ? bankAsker({ subj, units, grade, zh, fast }) : null; // 应急题不从卷子里出：卷子上的错题要慢慢想
  const low = grade <= 2; const live = paper.items.filter((x) => !x.back); const list = (live.length ? live : paper.items).map((x) => ({ x, n: 0, u: units.find((u) => u.id === x.unit && u.gens?.length), bag: [] })); const again = []; const used = []; let n = 0;
  const gen = (u) => { for (let t = 0; t < 40; t++) { const q = pick(u.gens)(); if (plainQ(q, true) && !used.includes(q.q) && !hearOf(q.q)) return q; } return null; };
  const from = (it, kind) => {
    if (!it.bag.length) it.bag = [...shuffle(it.x.sim), ...(it.x.ask ? [it.x.ask] : [])]; let q = it.u && (!it.bag.length || Math.random() < 0.3) ? gen(it.u) : null; q ||= it.bag.shift() || null; if (!q) return null; used.push(q.q); if (used.length > 30) used.shift();
    const out = bankQ({ ...q, unit: it.x.unit || 'paper', ...(book.has(q.q) ? { id: book.get(q.q) } : {}) }, kind, { subj, low, zh }); out.item.k = it.x.k; return out;
  };
  return {
    count: list.length,
    next(kind = 'mag') {
      if (kind === 'urgent' && spare) return spare.next('urgent'); n++; const i = again.findIndex((a) => a.at <= n); const order2 = shuffle(list).sort((a, b) => a.n - b.n); if (i >= 0) { const k = again.splice(i, 1)[0].k; order2.unshift(list.find((it) => it.x.k === k)); }
      for (const it of order2) { const q = from(it, kind); if (q) { it.n++; return q; } }
      return bankQ({ q: '3 + 5 = ？', type: 'num', a: 8, why: '3 + 5 = 8', unit: 'paper' }, kind, { subj, low, zh });
    },
    miss(q) { if (q.item.k != null && !again.some((a) => a.k === q.item.k)) again.push({ k: q.item.k, at: n + 3 }); },
  };
}

// 一条错题记录 → 画布上的一道题（理赔时把这局的错题再出一遍）
export function fromRec(rec, o) { const q = bankQ({ ...rec }, o.low ? 'mag' : 'lock', { ...o, subj: /^e\d/.test(rec.unit || '') ? 'eng' : /^c\d/.test(rec.unit || '') ? 'chn' : 'math' }); const v = /data-say="([^"]+)"/.exec(rec.q); if (v) q.voice = v[1]; return q; }
export const makeAsker = (o) => (o.paper ? paperAsker(o) : o.subj === 'math' || o.subj === 'chn' ? bankAsker(o) : engAsker(o));
