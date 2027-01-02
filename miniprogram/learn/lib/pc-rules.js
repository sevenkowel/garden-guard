// ⚠️ 自动生成：从 public/js 复制过来，不要在这里改。改 public/js 里的原文件，再运行 scripts/sync-core.sh
// 家长中心 · 规则：一个主题一页。每页先写现在是什么样，再改；看全家时改的是每个孩子，选了一个孩子就只改 TA 的
import { PLAYS, WEEKDAYS, TEAM_GOAL } from '../../web/data.js';
import { openStudyAt } from '../../web/study.js';
import * as S from '../../web/store.js';
import { GOODS, SHOPS, priceOf } from '../../web/sunshop.js';
import { toast, esc, miniRules } from '../../web/app.js';
import { sfx } from '../../web/sound.js';
import { setupDone } from './pc-today.js';
import { P, PAGE, ACT, CH, STEP, H, scopeKid, whoKids, many, kidAv, nameOf, ic, card, note, main, link, seg, toggle, stepper, setRule, setEntry, scopeBar, own } from './pc-kit.js';

const now = () => S.settings(scopeKid());
// 数字：{ 名字: [一格, 最小, 最大, 单位, 说法, 小字] }
const NUM = {
  appCap: [5, 0, 180, '分钟', '上学的日子'], appCapRest: [5, 0, 240, '分钟', '周末、没作业的日子'],
  rate: [1, 1, 20, '阳光', '几点阳光换 1 分钟'], dailyCap: [10, 0, 300, '分钟', '作业写完，一天最多换'], preGateCap: [5, 0, 300, '分钟', '作业没写完，最多换'],
  hwEarlyHour: [1, 0, 22, '点', '几点前写完算早', '0 是不设'], hwEarlySun: [5, 0, 100, '阳光', '早写完多给'],
  moneyRate: [10, 10, 1000, '阳光', '几点阳光换 1 元'], moneyWeekCap: [5, 0, 200, '元', '每周最多换', '0 是不开'],
  bankDay: [1, 0, 10, '%', '小猪每天长'], bankDayCap: [1, 0, 20, '阳光', '小猪每天最多长'], bank3: [1, 0, 50, '阳光', '种 3 天，每 100 多给', '0 是不开'], bank7: [5, 0, 100, '阳光', '种 7 天，每 100 多给'], bank14: [5, 0, 200, '阳光', '种 14 天，每 100 多给'], bankMax: [100, 100, 2000, '阳光', '三个花盆一共最多种'],
  askMax: [1, 1, 30, '道', '每天最多问'], sunShopDay: [10, 10, 2000, '阳光', '一天最多花', '只算在游戏里买的'],
  penaltyCap: [5, 0, 500, '阳光', '每天最多扣'], zombieCapCut: [5, 0, 60, '分钟', '每只没赶走的，少换'], zombieCutMax: [5, 0, 60, '分钟', '加起来最多少换'], gameSun: [25, 0, 200, '%', '游戏里发的阳光'],
};
STEP.rule = { at: (k) => [Number(now()[k]) || 0, NUM[k][0], NUM[k][1], NUM[k][2]], set: (k, v) => setRule(k, v) };
STEP.team = { at: () => [S.teamTarget(), TEAM_GOAL.step, TEAM_GOAL.min, TEAM_GOAL.max], set: (k, v) => { S.setSettings({ teamGoal: v }); sfx.tap(); } };
const numRow = (k) => `<div class="pa-row">${main(NUM[k][4], `${NUM[k][5] || ''}${own(k)}`)}${stepper('rule', k, NUM[k][3])}</div>`;
const onRow = (k, t, s = '', on = now()[k] !== false) => `<div class="pa-row">${main(t, `${s}${own(k)}`)}${toggle('rule', k, on, t)}</div>`;
CH.rule = (k, on) => setRule(k, on);
const rows = (...l) => card(l.join(''));

