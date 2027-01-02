// 监控页、一样一样的走势、那次出了什么事（2027-01-02，TAI-131）。数据在 live.js，会动的在 wall.js
import { S, t, has, esc, num, full, hm, mdw, lasts, ago, when, sum, pct, size, ic, href, head, back, pan, nums, table, seg, legend, tag, api, noData, empty, same } from './core.js';
import { C } from './charts.js';
import { errList, switches, mailBox } from './old.js';
import { todos, sayIt } from './home.js';
import * as live from './live.js';
import * as wall from './wall.js';
const { D, HR, DAY } = live; const SPANS = ['24h', '7d', '30d', '1y']; const IDS = ['cpu', 'mem', 'disk', 'req', 'lat', 'err']; const { LIM, fmt } = wall;
const cellOf = (h) => t(`ev.${h.step <= 5 * 6e4 ? '5m' : h.step <= HR ? '30m' : h.step < DAY ? '2h' : '1d'}`);

/** 一条线的图。h 是 /api/trend 回的 */
function line(h, id, o = {}) {
  return C({ name: t(`m.${id}`), type: 'line', area: 1, h: o.h || 178, ...wall.axis(h), s: [{ n: t(`m.${id}`), c: o.c || (id === 'mem' ? 'c3' : id === 'err' ? 'c2' : 'c1'), d: h[id] }], f: fmt(id), af: id === 'lat' ? (v) => num(v) : undefined, max: LIM[id] ? 100 : undefined, lim: LIM[id] ? { v: LIM[id], n: t('m.limit') } : undefined, go: o.go === undefined ? wall.goOf(h, id) : o.go, band: o.band });
}
const box = (h, sub, f, k) => ({ k, html: () => `<div class="ph"><h2>${h}</h2><span class="sub">${sub}</span></div>${f()}` });
/** 现在这一页的每一块。画面开着时，数据一变，只换变了的 */
const parts = (M) => {
  const h = M.h; const none = () => `<p class="dim">${t('nodata')}</p>`; const key = (...l) => h && JSON.stringify([h.t0, h.since, h.ev.length, ...l.map((x) => h[x])]); const L = M.w ? todos(M.w).filter((x) => x.k !== 'err') : []; const errs = M.w ? M.w.errors.filter((e) => !e.net).length : 0; const H = M.H;
  const two = () => legend([{ c: 'c1', n: t('m.cpu'), ln: 1 }, { c: 'c3', n: t('m.mem'), ln: 1 }]) + C({ name: t('wt.use'), type: 'line', h: 150, max: 100, ...wall.axis(h), s: [{ n: t('m.cpu'), c: 'c1', d: h.cpu }, { n: t('m.mem'), c: 'c3', d: h.mem }], f: (v) => `${num(v)}%`, go: wall.goOf(h, 'mem') });
  const bars = () => { const k = 12; const X = live.times(h); const d = []; for (let i = 0; i < X.length; i += k) d.push([X[i], h.err.slice(i, i + k)]); return C({ name: t('m.err'), type: 'bar', h: 178, x: d.map((x) => hm(x[0])), tip: d.map((x) => full(x[0])), none: (i) => (d[i][1].every((v) => v === null) ? t('na') : t('er.zero')), s: [{ n: t('m.err'), c: 'c2', d: d.map((x) => sum(x[1], (v) => v || 0)) }], go: () => href('metric/err') }); }; const U = live.uptime();
  return {
    state: () => `<span class="beat ${wall.level(M)}"><i></i></span><div><h1 tabindex="-1">${wall.title(M)}</h1><p>${wall.upFor(M)}</p></div>`,
    need: () => (L.length || errs ? L.slice(0, 3).map((x) => `<a href="${href('todo')}">${ic('warn')}<b>${esc(x.text)}</b><span>${esc(x.sub)}</span>${ic('go')}</a>`).join('') + (errs ? `<a href="${same({ at: 'errs' })}">${ic('warn')}<b>${t('wt.errs', { n: errs })}</b><span>${t('wt.errs2')}</span>${ic('go')}</a>` : '') : ''),
    gauges: () => `<div class="ph"><h2>${t('wl.srv')}</h2></div><div class="g3">${wall.gaugeBox(M, 'cpu', h ? t('m.peak', { n: Math.round(Math.max(0, ...h.top.map((x) => x || 0))) }) : '')}${wall.gaugeBox(M, 'mem', t('m.lim', { n: LIM.mem }))}${wall.gaugeBox(M, 'disk', wall.diskSay())}</div>`,
    lat: h ? box(t('m.lat'), t('m.lat.u'), () => `${wall.capChart(h).html()}<p class="foot">${t('wl.capn', { v: fmt('lat')(M.cap.hi) })}</p>`, key('lat')) : none, req: h ? box(t('m.req'), t('ev.5m'), () => line(h, 'req'), key('req')) : none, use: h ? box(t('wt.use'), t('ev.5m'), two, key('cpu', 'mem')) : none, err: h ? box(t('m.err'), t('wt.err24', { n: num(M.errs) }), bars, key('err')) : none,
    up: () => `<div class="ph"><h2>${t('up.h')}</h2><b class="pct">${live.upPct(U.pct)}</b><span class="sub">${U.bad ? t('up.sub', { n: U.bad, m: num(U.miss) }) : t('up.sub0')}</span></div>${wall.upStrip()}`, lanes: () => `<div class="ph"><h2>${t('ln.h')}</h2><span class="sub">${t('ln.sub')}</span><a class="more" href="${same({ at: 'more' })}">${t('more.d')}${ic('go')}</a></div>${wall.laneBox()}`, due: () => `<div class="ph"><h2>${t('du.h')}</h2><a class="more" href="${href('cost?at=fix')}">${t('all')}${ic('go')}</a></div>${wall.dueBox(6)}`,
    ver: () => (H ? `${t('wt.ver')} ${esc(H.version || '–')}` : ''),
  };
};
const TABS = ['', 'more', 'errs', 'sw', 'mail']; const tabs = (at) => seg('at', TABS.map((k) => [k, t(`wt.t.${k || 'now'}`)]), at, t('p.watch'));
export async function watch() {
  const at = TABS.includes(S.q.at) ? S.q.at : ''; if (at && !S.q.big) return page(at); const need = [live.loadPulse(), live.loadMid()]; if (!D.at.h30 || Date.now() - D.at.h30 > live.EVERY.slow) need.push(live.loadSlow()); await Promise.all(need);
  if (S.q.big) return { html: wall.wallHtml(), full: 1, on: (m) => wall.wallStart(m), off: wall.wallStop, theme: wall.wallColor };
  if (!D.watch?.ok && !D.h24?.ok) return noData(D.watch || { status: 0 }, t('p.watch')); const p = (c, k) => `<section class="pan ${c}" data-part="${k}"></section>`;
  return { on: (m) => wall.wallStart(m, parts), off: wall.wallStop, theme: wall.wallColor, html: `<div class="wall"><header class="wh"><div class="ws" data-part="state"></div><div class="hr">${tabs('')}<button data-set='{"big":"1"}' class="bigb main">${t('wl.big')}</button></div></header><div class="wl" data-part="need"></div>
  <section class="pan flow2"><canvas class="fc" aria-hidden="true"></canvas><div class="part" data-part="flow"></div></section><section class="pan dial"><canvas class="dc" role="img" aria-label="${esc(t('wl.dial'))}"></canvas><div class="part" data-part="dial"></div></section>
  <div class="col2">${p('gs2', 'gauges')}${p('lat2', 'lat')}</div>${p('req', 'req')}${p('use', 'use')}${p('er', 'err')}${p('up1', 'up')}${p('bk1', 'lanes')}${p('du1', 'due')}</div><p class="foot" data-part="ver"></p>` };
}
/** 现在以外的几页：服务器和备份的细节、报错、总开关、提醒 */
async function page(at) {
  const w = await api('watch'); if (!w.ok) return noData(w, t('p.watch')); const top = head(t('p.watch'), t(`wt.s.${at}`), tabs(at)); if (at === 'errs') return top + errList(w); if (at === 'sw') return top + switches(w);
  if (at === 'mail') return `${top}<div class="grid">${mailBox(w)}${pan(t('ml.log'), table([{ t: t('tb.when'), v: (x) => when(x.ts) }, { t: t('tb.what'), v: (x) => esc(logSay(x)) }], w.log, { none: t('ml.nolog'), nones: t('ml.nolog2'), per: 10 }), { c: 'w6' })}</div>`;
  const [c, h] = await Promise.all([api('copies'), api('trend?span=30d')]); const H = w.health; const kv = (l) => `<dl class="kv">${l.map(([a, b]) => `<div><dt>${a}</dt><dd>${b}</dd></div>`).join('')}</dl>`; const gone = H?.sync.fail;
  const srv = H ? kv([[t('wt.ver'), esc(H.version || '–')], [t('wt.run'), lasts(Date.now() - H.startedAt)], [t('m.mem'), `${num(H.mem.used * 100)}% <small>${t('wt.rss', { s: size(H.mem.rss / 1024) })}</small>`], [t('m.disk'), `${num(H.disk.used * 100, 1)}% <small>${t('m.free', { s: size(H.disk.free / 1024) })}</small>`], [t('sync'), `${H.sync.at ? ago(H.sync.at) : t('sync.none')} <small>${t('wt.sync', { a: num(H.sync.ok), b: num(gone) })}</small>`], [t('wt.last'), H.lastEvent ? when(H.lastEvent) : '–']]) : empty(t('wt.nogame'), t(w.why === 'off' ? 'nodata.off' : w.why === 'old' ? 'nodata.old' : 'nodata.down'));
  const cert = kv(Object.entries(w.certs).map(([host, d]) => [esc(host), d === null ? tag('wait', t('wt.cert0')) : d < 14 ? tag('warn', t('wt.cert', { n: d })) : tag('ok', t('wt.cert', { n: d }))])); const back1 = h.ok ? [...h.back].reverse() : [];
  return `${top}<div class="grid">${pan(t('wt.game'), srv, { c: 'w6' })}${pan(t('wt.certs'), Object.keys(w.certs).length ? cert : empty(t('wt.nocert')), { c: 'w6' })}${pan(t('ln.srv'), table([{ t: t('tb.day'), v: (x) => mdw(x.day) }, { t: t('tb.size'), r: 1, v: (x) => size(x.kb) }], c.ok ? [...c.list].reverse() : [], { key: 'p1', none: t('bk.none') }), { c: 'w6', sub: H ? t('wt.copies', { n: num(H.backups) }) : '' })}${pan(t('ln.home'), table([{ t: t('tb.when'), v: (x) => full(x.ts) }, { t: t('tb.size'), r: 1, v: (x) => size(x.kb) }, { t: t('tb.state'), v: (x) => (x.ok === false ? tag('warn', t('ln.fail')) : tag('ok', t('ln.got'))) }], back1, { key: 'p2', none: t('ln.none'), nones: t('ln.none2') }), { c: 'w6' })}</div>`;
}
const logSay = (x) => (x.k ? (x.k === 'errs' || x.k === 'lock' ? t(`lg.${x.k}`, x.v) : (x.good ? t('fd.good', { s: sayIt(x.k, x.v, x.text) }) : sayIt(x.k, x.v, x.text))) : sayIt('', {}, x.text));

