// 每一页都用的小工具（2027-01-02，TAI-131）：文字、数字和时间的写法、网址里的筛选、表、小窗。页面里不写字，字都在 words.js；不写 style="…"（安全设置会拦），长短用 data-w
import { W, SRV, ACTS } from './words.js';

// ---------- 中英文 ----------
const keep = { get(k) { try { return localStorage.getItem(k); } catch { return null; } }, set(k, v) { try { localStorage.setItem(k, v); } catch { /* 记不住就算了 */ } } };
export let EN = keep.get('gg-adm-lang') === 'en';
export const setLang = (en) => { EN = en; keep.set('gg-adm-lang', en ? 'en' : 'zh'); };
export { keep };
/** 取字。{n} 换成数；英文里 {n|day|days} 按 n 是不是 1 选 */
export function t(k, v = {}) {
  const w = W[k]; if (!w) { console.error(`words.js 里没有这句：${k}`); return k; }
  return fill(w[EN ? 1 : 0], v);
}
const low = (x) => (EN && /^(Just now|Today|Yesterday)/.test(x) ? x[0].toLowerCase() + x.slice(1) : x); // 英文句子中间的 Today、Just now 用小写
const gapL = (x) => (/^[\dA-Za-z¥]/.test(x) ? ' ' : ''); const gapR = (x) => (/[\dA-Za-z%]$/.test(x) ? ' ' : ''); const HAN = /[\u4e00-\u9fff]/; // 中文挨着数字要空一格：「今天 20:30 拉过」
const fill = (s, v) => s.replace(/\{(\w+)(?:\|([^|}]*)\|([^}]*))?\}/g, (m, n, one, many, i) => (one === undefined ? ((x) => (EN ? x : `${HAN.test(s[i - 1] || '') ? gapL(x) : ''}${x}${HAN.test(s[i + m.length] || '') ? gapR(x) : ''}`))(String(i === 0 ? v[n] ?? '' : low(v[n] ?? ''))) : Number(String(v[n]).replace(/,/g, '')) === 1 ? one : many));
export const has = (k) => Object.hasOwn(W, k); export const both = (k) => W[k].join(' ');
/** 服务器回的中文句子 → 现在的语言。没有对照的原样显示 */
export function srv(s) {
  if (!EN || !s) return s || ''; for (const [zh, en] of SRV) { const names = []; const re = new RegExp(`^${zh.replace(/[.*+?^$()|[\]\\]/g, '\\$&').replace(/\{(\w+)\}/g, (_, n) => { names.push(n); return '(.+?)'; })}$`); const m = re.exec(s); if (m) return fill(en, Object.fromEntries(names.map((n, i) => [n, srv(m[i + 1])]))); } return s;
}
export const act = (s) => (EN && ACTS[s]) || s;