PAGE.rules = { title: '规则', draw() {
  const s = now(); const off = PLAYS.filter((p) => s.playOff[p.key]).length;
  const R = (go, pic, t, v) => link({ go, pic: ic(pic, 24), t, v });
  return `${scopeBar()}<div class="pa-cols"><div>${card(`${R('r_app', 'timer', 'App 里玩多久', s.appCapOn ? `${s.appCap} / ${s.appCapRest} 分` : '不限')}${R('r_plays', 'gamepad', '玩哪些游戏', off ? `关了 ${off} 个` : '都开着')}${R('r_sun', 'spark', '游戏阳光和家庭榜', `${s.gameSun}%`)}${R('r_time', 'gift', '换游戏时间', `最多 ${s.dailyCap} 分`)}${R('r_hw', 'notebook', '作业', s.hwEarlyHour > 0 ? `${s.hwEarlyHour} 点前` : '没设早写完')}`)}</div>
    <div>${card(`${R('r_class', 'book', '课堂', s.mathClass === true ? '开' : s.mathClass === false ? '关' : '按年级')}${R('r_money', 'ticket', '零花钱', s.moneyWeekCap > 0 ? `每周 ${s.moneyWeekCap} 元` : '没开')}${R('r_shop', 'shop', '在游戏里花阳光', s.sunShopOn !== false ? `一天最多 ${s.sunShopDay}` : '关')}${R('r_bank', 'coins', '阳光银行', s.bankOn !== false ? '开' : '关')}${R('r_zombie', 'zombie', '捣蛋虫', `一天最多扣 ${s.penaltyCap}`)}`)}</div></div>`;
} };

// ---------- App 里玩多久 ----------
PAGE.r_app = { title: 'App 里玩多久', draw() {
  const s = now();
  return `${scopeBar()}${rows(onRow('appCapOn', '每天有上限', '到点以后整屏游戏进不去，学习和任务照常', !!s.appCapOn), ...(s.appCapOn ? [numRow('appCap'), numRow('appCapRest')] : []))}
    ${s.appCapOn ? card(whoKids().map((k) => { const d = S.derive(k.id); const cap = S.playCap(d); return `<div class="pa-row">${kidAv(k.id, 30)}${main(many() ? esc(k.nickname) : '今天', `玩了 ${Math.round(S.playedSec(d) / 60)} 分钟${cap == null ? '' : `，一共 ${cap} 分钟`}`)}${cap == null ? '' : `<button class="btn small ghost" data-a="more-play" data-kid="${k.id}">多给 10 分钟</button>`}</div>`; }).join('')) : ''}
    ${note(`40 和 90 是先填好的，低年级可以少一点。${s.appCapOn ? '到点时正在打的那一局能打完。' : ''}和「阳光换的游戏时间」分开算，那个管 App 外面的游戏`)}
    ${S.settings('').pcSetup?.cap ? '' : '<button class="btn pa-wide" data-a="cap-ok">就按这个时间</button>'}`;
} };
ACT['cap-ok'] = () => { setupDone('cap'); sfx.confirm(); toast('好，定下来了'); H.back(); };