// ---------- 一样一样的走势 ----------
export async function metric() {
  const id = IDS.includes(S.a) ? S.a : 'cpu'; const span = SPANS.includes(S.q.s) ? S.q.s : id === 'disk' ? '30d' : '24h'; const h = await api(`trend?span=${span}`); const top = back('watch', t('p.watch')) + head(t(`m.${id}`), t(`m.${id}.w`), seg('s', SPANS.map((k) => [k, t(`sp.${k}`)]), span, t('f.period'))); if (!h.ok) return top + noData(h);
  const X = live.times(h); const L = X.map((x, i) => ({ x, i, v: h[id][i] })).filter((z) => z.v !== null); const f = fmt(id); const dd = id === 'disk' && span === '30d' ? live.diskDay(h, LIM.disk) : null; const many = id === 'req' || id === 'err'; const mx = L.reduce((a, z) => (z.v > a.v ? z : a), { v: -1 }); const e = mx.v >= 0 ? live.evAt(h, mx.i) : null;
  const n = L.length ? nums([{ l: t('m.now'), v: f(L.at(-1).v), s: full(L.at(-1).x) }, many ? { l: t('m.sum'), v: num(sum(L, (z) => z.v)) } : { l: t('m.avg'), v: f(sum(L, (z) => z.v) / L.length) }, { l: t('m.max'), v: f(mx.v), s: full(mx.x), to: e ? `incident/${e.from}` : undefined }, LIM[id] ? { l: t('m.limit'), v: `${LIM[id]}%`, s: dd ? t('m.disk.go', { d: dd.left }) : '' } : { l: t('m.has'), v: pct(L.length, h.req.length), s: t('m.has2') }]) : '';
  return `${top}<nav class="tabs" aria-label="${t('p.watch')}">${IDS.map((k) => `<a href="${href(`metric/${k}`, { s: span })}"${k === id ? ' aria-current="page"' : ''}>${t(`m.${k}`)}</a>`).join('')}</nav>${n}${pan('', L.length ? line(h, id, { h: 320 }) : empty(t('m.none'), t('m.since', { d: full(h.since) })))}${pan(t('m.nums'), table([{ t: t('tb.when'), v: (z) => (h.step >= DAY ? mdw(z.x) : full(z.x)) }, { t: t(`m.${id}`), r: 1, v: (z) => f(z.v) }], [...L].reverse(), { none: t('m.none') }), { sub: cellOf(h) })}<p class="foot">${t('m.keep')} ${t('m.since', { d: full(h.since) })}</p>`;
}

