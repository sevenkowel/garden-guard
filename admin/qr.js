// 二维码（2026-12-29）：绑定验证码 App 时用。自己算、不连外网：密钥不能发给别人的网站去画图
// 只做用得到的：字节模式、纠错 L、版本 1～10（最多 271 个字节）。toSvg(文字) → 一张 svg
const EC = [7, 10, 15, 20, 26, 18, 20, 24, 30, 18]; // 每一块的纠错字数
const BLOCKS = [1, 1, 1, 1, 1, 2, 2, 2, 2, 4];
const TOTAL = [26, 44, 70, 100, 134, 172, 196, 242, 292, 346]; // 一共几个字（数据 + 纠错）
const ALIGN = [[], [6, 18], [6, 22], [6, 26], [6, 30], [6, 34], [6, 22, 38], [6, 24, 42], [6, 26, 46], [6, 28, 50]];

const EXP = []; const LOG = [];
for (let i = 0, x = 1; i < 255; i++) { EXP[i] = x; LOG[x] = i; x <<= 1; if (x & 256) x ^= 0x11d; }
const mul = (a, b) => (a && b ? EXP[(LOG[a] + LOG[b]) % 255] : 0);
function ecOf(data, n) {
  let gen = [1];
  for (let i = 0; i < n; i++) { const next = Array(gen.length + 1).fill(0); gen.forEach((g, j) => { next[j] ^= g; next[j + 1] ^= mul(g, EXP[i]); }); gen = next; }
  const rem = [...data, ...Array(n).fill(0)];
  for (let i = 0; i < data.length; i++) { const f = rem[i]; if (f) gen.forEach((g, j) => { rem[i + j] ^= mul(g, f); }); }
  return rem.slice(data.length);
}

function codewords(bytes) {
  const v = TOTAL.findIndex((t, i) => bytes.length + (i >= 9 ? 3 : 2) <= t - EC[i] * BLOCKS[i]);
  if (v < 0) throw new Error('字太多，二维码放不下');
  const size = TOTAL[v] - EC[v] * BLOCKS[v]; const bits = [];
  const put = (val, n) => { for (let i = n - 1; i >= 0; i--) bits.push((val >> i) & 1); };
  put(4, 4); put(bytes.length, v >= 9 ? 16 : 8); for (const b of bytes) put(b, 8);
  put(0, Math.min(4, size * 8 - bits.length)); while (bits.length % 8) bits.push(0);
  const data = []; for (let i = 0; i < bits.length; i += 8) data.push(parseInt(bits.slice(i, i + 8).join(''), 2));
  for (let p = 0xec; data.length < size; p ^= 0xec ^ 0x11) data.push(p);
  // 分块：前面的块短、后面的块多一个字，再交错着排
  const nb = BLOCKS[v]; const short = Math.floor(size / nb); const long = size % nb; const blocks = []; let at = 0;
  for (let i = 0; i < nb; i++) { const n = short + (i >= nb - long ? 1 : 0); blocks.push(data.slice(at, at + n)); at += n; }
  const ecs = blocks.map((b) => ecOf(b, EC[v])); const out = [];
  for (let i = 0; i <= short; i++) for (const b of blocks) if (i < b.length) out.push(b[i]);
  for (let i = 0; i < EC[v]; i++) for (const e of ecs) out.push(e[i]);
  return { v: v + 1, words: out };
}

const MASK = [(r, c) => (r + c) % 2, (r) => r % 2, (r, c) => c % 3, (r, c) => (r + c) % 3, (r, c) => (Math.floor(r / 2) + Math.floor(c / 3)) % 2,
  (r, c) => ((r * c) % 2) + ((r * c) % 3), (r, c) => (((r * c) % 2) + ((r * c) % 3)) % 2, (r, c) => (((r + c) % 2) + ((r * c) % 3)) % 2];

