// 服务器忙不忙、快不快（2027-01-02，TAI-129）：只在内存里数，一分钟一格，最多留 15 分钟，后台每分钟来看一次（admin-data.js 的 /health → admin/hist.js）
// 只有数：几次、几次没成、快慢落在哪一档。不存网址、不存是谁
const MIN = 60_000; const KEEP = 15;
const STEP = [5, 10, 20, 50, 100, 200, 500, 1000, 2000, 5000, 10_000, Infinity]; // 毫秒，12 档；后台的 hist.js 也有一份，要一样（test-hist.mjs 会比）
const AI = /^\/api\/(ask|paper)\//; // 等 AI 的单独算，不然会把平常的快慢盖住

module.exports = function makeMeter(clock = Date.now) {
  const now = () => Math.floor(clock() / MIN) * MIN; const fresh = (t) => ({ t, n: 0, bad: 0, b: STEP.map(() => 0), max: 0, ai: [0, 0] });
  let list = [fresh(now())]; // { t 这一分钟从几点开始, n 几次, bad 没成几次, b 12 档各几次, max 最慢, ai: [几次, 最慢] }
  function cell() {
    const t = now(); const from = t - KEEP * MIN; if (list.at(-1).t === t) return list.at(-1);
    list = list.filter((x) => x.t >= from && x.t < t); for (let x = Math.max((list.at(-1)?.t ?? from - MIN) + MIN, from); x <= t; x += MIN) list.push(fresh(x)); // 没人来的那几分钟也补上，写 0
    return list.at(-1);
  }
  // ms 是空的：对方没等到就走了，只数次数，不算快慢
  function hit(p, ms, status) {
    if (!p.startsWith('/api/')) return; const c = cell(); c.n++; if (status >= 500) c.bad++; if (ms === null) return; const m = Math.round(ms);
    if (AI.test(p)) { c.ai[0]++; c.ai[1] = Math.max(c.ai[1], m); return; } c.b[STEP.findIndex((x) => m <= x)]++; c.max = Math.max(c.max, m);
  }
  return {
    hit,
    /** 接在收到请求的地方：量不成也不许影响回话 */
    on(req, res) {
      try { const t0 = performance.now(); const p = String(req.url).split('?')[0]; if (!p.startsWith('/api/')) return; res.on('close', () => { try { hit(p, res.writableFinished ? performance.now() - t0 : null, res.writableFinished ? res.statusCode : 0); } catch { /* 少数一次 */ } }); } catch { /* 同上 */ }
    },
    /** 已经过完的每一分钟（没人来的也有，写 0）；正在过的这一分钟不给。看了不会清掉，后台自己记着收到哪一分钟 */
    take() { cell(); return list.slice(0, -1); },
  };
};
module.exports.STEP = STEP;
