// ⚠️ 自动生成：从 public/js 复制过来，不要在这里改。改 public/js 里的原文件，再运行 scripts/sync-core.sh
// 花园工坊的规则（12-25，方案见 docs/design/2026-12-25-花园飞轮方案.md）：每件作品 = 行动里带出来的材料 + 学会一个本领，缺一样都建不成。只算数，界面在 workshop.js
//   全从记录里推：rdup 的 key —— wk:start 第一次见到工坊（从此学的才算本领）、pick:<作品> 先做哪件、work:<作品> 建成了（use 花掉的材料）
//   本领只认真学到的：改对错题（一道题一天算一次）、第一次过关的新单元、单元第一次拿 3 星、每日复习（一天一次）。反复刷会的不算
//   学什么都不白学：先记给正在做的那件，它用不上就记给别的作品
import * as S from '../../web/store.js';
import { LESSON } from '../../web/data.js';
import { SUBJECTS, unitById, gradeOf } from './units.js';

export const SKILL = { fix: { name: '改对错题', unit: '道' }, unit: { name: '学会新单元', unit: '个' }, star: { name: '拿 3 星', unit: '个单元' }, review: { name: '每日复习', unit: '天' } };
// cost：材料；skill：要哪个本领、几次；gift：建成以后有什么；gun：特制枪（raid-base.js 的 SGUNS）
export const WORKS = [
  { key: 'fountain', name: '花园喷泉', cost: { shard: 3, drink: 2 }, skill: { k: 'fix', n: 3 }, gift: '每日对战每局能放一次，把怪冲回去', img: '/sprites/base/b_fountain.webp' },
  { key: 'g_fire', name: '火焰霰弹枪', gun: 'fire', cost: { g_fire: 1 }, skill: { k: 'unit', n: 1 }, gift: '打中会烧，倒下时点着旁边的' },
  { key: 'tower', name: '瞭望塔', cost: { compass: 2, radio: 1 }, skill: { k: 'unit', n: 1 }, gift: '行动一开始，地图上标出 2 个好箱子', img: '/sprites/base/b_lookout.webp' },
  { key: 'g_ice', name: '冰霜冲锋枪', gun: 'ice', cost: { g_ice: 1 }, skill: { k: 'fix', n: 3 }, gift: '打中变慢，打多了会冻住' },
  { key: 'dock', name: '热气球码头', cost: { map: 1, rope: 2 }, skill: { k: 'review', n: 3 }, gift: '派遣多一个地方：云上小岛', img: '/sprites/base/b_dock.webp' },
  { key: 'g_bolt', name: '闪电步枪', gun: 'bolt', cost: { g_bolt: 1 }, skill: { k: 'star', n: 1 }, gift: '电会跳到旁边两只怪身上' },
];
export const WK = Object.fromEntries(WORKS.map((w) => [w.key, w]));

const isClass = (e) => e.type === 'lesson' && !e.raid && !e.review && !e.side && !e.sprint;
const starOf = (n) => (n >= 5 ? 3 : n >= 4 ? 2 : n >= LESSON.pass ? 1 : 0);
// 本年级、有题能练的单元，按课本顺序
const gradeUnits = new Map();
const unitsIn = (g) => { if (!gradeUnits.has(g)) gradeUnits.set(g, SUBJECTS.map((s) => ({ key: s.key, l: s.units.filter((u) => gradeOf(u) === g && u.gens?.length).sort((a, b) => (a.book === b.book ? a.n - b.n : a.book === '上' ? -1 : 1)) }))); return gradeUnits.get(g); };

