// ⚠️ 自动生成：从 public/js 复制过来，不要在这里改。改 public/js 里的原文件，再运行 scripts/sync-core.sh
// 万象进化的新大招：规则（12-27，用户：「大招一定要打子弹吗？换个颜色不算新的」）。一条线一种玩法，不发子弹；画面在 ultart.js
//   魔豆参天（豆豆）：巨藤从脚下盘着长出去，把怪卷到半空，再一起摔下来，主角站在豆茎顶上
//   银河漩涡（星星）：头顶开一个银河，把怪转着圈吸进去，越吸越小，最后炸成烟花
//   一刀两断（刀剑）：全场定住，人化成一道光从一只只怪身上穿过去，收刀那一下一起裂开
//   g.mega = { k, t 过了几秒, T 一共几秒, x, y 从哪儿放的, lock 这会儿主角走不走得动, still 怪定住没 }；怪身上临时用 z 离地多高、sc 缩到多小、by 被谁抓着
const { min, max, abs, sin, cos, atan2, sqrt } = Math; const cl = (u) => max(0, min(1, u)); const io = (u) => { u = cl(u); return u * u * (3 - 2 * u); };
export const MEGA = { pea: 'vine', star: 'galaxy', blade: 'cut' };
const free = (m) => { m.z = 0; m.sc = 1; m.by = null; };
export function startMega(l, g, A) { // A：core.js 里的 { hurt, ev, d 一下多疼, area, last }
  const k = MEGA[l]; const M = { k, t: 0, x: g.x, y: g.y, d: A.d, R: 0, tick: 0, mk: g.hero.mk || '', hz: 0 }; const on = (m, r = 0) => abs(m.x - g.x) < g.vw / 2 + r && abs(m.y - g.y) < g.vh / 2 + r && m.hp > 0 && !m.under;
  if (k === 'vine') { M.R = 205 * min(1.35, A.area); M.hold = 1.75 + 0.5 * (A.last - 1); M.T = M.hold + 1; M.lock = true; }
  if (k === 'galaxy') { let sx = 0; let sy = 0; let n = 0; for (const m of g.mobs) if (on(m)) { sx += m.x - g.x; sy += m.y - g.y; n++; } M.x = g.x + max(-70, min(70, n ? sx / n : 0)); M.y = g.y - 105 + max(-30, min(30, n ? sy / n : 0)); M.R = 340 * min(1.3, A.area); M.hold = 2 + 0.5 * (A.last - 1); M.T = M.hold + 1.15; }
  if (k === 'cut') { // 一只接一只，挑离得近、又别挨太近的穿过去
    const l0 = g.mobs.filter((m) => on(m, -14)); const pts = [[g.x, g.y]]; while (pts.length < 10) { const [x, y] = pts[pts.length - 1]; let b = null; let bd = 1e9; for (const m of l0) { if (pts.some(([a, c]) => (a - m.x) ** 2 + (c - m.y) ** 2 < 2600)) continue; const d = (m.x - x) ** 2 + (m.y - y) ** 2; const q = abs(sqrt(d) - 150); if (q < bd) { bd = q; b = m; } } if (!b) break; pts.push([b.x, b.y]); }
    while (pts.length < 5) { const a = pts.length * 2.5; pts.push([g.x + cos(a) * 120, g.y + sin(a) * 110]); } pts.push([g.x, g.y]); M.pts = pts; M.hop = 0.095; M.go = 0.28; M.hold = M.go + (pts.length - 1) * M.hop + 0.42; M.T = M.hold + 0.8; M.lock = true; M.still = true; }
  g.safe = max(g.safe, M.T + 0.3); g.mega = M; A.ev('mega', { k }); return M;
}
export function endMega(g) { for (const m of g.mobs) if (m.by) free(m); g.mega = null; }
export function stepMega(g, dt, A) {
  const M = g.mega; if (!M) return; const t0 = M.t; M.t += dt; const { t } = M; const at = (q) => t0 < q && t >= q; const beat = (M.tick -= dt) <= 0; if (beat) M.tick = 0.3;
  if (M.k === 'vine') {
    const reach = M.R * io((t - 0.25) / 0.85); const down = cl((t - M.hold) / 0.15); M.hz = 74 * io((t - 0.1) / 0.75) * (1 - down * down); if (t > M.hold + 0.15) M.lock = false;
    if (at(0.25)) A.ev('quake', { n: 4 });
    if (t < M.hold + 0.15) for (const m of g.mobs) { if (m.hp <= 0 || m.under) continue; const q = sqrt((m.x - M.x) ** 2 + (m.y - M.y) ** 2); if (m.big) { if (beat && t > 0.4 && q < reach + m.r) A.hurt(m, M.d * 6, 0, 0, { push: 0, sure: true }); m.slowT = max(m.slowT, 0.4); continue; } if (!m.by) { if (q > reach || t > M.hold - 0.3) continue; m.by = M; m.gt = t; m.kx = m.ky = 0; } m.nap = g.t + 0.12; m.z = (40 + (m.id % 5) * 10) * io((t - m.gt) / 0.45) * (1 - down * down) + sin(t * 5 + m.id) * 2 * (1 - down); }
    if (at(M.hold + 0.15)) { A.ev('quake', { n: 12, slam: 1 }); for (const m of g.mobs.slice()) if (m.by === M) { free(m); A.hurt(m, M.d * 13, m.x - M.x, m.y - M.y, { push: 200, sure: true }); } else if (m.big && (m.x - M.x) ** 2 + (m.y - M.y) ** 2 < (M.R + m.r) ** 2) A.hurt(m, M.d * 22, 0, 0, { push: 0, sure: true }); }
  } else if (M.k === 'galaxy') {
    M.open = io(t / 0.5) * (1 - io((t - M.hold + 0.2) / 0.2));
    if (t < M.hold) for (const m of g.mobs) { if (m.hp <= 0 || m.under) continue; const dx = m.x - M.x; const dy = (m.y - M.y) * 1.25; const q = sqrt(dx * dx + dy * dy) || 1; if (m.big) { if (q < M.R) { if (beat) A.hurt(m, M.d * 3.4, 0, 0, { push: 0, sure: true }); if (!m.D.boss) { m.x -= (dx / q) * 50 * dt; m.y -= (dy / q) * 40 * dt; } } continue; } if (!m.by) { if (q > M.R * io((t - 0.15) / 0.7)) continue; m.by = M; m.gt = t; } m.nap = g.t + 0.12; m.kx = m.ky = 0; const u = t - m.gt; const a = atan2(dy, dx) + dt * (1.5 + 170 / (q + 24)); const last = M.hold - t < 0.22; const r = max(last ? 3 : 12 + (m.id % 6) * 7, q - dt * (last ? 420 : 50 + 210 * u)); m.x = M.x + cos(a) * r; m.y = M.y + (sin(a) * r) / 1.25; m.sc = max(last ? 0.12 : 0.42, min(1, r / 105)); m.z = 14 * io(u / 0.4); }
    if (at(M.hold)) { A.ev('quake', { n: 12, bang: 1 }); for (const m of g.mobs.slice()) if (m.by === M) { free(m); const a = m.id * 2.4; A.hurt(m, M.d * 13, cos(a), sin(a), { push: 620, sure: true }); } else if (m.big && (m.x - M.x) ** 2 + (m.y - M.y) ** 2 < M.R * M.R) A.hurt(m, M.d * 8, 0, 0, { push: 0, sure: true }); }
  } else if (M.k === 'cut') {
    const n = M.pts.length - 1; const u = (t - M.go) / M.hop; M.i = max(-1, min(n, Math.floor(u))); if (Math.floor((t0 - M.go) / M.hop) !== Math.floor(u) && u >= 0 && u < n) A.ev('zip'); const i = max(0, min(n - 1, M.i)); const v = io(u - i); M.hx = M.pts[i][0] + (M.pts[i + 1][0] - M.pts[i][0]) * v; M.hy = M.pts[i][1] + (M.pts[i + 1][1] - M.pts[i][1]) * v;
    if (at(M.hold)) { M.still = M.lock = false; const list = g.mobs.filter((m) => m.hp > 0 && !m.under && abs(m.x - g.x) < g.vw / 2 + 10 && abs(m.y - g.y) < g.vh / 2 + 20); const cut = []; for (const m of list) { const o = { D: m.D, x: m.x, y: m.y, f: m.f, big: m.big, a: (m.id % 2 ? 1 : -1) * (0.35 + (m.id % 3) * 0.16) }; A.hurt(m, M.d * (m.big ? 24 : 15), 0, 0, { push: 0, sure: true }); if (m.hp <= 0 && !m.big && cut.length < 26) cut.push(o); } M.cut = cut; A.ev('quake', { n: 9, slice: 1 }); }
  }
  if (t >= M.T) endMega(g);
}