// ---------- 数字、时间 ----------
export const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const LOC = () => (EN ? 'en-US' : 'zh-CN'); const fm = {}; const F = (kind, o) => (fm[`${kind}${EN}${JSON.stringify(o)}`] ||= new Intl[kind](LOC(), o)); // 现做一个很慢，留着用
export const num = (v, d = 0) => (v == null ? '–' : F('NumberFormat', { minimumFractionDigits: d, maximumFractionDigits: d }).format(v));
export const yuan = (v) => (v == null ? '–' : `¥${num(v, 2)}`);
const D = (d) => (typeof d === 'string' ? new Date(`${d}T00:00`) : new Date(d)); const DF = (d, o) => F('DateTimeFormat', o).format(D(d)); const zhd = (s) => (EN ? s : s.replace(/(\d+)\/(\d+)/, t('date.md')));
export const md = (d) => zhd(DF(d, { month: EN ? 'short' : 'numeric', day: 'numeric' })); export const mdw = (d) => zhd(DF(d, { month: EN ? 'short' : 'numeric', day: 'numeric', weekday: 'short' }));
export const ymd = (d) => DF(d, { year: 'numeric', month: EN ? 'short' : 'long', day: 'numeric' }); export const long = (d) => DF(d, { month: 'long', day: 'numeric', weekday: 'long' });
const p2 = (n) => String(n).padStart(2, '0'); export const hm = (ts) => { const d = new Date(ts); return `${p2(d.getHours())}:${p2(d.getMinutes())}`; }; export const full = (ts) => `${md(ts)} ${hm(ts)}`;
export const iso = (ts) => { const d = new Date(ts); return `${d.getFullYear()}-${p2(d.getMonth() + 1)}-${p2(d.getDate())}`; };
export const when = (ts) => { if (!ts) return t('when.none'); const a = iso(ts); return a === iso(Date.now()) ? t('when.today', { t: hm(ts) }) : a === iso(Date.now() - 864e5) ? t('when.yest', { t: hm(ts) }) : full(ts); };
export const ago = (ts) => { if (!ts) return t('ago.never'); const m = Math.floor((Date.now() - ts) / 6e4); return m < 2 ? t('ago.now') : m < 60 ? t('ago.m', { n: m }) : m < 1440 ? t('ago.h', { n: Math.floor(m / 60) }) : t('ago.d', { n: Math.floor(m / 1440) }); };
export const mins = (m) => { m = Math.round(m); if (m < 60) return t('dur.m', { n: m }); const q = m % 60; return q ? t('dur.hm', { h: Math.floor(m / 60), m: q }) : t('dur.h', { h: Math.floor(m / 60) }); };
export const lasts = (ms) => { const m = Math.max(1, Math.round(ms / 6e4)); if (m < 1440) return mins(m); const h = Math.floor((m % 1440) / 60); return h ? t('dur.dh', { d: Math.floor(m / 1440), h }) : t('dur.d', { d: Math.floor(m / 1440) }); };
export const pct = (a, b) => (b ? `${Math.round((a / b) * 100)}%` : '–'); export const size = (kb) => (kb >= 2 ** 20 ? `${num(kb / 2 ** 20, 1)} GB` : kb >= 1024 ? `${num(kb / 1024, 1)} MB` : `${num(kb)} KB`);
export const sum = (l, f = (x) => x) => l.reduce((a, x) => a + f(x), 0); export const still = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
export const game = (k, names = {}) => { const [a, b] = k.split(':'); if (b) return has(`mini.${b}`) ? t(`mini.${b}`) : names[k] || b; return has(`game.${a}`) ? t(`game.${a}`) : names[a] || a; };

// ---------- 网址 ----------
export const S = { p: 'home', a: '', q: {} }; // 哪一页、哪一样、筛选。筛选都写在网址里：返回、刷新都还在
const SHARE = ['r', 'f', 'k', 'from', 'to'];
const join = (path, q) => { const s = q.toString(); return `#/${path}${s ? `?${s}` : ''}`; }; const put = (q, o) => { for (const [k, v] of Object.entries(o)) if (v == null || v === '') q.delete(k); else q.set(k, v); return q; };
export const href = (to, more = {}) => { const [path, qs = ''] = to.split('?'); const q = new URLSearchParams(qs); for (const k of SHARE) if (S.q[k] && !q.has(k)) q.set(k, S.q[k]); return join(path, put(q, more)); };
export const same = (more) => { const q = put(new URLSearchParams(S.q), more); if (!('pg' in more)) q.delete('pg'); return join(S.p + (S.a ? `/${encodeURIComponent(S.a)}` : ''), q); };
/** 看哪一段。days 是服务器给的日期（从早到晚），回来的 a、b 是第几天；早于第一天的没有 */
export function range(days) {
  const n0 = days.length; const r = S.q.r || '7'; const at = (d, no) => { const i = days.indexOf(d); return i < 0 ? no : i; }; let b = n0 - 1; let a;
  if (r === 'c' && S.q.from) { a = S.q.from <= days[0] ? 0 : at(S.q.from, 0); b = at(S.q.to, n0 - 1); if (a > b) [a, b] = [b, a]; } else if (r === 'm') a = Math.max(0, days.findIndex((d) => d.startsWith(days[n0 - 1].slice(0, 7)))); else a = Math.max(0, n0 - (Number(r) || 7));
  const n = b - a + 1; return { a, b, n, pa: a - n, ok: a - n >= 0, days: days.slice(a, b + 1), t: r === 'c' ? `${md(days[a])} – ${md(days[b])}` : t(`rg.${has(`rg.${r}`) ? r : 7}`) };
}

