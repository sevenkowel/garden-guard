// 家长中心的规则自测（12-28）：node scripts/test-parent.mjs（约 1 秒）
// 查：每天的游戏上限（上学日 / 周末 / 休息日 / 游戏夜 / 多给几分钟）、玩法开关、小游戏露哪些、阳光系数、不参加排行榜、「点错了」、撤销、改全家会盖掉谁、夸奖的草稿、周报文字
import { fileURLToPath } from 'node:url';
const mem = new Map(); globalThis.localStorage = { getItem: (k) => (mem.has(k) ? mem.get(k) : null), setItem: (k, v) => mem.set(k, String(v)), removeItem: (k) => mem.delete(k), key: (i) => [...mem.keys()][i], get length() { return mem.size; } };
globalThis.location = { search: '', origin: 'http://x', href: 'http://x/' }; globalThis.window ||= globalThis; globalThis.addEventListener ||= () => {}; globalThis.document ||= { addEventListener() {}, querySelector: () => null };
const J = fileURLToPath(new URL('../public/js/', import.meta.url)); let T = new Date(2027, 0, 4, 9, 0, 0).getTime(); Date.now = () => (T += 1000); // 2027-01-04 是周一
const RealDate = Date; globalThis.Date = class extends RealDate { constructor(...a) { super(...(a.length ? a : [T])); } static now() { return (T += 1000); } };
const S = await import(`${J}store.js`); const D = await import(`${J}data.js`); const R = await import(`${J}play/rules.js`);
let bad = 0; let n = 0; const ok = (c, t) => { n++; if (!c) { bad++; console.log('✗', t); } };
const day = (k) => { T += k * 864e5; };
S.addKid({ nickname: '甲', grade: '四年级' }); const A = S.kids().at(-1).id; S.setCurrentKid(A); S.addKid({ nickname: '乙', grade: '一年级' }); const B = S.kids().at(-1).id; S.setCurrentKid(A);
for (const k of S.kids()) if (k.id !== A && k.id !== B) ok(false, `多了一个孩子 ${k.id}`);

// ---------- 每天的上限 ----------
ok(S.playCap() === 40 && S.playLeft() === 40, `上学的日子 40 分钟（${S.playCap()}）`);
S.logPlay('dig', 600); S.logPlay('mini', 90, { sub: 'box' }); S.logPlay('raid', 10); ok(S.derive().plays.length === 2, '不到 20 秒不记');
ok(S.derive().plays[1].sub === 'box' && S.playLeft() === 29, `玩了 11 分半，还剩 29（${S.playLeft()}）`);
S.setLivePlay(A, 28 * 60 + 30); ok(S.playOver(), '正在玩的这一段也算进去'); S.setLivePlay(B, 9999); ok(!S.playOver(), '别的孩子正在玩的不算我的'); S.setLivePlay('', 0);
S.logPlay('evo', 1800); ok(S.playOver() && S.playLeft(S.derive(B)) === 40, '到点了；弟弟的不受影响');
S.givePlayMore(10); ok(S.playLeft() === 9, `今天多给 10 分钟（${S.playLeft()}）`); day(1); ok(S.playLeft() === 40, '第二天重新算，昨天多给的不带过来');
S.setScopedSettings(A, { appCap: 20 }); ok(S.playCap() === 20 && S.playCap(S.derive(B)) === 40, '单独给一个孩子设'); S.setScopedSettings('all', { appCap: 50 }); ok(S.playCap() === 50, '改全家，单独的那份也跟着');
S.markRestDay(); ok(S.playCap() === 90, '今天没作业：按休息日'); day(1); ok(S.playCap() === 50, '周三'); S.setSettings({ familyNight: 3 }); ok(S.playCap() === 90, '家庭游戏夜按宽的'); S.setSettings({ familyNight: -1 }); day(3); ok(S.playCap() === 90, '周六按宽的'); day(2);
S.setScopedSettings('all', { appCapOn: false }); ok(S.playCap() === null && S.playLeft() === null && !S.playOver(), '不设上限'); S.setScopedSettings('all', { appCapOn: true });
S.setScopedSettings('all', { appCap: 0 }); ok(S.playOver(), '设成 0 就是上学日不玩'); S.setScopedSettings('all', { appCap: 40 });
for (const p of D.PLAYS) ok(S.logPlay(p.key, 60), `${p.name}能记`); ok(S.logPlay('other', 60) && !S.logPlay('nope', 60), '没登记的整屏游戏记成其它');
{ const w = S.weekStats(S.derive(), S.weekStart(S.derive().day)); ok(w.appMin === D.PLAYS.length + 1 && Object.keys(w.appBy).length === D.PLAYS.length + 1, `周报每样 1 分钟、一样不少（${w.appMin}）`); }

