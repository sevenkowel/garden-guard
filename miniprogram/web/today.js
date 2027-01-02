// ⚠️ 自动生成：从 public/js 复制过来，不要在这里改。改 public/js 里的原文件，再运行 scripts/sync-core.sh
// 今天还能做什么（2.30～2.33）：先记下的几件、每个游戏能不能玩、首页大按钮带去哪。只算数、不画，自测 scripts/test-today.mjs
// 「能不能玩」全站只有两种说法：能玩（剩几局）/ 还差一步（铅笔 = 做任务，书 = 去课堂）；今天玩完了的变淡、排到后面
import * as S from './store.js';
import { LESSON, EXPEDITION } from './data.js';
import { isDev } from './platform.js';

// 学完一组换来的东西（2.30）：学之前拍一张（worth），学完再拍一张，差多少就换来多少。钥匙、局数都是从记录里推出来的，这里不另算规则
const miniPass = (d) => Math.min(d.events.filter((e) => e.day === d.day && ((e.type === 'lesson' && !e.raid && !e.side && !e.sprint && (e.total || 0) >= 5 && (e.correct || 0) >= LESSON.pass) || e.key === 'mg:pass')).length, d.gateOpen ? 3 : 1); // 小游戏屋今天能玩几局，和 play/rules.js 一样（test-today.mjs 会对）
const cards = (d) => (d.events.some((e) => e.key === 'eco:start') ? Math.min(2, new Set(d.events.filter((e) => e.type === 'lesson' && e.day === d.day && !e.raid && !e.review && !e.side && !e.sprint && e.correct >= LESSON.pass).map((e) => e.unit)).size) : 0); // 门禁卡一天最多 2 张，开过花园行动才有
export const worth = (d = S.derive()) => ({ key: d.keysToday, battle: S.battleStatus(d).unlocked, big: tickets(d).open, mini: miniPass(d), card: cards(d), exp: S.expGate(d) ? Math.max(0, EXPEDITION.perDay - d.expToday) : 0 });
const GAIN = [['key', '学习钥匙', '把'], ['battle', '每日对战', '局'], ['big', '花园行动这些大游戏', '局'], ['mini', '小游戏屋', '局'], ['card', '门禁卡', '张'], ['exp', '派遣打工', '次']];
// 家长关掉的玩法，不说换来了它的局数（派遣没有开关，不在里面）
const USE = { key: ['dungeon', 'chess'], battle: ['battle'], big: ['raid', 'dig', 'tale', 'evo', 'dun'], mini: ['mini'], card: ['raid'] };
export function gained(was, now = worth()) { return GAIN.filter(([k]) => now[k] > was[k] && (!USE[k] || USE[k].some((m) => S.isPlayOn(m)))).map(([k, name, unit]) => ({ k, text: `${k === 'card' && S.gradeNum() <= 2 ? '开门卡' : name} +${now[k] - was[k]} ${unit}` })); }

// 今天点了「先记下」、还等着爸爸妈妈确认的
export const waitToday = (d) => d.pending.filter((p) => p.day === d.day);
export const classOpen = (d) => S.mathOn(d.kid) && d.math.leftToday > 0; // 课堂今天还有有奖的组：做完马上算数，不用等确认
const PLAY = { ok: true, step: '' };
const step = (ic, text, go) => ({ ok: false, left: 0, step: ic, text, go });
const DONE = { ok: false, left: 0, step: '', done: true, text: '今天玩完了' };
const can = (left) => ({ ...PLAY, left, text: left >= 90 ? '能玩' : `能玩，剩 ${left} 局` });
// 等确认的时候：说清楚等的是什么；想马上玩，去课堂过关一组就行
const waiting = (d, n) => ({ ...step('timer', `已记下 ${n} 件，等爸妈确认`, 'tasks:today'), wait: n, ...(classOpen(d) ? { quick: 'study' } : {}) });

