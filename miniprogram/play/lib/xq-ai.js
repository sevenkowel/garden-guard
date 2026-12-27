// ⚠️ 自动生成：从 public/js 复制过来，不要在这里改。改 public/js 里的原文件，再运行 scripts/sync-core.sh
// 象棋的规则和电脑（12-25，纯计算）：棋盘 90 格，红方大写在下面、黑方小写在上面；K 帅 A 仕 B 相 N 马 R 车 C 炮 P 兵
export const START = 'rnbakabnr/9/1c5c1/p1p1p1p1p/9/9/P1P1P1P1P/1C5C1/9/RNBAKABNR';
export const parse = (s) => s.split('/').flatMap((l) => [...l].flatMap((c) => (c > '0' && c <= '9' ? new Array(Number(c)).fill('') : [c])));
export const red = (p) => p !== '' && p < 'a'; const mine = (p, r) => p !== '' && (p < 'a') === r;
const VAL = { k: 10000, r: 950, c: 470, n: 430, b: 200, a: 200, p: 90 };
const up = (p) => p.toLowerCase(); const N = [[-2, -1, -1, 0], [-2, 1, -1, 0], [2, -1, 1, 0], [2, 1, 1, 0], [-1, -2, 0, -1], [1, -2, 0, -1], [-1, 2, 0, 1], [1, 2, 0, 1]]; const L4 = [[0, 1], [0, -1], [1, 0], [-1, 0]]; const X4 = [[1, 1], [1, -1], [-1, 1], [-1, -1]];
// 一颗子能去哪儿（不管去了以后将会不会被吃）
export function pieceMoves(b, i, out = []) {
  const p = b[i]; const r = red(p); const y = (i / 9) | 0; const x = i % 9; const t = up(p); const add = (Y, X) => { if (Y < 0 || Y > 9 || X < 0 || X > 8) return; const j = Y * 9 + X; if (!mine(b[j], r)) out.push(j); }; const home = (Y) => (r ? Y >= 5 : Y <= 4); const pal = (Y, X) => X >= 3 && X <= 5 && (r ? Y >= 7 : Y <= 2);
  if (t === 'r' || t === 'c') for (const [a, c] of L4) { let Y = y + a; let X = x + c; let jump = false; while (Y >= 0 && Y < 10 && X >= 0 && X < 9) { const q = b[Y * 9 + X]; if (!jump) { if (!q) out.push(Y * 9 + X); else if (t === 'r') { if (!mine(q, r)) out.push(Y * 9 + X); break; } else jump = true; } else if (q) { if (!mine(q, r)) out.push(Y * 9 + X); break; } Y += a; X += c; } }
  else if (t === 'n') { for (const [a, c, e, f] of N) if (y + e >= 0 && y + e < 10 && x + f >= 0 && x + f < 9 && !b[(y + e) * 9 + x + f]) add(y + a, x + c); }
  else if (t === 'b') { for (const [a, c] of X4) if (home(y + a * 2) && x + c * 2 >= 0 && x + c * 2 < 9 && y + a * 2 >= 0 && y + a * 2 < 10 && !b[(y + a) * 9 + x + c]) add(y + a * 2, x + c * 2); }
  else if (t === 'a') { for (const [a, c] of X4) if (pal(y + a, x + c)) add(y + a, x + c); }
  else if (t === 'k') { for (const [a, c] of L4) if (pal(y + a, x + c)) add(y + a, x + c); for (let Y = y + (r ? -1 : 1); Y >= 0 && Y < 10; Y += r ? -1 : 1) { const q = b[Y * 9 + x]; if (q) { if (up(q) === 'k') out.push(Y * 9 + x); break; } } }
  else { const d = r ? -1 : 1; add(y + d, x); if (!home(y)) { add(y, x - 1); add(y, x + 1); } }
  return out;
}
export const kingOf = (b, r) => b.indexOf(r ? 'K' : 'k');
// r 这一方的将正被吃着吗
export function inCheck(b, r) { const k = kingOf(b, r); if (k < 0) return true; for (let i = 0; i < 90; i++) if (b[i] && red(b[i]) !== r && pieceMoves(b, i).includes(k)) return true; return false; }
// 真能走的（走完自己的将不能被吃）
export function legal(b, r, only = -1) { const out = []; for (let i = 0; i < 90; i++) { if (!mine(b[i], r) || (only >= 0 && i !== only)) continue; for (const j of pieceMoves(b, i)) { const q = b[j]; b[j] = b[i]; b[i] = ''; if (!inCheck(b, r)) out.push([i, j]); b[i] = b[j]; b[j] = q; } } return out; }
// 站得好不好：兵过河、马炮往中间、车出来
const pos = (p, i) => { const r = red(p); const y = r ? 9 - ((i / 9) | 0) : (i / 9) | 0; const x = i % 9; const mid = 4 - Math.abs(x - 4); switch (up(p)) { case 'p': return y >= 5 ? 70 + mid * 10 + (y >= 9 ? -50 : y * 3) : 0; case 'n': return mid * 5 + (y === 0 ? -22 : Math.min(y, 7) * 5); case 'r': return (y === 0 ? -8 : 10) + mid * 3; case 'c': return mid * 5 + (y < 3 ? 4 : 0); case 'k': return y ? -30 * y : 8; case 'b': return x === 4 ? 12 : 0; case 'a': return x === 4 ? 10 : 0; default: return 0; } };
const worth = (p, i) => VAL[up(p)] + pos(p, i);
export const evalB = (b) => { let s = 0; for (let i = 0; i < 90; i++) if (b[i]) s += red(b[i]) ? worth(b[i], i) : -worth(b[i], i); return s; };
class Stop extends Error {}
// 五档：1 只看一步还常走神，5 想得最深。返回一个「想一会儿」的东西：think(毫秒) → 想完给出走法，没想完给 null
export const LEVEL = [{ d: 1, slip: 0.45, noise: 160 }, { d: 1, slip: 0.12, noise: 60 }, { d: 2, slip: 0, noise: 30 }, { d: 3, slip: 0, noise: 12 }, { d: 5, slip: 0, noise: 5 }];
export function thinker(b0, r, lv, ban = new Set(), { total = 900, now = Date.now, rnd = Math.random } = {}) {
  const b = b0.slice(); const L = LEVEL[lv - 1]; const roots = legal(b, r); if (!roots.length) return () => ({ move: null }); let score = r ? evalB(b) : -evalB(b); const t0 = now(); let nodes = 0; let used = 0;
  const gen = (rr, cap) => { const l = []; for (let i = 0; i < 90; i++) if (b[i] && red(b[i]) === rr) for (const j of pieceMoves(b, i)) if (!cap || b[j]) l.push([i, j, b[j] ? VAL[up(b[j])] * 10 - VAL[up(b[i])] : 0]); return l.sort((p, q) => q[2] - p[2]); };
  let slice = 1e9; const tick = () => { if (!(++nodes & 255) && used + now() - slice > total) throw new Stop(); };
  const go = (i, j) => { const p = b[i]; const q = b[j]; const g = worth(p, j) - worth(p, i) + (q ? worth(q, j) : 0); b[j] = p; b[i] = ''; return [q, g]; };
  // s：站在走棋这一方看的分
  const quiet = (rr, a, z, s, n) => { tick(); if (s >= z) return s; if (s > a) a = s; if (!n) return a; for (const [i, j] of gen(rr, true)) { if (up(b[j]) === 'k') return 9000; const p = b[i]; const [q, g] = go(i, j); let v; try { v = -quiet(!rr, -z, -a, -(s + g), n - 1); } finally { b[i] = p; b[j] = q; } if (v >= z) return v; if (v > a) a = v; } return a; };
  const dig = (rr, d, a, z, s) => { tick(); if (d <= 0) return quiet(rr, a, z, s, 4); let best = -9500 - d; for (const [i, j] of gen(rr)) { if (up(b[j]) === 'k') return 9000 + d; const p = b[i]; const [q, g] = go(i, j); let v; try { v = -dig(!rr, d - 1, -z, -a, -(s + g)); } finally { b[i] = p; b[j] = q; } if (v > best) best = v; if (v > a) a = v; if (a >= z) break; } return best; };
  let depth = 1; let at = 0; let order = roots.map((m) => ({ m, v: 0 })); let cur = []; let alpha = -1e9; const bump = roots.map(() => (rnd() - 0.5) * L.noise); order.forEach((o, i) => { o.n = bump[i]; });
  const done = () => { const l = order.slice().sort((p, q) => q.v - p.v); const slip = rnd() < L.slip; const pick = slip ? l[Math.floor(rnd() * Math.min(l.length, 8))] : l[0]; return { move: pick.m, v: pick.v, depth, nodes, ms: now() - t0 }; };
  return (ms = 12) => { const s0 = now(); slice = s0; try { do { const o = order[at]; const [i, j] = o.m; const p = b[i]; const [q, g] = go(i, j); let v; try { const key = `${b.join(',')}`; v = q && up(q) === 'k' ? 9999 : -dig(!r, depth - 1, -1e9, -(alpha - o.n), -(score + g)) + o.n - (ban.has(key) ? 400 : 0); } finally { b[i] = p; b[j] = q; } cur.push({ ...o, v }); if (v > alpha) alpha = v; at++; if (at >= order.length) { order = cur.sort((x, y) => y.v - x.v); cur = []; at = 0; alpha = -1e9; if (depth >= L.d || order[0].v > 8000 || roots.length === 1) { used += now() - s0; return done(); } depth++; } } while (now() - s0 < ms); used += now() - s0; return null; } catch (e) { if (!(e instanceof Stop)) throw e; if (cur.length) { const seen = new Set(cur.map((c) => c.m.join())); order = [...cur.sort((x, y) => y.v - x.v), ...order.filter((o) => !seen.has(o.m.join())).map((o) => ({ ...o, v: -1e8 }))]; } return done(); } };
}
