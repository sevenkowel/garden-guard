// 总览、要处理（2027-01-02，TAI-131）。数字全是真的：孩子的从 /api/overview，网站的从 /api/watch 和 /api/trend，钱从 /api/ai
import { S, t, iso, srv, esc, num, yuan, md, mdw, long, when, ago, mins, sum, pct, href, range, head, pan, nums, empty, table, seg, hbar, legend, filters, tag, ic, api, noData, game } from './core.js';
import { C, spark } from './charts.js'; import { FACES } from './faces.js';

// ---------- 孩子的数 ----------
const COLORS = ['k1', 'k2', 'k3'];
/** 全部孩子排成一列：颜色跟着人走，筛选以后也不变；第 4 个起都是灰的 */
export const kidsOf = (d) => d.families.flatMap((f) => f.kids.map((k) => ({ ...k, f: f.id, fam: f.name, key: `${f.id}/${k.id}` }))).map((k, i) => ({ ...k, c: COLORS[i] || 'out' }));
/** 孩子自己选的植物头像，外面一圈是 TA 在图里的颜色；没选过、没有图的写一个字 */
export const face = (k, big = '') => (FACES.has(k.avatar) ? `<img class="face ${k.c} ${big}" src="/av/${k.avatar}.webp" alt="" aria-hidden="true">` : `<span class="face ${k.c} ${big}" aria-hidden="true">${esc([...k.name].at(-1) || '?')}</span>`);
export const play = (x) => sum(Object.values(x.play)) / 60; export const used = (x) => play(x) > 0 || x.lessons + x.tasks + x.battles > 0;
export const marks = (x) => Object.values(x.subj).reduce((a, s) => [a[0] + s.right, a[1] + s.total], [0, 0]);
export const pick = (kids) => kids.filter((k) => (!S.q.k || S.q.k === k.key) && (!S.q.f || S.q.f === k.f));
/** 和上一段比。good：1 是多了好，-1 是少了好，0 不分好坏 */
export const delta = (now, old, ok, good = 0) => { if (!ok || old == null) return ''; if (!old) return now ? `<em class="dl">${t('dl.none')}</em>` : ''; const p = Math.round(((now - old) / old) * 100); if (Math.abs(p) < 3) return `<em class="dl">${t('dl.same')}</em>`; return `<em class="dl ${good ? ((p > 0) === (good > 0) ? 'g' : 'b') : ''}">${p > 0 ? '▲' : '▼'} ${Math.abs(p)}% <i>${t('dl.vs')}</i></em>`; };
/** 每天的图：几个孩子叠在一起。多出来的孩子合成一条灰的 */
export function dayChart(name, kids, R, f, fmt, h = 230) {
  const s = kids.filter((k) => k.c !== 'out').map((k) => ({ n: k.name, c: k.c, d: k.days.slice(R.a, R.b + 1).map(f) })); const rest = kids.filter((k) => k.c === 'out'); if (rest.length) s.push({ n: t('kid.rest', { n: rest.length }), c: 'out', d: R.days.map((_, i) => sum(rest, (k) => f(k.days[R.a + i]))) });
  return legend(s) + C({ name, type: 'bar', h, x: R.days.map(md), tip: R.days.map(mdw), s, f: fmt, af: (v) => num(v) });
}