// ---------- 玩哪些游戏 ----------
let mini = null; const loadMini = () => { if (!mini) miniRules().then((m) => { mini = m; H.draw(); }).catch(() => toast('小游戏名单没加载出来，再点一次')); };
const miniState = (k) => mini.miniOn(k, { kid: scopeKid() });
const miniSay = () => { const n = mini.GAMES.filter((g) => !miniState(g.key)).length; return n ? `关了 ${n} 个` : `${mini.GAMES.length} 个都开着`; };
const playMin = (mode) => { const l = whoKids().map((k) => { const d = S.derive(k.id); return [k, Math.round(d.plays.filter((e) => e.day === d.day && e.mode === mode).reduce((a, e) => a + (Number(e.sec) || 0), 0) / 60)]; }).filter((x) => x[1] > 0); return l.length ? `今天玩了 ${l.map(([k, n]) => `${l.length > 1 || (many() && !scopeKid()) ? `${esc(k.nickname)} ` : ''}${n} 分钟`).join('、')}` : ''; };
PAGE.r_plays = { title: '玩哪些游戏', draw() {
  const s = now(); loadMini();
  return `${scopeBar()}${card(PLAYS.map((p) => { const on = !s.playOff[p.key]; return `<div class="pa-row ${on ? '' : 'pa-dim'}"><span class="pa-post"><img src="/sprites/${p.pic}.webp" alt="" data-fill="cover" draggable="false"></span>${main(p.name, [playMin(p.key), own('playOff', (v) => (v ? '关' : '开'), p.key)].filter(Boolean).join(' '))}${toggle('play', p.key, on, p.name)}</div>`; }).join(''))}
    ${s.playOff.mini ? '' : card(link({ t: '小游戏屋里露出哪些', s: '默认全摆出来，想收哪个关哪个', v: mini ? miniSay() : '', go: 'r_mini' }))}
    ${note('关掉以后孩子的游戏大厅里就看不到它，进度、装备都留着，打开就接着玩')}`;
} };
CH.play = (k, on) => setEntry('playOff', k, !on);
const CATS = [['mind', '动脑筋'], ['chess', '下棋'], ['act', '动作'], ['fun', '轻松玩']];
PAGE.r_mini = { title: '小游戏屋里露出哪些', draw() {
  loadMini(); if (!mini) return note('正在拿名单'); const c = P.seg.mini || 'mind'; const n = (x) => mini.GAMES.filter((g) => g.cat === x && miniState(g.key)).length;
  return `${scopeBar()}${seg('mini', CATS.map(([k, t]) => [k, `${t} ${n(k)}`]), c)}${card(mini.GAMES.filter((g) => g.cat === c).map((g) => { const on = miniState(g.key); return `<div class="pa-row ${on ? '' : 'pa-dim'}">${main(g.name, `${g.sub}${own('miniSet', (v) => (v === false ? '关' : '开'), g.key)}`)}${toggle('mini', g.key, on, g.name)}</div>`; }).join(''))}
    ${note('默认全部摆出来。关掉哪个，孩子的小游戏屋里就看不到它，进度留着，打开又回来。孩子还是要学习才能解锁、换局数，这里只管摆不摆出来')}`;
} };
CH.mini = (k, on) => setEntry('miniSet', k, on);

// ---------- 游戏阳光和家庭榜 ----------
PAGE.r_sun = { title: '游戏阳光和家庭榜', draw() {
  const s = now(); const t = S.teamTarget(); const need = TEAM_GOAL.tiers.map(([f]) => Math.max(1, Math.round(t * f)));
  return `${scopeBar()}${rows(numRow('gameSun'))}${note(s.gameSun === 100 ? '100% 是原来的给法。觉得光玩游戏就能攒够奖励，调到 50% 试试；派遣带回的阳光也算，一天一共最多 60；学习、任务、运动给的不受影响' : `现在游戏原来给 10 阳光的，会给 ${Math.round(s.gameSun / 10)}，派遣带回的也一样，一天一共最多 60。学习、任务、运动给的不受影响`)}
    ${many() ? `${card(whoKids().map((k) => `<div class="pa-row">${kidAv(k.id, 30)}${main(`${esc(k.nickname)}参加家庭榜`)}${toggle('rank', k.id, !S.settings(k.id).rankOff, `${k.nickname}参加家庭榜`)}</div>`).join(''))}${note('关掉后，小游戏榜、擂台也不排这个孩子')}
    ${card(`<div class="pa-row">${main('全家每周一起完成')}${stepper('team', 'team', '件')}</div>`)}${note(`做一个任务、课堂过关一组都算一件。做到 ${need.join('、')} 件各开一个宝箱，每人得 ${TEAM_GOAL.tiers.map(([, x]) => x).join('、')} 阳光`)}` : ''}`;
} };
CH.rank = (kid, on) => { S.setScopedSettings(kid, { rankOff: !on }); sfx.tap(); };

