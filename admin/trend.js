// 走势（2027-01-02，TAI-131）：把监控历史（hist.js）压成页面要画的样子，一条线最多三百来个点。快慢从 12 档重算，不拿两个 95% 去平均
// 没问到的写 null；一格里有一分钟没问到的，页面照样画；整格都没问到的才空着
const { STEP } = require('./hist.js');
const LAG = 75_000; // 一格过完以后，最后一分钟的数要等值班再来问一次才到（一分钟一次）：没收齐的那格先不给，不然末尾会突然掉下去或少一截
const MIN = 60_000; const DAY = 864e5;
const SPAN = { '24h': [DAY, 5 * MIN], '7d': [7 * DAY, 30 * MIN], '30d': [30 * DAY, 120 * MIN], '1y': [365 * DAY, 1440 * MIN] };
const [CPU, TOP, MEM, DISK, N, , , MAX, BAD, SOK, SBAD, ASK, B] = Array.from({ length: 13 }, (_, i) => i + 1);
const p95 = (b, max) => { const n = b.reduce((x, y) => x + y, 0); let c = 0; for (let i = 0; i < b.length; i++) { c += b[i]; if (n && c >= n * 0.95) return Math.min(STEP[i], max); } return null; };
const pct = (x) => (x === null ? null : Math.round(x * 1000) / 10);

/** span：24h / 7d / 30d / 1y；给了 from、to 就按那一段，一格 step 毫秒 */
module.exports = function trend(hist, { span = '24h', from = 0, to = 0, step = 0 } = {}, now = Date.now()) {
  const S = SPAN[span] || SPAN['24h']; const w = step || S[1]; const end = Math.floor(Math.min(to || now, now - LAG) / w) * w + (S[1] === 1440 * MIN ? w - 8 * 60 * MIN : 0); const n = Math.min(400, Math.ceil((from ? end - from : S[0]) / w)); const t0 = end - n * w; // 一天一格的，从北京时间 0 点切
  const H = hist.read(t0, Math.min(now, end)); const C = Array.from({ length: n }, () => null);
  for (const r of [...H.old, ...H.rows]) {
    const i = Math.floor((r[0] - t0) / w); if (i < 0 || i >= n) continue; const c = (C[i] ||= { cpu: 0, ask: 0, top: null, mem: null, disk: null, n: null, max: 0, bad: null, sok: null, sbad: null, b: null });
    if (r[CPU] !== null) { c.cpu += r[CPU] * (r[ASK] || 1); c.ask += r[ASK] || 1; } for (const [k, x] of [['top', TOP], ['mem', MEM], ['disk', DISK], ['max', MAX]]) if (r[x] !== null) c[k] = Math.max(c[k] || 0, r[x]);
    for (const [k, x] of [['n', N], ['bad', BAD], ['sok', SOK], ['sbad', SBAD]]) if (r[x] !== null) c[k] = (c[k] || 0) + r[x]; if (r[B]) c.b = c.b ? c.b.map((x, j) => x + r[B][j]) : [...r[B]];
  }
  const col = (f) => C.map((c) => (c ? f(c) : null));
  return { now, since: H.since, t0, step: w, cpu: col((c) => (c.ask ? pct(c.cpu / c.ask) : null)), top: col((c) => pct(c.top)), mem: col((c) => pct(c.mem)), disk: col((c) => pct(c.disk)), req: col((c) => c.n), lat: col((c) => (c.b ? p95(c.b, c.max) : null)), err: col((c) => c.bad), sok: col((c) => c.sok), sbad: col((c) => c.sbad), ev: H.ev, back: H.back };
};
module.exports.SPAN = SPAN;
