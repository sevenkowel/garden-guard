// ⚠️ 自动生成：从 public/js 复制过来，不要在这里改。改 public/js 里的原文件，再运行 scripts/sync-core.sh
import { window, document, location, navigator, localStorage, history, screen, alert, MutationObserver, requestAnimationFrame, getComputedStyle, Notification } from '../dom/globals.js';
import { ownArt } from './redraw.js';
import { GAME_PLANT, TROPHY, EXERCISES, ZOMBIES, BADGES, PLANTS, CATEGORIES, WEEKDAYS, PLAN_BONUS, PLAN_SIZE, exerciseTier, ZOMBIE_DAYS, TALK, BOSSES, XMAS, HABIT_SUN, WISH_MAX, FREQ_NAME, FOCUS_MULT, REWARD_CATS, SPORTS, SKIN_THEMES, FUSIONS, TITLES, FRAMES, LV_FRAMES, ACH_FRAMES, TIER_NAME, titleTier, LV_CHESTS, levelPack, LEVELS, REWARD_TIERS, rewardTier, ZTYPES, WORLDS, MOVES, BOSS_VARIANTS, ZOMBIE_RARITY, LAB, HIDDEN_PLANTS, RARITY_TAG, EXPEDITION, LESSON, BASE_Z, ADV2, ADV_READY, modeLevel, worldLook } from './data.js';
import { deEmoji } from './emoji.js';
import * as S from './store.js';
import { plantSvg, zombieSvg, sunSvg, bossSvg, seedSvg, medalSvg, tierCoinSvg, skinPreview, canWear, SKIN_OWNER, rarityTag, ztypeSvg, registerSkins, timeOfDay, yardSkySvg, cloudSvg, butterflySvg, uiIcon, gameIcon, taskIcon, starImg, rewardImgUrl, badgeIcon, artIcon, iconImgUrl, wearIcons, SEG_TRACK, segOn, pill3 } from './art.js';
import { doorScene, doorCls, todCls } from './door.js';
import { doorTod, hello, wakeTod } from './tod.js';
import { sfx, preload as preloadSound, isMuted, setMuted, soundPrefs, setSoundPrefs, VOL_STEPS, SHK_STEPS } from './sound.js';
// 几个点开的弹框：选计划、运动记录、背包、全家榜、日历：在分包里（cls/pages.js），点开才加载
const loadPages = () => withLoad('page', () => require.async('../cls/lib/pages.js'), { mini: true }).catch(() => null);
const openPlanPicker = (...a) => loadPages().then((m) => m?.openPlanPicker(...a));
const openSportLog = (...a) => loadPages().then((m) => m?.openSportLog(...a));
const openBag = (...a) => loadPages().then((m) => m?.openBag(...a));
const openFamilyBoard = (...a) => loadPages().then((m) => m?.openFamilyBoard(...a));
const openCalendar = (...a) => loadPages().then((m) => m?.openCalendar(...a));
// 第一次打开的注册流程：在分包里（learn/onboard.js），点开才加载
const loadOnboard = () => withLoad('boot', () => require.async('../learn/lib/onboard.js'), { delay: 0, must: true }); // 第一次打开还没有别的页面可退：没下到就只有一个大的「再试一次」
const onboarding = (...a) => loadOnboard().then((m) => m?.onboarding(...a));
// 植物卡片详情（信息、升级、升星、觉醒、换皮肤）：在分包里（learn/card.js），点开才加载
const loadCard = () => withLoad('page', () => require.async('../learn/lib/card.js'), { mini: true, title: '翻开卡片' }).catch(() => null);
export const openCard = (...a) => S.loadWardrobe().catch(() => {}).then(loadCard).then((m) => m?.openCard(...a));
// 实验室在分包里（learn/lab.js，2026-12-11 主包减肥）：第一次打开实验室 / 送种子时才加载
S.setBodyLookup((k) => PLANT_ART[k]?.body); // 坩埚试组合按植物身体花种子（以前在 lab.js 里设，lab 挪进分包后放这里）
let LABM = null; let labLoading = null;
function loadLab() {
  if (LABM) return Promise.resolve(LABM);
  labLoading ||= withLoad('lab', () => require.async('../learn/lib/lab.js'), { quiet: true }).then((m) => { LABM = m; return m; }).catch(() => { labLoading = null; if (tab === 'plants' && plantMode === 'lab') go('plants'); return null; });
  return labLoading;
}
// 自走棋大厅（2026-12-12 主包减肥）：learn/chess.js 在分包里，第一次点开才加载
let CHESS = null; let chessLoading = null;
function chessHubHtml(d) {
  if (CHESS) return CHESS.chessHubHtml(d);
  chessLoading ||= withLoad('chess', () => require.async('../learn/lib/chess.js'), { quiet: true }).then((m) => { CHESS = m; render(); }).catch(() => { chessLoading = null; go('sport'); });
  return loadBlock('chess');
}
// 家长中心在分包里（learn/parent.js，2026-12-03 主包减肥）：第一次点开时才加载
let PARENT = null;
const isParentOpen = () => !!PARENT && PARENT.isParentOpen();
export const miniRules = () => require.async('../play/lib/rules.js'); // 小游戏名单（家长中心的开关用；分包之间不能直接引）
async function openParent() {
  try { PARENT ||= await withLoad('parent', () => require.async('../learn/lib/parent.js')); } catch { return; }
  PARENT.openParent();
}
import { worldListHtml, advNow, worldPageHtml, setWorld, openLevel, openPlantPicker, mainPlant, pickMode, modeOf, modeIc, starSum, worldStars } from './adventure.js';
import { famRow as famRowHtml, famPass, famClick, famEmpty } from './famfilter.js';
import { openBattle } from './battle.js';
import { mapOf } from './maps.js';
import { WEEK_TIERS } from './chessrank.js';
import { woodFrame, artBtn, ribbonTitle, cardFace, lvShield, RQ, lookOf, cardFrame } from './kit.js';
import { withLoad, loadBlock, pageLoad, warmLoad, waitImgs, dropLoad } from './loading.js';
import { patchInto } from './patch.js';
import { elementsOf } from './traits.js';
import { NEWS, freshNews, newsHtml } from './changelog.js';
import { waitToday, playState, shown, playedToday, nextStep, classOpen as classOpenNow } from './today.js';
import { openReview, openWorkshop, openRaidGame, openDigGame, openTaleGame, openEvoGame, openDunGame, studyTabHtml, onStudyClick, setStudySec, studySecNow } from './study.js';
import { dungeonHubHtml, onDungeonClick, heroImg } from './dungeon.js';
import { enter, near, startClock } from './playtime.js';
import { seePage, startUsage } from './usage.js';
import { MOBS, MOB_BOSSES, MOB_TRAIT_OF, MOB_AFFIX_OF, ownName } from './monsters.js';
import { THEMES } from './dgcore.js';
const MOB_ARCH = { walk: '普通', tough: '皮厚', fast: '跑得快', fly: '会飞' };
import { PLANT_ART, TOP_BG, slice3, poseHtml, moodHtml } from './art.js';
import { canCamera, envName, isTest, isDev, isMini, openMotionLab, query, lowMem, storageGet, storageSet } from './platform.js';
import './wake.js';
import { confetti, burst, floatText, flash, centerOf } from './fx.js';

// 皮肤列表会被家长修改（改名、换图、新建），每次数据变了都重新登记给画图模块
registerSkins(S.allSkins());
S.loadWardrobe().then(() => { if (S.profile()) render(); }).catch(() => {});
S.subscribe(() => registerSkins(S.allSkins()));
export const $ = (sel, root = document) => root.querySelector(sel);
export const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
export const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
const NO_SYNC = isTest; // 测试模式：网页版 ?nosync、小程序手机开发版

let tab = 'home';
const narrow = window.matchMedia('(max-width: 640px)');
const wide = window.matchMedia('(min-width: 900px) and (orientation: landscape)');
const TABS = [
  { key: 'home', icon: 'home', label: '花园' },
  { key: 'tasks', icon: 'tasks', label: '任务' },
  { key: 'study', icon: 'book', label: '课堂' },
  { key: 'sport', icon: 'gamepad', label: '游戏' },
  { key: 'shop', icon: 'shop', label: '商店' },
];
// 12-13 界面美化（新出的 24 张）：底部导航顶上的木搁板、二级页的羊皮纸底、设置里的木开关、商店卡框（按价格档：木 / 银 / 金）
export const TAB_RIM = slice3('ui/bar_tab_v2', 'tb-rim');
const PAPER_BG = '<img class="cp-paper" src="/sprites/ui/page_paper.webp" alt="" data-fill draggable="false">';
const swImg = (on) => `<img class="set-sw" src="/sprites/ui/ui_switch_${on ? 'on' : 'off'}.webp" alt="" draggable="false">`;
const SHOP_FRAME = { small: 'sf-wood', mid: 'sf-silver', big: 'sf-gold' };
// 收藏、档案不放底部菜单（2026-12-02 底部 7 个收成 5 个）：从花园的「温室」「我的家」进，页顶有「‹ 花园」
const HOME_SUB = new Set(['plants', 'me', 'badges']);

// ---------- 弹窗和提示 ----------

let openModals = 0;
export function isBusy() {
  return openModals > 0 || document.body.dataset.exercising === '1';
}

// dismissible=false：点背景不关闭（有输入内容的弹窗用，防止误触丢内容）
// 横着滑的一排（标签、皮肤、筛选）：重画后保持原来的位置，选中的那一项一定滚进屏幕里
const HSCROLL = '.chip-row, .seg, .world-tabs, .skin-row, .banner-strip';
const ACTIVE = 'button.on, button.active, button.sel, button[aria-selected="true"]';
const actKey = (row) => { const a = row.querySelector(ACTIVE); return a ? a.textContent.trim() : ''; };
function hScrollState(root) {
  return [...root.querySelectorAll(HSCROLL)].map((r) => ({ x: r.scrollLeft, act: actKey(r) }));
}
export function revealActive(root, keep = []) {
  root.querySelectorAll(HSCROLL).forEach((row, i) => {
    if (row.scrollWidth <= row.clientWidth + 1) return;
    if (keep[i]) {
      row.scrollLeft = keep[i].x;
      if (keep[i].act === actKey(row)) return; // 选中项没变（比如后台同步刷新）：留在孩子自己滑到的位置
    }
    const a = row.querySelector(ACTIVE);
    if (!a) return;
    // 弹框打开时有缩放动画，屏幕坐标要换算回真实尺寸
    const rr = row.getBoundingClientRect(); const r = a.getBoundingClientRect();
    const k = rr.width / row.offsetWidth || 1;
    const x = (r.left - rr.left) / k; const w = r.width / k;
    if (x < 4 || x + w > row.clientWidth - 4) row.scrollLeft += x - (row.clientWidth - w) / 2;
  });
}

// 弹框底部的按钮行固定在底部：内容再长也不用滑到最下面才能点
function pinFoot(el) {
  if (el.classList.contains('pc-sheet') || el.classList.contains('cp-page')) return;
  el.style.setProperty('--mpad', getComputedStyle(el).paddingBottom);
  el.classList.toggle('scrolls', el.scrollHeight > el.clientHeight + 2);
  if (el.querySelector('.modal-foot, .sticky-bar')) return;
  const visible = (n) => !n.hidden && n.getClientRects().length > 0 && !n.matches('script, style, input[type=file]');
  const lastVisible = (n) => { let c = n.lastElementChild; while (c && !visible(c)) c = c.previousElementSibling; return c; };
  let node = lastVisible(el);
  while (node && !node.matches('button')) {
    const kids = [...node.children].filter(visible);
    const btns = kids.filter((c) => c.matches('.btn'));
    // 一行里只有按钮（可以夹着空白和一句短提示），而且都是正经按钮，不是皮肤、筛选这种选项
    if (btns.length && btns.length <= 4 && kids.every((c) => c.matches('.btn, .spacer, .muted, small'))) {
      node.classList.add('modal-foot', 'auto-foot');
      return;
    }
    node = lastVisible(node);
  }
  // 最后只有一个大按钮（比如「收下它！」）
  if (node?.matches('.btn')) node.classList.add('foot-btn');
}

// 安卓返回键：先关最上面的弹框，而不是直接退出游戏
const modalStack = [];
let skipPop = 0;
window.addEventListener('popstate', () => {
  if (skipPop) { skipPop--; return; }
  const top = modalStack[modalStack.length - 1];
  if (!top) { if (subBack) { const f = subBack; subBack = null; f(); } return; }
  if (top.onBack?.()) { history.pushState({ ggModal: true }, ''); return; } // 弹出页自己有好几层（家长中心）：先退一层
  if (top.dismissible) top.close(true);
  else history.pushState({ ggModal: true }, ''); // 必须点按钮的弹框（比如约定），返回键不关
});

// close: true 时右上角有一个 ✕ 关闭按钮（底部就不用再放「关闭」，只留一个主按钮）
// 给一个元素的 innerHTML 套一层：写进去之前把 emoji 换成图标（网页和小程序的迷你 DOM 都是原型上的 getter / setter）
export function patchInner(el) {
  let proto = Object.getPrototypeOf(el); let desc = null;
  while (proto && !(desc = Object.getOwnPropertyDescriptor(proto, 'innerHTML'))) proto = Object.getPrototypeOf(proto);
  if (!desc?.set) return el;
  Object.defineProperty(el, 'innerHTML', { configurable: true, get() { return desc.get.call(this); }, set(v) { desc.set.call(this, deEmoji(v)); } });
  return el;
}
export function modal(html, { wide: isWide = false, dismissible = true, onClose, onBack, className = '', close: hasX = false } = {}) {
  const bg = document.createElement('div');
  bg.className = /dr-modal/.test(className) ? 'modal-bg dr-mb' : 'modal-bg'; // dr-modal：花园门口的卡片（door.js），键盘弹出时自己让开
  // 孩子端的弹框：文字里的 emoji 换成项目图标（家长中心和从它打开的弹框不换，家长自己填的图标原样）
  const kidSide = !document.body.classList.contains('pc-open') && !/\bpc-/.test(className);
  // 12-12：孩子端普通弹框统一套木框（自己画了底子的几种除外）
  const wf = kidSide && !/dr-modal|art-panel|spend-modal|cp-page|pc-/.test(className);
  bg.innerHTML = `<div class="modal${isWide ? ' wide' : ''}${hasX ? ' has-x' : ''}${wf ? ' wf' : ''} ${className}" role="dialog" aria-modal="true">${kidSide ? deEmoji(html) : html}</div>`;
  let closed = false;
  openModals++;
  const el = bg.firstElementChild;
  // 很多弹框之后整块重画（el.innerHTML = draw()）：这里把 innerHTML 换成「只改变了的地方」（patch.js），
  // 结构一样的元素原样留着，小程序里不会整块重建闪一下；右上角的 ✕ 不动（以前会被冲掉，再插回来，弹框要重建两次）。孩子端先把 emoji 换成图标
  {
    let proto = Object.getPrototypeOf(el); let desc = null;
    while (proto && !(desc = Object.getOwnPropertyDescriptor(proto, 'innerHTML'))) proto = Object.getPrototypeOf(proto);
    if (desc?.set) {
      Object.defineProperty(el, 'innerHTML', {
        configurable: true,
        get() { return desc.get.call(this); },
        set(v) { patchInto(this, kidSide ? deEmoji(v) : v); },
      });
    }
  }
  let raf = 0;
  // 很多弹框会整块重画内容（el.innerHTML = draw()）：重画后把 ✕ 放回去
  const ensureX = () => {
    if (!hasX || el.firstElementChild?.classList.contains('m-x')) return;
    const x = document.createElement('button');
    x.className = 'm-x';
    x.setAttribute('aria-label', '关闭');
    // 孩子端用木头圆钮图（icons/ui_close）；家长中心是另一套配色，还是文字 ✕
    if (kidSide) { x.className = 'm-x m-x-img'; x.innerHTML = '<img src="/sprites/icons/ui_close.webp" alt="" draggable="false">'; }
    else x.textContent = '✕';
    el.insertBefore(x, el.firstChild);
  };
  ensureX();
  const tidy = () => { clearTimeout(raf); raf = setTimeout(() => { if (!closed) { ensureX(); pinFoot(el); revealActive(el); } }, 0); };
  const mo = new MutationObserver(tidy);
  // 家长中心点背景不关（怕误触），但返回键可以关
  const entry = { dismissible: dismissible || className.includes('pc-sheet'), close: null, onBack, el };
  const close = (fromBack = false) => {
    if (closed) return;
    closed = true;
    openModals--;
    mo.disconnect();
    bg.remove();
    const i = modalStack.indexOf(entry);
    if (i >= 0) modalStack.splice(i, 1);
    if (!fromBack && history.state?.ggModal) { skipPop++; history.back(); }
    onClose?.();
    setTimeout(runCelebrations, 50);
  };
  entry.close = close;
  if (hasX) el.addEventListener('click', (e) => { if (e.target.closest('.m-x')) close(); });
  if (dismissible) bg.addEventListener('click', (e) => { if (e.target === bg) close(); });
  // 手机上点输入框，键盘弹出来后把输入框滚到看得见的地方
  el.addEventListener('focusin', (e) => {
    if (e.target.matches('input, textarea, select')) setTimeout(() => e.target.scrollIntoView({ block: 'center', behavior: 'smooth' }), 300);
  });
  $('#modal-root').append(bg);
  modalStack.push(entry);
  history.pushState({ ggModal: true }, '');
  mo.observe(el, { childList: true, subtree: true });
  tidy();
  return { el, close: () => close() };
}

// 家长中心自动上锁时，把从它里面打开的小框一起关掉（不然锁上以后还留着一个能改设置的框）
export function closeAbove(el) { const i = modalStack.findIndex((x) => x.el === el); if (i >= 0) for (const x of modalStack.slice(i + 1).reverse()) x.close(true); }

// key：同一个 key 的提示只留最新一条（比如连着点升级，不会一条条叠起来）
export function toast(text, kind = '', { action, onAction, ms = 2900, key = '' } = {}) {
  if (key) $('#toast-root').querySelectorAll(`.toast[data-key="${key}"]`).forEach((x) => x.remove());
  const t = document.createElement('div');
  t.className = `toast ${kind}`;
  if (key) t.dataset.key = key;
  // 文字包一层：emoji 换成图片后会把文字切成好几段，直接放在 flex 里每段各自折行（「花！」单独掉一行）
  t.innerHTML = `<span class="toast-tx">${deEmoji(text)}</span>`;
  if (action) {
    const b = document.createElement('button');
    b.className = 'btn small ghost';
    b.textContent = action;
    b.onclick = () => { t.remove(); onAction?.(); };
    t.append(b);
    t.style.pointerEvents = 'auto';
    t.style.animationDuration = `${ms}ms`;
  }
  $('#toast-root').append(t);
  setTimeout(() => t.remove(), ms);
}

// 孩子自己选性别（只能选一次，之后只有家长中心能改）。地下城主角形象跟着变
export function askGender(after) {
  if (S.genderOf()) { toast('性别已经选好了，要改请爸爸妈妈在家长中心改'); return; }
  const m = modal(`<h3>你是男孩还是女孩？</h3>
    <div class="muted" style="margin:4px 0 10px">选好以后自己不能改，要改请爸爸妈妈在家长中心改</div>
    <div class="gd-pick">${[['boy', '男孩'], ['girl', '女孩']].map(([g, l]) => `<button data-g="${g}"><img src="${heroImg(g)}" alt="" draggable="false"><b>${l}</b></button>`).join('')}</div>`, { close: true });
  m.el.addEventListener('click', async (e) => {
    const g = e.target.closest('button[data-g]')?.dataset.g;
    if (!g) return;
    const name = g === 'girl' ? '女孩' : '男孩';
    m.close();
    if (!(await confirmBox({ title: `确定选「${name}」吗？`, body: '选好以后自己不能改了。', ok: `我是${name}`, cancel: '再想想' }))) return;
    try { S.chooseGender(g); } catch (err) { toast(`${esc(err.message)}`); return; }
    sfx.win(); toast(`记下了：${name}园丁`); after?.();
  });
}

// 标题当普通文字放（12-27）：里面的昵称、任务名、装备名自动转义，调用的地方不用再 esc；确实要放标签的传 titleHtml。
// body 还是 HTML（很多地方要换行、加粗），里面的名字调用的地方自己 esc
export function confirmBox({ title = '', titleHtml = null, body = '', ok = '确定', cancel = '算了', danger = false }) {
  dropLoad(); // 加载到一半要先问话（今天局数用完了）：加载页让开，不然盖着点不到
  return new Promise((resolve) => {
    let answered = false;
    const m = modal(`
      <h3>${titleHtml ?? esc(title)}</h3>
      ${body ? `<div class="muted" style="margin:6px 0 4px">${body}</div>` : ''}
      <div class="row even-btns" style="margin-top:16px">${cancel ? `<button class="btn ghost" data-a="no">${esc(cancel)}</button>` : ''}<button class="btn ${danger ? 'red' : ''}" data-a="yes">${esc(ok)}</button></div>`,
    { dismissible: false, onClose: () => { if (!answered) resolve(false); } });
    m.el.addEventListener('click', (e) => {
      const a = e.target.closest('button')?.dataset.a;
      if (!a) return;
      answered = true;
      m.close();
      resolve(a === 'yes');
    });
  });
}

// 花阳光的确认框（买皮肤、换零花钱、觉醒共用）：木框面板 + 缎带写名字 + 展示台 + 价钱牌 + 一句话 + 图片按钮（「也能换」小标签 2026-12-06 去掉了）
// （等 buy_stage / price_plate 出图前，展示台和价钱牌先用 CSS）
export function spendBox({ name, art = '', price = 0, note = '', tags = '', ok = '买！', cancel = '再想想' }) {
  return new Promise((resolve) => {
    let answered = false;
    const m = modal(`<div class="spend">${woodFrame()}
      ${ribbonTitle(esc(name), 'spend-rb')}
      <div class="spend-stage"><i class="spend-glow"></i><img class="spend-disc st-img" data-fill="" src="/sprites/ui/buy_stage.webp" alt="" draggable="false"><div class="spend-art">${art}</div></div>
      <div class="spend-price"><img class="spend-plate" data-fill="" src="/sprites/ui/price_plate.webp" alt="" draggable="false"><span><b>${price}</b></span></div>
      ${tags ? `<div class="spend-tags">${tags}</div>` : ''}
      ${note ? `<div class="spend-note">${note}</div>` : ''}
      <div class="spend-btns">${artBtn('cream', esc(cancel), 'data-a="no"')}${artBtn('yellow', esc(ok), 'data-a="yes"')}</div>
    </div>`, { className: 'spend-modal', dismissible: false, onClose: () => { if (!answered) resolve(false); } });
    m.el.addEventListener('click', (e) => {
      const a = e.target.closest('button')?.dataset.a;
      if (!a) return;
      answered = true;
      m.close();
      resolve(a === 'yes');
    });
  });
}

// 家长 PIN 输入
// mode='check'：resolve(true/false/'later')；mode='set'：resolve(输入的 4 位数字 或 null)
// who：传孩子 id 时检查这个孩子自己的密码，不传是家长密码
export function askPin({ title = '请家长输入密码', sub = '', allowLater = false, mode = 'check', who = '', face = '', className = '' } = {}) {
  return new Promise((resolve) => {
    let pin = '';
    let done = false;
    let wrong = 0;
    let lockTimer = null;
    const m = modal(`
      ${face ? `<div class="dr-face">${face}</div>` : ''}<h3>🔒 ${esc(title)}</h3>
      ${sub ? `<div class="muted">${esc(sub)}</div>` : ''}
      <div class="pin-dots">${'<i></i>'.repeat(4)}</div>
      <div class="pin-lock muted" hidden></div>
      <div class="pinpad">
        ${[1, 2, 3, 4, 5, 6, 7, 8, 9].map((n) => `<button data-n="${n}">${n}</button>`).join('')}
        <button data-act="cancel" style="font-size:16px">取消</button>
        <button data-n="0">0</button>
        <button data-act="del" style="font-size:20px" aria-label="删除">⌫</button>
      </div>
      ${allowLater ? '<button class="btn ghost block" data-act="later" style="margin-top:12px">先记下，等爸妈确认</button>' : ''}
      <button class="pin-forgot" data-act="forgot" hidden>忘了密码？</button>
    `, { className, dismissible: false, onClose: () => { clearInterval(lockTimer); if (!done) { done = true; resolve(mode === 'set' ? null : false); } } });
    const dots = m.el.querySelector('.pin-dots');
    const lockEl = m.el.querySelector('.pin-lock');
    const paint = () => dots.querySelectorAll('i').forEach((d, i) => d.classList.toggle('on', i < pin.length));
    const showLock = () => {
      const tick = () => {
        const left = Math.ceil(S.pinLockLeft(who) / 1000);
        m.el.querySelectorAll('.pinpad [data-n]').forEach((b) => { b.disabled = left > 0; });
        lockEl.hidden = left <= 0;
        lockEl.textContent = `密码不对，${left} 秒后再试 ⏳`;
        if (left <= 0) clearInterval(lockTimer);
      };
      clearInterval(lockTimer);
      tick();
      lockTimer = setInterval(tick, 500);
    };
    if (mode === 'check' && S.pinLockLeft(who) > 0) showLock();
    const finish = (val) => { done = true; m.close(); resolve(val); };
    m.el.addEventListener('click', (e) => {
      const b = e.target.closest('button');
      if (!b || b.disabled) return;
      if (b.dataset.n != null && pin.length < 4) { pin += b.dataset.n; sfx.tap(); }
      if (b.dataset.act === 'del') pin = pin.slice(0, -1);
      if (b.dataset.act === 'cancel') { m.close(); return; }
      if (b.dataset.act === 'later') { finish('later'); return; }
      if (b.dataset.act === 'forgot') { m.close(); forgotPin(); return; }
      paint();
      if (pin.length < 4) return;
      if (mode === 'set') { finish(pin); return; }
      if (who ? S.checkKidPin(who, pin) : S.checkPin(pin)) { S.pinPassed(who); finish(true); return; }
      sfx.wrong();
      dots.classList.remove('shake'); void dots.offsetWidth; dots.classList.add('shake');
      pin = '';
      setTimeout(paint, 300);
      if (!who && ++wrong >= 2) m.el.querySelector('.pin-forgot').hidden = false; // 连错两次才出现
      if (S.pinFailed(who) > 0) showLock();
    });
  });
}

// 忘了家长密码（12-28）：输对家庭密钥（第一次连云服务器时填的那一串），就能重新设一个。规则在 store.js 的 verifyFamilyKey
const FORGOT = { no: '密钥不对。它是第一次打开小园丁时填的那一串', none: '这个家没有设家庭密钥，没办法这样重设', lock: '错太多次了，15 分钟后再试', net: '没连上网，连上以后再试' };
function forgotPin() {
  let busy = false;
  const m = modal(`<h3>重新设家长密码</h3><div class="muted">输入家庭密钥，就是第一次打开小园丁时填的那一串</div>
    <div class="field" style="margin-top:12px"><input id="fg-key" type="password" autocomplete="off" placeholder="家庭密钥" aria-label="家庭密钥"></div><div class="pin-lock muted" hidden></div>
    <div class="row even-btns" style="margin-top:16px"><button class="btn ghost" data-a="no">算了</button><button class="btn" data-a="yes">下一步</button></div>`, { className: 'dr-modal', dismissible: false });
  m.el.addEventListener('click', async (e) => {
    const a = e.target.closest('button')?.dataset.a; if (!a || busy) return; if (a === 'no') { m.close(); return; }
    busy = true; const r = await S.verifyFamilyKey(m.el.querySelector('#fg-key').value); busy = false;
    if (r !== 'ok') { const t = m.el.querySelector('.pin-lock'); t.hidden = false; t.textContent = FORGOT[r]; sfx.wrong(); return; }
    m.close(); if (await setParentPin()) S.pinPassed('');
  });
}
// 设家长密码：输两遍，一样才存
export async function setParentPin() {
  const p1 = await askPin({ title: '输入新密码', mode: 'set' }); if (!p1) return false;
  const p2 = await askPin({ title: '再输一次新密码', mode: 'set' }); if (!p2) return false;
  if (p1 !== p2) { toast('两次输入不一样，密码没有改'); return false; }
  S.setSettings({ pinHash: S.hashPin(p1) }); toast('✅ 家长密码改好了'); return true;
}

// 阳光从按钮飞向右上角的计数器
export function flySun(fromEl, amount = 0) {
  const target = $('#sunbox');
  if (!fromEl || !target) return;
  // 按钮那里炸开一圈小太阳，飘起「+N」
  const c0 = centerOf(fromEl);
  burst(c0.x, c0.y, { n: 10, kind: 'sun', spread: 70 });
  if (amount) floatText(c0.x, c0.y - 10, `+${amount}`, 'sun-text');
  if (reducedMotion.matches) return;
  const a = fromEl.getBoundingClientRect();
  const b = target.getBoundingClientRect();
  for (let i = 0; i < 3; i++) {
    const s = document.createElement('div');
    s.className = 'fly-sun';
    s.innerHTML = sunSvg(34);
    s.style.left = `${a.left + a.width / 2 - 17}px`;
    s.style.top = `${a.top + a.height / 2 - 17}px`;
    document.body.append(s);
    requestAnimationFrame(() => requestAnimationFrame(() => {
      s.style.transitionDelay = `${i * 90}ms`;
      s.style.transform = `translate(${b.left + 20 - a.left - a.width / 2}px, ${b.top + 6 - a.top - a.height / 2}px) scale(.7)`;
      s.style.opacity = '.2';
    }));
    setTimeout(() => s.remove(), 1100 + i * 90);
  }
}

// ---------- 全屏庆祝（升级 / 徽章 / 夸夸卡 / 家长确认 …） ----------
// 每台设备记住已经看过什么；孩子第二天打开也能看到昨晚错过的庆祝

export const celebrateQueue = [];
let celebrating = false;

export function baselineSeen(d) {
  const maxTs = (arr) => arr.reduce((m, e) => Math.max(m, e.ts), 0);
  return {
    level: d.level.level, badges: d.badges, cards: d.cards.map((c) => c.id),
    approveTs: maxTs(d.events.filter((e) => e.type === 'approve')),
    rejectTs: maxTs(d.rejections.map((r) => r.rejectedAt)),
    frozen: d.frozenDays, xmas: d.xmas, gp: gpGot(d), planDay: d.todayPlanDone ? d.day : null,
    wishDecided: d.wishes.filter((w) => w.status !== 'pending').map((w) => w.id),
    bossWon: d.bosses.filter((b) => b.defeated).map((b) => b.week),
    grads: [...d.graduated.keys()],
    gifts: d.giftsIn.map((g) => g.id),
    thanks: (d.lab.thanksIn || []).map((t) => t.id),
    zombies: d.zombies.map((z) => z.id),
    redeems: d.zombies.filter((z) => z.redeemedBy).map((z) => z.id),
    growth: d.growth.map((g) => g.id),
    replies: d.zombies.filter((z) => z.reply).map((z) => z.reply.id),
    delivered: d.coupons.filter((c) => c.delivered).map((c) => c.id),
    goalMarks: goalMarks(),
    teamReady: teamReadyKeys(d),
    reviewWeek: S.weekStart(d.day),
  };
}

// 攒钱目标的里程碑（攒到一半 / 攒够了），换一个目标重新算
const gpGot = (d) => [...d.mg.got]; // 拿到了哪些小游戏限定植物
function goalMarks() {
  const g = S.goal();
  if (!g) return [];
  const id = `${g.key}@${S.profile()?.goalAt || 0}`;
  return [...(g.ratio >= 0.5 ? [`${id}:half`] : []), ...(g.ratio >= 1 ? [`${id}:full`] : [])];
}

function collectCelebrations() {
  // 家长中心里切换查看别的孩子时不收集，免得把那个孩子的庆祝「看掉」
  if (!S.profile() || isParentOpen()) return;
  const d = S.derive();
  let seen = S.getSeen();
  // 更新说明（changelog.js）：这台设备上没看过的新功能合成一个弹框，排在最前面；第一次在这台设备上打开也会弹
  const news = freshNews(seen?.news, S.dayOf(S.profile().createdAt || 0));
  const newsItem = news.length ? {
    icon: '<img class="nw-pop-ic" src="/sprites/ui/pop_news.webp" alt="" draggable="false">', title: '小园丁更新啦！',
    body: `<div class="nw-pop">${news.map((n) => newsHtml(n, esc, uiIcon)).join('')}</div>`, sound: 'levelup', ok: '知道啦！', mini: '看看有什么新东西', go: () => openNews(),
  } : null;
  if (!seen) {
    S.setSeen({ ...baselineSeen(d), news: NEWS[0]?.id });
    if (newsItem) celebrateQueue.push({ ...newsItem, kid: S.currentKid() });
    return;
  }
  const items = newsItem ? [newsItem] : [];
  // 第 18 轮皮肤新规矩：老数据里穿错的、重复穿的自动脱下，弹一次说明
  const moved = S.fixSkins();
  if (moved.length) {
    const names = moved.slice(0, 3).map((x) => `「${esc(S.findSkin(x.skin)?.name || '')}」从${esc(PLANTS[x.plant]?.name || '')}身上`).join('、');
    items.push({ icon: uiIcon('shirt', 110), title: '皮肤有新规矩啦', body: `每件皮肤只给图上画的那株植物穿，同一件同一时间只穿在一株上。皮肤还是你的，没有丢。<br>${names}${moved.length > 3 ? ` 等 ${moved.length} 件` : ''}换下来了，去衣柜看看吧`, ok: '知道啦！' });
  }
  const approvals = d.events.filter((e) => e.type === 'approve' && e.ts > (seen.approveTs || 0) && d.verdict.get(e.ref) === e);
  if (approvals.length) {
    const sun = approvals.reduce((a, e) => a + (e.sun || 0), 0);
    items.push({ icon: plantSvg('sunflower', 140), title: `爸爸妈妈确认了 ${approvals.length} 个任务！`, body: `花园里长出了 ${approvals.length} 株植物，阳光 +${sun}`, sound: 'sun' });
  }
  const rejects = d.rejections.filter((r) => r.rejectedAt.ts > (seen.rejectTs || 0));
  for (const r of rejects) {
    if (r.rejectedAt.slip) { items.push({ icon: gameIcon('pop_retry', '💪', 120), title: `「${esc(r.label)}」拿掉啦`, body: '是点错了，没关系。真的做完了，再点一次「完成了！」就好。' }); continue; }
    items.push({ icon: gameIcon('pop_retry', '💪', 120), title: `「${esc(r.label)}」这次先不算`, body: '做好了再点一次「完成了！」吧，明天也可以再来。' });
  }
  for (const c of d.cards.filter((x) => !seen.cards?.includes(x.id))) {
    items.push({ icon: gameIcon('pop_praise', '💌', 120), title: '你收到一张夸夸卡！', solo: true, body: `<div class="card-note">${esc(c.note)}</div>${c.sun ? `<div class="big-num small">${sunSvg(40)} +${c.sun}</div>` : ''}`, sound: 'win' });
  }
  // 升级：礼物不自动发，弹窗叫孩子去「等级之路」自己领（宝箱自己打开）
  if (d.level.level > (seen.level || 1)) {
    const lvN = S.levelClaimCount();
    items.push({ icon: gameIcon('pop_levelup', '⬆️', 120), title: `升到 Lv.${d.level.level} 啦！`, sound: 'levelup',
      body: lvN ? `等级之路有 <b>${lvN}</b> 份礼物等你领` : `你现在是「${d.level.title}」`,
      ...(lvN ? { ok: '去领礼物', then: () => openLevelRoad() } : {}) });
  }
  const newBadges = d.badges.filter((b) => !seen.badges?.includes(b)).map((k) => BADGES.find((x) => x.key === k));
  if (newBadges.length > 3) {
    // 一次拿到很多（比如版本更新后补发）就合成一张，不连弹十几次
    items.push({
      icon: `<div class="badge-burst">${newBadges.slice(0, 8).map((b) => `<span>${badgeIcon(b, 64)}</span>`).join('')}</div>`,
      title: `一下子获得了 ${newBadges.length} 枚徽章！`, body: newBadges.map((b) => esc(b.name)).join('、'), sound: 'levelup',
    });
  } else {
    for (const b of newBadges) {
      items.push({
        icon: b.plant ? plantSvg(b.plant, 140) : medalSvg(b, true, 110),
        title: `获得${b.tier || ''}徽章「${esc(b.name)}」`, body: `${esc(b.desc)}${b.plant ? `<br>解锁了新植物：<b>${PLANTS[b.plant].name}</b>！` : ''}`, sound: 'win',
      });
    }
  }
  for (const day of d.frozenDays.filter((x) => !seen.frozen?.includes(x))) {
    items.push({ icon: gameIcon('pop_freeze', '❄️', 120), title: '冰冻豆保护了你的连胜！', body: `${day.slice(5)} 那天漏了，冰冻豆帮你挡住了。连胜还是 ${d.streak} 天！` });
  }
  { // 圣诞袜（XMAS）：每多一只弹一次，集齐那次换成平安果
    const was = (seen.xmas || []).length; const n = Math.min(XMAS.need, d.xmas.length); const pn = PLANTS[XMAS.plant].name;
    if (n > was && was < XMAS.need) items.push(n >= XMAS.need ? { icon: plantSvg(XMAS.plant, 140), title: `集齐 ${n} 只圣诞袜！`, body: `圣诞限定「${pn}」送给你，去「我的伙伴」收下它吧！圣诞快乐！`, sound: 'boss' }
      : { icon: '<img src="/sprites/ui/ui_stocking.webp" width="110" alt="">', title: `得到一只圣诞袜！（${n}/${XMAS.need}）`, body: `再集 ${XMAS.need - n} 只，就能拿到圣诞限定「${pn}」`, sound: 'win' });
  }
  { // 小游戏限定植物：玩完回到页面才弹（局里不弹）；一次拿到好几株合成一张
    const l = gpGot(d).filter((k) => !seen.gp?.includes(k));
    if (l.length) items.push({ icon: l.length > 1 ? `<div class="gp-pop">${l.slice(0, 6).map((k) => plantSvg(k, 84)).join('')}</div>` : plantSvg(l[0], 140), title: l.length > 1 ? `拿到 ${l.length} 株游戏限定植物！` : `拿到游戏限定「${PLANTS[l[0]].name}」！`, body: l[0] === 'gp_all' ? '玩满 1000 局，它一来就是觉醒的！去「我的伙伴」翻开它吧' : '去「我的伙伴」翻开它吧，对战里能上场', sound: l.includes('gp_all') ? 'boss' : 'win' });
  }
  if (d.todayPlanDone && seen.planDay !== d.day) {
    items.push({ icon: gameIcon('pop_plan', '🎯', 120), title: '今日计划达成！', body: `说到做到！额外奖励 ${PLAN_BONUS} 阳光`, sound: 'win' });
  }
  for (const b of d.bosses.filter((x) => x.defeated && !seen.bossWon?.includes(x.week))) {
    items.push({ icon: bossSvg(b.key, 140, b.def.look), title: `打倒了「${b.def.name}」！`, body: `奖励 ${b.def.sun} 阳光，还有限定植物「${PLANTS[b.def.plant].name}」！`, sound: 'boss' });
  }
  for (const w of d.wishes.filter((x) => x.status !== 'pending' && !seen.wishDecided?.includes(x.id))) {
    if (w.status === 'declined') items.push({ icon: gameIcon('pop_wish_no', '💭', 120), title: `心愿「${esc(w.note)}」这次不行`, body: `爸爸妈妈说：${esc(w.reason)}<br>可以换一个心愿再试试。` });
    else if (w.status === 'priced') items.push({ icon: gameIcon('pop_wish_price', '⭐', 120), title: '你的心愿定价啦！', body: `「${esc(w.note)}」需要 ${w.price} 阳光，去商店看看吧！`, sound: 'sun' });
  }
  for (const z of d.zombies.filter((x) => x.reply && !seen.replies?.includes(x.reply.id))) {
    items.push({
      icon: gameIcon('pop_praise', '💌', 120), title: '爸爸妈妈回复了你的悄悄话', solo: true,
      body: `${z.note ? `<div class="wh-pop-me">你说：${esc(z.note)}</div>` : `<div class="wh-pop-me">你说的是：${esc(z.label)}</div>`}<div class="card-note">${esc(z.reply.note)}</div>在「悄悄话 → 我的悄悄话」里能一直看到`,
      sound: 'win',
    });
  }
  for (const key of [...d.graduated.keys()].filter((k) => !seen.grads?.includes(k))) {
    const t = S.findTask(key) || { label: key };
    items.push({ icon: plantSvg('gold', 140), title: `「${esc(t.label)}」毕业啦！🎓`, body: '它已经是你的好习惯了。以后自己一键打卡就行，不用等爸爸妈妈输密码。', sound: 'win' });
  }
  // 捣蛋虫来了：让孩子清清楚楚看到为什么、扣了多少、有什么后果、怎么赶走
  // 第一次用这个版本的设备（seen.zombies 还没有）不补弹旧捣蛋虫
  if (seen.zombies) {
    for (const z of d.zombies.filter((x) => !x.confessed && !x.expired && !x.redeemedBy && !seen.zombies.includes(x.id))) {
      const def = ZOMBIES.find((x) => x.key === z.key);
      const effects = zombieEffects(z);
      items.push({
        icon: zombieSvg(z.key, 140),
        title: `🧟 一只「${esc(z.zombie)}」闯进了你的花园！`,
        body: `${z.note ? `<div class="z-reason">爸爸妈妈说：「${esc(z.note)}」</div>` : ''}
          <div class="z-cost">${z.sun ? `☀️ <b>-${z.sun}</b> 阳光` : '今天扣分已到上限，这次没扣阳光'}</div>
          ${effects.length ? `<ul class="z-effects">${effects.map((x) => `<li>${x}</li>`).join('')}</ul>` : ''}
          <div class="z-fix">💪 <b>赶走它：</b>${esc(def?.redeem || '')}<br><span class="muted">${ZOMBIE_DAYS} 天内做到，告诉爸爸妈妈，${z.sun ? `能拿回 ☀️${Math.floor(z.sun / 2)}` : '它就会离开'}</span></div>`,
        sound: 'groan', ok: '我知道了，我会赶走它', solo: true,
      });
    }
    for (const z of d.zombies.filter((x) => x.redeemedBy && !seen.redeems?.includes(x.id))) {
      items.push({ icon: gameIcon('pop_zombie_gone', '🙌', 120), title: `赶走了「${esc(z.zombie)}」！`, body: `知错能改，了不起！${z.redeemedBy.sun ? `拿回 ☀️${z.redeemedBy.sun}` : ''}`, sound: 'win' });
    }
  }
  // 爸爸妈妈记了一条成长记录
  if (seen.growth) {
    for (const g of d.growth.filter((x) => !seen.growth.includes(x.id))) {
      items.push({ icon: '<img src="/sprites/ui/gx_growth_v2.webp" width="150" height="117" alt="" draggable="false">', title: '爸爸妈妈记下了你的成长！', body: `<div class="card-note">${esc(g.note)}</div>「我的家」的成长册里能一直看到`, sound: 'win' });
    }
  }
  // 新的一周第一次打开：看看上周的回顾
  if (seen.reviewWeek && seen.reviewWeek !== S.weekStart(d.day)) {
    const lw = S.addDays(S.weekStart(d.day), -7);
    const w = S.weekStats(d, lw);
    if (w.tasks > 0) {
      const hl = weekHighlights(w, S.weekStats(d, S.addDays(lw, -7)));
      items.push({ icon: gameIcon('pop_week', '📅', 120), title: '上周回顾', mini: `${w.tasks} 个任务，作业写完 ${w.hwDays} 天`, body: `完成 <b>${w.tasks}</b> 个任务 · 作业写完 <b>${w.hwDays}</b> 天 · 运动 <b>${w.sport}</b> 次 · 捣蛋虫 <b>${w.zombies}</b> 只${hl.length ? `<ul class="wk-hl" style="text-align:left">${hl.slice(0, 5).map((x) => `<li>${x}</li>`).join('')}</ul>` : ''}`, sound: 'levelup', ok: '新的一周，加油！' });
    }
  }
  for (const g of d.giftsIn.filter((x) => !seen.gifts?.includes(x.id))) {
    // 点「谢谢」：送的人拿回几颗种子（正好是心愿的翻倍）——送种子有来有回
    items.push({ ok: '谢谢！', auto: true, then: () => { try { S.thankGift(g.id); toast(`谢谢送到了，${esc(S.kidName(g.kid))}会收到你的感谢`); } catch (err) { /* 已经谢过 */ } },
      icon: `<div class="gift-burst"><img src="/sprites/lab/gift_box_open.webp" width="104" alt="">${seedSvg(g.seed, 60)}</div>`, title: `${esc(S.kidName(g.kid))}送你 ${g.n} 颗${PLANTS[g.seed]?.name || ''}种子！${g.wish ? '正是你想要的！' : ''}`, body: `${g.note ? `<div class="card-note">${esc(g.note)}</div>` : ''}去温室里的实验室，看看能融合什么吧！`, sound: 'win' });
  }
  // 兄弟收到我的种子说了谢谢：我拿回种子
  for (const t of (d.lab.thanksIn || []).filter((x) => !seen.thanks?.includes(x.id))) {
    items.push({ icon: `<div class="gift-burst"><img src="/sprites/lab/gift_letter.webp" width="100" alt="">${seedSvg(t.seed, 44)}</div>`, title: `${esc(S.kidName(t.kid))}谢谢你送的种子！`, body: t.n ? `回礼：<b>${t.n}</b> 颗${PLANTS[t.seed]?.name || ''}种子${t.n > LAB.thanks ? '（送的正是他想要的，翻倍！）' : ''}` : '你的心意他收到啦（今天的回礼之前已经拿过了）', sound: t.n ? 'coin' : 'win' });
  }
  // 爸爸妈妈兑现了兑换券
  if (seen.delivered) {
    for (const c of d.coupons.filter((x) => x.delivered && !seen.delivered.includes(x.id))) {
      items.push({ icon: `<div class="coupon-pop">${rewardIcon(S.rewardList().find((r) => r.key === c.key), 110)}</div>`, title: '🎉 奖励到手！', body: `爸爸妈妈兑现了「${esc(c.label)}」`, sound: 'win' });
    }
  }
  // 攒钱目标：攒到一半、攒够了
  if (seen.goalMarks) {
    const g = S.goal();
    for (const m of goalMarks().filter((x) => !seen.goalMarks.includes(x))) {
      const full = m.endsWith(':full');
      items.push({ icon: `<div class="coupon-pop">${rewardIcon(g.reward, 110)}</div>`, title: full ? '目标攒够啦！' : '目标攒到一半了！', body: full ? `「${esc(g.reward.label)}」的阳光攒够了，去商店兑换吧！` : `离「${esc(g.reward.label)}」还差 ${g.left} 阳光，继续加油！`, sound: full ? 'win' : 'sun' });
    }
  }
  // 兄弟合力目标：又攒够了宝箱（不管是谁做的任务），提醒去领奖台开。第一次用这个版本也会弹，顺便告诉孩子有这个
  const teamNew = d.team ? [d.team.now, d.team.last].filter(Boolean).flatMap((g) => g.ready.filter((t) => !(seen.teamReady || []).includes(teamKey(g, t)))) : [];
  if (teamNew.length) {
    items.push({ icon: gameIcon('pop_gift', '🎁', 120), title: '全家宝箱可以开啦！', body: `你们一起做任务、上课堂，攒够了 ${teamNew.length} 个宝箱。<br>每人都能开一份：+${teamNew.reduce((a, t) => a + t.sun, 0)} 阳光`, sound: 'sun', ok: '去开宝箱', then: () => openFamilyBoard('team') });
  }
  // 看过的只增不减：撤销后又恢复的徽章 / 夸夸卡不会再弹一次
  const base = baselineSeen(d);
  S.setSeen({
    ...base,
    level: Math.max(seen.level || 1, d.level.level),
    badges: [...new Set([...(seen.badges || []), ...base.badges])],
    cards: [...new Set([...(seen.cards || []), ...base.cards])],
    frozen: [...new Set([...(seen.frozen || []), ...base.frozen])],
    xmas: [...new Set([...(seen.xmas || []), ...base.xmas])],
    gp: base.gp,
    wishDecided: [...new Set([...(seen.wishDecided || []), ...base.wishDecided])],
    bossWon: [...new Set([...(seen.bossWon || []), ...base.bossWon])],
    grads: [...new Set([...(seen.grads || []), ...base.grads])],
    gifts: [...new Set([...(seen.gifts || []), ...base.gifts])],
    thanks: [...new Set([...(seen.thanks || []), ...base.thanks])],
    zombies: [...new Set([...(seen.zombies || []), ...base.zombies])],
    redeems: [...new Set([...(seen.redeems || []), ...base.redeems])],
    growth: [...new Set([...(seen.growth || []), ...base.growth])],
    replies: [...new Set([...(seen.replies || []), ...base.replies])],
    delivered: [...new Set([...(seen.delivered || []), ...base.delivered])],
    goalMarks: [...new Set([...(seen.goalMarks || []), ...base.goalMarks])],
    teamReady: [...new Set([...(seen.teamReady || []), ...base.teamReady])],
    approveTs: Math.max(seen.approveTs || 0, base.approveTs),
    rejectTs: Math.max(seen.rejectTs || 0, base.rejectTs),
    planDay: base.planDay || seen.planDay,
    news: NEWS[0]?.id || seen.news,
  });
  const kid = S.currentKid();
  celebrateQueue.push(...items.map((it) => ({ ...it, kid })));
}

// 一个庆祝弹框关掉以后：队列里还有就接着弹；都弹完了、人在花园，补弹一次新玩法导览（2026-12-03：以前要等下次重画才出，孩子关掉更新说明就看不到导览了）
// 测试模式：window.__celebrate() 弹一个示例庆祝框（看样子用）
if (NO_SYNC || isDev) window.__celebrate = (list) => { if (list) { celebrating = false; celebrateQueue.push(...list); runCelebrations(); return; } celebrating = false; celebrateQueue.push({ icon: gameIcon('pop_gift', '', 120), title: '今日计划达成！', body: '今天的计划全做完了，奖励 30 阳光', sound: 'win' }); runCelebrations(); };
function afterCelebrate() {
  runCelebrations();
  if (!celebrating && tab === 'home' && !S.guideSeen('tour20')) openTour();
}
function runCelebrations() {
  if (celebrating || isBusy() || isParentOpen() || picking()) return;
  // 只弹当前这个孩子的；别的孩子的留着，等他来玩时再弹
  const i = celebrateQueue.findIndex((x) => !x.kid || x.kid === S.currentKid());
  if (i < 0) return;
  celebrating = true;
  // 2.33：一次攒了 3 条以上，合成一张「这段时间的消息」；捣蛋虫、夸夸卡、悄悄话回复还是一条一条弹
  const mine = celebrateQueue.filter((x) => !x.kid || x.kid === S.currentKid()); const pack = mine.filter((x) => !x.solo);
  if (mine.length > 3 && pack.length > 1 && !celebrateQueue[i].solo) { for (const x of pack) celebrateQueue.splice(celebrateQueue.indexOf(x), 1); showDigest(pack); return; }
  const [it] = celebrateQueue.splice(i, 1);
  if (it.sound) sfx[it.sound]();
  // 好消息撒彩带；打倒 Boss 再加一道闪光
  if (['win', 'levelup', 'boss'].includes(it.sound)) setTimeout(() => confetti(it.sound === 'boss' ? 110 : 70), 150);
  if (it.sound === 'boss') flash('#fff3c4');
  // 12-13：木框 + 手绘按钮（以前是纸色方框 + 代码画的绿按钮）
  const m = modal(`${woodFrame()}
    <div class="celebrate">
      <div class="rays"></div>
      <div class="c-icon">${it.icon}</div>
      <h3>${it.title}</h3>
      <div class="c-body">${it.body}</div>
      ${artBtn('green', it.ok || '太棒了！', 'data-a="ok"')}
    </div>`, { dismissible: false, className: 'art-panel celebrate-modal', onClose: () => { celebrating = false; setTimeout(afterCelebrate, 350); } });
  // then：点按钮以后接着做的事（比如「去开宝箱」打开领奖台）
  m.el.querySelector('[data-a="ok"]').onclick = () => { m.close(); it.then?.(); };
}

// 「这段时间的消息」：一条一行，能直接去的带按钮；送种子的「谢谢」关掉时一起说
function showDigest(list) {
  sfx.levelup(); setTimeout(() => confetti(70), 150);
  const plain = (h) => String(h || '').replace(/<br\s*\/?>|<\/(div|li|p)>/g, ' ').replace(/<[^>]+>/g, '').trim();
  const row = (x, i) => { const go = x.go || (x.auto ? null : x.then); return `<div class="cel-row"><span class="cel-ic">${x.icon}</span><span class="cel-t"><b>${x.title}</b><small>${x.mini || plain(x.body)}</small></span>${go ? `<button class="btn small sun" data-dg="${i}">${x.go ? '去看看' : x.ok}</button>` : ''}</div>`; };
  const m = modal(`${woodFrame()}
    <div class="celebrate digest"><h3>这段时间的消息</h3><div class="cel-list">${list.map(row).join('')}</div>
      ${artBtn('green', '都知道啦！', 'data-a="ok"')}</div>`, { dismissible: false, className: 'art-panel celebrate-modal', onClose: () => { for (const x of list) if (x.auto) x.then(); celebrating = false; setTimeout(afterCelebrate, 350); } });
  m.el.addEventListener('click', (e) => { const b = e.target.closest('button'); if (!b) return; const x = list[b.dataset.dg]; m.close(); if (x) (x.go || x.then)(); });
}

// ---------- 顶栏 / 导航 ----------

let lastBalance = null;
// 顶栏 / 底栏：内容没变就不重画。每次切换页面都整块重画的话，小程序里头像、太阳这些图会重新加载、一闪一闪
let topbarKey = '';
let tabbarKey = '';

function renderTopbar() {
  const p = S.profile();
  const d = S.derive();
  const bar = $('#topbar');
  bar.hidden = false;
  const pending = S.allPending().length;
  const key = JSON.stringify([S.currentKid(), p.avatar, S.skinOf(p.avatar || 'pea'), S.findSkin(S.skinOf(p.avatar || 'pea'))?.v, p.frame, d.frames.includes(p.frame), p.nickname, d.level.level, titleName(p, d),
    Math.round(d.level.progress * 100), d.balance, S.kids().length, pending]);
  const warn = $('#storage-warn');
  warn.hidden = !S.storage.error;
  if (key === topbarKey && bar.firstElementChild) { topStatus(bar, d); return; }
  topbarKey = key;
  // 顶栏只放：头像名字、阳光、设置。声音 / 换人 / 家长中心收进设置面板，名字才放得下
  bar.innerHTML = `${TOP_BG}
    <div class="who ${S.kids().length > 1 ? 'can-switch' : ''}" ${S.kids().length > 1 ? 'id="who-btn" role="button" tabindex="0" aria-label="换人"' : ''}>
      <div class="avatar frame-${d.frames.includes(p.frame) ? p.frame : 'wood'}">${plantSvg(p.avatar || 'pea', 46, false, S.skinOf(p.avatar || 'pea'))}</div>
      <div style="min-width:0">
        <div class="name${[...p.nickname].length > 6 ? ' ln' : ''}">${esc(p.nickname)}</div>
        <div class="lv">Lv.${d.level.level} ${esc(titleName(p, d))}</div>
        <div class="lvbar"><i style="width:${Math.round(d.level.progress * 100)}%"></i></div>
      </div>
    </div>
    <div class="sunbox" id="sunbox" aria-label="阳光 ${d.balance}">${slice3('ui/slot', 'sb-slot')}${sunSvg(32)}<span>${d.balance}</span></div>
    <button class="icon-btn" id="settings-btn" aria-label="设置${pending ? `，${pending} 件待家长确认` : ''}"><img class="tp-hole" src="/sprites/ui/slot_o.webp" alt="" data-fill draggable="false">${uiIcon('gear', 26)}<span class="pb-label"> 设置</span>${pending ? `<span class="chip red set-badge">${pending}</span>` : ''}</button>
  `;
  if (lastBalance != null && d.balance > lastBalance) $('#sunbox').classList.add('bump');
  lastBalance = d.balance;
  $('#settings-btn').onclick = () => { sfx.tap(); openSettings(); };
  // 多个孩子：点头像换人（设置里也有「换人」）
  const who = $('#who-btn');
  if (who) who.onclick = () => { sfx.tap(); confirmSwitch(); };
  topStatus(bar, d);
}
// 手机横着：首页那条状态放进木头栏，等级和阳光中间（2027-01-01，以前盖住「我的家」屋顶和菜地）；只换这一小块，顶栏别的不重画
function topStatus(bar, d) {
  const html = tab === 'home' && homeLow() ? homeStatusHtml(d, true) : ''; const old = bar.querySelector('.hm-top');
  bar.classList.toggle('has-st', !!html);
  if (!html) { old?.remove(); return; }
  if (old?._html === html) return;
  old?.remove(); const box = document.createElement('div'); box.innerHTML = deEmoji(html);
  const el = box.firstElementChild; el._html = html; bar.insertBefore(el, bar.querySelector('#sunbox'));
  const goal = el.querySelector('[data-shopsec]'); if (goal) goal.onclick = () => go('shop', goal.dataset.shopsec);
}

// 换人前确认一下：点错了不至于被退回选人页（回来要重新点头像，设了密码的还要再输一次）
async function confirmSwitch() {
  const p = S.profile();
  const ok = await confirmBox({
    title: '要换人吗？',
    body: `会回到「谁来花园？」选人页面${p?.pinHash ? `，${esc(p.nickname)}回来时要再输一次自己的密码` : ''}。`,
    ok: '换人',
    cancel: '不换',
  });
  if (ok) lockToPicker();
}

// 设置面板：声音（就地开关，不关面板）、换人、家长中心（要 PIN）
function openSettings() {
  const multi = S.kids().length > 1;
  const pending = S.allPending().length;
  // 12-12：声音分成背景音乐、音效两个开关，各自 4 档音量（点格子就设，关着时点格子顺便打开）
  const volSteps = (a, v, n = VOL_STEPS) => Array.from({ length: n }, (_, i) => `<button class="set-step${i < v ? ' on' : ''}" data-a="${a}" data-v="${i + 1}" aria-label="${a === 'kv' ? '强弱' : '音量'} ${i + 1} 档"><i style="height:${8 + i * 5}px"></i></button>`).join('');
  const sndRows = () => {
    const p = soundPrefs();
    return `<button class="set-row" data-a="music" role="switch" aria-checked="${p.music}">${uiIcon(p.music ? 'music' : 'mute', 28)}<span class="set-lb">背景音乐</span>${swImg(p.music)}</button>
      <div class="set-vol${p.music ? '' : ' off'}"><span class="set-vl">音量</span><span class="set-steps">${volSteps('mv', p.mv)}</span></div>
      <button class="set-row" data-a="sfx" role="switch" aria-checked="${p.sfx}">${uiIcon(p.sfx ? 'sound' : 'mute', 28)}<span class="set-lb">音效<small>打怪、按按钮的声音</small></span>${swImg(p.sfx)}</button>
      <div class="set-vol${p.sfx ? '' : ' off'}"><span class="set-vl">音量</span><span class="set-steps">${volSteps('sv', p.sv)}</span></div>
      <button class="set-row" data-a="talk" role="switch" aria-checked="${p.talk}">${uiIcon(p.talk ? 'sound' : 'mute', 28)}<span class="set-lb">植物说话<small>上场、放大招时说台词</small></span>${swImg(p.talk)}</button>
      <button class="set-row" data-a="shk" role="switch" aria-checked="${p.shake}"><img class="ui-ic${p.shake ? '' : ' off'}" src="/sprites/icons/bskill_slam.webp" width="28" height="28" alt="" draggable="false"><span class="set-lb">震动<small>画面晃动、手机振动</small></span>${swImg(p.shake)}</button>
      <div class="set-vol${p.shake ? '' : ' off'}"><span class="set-vl">强弱</span><span class="set-steps">${volSteps('kv', p.sk, SHK_STEPS)}</span></div>
      <button class="set-row" data-a="calm" role="switch" aria-checked="${p.calm}">${uiIcon('spark', 28)}<span class="set-lb">少一点闪光<small>放大招时屏幕不闪，保护眼睛</small></span>${swImg(p.calm)}</button>${dunOpen() ? `
      <button class="set-row" data-a="ttl" role="switch" aria-checked="${p.ttl}">${uiIcon('medal', 28)}<span class="set-lb">头顶称号<small>雾海传说里，称号牌挂在头顶上</small></span>${swImg(p.ttl)}</button>` : ''}${dunOpen() ? glowRow() : ''}${dunOpen() ? `
      <button class="set-row" data-a="aura" role="switch" aria-checked="${p.aura}">${uiIcon('spark', 28)}<span class="set-lb">套装光环<small>雾海传说里，穿齐一套身上有光</small></span>${swImg(p.aura)}</button>` : ''}${S.derive().events.some((e) => e?.key === 'dn:pet') ? `
      <button class="set-row" data-a="pet" role="switch" aria-checked="${p.pet}"><img class="ui-ic${p.pet ? '' : ' off'}" src="/sprites/dun/pet_icon.webp" width="28" height="28" alt="" draggable="false"><span class="set-lb">宠物<small>雾海传说里${p.pet ? '显示' : '不显示，属性照样有'}</small></span>${swImg(p.pet)}</button>` : ''}`;
  };
  // 雾海传说「武器光效」（12-31）：完整 / 简单；没选过的旧手机用简单的。键和规矩跟 dun/glow.js 是同一份，下次进雾海传说就换
  const glowLite = () => (storageGet('dun_glow') ? storageGet('dun_glow') === 'lite' : !!lowMem);
  const glowRow = () => `<button class="set-row" data-a="glow">${uiIcon('spark', 28)}<span class="set-lb">武器光效<small>雾海传说里武器上的光；卡的话选简单</small></span><span class="set-val">${glowLite() ? '简单' : '完整'}</span></button>`;
  let soundChanged = false;
  const m = modal(`
    <h3>设置</h3>
    <div class="set-list">
      <div class="set-snd">${sndRows()}</div>
      ${DUN_OPEN || NO_SYNC ? `<button class="set-row" data-a="dunhow">${uiIcon('scroll', 28)}<span class="set-lb">雾海传说怎么玩</span><span class="set-val">再看一遍</span></button>` : ''}
      ${multi ? `<button class="set-row" data-a="switch">${uiIcon('switch', 28)}<span class="set-lb">换人</span><span class="set-val">现在是 ${esc(S.profile().nickname)}</span></button>` : ''}
      <button class="set-row" data-a="parent">${uiIcon('lock', 28)}<span class="set-lb">家长中心</span>${pending ? `<span class="chip red">待确认 ${pending}</span>` : '<span class="set-val">要输密码</span>'}</button>
      <div class="set-ver">版本 ${esc(NEWS[0]?.id || '')}${envName ? ` · ${envName}` : ''}</div>
      ${NO_SYNC ? `<button class="set-row" data-a="testpack"><span class="set-emo" aria-hidden="true">${uiIcon('flask', 26)}</span><span class="set-lb">体验包</span><span class="set-val">${S.derive().testAll ? '再领 99999 阳光' : '全部解锁（测试用）'}</span></button>` : ''}
      ${NO_SYNC ? `<button class="set-row" data-a="testcopy"><span class="set-emo" aria-hidden="true">${uiIcon('sync', 26)}</span><span class="set-lb">从家里拷数据</span><span class="set-val">换掉这份测试数据</span></button>` : ''}
      ${NO_SYNC ? `<button class="set-row" data-a="tryob"><span class="set-emo" aria-hidden="true">${uiIcon('scroll', 26)}</span><span class="set-lb">再走一遍建档</span><span class="set-val">只是看看，不会改动</span></button>` : ''}
      ${openMotionLab ? `<button class="set-row" data-a="motion"><span class="set-emo" aria-hidden="true">${uiIcon('sport', 26)}</span><span class="set-lb">动作识别试验</span><span class="set-val">看摄像头数得准不准</span></button>` : ''}
    </div>`, {
    className: 'set-modal',
    // 「档案」页也有声音按钮：在设置里改过，关面板时让它跟着变
    onClose: () => { if (soundChanged && tab === 'me') render(); },
  });
  m.el.addEventListener('click', async (e) => {
    const b = e.target.closest('button[data-a]');
    if (!b) return;
    const a = b.dataset.a;
    if (a === 'music' || a === 'sfx' || a === 'mv' || a === 'sv' || a === 'talk' || a === 'shk' || a === 'kv' || a === 'calm' || a === 'ttl' || a === 'aura' || a === 'pet' || a === 'glow') {
      const p = soundPrefs();
      if (a === 'glow') storageSet('dun_glow', glowLite() ? 'full' : 'lite');
      else if (a === 'music') setSoundPrefs({ music: !p.music });
      else if (a === 'talk') setSoundPrefs({ talk: !p.talk });
      else if (a === 'shk') setSoundPrefs({ shake: !p.shake });
      else if (a === 'calm') setSoundPrefs({ calm: !p.calm });
      else if (a === 'aura') setSoundPrefs({ aura: !p.aura });
      else if (a === 'ttl') setSoundPrefs({ ttl: !p.ttl });
      else if (a === 'pet') setSoundPrefs({ pet: !p.pet });
      else if (a === 'kv') setSoundPrefs({ shake: true, sk: Number(b.dataset.v) });
      else if (a === 'sfx') setSoundPrefs({ sfx: !p.sfx });
      else if (a === 'mv') setSoundPrefs({ music: true, mv: Number(b.dataset.v) });
      else setSoundPrefs({ sfx: true, sv: Number(b.dataset.v) });
      // 调音效音量时放一下打中的声音，听听多大
      if (a === 'sv') sfx.pop(); else if (a === 'kv') { sfx.crit(); m.el.querySelector('.modal')?.animate?.([{ transform: 'translateX(0)' }, { transform: `translateX(${-6 * Number(b.dataset.v) / 3}px)` }, { transform: `translateX(${6 * Number(b.dataset.v) / 3}px)` }, { transform: 'translateX(0)' }], 260); } else sfx.tap(); // 调震动强弱时晃一下、振一下试试
      soundChanged = true;
      const box = m.el.querySelector('.set-snd');
      if (box) box.innerHTML = sndRows();
      return;
    }
    m.close();
    if (a === 'dunhow') { sfx.tap(); openHow('dun', { who: dunWho() }); return; }
    if (a === 'motion') { openMotionLab(); return; }
    if (a === 'tryob') { onboarding({ trial: true }); return; }
    if (a === 'testcopy') {
      if (!await confirmBox({ title: '从家里拷一份数据？', body: '这份测试数据会被换成家里现在的数据。只是拷过来，家里的数据不会变；以后在这里玩也不会同步回去。', ok: '拷过来' })) return;
      try { const n = await S.testCopyFromHome(); toast(`拷好了：${n} 条记录`); } catch (err) { toast(err.message); }
      render();
      return;
    }
    if (a === 'testpack') {
      S.testUnlockAll();
      sfx.tap();
      toast('🧪 已全部解锁：所有卡片、全部关卡、对战不限局，送了 99999 阳光和大把种子、碎片');
      render();
      return;
    }
    if (a === 'switch') confirmSwitch();
    else if (a === 'parent' && await askPin({ title: '进入家长中心' }) === true) openParent();
  });
}

function renderTabbar() {
  const nav = $('#tabbar');
  nav.hidden = false;
  const d = S.derive();
  // 只是换了页：挪一下选中状态就好，图标不重画
  const key = `${d.activeZombies.length > 0}|${d.piggy.ripe > 0}`;
  if (key === tabbarKey && nav.firstElementChild) {
    nav.querySelectorAll('button[data-tab]').forEach((b) => b.classList.toggle('active', b.dataset.tab === navTab()));
    return;
  }
  tabbarKey = key;
  nav.innerHTML = TAB_RIM + TABS.map((t) => `
    <button data-tab="${t.key}" class="${navTab() === t.key ? 'active' : ''}"><img class="tb-on" src="/sprites/ui/bar_tab_on.webp" alt="" data-fill draggable="false">
      <span class="tab-ic ${(t.key === 'home' && d.activeZombies.length) || (t.key === 'shop' && d.piggy.ripe) ? 'badge-dot' : ''}">${uiIcon(t.icon, 32)}</span>${t.label}
    </button>`).join('');
  nav.onclick = (e) => {
    const b = e.target.closest('button[data-tab]');
    if (!b) return;
    go(b.dataset.tab);
  };
  syncTabbarHeight();
}

// 内容区底部要留出导航栏的真实高度，最后一行才不会被挡住
function syncTabbarHeight() {
  const nav = $('#tabbar');
  if (nav && !nav.hidden) document.documentElement.style.setProperty('--tabbar-h', `${nav.offsetHeight}px`);
  const top = $('#topbar'); // 首页整屏画从顶栏下面开始（小程序里由 web.wxss 换成 --nav-h）
  if (top && !top.hidden && top.offsetHeight) document.documentElement.style.setProperty('--topbar-h', `${top.offsetHeight}px`);
}
window.addEventListener('resize', syncTabbarHeight);
// 页面底图（12-25 换成深青绿的「林荫」，scripts/page-bg.py 出；横屏用宽的那张）。小程序里样式表的背景图加载不到，所以用一张固定在最底下的 <img>
const pageBg = document.createElement('img');
pageBg.id = 'page-bg'; pageBg.alt = ''; pageBg.setAttribute('data-fill', ''); pageBg.setAttribute('draggable', 'false');
document.body.insertBefore(pageBg, document.body.firstChild);
const setPageBg = () => { const u = `/sprites/ui/page_shade${window.innerWidth > window.innerHeight * 1.1 ? '_wide' : ''}.webp`; if (pageBg.getAttribute('src') !== u) pageBg.setAttribute('src', u); };
setPageBg();
window.addEventListener('resize', setPageBg);

// 「再看 N 张」：只把新的卡片接到后面，已经显示的不动（整页重画的话，小程序里所有卡片图都会重新加载、闪一下）
function appendMore(gridSel, btn) {
  const grid = $(`#view ${gridSel}`);
  if (!grid) { render(); return; }
  const tmp = document.createElement('div');
  tmp.innerHTML = plantsView();
  const fresh = tmp.querySelector(gridSel);
  if (!fresh) { render(); return; }
  [...fresh.children].slice(grid.children.length).forEach((c) => grid.appendChild(c));
  const nextBtn = tmp.querySelector('.more-btn');
  if (nextBtn) btn.replaceWith(nextBtn); else btn.remove();
}

// 卡册、实验室配方书滑到底自动接着加载下一批（以前要点「再看 N 张」）：网页版看滚动位置，小程序用页面的「滑到底」事件（reachbottom）
let moreBusy = false;
function autoMore() {
  if (moreBusy) return;
  const b = $('#view [data-more]');
  if (!b) return;
  // 卡册的卡（card）；实验室的配方书（book）、闪光植物（shiny）在分包 lab.js 里
  const sel = b.dataset.more === 'card' ? (cardLimit += 24, '.card-grid') : LABM?.labMore(b.dataset.more);
  if (!sel) return;
  moreBusy = true;
  appendMore(sel, b);
  setTimeout(() => { moreBusy = false; }, 300);
}
window.addEventListener('reachbottom', autoMore);
window.addEventListener('scroll', () => {
  if (isMini) return;
  const de = document.documentElement;
  if (window.scrollY + window.innerHeight > de.scrollHeight - 700) autoMore();
}, { passive: true });

let pageInTimer = 0;
// 成就页从档案点进去，底部菜单亮「档案」
const navTab = () => (HOME_SUB.has(tab) ? 'home' : tab);
export function go(t, sec = '') { // 'tasks:study' 这种写法 = 直接进那一页
  if (t.includes(':')) [t, sec] = t.split(':');
  if (t === 'shop' && ['bank', 'money', 'pig'].includes(sec)) { openBankPage(sec); sec = ''; } // 银行是盖在商店上面的一整页
  if (t !== tab || t === 'sport') { advWorld = null; subBack = null; }
  // 游戏：点底栏回大厅；带 sec 直接进那个游戏，返回键回大厅
  if (t === 'sport') { sportSec = sec; if (sec) { history.pushState({ ggSub: true }, ''); subBack = leaveWorld; } }
  // 商店：点底栏回大厅；带 sec 直接进那一页，返回先回大厅
  if (t === 'shop') { if (sec && !(tab === 'shop' && shopSec)) history.pushState({ ggSub: true }, ''); shopSec = sec; skinTheme = ''; subBack = sec ? shopBack : null; }
  // 课堂：点底栏回大厅；带 sec（math / eng / chn）直接进那一科，返回先回大厅
  if (t === 'study') { if (sec && !(tab === 'study' && studySecNow())) history.pushState({ ggSub: true }, ''); setStudySec(sec); subBack = sec ? studyBack : null; }
  // 任务：点底栏回大厅；带 sec（today / study / sport…）直接进那一页，返回先回大厅
  if (t === 'tasks') { if (sec && !(tab === 'tasks' && taskSec)) history.pushState({ ggSub: true }, ''); taskSec = sec; subBack = sec ? tasksBack : null; }
  if (t === 'me') seeHomeDot('house');
  // 成就页是档案的二级页：安卓返回键回档案
  if (t === 'badges' && tab !== 'badges') { history.pushState({ ggSub: true }, ''); subBack = () => go('me'); }
  // 收藏、档案是花园的二级页：安卓返回键回花园
  else if ((t === 'plants' || t === 'me') && !HOME_SUB.has(tab)) { history.pushState({ ggSub: true }, ''); subBack = () => go('home'); }
  // 档案：先进大厅；带 sec（week / grow / talk / ledger）直接进那一页，返回先回大厅
  if (t === 'me') { if (sec && !(tab === 'me' && meSec)) history.pushState({ ggSub: true }, ''); meSec = sec; subBack = sec ? meBack : () => go('home'); }
  // 收藏：先进大厅；带 sec 直接进那一页，返回先回大厅
  if (t === 'plants') { plantMode = sec; LABM?.setLabSec(''); subBack = plantsBack; if (sec) history.pushState({ ggSub: true }, ''); }
  tab = t; sfx.tap(); render(); window.scrollTo({ top: 0 });
  // 换页时内容淡入上滑一下；播完去掉，后面数据刷新时不再重播
  const v = $('#view');
  v.classList.remove('page-in'); void v.offsetWidth; v.classList.add('page-in');
  clearTimeout(pageInTimer);
  pageInTimer = setTimeout(() => v.classList.remove('page-in'), 600);
}

// ---------- 页面：花园 ----------

// 首页大按钮带去哪：规则在 today.js 的 nextStep
const primaryAction = (d) => nextStep(d, { planSize: PLAN_SIZE, jackMax: EXERCISES.jack.max, bossOpen: !d.boss && bossChoices(d).some((c) => c.ok) });

// 今天的菜地（2026-12-04 第 13 轮）：画好的菜地图，植物按透视种在 5 垄土上（后面一垄小、前面一垄大），捣蛋虫站在右边石板路
const PLOT_ROWS = 5;
const PLOT_Z = [[0.9, 0.44], [0.935, 0.57], [0.905, 0.7], [0.82, 0.86], [0.97, 0.84]];
function lawnHtml(d) {
  const cols = narrow.matches ? 5 : 8;
  const tod = timeOfDay();
  const still = reducedMotion.matches;
  // 第 r 垄（0 最后面）：高度、左右边，越往前越宽、越往左
  const spot = (r, c) => {
    const y = 0.415 + r * 0.094;
    const xl = 0.33 - r * 0.06; const xr = 0.82 - r * 0.03;
    return { x: xl + ((c + 0.5) / cols) * (xr - xl), y, w: 0.1 + r * 0.012 };
  };
  const slots = [];
  for (let r = PLOT_ROWS - 1; r >= 0; r--) for (let c = 0; c < cols; c++) slots.push([r, c]); // 先种最前面一垄，从左往右
  const plants = d.todayEarnings.slice(0, slots.length).map((e, i) => {
    const [r, c] = slots[i]; const p = spot(r, c);
    const pk = CATEGORIES[e.cat]?.plant || 'nut';
    return `<div class="p2-plant" style="left:${(p.x * 100).toFixed(1)}%;top:${(p.y * 100).toFixed(1)}%;width:${(p.w * 100).toFixed(1)}%;z-index:${10 + r};--i:${i}" title="${esc(e.label)}">${plantSvg(pk, 80, false, S.skinOf(pk))}</div>`;
  }).join('');
  const zombies = d.activeZombies.slice(0, PLOT_Z.length).map((z, i) => {
    const [x, y] = PLOT_Z[i];
    return `<div class="p2-z ${z.confessed ? 'confessed' : ''}" style="left:${x * 100}%;top:${y * 100}%;z-index:${20 + i}" title="${esc(z.label)}">${zombieSvg(z.key, 80)}<b>${esc(z.zombie)}</b></div>`;
  }).join('');
  const fx = still ? '' : tod === 'night'
    ? Array.from({ length: 7 }, (_, i) => `<i class="firefly" style="left:${10 + ((i * 37) % 80)}%;top:${15 + ((i * 53) % 60)}%;animation-delay:${i * 0.7}s"></i>`).join('')
    : tod === 'dusk' ? '' : ['#ff8ac0', '#ffd23f'].map((c, i) => `<div class="butterfly b${i}">${butterflySvg(c)}</div>`).join('');
  const empty = d.todayEarnings.length ? '' : `<div class="p2-empty"><span class="p2-sign"><img src="/sprites/garden/plot_sign.webp" alt=""><b>还空着</b></span>
      <span class="p2-tip">完成任务就能种下今天第一株植物</span></div>`;
  return `
    <div class="lawn-wrap">
      <div class="lawn-title">${uiIcon('home', 26)} 今天的花园 <span class="spacer"></span>
        ${d.activeZombies.length ? `<span class="chip red">${uiIcon('zombie', 16)} ${d.activeZombies.length} 只捣蛋虫</span>` : `<span class="chip green">${uiIcon('shield', 16)} 没有捣蛋虫</span>`}
      </div>
      <div class="plot2 tod-${tod}">
        <img class="plot2-bg" src="/sprites/garden/plot_${tod === 'night' ? 'night' : 'day'}.webp" alt="" draggable="false">
        <div class="plot2-tint"></div>
        ${plants}${zombies}${empty}
        <div class="yard-fx">${fx}</div>
      </div>
    </div>`;
}

// 一只捣蛋虫带来的后果（写给孩子看）：扣的阳光另外写，这里只剩少玩几分钟一样
function zombieEffects(z) {
  const out = [];
  if (z.confessed) return out;
  const s = S.settings();
  if (s.zombieCapCut > 0 && s.zombieCutMax > 0) out.push(`没赶走之前，每天少玩 <b>${Math.min(s.zombieCapCut, s.zombieCutMax)} 分钟</b>`);
  return out;
}

function zombiePanel(d) {
  if (!d.activeZombies.length) return '';
  const lost = d.activeZombies.reduce((a, z) => a + (z.sun || 0), 0);
  return `
    <div class="panel">
      <b>🧟 草坪上的捣蛋虫（${d.activeZombies.length}）</b>
      <div class="z-summary">${lost ? `<span>☀️ 被扣了 <b>${lost}</b> 阳光</span>` : ''}${d.zombieCut ? `<span>🎮 今天游戏时间 <b>-${d.zombieCut}</b> 分钟</span>` : ''}<span>⏳ 赶走能拿回一半</span></div>
      <div class="muted" style="margin-top:4px">做完赶走任务，它就走啦</div>
      <div class="plist" style="margin-top:10px">
        ${d.activeZombies.map((z) => {
          const def = ZOMBIES.find((x) => x.key === z.key);
          return `<div class="pitem ${z.confessed ? 'confessed' : ''}">${zombieSvg(z.key, 52)}
            <div style="flex:1;min-width:0"><b>${esc(z.zombie)}</b> ${z.sun ? `<span class="chip red">-${z.sun} ☀️</span>` : ''}
              ${z.confessed ? '<span class="chip green">🙋 自己坦白的 · 不扣阳光</span>' : ''}
              ${z.note ? `<div class="z-note">${z.confessed ? '我说' : '原因'}：${esc(z.note)}</div>` : ''}
              ${z.reply ? `<div class="z-note z-reply">爸爸妈妈：${esc(z.reply.note)}</div>` : ''}
              <div class="z-how">怎么赶走：${esc(def?.redeem || '')}</div>
              <div class="row" style="gap:6px;margin-top:4px">
                <span class="chip warn">⏳ 还剩 ${z.daysLeft} 天</span>
                ${z.sun ? `<span class="chip">赶走后拿回 ☀️${Math.floor(z.sun / 2)}</span>` : ''}
              </div></div></div>`;
        }).join('')}
      </div>
      <div class="muted" style="margin-top:8px">做完了就告诉爸爸妈妈，让他们帮你赶走。</div>
    </div>`;
}

// 菜地页的今日计划（12-12）：木框卡片，每件事一行：任务图标 + 名字 + 做完没有（和任务页同一套样子）
function planCard(d) {
  const head = (r) => `<div class="pc-head">${uiIcon('target', 30)}<b>${d.todayPlan ? '我的今日计划' : `今天想完成哪 ${PLAN_SIZE} 件事？`}</b>${r}</div>`;
  if (!d.todayPlan) {
    return `<div class="plan-card v2">${head('')}
      <div class="pc-foot"><span>全部做完多给 ${sunSvg(18)}<b>${PLAN_BONUS}</b></span><button class="btn small" data-act="plan">自己选</button></div></div>`;
  }
  const done = new Set(d.todayEarnings.map((e) => e.key));
  return `<div class="plan-card v2 ${d.todayPlanDone ? 'won' : ''}">
    ${head(`<span class="pc-bonus">${d.todayPlanDone ? '达成！' : '全做完'} ${sunSvg(18)}<b>+${PLAN_BONUS}</b></span>`)}
    <div class="pc-rows">${d.todayPlan.keys.map((k) => {
      const t = S.findTask(k);
      const ok = done.has(k);
      return `<div class="pc-row ${ok ? 'ok' : ''}"><span class="pc-ic">${t ? taskIcon(t, 34) : ''}</span><b>${esc(t?.label || k)}</b>${ok ? '<span class="tk-done">✓ 做完了</span>' : '<small>还没做</small>'}</div>`;
    }).join('')}</div></div>`;
}

// ---------- 每周 Boss ----------

// 这周剩下的天数够不够打这个 Boss
function bossChoices(d) {
  const [y, m, dd] = d.day.split('-').map(Number);
  const daysLeft = 7 - ((new Date(y, m - 1, dd).getDay() + 6) % 7);
  return BOSSES.map((b) => ({ ...b, ...S.bossVariant(b.key, S.weekStart(d.day)), ok: daysLeft >= b.hw }));
}

// 成长册最上面「到今天」：一张白卡片，4 × 2 格，图标、数字、名字上下排
function meNumsHtml(d) {
  const it = [
    [uiIcon('coins', 22), d.totalEarned, '累计赚到'], [gameIcon('badge_streak3', '', 24), `${d.streak}<small>天</small>`, '作业连胜'],
    [uiIcon('shield', 22), `${d.cleanDays}<small>天</small>`, '没有捣蛋虫'], [uiIcon('target', 22), d.plansDone, '计划达成'],
    [gameIcon('badge_boss1_v2', '', 24), d.bossesDefeated, '打倒 Boss'], [starImg(22), d.advStars, '冒险星星'],
    [uiIcon('sword', 22), d.stats.raidsWon, '对战通关'], [uiIcon('cards', 22), [...d.activated].filter((k) => !PLANTS[k]?.gp).length, '植物伙伴'],
  ];
  return `<div class="ui-card me-nums">${it.map(([ic, v, l]) => `<div>${ic}<b>${v}</b><small>${l}</small></div>`).join('')}</div>`;
}

// 本周 Boss 弹框：上面 Boss 和血量，中间「打倒条件」逐行进度，兄弟各自的进度，最下面奖励
function bossCard(d) {
  const b = d.boss;
  if (!b) {
    const any = bossChoices(d).some((c) => c.ok);
    // 2026-12-04 第 14 轮：空擂台插图
    return `<div class="bc-wrap bc-none"><img class="bc-none-art" src="/sprites/ui/boss_none_v2.webp" alt="" draggable="false">
      <b>还没选本周 Boss</b><span class="muted">${any ? '挑一个 Boss，打倒它拿限定植物！' : '这周快结束了，下周一再来挑战！'}</span>
      ${any ? '<button class="btn block" data-act="boss">选 Boss</button>' : ''}</div>`;
  }
  const hpPct = Math.round(((b.total - b.done) / b.total) * 100);
  const hwNow = b.coop ? b.hwDone : Math.min(b.hw, b.def.hw);
  const hwReq = b.coop ? b.hwReq : b.def.hw;
  const req = (ic, label, now, need, note = '') => `<div class="bc-req">
      <span class="bc-ric">${ic}</span>
      <div class="bc-rmain"><div class="bc-rtop"><b>${label}</b><span><b>${Math.min(now, need)}</b> / ${need}${note}</span></div>
        <div class="bc-bar ${now >= need ? 'full' : ''}"><i style="width:${Math.round((Math.min(now, need) / need) * 100)}%"></i></div></div>
    </div>`;
  return `<div class="bc-wrap ${b.defeated ? 'won' : ''}">
    <div class="bc-hero">${bossSvg(b.key, 88, b.def.look)}
      <div class="bc-title">
        <div class="bc-name"><b>${esc(b.def.name)}</b>${b.defeated ? '<span class="chip green">已打倒！</span>' : '<span class="bc-end">周日结束</span>'}</div>
        <div class="bc-hp"><span>血量</span><div class="hp" aria-label="Boss 血量 ${hpPct}%"><i style="width:${hpPct}%"></i></div><b>${hpPct}%</b></div>
      </div>
    </div>
    <div class="bc-sec">打倒条件</div>
    <div class="bc-reqs">
      ${req(gameIcon('task_hw_all', '📝', 30), '作业全部写完', hwNow, hwReq, ' 天')}
      ${b.sportReq ? req(gameIcon('sport_run', '🏃', 30), '运动', b.sport, b.sportReq, ' 次') : ''}
    </div>
    ${b.coop ? `<div class="bc-sec">${uiIcon('friends', 18)} 兄弟合作 <span class="muted">· 每人作业 ${b.hwPer} 天</span></div>
    <div class="bc-coop">${b.per.map((pp) => {
      const k = S.profile(pp.kid) || {};
      return `<div class="bc-kid ${pp.kid === S.currentKid() ? 'me' : ''}">${plantSvg(k.avatar || 'pea', 36)}<b>${esc(k.nickname || '')}</b>
        <span class="bc-kv">${gameIcon('task_hw_all', '📝', 18)} ${Math.min(pp.hw, b.hwPer)}/${b.hwPer}</span>
        ${b.sportReq ? `<span class="bc-kv">${gameIcon('sport_run', '🏃', 18)} ${pp.sport}</span>` : ''}</div>`;
    }).join('')}</div>` : ''}
    <div class="bc-reward"><span class="bc-rlb">打倒奖励</span>
      <span class="bc-rv">${sunSvg(22)} ${b.def.sun}</span><span class="bc-plus">+</span>
      <span class="bc-rv">${plantSvg(b.def.plant, 34)} ${esc(PLANTS[b.def.plant].name)}</span></div>
  </div>`;
}

// 本周家庭榜（两个孩子以上才显示）：每项成绩最好的戴王冠，都是 0 就不戴
// ---------- 本周家庭榜：整屏页面（和卡片页一样，左上「返回」） ----------

// ---------- 兄弟合力目标：家庭榜最上面一张卡 ----------
// 「看过」的记号带上门槛：家长改了目标，新门槛到了还会再提醒
const teamKey = (g, t) => `${g.week}:${t.i}:${t.need}`;
const teamReadyKeys = (d) => (d.team ? [d.team.now, d.team.last].filter(Boolean).flatMap((g) => g.tiers.filter((t) => t.reached).map((t) => teamKey(g, t))) : []);
const teamReadyCount = (d) => (d.team ? d.team.now.ready.length + (d.team.last?.ready.length || 0) : 0);



// 整屏页面（和卡片页同一套外壳）：木头顶栏左上「返回」，中间内容可滚动；安卓返回键照常关
// onClick 返回 true 表示自己处理了；data-go / data-act / data-ex 的按钮关掉页面再跳
// full：整屏场景，自己排满、不滚动（榜单、全家宝箱）
// right：顶栏右边的 html（阳光数）
// foot：返回底栏的 html（主按钮固定在页面底部，内容再长也不用滚到底才看见）
const playHouse = (f, a) => withLoad('play', () => require.async('../play/lib/house.js')).then((x) => (a ? x[f](a) : x[f]()), () => null);
// 我的创作（cls/make.js）：做题、做卡不受游戏时间限制，创作对战才算。小游戏的外壳在 play 分包，从这里传进去
export const openMakePage = (o = {}) => withLoad('make', () => require.async('../cls/lib/make.js')).then((x) => x.openMake({ kit: () => require.async('../play/lib/kit.js'), games: { box: () => require.async('../play/lib/box.js'), pac: () => require.async('../play/lib/pac.js'), mush: () => require.async('../play/lib/mush.js'), tank: () => require.async('../play/lib/tank.js') }, ...o }), () => null);
export function openPage(title, draw, onClick, { foot, footCls = '', full, right } = {}) {
  const html = () => `
    <header class="cp-top">${TOP_BG}
      <button class="cp-back ic" data-a="back" aria-label="返回">${uiIcon('back', 40)}</button>
      <b class="cp-name">${title}</b><span class="cp-rt">${right ? right() : ''}</span>
    </header>
    ${full ? `<div class="cp-body pz-b">${draw()}</div>` : `<div class="cp-body"><div class="cp-inner pg-inner">${draw()}</div></div>`}${foot ? `<footer class="cp-foot ${footCls}">${foot()}</footer>` : ''}`;
  const m = modal(html(), { className: 'cp-page' });
  m.el.parentElement.classList.add('cp-bg');
  m.el.insertAdjacentHTML('beforebegin', PAPER_BG);
  const redraw = () => {
    const top = m.el.querySelector('.cp-body')?.scrollTop || 0;
    m.el.innerHTML = html();
    const body = m.el.querySelector('.cp-body');
    if (body) body.scrollTop = top;
  };
  m.el.addEventListener('click', async (e) => {
    const b = e.target.closest('button');
    if (!b || b.disabled) return;
    if (b.dataset.a === 'back') { m.close(); return; }
    if (onClick && onClick(b, redraw) === true) return;
    const act = b.dataset.act; const g = b.dataset.go; const ex = b.dataset.ex;
    if (!act && !g && !ex) return;
    m.close();
    if (g) go(g);
    else if (ex) startEx(ex);
    else if (act === 'plan') openPlanPicker();
    else if (act === 'confess') openConfess();
    else if (act === 'boss') openBossPicker();
    else if (act === 'battle') openBattle();
    else if (act === 'tour') openTour(true);
    else if (act === 'playrank') playHouse('openRank');
  });
  return { m, redraw };
}

// 派遣页挪到分包 learn/expedition.js（12-15 主包减肥），这里只留游戏页上那一行和加载函数
setTimeout(() => require.async('../learn/lib/mv-text.js').catch(() => {}), 3000); // 12-20 新招式说明（卡片详情用）
const startEx = (ex) => withLoad('sport', () => require.async('../learn/lib/exercise.js'), { title: EXERCISES[ex]?.label, imgs: () => ['/sprites/adventure/house_day.webp', '/sprites/ui/frame_ring30.webp', `/sprites/adventure/train_${window.innerWidth > window.innerHeight ? 'wide' : 'tall'}.webp`] }).then((m) => m.startExercise(ex), () => null);
export const openExpeditions = () => withLoad('exp', () => require.async('../learn/lib/expedition.js')).then((x) => x.openExpeditions(), () => null);
const leftText = (ms) => { const m = Math.max(1, Math.ceil(ms / 60000)); return m >= 60 ? `${Math.floor(m / 60)} 小时${m % 60 ? ` ${m % 60} 分` : ''}` : `${m} 分钟`; };
// 游戏大厅最下面一条：几队在外面、回来了没有（12-13 从卡册挪过来）
function expRowHtml(d) {
  const back = d.expeditions.filter((e) => Date.now() >= e.end).length;
  const out = d.expeditions.length;
  const sub = back ? `${back} 队回来了，去领东西！` : out ? `${out} 队在外面打工` : d.expToday < EXPEDITION.perDay && !S.expGate(d) ? '还差课堂一组' : `今天还能派 ${Math.max(0, EXPEDITION.perDay - d.expToday)} 次`;
  // 第 20 轮：白底条换成派遣横幅图做的小横幅
  return `<button class="exp-row v2 ${back ? 'back' : ''}" data-act="expedition"><img class="exp-row-bg" data-fill="cover" src="/sprites/ui/exp_head.webp" alt="" draggable="false"><span><b>派遣打工</b><small>${sub}</small></span>${back ? `<i class="num-dot static">${back}</i>` : ''}<em>›</em></button>`;
}


// ---------- 今天的菜地：今天的花园 + 今天的数字 + 计划 ----------
// 作业连胜断了：不说「断了」，告诉 TA 最长的记着呢（2.30）
const streakNote = (d) => (!d.streak && d.bestStreak > 1 ? `最长 ${d.bestStreak} 天记着呢，今天重新开始` : '');
function homePageHtml(d) {
  const mins = Math.min(d.minutesLeft, Math.floor(d.balance / S.settings().rate));
  // 木头记分牌（第 13 轮）：4 个数字放进 4 个凹槽，下面一行小图标 + 名字
  const tiles = [
    [sunSvg(18), '今天阳光', d.todayEarned],
    [uiIcon(d.gateOpen ? 'gamepad' : 'lock', 18), d.gateOpen ? '可玩分钟' : '写完能玩', mins],
    [gameIcon('badge_streak3', '🔥', 18), '作业连胜', d.streak || 0],
    [gameIcon('badge_first_plant', '🌱', 18), '今天种了', d.todayEarnings.length],
  ];
  const pendingHtml = d.pending.length ? `<div class="panel hp-pending"><div class="hp-sec">${uiIcon('timer', 22)}<b>等爸爸妈妈确认</b><span class="chip">${d.pending.length}</span></div>
    ${pendRows(d.pending)}</div>` : '';
  return `<div class="hp-page">
    ${lawnHtml(d)}
    <div class="hp-stats"><img class="hp-stats-bg" src="/sprites/garden/hp_stats.webp" alt="" draggable="false">
      ${tiles.map(([, , v], i) => `<b class="hp-sock s${i + 1} ${String(v).length > 3 ? 'long' : ''}">${Number(v) >= 10000 ? `${Math.floor(v / 10000)}万+` : v}</b>`).join('')}</div>
    <div class="hp-stats-lbl">${tiles.map(([ic, lb], i) => `<span class="l${i + 1}">${ic}${lb}</span>`).join('')}</div>
    ${streakNote(d) ? `<div class="hp-beans">${gameIcon('badge_streak3', '', 18)} ${streakNote(d)}</div>` : ''}${d.beans ? `<div class="hp-beans">${uiIcon('shield', 18)} 冰冻豆 ×${d.beans}：漏一天也能保住连胜</div>` : ''}
    ${zombiePanel(d)}${planCard(d)}${pendingHtml}
  </div>`;
}
function openHomePage() { openPage('今天的菜地', () => homePageHtml(S.derive()), (b, redraw) => { if (!b.dataset.takeback) return false; takeBack(b.dataset.takeback); redraw(); return true; }); }

// ---------- 花园月历（整屏页面）：切换年月、点日期看那天的记录 ----------




function openBossPicker() {
  const d = S.derive();
  if (d.boss) { toast('这周已经选好 Boss 了'); return; }
  const m = modal(`
    <h3>选本周 Boss</h3>
    <div class="bp-rule">${uiIcon('calendar', 20)}<span>打到周日 · 选好这周就不能换${S.kids().length > 1 ? `<br><b>${uiIcon('friends', 16)}兄弟一起打</b> · 打倒后都有奖励` : ''}</span></div>
    <div class="boss-pick v2">${bossChoices(d).map((b) => `
      <button class="bp-poster" data-boss="${b.key}" ${b.ok ? '' : 'disabled'}><img class="bp-paper" data-fill="" src="/sprites/ui/boss_poster.webp" alt="" draggable="false">
        ${bossSvg(b.key, 96, b.look)}
        <div class="bp-tx"><b>${b.name}</b><div class="muted">${esc(b.desc)}</div>
          <div class="row" style="gap:6px;margin-top:4px"><span class="chip warn">☀️ ${b.sun}</span><span class="chip">${PLANTS[b.plant].name}</span>${b.ok ? '' : '<span class="chip red">这周来不及了</span>'}</div></div>
      </button>`).join('')}</div>
`,
  { dismissible: false, close: true });
  m.el.addEventListener('click', (e) => {
    const b = e.target.closest('button');
    if (!b || b.disabled) return;
    if (b.dataset.a === 'x') { m.close(); return; }
    if (b.dataset.boss) {
      try { S.chooseBoss(b.dataset.boss); } catch (err) { toast(`⚠️ ${esc(err.message)}`); return; }
      m.close();
      sfx.boss();
      toast('👑 挑战开始！这周把它打倒！', 'badge');
    }
  });
}

// ---------- 首页：一整张花园画铺满（12-13 第三版，docs/design/2026-12-13-首页整屏花园出图提示词.md） ----------
// 建筑画在图里，程序只放透明的点击区、名牌、红点和动态内容（菜地里的植物、Boss、冠军）。
// 坐标都是占整张画的百分比：[左, 上, 右, 下]，按画的实际位置量的。状态条浮在树梢上，「今天要做」浮在下面花田上
const BASE_DIR = '/sprites/base/';
const BASE_LAYOUT = {
  portrait: { bg: 'home_day_v2.webp', night: 'home_eve_v2.webp', ratio: 1080 / 1920, items: {
    house: [14, 18, 43, 38], plot: [57, 21, 89, 36], fence: [37, 39, 65, 56],
    greenhouse: [10, 46, 30, 60], boss: [66, 53, 90, 69], podium: [30, 59, 51, 70], workshop: [77, 41, 93, 50.5],
  }, shop: [85, 50.5, 15], wk: { fountain: [11, 70, 11], tower: [34, 17.5, 6], dock: [67, 18, 9] }, cups: [33.5, 47, 40.5], soil: [61, 25, 86, 32], bossAt: [75.5, 66.5, 11], leadAt: [40.8, 65.8, 8],
    fx: [['smoke', 404, 362, 78], ['flag', 487, 806, 68], ['flag', 602, 812, 68], ['fire', 733, 1118, 62], ['fire', 868, 1157, 62], ['glint', 100, 935, 14], ['glint', 285, 905, 12], ['glint', 992, 722, 12]], fly: [[210, 830], [760, 1500], [900, 780]] },
  landscape: { bg: 'home_day_wide_v2.webp', night: 'home_eve_wide_v2.webp', ratio: 1920 / 1080, items: {
    house: [16, 15, 31, 49], plot: [36, 15, 53, 37], fence: [45, 36, 62, 64],
    greenhouse: [30, 48, 41, 74], boss: [73, 19, 87, 50], podium: [61, 60, 74, 80], workshop: [55, 13, 65, 31],
  }, shop: [60, 31, 8.5], wk: { fountain: [58, 88, 6], tower: [91.5, 45, 4], dock: [84, 90, 6] }, cups: [63.4, 72.2, 68], soil: [38, 22, 51, 33], bossAt: [79.6, 47, 7], leadAt: [69.8, 71.5, 5],
    fx: [['smoke', 546, 190, 78], ['flag', 964, 452, 66], ['flag', 1084, 452, 66], ['fire', 1437, 372, 62], ['fire', 1578, 397, 62], ['glint', 1335, 235, 13], ['glint', 1255, 560, 13], ['glint', 1610, 745, 13]], fly: [[620, 890], [1180, 210], [1500, 900]] },
};
const BASE_BLD = {
  house: { name: '我的家', go: 'me' }, plot: { name: '今天的菜地', act: 'garden' },
  fence: { name: '每日对战', act: 'battle' }, boss: { name: '本周 Boss', act: 'bossinfo' },
  greenhouse: { name: '温室', act: 'cards' }, podium: { name: '家庭榜', act: 'podium' },
  workshop: { name: '花园工坊', act: 'workshop' },
};
// 做好的作品摆在花园里的样子（没画新图以前先用现成的，规则在 learn/wk.js）
const WORK_IMG = { shop: '/sprites/base/b_workshop.webp', fountain: '/sprites/base/b_fountain.webp', tower: '/sprites/base/b_lookout.webp', dock: '/sprites/base/b_dock.webp' };
const pctBox = ([x0, y0, x1, y1]) => `left:${x0}%;top:${y0}%;width:${x1 - x0}%;height:${y1 - y0}%`;
// 站在地上的东西：脚底中心 (x, y)，宽 w（都占画的百分比）
const standAt = ([x, y, w]) => `left:${x - w / 2}%;bottom:${100 - y}%;width:${w}%`;

// 画上面会动的小东西（TAI-95）：烟、旗、火把、水光；夜里再飞几只萤火虫。每样是一行小图，一格一格换。
// 表里写的是画上的像素：[哪样, 定点 x, 脚底 y, 多高]；[几格, 一格的宽高比, 定点在格子里的左右位置, 一轮几秒]
const HM_FX = { smoke: [6, 93 / 120, 0.1, 2.4], flag: [6, 144 / 140, 0.04, 0.9], fire: [6, 71 / 110, 0.5, 0.6], glint: [8, 86 / 34, 0.5, 2.8], fly: [6, 81 / 68, 0.5, 0.7] };
const hmFx = (k, x, y, h, L, i, cls = '') => {
  const [n, r, ax, sec] = HM_FX[k]; const W = L.ratio < 1 ? 1080 : 1920; const H = W / L.ratio; const w = h * r;
  return `<span class="hm-fx ${cls}" style="left:${((x - ax * w) / W * 100).toFixed(2)}%;top:${((y - h) / H * 100).toFixed(2)}%;width:${(w / W * 100).toFixed(2)}%;height:${(h / H * 100).toFixed(2)}%"><img class="hm-fx${n}" src="/sprites/hall1/an_${k}.webp" alt="" draggable="false" style="width:${n * 100}%;animation-duration:${sec}s;animation-delay:${(-i * 0.37).toFixed(2)}s"></span>`;
};
const hmFxHtml = (L) => L.fx.map(([k, x, y, h], i) => hmFx(k, x, y, h, L, i)).join('') + (timeOfDay() === 'night' ? L.fly.map(([x, y], i) => hmFx('fly', x, y, 34, L, i, `hm-fly f${i}`)).join('') : '');

// 本周家庭榜：谁拿的王冠最多（只有一个孩子就是自己）
function weekLeader() {
  const rows = S.familyBoard();
  if (rows.length < 2) return rows[0] || null;
  const top = Math.max(...rows.map((r) => r.crowns.length));
  return top > 0 ? rows.find((r) => r.crowns.length === top) : null;
}

// 首页红点排队（12-23 第 4 批）：等级奖励 → 新卡 → 全家宝箱，一次只亮一个；点进去看过的让给下一个，
// 都看过了还没领完，就从头再亮。只记在内存里，数量变了（又有新的）重新排
const dotSeen = {};
const dotId = (k) => `${S.currentKid()}|${k}`;
function homeDot(d) {
  const newCards = Object.keys(PLANTS).filter((k) => d.unlockedPlants.has(k) && !d.activated.has(k)).length;
  const q = [['house', S.levelClaimCount()], ['greenhouse', newCards], ['podium', teamReadyCount(d)]].filter(([, n]) => n > 0);
  return q.find(([k, n]) => dotSeen[dotId(k)] !== n) || q[0] || null;
}
function seeHomeDot(k) {
  if (tab !== 'home') return;
  const cur = homeDot(S.derive());
  if (!cur || cur[0] !== k) return;
  if (dotSeen[dotId(k)] === cur[1]) for (const x of ['house', 'greenhouse', 'podium']) delete dotSeen[dotId(x)]; // 一轮都看过了：重新排
  dotSeen[dotId(k)] = cur[1];
}

function baseMapHtml(d, lay) {
  const L = BASE_LAYOUT[lay];
  const [dotK, dotN] = homeDot(d) || [];
  const dot = dotK && dotK !== 'podium' ? { [dotK]: dotN } : {};
  const tag = { fence: d.familyNight ? '今晚免费' : '', podium: dotK === 'podium' ? '宝箱可开' : '' };
  // 作业没写完：菜地打一圈暖光、牌子大一号，别的牌子稍暗（照样能点；12-25 起不再给别的建筑盖影子，会灰蒙蒙的）；写完了，今天还没打过对战就晃一晃「每日对战」的牌子
  const bs = S.battleStatus(d);
  const lbCls = (k) => (d.gateOpen ? (k === 'fence' && bs.left && !bs.used ? 'hm-swing' : '') : k === 'plot' ? 'hm-main' : 'hm-dim');
  const hot = Object.entries(L.items).map(([k, box]) => {
    const b = BASE_BLD[k];
    return `<button class="hm-hot" style="${pctBox(box)}" ${b.go ? `data-go="${b.go}"` : ''} ${b.act ? `data-bm="${b.act}"` : ''} aria-label="${b.name}"></button>`;
  }).join('');
  const labels = Object.entries(L.items).map(([k, [x0, y0, x1, y1]]) => `<div class="hm-lb lb-${k} ${lbCls(k)}" style="left:${(x0 + x1) / 2}%;top:${y1}%">
      <span class="bm-sign big"><img class="bm-sign-bg" src="${BASE_DIR}ui_sign_big.webp" alt="" data-fill><span class="bm-sign-t">${BASE_BLD[k].name}</span></span>
      ${dot[k] ? `<i class="bm-dot">${dot[k]}</i>` : ''}${tag[k] ? `<span class="bm-tag">${tag[k]}</span>` : ''}</div>`).join('');
  // 动态内容：菜地里今天种的植物（+ 没赶走的捣蛋虫）、石门前的本周 Boss、领奖台上本周冠军
  let live = '';
  const ps = d.todayEarnings.slice(0, 8).map((e) => CATEGORIES[e.cat]?.plant || 'nut');
  if (ps.length) live += `<div class="hm-soil" style="${pctBox(L.soil)}">${ps.map((pk) => `<i>${plantSvg(pk, 40, false, S.skinOf(pk))}</i>`).join('')}</div>`;
  if (d.activeZombies.length) {
    const [x0, , , y1] = L.items.plot;
    live += `<div class="hm-zombies" style="left:${x0}%;top:${y1 - 6}%">${d.activeZombies.slice(0, 3).map((z) => zombieSvg(z.key, 40)).join('')}<b>${d.activeZombies.length}</b></div>`;
  }
  if (d.boss) {
    const hp = Math.round(((d.boss.total - d.boss.done) / d.boss.total) * 100);
    live += `<div class="hm-boss ${d.boss.defeated ? 'won' : ''}" style="${standAt(L.bossAt)}">${d.boss.defeated ? '' : `<b class="bm-hp"><i style="width:${hp}%"></i></b>`}${bossSvg(d.boss.key, 64, d.boss.def.look)}</div>`;
  }
  const lead = weekLeader();
  if (lead) live += `<div class="hm-lead" style="${standAt(L.leadAt)}">${plantSvg(lead.avatar || 'pea', 44)}</div>`;
  // 工坊（12-25）和做好的作品，都站在草地上；领奖台上摆每个孩子带回来的第一件大红，全家看得见
  // 高度跟着图走，别写 data-fill：小程序里会变成 0 高，看不见
  const stand = (src, at, x = '') => `<img src="${src}" alt="" draggable="false" style="position:absolute;${standAt(at)};height:auto;pointer-events:none;filter:drop-shadow(0 3px 2px rgba(0,0,0,.25));${x}">`;
  live += stand(WORK_IMG.shop, L.shop);
  for (const [k, at] of Object.entries(L.wk)) if (d.works.has(k)) live += stand(WORK_IMG[k], at);
  S.kids().map((k) => (k.id === S.currentKid() ? d : S.derive(k.id)).trophy).filter(Boolean).slice(0, 3).forEach((k, i) => { live += stand(TROPHY[k][1], [L.cups[i], L.leadAt[1] - (i === 2 ? 0 : -1.2), L.leadAt[2] * 0.62], 'z-index:1;'); });
  return `<div class="hm-art" style="--ratio:${L.ratio.toFixed(4)}">
      <img class="hm-bg" src="/sprites/hall1/${timeOfDay() === 'night' ? L.night : L.bg}" alt="" draggable="false">${L.ratio > 1 ? '<i class="hm-ext"></i><i class="hm-ext rt"></i>' : ''}
      ${hmFxHtml(L)}${live}<div class="bm-tint"></div>${d.gateOpen ? '' : '<div class="hm-veil"></div>'}${hot}<div class="hm-lbs">${labels}</div>
    </div>`;
}

// 地图上面一条状态：今天赚的、能玩几分钟、攒钱目标还差多少（点目标去商店）
const homeEasy = () => { const g = S.gradeNum(); return g === 1 || g === 2; };
// top：放在木头栏里的那一条（刻进木板的凹槽，和阳光、设置一样）；平常是画上面的一张纸卡
function homeStatusHtml(d, top = false) {
  const box = (cls, html) => (top ? `<div class="hm-top ${cls}">${slice3('ui/slot', 'sb-slot')}${html}</div>` : `<div class="hm-status ${cls}">${html}</div>`);
  const mins = Math.min(d.minutesLeft, Math.floor(d.balance / S.settings().rate));
  // 一、二年级只留「还能玩几分钟」：阳光顶栏有，攒钱目标在商店看
  if (homeEasy()) return box('hm-one', `<span class="hm-s">${uiIcon(d.gateOpen ? 'gamepad' : 'lock', 26)}<small>还能玩</small><b>${mins}</b><small>分钟</small></span>`);
  const g = S.goal();
  return box('', `
      <span class="hm-s">${sunSvg(22)}<b>${d.todayEarned}</b><small>今天</small></span>
      <span class="hm-s">${uiIcon(d.gateOpen ? 'gamepad' : 'lock', 22)}<b>${mins}</b><small>分钟可玩</small></span>
      <button class="hm-s" data-shopsec="reward">${g ? `<span class="hm-gic">${rewardIcon(g.reward, 24)}</span>${g.left ? `<small>还差</small><b>${g.left}</b>` : '<b>攒够啦</b>'}` : `${uiIcon('star', 22)}<b>选目标</b>`}</button>`);
}

// 地图下面「今天要做」：三个小格是今天的计划（做完一个亮一个，点了打开今日清单），下面唯一的大按钮
function homeTodayHtml(d) {
  const { todo } = todayLists(d);
  const left = todo.filter((x) => !x.done).length;
  const keys = d.todayPlan?.keys || [];
  const cells = Array.from({ length: PLAN_SIZE }, (_, i) => {
    const t = keys[i] && S.findTask(keys[i]);
    if (!t) return '<i class="hm-cell empty">?</i>';
    return `<i class="hm-cell ${d.todayEarnings.some((e) => e.key === t.key) ? 'on' : ''}">${taskIcon(t, 28)}</i>`;
  }).join('');
  const p = primaryAction(d); const wait = waitToday(d).length;
  return `<div class="hm-today">
    <button class="hm-plan" data-act="${d.todayPlan ? 'today' : 'plan'}"><b>今天要做</b><span class="hm-cells">${cells}</span><small>${wait ? `等确认 ${wait} 件` : left ? `还有 ${left} 件` : '都做完啦'} ›</small></button>
    <button class="btn sun big block hm-go" ${p.go ? `data-go="${p.go}"` : ''} ${p.act ? `data-act="${p.act}"` : ''} ${p.ex ? `data-ex="${p.ex}"` : ''}>${uiIcon(p.ic || 'tasks', 26)}${esc(homeTiny() ? p.label.replace(/^今天都做完啦，/, '').replace(/^去做：(?=.{8})/, '') : p.label)}</button>
  </div>`;
}

// 横版画最多裁到这个宽高比，再窄房子和 Boss 洞就被切掉了，换竖版画、两边接风景（顶栏加底栏约 167）；横着的手机不管多窄都用横版
const homeWide = () => homeLow() || window.innerWidth >= 700 && window.innerWidth / Math.max(1, window.innerHeight - 167) >= 1.28;
// 手机横着（很矮）：状态条放进顶上的木头栏。平板、电脑、竖着的手机不算
const homeLow = () => window.innerHeight <= 500 && window.innerWidth > window.innerHeight;
const homeTiny = () => homeLow() && window.innerWidth < 700; // 「今天要做」那块很小，按钮上只留要紧的字
const homeLay = () => `${homeWide()} ${homeLow()} ${homeTiny()}`; let homeWas = homeLay();
window.addEventListener('resize', () => { if (homeLay() !== homeWas) { homeWas = homeLay(); if (S.profile() && !picking() && tab === 'home') render(); } });
function homeView() {
  const d = S.derive();
  const lay = homeWide() ? 'landscape' : 'portrait';
  // 整屏：画铺在顶栏和底栏之间（铺满缩放，最多裁掉两成），状态条和「今天要做」浮在画上
  // 活动入口（圣诞 XMAS）：只在活动那几天出现在左边，点开看规则和攒了几只袜子
  const ev = d.day >= XMAS.from && d.day <= XMAS.to ? `<button class="hm-event" data-act="xmas"><img src="/sprites/ui/ui_stocking.webp" alt="" data-fill="contain"><i>${Math.min(XMAS.need, d.xmas.length)}/${XMAS.need}</i><b>圣诞活动</b></button>` : '';
  return `<div class="hm-scene lay-${lay} tod-${timeOfDay()} ${homeEasy() ? 'hm-easy' : ''}">${baseMapHtml(d, lay)}${homeLow() ? '' : homeStatusHtml(d)}${ev}${homeTodayHtml(d)}</div>`;
}

// 建筑点开的小页面（原来首页上的内容搬到这里）
// 地图建筑的弹框：顶上一行标题 + ✕（只有这一行给 ✕ 让位），下面内容全宽；底部最多一个主按钮，不再放「关闭」
function bmModal(title, html, foot = '') {
  const m = modal(`<div class="bm-head"><h3>${title}</h3></div><div class="bm-body">${html}</div>${foot}`, { close: true, className: 'bm-modal' });
  m.el.addEventListener('click', async (e) => {
    const b = e.target.closest('button');
    if (!b) return;
    if (b.dataset.x != null || b.dataset.a === 'x') { m.close(); return; }
    const act = b.dataset.act; const g = b.dataset.go; const ex = b.dataset.ex;
    if (!act && !g && !ex) return;
    m.close();
    if (g) go(g);
    else if (ex) startEx(ex);
    else if (act === 'plan') openPlanPicker();
    else if (act === 'confess') openConfess();
    else if (act === 'boss') openBossPicker();
    else if (act === 'battle') openBattle();
  });
  return m;
}

function onBaseBuilding(act) {
  const d = S.derive();
  sfx.tap();
  if (act === 'cards') seeHomeDot('greenhouse');
  else if (act === 'podium') { seeHomeDot('podium'); if (tab === 'home') render(); }
  if (act === 'battle') openBattle();
  else if (act === 'confess') openConfess();
  else if (act === 'adventure') go('sport', 'adv');
  else if (act === 'cards') go('plants');
  else if (act === 'zdex') go('plants', 'zombie');
  else if (act === 'bossinfo') {
    if (!d.boss && bossChoices(d).some((c) => c.ok)) openBossPicker();
    else {
      const m = bmModal('本周 Boss', bossCard(d));
      // 12-13 Boss 还没被打倒：在卡片最上面喊一句（learn/lines.js）
      if (d.boss && !d.boss.defeated) require.async('../learn/lib/lines.js').then((L) => { const t = L.talk(L.bossLine(d.boss.look || d.boss.key, 'in'), true); const w = m?.el.querySelector('.bc-wrap'); if (!t || !w) return; const el = document.createElement('span'); el.className = 'talk-bub boss inline'; el.textContent = t; w.insertBefore(el, w.firstChild); }).catch(() => {});
    }
  } else if (act === 'garden') {
    openHomePage();
  } else if (act === 'workshop') {
    openWorkshop(render);
  } else if (act === 'podium') {
    openFamilyBoard();
  } else if (act === 'diary') {
    openCalendar();
  }
}

// ---------- 页面：任务 ----------

// 任务页的一行：图标 + 名字 + 阳光和状态 + 右边「完成了！」
// 毕业后的好习惯：自己一键打卡
function habitRow(t, d) {
  const n = d.todayCount(t.key);
  const full = n >= t.max;
  const streak = d.habitStreak(t.key);
  return `<div class="tk-row habit cat-${t.cat} ${full ? 'done' : ''}">
      <span class="tk-ic">${taskIcon(t, 40)}</span>
      <div class="tk-main">
        <div class="tk-title"><b>${esc(t.label)}</b></div>
        <div class="tk-meta"><span class="tk-sun">${sunSvg(15)} +${HABIT_SUN}</span><span>${streak ? `连续 ${streak} 天` : '今天开始连续'}</span>${t.max > 1 ? `<span>今天 ${n}/${t.max}</span>` : ''}</div>
      </div>
      ${full ? '<span class="tk-done">✓ 已打卡</span>' : `<button class="btn tk-btn" data-habit="${t.key}">打卡</button>`}
    </div>`;
}

function taskRow(t, d) {
  if (d.graduated.has(t.key)) return habitRow(t, d);
  const freq = t.freq || 'day';
  const n = d.periodCount(t);
  const pend = d.pending.filter((p) => p.key === t.key && (freq !== 'day' || p.day === d.day)).length;
  const full = n >= t.max;
  const { sun, surprise, focus } = S.taskReward(t, d);
  const early = t.key === 'hw_all' && !full && S.hwEarly()?.now ? S.hwEarly() : null;
  const period = { day: '今天', week: '本周', once: '' }[freq];
  return `<div class="tk-row cat-${t.cat} ${full ? 'done' : ''} ${t.gold ? 'gold' : ''}">
      <span class="tk-ic">${taskIcon(t, 40)}</span>
      <div class="tk-main">
        <div class="tk-title"><b>${esc(t.label)}</b></div>
        <div class="tk-meta">
          <span class="tk-sun">${sunSvg(15)} +${sun}</span>
          ${surprise ? '<span class="tk-tag gold">惊喜 ×2</span>' : focus ? '<span class="tk-tag gold">主攻 ×2</span>' : ''}
          ${early ? `<span class="tk-tag green">${early.hour} 点前写完 +${early.sun}</span>` : ''}
          ${freq !== 'day' ? `<span class="tk-tag blue">${FREQ_NAME[freq]}</span>` : ''}
          ${t.max > 1 ? `<span>${period} ${n}/${t.max}</span>` : ''}
          ${pend ? '<span class="tk-tag warn">等确认</span>' : ''}
        </div>
        ${t.hint && !full ? `<div class="tk-hint">${esc(t.hint)}</div>` : ''}
      </div>
      ${full ? `<span class="tk-done"><img src="/sprites/lab/lab_stamp_owned.webp" alt="${freq === 'once' ? '学会啦' : '已完成'}"></span>` : `<button class="btn tk-btn" data-task="${t.key}">${freq === 'once' ? '学会了！' : '完成了！'}</button>`}
    </div>`;
}

// 等爸妈确认的几件，一行一件；点错了自己能撤回（2.30）
const pendRows = (list) => `<div class="pend-rows">${list.map((p) => `<div class="pend-row"><b>${esc(p.label)}</b><button class="btn small ghost" data-takeback="${p.id}">撤回</button></div>`).join('')}</div>`;
export function takeBack(id) {
  try { S.takeBack(id); } catch (err) { toast(esc(err.message)); return; }
  sfx.tap(); toast('撤回了，做完再来记');
}
// 「先记下」以后的提示：带一个撤回，点错了马上能改
export const laterToast = (ev, more = '') => toast(`已记下，等爸爸妈妈确认${more}`, '', { action: '撤回', onAction: () => takeBack(ev.id), ms: 6000, key: 'later' });

// 小圆环：做了几项 / 一共几项
function ringSvg(done, total, size = 64) {
  const r = 26; const c = 2 * Math.PI * r;
  const pct = total ? Math.min(1, done / total) : 0;
  return `<svg class="tk-ring" viewBox="0 0 64 64" width="${size}" height="${size}" aria-hidden="true">
    <circle cx="32" cy="32" r="${r}" fill="none" stroke="#efe5cf" stroke-width="8"/>
    <circle cx="32" cy="32" r="${r}" fill="none" stroke="${pct >= 1 ? '#f5b400' : '#4caf50'}" stroke-width="8" stroke-linecap="round" stroke-dasharray="${(c * pct).toFixed(1)} ${c.toFixed(1)}" transform="rotate(-90 32 32)"/>
    <text x="32" y="37" text-anchor="middle" font-size="16" font-weight="900" fill="#5b3a1a">${done}/${total}</text>
  </svg>`;
}

// 今日进度卡：今天的计划（圆环 + 三件事，可以直接点完成）；没选计划时是主按钮
function taskHeroHtml(d, planTasks) {
  const pendToday = waitToday(d).length;
  // 等确认的任务从列表里拿走了：这里点开能看到是哪几件，免得孩子以为没点上
  const pendList = waitToday(d);
  const stats = `<div class="tk-stats"><span>完成 <b>${d.todayEarnings.length}</b> 项</span><span>${sunSvg(16)} <b>${d.todayEarned}</b></span></div>
    ${pendToday ? `<details class="tk-pend"><summary>${uiIcon('timer', 20)}<span>等爸爸妈妈确认 <b>${pendToday}</b> 件</span></summary>
      ${pendRows(pendList)}</details>` : ''}`;
  if (!planTasks.length) {
    // 2026-12-04 第 14 轮：告示板上钉着 3 张空纸条，一眼知道要挑 3 件
    return `<div class="ui-card tk-cat tk-hero-plan">
      <button class="tk-board" data-act="plan" aria-label="选今天的 ${PLAN_SIZE} 件事"><img class="tk-board-bg" src="/sprites/ui/tk_plan_board.webp" alt="" draggable="false">${[1, 2, 3].map((i) => `<b class="tk-slip s${i}">?</b>`).join('')}</button>
      <div class="tk-hero-txt c"><b>选今天的 ${PLAN_SIZE} 件事</b><span>全做完 ${sunSvg(14)} +${PLAN_BONUS}</span></div>
      <button class="btn block" data-act="plan">去选</button>
      ${stats}
    </div>`;
  }
  const doneN = planTasks.filter((t) => d.todayEarnings.some((e) => e.key === t.key)).length;
  return `<div class="ui-card tk-cat tk-day">
    <div class="tk-hero-top">${ringSvg(doneN, planTasks.length)}
      <div class="tk-hero-txt"><b>今天的计划</b><span>${d.todayPlanDone ? `说到做到！额外奖励 ${PLAN_BONUS} 阳光` : `全部做完额外奖励 ${PLAN_BONUS} 阳光`}</span></div>
      ${d.todayPlanDone ? `<span class="tk-won"><img src="/sprites/ui/tk_plan_won.webp" alt="" draggable="false"><b>+${PLAN_BONUS}</b></span>` : ''}</div>
    <div class="tk-rows">${planTasks.map((t) => taskRow(t, d)).join('')}</div>
    ${stats}
  </div>`;
}

// ---------- 任务大厅（2026-12-25）：最上面「今天要做」，下面六张海报（相近的两类合成一张），点进去各是一页 ----------
// 海报 /sprites/tasks/hall_<名字>.webp，scripts/task-hall.py 出
const TASK_SEC = { today: ['今天要做'], study: ['学习', 'study'], sport: ['运动', 'sport'], home: ['生活家务', 'life', 'chore'], heart: ['暖心时刻', 'family', 'character'], hobby: ['兴趣本领', 'hobby', 'skill'], star: ['自律荣誉', 'screen', 'star'] };
let taskSec = ''; // '' 大厅 | TASK_SEC 里的名字
export const taskSecOf = (cat) => Object.keys(TASK_SEC).find((k) => TASK_SEC[k].includes(cat, 1)) || '';
const taskFull = (t, d) => (d.graduated.has(t.key) ? d.todayCount(t.key) : d.periodCount(t)) >= t.max;
function tasksBack() { taskSec = ''; subBack = null; render(); window.scrollTo({ top: 0 }); }
function tasksView() {
  const d = S.derive(); const active = S.activeTasks();
  if (TASK_SEC[taskSec]) {
    const top = subTop(TASK_SEC[taskSec][0], `<i class="sp-star">今天 ${sunSvg(18)}${d.todayEarned}</i>`);
    const body = taskSec === 'today' ? taskTodayHtml(d, active) : `${taskSec === 'sport' ? sportMoveHtml(d) : ''}${TASK_SEC[taskSec].slice(1).map((c) => taskCatHtml(c, active, d)).join('')}${taskSec === 'sport' ? sportLogHtml(d) : ''}`;
    return `${top}<div class="tk-page">${body}</div>`;
  }
  const p = (k, cls, sub, tag) => posterHtml(cls, `tasks/hall_${k}${k === 'sport' ? '_v2' : ''}`, `data-tasksec="${k}"`, TASK_SEC[k][0], sub, tag);
  const plan = d.todayPlan?.keys || []; const doneN = plan.filter((k) => d.todayEarnings.some((e) => e.key === k)).length;
  const pend = d.pending.filter((x) => x.day === d.day).length;
  const sp = d.surpriseKey && S.findTask(d.surpriseKey); const gift = sp && !taskFull(sp, d);
  const list = Object.keys(TASK_SEC).slice(1).filter((k) => k === 'sport' || active.some((t) => TASK_SEC[k].includes(t.cat, 1)));
  const WARM = ['study', 'home', 'heart', 'hobby']; // 暖色底的海报，标题那角压暖棕；蓝天的压蓝，压别的颜色会发灰
  return `<div class="lb sh-hall ${list.length === 6 ? 'tk-hall' : ''}">
    ${p('today', 'sh-wide sh-sky', !plan.length ? `选 ${PLAN_SIZE} 件事，全做完多 ${PLAN_BONUS} 阳光` : d.todayPlanDone ? '说到做到，全做完啦' : `计划做完 ${doneN}/${plan.length}`, pend ? `${uiIcon('timer', 18)}${pend} 件等确认` : gift ? `${uiIcon('gift', 18)}惊喜阳光 ×2` : '')}
    ${list.map((k, i) => {
      const mine = active.filter((t) => TASK_SEC[k].includes(t.cat, 1)); const n = mine.filter((t) => !taskFull(t, d)).length;
      const sub = k === 'study' && !d.gateOpen ? '先写作业' : n ? `还有 ${n} 项` : mine.length ? '都做完啦' : '跑步、跳绳…';
      return p(k, i === list.length - 1 && list.length % 2 ? 'sh-wide sh-low sh-sky' : WARM.includes(k) ? 'sh-half sh-warm' : 'sh-half sh-sky', sub, '');
    }).join('')}
  </div>`;
}

// 每一块都是同一种白卡片：图标 + 标题 + 小字，下面一行一行的纸卡；别再单独给哪一块套木框、垫金底
// 「今天要做」：计划、本周主攻、今日惊喜、毕业的好习惯、常做的，天天用的都在这一页
function taskTodayHtml(d, active) {
  const planKeys = d.todayPlan?.keys || [];
  const planTasks = planKeys.map((k) => S.findTask(k)).filter(Boolean);
  const habits = active.filter((t) => d.graduated.has(t.key) && !planKeys.includes(t.key));
  const sp = d.surpriseKey && S.findTask(d.surpriseKey);
  const showSurprise = sp && d.periodCount(sp) < sp.max && !planKeys.includes(sp.key);
  const surpriseHtml = showSurprise ? `<div class="ui-card tk-cat tk-one tk-x2"><div class="tk-cat-head">${uiIcon('gift', 26)}<b>今日惊喜</b><span class="muted">阳光 ×2</span></div><div class="tk-rows">${taskRow(sp, d)}</div></div>` : '';
  // 本周主攻习惯（家长选的）：置顶，阳光翻倍；做完了也留着，让孩子看到这周在练什么
  const fk = S.focusTask();
  const ft = fk && !d.graduated.has(fk) && !(showSurprise && sp.key === fk) && !planKeys.includes(fk) ? S.findTask(fk) : null;
  const focusHtml = ft ? `<div class="ui-card tk-cat tk-one tk-x2"><div class="tk-cat-head">${uiIcon('target', 26)}<b>本周主攻</b><span class="muted">阳光 ×${FOCUS_MULT}</span></div><div class="tk-rows">${taskRow(ft, d)}</div></div>` : '';
  const habitsHtml = habits.length ? `<div class="ui-card tk-cat">
      <div class="tk-cat-head">${uiIcon('cap', 28)}<b>我的好习惯</b><span class="muted">已经毕业，自己打卡不用密码</span></div>
      <div class="tk-rows">${habits.map((t) => habitRow(t, d)).join('')}</div></div>` : '';
  // 作业还没写完：单独一张卡
  const hw = !d.gateOpen && !planKeys.includes('hw_all') && active.find((t) => t.key === 'hw_all');
  const hwHtml = hw ? `<div class="ui-card tk-cat tk-one"><div class="tk-cat-head">${uiIcon('pencil', 26)}<b>先写作业</b><span class="muted">${streakNote(d) || '写完，游戏全开'}</span></div><div class="tk-rows">${taskRow(hw, d)}</div></div>` : '';
  // 常做的：最近 14 天做得最多、今天还能做的 4 件
  const freq = d.freqTasks.map((k) => active.find((t) => t.key === k)).filter((t) => t && t !== hw && !planKeys.includes(t.key) && !d.graduated.has(t.key)
    && !(showSurprise && t.key === sp.key) && !(ft && t.key === ft.key) && d.periodCount(t) < t.max).slice(0, 4);
  const freqHtml = freq.length ? `<div class="ui-card tk-cat"><div class="tk-cat-head">${uiIcon('star', 26)}<b>常做的</b><span class="muted">最近做得最多</span></div>
      <div class="tk-rows">${freq.map((t) => taskRow(t, d)).join('')}</div></div>` : '';
  return `${taskHeroHtml(d, planTasks)}${hwHtml}${focusHtml}${surpriseHtml}${habitsHtml}${freqHtml}`;
}

// 一类任务：没做的在上面，做完的收起来
function taskCatHtml(cat, active, d) {
  const c = CATEGORIES[cat]; const items = active.filter((t) => t.cat === cat);
  if (!items.length) return '';
  const open = items.filter((t) => !taskFull(t, d)); const done = items.filter((t) => taskFull(t, d));
  return `<div class="ui-card tk-cat cat-${cat}">
      <div class="tk-cat-head">${gameIcon(`cat_${cat}`, '', 32)}<b>${c.name}</b>
        <span class="tk-cat-prog"><i style="width:${Math.round((done.length / items.length) * 100)}%"></i></span><span class="tk-cat-n">${done.length}/${items.length}</span>
        <span class="tk-cat-plant">${plantSvg(c.plant, 22)}种出${PLANTS[c.plant].name}</span></div>
      ${cat === 'skill' ? '<div class="tk-note">学会一项，永久点亮</div>' : ''}
      ${cat === 'study' && !d.gateOpen ? `<div class="tk-note gold">${uiIcon('lock', 18)} 写完作业，游戏上限 ${S.settings().preGateCap} → ${S.settings().dailyCap} 分钟</div>` : ''}
      ${open.length ? `<div class="tk-rows">${open.map((t) => taskRow(t, d)).join('')}</div>` : `<div class="tk-alldone">${uiIcon('star', 22)} 这一类今天都做完啦！</div>`}
      ${done.length ? `<details class="tk-donegrp"><summary>✓ 已完成 ${done.length} 项</summary><div class="tk-rows">${done.map((t) => taskRow(t, d)).join('')}</div></details>` : ''}
    </div>`;
}

// ---------- 页面：运动 ----------

export function fmtAmount(n) {
  return Number.isInteger(n) ? String(n) : n.toFixed(1).replace(/\.0$/, '');
}


// 冒险页（底部菜单「冒险」，页面 key 还叫 sport）分四段：冒险（世界入口，默认）/ 地下城 / 棋局 / 运动打卡（跑步游泳这些 + 摄像头的日常运动）
// 点世界入口进关卡子页面：仍在「冒险」页签里（关卡游戏画面要盖在它上面），左上「返回」，安卓返回键也能退回
// 12-24 改成游戏大厅：一屏六张海报（每个游戏一张，谁也不套着谁），点进去是它自己的一页，左上角返回大厅
let sportSec = ''; // '' 大厅 | adv 冒险 | dg 地下城 | chess 棋局
let advWorld = null;
const LB_CLS = { battle: 'lb-battle', adv: 'lb-adv', raid: 'lb-raid', dig: 'lb-dig', tale: 'lb-tale', evo: 'lb-evo', dun: 'lb-dun', dg: 'lb-dg', chess: 'lb-chess' }; // 类名要写全，小程序转样式时才认得
// 海报 /sprites/lobby/<名字>.webp，scripts/ship-lobby.py 切；商店大厅也用这种海报
export const posterHtml = (cls, src, attrs, name, sub, tag = '', more = '') => `<button class="lb-c ${cls}" ${attrs}><img class="lb-bg" data-fill="cover" src="/sprites/${src}.webp" alt="" draggable="false">${more}<i class="lb-sh"></i><span class="lb-t"><b>${name}</b><small>${sub}</small></span>${tag ? `<em class="lb-tag">${tag}</em>` : ''}</button>`;
// 大厅里有哪些游戏：加新游戏就在这里加一行（名字 key、海报、打开它的属性、标题、一句话）；张数、谁大谁小都是现排的，别写死
const LOBBY = [
  ['battle', 'lobby/battle_n', 'data-act="battle"', '每日对战', '种下植物，守住花园'],
  ['dig', 'lobby/dig_v2', 'data-dig="1"', '青青世界', '挖矿、坐车、盖房子'],
  ['adv', 'lobby/adv_n', 'data-sportsec="adv"', '冒险', '动起来，打怪物'],
  ['raid', 'lobby/raid', 'data-raid="1"', '花园行动', '搜物资，去撤离'],
  ['dg', 'lobby/dg_n', 'data-sportsec="dg"', '地下城', '一层一层往下闯'],
  ['chess', 'lobby/chess_v2', 'data-sportsec="chess"', '棋局', '摆好阵，自己打'],
  ['tale', 'tale/poster_v2', 'data-tale="1"', '木剑传说', '拿上木剑，劈开大雾'],
  ['evo', 'evo/poster3_w', 'data-evo="1"', '万象进化', '打得越多，变得越厉害'],
  ['dun', 'dun/poster', 'data-dun="1"', '雾海传说', '剑客、格斗家、枪手，闯五个地方'],
];
// 雾海传说（代码里叫新地下城，12-29 用户改的名）3.2.0 起开放给孩子玩（主人定）。临时收起来用后台「监控」页的总开关，不用改这里
const DUN_OPEN = true;
const dunOpen = () => DUN_OPEN && S.gameOn('dun'); // 服务器的总开关收起来了（后台「监控」页），海报也变回「即将上新」
// 排队：今天能玩、还没玩的 → 能玩的 → 还差一步的 → 今天玩完的（变淡）。最前面那张最大（2.33）
export function lobbyOrder(d) {
  const rank = (p, k) => (p.done ? 3 : !p.ok ? 2 : playedToday(k, d) ? 1 : 0);
  return LOBBY.filter((g) => shown(g[0], d)).map((g, i) => { if (g[0] === 'dun' && !dunOpen()) return { g, p: { ok: true, text: '即将上新' }, r: 9, i }; const p = playState(g[0], d); return { g, p, r: rank(p, g[0]), i }; }).sort((a, b) => a.r - b.r || a.i - b.i);
}
// 能玩：海报上一个小标签；还差一步：标签自己是个按钮，点了直接带去做那一步（点海报照样能进去看看）
function lobbyCard({ g: [k, img, attrs, name, sub], p }, big) {
  const card = posterHtml(LB_CLS[k], img, attrs, name, big ? sub : '', p.ok || p.done ? p.text : '');
  const need = p.ok || p.done ? '' : `<button class="lb-do" data-go="${p.quick || p.go}"><span>${uiIcon(p.step, 20)}${p.wait ? '等爸妈确认' : p.text}</span></button>`;
  return `<div class="gh-c${big ? ' big' : ''}${p.done ? ' off' : ''}">${card}${need}</div>`;
}
function lobbyHtml(d) {
  const list = lobbyOrder(d); const w = waitToday(d).length; const left = S.playLeft(d); // 家长关掉的不在名单里；每天玩多久见 playtime.js
  return `${left == null ? '' : `<div class="lb-time ${left ? '' : 'end'}">${uiIcon('timer', 20)}<span>${left ? `今天还能玩 <b>${left}</b> 分钟` : '今天的游戏时间用完了，明天再来'}</span></div>`}<div class="gh">
    ${w && left !== 0 && classOpenNow(d) ? `<button class="gh-tip" data-go="study">${uiIcon('book', 24)}<span><b>已记下 ${w} 件，等爸妈确认</b>去课堂学一组，马上就能玩</span><em>›</em></button>` : ''}
    ${list.map((x, i) => lobbyCard(x, i === 0)).join('')}
    ${S.isPlayOn('mini', d.kid) ? `<div class="gh-c${left === 0 ? ' off' : ''}">${posterHtml('lb-play', 'play/hall', 'data-act="playhouse"', '小游戏屋', '', left === 0 ? '明天再玩' : '学一组，玩一局')}</div>` : ''}
    ${S.isPlayOn('make', d.kid) ? `<div class="gh-c">${posterHtml('lb-make', 'hall1/make_hall_v2', 'data-act="make"', '我的创作', '', '做卡牌，当老师')}</div>` : ''}
    ${expRowHtml(d)}
  </div>`;
}
export const subTop = (title, right = '') => `<div class="sub-top sp-top">${TOP_BG}<button class="sub-back ic" data-subback aria-label="返回">${uiIcon('back', 40)}</button><b>${title}</b><span class="sp-r">${right}</span></div>`;
const howBtn = (k) => `<button class="qh" data-how="${k}" aria-label="怎么玩"><img src="/sprites/ui/bt_q_btn_v2.webp" alt="" draggable="false"><b>?</b></button>`;
function sportView() {
  const d = S.derive();
  if (sportSec === 'adv' && advWorld) return `${subTop(`${esc(WORLDS.some((w) => w.key === advWorld) ? worldLook(WORLDS.find((w) => w.key === advWorld), modeOf()).name : '冒险')}${modeOf() === 'normal' ? '' : modeIc(modeOf(), 26)}`, `<i class="sp-star">${starImg(16)}${worldStars(d, advWorld)}/30</i>`)}${worldPageHtml(advWorld, wide.matches)}`;
  if (sportSec === 'adv') return `${subTop('冒险', `<i class="sp-star">${starImg(16)}${starSum(d, modeOf())}/${LEVELS.length * 3}</i>${howBtn('adv')}`)}${worldListHtml()}`;
  if (sportSec === 'dg') return `${subTop('地下城', howBtn('dg'))}${dungeonHubHtml(d)}`;
  if (sportSec === 'chess') return `${subTop('棋局', howBtn('chess'))}${chessHubHtml(d)}`;
  return lobbyHtml(d);
}
function inSubPage() { return (tab === 'sport' && !!sportSec) || (tab === 'shop' && !!shopSec) || (tab === 'tasks' && !!taskSec) || (tab === 'study' && !!studySecNow() && S.mathOn()) || HOME_SUB.has(tab); } // 收藏、档案、成就是花园的二级页：没有顶栏，只有返回条
// 子页面的返回：点「返回」或安卓返回键（popstate 里调 subBack）
let subBack = null;
function openWorld(key) {
  setWorld(key);
  advWorld = key;
  subBack = leaveWorld;
  history.pushState({ ggSub: true }, '');
  sfx.tap();
  render();
  window.scrollTo({ top: 0 });
  // 竖屏的关卡路线比一屏长：滚到「下一关」那里
  if (!wide.matches) setTimeout(() => document.querySelector('.wn.next')?.scrollIntoView({ block: 'center' }), 60);
}
function leaveWorld() {
  if (advWorld) { advWorld = null; subBack = leaveWorld; } else { sportSec = ''; subBack = null; } // 世界地图 → 冒险 → 大厅
  render();
  window.scrollTo({ top: 0 });
}

// ---------- 今天要做（2026-12-02，2.30 起和花园那一条叫一个名字，以前叫「今日清单」）：花园上一个入口，点开是二级页：今天要做的事 + 今天还能玩的 ----------
function todayLists(d) {
  const planKeys = d.todayPlan?.keys || [];
  const doneKey = (k) => d.todayEarnings.some((e) => e.key === k);
  const todo = [];
  if (!d.todayPlan) todo.push({ ic: uiIcon('target', 24), name: '选今天的 3 件事', val: `全做完多给 ${PLAN_BONUS} 阳光`, attrs: 'data-act="plan"' });
  else planKeys.forEach((k) => { const t = S.findTask(k); if (t) todo.push({ ic: taskIcon(t, 24), name: t.label, val: doneKey(k) ? '✓ 做完了' : '今日计划', done: doneKey(k), attrs: 'data-go="tasks:today"' }); });
  const hw = S.findTask('hw_all');
  if (hw && S.isTaskEnabled(hw) && !planKeys.includes('hw_all')) todo.push({ ic: taskIcon(hw, 24), name: hw.label, val: d.gateOpen ? '✓ 做完了' : '写完游戏时间全开', done: d.gateOpen, attrs: 'data-go="tasks:study"' });
  const sp = d.surpriseKey && S.findTask(d.surpriseKey);
  if (sp && !planKeys.includes(sp.key)) { const ok = d.periodCount(sp) >= sp.max; todo.push({ ic: uiIcon('gift', 24), name: sp.label, val: ok ? '✓ 做完了' : '今日惊喜 · 阳光 ×2', done: ok, attrs: 'data-go="tasks:today"' }); }
  const fk = S.focusTask(); const ft = fk && !d.graduated.has(fk) && !planKeys.includes(fk) && S.findTask(fk);
  if (ft) { const ok = d.periodCount(ft) >= ft.max; todo.push({ ic: uiIcon('target', 24), name: ft.label, val: ok ? '✓ 做完了' : '本周主攻 · 阳光翻倍', done: ok, attrs: 'data-go="tasks:today"' }); }
  if (S.mathOn()) todo.push({ ic: uiIcon('book', 24), name: '今日复习', val: d.math.reviewToday ? '✓ 做完了' : `${LESSON.reviewN} 题 · 拿灵感`, done: d.math.reviewToday, attrs: 'data-go="study"' });
  const expLeft = Math.max(0, EXPEDITION.perDay - d.expToday); const boss = d.boss;
  const game = (k, ic, name, attrs) => { if (!shown(k, d)) return null; const p = playState(k, d); return { ic, name, val: p.text, done: !!p.done, attrs: p.ok || p.done ? attrs : `data-go="${p.quick || p.go}"` }; };
  const play = [
    game('battle', uiIcon('sword', 24), '每日对战', 'data-act="battle"'),
    game('dg', artIcon('ui_key_study', 'key', 24), '地下城', 'data-sportsec="dg"'),
    game('chess', '<img class="ui-ic" src="/sprites/chess/rank_1.webp" width="24" height="24" alt="" draggable="false">', '棋局', 'data-sportsec="chess"'),
    game('adv', uiIcon('map', 24), '冒险', 'data-sportsec="adv"'),
    { ic: uiIcon('zombie', 24), name: '本周 Boss', val: !boss ? '去挑一个' : boss.defeated ? '打倒啦' : `还剩 ${Math.round(((boss.total - boss.done) / boss.total) * 100)}% 血`, done: boss?.defeated, attrs: boss ? 'data-bm="bossinfo"' : 'data-act="boss"' },
    { ic: uiIcon('compass', 24), name: '派遣打工', val: !expLeft ? '今天派完了' : S.expGate(d) ? `还能派 ${expLeft} 次` : '还差课堂一组', done: !expLeft, attrs: 'data-act="expedition"' },
    { ic: uiIcon('book', 24), name: '课堂', val: d.math.leftToday ? `还有 ${d.math.leftToday} 组有奖励` : '奖励领完了，还能多练', done: !d.math.leftToday, attrs: 'data-go="study"' },
  ].filter(Boolean);
  return { todo, play };
}
export function openToday() {
  const row = (x) => `<button class="td-row ${x.done ? 'done' : ''}" ${x.attrs}><span class="td-ic">${x.ic}</span><b>${esc(x.name)}</b><small>${x.val}</small><em>›</em></button>`;
  let pg = null;
  pg = openPage('今天要做', () => {
    const { todo, play } = todayLists(S.derive());
    // 2026-12-04 第 14 轮：两块木头标题牌分开「要做」「能玩」，做完的排到最后
    const sorted = (xs) => [...xs.filter((x) => !x.done), ...xs.filter((x) => x.done)];
    const head = (k, t, sub) => `<div class="td-head ${k}"><img class="td-head-bg" src="/sprites/ui/td_head_${k}.webp" alt="" draggable="false"><b>${t}</b>${sub ? `<small>${sub}</small>` : ''}</div>`;
    const left = todo.filter((x) => !x.done).length;
    return `${head('todo', '今天要做', left ? `还有 ${left} 件` : '都做完啦')}
      <div class="td-list todo">${todo.length ? sorted(todo).map(row).join('') : `<div class="td-empty">${emptySprout(64)}去任务页挑几件吧</div>`}</div>
      ${head('play', '今天能玩', '')}
      <div class="td-list play">${sorted(play).map(row).join('')}</div>`;
  }, (b) => {
    // 这几种 openPage 自己不认：先关掉清单再去
    if (b.dataset.sportsec) { pg.m.close(); go('sport', b.dataset.sportsec); return true; }
    if (b.dataset.bm) { pg.m.close(); onBaseBuilding(b.dataset.bm); return true; }
    if (b.dataset.act === 'expedition') { pg.m.close(); openExpeditions(); return true; }
    return false;
  });
}

// 今天动一动（12-24）：放在运动这一类的最上面，三张卡里的小园丁循环做动作；今天做满了就换成庆祝
function sportMoveHtml(d) {
  const totals = { jack: d.jackTotal, squat: d.squatTotal };
  const sun = Object.values(d.todaySportSun).reduce((a, b) => a + b, 0) + d.todayEarnings.filter((e) => e.type === 'exercise').reduce((a, e) => a + (e.sun || 0), 0);
  return `<div class="sp-move">
    <div class="sp-bn"><img class="sp-bn-i" data-fill="cover" src="/sprites/adventure/train_banner.webp" alt="" draggable="false"><div class="sp-bn-t"><b>今天动一动</b><span>今天运动赚到 ${sunSvg(18)} ${sun}</span></div></div>
    <div class="sp-ex3s">${Object.values(EXERCISES).map((ex) => {
      const n = d.todayCount(ex.key); const full = n >= ex.max; const tier = exerciseTier(ex.key, totals);
      return `<div class="sp-ex3 ${full ? 'full' : ''}">
        <span class="sp-ex3-p">${full ? moodHtml(2, S.genderOf()) : poseHtml(ex.counter || ex.key, S.genderOf())}${ex.key === 'mini' ? '<img class="sp-ex3-c" src="/sprites/adventure/clock_wake.webp" alt="" draggable="false">' : ''}${full ? `<i class="sp-ex3-ok">${uiIcon('check', 22)}</i>` : ''}</span>
        <b>${ex.key === 'mini' ? '起来动' : ex.label.replace('关卡', '')}</b>
        <span class="sp-ex3-m">${tier.reps} 次 ${sunSvg(14)}+${tier.sun}</span>
        <button class="btn ${full ? 'ghost' : ''} sp-go" data-ex="${ex.key}">${full ? '再练' : '开始'}</button>
        ${tier.next ? `<span class="sp-ex3-bar"><i style="width:${Math.round((1 - tier.next / tier.upTo) * 100)}%"></i></span><small>再 ${tier.next} 次升级</small>` : `<small>今天 ${Math.min(n, ex.max)}/${ex.max} 次</small>`}
      </div>`;
    }).join('')}</div>
  </div>`;
}
function sportLogHtml(d) {
  return `<div class="sp-page">
    <div class="ui-sec">${uiIcon('notebook', 26)}<b>运动打卡</b><span class="muted">按距离或时长拿阳光</span></div>
    <div class="sp-grid">${SPORTS.map((sp) => {
      const total = d.sportTotals[sp.key] || 0;
      const pb = d.sportPB[sp.key] || 0;
      const full = (d.todaySportSun[sp.key] || 0) >= sp.cap;
      const rule = `每 ${sp.rate >= 1 ? 1 : Math.round(1 / sp.rate)} ${sp.unit} ${sunSvg(13)}${sp.rate >= 1 ? sp.rate : 1}`;
      return `<button class="sp-tile ${total ? 'has' : ''} ${full ? 'full' : ''}" data-sport="${sp.key}">
        ${pb ? `<span class="sp-pb" title="最好 ${fmtAmount(pb)} ${sp.unit}">${uiIcon('trophy', 16)}</span>` : ''}
        <span class="sp-ic">${gameIcon(`sport_${sp.key}`, sp.icon, 48)}</span>
        <b>${sp.name}</b>
        <small>${full ? '今天阳光已满' : total ? `累计 ${fmtAmount(total)} ${sp.unit}` : rule}</small>
      </button>`;
    }).join('')}</div>
  </div>`;
}

// ---------- 页面：商店 ----------

function rewardIcon(r, size = 56) {
  if (rewardImgUrl(r)) return gameIcon(`reward_${r.key}`, r.icon, size);
  return r?.ico ? uiIcon(r.ico, size) : `<span class="emoji-ic" style="font-size:${Math.round(size * 0.8)}px">${r?.icon || '🎁'}</span>`;
}

// 攒钱目标：进度条（首页、商店顶部共用）
function goalHtml(small = false) {
  const g = S.goal();
  if (!g) return '';
  const days = Math.ceil(g.left / 120);
  const tag = small ? 'button' : 'div'; // 首页那张点一下去商店
  return `<${tag} class="goal-card ${small ? 'small' : ''} ${g.left ? '' : 'done'}" ${small ? 'data-shopsec="reward"' : ''}>
    <div class="gl-ic">${rewardIcon(g.reward, small ? 40 : 52)}</div>
    <div class="gl-main"><div class="gl-top"><b>我的目标：${esc(g.reward.label)}</b></div>
      <div class="bar"><i style="width:${Math.round(g.ratio * 100)}%"></i></div>
      <div class="gl-sub">${g.left ? `${sunSvg(14)} ${g.have} / ${g.price} · 还差 <b>${g.left}</b>${days > 1 ? `，大约 ${days} 天` : ''}` : '攒够了！可以兑换啦'}</div></div>
    ${small ? '' : `<button class="btn small ghost" data-goal="">取消目标</button>`}
  </${tag}>`;
}

function rewardsHtml(d) {
  const s = S.settings();
  const left = d.minutesLeft;
  const rewards = S.activeRewards();
  const goalKey = S.profile()?.goal;
  const card = (r) => {
    const price = S.rewardPrice(r);
    const enough = d.balance >= price;
    const can = enough;
    const cat = REWARD_CATS[r.cat || 'toy'];
    const tier = rewardTier(price);
    const pool = S.canPool(r) ? d.pools[r.key] : null;
    const pooled = pool?.total || 0;
    const isGoal = goalKey === r.key;
    const poolHtml = S.canPool(r) ? `<div class="sc-pool">
        <div class="bar thin family"><i style="width:${Math.min(100, Math.round((pooled / price) * 100))}%"></i></div>
        <div class="sc-hint">已凑 ${pooled}/${price}${pool ? `：${Object.entries(pool.byKid).map(([k, v]) => `${esc(S.kidName(k))} ${v}`).join('、')}` : ''}</div>
      </div>` : '';
    const mine = pool?.pledges.filter((p) => p.kid === d.kid) || [];
    const buttons = pooled >= price && S.canPool(r)
      ? `<button class="btn small sun" data-fbuy="${r.key}">一起兑换</button>`
      : S.canPool(r)
        // 合买卡：「出一份」是主按钮；「自己兑换」「取回」放到下面一行小字，免得三个按钮挤在一起
        ? `<button class="btn small ${d.balance > 0 ? '' : 'ghost'}" data-pledge="${r.key}" ${d.balance > 0 ? '' : 'disabled'}>🤝 出一份</button>`
        : `<button class="btn small ${can ? 'sun' : 'ghost'}" data-reward="${r.key}" ${can ? '' : 'disabled'}>兑换</button>`;
    const links = S.canPool(r) && !(pooled >= price)
      ? [can ? `<button class="sc-link" data-reward="${r.key}">自己兑换</button>` : '', mine.length ? `<button class="sc-link" data-unpledge="${mine[mine.length - 1].id}">取回我出的 ${mine[mine.length - 1].sun}</button>` : ''].filter(Boolean).join('<i>·</i>')
      : '';
    return `
      <div class="shop-card tier-${tier.key} ${can ? 'can' : ''} ${isGoal ? 'is-goal' : ''}"><i class="sc-frame ${SHOP_FRAME[tier.key] || 'sf-wood'}"></i>
        <button class="sc-goal ${isGoal ? 'on' : ''}" data-goal="${isGoal ? '' : r.key}" aria-label="${isGoal ? '取消目标' : '我想要'}">${isGoal ? uiIcon('star', 30) : starImg(30, true)}</button>
        <div class="sc-icon">${rewardIcon(r)}</div>
        <div class="sc-name">${esc(r.label)}</div>
        ${cat ? `<div class="sc-cat">${gameIcon(`rcat_${r.cat || 'toy'}`, cat.icon, 18)} ${esc(cat.name)}</div>` : ''}
        ${r.hint ? `<div class="sc-hint">${esc(r.hint)}</div>` : ''}
        <div class="sc-price">${sunSvg(18)} ${price}</div>
        ${poolHtml || (enough ? '' : `<div class="bar thin"><i style="width:${Math.min(100, Math.round((d.balance / price) * 100))}%"></i></div><div class="sc-hint">还差 ${price - d.balance}</div>`)}
        <div class="sc-btns">${buttons}</div>
        ${links ? `<div class="sc-links">${links}</div>` : mine.length ? `<button class="sc-undo" data-unpledge="${mine[mine.length - 1].id}">取回我出的 ${mine[mine.length - 1].sun}</button>` : ''}
      </div>`;
  };
  // 奖励按价格分档筛选（以前按类别分，有的类别只有一件）；类别标在每张卡上
  const hasPool = rewards.some((r) => S.canPool(r));
  const filters = [['all', '全部'], ...REWARD_TIERS.map((t) => [t.key, t.name]), ...(hasPool ? [['family', '全家合买']] : [])];
  if (!filters.some(([k]) => k === shopCat)) shopCat = 'all';
  const shown = rewards.filter((r) => shopCat === 'all' || (shopCat === 'family' ? S.canPool(r) : rewardTier(S.rewardPrice(r)).key === shopCat))
    .sort((a, b) => (b.key === goalKey) - (a.key === goalKey) || (S.rewardPrice(a) - S.rewardPrice(b)));
  // 换游戏时间：放在奖励里当一张普通的卡（不放在页面最上面），点开再选分钟
  const gameCard = shopCat === 'all' || shopCat === 'small' ? `
      <div class="shop-card tier-small game-card ${left > 0 && d.balance >= 10 * s.rate ? 'can' : ''}"><i class="sc-frame sf-wood"></i>
        <div class="sc-icon">${gameIcon('rcat_game', '🎮', 56)}</div>
        <div class="sc-name">换游戏时间</div>
        <div class="sc-cat">${left > 0 ? `今天还能换 ${left} 分钟` : '今天的游戏时间换完了'}</div>
        <div class="sc-price">${sunSvg(18)} ${s.rate} <small>/ 分钟</small></div>
        <div class="sc-btns"><button class="btn small ${left > 0 && d.balance >= 10 * s.rate ? 'sun' : 'ghost'}" data-act="gametime" ${left > 0 ? '' : 'disabled'}>选分钟</button></div>
      </div>` : '';
  return `${goalHtml()}
      <div class="chip-row fit pills">${filters.map(([k, l]) => `<button data-shopcat="${k}" class="${shopCat === k ? 'on' : ''}">${pill3(shopCat === k ? 'green' : 'cream')}${l}</button>`).join('')}</div>
      <div class="shop-grid">${shown.map(card).join('')}${gameCard}</div>`;
}
const shopZombie = (d) => `${d.zombieCut ? `<div class="z-ribbon">${zombieSvg(d.badZombies[0].key, 40)}
      <span><b>草坪上还有 ${d.badZombies.length} 只捣蛋虫</b>${d.zombieCut ? ` · 今天游戏少 ${d.zombieCut} 分钟` : ''}</span>
      <button class="btn small" data-bm="garden">去赶走</button></div>` : ''}`;

// ---------- 商店大厅（2026-12-25）：一屏六张海报，点进去各是一页；左上角返回大厅 ----------
// 海报 /sprites/shop/hall_<名字>.webp，scripts/shop-hall.py 出
const SHOP_SEC = { reward: ['换奖励', rewardsHtml], coupon: ['券包', couponsHtml], wish: ['心愿', wishesHtml], skin: ['皮肤', skinShopHtml] };
function shopView() {
  const d = S.derive();
  const sec = SHOP_SEC[shopSec];
  if (sec) return `${subTop(shopSec === 'skin' && skinTheme ? skinThemes()[skinTheme]?.name || '家里做的' : sec[0], `<i class="sp-star">${sunSvg(18)}${d.balance}</i>`)}${shopSec === 'coupon' ? '' : shopZombie(d)}${sec[1](d)}`;
  const pg = d.piggy; const g = S.goal(); const wait = d.couponsWaiting.length;
  const can = S.activeRewards().filter((r) => S.rewardPrice(r) <= d.balance).length;
  const p = (k, cls, sub, tag) => posterHtml(cls, `hall1/shop_${k}${k === 'skin' ? '_v2' : ''}`, `data-shopsec="${k}"`, SHOP_SEC[k][0], sub, tag);
  return `${shopZombie(d)}<div class="lb sp5">
    ${p('reward', 'lb-battle hl-reward', g ? `${esc(g.reward.label)} · ${g.left ? `还差 ${g.left}` : '攒够啦'}` : '用阳光换想要的', can ? `${uiIcon('gift', 18)}${can} 样换得起` : '')}
    ${posterHtml('hl-in hl-wide hl-bank', 'shop/hall_bank', 'data-bank="1"', '阳光银行', pg.ripe ? '花长好了，快来收' : pg.total ? `存着 ${pg.total}，长出 ${pg.interest}` : '存着会长大，还能换零花钱', pg.ripe || pg.ready ? `${sunSvg(16)}${pg.ripe ? `${pg.ripe} 盆能收了` : `+${pg.ready}`}` : d.purse ? `零花钱 ${d.purse} 元` : '')}
    ${p('coupon', 'hl-in', wait ? '等爸爸妈妈兑现' : '换到的都在这里', wait ? `${uiIcon('ticket', 18)}${wait} 张` : '')}
    ${p('wish', 'hl-out', d.openWishes.length ? `许了 ${d.openWishes.length} 个` : '想要什么，写下来')}
    ${p('skin', 'hl-in hl-wide hl-stage', S.oldSkins(d).length ? '旧衣服能换新的' : `有 ${S.skinCount(d)[0]} 件，一共 ${S.skinCount(d)[1]} 件`)}
  </div>`;
}
function studyBack() { setStudySec(''); subBack = null; render(); window.scrollTo({ top: 0 }); }
function openSkinTheme(k) { skinTheme = k; subBack = shopBack; history.pushState({ ggSub: true }, ''); sfx.tap(); render(); window.scrollTo({ top: 0 }); }
function shopBack() { if (shopSec === 'skin' && skinTheme) { skinTheme = ''; subBack = shopBack; render(); window.scrollTo({ top: 0 }); return; } shopSec = ''; subBack = null; render(); window.scrollTo({ top: 0 }); }

// ---------- 阳光银行（12-26，存钱罐 + 零花钱）：页面在分包 cls/bank-page.js ----------
let BANKM = null;
const openBankPage = (first) => withLoad('bank', () => require.async('../cls/lib/bank-page.js').then((x) => (BANKM = x)), { imgs: () => BANKM.bankImgs(), open: () => BANKM.openBank(first, render) }).catch(() => null);

// 我的兑换券：等兑现的在上面，兑现过的在下面
// 第 13 轮：券是 3 段图拼的（左边券根、中间拉伸、右边撕口）；兑现过的盖圆印章；顶上一块木牌写两种各几张
function couponsHtml(d) {
  const ticket = (c) => {
    const r = S.rewardList().find((x) => x.key === c.key);
    const waitDays = S.daysBetween(c.day, d.day);
    const tag = c.delivered ? `<span class="cpn-stamp"><img src="/sprites/hall1/stamp.webp" alt=""><b>已兑现</b></span>`
      : `<span class="cpn-wait ${waitDays >= 3 ? 'long' : ''}"><img src="/sprites/hall1/wait.webp" alt="">${waitDays >= 3 ? `等了 ${waitDays} 天` : '等兑现'}</span>`;
    return `<div class="cpn ${c.delivered ? 'used' : ''}">
      <img class="cpn-l" src="/sprites/shop/coupon_l.webp" alt="" data-fill><img class="cpn-m" src="/sprites/shop/coupon_m.webp" alt="" data-fill><img class="cpn-r" src="/sprites/shop/coupon_r.webp" alt="" data-fill>
      <span class="cpn-ic">${rewardIcon(r, 40)}</span>
      <span class="cpn-main"><b>${esc(c.label)}</b>
        <small>${Number(c.day.slice(5, 7))}月${Number(c.day.slice(8, 10))}日兑换${c.family ? ` · ${Object.keys(c.parts).map((k) => esc(S.kidName(k))).join('和')}一起` : ''}${c.wish ? ' · 心愿' : ''}</small></span>
      ${tag}
    </div>`;
  };
  const wait = d.couponsWaiting;
  const usedAll = d.coupons.filter((c) => c.delivered);
  const used = usedAll.slice(0, 10);
  if (!d.coupons.length) return `<div class="cpn-done empty"><img src="/sprites/shop/coupon_done.webp" alt=""><b>还没有兑换券</b><small>用阳光换到的东西，会变成一张券</small><button class="btn small" data-shopsec="reward">去换奖励</button></div>`;
  return `
    <div class="cpn-head"><img class="cpn-head-bg" src="/sprites/hall1/coupon_shelf.webp" alt="" draggable="false">
      <b class="cpn-n n1">${wait.length}</b><b class="cpn-n n2">${usedAll.length}</b></div>
    <div class="cpn-head-lbl"><span class="l1">等兑现</span><span class="l2">已兑现</span></div>
    ${wait.length ? `<div class="h2">等爸爸妈妈兑现</div><div class="cpn-list">${wait.map(ticket).join('')}</div>
      <div class="muted" style="margin-top:6px">爸爸妈妈兑现后，这里会盖章</div>`
      : `<div class="cpn-done"><img src="/sprites/shop/coupon_done.webp" alt=""><b>兑换的奖励都兑现啦！</b></div>`}
    ${used.length ? `<div class="h2" style="margin-top:16px">已兑现</div><div class="cpn-list">${used.map(ticket).join('')}</div>` : ''}`;
}

// ---------- 皮肤商店 ----------

// ---------- 皮肤大厅（2026-12-26）：一个主题一张海报，点进去一页全是它的；旧皮肤下架，买过的一件换一件 ----------
// 海报 /sprites/skins/theme_<主题>.webp：前六张 ship-skin3.py posters 出（除了西游，2027-01-01 重画成 theme2_<主题>，ship-skin0101.py），植物专属的 18 张 skin-posters.py 出（弹弓小豆那几株换了新样子的五张是 theme3_<主题>）
const POSTER2 = new Set(['dino', 'magic', 'mech', 'sea', 'swat']); const POSTER3 = new Set(['starship', 'goldmayor', 'timekeeper', 'cloudhammer', 'glacierbeast']); const themePic = (t) => `skins/theme${POSTER2.has(t) ? 2 : POSTER3.has(t) ? 3 : ''}_${t}`;
// 12-27 植物专属的（cls/wardrobe.js）也平铺在这里，和前六个主题同一种页面，别再单独做入口和弹框
const skinThemes = () => { const o = { ...SKIN_THEMES }; for (const s of S.wardrobe.values()) o[s.themeDef.key] ||= s.themeDef; return o; };
const SKIN_SH = { west: '150, 40, 60', dino: '6, 84, 58', mech: '10, 60, 130', swat: '120, 74, 10', sea: '8, 60, 130', magic: '30, 14, 90' }; // 标题那一角压深用的颜色
// 皮肤卡、试穿用哪株植物来展示：出战植物能穿就用它，不然用主人 / 豌豆
const skinPlant = (key) => { const mp = mainPlant(); return canWear(key, mp) ? mp : SKIN_OWNER[key] || 'pea'; };
const skinsIn = (t) => (SKIN_THEMES[t] || t === 'own' ? S.skinList().filter((sk) => (t === 'own' ? sk.custom : sk.theme === t)) : [...S.wardrobe.values()].filter((sk) => sk.themeDef.key === t));

function skinShopHtml(d) {
  if (skinTheme) return skinThemeHtml(d);
  if (!S.wardrobe.size) S.loadWardrobe().then(render, () => {}); // 启动时没下到的，进来再试一次
  const old = S.oldSkins(d).length; const mine = skinsIn('own');
  return `${old ? `<div class="sw-old">${uiIcon('shirt', 34)}<span><b>你有 ${old} 件旧衣服</b><small>一件换一件新的，不花阳光</small></span></div>` : ''}
    <div class="lb sw-hall">${Object.entries(skinThemes()).map(([t, x]) => {
      const l = skinsIn(t); const n = l.filter((sk) => d.skinsOwned.has(sk.key)).length;
      return l.length ? posterHtml('sw-p', themePic(t), `data-skintheme="${t}" style="--sh: ${x.sh || SKIN_SH[t]}"`, x.name, x.skill, n ? `${n === l.length ? '集齐了' : `有 ${n} 件`}` : '') : '';
    }).join('')}</div>
    ${mine.length ? `<button class="btn block ghost" data-skintheme="own">${uiIcon('shirt', 20)} 家里做的皮肤 ${mine.length} 件</button>` : ''}`;
}

function skinThemeHtml(d) {
  const x = skinThemes()[skinTheme]; const l = skinsIn(skinTheme);
  const set = l.filter((sk) => !sk.limited); const n = set.filter((sk) => d.skinsOwned.has(sk.key)).length; const lim = l.filter((sk) => sk.limited).map((sk) => `「${sk.name}」`).join(''); // 限定的不算进称号
  return `<div class="sw-pg">${x ? `<div class="mn-top sw-top"><img class="lb-bg" data-fill="cover" src="/sprites/${themePic(skinTheme)}.webp" alt="" draggable="false">
      <span class="sw-sk"><img src="/sprites/${x.key ? `battle/fx_${skinTheme}_shot` : `skins/badge_${skinTheme}`}.webp" alt="" draggable="false"><span><b>${x.skill}</b><small>${x.short}</small></span></span></div>` : ''}
    <div><div class="sw-grid">${l.map((sk) => skinCell(sk, d)).join('')}</div>
    ${x ? `<p class="mn-tip">${n === set.length ? `集齐了，称号「${x.title}」是你的了` : `集齐 ${set.length} 件，得称号「${x.title}」，现在 ${n} 件${lim ? `（${lim}不算）` : ''}`}</p>` : ''}</div></div>`;
}

// 一件：点图去试穿；底下一个按钮——买得起直接买，有旧衣服就换，差阳光、没解锁的带去能看清楚的那一页
function skinCell(sk, d) {
  const owned = d.skinsOwned.has(sk.key); const lock = owned ? null : S.skinOwnerLocked(sk.key, d); const rq = RQ[sk.rarity] || 'N';
  const on = owned && S.skinWearer(sk.key);
  const btn = owned ? artBtn('cream', on ? '穿着' : '去穿上', `data-wearskin="${sk.key}"`)
    : lock ? artBtn('cream', `${uiIcon('lock', 16)}先解锁`, `data-skinowner="${lock}"`)
      : sk.gift ? (S.skinGames(sk.plant, d) < 30 ? artBtn('cream', `出战 ${S.skinGames(sk.plant, d)}/30`, `data-wearskin="${sk.key}"`) : artBtn('green', '领取', `data-buyskin="${sk.key}"`))
      : S.oldSkins(d).length ? artBtn('green', '用旧的换', `data-buyskin="${sk.key}"`)
        : artBtn(sk.price > d.balance ? 'cream' : 'yellow', `${sunSvg(18)}${sk.price}`, sk.price > d.balance ? `data-wearskin="${sk.key}"` : `data-buyskin="${sk.key}"`);
  return `<div class="sw-c"><button class="sw-a ck rq-${rq}" data-wearskin="${sk.key}">${cardFace(rq, skinPreview(sk.key, 84, skinPlant(sk.key)), sk.name, owned ? '<img class="sw-ok" src="/sprites/ui/lv_check_v2.webp" alt="有了" draggable="false">' : '', null, true, sk.group ? sk.key : sk.theme)}</button>${btn}</div>`;
}

// 用旧的换：挑一件旧的交出去；不想换也能花阳光买
function swapBox(sk, plant, old) {
  return new Promise((resolve) => {
    const d = S.derive(); let pick = (old.find((o) => !S.skinWearer(o.key)) || old[0]).key; let ans = false;
    const body = () => `<div class="bm-head"><h3>用哪件旧的换？</h3></div>
      <div class="sw-to">${skinPreview(sk.key, 96, plant)}<span><small>换来</small><b>${esc(sk.name)}</b></span></div>
      <div class="sw-from">${old.map((o) => { const w = S.skinWearer(o.key); return `<button class="sw-o ${pick === o.key ? 'sel' : ''}" data-from="${o.key}">${skinPreview(o.key, 62, w || skinPlant(o.key))}<b>${esc(o.name)}</b>${w ? '<small>穿着</small>' : ''}</button>`; }).join('')}</div>
      <div class="row even-btns modal-foot">${sk.price <= d.balance ? `<button class="btn ghost" data-a="sun">${sunSvg(18)}${sk.price} 买</button>` : ''}<button class="btn" data-a="swap">交出去，换！</button></div>`;
    const m = modal(body(), { close: true, className: 'sw-modal', onClose: () => resolve(ans) });
    m.el.addEventListener('click', (e) => {
      const b = e.target.closest('button'); if (!b) return;
      if (b.dataset.from) { sfx.tap(); pick = b.dataset.from; m.el.querySelectorAll('.sw-o').forEach((x) => x.classList.toggle('sel', x.dataset.from === pick)); return; }
      if (b.dataset.a) { ans = b.dataset.a === 'sun' ? 'sun' : pick; m.close(); }
    });
  });
}

export async function onBuySkin(key, plant = skinPlant(key)) {
  const sk = S.findSkin(key);
  if (!canWear(key, plant)) plant = skinPlant(key);
  const old = S.oldSkins(); const way = !sk.gift && old.length ? await swapBox(sk, plant, old) : 'sun';
  if (!way) return false;
  if (!sk.gift && way === 'sun' && !await spendBox({ name: sk.name, art: skinPreview(key, 120, plant), price: sk.price, tags: skinPerkTags(sk).join(''), note: `${sk.desc ? `${esc(sk.desc)}<br>` : ''}${wearIcons(key, 30) || '所有植物都能穿'}` })) return false;
  try { if (way === 'sun') S.buySkin(key); else S.swapSkin(key, way); } catch (err) { toast(`⚠️ ${esc(err.message)}`); return false; }
  sfx.coin();
  confetti(50);
  toast(`获得新皮肤「${esc(sk.name)}」！`, 'badge');
  return true;
}

// ---------- 心愿 ----------

// 心愿：上面一条「怎么用」三步；一个主按钮许愿（写着还能许几个）；下面每个心愿一张卡，写清楚现在到哪一步了
const WISH_IDEAS = ['周末去游乐场', '一套新的积木', '和爸爸去钓鱼', '周六吃一次汉堡'];
function wishesHtml(d) {
  // 被拒绝的心愿留 7 天让他看到原因，然后自动消失
  const declined = d.wishes.filter((w) => w.status === 'declined' && S.daysBetween(S.dayOf(w.decidedAt), d.day) < 7);
  const list = [...d.openWishes, ...declined].sort((a, b) => b.ts - a.ts);
  const slots = WISH_MAX - d.openWishes.length;
  const when = (day) => { const n = S.daysBetween(day, d.day); return n === 0 ? '今天' : n === 1 ? '昨天' : `${Number(day.slice(5, 7))}月${Number(day.slice(8))}日`; };
  // 心愿树（第 13 轮）：每个心愿是树上的一颗星，卡片左上别一颗同号的星星别针
  const pin = (w) => { const i = list.indexOf(w); return i < WISH_MAX ? `<span class="wsh-pin"><img src="/sprites/hall1/pin.webp" alt=""><em>${i + 1}</em></span>` : ''; };
  const card = (w) => {
    if (w.status === 'pending') {
      return `<div class="ui-card wsh pending">${pin(w)}<div class="wsh-top"><b>${esc(w.note)}</b><span class="tk-tag warn">等爸爸妈妈定价</span></div>
        <div class="wsh-sub">${when(w.day)}许的愿</div></div>`;
    }
    if (w.status === 'declined') {
      return `<div class="ui-card wsh declined">${pin(w)}<div class="wsh-top"><b>${esc(w.note)}</b><span class="tk-tag">这次不行</span></div>
        <div class="wh-bubble pa"><small>爸爸妈妈说</small>${esc(w.reason)}</div>
        <div class="wsh-sub">可以换一个心愿再试试</div></div>`;
    }
    const pct = Math.min(100, Math.round((d.balance / w.price) * 100));
    const enough = d.balance >= w.price;
    return `<div class="ui-card wsh priced ${enough ? 'can' : ''}">${pin(w)}<div class="wsh-top"><b>${esc(w.note)}</b><span class="wsh-price">${sunSvg(18)} ${w.price}</span></div>
      <div class="wsh-prog"><i><em style="width:${pct}%"></em></i><span>${enough ? '阳光够了！' : `还差 ${w.price - d.balance}`}</span></div>
      <button class="btn ${enough ? 'sun' : 'ghost'} block" data-buywish="${w.id}" ${!enough ? 'disabled' : ''}>${enough ? '兑换这个心愿' : '继续攒阳光'}</button></div>`;
  };
  const HOOKS = [[25.9, 37], [68.4, 27.5], [80.4, 62]]; // 树上的金钩（图的百分比）
  const star = (w, i) => {
    const kind = w.status === 'pending' ? 'wait' : w.status === 'priced' && d.balance >= w.price ? 'gold' : 'star';
    return `<span class="wsh-star ${kind}" style="left:${HOOKS[i][0]}%;top:${HOOKS[i][1]}%"><img src="/sprites/shop/wish_${kind === 'star' ? 'star' : `star_${kind}`}.webp" alt=""><em>${i + 1}</em></span>`;
  };
  return `<div class="wsh-page">
    <div class="wsh-tree"><div class="wsh-tree-in"><img class="wsh-tree-bg" src="/sprites/shop/wish_tree.webp" alt="" draggable="false">
      ${list.slice(0, WISH_MAX).map((w, i) => (w.status === 'declined' ? '' : star(w, i))).join('')}</div>
      <div class="wsh-steps-line"><span><em>1</em>写下心愿</span><i>›</i><span><em>2</em>爸妈定价</span><i>›</i><span><em>3</em>攒够就换</span></div>
    </div>
    <button class="btn block wsh-new" data-act="wish" ${slots > 0 ? '' : 'disabled'}>${slots > 0 ? `${uiIcon('star', 22)} 许个愿 · 还能许 ${slots} 个` : `心愿满了，先实现一个吧`}</button>
    ${list.length ? `<div class="wsh-list">${list.map(card).join('')}</div>`
      : `<div class="ui-card wsh-empty"><b>还没有心愿，想想有什么特别想要的？</b><span>点一个试试：</span>
        <div class="wsh-ideas">${WISH_IDEAS.map((t) => `<button data-wishidea="${esc(t)}">${esc(t)}</button>`).join('')}</div></div>`}
  </div>`;
}

function openWish(prefill = '') {
  const m = modal(`
    <div class="bm-head"><h3>我想要…</h3></div>
    <div class="muted">也可能这次不行，爸爸妈妈会告诉你原因。</div>
    <div class="field" style="margin-top:12px"><label for="w-note">我的心愿</label><input id="w-note" maxlength="30" value="${esc(prefill)}" placeholder="比如：周六去吃一次汉堡"></div>
    <div class="wsh-ideas small">${WISH_IDEAS.map((t) => `<button data-idea="${esc(t)}">${esc(t)}</button>`).join('')}</div>
    <div class="row even-btns" style="margin-top:14px"><button class="btn ghost" data-a="x">算了</button><button class="btn" data-a="ok">许愿</button></div>`,
  { dismissible: false });
  m.el.addEventListener('click', (e) => {
    const b = e.target.closest('button');
    if (!b) return;
    if (b.dataset.idea) { m.el.querySelector('#w-note').value = b.dataset.idea; sfx.tap(); return; }
    const a = b.dataset.a;
    if (a === 'x') m.close();
    if (a === 'ok') {
      try { S.makeWish(m.el.querySelector('#w-note').value.trim()); } catch (err) { toast(`⚠️ ${esc(err.message)}`); return; }
      m.close();
      sfx.sun();
      toast(`${uiIcon('star', 18)} 心愿已经交给爸爸妈妈了，定好价格会告诉你`);
    }
  });
}

async function onBuyWish(id) {
  const w = S.derive().wishes.find((x) => x.id === id);
  if (!w) return;
  const ok = await askPin({ title: `兑换心愿：${w.note}`, sub: `花费 ${w.price} 阳光` });
  if (ok !== true) return;
  try { S.buyWish(id); } catch (err) { toast(`⚠️ ${esc(err.message)}`); return; }
  sfx.win();
  toast(`🎁 心愿实现：${esc(w.note)}`, 'badge');
}

async function onHabit(key, btn) {
  try { S.completeHabit(key); } catch (err) { toast(`⚠️ ${esc(err.message)}`); return; }
  sfx.sun();
  flySun(btn, HABIT_SUN);
  toast(`${sunSvg(24)} +${HABIT_SUN}  好习惯继续保持！`);
}

// ---------- 页面：成就 ----------

const badgeOpen = {};
function badgesView() {
  const d = S.derive();
  const tiers = [['金', '金勋章'], ['银', '银勋章'], ['铜', '铜勋章']];
  const showcase = S.profile().showcase || [];
  const list = S.badgeList();
  const pct = (g) => Math.min(100, Math.round((g[0] / g[1]) * 100));
  const card = (b, i) => {
    const on = d.badges.includes(b.key);
    const g = !on && b.goal ? b.goal(d.stats) : null;
    return `<button class="medal-card tier-${b.tier} ${on ? 'got' : 'locked'}" data-badge="${b.key}" style="--d:${(i % 6) * 0.7}s">
      ${on ? '<span class="mc-rays"></span>' : ''}
      ${showcase.includes(b.key) ? `<span class="pin" title="在展示柜里">${uiIcon('star', 22)}</span>` : ''}
      <div class="mc-medal">${medalSvg(b, on, 74)}</div>
      <div class="bn"><span>${esc(b.name)}</span></div>
      ${g ? `<div class="mc-prog"><i class="mc-bar"><em style="width:${pct(g)}%"></em></i><span>${Math.min(g[0], g[1])} / ${g[1]}</span></div>`
        : `<div class="bd">${on ? '✓ 已获得' : esc(b.desc)}</div>`}
    </button>`;
  };
  // 最上面是展示柜（12-26 从档案页挪来），再是金银铜汇总，点一张跳到那一组
  const first = tiers.slice().reverse().find(([t]) => list.some((b) => b.tier === t && d.badges.includes(b.key)))?.[0] || '铜';
  return `
    <div class="sub-top bd-top">${TOP_BG}<button class="sub-back ic" data-badgeback aria-label="返回我的家">${uiIcon('back', 40)}</button><b>我的成就</b><span></span></div>
    ${showcaseHtml(showcase.map((k) => BADGES.find((b) => b.key === k)).filter(Boolean), first)}
    <div class="tier-sum">${tiers.map(([t, label]) => {
      const all = list.filter((b) => b.tier === t);
      const n = all.filter((b) => d.badges.includes(b.key)).length;
      return `<button class="ts tier-${t}" data-jumptier="${t}">${tierCoinSvg(t, 38)}<div><b>${label}</b><span>${n}<small>/${all.length}</small></span><i class="mc-bar"><em style="width:${all.length ? Math.round((n / all.length) * 100) : 0}%"></em></i></div></button>`;
    }).join('')}</div>
    ${tiers.slice().reverse().map(([t, label]) => {
      // 已获得的全部显示；没获得的按进度排序，默认只显示最接近的 6 枚，其余点开再看
      const all = list.filter((b) => b.tier === t);
      const got = all.filter((b) => d.badges.includes(b.key));
      const ratio = (b) => { const g = b.goal ? b.goal(d.stats) : [0, 1]; return g[0] / g[1]; };
      const rest = all.filter((b) => !d.badges.includes(b.key)).sort((a, b) => ratio(b) - ratio(a));
      const shownRest = badgeOpen[t] ? rest : rest.slice(0, 6);
      return `
      <div class="h2 tier-head tier-${t}" id="tier-${t}">${tierCoinSvg(t, 30)}${label} <span class="muted">${got.length}/${all.length}</span></div>
      <div class="medal-grid">${[...got, ...shownRest].map(card).join('')}</div>
      ${rest.length > shownRest.length ? `<button class="btn ghost block more-btn" data-more-badge="${t}">还有 ${rest.length - shownRest.length} 枚没拿到，点开看看 ▾</button>` : ''}`;
    }).join('')}`;
}

function openBadge(key) {
  const b = BADGES.find((x) => x.key === key);
  const draw = () => {
    const d = S.derive();
    const on = d.badges.includes(key);
    const g = b.goal ? b.goal(d.stats) : null;
    const show = S.profile().showcase || [];
    const inShow = show.includes(key);
    return `
      <div class="badge-detail tier-${b.tier}">
        <div class="bd-medal ${on ? 'spin' : ''}">${medalSvg(b, on, 150)}</div>
        <div class="big-name">${esc(b.name)}</div>
        <div class="chip tier-chip tier-${b.tier}">${b.tier}勋章</div>
        <div style="margin-top:8px">${esc(b.desc)}</div>
        ${g && !on ? `<div class="bar" style="margin:10px 0 4px"><i style="width:${Math.min(100, Math.round((g[0] / g[1]) * 100))}%"></i></div><div class="muted">${Math.min(g[0], g[1])} / ${g[1]}</div>` : ''}
        ${b.plant ? `<div class="row" style="justify-content:center;margin-top:8px">${plantSvg(b.plant, 48, !d.unlockedPlants.has(b.plant))}<span class="muted">奖励植物：${PLANTS[b.plant].name}</span></div>` : ''}
        <div class="row" style="justify-content:center;margin-top:16px">
          ${on ? `<button class="btn ${inShow ? 'ghost' : ''}" data-a="show">${inShow ? '从展示柜拿下' : `${starImg(18)} 放进展示柜`}</button>` : ''}
        </div>
      </div>`;
  };
  const m = modal(draw(), { close: true });
  m.el.addEventListener('click', (e) => {
    const a = e.target.closest('button')?.dataset.a;
    if (a === 'x') m.close();
    if (a === 'show') {
      let show = [...(S.profile().showcase || [])];
      if (show.includes(key)) show = show.filter((x) => x !== key);
      else { if (show.length >= 3) show.shift(); show.push(key); }
      S.setProfile({ showcase: show });
      sfx.tap();
      m.el.innerHTML = draw();
    }
  });
}

// ---------- 收藏卡 ----------


// 2026-12-09 卡牌改版（小样 garden-guard-polish/public/_mock/cards.html）：卡上只留 等级（左上圆章）、品质（右上徽章）、
// 星级（立绘下 5 颗星）、名字（底部名牌）、觉醒（觉醒立绘 + 身后按元素换色的光圈 + 紫金名牌）。技能条、◆、小宝石都去掉。
// 卡框用 cards/card_n～card_ur（和对战卡同一套），立绘窗口、星星、名牌按卡框图的比例摆
const GV_FRAME = { N: 'card_n', R: 'cq_r', SR: 'cq_sr', SSR: 'cq_ssr', UR: 'cq_ur' };
const AURA_EL = { fire: 'fire', ice: 'ice', earth: 'earth', light: 'light', poison: 'poison', thunder: 'thunder' };
// 卡面（2026-12-25 简化）：品质看卡框颜色，左上一个盾牌写等级，星星只画拿到的；没解锁的不放角标
const gvStars = (n) => (n ? `<span class="gv-stars">${'<img src="/sprites/icons/ui_star_gold.webp" alt="" draggable="false">'.repeat(n)}</span>` : '');
export function plantCard(k, d, { big = false } = {}) {
  const p = PLANTS[k];
  const owned = d.unlockedPlants.has(k);
  const active = d.activated.has(k);
  const t = RARITY_TAG[p.rarity] || 'N';
  const size = big ? 200 : 110;
  const frame = `<img class="gv-frame" src="/sprites/cards/${GV_FRAME[t]}.webp" alt="" draggable="false">`;
  const tag = big ? 'div' : 'button';
  if (!owned) {
    // 没获得：卡框变灰、立绘是剪影加锁；星星那一行换成进度（详情大卡不写进度，下面另有「怎么得到」）
    const pg = plantProgress(k, d);
    const prog = !big && pg.target ? `<span class="gv-prog"><i style="width:${Math.round((pg.cur / pg.target) * 100)}%"></i></span>` : `<span class="gv-hint">${esc(big ? '还没得到' : pg.short)}</span>`;
    return `<${tag} class="gv locked g-${t} ${big ? 'big' : ''}" ${big ? '' : `data-dexplant="${k}"`} aria-label="${esc(p.name)}，${p.rarity}，还没得到">${frame}
      <span class="gv-art">${plantSvg(k, size, true)}<span class="gv-lock">${uiIcon('lock', big ? 34 : 22)}</span></span>
      ${prog}<span class="gv-name">${esc(p.name)}</span></${tag}>`;
  }
  if (!active) {
    // 还没翻开：剪影 + 大问号，星星那一行写「点一下翻开」
    return `<button class="gv sealed g-${t}" data-activate="${k}" aria-label="翻开${esc(p.name)}">${frame}
      <span class="gv-art">${plantSvg(k, size, true)}<b class="gv-q">?</b></span>
      <span class="gv-hint tap">点一下翻开</span><span class="gv-name">${esc(p.name)}</span><span class="gv-shine"></span></button>`;
  }
  const lk = lookOf(k); // 穿着主题皮肤：卡面风景、名字一起换
  const lv = d.plantLevels[k] || 1;
  const st = d.stars[k] || 0;
  const awk = d.awakened.has(k);
  const el = AURA_EL[elementsOf(k).find((e) => e !== 'none')] || 'light';
  const sh = d.lab.shiny?.has(k); // 闪光版（实验室第三期）：身后一圈金光、身前闪光点
  const aura = awk ? `<img class="gv-aura el-${el}" src="/sprites/cards/aw_aura_${el}.webp" alt="" draggable="false">` : sh ? '<img class="gv-shaura" src="/sprites/lab/fx_shiny_aura.webp" alt="">' : '';
  return `<${tag} class="gv g-${t} ${awk ? 'awk' : ''} ${st ? '' : 's0'} ${big ? 'big' : ''}" ${big ? '' : `data-card="${k}"`} aria-label="${lk.th ? `${esc(lk.name)}，` : ''}${esc(p.name)}，${p.rarity}，${lv} 级，${st} 星${awk ? '，已觉醒' : ''}">${lk.th ? cardFrame(t, false, lk.th, 'gv-frame') : frame}
    <span class="gv-art">${aura}${plantSvg(k, size, false, lk.skin)}${sh ? '<img class="gv-shspark" src="/sprites/lab/fx_shiny_sparkles.webp" alt="">' : ''}</span>
    ${lvShield(t, lv)}
    ${awk ? '<img class="gv-awb" src="/sprites/cards/aw_badge.webp" alt="" draggable="false">' : ''}${gvStars(st)}<span class="gv-name">${awk ? '<img class="gv-plate" src="/sprites/cards/card_name_awaken.webp" alt="" draggable="false"><i>觉</i>' : ''}<em>${sh && big && !lk.th ? '闪光' : ''}${esc(lk.name)}</em></span>${big ? '<span class="gv-shine"></span>' : ''}</${tag}>`;
}


// ---------- 卡片页：整屏页面（不是弹框）。左上「返回」关掉；底部三个标签：介绍 / 升级 / 皮肤 ----------




// 皮肤穿上后的战斗效果：几个小标签（暴击 / 对战伤害 / 系列技能）
function skinPerkTags(sk) {
  const p = S.perkOfSkin(sk);
  if (p.theme) return [`<span class="skill">${esc(p.themeDef.skill)}：${esc(p.themeDef.short)}</span>`];
  return [
    p.crit ? `<span>${uiIcon('spark', 16)} 暴击 ${Math.round(p.crit * 100)}%</span>` : '',
    p.raid ? `<span>${uiIcon('sword', 16)} 对战伤害 +${p.raid * 10}%</span>` : '',
    p.skillDef ? `<span class="skill">${gameIcon(`sskill_${p.skill}`, p.skillDef.icon, 16)} ${esc(p.skillDef.name)}</span>` : '',
  ].filter(Boolean);
}



// 激活：翻牌动画 + 音效
function activateCard(k, el) {
  try { S.activateCard(k); } catch (err) { toast(`⚠️ ${esc(err.message)}`); return; }
  const p = PLANTS[k];
  if (p.rarity === '传说' || p.rarity === '限定') sfx.fusion(); else sfx.levelup();
  const m = modal(`
    <div class="reveal rarity-${p.rarity}">
      <div class="reveal-rays"></div>
      <div class="reveal-card">${plantCard(k, S.derive(), { big: true })}</div>
      <div class="big-name" style="margin-top:12px">${esc(p.name)}</div>
      <div class="rar-${p.rarity} reveal-rar" style="font-weight:900">${rarityTag(p.rarity, 'big')}</div>
      <div data-talk></div>
      <button class="btn block" data-a="ok" style="margin-top:14px">收下它！</button>
    </div>`, { dismissible: false, className: 'reveal-modal' });
  m.el.querySelector('[data-a="ok"]').onclick = () => m.close();
  // 翻开的一瞬间：卡片四周炸出星星；稀有的再撒彩带
  setTimeout(() => {
    const card = m.el.querySelector('.reveal-card');
    if (card) { const c0 = centerOf(card); burst(c0.x, c0.y, { n: 16, kind: 'star', spread: 160 }); }
    if (['史诗', '传说', '限定'].includes(p.rarity)) confetti(p.rarity === '史诗' ? 40 : 90);
  }, 420);
  // 12-13 新卡开口说出场台词（learn/lines.js）
  setTimeout(() => require.async('../learn/lib/lines.js').then((L) => { const t = L.talk(L.plantLine(k, 'in'), true); const box = m.el.querySelector('[data-talk]'); if (t && box) box.innerHTML = `<span class="talk-bub inline">${esc(t)}</span>`; }).catch(() => {}), 900);
}

// ---------- 页面：植物（卡册 + 融合实验室） ----------

let plantFilter = 'can';
let plantMode = ''; // 空的 = 收藏大厅（一间屋子）；cards 我的伙伴（代码注释里也叫卡册）、lab 实验室、zombie 图鉴
// 12-13：卡册按家族再分一行（家族就是对战里的打法：豌豆连射、坚果派兵守路、花辅助、蘑菇打一片、星星弹射，其余几类放「其他」）
const cardSt = { fam: 'all', el: 'all' }; // 卡册分类（famfilter.js，和对战选卡同一套）
// 一次只画一部分卡和配方，手机上不用滑八九屏；点「再看」加载更多
let cardLimit = 24;
let recipeLimit = 12;
let shopSec = ''; // '' 大厅 | reward 换奖励 | coupon 券包 | wish 心愿 | skin 皮肤
// 选了分类：把分类条滚到顶上，下面的任务第一屏就能看到（上面的计划板、惊喜卡有一屏高）
let shopCat = 'all';
let skinTheme = ''; // 皮肤大厅里打开的主题；'' 是全部海报，own 是家里做的

function fusionState(f, d) {
  if (d.unlockedPlants.has(f.result)) return 'owned';
  if (f.need.some((k) => !d.unlockedPlants.has(k))) return 'locked';
  if (Object.entries(f.cost).some(([k, n]) => (d.seeds[k] || 0) < n)) return 'poor';
  return 'can';
}

const homeBack = (title) => `<div class="sub-top home-sub">${TOP_BG}<button class="sub-back ic" data-homeback aria-label="返回花园">${uiIcon('back', 40)}</button><b>${title}</b><span></span></div>`;
function plantsView() {
  const sub = plantMode === 'lab' ? LABM?.labTitle() : null; // 实验室里的配方、秘境、双生、闪光也各是一页
  const title = sub || { cards: '我的伙伴', lab: '实验室', zombie: '怪物图鉴' }[plantMode] || '温室';
  return `<div class="sub-top home-sub">${TOP_BG}<button class="sub-back ic" data-plback aria-label="返回">${uiIcon('back', 40)}</button><b>${title}</b><span></span></div>${plantsBody()}`;
}
// 收藏的返回：实验室里的一页 → 实验室 → 大厅 → 花园（点返回、安卓返回键都走这里）
function plantsBack() {
  if (plantMode === 'lab' && LABM?.labTitle()) LABM.setLabSec('');
  else if (plantMode) plantMode = '';
  else { subBack = null; go('home'); return; }
  subBack = plantsBack; render(); window.scrollTo({ top: 0 });
}
function plantsEnter() { history.pushState({ ggSub: true }, ''); subBack = plantsBack; sfx.tap(); render(); window.scrollTo({ top: 0 }); }
// 大厅：一间屋子，里面三样东西点了就进去。物件和背景分开放，新图到了换同名图就行
function roomHtml(d, { got, all, newCards, canCount }) {
  const dex = zombieDex(d).filter((g) => g.key !== 'habit').flatMap((g) => g.items);
  const thing = (k, cls, src, name, sub, dot = '') => `<button class="rm-o ${cls}" data-pmode="${k}"><img src="/sprites/${src}.webp" alt="" draggable="false"><span class="rm-s"><b>${name}</b><small>${sub}</small>${dot}</span></button>`;
  return `<div class="rm"><img class="rm-bg" data-fill="cover" src="${roomBg()}" alt="" draggable="false">
    ${thing('cards', 'rm-cards', ROOM.cards, '我的伙伴', `${got} / ${all} 株`, newCards ? `<i class="num-dot" aria-label="${newCards} 张新卡">${newCards}</i>` : '')}
    ${thing('zombie', 'rm-dex', ROOM.dex, '怪物图鉴', `${dex.filter((x) => x.on).length} / ${dex.length} 只`)}
    ${thing('lab', 'rm-lab', ROOM.lab, '实验室', canCount ? `有 ${canCount} 个能融合` : '两株放一起，试新植物', canCount ? `<i class="num-dot green" aria-label="${canCount} 个能融合">${canCount}</i>` : '')}
  </div>`;
}
// 图是任务单 24（python3 scripts/ship-room.py 切）；横着的屏幕用宽的那张背景
const ROOM = { cards: 'room/cards', dex: 'room/dex_n', lab: 'room/lab' };
const roomBg = () => `/sprites/room/bg${window.innerWidth > window.innerHeight ? '_wide' : ''}.webp`;
window.addEventListener('resize', () => { const b = document.querySelector('.rm-bg'); const src = b?.closest('.lbr') ? roomBg().replace('room/', 'lab/room_') : roomBg(); if (b && b.getAttribute('src') !== src) b.setAttribute('src', src); });
function plantsBody() {
  const d = S.derive();
  const plants = Object.entries(PLANTS);
  const main = plants.filter(([, p]) => !p.gp); const got = main.filter(([k]) => d.unlockedPlants.has(k)).length; // 小游戏限定单独一类，不算进「几 / 几株」
  const list = FUSIONS.map((f) => ({ f, st: fusionState(f, d) }));
  const readyOf = (f) => Object.entries(f.cost).reduce((a, [k, n]) => a + Math.min(1, (d.seeds[k] || 0) / n), 0) / Object.keys(f.cost).length;
  const order = { can: 0, poor: 1, locked: 2, owned: 3 };
  const shown = list.filter((x) => plantFilter === 'all' || (plantFilter === 'can' ? x.st === 'can' || x.st === 'poor' : x.st === plantFilter))
    .sort((a, b) => order[a.st] - order[b.st] || readyOf(b.f) - readyOf(a.f));
  const canCount = list.filter((x) => x.st === 'can' && d.lab.known.has(x.f.result)).length; // 只算知道的配方（实验室 2026-12-01）
  const icon = (k, size = 56) => d.unlockedPlants.has(k) ? plantSvg(k, size) : plantSvg(k, size, true);
  // 配方完成度：种子够了多少（0~1），用来排序和画进度条
  const ready = (f) => {
    const parts = Object.entries(f.cost).map(([k, n]) => Math.min(1, (d.seeds[k] || 0) / n));
    return parts.reduce((a, b) => a + b, 0) / parts.length;
  };
  const slot = (k) => {
    const has = d.unlockedPlants.has(k);
    return `<div class="a-slot ${has ? '' : 'missing'}">${icon(k, 54)}<span>${has ? PLANTS[k].name : '？？？'}</span>${has ? '' : `<i class="a-lock">${uiIcon('lock', 18)}</i>`}</div>`;
  };
  const recipe = ({ f, st }) => {
    const rar = PLANTS[f.result].rarity;
    const pct = Math.round(ready(f) * 100);
    return `
    <div class="altar st-${st} rarity-${rar}">
      <div class="a-row">
        ${slot(f.need[0])}<b class="a-plus">+</b>${slot(f.need[1])}
        <div class="a-beam"><span></span></div>
        <div class="a-result">
          <div class="a-glow"></div>
          ${st === 'owned' ? plantSvg(f.result, 76) : plantSvg(f.result, 76, true)}
          <span>${st === 'owned' ? PLANTS[f.result].name : '？？？'}</span>
          <em class="rar-${rar}">${rar}</em>
        </div>
      </div>
      <div class="a-cost">${Object.entries(f.cost).map(([k, n]) => {
        const have = d.seeds[k] || 0;
        return `<div class="a-seed ${have >= n ? 'ok' : ''}">${seedSvg(k, 20)}<div class="a-bar"><i style="width:${Math.min(100, Math.round((have / n) * 100))}%"></i></div><b>${Math.min(have, n)}/${n}</b></div>`;
      }).join('')}</div>
      <div class="a-foot">
        ${st === 'owned' ? '<span class="a-tag owned">✓ 已拥有</span>'
          : st === 'can' ? `<button class="btn a-go" data-fuse="${f.result}">开始融合！</button>`
            : st === 'poor' ? `<span class="a-tag poor">种子已集齐 ${pct}%</span>` : `<span class="a-tag locked">${uiIcon('lock', 16)} 先拿到左边的植物</span>`}
      </div>
    </div>`;
  };
  const newCards = plants.filter(([k]) => d.unlockedPlants.has(k) && !d.activated.has(k)).length;
  // 12-25：收藏先进一间屋子（大厅），卡册、实验室、图鉴各开一页，不再在顶上切
  if (!plantMode) return roomHtml(d, { got, all: main.length, newCards, canCount });
  if (plantMode === 'zombie') return zombieDexHtml(d);
  if (plantMode === 'cards') {
    const order = { 传说: 0, 限定: 1, 史诗: 2, 稀有: 3, 普通: 4 };
    // 12-19：卡册顶上只留一行筛选：全部 + 常用的三类 + 「更多」（弹框里选全部分类）；不再分新卡 / 已激活 / 未获得（排序本来就是新卡、已有在前，没拿到的灰卡在后）
    const filtered = plants.filter(([k]) => famPass(k, cardSt));
    const famRow = famRowHtml(cardSt);
    filtered.sort(([a, pa], [b, pb]) => {
      const sa = d.activated.has(a) ? 1 : d.unlockedPlants.has(a) ? 0 : 2;
      const sb = d.activated.has(b) ? 1 : d.unlockedPlants.has(b) ? 0 : 2;
      return sa - sb || order[pa.rarity] - order[pb.rarity];
    });
    return `
      ${famRow}
      ${filtered.length ? `<div class="card-grid">${filtered.slice(0, cardLimit).map(([k]) => plantCard(k, d)).join('')}</div>` : cardSt.fam !== 'all' || cardSt.el !== 'all' ? famEmpty() : emptyLine('cards', '这里还没有卡', '做任务、闯关能拿到新植物')}
      ${filtered.length > cardLimit ? `<div class="more-btn more-auto" data-more="card">往下滑，还有 ${filtered.length - cardLimit} 张</div>` : ''}`;
  }
  if (!LABM) { loadLab().then((m) => m && waitImgs(['book', 'secret', 'duo', 'shiny'].map((k) => `/sprites/room/door_${k}.webp`), { ms: 4000 }).then(render)); return loadBlock('lab'); }
  return LABM.labHtml(d);
}

// ---------- 怪物图鉴：花园怪物 / 地下城·棋局怪物 / 冒险 Boss / 地下城 Boss / 每周 Boss / 坏习惯捣蛋虫，数据都从已有记录算出来 ----------
// 2026-12-01：加上公共怪物库（monsters.js）里地下城、爬塔、棋局、每日对战遇到过的怪
// 每日对战每一波出哪些怪物（battle.js 的 waveList），打到第几波就算见过哪些
const BATTLE_SEEN = [[1, 'normal'], [2, 'cone'], [3, 'pole'], [4, 'balloon'], [6, 'bucket'], [6, 'bat']];
function zombieDex(d) {
  const seenTypes = new Set(LEVELS.filter((l) => l.id in d.adv).flatMap((l) => l.waves.map(([t]) => t)));
  const bw = d.stats?.bestWave || Math.max(0, ...d.battles.map((b) => b.wave || 0));
  for (const [w, t] of BATTLE_SEEN) if (bw >= w) seenTypes.add(t);
  const md = d.monsterDex;
  const worldName = (l) => WORLDS.find((w) => w.key === l.world).name;
  const weeklyDown = {};
  for (const b of d.bosses) if (b.defeated) weeklyDown[b.look || b.key] = (weeklyDown[b.look || b.key] || 0) + 1;
  const all = d.testAll; // 测试模式领了体验包：图鉴全部点亮
  return [
    { key: 'adv', name: '花园怪物', items: BASE_Z.map((t) => {
      const first = LEVELS.find((l) => l.waves.some(([x]) => x === t));
      const on = all || seenTypes.has(t);
      return { id: `adv:${t}`, on, rar: ZOMBIE_RARITY[t], name: ZTYPES[t].name, art: (n) => ztypeSvg(t, n),
        sub: on ? (ZTYPES[t].weak ? `只怕${ZTYPES[t].weak.map((m) => MOVES[m].name).join('、')}` : '什么动作都怕') : `${worldName(first)} · 第 ${first.n} 关` };
    }) },
    // 12-24 困难、噩梦自己的怪和 Boss：地图的图到齐了才放进来（data.js 的 ADV_READY）
    ...[['hard', '困难怪物'], ['nm', '噩梦怪物']].map(([mk, name]) => ({ key: `adv_${mk}`, name, items: Object.entries(ADV2).filter(([k]) => k.startsWith(`${mk}_`) && ADV_READY.has(k)).flatMap(([k, a]) => {
      const lvs = LEVELS.filter((l) => l.world === k.slice(mk.length + 1)).map((l) => modeLevel(l, mk)); const book = d.advMode[mk]; const last = lvs[9]; const down = all || book[last.id] > 0;
      return [...a.z.split(' ').map((t) => {
        const on = all || lvs.some((l) => l.id in book && l.waves.some(([x]) => x === t)); const first = lvs.find((l) => l.waves.some(([x]) => x === t));
        return { id: `adv2:${k}:${t}`, on, rar: ZTYPES[t].weak ? '稀有' : '普通', name: ZTYPES[t].name, art: (n) => ztypeSvg(t, n), sub: on ? (ZTYPES[t].weak ? `只怕${MOVES[ZTYPES[t].weak[0]].name}` : '什么动作都怕') : `${a.name} · 第 ${first.n} 关` };
      }), { id: `boss2:${k}`, on: down, rar: '传说', name: a.bossName, art: (n) => ztypeSvg(a.boss, n), big: true, sub: down ? `${a.name} 第 10 关` : `通关 ${a.name} 第 10 关` }];
    }) })),
    // 12-13 怪物精修：地下城怪按主题排；每日对战每张图的「地头怪」单独一组；卡上写打倒几只，点开是分包里的大卡（learn/mobdex.js）
    ...[['mob', '地下城怪物', (m) => m.theme], ['local', '地头怪', (m) => m.map]].map(([key, name, pick]) => ({ key, name, items: Object.values(MOBS).filter(pick).map((m) => {
      const on = all || md.seen.has(m.key); const n = md.kills?.[m.key] || 0;
      const place = m.theme ? ownName(THEMES.find((t) => t.key === m.theme).name) : mapOf(m.map)?.name || '';
      return { id: `mob:${m.key}`, on, mob: true, rar: MOB_TRAIT_OF[m.key] ? (MOB_AFFIX_OF[m.key]?.length ? '史诗' : '稀有') : '普通', name: m.name,
        art: (sz) => `<img class="zombie-img" src="${ownArt(m.img)}" width="${sz}" height="${sz}" alt="" draggable="false">`,
        sub: on ? (n ? `打倒 ${n} 只` : `${place} · ${MOB_ARCH[m.arch]}`) : `去「${place}」能遇到` };
    }) })),
    { key: 'boss', name: '冒险 Boss', items: LEVELS.filter((l) => l.boss).map((l) => ({
      id: `boss:${l.id}`, on: all || d.adv[l.id] > 0, rar: ZOMBIE_RARITY[l.boss.look], name: l.boss.name, art: (n) => ztypeSvg(l.boss.look, n), big: true,
      sub: all || d.adv[l.id] > 0 ? `${worldName(l)} 第 ${l.n} 关` : `通关 ${worldName(l)} 第 ${l.n} 关`,
    })) },
    { key: 'dgboss', name: '地下城 Boss', items: Object.values(MOB_BOSSES).map((b) => {
      const on = all || md.bossSeen.has(b.key); const down = all || md.bossDown.has(b.key);
      return { id: `dgboss:${b.key}`, on, big: true, name: b.name, art: (n) => `<img class="zombie-img boss" src="${ownArt(b.img)}" width="${n}" height="${n}" alt="" draggable="false">`,
        sub: on ? b.themeName : `通关「${b.themeName}」` };
    }) },
    { key: 'week', name: '每周 Boss', items: BOSSES.flatMap((b) => (BOSS_VARIANTS[b.key] || []).map((v) => ({
      id: `week:${b.key}:${v.look}`, on: all || !!weeklyDown[v.look], rar: ZOMBIE_RARITY[b.key], name: v.name, art: (n) => bossSvg(b.key, n, v.look), big: true,
      sub: weeklyDown[v.look] ? `打倒 ${weeklyDown[v.look]} 次` : '还没打倒',
    }))) },
    { key: 'habit', name: '坏习惯捣蛋虫', items: ZOMBIES.map((z) => {
      const n = d.zombies.filter((x) => x.key === z.key && x.redeemedBy).length;
      return { id: `habit:${z.key}`, on: true, name: z.zombie, art: (sz) => zombieSvg(z.key, sz), sub: n ? `赶走了 ${n} 只` : '还没赶走过' };
    }) },
  ];
}

function zombieDexHtml(d) {
  const groups = zombieDex(d);
  const card = (it) => `<button class="zcard v2 ${it.on ? '' : 'unknown'} ${it.big ? 'boss' : ''} ${it.mob ? 'mob' : ''} rarity-${it.rar || 'none'}" data-zdex="${it.id}">
      ${it.rar ? rarityTag(it.rar, 'zc-rtag') : ''}
      <div class="zc-art">${it.art(it.big ? 84 : 68)}</div>
      <b>${it.on ? esc(it.name) : '？？？'}</b><span>${esc(it.sub)}</span>
    </button>`;
  const all = groups.filter((g) => g.key !== 'habit').flatMap((g) => g.items);
  const found = all.filter((x) => x.on).length;
  return `
    <div class="pg-head18 zdex"><img class="pg-head18-bg" data-fill="cover" src="/sprites/ui/zdex_head_n.webp" alt="" draggable="false"><b>发现进度</b><span>已发现 ${found} / ${all.length}</span>
      <div class="mp-bar v2 zd-bar"><img class="mp-trough" src="/sprites/ui/tg_track.webp" data-fill alt="" draggable="false"><span class="mp-in"><i style="width:${Math.round((found / all.length) * 100)}%"></i></span></div>
    </div>
    ${groups.filter((g) => g.items.length).map((g) => `
      <div class="h2 zdex-head">${esc(g.name)} <span class="muted">${g.key === 'habit' ? '' : `${g.items.filter((x) => x.on).length} / ${g.items.length}`}</span>${['mob', 'local', 'week', 'habit'].includes(g.key) ? `<button class="qh" data-zhelp="${g.key}" aria-label="说明"><img src="/sprites/ui/bt_q_btn_v2.webp" alt="" draggable="false"><b>?</b></button>` : ''}</div>
      <div class="zgrid">${g.items.map(card).join('')}</div>`).join('')}`;
}

// 12-13：详情页全部挪进分包 learn/mobdex.js（大卡：背景、蜡封、档案纸、本事、怎么打、奖励）
function openZombie(id) {
  const d = S.derive();
  const it = zombieDex(d).flatMap((g) => g.items).find((x) => x.id === id);
  if (it) withLoad('page', () => require.async('../learn/lib/mobdex.js'), { mini: true, title: '翻开图鉴' }).then((x) => x.openDex(id, it, d), () => null);
}

// 没解锁的植物从哪来、做到哪了：short 写在小卡上，其余给「怎么得到」（learn/card.js 的 openLocked）用。
// 徽章奖励的植物用徽章自己算的数，两边不会对不上
export function plantProgress(k, d) {
  const gp = GAME_PLANT[k];
  if (gp) { // 小游戏限定：过到第几关、玩满几局，哪个更近就显示哪个的进度
    const n = gp.game === 'all' ? d.mg.all : d.mg.go[gp.game] || 0; const lv = d.mg.lv[gp.game] || 0;
    const byN = gp.n && (!gp.lv || n / gp.n >= lv / gp.lv);
    return { kind: 'game', g: gp, short: '小游戏限定', n, lv, by: byN ? '玩的局数' : '过到的关', cur: Math.min(byN ? n : lv, byN ? gp.n : gp.lv), target: byN ? gp.n : gp.lv };
  }
  const b = BADGES.find((x) => x.plant === k && x.goal && !d.badges.includes(x.key)) || BADGES.find((x) => x.plant === k);
  if (b?.goal) {
    const [cur, target] = b.goal(d.stats);
    return { kind: 'badge', b, short: b.name, cur: Math.min(cur, target), target, pct: b.key === 'dex100' };
  }
  if (b) return { kind: 'badge', b, short: b.name };
  const hid = HIDDEN_PLANTS.find((x) => x.key === k);
  if (hid?.duo) return { kind: 'duo', h: hid, short: '实验室双生' };
  if (hid) return { kind: 'hidden', h: hid, short: '坩埚里探索' };
  const f = FUSIONS.find((x) => x.result === k);
  if (f) {
    if (f.need.some((n) => !d.unlockedPlants.has(n))) return { kind: 'fuse', f, short: '融合得到' };
    const parts = Object.entries(f.cost).map(([s2, n]) => Math.min(1, (d.seeds[s2] || 0) / n));
    return { kind: 'fuse', f, short: '攒种子融合', cur: Math.round((parts.reduce((a, x) => a + x, 0) / parts.length) * 100), target: 100, pct: true };
  }
  const wb = BOSSES.find((x) => x.plant === k);
  if (wb) {
    const cur = d.boss && d.boss.def.plant === k && !d.boss.defeated ? d.boss : null;
    return { kind: 'boss', wb, short: '打倒每周 Boss', now: !!cur, can: !d.boss && bossChoices(d).some((c) => c.key === wb.key && c.ok), ...(cur ? { cur: cur.done, target: cur.total } : {}) };
  }
  const cat = Object.entries(CATEGORIES).find(([, c]) => c.plant === k);
  if (cat) return { kind: 'cat', cat: cat[0], name: cat[1].name, short: `做${cat[1].name}任务` };
  return { kind: 'other', short: '点开看看' };
}

// 没获得的植物卡点开：大剪影 + 怎么得到 + 一个直接过去的按钮
export function openLockedPlant(k, leave) { // leave：从整页弹框里点开的，点了「去…」先把那一页关掉
  const d = S.derive();
  loadCard().then((m) => m?.openLocked(k, d, plantProgress(k, d), (to, x) => { leave?.(); lockGo(to, x); }));
}
// 「怎么得到」的按钮：to 是实验室里的一页（book / hidden / duo，打开那一株的详情）、boss、badges、tasks
function lockGo(to, k) {
  if (to === 'game') { playHouse('openFor', GAME_PLANT[k].game); return; }
  if (to === 'boss') { onBaseBuilding('bossinfo'); return; }
  if (to === 'badges') { go('badges'); return; }
  if (to === 'tasks') { go('tasks', taskSecOf(k)); return; }
  loadLab().then((m) => {
    if (!m) return;
    plantMode = 'lab'; m.setLabSec(to); plantsEnter();
    m.onLabClick({ dataset: { [{ book: 'rcp', hidden: 'hid', duo: 'duo' }[to]]: k } }, () => render());
  });
}

// ---------- 页面：档案 ----------

// 12-26 重做成大厅（用户：风格乱、功能堆在一起）：上面一张名片，下面五张海报各开一页，最底下三个小按钮。
// 别处已经有的不放：怪物图鉴、植物数、皮肤在「收藏」和「商店」。海报 /sprites/me/hall_<名字>.webp，scripts/me-hall.py 出
const ME_SEC = { week: ['这一周', (d) => weekReviewHtml(d)], grow: ['成长册', (d) => `${meNumsHtml(d)}${growEntriesHtml(d)}`], talk: ['悄悄话', (d) => talkHtml(d)], ledger: ['阳光账本', (d) => ledgerHtml(d)] };
let meSec = ''; // '' 大厅 | ME_SEC 里的名字
function meBack() { meSec = ''; subBack = () => go('home'); render(); window.scrollTo({ top: 0 }); }
function meView() {
  const d = S.derive(); const sec = ME_SEC[meSec];
  if (sec) return `${subTop(sec[0])}<div class="me-pg">${sec[1](d)}</div>`;
  const list = S.badgeList(); const got = list.filter((b) => d.badges.includes(b.key)); const rank = { 金: 0, 银: 1, 铜: 2 };
  const mine = (S.profile().showcase || []).map((k) => BADGES.find((b) => b.key === k)).filter(Boolean);
  const top = mine.length ? mine : got.slice().sort((a, b) => (rank[a.tier] ?? 3) - (rank[b.tier] ?? 3)).slice(0, 3);
  const w = S.weekStats(d, S.weekStart(d.day)); const left = d.activeZombies.length;
  const p = (k, cls, sub, tag = '') => posterHtml(cls, `me/hall_${k}`, `data-mesec="${k}"`, ME_SEC[k][0], sub, tag);
  const mini = (act, ic, name, dot = '') => `<button class="me-mn" data-act="${act}">${uiIcon(ic, 28)}<b>${name}</b>${dot}</button>`;
  return `${homeBack('我的家')}<div class="lb sh-hall me-hall">
    ${meCardHtml(d)}
    ${posterHtml('sh-wide sh-warm me-bd', 'me/hall_badges', 'data-go="badges"', '我的成就', `点亮 ${got.length} / ${list.length} 枚`, '',
      `<span class="me-stand"><img src="/sprites/ui/wd_shelf.webp" alt="" draggable="false">${[0, 1, 2].map((i) => (top[i] ? `<i class="ms${i}">${medalSvg(top[i], true, 60)}</i>` : '')).join('')}</span>`)}
    ${p('week', 'sh-half sh-warm', w.tasks ? `做完 ${w.tasks} 件事` : '这周刚开始', w.hwDays ? `${uiIcon('pencil', 18)}作业 ${w.hwDays} 天` : '')}
    ${p('grow', 'sh-half sh-sky', '我长大了多少', d.cards.length ? `${uiIcon('heart', 18)}夸夸 ${d.cards.length} 张` : '')}
    ${p('talk', 'sh-half me-pink', '跟爸爸妈妈说', left ? `${uiIcon('zombie', 18)}${left} 只没赶走` : '')}
    ${p('ledger', 'sh-half sh-warm', '阳光去哪了', `${sunSvg(18)}${d.balance}`)}
    <div class="me-mns">${mini('bag', 'bag', '背包')}${mini('rules', 'scroll', '约定', rulesChanged().need ? '<i class="act-dot"></i>' : '')}${mini('news', 'spark', '更新')}</div>
  </div>`;
}
// 名片：左边名字、称号、等级条（点了去等级之路），右边头像（点头像或「换样子」都是换名字、称号、头像框）
function meCardHtml(d) {
  const p = S.profile(); const lv = d.level; const gifts = S.levelClaimCount();
  const age = p.birthday ? Math.floor((Date.now() - new Date(p.birthday).getTime()) / 3.15576e10) : null;
  const bday = p.birthday && p.birthday.slice(5) === d.day.slice(5);
  const since = Math.max(1, S.daysBetween(S.dayOf(p.createdAt || Date.now()), d.day) + 1);
  const tp = curTitlePlate(p, d); const art = frameArt(p.frame && d.frames.includes(p.frame) ? p.frame : ''); const av = p.avatar || 'pea';
  return `<div class="me-top"><img class="lb-bg" src="/sprites/me/hall_card.webp" alt="" data-fill="cover" draggable="false"><i class="lb-sh"></i>
    <div class="me-who"><b class="me-nm">${esc(p.nickname)}</b>
      <button class="me-title v2 ${tp.cls}" data-act="title"><img src="${tp.src}" alt="" data-fill draggable="false"><b>${esc(titleName(p, d))}</b></button>
      <div class="me-nmr"><small>${bday ? '生日快乐！花开满园' : [p.grade, age != null ? `${age} 岁` : '', S.genderOf() ? `来花园第 ${since} 天` : ''].filter(Boolean).map(esc).join(' · ')}</small>${S.genderOf() ? '' : '<button class="me-gender" data-gender="1">选性别 ›</button>'}</div></div>
    <button class="me-face" data-act="look" aria-label="换样子"><span class="me-avatar v3 lfa"><span class="lfa-av" style="${holeStyle(art)}">${plantSvg(av, 88, false, S.skinOf(av))}</span>
      <img class="me-pframe" src="${art.src}" alt="" draggable="false"><span class="me-lv v3" style="${plaqueStyle(art)}">Lv.${lv.level}</span></span><em class="lb-tag">${uiIcon('pencil', 18)}换样子</em></button>
    <button class="me-lvbar" data-act="lvtip"><img class="mp-trough" src="/sprites/ui/tg_track.webp" data-fill alt="" draggable="false"><span class="mp-in"><i style="width:${Math.round(lv.progress * 100)}%"></i></span><b>${gifts ? `${lvChestIc('gold', 18)} 有 ${gifts} 份等级礼物` : `再赚 ${sunSvg(13)}${lv.next - d.totalEarned} 升级`}</b>${gifts ? '<i class="num-dot lv-dot"></i>' : ''}</button>
  </div>`;
}

// 空状态：一行引导（图标 + 一句话），给了 go 就能点过去
// 空页面的小芽（round12 出图）
export const emptySprout = (h = 84) => `<img class="empty-sprout" src="/sprites/ui/empty_sprout.webp" data-fill="contain" style="width:${Math.round(h * 0.68)}px;height:${h}px" alt="" draggable="false">`;
function emptyLine(icon, title, sub, go = '') {
  const inner = `${uiIcon(icon, 34)}<span><b>${title}</b>${sub}</span>${go ? '<i>去看看 →</i>' : ''}`;
  return go ? `<button class="empty-line" data-go="${go}">${inner}</button>` : `<div class="empty-line">${inner}</div>`;
}

// 展示柜（成就页最上面）：三个圆木台，空的点一下跳到有勋章的那一组
function showcaseHtml(show, tier) {
  // 12-13：自己的展示柜空着也画木架（三个空台子点了去挑），不再是一条虚线框
  // 12-12：木架换成手绘的三个圆木台（ui/wd_shelf），勋章站在台上，名字写在木架下面
  const name = (i) => `<span>${show[i] ? esc(show[i].name) : '空位'}</span>`;
  return `<div class="shelf v2"><div class="shelf-row">${[0, 1, 2].map((i) => show[i]
    ? `<button class="shelf-slot" data-badge="${show[i].key}">${medalSvg(show[i], true, 64)}</button>`
    : `<button class="shelf-slot empty" data-jumptier="${tier}" aria-label="去挑一枚勋章"><b>＋</b></button>`).join('')}</div>
    <img class="shelf-bg" src="/sprites/ui/wd_shelf.webp" alt="" draggable="false">
    ${show.length ? `<div class="shelf-row shelf-names">${[0, 1, 2].map(name).join('')}</div>` : '<div class="shelf-tip">点一枚亮着的勋章，就能摆上来，最多 3 枚</div>'}</div>`;
}

// ---------- 📅 每周回顾 / 🌟 成长记录 ----------

// 和上周比：多了还是少了（lessIsBetter：捣蛋虫、游戏时间这类少一点更好）
function trend(now, last, lessIsBetter = false) {
  if (now === last) return '<span class="tr same">和上周一样</span>';
  const up = now > last;
  const good = lessIsBetter ? !up : up;
  return `<span class="tr ${good ? 'good' : 'bad'}">${up ? '↑' : '↓'} ${Math.abs(now - last)}</span>`;
}

// 一周里最值得夸的几件事（自动生成，写给孩子看）
export function weekHighlights(w, last) {
  const out = [];
  if (w.hwDays >= 5) out.push(`📝 作业写完了 <b>${w.hwDays}</b> 天，真靠谱！`);
  else if (w.hwDays > last.hwDays) out.push(`📝 作业写完的天数比上周多了 ${w.hwDays - last.hwDays} 天`);
  if (w.process >= 3) out.push(`🌱 专注、自己检查这些「好方法」做了 <b>${w.process}</b> 次`);
  if (w.sport >= 3) out.push(`🏃 运动了 <b>${w.sport}</b> 次`);
  if (w.family >= 2) out.push(`👨‍👩‍👦 陪家人 <b>${w.family}</b> 次`);
  if (w.zombies === 0 && w.tasks > 0) out.push('🛡️ 一整周<b>没有捣蛋虫</b>！');
  else if (w.zombies < last.zombies) out.push(`🧟 捣蛋虫比上周少了 ${last.zombies - w.zombies} 只`);
  if (w.redeemed) out.push(`🙌 赶走了 ${w.redeemed} 只捣蛋虫，知错能改`);
  if (w.confessed) out.push(`🙋 主动坦白 ${w.confessed} 次，很勇敢`);
  for (const sk of w.skills) out.push(`✨ 学会了：${esc(sk)}`);
  if (w.boss) out.push(`👑 打倒了 Boss「${esc(w.boss.def.name)}」`);
  for (const g of w.growth) out.push(`${esc(g.icon || '🌟')} ${esc(g.note)}`);
  return out;
}

// 本周回顾：左右切换周；三个主数字 + 7 天柱状图 + 次要数字一行 + 这周最棒的
let reviewOffset = 0; // 0 = 这周，-1 = 上周……
const stripEmoji = (html) => String(html).replace(/^(?:[\u2600-\u27bf\u2b00-\u2bff]|[\ud83c-\udbff][\udc00-\udfff]|[\u200d\ufe0f\s])+/, '');
function weekReviewHtml(d) {
  const thisWs = S.weekStart(d.day);
  let first = S.dayOf(S.profile().createdAt || Date.now());
  for (const day of d.dayStats.keys()) if (day < first) first = day;
  const firstWs = S.weekStart(first);
  if (reviewOffset > 0) reviewOffset = 0;
  let ws = S.addDays(thisWs, reviewOffset * 7);
  if (ws < firstWs) { ws = firstWs; reviewOffset = Math.round(S.daysBetween(thisWs, firstWs) / 7); }
  const w = S.weekStats(d, ws);
  const last = S.weekStats(d, S.addDays(ws, -7));
  const hl = weekHighlights(w, last);
  const days = Array.from({ length: 7 }, (_, i) => S.addDays(ws, i));
  const counts = days.map((day) => d.dayStats.get(day)?.items.length || 0);
  const max = Math.max(1, ...counts);
  const big = (icon, label, now, prev, unit, less = false) => `<div class="wr-big">
      <span class="wr-bic">${icon}</span><span class="wr-blb">${label}</span>
      <b>${now}<small>${unit}</small></b>${trend(now, prev, less)}</div>`;
  const label = (a) => `${Number(a.slice(5, 7))}月${Number(a.slice(8))}日`;
  return `
    <div class="ui-card wr-card">
        <div class="wr-nav v2"><img class="wr-book" src="/sprites/ui/week_head_v2.webp" alt="" draggable="false">
          <b class="wr-title">${reviewOffset === 0 ? '这一周' : reviewOffset === -1 ? '上一周' : `${-reviewOffset} 周前`}</b><span class="wr-dates"><i>${label(ws)}</i><i>– ${label(w.end)}</i></span>
          <button class="cal-nav wr-prev" data-wkoff="-1" ${ws <= firstWs ? 'disabled' : ''} aria-label="上一周">‹</button>
          <button class="cal-nav wr-next" data-wkoff="1" ${reviewOffset >= 0 ? 'disabled' : ''} aria-label="下一周">›</button>
        </div>
        <div class="wr-bigs v2">
          ${big(gameIcon('task_book_done', '✅', 34), '完成任务', w.tasks, last.tasks, '项')}
          ${big(gameIcon('task_hw_all', '📝', 34), '作业写完', w.hwDays, last.hwDays, '天')}
          ${big(gameIcon('sport_run', '🏃', 34), '运动', w.sport, last.sport, '次')}
        </div>
        <div class="wr-bars ${counts.some(Boolean) ? '' : 'flat'}">${days.map((day, i) => {
          const st = d.dayStats.get(day);
          const future = day > d.day;
          return `<div class="wr-bar ${future ? 'future' : ''} ${day === d.day ? 'today' : ''} ${future || !counts[i] ? 'zero' : ''}">
            <span class="wr-bn">${future ? '' : counts[i] || ''}</span>
            <i class="${st?.hw ? 'hw' : ''}" style="height:${future ? 0 : Math.max(counts[i] ? 8 : 0, Math.round((counts[i] / max) * 100))}%"></i>
            <span class="wr-bd">${['一', '二', '三', '四', '五', '六', '日'][i]}</span></div>`;
        }).join('')}</div>
        <div class="wr-legend"><span><i class="lg-bar"></i>每天完成几项</span><span><i class="lg-bar hw"></i>作业全部写完</span></div>
        ${hl.length ? `<div class="wr-best"><img class="wr-best-ic" src="/sprites/ui/week_rosette_v2.webp" alt="" draggable="false"><span><small>这周最棒的</small><b>${stripEmoji(hl[0])}</b></span></div>`
          : `<div class="wr-empty">${emptySprout(64)}${reviewOffset === 0 ? '这周才刚开始，加油！' : '这一周没有记录'}</div>`}
        <button class="wr-book2" data-wkbook="${ws}"><img class="wr-plank" data-fill src="/sprites/ui/bt_quiz_plank.webp" alt="" draggable="false"><em class="wr-sun">${sunSvg(20)}</em><span><b>这周的小账本</b><small>阳光去哪了${hl.length > 1 ? ` · 还有 ${hl.length - 1} 件棒事` : ' · 游戏时间'}</small></span><i>›</i></button>
      </div>`;
}

// 第 20 轮：本周回顾只留三格大数字 + 柱状图 + 一条「最棒的」；阳光去向、次要数字、其余棒事收进「这周的小账本」
function openWeekBook(ws) {
  const d = S.derive();
  const w = S.weekStats(d, ws);
  const hl = weekHighlights(w, S.weekStats(d, S.addDays(ws, -7)));
  const m = modal(`<div class="bm-head"><h3>这周的小账本</h3></div>
    ${weekFlowHtml(w) || `<div class="wr-empty">${emptySprout(64)}这周还没赚到阳光</div>`}
    <div class="wr-minis v2">
      <span>${uiIcon('spark', 20)}<small>用心做</small><b>${w.process}</b></span>
      <span>${uiIcon('zombie', 20)}<small>捣蛋虫</small><b>${w.zombies}</b></span>
      <span>${uiIcon('gamepad', 20)}<small>游戏</small><b>${w.gameMin}<em>分钟</em></b></span>
    </div>
    ${hl.length ? `<div class="wr-hl v3"><div class="wr-hl-t">${starImg(18)} 这周最棒的</div>${hl.map((x) => `<div class="wr-hl-i">${stripEmoji(x)}</div>`).join('')}</div>` : ''}
    <div class="modal-foot"><button class="btn big block" data-a="x">知道了</button></div>`, { close: true, className: 'wr-bookm' });
  m.el.addEventListener('click', (e) => { if (e.target.closest('button')?.dataset.a === 'x') m.close(); });
}

// 这周阳光去哪了：赚到的分成游戏里 / 换游戏时间 / 现实奖励 / 存下（不评判，只让孩子看见自己的选择）
function weekFlowHtml(w) {
  const f = w.flow || { inGame: 0, gameTime: 0, real: 0 };
  const spent = f.inGame + f.gameTime + f.real;
  const saved = Math.max(0, w.sun - spent);
  const total = Math.max(1, spent + saved);
  if (!w.sun && !spent) return '';
  const seg = (cls, n) => (n > 0 ? `<i class="${cls}" style="width:${((n / total) * 100).toFixed(1)}%"></i>` : '');
  const most = [['游戏里', f.inGame], ['游戏时间', f.gameTime], ['现实奖励', f.real], ['存起来', saved]].sort((a, b) => b[1] - a[1])[0];
  return `<div class="wr-flow">
    <div class="wr-flow-t">${sunSvg(18)} 这周的阳光去哪了 <small style="font-weight:700;color:var(--ink-soft)">赚到 ${w.sun}</small></div>
    <div class="wr-flow-bar">${seg('g', f.inGame)}${seg('t', f.gameTime)}${seg('r', f.real)}${seg('s', saved)}</div>
    <div class="wr-flow-legend">
      <span><i style="background:#8e7cc3"></i>游戏里（升级、皮肤…） <b>${f.inGame}</b></span>
      <span><i style="background:#4fc3f7"></i>换游戏时间 <b>${f.gameTime}</b></span>
      <span><i style="background:#ff8a65"></i>现实奖励 <b>${f.real}</b></span>
      <span><i style="background:#f5c542"></i>存起来 <b>${saved}</b></span>
    </div>
    <div class="wr-flow-q">这周花得最多的是「${most[0]}」。下周你想怎么分？</div>
  </div>`;
}

function openWeekReview(ws) {
  const d = S.derive();
  const w = S.weekStats(d, ws);
  const last = S.weekStats(d, S.addDays(ws, -7));
  const hl = weekHighlights(w, last);
  const m = modal(`
    <h3>📅 ${ws.slice(5).replace('-', '月')}日这一周</h3>
    <div class="wk-big">
      <div><b>${w.tasks}</b><span>完成任务</span></div><div><b>${w.hwDays}</b><span>天写完作业</span></div>
      <div><b>${w.sport}</b><span>次运动</span></div><div><b>${w.zombies}</b><span>只捣蛋虫</span></div>
    </div>
    ${hl.length ? `<div class="h2" style="margin:12px 0 6px">${starImg(20)} 这周最棒的</div><ul class="wk-hl">${hl.map((x) => `<li>${x}</li>`).join('')}</ul>` : '<div class="muted">这周没有记录</div>'}
    ${w.top.length ? `<div class="muted" style="margin-top:8px">做得最多的：${w.top.map((t) => `${esc(t.label)}（${t.n} 次）`).join('、')}</div>` : ''}
    <button class="btn block" data-a="x" style="margin-top:14px">下周继续加油！</button>`, { wide: true });
  m.el.addEventListener('click', (e) => {
    const a = e.target.closest('button')?.dataset.a;
    if (a === 'x') m.close();
  });
}

// 成长记录：家长写的成长瞬间 + 自动记下的里程碑（学会的技能、毕业的好习惯、打倒的 Boss、加入花园）
export function growthItems(d, kid = S.currentKid()) {
  const items = [];
  for (const g of d.growth) items.push({ ts: g.ts, day: g.day, icon: g.icon || '🌟', text: g.note, by: 'parent', id: g.id, kind: 'parent' });
  for (const e of d.earnings.filter((x) => x.cat === 'skill')) items.push({ ts: e.ts, day: e.day, icon: '✨', text: `学会了：${e.label}`, kind: 'skill' });
  for (const g of d.graduated.values()) items.push({ ts: g.ts, day: g.day, icon: '🎓', text: `养成了好习惯：${(S.findTask(g.key)?.label) || g.label}`, kind: 'grad' });
  for (const b of d.bosses.filter((x) => x.defeated)) items.push({ ts: b.defeatedTs, day: S.dayOf(b.defeatedTs), icon: '👑', text: `和大家一起打倒了 Boss「${b.def.name}」`, kind: 'boss' });
  const p = S.profile(kid);
  if (p?.createdAt) items.push({ ts: p.createdAt, day: S.dayOf(p.createdAt), icon: '🌱', text: '来到了花园', kind: 'join' });
  return items.sort((a, b) => b.ts - a.ts);
}

// 成长记录时间线：自动记下的里程碑用正式图标；爸爸妈妈写的保留他们选的 emoji
function growthTimelineHtml(items) {
  const ic = (g) => ({ skill: gameIcon('cat_skill', '✨', 26), grad: uiIcon('cap', 24), boss: gameIcon('badge_boss_big_v2', '👑', 26), join: gameIcon('badge_first_plant', '🌱', 26) }[g.kind] || `<span class="gt-emo">${esc(g.icon)}</span>`);
  // 第 16 轮：灰线换成往上长的绿藤，每条前面一个小叶子节点，图标放进纸条里
  return `<div class="gt-line v2">${items.map((g) => `
    <div class="gt-item ${g.by === 'parent' ? 'parent' : ''}">
      <img class="gt-node" src="/sprites/ui/gt_node_v2.webp" alt="" draggable="false">
      <div class="gt-body"><span class="gt-ic">${ic(g)}</span><b>${esc(g.text)}</b><small>${esc(g.day.slice(0, 4))}年${Number(g.day.slice(5, 7))}月${Number(g.day.slice(8))}日${g.by === 'parent' ? ' · 爸爸妈妈记的' : ''}</small></div>
    </div>`).join('')}</div>`;
}

// 成长分栏下面的四个入口：每个显示一个数字和最新一条，点进去看全部
function growEntriesHtml(d) {
  const items = growthItems(d);
  const latestCard = d.cards[d.cards.length - 1];
  const ym = d.day.slice(0, 7);
  const hwMonth = [...d.dayStats.entries()].filter(([day, st]) => day.startsWith(ym) && st.hw).length;
  const sports = SPORTS.filter((sp) => d.sportTotals[sp.key]);
  // 第 16 轮：右上角的淡色大圆换成右下角一张小插图
  const entry = (act, art, cls, title, big, unit, sub) => `<button class="gx-card v2 ${cls}" data-act="${act}"><img class="gx-art" src="/sprites/${art}.webp" alt="" draggable="false">
      <span class="gx-top"><span class="gx-title">${title}</span><i class="gx-go">›</i></span>
      <b class="gx-big">${big}<small>${unit}</small></b>
      <span class="gx-sub">${sub}</span>
    </button>`;
  return `<div class="gx-grid">
      ${entry('grow-log', 'ui/gx_growth_v2', 'c-star', '成长记录', items.length, '条', items[0] ? esc(items[0].text) : '还没有记录')}
      ${entry('grow-praise', 'ui/gx_praise_v2', 'c-heart', '夸夸墙', d.cards.length, '张', latestCard ? `「${esc(latestCard.note)}」` : '还没有夸夸卡')}
      ${entry('grow-sport', 'ui/gx_sport_v2', 'c-sport', '运动成绩', d.jackTotal + d.squatTotal + d.armsTotal + Object.values(d.moves2).reduce((a, b) => a + b, 0), '次', sports.length ? `${sports.length} 种运动有成绩` : '动一动就有记录')}
      ${entry('grow-cal', 'garden/cal_pot_gold', 'c-cal', '花园月历', hwMonth, '天', '这个月写完作业')}
    </div>`;
}

// 更新说明历史：每次加了什么新功能（changelog.js）
async function openNews() {
  const all = [...NEWS, ...(await require.async('../cls/lib/news-old.js')).OLD_NEWS];
  openPage('更新说明', () => `<div class="pg-head18 news"><img class="pg-head18-bg" data-fill="cover" src="/sprites/ui/news_head_v2.webp" alt="" draggable="false"><b>园丁小报</b><span>每次更新加了什么新东西</span></div><button class="btn block ghost nw-tour" data-act="tour">${uiIcon('gamepad', 20)} 再看一遍 2.0 新玩法导览</button><div class="nw-history">${all.map((n) => newsHtml(n, esc, uiIcon)).join('')}</div>`);
}

function openGrowthLog() {
  openPage('成长记录', () => {
    const items = growthItems(S.derive());
    return `<div class="ui-card gt-card">${items.length ? growthTimelineHtml(items) : `<div class="zr-empty">${emptySprout(64)}还没有成长记录</div>`}</div>`;
  });
}

function openPraiseWall() {
  openPage('夸夸墙', () => {
    const d = S.derive();
    // 第 16 轮：整页软木板
    const board = '<img class="pw-bg" src="/sprites/ui/praise_board.webp" alt="" data-fill="cover" draggable="false">';
    return d.cards.length ? `<div class="pw-wrap">${board}<div class="notes">${d.cards.slice().reverse().map((c, i) => `<div class="note n${i % 4}"><div class="note-pin"></div><div class="note-text">${esc(c.note)}</div><div class="note-day">${Number(c.day.slice(5, 7))}月${Number(c.day.slice(8))}日${c.sun ? ` · 阳光 +${c.sun}` : ''}</div></div>`).join('')}</div></div>`
      : `<div class="pw-wrap empty">${board}<div class="note n0 pw-empty"><div class="note-pin"></div><div class="note-text">夸夸墙还空着</div><div class="note-day">做得好时，爸爸妈妈会贴夸夸卡</div></div></div>`;
  });
}

function openSportStats() {
  openPage('运动成绩', () => {
    const d = S.derive();
    const sports = SPORTS.filter((sp) => d.sportTotals[sp.key]);
    const tile = (icon, name, value, unit, sub = '') => `<div class="ss-tile"><span class="ss-ic">${icon}</span><span class="ss-name">${name}</span><b>${value}<small>${unit}</small></b>${sub ? `<span class="ss-sub">${sub}</span>` : ''}</div>`;
    // 第 16 轮：顶上一张小操场横幅
    return `<div class="ss-hero"><img class="ss-hero-bg" src="/sprites/ui/sport_head_v2.webp" alt="" data-fill="cover" draggable="false"><b>日常运动</b><span>这些动作一共做了多少次</span></div>
      <div class="ss-grid">
        ${tile(gameIcon('move_jack', '🦘', 40), '开合跳', d.jackTotal, '次')}
        ${tile(gameIcon('move_squat', '🏋️', 40), '深蹲', d.squatTotal, '次')}
        ${tile(gameIcon('move_arms', '🙌', 40), '举手挥臂', d.armsTotal, '次')}
        ${Object.entries(d.moves2).filter(([, n]) => n).map(([k, n]) => tile(`<span class="mv2-ic">${poseHtml(k, S.genderOf())}</span>`, MOVES[k].name, n, '次')).join('')}
      </div>
      <div class="ui-sec">${uiIcon('notebook', 24)}<b>运动打卡</b><span class="muted">累计和最好成绩</span></div>
      ${sports.length ? `<div class="ss-grid">${sports.map((sp) => tile(gameIcon(`sport_${sp.key}`, sp.icon, 40), sp.name, fmtAmount(d.sportTotals[sp.key]), sp.unit, `${uiIcon('trophy', 14)} 最好 ${fmtAmount(d.sportPB[sp.key])} ${sp.unit}`)).join('')}</div>`
        : `<div class="ui-card zr-empty">${uiIcon('sport', 26)} 还没有成绩，去「任务 → 运动」记一次</div>`}`;
  });
}

// 悄悄话这一页：上面两件事（说出来、看回复），下面是坏习惯记录
function talkHtml(d) {
  const n = d.zombies.filter((z) => z.reply).length;
  const row = (act, src, name, sub) => `<button class="ui-card me-say" data-act="${act}"><img src="/sprites/${src}.webp" alt="" draggable="false"><span><b>${name}</b><small>${sub}</small></span><i>›</i></button>`;
  return `<div class="me-says">${row('confess', 'ui/wh_envelope', '说出来', '开心、难过、做错事都行')}${row('whisper', 'ui/wh_mailbox', '看回复', n ? `爸爸妈妈回了 ${n} 次` : '爸爸妈妈的话在这里')}</div>${zombieRecordHtml(d)}`;
}
// 档案页：坏习惯记录（捣蛋虫来过几次、扣了多少、赶走了几只），让孩子看到自己的变化
function zombieRecordHtml(d) {
  const all = d.zombies.filter((z) => !z.talk).reverse(); // 「只是想说说」不是坏习惯，不列在这里
  const weekStart = S.addDays(d.day, -6);
  const week = all.filter((z) => z.day >= weekStart);
  const weekBad = week.filter((z) => !z.confessed).length;
  const weekLost = week.reduce((a, z) => a + (z.sun || 0), 0);
  const redeemed = d.zombies.filter((z) => z.redeemedBy).length;
  const best = Math.max(d.stats.bestClean || 0, d.cleanDays, 1);
  const status = (z) => z.redeemedBy ? `<span class="wh-st st-done">已赶走${z.redeemedBy.sun ? ` +${z.redeemedBy.sun}` : ''}</span>`
    : z.expired ? '<span class="wh-st st-gone">已离开</span>'
      : `<span class="wh-st st-on">还在 · 剩 ${z.daysLeft} 天</span>`;
  const record = d.cleanDays > 0 && d.cleanDays >= (d.stats.bestClean || 0);
  return `
    <div class="ui-card zr-card">
        <div class="tk-cat-head">${uiIcon('zombie', 28)}<b>坏习惯记录</b><span class="muted">捣蛋虫不是你，是坏习惯</span></div>
        <div class="zr-hero ${d.cleanDays >= 7 ? 'good' : ''}">
          <img class="zr-shield" src="/sprites/ui/clean_shield.webp" alt="" draggable="false">
          <div class="zr-hmain"><div class="zr-hnum"><b>${d.cleanDays}</b> 天没有捣蛋虫</div>
            <div class="zr-hbar"><i style="width:${Math.round((d.cleanDays / best) * 100)}%"></i></div>
            <small>${record ? '正在创造自己的最长纪录！' : `最长纪录 ${d.stats.bestClean} 天`}</small></div>
        </div>
        <div class="zr-minis v2">
          <div class="${weekBad ? 'bad' : ''}"><b>${weekBad}</b><span>最近 7 天来过</span></div>
          <div class="${weekLost ? 'bad' : ''}"><b>${weekLost ? `-${weekLost}` : 0}</b><span>被扣阳光</span></div>
          <div class="good"><b>${redeemed}</b><span>赶走了</span></div>
        </div>
        ${all.length ? `<div class="zr-list">${all.slice(0, 8).map((z) => `
          <div class="zr-row">${zombieSvg(z.key, 40)}
            <div class="zr-main"><div class="zr-top"><b>${esc(z.zombie)}</b><span>${Number(z.day.slice(5, 7))}月${Number(z.day.slice(8))}日</span>${z.confessed ? '<span class="tk-tag green">自己坦白</span>' : z.sun ? `<span class="tk-tag warn">-${z.sun} 阳光</span>` : ''}</div>
              ${z.note ? `<div class="zr-note">${z.confessed ? '我说' : '原因'}：${esc(z.note)}</div>` : ''}${z.reply ? `<div class="zr-reply">爸爸妈妈：${esc(z.reply.note)}</div>` : ''}</div>
            ${status(z)}</div>`).join('')}</div>`
          : `<div class="zr-empty">${uiIcon('plants', 26)} 还没有捣蛋虫来过，继续保持！</div>`}
      </div>`;
}

// 阳光账本：最近 7 天收支汇总 + 筛选（全部 / 赚到 / 花掉）+ 按天分组，每条前面是对应的图标
let ledgerFilter = 'all';
let ledgerMore = false;
function ledgerIcon(e) {
  if (e.type === 'task') return taskIcon({ key: e.key, icon: S.findTask(e.key)?.icon || '✅' }, 26);
  if (e.type === 'exercise') return gameIcon(`move_${e.key}`, '🏃', 26);
  if (e.type === 'sport') return gameIcon(`sport_${e.key}`, '🏃', 26);
  if (e.type === 'spend') {
    if (e.kind === 'game') return uiIcon('gamepad', 24);
    if (e.kind === 'reward') return gameIcon(`reward_${e.key}`, '🎁', 26);
    if (e.kind === 'wish') return uiIcon('star', 24);
    return uiIcon(e.kind === 'money' ? 'coins' : 'shop', 24);
  }
  return uiIcon({ zombie: 'zombie', redeem: 'shield', card: 'heart', bonus: 'gift', upgrade: 'up', skin: 'palette', pledge: 'friends', family_buy: 'friends', raid: 'sword', battle: 'sword', adventure: 'map', testpack: 'flask', piggy: 'coins', bank: 'coins' }[e.type] || 'coins', 24);
}
// 同一天连着的同类记录合成一行：对战、冒险这类一玩就是一串，按类型合并；其它按同一件事合并
const LEDGER_BULK = { battle: '每日对战', adventure: '冒险', raid: '夜袭', upgrade: '植物升级', fusion: '融合' };
function mergeLedger(items) {
  const out = [];
  for (const e of items) {
    const key = LEDGER_BULK[e.type] ? e.type : `${e.type}|${e.label}`;
    const last = out[out.length - 1];
    if (last && last.key === key && (last.delta >= 0) === (e.delta >= 0)) { last.n++; last.delta += e.delta; continue; }
    out.push({ key, e, n: 1, delta: e.delta, label: LEDGER_BULK[e.type] || stripEmoji(e.label || '') });
  }
  // 只有一条的对战 / 冒险显示原来的名字（比如哪一关）
  for (const x of out) if (x.n === 1) x.label = stripEmoji(x.e.label || '');
  return out;
}

function ledgerHtml(d) {
  const all = d.ledger.slice().reverse();
  const from = S.addDays(d.day, -6);
  const week = all.filter((e) => e.day >= from);
  const inSum = week.filter((e) => e.delta > 0).reduce((a, e) => a + e.delta, 0);
  const outSum = week.filter((e) => e.delta < 0).reduce((a, e) => a - e.delta, 0);
  const list = all.filter((e) => ledgerFilter === 'all' || (ledgerFilter === 'in' ? e.delta > 0 : e.delta < 0));
  const shown = list.slice(0, ledgerMore ? 150 : 30);
  const byDay = [];
  for (const e of shown) {
    const last = byDay[byDay.length - 1];
    if (last && last.day === e.day) last.items.push(e); else byDay.push({ day: e.day, items: [e] });
  }
  const dayName = (day) => { const n = S.daysBetween(day, d.day); return n === 0 ? '今天' : n === 1 ? '昨天' : `${Number(day.slice(5, 7))}月${Number(day.slice(8))}日`; };
  const num = (n) => n.toLocaleString('en-US');
  return `
    <div class="ui-card lg-card">
        <div class="lg-top"><img class="lg-book" src="/sprites/ui/ledger_book.webp" alt="" draggable="false"><div class="lg-sum v2">
          <div class="in"><span>最近 7 天赚到</span><b>+${num(inSum)}</b></div>
          <div class="out"><span>花掉</span><b>-${num(outSum)}</b></div>
          <div><span>现在有</span><b>${sunSvg(18)} ${num(d.balance)}</b></div>
        </div></div>
        <div class="seg filter-seg lg-filter pills">${[['all', '全部'], ['in', '赚到'], ['out', '花掉']].map(([k, l]) => `<button data-lgf="${k}" class="${ledgerFilter === k ? 'on' : ''}">${pill3(ledgerFilter === k ? 'green' : 'cream')}${l}</button>`).join('')}</div>
        ${byDay.length ? byDay.map((g) => {
          const dIn = g.items.filter((e) => e.delta > 0).reduce((a, e) => a + e.delta, 0);
          const dOut = g.items.filter((e) => e.delta < 0).reduce((a, e) => a - e.delta, 0);
          return `<div class="lg-day">
            <div class="lg-dh"><b>${dayName(g.day)}</b><span>${dIn ? `<em class="in">+${num(dIn)}</em>` : ''}${dOut ? `<em class="out">-${num(dOut)}</em>` : ''}</span></div>
            ${mergeLedger(g.items).map((x) => `<div class="lg-row"><span class="lg-ic">${ledgerIcon(x.e)}</span><span class="lg-label">${esc(x.label)}${x.n > 1 ? ` <small>×${x.n}</small>` : ''}</span><b class="lg-amt ${x.delta >= 0 ? 'in' : 'out'}">${x.delta >= 0 ? '+' : ''}${num(x.delta)}</b></div>`).join('')}
          </div>`;
        }).join('') : `<div class="zr-empty">${uiIcon('coins', 26)} ${ledgerFilter === 'out' ? '还没有花过阳光' : '还没有阳光记录'}</div>`}
        ${list.length > shown.length ? '<button class="tk-more" data-act="ledger-more">看更多 ▾</button>' : ''}
      </div>`;
}

// ---------- 我的背包（2026-12-02）：每样东西有几个、从哪来、拿来干什么，一页看全 ----------

// ---------- 📜 我们的约定：规则写给孩子看；规则一改，孩子和家长都要重新确认 ----------

// 和规则有关的设置（任何一项变了都算「规则变了」）
export function ruleValues(kid) {
  const s = S.settings(kid);
  return { rate: s.rate, dailyCap: s.dailyCap, preGateCap: s.preGateCap, penaltyCap: s.penaltyCap, zombieCapCut: s.zombieCapCut, zombieCutMax: s.zombieCutMax, familyNight: Number(s.familyNight) };
}
// pic 是配图（/sprites/ 下面）；pg 是第一次建档时翻到第几页读：1 赚阳光、2 赶捣蛋虫、3 说实话和商量
export function ruleList(v) {
  const nights = ['周日', '周一', '周二', '周三', '周四', '周五', '周六'];
  return [
    { keys: ['rate'], pic: 'icons/res_sun', pg: 1, text: `做任务赚阳光，<b>${v.rate} 阳光换 1 分钟</b>游戏。` },
    { keys: ['dailyCap', 'preGateCap'], pic: 'icons/task_writing', pg: 1, text: `作业全部写完，每天最多换 <b>${v.dailyCap} 分钟</b>；没写完最多 <b>${v.preGateCap} 分钟</b>。` },
    { keys: [], pic: 'ui/nav_tasks', pg: 1, text: '做完的任务要爸爸妈妈确认，<b>说到做到</b>，不能乱点。' },
    { keys: ['penaltyCap'], pic: 'hall1/bug_mark', pg: 2, text: `做了不好的事，会来一只捣蛋虫、扣一些阳光，<b>每天最多扣 ${v.penaltyCap} 阳光</b>。捣蛋虫不是你，是坏习惯。` },
    ...(v.zombieCapCut > 0 && v.zombieCutMax > 0 ? [{ keys: ['zombieCapCut', 'zombieCutMax'], pic: 'ui/goal_timer', pg: 2, text: `捣蛋虫还没赶走时，一只让这天少玩 <b>${Math.min(v.zombieCapCut, v.zombieCutMax)} 分钟</b>，<b>最多少 ${v.zombieCutMax} 分钟</b>。对战、Boss 和商店都不受影响。` }] : []),
    { keys: [], pic: 'medal/honest', pg: 3, text: '<b>自己坦白的不扣阳光</b>，也不会少玩。说实话最勇敢！' },
    { keys: [], pic: 'icons/ui_block', pg: 2, text: '每只捣蛋虫都有赶走办法，<b>3 天内做到就能赶走</b>，还能拿回一半阳光。' },
    ...(v.familyNight >= 0 ? [{ keys: ['familyNight'], pic: 'icons/cat_family', pg: 3, text: `每${nights[v.familyNight]}是<b>家庭游戏夜</b>，和爸爸妈妈一起玩，不用阳光。` }] : []),
    { keys: [], pic: 'ui/wh_envelope', pg: 3, text: '觉得哪条不合理，<b>可以提出来</b>，每周日我们一起商量。' },
  ];
}
export function rulesHtml(v, changed = new Set()) {
  return `<ol class="rules">${ruleList(v).map((r, i) => `<li class="${r.keys.some((k) => changed.has(k)) ? 'changed' : ''}"><span class="r-no">${i + 1}</span><span>${r.text}${r.keys.some((k) => changed.has(k)) ? ' <span class="chip warn">新改的</span>' : ''}</span></li>`).join('')}</ol>`;
}
function rulesChanged(kid = S.currentKid()) {
  const agreed = S.profile(kid)?.agreedRules;
  const now = ruleValues(kid);
  if (!agreed?.values) return { need: true, first: true, changed: new Set() };
  const changed = new Set(Object.keys(now).filter((k) => JSON.stringify(now[k]) !== JSON.stringify(agreed.values[k])));
  return { need: changed.size > 0, first: false, changed };
}

// 第 15 轮：约定画成一张卷轴，下端红心火漆 + 大小手印；还没一起确认（或规则改过）时火漆位置是个虚线圈「待盖章」
export function pactHtml(head, body, sealed) {
  return `<div class="pact"><img class="pact-top" src="/sprites/ui/pact_top.webp" alt="" draggable="false">
    <div class="pact-paper">${head}${body}</div>
    <div class="pact-botw"><img class="pact-bot" src="/sprites/ui/pact_bottom.webp" alt="" draggable="false">${sealed ? '' : '<i class="pact-wait">待盖章</i>'}</div></div>`;
}

// 孩子打开时：规则变了就弹出来，孩子读完点同意，家长输密码确认
let rulesShowing = false;
let rulesSnoozed = null; // 点了「周日商量」：这次打开先不再弹（下次打开再提醒）
function checkRules() {
  if (rulesShowing || isBusy() || isParentOpen() || picking() || rulesSnoozed === S.currentKid()) return false;
  const st = rulesChanged();
  if (!st.need) return false;
  rulesShowing = true;
  let kidOk = false;
  const v = ruleValues(S.currentKid());
  const draw = () => `
    ${pactHtml(`<h3>${st.first ? '我们的约定' : '我们的约定有变化'}</h3>
    <div class="pact-sub">${st.first ? '请和爸爸妈妈一起读一遍' : '标了「新改的」是这次改动的地方，请和爸爸妈妈一起看一看'}</div>`, rulesHtml(v, st.changed), false)}
    <div class="modal-foot"><div class="grid cols-2">
      <button class="btn ${kidOk ? 'ghost' : ''} block" data-a="kid" ${kidOk ? 'disabled' : ''}>${kidOk ? `✓ ${esc(S.profile().nickname)}已同意` : '我读完了，我同意 ✋'}</button>
      <button class="btn block" data-a="parent" ${kidOk ? '' : 'disabled'}>家长确认（输密码）</button>
    </div>
    <button class="btn ghost block" data-a="later" style="margin-top:8px">我有意见，周日一起商量</button></div>`;
  const m = modal(draw(), { dismissible: false, wide: true, className: 'ms-pact', onClose: () => { rulesShowing = false; } });
  m.el.addEventListener('click', async (e) => {
    const a = e.target.closest('button')?.dataset.a;
    if (a === 'kid') { kidOk = true; sfx.tap(); m.el.innerHTML = draw(); }
    if (a === 'later') { rulesSnoozed = S.currentKid(); m.close(); toast('好的，周日家庭会议时一起商量 💬'); }
    if (a === 'parent') {
      if (await askPin({ title: '家长确认约定' }) !== true) return;
      S.setProfile({ agreedRules: { values: v, at: Date.now() } });
      m.close(); sfx.win(); toast('🤝 约定好了！');
    }
  });
  return true;
}

// 档案页里随时可以看约定
function openRules() {
  const agreed = S.profile()?.agreedRules;
  const st = rulesChanged();
  const m = modal(`
    ${pactHtml(`<h3>我们的约定</h3>
    <div class="pact-sub">${agreed ? `${new Date(agreed.at).toLocaleDateString('zh-CN')} 一起确认过${st.need ? '，<b>之后规则改过，需要重新确认</b>' : ''}` : '还没有一起确认过'}</div>`, rulesHtml(ruleValues(S.currentKid()), st.changed), agreed && !st.need)}
    <button class="btn ghost block" data-a="x" style="margin-top:10px">关闭</button>`, { wide: true, className: 'ms-pact' });
  m.el.addEventListener('click', (e) => {
    const a = e.target.closest('button')?.dataset.a;
    if (a === 'x') { m.close(); if (st.need) checkRules(); }
  });
}

// ---------- 档案编辑 / 首次创建 ----------

// ---------- 等级之路（2026-12-06，docs/design/2026-12-06-等级奖励方案.md） ----------
// 第 23 轮：所有头像框都是图（ui/frame_<key>.webp，290 × 320）。h：头像洞 [圆心 x%, 圆心 y%, 直径占宽 %]；p：木牌 [左%, 右%, 上%, 下%]
// 没选过头像框的用档案页原来的藤蔓木圈（me_portrait）
const FRAME_ART = {
  wood: { h: [49.1, 33.3, 49.3], p: [21.7, 22.8, 73.8, 0.6] },
  bronze: { h: [49.7, 37.0, 41.3], p: [18.3, 19.0, 81.2, 0.9] },
  silver: { h: [50.0, 36.9, 51.9], p: [21.7, 22.1, 76.2, 3.1] },
  gold: { h: [49.7, 45.9, 54.1], p: [22.1, 22.4, 85.6, 2.8] },
  rainbow: { h: [50.2, 48.4, 48.2], p: [25.5, 24.8, 85.9, 0.6] },
  ring10: { h: [49.7, 43.3, 47.9], p: [24.1, 24.8, 88.4, 0.3], f: 'ring10c' },
  ring20: { h: [49.7, 44.5, 57.0], p: [21.7, 22.8, 85.6, 2.8], f: 'ring20c' },
  ring40: { h: [49.8, 43.9, 55.9], p: [23.1, 23.1, 89.4, 0.9], f: 'ring40c' },
  flame: { h: [49.8, 47.7, 50.1], p: [26.6, 26.9, 85.9, 0.9] },
  shield: { h: [49.7, 40.3, 39.5], p: [23.1, 24.8, 83.8, 0.9] },
  star: { h: [49.3, 46.1, 53.0], p: [27.6, 28.3, 85.9, 1.6] },
  hunter: { h: [49.8, 48.9, 46.4], p: [24.8, 24.8, 87.2, 0.9] },
  chess: { h: [43.6, 51.1, 39.8], p: [17.6, 31.4, 85.9, 0.9] },
  tower: { h: [50.0, 50.3, 48.2], p: [26.2, 25.9, 85.9, 0.6] },
  birthday: { h: [50.0, 53.0, 34.0], p: [31.7, 31.0, 90.9, 0.9] },
  ring30: { h: [48.8, 42.2, 57.0], p: [23.1, 23.8, 85.0, 0.9] },
  ring50: { h: [48.6, 43.0, 37.6], p: [23.1, 24.8, 84.4, 1.2] },
};
const PORTRAIT = { src: '/sprites/ui/me_portrait.webp', h: [50.2, 46.1, 62], p: null };
// f：换过图的文件名（加个后缀，免得手机、浏览器缓存里还是旧图）
const frameArt = (key) => (FRAME_ART[key] ? { src: `/sprites/ui/frame_${FRAME_ART[key].f || key}.webp`, ...FRAME_ART[key] } : PORTRAIT);
// 头像在洞里的位置（宽高比 290:320，高度 % 要按比例换）
const holeStyle = (a) => `left:${a.h[0]}%;top:${a.h[1]}%;width:${a.h[2]}%;height:${(a.h[2] * 290 / 320).toFixed(1)}%`;
const plaqueStyle = (a) => (a.p ? `left:${a.p[0]}%;right:${a.p[1]}%;top:${a.p[2]}%;bottom:${a.p[3]}%;height:auto` : '');
// 小号框头像（弹窗、等级之路、头像框页签）：植物垫在框图下面，从洞里露出来
function lvFrameMini(key, plant, w = 44, skin = undefined) {
  const a = frameArt(key);
  return `<span class="lfa" style="width:${w}px;height:${Math.round(w * 1.103)}px"><span class="lfa-av" style="${holeStyle(a)}">${plantSvg(plant, Math.round(w * 0.6), false, skin)}</span><img class="lfa-fr" src="${a.src}" alt="" draggable="false"></span>`;
}
// 品质色带 / 称号牌（类名写死，免得小程序样式被裁掉）
const TIER_CLS = { n: 'tier-n', r: 'tier-r', e: 'tier-e', l: 'tier-l' };
const tierTag = (t) => `<i class="tier-tag ${TIER_CLS[t] || 'tier-n'}">${TIER_NAME[t] || '普通'}</i>`;
const titlePlate = (key) => { const t = titleTier(key); return { src: `/sprites/ui/title_plate_${t}.webp`, cls: TIER_CLS[t] }; };
const lvChestIc = (c, size = 30) => artIcon(`chest_${c}_closed`, 'gift', size);
const lvWildIc = (size = 18) => `<span class="lv-wild">${uiIcon('puzzle', size)}</span>`;
const lvSparkIc = (size = 18) => `<img class="lv-spark" src="/sprites/lab/lab_spark.webp" width="${size}" height="${size}" alt="" draggable="false">`;
const lvStoneIc = (size = 18) => artIcon('ui_enhance_stone', 'spark', size);
// 进度条上「升级送」后面那个小图标：宝箱级给宝箱，其他给万能碎片 ×N
function lvNextIc(level) {
  const p = levelPack(level);
  return p.chest ? lvChestIc(p.chest, 18) : `${lvWildIc(14)}×${p.wild}`;
}
// 一份奖励（事件或 levelPack 算出来的）→ 一排小图标
function lvChips(r, short = false) {
  const nm = (t) => (short ? '' : t);
  const seedN = r.seedN || Object.values(r.seeds || {}).reduce((a, n) => a + n, 0);
  const seedK = Object.keys(r.seeds || {}).find((k) => r.seeds[k] > 0) || 'pea';
  return [
    r.wild ? `<span class="lv-chip">${lvWildIc()}<b>${nm('万能碎片 ')}×${r.wild}</b></span>` : '',
    seedN ? `<span class="lv-chip">${seedSvg(seedK, 20)}<b>${nm('种子 ')}×${seedN}</b></span>` : '',
    r.insp ? `<span class="lv-chip">${lvSparkIc()}<b>${nm('灵感 ')}×${r.insp}</b></span>` : '',
    r.stones ? `<span class="lv-chip">${lvStoneIc()}<b>${nm('强化石 ')}×${r.stones}</b></span>` : '',
  ].filter(Boolean).join('');
}
// 领一份等级礼物：有宝箱的先出关着的宝箱（抖），点「打开」再看里面的东西；没宝箱的直接列出礼物
function lvClaimOne(done) {
  const e = S.claimLevelRewards();
  if (!e) { done?.(); return; }
  const av = S.profile()?.avatar || 'pea';
  const frames = (e.frames || []).map((k) => LV_FRAMES.find((f) => f.key === k)).filter(Boolean);
  const frameHtml = frames.length ? `<div class="lv-pfr">${frames.map((f) => lvFrameMini(f.key, av, 46)).join('')}<b>新头像框</b></div>` : '';
  const gifts = `<div class="lv-pchips">${lvChips(e)}</div>${frameHtml}`;
  const title = e.retro ? '补发礼包' : `Lv.${e.to} 的礼物`;
  const c = e.chests?.length ? e.chests[e.chests.length - 1] : null;
  const m = c
    ? modal(`<div class="dg-chest lv-chm"><img class="dg-chimg shake" src="/sprites/icons/chest_${c}_closed.webp" alt="" draggable="false"><b>${title}：${LV_CHESTS[c].name}</b>
        <button class="btn block sun" data-a="open">打开</button></div>`, { dismissible: false, className: 'bm-modal dg-chest-modal' })
    : modal(`<div class="dg-chest lv-chm opened"><img class="dg-chimg pop" src="/sprites/icons/pop_gift.webp" alt="" draggable="false"><b>${title}</b>${gifts}
        <button class="btn block" data-a="ok">收下</button></div>`, { dismissible: false, className: 'bm-modal dg-chest-modal' });
  if (!c) sfx.coin?.();
  m.el.addEventListener('click', (ev) => {
    const b = ev.target.closest('button[data-a]');
    if (!b) return;
    if (b.dataset.a === 'open') {
      sfx.levelup(); setTimeout(() => sfx.win(), 500);
      m.el.innerHTML = `<div class="dg-chest lv-chm opened r4"><span class="dg-chburst"></span><img class="dg-chimg pop" src="${iconImgUrl(`chest_${c}_open`)}" alt="" draggable="false">
        <b>${title}</b>${gifts}<button class="btn block" data-a="ok">收下</button></div>`;
      return;
    }
    if (b.dataset.a === 'ok') { m.close(); done?.(); }
  });
}
// 二级页：等级之路（12-19 改版，页面本身在分包 learn/lvroad.js）：每一级摆在小路上，能领的直接在路上点
// 圣诞活动详情（分包 learn/xmas.js）：点下面的平安果看卡
function openXmas() {
  withLoad('page', () => require.async('../learn/lib/xmas.js'), { mini: true }).then((X) => {
    const m = bmModal('圣诞平安活动', X.xmasHtml());
    m.el.addEventListener('click', (e) => { const c = e.target.closest('[data-card]'); if (c) { m.close(); openCard(c.dataset.card); } });
  }, () => null);
}
function openLevelRoad() {
  withLoad('road', () => require.async('../learn/lib/lvroad.js')).then((R) => {
    const h = { lvFrameMini, lvChips, lvChestIc };
    openPage('等级之路', () => R.roadHtml(h), (b, redraw) => {
      if (b.dataset.lvclaim) { sfx.tap(); lvClaimOne(() => { redraw(); renderTopbar(); }); return true; }
      return false;
    });
    setTimeout(() => document.querySelector('.lr2-here')?.scrollIntoView?.({ block: 'center' }), 80);
  }, () => null);
}

// 名片上的称号牌：自己选的称号按它的档；用等级称号时按等级（10 / 20 / 40 级换档）
function curTitlePlate(p, d) {
  const t = TITLES.find((x) => x.key === p.title && d.titles.includes(x.key));
  if (t) return titlePlate(t.key);
  const L = d.level.level; const tier = L < 10 ? 'n' : L < 20 ? 'r' : L < 40 ? 'e' : 'l';
  return { src: `/sprites/ui/title_plate_${tier}.webp`, cls: TIER_CLS[tier] };
}
// 称号：自己选的（已解锁）优先，否则用等级称号
function titleName(p, d) {
  const t = TITLES.find((x) => x.key === p.title && d.titles.includes(x.key));
  return t ? t.name : d.level.title;
}

// 第 20 轮：称号 / 头像框分两个页签；称号两列；没解锁的不再折叠，灰着排在后面，直接写怎么拿
let titleTab = 'title';
function openTitlePicker(at) {
  titleTab = at;
  const draw = () => {
    const p = S.profile();
    const d = S.derive();
    const TT = TITLES.filter((t) => !t.old || d.titles.includes(t.key)); // 旧皮肤系列的称号集不到了，拿到过的才列
    const nT = TT.filter((t) => d.titles.includes(t.key)).length;
    const ALL_F = [...FRAMES, ...LV_FRAMES, ...ACH_FRAMES];
    const nF = ALL_F.filter((f) => d.frames.includes(f.key)).length;
    const titles = `<div class="ttl-grid v2">${TT.sort((a, b) => d.titles.includes(b.key) - d.titles.includes(a.key)).map((t) => { const on = d.titles.includes(t.key); return `<button class="ttl ${p.title === t.key ? 'sel' : ''} ${on ? '' : 'lock'}" data-title="${t.key}" ${on ? '' : 'disabled'}>
        <span class="ttl-plate ${titlePlate(t.key).cls}"><img src="${titlePlate(t.key).src}" alt="" data-fill draggable="false"><b>${esc(t.name)}</b>${on ? '' : `<i class="ttl-lock">${uiIcon('lock', 18)}</i>`}${p.title === t.key ? '<i class="ttl-on">在用</i>' : ''}</span>
        <small>${esc(t.desc)}</small></button>`; }).join('')}</div>`;
    // 第 23 轮：头像框分三组，都是图；左上角是品质色带。「藤蔓木圈」是没选时的默认框，可以换回来
    const cur = p.frame && d.frames.includes(p.frame) ? p.frame : 'none';
    const av = p.avatar || 'pea'; const skin = S.skinOf(av);
    const cell = (f, on, sub) => `<button data-frame="${f.key}" class="fr-cell v2 ${cur === f.key ? 'sel' : ''} ${on ? '' : 'lock'}" ${on ? '' : 'disabled'}>
          ${tierTag(f.tier)}${lvFrameMini(f.key, av, 58, skin)}<b>${f.name}</b><small>${cur === f.key ? '在用' : sub}</small></button>`;
    const frames = `<div class="fr-note">${uiIcon('medal', 18)} 徽章框：徽章够了就能用，现在 <b>${d.badges.length}</b> 枚</div>
      <div class="fr-grid">${cell({ key: 'none', name: '藤蔓木圈', tier: 'n' }, true, '一开始就有')}${FRAMES.map((f) => { const on = d.frames.includes(f.key); return cell(f, on, on ? `${f.need} 枚徽章` : `还差 ${Math.max(0, f.need - d.badges.length)} 枚`); }).join('')}</div>
      <div class="fr-note">${uiIcon('trophy', 18)} 等级框：每 10 级送一个，现在 <b>Lv.${d.level.level}</b></div>
      <div class="fr-grid">${LV_FRAMES.map((f) => { const on = d.frames.includes(f.key); return cell(f, on, on ? `Lv.${f.lv}` : `Lv.${f.lv} 解锁`); }).join('')}</div>
      <div class="fr-note">${uiIcon('star', 18)} 成就框：做到就能用</div>
      <div class="fr-grid">${ACH_FRAMES.map((f) => cell(f, d.frames.includes(f.key), f.desc)).join('')}</div>`;
    return `<div class="bm-head"><h3>换样子</h3></div>
      <div class="seg ttl-tabs pills">${[['me', '名字头像'], ['title', `称号 ${nT}/${TT.length}`], ['frame', `头像框 ${nF}/${ALL_F.length}`]].map(([k, l]) => `<button data-ttab="${k}" class="${titleTab === k ? 'on' : ''}">${pill3(titleTab === k ? 'green' : 'cream')}${l}</button>`).join('')}</div>
      ${titleTab === 'me' ? `${profileForm(p, d.unlockedPlants)}<button class="btn block" data-a="ok">保存</button>` : titleTab === 'title' ? titles : frames}`;
  };
  const m = modal(draw(), { wide: true, close: true, className: 'ttl-modal' });
  const bind = () => { if (titleTab === 'me') bindAvatarPick(m.el); };
  bind();
  m.el.addEventListener('click', (e) => {
    const b = e.target.closest('button');
    if (!b || b.disabled) return;
    if (b.dataset.a === 'x') { m.close(); return; }
    if (b.dataset.a === 'ok') {
      const p = readProfileForm(m.el);
      if (!p.nickname) { toast('昵称不能为空'); return; }
      S.setProfile(p); m.close(); toast('保存好了'); return;
    }
    if (!b.dataset.ttab && !b.dataset.title && !b.dataset.frame) return; // 挑头像：保存才算，别重画把填的字冲掉
    if (b.dataset.ttab) titleTab = b.dataset.ttab;
    if (b.dataset.title) S.setProfile({ title: b.dataset.title });
    if (b.dataset.frame) S.setProfile({ frame: b.dataset.frame === 'none' ? '' : b.dataset.frame });
    sfx.tap();
    m.el.innerHTML = draw(); bind();
  });
}

// withGender：家长中心、第一次创建时能选性别；孩子自己「改档案」不显示（性别选好以后只有家长能改）
export function profileForm(p = {}, unlocked = new Set(['pea', 'nut', 'sunflower', 'broom', 'star']), { withGender = false } = {}) {
  // 头像只列已经解锁的（当前用的排第一）；多了先显示一部分，点「看全部」展开（以前把没解锁的也全列出来，弹框三屏长）
  const cur = p.avatar || 'pea';
  const avatars = Object.keys(PLANTS).filter((k) => unlocked.has(k) || k === cur).sort((a, b) => (b === cur) - (a === cur));
  const locked = Object.keys(PLANTS).length - avatars.length;
  return `
    <div class="field"><label for="f-nick">昵称（不用写真名）</label><input id="f-nick" maxlength="12" value="${esc(p.nickname || '')}" placeholder="比如：豆豆队长"></div>
    <div class="field"><label>选一个头像</label>
      <div class="avatar-pick ${avatars.length > 12 ? 'fold' : ''}">${avatars.map((k) => `<button type="button" data-av="${k}" class="${cur === k ? 'sel' : ''}" aria-label="${PLANTS[k].name}">${plantSvg(k, 56)}</button>`).join('')}${avatars.length > 12 ? `<button type="button" class="av-more" data-avmore>看全部 ${avatars.length} 个</button>` : ''}</div>
      ${locked ? '<div class="muted av-note">玩着玩着还能解锁更多头像</div>' : ''}
    </div>
    <div class="row pf-row">
      <div class="field" style="flex:1"><label for="f-bday">生日</label><input id="f-bday" type="date" value="${esc(p.birthday || '')}"></div>
      <div class="field" style="flex:1"><label for="f-grade">年级</label>
        <select id="f-grade">${['', '一年级', '二年级', '三年级', '四年级', '五年级', '六年级', ...(/^初/.test(p.grade || '') ? [p.grade] : [])].map((g) => `<option value="${g}" ${g === (p.grade || '') ? 'selected' : ''}>${g === '六年级' ? '六年级（先按五年级的课）' : g || '选择年级'}</option>`).join('')}</select></div>
    </div>
    ${withGender ? `<div class="field"><label>性别</label><div class="seg pf-gender">${[['boy', '男孩'], ['girl', '女孩']].map(([g, l]) => `<button type="button" data-gender-pick="${g}" class="${p.gender === g ? 'on' : ''}">${l}</button>`).join('')}</div></div>` : ''}`;
}

export function bindAvatarPick(root) {
  root.querySelector('.pf-gender')?.addEventListener('click', (e) => {
    const b = e.target.closest('button[data-gender-pick]');
    if (!b) return;
    root.querySelectorAll('.pf-gender button').forEach((x) => x.classList.toggle('on', x === b));
  });
  root.querySelector('.avatar-pick').addEventListener('click', (e) => {
    if (e.target.closest('[data-avmore]')) { root.querySelector('.avatar-pick').classList.remove('fold'); e.target.closest('[data-avmore]').remove(); return; }
    const b = e.target.closest('button[data-av]');
    if (!b || b.disabled) return;
    root.querySelectorAll('.avatar-pick button').forEach((x) => x.classList.remove('sel'));
    b.classList.add('sel');
  });
}

export function readProfileForm(root) {
  return {
    nickname: root.querySelector('#f-nick').value.trim(),
    avatar: root.querySelector('.avatar-pick .sel')?.dataset.av || 'pea',
    birthday: root.querySelector('#f-bday').value,
    grade: root.querySelector('#f-grade').value,
    ...(root.querySelector('.pf-gender') ? { gender: root.querySelector('.pf-gender .on')?.dataset.genderPick || '' } : {}),
  };
}


// ---------- 这台设备第一次连上家里的数据 ----------
// 本机已有没同步过的数据（比如服务器连不上时在手机上试用建的档案）：
// 缺密钥就请家长输入；服务器上已经有数据就让家长选用哪一份，不直接合并（store.js 里的 firstSync）
let connectBox = null;
let connectSkipped = false;
export function firstConnect({ force = false } = {}) {
  if (connectBox || (connectSkipped && !force)) return;
  const st = S.getSyncStatus();
  if (!st.firstSync && !(st.needKey && S.hasUnsyncedLocal())) return;
  const m = modal('', { className: 'dr-modal', dismissible: false, onClose: () => { connectBox = null; } });
  connectBox = m; m.el.parentElement.classList.add('dr-at', todCls()); m.el.parentElement.insertAdjacentHTML('afterbegin', doorScene(false)); // 站在花园门口选，后面不露出别的页面
  const draw = (err = '') => {
    const s = S.getSyncStatus();
    if (s.firstSync) {
      const { local, remote } = s.firstSync;
      // 两段都靠左（dr-lt）；每段最后几个字用 dr-nw 绑在一起，不会单独掉一两个字到下一行
      const who = (k, end = '') => {
        const a = k.kids; if (!a.length) return end; let n = a.length - 1; if (n && (a[n - 1] + a[n]).length < 8) n--; // 最后一个名字很短，就和前面那个绑在一起
        return `（${a.slice(0, n).map((x) => `${esc(x)}、`).join('')}<span class="dr-nw">${a.slice(n).map(esc).join('、')}）${end}</span>`;
      };
      if (s.firstSync.other) { // 换成了别家的密钥：两家的记录绝不合在一起，只能换家，或者把密钥换回去
        m.el.innerHTML = `
        <h3>${uiIcon('lock', 26)} 这是另一家的密钥</h3>
        <div class="muted dr-lt" style="margin:6px 0">这台设备上：<b>${local.events} 条</b>记录${who(local, '，')}<span class="dr-nw">是原来那家的。</span></div>
        <div class="muted">新密钥那一家：${remote.events ? `<b>${remote.events} 条</b>记录${who(remote, '。')}` : '还没有记录。'}</div>
        <div class="banner" style="margin-top:10px">换过去以后，这台设备只看得到新的那一家。原来那家已经同步过的都在服务器上，填回原来的<span class="dr-nw">密钥就能看到。</span></div>
        ${err ? `<div class="banner danger" style="margin-top:10px">${esc(err)}</div>` : ''}
        <div class="row even-btns modal-foot" style="margin-top:14px"><button class="btn ghost" data-a="later">先不换</button><button class="btn" data-a="server">换成这一家</button></div>`;
        return;
      }
      m.el.innerHTML = `
        <h3>🏡 家里已经有数据了</h3>
        <div class="muted dr-lt" style="margin:6px 0">这台设备上：<b>${local.events} 条</b>记录${who(local, '，')}还没和家里同步过，可能是没连上服务器时<span class="dr-nw">试用留下的。</span></div>
        <div class="muted">家里的数据：<b>${remote.events} 条</b>记录${who(remote, '。')}</div>
        <div class="banner" style="margin-top:10px">一般选「用家里的数据」：这台设备上的记录不要了（会在这台设备上另存一份），家长密码也换回<span class="dr-nw">平时用的那个。</span></div>
        ${err ? `<div class="banner danger" style="margin-top:10px">${esc(err)}</div>` : ''}
        <div class="modal-foot" style="margin-top:14px">
          <button class="btn block" data-a="server">用家里的数据</button>
          <div class="row even-btns" style="margin-top:8px"><button class="btn small ghost" data-a="later">以后再说</button><button class="btn small ghost" data-a="merge">两份合并…</button></div>
        </div>`;
    } else {
      m.el.innerHTML = `
        <h3>🔐 连接家里的数据</h3>
        <div class="muted" style="margin:6px 0">这台设备还没和家里的数据连过。输入家庭密钥后，会先问你用哪一份数据，不会直接合并。</div>
        <input class="dr-in" id="fc-key" type="password" autocomplete="off" spellcheck="false" placeholder="家庭密钥" aria-label="家庭密钥">
        <div class="dr-er" role="alert">${esc(err)}</div>
        <div class="row even-btns modal-foot" style="margin-top:4px"><button class="btn ghost" data-a="later">先不连</button><button class="btn" data-a="key">连接</button></div>`;
    }
  };
  m.el.addEventListener('click', async (e) => {
    const b = e.target.closest('button[data-a]');
    if (!b || b.disabled) return;
    const a = b.dataset.a;
    if (a === 'later') {
      connectSkipped = true; // 这次打开不再自动弹；家长中心「保存密钥 / 立即同步」会再问
      m.close();
    } else if (a === 'key') {
      const k = m.el.querySelector('#fc-key').value.trim();
      if (!k) return;
      S.setFamilyKey(k);
      b.disabled = true;
      await S.syncNow({ force: true });
      const s = S.getSyncStatus();
      if (s.firstSync) draw();
      else if (s.online) { m.close(); toast('✅ 已连上家里的数据'); }
      else draw(S.syncWords());
    } else if (a === 'server') {
      const other = S.getSyncStatus().firstSync?.other;
      if (!S.useServerData()) { draw('没拿到家里的数据，请重新连接'); return; }
      m.close();
      if (other) { S.flushSave?.(); location.reload(); return; } // 换了一家：从头打开，没有档案的会先建档
      toast('✅ 已换成家里的数据');
    } else if (a === 'merge') {
      const n = S.getSyncStatus().firstSync?.local.events || 0;
      const ok = await confirmBox({ title: '确定把两份合并吗？', body: `这台设备上的 ${n} 条记录会永久加进家里的数据，以后删不掉；孩子档案、家长密码和设置会按修改时间取较新的那份。`, ok: '合并', danger: true });
      if (!ok) return;
      b.disabled = true;
      await S.mergeLocalData();
      const s = S.getSyncStatus();
      if (s.online) { m.close(); toast('✅ 已合并'); } else draw(S.syncWords());
    }
  });
  draw();
}

// ---------- 第 25 轮：创建档案流程（docs/design/2026-12-06-第25轮创建档案流程出图提示词.md） ----------


// ---------- 交互 ----------

async function onTask(key, btn) {
  const t = S.findTask(key);
  const rw = S.taskReward(t);
  const { surprise, focus } = rw;
  const early = key === 'hw_all' && S.hwEarly()?.now ? S.hwEarly() : null;
  const sun = rw.sun + (early ? early.sun : 0);
  // 这个月被说「这次不算」太多次：提交前多问一句，免得先点了再说
  const rj = S.recentRejects();
  if (rj >= S.REJECT_WARN && !await confirmBox({ title: '真的做完了吗？', body: `这个月有 ${rj} 次被爸爸妈妈说「这次不算」。<br>真的做完了再点，才拿得到阳光哦。`, ok: '真的做完了', cancel: '还没做完' })) return;
  const r = await askPin({ title: `确认：${t.label}`, sub: `完成后获得 ${sun} 阳光${surprise ? '（今日惊喜双倍！）' : focus ? '（本周主攻双倍！）' : ''}${early ? `（${early.hour} 点前写完 +${early.sun}）` : ''}`, allowLater: true });
  if (!r) return;
  let ev;
  try {
    ev = S.completeTask(key, { approved: r === true });
  } catch (err) { toast(`⚠️ ${esc(err.message)}`); return; }
  // 分科作业都打完了：自动记上「今天作业全部写完」
  const hw = ev?.autoHw;
  const hwLine = hw ? `<br>几科作业都写完啦，自动记上「今天作业全部写完」${r === true ? ` +${hw.sun}` : ''}` : '';
  if (r === true) {
    sfx.sun();
    flySun(btn, sun + (hw?.sun || 0));
    toast(`${sunSvg(24)} +${sun}  种下了一株${PLANTS[CATEGORIES[t.cat].plant].name}！${surprise ? ' 🎁 惊喜双倍！' : ''}${hwLine}`, hw ? 'badge' : '');
  } else laterToast(ev, hwLine);
}

// 换游戏时间：选 10 / 20 / 30 / 60 分钟
function openGameTime() {
  const d = S.derive();
  const s = S.settings();
  const left = d.minutesLeft;
  const m = modal(`
    <div class="bm-head"><h3>换游戏时间</h3></div>
    <div class="gt-chips"><span class="tk-tag ${left ? 'green' : 'warn'} big">今天还能换 ${left} 分钟</span><span class="tk-tag big">${s.rate} 阳光 = 1 分钟</span>${s.familyNight >= 0 ? `<span class="tk-tag gold big">每${WEEKDAYS[s.familyNight]}家庭游戏夜不用阳光</span>` : ''}</div>
    <div class="minutes gt-min">${[10, 20, 30, 60].map((n) => {
      const cost = n * s.rate;
      const ok = n <= left && cost <= d.balance;
      return `<button data-min="${n}" ${ok ? '' : 'disabled'}>${n}<em>分钟</em><small>${sunSvg(14)} ${cost}</small></button>`;
    }).join('')}</div>
    ${d.gateOpen ? '' : `<div class="tk-note gold">${uiIcon('lock', 18)} 作业全部写完后，今天的上限从 ${s.preGateCap} 分钟升到 ${s.dailyCap} 分钟</div>`}`, { close: true, className: 'bm-modal' });
  m.el.addEventListener('click', (e) => {
    const b = e.target.closest('button[data-min]');
    if (!b || b.disabled) return;
    m.close();
    onExchange(Number(b.dataset.min), b);
  });
}

async function onExchange(minutes, btn) {
  const s = S.settings();
  // 有攒钱目标时提醒一句：换完离目标还差多少（只提醒，不拦着）
  const g = S.goal();
  const after = S.derive().balance - minutes * s.rate;
  const goalTip = g && after < g.price ? ` · ⭐ 换完离「${g.reward.label}」还差 ${g.price - Math.max(0, after)}` : ''; // askPin 自己会转义
  const ok = await askPin({ title: `兑换 ${minutes} 分钟游戏`, sub: `花费 ${minutes * s.rate} 阳光${goalTip}` });
  if (ok !== true) return;
  try {
    S.exchangeMinutes(minutes);
  } catch (err) { toast(`⚠️ ${esc(err.message)}`); return; }
  sfx.coin();
  const m = modal(`
    <h3>🎮 换到了 ${minutes} 分钟！</h3>
    <div class="muted">要开始计时吗？时间到了会响铃提醒。</div>
    <div class="row even-btns" style="margin-top:14px"><button class="btn ghost" data-a="no">等会儿再说</button><button class="btn" data-a="go">开始计时 ⏱️</button></div>`);
  m.el.addEventListener('click', (e) => {
    const a = e.target.closest('button')?.dataset.a;
    if (a === 'go') startTimer(minutes);
    if (a) m.close();
  });
}

// 合买：选出多少阳光（不用密码，自己还能取回；凑够后「一起兑换」才要密码）
function openPledge(key) {
  const r = S.rewardList().find((x) => x.key === key);
  const d = S.derive();
  const price = S.rewardPrice(r);
  const need = price - (d.pools[key]?.total || 0);
  const max = Math.min(need, d.balance);
  const opts = [...new Set([20, 50, 100, 200].filter((n) => n < max).concat(max))].filter((n) => n > 0);
  const m = modal(`
    <h3>🤝 合买：${esc(r.label)}</h3>
    <div class="muted">全家一起凑 ${price} 阳光，还差 <b>${need}</b>。你现在有 ${d.balance} 阳光，出的阳光凑够前随时能取回。</div>
    <div class="pledge-opts">${opts.map((n) => `<button class="btn ${n === max ? 'sun' : 'ghost'}" data-n="${n}">${sunSvg(18)} ${n}${n === need ? '（凑齐）' : n === d.balance ? '（全部）' : ''}</button>`).join('')}</div>
    <div class="row" style="margin-top:14px"><button class="btn ghost" data-a="x">先不出</button></div>`);
  m.el.addEventListener('click', (e) => {
    const b = e.target.closest('button');
    if (!b) return;
    if (b.dataset.a === 'x') { m.close(); return; }
    if (b.dataset.n) {
      try { S.pledge(key, Number(b.dataset.n)); } catch (err) { toast(`⚠️ ${esc(err.message)}`); return; }
      m.close(); sfx.coin();
      const p = S.derive().pools[key];
      toast(p && p.total >= price ? '🎉 凑齐了！可以一起兑换啦' : `🤝 出了 ${b.dataset.n} 阳光，还差 ${price - (p?.total || 0)}`, 'badge');
      render();
    }
  });
}

async function onFamilyBuy(key) {
  const r = S.rewardList().find((x) => x.key === key);
  const pool = S.derive().pools[key];
  const ok = await askPin({ title: `一起兑换：${r.label}`, sub: Object.entries(pool?.byKid || {}).map(([k, v]) => `${S.kidName(k)} 出了 ${v}`).join('，') });
  if (ok !== true) return;
  try { S.familyBuy(key); } catch (err) { toast(`⚠️ ${esc(err.message)}`); return; }
  sfx.win(); confetti(80);
  toast(`🎟️ 兑换成功：${esc(r.label)}，兑换券放进「券包」了`, 'badge');
  render();
}

async function onReward(key) {
  const r = S.rewardList().find((x) => x.key === key);
  const ok = await askPin({ title: `兑换：${r.label}`, sub: `花费 ${S.rewardPrice(r)} 阳光` });
  if (ok !== true) return;
  try {
    S.buyReward(key);
  } catch (err) { toast(`⚠️ ${esc(err.message)}`); return; }
  sfx.win();
  confetti(50);
  if (S.profile()?.goal === key) S.setGoal(null); // 目标兑换到了，清掉
  toast(`🎟️ 兑换成功：${esc(r.label)}，兑换券放进「券包」了`, 'badge');
  render();
}


// ---------- 悄悄话（整屏页面）：「说出来」坦白 + 「我的悄悄话」看说过的话和爸爸妈妈的回复 ----------
export function whisperStatus(z) {
  if (z.redeemedBy) return ['done', '已赶走'];
  if (z.expired) return ['gone', '已离开'];
  return ['on', '还在草坪上'];
}
const dayCN = (day) => `${Number(day.slice(5, 7))} 月 ${Number(day.slice(8))} 日`;

// 2026-12-04 第 14 轮：写一封信投进邮筒（横幅 + ①便签 ②信纸 ③投进邮筒）
function confessFormHtml(v) {
  const U = '/sprites/ui/';
  return `<div class="panel wh-form v2">
    <div class="wh-head"><img class="wh-head-bg" src="${U}wh_say_head_v2.webp" alt="" draggable="false">
      <div class="wh-head-txt"><b>悄悄告诉爸爸妈妈</b><span class="wh-brave"><img src="${U}wh_brave.webp" alt="" draggable="false"><span>自己说出来<br><b>不扣阳光</b></span></span></div></div>
    <div class="wh-label n"><em>1</em>想说什么？</div>
    <button class="ui-card wh-talk ${v.key === TALK.key ? 'sel' : ''}" data-wk="${TALK.key}" aria-pressed="${v.key === TALK.key}"><img class="wh-tk" src="${U}wh_talk.webp" width="44" height="44" alt="" draggable="false"><span><b>${TALK.label}</b><small>难过、委屈、有话想讲</small></span>${v.key === TALK.key ? `<img class="wh-seal" src="${U}wh_seal_v2.webp" alt="" draggable="false">` : ''}</button>
    <div class="wh-or">做错了事，也可以自己说出来</div>
    <div class="wh-picks v2">${ZOMBIES.map((z) => `<button class="wh-pick v2 ${v.key === z.key ? 'sel' : ''}" data-wk="${z.key}"><img class="wh-pick-bg" src="${U}wh_note.webp" data-fill alt="" draggable="false">${zombieSvg(z.key, 52)}<span>${esc(z.label)}</span>${v.key === z.key ? `<img class="wh-seal" src="${U}wh_seal_v2.webp" alt="" draggable="false">` : ''}</button>`).join('')}</div>
    <label class="wh-label n" for="wh-note"><em>2</em>写给爸爸妈妈 <span class="muted">（可以不写）</span></label>
    <div class="wh-letter"><img class="wh-letter-bg" src="${U}wh_letter.webp" data-fill alt="" draggable="false">
      <textarea id="wh-note" class="wh-note v2" maxlength="60" rows="4" placeholder="${v.key === TALK.key ? '比如：今天有点难过，想让你陪陪我' : '比如：今天数学作业没写完，我明天早上补'}">${esc(v.note)}</textarea></div>
    <button class="btn block wh-send ${v.key ? 'sun' : ''}" data-wsay ${v.key ? '' : 'disabled'}>${v.key ? `<img class="wh-send-env" src="${U}wh_envelope.webp" alt="" draggable="false">投进邮筒` : '先选上面一张便签'}</button>
  </div>`;
}

function confessListHtml(d) {
  const list = d.zombies.filter((z) => z.confessed).sort((a, b) => b.ts - a.ts);
  // 空的时候教孩子怎么用：三步 + 不扣阳光 + 直接去说（2026-12-04）
  if (!list.length) {
    const st = (n, ic, b, sm) => `<div class="wh-step"><span class="wh-step-ic">${ic}<em>${n}</em></span><b>${b}</b><small>${sm}</small></div>`;
    return `<div class="wh-guide">
      <div class="wh-guide-art"><img src="/sprites/ui/wh_mailbox.webp" alt=""></div>
      <b class="wh-guide-tt">还没有说过悄悄话</b>
      <div class="wh-guide-sub">做错了事、心里不开心，都可以悄悄告诉爸爸妈妈</div>
      <div class="wh-steps">${st(1, uiIcon('mail', 30), '选一张便签', '只想说说也行')}<i>›</i>${st(2, uiIcon('pencil', 30), '写一句话', '可以不写')}<i>›</i>${st(3, uiIcon('heart', 30), '等爸妈回信', '回了这里能看')}</div>
      <div class="wh-guide-tip">${uiIcon('heart', 20)}<span>自己说出来，<b>都不扣阳光</b></span></div>
      <button class="btn block wh-guide-go" data-wtab="say">${uiIcon('pencil', 20)} 去说一句</button>
    </div>`;
  }
  return list.map((z) => {
    const def = ZOMBIES.find((x) => x.key === z.key);
    const [st, stText] = z.talk ? (z.reply ? ['done', '回信了'] : ['gone', '寄出了']) : whisperStatus(z);
    return `<div class="wh-item">
      <div class="wh-ihead"><span class="wh-date"><img class="wh-env ${z.reply ? 'open' : ''}" src="/sprites/ui/wh_envelope.webp" alt="" draggable="false">${dayCN(z.day)}</span><span class="wh-st st-${st}">${stText}</span></div>
      <div class="wh-what">${zombieSvg(z.key, 44)}<b>${esc(z.label)}</b></div>
      ${z.note ? `<div class="wh-bubble me"><small>我说</small>${esc(z.note)}</div>` : ''}
      ${z.reply ? `<div class="wh-bubble pa"><small>${uiIcon('heart', 16)} 爸爸妈妈 · ${dayCN(z.reply.day)}</small>${esc(z.reply.note)}</div>`
        : `<div class="wh-wait">${uiIcon('timer', 18)} 等爸爸妈妈回复…</div>`}
      ${st === 'on' && def?.redeem ? `<div class="wh-redeem">${uiIcon('shield', 18)}<span>赶走办法：${esc(def.redeem)}</span></div>` : ''}
    </div>`;
  }).join('');
}

export function openConfess(tab = 'say') {
  const v = { tab, key: null, note: '' };
  const pg = openPage('悄悄话', () => {
    const d = S.derive();
    const n = d.zombies.filter((z) => z.confessed).length;
    return `<div class="wh-page">
      <div class="seg big-seg wh-tabs">${SEG_TRACK}
        <button data-wtab="say" class="${v.tab === 'say' ? 'on' : ''}">${segOn(v.tab === 'say')}${uiIcon('pencil', 22)} 说出来</button>
        <button data-wtab="list" class="${v.tab === 'list' ? 'on' : ''}">${segOn(v.tab === 'list')}${uiIcon('mail', 22)} 我的悄悄话${n ? ` ${n}` : ''}</button>
      </div>
      ${v.tab === 'say' ? confessFormHtml(v) : `<div class="wh-list">${confessListHtml(d)}</div>`}
    </div>`;
  }, (b, redraw) => {
    if (b.dataset.wtab) { v.tab = b.dataset.wtab; sfx.tap(); redraw(); return true; }
    if (b.dataset.wk) { v.key = b.dataset.wk; sfx.tap(); redraw(); return true; }
    if (b.dataset.wsay != null) {
      const talk = v.key === TALK.key;
      try { if (talk) S.sayTalk(v.note); else S.confess(v.key, v.note.trim()); } catch (err) { toast(`⚠️ ${esc(err.message)}`); return true; }
      sfx.win();
      const fly = document.createElement('img');
      fly.className = 'wh-fly'; fly.src = '/sprites/ui/wh_envelope.webp'; fly.alt = '';
      document.body.appendChild(fly); setTimeout(() => fly.remove(), 1100);
      // 投完切到「我的悄悄话」：那里写着赶走它的办法
      toast(`${uiIcon('heart', 18)} ${talk ? '寄出去了' : '你很勇敢'}！爸爸妈妈看到后会回复你`, 'badge');
      Object.assign(v, { key: null, note: '', tab: 'list' });
      redraw();
      return true;
    }
    return false;
  });
  pg.m.el.addEventListener('input', (e) => { if (e.target.id === 'wh-note') v.note = e.target.value; });
}

// ---------- 游戏计时 ----------

const LS_TIMER_BASE = NO_SYNC ? 'garden-guard-test-timer' : 'garden-guard-timer';
// 每个孩子一个倒计时（第一个孩子沿用老的存储名），兄弟俩在同一台平板上换时间不会互相覆盖
const timerKey = (kid = S.currentKid()) => (kid === S.FIRST_KID ? LS_TIMER_BASE : `${LS_TIMER_BASE}-${kid}`);
let notifyTimer = null;

// 时间到了发一条系统通知：孩子切到别的游戏里时也能看到（需要孩子同意通知权限；浏览器在后台被冻结时可能会晚一点）
async function scheduleTimeUpNotice(end, name) {
  clearTimeout(notifyTimer);
  if (!('Notification' in window) || Notification.permission !== 'granted') return;
  notifyTimer = setTimeout(async () => {
    const opts = { body: `${name}，游戏时间到啦！回花园看看吧 🌻`, icon: 'icon-192.png', tag: `timeup-${name}`, vibrate: [200, 100, 200] };
    try {
      const reg = await navigator.serviceWorker?.getRegistration();
      if (reg) reg.showNotification('⏰ 游戏时间到', opts); else new Notification('⏰ 游戏时间到', opts);
    } catch { /* ignore */ }
  }, Math.max(0, end - Date.now()));
}
let timerTick = null;
function startTimer(minutes) {
  try { localStorage.setItem(timerKey(), String(Date.now() + minutes * 60_000)); } catch { /* 无痕模式下不保存 */ }
  // 点「开始计时」时顺便问一次通知权限（浏览器要求在点击时才能问）
  if ('Notification' in window && Notification.permission === 'default') Notification.requestPermission().then(() => runTimer()).catch(() => {});
  runTimer();
}
function runTimer() {
  clearInterval(timerTick);
  let end = 0;
  const key = timerKey();
  try { end = Number(localStorage.getItem(key)) || 0; } catch { /* ignore */ }
  const chip = $('#timer-chip');
  clearTimeout(notifyTimer);
  if (!end) { chip.hidden = true; return; }
  if (end > Date.now()) scheduleTimeUpNotice(end, S.profile()?.nickname || '');
  let rang = false;
  const draw = () => {
    const left = Math.round((end - Date.now()) / 1000);
    chip.hidden = false;
    if (left <= 0) {
      chip.classList.add('over');
      patchInto(chip, deEmoji('⏰ 游戏时间到！<button class="btn small ghost" id="timer-off">知道了</button>'), null);
      if (!rang) { rang = true; sfx.alarm(); }
    } else {
      chip.classList.remove('over');
      const m = Math.floor(left / 60); const s = left % 60;
      // 每秒只改时间文字，按钮留着（以前每秒连按钮一起重建，正好那一下点「结束」会点空）
      patchInto(chip, deEmoji(`🎮 ${m}:${String(s).padStart(2, '0')} <button class="btn small ghost" id="timer-off">结束</button>`), null);
    }
    $('#timer-off').onclick = () => {
      try { localStorage.removeItem(key); } catch { /* ignore */ }
      clearInterval(timerTick); clearTimeout(notifyTimer); chip.hidden = true;
    };
  };
  draw();
  timerTick = setInterval(draw, 1000);
}

// ---------- 送种子给兄弟 ----------


// ---------- 渲染 ----------

// ---------- 谁在玩？（家里有两个以上孩子、设备共用时） ----------

let timerKid = null; // 倒计时显示的是哪个孩子的
let pickedKid = null; // 这次打开后，已经输过密码进来的孩子
let forcePick = false; // 点了「换人」：专用设备也要出选人页
let pickerIntro = true; // 选人页的卡片只在第一次出现时弹一下（数据同步引起的重画不再弹）
function picking() {
  if (S.kids().length < 2) return false;
  if (forcePick) return true;
  if (S.boundKid() && S.boundKid() === S.currentKid()) return false;
  return pickedKid !== S.currentKid();
}
function lockToPicker({ force = true } = {}) {
  forcePick = force;
  pickedKid = null;
  pickerIntro = true;
  render();
}

// 选人页 = 花园门口（12-30 和登录同一个地方，js/door.js）：孩子的植物站在树墩舞台上，名字写在木牌上；点谁，谁的舞台亮起光圈、植物跳一下再进花园
// 不显示等级和阳光：选人页上不比较兄弟俩。图在 /sprites/picker/；没下到也有底色、名字、绿按钮，照样能点
const PK_N = ['', 'pk-n1', 'pk-n2', 'pk-n3', 'pk-n4', 'pk-n5', 'pk-n6', 'pk-n7']; // 名字要整个写出来：拼出来的，小程序减肥时会当成没用的删掉
// 几个孩子怎么排：两个、三个一排，四个两排，五六个一排三个，再多可以往下滑（styles.css 的 .pk-n*）
const PK_DIR = '/sprites/picker/';
let pkBusy = false; // 点了一个孩子、光圈还在亮：别的点击先不理
const nameSize = (n) => { let w = 0; for (const c of n) w += c.charCodeAt(0) > 255 ? 2 : 1; return w <= 11 ? '' : /^[\x20-\x7e]+$/.test(n) ? 'two en' : 'two'; }; // 长名字写两行，不截断

function pickerView() {
  $('#topbar').hidden = true;
  $('#tabbar').hidden = true;
  pkBusy = false;
  const list = S.kids(); const n = list.length;
  $('#view').innerHTML = `
    <div class="${doorCls()} picker ${PK_N[Math.min(n, 7)]}${pickerIntro ? ' intro' : ''}">${doorScene(false)}
      <div class="pk-top"><h1>谁来花园？<u aria-hidden="true">谁来花园？</u></h1><span><b class="pk-hi">${hello(doorTod())}</b>点你自己的头像${list.some((k) => k.pinHash) ? '，输入你的密码' : ''}</span></div>
      <div class="pk-grid">${list.map((k, i) => {
        const av = k.avatar || 'pea';
        return `<button class="pk-card" data-pick="${k.id}" style="--i:${i}">
          <span class="pk-lock">${uiIcon('lock', 16)}${k.pinHash ? '要密码' : '没设密码'}</span>
          <span class="pk-isle">
            <img class="pk-stage" src="${PK_DIR}stage_v2.webp" alt="" draggable="false" data-fill>
            <img class="pk-glow" src="${PK_DIR}glow_v2.webp" alt="" draggable="false" data-fill>
            <span class="pk-plant">${plantSvg(av, 150, false, S.skinOf(av, k.id))}</span>
          </span>
          <span class="pk-sign ${nameSize(k.nickname)}"><img src="/sprites/hall1/ui_sign.webp" alt="" draggable="false" data-fill><b>${esc(k.nickname)}</b></span>
          <span class="pk-go"><img src="${PK_DIR}btn_go_v2.webp" alt="" draggable="false" data-fill><b>进入花园</b></span>
        </button>`;
      }).join('')}</div>
      <button class="pk-parent" id="pk-parent"><img src="${PK_DIR}parent_v2.webp" alt="" draggable="false" data-fill><b>家长中心</b></button>
    </div>`;
  pickerIntro = false;
}

async function onPick(id) {
  const k = S.kids().find((x) => x.id === id);
  if (!k || pkBusy) return;
  sfx.tap();
  // 先让他的舞台亮起光圈、植物跳一下，再问密码 / 进花园
  const card = $(`#view .pk-card[data-pick="${id}"]`);
  if (card) {
    pkBusy = true;
    card.classList.add('picked');
    await new Promise((r) => setTimeout(r, reducedMotion.matches ? 150 : 520));
    pkBusy = false;
  }
  if (k.pinHash) {
    const ok = await askPin({ title: `${k.nickname}，输入你的密码`, sub: '这是你自己的 4 位密码，不要告诉兄弟哦', who: id, face: plantSvg(k.avatar || 'pea', 110, false, S.skinOf(k.avatar || 'pea', id)), className: 'dr-modal dr-pin' });
    if (ok !== true) { card?.classList.remove('picked'); return; }
  }
  pickedKid = id;
  forcePick = false;
  S.setCurrentKid(id);
  tab = 'home';
  render();
  // 还没设自己的密码：每台设备只提醒一次（以前每次选人都弹，盖住顶栏）；档案页一直有一行提示
  if (!k.pinHash && !S.guideSeen('nopin', id)) { S.markGuide('nopin', id); toast(`${uiIcon('lock', 16)} 你还没有自己的密码，请爸爸妈妈在家长中心 →「孩子」里设置`); }
}

startUsage(NEWS[0].id); startClock(); // 在 app 里玩了多久、每天的上限：都在 playtime.js

// 课堂内容按需加载完了：正在看课堂页就重画一下
window.addEventListener('learn-ready', () => { if (tab === 'study') render(); });

// 共用设备：离开超过 5 分钟再回来，要重新选人
let hiddenAt = 0;
document.addEventListener('visibilitychange', () => {
  if (document.hidden) { hiddenAt = Date.now(); return; }
  if (hiddenAt && wakeTod(Date.now() - hiddenAt) && $('#view .picker') && !isBusy()) render(); // 门口的早晚跟着换
  if (hiddenAt && Date.now() - hiddenAt > 5 * 60_000 && S.kids().length > 1 && !S.boundKid() && !isBusy()) lockToPicker({ force: false });
});

function topbarH() { return $('#topbar')?.offsetHeight || 0; }
function syncTopbarH() { document.documentElement.style.setProperty('--topbar-h', `${topbarH()}px`); }
window.addEventListener('resize', syncTopbarH);

let lastRenderTab = null;
// 图多的几页第一次进来：图齐了再一起露出来（loading.js 的 pageLoad），不再一张一张蹦出来
function waitPage() {
  const v = $('#view'); const sub = tab === 'sport' ? advWorld || sportSec : tab === 'shop' ? shopSec + skinTheme : tab === 'study' ? studySecNow() : tab === 'plants' ? plantMode : tab === 'tasks' ? taskSec : tab === 'me' ? meSec : '';
  const kind = tab === 'home' ? 'boot' : tab === 'study' ? 'study' : tab === 'sport' && ['adv', 'dg', 'chess'].includes(sportSec) ? sportSec : 'page';
  seePage(`${tab}/${tab === 'sport' ? sportSec : tab === 'shop' ? shopSec : sub}`); // 使用统计
  if (v.querySelector('.ld-in-page')) return; // 代码还没到，等它到了再看图
  pageLoad(`${tab}/${sub}`, kind, v, '.hm-scene img, .rm img, .lb-bg, .wl-bg, .dg-tw4bg', tab === 'study' ? { ms: 4000 } : {}); // 课堂等代码的时候已经等过一段（study.js）：两段加起来 8 秒没有图到才放行
}
// 12-27：连着记几条（一局打完记成绩、阳光、打开标记、勋章……）只重画一次。以前每记一条就马上重画一遍，记录多了手机上会卡
let renderDue = false; // 有记录变了，还没重画
const soon = typeof queueMicrotask === 'function' ? (fn) => queueMicrotask(fn) : (fn) => Promise.resolve().then(fn); // 小程序里老一点的基础库没有 queueMicrotask
export function render() {
  renderDue = false; // 这一次画的就是最新的，等着的那次不用再画
  if (!S.profile() || !S.settings().pinHash) { lastRenderTab = null; onboarding(); return; }
  const pk = picking();
  $('#view').classList.toggle('pk-mode', pk); // 选人页铺满整屏（不留页面边距）
  if (pk) { lastRenderTab = null; pickerView(); pageLoad('pick', 'boot', $('#view'), 'img'); $('#timer-chip').hidden = true; timerKid = null; return; }
  if (timerKid !== S.currentKid()) { timerKid = S.currentKid(); runTimer(); }
  // 二级页面（冒险里点进某个世界）：去掉顶栏，让关卡地图多露出一截；自己有「‹ 返回」那条木头栏
  const sub = inSubPage();
  $('#view').classList.toggle('sub-mode', sub);
  if (sub) $('#topbar').hidden = true; else renderTopbar();
  syncTopbarH();
  renderTabbar();
  const views = { home: homeView, tasks: tasksView, study: studyTabHtml, sport: sportView, plants: plantsView, shop: shopView, badges: badgesView, me: meView };
  const same = lastRenderTab === tab;
  const keepX = same ? hScrollState($('#view')) : [];
  lastRenderTab = tab;
  // 同一个页签里重画（点标签、筛选、数据变了）：只改变了的地方（patch.js），图片不重载、小程序里不闪；换页签才整块重建（有进场动画）
  if (same) patchInto($('#view'), deEmoji(views[tab]()), null);
  else $('#view').innerHTML = deEmoji(views[tab]());
  revealActive($('#view'), keepX); waitPage();
  collectCelebrations();
  // 约定变了先确认约定，再看庆祝
  if (!checkRules()) runCelebrations();
  // 第一次进任务页、商店页：带路讲一下（有弹框开着就等下次）
  if (GUIDES[tab] && !S.guideSeen(tab)) { const k = tab; setTimeout(() => openGuide(k), 350); } // 记下是哪一页的（0.35 秒里切了页，openGuide 自己会不弹）
  if (tab === 'home' && !S.guideSeen('tour20')) setTimeout(() => openTour(), 700);
  if (tab === 'sport' && sportSec && !advWorld && !HOW_PLAYED[sportSec]?.(S.derive())) { const k = sportSec; howOnce(k, () => tab === 'sport' && sportSec === k && !advWorld); }
}

// ---------- 第一次进任务页、商店页的带路讲解（这台设备上每个孩子看一次） ----------
const GUIDES = {
  tasks: [
    ['tasks', '做完就点「完成了！」', '爸爸妈妈确认后拿到阳光，花园里多一株植物。'],
    ['book', '作业最重要', '作业全部写完，今天的游戏时间才全部打开。'],
    ['target', '每天选 3 件事', '都做完多给阳光。「本周主攻」阳光翻倍。'],
  ],
  shop: [
    ['shop', '阳光能换什么', `进「换奖励」，想要哪个就点右上角的${starImg(14, true)}，星星变金色就是你的目标，首页会告诉你还差多少。`],
    ['coins', '花在哪里，你来决定', '阳光花在游戏里，现实里能换的就少了。'],
    ['gift', '兑换以后', '告诉爸爸妈妈，等他们兑现。'],
  ],
};
// ---------- 新手导览：第一次打开时在花园弹一次（每台设备每个孩子一次）；「我的家 › 更新」里能再看 ----------
// 2.33 从 7 步减到 3 步：只说「做任务、拿阳光、去玩」，别的玩法等孩子自己走到那里再说；不写「哪里 → 哪里」
const TOUR = [
  ['pencil', '做任务', '写完作业、做好一件事，就到「任务」里点「完成了！」'],
  ['coins', '拿阳光', '爸爸妈妈点一下确认，阳光就到手。能换奖励，也能让植物升级'],
  ['gamepad', '去玩', () => (S.battleStatus().gift && S.battleStatus().left ? '今天先送你一局对战，去打打看' : '做完 1 个任务，就能打一局对战')],
];
// ---------- 「怎么玩」四步图解（learn/howto.js）：对战、一起守、冒险、地下城、棋局共用 ----------
export const openHow = (kind, o) => withLoad('page', () => require.async('../learn/lib/howto.js'), { mini: true, title: '怎么玩' }).then((x) => x.openHow(kind, o), () => null);
const dunWho = () => S.derive().events.filter((e) => e?.key === 'dn:cls').sort((x, y) => (x.ts || 0) - (y.ts || 0)).pop()?.c || 'sword'; // 雾海传说里现在玩的是谁
const howShown = new Set(); // 这次打开已经弹过的
// 第一次玩自动弹一次。ok()：过一会儿再看是不是还在那一页；over：本来就要盖在弹框上面（对战的出战页）
export function howOnce(kind, ok, over = false) {
  const id = `${S.currentKid()}:${kind}`;
  if (howShown.has(id) || S.guideSeen(`how_${kind}`)) return;
  setTimeout(() => {
    if (howShown.has(id) || !ok() || celebrating || (!over && document.querySelector('#modal-root .modal-bg'))) return;
    howShown.add(id); openHow(kind);
  }, 500);
}
const HOW_PLAYED = { adv: (d) => Object.values(d.adv).some((n) => n > 0), dg: (d) => d.dg.hero.lv > 1 || d.dg.towerBest > 0 || Object.values(d.dg.clears).some(Boolean), chess: (d) => d.chess.games > 0 };
export function openTour(force = false) {
  if (!force && (S.guideSeen('tour20') || tab !== 'home' || document.querySelector('#modal-root .modal-bg') || celebrating)) return;
  let i = 0;
  const m = modal('', { dismissible: false, className: 'guide-modal tour-modal', onClose: () => S.markGuide('tour20') });
  const draw = () => {
    const [ic, title, body0] = TOUR[i]; const body = typeof body0 === 'function' ? body0() : body0;
    const last = i === TOUR.length - 1;
    m.el.innerHTML = `<div class="gd-step"><small class="tour-tag">花园导览 · ${i + 1}/${TOUR.length}</small><span class="gd-ic">${uiIcon(ic, 52)}</span><b>${title}</b><p>${body}</p></div>
      <div class="gd-dots">${TOUR.map((_, j) => `<i class="${j === i ? 'on' : ''}"></i>`).join('')}</div>
      <div class="row even-btns">${i ? '<button class="btn ghost" data-gd="prev">上一步</button>' : '<button class="btn ghost" data-gd="skip">跳过</button>'}<button class="btn" data-gd="${last ? 'done' : 'next'}">${last ? '去玩！' : '下一步'}</button></div>`;
  };
  draw();
  m.el.addEventListener('click', (e) => {
    const b = e.target.closest('button[data-gd]');
    if (!b) return;
    sfx.tap();
    if (b.dataset.gd === 'next') { i++; draw(); return; }
    if (b.dataset.gd === 'prev') { i--; draw(); return; }
    m.close(); if (b.dataset.gd === 'done') go('sport');
  });
}

function openGuide(key) {
  if (S.guideSeen(key) || tab !== key || document.querySelector('#modal-root .modal-bg') || celebrating) return;
  const steps = GUIDES[key];
  if (!steps) return;
  let i = 0;
  const m = modal('', { dismissible: false, className: 'guide-modal', onClose: () => S.markGuide(key) });
  const draw = () => {
    const [ic, title, body] = steps[i];
    const last = i === steps.length - 1;
    m.el.innerHTML = `<div class="gd-step"><span class="gd-ic">${uiIcon(ic, 52)}</span><b>${title}</b><p>${body}</p></div>
      <div class="gd-dots">${steps.map((_, j) => `<i class="${j === i ? 'on' : ''}"></i>`).join('')}</div>
      <div class="row even-btns">${last ? '' : '<button class="btn ghost" data-gd="skip">跳过</button>'}<button class="btn" data-gd="${last ? 'done' : 'next'}">${last ? '知道啦！' : '下一步'}</button></div>`;
  };
  draw();
  m.el.addEventListener('click', (e) => {
    const b = e.target.closest('button[data-gd]');
    if (!b) return;
    sfx.tap();
    if (b.dataset.gd === 'next') { i++; draw(); return; }
    m.close();
  });
}

$('#view').addEventListener('click', async (e) => {
  const b = e.target.closest('button');
  if (!b || b.disabled) return;
  if (b.dataset.pick) { onPick(b.dataset.pick); return; }
  if ((b.dataset.dgtheme || b.dataset.dgtower) && !enter('dungeon')) return; // 地下城开打的门口
  if (onDungeonClick(b, () => render())) return;
  if (CHESS?.onChessClick(b, () => render())) return;
  if (b.dataset.plback != null) { if (history.state?.ggSub) { skipPop++; history.back(); } sfx.tap(); plantsBack(); return; }
  if (b.dataset.labsec && LABM) { LABM.setLabSec(b.dataset.labsec); plantsEnter(); return; }
  if (tab === 'plants' && plantMode === 'lab' && LABM?.onLabClick(b, () => render())) return;
  if (tab === 'study' && onStudyClick(b, () => render())) return;
  if (b.dataset.gender) { sfx.tap(); askGender(() => render()); return; }
  if (b.dataset.homeback != null) { if (history.state?.ggSub) { skipPop++; history.back(); } subBack = null; go('home'); return; }
  if (b.dataset.badgeback != null) { if (history.state?.ggSub) { skipPop++; history.back(); } subBack = null; go('me'); return; }
  if (b.id === 'pk-parent') { if (await askPin({ title: '进入家长中心', className: 'dr-modal dr-pin' }) === true) openParent(); return; }
  if (b.dataset.bm) { onBaseBuilding(b.dataset.bm); return; }
  if (b.dataset.how) { sfx.tap(); openHow(b.dataset.how); return; }
  if (b.dataset.act === 'news') { sfx.tap(); openNews(); return; }
  if (b.dataset.act === 'bag') { sfx.tap(); openBag(); return; }
  if (b.dataset.act === 'today') { sfx.tap(); openToday(); return; }
  if (b.dataset.act === 'review') { sfx.tap(); openReview(render); return; }
  if (b.dataset.act === 'expedition') { sfx.tap(); openExpeditions(); return; }
  if (b.dataset.act === 'playhouse') { sfx.tap(); playHouse('openHouse'); return; }
  if (b.dataset.act === 'make') { sfx.tap(); openMakePage({ after: render }); return; }
  if (b.dataset.act === 'lvtip') { sfx.tap(); openLevelRoad(); return; }
  if (b.dataset.act === 'xmas') { sfx.tap(); openXmas(); return; }
  if (b.dataset.go) go(b.dataset.go);
  else if (b.dataset.task) onTask(b.dataset.task, b);
  else if (b.dataset.min) onExchange(Number(b.dataset.min), b);
  else if (b.dataset.reward) onReward(b.dataset.reward);
  else if (b.dataset.act === 'plan') openPlanPicker();
  else if (b.dataset.act === 'confess') openConfess();
  else if (b.dataset.act === 'boss') openBossPicker();
  else if (b.dataset.act === 'battle') openBattle();
  else if (b.dataset.act === 'pick-plant') openPlantPicker(() => render());
  else if (b.dataset.world) { setWorld(b.dataset.world); sfx.tap(); render(); }
  else if (b.dataset.advmode) { pickMode(b.dataset.advmode); sfx.tap(); render(); }
  else if (b.dataset.sportsec) { if (b.dataset.sportsec === 'dg') near('dungeon'); go('sport', b.dataset.sportsec); }
  else if (b.dataset.dig) { sfx.tap(); openDigGame(render); }
  else if (b.dataset.tale) { sfx.tap(); openTaleGame(render); }
  else if (b.dataset.dun) { sfx.tap(); if (dunOpen()) openDunGame(render, { from: b }); else toast('雾海传说即将上新，敬请期待', '', { key: 'dun' }); }
  else if (b.dataset.evo) { sfx.tap(); openEvoGame(render); }
  else if (b.dataset.raid) { sfx.tap(); openRaidGame(render, b); }
  else if (b.dataset.openworld) openWorld(b.dataset.openworld);
  else if (b.dataset.subback != null) { if (history.state?.ggSub) { skipPop++; history.back(); } sfx.tap(); if (tab === 'shop') shopBack(); else if (tab === 'tasks') tasksBack(); else if (tab === 'study') studyBack(); else if (tab === 'me') meBack(); else leaveWorld(); }
  else if (b.dataset.wkbook) { sfx.tap(); openWeekBook(b.dataset.wkbook); }
  else if (b.dataset.wkoff) { reviewOffset += Number(b.dataset.wkoff); sfx.tap(); render(); }
  else if (b.dataset.lgf) { ledgerFilter = b.dataset.lgf; ledgerMore = false; sfx.tap(); render(); }
  else if (b.dataset.act === 'ledger-more') { ledgerMore = true; sfx.tap(); render(); }
  else if (b.dataset.act === 'whisper') openConfess('list');
  else if (b.dataset.act === 'gametime') openGameTime();
  else if (b.dataset.level) openLevel(b.dataset.level);
  else if (b.dataset.act === 'title') openTitlePicker('title');
  else if (b.dataset.act === 'look') openTitlePicker('me');
  else if (b.dataset.act === 'gift') loadLab().then((m) => m?.openGift(() => render()));
  else if (b.dataset.act === 'rules') openRules();
  else if (b.dataset.act === 'last-week') openWeekReview(S.addDays(S.weekStart(S.dayOf()), -7));
  else if (b.dataset.act === 'grow-log') openGrowthLog();
  else if (b.dataset.act === 'grow-praise') openPraiseWall();
  else if (b.dataset.act === 'grow-sport') openSportStats();
  else if (b.dataset.act === 'grow-cal') openCalendar();
  else if (b.dataset.act === 'wish') openWish();
  else if (b.dataset.wishidea) openWish(b.dataset.wishidea);
  else if (b.dataset.buywish) onBuyWish(b.dataset.buywish);
  else if (b.dataset.habit) onHabit(b.dataset.habit, b);
  else if (b.dataset.takeback) takeBack(b.dataset.takeback);
  else if (b.dataset.pf) { plantFilter = b.dataset.pf; recipeLimit = 12; sfx.tap(); render(); }
  else if (b.dataset.pmode) { plantMode = b.dataset.pmode; LABM?.setLabSec(''); plantsEnter(); }
  else if (b.dataset.ffam || b.dataset.ffmore) famClick(b, cardSt, Object.keys(PLANTS), () => { cardLimit = 24; render(); });
  else if (b.dataset.more === 'card') { cardLimit += 24; sfx.tap(); appendMore('.card-grid', b); }
  else if (b.dataset.more === 'recipe') { recipeLimit += 12; sfx.tap(); appendMore('.altar-grid', b); }
  else if (b.dataset.jumptier) { sfx.tap(); document.getElementById(`tier-${b.dataset.jumptier}`)?.scrollIntoView({ block: 'start', behavior: 'smooth' }); }
  else if (b.dataset.moreBadge) { badgeOpen[b.dataset.moreBadge] = true; sfx.tap(); render(); }
  else if (b.dataset.shopsec) go('shop', b.dataset.shopsec);
  else if (b.dataset.studysec) go('study', b.dataset.studysec);
  else if (b.dataset.mesec) go('me', b.dataset.mesec);
  else if (b.dataset.tasksec) go('tasks', b.dataset.tasksec);
  else if (b.dataset.shopcat) { shopCat = b.dataset.shopcat; sfx.tap(); render(); }
  else if (b.dataset.goal != null) { S.setGoal(b.dataset.goal); sfx.tap(); if (b.dataset.goal) toast(`${starImg(18)} 设成攒钱目标了！首页能看到还差多少`); render(); }
  else if (b.dataset.pledge) openPledge(b.dataset.pledge);
  else if (b.dataset.fbuy) onFamilyBuy(b.dataset.fbuy);
  else if (b.dataset.unpledge) { try { S.withdrawPledge(b.dataset.unpledge); sfx.tap(); toast('阳光取回来了'); render(); } catch (err) { toast(`⚠️ ${esc(err.message)}`); } }
  else if (b.dataset.skintheme) openSkinTheme(b.dataset.skintheme);
  else if (b.dataset.skinowner) { sfx.tap(); openCard(b.dataset.skinowner); }
  else if (b.dataset.wearskin) { sfx.tap(); openCard(S.skinWearer(b.dataset.wearskin) || skinPlant(b.dataset.wearskin), { tab: 'skin', tryOn: b.dataset.wearskin }); }
  else if (b.dataset.act === 'mute') { setMuted(!isMuted()); sfx.tap(); render(); }
  else if (b.dataset.activate) activateCard(b.dataset.activate, b);
  else if (b.dataset.dexplant) openLockedPlant(b.dataset.dexplant);
  else if (b.dataset.zdex) openZombie(b.dataset.zdex);
  else if (b.dataset.zhelp) require.async('../learn/lib/mobdex.js').then((x) => x.dexHelp(b.dataset.zhelp), () => {});
  else if (b.dataset.card) openCard(b.dataset.card);
  else if (b.dataset.badge) openBadge(b.dataset.badge);
  else if (b.dataset.buyskin) onBuySkin(b.dataset.buyskin);
  else if (b.dataset.bank) { sfx.tap(); openBankPage(b.dataset.bank); }
  else if (b.dataset.sport) openSportLog(b.dataset.sport);
  else if (b.dataset.ex) {
    startEx(b.dataset.ex);
  }
});

// 12-13：对战、冒险、运动关卡进行中（全屏盖着）存了数据，先不重画后面的整页（小程序里整页重算 + setData 会卡一下对战），打完再画
let renderLater = 0;
// 记完马上要看页面上新内容的地方用这个：有还没画的，现在就画（没有就什么都不做）
export function flushRender() {
  if (!renderDue) return;
  renderDue = false;
  if (!(S.profile() && S.settings().pinHash)) return;
  if (document.body.dataset.exercising !== '1') { render(); return; }
  if (renderLater) return;
  renderLater = setInterval(() => { if (document.body.dataset.exercising === '1') return; clearInterval(renderLater); renderLater = 0; render(); }, 800);
}
// 记录变了：先记着，手上这段代码跑完再画一次（同一段里记了几条、或者后面自己又调了 render，都只画一次）
S.subscribe(() => { if (renderDue) return; renderDue = true; soon(flushRender); });
// 兄弟合作对战：有人邀请自己时，页面顶上出一条横幅；点「一起打」先选卡组再加入
const coopWatch = () => require.async('../cls/lib/coop.js').then((m) => m.startCoopWatch((room, done) => openBattle({ join: room, onDone: done }))).catch(() => setTimeout(coopWatch, 60000)); // 分包没下到就过一分钟再试
setTimeout(coopWatch, 3000);
narrow.addEventListener('change', () => { if (S.profile() && tab === 'home') render(); });
wide.addEventListener('change', () => { if (S.profile() && tab === 'sport' && advWorld && !picking()) render(); });
render(); document.getElementById('boot')?.remove(); setTimeout(warmLoad, 1200);
if (isTest && query('dun')) openDunGame(render, { dun: query('dun'), diff: +query('diff') || 0, room: (+query('room') || 1) - 1, cls: query('cls') || '', first: query('first') === '1', pet2: query('pet2') === '1' }); // 直接打开新地下城：?nosync&dun=1 到镇上，加 cls=gun 换枪手、cls=fist 换格斗家；dun=f3&diff=1&room=6 直接打那一处的第 6 间
// 浏览器要求有一次点击后才能放声音：第一次点屏幕时加载音效
document.addEventListener('pointerdown', () => preloadSound(), { once: true });
S.onSync(() => firstConnect());
S.startAutoSync();
S.requestPersistence();

// 回到顶部：往下滑超过一屏半才出现
const toTop = $('#to-top');
window.addEventListener('scroll', () => { toTop.hidden = window.scrollY < window.innerHeight * 1.5; }, { passive: true });
toTop.onclick = () => { sfx.tap(); window.scrollTo({ top: 0, behavior: reducedMotion.matches ? 'auto' : 'smooth' }); };

// 跨天自动刷新（草坪每天换新）
let lastDay = S.dayOf();
setInterval(() => { if (S.dayOf() !== lastDay) { lastDay = S.dayOf(); render(); } }, 60_000);

// 离线缓存：测试模式（?nosync）不用缓存，方便改代码
if ('serviceWorker' in navigator && window.isSecureContext) {
  if (NO_SYNC) {
    navigator.serviceWorker.getRegistrations().then((rs) => rs.forEach((r) => r.unregister()));
  } else {
    // 第一次装上离线缓存时不用刷新；从旧版本换到新版本才刷新一次
    const hadController = !!navigator.serviceWorker.controller;
    // 12-27 新版本装好以后先等着，不马上接管（sw.js 的 pageWillAsk）：它来问「sw-waiting」，这里先回「hold」，
    // 等孩子不在运动关卡、没有弹窗时再发「skip」叫它接管——接管之前页面、缓存都还是旧的一整套，不会新旧混用
    let waitingSw = null;
    const askSkip = (sw) => {
      const first = !waitingSw; waitingSw = sw;
      const go = () => {
        if (isBusy() || isParentOpen()) { setTimeout(go, 5000); return; }
        try { waitingSw.postMessage({ type: 'skip' }); } catch { /* 这一版已经作废了，等下一版来问 */ }
        waitingSw = null;
      };
      if (first) go();
    };
    navigator.serviceWorker.addEventListener('message', (e) => {
      if (e.data?.type !== 'sw-waiting' || !e.source) return;
      e.source.postMessage({ type: 'hold' });
      askSkip(e.source);
    });
    navigator.serviceWorker.register('sw.js', { updateViaCache: 'none' }).then((reg) => {
      // 上次装好了还在等的（等的时候页面被刷新过）：接着叫它
      if (reg.waiting && navigator.serviceWorker.controller) askSkip(reg.waiting);
      // 微信里页面常常一直开着不关：每次切回来都检查一下有没有新版本
      document.addEventListener('visibilitychange', () => { if (!document.hidden) reg.update().catch(() => {}); });
    }).catch(() => {});
    // 新版本接管了：刷新一次（只刷一次）。平时是上面等闲下来才叫它接管的，这里马上就刷；
    // 要是别的窗口叫它接管的、这边孩子正玩着，还是等不在运动关卡、没有弹窗时再刷
    let reloadPending = false;
    navigator.serviceWorker.addEventListener('controllerchange', () => {
      if (reloadPending || !hadController) return;
      reloadPending = true;
      const tryReload = () => (isBusy() || isParentOpen() ? setTimeout(tryReload, 5000) : location.reload());
      tryReload();
    });
  }
}
