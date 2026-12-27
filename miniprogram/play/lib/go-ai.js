// ⚠️ 自动生成：从 public/js 复制过来，不要在这里改。改 public/js 里的原文件，再运行 scripts/sync-core.sh
// 围棋 9 路的规则和电脑（只算数，不碰画面）。1 黑（孩子）、2 白、0 空
//   前两档是吃子棋：先吃到几颗就赢；后三档围地盘，电脑用「随机下完很多盘，看哪一步赢得多」的办法想
export const G = 9; const Z = G * G; const { floor, random, sqrt, log, min, max, abs } = Math;
export const NB = Array.from({ length: Z }, (_, i) => { const x = i % G; const y = floor(i / G); const l = []; if (y) l.push(i - G); if (x < G - 1) l.push(i + 1); if (y < G - 1) l.push(i + G); if (x) l.push(i - 1); return l; });
const DG = Array.from({ length: Z }, (_, i) => { const x = i % G; const y = floor(i / G); const l = []; for (const [a, b] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) if (x + a >= 0 && x + a < G && y + b >= 0 && y + b < G) l.push(i + a + b * G); return l; });
const mark = new Int32Array(Z); let stamp = 0; const stack = new Int32Array(Z);
// 一块棋：有哪些子、有哪些气
export function group(b, i) { const c = b[i]; const s = [i]; const seen = new Set([i]); const libs = new Set(); for (let k = 0; k < s.length; k++) for (const n of NB[s[k]]) { if (!b[n]) libs.add(n); else if (b[n] === c && !seen.has(n)) { seen.add(n); s.push(n); } } return { s, libs: [...libs] }; }
function alive(b, i) { const c = b[i]; stamp++; let n = 0; stack[n++] = i; mark[i] = stamp; while (n) { const p = stack[--n]; const l = NB[p]; for (let k = 0; k < l.length; k++) { const q = l[k]; if (!b[q]) return true; if (b[q] === c && mark[q] !== stamp) { mark[q] = stamp; stack[n++] = q; } } } return false; }
const wipe = (b, i) => { const c = b[i]; let n = 0; let t = 0; stack[n++] = i; b[i] = 0; while (n) { const p = stack[--n]; t++; const l = NB[p]; for (let k = 0; k < l.length; k++) if (b[l[k]] === c) { b[l[k]] = 0; stack[n++] = l[k]; } } return t; };
// 直接在 b 上下一颗：返回吃了几颗，-1 不能下；ko 放在 put.ko
export function put(b, i, c, ko = -1) { if (b[i] || i === ko) return -1; b[i] = c; let cap = 0; let one = -1; const l = NB[i]; for (let k = 0; k < l.length; k++) if (b[l[k]] === 3 - c && !alive(b, l[k])) { const t = wipe(b, l[k]); cap += t; one = t === 1 ? l[k] : -1; } if (!cap && !alive(b, i)) { b[i] = 0; return -1; } put.ko = cap === 1 && one >= 0 && NB[i].every((n) => n === one || b[n] === 3 - c) ? one : -1; return cap; }
export function eye(b, i, c) { const l = NB[i]; for (let k = 0; k < l.length; k++) if (b[l[k]] !== c) return false; let bad = 0; for (const d of DG[i]) if (b[d] === 3 - c) bad++; return bad <= (DG[i].length < 4 ? 0 : 1); }
export function legalAt(b, i, c, ko) { const t = b.slice(); return put(t, i, c, ko) >= 0; }
// 随机下完：谁的地方大。own 有就顺手记每个点最后归谁
function playout(src, c, ko, own) {
  const b = src.slice(); const e = []; for (let i = 0; i < Z; i++) if (!b[i]) e.push(i); let pass = 0; let last = -1;
  for (let t = 0; t < 130 && pass < 2; t++) {
    let done = false;
    if (last >= 0) for (const n of NB[last]) if (b[n] && !done) { const g = group(b, n); if (g.libs.length === 1 && random() < 0.7) { const q = g.libs[0]; const r = put(b, q, c, ko); if (r >= 0) { ko = put.ko; last = q; done = true; } } }
    if (!done) for (let k = 0, s = floor(random() * Z); k < Z; k++) { const i = (s + k * 7) % Z; if (b[i] || eye(b, i, c)) continue; const r = put(b, i, c, ko); if (r < 0) continue; ko = put.ko; last = i; done = true; break; }
    if (done) pass = 0; else { pass++; ko = -1; last = -1; } c = 3 - c;
  }
  let s = 0; for (let i = 0; i < Z; i++) { let v = b[i]; if (!v) { const l = NB[i]; v = b[l[0]]; for (const n of l) if (b[n] !== v) v = 0; } if (v) { s += v === 1 ? 1 : -1; if (own) own[i] += v === 1 ? 1 : -1; } } return s;
}
// 每个点最后多半归谁：-1～1（正的是黑）
export function owner(b, c, n = 80) { const o = new Float32Array(Z); for (let k = 0; k < n; k++) playout(b, k % 2 ? c : 3 - c, -1, o); return [...o].map((v) => v / n); }
export const settled = (o) => o.filter((v) => abs(v) < 0.62).length <= 3;
// 数地盘：死掉的子拿走，空地归围着它的那一家
export function count(b, o) { const own = b.map((v, i) => (v ? ((v === 1 ? o[i] : -o[i]) < -0.35 ? 3 - v : v) : 0)); const dead = b.map((v, i) => (v && own[i] !== v ? 1 : 0)); const live = b.map((v, i) => (dead[i] ? 0 : v)); const seen = new Set(); for (let i = 0; i < Z; i++) { if (live[i] || seen.has(i)) continue; const l = [i]; seen.add(i); const side = new Set(); for (let k = 0; k < l.length; k++) for (const n of NB[l[k]]) { if (live[n]) side.add(live[n]); else if (!seen.has(n)) { seen.add(n); l.push(n); } } const w = side.size === 1 ? [...side][0] : 0; l.forEach((p) => { own[p] = w; }); } return { own, dead, black: own.filter((v) => v === 1).length, white: own.filter((v) => v === 2).length }; }

