// ⚠️ 自动生成：从 public/js 复制过来，不要在这里改。改 public/js 里的原文件，再运行 scripts/sync-core.sh
// 数独出题（只算数）：先摆满，再一个一个挖，保证只有一种答案。n = 4 / 6 / 9
import { rng } from './kit.js';
export const BOX = { 4: [2, 2], 6: [3, 2], 9: [3, 3] };
export const boxOf = (n, i) => { const [w, h] = BOX[n]; const r = (i / n) | 0; const c = i % n; return ((r / h) | 0) * (n / w) + ((c / w) | 0); };
function count(n, g, max) { const full = (1 << n) - 1; const R = new Array(n).fill(0); const C = new Array(n).fill(0); const B = new Array(n).fill(0); const e = []; for (let i = 0; i < n * n; i++) { const v = g[i]; if (v) { const b = 1 << (v - 1); R[(i / n) | 0] |= b; C[i % n] |= b; B[boxOf(n, i)] |= b; } else e.push(i); } let found = 0; const go = () => { let bi = -1; let bm = 0; let bc = 99; for (let k = 0; k < e.length; k++) { const i = e[k]; if (g[i]) continue; const m = full & ~(R[(i / n) | 0] | C[i % n] | B[boxOf(n, i)]); let c = 0; for (let x = m; x; x &= x - 1) c++; if (c < bc) { bc = c; bi = i; bm = m; if (c < 2) break; } } if (bi < 0) { found++; return; } for (let v = 1; v <= n && found < max; v++) { const b = 1 << (v - 1); if (!(bm & b)) continue; const r = (bi / n) | 0; const c = bi % n; const x = boxOf(n, bi); g[bi] = v; R[r] |= b; C[c] |= b; B[x] |= b; go(); g[bi] = 0; R[r] &= ~b; C[c] &= ~b; B[x] &= ~b; } }; go(); return found; }
export function gen(n, holes, seed) {
  const R = rng(seed); const [w, h] = BOX[n]; const sh = (l) => { for (let i = l.length - 1; i > 0; i--) { const j = Math.floor(R() * (i + 1)); [l[i], l[j]] = [l[j], l[i]]; } return l; }; const seq = (k) => Array.from({ length: k }, (_, i) => i);
  const rows = sh(seq(n / h)).flatMap((b) => sh(seq(h)).map((i) => b * h + i)); const cols = sh(seq(n / w)).flatMap((b) => sh(seq(w)).map((i) => b * w + i)); const num = sh(seq(n)).map((v) => v + 1); const ans = rows.flatMap((r) => cols.map((c) => num[(w * (r % h) + ((r / h) | 0) + c) % n]));
  const q = ans.slice(); let k = holes; for (const i of sh(seq(n * n))) { if (k <= 0) break; const v = q[i]; q[i] = 0; if (count(n, q.slice(), 2) === 1) k--; else q[i] = v; } return { q, ans };
}
