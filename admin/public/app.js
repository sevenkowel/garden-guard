// 后台的外壳（2027-01-02 重做，TAI-131）：菜单、网址、中英文、深浅色、搜索、返回原处。每一页在自己的文件里，这里只管换页和按钮
import { EN, setLang, keep, t, both, S, esc, ic, href, same, api, tip, say, dlg, btns, ask, copy, dress, still, game, noData, pan, empty } from './core.js';
import { FIND, W } from './words.js';
import { mountCharts } from './charts.js';
import { home, todo, todos } from './home.js';
import { watch, metric, incident } from './watch.js';
import * as old from './old.js';
import * as fam from './fam.js';
import * as ai from './ai.js';
import * as lg from './logins.js';
import * as door from './door.js';

const PG = { home, todo, family: fam.family, logins: lg.logins, device: lg.device, stats: old.stats, works: old.works, wiki: old.wiki, cost: ai.cost, usage: ai.usage, models: ai.models, providers: ai.providers, watch, log: old.log, account: old.account, metric, incident };
const MENU = [['', ['home', 'todo']], ['g.kid', ['family', 'stats', 'logins']], ['g.prod', ['works', 'wiki']], ['g.money', ['cost', 'usage', 'models', 'providers']], ['g.run', ['watch', 'log', 'account']]];
const UP = { metric: 'watch', incident: 'watch', device: 'logins' }; const MAIN = ['home', 'family', 'watch', 'cost']; // 手机底下那排
const MI = { home: 'M4 11l8-7 8 7v9h-5v-6H9v6H4z', todo: 'M5 6l1.5 1.5L9 5M5 12l1.5 1.5L9 11M5 18l1.5 1.5L9 17M12 6h8M12 12h8M12 18h8', family: 'M8 11a3.5 3.5 0 100-7 3.5 3.5 0 000 7zM2 20c0-4 2.5-6 6-6s6 2 6 6M16 11a3 3 0 100-6M17 14c3 0 5 2 5 6', stats: 'M4 20V10M10 20V4M16 20v-8M22 20H2', logins: 'M14 4h5v16h-5M4 12h11M11 8l4 4-4 4', works: 'M4 20l4-1L19 8l-3-3L5 16zM14 7l3 3', wiki: 'M5 4h11a3 3 0 013 3v13H8a3 3 0 01-3-3zM5 17a3 3 0 013-3h11M9 8h6', cost: 'M4 7h16v12H4zM4 11h16M8 15h3', usage: 'M4 5h16M4 10h10M4 15h13M4 20h7', models: 'M12 3l8 4.5v9L12 21l-8-4.5v-9zM4 7.5l8 4.5 8-4.5M12 12v9', providers: 'M7 3v6M17 3v6M5 9h14v3a7 7 0 01-14 0zM12 19v3', watch: 'M3 12h4l3-7 4 14 3-7h4', log: 'M12 7v5l3 2M12 3a9 9 0 110 18 9 9 0 010-18z', account: 'M12 4a4 4 0 100 8 4 4 0 000-8zM4 21a8 8 0 0116 0', more: 'M5 12h.01M12 12h.01M19 12h.01', find: 'M11 4a7 7 0 100 14 7 7 0 000-14zM16 16l5 5', sun: 'M12 8a4 4 0 100 8 4 4 0 000-8zM12 2v2M12 20v2M2 12h2M20 12h2M5 5l1.5 1.5M17.500 17.500L19 19M19 5l-1.500 1.500M6.500 17.500L5 19', moon: 'M20 14A8.500 8.500 0 0110 4a8.500 8.500 0 1010 10z' };
const $ = (s, r = document) => r.querySelector(s); const html = document.documentElement; let nav = 0; let inside = false; let left = 0; // left：还有几件要处理

