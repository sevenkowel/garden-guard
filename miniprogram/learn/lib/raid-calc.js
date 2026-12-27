// ⚠️ 自动生成：从 public/js 复制过来，不要在这里改。改 public/js 里的原文件，再运行 scripts/sync-core.sh
// 花园行动的算题小工具（12-22 压弹）：看一道题要不要动笔、能不能一眼答、怎么摆竖式、怎么拆成小步、算哪一种题。只算数，不画、不碰别的模块
const nz = (x) => String(x).replace(/\.?0+$/, '').replace('.', '').length || 1; // 去掉末尾的 0 还有几位（20 算一位，120 算两位）
const nz0 = (x) => String(x).replace(/0+$/, '').length || 1;
const OPS = { '+': '+', '−': '−', '-': '−', '×': '×', '÷': '÷' };
const CN = ['零', '一', '两', '三', '四', '五', '六', '七', '八', '九'];
export const fix = (v) => Number(v.toFixed(6)); // 小数加减留下的尾巴去掉
export const calc = (a, op, b) => fix(op === '+' ? a + b : op === '−' ? a - b : op === '×' ? a * b : a / b);

// 「412 × 32 = ？」→ { a, op, b }；带文字的、三个数连着算的都不算
export function exprOf(title) {
  const m = String(title).replace(/\s|,/g, '').match(/^(\d+(?:\.\d+)?)([+\-−×÷])(\d+(?:\.\d+)?)=[？?]?$/); if (!m) return null;
  return { a: Number(m[1]), op: OPS[m[2]], b: Number(m[3]) };
}
// 这一步要不要动笔（两个数都不大、末尾是 0 的算口算）
const hard = ({ a, op, b }) => {
  if (op === '+' || op === '−') return Math.max(nz(a), nz(b)) > 2;
  if (op === '×') return !(nz0(a) <= 1 && nz0(b) <= 1) && !(Math.min(nz0(a), nz0(b)) === 1 && Math.max(nz0(a), nz0(b)) === 2);
  return nz0(b) > 1 || String(a).replace(/0+$/, '').length > 2 || (a >= 100 && nz0(calc(a, op, b)) > 1);
};
// 题里藏着的算式：直接写着的 plain: true；应用题里正好两个数、算出来就是答案的也认得出来（不告诉孩子用哪种算法）
export function workOf(q) {
  if (q.subj !== 'math') return null; const e = exprOf(q.title); if (e) return { ...e, plain: true };
  const ns = String(q.title).match(/\d+(?:\.\d+)?/g) || []; const v = Number(q.a); if (ns.length !== 2 || !Number.isFinite(v)) return null; const [x, y] = ns.map(Number);
  for (const [a, b] of [[x, y], [y, x]]) for (const op of ['+', '−', '×', '÷']) if (b && calc(a, op, b) === v) return { a, op, b, plain: false };
  return null;
}
// 笔算题：自己直接算出来装 2 匣
export const needWork = (q) => { const e = workOf(q); return !!e && q.mode === 'num' && hard(e); };