// ---------- 换游戏时间 ----------
PAGE.r_time = { title: '换游戏时间', draw() {
  const s = now(); const n = Number(s.familyNight);
  return `${scopeBar()}${rows(numRow('rate'), numRow('dailyCap'), numRow('preGateCap'))}${note(`作业写完那天，最多花 ${s.dailyCap * s.rate} 阳光换 ${s.dailyCap} 分钟。这是换 App 外面的游戏时间，由你来给`)}
    ${card(`<div class="pa-row">${main('家庭游戏夜', '这天一起玩，不花阳光')}</div><div class="pa-days">${[-1, 1, 2, 3, 4, 5, 6, 0].map((x) => `<button class="${n === x ? 'on' : ''}" data-a="night" data-n="${x}">${x < 0 ? '不设' : WEEKDAYS[x].replace('周', '')}</button>`).join('')}</div>`)}`;
} };
ACT.night = (b) => { S.setSettings({ familyNight: Number(b.dataset.n) }); sfx.tap(); };

PAGE.r_hw = { title: '作业', draw() { const s = now(); return `${scopeBar()}${rows(numRow('hwEarlyHour'), numRow('hwEarlySun'))}${note(s.hwEarlyHour > 0 ? `${s.hwEarlyHour} 点前记上「今天作业全部写完」，多给 ${s.hwEarlySun} 阳光` : '早点写完，晚上才有时间玩。现在没设早写完的奖励')}`; } };

// ---------- 课堂 ----------
const CLS = { auto: null, on: true, off: false };
PAGE.r_class = { title: '课堂', draw() {
  const s = now(); const c = Object.keys(CLS).find((k) => CLS[k] === s.mathClass) || 'auto';
  return `${scopeBar()}${card(`<div class="pa-row">${main('数学、英语、语文', `一到五年级${own('mathClass', (v) => (v == null ? '按年级' : v ? '开' : '关'))}`)}</div><div class="pa-seg">${[['auto', '按年级'], ['on', '开'], ['off', '关']].map(([k, l]) => `<button class="${c === k ? 'on' : ''}" data-a="cls" data-k="${k}">${l}</button>`).join('')}</div>`)}
    ${card(whoKids().map((k) => link({ pic: `<span class="pa-av">${kidAv(k.id, 30)}</span>`, t: many() ? `${esc(k.nickname)}学到哪了` : '学到哪了', s: S.mathOn(k.id) ? '不设就按年级和日期估' : '课堂现在关着', a: 'study-at', attrs: `data-kid="${k.id}"` })).join(''))}
    ${rows(onRow('askOn', '拍题讲解', `照片会发给豆包识别，不保存。每天最多 ${s.askMax} 道`, s.askOn === true), ...(s.askOn === true ? [numRow('askMax')] : []))}
    ${note('孩子拍一道不会的数学题，一步一步讲给 TA 听。默认关着，打开以后，课堂里才有「拍一道不会的题」。拍完会先让 TA 盖住姓名。一道大约 2 分钱')}
    ${note('「按年级」：档案里填了年级的孩子自动打开，六年级先按五年级的内容来。对战里的答题、知识护盾只从学过的单元里出')}`;
} };
ACT.cls = (b) => setRule('mathClass', CLS[b.dataset.k]);
ACT['study-at'] = (b) => { sfx.tap(); openStudyAt(b.dataset.kid, many() ? b.dataset.kid : 'all'); };

