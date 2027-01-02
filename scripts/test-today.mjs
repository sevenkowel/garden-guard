// 「今天还能做什么」自测（2.30～2.33）：node scripts/test-today.mjs。先记下 / 撤回 / 悄悄话 / 建档当天送一局 / 每个游戏能不能玩 / 首页大按钮带去哪，都用真的记录推
import { fileURLToPath } from 'node:url';
const mem = new Map(); globalThis.localStorage = { getItem: (k) => (mem.has(k) ? mem.get(k) : null), setItem: (k, v) => mem.set(k, String(v)), removeItem: (k) => mem.delete(k), key: (i) => [...mem.keys()][i], get length() { return mem.size; } };
globalThis.location ||= { search: '', origin: 'http://x', href: 'http://x/' }; globalThis.window ||= globalThis; globalThis.addEventListener ||= () => {}; globalThis.fetch = () => Promise.reject(new Error('自测不联网')); globalThis.document ||= { addEventListener() {}, querySelector: () => null, visibilityState: 'visible' };
const J = fileURLToPath(new URL('../public/js/', import.meta.url)); const S = await import(`${J}store.js`); const T = await import(`${J}today.js`); const B = await import(`${J}learn/raid-base.js`); const D = await import(`${J}data.js`); const R = await import(`${J}play/rules.js`);
let bad = 0; let n = 0; const ok = (c, t) => { n++; if (!c) { bad++; console.log('✗', t); } };
const kid = (name, grade = '四年级', old = true) => { S.addKid({ nickname: name, grade }); const id = S.kids().slice(-1)[0].id; S.setCurrentKid(id); if (old) S.setProfile({ createdAt: Date.now() - 5 * 864e5 }); return id; };
const d = () => S.derive(); const st = (k) => T.playState(k, d());
const study = (o = {}) => S.addEvent({ type: 'lesson', unit: '4a1', name: '单元', subj: 'math', cat: 'study', correct: 5, total: 5, ru: {}, sun: 4, ...o });
const same = (why) => { const b = B.base(); const t = T.tickets(d()); ok(b.left === Math.min(t.left, b.left) && (b.left > 0) === (t.left > 0) && t.open === b.tk.open, `${why}：大厅的门票和花园行动里算的一样（${t.left} / ${b.left}）`); };