// ---------- 一块一块的样子 ----------
const ICON = { ok: 'M5 12.5l4.5 4.5L19 7.5', warn: 'M12 8v5m0 3v.5M12 3.5l9 16H3z', bad: 'M12 7v6m0 3.5v.5M12 3a9 9 0 110 18 9 9 0 010-18z', go: 'M9 5l7 7-7 7', back: 'M15 5l-7 7 7 7', wait: 'M12 7v5l3 2M12 3a9 9 0 110 18 9 9 0 010-18z' };
export const ic = (n, c = '') => `<svg class="ic ${c}" viewBox="0 0 24 24" aria-hidden="true"><path d="${ICON[n] || n}"/></svg>`;
export const tag = (lv, s) => `<span class="tag ${lv}">${ic(ICON[lv] ? lv : 'ok')}${s}</span>`;
export const head = (h, sub = '', right = '') => `<header class="head"><div><h1 tabindex="-1">${h}</h1>${sub ? `<p>${sub}</p>` : ''}</div>${right ? `<div class="hr">${right}</div>` : ''}</header>`;
export const back = (to, s) => `<a class="back" data-back href="${href(to)}">${ic('back')}${s}</a>`;
export const pan = (h, body, o = {}) => `<section class="pan ${o.c || ''}"${o.id ? ` id="${o.id}"` : ''}>${h ? `<div class="ph"><h2>${h}</h2>${o.sub ? `<span class="sub">${o.sub}</span>` : ''}${o.r || ''}${o.to ? `<a class="more" href="${href(o.to)}">${o.tt || t('all')}${ic('go')}</a>` : ''}</div>` : ''}${body}</section>`;
export const nums = (l, c = '') => `<div class="nums n${l.length} ${c}">${l.map((x) => { const s = `<span>${x.l}</span><b>${x.v}</b>${x.d || (x.s ? `<em class="dl">${x.s}</em>` : '')}`; return x.to ? `<a href="${href(x.to)}">${s}</a>` : `<div>${s}</div>`; }).join('')}</div>`;
export const empty = (a, b = '') => `<div class="empty">${ic('wait')}<b>${a}</b>${b ? `<span>${b}</span>` : ''}</div>`;
/** 表：一页 12 行，不会越拉越长；手机上一行变成一小块。cols：{ t 标题, v 怎么写, r 靠右 } */
export function table(cols, rows, o = {}) {
  if (!rows.length) return empty(o.none || t('tb.none'), o.nones || ''); const key = o.key || 'pg'; const per = o.per || 12; const pages = Math.ceil(rows.length / per); const pg = Math.max(1, Math.min(pages, Number(S.q[key]) || 1));
  const btn = (n, s, off) => `<button data-set="${esc(JSON.stringify({ [key]: n, ...(key === 'pg' ? {} : { pg: S.q.pg || '' }) }))}"${off ? ' disabled' : ''}>${s}</button>`;
  return `<table class="${o.c || ''}"><thead><tr>${cols.map((c) => `<th class="${c.r ? 'r' : ''}">${c.t}</th>`).join('')}</tr></thead><tbody>${rows.slice((pg - 1) * per, pg * per).map((r) => `<tr>${cols.map((c) => `<td class="${c.r ? 'r' : ''} ${c.c || ''}" data-l="${esc(c.t)}">${c.v(r)}</td>`).join('')}</tr>`).join('')}</tbody></table>${pages > 1 ? `<div class="pager"><span>${t('tb.page', { a: pg, b: pages, n: num(rows.length) })}</span>${btn(pg - 1, t('tb.prev'), pg < 2)}${btn(pg + 1, t('tb.next'), pg >= pages)}</div>` : ''}`;
}
export const seg = (key, opts, cur, name = '') => `<div class="seg" role="group"${name ? ` aria-label="${name}"` : ''}>${opts.map(([v, s]) => `<button data-set="${esc(JSON.stringify({ [key]: v }))}" aria-pressed="${String(cur) === String(v)}">${s}</button>`).join('')}</div>`;
export const hbar = (l, none) => { if (!l.length) return empty(none); const m = Math.max(...l.map((x) => x.v), 1e-9); return `<div class="hb">${l.map((x) => `<div><span class="t">${x.n}</span><span class="b"><i class="${x.c || 'c1'}" data-w="${((x.v / m) * 100).toFixed(1)}"></i></span><span class="v">${x.t}</span></div>`).join('')}</div>`; };
export const legend = (s) => `<div class="leg">${s.map((z) => `<span><i class="key ${z.c}${z.ln ? ' l' : ''}"></i>${esc(z.n)}</span>`).join('')}</div>`;
/** 全站同一条筛选。fams：[{ id, name, kids:[{id,name}] }]，不给就只选日期 */
export function filters(days, fams, one) { // one：一次只能看一家的那种页
  const r = S.q.r || '7'; const L = ['7', '30', 'm', '90']; const R = range(days); const f = fams?.find((x) => x.id === (S.q.f || one)); const kids = (f ? [f] : fams || []).flatMap((x) => x.kids.map((k) => [`${x.id}/${k.id}`, k.name])); const op = (v, s, on) => `<option value="${esc(v)}"${on ? ' selected' : ''}>${s}</option>`;
  return `<div class="filters"><div class="seg wide" role="group" aria-label="${t('f.period')}">${L.map((v) => `<button data-set='{"r":"${v}"}' aria-pressed="${r === v}">${t(`rg.${v}`)}</button>`).join('')}<button data-act="dates" data-a="${days[0]}" data-b="${days.at(-1)}" aria-pressed="${r === 'c'}">${r === 'c' ? R.t : t('f.custom')}</button></div><select class="rs" data-sel="r" data-a="${days[0]}" data-b="${days.at(-1)}" aria-label="${t('f.period')}">${L.map((v) => op(v, t(`rg.${v}`), r === v)).join('')}${op('c', r === 'c' ? R.t : t('f.custom'), r === 'c')}</select>${fams?.length > 1 ? `<select data-sel="f" aria-label="${t('f.fam')}">${one ? '' : op('', t('f.fams'))}${fams.map((x) => op(x.id, esc(srv(x.name)), (S.q.f || one) === x.id)).join('')}</select>` : ''}${fams ? `<select data-sel="k" aria-label="${t('f.kid')}">${op('', t('f.kids'))}${kids.map(([v, n]) => op(v, esc(n), S.q.k === v)).join('')}</select>` : ''}${SHARE.some((k) => S.q[k]) ? `<button class="clear" data-set='{"k":"","f":"","r":"","from":"","to":""}'>${t('f.clear')}</button>` : ''}</div>`;
}
export const field = (s, body, note = '') => `<label><span>${s}</span>${body}${note ? `<small class="fn0">${note}</small>` : ''}</label>`;
export const input = (name, s, o = '', note = '') => field(s, `<input type="text" name="${name}" autocomplete="off" ${o}>`, note);
export const code6 = () => field(t('code6'), '<input type="text" name="code" inputmode="numeric" autocomplete="one-time-code" maxlength="7" required>');

