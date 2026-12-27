// 本机存储：大的字符串拆成几段存（2026-12-03）
// 微信规定一个键最多存 1MB。全家的记录是一整个 JSON，记录多了会超过去、存不进（开发者工具不拦，手机上会）。
// 超过 CHUNK 的字符串拆成几段：<键>#<代>#<第几段>，原来的键里只留一行「共几段、第几代」。
// 每次写都换一代：新的几段全写完，才把「第几代」改过去，再删旧的 —— 写到一半被关掉，读到的还是上一份完整的。
// 2026-12-12 夜（性能）：只重写变了的段。新记录都加在末尾，通常只有最后一段变了；没变的段沿用原来那一代的键。
// 原来的键里记「当前代:共几段:每段是哪一代」（老格式「代:段数」表示每段都是这一代）。
const CHUNK = 300 * 1024; // 按字数算；中文一个字 3 个字节，300K 字最多 900KB
const HEAD = '\u0001gg-chunks:';
const known = new Map(); // 键 → { gen, n, gens：每段是哪一代, parts：每段的内容（内存里留一份，用来比哪段变了） }

function parseHead(v) {
  const [g, n, list] = v.slice(HEAD.length).split(':');
  const gen = Number(g) || 0; const cnt = Number(n) || 0;
  const gens = list ? list.split('.').map(Number) : Array(cnt).fill(gen);
  return { gen, n: cnt, gens: gens.length === cnt && gens.every(Number.isFinite) ? gens : Array(cnt).fill(gen), parts: null };
}
const partKey = (key, gen, i) => `${key}#${gen}#${i}`;

// 这次打开第一次碰到这个键时，清掉以前没写完留下的段（现在没用到的）
const cleaned = new Set();
function cleanup(key, x) {
  if (cleaned.has(key)) return;
  cleaned.add(key);
  try {
    const used = new Set(x.gens.map((g, i) => partKey(key, g, i)));
    const pre = `${key}#`;
    for (const k of wx.getStorageInfoSync().keys) if (k.startsWith(pre) && !used.has(k)) wx.removeStorageSync(k);
  } catch (e) { /* 清不掉就算了 */ }
}

function info(key) {
  let x = known.get(key);
  if (!x) {
    x = { gen: 0, n: 0, gens: [], parts: null };
    try { const v = wx.getStorageSync(key); if (typeof v === 'string' && v.startsWith(HEAD)) x = parseHead(v); } catch (e) { /* 读不到就当没拆过 */ }
    known.set(key, x);
  }
  cleanup(key, x);
  return x;
}

export function bigGet(key) {
  try {
    const v = wx.getStorageSync(key);
    if (v === '' || v == null) return null;
    if (typeof v !== 'string' || !v.startsWith(HEAD)) return v;
    const h = parseHead(v);
    const parts = [];
    for (let i = 0; i < h.n; i++) { const p = wx.getStorageSync(partKey(key, h.gens[i], i)); if (typeof p !== 'string' || !p) return null; parts.push(p); }
    h.parts = parts;
    known.set(key, h);
    return parts.join('');
  } catch (e) { return null; }
}

export function bigSet(key, val) {
  try {
    const old = info(key);
    if (typeof val !== 'string' || val.length <= CHUNK) {
      wx.setStorageSync(key, val);
      for (let i = 0; i < old.n; i++) wx.removeStorageSync(partKey(key, old.gens[i], i));
      known.set(key, { gen: old.gen, n: 0, gens: [], parts: null });
      return true;
    }
    // 新的一代：不和现在还在用的任何一段同代（不然可能盖掉上一份还在用的段）
    let gen = (old.gen + 1) % 1000;
    while (old.gens.includes(gen)) gen = (gen + 1) % 1000;
    const parts = [];
    for (let at = 0; at < val.length;) {
      let end = Math.min(val.length, at + CHUNK);
      const c = val.charCodeAt(end - 1);
      if (end < val.length && c >= 0xd800 && c <= 0xdbff) end--; // 别把一个表情符号从中间切开
      parts.push(val.slice(at, end));
      at = end;
    }
    const gens = parts.map((p, i) => {
      if (old.parts && i < old.n && old.parts[i] === p) return old.gens[i]; // 没变：沿用
      wx.setStorageSync(partKey(key, gen, i), p);
      return gen;
    });
    wx.setStorageSync(key, `${HEAD}${gen}:${parts.length}:${gens.join('.')}`);
    known.set(key, { gen, n: parts.length, gens, parts });
    for (let i = 0; i < old.n; i++) if (gens[i] !== old.gens[i]) wx.removeStorageSync(partKey(key, old.gens[i], i));
    return true;
  } catch (e) { return false; }
}
