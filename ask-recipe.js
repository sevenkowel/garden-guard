// 拍题讲解的「配方」（2026-12-29，方案第 3 步）：AI 只写一步问什么、什么数、错了怎么提示，不写代码；这里逐条检查，不合格的整份不用
// 配方 { type, a, opts, expr, unit, point, steps: [{ q, type, a, opts, expr, hint, show, pic }], end, similar: [题] }；以后「我的创作」的课程也用这一种
// 能算的都由程序再算一遍（calc）：AI 说的得数和算式对不上，就当它讲错了
const str = (v, n) => String(v ?? '').replace(/[\u0000-\u001f\u007f]+/g, ' ').trim().slice(0, n);

// 只认 + − × ÷ 和括号的算式，算成分数（1÷3 不会丢掉零头）；看不懂的返回 null
function calc(text) {
  const s = String(text ?? '').normalize('NFKC').replace(/[×xX*·]/g, '*').replace(/[÷/:]/g, '/').replace(/[−–—]/g, '-').replace(/\s/g, ''); if (!s || s.length > 80 || /[^\d.+\-*/()]/.test(s)) return null;
  const gcd = (a, b) => { while (b) [a, b] = [b, a % b]; return a; }; const norm = ([a, b]) => { if (b === 0n) throw new Error(); if (b < 0n) { a = -a; b = -b; } const g = gcd(a < 0n ? -a : a, b) || 1n; return [a / g, b / g]; };
  let i = 0;
  const atom = () => { if (s[i] === '-') { i++; const [a, b] = atom(); return [-a, b]; } if (s[i] === '(') { i++; const v = sum(); if (s[i++] !== ')') throw new Error(); return v; } const m = /^(\d{1,9})(?:\.(\d{1,6}))?/.exec(s.slice(i)); if (!m) throw new Error(); i += m[0].length; return norm([BigInt(m[1] + (m[2] || '')), 10n ** BigInt((m[2] || '').length)]); };
  const mul = () => { let v = atom(); while (s[i] === '*' || s[i] === '/') { const op = s[i++]; const w = atom(); v = norm(op === '*' ? [v[0] * w[0], v[1] * w[1]] : [v[0] * w[1], v[1] * w[0]]); } return v; };
  const sum = () => { let v = mul(); while (s[i] === '+' || s[i] === '-') { const op = s[i++]; const w = mul(); v = norm([op === '+' ? v[0] * w[1] + w[0] * v[1] : v[0] * w[1] - w[0] * v[1], v[1] * w[1]]); } return v; };
  try { const v = sum(); return i === s.length ? Number(v[0]) / Number(v[1]) : null; } catch { return null; }
}
const near = (a, b) => Math.abs(a - b) < 1e-6;

// 一道能在手机上做的题；和试卷专练同一种格式
function question(x, { q: qn = 90, opt = 18 } = {}) {
  if (!x || typeof x !== 'object') return null;
  const q = str(x.q, qn); const why = str(x.why, 80); let a = str(x.a, 24); if (!q || !a) return null;
  if (x.type === 'num') { a = a.replace(/,/g, ''); return /^\d{1,8}(\.\d{1,4})?$/.test(a) ? { type: 'num', q, a: Number(a), why } : null; }
  if (x.type === 'tf') { a = /^(对|正确|√|是)/.test(a) ? '对' : /^(错|不|×|否)/.test(a) ? '错' : ''; return a ? { type: 'tf', q, a, opts: ['对', '错'], why } : null; }
  const opts = [...new Set((Array.isArray(x.opts) ? x.opts : []).map((o) => str(o, 24)).filter(Boolean))].slice(0, 4);
  return x.type === 'choice' && opts.length >= 2 && opts.includes(a) && opts.every((o) => o.length <= opt) ? { type: 'choice', q, a, opts, why } : null;
}

// 图只有这几种，由游戏自己画：线段图、一排排的点、钟面、角、长方形、竖式。n 是数，t 是字
const okN = (n, k, top) => n.length === k && n.every((v) => Number.isFinite(v) && v >= 0 && v <= top);
const PICS = {
  bar: (n, t) => n.length >= 1 && n.length <= 5 && okN(n, n.length, 1e6) && n.some((v) => v > 0) && t.length === n.length,
  dots: (n) => okN(n, 2, 12) && n.every((v) => Number.isInteger(v) && v > 0),
  clock: (n) => okN(n, 2, 59) && n.every(Number.isInteger) && n[0] <= 24,
  angle: (n) => okN(n, 1, 180) && n[0] > 0,
  rect: (n, t) => okN(n, 2, 1e5) && n[0] > 0 && n[1] > 0 && t.length === 1,
  vert: (n, t) => okN(n, 2, 999999) && ['+', '-', '×', '÷'].includes(t[0]),
};
const numsIn = (s) => (String(s).normalize('NFKC').match(/\d+(\.\d+)?/g) || []).map(Number);
const tells = (s, a, given) => (typeof a === 'number' ? !given.some((v) => near(v, a)) && numsIn(s).some((v) => near(v, a)) : String(a).length > 1 && String(s).includes(a));

