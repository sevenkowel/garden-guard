// ⚠️ 自动生成：从 public/js 复制过来，不要在这里改。改 public/js 里的原文件，再运行 scripts/sync-core.sh
// 木剑传说的地图：story.js 给每张图写一份说明（空地、路、水、院墙、东西摆哪儿），这里铺成格子。同一份说明每次铺出来都一样
//   格子：# 树墙 / 山石　. 地　= 路　~ 水　% 院墙（只能走门）；摆在上面的东西另外记在 at 里
//   铺完以后检查：哪样东西走不到，就自己挖一条小路接过去（院墙不挖）
import { STORY } from './story.js';

export const S = 46; // 一格多大
const rngOf = (seed) => { let a = (seed * 2654435761) >>> 0; return () => { a = (a + 0x6d2b79f5) >>> 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };
const BUILT = new Map(); export const D4 = [[0, -1], [1, 0], [0, 1], [-1, 0]];
export function mapOf(id) {
  if (BUILT.has(id)) return BUILT.get(id); const d = STORY.maps[id]; const { w, h } = d; let n0 = 0; for (const c of id) n0 = n0 * 31 + c.charCodeAt(0); const rnd = rngOf(d.seed || (n0 % 9973) + 7);
  const g = Array.from({ length: h }, () => Array(w).fill('#')); const inb = (x, y) => x >= 0 && y >= 0 && x < w && y < h; const inner = (x, y) => x > 0 && y > 0 && x < w - 1 && y < h - 1;
  const dig = (x, y, c = '.') => { if (inner(x, y) && g[y][x] !== '%') g[y][x] = c; };
  for (const [cx, cy, rx, ry] of d.c) for (let y = cy - ry; y <= cy + ry; y++) for (let x = cx - rx; x <= cx + rx; x++) if (((x - cx) / (rx + 0.3)) ** 2 + ((y - cy) / (ry + 0.3)) ** 2 < 1 - (rnd() < 0.3 ? 0.18 : 0)) dig(x, y);
  const road = []; for (const l of d.r || []) for (let i = 0; i < l.length - 2; i += 2) { let [x, y, a, b] = l.slice(i, i + 4); for (;;) { road.push([x, y]); if (x === a && y === b) break; if (x !== a) x += Math.sign(a - x); else y += Math.sign(b - y); } }
  const wide = d.wide ?? 1; for (const [x, y] of road) for (let i = -wide; i <= wide; i++) for (let j = -wide; j <= wide; j++) if (inb(x + i, y + j) && g[y + j][x + i] === '#') dig(x + i, y + j);
  for (const [x, y, a, b] of d.p || []) for (let j = y; j < y + b; j++) for (let i = x; i < x + a; i++) dig(i, j, '~');
  for (const [x, y, a, b] of d.f || []) for (let j = y; j < y + b; j++) for (let i = x; i < x + a; i++) if (inb(i, j)) g[j][i] = i === x || j === y || i === x + a - 1 || j === y + b - 1 ? '%' : '.';
  for (const [x, y] of road) if (inb(x, y) && g[y][x] !== '%' && g[y][x] !== '~') g[y][x] = '=';
  // 摆东西
  const obj = d.o.map((o, i) => ({ i, bw: 1, bh: 1, ...o })); const spots = (d.s || []).map(([x, y]) => ({ x, y }));
  for (const o of obj) { for (let j = 0; j < o.bh; j++) for (let i = 0; i < o.bw; i++) if (g[o.y + j][o.x + i] !== '=' || o.bw > 1) g[o.y + j][o.x + i] = '.'; if (o.t !== 'exit' && o.t !== 'gate') { const y = o.y + o.bh; for (let i = 0; i < o.bw; i++) if (g[y]?.[o.x + i] === '#' || g[y]?.[o.x + i] === '~') dig(o.x + i, y); } }
  for (const s of spots) if (g[s.y][s.x] === '#') g[s.y][s.x] = '.';
  const solid = new Map(); for (const o of obj) if (o.t !== 'exit' && o.t !== 'foe') for (let j = 0; j < o.bh; j++) for (let i = 0; i < o.bw; i++) solid.set((o.y + j) * w + o.x + i, o);
  const soft = (x, y) => { const s = solid.get(y * w + x); return !s || s.t === 'gate' || !!s.show; }; // 门会开、有的东西会走开，铺路时当成能过
  const open = (x, y) => inb(x, y) && '.='.includes(g[y][x]) && soft(x, y);
  const flood = () => { const [sx, sy] = d.at; const seen = new Set([sy * w + sx]); const q = [[sx, sy]]; for (let k = 0; k < q.length; k++) for (const [a, b] of D4) { const x = q[k][0] + a; const y = q[k][1] + b; if (open(x, y) && !seen.has(y * w + x)) { seen.add(y * w + x); q.push([x, y]); } } return seen; };
  g[d.at[1]][d.at[0]] = g[d.at[1]][d.at[0]] === '=' ? '=' : '.'; const near = (o) => { const l = []; for (let i = 0; i < (o.bw || 1); i++) l.push([o.x + i, o.y + (o.bh || 1)], [o.x + i, o.y - 1]); for (let j = 0; j < (o.bh || 1); j++) l.push([o.x - 1, o.y + j], [o.x + (o.bw || 1), o.y + j]); return l; };
  const want = [...obj.filter((o) => !o.far), ...spots]; for (let pass = 0; pass < 60; pass++) {
    const seen = flood(); const o = want.find((q) => !(seen.has(q.y * w + q.x) || near(q).some(([x, y]) => inb(x, y) && seen.has(y * w + x)))); if (!o) break;
    // 从它往外找最近的已通地方，弯弯地挖过去
    const from = new Map(); const q = near(o).filter(([x, y]) => inner(x, y) && g[y][x] !== '%' && soft(x, y)); q.forEach(([x, y]) => from.set(y * w + x, null)); let end = null;
    for (let k = 0; k < q.length && !end; k++) { const [x, y] = q[k]; if (seen.has(y * w + x)) { end = [x, y]; break; } for (const [a, b] of D4) { const X = x + a; const Y = y + b; if (inner(X, Y) && !from.has(Y * w + X) && g[Y][X] !== '%' && g[Y][X] !== '~' && soft(X, Y)) { from.set(Y * w + X, [x, y]); q.push([X, Y]); } } }
    if (!end) { console.warn(`木剑传说：${id} 里走不到`, o.id || o.t, o.x, o.y); want.splice(want.indexOf(o), 1); continue; } for (let c = end; c; c = from.get(c[1] * w + c[0])) if (g[c[1]][c[0]] === '#') g[c[1]][c[0]] = '.';
  }
  // 点缀：四周都空着的地方才放挡路的（不会把路堵死），花草随便放
  const deco = new Map(); const busy = new Set(); for (const o of [...obj, ...spots]) for (let j = -1; j <= (o.bh || 1); j++) for (let i = -1; i <= (o.bw || 1); i++) busy.add((o.y + j) * w + o.x + i); busy.add(d.at[1] * w + d.at[0]);
  const free = (x, y) => g[y]?.[x] === '.' && !busy.has(y * w + x) && !deco.has(y * w + x);
  for (let y = 1; y < h - 1; y++) for (let x = 1; x < w - 1; x++) { if (!free(x, y)) continue; const r = rnd(); if (r < 0.055) { let all = true; for (let j = -1; j < 2; j++) for (let i = -1; i < 2; i++) if (!free(x + i, y + j)) all = false; if (all) deco.set(y * w + x, { block: 1, n: Math.floor(rnd() * 9) }); } else if (r > 0.93) deco.set(y * w + x, { n: Math.floor(rnd() * 9) }); }
  const m = { id, d, w, h, g, obj, spots, solid, deco, near, at: (x, y) => (inb(x, y) ? g[y][x] : '#') };
  m.wall = (x, y) => !inb(x, y) || !'.='.includes(g[y][x]) || !!deco.get(y * w + x)?.block; BUILT.set(id, m); return m;
}
export const portOf = (id, ex) => { const m = mapOf(id); const o = m.obj.find((q) => q.id === ex); const p = m.near(o).find(([x, y]) => !m.wall(x, y) && !m.solid.has(y * m.w + x)); return p || m.d.at; };