function parse() { // 旧网址（#watch、#wiki）照样能用
  const [p, q = ''] = (location.hash.replace(/^#\/?/, '') || 'home').split('?'); const [a, ...b] = p.split('/'); let c = ''; try { c = decodeURIComponent(b.join('/')); } catch { /* 网址写坏了，当没写 */ } const ok = Object.hasOwn(PG, a); S.p = ok ? a : 'home'; S.a = ok ? c : ''; S.q = ok ? Object.fromEntries(new URLSearchParams(q)) : {}; if (S.p === 'watch' && innerWidth <= 760) delete S.q.big; // 手机上没有大屏：内容和监控页一样，直接看监控页
}
const big = () => S.p === 'watch' && !!S.q.big; const cur = () => UP[S.p] || S.p;
const item = (k) => `<a href="${href(k)}"${cur() === k ? ' aria-current="page"' : ''}>${ic(MI[k])}<span>${t(`p.${k}`)}</span>${k === 'todo' && left ? `<em>${left}</em>` : ''}</a>`; const list = () => MENU.map(([g, l]) => `${g ? `<span class="grp">${t(g)}</span>` : ''}${l.map(item).join('')}`).join('');
export const langSeg = () => `<div class="seg lang" role="group" aria-label="${t('lang')}"><button data-lang="zh" aria-pressed="${!EN}" lang="zh-CN">中文</button><button data-lang="en" aria-pressed="${EN}" lang="en">EN</button></div>`;
function shell() {
  html.lang = EN ? 'en' : 'zh-CN'; inside = true;
  $('#app').innerHTML = `<div class="shell"><aside class="side"><a class="brand" href="#/home"><img src="/icon-192.png" alt=""><span>${t('name')}</span></a><nav aria-label="${t('menu')}"></nav></aside><div class="body"><div class="top"><a class="brand" href="#/home"><img src="/icon-192.png" alt="${t('p.home')}"></a><button class="find" data-act="find" aria-label="${t('find.q')}">${ic(MI.find)}<span>${t('find.q')}</span><kbd>/</kbd></button>${langSeg()}<button class="th" data-act="theme" aria-label="${t('theme')}"></button></div><main id="main"></main></div><nav class="tab" aria-label="${t('menu')}"></nav></div>`;
}
function menu() { if (!inside) return; $('.side nav').innerHTML = list(); $('.tab').innerHTML = `${MAIN.map(item).join('')}<button data-act="more"${MAIN.includes(cur()) ? '' : ' aria-current="page"'}>${ic(MI.more, 'dots')}<span>${t('more')}</span>${left ? '<em class="d"></em>' : ''}</button>`; }

// ---------- 深浅色 ----------
const theme = () => keep.get('gg-adm-theme') || 'auto'; const dark = () => getComputedStyle(html).colorScheme === 'dark';
export function paint() { const v = theme(); if (big()) html.dataset.theme = 'dark'; else if (v === 'auto') delete html.dataset.theme; else html.dataset.theme = v; const b = $('.th'); if (b) b.innerHTML = dark() ? `${ic(MI.moon)}<span>${t('theme.dark')}</span>` : `${ic(MI.sun)}<span>${t('theme.light')}</span>`; for (const q of document.querySelectorAll('[data-th]')) q.setAttribute('aria-pressed', q.dataset.th === v); }
// 新画面从点的地方往外铺开，铺到最远的角。铺的是真的新画面，不是一块颜色；连点就把上一次直接收掉。键盘按的从按钮中间开始；不支持的、减少动态的、页面在后台的直接换
const SWAP = { ms: 520, vt: null };
function swapTheme(to, x, y) {
  keep.set('gg-adm-theme', to); const was = dark(); const put = () => { html.classList.add('swap'); paint(); now?.theme?.(); void html.offsetHeight; requestAnimationFrame(() => html.classList.remove('swap')); };
  SWAP.vt?.skipTransition(); SWAP.vt = null; if (still() || document.hidden || !document.startViewTransition || (to !== 'auto' && (to === 'dark') === was)) return put();
  const vt = (SWAP.vt = document.startViewTransition(put)); const r = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y)) + 2; let a = null; const o = { duration: SWAP.ms, easing: 'cubic-bezier(.3,.6,.3,1)', fill: 'both' };
  vt.ready.then(() => { a = html.animate({ clipPath: [`circle(0px at ${x}px ${y}px)`, `circle(${r}px at ${x}px ${y}px)`] }, { ...o, pseudoElement: '::view-transition-new(root)' }); $('.th .ic')?.animate([{ transform: 'rotate(-140deg) scale(.2)', opacity: 0 }, { transform: 'none', opacity: 1 }], { ...o, duration: SWAP.ms * 0.8 }); }).catch(() => {}); vt.updateCallbackDone.catch(() => {});
  return vt.finished.catch(() => {}).then(() => { a?.cancel(); if (SWAP.vt === vt) SWAP.vt = null; });
}