function matrix(text) {
  const { v, words } = codewords([...Buffer.from(text, 'utf8')]); const n = 17 + 4 * v;
  const m = Array.from({ length: n }, () => Array(n).fill(0)); const fix = Array.from({ length: n }, () => Array(n).fill(false));
  const set = (r, c, on) => { if (r >= 0 && c >= 0 && r < n && c < n) { m[r][c] = on ? 1 : 0; fix[r][c] = true; } };
  for (let i = 0; i < n; i++) { set(6, i, i % 2 === 0); set(i, 6, i % 2 === 0); }
  for (const [r, c] of [[3, 3], [3, n - 4], [n - 4, 3]]) for (let y = -4; y <= 4; y++) for (let x = -4; x <= 4; x++) { const d = Math.max(Math.abs(y), Math.abs(x)); set(r + y, c + x, d !== 2 && d !== 4); }
  const al = ALIGN[v - 1]; const last = al.length - 1;
  al.forEach((r, i) => al.forEach((c, j) => { if ((!i && !j) || (!i && j === last) || (i === last && !j)) return; for (let y = -2; y <= 2; y++) for (let x = -2; x <= 2; x++) set(r + y, c + x, Math.max(Math.abs(y), Math.abs(x)) !== 1); }));
  if (v >= 7) { let r = v; for (let i = 0; i < 12; i++) r = (r << 1) ^ ((r >> 11) * 0x1f25); const b = (v << 12) | r; for (let i = 0; i < 18; i++) { const on = (b >> i) & 1; const a = n - 11 + (i % 3); const q = Math.floor(i / 3); set(a, q, on); set(q, a, on); } }
  const format = (k) => {
    const d = (1 << 3) | k; let r = d; for (let i = 0; i < 10; i++) r = (r << 1) ^ ((r >> 9) * 0x537); const b = ((d << 10) | r) ^ 0x5412; const g = (i) => (b >> i) & 1;
    for (let i = 0; i <= 5; i++) set(i, 8, g(i)); set(7, 8, g(6)); set(8, 8, g(7)); set(8, 7, g(8)); for (let i = 9; i < 15; i++) set(8, 14 - i, g(i));
    for (let i = 0; i < 8; i++) set(8, n - 1 - i, g(i)); for (let i = 8; i < 15; i++) set(n - 15 + i, 8, g(i)); set(n - 8, 8, 1);
  };
  format(0);
  let i = 0;
  for (let right = n - 1; right >= 1; right -= 2) {
    if (right === 6) right = 5;
    for (let k = 0; k < n; k++) for (let j = 0; j < 2; j++) { const c = right - j; const r = ((right + 1) & 2) === 0 ? n - 1 - k : k; if (!fix[r][c] && i < words.length * 8) { m[r][c] = (words[i >> 3] >> (7 - (i & 7))) & 1; i++; } }
  }
  // 八种花纹里挑最好认的：连着的长条、2×2 的块越少越好，黑白越接近一半越好
  const flip = (k) => { for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) if (!fix[r][c] && MASK[k](r, c) === 0) m[r][c] ^= 1; };
  const cost = () => {
    let s = 0; let dark = 0;
    for (const at of [(a, b) => m[a][b], (a, b) => m[b][a]]) for (let a = 0; a < n; a++) { let run = 1; for (let b = 1; b <= n; b++) { if (b < n && at(a, b) === at(a, b - 1)) run++; else { if (run >= 5) s += run - 2; run = 1; } } }
    for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) { dark += m[r][c]; if (r && c && m[r][c] === m[r - 1][c] && m[r][c] === m[r][c - 1] && m[r][c] === m[r - 1][c - 1]) s += 3; }
    return s + Math.floor(Math.abs(dark / (n * n) - 0.5) * 20) * 10;
  };
  let best = 0; let low = Infinity;
  for (let k = 0; k < 8; k++) { flip(k); format(k); const s = cost(); if (s < low) { low = s; best = k; } flip(k); }
  flip(best); format(best);
  return m;
}

function toSvg(text) {
  const m = matrix(text); const n = m.length + 8; let d = '';
  m.forEach((row, r) => row.forEach((on, c) => { if (on) d += `M${c + 4} ${r + 4}h1v1h-1z`; }));
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${n} ${n}" shape-rendering="crispEdges" role="img" aria-label="二维码"><rect width="${n}" height="${n}" fill="#fff"/><path d="${d}" fill="#000"/></svg>`;
}
module.exports = { matrix, toSvg };