// 一眼能答：口诀、整十整百、比大小、听音选词、看字选音（应急题只出这种，加上孩子自己练熟的）
export function glance(q) {
  if (!q.subj) return q.mode === 'pick'; const t = String(q.title).replace(/\s/g, ''); const e = q.subj === 'math' ? exprOf(q.title) : null;
  if (e) { const { a, op, b } = e; if (String(a).includes('.') || String(b).includes('.')) return false; if (op === '+' || op === '−') return Math.max(nz0(a), nz0(b)) <= 2 && Math.min(nz0(a), nz0(b)) <= 1; if (op === '×') return nz0(a) <= 1 && nz0(b) <= 1; return nz0(b) <= 1 && String(a).length <= 2; }
  return t.length <= 12 && q.mode === 'pick';
}
// 这是哪一种题：[编号, 孩子看得懂的名字]。同一种连着 3 次又对又快，就升成这个孩子的秒答题
export function typeOf(q, nameOf = () => '') {
  const e = q.subj === 'math' ? exprOf(q.title) : null;
  if (e) { const d = (x) => (String(x).includes('.') ? '小数' : /^[1-9]0+$/.test(String(x)) ? { 2: '整十数', 3: '整百数' }[String(x).length] || '整千数' : `${CN[String(x).length] || '多'}位数`); const [x, y] = [d(e.a), d(e.b)]; const w = { '+': '加', '−': '减', '×': '乘', '÷': '除以' }[e.op]; const one = x === '一位数' && y === '一位数'; const name = one ? { '+': '一位数加法', '−': '一位数减法', '×': '乘法口诀', '÷': '表内除法' }[e.op] : e.op === '÷' && y === '一位数' && x === '两位数' && e.a <= 81 && e.a / e.b <= 9 ? '表内除法' : `${x}${w}${y}`; return [`c${name}`, name]; }
  const n = nameOf(q.item?.unit) || '这个单元'; const k = { spell: q.subj ? '排一排' : '拼写', sent: '连词成句', num: '填数', pick: '选择' }[q.mode]; return [`${q.item?.unit || ''}|${q.mode}`, `${n.replace(/^Unit (\d+) .*/, '第 $1 单元')}${q.subj === 'math' && q.mode === 'num' ? '' : `·${k}`}`];
}
// 每种题的熟练记录：f 又对又快、s 对了但慢、x 错了。连着 3 个 f 就练熟了；练熟以后连错 2 次又退回去
export function learnFast(s, log) {
  const o = s || { n: 0, on: false, x: 0 }; for (const c of log) { if (c === 'f') { o.n++; o.x = 0; if (o.n >= 3) o.on = true; } else { o.n = 0; o.x = c === 'x' ? o.x + 1 : 0; if (o.x >= 2) o.on = false; } } return o;
}
export const QUICK = (low) => (low ? 12000 : 8000); // 几毫秒里答出来算「快」

// ---------- 竖式 ----------
// 返回 { op, w 几列, rows: [{ k, t }] 现成的数字, fill: [{ k, n 几格, end 最右一格在第几列 }] 要填的行, order 填的先后, dot 小数点在哪一列后面 }；摆不成返回 null
//   加、减、乘从右往左填；除法只填商（从左往右），下面留给孩子手写
export function colOf(q) {
  const e = workOf(q); if (!e || q.mode !== 'num') return null; let { a, op, b } = e; const dp = Math.max(...[a, b].map((x) => (String(x).split('.')[1] || '').length));
  if (op === '×' && String(a).length < String(b).length) [a, b] = [b, a]; if (dp && op !== '+' && op !== '−') return null;
  const k = 10 ** dp; const A = String(Math.round(a * k)); const B = String(Math.round(b * k)); const ans = String(Math.round(Number(q.a) * k)); if (Math.max(A.length, B.length, ans.length) > 7) return null;
  if (op === '÷') return { op, a: A, b: B, w: A.length, fill: [{ k: 'q', n: A.length, end: A.length - 1 }], order: Array.from({ length: A.length }, (_, i) => `q,${i}`), last: 'q', dot: 0 };
  const w = Math.max(A.length, B.length, ans.length) + 1; const fill = []; const bz = B.replace(/0+$/, ''); const zero = B.length - bz.length; if (op === '×' && bz.length > 2) return null;
  if (op === '×' && bz.length === 2 && !zero) { fill.push({ k: 'p', n: String(a * Number(bz[1])).length, end: w - 1 }, { k: 'r', n: String(a * Number(bz[0])).length, end: w - 2 }); }
  fill.push({ k: 's', n: op === '−' ? A.length : ans.length, end: w - 1 }); const order = fill.flatMap((f) => Array.from({ length: f.n }, (_, i) => `${f.k},${f.end - i}`));
  return { op, a: A, b: B, w, fill, order, last: 's', dot: dp };
}
// 填好的竖式读出来是几：{ v 答案, gap 中间有没有空着的 }
export function readCol(col, cells) {
  const f = col.fill[col.fill.length - 1]; const l = Array.from({ length: f.n }, (_, i) => cells[`${f.k},${f.end - f.n + 1 + i}`] ?? ''); const s = l.join(''); const gap = /\d/.test(s) && l.slice(l.findIndex((x) => x !== ''), l.length - [...l].reverse().findIndex((x) => x !== '')).includes('') || (col.op !== '÷' && s !== '' && l[l.length - 1] === '');
  return { s: s && col.dot ? `${s.padStart(col.dot + 1, '0').slice(0, -col.dot)}.${s.padStart(col.dot + 1, '0').slice(-col.dot)}` : s, gap };
}
// 竖式里哪一行算错了（第一次答错时的提示）
export function badRow(col, cells) {
  for (const [k, d] of [['p', 0], ['r', 1]]) { const f = col.fill.find((x) => x.k === k); if (!f) continue; const s = Array.from({ length: f.n }, (_, i) => cells[`${k},${f.end - f.n + 1 + i}`] ?? '').join(''); const m = Number(col.b[1 - d]); if (s && Number(s) !== Number(col.a) * m) return d ? `第二行 ${col.a} × ${m} 再算一遍，末尾对着十位写` : `第一行 ${col.a} × ${m} 再算一遍`; }
  return '';
}