// ---------- 换页 ----------
let turn = 0; let now = null; let shown = ''; const leave = () => { now?.off?.(); now = null; tip(''); };
/** 画这一页。先拿数据再换上去，等久了才露灰条；等的时候又点了别的，旧的就丢掉。y 是滚到哪儿 */
async function render(y = 0, focus = false) {
  parse(); if (!inside) shell(); const my = ++turn; const key = `${S.p}/${S.a}/${big()}`; menu(); paint(); document.body.classList.toggle('bigwall', big()); if (!big()) document.body.classList.remove('full'); document.title = `${t(`p.${S.p}`)} · ${t('name')}`; const m = $('#main');
  const slow = key === shown ? 0 : setTimeout(() => { if (my !== turn) return; leave(); m.className = ''; m.innerHTML = `<div class="pan sk" aria-busy="true"><i></i><i></i><i></i></div>`; }, 180);
  let r; try { r = await PG[S.p](); } catch (e) { console.error(e); r = pan('', `${empty(t('err.page'))}<div class="mid"><button data-act="again">${t('again')}</button></div>`); } clearTimeout(slow); if (my !== turn || !inside) return;
  const same0 = key === shown; if (shown.split('/')[0] !== S.p) fam.leave(); leave(); shown = key; now = typeof r === 'string' ? { html: r } : r; const open = same0 ? [...m.querySelectorAll('details[open][id]')].map((d) => d.id) : []; m.className = now.full ? 'full' : ''; m.dataset.p = S.p; m.innerHTML = now.html; for (const d of open) document.getElementById(d)?.setAttribute('open', '');
  dress(m); mountCharts(m); now.on?.(m); scrollTo(0, y); if (focus) $('h1', m)?.focus({ preventScroll: true }); if (Date.now() - count.at > 60_000) count();
}
const again = () => render(scrollY); const swap = (u) => { history.replaceState(history.state, '', u); again(); };
async function count() { count.at = Date.now(); await api('watch'); } count.at = 0;
api.seen = (w) => { count.at = Date.now(); const n = todos(w).length; if (n !== left) { left = n; menu(); } };
api.out = () => { if (!inside) return; turn++; leave(); inside = false; shown = ''; left = 0; document.body.classList.remove('bigwall', 'full'); if ($('#dlg').open) $('#dlg').close(''); paint(); door.login(true); };

// ---------- 找 ----------
async function find() {
  const all = [...MENU.flatMap(([, l]) => l).map((k) => [t(`p.${k}`), `#/${k}`, both(`p.${k}`)]), ...FIND.map(([k, to, more]) => [t(k), `#/${to}`, `${both(k)} ${more}`]), ...Object.keys(W).filter((k) => k.startsWith('game.')).map((k) => [game(k.slice(5)), '#/stats', both(k)])];
  const d = dlg(`<input type="search" autofocus placeholder="${t('find.ph')}" aria-label="${t('find')}"><div class="res"></div>`); const i = $('input', d); const go = () => { const q = i.value.trim().toLowerCase(); const l = all.filter((x) => !q || `${x[0]} ${x[2]}`.toLowerCase().includes(q)).slice(0, 8); $('.res', d).innerHTML = l.map((x) => `<a href="${esc(x[1])}">${esc(x[0])}${ic('go')}</a>`).join('') || empty(t('find.none')); }; i.oninput = go; go(); i.onkeydown = (e) => { if (e.key === 'Enter') { e.preventDefault(); $('.res a', d)?.click(); } };
  const o = await api('overview'); if (o.ok && d.open && i.isConnected) { all.unshift(...o.families.flatMap((f) => f.kids.map((k) => [k.name, `#/family?k=${encodeURIComponent(`${f.id}/${k.id}`)}`, `${f.name} ${both('kid')}`]))); if (i.value) go(); }
}
function dates(b) { const q = S.q; const end = q.to || b.dataset.b; const from = q.from || (S.q.r === 'c' ? '' : b.dataset.b.slice(0, 8) + '01'); const box = (n, s, v) => `<label><span>${s}</span><input type="date" name="${n}" min="${b.dataset.a}" max="${b.dataset.b}" value="${v}"></label>`; dlg(`<h2>${t('dt.h')}</h2><p class="dim">${t('dt.sub', { a: b.dataset.a })}</p><div class="two2">${box('a', t('dt.a'), from < b.dataset.a ? b.dataset.a : from)}${box('b', t('dt.b'), end)}</div>${btns(t('dt.go'))}`, (v, d) => { if (v !== 'ok') return again(); let x = $('[name=a]', d).value; let y = $('[name=b]', d).value; if (!x || !y) return again(); if (x > y) [x, y] = [y, x]; return swap(same({ r: 'c', from: x, to: y })); }); }
function handle(b) { const { hand: id, say: what } = b.dataset; dlg(`<h2>${t('hd.h')}</h2><p>${esc(what)}</p><label><span>${t('hd.note')}</span><input type="text" name="n" maxlength="80" autofocus></label>${btns(t('hd.go'))}`, async (v, d) => { if (v !== 'ok') return; const r = await api('hand', { id, note: $('[name=n]', d).value }); if (!r.ok) { say(r.status === 0 ? t('err.net') : t('err.save')); return; } await again(); say(t('hd.ok'), async () => { await api('hand', { id, undo: true }); again(); }); }); }