// 建档当天
kid('甲', '四年级', false); ok(S.battleStatus(d()).left === 1 && st('battle').ok, '建档当天不做任务也能打一局');
// 普通的一天：什么都没做
kid('乙'); ok(!st('battle').ok && st('battle').step === 'pencil' && st('battle').go === 'tasks:today', '没做任务：还差 1 个任务，铅笔'); same('一开始');
ok(st('dg').step === 'book' && st('dg').go === 'study', '没钥匙：书，带去课堂'); ok(st('adv').ok, '冒险一直能玩'); ok(T.nextStep(d(), { planSize: 3, jackMax: 3 }).go === 'tasks:today', '首页大按钮先指写作业');
// 先记下
const t1 = S.activeTasks().find((t) => t.key !== 'hw_all' && t.cat !== 'study'); const p1 = S.completeTask(t1.key, { approved: false }); const ev = p1.ev || p1;
ok(T.waitToday(d()).length === 1 && st('battle').wait === 1 && /已记下 1 件，等爸妈确认/.test(st('battle').text), `先记下以后：${st('battle').text}`); ok(st('battle').quick === 'study', '想马上玩：去课堂'); ok(/已记下 1 件/.test(S.battleStatus(d()).why), '对战页的话也改对了');
S.takeBack(ev.id); ok(!T.waitToday(d()).length && st('battle').step === 'pencil', '撤回以后回到还差 1 个任务');
let err = ''; const done = S.completeTask(t1.key, { approved: true }); try { S.takeBack((done.ev || done).id); } catch (e) { err = e.message; } ok(err && d().todayEarnings.length === 1, '爸妈确认过的不能自己撤回');
ok(st('battle').ok && st('battle').left === 1, '做完 1 个能打 1 局'); same('做完一个任务');
// 作业先记下 → 确认
const hw = S.completeTask('hw_all', { approved: false }); ok(T.nextStep(d(), { planSize: 3, jackMax: 3 }).act === 'plan', '作业记下了，大按钮不再催作业'); S.approve((hw.ev || hw).id); ok(d().gateOpen && st('battle').left === 2, '作业写完 2 局'); same('作业写完'); { const l0 = T.tickets(d()).left; S.addEvent({ type: 'rdup', key: 'dn:go', label: '自测', sun: 0 }); ok(T.tickets(d()).left === l0 - 1, '新地下城打一趟，几个大游戏合用的少一局'); same('打了一趟新地下城'); }
// 大按钮一路往下
S.setPlan(S.activeTasks().filter((t) => (t.freq || 'day') === 'day' && t.key !== 'hw_all').slice(0, 3).map((t) => t.key)); const step = () => T.nextStep(d(), { planSize: 3, jackMax: 3 });
ok(step().go === 'tasks:today' && /做/.test(step().label), `有计划没做完：${step().label}`); for (const k of d().todayPlan.keys) if (!d().todayEarnings.some((e) => e.key === k)) S.completeTask(k, { approved: true });
ok(step().act === 'review', `计划做完：${step().label}`); S.addEvent({ type: 'lesson', review: true, unit: 'review', subj: 'math', correct: 5, total: 5, ru: {}, sun: 3 }); ok(step().go === 'study', `复习完：${step().label}`);
const was = T.worth(d()); study(); { const g = T.gained(was, T.worth(d())).map((x) => x.text).join('，'); ok(/学习钥匙 \+1 把/.test(g) && /大游戏 \+1 局/.test(g) && /小游戏屋 \+1 局/.test(g) && /派遣打工 \+\d 次/.test(g), `过关一组换来：${g}`); ok(T.worth(d()).mini === R.playState().left + R.playState().used, '小游戏屋的局数和它自己算的一样'); } same('课堂过关'); ok(d().keysLeft >= 1 && st('chess').ok, '课堂过关一组给钥匙，棋局能玩'); ok(step().act === 'battle', `学过一组：${step().label}`);
for (const l of ['label']) ok(!/→/.test(step()[l]) && step()[l].length <= 14, '大按钮的字放得下、不写路线');
// 今天玩完了
while (S.battleStatus(d()).left > 0 && S.battleStatus(d()).left < 90) S.addEvent({ type: 'battle', waves: 3, sun: 0 }); ok(st('battle').done && st('battle').text === '今天玩完了', '打完了：今天玩完了'); ok(T.playedToday('battle', d()), '记得今天玩过');
for (const k of ['battle', 'adv', 'raid', 'dg', 'chess', 'dig', 'tale', 'evo', 'dun']) { const p = st(k); ok(p.text && (p.ok || p.done || p.go), `${k} 有一句话，差一步的带得过去`); }
// 悄悄话「只是想说说」
kid('丙'); const sun = d().balance; const cut = d().todayPenalty; S.sayTalk('今天有点难过'); const z = d().zombies.find((x) => x.talk);
ok(z && z.note === '今天有点难过' && z.confessed, '寄得出去，家长那边看得到'); ok(d().balance === sun && d().todayPenalty === cut && !d().activeZombies.length, '不生成捣蛋虫、不扣阳光、不减时间'); ok(d().stats.confessions === 0, '不算认错的次数');
S.sayTalk(''); ok(d().zombies.filter((x) => x.talk).length === 2, '一个字不写也能寄'); S.replyConfess(z.id, '抱抱你'); ok(D.TALK.label === '只是想说说', '便签的名字');
// 捣蛋虫的后果只剩扣阳光、当天少玩几分钟
kid('丁'); S.addEvent({ type: 'task', key: 'water', label: '自测', sun: 300 }); S.addEvent({ type: 'boss', key: 'big', look: '', label: '自测', week: S.weekStart(d().day), sun: 0 }); { const h = S.battleStatus(d()).hard; const bal = d().balance; const cap = d().capToday; const req = d().boss?.sportReq; for (const z of D.ZOMBIES.slice(0, 2)) S.addZombie(z.key, '自测');
  ok(d().badZombies.length === 2 && d().balance < bal && d().capToday === cap - d().zombieCut && d().zombieCut > 0, `来了 2 只：阳光 ${bal} → ${d().balance}，少玩 ${d().zombieCut} 分钟`); ok(S.battleStatus(d()).hard === h, '对战没有变难');
  const wk = d().day >= '2026-12-28'; ok(!wk || d().boss.sportReq === req, 'Boss 不回血'); let e2 = ''; try { S.buyReward(S.activeRewards().filter((r) => S.rewardPrice(r) <= d().balance)[0].key); } catch (e) { e2 = e.message; } ok(!e2, `有捣蛋虫也能兑换 ${e2}`); }
