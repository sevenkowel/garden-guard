// ⚠️ 自动生成：从 public/js 复制过来，不要在这里改。改 public/js 里的原文件，再运行 scripts/sync-core.sh
// 枪手新被动「手熟」的枪管（27-1-1，主人那边的意见：不许像用红笔涂了一道）：枪越打越热，只有枪口那一段自己变红，枪口冒一缕细烟
//   颜色只落在枪管本来的像素上：轮廓线、金属亮边留着，枪口亮橙、往后暗红，一点不出枪外面。比「强化弹药」（buff-view.js）弱一档：没有流动的金光，没有枪口的光团
//   弩没有枪管，染红显脏，只冒烟。位置问骨架要（零件串里叫 blade 的那几块，一只手一把），所以两把左轮都有；rig.js 的 drawList 画到武器时叫 list.warm
import { ART, bake, cvs } from './rig.js';
const { min, max, sin, hypot, abs } = Math; const cl = (v, a = 0, b = 1) => max(a, min(b, v)); const sm = (v, a, b) => { const t = cl((v - a) / (b - a)); return t * t * (3 - 2 * t); };
const LEN = (id) => (/bow/.test(id) ? 0 : /rifle/.test(id) ? 0.36 : /cannon/.test(id) ? 0.34 : 0.42); // 枪口往后红到枪长的几成
const COL = [[255, 150, 54], [226, 72, 24], [128, 26, 16]]; const SMOKE = { gap: 0.05, max: 46, life: 1.1, step: 2.6 };
export function makeGunHeat({ c, sx, sy }) {
  let hot = 0; let P = []; let T = 0; let need = 0; let puff = null; const tip = []; const pics = new Map(); const drop = (e) => { e.width = e.height = 1; };
  // 每把枪的枪口，相对脚下（往下是正）
  const tips = (rig, wp) => rig.list.filter((l) => l[0] === 'blade').slice(0, 2).map(([, m]) => { const q = wp ? wp.q : ART.FIG.gun.blade; const X = q[6] - q[4]; const Y = q[7] - q[5]; return [m[0] * X + m[2] * Y + m[4], m[1] * X + m[3] * Y + m[5]]; });
  // 烧红的那一层：一把枪存一份，最多留 3 份
  const red = (im, id, q, z) => { const N = bake(im, id, z, 'n'); if (!N) return null; const key = `${id}|${q[0]}|${q[1]}|${N.z}`; if (pics.has(key)) return pics.get(key); if (pics.size > 2) { const k0 = pics.keys().next().value; drop(pics.get(k0)); pics.delete(k0); } const zz = N.z; const [cv, g] = cvs(q[2] * zz, q[3] * zz); g.drawImage(N.cv, q[0] * zz, q[1] * zz, q[2] * zz, q[3] * zz, 0, 0, q[2] * zz, q[3] * zz);
    const I = g.getImageData(0, 0, cv.width, cv.height); const d = I.data; const x1 = q[6] * zz; const L = abs(q[6] - q[4]) * zz * 1.25 * LEN(id); for (let i = 0; i < d.length; i += 4) { if (!d[i + 3]) continue; const u = cl((x1 - ((i / 4) % cv.width)) / L); const l = (d[i] * 0.3 + d[i + 1] * 0.59 + d[i + 2] * 0.11) / 255; const a = 0.9 * (1 - sm(u, 0.5, 1)) * sm(l, 0.07, 0.18) * (1 - 0.65 * sm(l, 0.6, 0.82)); const [A, B, k] = u < 0.4 ? [COL[0], COL[1], u / 0.4] : [COL[1], COL[2], (u - 0.4) / 0.6]; const s = 0.42 + 1.05 * l; for (let j = 0; j < 3; j++) d[i + j] = min(255, (A[j] + (B[j] - A[j]) * k) * s); d[i + 3] *= a; } g.putImageData(I, 0, 0); pics.set(key, cv); return cv; };
  // 一小截烟：软边，中间的灰在雪地、黑夜里都看得见；一截压着一截连成一缕
  const soft = () => { if (puff) return puff; const [cv, g] = cvs(32, 32); const G = g.createRadialGradient(16, 16, 0, 16, 16, 16); G.addColorStop(0, 'rgba(122,114,116,.62)'); G.addColorStop(0.5, 'rgba(122,114,116,.3)'); G.addColorStop(1, 'rgba(122,114,116,0)'); g.fillStyle = G; g.fillRect(0, 0, 32, 32); return (puff = cv); };
  // 出来 t 秒的那一截飘到哪：往上、往前偏（不往脸上去），越高摆得越开
  const at = (p) => { const u = p.t / p.d; return [p.x + p.f * 9 * p.t + (sin(p.p - p.t * 5) * 10 - sin(p.p) * 2) * u, p.z + 60 * p.t - 12 * p.t * p.t]; };
  const hook = { over(g, q, m, x, y, im, id, z) { if (hot < 0.04 || !LEN(id)) return; const e = red(im, id, q, z); if (!e) return; const a0 = g.globalAlpha; g.save(); g.transform(m[0], m[1], m[2], m[3], x + m[4], y + m[5]); g.globalAlpha = a0 * hot; g.drawImage(e, 0, 0, e.width, e.height, -q[4], -q[5], q[2], q[3]); g.restore(); } };
  return {
    // v 枪有多热（0～1）；off：手里端着别的家伙，或者强化弹药开着（那边自己画）
    step(d, dt, v, h, rig, wp, off) { T += d; hot += ((off ? 0 : v) - hot) * min(1, d * 6); if (hot < 0.01 && !v) hot = 0;
      for (const p of P) p.t += d; P = P.filter((p) => p.t < p.d);
      if (hot > 0.55 && d > 0 && rig?.list?.length) { const H = rig.J().head; const Q = tips(rig, wp); Q.forEach((t, i) => { const o = tip[i]; const k = o ? min(1, d * 10) : 1; tip[i] = [0, 1].map((j) => (o ? o[j] + (t[j] - o[j]) * k : t[j])); }); need += d; // 枪口跳得快，烟根跟得慢一点，才不会断成几截
        while (need > SMOKE.gap) { need -= SMOKE.gap; Q.forEach((_, i) => { const t = tip[i]; if (P.length < SMOKE.max && (!H || hypot(t[0] - H[0], t[1] - H[1]) > 40)) P.push({ x: h.x + t[0], y: h.y, z: h.z - t[1] + 2, t: need, p: (T - need) * 3 + i * 2, f: h.face, d: SMOKE.life, i }); }); } } else if (hot <= 0.55) { tip.length = 0; need = 0; } },
    wear(list) { list.warm = hot > 0.03 ? hook : null; },
    // 枪口上下跳，一截截烟有密有疏：先连成线，再沿着线隔一样远画一团，才不会断、也不会有的地方特别浓
    over() { if (!P.length) return; const im = soft(); const n = cl(hot * 1.4, 0.3); const dot = (x, y, u) => { const r = 2.6 + 6 * u; c.globalAlpha = 0.9 * sm(u, 0, 0.05) * (1 - u) ** 1.25 * n; c.drawImage(im, x - r, y - r * 1.3, r * 2, r * 2.6); };
      for (const i of [0, 1]) { let b = null; let left = 0; for (const p of P) { if (p.i !== i) continue; const [wx, z] = at(p); const a = [sx(wx), sy(p.y, z), p.t / p.d, p.t]; const L = b ? hypot(a[0] - b[0], a[1] - b[1]) : 0; if (!b || b[3] - a[3] > 0.2 || L > 60) { dot(a[0], a[1], a[2]); left = SMOKE.step; } else { let q = left; for (; q <= L; q += SMOKE.step) { const k = q / L; dot(b[0] + (a[0] - b[0]) * k, b[1] + (a[1] - b[1]) * k, b[2] + (a[2] - b[2]) * k); } left = q - L; } b = a; } } c.globalAlpha = 1; },
    reset() { hot = 0; P = []; need = 0; tip.length = 0; pics.forEach(drop); pics.clear(); }, get now() { return { hot, n: P.length }; },
  };
}