// 吃子棋：看一两步。mis 是走神的机会
export function eatMove(b, ko, mis) {
  const c = 2; let best = null; for (let i = 0; i < Z; i++) { if (b[i] || eye(b, i, c)) continue; const t = b.slice(); const cap = put(t, i, c, ko); if (cap < 0) continue; const me = group(t, i); let v = random() * 3 - abs((i % G) - 4) * 0.35 - abs(floor(i / G) - 4) * 0.35; v += cap * 60; if (me.libs.length === 1) v -= 45 + me.s.length * 10; else v += min(me.libs.length, 5) * 2; for (const n of NB[i]) { if (t[n] === 1) { const g = group(t, n); v += g.libs.length === 1 ? 18 + g.s.length * 4 : g.libs.length === 2 ? 7 : 2; } if (b[n] === 2) { const g = group(b, n); if (g.libs.length === 1 && me.libs.length > 1) v += 34 + g.s.length * 8; } } if (random() < mis) v -= 40; if (!best || v > best.v) best = { i, v }; }
  return best ? best.i : -1;
}
const CONF = { 3: { n: 70, mis: 0.18 }, 4: { n: 420, mis: 0 }, 5: { n: 1800, mis: 0 } }; const MS = 2000;
// 围地盘：返回一个函数，每次给几毫秒，想好了返回 { i, rate }（i = -1 是不下了）
export function thinker(b, ko, lv, komi) {
  const C = CONF[lv] || CONF[4]; const root = { c: 2, n: 0, w: 0, kids: null, m: -1 }; let done = 0; let spent = 0; const any = b.some((v) => v);
  const moves = (s, c, k) => { const l = []; for (let i = 0; i < Z; i++) { if (s[i] || eye(s, i, c) || !legalAt(s, i, c, k)) continue; const x = i % G; const y = floor(i / G); const edge = min(x, y, G - 1 - x, G - 1 - y); let near = 0; let pri = 0; for (const n of NB[i]) if (s[n]) { near++; const g = group(s, n); if (g.libs.length === 1) pri += 6; else if (g.libs.length === 2) pri += 2; } for (const d of DG[i]) if (s[d]) near++; if (!near && edge === 0) continue; if (!near && any && edge > 3) continue; l.push({ m: i, n: 0, w: 0, kids: null, pri: pri + (near ? 1 : 0) + (edge >= 2 ? 1 : edge ? 0.4 : -1) }); } return l; };
  const run = () => { const s = b.slice(); let k = ko; let c = 2; let node = root; const path = [root]; while (true) { if (!node.kids) { if (node.n < 2 && node !== root) break; node.kids = moves(s, c, k); } if (!node.kids.length) break; let best = null; let bv = -1e9; const L = log(node.n + 1); for (const q of node.kids) { const v = (q.n ? q.w / q.n : 0.55) + 0.55 * sqrt(L / (q.n + 1)) + (0.12 * q.pri) / (q.n + 1); if (v > bv) { bv = v; best = q; } } put(s, best.m, c, k); k = put.ko; c = 3 - c; node = best; path.push(node); if (path.length > 14) break; } const r = playout(s, c, k) - komi; const white = r < 0; path.forEach((q, d) => { q.n++; if (d % 2 === 1 ? white : !white) q.w++; }); };
  return (ms) => { const t0 = Date.now(); while (done < C.n && Date.now() - t0 < ms) { run(); done++; } spent += Date.now() - t0; if (done < C.n && spent < MS) return null; const l = [...(root.kids || [])].sort((p, q) => q.n - p.n); if (!l.length) return { i: -1 }; const p = C.mis && random() < C.mis ? l[min(l.length - 1, 1 + floor(random() * 4))] : l[0]; return { i: p.m, rate: p.w / max(1, p.n), n: done }; };
}
