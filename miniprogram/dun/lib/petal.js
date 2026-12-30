// ⚠️ 自动生成：从 public/js 复制过来，不要在这里改。改 public/js 里的原文件，再运行 scripts/sync-core.sh
// 格斗家跑起来，脚后飞起的花瓣（12-29 做，12-30 重画）：每一脚落地扬起几片真的花瓣，大小不一，翻着飘、慢慢落，一秒左右散完；停下就不再出
//   以前是一扇尖尖的紫光，看着像刺，不像花瓣。只是好看，不加伤害。花点学了「武神步」才有（data.js 的 PASSIVE.wu，view.js 里判断），走路没有；脚上着火（烈焰焚步）时没有，那时是 fist3-view.js 的火；放闪电连环踢时也没有，等蓝光带散完再出
//   画在地上那一层（怪、人、地上的红圈下面），所以什么都挡不住。图是 fx_k_x_petal.webp（12 片），由 scripts/ship-fistfx.py 切
import { isFlash } from './flash.js'; const { sin, cos, PI, min, max, floor, random, abs, hypot } = Math; const cl = (v, a = 0, b = 1) => max(a, min(b, v));
export const PETAL_IMG = ['fx_k_x_petal']; const N = 12;
export const PT = { life: 0.84, al: 0.96, max: 26, step: 5, slow: 2 }; // 一片最多飘多久（秒）、多浓；同时最多几片，一脚扬几片，手机慢或关了特效时一脚几片
// 这时候该不该出：真的在跑、没在出招、脚上没着火
export const petalOn = (h) => !h.act && !(h.rage > 0) && !(h.z > 0) && h.runT > 0.12 && hypot(h.gx || 0, (h.gy || 0) / 0.62) > 150;
export function makePetals({ c, img, ok, sx, sy, calm = () => false }) {
  let L = []; let n0 = null; let who = null; let slow = 0; let soft = 1; let side = 0;
  return {
    // d 游戏里过了几秒（顿帧时是 0），dt 真的过了几秒
    step(d, dt, h, rig, busy = false, band = false) {
      if (who !== h) { who = h; L = []; n0 = null; } slow += ((dt > 1 / 34 ? 1 : 0) - slow) * min(1, dt * 2); soft += ((busy ? 0.55 : 1) - soft) * min(1, dt * 8); /* 地上有红圈时淡一半 */
      const fk = isFlash(h.act); const k = fk ? 10 : h.rage > 0 ? 8 : 1; /* 脚一着火、一放闪电连环踢，剩下的马上收掉，不和火、蓝光带叠 */
      for (const b of L) { b.t += d * k; if (b.t < 0) continue; const v = 1 - min(1, d * 2.6); b.vx *= v; b.vz = max(b.vz * v - 62 * d, -26); /* 花瓣轻：冲一下就飘住，左右晃着往下落 */ b.x += (b.vx + sin(b.t * b.w + b.p) * 26) * d; b.z = max(1.5, b.z + b.vz * d); if (b.z > 2) { b.a += b.va * d; b.r += b.vr * d; } } L = L.filter((b) => b.t < b.d);
      const n = floor(rig.ph * 2 + 0.06); const hit = n !== n0; n0 = n; if (!hit || d <= 0 || fk || band || !petalOn(h)) return; const J = rig.J(); const p = J.footA && J.footB ? (J.footA[1] > J.footB[1] ? J.footA : J.footB) : [0, 0]; const f = abs(h.gx) > 30 ? Math.sign(h.gx) : h.face; side = 1 - side; const m = calm() || slow > 0.6 ? PT.slow : PT.step;
      for (let i = 0; i < m; i++) { if (L.length >= PT.max) L.shift(); const big = i === 0 ? 1 : random() ** 1.6; L.push({ x: h.x + p[0] * 0.5 - f * (i * 11 + random() * 14 - 6), y: h.y - 6 + side * 4 + random() * 14, z: 3 + random() * 12, vx: -f * (20 + random() * 150), vz: 60 + random() * 170 * (1 - big * 0.35), a: random() * PI * 2, va: (random() - 0.5) * 6, r: random() * PI * 2, vr: (random() < 0.5 ? -1 : 1) * (3 + random() * 5), w: 4 + random() * 4, p: random() * 6, s: 7 + 11 * big, t: -i * 0.03, d: PT.life * (0.62 + random() * 0.38), i: floor(random() * N) }); }
    },
    draw() { const im = img(PETAL_IMG[0]); if (!L.length || !ok(im)) return; const cw = im.width / N; for (const b of L) { if (b.t < 0) continue; const u = b.t / b.d; const q = b.s * min(1, 0.5 + u * 6); const al = PT.al * soft * cl((1 - u) * 2.6); if (al < 0.02) continue; c.save(); c.translate(sx(b.x), sy(b.y, b.z)); c.rotate(b.a); c.scale(1, 0.28 + 0.72 * abs(cos(b.r))); /* 翻面：一会儿正一会儿侧 */ c.globalAlpha = al; c.drawImage(im, b.i * cw, 0, cw, im.height, -q / 2, -q / 2, q, q); c.restore(); } },
    get n() { return [L.length, 0]; },
  };
}