// ---------- 问服务器 ----------
/** 一律回一个对象，连不上时 status 是 0；登录过期了回登录页（app.js 接 out）。翻存档才有的那几样 20 秒内不重复要，换筛选、返回都不再麻烦服务器；改过东西就重新要 */
const KEEP = /^(overview|stats|ai|works|copies|trend\?span=(7d|30d|1y))/; const kept = new Map();
export const api = async (p, data) => {
  const old = kept.get(p); if (!data && old && Date.now() - old.at < 20_000) return old.r; if (data) kept.clear();
  try { const r = await fetch(`/api/${p}`, data ? { method: 'POST', headers: { 'Content-Type': 'application/json', 'X-Admin': '1' }, body: JSON.stringify(data) } : {}); if (r.status === 401 && p !== 'login') api.out?.(); const o = { ok: false, ...(await r.json().catch(() => ({}))), status: r.status }; if (!data && o.ok && KEEP.test(p)) kept.set(p, { at: Date.now(), r: o }); if (o.ok && p === 'watch') api.seen?.(o); return o; } catch { return { ok: false, status: 0 }; }
}; api.clear = () => kept.clear();
export const why = (r, no = t('err.save')) => (r.status === 0 ? t('err.net') : srv(r.error) || no);
/** 拿不到数据时，这一页写什么 */
export const noData = (d, h = '') => (h ? head(h) : '') + pan('', `${empty(d.status === 0 ? t('err.net') : t('nodata'), d.status === 0 ? '' : d.why === 'off' ? t('nodata.off') : d.why === 'old' ? t('nodata.old') : t('nodata.down'))}<div class="mid"><button data-act="again">${t('again')}</button></div>`);

