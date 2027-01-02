// 监控页和大屏的数据（2027-01-02，TAI-131）。全是真的：没问到的是 null，页面写「那时还没开始记」，不补线
// 多久问一次（写在方案里，改了两边一起改）：「这会儿」5 秒，24 小时走势和值班 60 秒，30 天走势、备份、费用、孩子名单 10 分钟（监控页选了「7 天」时，7 天走势也是 10 分钟）。页面藏起来就全停，回来马上补一次
import { api, sum, iso, t, srv, lasts, game, num, size } from './core.js';
import { kidsOf, sayIt } from './home.js';
export const HR = 36e5; export const DAY = 864e5; export const EVERY = { pulse: 5e3, mid: 60e3, slow: 600e3 }; const LATE = 6500; // 访问晚 6.5 秒再演：攒够一次问来的，才能照原来的间隔放
export const D = { at: {}, off: 0 }; // pulse watch h24 h30 copies ai over；off：服务器的钟比这台电脑快多少；H：最后一次问到的服务器样子，停了也留着；lost / back：这一页从什么时候问不到、什么时候又问到了
const get = async (k, p) => { const r = await api(p); if (r.ok || !D[k]?.ok) D[k] = r; D.at[k] = r.ok ? Date.now() : D.at[k] || 0; D[`${k}Bad`] = r.ok ? '' : r.status === 0 ? 'net' : r.why || 'down'; if (k === 'watch' && r.ok && r.health) D.H = r.health; return r; }; // 一时没问到，留着上次的，只记一笔
export const now = () => Date.now() + D.off;
export const loadPulse = async () => { const r = await api('pulse'); D.pulseBad = r.ok ? '' : r.status === 0 ? 'net' : r.why || 'down'; if (r.ok) { D.pulse = r; D.off = Math.abs(r.now - Date.now()) > 1500 ? r.now - Date.now() : 0; if (D.lost) { D.lost = 0; D.back = now(); } } else D.lost ||= now(); return r; };
export const loadMid = () => Promise.all([get('watch', 'watch'), get('h24', 'trend?span=24h')]); export const loadSlow = () => Promise.all([get('h30', 'trend?span=30d'), get('copies', 'copies'), get('ai', 'ai'), get('over', 'overview'), ...(D.want === '7d' ? [get('h7', 'trend?span=7d')] : [])]); /** 监控页的走势看哪一段：24 小时、30 天本来就在问，7 天的选了才问 */ export const SPANS = ['24h', '7d', '30d']; export const spanOf = (s) => (SPANS.includes(s) ? s : '24h'); export const trendOf = (s) => { const h = { '24h': D.h24, '7d': D.h7, '30d': D.h30 }[spanOf(s)]; return h?.ok ? h : null; }; export const want = (s) => { D.want = s; return s === '7d' && Date.now() - (D.at.h7 || 0) > EVERY.slow ? get('h7', 'trend?span=7d') : null; };

// ---------- 小算法 ----------
export const last = (l) => l?.findLast((x) => x !== null) ?? null; const quant = (l, q) => l[Math.min(l.length - 1, Math.floor(l.length * q))];
/** 响应图画多高：平常那一段要看得出起伏，偶尔冲得很高的另外标 */
export function capOf(lat) { const v = lat.filter((x) => x !== null).sort((a, b) => a - b); const hi0 = Math.max(40, (quant(v, 0.9) || 0) * 1.7); const hi = [40, 60, 80, 100, 150, 200, 300, 400, 600, 800, 1000, 1500, 2000, 5000].find((x) => x >= hi0) || 10000; return { lo: 0, hi, norm: v.length >= 24 ? [quant(v, 0.1), quant(v, 0.9)] : null, min: v[0] ?? null, max: v.at(-1) ?? null, a: quant(v, 0.05), b: quant(v, 0.95) }; }
export const times = (h) => h.req.map((_, i) => h.t0 + i * h.step);
/** 这一格有没有出事：慢了、停了 */
export const evAt = (h, i, k) => h.ev.find((e) => (k ? e.k === k : e.k === 'down' || e.k === 'slow') && e.from < h.t0 + (i + 1) * h.step && (e.to || h.now) > h.t0 + i * h.step);
/** 硬盘照现在的涨法哪天到线。不够 3 天、没在涨，就不猜 */
export function diskDay(h, lim = 85) { if (!h?.ok) return null; const p = h.disk.map((v, i) => [h.t0 + i * h.step, v]).filter((x) => x[1] !== null); if (p.length < 2) return null; const a = p[0]; const b = p.at(-1); const d = (b[0] - a[0]) / DAY; const slope = (b[1] - a[1]) / d; if (d < 3 || slope < 0.02 || b[1] >= lim) return null; const left = Math.round((lim - b[1]) / slope); return left > 400 ? null : { left, at: b[0] + left * DAY, slope }; }

