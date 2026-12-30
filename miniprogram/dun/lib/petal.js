// ⚠️ 自动生成：从 public/js 复制过来，不要在这里改。改 public/js 里的原文件，再运行 scripts/sync-core.sh
// 格斗家跑起来，脚后散开的花瓣光（12-29）：每一脚落地散开一扇，往后上方飘，不到半秒就没；停下就不再出，剩下的自己散掉
//   只是好看，不加伤害。花点学了「武神步」才有（data.js 的 PASSIVE.wu，view.js 里判断），走路没有；脚上着火（烈焰焚步）时没有，那时是 fist3-view.js 的火；放闪电连环踢时也没有，等蓝光带散完再出
//   画在地上那一层（怪、人、地上的红圈下面），所以什么都挡不住。图是 fx_k_petal_*.webp，由 scripts/ship-fist3.py 切
import { ART3 } from './fist3-art.js'; import { isFlash } from './flash.js'; const { sin, min, max, floor, random, abs, hypot } = Math; const cl = (v, a = 0, b = 1) => max(a, min(b, v));
export const PETAL_IMG = ['fx_k_petal_run', 'fx_k_petal_bit'];
export const PT = { life: 0.46, w: 112, al: 0.86, max: 4, bits: 7 }; // 一扇亮多久（秒）、多宽、多浓；同时最多几扇、几片（手机上不卡）
const FR = [0.06, 0.17, 0.42, 0.62, 0.82, 1]; // 六格各停到第几成
// 这时候该不该出：真的在跑、没在出招、脚上没着火
export const petalOn = (h) => !h.act && !(h.rage > 0) && !(h.z > 0) && h.runT > 0.12 && hypot(h.gx || 0, (h.gy || 0) / 0.62) > 150;
export function makePetals({ c, img, ok, sx, sy, calm = () => false }) {
  let L = []; let B = []; let n0 = null; let who = null; let slow = 0; let soft = 1; let side = 0;
  const pic = (n, i, x, y, w, al, o = {}) => { const im = img(`fx_k_${n}`); const q = ART3[n]; if (!q || !ok(im) || al < 0.02) return; const [N, fw, ax, ay] = q; const cw = im.width / N; const W = w * fw; const H = (im.height * W) / cw; c.save(); c.translate(x, y); if (o.rot) c.rotate(o.rot); c.scale((o.flip ? -1 : 1) * (o.sx || 1), o.sy || 1); c.globalAlpha = cl(al); c.drawImage(im, cl(i, 0, N - 1) * cw, 0, cw, im.height, -ax * w, -ay * H, W, H); c.restore(); };
  return {
    // d 游戏里过了几秒（顿帧时是 0），dt 真的过了几秒
    step(d, dt, h, rig, busy = false, band = false) {
      if (who !== h) { who = h; L = []; B = []; n0 = null; } slow += ((dt > 1 / 34 ? 1 : 0) - slow) * min(1, dt * 2); soft += ((busy ? 0.55 : 1) - soft) * min(1, dt * 8); /* 地上有红圈时淡一半 */
      const fk = isFlash(h.act); const k = fk ? 8 : h.rage > 0 ? 5 : 1; /* 脚一着火、一放闪电连环踢（蹲 0.14 秒就闪出去），剩下的马上收掉，不和火、蓝光带叠 */ for (const e of L) { e.t += d * k; e.x -= e.f * 34 * d; e.z += 16 * d; } L = L.filter((e) => e.t < PT.life);
      for (const b of B) { b.t += d * k; b.vx *= 1 - min(1, d * 2.4); b.x += b.vx * d; b.z = max(2, b.z + b.vz * d); b.vz -= 46 * d; b.a += b.va * d; } B = B.filter((b) => b.t < b.d);
      const n = floor(rig.ph * 2 + 0.06); const hit = n !== n0; n0 = n; if (!hit || d <= 0 || fk || band || !petalOn(h)) return; const J = rig.J(); const p = J.footA && J.footB ? (J.footA[1] > J.footB[1] ? J.footA : J.footB) : [0, 0]; const v = hypot(h.gx, h.gy); const flat = abs(h.gx) / max(v, 1); /* 往上下跑时窄一点 */ const f = abs(h.gx) > 30 ? Math.sign(h.gx) : h.face; side = 1 - side;
      if (L.length >= PT.max) L.shift(); L.push({ x: h.x + p[0] * 0.5 - f * 4, y: h.y - 1 + side * 3, z: 0, f, t: 0, w: PT.w * (0.92 + random() * 0.16), sx: 0.62 + 0.38 * flat, sy: side ? 1 : 0.84 });
      if (calm() || slow > 0.6) return; for (let i = 0; i < 2 && B.length < PT.bits; i++) B.push({ x: h.x - f * (26 + random() * 44), y: h.y - 2 + random() * 6, z: 8 + random() * 26, vx: -f * (30 + random() * 70), vz: 22 + random() * 26, a: (random() - 0.5) * 1.2, va: (random() - 0.5) * 3, t: -0.06 * i, d: 0.5 + random() * 0.3, w: 24 + random() * 10, i: floor(random() * 6), f });
    },
    draw() {
      for (const e of L) { const u = e.t / PT.life; let i = 0; while (i < 5 && u > FR[i]) i++; pic('petal_run', i, sx(e.x), sy(e.y, e.z), e.w * (0.78 + 0.22 * min(1, u * 4)), PT.al * soft * cl((1 - u) * 3), { flip: e.f < 0, sx: e.sx, sy: e.sy }); }
      for (const b of B) { if (b.t < 0) continue; const u = b.t / b.d; pic('petal_bit', b.i, sx(b.x), sy(b.y, b.z), b.w, 0.8 * soft * cl(u * 8) * cl((1 - u) * 2.2), { rot: b.a, flip: b.f < 0, sy: 0.55 + 0.45 * abs(sin(b.a * 2 + b.t * 5)) }); }
    },
    get n() { return [L.length, B.length]; },
  };
}
