// ⚠️ 自动生成：从 public/js 复制过来，不要在这里改。改 public/js 里的原文件，再运行 scripts/sync-core.sh
import { document } from '../../dom/globals.js';
// 家长中心（12-28 重做，说明在 docs/功能/家长中心.md）：这里只管外壳——开关、换页、底部五个入口、点击分给谁、自动上锁
//   每一页写在 pc-*.js 里：今天 pc-today、表现 pc-act、周报 pc-week、任务和奖励 pc-lib、规则 pc-rules、设置 pc-set；公用零件 pc-kit
//   只在小程序分包里（learn/），app.js 第一次点开时才加载
import * as S from '../../web/store.js';
import { uiIcon } from '../../web/art.js';
import { modal, toast, esc, closeAbove } from '../../web/app.js';
import { sfx } from '../../web/sound.js';
import { P, PAGE, ACT, CH, IN, STEP, H, scopeKid, many, kidAv, nameOf, clamp } from './pc-kit.js';
import { todoCount } from './pc-today.js';
import './pc-act.js';
import './pc-week.js';
import './pc-lib.js';
import './pc-rules.js';
import { setBadge } from './pc-set.js';

const DOCK = [['today', 'inbox', '今天'], ['act', 'heart', '表现'], ['week', 'chart', '周报'], ['lib', 'tasks', '任务和奖励'], ['set', 'gear', '设置']];
const IDLE = 3 * 60_000; // 这么久没动就自动锁上
let unsub = null; let idle = null;
export const isParentOpen = () => !!P.m;
const touch = () => { clearTimeout(idle); idle = setTimeout(() => { if (P.m) { closeAll(); toast('家长中心太久没动，自动锁上了'); } }, IDLE); };
// 从里面打开的小框也一起关：不然锁上以后还留着一个能改设置的框
function closeAll() { if (!P.m) return; closeAbove(P.m.el); P.m.close(); }
const onHidden = () => { if (document.hidden && P.m && !P.picking) closeAll(); }; // 选照片时手机会切到相册，不算离开

export function openParent() {
  Object.assign(P, { scope: 'all', kid: null, prev: S.currentKid(), stack: [{ p: 'today', a: null }], seg: {}, picking: false });
  document.body.classList.add('pc-open'); // 从家长中心打开的弹框也按它换成大人这套样子
  P.m = modal('<div class="pa"></div>', { wide: true, className: 'pc-sheet', dismissible: false, onBack: back, onClose: () => {
    unsub?.(); document.body.classList.remove('pc-open'); clearTimeout(idle); document.removeEventListener('visibilitychange', onHidden); P.m = null;
    if (P.prev && S.currentKid() !== P.prev) S.setCurrentKid(P.prev, { remember: false });
  } });
  const el = P.m.el; el.parentElement.classList.add('pc-bg'); // 小程序里把标题行并进导航栏那一行
  unsub = S.subscribe(() => { if (P.m) draw(); }); document.addEventListener('visibilitychange', onHidden);
  el.addEventListener('pointerdown', touch); el.addEventListener('click', onClick); el.addEventListener('change', onChange);
  el.addEventListener('input', (e) => { touch(); const f = IN[e.target.dataset?.in]; if (f) keepFocus(e.target, () => f(e.target)); });
  touch(); draw();
}
// 边打字边重画（搜任务）：重画完光标还在原来的地方
function keepFocus(t, fn) { const k = t.dataset.in; const at = t.selectionStart; fn(); const n = P.m?.el.querySelector(`[data-in="${k}"]`); if (n && n !== document.activeElement) { n.focus(); try { n.setSelectionRange(at, at); } catch { /* 有的输入框不让挪光标 */ } } }

// ---------- 换页：底部五个入口各是一叠，点进去往上放一页，返回拿掉一页 ----------
const top = () => P.stack[P.stack.length - 1];
function go(p, a = null) { if (!PAGE[p]) return; P.seg.dayKid = null; P.stack.push({ p, a }); draw(true); }
function root(p) { P.stack = [{ p, a: null }]; draw(true); }
// 返回一层；已经在最外面就返回 false（安卓返回键接着关掉家长中心）
function back() { if (P.stack.length < 2) return false; P.stack.pop(); draw(true); return true; }
Object.assign(H, { draw: () => { if (P.m) draw(); }, go, back, touch });

