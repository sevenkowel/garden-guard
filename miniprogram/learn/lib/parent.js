// ⚠️ 自动生成：从 public/js 复制过来，不要在这里改。改 public/js 里的原文件，再运行 scripts/sync-core.sh
import { window, document, location, confirm, Blob, Image, URL } from '../../dom/globals.js';
// 家长中心：确认任务、夸夸卡、记僵尸、赶走僵尸、流水撤销、设置、数据备份、家长指南

import { ZOMBIES, EXERCISES, WEEKDAYS, ZOMBIE_DAYS, GRAD_DAYS, GRAD_WINDOW, HABIT_SUN, CATEGORIES, FREQ_NAME, REWARD_CATS, GIFT_DAILY, TEAM_GOAL, SKIN_THEMES, PLANTS } from '../../web/data.js';
import { openStudyAt } from '../../web/study.js';
import * as S from '../../web/store.js';
// 他 / 她：按孩子档案里的性别（没选就用「他」）
const ta = (kid) => (S.genderOf(kid) === 'girl' ? '她' : '他');
import { unitById as unitOf } from './index.js';
import { paperCard, openPaper, openPaperForm } from './paper.js';
import { zombieSvg, plantSvg, SKIN_OWNER, uiIcon, gameIcon, taskIcon } from '../../web/art.js';
import { modal, toast, askPin, confirmBox, esc, profileForm, bindAvatarPick, readProfileForm, weekHighlights, growthItems, firstConnect } from '../../web/app.js';
import { sfx } from '../../web/sound.js';

const typeName = {
  task: '任务', exercise: '运动', zombie: '僵尸', redeem: '赶走', spend: '兑换', bonus: '奖励', pledge: '合买', family_buy: '合买兑换', deliver: '兑现',
  card: '夸夸卡', restday: '休息日', approve: '确认', reject: '这次不算',
  wish: '心愿', wish_price: '心愿定价', wish_decline: '心愿不行', paper: '试卷错题', paper_off: '删掉试卷', boss: 'Boss', graduate: '毕业',
  fusion: '融合', adventure: '冒险', upgrade: '升级', raid: '夜袭', battle: '对战', sport: '运动打卡', skin: '皮肤', activate: '激活卡牌', gift: '送种子', growth: '成长记录',
};
const IDLE_MS = 3 * 60_000;

let ptab = 'today';
// 底部菜单：5 组，每组里的页面用页顶的分段按钮切换；退出单独一个圆按钮
const SECTIONS = [
  ['today', 'inbox', '待处理', [['today', '待处理']]],
  ['act', 'heart', '表现', [['cards', '夸夸'], ['zombie', '记僵尸'], ['redeem', '赶走'], ['whisper', '悄悄话'], ['growth', '成长']]],
  ['week', 'chart', '周报', [['week', '周报'], ['ledger', '阳光流水']]],
  ['tasks', 'tasks', '任务', [['tasks', '任务库'], ['shop', '商店'], ['skins', '皮肤']]],
  ['set', 'gear', '设置', [['kids', '孩子'], ['settings', '规则'], ['data', '数据'], ['guide', '家长指南']]],
];
const secOf = (tab) => SECTIONS.find((x) => x[3].some(([k]) => k === tab)) || SECTIONS[0];
const lastTab = {}; // 每组上次看的是哪一页，点底部菜单回到那一页
let m = null;
let unsub = null;
let idleTimer = null;
let zombieDraft = null;
let prevKid = null; // 打开家长中心前在玩的孩子，关闭时切回去
// 家长中心只有一个「看谁」：all = 全家（看所有孩子、改全家统一的设置），或者某个孩子的 id（只看他、只改他）
let scope = 'all';

export function isParentOpen() {
  return !!m;
}

function resetIdle() {
  clearTimeout(idleTimer);
  idleTimer = setTimeout(() => { if (m) { m.close(); toast('🔒 家长中心太久没操作，已自动锁上'); } }, IDLE_MS);
}

// 选图片时手机会切到相册（页面变成后台），这时不能自动锁上
let pickingFile = false;
function onHidden() {
  if (document.hidden && m && !pickingFile) m.close();
}

export function openParent() {
  const d0 = S.derive();
  if (S.allPending().length || d0.gradEligible.length || d0.wishes.some((w) => w.status === 'pending')) ptab = 'today';
  zombieDraft = null;
  prevKid = S.currentKid();
  scope = 'all';
  // 家长中心用自己的一套配色（柔和暖灰）：它和从它里面打开的弹框都按 body.pc-open 换样式
  document.body.classList.add('pc-open');
  m = modal('<div id="pc"></div>', {
    wide: true,
    className: 'pc-sheet',
    dismissible: false,
    onClose: () => {
      unsub?.();
      document.body.classList.remove('pc-open');
      clearTimeout(idleTimer);
      document.removeEventListener('visibilitychange', onHidden);
      m = null;
      if (prevKid && S.currentKid() !== prevKid) S.setCurrentKid(prevKid, { remember: false });
    },
  });
  m.el.parentElement.classList.add('pc-bg'); // 小程序里用来把家长中心的标题行并进导航栏那一行
  unsub = S.subscribe(() => { if (m) draw(); });
  document.addEventListener('visibilitychange', onHidden);
  m.el.addEventListener('pointerdown', resetIdle);
  m.el.addEventListener('input', (e) => {
    resetIdle();
    // 同步刷新界面时保留正在输入的文字
    if (e.target.id === 'z-note' && zombieDraft) zombieDraft.note = e.target.value;
    if (e.target.id === 'card-note') cardNote = e.target.value;
  });
  resetIdle();
  draw();
}

function download(name, text, type) {
  const blob = new Blob([text], { type });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 2000);
}

function ago(ts) {
  if (!ts) return '从没同步过';
  const min = Math.round((Date.now() - ts) / 60000);
  if (min < 1) return '刚刚';
  if (min < 60) return `${min} 分钟前`;
  if (min < 1440) return `${Math.round(min / 60)} 小时前`;
  return `${Math.round(min / 1440)} 天前`;
}

const time = (ts) => new Date(ts).toTimeString().slice(0, 5);

function dayLabel(day, today) {
  const diff = S.daysBetween(day, today);
  if (diff === 0) return '今天';
  if (diff === 1) return '昨天';
  return day.slice(5);
}


// ---------- 公共小部件 ----------

const multiKids = () => S.kids().length > 1;
const kidAv = (id, size = 24) => plantSvg(S.profile(id)?.avatar || 'pea', size);
const scopeKid = () => (scope === 'all' || !multiKids() ? '' : scope);
function fixScope() {
  if (scope !== 'all' && !S.kids().some((k) => k.id === scope)) scope = 'all';
}
// 现在看的是哪些孩子：全家 = 所有孩子
const whoKids = () => { fixScope(); return scope === 'all' ? S.kids() : S.kids().filter((k) => k.id === scope); };
// 只看一个孩子时是他（一个孩子的家庭永远是他）；全家时是 null
const oneKid = () => { const l = whoKids(); return l.length === 1 ? l[0].id : null; };
const showAv = () => whoKids().length > 1; // 列表里混着几个孩子时，每条带头像
// 选了某个孩子：全局「看谁」换成他，游戏里的当前孩子也切过去（关闭家长中心时会切回来）
function setWho(k) {
  scope = k;
  actKid = null;
  zombieDraft = null;
  if (k !== 'all' && k !== S.currentKid()) S.setCurrentKid(k, { remember: false }); else draw();
}
// 夸夸、记僵尸、成长、周报只能对一个孩子做：右上角是「全家」时，在页面里临时选一个（不改右上角）
let actKid = null;
const pageKid = () => oneKid() || (S.kids().some((k) => k.id === actKid) ? actKid : null);
function kidPicker(label) {
  if (oneKid()) return '';
  return `<div class="pc-label">${label}</div>
    <div class="pc-kidpick">${S.kids().map((k) => `<button data-actkid="${k.id}" class="${actKid === k.id ? 'on' : ''}">${kidAv(k.id, 30)}<b>${esc(k.nickname)}</b></button>`).join('')}</div>`;
}

// 任务库、规则：一条醒目的色条写明改的是全家还是某个孩子（换人只用右上角那一个按钮）
function scopeStrip() {
  if (!multiKids()) return '';
  fixScope();
  return scope === 'all'
    ? `<div class="pc-scope all">${uiIcon('friends', 24)}<span>正在改<b>全家</b>：每个孩子都按这里来，孩子单独调过的这一项也会改回来</span></div>`
    : `<div class="pc-scope kid">${kidAv(scope, 24)}<span>正在改<b>${esc(S.kidName(scope))}</b>：只改他，改过的项会标「单独」，没改的跟全家</span></div>`;
}

// 选孩子：一个按钮 + 面板，几个孩子都放得下；任务库、规则页多一行「全家统一」
// 右上角「看谁」：全家 + 每个孩子；整个家长中心共用这一个选择，换页不变
function openKidPick() {
  fixScope();
  const rows = [
    ['all', uiIcon('friends', 36), '全家', '看所有孩子 · 改设置对每个孩子生效'],
    ...S.kids().map((k) => {
      const n = S.derive(k.id).pending.length;
      return [k.id, kidAv(k.id, 36), k.nickname, n ? `${n} 件待确认` : `只看${ta(k.id)} · 改设置只对${ta(k.id)}生效`];
    }),
  ];
  const km = modal(`<div class="bm-head"><h3>看谁？</h3></div>
    <div class="pc-picklist">${rows.map(([k, av, name, note]) => `<button data-k="${k}" class="${scope === k ? 'on' : ''}">${av}<b>${esc(name)}</b><small>${esc(note)}</small>${scope === k ? '<i>✓</i>' : ''}</button>`).join('')}</div>`,
  { close: true, className: 'pc-pick' });
  km.el.addEventListener('click', (e) => {
    const b = e.target.closest('button[data-k]');
    if (!b) return;
    km.close();
    sfx.tap();
    setWho(b.dataset.k);
  });
}

// 数字调节：− 数字 ＋，中间的数字也能直接点开输入；改了马上保存
const STP = {
  task: { step: 1, min: 0, max: 500, set: (k, v) => S.setTaskSun(k, v, scope) },
  reward: { step: 10, min: 1, max: 99999, set: (k, v) => S.setRewardPrice(k, v) },
};
function stepper(kind, key, val, unit = '') {
  return `<div class="pc-step"><button data-stp="${kind}" data-key="${key}" data-d="-1" aria-label="减少">−</button><input type="number" inputmode="numeric" data-stpin="${kind}" data-key="${key}" value="${val}" aria-label="数值"><button data-stp="${kind}" data-key="${key}" data-d="1" aria-label="增加">＋</button>${unit ? `<small>${unit}</small>` : ''}</div>`;
}
const clampStp = (kind, v) => Math.max(STP[kind].min, Math.min(STP[kind].max, Math.round(Number(v) || 0)));

// 弹框里的小调节器（不马上保存，点「好」才保存）
function localStepper(name, val) {
  return `<div class="pc-step"><button data-ls="${name}" data-d="-1" aria-label="减少">−</button><input type="number" inputmode="numeric" data-lsin="${name}" value="${val}" aria-label="数值"><button data-ls="${name}" data-d="1" aria-label="增加">＋</button></div>`;
}
function bindLocalSteppers(el, state, steps) {
  el.addEventListener('click', (e) => {
    const b = e.target.closest('button[data-ls]');
    if (!b) return;
    const [step, min, max] = steps[b.dataset.ls];
    const inp = el.querySelector(`[data-lsin="${b.dataset.ls}"]`);
    const v = Math.max(min, Math.min(max, (Number(inp.value) || 0) + Number(b.dataset.d) * step));
    inp.value = v;
    state[b.dataset.ls] = v;
  });
  el.addEventListener('input', (e) => { if (e.target.dataset.lsin) state[e.target.dataset.lsin] = Number(e.target.value) || 0; });
}

const iconPick = (list, cur, attr) => `<div class="icon-pick">${list.map((ic) => `<button data-${attr}="${ic}" class="${cur === ic ? 'sel' : ''}">${ic}</button>`).join('')}</div>`;

// 列表里的一组：标题 + 数量 + 行
const pcGroup = (icon, title, n, rows, extra = '') => (n ? `<div class="pc-group"><div class="pc-h">${uiIcon(icon, 22)}<span>${title}</span><span class="count">${n}</span>${extra}</div><div class="pc-list">${rows}</div></div>` : '');

// ---------- 待处理：所有孩子要你处理的事，按类型分组，每条一行 ----------

// 待兑现：孩子兑换了、还没兑现的奖励（所有孩子；合买的只算一张）
function allWaitingCoupons() {
  const seen = new Map();
  for (const k of whoKids()) for (const c of S.derive(k.id).couponsWaiting) if (!seen.has(c.id)) seen.set(c.id, { ...c, kid: k.id });
  return [...seen.values()].sort((a, b) => a.ts - b.ts);
}

// 悄悄话：最近 7 天没回的算「待处理」；更早的只在悄悄话页里列出来
const WHISPER_QUICK = ['谢谢你告诉我，你很勇敢！', '没关系，我们一起想办法。', '说出来就好，爸爸妈妈不生气。'];
function unrepliedWhispers(d) {
  const from = S.addDays(d.day, -6);
  return d.zombies.filter((z) => z.confessed && !z.reply && z.day >= from);
}
const allOf = (pick) => whoKids().flatMap((k) => pick(S.derive(k.id)).map((x) => ({ ...x, kid: x.kid || k.id })));
const findZombie = (id) => S.kids().flatMap((k) => S.derive(k.id).zombies).find((z) => z.id === id);
const findWish = (id) => S.kids().flatMap((k) => S.derive(k.id).wishes).find((w) => w.id === id);