// 家庭榜：作业、连续天数只和上周的自己比；课堂比学了几天；课堂过关算进全家宝箱
{ const DAY = 864e5; const at = (day) => new Date(`${day}T10:00:00`).getTime(); const today = S.dayOf(); const ws = S.weekStart(today); const a = kid('戊'); const b = kid('己'); const c0 = S.kids().filter((k) => ![a, b].includes(k.id)); const most = () => Math.max(...c0.map((k) => S.familyBoard().find((r) => r.kid === k.id).classDays)); const row = (id) => S.familyBoard().find((r) => r.kid === id); const hw2 = (id, day) => S.addEvent({ type: 'task', key: 'hw_all', kid: id, sun: 0, label: '自测', ts: at(day), day }); const les = (id, o = {}) => S.addEvent({ type: 'lesson', kid: id, unit: '4a1', correct: 5, total: 5, sun: 4, ru: {}, wrong: [], ...o });
  const lw = S.addDays(ws, -7); hw2(a, lw); hw2(a, S.addDays(lw, 1)); hw2(a, today); hw2(b, today); // 甲上周写了头两天
  const early = Math.round((at(today) - at(ws)) / DAY); ok(row(a).hwLast === Math.min(2, early + 1), `上周到这时候写完 ${row(a).hwLast} 天`); ok(row(b).crowns.includes('hw') && row(b).crowns.includes('streak'), '上周没写、这周写了：有王冠'); ok(row(a).streakLast === 2 && !row(a).crowns.includes('streak'), '上周连了 2 天，这周才 1 天：还没赶上自己');
  hw2(b, lw); ok(row(b).crowns.includes('hw') && row(b).hwDone === row(b).hwLast, '和上周一样多也有，两个孩子能都有');
  const t0 = S.derive(a).team.now.total; les(a); ok(row(a).classDays === 1 && row(a).crowns.includes('study') === most() < 1, '课堂学了 1 天'); les(a, { practice: true, sun: 0 }); les(a, { raid: true }); ok(row(a).classDays === 1 && S.derive(a).team.now.total === t0 + 1, '过关一组算进全家宝箱 1 件；多练、花园行动不算'); les(b); ok(!row(a).crowns.includes('study') && !row(b).crowns.includes('study'), '课堂并列：都不戴'); }
// 家长关掉的玩法不摆出来、不说换来它的局数；每天的游戏时间用完，一律「明天再玩」（12-28 的 playtime.js）
{ const k = kid('己'); S.setScopedSettings('all', { appCapOn: true, appCap: 40, appCapRest: 40 }); ok(T.shown('dg', d()) && T.shown('adv', d()), '一开始都摆着'); S.setPlayOff('dungeon', true, k); ok(!T.shown('dg', d()) && T.shown('dun', d()) && T.shown('chess', d()), '关掉地下城：只收它，雾海传说、棋局还在'); S.setPlayOff('dun', true, k); ok(!T.shown('dun', d()), '雾海传说单独关'); S.setPlayOff('dun', false, k);
  S.setPlayOff('mini', true, k); const was = T.worth(d()); study(); const g = T.gained(was, T.worth(d())).map((x) => x.text).join('，'); ok(/学习钥匙/.test(g) && !/小游戏屋/.test(g), `小游戏屋关了，不说换来它的局数：${g}`);
  ok(st('adv').ok, '时间没用完能玩'); S.logPlay('adventure', 2400); ok(S.playOver(d()) && ['battle', 'adv', 'raid', 'dg', 'chess', 'dig', 'tale', 'evo'].every((x) => st(x).done && !st(x).ok), '时间用完：每个都是明天再玩'); ok(!/去打|去玩/.test(T.nextStep(d(), { planSize: 3, jackMax: 3 }).label), '首页大按钮也不叫去玩'); S.setScopedSettings('all', { appCapOn: false }); }
// 闪光：融合满 6 次一定变，前 5 次一定不变，不靠运气
{ const id = kid('庚'); const f = D.FUSIONS.find((x) => S.shinyCost(x.result)); const r = f.result; S.addEvent({ type: 'fusion', key: r, cost: {}, sun: 0, label: '自测' }); S.addEvent({ type: 'lesson', kid: id, unit: '4a1', correct: 5, total: 5, sun: 4, ru: {}, wrong: [], seeds: Object.fromEntries(Object.keys(S.shinyCost(r)).map((k) => [k, 5000])) }); const got = []; for (let i = 0; i < D.LAB.shiny.need; i++) got.push(S.fuseShiny(r).shiny); ok(got.join() === [...Array(D.LAB.shiny.need - 1).fill(false), true].join() && d().lab.shiny.has(r), `融合满 ${D.LAB.shiny.need} 次变闪光`); }
console.log(bad ? `✗ ${bad} 项没过` : `✓ 今天能做什么：${n} 项都对`); process.exit(bad ? 1 : 0);