// 返回 { bad: 哪里不对 } 或 { recipe }。raw 是孩子点头认对了的题目
function check(x, raw) {
  const no = (bad) => ({ bad }); if (!x || typeof x !== 'object') return no('没有内容'); const given = numsIn(raw);
  const last = question({ ...x, q: '答案' }); if (!last) return no('答案的格式不对');
  const sum = (o, a, where) => { if (!str(o.expr, 80)) return ''; const v = calc(o.expr); return v === null ? `${where}的算式看不懂` : typeof a === 'number' && !near(v, a) ? `${where}的算式算出来是 ${v}，写的是 ${a}` : ''; };
  const e0 = sum(x, last.a, '答案'); if (e0) return no(e0);
  const list = Array.isArray(x.steps) ? x.steps : []; if (list.length < 2 || list.length > 6) return no('步骤要 2～6 步'); const steps = []; let known = [...given];
  for (const [i, s] of list.entries()) {
    const at = `第 ${i + 1} 步`; const q = question(s, { q: 70 }); if (!q) return no(`${at}的题目格式不对`); const e = sum(s, q.a, at); if (e) return no(e); if (q.type === 'num' && /(几|多少)[^，。？]{0,4}、[^，。？]{0,4}(几|多少)/.test(q.q)) return no(`${at}一次问了两样`);
    const hint = str(s.hint, 70); const show = str(s.show, 100); if (!hint || !show) return no(`${at}没有提示或演示`);
    if (tells(q.q, q.a, known) && q.type !== 'choice') return no(`${at}的问题里就有答案`); if (tells(hint, q.a, known)) return no(`${at}的提示把答案说出来了`);
    if (i < list.length - 1 && typeof last.a === 'number' && q.type === 'num' && !near(q.a, last.a) && tells(q.q + hint, last.a, [...known, q.a])) return no(`${at}提前说了最后的答案`);
    const n = (Array.isArray(s.pic?.n) ? s.pic.n : []).map(Number); const t = (Array.isArray(s.pic?.t) ? s.pic.t : []).map((v) => str(v, 8)); let pic = null;
    if (Object.hasOwn(PICS, s.pic?.k) && PICS[s.pic.k](n, t)) { // 图里带着这一步的答案：线段图把那一段写成「？」，别的图不要了，题照用
      const leak = n.map((v, k) => (typeof q.a === 'number' && near(v, q.a) && !known.some((g) => near(g, v)) ? k : -1)).filter((k) => k >= 0);
      const count = s.pic.k === 'bar' && n.length > 1 && q.a === n.length && !known.some((g) => near(g, q.a)); // 5 段正好答 5：数一数就知道了
      const total = n.reduce((v, w) => v + w, 0); const mixed = s.pic.k === 'bar' && n.length > 1 && ![q.a, last.a, ...known].some((v) => typeof v === 'number' && near(v, total)); // 几段合起来要正好是题里的一个数；「24 盒」和「3 箱」不能画在一条线上
      const early = ['dots', 'rect', 'vert'].includes(s.pic.k) && typeof last.a === 'number' && n.some((v) => near(v, last.a) && !known.some((g) => near(g, v))); // 前几步的图里别露最后的答案
      if (count || mixed || early) pic = null; else if (s.pic.k === 'bar' || s.pic.k === 'clock' || s.pic.k === 'angle' || !leak.length) pic = { k: s.pic.k, n, t, ...(s.pic.k === 'bar' && leak.length ? { hide: leak } : {}) };
    }
    delete q.why; steps.push({ ...q, hint, show, pic }); if (q.type === 'num') known.push(q.a);
  }
  const z = steps.at(-1); if (z.type !== last.type || z.a !== last.a) return no('最后一步的得数和答案对不上');
  return { recipe: { type: last.type, a: last.a, unit: str(x.unit, 8), point: str(x.point, 16) || '没分类', steps, end: str(x.end, 60), similar: (Array.isArray(x.similar) ? x.similar : []).slice(0, 3).filter((s) => { const v = calc(s?.expr); return s?.type !== 'num' || !str(s?.expr, 80) || (v !== null && near(v, Number(s.a))); }).map((s) => question(s)).filter(Boolean) } };
}
module.exports = { calc, question, check, str, PICS };