function todayTab(d) {
  const multi = showAv();
  const ids = new Set(whoKids().map((k) => k.id));
  const pending = S.allPending().filter((p) => ids.has(p.kid || S.FIRST_KID)).sort((a, b) => b.ts - a.ts);
  const total = pending.reduce((a, p) => a + p.sun, 0);
  const coupons = allWaitingCoupons();
  const whispers = allOf(unrepliedWhispers);
  const wishes = allOf((dk) => dk.wishes.filter((w) => w.status === 'pending'));
  const grads = allOf((dk) => dk.gradEligible.map((g) => ({ ...g, id: g.task.key })));
  const zombies = allOf((dk) => dk.activeZombies);
  const av = (id) => (multi ? `<span class="pc-av">${kidAv(id || S.FIRST_KID, 30)}</span>` : '');
  const kidsToday = whoKids().map((k) => {
    const dk = S.derive(k.id);
    return `<div class="pc-kidday">${multiKids() ? kidAv(k.id, 28) : uiIcon('calendar', 26)}<b>${multiKids() ? esc(k.nickname) : '今天'}</b>
      <span>☀️ ${dk.todayEarned}</span><span>🎮 ${dk.todayMinutes}/${dk.capToday}</span>
      ${dk.restToday ? '<span class="chip green">休息日</span>' : `<button class="btn small ghost" data-a="restday" data-kid="${k.id}">今天没作业</button>`}</div>`;
  }).join('');
  const groups = [
    pcGroup('inbox', '等你确认', pending.length, pending.map((p) => `
      <div class="pc-row">${av(p.kid)}<div class="pc-row-main"><b>${esc(p.label)}</b><small>☀️ +${p.sun}${p.reps ? ` · ${p.reps} 次` : ''}${p.surprise ? ' · 惊喜双倍' : ''} · ${dayLabel(p.day, d.day)} ${time(p.ts)}</small></div>
        <button class="btn small ghost" data-a="reject" data-id="${p.id}">不算</button><button class="btn small" data-a="approve" data-id="${p.id}">确认</button></div>`).join(''),
      // 12-18 全部确认放标题行右边（原来吸底，在小程序里会飘在列表中间）
      pending.length > 1 ? `<button class="btn small pc-h-all" data-a="approve-all">全部确认 +${total} ☀️</button>` : ''),
    pcGroup('ticket', '等你兑现', coupons.length, coupons.map((c) => {
      const age = S.daysBetween(c.day, d.day);
      return `<div class="pc-row">${multi ? `<span class="pc-av">${c.family ? uiIcon('friends', 30) : kidAv(c.kid, 30)}</span>` : ''}<div class="pc-row-main"><b>${esc(c.label)}</b><small>${dayLabel(c.day, d.day)}兑换${age >= 3 ? ` · <span class="late-tag">等了 ${age} 天</span>` : ''}</small></div>
        <button class="btn small" data-a="deliver" data-id="${c.id}">兑现了</button></div>`;
    }).join('')),
    // 草坪上的僵尸：孩子做到了赶走办法、来告诉你时，在这里点「赶走」
    pcGroup('zombie', '草坪上的僵尸', zombies.length, zombies.map((z) => {
      const def = ZOMBIES.find((x) => x.key === z.key);
      return `<div class="pc-row">${av(z.kid)}<span class="pc-ic">${zombieSvg(z.key, 40)}</span><div class="pc-row-main"><b>${esc(z.zombie)}</b><small>做到：${esc(def?.redeem || '')} · 还剩 ${z.daysLeft} 天</small></div>
        <button class="btn small" data-a="redeem" data-id="${z.id}">赶走${z.sun ? ` +${Math.floor(z.sun / 2)}` : ''}</button></div>`;
    }).join('')),
    pcGroup('mail', '悄悄话', whispers.length, whispers.map((z) => `
      <div class="pc-row">${av(z.kid)}<div class="pc-row-main"><b>${esc(z.label)}</b><small>${z.note ? `“${esc(z.note)}”` : '没写想说的话'}</small></div>
        <button class="btn small" data-a="whisper-reply" data-id="${z.id}">回复</button></div>`).join('')),
    pcGroup('star', '心愿', wishes.length, wishes.map((w) => `
      <div class="pc-row">${av(w.kid)}<div class="pc-row-main"><b>${esc(w.note)}</b><small>${dayLabel(w.day, d.day)}许的愿</small></div>
        <button class="btn small" data-a="wish-open" data-id="${w.id}">定价</button></div>`).join('')),
    pcGroup('cap', '可以毕业', grads.length, grads.map((g) => `
      <div class="pc-row">${av(g.kid)}<span class="pc-ic">${taskIcon(g.task, 30)}</span><div class="pc-row-main"><b>${esc(g.task.label)}</b><small>最近 ${GRAD_WINDOW} 天做了 ${g.days} 天</small></div>
        <button class="btn small" data-a="graduate" data-key="${g.task.key}" data-kid="${g.kid}">毕业</button></div>`).join('')),
  ].join('');
  const none = !pending.length && !coupons.length && !zombies.length && !whispers.length && !wishes.length && !grads.length;
  return `
    <div class="pc-card pc-today">${kidsToday}</div>
    ${none ? `<div class="pc-done">${uiIcon('star', 26)} 都处理完了</div>` : groups}`;
}

function openWhisperReply(id) {
  const z = findZombie(id);
  if (!z) return;
  const km = modal(`<div class="bm-head"><h3>回复悄悄话</h3></div>
    <div class="wh-what">${zombieSvg(z.key, 40)}<b>${esc(z.label)}</b></div>
    <div class="wh-bubble me"><small>孩子说</small>${z.note ? esc(z.note) : '<span class="muted">（没写想说的话）</span>'}</div>
    <div class="wh-quick">${WHISPER_QUICK.map((q, i) => `<button class="wh-qbtn" data-qi="${i}">${q}</button>`).join('')}</div>
    <textarea id="wh-text" class="pc-ta" maxlength="60" rows="3" placeholder="先肯定他说实话的勇气" aria-label="回复">${esc(z.reply?.note || '')}</textarea>
    <div class="row even-btns modal-foot"><button class="btn ghost" data-r="x">取消</button><button class="btn" data-r="ok">回复</button></div>`,
  { dismissible: false });
  km.el.addEventListener('click', (e) => {
    const b = e.target.closest('button');
    if (!b) return;
    if (b.dataset.qi != null) { km.el.querySelector('#wh-text').value = WHISPER_QUICK[Number(b.dataset.qi)]; sfx.tap(); return; }
    if (b.dataset.r === 'x') { km.close(); return; }
    if (b.dataset.r === 'ok') {
      try { S.replyConfess(id, km.el.querySelector('#wh-text').value); } catch (err) { toast(`⚠️ ${esc(err.message)}`); return; }
      km.close();
      sfx.win();
      toast(`✅ 回复好了，${esc(S.kidName(z.kid || S.currentKid()))}打开游戏就能看到`);
    }
  });
}

function openWishPrice(id) {
  const w = findWish(id);
  if (!w) return;
  const st = { price: 300 };
  const km = modal(`<div class="bm-head"><h3>给「${esc(w.note)}」定价</h3></div>
    <div class="pc-quick-prices">${[100, 300, 500, 1000].map((n) => `<button data-qp="${n}">${n}</button>`).join('')}</div>
    <div class="pc-step-row"><span>阳光</span>${localStepper('price', st.price)}</div>
    <div class="muted pc-hint">认真的一天约赚 100～150 阳光</div>
    <div class="row even-btns modal-foot"><button class="btn ghost" data-r="no">这次不行</button><button class="btn" data-r="ok">定价</button></div>`,
  { close: true });
  bindLocalSteppers(km.el, st, { price: [50, 1, 5000] });
  km.el.addEventListener('click', async (e) => {
    const b = e.target.closest('button');
    if (!b) return;
    if (b.dataset.qp) { st.price = Number(b.dataset.qp); km.el.querySelector('[data-lsin="price"]').value = st.price; sfx.tap(); return; }
    if (b.dataset.r === 'ok') {
      try { S.priceWish(id, st.price); } catch (err) { toast(`⚠️ ${esc(err.message)}`); return; }
      km.close(); sfx.coin(); toast('⭐ 已定价，他下次打开就能看到');
    }
    if (b.dataset.r === 'no') {
      km.close();
      const reason = await askReason(`心愿「${w.note}」这次不行`);
      if (reason) { try { S.declineWish(id, reason); toast('已告诉他原因'); } catch (err) { toast(`⚠️ ${esc(err.message)}`); } }
    }
  });
}

// ---------- 皮肤管理：点一个皮肤进编辑；「全部」只列系列 ----------

let skinMgrSeries = 'all';

// 主题皮肤 6 组 + 家里做的 + 12-26 下架的旧皮肤（只看，买过的还能穿、能换新的）
const skinGroups = () => [...Object.entries(SKIN_THEMES).map(([k, x]) => [k, x.name, (sk) => sk.theme === k]), ['own', '家里做的', (sk) => sk.custom], ['old', '下架的旧皮肤', (sk) => sk.old]];
function skinsTab() {
  const all = S.allSkins();
  const edited = all.filter((sk) => sk.edited && !sk.old).length;
  const g = skinGroups().find(([k]) => k === skinMgrSeries);
  if (g) {
    const shown = all.filter(g[2]); const old = g[0] === 'old';
    return `
      <div class="pc-sub-head"><button class="pc-back" data-skinmgr="all">‹ 皮肤</button><b>${g[1]}</b><span class="muted">${shown.length} 个</span>${g[0] === 'own' ? '<button class="btn small" data-a="skin-new">＋ 新皮肤</button>' : ''}</div>
      <div class="pc-list">${shown.map((sk) => { const who = SKIN_OWNER[sk.key] || 'pea'; const n = old ? S.skinOwners(sk.key) : 0; return `
        <button class="pc-row pc-tap ${sk.off ? 'off' : ''}" ${old ? 'disabled' : `data-a="skin-edit" data-key="${sk.key}"`}>
          <span class="smr-art">${plantSvg(who, 52, false, sk.key)}</span>
          <div class="pc-row-main"><b>${esc(sk.name)}</b><small>${old ? (n ? `${n} 个孩子还留着` : '没有孩子留着') : `${sk.custom ? '自己做的' : esc(PLANTS[who]?.name || '')} · ${sk.price} 阳光${sk.edited ? ' · 改过' : ''}${sk.off ? ' · 已下架' : ''}`}</small></div>${old ? '' : '<i class="pc-go">›</i>'}</button>`; }).join('') || '<div class="pc-done">还没有，点右上角做一件</div>'}</div>`;
  }
  return `
    <div class="pc-toolbar"><button class="btn small" data-a="skin-new">＋ 新皮肤</button>${edited ? `<button class="btn small ghost" data-a="skin-reset-all">全部恢复默认（${edited}）</button>` : ''}</div>
    <div class="pc-list">${skinGroups().map(([k, name, f]) => {
      const n = all.filter(f);
      return `<button class="pc-row pc-tap" data-skinmgr="${k}"><span class="pc-ic">${SKIN_THEMES[k] ? `<img src="/sprites/skins/badge_${k}.webp" width="34" height="34" alt="" draggable="false">` : uiIcon('shirt', 30)}</span><div class="pc-row-main"><b>${name}</b><small>${n.length} 个${k !== 'old' && n.some((sk) => sk.edited) ? ' · 有改动' : ''}${k !== 'old' && n.some((sk) => sk.off) ? ' · 有下架' : ''}</small></div><i class="pc-go">›</i></button>`;
    }).join('')}</div>`;
}

// ---------- 孩子：每个孩子一行，点进去改密码、档案、本机专用 ----------

function kidsTab() {
  const list = S.kids();
  const bound = S.boundKid();
  return `
    <div class="pc-list">${list.map((k) => {
      const d = S.derive(k.id);
      const own = S.kidOverrides(k.id).length;
      const tags = [k.pinHash ? '已设密码' : '<span class="warn-t">没设密码</span>', bound === k.id ? '这台设备专用' : '', own ? `${own} 项单独设置` : ''].filter(Boolean).join(' · ');
      return `<button class="pc-row pc-tap" data-a="kid-open" data-id="${k.id}"><span class="pc-av">${kidAv(k.id, 44)}</span>
        <div class="pc-row-main"><b>${esc(k.nickname)}${k.grade ? ` <span class="muted">${esc(k.grade)}</span>` : ''}</b><small>Lv.${d.level.level} · ☀️ ${d.balance} · ${tags}</small></div><i class="pc-go">›</i></button>`;
    }).join('')}</div>
    <button class="btn ghost block" data-a="kid-add" style="margin-top:12px">＋ 添加孩子</button>`;
}

function openKidSheet(id) {
  const k = S.kids().find((x) => x.id === id);
  if (!k) return;
  const bound = S.boundKid() === id;
  const km = modal(`<div class="bm-head"><h3>${esc(k.nickname)}</h3></div>
    <div class="pc-picklist">
      <button data-k="pin">${uiIcon('lock', 30)}<b>${k.pinHash ? '改密码' : '设密码'}</b><small>孩子进花园时输入</small></button>
      <button data-k="edit">${uiIcon('pencil', 30)}<b>改档案</b><small>昵称、头像、年级</small></button>
      <button data-k="bind">${uiIcon('home', 30)}<b>${bound ? '取消本机专用' : '设为本机专用'}</b><small>${bound ? '改回共用，打开后先选人' : `打开就直接进${ta(k.id)}的花园`}</small></button>
    </div>`, { close: true });
  km.el.addEventListener('click', async (e) => {
    const a = e.target.closest('button[data-k]')?.dataset.k;
    if (!a) return;
    km.close();
    if (a === 'pin') await setKidPinFlow(k);
    if (a === 'edit') kidFormModal(`${esc(k.nickname)}的档案`, k, (v) => { S.setProfile(v, { kid: k.id }); toast('✅ 已保存'); });
    if (a === 'bind') {
      S.setBoundKid(bound ? '' : id);
      if (!bound) prevKid = id;
      toast(!bound ? `📱 这台设备以后直接进${esc(S.kidName(id))}的花园` : '这台设备改回共用：打开后先选人');
    }
  });
}

// ---------- 📊 周报：本周和上周对比 ----------

// 给家长的小建议：根据这周和上周的数据（只显示最要紧的两条）
function weekTips(w, last) {
  const t = [];
  if (w.zombies > last.zombies) t.push(`僵尸比上周多了 ${w.zombies - last.zombies} 只，先找他聊聊原因，别急着加罚。`);
  if (!w.cards) t.push('这周还没发夸夸卡，找一件具体的小事夸夸他。');
  if (w.hwDays < 4 && w.tasks) t.push('作业写完的天数偏少，看看是不是开始得太晚。');
  if (w.sport < 2) t.push('运动有点少，周末安排一次户外吧。');
  if (w.gameMin > last.gameMin + 60) t.push(`游戏时间比上周多了 ${w.gameMin - last.gameMin} 分钟，留意睡眠。`);
  if (w.process === 0 && w.tasks) t.push('这周没有「用心做」的任务，可以一起试一次「专注 25 分钟」。');
  return t.slice(0, 2);
}

function weekTab() {
  const kid = pageKid();
  if (!kid) {
    return `<div class="pc-h">${uiIcon('chart', 22)}<span>本周 · 点一个孩子看完整周报</span></div>
      <div class="pc-kidweeks">${whoKids().map((k) => {
        const dk = S.derive(k.id);
        const w = S.weekStats(dk, S.weekStart(dk.day));
        const tot = dk.weekPositive + dk.weekZombies;
        return `<button class="pc-card pc-kidweek" data-actkid="${k.id}">
          <div class="pc-h">${kidAv(k.id, 30)}<span>${esc(k.nickname)}</span><i class="pc-go">›</i></div>
          <i class="rbar ${tot ? '' : 'none'}"><em style="width:${tot ? Math.round((dk.weekPositive / tot) * 100) : 0}%"></em><u style="left:80%"></u></i>
          <div class="pc-kw-nums"><span>任务 <b>${w.tasks}</b></span><span>作业天 <b>${w.hwDays}</b></span><span>运动 <b>${w.sport}</b></span><span>僵尸 <b>${w.zombies}</b></span></div>
        </button>`;
      }).join('')}</div>`;
  }
  const d = S.derive(kid);
  const back = oneKid() ? '' : `<div class="pc-sub-head"><button class="pc-back" data-actkid="">‹ 全家</button><b>${kidAv(kid, 26)}${esc(S.kidName(kid))}的周报</b></div>`;
  const ws = S.weekStart(d.day);
  const w = S.weekStats(d, ws);
  const last = S.weekStats(d, S.addDays(ws, -7));
  const hl = weekHighlights(w, last);
  const tips = weekTips(w, last);
  const metrics = [
    ['tasks', '任务', 'tasks'], ['notebook', '作业天', 'hwDays'], ['target', '用心做', 'process'], ['sport', '运动', 'sport'],
    ['heart', '亲子', 'family'], ['zombie', '僵尸', 'zombies', true], ['gamepad', '换的游戏分钟', 'gameMin', true], ['coins', '阳光', 'sun'],
    ['gamepad', 'App 里玩', 'appMin', true],
  ];
  // App 里每种玩法玩了几分钟（对战、冒险、地下城、棋局）
  const appBy = Object.entries(w.appBy || {}).filter(([, m]) => m >= 1).sort((a, b) => b[1] - a[1]);
  const appLine = appBy.length ? `<div class="pc-applay">${uiIcon('gamepad', 18)}<span>这周在 App 里玩了 <b>${w.appMin}</b> 分钟：${appBy.map(([k, m]) => `${S.PLAY_MODES[k]} ${Math.round(m)} 分钟`).join('、')}</span></div>` : '';
  const metric = ([ic, name, k, less]) => {
    const v = w[k]; const p = last[k];
    const delta = v === p ? '<small class="flat">持平</small>' : `<small class="${(v > p) !== !!less ? 'good' : 'bad'}">${v > p ? '↑' : '↓'}${Math.abs(v - p)}</small>`;
    return `<div class="pc-wm">${uiIcon(ic, 22)}<span>${name}</span><b>${v}</b>${delta}</div>`;
  };
  const ratioTotal = d.weekPositive + d.weekZombies;
  const ratioLow = d.weekZombies > 0 && d.weekPositive < d.weekZombies * 4;
  const near = d.gradStatus.filter((g) => g.days > 0 && g.days < GRAD_DAYS).sort((a, b) => b.days - a.days);
  return `
    ${back}
    <div class="pc-card pc-ratio ${ratioLow ? 'warn' : ''}">
      <div class="pc-h">${uiIcon('heart', 22)}<span>近 7 天：鼓励 ${d.weekPositive} 次 · 僵尸 ${d.weekZombies} 只</span></div>
      <i class="rbar ${ratioTotal ? '' : 'none'}"><em style="width:${ratioTotal ? Math.round((d.weekPositive / ratioTotal) * 100) : 0}%"></em><u style="left:80%"></u></i>
      <small>${ratioLow ? '提醒比鼓励多了，今天先找一件他做得好的事。' : '绿条过虚线（4:1）最好'}</small>
    </div>
    <div class="pc-h">${uiIcon('chart', 22)}<span>本周 · 和上周比</span></div>
    <div class="pc-wgrid">${metrics.map(metric).join('')}</div>
    ${appLine}
    ${hl.length ? `<div class="pc-h">${uiIcon('star', 22)}<span>值得夸的</span></div><ul class="pc-bullets">${hl.map((x) => `<li>${x}</li>`).join('')}</ul>` : ''}
    ${tips.length ? `<div class="pc-h">${uiIcon('spark', 22)}<span>小建议</span></div><ul class="pc-bullets">${tips.map((x) => `<li>${x}</li>`).join('')}</ul>` : ''}
    ${S.mathOn(kid) ? paperCard(kid) : ''}
    ${mathReportHtml(d, kid)}
    ${near.length ? `<details class="pc-more"><summary>${uiIcon('cap', 22)} 快毕业的任务（${near.length}）</summary><div class="pc-list">${near.map((g) => `<div class="pc-row"><span class="pc-ic">${taskIcon(g.task, 26)}</span><div class="pc-row-main"><b>${esc(g.task.label)}</b></div><span class="muted">${g.days}/${GRAD_DAYS} 天</span></div>`).join('')}</div></details>` : ''}`;
}