// ---------- 要处理 ----------
const GO = { down: ['watch', 'td.b.watch'], sync: ['watch', 'td.b.watch'], backup: ['watch', 'td.b.watch'], disk: ['metric/disk', 'td.b.trend'], mem: ['metric/mem', 'td.b.trend'], hist: ['metric/cpu', 'td.b.trend'], cert: ['watch', 'td.b.watch'], ai: ['cost', 'td.b.cost'], due: ['cost?at=fix', 'td.b.due'], bill: ['cost', 'td.b.cost'], fam: ['family?at=fam', 'td.b.fam'], fams: ['family?at=fam', 'td.b.fam'], login: ['logins', 'td.b.login'], err: ['watch?at=errs', 'td.b.err'] };
const kindOf = (id) => (id.startsWith('due:fam:') ? 'fam' : id.split(':')[0]);
/** 一件事写成一句话。老记录里没有数的，原样写当时那句 */
export function sayIt(id, v = {}, text = '') {
  const k = kindOf(id); const x = { ...v, name: srv(v.name || '') }; if (v.days !== undefined) { x.n = Math.abs(v.days); x.days = num(v.days); } for (const a of ['used', 'top', 'bill', 'est']) if (v[a] !== undefined) x[a] = yuan(v[a]);
  const late = (k === 'due' && v.days < 0) || (k === 'fam' && v.days <= 0) || (k === 'ai' && v.p >= 100); const need = { sync: 'n', disk: 'p', cert: 'days', ai: 'p', due: 'days', fam: 'days', bill: 'bill', login: 'n' }[k]; if (!GO[k] || (need && v[need] === undefined)) return srv(text); return t(`td.${k}${late ? '0' : ''}`, x);
}
/** 现在要处理的：没好的事 + 没处理的程序错误。急的在最上面 */
export function todos(w) {
  const L = w.open.filter((o) => !o.hid).map((o) => { const k = kindOf(o.id); return { id: o.id, k, lv: k === 'down' || o.lv > 1 ? 2 : ['due', 'fam', 'cert', 'hist'].includes(k) ? 0 : 1, text: sayIt(o.id, o.v, o.text), sub: t(`td.${k}.w`), at: o.from || o.since }; });
  const e = w.errors.filter((x) => !x.net).map((x) => ({ id: x.id, k: 'err', lv: 1, text: t('td.err', { m: x.m }), sub: t('td.err.w', { n: num(x.n), t: ago(x.last) }), at: x.first })); return [...L, ...e].sort((a, b) => b.lv - a.lv || b.at - a.at);
}
const todoRow = (x, big) => `<li class="lv${x.lv}"><span class="sev">${t(`sev.${x.lv}`)}</span><div><b>${esc(x.text)}</b><small>${esc(x.sub)}${big ? ` · ${t('td.since', { t: when(x.at) })}` : ''}</small></div><div class="acts"><a class="btn${x.lv === 2 ? ' main' : ''}" href="${href(GO[x.k][0])}">${t(GO[x.k][1])}</a><button data-hand="${esc(x.id)}" data-say="${esc(x.text)}">${t('td.done')}</button></div></li>`;

