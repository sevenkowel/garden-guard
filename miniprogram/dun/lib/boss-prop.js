// ⚠️ 自动生成：从 public/js 复制过来，不要在这里改。改 public/js 里的原文件，再运行 scripts/sync-core.sh
// 大王画面里公用的小东西（12-30，罐子精、树心守卫在用）：斜着、转着、翻过来画一件道具，碎石、叶子、蹦开的碎片，地上的圈，往下指的箭头。蘑菇爷爷不用它
const { sin, cos, PI, min, max, random } = Math;
export function propKit(V, P, prop0) {
  const { c, sx, sy, bit, now } = V; let fly = []; let last = 0; let kk = 0.6;
  // o：w 之外的都可以不写。mid 以图正中为中心（飞着的），不写就站在 (x, y) 上；lean 往旁边歪；rot 转；flip 左右翻
  const prop = (n, x, y, w, o = {}) => { const A = P.ART[n]; if (!A) return; const M = P.ART[o.base || n]; const k = w / M[3]; c.save(); c.translate(x, y); if (o.rot) c.rotate(o.rot); if (o.flip) c.scale(-1, 1); if (o.lean) c.transform(1, 0, o.lean, 1, 0, 0); prop0(n, 0, o.mid ? A[4] * k / 2 : 0, { w, base: o.base || n, sq: o.sq ?? 1, sw: o.sw ?? 1, a: o.a ?? 1, drop: o.mid ? 0 : o.drop ?? 6 }); c.restore(); };
  const rocks = (x, y, n, col = ['#6b5a48', '#8d7a62'], v = 1) => { for (let i = 0; i < n; i++) bit('rock', x + (random() - 0.5) * 90, y, 8, (random() - 0.5) * 420 * v, (150 + random() * 240) * v, 0.9, 4 + random() * 6, col[i % col.length], 720); };
  const leaves = (x, y, z, n, v = 1, col = ['#7fae2e', '#a5c93c', '#5d8a24']) => { for (let i = 0; i < n; i++) bit('leaf', x + (random() - 0.5) * 80, y, z + random() * 20, (random() - 0.5) * 250 * v, 50 + random() * 160 * v, 1.4, 4 + random() * 4, col[i % 3], 190); };
  // 碎片：一片一张图，蹦开、落地弹一下、淡掉
  const chips = (names, x, y, z, v = 1) => { names.forEach((n, i) => { const a = -0.4 + (i / max(1, names.length - 1)) * (PI + 0.8); fly.push({ n, x: x + cos(a) * 26, y: y + (i % 2 ? 6 : -6), z: z + sin(a) * 26, vx: cos(a) * (150 + random() * 170) * v, vz: (170 + random() * 210) * v, t: 0, d: 1.5 + random() * 0.4, a: random() * 7, va: (random() - 0.5) * 12 }); }); };
  const draw = () => { const t = now(); const d = min(0.05, max(0, t - last)); last = t; const b = V.g?.boss; if (b) kk = P.K(b); const k = kk; for (const q of fly) { q.t += d; q.x += q.vx * d; q.z += q.vz * d; q.vz -= 760 * d; q.a += q.va * d; if (q.z < 8) { q.z = 8; q.vz *= -0.35; q.vx *= 0.55; q.va *= 0.4; } prop(q.n, sx(q.x), sy(q.y, q.z), P.ART[q.n][3] * k, { mid: 1, rot: q.a, a: min(1, (q.d - q.t) / 0.5) }); } fly = fly.filter((q) => q.t < q.d); };
  const ring = (x, y, r, col, w, a = 1) => { c.globalAlpha = a; c.strokeStyle = 'rgba(16,10,30,.55)'; c.lineWidth = w + 3; c.beginPath(); c.ellipse(x, y, r, r * 0.46, 0, 0, 7); c.stroke(); c.strokeStyle = col; c.lineWidth = w; c.stroke(); c.globalAlpha = 1; };
  const arrow = (x, y, col = '#c9fbff') => { c.fillStyle = col; c.strokeStyle = '#12445a'; c.lineWidth = 4; c.lineJoin = 'round'; c.beginPath(); c.moveTo(x, y + 24); c.lineTo(x - 17, y + 3); c.lineTo(x - 7, y + 3); c.lineTo(x - 7, y - 14); c.lineTo(x + 7, y - 14); c.lineTo(x + 7, y + 3); c.lineTo(x + 17, y + 3); c.closePath(); c.stroke(); c.fill(); };
  return { prop, rocks, leaves, chips, draw, ring, arrow, reset() { fly = []; } };
}
