// ⚠️ 自动生成：从 public/js 复制过来，不要在这里改。改 public/js 里的原文件，再运行 scripts/sync-core.sh
// 数据合并规则：平板和 PC 共用同一份代码，保证两边合并结果完全一致
// - 事件：按 id 取并集（事件只追加、不修改；撤销也是一条新事件）
// - 设置：按字段比较时间戳，各取较新的那个（改密码和改兑换比例不会互相覆盖）
// - 档案：整体取较新的一份，但「加入日期」取最早的
// - 孩子档案（kids）：按孩子 id 各自合并，规则同上

export function emptyState() {
  return { version: 1, profile: null, kids: {}, settings: null, events: [] };
}

export function validEvent(e) {
  return !!e && typeof e === 'object'
    && typeof e.id === 'string' && e.id.length > 0
    && Number.isFinite(e.ts)
    && typeof e.day === 'string' && /^\d{4}-\d\d-\d\d$/.test(e.day)
    && typeof e.type === 'string';
}

function fieldTime(s, key) {
  return (s._at && s._at[key]) || s.updatedAt || 0;
}

function mergeSettings(a, b) {
  if (!a) return b || null;
  if (!b) return a;
  const out = { _at: {} };
  const keys = new Set([...Object.keys(a), ...Object.keys(b)]);
  keys.delete('_at');
  keys.delete('updatedAt');
  for (const k of keys) {
    const ta = k in a ? fieldTime(a, k) : -1;
    const tb = k in b ? fieldTime(b, k) : -1;
    const winner = tb > ta ? b : a;
    out[k] = winner[k];
    out._at[k] = Math.max(ta, tb);
  }
  out.updatedAt = Math.max(a.updatedAt || 0, b.updatedAt || 0);
  return out;
}

export function mergeProfile(a, b) {
  if (!a) return b || null;
  if (!b) return a;
  const winner = (b.updatedAt || 0) > (a.updatedAt || 0) ? b : a;
  const created = [a.createdAt, b.createdAt].filter(Number.isFinite);
  return created.length ? { ...winner, createdAt: Math.min(...created) } : winner;
}

// 对方没带来新记录（增量同步最常见的情况：回来 0 条，或者全是已经有的），而且自己这份本来就排好了、条条都合格：
// 原来那份原样用，不用重建、不用整份重排（12-27，记录上万条时每次同步都省一遍）。
// 只走一遍、不另外记编号，所以「同一个编号在自己这份里出现两次」（不该有）在这里不去重，等下次真有新记录、走下面完整的合并时再去。
function nothingNew(mine, theirs) {
  if (!Array.isArray(mine) || !Array.isArray(theirs)) return false;
  const want = new Set();
  for (const e of theirs) if (validEvent(e)) want.add(e.id);
  let prev = null;
  for (const e of mine) {
    if (!validEvent(e)) return false;
    if (prev && !(prev.ts < e.ts || (prev.ts === e.ts && prev.id < e.id))) return false; // 和下面排序用的是同一个先后
    if (want.size) want.delete(e.id);
    prev = e;
  }
  return want.size === 0;
}

export function mergeState(a, b) {
  a = a || emptyState();
  b = b || emptyState();
  let events;
  if (nothingNew(a.events, b.events || [])) events = a.events;
  else {
    const byId = new Map();
    for (const e of a.events || []) if (validEvent(e)) byId.set(e.id, e);
    for (const e of b.events || []) if (validEvent(e) && !byId.has(e.id)) byId.set(e.id, e);
    events = [...byId.values()].sort((x, y) => x.ts - y.ts || (x.id < y.id ? -1 : 1));
  }
  const kids = {};
  for (const id of new Set([...Object.keys(a.kids || {}), ...Object.keys(b.kids || {})])) {
    kids[id] = mergeProfile(a.kids?.[id], b.kids?.[id]);
  }
  return {
    version: 1,
    profile: mergeProfile(a.profile, b.profile),
    kids,
    settings: mergeSettings(a.settings, b.settings),
    events,
  };
}

// 两份数据是否一样（用来决定要不要写盘 / 刷新界面）
export function sameState(a, b) {
  return a.events.length === b.events.length
    && JSON.stringify(a.profile) === JSON.stringify(b.profile)
    && JSON.stringify(a.kids || {}) === JSON.stringify(b.kids || {})
    && JSON.stringify(a.settings) === JSON.stringify(b.settings);
}
