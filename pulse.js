// 大屏要的「这会儿」（2027-01-02，TAI-131）：只在内存里记最近的事，游戏一重启就从头记。后台来要的时候（admin-data.js 的 /pulse）只是抄一份，不翻存档
// 只有种类和数：哪个孩子在用、玩的哪个游戏、刚记了什么。不记孩子写的字、不记网址、不记 IP
const MIN = 60_000; const GAP = 6 * MIN; const DAY = 864e5; // 设备 5 分钟报一次用量，所以 6 分钟内有动静就算还在用
const KIND = { play: 'play', battle: 'play', lesson: 'lesson', task: 'task', sport: 'sport', exercise: 'sport', ...Object.fromEntries('undo reject approve deliver graduate gift pledge plan restday playmore testpack paper whisper mk'.split(' ').map((k) => [k, ''])) }; // 空的是家长做的、或者是孩子写的字，不提；没列的一律写成 save（存了一次）

module.exports = function makePulse(clock = Date.now, modes = {}) {
  const since = clock(); let hits = []; let feed = []; let ses = []; let total = 0; // hits [几点, 毫秒, 是不是存档]；feed 一件事一条；ses 谁从几点用到几点
  const put = (x) => { feed.push(x); if (feed.length > 60) feed = feed.slice(-60); };
  const mode = (m) => { const k = String(m || '').split(':')[0]; return Object.hasOwn(modes, k) ? k : ''; };
  function seen(f, kid, g) {
    const t = clock(); const l = ses.findLast((x) => x.f === f && x.kid === kid); ses = ses.filter((x) => x.b > t - DAY).slice(-300);
    if (l && t - l.b < GAP) { l.b = t; if (g) l.g = g; return; }
    ses.push({ f, kid, a: t, b: t, g }); put({ t, f, kid, k: 'in' });
  }
  const safe = (fn) => (...a) => { try { fn(...a); } catch { /* 少记一次，不许影响回话 */ } };
  return {
    /** 接在收到请求的地方，和 meter.js 的 on 一样 */
    on: safe((req, res) => { const p = String(req.url).split('?')[0]; if (!p.startsWith('/api/') || /^\/api\/(ask|paper)\//.test(p)) return; const t0 = performance.now(); res.on('close', () => { total++; hits.push([clock(), Math.round(performance.now() - t0), p === '/api/sync' ? 1 : 0]); if (hits.length > 200) hits = hits.slice(-120); }); }),
    /** 一次同步里新来的记录。一次带来很多条的（离线很久了）同一种只写一条 */
    sync: safe((f, events) => {
      const now = clock(); const got = new Map();
      for (const e of events) { if (!e || typeof e !== 'object' || !(now - e.ts < 10 * MIN)) continue; const k = Object.hasOwn(KIND, e.type) ? KIND[e.type] : 'save'; if (!k) continue; const kid = String(e.kid || 'k1').slice(0, 16); const g = e.type === 'battle' ? 'battle' : mode(e.mode); got.set(`${kid}|${k}|${g}`, { kid, k, g }); }
      for (const x of got.values()) { seen(f, x.kid, x.g); put({ t: now, f, ...x }); }
    }),
    /** 一批用量：说明这个孩子刚才在用 */
    use: safe((f, b, today) => { for (const [kid, x] of Object.entries(b?.days?.[today] || {})) { const g = Object.entries(x?.g || {}).sort((a, c) => c[1][1] - a[1][1])[0]; seen(f, String(kid).slice(0, 16), g ? mode(g[0]) : ''); } }),
    take() { const t = clock(); return { since, total, hits: hits.filter((x) => t - x[0] < 30_000), feed: [...feed], ses: ses.filter((x) => x.b > t - DAY).map((x) => ({ ...x, on: t - x.b < GAP })) }; },
  };
};