// 学习周报（2026-12-08 第 4 步加强）：这周练了几组、正确率（和前 3 周比）；游戏里答题的情况；学了哪些单元；
// 最常错的题（点开能看孩子当时选了什么）；错题本改对 / 划掉了几道；擂台、错题巨尸；每个单元正确率，低于 60% 标「薄弱」
function mathReportHtml(d, kid) {
  if (!S.mathOn(kid) && !d.lessons.length) return '';
  const ws = S.weekStart(d.day);
  const real = (l) => !l.side && !l.sprint;
  const weekOf = (from, to) => d.lessons.filter((l) => real(l) && l.day >= from && l.day < to);
  const rateOf = (list) => { list = list.filter(l => !l.cls); const r = list.reduce((a, l) => a + (l.correct || 0), 0); const t = list.reduce((a, l) => a + (l.total || 0), 0); return t ? r / t : null; };
  const week = weekOf(ws, '9999');
  const wRate = rateOf(week);
  const classes = week.filter(l => l.cls);
  const checks = d.gquizzes.filter(l => l.day >= ws && l.check);
  const recalls = week.flatMap(l => Object.values(l.recall || {}));
  const score = list => list.length ? `${list.filter(x => x === 'first').length}/${list.length}` : '待练';
  const guided = classes.filter(l => l.independent === false);
  const lessonReport = classes.length || checks.length || recalls.length ? `<small class="pc-math-line">互动课完成 ${classes.length} 节，不计入上方正确率。课后首答正确 ${score(checks.map(l => l.check.result))}，提示后改对 ${checks.filter(l => l.check.result === 'retry').length} 道。隔天换题首答正确 ${score(recalls)}。${guided.length ? '可以再讲一遍：' + [...new Set(guided.map(l => esc(l.name)))].join('、') : ''}${classes.some(l => l.spoke) ? ' 孩子自报开口练习 ' + classes.filter(l => l.spoke).length + ' 次。' : ''}${classes.some(l => l.readMode) ? ' 有听力题改为看文字练习。' : ''}</small>` : '';
  // 前 3 周的正确率（小柱子，从早到晚）
  const trend = [3, 2, 1].map((k) => ({ k, r: rateOf(weekOf(S.addDays(ws, -7 * k), S.addDays(ws, -7 * (k - 1)))) })).concat([{ k: 0, r: wRate }]);
  const gq = (d.gquizzes || []).filter((g) => g.day >= ws && g.src === 'game'); // 擂台、错题巨尸、错题本里的不算「游戏里」
  const gT = gq.reduce((a, g) => a + Object.values(g.ru || {}).reduce((x, rt) => x + rt[1], 0), 0);
  const gR = gq.reduce((a, g) => a + Object.values(g.ru || {}).reduce((x, rt) => x + rt[0], 0), 0);
  const days = new Set([...week, ...(d.gquizzes || []).filter((g) => g.day >= ws)].map((l) => l.day)).size;
  // 单元名：查表，查不到用练习记录里存的名字；前面标上科目
  const SUBJ = (id) => (id[0] === 'e' ? '英语' : id[0] === 'c' ? '语文' : '数学');
  const nameOf = (id) => { const n = unitOf(id)?.name || d.lessons.find((l) => l.unit === id && l.name)?.name; return n ? { name: `${SUBJ(id)} · ${n}` } : null; };
  const weekUnits = [...new Set(week.filter((l) => !l.review && !l.raid).map((l) => l.unit))].map(nameOf).filter(Boolean);
  const units = Object.entries(d.math.units).filter(([, u]) => u.total).map(([id, u]) => ({ u: nameOf(id), rate: u.total ? u.right / u.total : 0, sets: u.sets })).filter((x) => x.u)
    .sort((a, b) => a.rate - b.rate);
  const weak = units.filter((x) => x.rate < 0.6);
  // 这周的错题（课堂 + 游戏），同一道题错几次合在一起，最多 5 道
  const wrongs = {};
  for (const l of [...d.lessons, ...(d.gquizzes || [])]) if (l.day >= ws) for (const w of l.wrong || []) { const k = String(w.q); (wrongs[k] ||= { w, n: 0, picks: [] }).n++; if (w.pick) wrongs[k].picks.push(w.pick); }
  const top = Object.values(wrongs).sort((a, b) => b.n - a.n).slice(0, 5);
  const plain = (h) => esc(String(h).replace(/<button[\s\S]*?<\/button>/g, '').replace(/<br\s*\/?>/g, ' ').replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim().slice(0, 80));
  const fixedWeek = (d.events || []).filter((e) => e.type === 'mfix' && !e.miss && e.day >= ws).length;
  const arena = d.lessons.find((l) => l.arena && l.week === ws);
  const boss = d.lessons.some((l) => l.mbossWin === ws);
  // 花园行动：玩了几局、每局几题、正确率和上周比；这周新错几道、划掉几道（看是不是光玩没学）
  const rr = week.filter((l) => l.raid); const rp = weekOf(S.addDays(ws, -7), ws).filter((l) => l.raid); const rT = rr.reduce((a, l) => a + (l.total || 0), 0); const rA = rateOf(rr); const rB = rateOf(rp);
  const newWrong = [...d.lessons, ...(d.gquizzes || [])].filter((l) => l.day >= ws).reduce((a, l) => a + (l.wrong || []).length, 0); const raidTip = rr.length >= 5 && rA != null && rB != null && rA < rB - 0.1 ? '；局数多了但正确率在掉，可以陪着先学一个单元再玩' : '';
  const pct = (r) => (r == null ? '—' : `${Math.round(r * 100)}%`);
  return `<div class="pc-h">${uiIcon('book', 22)}<span>学习周报</span></div>
    <div class="pc-card pc-math">
      <div class="pc-math-top"><span>学了 <b>${days}</b> 天</span><span>练了 <b>${week.length}</b> 组</span><span>正确率 <b>${pct(wRate)}</b></span><span>错题本 <b>${d.math.mistakes.length}</b> 道</span></div>
      ${lessonReport}<div class="pc-trend">${trend.map((t) => `<span><i><em style="height:${t.r == null ? 0 : Math.max(6, Math.round(t.r * 100))}%"></em></i><small>${t.k ? `${t.k} 周前` : '这周'}</small><b>${pct(t.r)}</b></span>`).join('')}</div>
      <small class="pc-math-line">游戏里（对战、冒险、地下城、棋局）答了 <b>${gT}</b> 题，对 <b>${gR}</b> 题${gT ? `（${pct(gR / gT)}）` : ''}；这周改对错题 <b>${fixedWeek}</b> 次${arena ? `；擂台答对 ${arena.correct}/${arena.total}` : ''}${boss ? '；打倒了错题巨尸' : ''}</small>
      ${rr.length ? `<small class="pc-math-line">花园行动玩了 <b>${rr.length}</b> 局，每局约 <b>${Math.round(rT / rr.length)}</b> 题，正确率 <b>${pct(rA)}</b>${rB == null ? '' : `（上周 ${pct(rB)}）`}，完成契约 <b>${rr.reduce((a, l) => a + (l.con || []).length, 0)}</b> 张；这周一共新错 <b>${newWrong}</b> 道、改对 <b>${fixedWeek}</b> 次${raidTip}</small>` : ''}
      ${weekUnits.length ? `<small class="pc-math-line">这周练的单元：${weekUnits.map((x) => esc(x.name)).join('、')}</small>` : ''}
      ${top.length ? `<details class="pc-more pc-wrongs"><summary>这周最常错的 ${top.length} 道题</summary>${top.map((x) => `<div class="pc-wq"><b>${plain(x.w.q)}</b><small>正确答案：${esc(String(x.w.a).slice(0, 40))}${x.picks.length ? ` · 孩子答的：${[...new Set(x.picks)].slice(0, 3).map(esc).join('、')}` : ''}${x.n > 1 ? ` · 错了 ${x.n} 次` : ''}</small></div>`).join('')}</details>` : ''}
      ${units.length ? `<details class="pc-more"><summary>每个单元的正确率（${units.length}）</summary><div class="pc-math-units">${units.map((x) => `<div class="pc-mu ${x.rate < 0.6 ? 'weak' : ''}"><span>${esc(x.u.name)}</span><i><em style="width:${Math.round(x.rate * 100)}%"></em></i><b>${Math.round(x.rate * 100)}%</b><small>${x.sets} 组</small></div>`).join('')}</div></details>` : '<small>还没练过</small>'}
      ${weak.length ? `<small class="pc-math-tip">薄弱：${weak.slice(0, 4).map((x) => esc(x.u.name)).join('、')}。饭桌上可以聊聊这些；有「难点讲解」的单元可以陪孩子看一遍。</small>` : ''}
    </div>`;
}

// ---------- 🌟 成长记录 ----------

let growthDraft = { note: '', icon: '🌟' };
const GROWTH_ICONS = ['🌟', '🚲', '📚', '🏆', '💪', '❤️', '🎨', '🎵', '🧠', '🌱', '🤝', '🏊'];

function growthTab() {
  const kid = pageKid();
  const items = kid ? growthItems(S.derive(kid)) : [];
  return `
    ${oneKid() ? '' : `<div class="pc-card">${kidPicker('记谁的成长')}</div>`}
    <button class="btn block" data-a="growth-new">＋ 记一条${kid ? `${esc(S.kidName(kid))}的` : ''}成长</button>
    <div class="pc-list" style="margin-top:12px">${items.slice(0, 30).map((g) => `
      <div class="pc-row"><span class="pc-ic gr-ic">${esc(g.icon)}</span><div class="pc-row-main"><b>${esc(g.text)}</b><small>${esc(g.day)}${g.by === 'parent' ? ' · 家长记的' : ' · 自动记录'}</small></div>
        ${g.by === 'parent' ? `<button class="btn small ghost" data-a="del-growth" data-id="${g.id}" aria-label="删除">删除</button>` : ''}</div>`).join('') || `<div class="pc-done">${kid ? '还没有成长记录' : '先选一个孩子'}</div>`}</div>`;
}

function openGrowthForm() {
  const km = modal(`<div class="bm-head"><h3>记一条成长</h3></div>
    ${iconPick(GROWTH_ICONS, growthDraft.icon, 'gicon')}
    <textarea id="growth-note" class="pc-ta" maxlength="60" rows="3" placeholder="比如：今天第一次自己骑车去上学" aria-label="成长记录">${esc(growthDraft.note)}</textarea>
    <div class="row even-btns modal-foot"><button class="btn ghost" data-r="x">取消</button><button class="btn" data-r="ok">记下来</button></div>`, { dismissible: false });
  km.el.addEventListener('input', (e) => { if (e.target.id === 'growth-note') growthDraft.note = e.target.value; });
  km.el.addEventListener('click', (e) => {
    const b = e.target.closest('button');
    if (!b) return;
    if (b.dataset.gicon) { growthDraft.icon = b.dataset.gicon; km.el.querySelectorAll('[data-gicon]').forEach((x) => x.classList.toggle('sel', x === b)); return; }
    if (b.dataset.r === 'x') { km.close(); return; }
    if (b.dataset.r === 'ok') {
      try { asKid(pageKid(), () => S.addGrowth(km.el.querySelector('#growth-note').value, growthDraft.icon)); } catch (err) { toast(`⚠️ ${esc(err.message)}`); return; }
      growthDraft = { note: '', icon: growthDraft.icon };
      km.close(); sfx.win(); toast(`🌟 记下了，${esc(S.kidName(pageKid()))}下次打开就能看到`);
    }
  });
}

// ---------- 夸夸卡 ----------

function cardsTab() {
  const kid = pageKid();
  const cards = kid ? S.derive(kid).cards : [];
  return `
    <div class="pc-card">
      ${kidPicker('夸谁')}
      <div class="pc-label">${kid ? `想对${esc(S.kidName(kid))}说` : '想说的话'}</div>
      <textarea id="card-note" class="pc-ta" maxlength="60" rows="4" placeholder="夸一件具体的事，比如：今天没人提醒，你自己就去写作业了" aria-label="想对他说的话">${esc(cardNote)}</textarea>
      <div class="pc-label">再送一点阳光</div>
      <div class="pc-opts">${[[0, '不送'], [5, '+5'], [10, '+10']].map(([n, l]) => `<button class="card-sun pc-opt ${n === cardSun ? 'on' : ''}" data-sun="${n}"><span>${n ? '☀️' : '💌'}</span><b>${l}</b></button>`).join('')}</div>
      <button class="btn block" data-a="send-card" style="margin-top:14px">发送夸夸卡</button>
    </div>
    ${cards.length ? `<div class="pc-h">${uiIcon('heart', 22)}<span>发过的</span><span class="count">${cards.length}</span></div>
    <div class="pc-list">${cards.slice(-10).reverse().map((c) => `<div class="pc-row"><div class="pc-row-main"><b>${esc(c.note)}</b><small>${esc(c.day.slice(5))}${c.sun ? ` · ☀️ +${c.sun}` : ''}</small></div></div>`).join('')}</div>` : ''}`;
}

// ---------- 记僵尸 ----------

