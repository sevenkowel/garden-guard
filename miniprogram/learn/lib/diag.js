// ⚠️ 自动生成：从 public/js 复制过来，不要在这里改。改 public/js 里的原文件，再运行 scripts/sync-core.sh
// 填数题答错了，看看错在哪一步（2026-12-26 课堂重做）：只认「一个算式」的题，认不出来就说大了还是小了
const digits = (n) => String(n).split('').reverse().map(Number);
const glue = (ds) => Number(ds.reverse().join(''));
// 每一位各算各的（忘了进位 / 忘了退位会得到的数）
const noCarry = (x, y, f) => { const a = digits(x); const b = digits(y); return glue(Array.from({ length: Math.max(a.length, b.length) }, (_, i) => Math.abs(f(a[i] || 0, b[i] || 0)) % 10)); };
const mulNoCarry = (x, d) => glue(digits(x).map((k) => (k * d) % 10));
const NAME = ['个', '十', '百', '千', '万'];
export function diagnose(q, v) {
  const a = Number(q.a); if (!Number.isFinite(v) || !Number.isFinite(a)) return '';
  if (v === a * 10 || v === a * 100 || v * 10 === a || v * 100 === a) return Number.isInteger(a) && Number.isInteger(v) ? '数字对了，0 的个数不对，数一数' : '数字对了，小数点的位置不对';
  const text = String(q.q).replace(/<[^>]+>/g, ' ').replace(/,/g, ''); const m = /(\d+(?:\.\d+)?)\s*([+＋\-－−×÷])\s*(\d+(?:\.\d+)?)/g; const all = []; for (let q; (q = m.exec(text));) all.push(q);
  if (all.length === 1 && !/[（(]/.test(text)) {
    const x = Number(all[0][1]); const y = Number(all[0][3]); const op = { '＋': '+', '－': '-', '−': '-' }[all[0][2]] || all[0][2]; const int = Number.isInteger(x) && Number.isInteger(y);
    const right = { '+': x + y, '-': x - y, '×': x * y, '÷': x / y }[op];
    if (Math.abs(right - a) < 1e-9) {
      if (op !== '+' && v === x + y) return `你算成加法了，这里是「${all[0][2]}」`;
      if (op !== '-' && v === Math.abs(x - y)) return `你算成减法了，这里是「${all[0][2]}」`;
      if (int && op === '+' && v === noCarry(x, y, (p, r) => p + r)) return '哪一位满十了？要往前一位进 1';
      if (int && op === '-' && v === noCarry(x, y, (p, r) => p - r)) return '不够减的那一位，要从前一位借 1 当 10';
      if (int && op === '×' && y > 9) {
        const o = y % 10; const t = Math.floor(y / 10);
        if (v === x * o) return `只乘了 ${o}，还有 ${t * 10} 没乘`;
        if (v === x * t * 10) return `只乘了 ${t * 10}，还有 ${o} 没乘`;
        if (o && v === x * o + x * t) return `${t} 在十位上，是 ${t * 10}，第二行要往左挪一位`;
      }
      if (int && op === '×' && x > 9 && y < 10 && v === mulNoCarry(x, y)) return '像是忘了加进位的数，再算一遍';
      if (int && op === '÷' && Math.abs(v - a) === 1) return `差一点点：${v} × ${y} 是多少？和 ${x} 比一比`;
    }
  }
  if (Number.isInteger(a) && Number.isInteger(v) && String(a).length === String(v).length && String(a).length > 1) {
    const d = digits(a); const e = digits(v); const bad = d.map((k, i) => (k === e[i] ? -1 : i)).filter((i) => i >= 0);
    if (bad.length === 1 && bad[0] < 5) return `只有${NAME[bad[0]]}位不对，别的都对，再看看那一位`;
  }
  return v > a ? '算大了，从头看看哪一步多了' : '算小了，看看是不是漏了一步';
}