function battle(d) {
  const st = S.battleStatus(d); if (st.left) return can(st.left);
  const w = waitToday(d);
  if (!d.todayEarnings.length) return w.length ? waiting(d, w.length) : step('pencil', '还差 1 个任务', 'tasks:today');
  if (!d.gateOpen) return w.some((p) => p.key === 'hw_all') ? waiting(d, w.length) : step('pencil', '还差作业写完', 'tasks:study');
  return DONE;
}
// 地下城、棋局：学习钥匙
function key(d) {
  if (d.keysLeft > 0) return can(d.keysLeft);
  if (classOpen(d)) return step('book', '还差 1 把学习钥匙', 'study');
  const w = waitToday(d).filter((p) => p.cat === 'study');
  return w.length ? waiting(d, w.length) : d.gateOpen && d.keysToday ? DONE : step('pencil', '还差 1 个学习任务', 'tasks:study');
}
// 花园行动、青青世界、木剑、进化：几个大游戏合用的门票，规则和 learn/raid-base.js 的 ticketOf 一样（test-today.mjs 会对）
export function tickets(d) {
  const used = d.lessons.filter((l) => l.raid && l.day === d.day && !l.free).length + d.events.filter((e) => ['dig:go', 'tale:go', 'evo:go', 'dn:go'].includes(e.key) && e.day === d.day).length;
  const need = [[d.todayEarnings.length > 0, 'pencil', '还差 1 个任务', 'tasks:today'], [d.gateOpen, 'pencil', '还差作业写完', 'tasks:study'],
    [d.lessons.some((l) => l.day === d.day && S.lessonPass(l)), 'book', '还差课堂一组', 'study']];
  const open = d.testAll || isDev ? 99 : need.filter((x) => x[0]).length;
  return { used, open, left: Math.max(0, open - used), next: need.find((x) => !x[0]) || null };
}
function big(d, save) {
  const sv = save && S.getRaw().settings?.[`${save}@${d.kid}`];
  if (sv && sv.day === d.day && sv.rest > 5) return { ...PLAY, left: 1, text: '能玩，接着上次的' };
  const t = tickets(d); if (t.left) return can(t.left);
  if (!t.next) return DONE;
  const [, ic, text, go] = t.next; const w = waitToday(d);
  if (ic === 'pencil' && (go === 'tasks:today' ? w.length : w.some((p) => p.key === 'hw_all'))) return waiting(d, w.length);
  return step(ic, text, go);
}
// 家长能关掉一个玩法（shown 是 false 就不摆出来），每天还有一共玩多久的上限（到点了一律「明天再玩」）；规则在 store.js 的 isPlayOn / playLeft
const MODE = { adv: 'adventure', dg: 'dungeon' }; // 名字和 data.js 的 PLAYS 不一样的
export const shown = (k, d = S.derive()) => S.isPlayOn(MODE[k] || k, d.kid);
// 一个游戏今天能不能玩：{ ok, left, text, step 图标, go 差的那一步去哪做, done 今天玩完了, wait 等确认几件 }
export function playState(k, d = S.derive()) {
  if (S.playOver(d)) return { ...DONE, text: '明天再玩' };
  if (k === 'battle') return battle(d);
  if (k === 'dg' || k === 'chess') return key(d);
  if (k === 'raid' || k === 'evo' || k === 'dun') return big(d);
  if (k === 'dig' || k === 'tale') return big(d, k);
  return { ...PLAY, left: 99, text: '能玩' }; // 冒险：动起来就能玩，不限局
}
// 这个游戏今天玩过没有（大厅最上面那张大的，挑还没玩的）
export function playedToday(k, d = S.derive()) {
  if (k === 'battle') return d.battlesToday.length > 0;
  if (k === 'adv') return d.events.some((e) => e.type === 'adventure' && e.day === d.day);
  if (k === 'raid') return d.lessons.some((l) => l.raid && l.day === d.day);
  if (k === 'dg') return d.dg.runsToday > 0;
  if (k === 'chess') return d.chess.today > 0;
  if (k === 'dun') return d.events.some((e) => e.key === 'dn:go' && e.day === d.day);
  return d.events.some((e) => e.key === `${k}:go` && e.day === d.day);
}

// 首页大按钮：按今天的状态指一件最该做的（2.32）。写作业 → 选计划 → 做计划 → 今日复习 → 课堂 → 对战 → 动一动
export function nextStep(d, { planSize, jackMax, bossOpen } = {}) {
  const w = waitToday(d); const wait = (k) => w.some((p) => p.key === k);
  if (!d.gateOpen && !wait('hw_all')) return { go: 'tasks:today', ic: 'pencil', label: '去写作业、打卡' };
  if (!d.todayPlan) return { act: 'plan', ic: 'target', label: `选今天的 ${planSize} 件事` };
  const left = d.todayPlan.keys.filter((k) => S.findTask(k) && !wait(k) && !d.todayEarnings.some((e) => e.key === k));
  if (left.length) { const name = S.findTask(left[0]).label; return { go: 'tasks:today', ic: 'tasks', label: name.length <= 8 ? `去做：${name}` : '去做今天的计划' }; }
  if (bossOpen) return { act: 'boss', ic: 'zombie', label: '选本周 Boss' };
  if (S.mathOn(d.kid)) {
    if (!d.math.reviewToday) return { act: 'review', ic: 'book', label: `今日复习 ${LESSON.reviewN} 题` };
    if (d.math.leftToday >= LESSON.perDay) return { go: 'study', ic: 'book', label: '去课堂学一组' };
  }
  const over = S.playOver(d); const b = playState('battle', d); if (b.ok && shown('battle', d)) return { act: 'battle', ic: 'sword', label: b.left >= 90 ? '去打每日对战' : `去打对战，剩 ${b.left} 局` };
  if (classOpen(d)) return { go: 'study', ic: 'book', label: '再去课堂学一组' };
  if (d.todayCount('jack') < jackMax) return { ex: 'jack', ic: 'sport', label: '起来动一动' };
  return over ? { go: 'plants', ic: 'gamepad', label: '今天都做完啦，看看伙伴' } : { go: 'sport', ic: 'gamepad', label: '今天都做完啦，去玩吧' };
}