const site = (w) => (!w.health ? (w.open.some((o) => o.id === 'down') ? 'home.down' : 'home.nolink') : 'home.up');
export async function home() {
  const [d, w, h] = await Promise.all([api('overview'), api('watch'), api('trend?span=24h')]); if (!d.ok && !w.ok) return noData(d, t('p.home')); const L = w.ok ? todos(w) : []; const urgent = L.filter((x) => x.lv === 2).length;
  const top = head(long(Date.now()), w.ok ? t(site(w)) + (L.length ? t('home.todo', { n: L.length }) + (urgent ? t('home.urgent', { n: urgent }) : '') : t('home.notodo')) : t('home.nowatch'));
  const todo = pan(t('home.needs'), L.length ? `<ul class="todo">${L.slice(0, 4).map((x) => todoRow(x)).join('')}</ul>` : empty(t('td.none')), { c: 'w8', to: 'todo', tt: t('home.all', { n: L.length }) }); if (!d.ok) return `${top}<div class="grid">${todo}${siteBox(w, h)}</div>${noData(d)}`;
  const kids = kidsOf(d); const days = kids[0]?.days.map((x) => x.day) || [d.today]; const R = range(days); const sel = pick(kids); const now = kids.map((k) => k.days.at(-1)); const was = kids.map((k) => k.days.at(-2)).filter(Boolean); const came = (k) => used(k.days.at(-1)) || (k.lastAt && iso(k.lastAt) === k.days.at(-1).day); /* 只做了运动、只写了悄悄话，也算来过 */ const on = kids.filter(came).length; const m = now.map(marks).reduce((a, b) => [a[0] + b[0], a[1] + b[1]], [0, 0]); const top1 = Math.max(1, ...now.map(play));
  const part = (k, skip = 0) => k.days.slice(R.a - skip, R.b + 1 - skip); const all = (f, skip) => sum(sel, (k) => sum(part(k, skip), f)); const games = {}; const subj = {};
  for (const k of sel) for (const x of part(k)) { for (const [g, s] of Object.entries(x.play)) games[g] = (games[g] || 0) + s; for (const [g, s] of Object.entries(x.subj)) { const y = (subj[g] ||= [0, 0]); y[0] += s.right; y[1] += s.total; } }
  const line = (k) => { const x = k.days.at(-1); const q = marks(x); const on1 = came(k); return `<a href="${href('family', { k: k.key })}">${face(k)}<span class="who"><b>${esc(k.name)}</b><small>${on1 ? t('home.seen', { t: when(k.lastAt) }) : k.lastAt ? t('home.last', { t: ago(k.lastAt) }) : t('ago.never')}</small></span>${on1 ? `<span class="split"><i class="pl" data-w="${(play(x) / top1) * 100}"></i></span><span class="st">${t('home.played', { t: mins(play(x)) })}</span><span class="hw">${t('home.tasks', { n: x.tasks })}</span><span class="sn">${q[1] ? t('home.marks', { a: q[0], n: q[1] }) : t('home.nomarks')}</span>` : `<span class="off">${t('home.absent')}</span>`}${ic('go')}</a>`; };
  const html = top + nums([{ l: t('home.came'), v: `${on} / ${kids.length}`, s: t('home.kids'), to: 'family' }, { l: t('home.play'), v: mins(sum(now, play)), s: t('home.yest', { v: mins(sum(was, play)) }), to: 'family' }, { l: t('home.q'), v: num(m[1]), s: m[1] ? t('home.right', { p: pct(...m) }) : t('home.noq'), to: 'family' }, { l: t('home.done'), v: num(sum(now, (x) => x.tasks)), s: t('home.yest', { v: num(sum(was, (x) => x.tasks)) }), to: 'family' }, { l: t('home.spent'), v: '<span id="cost">…</span>', s: '<span id="cost2">&nbsp;</span>', to: 'cost' }])
  + `<div class="grid">${todo}${siteBox(w, h)}${pan(t('home.today'), kids.length ? `<div class="kt">${kids.map(line).join('')}</div>` : empty(t('kid.none')), { c: 'w12', to: 'family' })}</div>`
  + filters(days, d.families) + nums([{ l: t('home.play'), v: mins(all(play)), d: delta(all(play), all(play, R.n), R.ok) }, { l: t('home.lessons'), v: num(all((x) => x.lessons)), d: delta(all((x) => x.lessons), all((x) => x.lessons, R.n), R.ok, 1) }, { l: t('home.done'), v: num(all((x) => x.tasks)), d: delta(all((x) => x.tasks), all((x) => x.tasks, R.n), R.ok, 1) }, { l: t('home.right1'), v: pct(all((x) => marks(x)[0]), all((x) => marks(x)[1])), s: t('home.qn', { n: num(all((x) => marks(x)[1])) }) }], 'sm4')
  + `<div class="grid">${pan(t('home.daily'), dayChart(t('home.daily'), sel, R, play, mins), { c: 'w6', sub: t('u.min') })}${pan(t('home.qs'), legend([{ c: 'st', n: t('q.right') }, { c: 'out', n: t('q.wrong') }]) + C({ name: t('home.qs'), type: 'bar', h: 230, x: R.days.map(md), tip: R.days.map(mdw), s: [{ n: t('q.right'), c: 'st', d: R.days.map((_, i) => sum(sel, (k) => marks(k.days[R.a + i])[0])) }, { n: t('q.wrong'), c: 'out', d: R.days.map((_, i) => sum(sel, (k) => { const q = marks(k.days[R.a + i]); return q[1] - q[0]; })) }] }), { c: 'w6' })}
  ${pan(t('home.games'), hbar(Object.entries(games).sort((a, b) => b[1] - a[1]).slice(0, 10).map(([g, s]) => ({ n: esc(game(g, d.plays)), v: s, c: 'pl', t: mins(s / 60) })), t('home.nogame')), { c: 'w6', to: 'stats' })}${pan(t('home.subj'), subjTable(subj), { c: 'w6' })}${pan(t('home.table'), dayTable(sel, R), { c: 'w12' })}</div>`;
  return { html, async on(root) { const c = await api('ai'); const a = root.querySelector('#cost'); if (!a) return; if (!c.ok) { a.textContent = '–'; root.querySelector('#cost2').textContent = t('home.nocost'); return; } const fix = sum(c.fixed, (x) => (x.per === 'month' ? x.yuan : x.yuan / 12)); a.textContent = yuan(c.spent.all + fix); root.querySelector('#cost2').textContent = t('home.cost2', { a: yuan(c.spent.all), b: yuan(fix) }); } };
}
export const subjTable = (subj) => table([{ t: t('tb.subj'), v: ([g]) => esc(srv(g)) }, { t: t('tb.did'), r: 1, v: ([, x]) => num(x[1]) }, { t: t('tb.right'), r: 1, v: ([, x]) => pct(...x) }], Object.entries(subj).sort((a, b) => b[1][1] - a[1][1]), { none: t('home.noq7') });
export const dayTable = (kids, R, key = 'pg') => table([{ t: t('tb.day'), v: (i) => mdw(R.days[i - R.a]) }, { t: t('home.play'), r: 1, v: (i) => mins(sum(kids, (k) => play(k.days[i]))) }, { t: t('home.lessons'), r: 1, v: (i) => num(sum(kids, (k) => k.days[i].lessons)) }, { t: t('tb.qs'), r: 1, v: (i) => num(sum(kids, (k) => marks(k.days[i])[1])) }, { t: t('tb.tasks'), r: 1, v: (i) => num(sum(kids, (k) => k.days[i].tasks)) }], Array.from({ length: R.n }, (_, i) => R.b - i), { key });