const ACTS = {
  again: () => { api.clear(); again(); }, find, dates, enter: () => start(), reload: () => start(), copy: (b) => copy(b, b.dataset.text),
  theme(b, e) { const r = b.getBoundingClientRect(); const key = !e.detail; swapTheme(b.dataset.th || (dark() ? 'light' : 'dark'), key ? r.left + r.width / 2 : e.clientX, key ? r.top + r.height / 2 : e.clientY); },
  more: () => dlg(`<h2>${t('all.h')}</h2><div class="all">${list()}</div>`),
  async logout() { await api('logout', {}); start(); }, logoutAll: () => ask(t('ac.all.h'), t('ac.all.w'), t('ac.all'), async () => { await api('logout-all', {}); start(); }, 'danger'),
  ...old.ACTS, ...ai.ACTS, ...lg.ACTS,
};
const FORMS = { ...door.FORMS, ...old.FORMS, ...fam.FORMS, ...ai.FORMS }; export const redo = again; export const enter = () => start();
addEventListener('click', (e) => {
  const b = e.target.closest?.('a,button'); if (!b) return; const D = b.dataset; if (b.closest('#dlg a')) $('#dlg').close('');
  if (D.back !== undefined && nav > 0) { e.preventDefault(); history.back(); } else if (D.set) { e.preventDefault(); swap(same(JSON.parse(D.set))); }
  else if (D.lang) { setLang(D.lang === 'en'); html.lang = EN ? 'en' : 'zh-CN'; if (inside) { const y = scrollY; turn++; leave(); shown = ''; shell(); render(y); } else start(); }
  else if (D.hand) handle(b); else if (D.act) Promise.resolve(ACTS[D.act](b, e)).catch((x) => { console.error(x); say(t('err.save')); });
});
addEventListener('change', (e) => { const s = e.target; if (!s.dataset?.sel) return; if (s.dataset.sel === 'r' && s.value === 'c') dates(s); else swap(same({ [s.dataset.sel]: s.value, ...(s.dataset.sel === 'f' ? { k: '' } : {}) })); });
addEventListener('submit', async (e) => {
  const f = e.target; if (!f.dataset.f) { if (f.method !== 'dialog') e.preventDefault(); return; } e.preventDefault(); const b = $('button:not([type=button])', f); const p = $('.err', f); if (b.disabled) return; b.disabled = true; p.textContent = '';
  try { await FORMS[f.dataset.f](f, (s) => { p.textContent = s; if (f.elements.code) f.elements.code.value = ''; }); } catch (x) { console.error(x); p.textContent = t('err.save'); } finally { b.disabled = false; }
});
const hint = (e) => { const b = e.target.closest?.('[data-tip]'); if (b) { const r = b.getBoundingClientRect(); tip(b.dataset.tip, r.left + r.width / 2, r.top - 64); } else if (!e.target.closest?.('.chart,.dial')) tip(''); }; addEventListener('pointerover', hint); addEventListener('focusin', hint);
addEventListener('keydown', (e) => { if (!inside || $('#dlg').open || e.metaKey || e.ctrlKey || e.altKey) return; if (e.key === '/' && !/INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName)) { e.preventDefault(); find(); } else if (e.key === 'Escape' && big()) swap(same({ big: '' })); });
matchMedia('(prefers-color-scheme: dark)').addEventListener?.('change', () => { paint(); now?.theme?.(); });
// 返回原处：每一步滚到哪儿记在浏览器历史里
history.scrollRestoration = 'manual'; let st = 0; addEventListener('scroll', () => { clearTimeout(st); st = setTimeout(() => history.replaceState({ ...history.state, y: scrollY }, ''), 60); }, { passive: true });
addEventListener('hashchange', () => { clearTimeout(st); if (/^#bind=/.test(location.hash)) { start(); return; } if (!inside) return; const s = history.state; if (s?.n == null) { nav++; history.replaceState({ n: nav, y: 0 }, ''); } else nav = s.n; render(s?.y || 0, s?.n == null); });

async function start() {
  html.lang = EN ? 'en' : 'zh-CN'; paint(); const b = location.hash.match(/^#bind=([\w-]+)$/); if (b) { inside = false; door.bind(b[1]); return; }
  const me = await api('me'); if (me.status === 0) { inside = false; $('#app').innerHTML = `<div class="door"><div class="box">${noData(me)}</div></div>`; $('[data-act=again]').dataset.act = 'reload'; return; }
  if (!me.in) { inside = false; turn++; leave(); door.login(me.ready); return; } nav = history.state?.n || 0; history.replaceState({ y: 0, ...history.state, n: nav }, ''); parse(); render(history.state.y);
}
start();