// 底下亮哪个：这一页是哪一组的就亮哪组，不管从哪儿走进来的；没列出来的都在「设置」里
const HOME = { today: 'today todo day makes mkkey', act: 'act cards cardlog zombie redeem whisper growth', week: 'week near wrongs asks units', lib: 'lib tasks check focus shop skins' };
const homeOf = (p) => Object.keys(HOME).find((k) => HOME[k].split(' ').includes(p)) || 'set';
function draw(fresh = false) {
  const { p, a } = top(); const on = homeOf(p); const pg = PAGE[p]; const deep = P.stack.length > 1; const y = S.getSyncStatus(); const old = P.m.el.querySelector('.pa-body'); const keep = !fresh && old ? old.scrollTop : 0; const k = scopeKid();
  const badge = { today: todoCount(), set: setBadge() }; const title = typeof pg.title === 'function' ? pg.title(a) : pg.title;
  P.m.el.innerHTML = `<div class="pa ${deep ? 'deep' : ''}"><div class="pc-top">${deep ? `<button class="pa-back" data-a="back"><i>‹</i><b>返回</b></button>` : `<button class="pa-back" data-a="close"><b>退出</b></button>`}<b class="pa-title">${title}</b>
      <span class="pa-right">${y.online || y.disabled ? '' : `<button class="pa-cloud" data-go="data" aria-label="没有同步">${uiIcon('cloud', 22)}<i>!</i></button>`}${many() ? `<button class="pc-kidbtn" data-a="pick-kid">${k ? kidAv(k, 26) : uiIcon('friends', 24)}<b>${k ? nameOf(k) : '全家'}</b></button>` : ''}</span></div>
    <div class="pa-body" data-page="${p}"><div class="pa-page">${pg.draw(a)}</div></div>
    <nav class="pa-dock" aria-label="家长中心菜单">${DOCK.map(([key, icon, l]) => `<button class="${on === key ? 'on' : ''}" data-dock="${key}">${uiIcon(icon, 24)}<span>${l}</span>${badge[key] ? `<em>${badge[key]}</em>` : ''}</button>`).join('')}</nav></div>`;
  const b = P.m.el.querySelector('.pa-body'); if (b) b.scrollTop = keep;
}

// ---------- 点击、开关、数字 ----------
async function onClick(e) {
  const b = e.target.closest('button'); if (!b || b.disabled || !P.m) return; const d = b.dataset;
  if (d.dock) { sfx.tap(); root(d.dock); return; }
  if (d.go) { sfx.tap(); const i = d.go.indexOf(':'); go(i < 0 ? d.go : d.go.slice(0, i), i < 0 ? null : d.go.slice(i + 1)); return; }
  if (d.seg) { sfx.tap(); const i = d.seg.indexOf(':'); P.seg[d.seg.slice(0, i)] = d.seg.slice(i + 1); draw(true); return; }
  if (d.who) { sfx.tap(); P.kid = d.who; draw(true); return; }
  if (d.st) { const [v, step, min, max] = STEP[d.st].at(d.key); const n = clamp(v + Number(d.d) * step, min, max); if (n !== v) STEP[d.st].set(d.key, n); return; }
  if (d.a && ACT[d.a]) ACT[d.a](b, e);
}
function onChange(e) {
  touch(); const t = e.target; const d = t.dataset || {};
  if (d.ch && CH[d.ch]) { CH[d.ch](d.key, t.checked, t); return; }
  if (d.stin) { const [v, , min, max] = STEP[d.stin].at(d.key); const n = clamp(t.value, min, max); if (n !== v) STEP[d.stin].set(d.key, n); else t.value = v; }
}
ACT.back = () => { sfx.tap(); back(); };
ACT.close = () => { sfx.tap(); closeAll(); };
// 看谁：全家，或者只看、只改一个孩子；换页不变
ACT['pick-kid'] = () => {
  const cur = scopeKid() || 'all'; const row = (k, av, t, s) => `<button class="pa-row pa-tap ${cur === k ? 'on' : ''}" data-k="${k}">${av}<span class="pa-m"><b>${t}</b><small>${s}</small></span></button>`;
  const m = modal(`<div class="pa-ft">看谁</div>${row('all', uiIcon('friends', 34), '全家', '看每个孩子，改规则对每个孩子都生效')}${S.kids().map((k) => row(k.id, kidAv(k.id, 34), esc(k.nickname), '只看这个孩子，改规则也只改这个孩子')).join('')}`, { close: true, className: 'pa-form pa-kids' });
  m.el.addEventListener('click', (e) => { const k = e.target.closest('button[data-k]')?.dataset.k; if (!k) return; m.close(); sfx.tap(); P.scope = k; if (k !== 'all') { P.kid = k; S.setCurrentKid(k, { remember: false }); } draw(true); });
};
document.addEventListener('click', (e) => { if (P.m && e.target.closest?.('input[type=file][data-ch]')) P.picking = true; }, true); // 从备份恢复：选文件时别锁上