// ---------- 小窗、小提示 ----------
const $ = (s, r = document) => r.querySelector(s);
export function tip(html, x = 0, y = 0) { const el = $('#tip'); if (!html) { el.hidden = true; return; } el.innerHTML = html; el.hidden = false; const w = el.offsetWidth; const h = el.offsetHeight; el.style.left = `${Math.max(8, Math.min(innerWidth - w - 8, x + 14 + w > innerWidth ? x - w - 14 : x + 14))}px`; el.style.top = `${Math.max(8, Math.min(innerHeight - h - 8, y))}px`; }
export function say(s, undo) { const b = $('#toast'); b.innerHTML = `<span>${esc(s)}</span>${undo ? `<button>${t('undo')}</button>` : ''}`; b.classList.add('on'); clearTimeout(say.t); say.t = setTimeout(() => b.classList.remove('on'), undo ? 8000 : 5000); const u = $('button', b); if (u) u.onclick = () => { b.classList.remove('on'); undo(); }; }
/** 开一个小窗。on(按了哪个, 小窗) 在关上以后叫；按 Esc、点外面都是「没选」 */
export function dlg(html, on, wide) { const d = $('#dlg'); if (d.open) d.close(); d.classList.toggle('wd', !!wide); d.innerHTML = `<form method="dialog">${html}</form>`; d.onclose = () => { if (!d.open) on?.(d.returnValue, d); }; d.onclick = (e) => { if (e.target === d) d.close(''); }; d.returnValue = ''; d.showModal(); return d; }
export const btns = (yes, cls = 'main') => `<div class="save"><button value="" formnovalidate>${t('cancel')}</button><button class="${cls}" value="ok">${yes}</button></div>`;
/** 重要的事先问一句 */
export const ask = (h, sub, yes, on, cls) => dlg(`<h2>${h}</h2>${sub ? `<p>${sub}</p>` : ''}${btns(yes, cls)}`, (v) => v === 'ok' && on());
export const copy = async (b, s) => { try { await navigator.clipboard.writeText(s); b.textContent = t('copied'); } catch { b.textContent = t('copy.no'); } };
/** data-w（宽）、data-x（左）：不能写 style="…"，画好以后再设 */
export function dress(root) { for (const e of root.querySelectorAll('[data-w]')) e.style.width = `${Math.max(0, Math.min(100, +e.dataset.w))}%`; for (const c of root.querySelectorAll('.va[data-from]')) { const to = c.getAttribute('stroke-dasharray'); const from = c.dataset.from; c.removeAttribute('data-from'); if (still()) continue; c.setAttribute('stroke-dasharray', from); requestAnimationFrame(() => requestAnimationFrame(() => c.setAttribute('stroke-dasharray', to))); } }