function zombieTab() {
  const kid = pageKid();
  const d = kid ? S.derive(kid) : null;
  const s = S.settings(kid || '');
  const room = d ? Math.max(0, s.penaltyCap - d.todayPenalty) : s.penaltyCap;
  const todayKeys = new Set(d ? d.zombies.filter((z) => z.day === d.day).map((z) => z.key) : []);
  if (zombieDraft && d) {
    const z = ZOMBIES.find((x) => x.key === zombieDraft.key);
    return `
      <div class="pc-card" style="text-align:center">
        ${zombieSvg(z.key, 80)}
        <div class="h2" style="margin:6px 0">给${esc(S.kidName(kid))}记一只「${esc(z.zombie)}」？</div>
        <div class="muted">冷静下来、当面说清楚再记。他主动说的，请他自己去「悄悄话」坦白，不扣阳光。</div>
        <textarea id="z-note" class="pc-ta" maxlength="60" rows="3" style="margin-top:12px;text-align:left" placeholder="原因（必填，孩子看得到）" aria-label="原因">${esc(zombieDraft.note || '')}</textarea>
        <div class="muted">扣 ${Math.min(z.sun, room, d.balance)} 阳光 · ${ZOMBIE_DAYS} 天内做到「${esc(z.redeem)}」可以赶走，返还一半</div>
        <div class="row even-btns" style="margin-top:14px"><button class="btn ghost" data-a="zombie-cancel">算了</button><button class="btn red" data-a="zombie-confirm">记下来</button></div>
      </div>`;
  }
  return `
    ${oneKid() ? '' : `<div class="pc-card">${kidPicker('给谁记')}</div>`}
    <div class="pc-stat">${d ? `今天还能扣 <b>${room}</b> 阳光 · ` : ''}同一件事一天只记一只</div>
    <div class="pc-list">${ZOMBIES.map((z) => `
      <button class="pc-row pc-tap" data-a="zombie" data-key="${z.key}" ${todayKeys.has(z.key) ? 'disabled' : ''}><span class="pc-ic">${zombieSvg(z.key, 44)}</span>
        <div class="pc-row-main"><b>${esc(z.label)}</b><small>${esc(z.zombie)}</small></div>
        ${todayKeys.has(z.key) ? '<span class="chip">今天已记</span>' : `<span class="chip red">-${z.sun}</span>`}</button>`).join('')}</div>`;
}

// ---------- 赶走僵尸 ----------

function redeemTab() {
  const list = whoKids().flatMap((k) => S.derive(k.id).activeZombies.map((z) => ({ ...z, kid: k.id })));
  if (!list.length) return `<div class="pc-done">${uiIcon('shield', 26)} 草坪上没有僵尸</div>`;
  const av = showAv();
  return `
    <div class="pc-list">${list.map((z) => {
      const def = ZOMBIES.find((x) => x.key === z.key);
      return `<div class="pc-row">${av ? `<span class="pc-av">${kidAv(z.kid, 30)}</span>` : ''}<span class="pc-ic">${zombieSvg(z.key, 44)}</span><div class="pc-row-main"><b>${esc(z.zombie)}${z.confessed ? ' <span class="chip green">坦白</span>' : ''}</b><small>要做到：${esc(def?.redeem || '')} · 还剩 ${z.daysLeft} 天</small></div>
        <button class="btn small" data-a="redeem" data-id="${z.id}">赶走${z.sun ? ` +${Math.floor(z.sun / 2)}` : ''}</button></div>`;
    }).join('')}</div>`;
}

// ---------- 悄悄话 ----------

function whisperTab(d) {
  const list = whoKids().flatMap((k) => S.derive(k.id).zombies.filter((z) => z.confessed).map((z) => ({ ...z, kid: k.id })))
    .sort((a, b) => (!a.reply - !b.reply) * -1 || b.ts - a.ts);
  const av = showAv();
  return `
    <div class="pc-list">${list.map((z) => `
      <div class="pc-row">${av ? `<span class="pc-av">${kidAv(z.kid, 30)}</span>` : `<span class="pc-ic">${zombieSvg(z.key, 40)}</span>`}<div class="pc-row-main"><b>${esc(z.label)} <span class="muted">${esc(dayLabel(z.day, d.day))}</span></b>
        <small>孩子：${z.note ? esc(z.note) : '没写'}</small>${z.reply ? `<small class="pa">你：${esc(z.reply.note)}</small>` : ''}</div>
        <button class="btn small ${z.reply ? 'ghost' : ''}" data-a="whisper-reply" data-id="${z.id}">${z.reply ? '改' : '回复'}</button></div>`).join('') || '<div class="pc-done">还没有悄悄话</div>'}</div>`;
}

// ---------- 阳光流水：同类合并成一行，点一行撤销 / 恢复 ----------

let ledgerLimit = 60;
let ledgerFilter = 'all';
const ledgerOpen = new Set();
const SPEND_TYPES = ['spend', 'upgrade', 'skin', 'cskin', 'pledge', 'family_buy'];
const BULK_TYPES = ['battle', 'adventure', 'raid', 'fusion', 'activate', 'upgrade', 'gift', 'boss'];
function ledgerDelta(e, d) {
  let delta = ['zombie', 'spend', 'upgrade', 'skin', 'cskin', 'pledge'].includes(e.type) ? -(e.sun || 0) : (e.sun || 0);
  let tag = '';
  if (e.type === 'task' || e.type === 'exercise' || e.type === 'sport') {
    const v = d.verdict.get(e.id);
    if (v?.type === 'reject') { tag = '不算'; delta = 0; } else if (e.pending && !v) { tag = '待确认'; delta = 0; }
  }
  if (e.type === 'approve' || e.type === 'reject') delta = 0;
  if (e.type === 'zombie' && e.confessed) tag = '坦白';
  return { delta, tag };
}
function ledgerTab() {
  const kids = whoKids();
  const ids = new Set(kids.map((k) => k.id));
  const dk = Object.fromEntries(kids.map((k) => [k.id, S.derive(k.id)]));
  const kidOfEv = (e) => e.kid || S.FIRST_KID;
  const allMine = S.getRaw().events.filter((e) => typeName[e.type] && ids.has(kidOfEv(e)));
  const mine = allMine.slice(-ledgerLimit).reverse();
  const av = showAv();
  const rows = mine.map((e) => ({ e, kid: kidOfEv(e), ...ledgerDelta(e, dk[kidOfEv(e)]), undone: dk[kidOfEv(e)].undoOf.has(e.id) }))
    .filter((r) => ledgerFilter === 'all' || (ledgerFilter === 'earn' ? r.delta > 0 : ledgerFilter === 'spend' ? SPEND_TYPES.includes(r.e.type) : r.e.type === 'zombie'));
  // 连着的同一个孩子、同一天、同一件事合成一组；对战、冒险这类一玩就是一串的，按类型合并
  const gkey = (r) => `${r.kid}|${r.e.day}|${r.e.type}|${BULK_TYPES.includes(r.e.type) ? '' : r.e.label}|${r.undone}`;
  const groups = [];
  for (const r of rows) {
    const g = groups[groups.length - 1];
    if (g && g.key === gkey(r)) g.items.push(r);
    else groups.push({ key: gkey(r), items: [r] });
  }
  const who = (r) => (av ? `<span class="pc-av">${kidAv(r.kid, 26)}</span>` : '');
  const line = (r, sub = false) => `<button class="pc-lrow ${r.undone ? 'undone' : ''} ${sub ? 'sub' : ''}" data-a="ev" data-id="${r.e.id}">
      ${sub ? '' : who(r)}<span class="lt">${esc(r.e.day.slice(5))} ${time(r.e.ts)}</span><span class="lm"><b>${esc(r.e.label)}</b><small>${typeName[r.e.type]}${r.tag ? ` · ${r.tag}` : ''}${r.undone ? ' · 已撤销' : ''}</small></span>
      <span class="num ${r.delta >= 0 ? 'plus' : 'minus'}">${r.delta ? `${r.delta > 0 ? '+' : ''}${r.delta}` : ''}</span></button>`;
  return `
    <div class="seg pc-filter">${[['all', '全部'], ['earn', '赚到'], ['spend', '花掉'], ['zombie', '扣分']].map(([k, l]) => `<button data-lf="${k}" class="${ledgerFilter === k ? 'on' : ''}">${l}</button>`).join('')}</div>
    <div class="pc-list">${groups.map((g) => {
      if (g.items.length === 1) return line(g.items[0]);
      const sum = g.items.reduce((a, r) => a + r.delta, 0);
      const r = g.items[0];
      const open = ledgerOpen.has(g.key);
      return `<button class="pc-lrow grp ${r.undone ? 'undone' : ''}" data-lg="${esc(g.key)}">
          ${who(r)}<span class="lt">${esc(r.e.day.slice(5))}</span><span class="lm"><b>${BULK_TYPES.includes(r.e.type) ? typeName[r.e.type] : esc(r.e.label)} ×${g.items.length}</b><small>${typeName[r.e.type]} · ${open ? '收起' : '点开看每一条'}</small></span>
          <span class="num ${sum >= 0 ? 'plus' : 'minus'}">${sum ? `${sum > 0 ? '+' : ''}${sum}` : ''}</span></button>${open ? g.items.map((x) => line(x, true)).join('') : ''}`;
    }).join('') || '<div class="pc-done">没有记录</div>'}</div>
    ${allMine.length > ledgerLimit ? '<button class="btn ghost block" data-a="ledger-more" style="margin-top:10px">看更早的</button>' : ''}
    <div class="pc-foot-note">点一条可以撤销，撤销后还能恢复</div>`;
}

// ---------- 任务库：分类列表 → 分类页；搜索直接列出所有匹配的任务 ----------

const ICONS = ['⭐', '📝', '📚', '🎯', '🏃', '⚽', '🚴', '🧹', '🍳', '🪴', '🐶', '🎹', '🎨', '✂️', '🧩', '💬', '🤝', '❤️', '🙏', '😄', '🌙', '⏰', '🎁', '🏆'];
let libQuery = '';
let libCat = null;

// 和「全家」不一样的地方：全家页列出哪个孩子单独调过；孩子页标出这一项是他单独的
function taskDiff(t, sk) {
  const famOn = S.isTaskEnabled(t, ''); const famSun = S.taskSun(t, '');
  const desc = (on, sun) => (on ? `${sun} 阳光` : '关');
  if (sk) {
    const on = S.isTaskEnabled(t, sk); const sun = S.taskSun(t, sk);
    return on !== famOn || sun !== famSun ? `<span class="pc-own">单独 · 全家是${desc(famOn, famSun)}</span>` : '';
  }
  if (!multiKids()) return '';
  return S.kids().map((k) => {
    const on = S.isTaskEnabled(t, k.id); const sun = S.taskSun(t, k.id);
    return on !== famOn || sun !== famSun ? `<span class="pc-own">${esc(k.nickname)}单独：${desc(on, sun)}</span>` : '';
  }).join('');
}

function taskRow(t, sk) {
  const on = S.isTaskEnabled(t, sk);
  const sub = [t.custom ? '自定义' : '', (t.freq || 'day') !== 'day' ? FREQ_NAME[t.freq] : ''].filter(Boolean).join(' · ') + taskDiff(t, sk);
  return `<div class="pc-row lib ${on ? '' : 'off'}">
    <label class="switch"><input type="checkbox" data-enable="${t.key}" ${on ? 'checked' : ''}><span></span></label>
    <span class="pc-ic">${taskIcon(t, 28)}</span>
    <div class="pc-row-main"><b>${esc(t.label)}</b>${sub ? `<small>${sub}</small>` : ''}</div>
    ${stepper('task', t.key, S.taskSun(t, sk))}
    ${t.custom ? `<button class="pc-x" data-a="del-task" data-key="${t.key}" aria-label="删除">✕</button>` : ''}
  </div>`;
}

function taskLibTab() {
  const allTasks = S.taskList();
  const sk = scopeKid();
  const on = (t) => S.isTaskEnabled(t, sk);
  if (libCat && CATEGORIES[libCat]) {
    const c = CATEGORIES[libCat];
    const list = allTasks.filter((t) => t.cat === libCat).sort((a, b) => on(b) - on(a));
    return `
      ${scopeStrip()}
      <div class="pc-sub-head"><button class="pc-back" data-libcat="">‹ 任务库</button><b>${gameIcon(`cat_${libCat}`, '', 26)}${c.name}</b><span class="muted">${list.filter(on).length}/${list.length}</span><button class="btn small" data-a="task-new">＋ 新任务</button></div>
      <div class="pc-list">${list.map((t) => taskRow(t, sk)).join('')}</div>`;
  }
  const q = libQuery.trim();
  const found = q ? allTasks.filter((t) => t.label.includes(q)) : [];
  return `
    ${scopeStrip()}
    <div class="pc-search"><input id="lib-q" type="search" placeholder="搜任务" value="${esc(libQuery)}" aria-label="搜任务"></div>
    <div class="pc-stat">已开启 <b>${allTasks.filter(on).length}</b> / ${allTasks.length}</div>
    ${q ? '' : `<button class="pc-row pc-tap pc-check-entry" data-a="task-check"><span class="pc-ic">${uiIcon('chart', 30)}</span><div class="pc-row-main"><b>任务体检</b><small>看看每个任务最近做了几次，一键关掉从来不做的</small></div><i class="pc-go">›</i></button>
    <button class="pc-row pc-tap pc-check-entry" data-a="focus-pick"><span class="pc-ic">${uiIcon('target', 30)}</span><div class="pc-row-main"><b>本周主攻习惯</b><small>${focusSummary()}</small></div><i class="pc-go">›</i></button>`}
    ${q ? `<div class="pc-list">${found.map((t) => taskRow(t, sk)).join('') || '<div class="pc-done">没找到，可以新建一个</div>'}</div>` : `
    <div class="pc-list">${Object.entries(CATEGORIES).map(([k, c]) => {
      const list = allTasks.filter((t) => t.cat === k);
      if (!list.length) return '';
      return `<button class="pc-row pc-tap" data-libcat="${k}"><span class="pc-ic">${gameIcon(`cat_${k}`, '', 32)}</span><div class="pc-row-main"><b>${c.name}</b></div><span class="muted">${list.filter(on).length}/${list.length}</span><i class="pc-go">›</i></button>`;
    }).join('')}</div>`}
    <button class="btn ghost block" data-a="task-new" style="margin-top:12px">＋ 新任务</button>`;
}

