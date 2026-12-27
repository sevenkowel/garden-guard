// ⚠️ 自动生成：从 public/js 复制过来，不要在这里改。改 public/js 里的原文件，再运行 scripts/sync-core.sh
// 家长中心的零件（12-28 重做）：全站只用这一套——一种卡片、一种行、一种数字加减、一种开关、一种分段条；样式是 styles.css 末尾的 .pa-*
//   一页 = PAGE[名字] = { title, draw(参数) }；点击写 data-a（ACT 里登记）、换页写 data-go="页:参数"、分段条写 data-seg="名字:值"
//   开关、下拉写 data-ch（CH 里登记）、边打字边记写 data-in（IN 里登记）、数字加减用 stepper（STEP 里登记）
import * as S from '../../web/store.js';
import { plantSvg, uiIcon } from '../../web/art.js';
import { modal, toast, esc, confirmBox } from '../../web/app.js';
import { sfx } from '../../web/sound.js';

export const P = { m: null, scope: 'all', kid: null, prev: null, stack: [{ p: 'today', a: null }], seg: {}, picking: false }; // scope 看谁：all 全家 | 孩子；kid：看全家时，只能对一个孩子做的那几页选的是谁
export const PAGE = {}; export const ACT = {}; export const CH = {}; export const IN = {}; export const STEP = {};
export const H = { draw() {}, go() {}, back() {}, touch() {} }; // 换页、重画：parent.js 填进来

// ---------- 看谁 ----------
export const ta = (kid) => (S.genderOf(kid) === 'girl' ? '她' : S.genderOf(kid) === 'boy' ? '他' : 'TA');
export const many = () => S.kids().length > 1;
export const kidAv = (id, size = 28) => plantSvg(S.profile(id)?.avatar || 'pea', size);
export const nameOf = (id) => esc(S.kidName(id || S.FIRST_KID));
function fix() { if (P.scope !== 'all' && !S.kids().some((k) => k.id === P.scope)) P.scope = 'all'; }
export const scopeKid = () => { fix(); return P.scope === 'all' || !many() ? '' : P.scope; };
export const whoKids = () => { fix(); return P.scope === 'all' ? S.kids() : S.kids().filter((k) => k.id === P.scope); };
export const oneKid = () => { const l = whoKids(); return l.length === 1 ? l[0].id : null; };
export const mixed = () => whoKids().length > 1; // 一列里混着几个孩子：每条带头像
// 只能对一个孩子做的页（夸夸、记捣蛋虫、成长、周报）：看全家时，页面顶上摆一排孩子，先选着正在玩的那个
export const pageKid = () => oneKid() || (S.kids().some((k) => k.id === P.kid) ? P.kid : S.kids().some((k) => k.id === P.prev) ? P.prev : S.kids()[0]?.id);
export const kidChips = () => (oneKid() ? '' : `<div class="pa-chips">${S.kids().map((k) => `<button class="pa-chip ${pageKid() === k.id ? 'on' : ''}" data-who="${k.id}">${kidAv(k.id, 26)}<b>${esc(k.nickname)}</b></button>`).join('')}</div>`);
// 有些操作只认「当前孩子」（毕业、休息日、夸夸卡）：换过去做完再换回来
export function asKid(kid, fn) {
  const was = S.currentKid(); if (!kid || kid === was) return fn();
  S.setCurrentKid(kid, { remember: false }); try { return fn(); } finally { S.setCurrentKid(was, { remember: false }); }
}
export const run = (fn) => { try { return fn(); } catch (err) { toast(`⚠️ ${esc(err.message)}`); return null; } };
export const undoToast = (text, evs) => toast(text, '', { action: '撤销', ms: 6000, onAction: () => { for (const e of [].concat(evs)) if (e?.id) S.undo(e.id); H.draw(); } });