// ---------- 零花钱、银行、捣蛋虫 ----------
PAGE.r_money = { title: '零花钱', draw() {
  const s = now();
  return `${scopeBar()}${rows(numRow('moneyRate'), numRow('moneyWeekCap'))}${s.moneyWeekCap > 0 ? card(whoKids().map((k) => { const d = S.derive(k.id); const m = S.moneyStatus(d, k.id); const w = d.couponsWaiting.filter((c) => c.money).reduce((a, c) => a + c.money, 0); return `<div class="pa-row">${kidAv(k.id, 30)}${main(`${many() ? `${esc(k.nickname)}：` : ''}这周换了 ${m.week} 元，还能换 ${m.left} 元`, `${m.purse ? `你替 TA 收着 ${m.purse} 元。` : ''}${w ? `等你兑现 ${w} 元。` : ''}银行里 ${d.piggy.total} 阳光`)}</div>`; }).join('')) : ''}
    ${note(s.moneyWeekCap > 0 ? `${s.moneyRate} 阳光 = 1 元，没换的能留 4 周。孩子选「先攒着」的钱由你收着；选「现在要」的，给了钱在「今天」里点「兑现了」` : '零花钱现在没开')}`;
} };
// 在游戏里花阳光：开不开、一天最多花多少、每样多少（货单在 sunshop.js，没摆出来卖的这里也不列）
STEP.price = { at: (k) => [priceOf(k, now()), ...GOODS[k].lim], set: (k, v) => setEntry('sunShopPrice', k, v) };
PAGE.r_shop = { title: '在游戏里花阳光', draw() {
  const s = now(); const on = s.sunShopOn !== false; const l = Object.keys(GOODS).filter((k) => GOODS[k].on); const dear = l.filter((k) => priceOf(k, s) > s.sunShopDay).map((k) => `「${GOODS[k].n}」`);
  return `${scopeBar()}${rows(onRow('sunShopOn', '让孩子在游戏里花阳光', '关了就买不了新的，已经买的都还在', on), ...(on ? [numRow('sunShopDay')] : []))}
    ${on ? card(l.map((k) => `<div class="pa-row">${main(GOODS[k].n, `${SHOPS[GOODS[k].shop]}，${GOODS[k].unit}${own('sunShopPrice', (v) => v ?? GOODS[k].sun, k)}`)}${stepper('price', k, '阳光')}</div>`).join('')) : ''}
    ${on && dear.length ? note(`${dear.join('、')}比一天的上限还贵，孩子买不了`) : ''}
    ${card(whoKids().map((k) => `<div class="pa-row">${kidAv(k.id, 30)}${main(`${many() ? `${esc(k.nickname)}：` : ''}今天在游戏里花了 ${S.derive(k.id).shop.today} 阳光`)}</div>`).join(''))}
    ${note('只卖点心这类小东西，不卖武器和装备，不买也照样能玩。换奖励、换游戏时间、零花钱不算进这个上限。买错了，在「周报」的「流水」里点那一条就能撤销，阳光退回')}`;
} };
PAGE.r_bank = { title: '阳光银行', draw() { const s = now(); const on = s.bankOn !== false; return `${scopeBar()}${rows(onRow('bankOn', '打开阳光银行', '存着不花，阳光自己会长'))}${on ? `<div class="pa-cols"><div>${rows(numRow('bankDay'), numRow('bankDayCap'), numRow('bankMax'))}</div><div>${rows(numRow('bank3'), numRow('bank7'), numRow('bank14'))}</div></div>` : ''}${note(on ? `小猪里的随时能拿；种进花盆的到日子才能收，提前挖只拿回本金。花盆全种满 14 天，大约每周多给 ${Math.round((s.bankMax * s.bank14) / 200)} 阳光` : '关着的时候不能存新的，已经存的照样能拿回来')}`; } };
PAGE.r_zombie = { title: '捣蛋虫', draw() { const s = now(); return `${scopeBar()}${rows(numRow('penaltyCap'), numRow('zombieCapCut'), numRow('zombieCutMax'))}${note('没赶走的捣蛋虫只有两样后果：扣阳光、当天游戏时间变少。赶走以后，扣的阳光还一半，时间马上还回来')}`; } };
