// 监控的历史（2027-01-02，TAI-129）：值班每分钟问到的数，5 分钟合成一格存下来。细的留 30 天，更早的合成 4 小时一格留 1 年
//   hist.json 细的、hist-old.json 粗的、hist-log.json 停过几次和备份拉没拉到。都只有数，没有网址、没有 IP、没有孩子
// 一行 = COLS 那几样。没问到的写 null，不写 0；「问到几分钟」不满 5 的，页面要画成灰的
const fs = require('fs');
const path = require('path');

const MIN = 60_000; const FINE = 5 * MIN; const WIDE = 4 * 3600e3; const DAY = 864e5; const KEEP = 30; const YEAR = 366;
const STEP = [5, 10, 20, 50, 100, 200, 500, 1000, 2000, 5000, 10_000, Infinity]; // 快慢的 12 档，和游戏那边 meter.js 一样
const COLS = ['几点', '处理器平均', '处理器最高', '内存', '硬盘', '访问', '一半', '95%', '最慢', '没成', '同步成', '同步没成', '问到几分钟', '12档', 'AI几次', 'AI最慢'];
const [T, CPU, TOP, MEM, DISK, N, HALF, P95, MAX, BAD, SOK, SBAD, ASK, B, AIN, AIMAX] = COLS.map((_, i) => i);
const blank = (t) => [t, null, null, null, null, null, null, null, null, null, null, null, 0, null, null, null];
const r3 = (x) => Math.round(x * 1000) / 1000; const num = (x) => typeof x === 'number' && Number.isFinite(x);
const most = (a, b) => (a === null ? b : b === null ? a : Math.max(a, b)); const sum = (a, b) => (a === null ? b : b === null ? a : a + b);
// 从 12 档估「几成的人在多少毫秒以内」
function within(b, max, part) { const n = b ? b.reduce((x, y) => x + y, 0) : 0; if (!n) return null; let c = 0; for (let i = 0; i < b.length; i++) { c += b[i]; if (c >= n * part) return Math.min(STEP[i], max); } return max; }
const speed = (r) => { r[HALF] = within(r[B], r[MAX], 0.5); r[P95] = within(r[B], r[MAX], 0.95); };
// 把 b 这一行并进 a：次数相加，平均按问到几分钟算，最高取大的，快慢从档位重算（不能拿两个 95% 去平均）
function join(a, b) {
  if (a[CPU] === null) a[CPU] = b[CPU]; else if (b[CPU] !== null) a[CPU] = r3((a[CPU] * a[ASK] + b[CPU] * b[ASK]) / (a[ASK] + b[ASK] || 1));
  for (const i of [TOP, MEM, DISK, MAX, AIMAX]) a[i] = most(a[i], b[i]); for (const i of [N, BAD, SOK, SBAD, AIN, ASK]) a[i] = sum(a[i], b[i]);
  if (b[B]) a[B] = a[B] ? a[B].map((x, i) => x + b[B][i]) : [...b[B]]; speed(a); return a;
}
const isRow = (r) => Array.isArray(r) && r.length === COLS.length && num(r[T]);
const SERVER = /^(down|sync|backup|disk|mem)$/; // 只记服务器自己的事：别的提醒里有家庭名字、网址

