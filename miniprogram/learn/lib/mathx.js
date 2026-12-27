// ⚠️ 自动生成：从 public/js 复制过来，不要在这里改。改 public/js 里的原文件，再运行 scripts/sync-core.sh
// 数学补充（2026-12-03）：口算冲刺的出题器（按年级）+ 三个专项单元（乘法口诀、单位换算、小数口算）
import { ri, pick, choice, num, nearNums, others, dec, match, pickPairs, order } from './util.js';

// ---------- 口算冲刺：一道题只有算式和得数（得数是整数或一位小数），sprint.js 用 ----------
const add = (lo, hi) => { const a = ri(lo, hi); const b = ri(lo, hi); return [`${a} + ${b}`, a + b]; };
const sub = (lo, hi) => { const a = ri(lo + 1, hi); const b = ri(lo, a - 1); return [`${a} − ${b}`, a - b]; }; // 不出 a − a = 0
const mul = (lo = 2, hi = 9) => { const a = ri(lo, hi); const b = ri(2, 9); return [`${a} × ${b}`, a * b]; };
const div = () => { const b = ri(2, 9); const c = ri(2, 9); return [`${b * c} ÷ ${b}`, c]; };
const SPRINT = {
  1: [() => add(1, 10), () => sub(2, 18), () => add(2, 9), () => { const a = ri(11, 18); const b = ri(2, 9); return [`${a} − ${b}`, a - b]; }],
  2: [() => add(10, 49), () => sub(20, 99), () => mul(), () => mul(), () => div()],
  // 三年级：表内乘除 + 两位数加减两位数、几百几十加减（上册口算）+ 整十整百乘除一位数、两位数除以一位数（下册口算）
  3: [() => mul(), () => div(), () => add(11, 99), () => sub(11, 99), () => { const a = ri(11, 60) * 10; const b = ri(11, 39) * 10; return pick([[`${a} + ${b}`, a + b], [`${a + b} − ${b}`, a]]); }, () => { const a = ri(2, 9) * 10 ** ri(1, 2); const b = ri(2, 9); return [`${a} × ${b}`, a * b]; }, () => { const b = ri(2, 9); const c = ri(2, 9) * pick([10, 100]); return [`${b * c} ÷ ${b}`, c]; }, () => { const b = ri(2, 4); const c = ri(1, Math.floor(9 / b)) * 10 + ri(1, Math.floor(9 / b)); return [`${b * c} ÷ ${b}`, c]; }],
  // 四年级：两位数乘一位数、整十数乘除、几百几十加减、25 × 4 这类凑整
  4: [() => { const a = ri(11, 30); const b = ri(2, 9); return [`${a} × ${b}`, a * b]; }, () => { const a = ri(2, 9) * 10; const b = ri(2, 9) * 10; return [`${a} × ${b}`, a * b]; }, () => { const b = ri(2, 9) * 10; const c = ri(2, 9); return [`${b * c} ÷ ${b}`, c]; }, () => { const a = ri(11, 25); const b = ri(2, 9) * 10; return [`${a} × ${b}`, a * b]; }, () => { const a = ri(11, 89) * 10; const b = ri(11, 89) * 10; return pick([[`${a} + ${b}`, a + b], [`${a + b} − ${b}`, a]]); }, () => { const a = pick([25, 125, 50]); const b = pick([4, 8, 2]); return [`${a} × ${b}`, a * b]; }],
  5: [() => { const a = ri(1, 9); const b = ri(1, 9); return [`${a / 10} + ${b / 10}`, dec((a + b) / 10, 1)]; }, () => { const a = ri(11, 99); const b = ri(1, 9); return [`${a / 10} − ${b / 10}`, dec((a - b) / 10, 1)]; }, () => { const a = ri(1, 9); const b = ri(2, 9); return [`${a / 10} × ${b}`, dec((a * b) / 10, 1)]; },
    () => { const a = ri(11, 99); return [`${a / 10} × 10`, a]; }, () => { const b = ri(2, 9); const c = ri(1, 9); return [`${dec((b * c) / 10, 1)} ÷ ${b}`, dec(c / 10, 1)]; }, () => { const a = ri(11, 30); const b = ri(2, 9); return [`${a} × ${b}`, a * b]; }],
};
export function sprintQ(grade) {
  const [q, a] = pick(SPRINT[Math.max(1, Math.min(5, grade))])();
  return { q, a: String(a) };
}