// 每周主攻习惯：每个孩子这周的主攻（没选的写「还没选」）
function focusSummary() {
  return S.kids().map((k) => { const f = S.focusTask(k.id); return `${esc(k.nickname)}：${f ? esc(S.findTask(f).label) : '还没选'}`; }).join(' · ') || '还没有孩子';
}
// 选主攻习惯：用心做的好习惯排前面；选了这周阳光翻倍、在孩子任务页置顶；家长看到了可以直接帮他记一次
function openFocusPick() {
  const kids = S.kids();
  if (!kids.length) return;
  let kid = scopeKid() || kids[0].id;
  const km = modal('', { close: true, wide: true, className: 'bm-modal pc-health' });
  const draw = () => {
    const name = esc(S.kidName(kid));
    const cur = S.focusTask(kid);
    const list = S.activeTasks(kid).filter((t) => (t.freq || 'day') === 'day' && t.key !== 'hw_all')
      .sort((a, b) => (b.process ? 2 : b.cat === 'study' ? 1 : 0) - (a.process ? 2 : a.cat === 'study' ? 1 : 0));
    km.el.innerHTML = `<div class="bm-head"><h3>本周主攻习惯</h3></div>
      ${kids.length > 1 ? `<div class="seg pc-ck-kids">${kids.map((k) => `<button data-fk="${k.id}" class="${k.id === kid ? 'on' : ''}">${esc(k.nickname)}</button>`).join('')}</div>` : ''}
      <div class="pc-ck-sum">每周给${name}选 1 个想重点练的习惯：这周它的阳光 ×2，在任务页最上面。下周一自动清空，再选新的。</div>
      ${cur ? `<div class="pc-ck-sec"><b>这周：${esc(S.findTask(cur).label)}</b><small>看到${name}做到了，可以直接帮他记一次（不用他自己点）</small></div>
        <div class="row even-btns"><button class="btn" data-a="fp-log">看到了，帮${name}记一次</button><button class="btn ghost" data-a="fp-clear">不设了</button></div>` : ''}
      <div class="pc-ck-sec"><b>${cur ? '换一个' : '选一个'}</b><small>「用心做」的好习惯排在前面</small></div>
      <div class="pc-ck-list">${list.map((t) => `<button class="pc-ck-row pick ${t.key === cur ? 'on' : ''}" data-fp="${t.key}"><span class="pc-ic">${taskIcon(t, 24)}</span><b>${esc(t.label)}</b><small>${t.process ? '用心做' : CATEGORIES[t.cat]?.name || ''}</small>${t.key === cur ? '<em>✓</em>' : ''}</button>`).join('')}</div>`;
  };
  draw();
  km.el.addEventListener('click', (e) => {
    const b = e.target.closest('button');
    if (!b) return;
    if (b.dataset.fk) { kid = b.dataset.fk; sfx.tap(); draw(); return; }
    if (b.dataset.fp) { S.setFocusTask(kid, b.dataset.fp); sfx.confirm(); toast(`✅ ${esc(S.kidName(kid))}这周主攻：${esc(S.findTask(b.dataset.fp).label)}`); draw(); return; }
    if (b.dataset.a === 'fp-clear') { S.setFocusTask(kid, null); sfx.tap(); draw(); return; }
    if (b.dataset.a === 'fp-log') {
      const key = S.focusTask(kid);
      try { asKid(kid, () => S.completeTask(key, { approved: true })); } catch (err) { toast(`⚠️ ${esc(err.message)}`); return; }
      sfx.sun();
      toast(`✅ 已帮${esc(S.kidName(kid))}记上「${esc(S.findTask(key).label)}」`);
    }
  });
}

// 任务体检：按孩子列出启用的任务最近做了几次；每天的任务 30 天没做过的默认勾上，一键关掉（只对这个孩子）
// 一次性挑战、荣誉类（考试进步、奖状）本来就不常有，列出来但不默认勾
function openTaskCheck() {
  const kids = S.kids();
  if (!kids.length) return;
  let kid = scopeKid() || kids[0].id;
  let off = null; // 勾上要关的
  const km = modal('', { close: true, wide: true, className: 'bm-modal pc-health' });
  const draw = () => {
    const name = S.kidName(kid);
    const { days, count } = S.taskUsage(kid);
    const list = S.activeTasks(kid);
    const rare = (t) => (t.freq || 'day') === 'once' || t.cat === 'star' || t.key === 'hw_all';
    const never = list.filter((t) => !count[t.key]);
    const some = list.filter((t) => count[t.key] && count[t.key] <= 3).sort((a, b) => count[b.key] - count[a.key]);
    const often = list.filter((t) => count[t.key] > 3).sort((a, b) => count[b.key] - count[a.key]);
    if (!off) off = new Set(never.filter((t) => !rare(t)).map((t) => t.key));
    const row = (t, n) => `<div class="pc-ck-row"><span class="pc-ic">${taskIcon(t, 24)}</span><b>${esc(t.label)}</b><small>${CATEGORIES[t.cat]?.name || ''}</small><em>${n} 次</em></div>`;
    km.el.innerHTML = `<div class="bm-head"><h3>任务体检</h3></div>
      ${kids.length > 1 ? `<div class="seg pc-ck-kids">${kids.map((k) => `<button data-tck="${k.id}" class="${k.id === kid ? 'on' : ''}">${esc(k.nickname)}</button>`).join('')}</div>` : ''}
      <div class="pc-ck-sum">${esc(name)}开着 <b>${list.length}</b> 个任务，最近 ${days} 天做过 <b>${list.length - never.length}</b> 个。任务太多孩子只挑容易的做，建议留 15～20 个。</div>
      <div class="pc-ck-sec"><b>${days} 天没做过 · ${never.length} 个</b><small>勾上的会关掉，只对${esc(name)}生效，随时能在任务库打开</small></div>
      <div class="pc-ck-list">${never.map((t) => `<label class="pc-ck-row pick"><input type="checkbox" data-ckoff="${t.key}" ${off.has(t.key) ? 'checked' : ''}><span class="pc-ic">${taskIcon(t, 24)}</span><b>${esc(t.label)}</b><small>${t.key === 'hw_all' ? '作业门槛，不建议关' : rare(t) ? '偶尔才有，不建议关' : CATEGORIES[t.cat]?.name || ''}</small></label>`).join('') || '<div class="pc-done">没有，每个任务都做过</div>'}</div>
      ${never.length ? `<button class="btn block" data-a="ck-apply" ${off.size ? '' : 'disabled'}>关掉勾上的 ${off.size} 个</button>` : ''}
      ${some.length ? `<div class="pc-ck-sec"><b>偶尔做 · ${some.length} 个</b><small>最近 ${days} 天做了 1～3 次</small></div><div class="pc-ck-list">${some.map((t) => row(t, count[t.key])).join('')}</div>` : ''}
      ${often.length ? `<div class="pc-ck-sec"><b>常做 · ${often.length} 个</b></div><div class="pc-ck-list">${often.map((t) => row(t, count[t.key])).join('')}</div>` : ''}`;
  };
  draw();
  km.el.addEventListener('change', (e) => {
    const k = e.target.dataset?.ckoff;
    if (!k) return;
    if (e.target.checked) off.add(k); else off.delete(k);
    const b = km.el.querySelector('[data-a="ck-apply"]');
    if (b) { b.disabled = !off.size; b.textContent = `关掉勾上的 ${off.size} 个`; }
  });
  km.el.addEventListener('click', async (e) => {
    const b = e.target.closest('button');
    if (!b) return;
    if (b.dataset.tck) { kid = b.dataset.tck; off = null; sfx.tap(); draw(); return; }
    if (b.dataset.a === 'ck-apply' && off.size) {
      const n = off.size;
      if (!await confirmBox({ title: `关掉${esc(S.kidName(kid))}的 ${n} 个任务？`, body: '只是不在孩子的任务页显示，以前的记录都在；以后想恢复，在任务库里打开就行。', ok: '关掉', cancel: '再看看' })) return;
      for (const key of off) S.setTaskEnabled(key, false, S.kids().length > 1 ? kid : 'all');
      off = null;
      sfx.confirm();
      toast(`✅ 已关掉 ${n} 个任务`);
      draw();
    }
  });
}

function openTaskForm() {
  const f = { label: '', icon: '⭐', cat: libCat || 'family', sun: 10, freq: 'day', max: 1 };
  const km = modal(`<div class="bm-head"><h3>新任务</h3></div>
    <div class="field"><input id="ct-label" maxlength="30" placeholder="任务名称，比如：陪妹妹玩 20 分钟" aria-label="任务名称"></div>
    <div class="row" style="gap:8px">
      <select id="ct-cat" style="flex:1">${Object.entries(CATEGORIES).map(([k, c]) => `<option value="${k}" ${f.cat === k ? 'selected' : ''}>${c.name}</option>`).join('')}</select>
      <select id="ct-freq" style="flex:1">${Object.entries(FREQ_NAME).map(([k, n]) => `<option value="${k}">${n}</option>`).join('')}</select>
    </div>
    <div class="pc-step-row"><span>阳光</span>${localStepper('sun', f.sun)}</div>
    <div class="pc-step-row"><span>每次最多做几遍</span>${localStepper('max', f.max)}</div>
    ${iconPick(ICONS, f.icon, 'icon')}
    <div class="row even-btns modal-foot"><button class="btn ghost" data-r="x">取消</button><button class="btn" data-r="ok">添加</button></div>`, { dismissible: false });
  bindLocalSteppers(km.el, f, { sun: [1, 0, 500], max: [1, 1, 5] });
  km.el.addEventListener('click', (e) => {
    const b = e.target.closest('button');
    if (!b) return;
    if (b.dataset.icon) { f.icon = b.dataset.icon; km.el.querySelectorAll('[data-icon]').forEach((x) => x.classList.toggle('sel', x === b)); return; }
    if (b.dataset.r === 'x') { km.close(); return; }
    if (b.dataset.r === 'ok') {
      Object.assign(f, { label: km.el.querySelector('#ct-label').value, cat: km.el.querySelector('#ct-cat').value, freq: km.el.querySelector('#ct-freq').value });
      let t;
      try { t = S.addCustomTask(f); } catch (err) { toast(`⚠️ ${esc(err.message)}`); return; }
      km.close(); sfx.confirm(); toast(`✅ 已添加「${esc(t.label)}」`);
    }
  });
}

// ---------- 商店管理：分类列表 → 分类页 ----------

const REWARD_ICONS = ['🎁', '🍦', '🍔', '🧋', '🍬', '📕', '✏️', '🧱', '🎬', '🎡', '🦁', '⛺', '🎮', '⏰', '🎵', '🛋️', '🌛', '🧭', '🎖️', '🏊', '🚲', '🎨', '🧸', '⚽'];
let shopCatMgr = null;

function shopTab() {
  const all = S.rewardList();
  const cat = (r) => r.cat || 'toy';
  if (shopCatMgr && REWARD_CATS[shopCatMgr]) {
    const c = REWARD_CATS[shopCatMgr];
    const list = all.filter((r) => cat(r) === shopCatMgr).sort((a, b) => S.isRewardEnabled(b) - S.isRewardEnabled(a));
    return `
      <div class="pc-sub-head"><button class="pc-back" data-shopcat-mgr="">‹ 商店</button><b>${gameIcon(`rcat_${shopCatMgr}`, c.icon, 26)}${c.name}</b><span class="muted">${list.filter((r) => S.isRewardEnabled(r)).length}/${list.length}</span><button class="btn small" data-a="reward-new">＋ 新奖励</button></div>
      <div class="pc-stat">参考：认真的一天约赚 100～150 阳光</div>
      <div class="pc-list">${list.map((r) => `<div class="pc-row lib ${S.isRewardEnabled(r) ? '' : 'off'}">
        <label class="switch"><input type="checkbox" data-renable="${r.key}" ${S.isRewardEnabled(r) ? 'checked' : ''}><span></span></label>
        <span class="pc-ic">${gameIcon(`reward_${r.key}`, r.icon, 28)}</span>
        <div class="pc-row-main"><b>${esc(r.label)}</b>${r.custom || S.canPool(r) ? `<small>${[r.custom ? '自定义' : '', S.canPool(r) ? '可合买' : ''].filter(Boolean).join(' · ')}</small>` : ''}</div>
        ${r.yuan > 0 ? `<span class="pc-yuan">¥${r.yuan}<small>= ${S.rewardPrice(r)} 阳光</small></span>` : stepper('reward', r.key, S.rewardPrice(r))}
        ${r.custom ? `<button class="pc-x" data-a="del-reward" data-key="${r.key}" aria-label="删除">✕</button>` : ''}
      </div>`).join('')}</div>`;
  }
  return `
    <div class="pc-list">${Object.entries(REWARD_CATS).map(([k, c]) => {
      const list = all.filter((r) => cat(r) === k);
      if (!list.length) return '';
      return `<button class="pc-row pc-tap" data-shopcat-mgr="${k}"><span class="pc-ic">${gameIcon(`rcat_${k}`, c.icon, 32)}</span><div class="pc-row-main"><b>${c.name}</b></div><span class="muted">${list.filter((r) => S.isRewardEnabled(r)).length}/${list.length}</span><i class="pc-go">›</i></button>`;
    }).join('')}</div>
    <button class="btn ghost block" data-a="reward-new" style="margin-top:12px">＋ 新奖励</button>`;
}

function openRewardForm() {
  const f = { label: '', icon: '🎁', cat: shopCatMgr || 'toy', sun: 100, family: false, yuan: 0 };
  const rate = S.settings().moneyRate || 100;
  const km = modal(`<div class="bm-head"><h3>新奖励</h3></div>
    <div class="field"><input id="cr-label" maxlength="30" placeholder="奖励名称，比如：周末去吃火锅" aria-label="奖励名称"></div>
    <select id="cr-cat">${Object.entries(REWARD_CATS).map(([k, c]) => `<option value="${k}" ${f.cat === k ? 'selected' : ''}>${c.icon} ${c.name}</option>`).join('')}</select>
    <div class="pc-step-row"><span>价格（阳光）</span>${localStepper('sun', f.sun)}</div>
    <div class="muted pc-hint">小奖励 50～100，中奖励 200～400，大奖励 700 以上</div>
    <div class="pc-step-row"><span>或者按人民币（元）</span>${localStepper('yuan', f.yuan)}</div>
    <div class="muted pc-hint">实物商品填人民币价格，就按 ${rate} 阳光 = 1 元换算成阳光（汇率改了自动跟着变）；填 0 用上面的阳光价格</div>
    ${multiKids() ? '<label class="pc-check"><input id="cr-family" type="checkbox"> 兄弟可以合买</label>' : ''}
    ${iconPick(REWARD_ICONS, f.icon, 'ricon')}
    <div class="row even-btns modal-foot"><button class="btn ghost" data-r="x">取消</button><button class="btn" data-r="ok">上架</button></div>`, { dismissible: false });
  bindLocalSteppers(km.el, f, { sun: [10, 1, 99999], yuan: [1, 0, 9999] });
  km.el.addEventListener('click', (e) => {
    const b = e.target.closest('button');
    if (!b) return;
    if (b.dataset.ricon) { f.icon = b.dataset.ricon; km.el.querySelectorAll('[data-ricon]').forEach((x) => x.classList.toggle('sel', x === b)); return; }
    if (b.dataset.r === 'x') { km.close(); return; }
    if (b.dataset.r === 'ok') {
      Object.assign(f, { label: km.el.querySelector('#cr-label').value, cat: km.el.querySelector('#cr-cat').value, family: !!km.el.querySelector('#cr-family')?.checked });
      let r;
      try { r = S.addCustomReward(f); } catch (err) { toast(`⚠️ ${esc(err.message)}`); return; }
      km.close(); sfx.confirm(); toast(`✅ 已上架「${esc(r.label)}」`);
    }
  });
}

// 零花钱账本：每个孩子这周换了多少、还能换多少、还没兑现多少、家长替 TA 收着多少，银行里有多少
function moneyLedgerHtml() {
  const rows = S.kids().map((k) => {
    const d = S.derive(k.id);
    const m = S.moneyStatus(d, k.id);
    const wait = d.couponsWaiting.filter((c) => c.money).reduce((a, c) => a + c.money, 0);
    return `<div class="pc-money-row"><b>${esc(k.nickname)}</b><span>本周换了 ${m.week} 元，还能换 ${m.left} 元 · 一共 ${d.stats.moneyYuan} 元${wait ? ` · <em>待兑现 ${wait} 元</em>` : ''}</span><span>${m.purse ? `<em>你替 TA 收着 ${m.purse} 元</em> · ` : ''}银行里 ${d.piggy.total} 阳光${d.piggy.interest ? `（长出来 ${d.piggy.interest}）` : ''}</span></div>`;
  });
  return rows.length ? `<div class="pc-money">${rows.join('')}</div>` : '';
}

// ---------- 规则（改了就自动保存） ----------