// ---------- 玩法开关、小游戏 ----------
S.setPlayOff('raid', true, A); ok(!S.isPlayOn('raid', A) && S.isPlayOn('raid', B) && S.isPlayOn('dig', A), '只关一个孩子的一样'); S.setPlayOff('raid', false, 'all'); ok(S.isPlayOn('raid', A), '全家打开，单独关的也打开');
const st = () => R.playState(A); const shown = () => R.GAMES.filter((g) => R.miniOn(g.key, st())).length;
ok(shown() === R.GAMES.length, `默认全摆出来（${shown()}）`);
R.endGame('mush', { lv: 1, win: true, score: 5 }); S.setMiniOn('mush', false, A); ok(!R.miniOn('mush', st()) && shown() === R.GAMES.length - 1 && R.playState(A).best.mush === 1, '家长关掉就没有它，玩过的也一样，进度还在'); ok(R.miniOn('mush', R.playState(B)), '只给一个孩子关，弟弟那边还在');
S.setMiniOn('mush', true, A); ok(R.miniOn('mush', st()) && R.playState(A).best.mush === 1, '打开又回来，进度没变'); S.setMiniOn('gold', false, 'all'); ok(!R.miniOn('gold', st()) && !R.miniOn('gold', R.playState(B)), '全家一起关'); S.setMiniOn('gold', true, 'all');

// ---------- 阳光系数 ----------
const bonus = () => S.derive().events.filter((e) => e.type === 'bonus' && e.kind === 'mg').at(-1)?.sun;
ok(S.gameSunOf(15) === 15, '默认照给'); S.setScopedSettings('all', { gameSun: 50 }); ok(R.endGame('box', { lv: 1, win: true, score: 1 }).sun === 1 && bonus() === 1, '五成：2 点变 1 点'); S.setScopedSettings('all', { gameSun: 0 }); ok(R.endGame('box', { lv: 2, win: true, score: 1 }).sun === 0, '0：过关照记，不发阳光'); ok(st().best.box === 2, '关还是算过了');
S.setScopedSettings('all', { gameSun: 100 });

// ---------- 不参加排行榜 ----------
ok(R.board().kids.length === 2 && S.familyBoard().length === 2, '两个孩子都在榜上'); S.setScopedSettings(B, { rankOff: true }); ok(R.board().kids.length === 1 && S.familyBoard().every((r) => r.kid === A), '乙不参加：甲看不到 TA');
S.setCurrentKid(B); ok(S.familyBoard().length === 1 && S.familyBoard()[0].kid === B && R.board().kids[0].id === B, '乙自己看：只有自己'); S.setCurrentKid(A); S.setScopedSettings(B, { rankOff: false });