// 从记录里一条条走：工坊开了没、正在做哪件、每件的本领攒了几次
export function works(kid = S.currentKid()) {
  const d = S.derive(kid); const g = S.gradeNum(kid) || 4; const best = {}; const done = new Set(); const prog = Object.fromEntries(WORKS.map((w) => [w.key, 0])); let on = false; let pick = null; const seen = new Set(); const last = {};
  const all = unitsIn(g).flatMap((s) => s.l.map((u) => u.id)); const left = (n) => all.some((id) => (best[id] || 0) < n);
  const target = () => (pick && !done.has(pick) ? WK[pick] : WORKS.find((w) => !done.has(w.key))) || null;
  const give = (kinds) => { const t = target(); for (const w of [t, ...WORKS]) if (w && !done.has(w.key) && kinds.includes(w.skill.k) && prog[w.key] < w.skill.n) { prog[w.key]++; return; } };
  let fixDay = '';
  for (const e of [...d.events].sort((a, b) => a.ts - b.ts)) {
    if (e.type === 'rdup') { const [t, k] = String(e.key).split(':'); if (t === 'wk') on = true; else if (t === 'pick' && WK[k]) pick = k; else if (t === 'work' && WK[k]) done.add(k); continue; }
    if (e.type === 'mfix' && !e.miss) { fixDay = e.day; const id = `${e.ref}|${e.day}`; if (on && !seen.has(id)) { seen.add(id); give(['fix']); } continue; }
    if (e.type !== 'lesson') continue;
    if (e.review) { if (on && (e.correct || 0) >= LESSON.pass && !seen.has(e.day)) { seen.add(e.day); give(['review', ...(fixDay === e.day ? [] : ['fix']), ...(left(3) ? [] : ['star', 'unit'])]); } continue; }
    if (!isClass(e) || !unitById(e.unit)) continue;
    const was = best[e.unit] || 0; const now = Math.max(was, starOf(e.correct || 0)); if (now > was) last[e.unit[0] === 'e' ? 'eng' : e.unit[0] === 'c' ? 'chn' : 'math'] = e.ts;
    if (on && now > was && gradeOf(unitById(e.unit)) >= g) { const k = []; if (!was) k.push('unit'); if (now === 3) { k.push('star'); if (was && !left(1)) k.push('unit'); } if (k.length) give(k); }
    best[e.unit] = now;
  }
  if (d.testAll) for (const w of WORKS) prog[w.key] = w.skill.n; // 体验包：本领都算学会了，好试建成以后的样子
  // 建议先学哪个单元：每科从学到最后的那个往后找没过关的，挑最久没学新东西的那一科
  const nexts = unitsIn(g).map((s) => { const set = s.l.findIndex((u) => u.id === (S.settings(kid).studyAt || {})[s.key]); const at = Math.max(set - 1, s.l.reduce((m, u, i) => (best[u.id] ? i : m), -1)); /* 家长设过学到哪，就从那里往后找 */ return { ts: last[s.key] || 0, u: s.l.slice(at + 1).find((u) => !best[u.id]) || s.l.find((u) => !best[u.id]) }; }).filter((x) => x.u).sort((a, b) => a.ts - b.ts);
  const up = all.filter((id) => best[id] && best[id] < 3); return { kid, on, done, prog, target: target(), next: nexts[0]?.u || null, up: up.length ? unitById(up[up.length - 1]) : null, fixes: d.math.mistakes.filter((w) => !w.fixedToday).length, reviewed: d.math.reviewToday, test: !!d.testAll };
}
const add = (key, o, label) => S.addEvent({ type: 'rdup', key, ...o, label, sun: 0 });
export const startWorks = (k) => (!k.on && k.kid ? add('wk:start', {}, '花园工坊开门了') : null);
export const pickWork = (k, key) => (WK[key] && !k.done.has(key) ? add(`pick:${key}`, {}, `花园工坊：先做${WK[key].name}`) : null);

// 还差什么。have：仓库里有的（raid-base.js 的 base().have）
export const lackOf = (k, w, have) => ({ mats: Object.entries(w.cost).map(([i, n]) => ({ k: i, n: Math.max(0, n - (have[i] || 0)) })).filter((x) => x.n), skill: Math.max(0, w.skill.n - k.prog[w.key]) });
export const canBuild = (k, w, have) => { if (k.done.has(w.key)) return false; const l = lackOf(k, w, have); return !l.mats.length && !l.skill; };
export function build(k, w, have) { if (!canBuild(k, w, have)) return false; add(`work:${w.key}`, { use: w.cost }, `花园工坊：做好了${w.name}`); return true; }
// 这个本领现在去哪里学：go 给 study.js 的 goLearn 用；没有 go 就是今天的做完了
export function stepOf(k, w) {
  const rev = (s) => (k.reviewed ? { t: '明天再来', s: '今天的复习做过了' } : { go: 'review', t: '去复习', s });
  if (w.skill.k === 'review') return rev('做一次今日复习，一天算一次');
  if (w.skill.k === 'fix') return k.fixes ? { go: 'wrong', t: '去改错题', s: `错题本里有 ${k.fixes} 道等着改` } : rev('错题本空了，做一次今日复习也算');
  const u = w.skill.k === 'star' ? k.up || k.next : k.next || k.up; if (!u) return rev('单元都学完了，做一次今日复习也算');
  return { go: u.id, t: '去课堂', s: w.skill.k === 'star' ? `「${u.name}」5 题全对` : best3(k, u) }; }
const best3 = (k, u) => (k.next ? `「${u.name}」过关，别的新单元也算` : `「${u.name}」拿 3 星`);
// 一句话：还差什么（结算、首页牌子用）
export const lackText = (l, w, items) => [...l.mats.map((m) => `${m.n} 个${items[m.k].n}`), ...(l.skill ? [`${SKILL[w.skill.k].name} ${l.skill} ${SKILL[w.skill.k].unit}`] : [])].join('、');