const STEP_SETTINGS = [
  { key: 'rate', label: '多少阳光换 1 分钟', min: 1, max: 20, step: 1, unit: '阳光', g: 'game' },
  { key: 'dailyCap', label: '作业写完后，每天最多', min: 0, max: 300, step: 10, unit: '分钟', g: 'game' },
  { key: 'preGateCap', label: '作业没写完时，最多', min: 0, max: 300, step: 5, unit: '分钟', g: 'game' },
  { key: 'hwEarlyHour', label: '几点前写完作业算「早写完」（0 = 不设）', min: 0, max: 22, step: 1, unit: '点', g: 'hw' },
  { key: 'hwEarlySun', label: '早写完多给', min: 0, max: 100, step: 5, unit: '阳光', g: 'hw' },
  { key: 'moneyRate', label: '多少阳光换 1 元', min: 10, max: 1000, step: 10, unit: '阳光', g: 'money' },
  { key: 'moneyWeekCap', label: '每周最多换多少零花钱（0 = 不开）', min: 0, max: 200, step: 5, unit: '元', g: 'money' },
  { key: 'bankDay', label: '小猪每天长多少', min: 0, max: 10, step: 1, unit: '%', g: 'bank' },
  { key: 'bankDayCap', label: '小猪每天最多长', min: 0, max: 20, step: 1, unit: '阳光', g: 'bank' },
  { key: 'bank3', label: '种 3 天，每 100 多给（0 = 不开）', min: 0, max: 50, step: 1, unit: '阳光', g: 'bank' },
  { key: 'bank7', label: '种 7 天，每 100 多给', min: 0, max: 100, step: 5, unit: '阳光', g: 'bank' },
  { key: 'bank14', label: '种 14 天，每 100 多给', min: 0, max: 200, step: 5, unit: '阳光', g: 'bank' },
  { key: 'bankMax', label: '三个花盆一共最多种', min: 100, max: 2000, step: 100, unit: '阳光', g: 'bank' },
  { key: 'penaltyCap', label: '每天最多扣', min: 0, max: 500, step: 5, unit: '阳光', g: 'zombie' },
  { key: 'zombieCapCut', label: '每只没赶走的僵尸，当天少玩', min: 0, max: 60, step: 5, unit: '分钟', g: 'zombie' },
  { key: 'zombieCutMax', label: '因为僵尸，每天最多少玩', min: 0, max: 60, step: 5, unit: '分钟', g: 'zombie' },
];

function settingsTab() {
  const s = S.settings(scopeKid());
  const own = scopeKid() ? S.kidOverrides(scopeKid()) : [];
  // 和全家不一样的项：孩子页标「单独」，全家页列出哪个孩子单独调过
  const fam = S.settings('');
  const fmt = (v) => (v === true ? '开' : v === false ? '关' : v);
  const mark = (k) => (scopeKid()
    ? (own.includes(k) ? `<span class="pc-own">单独 · 全家是 ${fmt(fam[k])}</span>` : '')
    : multiKids() ? S.kids().filter((x) => S.kidOverrides(x.id).includes(k)).map((x) => `<span class="pc-own">${esc(x.nickname)}单独：${fmt(S.settings(x.id)[k])}</span>`).join('') : '');
  const steps = (g) => STEP_SETTINGS.filter((it) => it.g === g).map((it) => `
    <div class="step-row"><span class="sr-label">${it.label}${mark(it.key)}</span>
      <div class="stepper">
        <button data-step-set="${it.key}" data-d="-1" aria-label="减少" ${s[it.key] <= it.min ? 'disabled' : ''}>−</button>
        <b>${s[it.key]}<small>${it.unit}</small></b>
        <button data-step-set="${it.key}" data-d="1" aria-label="增加" ${s[it.key] >= it.max ? 'disabled' : ''}>＋</button>
      </div></div>`).join('');
  const t = S.teamTarget();
  const needs = TEAM_GOAL.tiers.map(([f]) => Math.max(1, Math.round(t * f)));
  return `
    ${scopeStrip()}
    <div class="pc-card">
      <div class="pc-h">${uiIcon('gamepad', 22)}<span>游戏时间</span></div>
      ${steps('game')}
      <div class="pc-card-note">作业写完那天，最多花 ${s.dailyCap * s.rate} 阳光换 ${s.dailyCap} 分钟</div>
    </div>
    <div class="pc-card">
      <div class="pc-h">${uiIcon('book', 22)}<span>作业</span><small>早点写完，晚上才有时间玩</small></div>
      ${steps('hw')}
      <div class="pc-card-note">${s.hwEarlyHour > 0 ? `${s.hwEarlyHour} 点前记上「今天作业全部写完」，多给 ${s.hwEarlySun} 阳光` : '现在没设早写完奖励'}</div>
    </div>
    <div class="pc-card">
      <div class="pc-h">${uiIcon('book', 22)}<span>课堂</span><small>数学、英语、语文 1～5 年级</small></div>
      <div class="day-pick">${[['auto', '按年级'], ['on', '开'], ['off', '关']].map(([k, l]) => `<button data-mathcls="${k}" class="${(s.mathClass === true ? 'on' : s.mathClass === false ? 'off' : 'auto') === k ? 'sel' : ''}">${l}</button>`).join('')}</div>
      <div class="pc-card-note">「按年级」：档案里填了年级的孩子自动开。${scopeKid() ? `${esc(S.kidName(scopeKid()))}现在${S.mathOn(scopeKid()) ? '开着' : '关着'}` : '可以在右上角选一个孩子单独设'}</div>
      ${scopeKid() || !multiKids() ? `<button class="btn small ghost" data-studyat="1">${uiIcon('book', 18)} 设置每一科学到哪个单元</button><div class="pc-card-note">知识护盾、对战答题只从学过的单元出题；不设就按年级和日期估</div>` : ''}
    </div>
    <div class="pc-card">
      <div class="pc-h">${uiIcon('coins', 22)}<span>零花钱</span><small>阳光换真的钱，换多少孩子自己定</small></div>
      ${steps('money')}
      <div class="pc-card-note">${s.moneyWeekCap > 0 ? `${s.moneyRate} 阳光 = 1 元，每周最多 ${s.moneyWeekCap} 元，没换的能留 4 周。孩子选「先攒着」的钱由你收着，等 TA 说要用；选「现在要」的在「待处理」里，给了钱点「兑现」` : '零花钱没开'}</div>
      ${moneyLedgerHtml()}
    </div>
    <div class="pc-card">
      <div class="pc-h">${uiIcon('coins', 22)}<span>阳光银行</span><small>存着不花，阳光自己会长</small></div>
      <div class="step-row"><span class="sr-label">打开阳光银行${mark('bankOn')}</span>
        <label class="switch"><input type="checkbox" id="bank-on" ${s.bankOn !== false ? 'checked' : ''}><span></span></label></div>
      ${s.bankOn !== false ? steps('bank') : ''}
      <div class="pc-card-note">${s.bankOn !== false ? `小猪里的随时能拿。种进花盆的到日子才能收，提前挖只拿回本金。花盆全种满 14 天，大约每周多给 ${Math.round((s.bankMax * s.bank14) / 200)} 阳光` : '关着的时候不能存新的，已经存的照样能拿回来'}</div>
    </div>
    <div class="pc-card">
      <div class="pc-h">${uiIcon('zombie', 22)}<span>僵尸</span></div>
      ${steps('zombie')}
      <div class="step-row"><span class="sr-label">有僵尸时商店不能兑换${mark('zombieBlockShop')}</span>
        <label class="switch"><input type="checkbox" id="z-lock" ${s.zombieBlockShop ? 'checked' : ''}><span></span></label></div>
      <div class="pc-card-note">赶走后，以上限制马上解除</div>
    </div>
    <div class="pc-card">
      <div class="pc-h">${uiIcon('moon', 22)}<span>家庭游戏夜</span><small>这天一起玩，不花阳光</small></div>
      <div class="day-pick">${[-1, 1, 2, 3, 4, 5, 6, 0].map((n) => `<button data-night="${n}" class="${Number(s.familyNight) === n ? 'sel' : ''}">${n < 0 ? '不设' : WEEKDAYS[n].replace('周', '')}</button>`).join('')}</div>
    </div>
    ${multiKids() ? `<div class="pc-card">
      <div class="pc-h">${uiIcon('friends', 22)}<span>兄弟合力目标</span><small>每周一重新开始</small></div>
      <div class="step-row"><span class="sr-label">全家每周一起完成</span>
        <div class="stepper">
          <button data-team-goal="-1" aria-label="减少" ${t <= TEAM_GOAL.min ? 'disabled' : ''}>−</button>
          <b>${t}<small>个任务</small></b>
          <button data-team-goal="1" aria-label="增加" ${t >= TEAM_GOAL.max ? 'disabled' : ''}>＋</button>
        </div></div>
      <div class="pc-card-note">做到 ${needs.join(' / ')} 个各开一个宝箱，每人得 ${TEAM_GOAL.tiers.map(([, sun]) => sun).join(' / ')} 阳光</div>
    </div>` : ''}
    <div class="pc-card">
      <div class="step-row"><span class="sr-label">${uiIcon('lock', 22)} 家长密码</span><button class="btn small ghost" data-a="change-pin">修改</button></div>
    </div>`;
}

// ---------- 数据：同步状态、备份；服务器和密钥收进「高级」 ----------

function dataTab() {
  const sync = S.getSyncStatus();
  const days = sync.lastSync ? (Date.now() - sync.lastSync) / 864e5 : Infinity;
  const raw = S.getRaw();
  const skewMin = Math.round(Math.abs(sync.skew || 0) / 60000);
  const state = sync.disabled ? ['warn', '测试模式，不同步'] : sync.online ? ['green', '已同步'] : sync.needKey ? ['red', '家庭密钥不对'] : sync.firstSync ? ['warn', '等你选用哪份数据'] : ['warn', '没连上'];
  return `
    ${S.storage.error ? '<div class="banner danger">这台设备存不下新记录了，请尽快同步或导出备份</div>' : ''}
    <div class="pc-card">
      <div class="pc-h">${uiIcon('cloud', 22)}<span>同步</span><span class="chip ${state[0]}">${state[1]}</span></div>
      <div class="pc-card-note">上次同步：${ago(sync.lastSync)}</div>
      ${days > 7 && !sync.disabled ? '<div class="chip red" style="margin-top:8px">超过 7 天没同步了，建议导出一份备份</div>' : ''}
      ${skewMin >= 10 ? `<div class="chip red" style="margin-top:8px">设备时间差了 ${skewMin} 分钟，请检查日期时间设置</div>` : ''}
      <button class="btn block" data-a="sync" style="margin-top:10px">立即同步</button>
    </div>
    <div class="pc-card">
      <div class="pc-h">${uiIcon('scroll', 22)}<span>备份</span></div>
      <div class="row even-btns"><button class="btn small" data-a="export-json">导出备份</button><button class="btn small ghost" data-a="export-csv">导出表格</button></div>
      <div class="pc-card-note" style="margin-top:12px">从备份恢复（会和现在的数据合并，不覆盖新记录）</div>
      <input type="file" id="import-file" accept=".json,application/json" style="margin-top:6px">
    </div>
    <details class="pc-more">
      <summary>${uiIcon('gear', 22)} 高级</summary>
      <div class="pc-card">
        <div class="pc-card-note">服务器：${esc(location.host)} · 设备：${esc(S.deviceId)} · ${raw.events.length} 条记录</div>
        ${sync.needKey ? `<div class="banner danger" style="margin-top:8px">${esc(sync.error || '需要家庭密钥')}</div>` : ''}
        <div class="row" style="margin-top:10px;gap:8px"><input id="family-key" type="password" placeholder="${S.getFamilyKey() ? '已保存家庭密钥，输入新的可以替换' : '家庭密钥（云服务器才需要）'}" autocomplete="off" style="flex:1;min-width:0">
          <button class="btn small ghost" data-a="save-key">保存</button></div>
      </div>
    </details>`;
}