// ---------- 专项单元 ----------
const CN9 = ' 一二三四五六七八九';
const cnNum = (n) => (n < 10 ? CN9[n] : n === 10 ? '一十' : n < 20 ? `十${CN9[n % 10]}` : `${CN9[Math.floor(n / 10)]}十${n % 10 ? CN9[n % 10] : ''}`);
// 口诀：小的数在前，得数不到 10 的加个「得」
const verse = (a, b) => { const [x, y] = a <= b ? [a, b] : [b, a]; const p = x * y; return `${CN9[x]}${CN9[y]}${p < 10 ? '得' : ''}${cnNum(p)}`; };
const KOUJUE = {
  id: '2a8', book: '上', n: 8, name: '乘法口诀大闯关', icon: 'star',
  points: ['乘法口诀一共 45 句，从「一一得一」到「九九八十一」。', '口诀里小的数在前：7 × 3 用「三七二十一」。', '一句口诀能算两道乘法、两道除法：三七二十一 → 3 × 7、7 × 3、21 ÷ 3、21 ÷ 7。'],
  gens: [
    () => { const a = ri(2, 9); const b = ri(2, 9); return num(`${a} × ${b} = ？`, a * b, verse(a, b)); },
    () => { const a = ri(2, 9); const b = ri(2, 9); const v = verse(a, b); const p = cnNum(a * b); return choice(`口诀填空：${v.slice(0, v.length - p.length)}（ ）`, p, nearNums(a * b, 3, 9).filter((x) => x > 0).map(cnNum), v); },
    () => { const a = ri(2, 9); const b = ri(2, 9); return num(`（ ）× ${b} = ${a * b}`, a, verse(a, b)); },
    () => { const a = ri(2, 9); const b = ri(2, 9); return num(`${a * b} ÷ ${a} = ？`, b, `想口诀：${verse(a, b)}`); },
    () => { const a = ri(2, 9); const b = ri(2, 9); return choice(`算 ${Math.max(a, b)} × ${Math.min(a, b)} 用哪句口诀？`, verse(a, b), [verse(a, b === 9 ? 8 : b + 1), verse(a === 2 ? 3 : a - 1, b), verse(a === 9 ? 8 : a + 1, b === 2 ? 3 : b - 1)].filter((x) => x !== verse(a, b)), verse(a, b)); },
    () => { const seen = new Set(); const ps = []; for (let t = 0; ps.length < 4 && t < 40; t++) { const a = ri(2, 9); const b = ri(2, 9); if (seen.has(a * b)) continue; seen.add(a * b); ps.push([`${a} × ${b}`, String(a * b)]); } return match('把算式和得数连起来', ps, '想口诀，算得快'); },
  ],
  bank: [],
};
// 单位换算：[大单位, 小单位, 进率]
const UNITS = [['米', '厘米', 100], ['米', '分米', 10], ['分米', '厘米', 10], ['厘米', '毫米', 10], ['千米', '米', 1000], ['千克', '克', 1000], ['吨', '千克', 1000], ['时', '分', 60], ['分', '秒', 60], ['元', '角', 10], ['角', '分', 10]];
const HUANSUAN = {
  id: '3a9', book: '上', n: 9, name: '单位换算', icon: 'chart',
  points: ['长度：1 千米 = 1000 米，1 米 = 10 分米 = 100 厘米，1 厘米 = 10 毫米。', '质量：1 吨 = 1000 千克，1 千克 = 1000 克。', '时间：1 时 = 60 分，1 分 = 60 秒。', '大单位换小单位：乘进率；小单位换大单位：除以进率。'],
  gens: [
    () => { const [big, small, r] = pick(UNITS); const n = ri(2, 9); return num(`${n} ${big} = （ ）${small}`, n * r, `1 ${big} = ${r} ${small}，${n} × ${r} = ${n * r}`); },
    () => { const [big, small, r] = pick(UNITS); const n = ri(2, 9); return num(`${n * r} ${small} = （ ）${big}`, n, `${r} ${small} = 1 ${big}，${n * r} ÷ ${r} = ${n}`); },
    () => { const [big, small, r] = pick(UNITS); return choice(`1 ${big} = （ ）${small}`, r, [10, 60, 100, 1000].filter((x) => x !== r), `1 ${big} = ${r} ${small}`); },
    () => { const [big, small, r] = pick(UNITS.filter((u) => u[2] >= 60)); const n = ri(1, 5); const m = ri(1, 9) * (r === 60 ? 5 : r / 10); return num(`${n} ${big} ${m} ${small} = （ ）${small}`, n * r + m, `${n} ${big} = ${n * r} ${small}，再加 ${m} ${small}`); },
    () => { const [big, small, r] = pick(UNITS); const n = ri(2, 6); const m = n * r + pick([-1, 1]) * ri(1, 5) * (r >= 100 ? 10 : 1); return choice(`${n} ${big} 和 ${m} ${small}，哪个大？`, m > n * r ? `${m} ${small}` : `${n} ${big}`, [m > n * r ? `${n} ${big}` : `${m} ${small}`, '一样大'], `${n} ${big} = ${n * r} ${small}`); },
    () => match('把相等的连起来', pickPairs(UNITS.map(([big, small, r]) => [`1 ${big}`, `${r} ${small}`])), '记住进率'),
  ],
  bank: [],
};
const XIAOSHU = {
  id: '5a8', book: '上', n: 8, name: '小数口算', icon: 'star',
  points: ['小数加减：小数点对齐，也就是相同数位对齐。', '小数乘整数：先按整数乘，再看因数里一共有几位小数，积就有几位小数。', '乘 10、100：小数点向右移 1 位、2 位；除以 10、100：向左移。'],
  gens: [
    () => { const a = ri(11, 99); const b = ri(11, 99); return num(`${a / 10} + ${b / 10} = ？`, dec((a + b) / 10, 1), '小数点对齐再加'); },
    () => { const a = ri(50, 99); const b = ri(11, 49); return num(`${a / 10} − ${b / 10} = ？`, dec((a - b) / 10, 1), '小数点对齐再减'); },
    () => { const a = ri(11, 49); const b = ri(2, 9); return num(`${a / 10} × ${b} = ？`, dec((a * b) / 10, 1), `先算 ${a} × ${b} = ${a * b}，再点上 1 位小数`); },
    () => { const a = ri(101, 999); const k = pick([10, 100]); return num(`${a / 100} × ${k} = ？`, dec((a / 100) * k, 2), `乘 ${k}，小数点向右移 ${k === 10 ? 1 : 2} 位`); },
    () => { const a = ri(11, 999); const k = pick([10, 100]); return num(`${a} ÷ ${k} = ？`, dec(a / k, 2), `除以 ${k}，小数点向左移 ${k === 10 ? 1 : 2} 位`); },
    () => { const a = ri(2, 9); const b = ri(2, 9); return choice(`0.${a} × 0.${b} = ？`, dec((a * b) / 100, 2), [dec((a * b) / 10, 1), a * b, dec((a * b) / 1000, 3)], '两个因数一共 2 位小数，积也是 2 位小数'); },
    () => { const ds = [...new Set(Array.from({ length: 6 }, () => ri(1, 99) / 10))].slice(0, 4).sort((x, y) => x - y); return ds.length < 3 ? null : order('从小到大排一排', ds.map(String), ds.join(' < '), { sep: ' ' }); },
  ],
  bank: [],
};
XIAOSHU.gens = XIAOSHU.gens.map((f) => () => f() || XIAOSHU.gens[0]());

export const MATHX = [KOUJUE, HUANSUAN, XIAOSHU];
