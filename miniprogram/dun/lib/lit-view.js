// ⚠️ 自动生成：从 public/js 复制过来，不要在这里改。改 public/js 里的原文件，再运行 scripts/sync-core.sh
// 光剑普攻的光（12-31 主人给了剑魂的录像，照着重做）：四下 = 头顶横扫、低处上撩、甩到身后、劈到贴地
//   每一下真正挥出去只有两三帧，剑化成一道跟着剑尖走的弯光（里面近白、中间过渡、最外一圈是剑的颜色）；弯光一散，外缘的碎电丝再多留一会儿，断成小段
//   一种颜色一张图 lt_<地方>.webp，弯光是照剑尖真实走过的路弯好的（scripts/ship-dunlit.py 出，位置在 lit-art.js，别手改）。改了 wk-view.js 里光剑的姿势要重跑
//   不叠亮、不闪白：孩子连着打也不晃眼，怪和数字一直看得见
import { LIT } from './lit-art.js'; import { lowMem } from '../../web/platform.js';
const SC = 118 / 400; const Z0 = lowMem ? 0.5 : 1; const { min, max, floor, random, PI } = Math;
export const litImg = (r) => `lt_${LIT.rar.includes(r) ? r : 'b'}${lowMem ? '_s' : ''}`;
// 弯光：第几毫秒换哪一格；电丝晚一点出来、多留一会儿。最后一下整个慢半拍，看得清
const ARC = [[66, 0], [98, 1], [128, 2]]; const WIRE = [[22, -1], [78, 0], [128, 1], [184, 2], [240, 3]]; const SLOW = [1, 1, 1.05, 1.35];
const CUT = [[34, 0], [92, 1], [180, 2]]; const ZAP = [[16, -1], [70, 3], [132, 4], [214, 5]];
export function makeLit(V) {
  const { c } = V; let l = []; let hits = []; let tm = 0; let sw = -9; const at = (T, t) => T.find((q) => t < q[0]); const pic = () => { const w = V.look?.(); return V.img(litImg(w)); };
  const cell = (im, s, x, y, o = {}) => { if (!s) return; const k = (o.k || 1); c.save(); c.translate(x, y); if (o.r) c.rotate(o.r); c.scale((o.f || 1) * k, (o.v || k)); c.globalAlpha = o.a ?? 1; c.drawImage(im, s[0] * Z0, s[1] * Z0, s[2] * Z0, s[3] * Z0, s[4], s[5], s[2] / LIT.q, s[3] / LIT.q); c.restore(); };
  return {
    get since() { return (tm - sw) * 1000; }, get n() { return l.length + hits.length; }, clear() { l = []; hits = []; },
    swing(i, h, up, dx = 0) { sw = tm; this.h = h; l.push({ i, t: 0, h, x: h.x, dx: dx * h.face, y: h.y, z: h.z + up, f: h.face }); if (l.length > 3) l.shift(); },
    hit(e, i, f) { const ah = this.h; const near = ah && (e.x - ah.x) * f > -20 && (e.x - ah.x) * f < 66; hits.push({ x: i === 3 && near ? ah.x + f * 66 : e.x + f * 6, y: e.y + 9, z: e.z, t: 0, f, k: i === 3 ? 1.3 : 1, r: [-0.5, 0.95, -0.12, 1.2][i] + (random() - 0.5) * 0.3, r2: random() * 6.3 }); if (hits.length > 8) hits.shift(); },
    step(dt) { tm += dt; for (const q of l) q.t += dt * 1000; for (const q of hits) q.t += dt * 1000; l = l.filter((q) => q.t < 330); hits = hits.filter((q) => q.t < 220); },
    // 缠在剑身上的细电丝：画在握把的坐标里，x 朝剑尖
    blade(len, a, big) { const im = pic(); if (!V.ok(im)) return; const n = floor(tm * 11); const s = LIT.rod[n % LIT.rod.length]; const u = len / (s[2] / LIT.q); c.save(); c.globalAlpha *= a; c.scale(u, (n % 2 ? 1 : -1) * (big ? 0.8 : 0.55)); c.drawImage(im, s[0] * Z0, s[1] * Z0, s[2] * Z0, s[3] * Z0, 0, -s[3] / LIT.q / 2, s[2] / LIT.q, s[3] / LIT.q); c.restore(); },
    over() {
      const im = pic(); if (!V.ok(im)) return;
      for (const q of l) { const w = SLOW[q.i]; const A = at(ARC, q.t / w); const W = at(WIRE, q.t / w); const x = V.sx(q.x + q.dx + (q.h.x - q.x) * 0.5); const y = V.sy(q.y, q.z); const S = LIT.arc[q.i]; if (A) cell(im, S.a[A[1]], x, y, { f: q.f, k: SC, a: A[1] === 2 ? 0.8 : 0.94 }); if (W && W[1] >= 0) cell(im, S.w[W[1]], x, y, { f: q.f, k: SC, a: W[1] === 3 ? 0.75 : 0.95 }); }
      for (const q of hits) { const x = V.sx(q.x); const y = V.sy(q.y, q.z); const C = at(CUT, q.t); const Z = at(ZAP, q.t); if (Z && Z[1] >= 0) cell(im, LIT.hit[Z[1]], x, y, { f: q.f, k: 0.17 * q.k, r: q.r2, a: 0.9 }); if (C) cell(im, LIT.hit[C[1]], x, y, { f: q.f, k: 0.23 * q.k * (1 + 0.25 * min(1, q.t / 90)), v: 0.23 * q.k * max(0.5, 1 - q.t / 260), r: q.r, a: 0.96 }); }
      c.globalAlpha = 1;
    },
  };
}