// ---------- 不算 / 点错了 / 撤销 ----------
const t = S.activeTasks(A).filter((x) => x.key !== 'hw_all').slice(0, 3); const log = (k) => S.completeTask(k.key, { approved: false });
const e1 = log(t[0]); const e2 = log(t[1]); const e3 = log(t[2]); ok(S.allPending().length === 3, '三件等确认');
S.reject(e1.id); S.reject(e2.id, { slip: true }); ok(S.recentRejects(A) === 1, `点错了不记在「不算」里（${S.recentRejects(A)}）`); ok(S.derive().rejections.some((r) => r.id === e2.id && r.rejectedAt.slip), '孩子那边知道是点错了');
const b0 = S.derive().balance; const ap = S.approve(e3.id); ok(S.derive().balance > b0, '确认了给阳光'); S.undo(ap.id); ok(S.derive().balance === b0 && S.allPending().some((p) => p.id === e3.id), '撤销确认：回到等确认');
{ const r = S.derive().verdict.get(e1.id); S.undo(r.id); ok(S.allPending().some((p) => p.id === e1.id) && S.recentRejects(A) === 0, '撤销不算'); }

// ---------- 改全家会盖掉谁 ----------
ok(!S.overriddenBy('rate').length, '没人单独调过'); S.setScopedSettings(B, { rate: 3 }); ok(S.overriddenBy('rate').join() === B, '乙单独调过'); S.setPlayOff('evo', true, B); ok(S.overriddenBy('playOff', 'evo').join() === B && !S.overriddenBy('playOff', 'dig').length, '一张表里只看那一格');

// ---------- 时间线、夸奖的草稿、周报文字、体检 ----------
const W = await import(`${J}learn/praise.js`); day(7 - new Date().getDay() + 2); // 换到下一周，前面的不混进来
ok(W.praises(S.derive()).length === 1 && W.praises(S.derive())[0].includes('……'), '好几天没记录：给一个能填的开头');
{ const p = (id, more = {}) => S.addEvent({ type: 'task', key: id, label: S.findTask(id)?.label || id, cat: S.findTask(id)?.cat, sun: 5, ...more }); p('hw_all'); p(S.activeTasks().find((x) => x.process).key); S.addEvent({ type: 'lesson', unit: 'x', name: '大数', total: 5, correct: 5, label: '课堂', sun: 0 }); S.logPlay('battle', 300); S.logPlay('battle', 300); S.logPlay('mini', 120, { sub: 'box', name: '推箱子' });
  const d = S.derive(); const l = W.dayLog(d); const u = W.dayNums(d); ok(u.tasks === 2 && u.sets === 1 && u.play === 12, `今天的三个数：${u.tasks} 件、${u.sets} 组、${u.play} 分钟`); ok(l.filter((x) => x.k === 'play').length === 2 && l.some((x) => x.t.includes('推箱子')) && l.every((x, i) => !i || l[i - 1].ts >= x.ts), '同一个游戏合成一条，晚的在前');
  const g = W.praises(d); ok(g.length >= 2 && g.length <= 3 && g.every((t) => [...t].length <= 60 && !/没人提醒|聪明|错了/.test(t)), `草稿 ${g.length} 句，不说看不到的事`);
  const t = W.weekText(d, '甲', { good: ['<b>好</b>'], tips: ['运动有点少'] }); ok(t.startsWith('甲的一周') && !/<|undefined|NaN/.test(t) && /对战 10 分钟/.test(t), '周报文字干净，写着玩了什么');
  const list = S.activeTasks(); const k = W.suggestKeep(list, { [list.at(-1).key]: 1 }); ok(k.length === 18 && k.includes('hw_all') && k.includes(list.at(-1).key) && new Set(k.map((x) => S.findTask(x).cat)).size >= 8, `体检先挑好 ${k.length} 个，每一类都有`);
  const n0 = S.activeTasks().length; S.setTasksEnabled([k[1], k[2]], false, A); ok(S.activeTasks(A).length === n0 - 2 && S.activeTasks(B).length >= n0 - 1, '一次关一批，只关这个孩子的'); S.clearOverrides(A); ok(!S.kidOverrides(A).length && S.activeTasks(A).length === n0, '改回和全家一样'); }

console.log(bad ? `${bad} 项没通过` : `全部通过（${n} 项）`); process.exit(bad ? 1 : 0);