module.exports = function makeHist({ dir, clock = Date.now, every = FINE }) {
  const at = (f) => path.join(dir, f); let badNow = 0;
  function load(f, good, empty) {
    let s; try { s = fs.readFileSync(at(f), 'utf8'); } catch (e) { if (e.code === 'ENOENT') return empty; s = ''; }
    try { const o = JSON.parse(s); if (good(o)) return o; } catch { /* 坏了，往下走 */ }
    console.warn(`⚠️ 监控历史 ${f} 读坏了，改名留着，重新开始记`); badNow = clock(); try { fs.renameSync(at(f), at(`${f}.bad`)); } catch { /* 留不下就算了 */ } return empty;
  }
  const put = (f, o) => { fs.writeFileSync(at(`${f}.tmp`), JSON.stringify(o), { mode: 0o600 }); fs.renameSync(at(`${f}.tmp`), at(f)); };
  const S = load('hist.json', (o) => Array.isArray(o?.rows) && o.rows.every(isRow), { v: 1, from: clock(), rows: [] }); // day 哪天清过旧的；seen 访问数收到哪一分钟；asked 最后问到哪一分钟；last 上次的同步总数；bad 哪一刻读坏过
  const O = load('hist-old.json', (o) => Array.isArray(o?.rows) && o.rows.every(isRow) && num(o.upto), { v: 1, upto: 0, rows: [] }); // upto：这一刻以前的细的都合进来了
  const G = load('hist-log.json', (o) => Array.isArray(o?.ev) && Array.isArray(o?.back), { v: 1, ev: [], back: [] });
  if (badNow) S.bad = badNow; let saved = 0;

  // 这一刻所在的那一行；中间空着的补成「没问到」
  function row(t) {
    const c = Math.floor(t / FINE) * FINE; const l = S.rows.at(-1);
    if (!l || c > l[T]) { for (let x = l ? Math.max(l[T] + FINE, c - KEEP * DAY) : c; x <= c; x += FINE) S.rows.push(blank(x)); return S.rows.at(-1); }
    for (let i = S.rows.length - 1; i >= 0 && S.rows[i][T] >= c; i--) if (S.rows[i][T] === c) return S.rows[i]; return null;
  }
  // 细的满 30 天：先合进粗的、写成功，再从细的里拿掉。写到一半断了也不会合两遍（看 upto）
  function tidy(now) {
    const cut = Math.floor((now - KEEP * DAY) / FINE) * FINE; const old = S.rows.filter((r) => r[T] < cut && r[T] >= O.upto);
    for (const r of old) { const t = Math.floor(r[T] / WIDE) * WIDE; if (O.rows.at(-1)?.[T] !== t) O.rows.push(blank(t)); join(O.rows.at(-1), r); }
    O.rows = O.rows.filter((r) => r[T] + WIDE > now - YEAR * DAY); O.upto = Math.max(O.upto, cut); put('hist-old.json', O); S.rows = S.rows.filter((r) => r[T] >= cut);
    G.ev = G.ev.filter((e) => !e.to || e.to > now - YEAR * DAY); G.back = G.back.filter((x) => x.ts > now - YEAR * DAY); put('hist-log.json', G);
  }
  function save(now) { const day = Math.floor((now + 8 * 3600e3) / DAY); if (S.day !== day) { tidy(now); S.day = day; } put('hist.json', S); saved = now; }

  /** 值班问完一次就交过来。h 是游戏服务器回的 health，没问到给 null；open 是现在还没好的事（watch.js 的 S.open） */
  function push(h, open = {}) {
    const now = clock(); const minute = Math.floor(now / MIN) * MIN;
    if ((S.asked || 0) > now + 15 * MIN || S.rows.at(-1)?.[T] > now + 15 * MIN) { S.rows = S.rows.filter((r) => r[T] <= now); O.rows = O.rows.filter((r) => r[T] <= now); O.upto = Math.min(O.upto, Math.floor((now - KEEP * DAY) / FINE) * FINE); G.back = G.back.filter((x) => x.ts <= now); S.asked = 0; S.seen = 0; S.slow = 0; S.last = null; S.day = 0; } // 钟以前走快了，刚拨回来
    const r = row(now); let log = false;
    for (const m of Array.isArray(h?.meter) ? h.meter : []) { // 每一分钟只收一次；没问到的那几分钟，游戏那边还留着的也补上
      if (!num(m?.t) || m.t <= (S.seen || 0) || m.t > now || m.t < now - 20 * MIN || !Array.isArray(m.b) || m.b.length !== STEP.length) continue; S.seen = m.t; const x = m.t < S.rows[0][T] ? null : row(m.t); if (!x) continue; // 开始记以前的不要
      const add = blank(0); add[N] = m.n; add[BAD] = m.bad; add[MAX] = m.max; add[B] = m.b; [add[AIN], add[AIMAX]] = m.ai; join(x, add);
    }
    if (h && r && minute > (S.asked || 0)) {
      S.asked = minute; const one = blank(0); one[ASK] = 1; if (h.cpu?.n > 0) one[CPU] = one[TOP] = r3(h.cpu.load / h.cpu.n); if (num(h.mem?.used)) one[MEM] = r3(h.mem.used); if (num(h.disk?.used)) one[DISK] = r3(h.disk.used);
      // 同步给的是开机到现在的总数：减掉上次的。重启过就从 0 数；隔太久没问到的不补，免得一格里冒出一大截
      if (h.sync) { const l = S.last; const near = l && now - l.at < 15 * MIN; const same = l?.boot === h.startedAt; one[SOK] = near ? Math.max(0, h.sync.ok - (same ? l.ok : 0)) : null; one[SBAD] = near ? Math.max(0, h.sync.fail - (same ? l.bad : 0)) : null; S.last = { at: now, boot: h.startedAt, ok: h.sync.ok, bad: h.sync.fail }; }
      join(r, one);
    }
    // 停了、不对劲：什么时候开始、什么时候好、那时候各项多少
    const was = () => { const x = S.rows.findLast((y) => y[ASK] > 0); return x ? { cpu: x[TOP], mem: x[MEM], disk: x[DISK], n: x[N], p95: x[P95], max: x[MAX] } : null; }; const going = (k) => G.ev.find((e) => e.k === k && !e.to);
    for (const [k, o] of Object.entries(open)) if (SERVER.test(k) && !going(k)) { G.ev.push({ k, text: String(o.text).slice(0, 80), from: o.from || o.since, to: 0, was: was() }); log = true; }
    for (const e of G.ev) if (!e.to && e.k !== 'slow' && !open[e.k]) { e.to = now; log = true; }
    // 慢：刚过完的一格里，至少 10 次、95% 那条线过了 1 秒。只记下来，不发邮件
    const d = S.rows.at(-2); if (d && d[T] > (S.slow || 0) && now >= d[T] + FINE) { S.slow = d[T]; const n = d[B] ? d[B].reduce((x, y) => x + y, 0) : 0; const e = going('slow'); const slow = n >= 10 && d[P95] > 1000; if (slow && !e) { G.ev.push({ k: 'slow', text: '回得慢', from: d[T], to: 0, was: { cpu: d[TOP], mem: d[MEM], disk: d[DISK], n: d[N], p95: d[P95], max: d[MAX] } }); log = true; } else if (!slow && e && d[ASK] > 0) { e.to = d[T]; log = true; } }
    // 主人的电脑把备份拉回去了没有（deploy/pull-backup.sh 报的）
    const top = G.back.at(-1)?.ts || 0; for (const x of Array.isArray(h?.told) ? h.told : []) if (num(x?.ts) && x.ts > top) { G.back.push({ ts: x.ts, kb: x.kb, ok: x.ok }); log = true; }
    if (G.ev.length > 2000) G.ev = G.ev.slice(-2000); if (log) put('hist-log.json', G); if (now - saved >= every - 5000 || now < saved) save(now);
  }
  return {
    push,
    /** 放进「要处理」的：读坏了说一天 */
    warn: () => (clock() - (S.bad || 0) < 20 * 3600e3 ? [['hist', '监控历史的文件读坏了，坏的那份改名留着，已经重新开始记']] : []),
    /** 从几点到几点（毫秒）。正在过的这一格不给。rows 是 5 分钟一行，old 是 4 小时一行（更早的）；中间没有的行也是没记到 */
    read(from, to) {
      const now = clock(); to = num(to) ? to : now; from = num(from) ? from : to - DAY; const pick = (l, w) => l.filter((r) => r[T] + w > from && r[T] < to);
      return { since: S.from, from, to, cols: COLS, steps: STEP.slice(0, -1), rows: pick(S.rows, FINE).filter((r) => r[T] >= O.upto && r[T] + FINE <= now), old: pick(O.rows, WIDE), ev: G.ev.filter((e) => e.from < to && (e.to || now) >= from), back: G.back.filter((x) => x.ts >= from && x.ts < to) };
    },
  };
};
module.exports.STEP = STEP;