// ---------- 这一刻 ----------
/** 把问来的几份拼成页面要画的。只算数，不碰画面 */
export function model() {
  const n = now(); const w = D.watch?.ok ? D.watch : null; const h = D.h24?.ok ? D.h24 : null; const p = D.pulse?.ok ? D.pulse : null; const live = p && !D.pulseBad; const kids = D.over?.ok ? kidsOf(D.over) : [];
  const col = new Map(kids.map((k) => [k.key, k])); const who = (f, kid) => { const key = `${f}/${kid}`; const k = col.get(key); return { key, name: k?.name || p?.names?.[key] || t('kid'), c: k?.c || 'out' }; };
  const ses = (p?.ses || []).map((s) => ({ ...s, ...who(s.f, s.kid) })); const on = live ? [...new Map(ses.filter((s) => s.on).map((s) => [s.key, s])).values()] : [];
  const downNow = w?.open.find((o) => o.id === 'down'); const downAt = downNow ? downNow.from || downNow.since : D.lost || n; let ev = h?.ev || []; const slowNow = ev.find((e) => e.k === 'slow' && !e.to); const H = w?.health || D.H || null; /* 5 秒一次的那样问得到，就是好了：值班一分钟才看一次，不等它 */ const st = D.pulseBad === 'net' || (!live && D.watchBad === 'net') ? 'net' : D.pulseBad === 'down' || (!live && downNow) ? 'down' : !w ? 'net' : slowNow ? 'slow' : !on.length && new Date(n).getHours() < 6 ? 'quiet' : 'ok';
  if (live) ev = ev.map((e) => (e.k === 'down' && !e.to ? { ...e, to: Math.max(e.from, D.back || p.startedAt || n) } : e)); else if (st === 'down' && !ev.some((e) => e.k === 'down' && !e.to)) ev = [...ev, { k: 'down', from: downAt, to: 0, soon: !downNow }]; // 走势里的记录晚几分钟才有，先照眼前的写
  const names = D.watch?.names || {}; const inc = ev.filter((e) => e.k === 'down' || e.k === 'slow').sort((a, b) => b.from - a.from)[0] || null;
  const M = { now: n, st, old: D.pulseBad === 'old', w, h, p, H, kids, who, ses, on, names, inc, slowNow, downAt: st === 'down' ? downAt : 0, ev, cap: h ? capOf(h.lat) : capOf([]), cpu: live ? Math.round(p.cpu * 100) : h ? Math.round(last(h.cpu) ?? 0) : null, mem: live ? Math.round(p.mem * 100) : H ? Math.round(H.mem.used * 100) : h ? last(h.mem) : null, disk: H?.disk ? Math.round(H.disk.used * 1000) / 10 : h ? last(h.disk) : null };
  M.reqs = h ? sum(h.req, (x) => x || 0) : 0; M.saves = h ? sum(h.sok, (x) => x || 0) : 0; M.errs = h ? sum(h.err, (x) => x || 0) : 0; M.top = h ? Math.max(1, ...h.req.map((x) => x || 0)) : 1; M.end = h ? h.t0 + h.req.length * h.step : n; M.feed = feed(M); return M;
}
export const gameOf = game; const IC = { play: 'save', lesson: 'save', task: 'save', sport: 'save', save: 'save', in: 'in' };
function feed(M) {
  const L = []; const put = (at, c, s, k) => { if (at && at <= M.now + 1000) L.push({ at, c, t: s, k }); }; const g = (x) => (x.g ? game(x.g, M.names) : '');
  for (const x of M.p?.feed || []) { const k = M.who(x.f, x.kid); put(x.t, IC[x.k] || 'save', t(x.g ? `fd.${x.k}.g` : `fd.${x.k}`, { k: k.name, g: g(x) }), k.c); }
  for (const s of M.ses) if (!s.on) put(s.b, 'out', s.b - s.a > 12e4 ? t('fd.out', { k: s.name, t: lasts(s.b - s.a) }) : t('fd.out0', { k: s.name }), s.c);
  for (const x of M.w?.log || []) { const s = x.k && x.k !== 'errs' && x.k !== 'lock' ? sayIt(x.k, x.v, x.text) : x.k ? t(`lg.${x.k}`, x.v) : srv(x.text); put(x.ts, x.good ? 'ok' : x.k === 'down' ? 'bad' : 'warn', x.good ? t('fd.good', { s }) : s); }
  for (const x of D.copies?.list || []) put(x.ts, 'bak', t('fd.copy', { s: size(x.kb) })); for (const x of D.h30?.back || []) put(x.ts, x.ok !== false ? 'bak' : 'warn', x.ok !== false ? t('fd.back', { s: size(x.kb) }) : t('fd.back0'));
  if (M.w?.at) put(M.w.at, M.w.down ? 'bad' : 'ok', t(M.w.down ? 'fd.check0' : 'fd.check')); return L.sort((a, b) => b.at - a.at).slice(0, 40);
}
/** 90 天在线：一天一格 [日期, 问到几次, 问了几次]，没记的那天是 null */
export function uptime(n = 90) { const up = D.watch?.up || {}; const L = Array.from({ length: n }, (_, i) => iso(now() - (n - 1 - i) * DAY)).map((d) => ({ d, v: up[d] || null })); const ok = sum(L, (x) => x.v?.[0] || 0); const all = sum(L, (x) => x.v?.[1] || 0); return { L, all, miss: all - ok, bad: L.filter((x) => x.v && x.v[0] < x.v[1]).length, pct: all ? (ok / all) * 100 : null, days: L.filter((x) => x.v).length }; }
export const upPct = (p) => (p === null ? '–' : `${num(p === 100 ? 100 : Math.min(99.99, Math.floor(p * 100) / 100), p === 100 ? 0 : 2)}%`); // 停过的不许进位成 100%
/** 30 天：同步、服务器上的备份、拉到电脑的。每格 [样子, 粗字, 细字]：'' 好的，pt 有几次没成，no 没拉到，wt 还没到时候，z 那天没有新的，na 还没开始记 */
export function lanes(n = 30) {
  const h = D.h30?.ok ? D.h30 : null; const days = Array.from({ length: n }, (_, i) => iso(now() - (n - 1 - i) * DAY)); const today = days.at(-1); const S = {}; if (h) h.sok.forEach((v, i) => { if (v === null && h.sbad[i] === null) return; const x = (S[iso(h.t0 + i * h.step)] ||= [0, 0]); x[0] += v || 0; x[1] += h.sbad[i] || 0; });
  /* 今天的从 24 小时那份里加：30 天那份几个小时才添一格 */ const h24 = D.h24?.ok ? D.h24 : null; let td = null; if (h24) h24.sok.forEach((v, i) => { if (iso(h24.t0 + i * h24.step) !== today || (v === null && h24.sbad[i] === null)) return; td ||= [0, 0]; td[0] += v || 0; td[1] += h24.sbad[i] || 0; }); if (td && td[0] + td[1] >= (S[today] ? S[today][0] + S[today][1] : 0)) S[today] = td;
  const C = Object.fromEntries((D.copies?.list || []).map((x) => [x.day, x])); const B = {}; for (const x of h?.back || []) { const d = iso(x.ts); if (!B[d] || B[d].ok === false) B[d] = x; } const c0 = Object.keys(C).sort()[0]; const b0 = Object.keys(B).sort()[0]; const na = ['na', '–', t('ln.na')];
  return { days, sync: days.map((d) => { const x = S[d]; return !x ? (d === today && h ? ['wt', '…', t('ln.soon')] : na) : x[1] ? ['pt', num(x[0]), t('ln.some', { n: num(x[1]) })] : x[0] ? ['', num(x[0]), t('ln.ok')] : ['z', '0', t(d === today ? 'ln.zero0' : 'ln.zero')]; }), copy: days.map((d) => (C[d] ? ['', size(C[d].kb), t('ln.saved')] : !c0 || d < c0 ? na : d === today ? ['wt', '…', t('ln.wait')] : ['z', '–', t('ln.nonew')])), home: days.map((d) => (B[d] ? (B[d].ok !== false ? ['', size(B[d].kb), t('ln.got')] : ['no', '✕', t('ln.fail')]) : !b0 || d < b0 ? na : d === today ? ['wt', '…', t('ln.wait')] : ['no', '✕', t('ln.off')])) };
}
/** 快到期的：服务器域名（费用页填的）、证书、别的家庭。日子近的在前 */
export function dues() { const L = []; for (const x of D.ai?.ok ? D.ai.fixed : []) if (x.due) L.push({ n: srv(x.name), d: Math.round((Date.parse(x.due) - Date.parse(iso(now()))) / DAY), to: 'cost?at=fix' }); const c = Object.values(D.watch?.certs || {}).filter((x) => x !== null); if (c.length) L.push({ n: t('du.cert'), d: Math.min(...c), to: 'watch' }); for (const f of D.over?.ok ? D.over.families : []) if (f.until && !f.off) L.push({ n: f.name, d: f.left, to: 'family?at=fam' }); return L.sort((a, b) => a.d - b.d); }

