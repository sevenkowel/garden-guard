// ⚠️ 自动生成：从 public/js 复制过来，不要在这里改。改 public/js 里的原文件，再运行 scripts/sync-core.sh
// 阳光银行的规则（12-26，方案 docs/design/2026-12-26-阳光银行方案.md）：小猪（活期）+ 三个花盆（定期）+ 零花钱额度。
// 全部从事件一笔一笔算出来，不存额外的数。不会亏、没有随机；长出来的不算「挣的」（不涨等级）。
// 事件：piggy { amount }（存是正、取是负）、bank { op: 'pick' | 'plant' | 'take' | 'dig' }
//   plant { slot, n, t, r }：n 阳光种 t 天，到期多 r%（利率记在这一笔里，家长后来改了也不影响已经种下的）；take / dig 的 ref 是 plant 那条的编号
export const BANK_FROM = '2026-12-21'; // 这个周一起按天算；之前的按老规矩一周一算（要是周一）
export const SLOTS = 3; export const POT_MIN = 20; export const PIG_KEEP = 7; // 小猪长出来的没人点，最多攒 7 天的
export const TERMS = [[3, 'bank3'], [7, 'bank7'], [14, 'bank14']];
export const MONEY_WEEKS = 4; // 零花钱没换的额度最多攒几周
const day0 = (d) => Date.parse(`${d}T00:00:00Z`); export const days = (a, b) => Math.round((day0(b) - day0(a)) / 864e5);
const plus = (d, n) => new Date(day0(d) + n * 864e5).toISOString().slice(0, 10);
const monday = (d) => plus(d, -((new Date(day0(d)).getUTCDay() + 6) % 7));
const num = (x) => Math.max(0, Math.floor(Number(x) || 0));

export function makeBank(s) {
  const wr = (s.piggyRate ?? 2) / 100; const wc = s.piggyCap ?? 20; const dr = (s.bankDay ?? 1) / 100; const dc = s.bankDayCap ?? 3;
  let bal = 0; let grown = 0; let ready = 0; let cur = ''; let min = 0; let takes = 0; let again = 0;
  const pots = new Map(); const done = new Map();
  const roll = (to) => { // 日子走到 to 这一天（还没处理 to 当天的事）
    if (!cur) { cur = to; if (cur < BANK_FROM) min = 0; return; }
    while (cur < to && cur < BANK_FROM) { const next = plus(monday(cur), 7); if (next > to) { cur = to; return; } const add = Math.min(wc, Math.floor(Math.max(0, min) * wr)); bal += add; grown += add; min = bal; cur = next; }
    const n = cur < to ? days(cur, to) : 0; if (n > 0) { ready = Math.max(ready, Math.min(ready + n * Math.min(dc, Math.floor(Math.max(0, bal) * dr)), dc * PIG_KEEP)); cur = to; } // 存着过一夜就长一天
  };
  // 记一笔，返回 [口袋多了几个（负的是少了）, 写进账本的话, 里面几个是长出来的]；算不进去的（两台设备同时收同一盆）返回 null
  const feed = (e) => {
    roll(e.day);
    if (e.type === 'piggy') {
      const a = Number(e.amount) || 0; const got = a < 0 && e.day >= BANK_FROM ? -Math.min(-a, Math.max(0, bal)) : a;
      bal += got; min = Math.min(min, bal); return got ? [-got, got > 0 ? '存进小猪' : '从小猪拿出来'] : null;
    }
    if (e.op === 'pick') { const n = ready; ready = 0; grown += n; return n ? [n, '小猪长出来的', n] : null; }
    if (e.op === 'plant') { const n = num(e.n); if (!n) return null; const t = Math.min(60, Math.max(1, num(e.t))); pots.set(e.id, { id: e.id, slot: e.slot, n, t, day: e.day, gain: Math.floor((n * Math.min(100, num(e.r))) / 100) }); if (e.again) again++; return [-n, `种下 ${n}，等 ${t} 天`]; }
    const p = pots.get(e.ref); if (!p) return null;
    if (e.op === 'dig') { pots.delete(p.id); return [p.n, '提前挖出来']; }
    if (e.op === 'take' && days(p.day, e.day) >= p.t) { pots.delete(p.id); grown += p.gain; takes++; done.set(p.id, p); return [p.n + p.gain, `收获：种下 ${p.n}，长出 ${p.gain}`, p.gain]; }
    return null;
  };
  const end = (today) => {
    if (cur) roll(today); bal = Math.max(0, bal);
    const list = [...pots.values()].map((p) => { const age = Math.max(0, Math.min(p.t, days(p.day, today))); return { ...p, age, left: p.t - age, ripe: age >= p.t, now: Math.floor((p.gain * age) / p.t) }; });
    const slots = Array(SLOTS).fill(null); const wait = []; // 两台设备同时种了同一个盆：挪到空盆，没有空盆就排队
    for (const p of list) { const i = num(p.slot); if (i < SLOTS && !slots[i]) slots[i] = p; else wait.push(p); }
    for (const p of wait) { const i = slots.indexOf(null); if (i >= 0) slots[i] = p; }
    const locked = list.reduce((a, p) => a + p.n, 0);
    return { balance: bal, interest: grown, ready, tomorrow: Math.min(dc, Math.floor(bal * dr)), slots, locked, total: bal + locked, ripe: list.filter((p) => p.ripe).length, takes, again };
  };
  return { feed, end };
}

// 零花钱这周还能换几元：没换的留到下周，最多攒 MONEY_WEEKS 周的。uses：[[哪天, 几元]]
export function moneyLeft(cap, uses, today) {
  if (!(cap > 0)) return { week: 0, left: 0 };
  const now = monday(today); let w = BANK_FROM < now ? BANK_FROM : now; let left = cap; let week = 0;
  for (;;) { week = uses.reduce((a, [d, y]) => (d >= w && d < plus(w, 7) ? a + y : a), 0); left = Math.max(0, left - week); if (w >= now) break; left = Math.min(cap * MONEY_WEEKS, left + cap); w = plus(w, 7); }
  return { week, left };
}
