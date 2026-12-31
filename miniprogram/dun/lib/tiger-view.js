// ⚠️ 自动生成：从 public/js 复制过来，不要在这里改。改 public/js 里的原文件，再运行 scripts/sync-core.sh
// 虎啸蓄力的画面（12-31）：蓄力时金老虎的影子在身后慢慢站起来、越来越清楚，蓄满闪一下、睁眼张嘴；松手时整头扑出去。规则在 tiger.js
//   点一下的那头还是 view.js 里原来的 fx_tiger；蓄过力的用大图 tiger_roar（原图大，放到满屏也不糊）。V、pic、put、sparks 是 fist3-view.js 给的
import { TG } from './tiger.js'; const { sin, exp, max, min, floor, PI } = Math; const cl = (v, a = 0, b = 1) => max(a, min(b, v)); const mix = (a, b, u) => a + (b - a) * u;
export const GOLD = ['#fffbe0', '#ffd23f', '#f09a1a', '#ffe9a0']; export const TIGER_IMG = ['tiger_roar', 'tiger_soul'];
export function makeTigerView({ V, pic, put, sparks, h }) {
  let s = { al: 0, u: 0, x: 0, y: 0, f: 1, go: 0 };
  return {
    tiger({ x, y, face: F, i, q, big: k }) { const w = mix(280, 400, q) * k * (i ? 0.72 : 1); const z = w * 0.27 + 4; const far = mix(TG.far, TG.farX, q) * k; put('tiger_roar', x + F * (70 + w * 0.22), y + 4, z, w, i ? 0.32 : 0.36 + 0.1 * q, { flip: F < 0, go: F * (far - w * 0.62) * 0.8, f: [0.1, 0.56, 0.84, 1], hot: 0.14, grow: 0.62 }); V.dust(x - F * 24, y, 70 + 24 * q, 4); sparks(x + F * 60, y, 70, floor(8 + 14 * q), GOLD, 420 + 260 * q, { a: F > 0 ? 0.2 : PI - 0.2, sp: 1.4, gr: 60 });
      if (!i) { V.flash(0.1 + 0.18 * q); V.punch(0.04 + 0.06 * q); if (q > 0.6) V.crack(x + F * 50, y, 150 + 60 * q, 1.1, 1); } },
    // 身后的虎影：不管蓄力怎么停下来的（松手、闪开、被打倒、换房间），都只看现在还蓄不蓄着，自己淡掉，不会留在场上
    step(dt) { const q = h(); const on = q.act === 's6c'; if (on) { s.u = q.cq || 0; s.x = q.x; s.y = q.y; s.f = q.face; s.go = 0; s.over = max(0, q.ct - TG.full); } else if (s.al > 0) s.go += dt; s.al += ((on ? 1 : 0) - s.al) * min(1, dt * (on ? 9 : 15)); if (s.al < 0.02 && !on) s.al = 0; },
    under() { if (s.al < 0.02) return; const u = s.u; const full = u >= 1; const hit = full ? exp(-s.over / 130) : 0; const w = mix(118, 250, 1 - (1 - u) ** 1.6) * (1 + 0.1 * hit + (full ? 0.014 * sin(V.RT * 22) : 0.02 * sin(V.RT * 5))); const X = V.sx(s.x - s.f * (12 + 10 * u) + s.f * min(1, s.go / 0.12) * 70) + (full ? sin(V.RT * 47) * 1.2 : 0); const Y = V.sy(s.y - 2, 0) + 4; const p = full ? 3 : min(2.999, u * 3); const i = floor(p); const m = full ? 0 : cl((p - i - 0.55) / 0.45); const o = { flip: s.f < 0 }; const al = s.al * mix(0.42, 0.9, u);
      pic('tiger_soul', i, X, Y, w, { ...o, al: al * (1 - m * 0.75), hot: hit * 0.9 + (full ? 0.12 : 0) }); if (m > 0) pic('tiger_soul', i + 1, X, Y, w, { ...o, al: al * m }); },
    full() { const q = h(); sparks(q.x, q.y, 90, 18, GOLD, 420, { gr: 0 }); V.dust(q.x, q.y, 100, 0); },
  };
}