// ---------- 一直开着：按点去问，新来的访问排队演 ----------
/** on(哪几样变了)。回来的 stop 一叫全停 */
export function run(on) {
  const Q = { hits: [], seen: 0, ms: [] }; let dead = false; const tm = {}; let first = true;
  const take = (r) => { if (!r.ok) return; const n = now(); for (const [ts, ms, save] of r.hits) { if (ts <= Q.seen) continue; const at = first ? ts + LATE - 2500 : ts + LATE; if (at > n - 2e4) Q.hits.push({ at, ms, save: !!save, ts, leg: Math.max(1000, Math.min(7000, 900 + ms * 2.5)) }); } if (r.hits.length) Q.seen = Math.max(Q.seen, r.hits.at(-1)[0]); first = false; };
  const loop = (k, f, ms) => { const go = async () => { clearTimeout(tm[k]); tm[k] = 0; if (dead || document.hidden) return; const bad = D.pulseBad; const r = await f(); if (dead) return; if (k === 'pulse') { take(r); if (bad && !D.pulseBad) { P.mid(); if (D.h30Bad || D.copiesBad || D.aiBad || D.overBad || Date.now() - (D.at.h30 || 0) > EVERY.slow) P.slow(); } } /* 又通了：别的也马上补问，不等下一分钟 */ on(k); clearTimeout(tm[k]); if (!document.hidden) tm[k] = setTimeout(go, k === 'pulse' && D.pulseBad === 'old' ? EVERY.mid : ms); }; return go; };
  const P = { pulse: loop('pulse', loadPulse, EVERY.pulse), mid: loop('mid', loadMid, EVERY.mid), slow: loop('slow', loadSlow, EVERY.slow) };
  const vis = () => { if (document.hidden) { for (const k of Object.keys(tm)) clearTimeout(tm[k]); } else { Q.hits = []; first = true; P.pulse(); P.mid(); if (Date.now() - (D.at.h30 || 0) > EVERY.slow) P.slow(); else tm.slow = setTimeout(P.slow, EVERY.slow); } }; document.addEventListener('visibilitychange', vis);
  if (D.pulse?.ok) take(D.pulse); tm.pulse = setTimeout(P.pulse, EVERY.pulse); tm.mid = setTimeout(P.mid, EVERY.mid); tm.slow = setTimeout(P.slow, EVERY.slow);
  return { Q, stop() { dead = true; for (const k of Object.keys(tm)) clearTimeout(tm[k]); document.removeEventListener('visibilitychange', vis); } };
}