// 图片在手机上先缩小再上传：最长边 400 像素，尽量用 WebP，保留透明背景
async function compressImage(file) {
  const url = URL.createObjectURL(file);
  try {
    const img = await new Promise((resolve, reject) => { const i = new Image(); i.onload = () => resolve(i); i.onerror = () => reject(new Error('这张图片打不开')); i.src = url; });
    const scale = Math.min(1, 400 / Math.max(img.naturalWidth, img.naturalHeight));
    const c = document.createElement('canvas');
    c.width = Math.max(1, Math.round(img.naturalWidth * scale));
    c.height = Math.max(1, Math.round(img.naturalHeight * scale));
    c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
    const toBlob = (type, q) => new Promise((r) => c.toBlob(r, type, q));
    let blob = await toBlob('image/webp', 0.86);
    if (!blob || blob.type !== 'image/webp') blob = await toBlob('image/png');
    return blob;
  } finally {
    URL.revokeObjectURL(url);
  }
}
function skinFormModal(key) {
  const sk = key ? S.findSkin(key) : null;
  const draft = sk
    ? { name: sk.name, price: sk.price, rarity: sk.rarity, series: sk.series, desc: sk.desc || '', img: sk.img || null }
    : { name: '', price: 500, rarity: '史诗', series: 'basic', desc: '', img: null };
  const theme = !!sk?.theme; // 主题皮肤是画好的一整套，只能改名字、价格、介绍、上下架
  let busy = false;
  // 预览：有图片显示图片；系统皮肤没图片时显示系统原本的画法
  const preview = () => (draft.img
    ? `<svg viewBox="0 -4 100 104" width="140" height="140"><image href="img/${draft.img}" x="0" y="-4" width="100" height="100" preserveAspectRatio="xMidYMid meet"/></svg>`
    : sk?.builtin ? plantSvg(SKIN_OWNER[sk.key] || 'pea', 140, false, theme ? sk.key : { ...(sk.orig || sk), img: null }) : '<div class="sf-empty">还没有图片</div>');
  const draw = () => `
    <h3>${sk ? `✏️ 编辑「${esc(sk.name)}」` : '➕ 新建皮肤'}</h3>
    ${sk?.builtin ? '<div class="muted">系统皮肤，改了随时可以恢复默认</div>' : ''}
    <div class="sf-img">
      <div class="sf-preview">${preview()}</div>
      ${theme ? '' : `<div class="sf-img-btns">
        <label class="btn small sf-pick">${busy ? '⏳ 上传中…' : draft.img ? '🖼 换一张图片' : '🖼 选择图片'}<input type="file" accept="image/*" hidden ${busy ? 'disabled' : ''}></label>
        ${draft.img && sk?.builtin ? '<button class="btn small ghost" data-f="noimg">去掉图片，用系统画的</button>' : ''}
        <div class="muted" style="font-size:14px">透明背景的 PNG 最好看（相册里长按人物可以抠图）</div>
      </div>`}
    </div>
    <div class="field"><label for="sf-name">名字</label><input id="sf-name" maxlength="16" value="${esc(draft.name)}" placeholder="比如：太空园丁"></div>
    <div class="row" style="gap:10px">
      ${theme ? '' : `<div class="field" style="flex:1;min-width:110px"><label for="sf-rarity">稀有度</label>
        <select id="sf-rarity">${S.SKIN_RARITIES.map((r) => `<option ${draft.rarity === r ? 'selected' : ''}>${r}</option>`).join('')}</select></div>`}
      <div class="field" style="flex:1;min-width:100px"><label for="sf-price">价格（阳光）</label><input id="sf-price" type="number" min="1" max="99999" value="${esc(draft.price)}"></div>
    </div>
    <div class="field"><label for="sf-desc">一句介绍（可以不写）</label><input id="sf-desc" maxlength="30" value="${esc(draft.desc)}" placeholder="比如：戴着透明头盔，背着氧气瓶"></div>
    ${sk ? `<div class="row" style="gap:8px;margin-top:4px">
      <button class="btn small ghost" data-f="off">${sk.off ? '重新上架' : '下架'}</button>
      ${sk.edited ? '<button class="btn small ghost" data-f="reset">恢复默认</button>' : ''}
      ${sk.custom ? '<button class="btn small ghost" data-f="del">删除</button>' : ''}
    </div>` : ''}
    <div class="row even-btns modal-foot"><button class="btn ghost" data-f="x">取消</button><button class="btn" data-f="ok">保存</button></div>`;
  const sm = modal(draw(), { dismissible: false, wide: true });
  const read = () => {
    const v = (id) => sm.el.querySelector(id)?.value;
    if (sm.el.querySelector('#sf-name')) Object.assign(draft, { name: v('#sf-name'), price: v('#sf-price'), rarity: v('#sf-rarity') || draft.rarity, desc: v('#sf-desc') });
  };
  const bind = () => {
    const input = sm.el.querySelector('input[type=file]'); if (!input) return;
    input.onclick = () => { pickingFile = true; };
    input.onchange = async () => {
      pickingFile = false;
      const file = input.files[0];
      if (!file) return;
      read();
      busy = true; sm.el.innerHTML = draw(); bind();
      try {
        draft.img = await S.uploadImage(await compressImage(file));
        sfx.confirm();
      } catch (err) { toast(`⚠️ ${esc(err.message)}`); }
      busy = false; sm.el.innerHTML = draw(); bind();
    };
  };
  // 从相册回来时如果没选图片，也要恢复「切到后台自动锁上」
  window.addEventListener('focus', () => { setTimeout(() => { pickingFile = false; }, 1500); }, { once: true });
  bind();
  sm.el.addEventListener('click', async (e) => {
    const f = e.target.closest('button[data-f]')?.dataset.f;
    if (!f) return;
    if (f === 'x') { sm.close(); return; }
    if (f === 'off') {
      try { S.editSkin(sk.key, { off: !sk.off }); } catch (err) { toast(`⚠️ ${esc(err.message)}`); return; }
      sm.close(); toast(sk.off ? `✅「${esc(sk.name)}」重新上架了` : `「${esc(sk.name)}」已下架，买过的孩子还能继续穿`); return;
    }
    if (f === 'del') {
      const n = S.skinOwners(sk.key);
      if (await confirmBox({ title: `删除「${esc(sk.name)}」？`, body: n ? `有 ${n} 个孩子买过，删除后他们的植物会变回原样（阳光不退）。只想暂时不卖，用「下架」。` : '', ok: '删除', cancel: '不删', danger: true })) { S.removeCustomSkin(sk.key); sm.close(); toast('已删除'); }
      return;
    }
    if (f === 'noimg') { read(); draft.img = null; sm.el.innerHTML = draw(); bind(); return; }
    if (f === 'reset') {
      if (await confirmBox({ title: `把「${esc(sk.orig?.name || sk.name)}」重置为系统默认？`, body: '名字、价格、图片都会恢复成原来的样子。孩子已经买到的不受影响。', ok: '重置', cancel: '不重置' })) { S.resetSkin(sk.key); sm.close(); toast('↺ 已恢复系统默认'); }
      return;
    }
    if (f === 'ok') {
      read();
      try {
        const patch = { name: draft.name, price: draft.price, desc: draft.desc, ...(theme ? {} : { rarity: draft.rarity, series: draft.series, img: draft.img }) };
        if (sk) S.editSkin(sk.key, patch); else S.addCustomSkin(patch);
      } catch (err) { toast(`⚠️ ${esc(err.message)}`); return; }
      sm.close();
      sfx.win();
      toast(sk ? '✅ 已保存，商店里马上就能看到' : '🎉 新皮肤上架了！');
    }
  });
}
async function setKidPinFlow(k) {
  const p1 = await askPin({ title: `给${k.nickname}设 4 位密码`, sub: `请孩子自己输入，只有${ta(k.id)}知道`, mode: 'set' });
  if (!p1) return false;
  const p2 = await askPin({ title: '再输一次', mode: 'set' });
  if (!p2) return false;
  if (p1 !== p2) { toast('两次输入不一样，再来一次'); return false; }
  S.setKidPin(k.id, p1);
  toast(`✅ ${esc(k.nickname)}的密码设好了`);
  return true;
}
function kidFormModal(title, p, onOk) {
  const unlocked = p.id ? S.derive(p.id).unlockedPlants : undefined;
  const km = modal(`<h3>${title}</h3>${profileForm(p, unlocked, { withGender: true })}<div class="row modal-foot"><span class="spacer"></span><button class="btn ghost" data-a="x">取消</button><button class="btn" data-a="ok">保存</button></div>`, { dismissible: false });
  bindAvatarPick(km.el);
  km.el.addEventListener('click', (ev) => {
    const a = ev.target.closest('button[data-a]')?.dataset.a;
    if (a === 'x') km.close();
    if (a === 'ok') {
      const v = readProfileForm(km.el);
      if (!v.nickname) { toast('昵称不能为空'); return; }
      km.close();
      onOk(v);
    }
  });
}
function guideTab() {
  const sec = (icon, color, title, body, open = false) => `
    <details class="g-card" style="--gc:${color}" ${open ? 'open' : ''}>
      <summary><span class="g-icon">${icon}</span><span class="g-title">${title}</span><span class="g-arrow">›</span></summary>
      <div class="g-body">${body}</div>
    </details>`;
  return `
    <div class="g-hero">
      <div class="g-hero-art">🌻</div>
      <div><div class="g-hero-title">家长指南</div><div class="g-hero-sub">游戏只是工具，真正让孩子改变的，是你每天的关注和鼓励。</div></div>
    </div>
    ${sec('🚀', '#43a047', '第一周怎么开始', `
      <ol class="g-steps">
        <li><b>和孩子一起读「家庭约定」</b>，让他知道规则是商量出来的，不是用来管他的。</li>
        <li><b>任务库默认开了 60 个左右</b>，看看哪些他还做不到，先关掉；留下的一半最好是他已经能做到的，让他第一天就尝到「赢」的感觉。</li>
        <li><b>先不记僵尸</b>。第一周只奖励、不扣分，让他先爱上这个游戏。</li>
        <li><b>每天固定一个时间一起看花园</b>，比如晚饭后 5 分钟，确认任务、发一张夸夸卡。</li>
        <li><b>周末开一次 10 分钟的家庭会议</b>：哪些任务太难、哪些奖励想要，一起改。</li>
      </ol>`, true)}
    ${sec('💬', '#ff7a9c', '怎么夸，效果最好', `
      <div class="g-two">
        <div class="g-do"><b>✅ 这样说</b><ul><li>「你今天没人提醒就去写作业了，我看到了！」</li><li>「这道题你试了三种方法，真有耐心。」</li><li>「刚才你很生气，但是你深呼吸了，做得好。」</li></ul></div>
        <div class="g-dont"><b>❌ 少这样说</b><ul><li>「你真聪明」（只夸天赋，遇到难题容易放弃）</li><li>「早这样不就好了」（夸奖里带着批评）</li><li>「你看人家谁谁谁」（比较只会让孩子泄气）</li></ul></div>
      </div>
      <p class="g-note">夸具体的<b>行为和努力</b>，越具体越有用。夸夸卡也一样，一句真心话胜过十颗阳光。</p>`)}
    ${sec('🧟', '#8e44ad', '僵尸（扣分）怎么用才不伤孩子', `
      <ul class="g-list">
        <li><b>先冷静，再记录。</b>生气的时候不要记，等大家都平静了，当面说清楚为什么。</li>
        <li><b>就事论事。</b>记的是「今天顶嘴了」，不是「你就是个坏孩子」。僵尸是坏习惯，不是孩子本人。</li>
        <li><b>一定给出路。</b>每只僵尸都有「赶走办法」，做到了马上帮他赶走、返还阳光。</li>
        <li><b>保护诚实。</b>他自己坦白的不扣分，而且要先肯定他说实话的勇气。</li>
        <li><b>看比例。</b>顶部的「鼓励 : 僵尸」最好保持在 4 : 1 以上，低于这个比例时，先多找他的优点。</li>
      </ul>`)}
    ${sec('⚖️', '#f5b400', '阳光和游戏时间怎么调', `
      <table class="g-table">
        <tr><th>情况</th><th>建议</th></tr>
        <tr><td>每天都能轻松换满 60 分钟</td><td>把兑换比例从 2 调到 3，或者调高作业门槛</td></tr>
        <tr><td>孩子觉得怎么都换不到</td><td>多开几个他擅长的任务，或者把作业单科阳光调高</td></tr>
        <tr><td>只做运动和家务、躲作业</td><td>保持「作业门槛」开着（没写完最多 20 分钟）</td></tr>
        <tr><td>攒了很多阳光不花</td><td>很好！说明他在练延迟满足，可以上架几个大奖励</td></tr>
      </table>`)}
    ${sec('📉', '#16a085', '奖励慢慢「退场」', `
      <div class="g-timeline">
        <div><b>第 1～4 周</b><span>全额奖励，先把习惯建立起来</span></div>
        <div><b>第 5～8 周</b><span>单科作业降到 5，「全部写完」升到 35，奖励完整的一天</span></div>
        <div><b>第 9 周起</b><span>稳定的任务等「毕业」，变成他自己的好习惯</span></div>
        <div><b>每个月</b><span>开一次家庭会议，换一批新任务和新奖励</span></div>
      </div>
      <p class="g-note">目标不是让他一直为阳光做事，而是让「做好这件事」本身变成习惯。</p>`)}
    ${sec('🩺', '#c62828', '什么时候该找专业人士', `
      <div class="g-warn">
        <p>出现下面这些情况，建议找<b>儿科医生</b>或<b>学校心理老师</b>聊聊：</p>
        <ul class="g-list">
          <li>持续 <b>2 周以上</b>闷闷不乐，对以前喜欢的事也没兴趣</li>
          <li>睡眠、食欲明显变化，常说「没意思」「我不行」</li>
          <li>作业每天经常超过 2 小时，或者总是逃避同一门课（可能是读写、注意力方面的困难）</li>
          <li>情绪失控越来越频繁，或者有伤害自己的言行</li>
        </ul>
        <p>另外：10 岁孩子每天需要 <b>9～12 小时</b>睡眠，睡前 1 小时尽量不看屏幕。很多「懒」和「不想动」，其实是没睡够。</p>
      </div>`)}
    ${sec('🎁', '#ff9800', '奖励和心愿怎么定价', `
      <ul class="g-list">
        <li>认真的一天大约赚 <b>100～150</b> 阳光。</li>
        <li>小奖励（零食、贴纸）<b>50～100</b>，每天都有盼头；中奖励（书、电影）<b>200～400</b>，攒 2～4 天；大奖励（游乐场、露营）<b>700 以上</b>，练习延迟满足。</li>
        <li>心愿想让他攒一周，就定 <b>300～500</b>；不合适的心愿，写一句原因告诉他。</li>
        <li>答应了的奖励及时兑现，比奖励本身更重要。</li>
      </ul>`)}
    ${sec('🎓', '#16a085', '任务毕业是什么', `
      <p>最近 ${GRAD_WINDOW} 天里做满 ${GRAD_DAYS} 天的任务可以「毕业」：变成好习惯，孩子自己一键打卡、不用密码，每次 ${HABIT_SUN} 阳光。这是让奖励慢慢退场、让习惯变成他自己的。</p>`)}
    ${sec('👫', '#3b9ad9', '两个孩子怎么玩', `
      <ul class="g-list">
        <li><b>家庭榜是轻松的小比赛</b>：赢一项得一顶王冠就好；更要看每个孩子比上周有没有进步，别拿一个去说另一个。</li>
        <li><b>每周 Boss 一起打</b>：各写各的作业，运动次数加在一起算，打倒后两人都拿奖励。</li>
        <li><b>可以互送种子</b>（每天最多 ${GIFT_DAILY} 颗）：看到哥哥送弟弟种子，记得夸一句。</li>
        <li><b>年龄小的孩子</b>：在任务库、规则里点右上角换成他，单独调阳光、任务和游戏上限。</li>
        <li><b>本机专用</b>：孩子有自己的手机或平板时，打开就直接进他的花园。</li>
      </ul>`)}
    ${sec('❓', '#3b82c4', '常见问题', `
      <div class="g-faq">
        <p><b>问：孩子为了阳光乱点「完成了」怎么办？</b><br>答：所有任务都要家长输密码确认。选「先记下来」的会进「待确认」，你核实了再确认就行。</p>
        <p><b>问：我经常忘了确认任务。</b><br>答：在任务库里把孩子已经很稳定的任务设成「毕业」，他就能自己打卡；其余的每天晚饭后统一确认一次就够了。</p>
        <p><b>问：玩了两周，孩子没新鲜感了。</b><br>答：试试冒险地图、每周 Boss、植物融合和卡牌激活；也可以在商店上架他自己提的心愿。</p>
        <p><b>问：爸爸妈妈标准不一样怎么办？</b><br>答：先在家长之间商量好任务库和僵尸的规则，再一起告诉孩子。规则一致比规则完美更重要。</p>
        <p><b>问：数据会不会丢？</b><br>答：每次同步都会备份到电脑或云服务器，还可以在「数据」页手动导出。</p>
      </div>`)}`;
}
function draw() {
  const d = S.derive();
  const sync = S.getSyncStatus();
  fixScope();
  // 角标：待处理按所有孩子算（不管现在看谁）；悄悄话、赶走按现在看的孩子算
  const derivs = S.kids().map((k) => S.derive(k.id));
  const whoD = whoKids().map((k) => S.derive(k.id));
  const whispers = whoD.reduce((a, dk) => a + unrepliedWhispers(dk).length, 0);
  const todo = S.allPending().length + derivs.reduce((a, dk) => a + dk.wishes.filter((w) => w.status === 'pending').length + dk.gradEligible.length + unrepliedWhispers(dk).length, 0)
    + [...new Set(derivs.flatMap((dk) => dk.couponsWaiting.map((c) => c.id)))].length;
  const kidList = S.kids();
  const sec = secOf(ptab);
  lastTab[sec[0]] = ptab;
  const leafBadge = { whisper: whispers, redeem: whoD.reduce((a, dk) => a + dk.activeZombies.length, 0), kids: kidList.some((k) => !k.pinHash) && kidList.length > 1 ? '!' : 0 };
  const dockBadge = { today: todo, set: leafBadge.kids };
  const body = { growth: growthTab, week: weekTab, skins: skinsTab, kids: kidsTab, today: todayTab, tasks: taskLibTab, shop: shopTab, cards: cardsTab, whisper: whisperTab, zombie: zombieTab, redeem: redeemTab, ledger: ledgerTab, settings: settingsTab, data: dataTab, guide: guideTab }[ptab](d);
  // 重画前记下内容的滚动位置：同一页里操作完不跳回顶部，换页回到顶部
  const oldBody = m.el.querySelector('.pc-body');
  const sameTab = oldBody?.dataset.body === ptab;
  const keepY = sameTab ? oldBody.scrollTop : 0;
  // 右上角「看谁」：每一页都是同一个选择，换页不变；只看一个孩子时，别的孩子有待确认会亮红点
  const showAll = scope === 'all';
  const othersWait = !showAll && kidList.some((k) => k.id !== scope && S.derive(k.id).pending.length);
  const kidBtn = kidList.length > 1 ? `<button class="pc-kidbtn" data-a="kid-pick">${showAll ? uiIcon('friends', 26) : kidAv(scope, 28)}<b>${showAll ? '全家' : esc(S.kidName(scope))}</b><i>▾</i>${othersWait ? '<em></em>' : ''}</button>` : '';
  m.el.innerHTML = `
    <div class="pc-top">
      <div class="pc-title">${uiIcon('lock', 22)} 家长中心</div>
      <button class="pc-sync ${sync.online ? 'on' : 'off'}" data-a="sync" aria-label="${sync.online ? '已同步，点一下再同步' : '没连上，点一下重试'}"><i class="sync-dot ${sync.online ? 'on' : 'off'}"></i></button>
      ${kidBtn}
    </div>
    <div class="pc-body" data-body="${ptab}">
      ${sec[3].length > 1 ? `<div class="seg pc-seg">${sec[3].map(([k, l]) => `<button data-tab="${k}" class="${ptab === k ? 'on' : ''}">${l}${leafBadge[k] ? `<em>${leafBadge[k]}</em>` : ''}</button>`).join('')}</div>` : ''}
      ${body}
    </div>
    <nav class="pc-dock" aria-label="家长中心菜单">
      <div class="pc-dock-bar">${SECTIONS.map(([k, ic, l]) => `<button data-sec="${k}" class="${sec[0] === k ? 'on' : ''}" aria-label="${l}">${uiIcon(ic, 24)}<span>${l}</span>${dockBadge[k] ? `<em>${dockBadge[k]}</em>` : ''}</button>`).join('')}</div>
      <button class="pc-exit" data-a="close" aria-label="退出家长中心">${uiIcon('lock', 24)}</button>
    </nav>`;
  m.el.querySelector('.pc-body').scrollTop = keepY;
  // 选中的那一项滚进屏幕：弹框统一处理（app.js 的 revealActive）
  const file = m.el.querySelector('#import-file');
  if (file) {
    file.onclick = () => { pickingFile = true; };
    file.onchange = async () => {
      pickingFile = false;
      try {
        S.importJson(await file.files[0].text());
        toast('✅ 已合并备份');
      } catch (err) { toast(`❌ 恢复失败：${esc(err.message)}`); }
    };
  }
  m.el.querySelectorAll('[data-stpin]').forEach((i) => { i.onchange = () => { STP[i.dataset.stpin].set(i.dataset.key, clampStp(i.dataset.stpin, i.value)); }; });
  m.el.querySelectorAll('[data-enable]').forEach((i) => { i.onchange = () => { S.setTaskEnabled(i.dataset.enable, i.checked, scope); }; });
  const lq = m.el.querySelector('#lib-q');
  if (lq) {
    lq.oninput = () => {
      libQuery = lq.value;
      const pos = lq.selectionStart;
      draw();
      const again = m.el.querySelector('#lib-q');
      again.focus();
      again.setSelectionRange(pos, pos);
    };
  }
  const bo = m.el.querySelector('#bank-on');
  if (bo) bo.onchange = () => { S.setScopedSettings(scope, { bankOn: bo.checked }); toast(bo.checked ? '✅ 阳光银行打开了' : '✅ 关了，已经存的还能拿回来'); };
  const zl = m.el.querySelector('#z-lock');
  if (zl) zl.onchange = () => { S.setScopedSettings(scope, { zombieBlockShop: zl.checked }); toast(zl.checked ? '✅ 有僵尸时商店会锁住' : '✅ 有僵尸也能兑换了'); };
  m.el.querySelectorAll('[data-renable]').forEach((i) => { i.onchange = () => { S.setRewardEnabled(i.dataset.renable, i.checked); }; });
  m.el.onclick = onClick;
}