// ---------- 摆在页面里的零件 ----------
export const ic = (n, s = 26) => `<span class="pa-ic">${uiIcon(n, s)}</span>`;
export const head = (t, right = '') => `<div class="pa-h"><b>${t}</b>${right}</div>`;
export const card = (html) => `<div class="pa-card">${html}</div>`;
export const note = (t) => `<p class="pa-note">${t}</p>`;
export const none = (t) => `<div class="pa-none">${t}</div>`;
export const main = (t, s = '') => `<span class="pa-m"><b>${t}</b>${s ? `<small>${s}</small>` : ''}</span>`;
export const num = (n) => (n ? `<em class="pa-n">${n}</em>` : '');
// 点进去的一行：go 去哪一页，或 a 做什么
export const link = ({ pic, t, s = '', v = '', n = 0, go = '', a = '', attrs = '' }) => `<button class="pa-row pa-tap" ${go ? `data-go="${go}"` : a ? `data-a="${a}"` : ''} ${attrs}>${pic || ''}${main(t, s)}${v ? `<span class="pa-v">${v}</span>` : ''}${num(n)}<i class="pa-go">›</i></button>`;
export const seg = (name, list, cur) => `<div class="pa-seg">${list.map(([k, l, n]) => `<button class="${cur === k ? 'on' : ''}" data-seg="${name}:${k}">${l}${n ? `<em>${n}</em>` : ''}</button>`).join('')}</div>`;
export const toggle = (ch, key, on, label) => `<label class="pa-sw" aria-label="${esc(label)}"><input type="checkbox" data-ch="${ch}" data-key="${esc(key)}" ${on ? 'checked' : ''}><span></span></label>`;
const box = (btn, inp, val, unit, lo, hi) => `<span class="pa-step"><button ${btn} data-d="-1" aria-label="减少" ${lo ? 'disabled' : ''}>−</button><span><input type="number" inputmode="numeric" ${inp} value="${val}" aria-label="数值">${unit ? `<small>${unit}</small>` : ''}</span><button ${btn} data-d="1" aria-label="增加" ${hi ? 'disabled' : ''}>＋</button></span>`;
export function stepper(name, key, unit = '') { const [val, , min, max] = STEP[name].at(key); return box(`data-st="${name}" data-key="${key}"`, `data-stin="${name}" data-key="${key}"`, val, unit, val <= min, val >= max); }
export const clamp = (v, min, max) => Math.max(min, Math.min(max, Math.round(Number(v) || 0)));
// 弹框里的数字加减：点「好」才存，先记在 st 里。lim：{ 名字: [一格, 最小, 最大] }
export const local = (name, val, unit = '') => box(`data-ls="${name}"`, `data-lsin="${name}"`, val, unit);
export function bindLocal(el, st, lim) {
  el.addEventListener('click', (e) => { const b = e.target.closest('button[data-ls]'); if (!b) return; const [k, min, max] = lim[b.dataset.ls]; const inp = el.querySelector(`[data-lsin="${b.dataset.ls}"]`); st[b.dataset.ls] = clamp((Number(inp.value) || 0) + Number(b.dataset.d) * k, min, max); inp.value = st[b.dataset.ls]; });
  el.addEventListener('input', (e) => { const n = e.target.dataset?.lsin; if (n) st[n] = clamp(e.target.value, lim[n][1], lim[n][2]); });
}
export const icons = (list, cur) => `<div class="pa-icons">${list.map((x) => `<button class="${cur === x ? 'on' : ''}" data-icon="${x}">${x}</button>`).join('')}</div>`;
export const bindIcons = (el, st) => el.addEventListener('click', (e) => { const b = e.target.closest('button[data-icon]'); if (!b) return; st.icon = b.dataset.icon; el.querySelectorAll('[data-icon]').forEach((x) => x.classList.toggle('on', x === b)); });
// 一个小表单：标题 + 内容 + 两个按钮；ok 返回 false 就不关
export function form(title, body, { ok = '保存', cancel = '取消', onOk, onNo } = {}) {
  const fm = modal(`<div class="pa-ft">${title}</div>${body}<div class="pa-two"><button class="btn ghost" data-r="no">${cancel}</button><button class="btn" data-r="ok">${ok}</button></div>`, { dismissible: false, className: 'pa-form' });
  fm.el.addEventListener('click', (e) => { const r = e.target.closest('button[data-r]')?.dataset.r; if (!r) return; if (r === 'no') { fm.close(); onNo?.(); } else if (onOk(fm.el) !== false) fm.close(); });
  return fm;
}

// ---------- 时间 ----------
export function ago(ts) { if (!ts) return '从没同步过'; const m = Math.round((Date.now() - ts) / 60000); return m < 1 ? '刚刚' : m < 60 ? `${m} 分钟前` : m < 1440 ? `${Math.round(m / 60)} 小时前` : `${Math.round(m / 1440)} 天前`; }
export const hm = (ts) => new Date(ts).toTimeString().slice(0, 5);
export function dayName(day, today) { const n = S.daysBetween(day, today); return n === 0 ? '今天' : n === 1 ? '昨天' : `${Number(day.slice(5, 7))} 月 ${Number(day.slice(8))} 日`; }

// ---------- 改规则 ----------
// 看全家时改一项，会把孩子单独调过的那一项也盖掉：先问一句
export async function okAll(field, key = null) {
  if (scopeKid() || !many()) return true; const l = S.overriddenBy(field, key); if (!l.length) return true;
  return confirmBox({ title: '这一项有孩子单独调过', body: `${l.map(nameOf).join('、')}和全家的不一样。改了全家，${l.length > 1 ? '他们' : ta(l[0])}也会变成一样的`, ok: '都改成一样', cancel: '先不改' });
}
export async function setRule(field, v) { if (await okAll(field)) { S.setScopedSettings(P.scope, { [field]: v }); sfx.tap(); return true; } H.draw(); return false; }
export async function setEntry(field, key, v) { if (await okAll(field, key)) { S.setScopedEntry(P.scope, field, key, v); sfx.tap(); return true; } H.draw(); return false; }
// 「正在改谁」：点一下换人；和全家不一样的项标出来
export const scopeBar = () => (many() ? `<button class="pa-scope ${scopeKid() ? 'kid' : ''}" data-a="pick-kid">${scopeKid() ? kidAv(P.scope, 24) : uiIcon('friends', 24)}<span>正在改<b>${scopeKid() ? nameOf(P.scope) : '全家'}</b></span><i>换人</i></button>` : '');
export function own(field, show = (v) => (v === true ? '开' : v === false ? '关' : v), key = null) {
  if (!many()) return ''; const val = (k) => { const v = S.settings(k)[field]; return key == null ? v : v?.[key]; };
  if (scopeKid()) return S.overriddenBy(field, key).includes(P.scope) ? `<em class="pa-own">单独的，全家是 ${show(val(''))}</em>` : '';
  return S.overriddenBy(field, key).map((k) => `<em class="pa-own">${nameOf(k)}单独：${show(val(k))}</em>`).join('');
}
