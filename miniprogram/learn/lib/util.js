// ⚠️ 自动生成：从 public/js 复制过来，不要在这里改。改 public/js 里的原文件，再运行 scripts/sync-core.sh
// 课堂内容共用的小工具（出题器用）。题目格式和 math4.js 一样：
// { q: 题目（可以带简单 HTML）, type: 'num' 填数 / 'choice' 选择 / 'tf' 对错, a: 答案, opts: 选项, why: 一句解析 }
export const ri = (a, b) => a + Math.floor(Math.random() * (b - a + 1));
export const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];
export const shuffle = (arr) => { const a = arr.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
export const choice = (q, a, wrongs, why) => ({ q, type: 'choice', a: String(a), opts: shuffle([...new Set([String(a), ...wrongs.map(String)])].filter((x) => x !== '').slice(0, 4)), why });
export const num = (q, a, why) => ({ q, type: 'num', a: Number(a), why });
export const tf = (q, a, why) => ({ q, type: 'tf', a: a ? '对' : '错', opts: ['对', '错'], why });
export const dec = (x, d = 2) => Math.round(x * 10 ** d) / 10 ** d;
// 从一组里挑几个和答案不一样的当干扰项
export const others = (list, a, n = 3) => shuffle(list.filter((x) => x !== a)).slice(0, n);
// 几个整数里随便凑几个不重复的错答案（离正确答案近一点才像样）
export const nearNums = (a, n = 3, span = 5) => {
  const out = new Set();
  for (let t = 0; out.size < n && t < 50; t++) { const v = a + ri(-span, span); if (v !== a && v >= 0) out.add(v); }
  return [...out];
};
// 一排小图形（数数题）：用 emoji 以外的小圆点 / 方块画，小程序里也能显示
export const dots = (n, cls = '') => `<span class="lq-dots ${cls}">${'<i></i>'.repeat(n)}</span>`;
// 语音按钮：点了放读音（英语）
export const voiceUrl = (text) => `/sprites/voice/en/${String(text).toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_|_$/g, '').slice(0, 60)}.m4a`;
export const sayBtn = (text, label = '听一听') => `<button class="lq-say ${label ? '' : 'lq-only'}" data-say="${voiceUrl(text)}"><i></i>${label}</button>`;
// ---------- 新题型（2026-12-03）：画法和判分在 qx.js ----------
// 排序 / 拼写题：把 parts 按顺序一个个点出来。extra 是混进去的干扰项；sep 是拼起来时中间加什么（英语句子是空格）
export const order = (q, parts, why, { extra = [], sep = '' } = {}) => {
  const all = [...parts, ...extra].map(String);
  let tokens = shuffle(all);
  for (let t = 0; t < 5 && tokens.slice(0, parts.length).join(sep) === parts.join(sep); t++) tokens = shuffle(all); // 别一上来就是排好的
  return { q, type: 'order', tokens, n: parts.length, sep, a: parts.join(sep), why };
};
// 连线配对题：pairs 是 [左, 右]（左右都不能有重复的）；最多点错 1 次算对
export const match = (q, pairs, why) => ({ q, type: 'match', pairs, right: shuffle(pairs.map((p) => String(p[1]))), a: pairs.map(([l, r]) => `${l}—${r}`).join('、'), why });
// 从一组 [左, 右] 里挑 n 对左右都不重复的
export const pickPairs = (list, n = 4) => {
  const out = []; const L = new Set(); const R = new Set();
  for (const [l, r] of shuffle(list)) { if (out.length >= n) break; if (L.has(l) || R.has(r) || L.has(r) || R.has(l)) continue; L.add(l); R.add(r); out.push([l, r]); }
  return out;
};