let cardSun = 0;
let cardNote = '';

function askReason(title) {
  return new Promise((resolve) => {
    let done = false;
    const r = modal(`
      <h3>${esc(title)}</h3>
      <div class="pc-label" style="margin-top:10px">原因（孩子看得到）</div>
      <textarea id="reason" class="pc-ta" maxlength="60" rows="3" placeholder="比如：太贵了，我们一起换一个小一点的？"></textarea>
      <div class="row even-btns modal-foot"><button class="btn ghost" data-a="no">取消</button><button class="btn" data-a="yes">告诉他</button></div>`,
    { dismissible: false, onClose: () => { if (!done) resolve(null); } });
    r.el.addEventListener('click', (e) => {
      const a = e.target.closest('button')?.dataset.a;
      if (!a) return;
      const v = r.el.querySelector('#reason').value.trim();
      if (a === 'yes' && !v) { toast('写一句原因吧'); return; }
      done = true;
      r.close();
      resolve(a === 'yes' ? v : null);
    });
  });
}

// 有些操作只对「当前孩子」生效（毕业、今天没作业）：先切到那个孩子
function asKid(kid, fn) {
  if (kid && kid !== S.currentKid()) S.setCurrentKid(kid, { remember: false });
  return fn();
}

async function onClick(e) {
  const b = e.target.closest('button');
  if (!b) return;
  if (b.dataset.tab) { ptab = b.dataset.tab; zombieDraft = null; sfx.tap(); draw(); return; }
  if (b.dataset.sec) { const x = SECTIONS.find((y) => y[0] === b.dataset.sec); ptab = lastTab[x[0]] || x[3][0][0]; zombieDraft = null; sfx.tap(); draw(); return; }
  if (b.dataset.libcat != null) { libCat = b.dataset.libcat || null; sfx.tap(); draw(); m.el.querySelector('.pc-body').scrollTop = 0; return; }
  if (b.dataset.shopcatMgr != null) { shopCatMgr = b.dataset.shopcatMgr || null; sfx.tap(); draw(); m.el.querySelector('.pc-body').scrollTop = 0; return; }
  if (b.dataset.skinmgr) { skinMgrSeries = b.dataset.skinmgr; sfx.tap(); draw(); m.el.querySelector('.pc-body').scrollTop = 0; return; }
  if (b.dataset.actkid != null) { actKid = b.dataset.actkid || null; zombieDraft = null; sfx.tap(); draw(); m.el.querySelector('.pc-body').scrollTop = 0; return; }
  if (b.dataset.lf) { ledgerFilter = b.dataset.lf; sfx.tap(); draw(); return; }
  if (b.dataset.lg) { if (ledgerOpen.has(b.dataset.lg)) ledgerOpen.delete(b.dataset.lg); else ledgerOpen.add(b.dataset.lg); sfx.tap(); draw(); return; }
  if (b.dataset.stp) {
    const kind = b.dataset.stp;
    const inp = b.parentNode.querySelector('input');
    const v = clampStp(kind, (Number(inp.value) || 0) + Number(b.dataset.d) * STP[kind].step);
    inp.value = v;
    STP[kind].set(b.dataset.key, v);
    sfx.tap();
    return;
  }
  if (b.dataset.stepSet) {
    const it = STEP_SETTINGS.find((x) => x.key === b.dataset.stepSet);
    const cur = S.settings(scopeKid())[it.key];
    const next = Math.max(it.min, Math.min(it.max, cur + Number(b.dataset.d) * it.step));
    if (next !== cur) { S.setScopedSettings(scope, { [it.key]: next }); sfx.tap(); }
    return;
  }
  if (b.dataset.studyat) { sfx.tap(); openStudyAt(scopeKid() || S.kids()[0].id, scope); return; }
  if (b.dataset.mathcls) { const v = { auto: null, on: true, off: false }[b.dataset.mathcls]; S.setScopedSettings(scope, { mathClass: v }); sfx.tap(); toast('✅ 已保存'); return; }
  if (b.dataset.night != null) { S.setSettings({ familyNight: Number(b.dataset.night) }); sfx.tap(); toast('✅ 已保存'); return; }
  if (b.dataset.teamGoal) {
    const cur = S.teamTarget();
    const next = Math.max(TEAM_GOAL.min, Math.min(TEAM_GOAL.max, cur + Number(b.dataset.teamGoal) * TEAM_GOAL.step));
    if (next !== cur) { S.setSettings({ teamGoal: next }); sfx.tap(); }
    return;
  }
  if (b.classList.contains('card-sun')) {
    cardSun = Number(b.dataset.sun);
    m.el.querySelectorAll('.card-sun').forEach((x) => x.classList.toggle('on', x === b));
    return;
  }
  const a = b.dataset.a;
  const id = b.dataset.id;
  const run = (fn) => { try { return fn(); } catch (err) { toast(`⚠️ ${esc(err.message)}`); return null; } };
  if (a === 'close') m.close();
  else if (a === 'kid-pick') openKidPick();
  else if (a === 'whisper-reply') openWhisperReply(id);
  else if (a === 'wish-open') openWishPrice(id);
  else if (a === 'paper-new') openPaperForm({ kid: pageKid(), grade: S.gradeNum(pageKid()) || 4, hold: (v) => { pickingFile = v; }, touch: resetIdle, done: draw });
  else if (a === 'paper-see') openPaper(b.dataset.id, { kid: pageKid(), done: draw });
  else if (a === 'growth-new') { if (pageKid()) openGrowthForm(); else toast('先选一个孩子'); }
  else if (a === 'task-new') openTaskForm();
  else if (a === 'task-check') openTaskCheck();
  else if (a === 'focus-pick') openFocusPick();
  else if (a === 'reward-new') openRewardForm();
  else if (a === 'kid-open') openKidSheet(id);
  else if (a === 'ledger-more') { ledgerLimit += 100; draw(); }
  else if (a === 'del-growth') {
    if (await confirmBox({ title: '删除这条成长记录？', ok: '删除', cancel: '不删', danger: true })) run(() => S.undo(id));
  }
  else if (a === 'skin-new') skinFormModal(null);
  else if (a === 'skin-edit') skinFormModal(b.dataset.key);
  else if (a === 'skin-reset-all') {
    if (await confirmBox({ title: '所有系统皮肤都恢复默认？', body: '改过的名字、价格、图片、下架都会撤回，自己新建的不受影响。', ok: '全部恢复', cancel: '算了', danger: true })) { S.resetAllSkins(); toast('↺ 所有系统皮肤已恢复默认'); }
  }
  else if (a === 'kid-add') {
    kidFormModal('添加孩子', {}, async (v) => {
      const kid = S.addKid(v);
      sfx.win();
      toast(`🎉 ${esc(v.nickname)}加入花园啦！送了新手礼包`);
      // 两个孩子都要有自己的密码
      await setKidPinFlow({ id: kid, nickname: v.nickname });
      for (const k of S.kids().filter((x) => !x.pinHash && x.id !== kid)) {
        if (await confirmBox({ title: `${k.nickname}还没有密码`, body: '建议每人一个密码，防止进错花园。', ok: '现在设', cancel: '以后再说' })) await setKidPinFlow(k);
      }
    });
  }
  else if (a === 'approve') { run(() => S.approve(id)); sfx.sun(); }
  else if (a === 'deliver') { if (run(() => S.deliverCoupon(id))) { sfx.win(); toast('🎉 已兑现，孩子那边会看到「奖励到手」'); draw(); } }
  else if (a === 'approve-all') { const ids = new Set(whoKids().map((k) => k.id)); S.allPending().filter((p) => ids.has(p.kid || S.FIRST_KID)).forEach((p) => S.approve(p.id)); sfx.sun(); }
  else if (a === 'reject') run(() => S.reject(id));
  else if (a === 'restday') { if (run(() => asKid(b.dataset.kid, () => S.markRestDay()))) toast(`✅ ${esc(S.kidName(S.currentKid()))}今天是休息日，游戏上限打开了`); }
  else if (a === 'send-card') {
    const note = m.el.querySelector('#card-note').value.trim();
    if (!pageKid()) { toast('先选夸谁'); return; }
    if (run(() => asKid(pageKid(), () => S.sendCard(note, cardSun)))) { cardSun = 0; cardNote = ''; sfx.win(); toast(`💌 已发送，${ta(pageKid())}下次打开就能看到`); }
  } else if (a === 'zombie') {
    if (!pageKid()) { toast('先选给谁记'); return; }
    zombieDraft = { key: b.dataset.key, note: '' };
    draw();
    m.el.querySelector('.pc-body').scrollTop = 0;
  } else if (a === 'zombie-cancel') {
    zombieDraft = null;
    draw();
  } else if (a === 'zombie-confirm') {
    const note = m.el.querySelector('#z-note').value.trim();
    if (!note) { toast('请写一句原因'); return; }
    const ev = run(() => asKid(pageKid(), () => S.addZombie(zombieDraft.key, note)));
    if (!ev) return;
    zombieDraft = null;
    sfx.zombieDown();
    toast(`🧟 记了一只${esc(ev.zombie)}${ev.sun ? `，扣 ${ev.sun} 阳光` : '（今天扣分已到上限，没再扣阳光）'}`, '', { action: '撤销', onAction: () => S.undo(ev.id), ms: 6000 });
    draw();
  } else if (a === 'del-reward') {
    const r = S.rewardList().find((x) => x.key === b.dataset.key);
    if (await confirmBox({ title: '删除这个奖励？', body: `「${esc(r?.label || '')}」`, ok: '删除', cancel: '不删', danger: true })) S.removeCustomReward(b.dataset.key);
  } else if (a === 'del-task') {
    const t = S.findTask(b.dataset.key);
    if (await confirmBox({ title: '删除这个任务？', body: `「${esc(t?.label || '')}」已经完成的记录和阳光会保留。`, ok: '删除', cancel: '不删', danger: true })) S.removeCustomTask(b.dataset.key);
  } else if (a === 'graduate') {
    const t = S.findTask(b.dataset.key);
    const kid = b.dataset.kid || S.currentKid();
    const ok = await confirmBox({
      title: `让${esc(S.kidName(kid))}的「${esc(t.label)}」毕业？`,
      body: `以后他自己一键打卡，不用你输密码，每次 ${HABIT_SUN} 阳光。记得当面夸他一句。`,
      ok: '毕业', cancel: '再等等',
    });
    if (ok && run(() => asKid(kid, () => S.graduate(t.key)))) { sfx.win(); toast('🎓 毕业啦！'); }
  } else if (a === 'redeem') {
    if (run(() => S.redeem(id))) { sfx.win(); toast('🙏 赶走成功！'); }
  } else if (a === 'ev') {
    const ev = S.getRaw().events.find((x) => x.id === id);
    if (!ev) return;
    const evKid = ev.kid || S.FIRST_KID;
    const d = S.derive(evKid);
    if (d.undoOf.has(id)) {
      if (await confirmBox({ title: '恢复这条记录？', body: `「${esc(ev.label)}」`, ok: '恢复', cancel: '算了' })) run(() => S.restore(id));
      return;
    }
    const gain = ['task', 'exercise', 'bonus', 'card', 'redeem'].includes(ev.type) ? ev.sun || 0 : 0;
    const ok = await confirmBox({
      title: '撤销这条记录？',
      body: `「${esc(ev.label)}」${gain ? ` · ${esc(S.kidName(evKid))}会少 ${gain} 阳光` : ''}${gain > d.balance ? `<br><b>撤销后阳光会变成负数（${d.balance - gain}）</b>` : ''}`,
      ok: '撤销', cancel: '不撤销', danger: true,
    });
    if (ok) run(() => S.undo(id));
  } else if (a === 'change-pin') {
    const p1 = await askPin({ title: '输入新密码', mode: 'set' });
    if (!p1) return;
    const p2 = await askPin({ title: '再输一次新密码', mode: 'set' });
    if (!p2) return;
    if (p1 !== p2) { toast('两次输入不一样'); return; }
    S.setSettings({ pinHash: S.hashPin(p1) });
    toast('✅ 密码已修改');
  } else if (a === 'save-key') {
    const k = m.el.querySelector('#family-key').value.trim();
    if (!k) { toast('先输入密钥'); return; }
    S.setFamilyKey(k);
    await S.syncNow({ force: true });
    if (S.getSyncStatus().firstSync) firstConnect({ force: true });
    else toast(S.getSyncStatus().online ? '✅ 密钥正确，已同步' : `❌ ${esc(S.getSyncStatus().error || '没连上')}`);
    draw();
  } else if (a === 'sync') {
    await S.syncNow({ force: true });
    const st = S.getSyncStatus();
    if (st.firstSync) firstConnect({ force: true });
    else toast(st.disabled ? '测试模式，不同步' : st.online ? '✅ 同步完成' : st.needKey ? '❌ 家庭密钥不对，去「设置 → 数据 → 高级」重新输入' : '❌ 没连上，请检查网络');
    draw();
  } else if (a === 'export-json') {
    download(`花园备份-${S.dayOf()}.json`, S.exportJson(), 'application/json');
  } else if (a === 'export-csv') {
    download(`花园记录-${S.dayOf()}.csv`, S.exportCsv(), 'text/csv');
  }
}
