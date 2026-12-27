// ⚠️ 自动生成：从 public/js 复制过来，不要在这里改。改 public/js 里的原文件，再运行 scripts/sync-core.sh
// 泡泡射手（12-25）：手指按住瞄准，松开发射；三个以上同色连着就碎，断开的整串掉下来
import { rng, W, soft } from './kit.js';
const { min, max, abs, floor, round, hypot, atan2, sin, cos, PI, sqrt } = Math; const D = 43; const RH = D * 0.866; const R0 = D / 2; const COL = 9;
const CC = ['#f0503c', '#ffc928', '#3f9df5', '#57b83a', '#a35be0', '#ff8a2a']; const OLD = ['fire_pea', 'star', 'ice_pea', 'pea', 'dragon', 'sunflower'];
const cells = (r) => (r % 2 ? COL - 1 : COL);
export function make(K, lv, { easy = false } = {}) {
  const R = rng(lv * 77 + 5); const kinds = min(6, 3 + floor((lv + 1) / 4)); const rows = min(9, 4 + floor(lv / 4)); const g = []; // g[r][c] = 颜色
  for (let r = 0; r < rows; r++) { const row = []; g.push(row); for (let c = 0; c < cells(r); c++) row.push((() => { if (r && R() < 0.62) { const near = [g[r - 1][c], g[r - 1][c - 1], row[c - 1]].filter((v) => v != null); if (near.length) return near[floor(R() * near.length)]; } return floor(R() * kinds); })()); }
  // 按关卡挖出不同的形状
  // 第 31 关起的十种新形状：竖条、空心、倒三角、两座塔、折线、相框、斜条、大叉、参差、小洞
  if (lv > 30) { const f = [(r, c) => c % 3 === 1, (r, c, x) => abs(x) + abs(r - 4) < 2.3, (r, c, x) => abs(x) + r * 0.55 > 5, (r, c, x) => abs(x) < 1.3, (r, c) => (c + floor(r / 2) * 2) % 4 === 0, (r, c, x) => r > 1 && r < rows - 2 && abs(x) < 2.6, (r, c) => (c + r) % 4 === 3, (r, c, x) => abs(abs(x) - abs(r - 4) * 0.8) > 1.6, (r, c) => r > 3 + ((c * 7 + lv) % 6), () => R() < 0.14][lv % 10]; for (let r = 1; r < rows; r++) for (let c = 0; c < cells(r); c++) if (f(r, c, c + (r % 2 ? 0.5 : 0) - 4)) g[r][c] = null;
    const on = new Set(); const q = g[0].map((_, c) => [0, c]); while (q.length) { const [r, c] = q.pop(); const k = `${r},${c}`; if (on.has(k) || g[r]?.[c] == null) continue; on.add(k); const o = r % 2 ? 0 : -1; q.push([r, c - 1], [r, c + 1], [r - 1, c + o], [r - 1, c + o + 1], [r + 1, c + o], [r + 1, c + o + 1]); } g.forEach((l, r) => l.forEach((_, c) => { if (!on.has(`${r},${c}`)) l[c] = null; })); }
  else if (lv > 3) for (let r = 1; r < rows; r++) for (let c = 0; c < cells(r); c++) { const x = c + (r % 2 ? 0.5 : 0) - 4; if ([abs(x) < r * 0.35, (c + r) % 5 === 0, abs(abs(x) - 2) < 0.6 && r > 1, abs(x) > 4.6 - r * 0.4][lv % 4]) g[r][c] = null; }
  const total = g.flat().filter((v) => v != null).length; const top = () => K.y0 + 12 + drop * RH; let drop = 0; let shots = 0; let miss = 0; let fly = null; let ang = -PI / 2; let aim = false; const falls = []; let score = 0; let doneT = 0; let kick = 0; const every = easy ? 9 : max(5, 8 - floor(lv / 8));
  const xy = (r, c) => [7 + R0 + c * D + (r % 2 ? R0 : 0), top() + R0 + r * RH]; const gun = () => [W / 2, K.H - 96]; const line = () => gun()[1] - 66;
  const alive = () => { const s = new Set(g.flat().filter((v) => v != null)); return s.size ? [...s] : [0]; }; const next = () => { const a = alive(); return a[floor(Math.random() * a.length)]; }; let cur = next(); let nxt = next();
  const near = (r, c) => { const o = r % 2 ? 0 : -1; return [[r, c - 1], [r, c + 1], [r - 1, c + o], [r - 1, c + o + 1], [r + 1, c + o], [r + 1, c + o + 1]].filter(([a, b]) => a >= 0 && b >= 0 && b < cells(a)); };
  const group = (r, c, same) => { const s = new Set([`${r},${c}`]); const q = [[r, c]]; const v = g[r][c]; while (q.length) { const [a, b] = q.pop(); for (const [x, y] of near(a, b)) { const k = `${x},${y}`; if (!s.has(k) && g[x]?.[y] != null && (!same || g[x][y] === v)) { s.add(k); q.push([x, y]); } } } return s; };
  const land = (f) => {
    let bestR = null; let bd = 1e9; for (let r = 0; r < g.length + 1; r++) for (let c = 0; c < cells(r); c++) { if (g[r]?.[c] != null) continue; if (r && !near(r, c).some(([a, b]) => g[a]?.[b] != null)) continue; const [x, y] = xy(r, c); const d = hypot(x - f.x, y - f.y); if (d < bd) { bd = d; bestR = [r, c]; } }
    const [r, c] = bestR || [0, 0]; while (g.length <= r) g.push(new Array(cells(g.length)).fill(null)); g[r][c] = f.v; K.sfx.tap(); const s = group(r, c, true);
    if (s.size >= 3) { for (const k of s) { const [a, b] = k.split(',').map(Number); const [x, y] = xy(a, b); g[a][b] = null; K.fx({ i: '/sprites/battle/fx_impact.webp', x, y, s: 44, T: 260 }); } const hold = new Set(); for (let b = 0; b < cells(0); b++) if (g[0]?.[b] != null && !hold.has(`0,${b}`)) for (const k of group(0, b)) hold.add(k); let n = 0; g.forEach((l, a) => l.forEach((v, b) => { if (v != null && !hold.has(`${a},${b}`)) { const [x, y] = xy(a, b); falls.push({ x, y, v, vy: -60 - Math.random() * 80, vx: (Math.random() - 0.5) * 90 }); l[b] = null; n++; } })); score += s.size * 10 + n * 20; K.sfx.pop(); if (n) K.sfx.coin(); if (s.size + n >= 8) K.num('太棒了', W / 2, line() - 120, '#ffe27a', 30); K.shake(n ? 4 : 2); } else { miss++; }
    while (g.length && g[g.length - 1].every((v) => v == null)) g.pop(); shots++; if (!g.length) { doneT = 700; return; } if (miss >= every) { miss = 0; drop++; K.shake(5); K.say('泡泡往下压了一排'); } if (!alive().includes(cur)) cur = next(); if (!alive().includes(nxt)) nxt = next(); if (top() + (g.length - 1) * RH + D > line()) { doneT = -600; }
  };
  const fire = () => { if (fly || doneT) return; const [x, y] = gun(); fly = { x: x + cos(ang) * 34, y: y + sin(ang) * 34, vx: cos(ang) * 820, vy: sin(ang) * 820, v: cur }; cur = nxt; nxt = next(); kick = 140; K.sfx.shoot(); };
  const ball = (v, x, y, s = D, a = 1) => { if (K.cell('bubble_set', v, 6, 1, x, y, s, { a })) return; const { ctx } = K; ctx.globalAlpha = a; ctx.beginPath(); ctx.arc(x, y, s / 2 - 1, 0, 6.29); ctx.fillStyle = CC[v]; ctx.fill(); ctx.lineWidth = 2; ctx.strokeStyle = 'rgba(70,30,10,.55)'; ctx.stroke(); ctx.globalAlpha = a * 0.92; K.pic(`/sprites/plants/${OLD[v]}.webp`, x, y + 1, s * 0.82); ctx.globalAlpha = a * 0.55; ctx.beginPath(); ctx.ellipse(x - s * 0.18, y - s * 0.24, s * 0.15, s * 0.09, -0.6, 0, 6.29); ctx.fillStyle = '#fff'; ctx.fill(); ctx.globalAlpha = 1; };
  const turn = (x, y) => { const [a, b] = gun(); const t = atan2(min(-14, y - b), x - a); ang = max(-PI + 0.16, min(-0.16, t)); };
  return {
    now: () => score, dbg: { g, fire, set(a) { ang = a; }, get fly() { return fly; }, get cur() { return cur; }, gun, xy, near },
    step(dt) {
      kick -= dt; if (doneT > 0) { doneT -= dt; if (doneT <= 0) K.end({ win: true, score, text: `用了 ${shots} 颗，消掉 ${total} 个泡泡` }); } else if (doneT < 0) { doneT += dt; if (doneT >= 0) K.end({ win: false, score, text: '泡泡压到线了，先消底下成串的' }); }
      for (let i = falls.length - 1; i >= 0; i--) { const f = falls[i]; f.vy += dt * 1.5; f.y += (f.vy * dt) / 1000; f.x += (f.vx * dt) / 1000; if (f.y > K.H + 40) falls.splice(i, 1); }
      if (K.joy[0]) ang = max(-PI + 0.16, min(-0.16, ang + K.joy[0] * dt * 0.0016));
      if (fly) for (let i = 0; i < 4 && fly; i++) { const s = dt / 4000; fly.x += fly.vx * s; fly.y += fly.vy * s; if (fly.x < R0 + 2) { fly.x = R0 + 2; fly.vx = abs(fly.vx); } if (fly.x > W - R0 - 2) { fly.x = W - R0 - 2; fly.vx = -abs(fly.vx); } let hit = fly.y < top() + R0; if (!hit) for (let r = 0; r < g.length && !hit; r++) for (let c = 0; c < g[r].length; c++) if (g[r][c] != null) { const [x, y] = xy(r, c); if (hypot(x - fly.x, y - fly.y) < D * 0.86) { hit = true; break; } } if (hit) { const f = fly; fly = null; land(f); } }
    },
    draw() {
      const { ctx } = K; if (!K.has('bubble_bg') || !K.cover(K.src('bubble_bg'), 0, 0, W, K.H)) { const s = ctx.createLinearGradient(0, 0, 0, K.H); s.addColorStop(0, '#bfe6fb'); s.addColorStop(1, '#f3fbe2'); ctx.fillStyle = s; ctx.fillRect(0, 0, W, K.H); }
      if (drop) { ctx.fillStyle = '#9a6a35'; ctx.fillRect(0, K.y0 - 4, W, drop * RH + 14); ctx.fillStyle = '#7a4d22'; ctx.fillRect(0, K.y0 + 6 + drop * RH, W, 5); }
      ctx.setLineDash?.([8, 8]); ctx.lineWidth = 2.5; ctx.strokeStyle = 'rgba(200,70,40,.55)'; ctx.beginPath(); ctx.moveTo(8, line()); ctx.lineTo(W - 8, line()); ctx.stroke(); ctx.setLineDash?.([]);
      g.forEach((l, r) => l.forEach((v, c) => { if (v != null) { const [x, y] = xy(r, c); ball(v, x, y); } })); for (const f of falls) ball(f.v, f.x, f.y);
      const [x, y] = gun(); if (!fly && !doneT) { let a = x; let b = y; let dx = cos(ang); const dy = sin(ang); for (let i = 0; i < 26; i++) { a += dx * 21; b += dy * 21; if (a < R0 || a > W - R0) { dx = -dx; a = max(R0, min(W - R0, a)); } if (b < top() || g.some((l, r) => l.some((v, c) => { if (v == null) return false; const [p, q] = xy(r, c); return hypot(p - a, q - b) < D * 0.8; }))) break; if (i > 0) { ctx.beginPath(); ctx.arc(a, b, aim ? 4 : 3, 0, 6.29); ctx.fillStyle = CC[cur]; ctx.globalAlpha = aim ? 0.9 : 0.45; ctx.fill(); ctx.globalAlpha = 1; } } }
      K.shadow(x, y + 38, 44); const q = kick > 0 ? 6 : 0; const gunImg = K.has('bubble_gun'); if (gunImg) K.pic(K.src('bubble_gun'), x, y + 45 + q, 76, { rot: (ang + PI / 2) * 0.12 }); else K.pic('/sprites/plants/pea.webp', x, y + 14, 84, { flip: ang > -PI / 2 });
      if (!fly) { if (gunImg) ball(cur, x, y - 4, 38); else ball(cur, x + cos(ang) * 34, y + sin(ang) * 34, 36); } ctx.fillStyle = 'rgba(255, 250, 236, .92)'; for (const bx of [58, W - 58]) { K.rr(bx - 48, y - 8, 96, 64, 13); ctx.fill(); } K.tx('下一颗', 58, y + 44, 14, '#74553a'); ball(nxt, 58, y + 14, 32); K.tx(`再空 ${every - miss} 颗`, W - 58, y + 12, 15, '#74553a'); K.tx('就往下压', W - 58, y + 32, 14, '#74553a'); fly && ball(fly.v, fly.x, fly.y);
      K.tx(String(score), W - 14, K.y0 + 14 + (drop ? drop * RH : 0), 1, 'rgba(0,0,0,0)', 'right');
    },
    down(x, y) { if (y > K.y0) { aim = true; turn(x, y); } }, move(x, y) { if (aim) turn(x, y); }, up() { if (aim) { aim = false; fire(); } }, press(id) { if (id === 'a') fire(); },
    get right() { return `${score} 分`; }, sqrt, round,
  };
}
