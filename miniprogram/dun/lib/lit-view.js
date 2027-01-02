// ⚠️ 自动生成：从 public/js 复制过来，不要在这里改。改 public/js 里的原文件，再运行 scripts/sync-core.sh
// 光剑的光：缠在剑身上的细电丝，和打中那一下的切痕、碎电。剑挥过去的刀光在 kat-view.js
//   一种颜色一张图 lt_<地方>.webp，位置在 lit-art.js（scripts/ship-dunlit.py 出，别手改）
//   不叠亮、不闪白：孩子连着打也不晃眼，怪和数字一直看得见
import { LIT } from './lit-art.js'; import { lowMem } from '../../web/platform.js';
const Z0 = lowMem ? 0.5 : 1; const { min, max, floor, random } = Math;
export const litImg = (r) => `lt_${LIT.rar.includes(r) || r === 'm' ? r : 'b'}${lowMem ? '_s' : ''}`;
// 第几毫秒换哪一格
const CUT = [[34, 0], [92, 1], [180, 2]]; const ZAP = [[16, -1], [70, 3], [132, 4], [214, 5]];
export function makeLit(V) {
  const { c } = V; let hits = []; let tm = 0; const at = (T, t) => T.find((q) => t < q[0]); const pic = () => { const w = V.look?.(); return V.img(litImg(w)); };
  const cell = (im, s, x, y, o = {}) => { if (!s) return; const k = (o.k || 1); c.save(); c.translate(x, y); if (o.r) c.rotate(o.r); c.scale((o.f || 1) * k, (o.v || k)); c.globalAlpha = o.a ?? 1; c.drawImage(im, s[0] * Z0, s[1] * Z0, s[2] * Z0, s[3] * Z0, s[4], s[5], s[2] / LIT.q, s[3] / LIT.q); c.restore(); };
  return {
    get n() { return hits.length; }, clear() { hits = []; },
    hit(e, i, f) { hits.push({ x: e.x + f * 6, y: e.y + 9, z: e.z, t: 0, f, k: i === 3 ? 1.3 : 1, r: [-0.5, 0.95, -0.12, 1.2][i] + (random() - 0.5) * 0.3, r2: random() * 6.3 }); if (hits.length > 8) hits.shift(); },
    step(dt) { tm += dt; for (const q of hits) q.t += dt * 1000; hits = hits.filter((q) => q.t < 220); },
    // 缠在剑身上的细电丝：画在握把的坐标里，x 朝剑尖
    blade(len, a, big) { const im = pic(); if (!V.ok(im)) return; const n = floor(tm * 11); const s = LIT.rod[n % LIT.rod.length]; const u = len / (s[2] / LIT.q); c.save(); c.globalAlpha *= a; c.scale(u, (n % 2 ? 1 : -1) * (big ? 0.8 : 0.55)); c.drawImage(im, s[0] * Z0, s[1] * Z0, s[2] * Z0, s[3] * Z0, 0, -s[3] / LIT.q / 2, s[2] / LIT.q, s[3] / LIT.q); c.restore(); },
    over() {
      const im = pic(); if (!V.ok(im)) return;
      for (const q of hits) { const x = V.sx(q.x); const y = V.sy(q.y, q.z); const C = at(CUT, q.t); const Z = at(ZAP, q.t); if (Z && Z[1] >= 0) cell(im, LIT.hit[Z[1]], x, y, { f: q.f, k: 0.17 * q.k, r: q.r2, a: 0.9 }); if (C) cell(im, LIT.hit[C[1]], x, y, { f: q.f, k: 0.23 * q.k * (1 + 0.25 * min(1, q.t / 90)), v: 0.23 * q.k * max(0.5, 1 - q.t / 260), r: q.r, a: 0.96 }); }
      c.globalAlpha = 1;
    },
  };
}