// ---------- 拆开算 ----------
// 412 × 32 → 412 × 2、412 × 30、加起来。拆不出两步以上的返回 null
export function stepsOf(q) {
  const e = workOf(q); if (!e?.plain || q.mode !== 'num') return null; const { a, op, b } = e; if (!Number.isInteger(a) || !Number.isInteger(b) || !hard(e) || Number(q.a) !== calc(a, op, b)) return null;
  const S = (x, o, y) => ({ t: `${x} ${o} ${y} = ？`, a: String(calc(x, o, y)) }); const parts = (n) => [...String(n)].map((c, i, l) => Number(c) * 10 ** (l.length - 1 - i)).filter(Boolean); let l = null;
  if (op === '+' || op === '−') { const p = parts(b); let v = a; l = p.map((x) => { const s = S(v, op, x); v = calc(v, op, x); return s; }); }
  else if (op === '×') {
    const z = (n) => /^(\d*[1-9])(0+)$/.exec(String(n)); const [x, y] = nz0(a) >= nz0(b) ? [a, b] : [b, a]; const zy = z(y); const zx = z(x);
    if (nz0(y) > 1) { const [t, u] = [Math.floor(y / 10) * 10, y % 10]; if (y < 100 && u) l = [S(x, '×', u), S(x, '×', t), S(x * t, '+', x * u)]; else if (zy) { const c = Number(zy[1]); if (c < 100) l = [S(x, '×', c % 10), S(x, '×', c - (c % 10)), S(x * (c - (c % 10)), '+', x * (c % 10)), S(x * c, '×', 10 ** zy[2].length)]; } }
    else if (zy || zx) { const c = zy ? Number(zy[1]) : y; const d = zx ? Number(zx[1]) : x; const k = 10 ** ((zy ? zy[2].length : 0) + (zx ? zx[2].length : 0)); l = [S(d, '×', c), S(d * c, '×', k)]; }
    else { const p = parts(x); if (p.length > 1) { const h = p[0]; const r = x - h; l = [S(h, '×', y), S(r, '×', y), S(h * y, '+', r * y)]; } }
  } else if (Number.isInteger(a / b) && b) { const v = a / b; const h = Number(String(v)[0]) * 10 ** (String(v).length - 1); const r = v - h; if (r) l = [S(h * b, '÷', b), S(r * b, '÷', b), S(h, '+', r)]; else if (a % 10 === 0 && v >= 10) l = [S(a / 10, '÷', b), S(v / 10, '×', 10)]; }
  return l && l.length > 1 && l.every((s) => Number(s.a) >= 0) ? l : null;
}
// 答错第一次时说一句提示
export function hintOf(q, pick, col = null, cells = null) {
  if (q.rec?.hint) return q.rec.hint; if (col && cells) { const b = badRow(col, cells); if (b) return b; }
  if (q.mode === 'num') { const v = Number(pick); const a = Number(q.a); const e = workOf(q); if (Number.isFinite(v)) { if (String(pick).length !== String(q.a).length && !String(q.a).includes('.')) return `位数不对，答案是${CN[String(q.a).length] || '多'}位数`; if (e?.op === '+' && v < a) return '算小了一点：满十要向前进 1'; if (e?.op === '−' && v > a) return '算大了一点：借过 1 的那一位要减掉'; if (e?.op === '×') return '再查一遍口诀，别忘了加上进位'; return v > a ? '算出来大了一点，再算一遍' : '算出来小了一点，再算一遍'; } }
  if (q.mode === 'spell') return q.subj ? '顺序还不对，再排一次' : `第一个字母是 ${q.ans[0]}，听一听再拼`; if (q.mode === 'sent') return `第一个词是 ${q.ans[0]}`;
  return pick ? `不是「${String(pick).slice(0, 14)}」，再看看题目` : '再看看题目';
}