function siteBox(w, h) {
  const last = (l) => l.findLast((x) => x !== null); const thin = (l) => Array.from({ length: 48 }, (_, i) => last(l.slice(i * 6, i * 6 + 6)) ?? null); const H = w.health;
  const row = (to, n, l, f) => { const v = h.ok ? last(l) : undefined; return `<a href="${href(to)}"><span>${n}</span>${v === undefined ? `<span class="dim">${t('home.nohist')}</span>` : spark(thin(l))}<b>${v === undefined ? '–' : f(v)}</b></a>`; }; const p = (v) => `${num(v)}%`; const late = H && H.backupAt && H.lastEvent > H.backupAt + 864e5;
  const fact = (n, mid, b) => `<a href="${href('watch')}"><span>${n}</span><span class="dim">${mid}</span><b>${b}</b></a>`;
  return pan(t('home.site'), `<div class="sys">${h.ok ? row('metric/lat', t('m.lat.s'), h.lat, (v) => `${num(v)} ms`) + row('metric/mem', t('m.mem'), h.mem, p) + row('metric/disk', t('m.disk'), h.disk, p) : ''}${H ? fact(t('bk'), H.backupAt ? when(H.backupAt) : t('bk.none'), late || !H.backupAt ? tag('warn', t('look')) : tag('ok', t('good'))) + fact(t('sync'), H.sync.at ? ago(H.sync.at) : t('sync.none'), H.sync.fail ? tag('warn', t('sync.fail', { n: num(H.sync.fail) })) : tag('ok', t('good'))) : fact(t('p.game'), t('nodata'), tag('bad', t('look')))}</div>`, { c: 'w4', to: 'watch', tt: t('p.watch') });
}

export async function todo() {
  const w = await api('watch'); if (!w.ok) return noData(w, t('p.todo')); const at = S.q.at === 'done' ? 'done' : 'now'; const L = todos(w);
  return head(t('p.todo'), t('td.sub'), seg('at', [['', t('td.now', { n: L.length })], ['done', t('td.past', { n: w.hand.length })]], at === 'done' ? 'done' : '', t('p.todo')))
  + pan('', at === 'now' ? (L.length ? `<ul class="todo big">${L.map((x) => todoRow(x, 1)).join('')}</ul>` : empty(t('td.none'), t('td.none2'))) : table([{ t: t('tb.what'), v: (r) => esc(r.err ? t('td.err', { m: r.err }) : sayIt(r.id, r.v, r.text)) }, { t: t('tb.when'), v: (r) => when(r.ts) }, { t: t('tb.who'), v: () => t('who.me') }, { t: t('tb.how'), v: (r) => esc(r.note || '–') }], w.hand, { none: t('td.nopast'), nones: t('td.nopast2') })) + `<p class="foot">${t('td.foot')}</p>`;
}