// ---------- 那次出了什么事 ----------
export async function incident() {
  const from = Number(S.a) || 0; const up = back('watch', t('p.watch')); let h = await api(`trend?from=${from - HR}&to=${from + 2 * HR}`); const e = h.ok && h.ev.find((x) => x.from === from); if (!h.ok) return up + noData(h, t('p.incident')); if (!e) return up + head(t('p.incident')) + pan('', empty(t('in.none'), t('in.none2')));
  const end = e.to || h.now; if (end > from + 1.5 * HR) h = await api(`trend?from=${from - HR}&to=${Math.min(h.now, end + HR / 2)}`); if (!h.ok) return up + noData(h, t('p.incident')); const [w, c, p] = await Promise.all([api('watch'), api('copies'), api('pulse')]); const a = from - HR / 4; const b = end + HR / 4; const k = has(`in.${e.k}`) ? e.k : 'other';
  const T = []; const put = (ts, s, lv = '') => { if (ts >= a && ts <= b) T.push([ts, s, lv]); }; for (const x of h.ev) { const n = has(`in.${x.k}`) ? t(`in.${x.k}`) : x.text; put(x.from, t('in.from', { s: n })); if (x.to) put(x.to, t('in.to', { s: n })); } for (const x of h.back) put(x.ts, x.ok === false ? t('fd.back0') : t('fd.back', { s: size(x.kb) })); for (const x of c.ok ? c.list : []) put(x.ts, t('fd.copy', { s: size(x.kb) })); if (w.ok) for (const x of w.log) if (x.k !== e.k) put(x.ts, logSay(x));
  const who = p.ok ? [...new Set(p.ses.filter((s) => s.a < end && s.b > from).map((s) => p.names[`${s.f}/${s.kid}`]).filter(Boolean))] : []; if (who.length) T.push([Math.max(a, from), t('tp.who', { k: who.join(t('and')) })]); T.sort((x, y) => x[0] - y[0]); const was = e.was; const i0 = Math.floor((from - h.t0) / h.step); const band = [Math.max(0, i0), Math.min(h.req.length - 1, Math.floor((end - h.t0) / h.step))]; const ch = (id) => pan(t(`m.${id}`), line(h, id, { h: 170, go: null, band }), { c: 'w6', sub: cellOf(h) });
  return `${up}${head(t(`in.${k}`), `${full(from)} – ${e.to ? (e.to - from > DAY / 2 ? full(e.to) : hm(e.to)) : t('in.still')} · ${lasts(end - from)}`, e.to ? tag('ok', t('in.ok')) : tag('bad', t('in.open')))}<div class="grid">${pan(t('in.what'), `<p class="lead">${t(`in.${k}.w`)}</p><h3>${t('in.do')}</h3><p>${t(`in.${k}.do`)}</p>${was ? `<h3>${t('in.was')}</h3><p>${t('in.was1', { c: fmt('cpu')(was.cpu === null ? null : was.cpu * 100), m: fmt('mem')(was.mem === null ? null : was.mem * 100), l: fmt('lat')(was.p95) })}</p>` : ''}`, { c: 'w6' })}${pan(t('in.same'), T.length ? `<ol class="tline">${T.map(([ts, s]) => `<li><b>${hm(ts)}</b><span>${esc(s)}</span></li>`).join('')}</ol>` : empty(t('in.same0')), { c: 'w6' })}${['lat', 'mem', 'req', 'cpu'].map(ch).join('')}</div><p class="foot">${t('in.foot')}</p>`;
}
