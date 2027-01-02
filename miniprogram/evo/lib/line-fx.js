// ⚠️ 自动生成：从 public/js 复制过来，不要在这里改。改 public/js 里的原文件，再运行 scripts/sync-core.sh
// 万象进化：换成整张画姿势的线，自己的子弹、枪口火、打中、绝招（12-31）。八个样子各有各的弹，不是一颗换颜色
//   图都是一格一格排好的一张（scripts/ship-evopose.py fx:<线> 切的）：bl_ 弹 8 格（一个样子一格）、mz_ 枪口火 8 格、hi_ 打中 4 排 × 3 格、gb_ 绝招、wv_ 坚果震地 3 排 × 3 格
import { poseNo } from './data.js'; const { min, max, floor, cos, sin, hypot, PI, abs } = Math;
const SET = { pea: ['bl', 'mz', 'hi', 'gb'], nut: ['bl', 'hi', 'wv'], fire: ['bl', 'hi', 'gb'], mush: ['bl', 'hi', 'tb', 'cl'], star: ['bl', 'hi', 'tr'], sun: ['bl', 'hi', 'gb'], ice: ['bl', 'hi', 'gb'], fam: ['bl', 'hi'], seed: [] };
const ROW = { pea: [0, 0, 1, 1, 2, 2, 3, 3], nut: [0, 0, 1, 1, 2, 2, 3, 3], fire: [0, 0, 0, 0, 1, 2, 3, 3], mush: [0, 0, 1, 1, 2, 2, 3, 3], star: [0, 0, 1, 1, 2, 2, 3, 3], sun: [0, 0, 1, 1, 2, 2, 3, 3], ice: [0, 0, 1, 1, 2, 2, 3, 3], fam: [0, 0, 1, 1, 2, 2, 3, 3] }; const WAVE = [0, 0, 1, 1, 2, 2, 2, 2]; // 八个样子各用哪一排
export const lineFxImgs = (l) => (SET[l] || []).map((k) => `evo/${k}_${l}${k === 'cl' ? 3 : ''}`); // 雷云换成一种颜色三种形状的新图
// c 画布，img 取图，ok 图到了没，push 加一个特效、few() 特效还不多，G() 这一局
export function makeLineFx({ c, img, ok, push, few, G }) {
  const no = () => poseNo(max(0, G().hero.q), G().hero.mu) - 1; const own = (k) => { const h = G()?.hero; return h?.ps && SET[h.l]?.includes(k) ? h.l : ''; };
  const cell = (n, cols, rows, i, x, y, w, { rot = 0, a = 1, sx = 1, sy = 1, ax = 0.5, ay = 0.5 } = {}) => { const im = img(`evo/${n}`); if (!ok(im)) return false; const cw = im.width / cols; const ch = im.height / rows; const h = (w * ch) / cw; c.save(); c.translate(x, y); if (rot) c.rotate(rot); c.scale(sx, sy); if (a < 1) c.globalAlpha *= a; c.drawImage(im, (i % cols) * cw, floor(i / cols) * ch, cw, ch, -w * ax, -h * ay, w, h); c.restore(); return true; };
  // 一长条（闪电、光柱）：图是横着画的 8 排，一个样子一排；从 (x, y) 朝 a 伸 len 长、w 粗
  const bar = (n, x, y, a, len, w, al = 1, from = 0) => { const im = img(`evo/${n}`); if (!ok(im)) return false; const h = im.height / 8; c.save(); c.translate(x, y); c.rotate(a); if (al < 1) c.globalAlpha *= al; c.drawImage(im, 0, no() * h, im.width, h, from, -w / 2, len, w); c.restore(); return true; };
  const out = { cell, own, no,
    zap(p, u) { if (own('bl') !== 'mush' || !ok(img('evo/bl_mush'))) return false; const a = u < 0.35 ? 1 : 1 - (u - 0.35) / 0.65; for (let i = 1; i < p.length; i++) { const [x0, y0] = p[i - 1]; const [x1, y1] = p[i]; const l = hypot(x1 - x0, y1 - y0); bar('bl_mush', x0, y0, Math.atan2(y1 - y0, x1 - x0), l + 14, (30 + 3 * G().hero.q) * (1.25 - 0.4 * u) * (i & 1 ? 1 : -1), a, -7); } return true; },
    beam(x, y, a, len, t) { if (own('bl') !== 'sun') return false; const y0 = y - 16; const X = x + Math.cos(a) * len; const Y = y + sin(a) * len; /* 从身上发出来，照到的地方不变 */ const l = hypot(X - x, Y - y0); return bar('bl_sun', x, y0, Math.atan2(Y - y0, X - x), l + 14, no() < 2 ? l * 0.36 * (1 + 0.05 * sin(t / 90)) : (46 + 3 * G().hero.q) * (1 + 0.07 * sin(t / 60)), 1, 8); },
    bolt(x, y, s) { if (own('tb') !== 'mush' || !ok(img('evo/tb_mush'))) return false; const q = no(); push({ lf: 'tb', n: 'tb_mush', i: q > 5 ? 8 : q > 3 ? 4 : 0 /* 雷和云、闪电一个颜色：紫黄、蓝、玫红 */, x, y, s, t: 0, T: 330 }); return true; },
    cloud(x, y, s, a, k) { if (own('cl') !== 'mush') return false; const q = ROW.mush[no()] === 2 ? 1 : ROW.mush[no()] === 3 ? 2 : 0; /* 一种颜色一排、三种形状，k 是第几朵 */ return cell('cl_mush3', 3, 3, q * 3 + (k % 3), x, y, s, { a, sx: (k >> 1) & 1 ? -1 : 1 }) || cell('cl_mush', 3, 1, q, x, y, s, { a, sx: k & 1 ? -1 : 1 }); },
    // 绝招在地上开的那一大朵：太阳的日出、冰霜的冰花
    bloom(x, y, r) { const l = own('gb'); if ((l !== 'sun' && l !== 'ice') || !ok(img(`evo/gb_${l}`))) return false; push({ lf: 'gr', n: `gb_${l}`, x, y, s: r * 2.2, t: 0, T: l === 'sun' ? 900 : 1000, low: 1 }); return true; },
    // 子弹：规则里从身子中间出来，画的时候从炮口出来，头 0.16 秒慢慢合到真的那条线上
    shot(b, s, mz) { const l = own('bl'); if (!l || b.nut || b.star || b.lance || b.pal) { if (!((l === 'nut' && b.nut) || (l === 'star' && b.star) || (l === 'ice' && b.lance) || (l === 'fam' && b.pal))) return false; } else if (['mush', 'star', 'sun', 'ice', 'fam'].includes(l)) return false; if (l === 'star') { s *= 0.8 * (0.5 + 0.5 * min(1, hypot(b.x - G().x, b.y - G().y + 12) / 80)); /* 刚出手、快收回时小一点，别把人埋住 */ if (hypot(b.vx || 0, b.vy || 0) > 20) cell('tr_star', 8, 1, no(), b.x, b.y, s * 1.7, { rot: Math.atan2(b.vy, b.vx), a: 0.75, ax: 0.8 }); return cell('bl_star', 8, 1, no(), b.x, b.y, s, { rot: G().t * 13 }); } const u = min(1, b.t / 0.16); let dx = 0; let dy = 0; if (mz && u < 1 && l === 'pea') { b.mz ||= [mz.x - (b.x), mz.y - (b.y)]; const far = hypot(b.x - G().x, b.y - G().y); if (far < hypot(mz.x - G().x, mz.y - G().y) * 0.8) return true; dy = b.mz[1] * (1 - u) * 0.6; }
      return cell(`bl_${l}`, 8, 1, no(), b.x + dx, b.y + dy, s, { rot: b.nut ? G().t * 14 : b.a }); },
    disc(x, y, s, rot) { const l = own('bl'); return l === 'nut' && cell(`bl_${l}`, 8, 1, no(), x, y, s, { rot }); },
    flash(m, a) { const l = own('mz'); if (l) push({ lf: 'mz', n: `mz_${l}`, i: no(), x: m.x, y: m.y, a, t: 0, T: 75, s: 30 + 3 * G().hero.q + (G().hero.q > 4 ? 8 : 0) }); },
    hit(x, y, s, T = 220) { const l = own('hi'); if (!l) return false; if (few()) push({ lf: 'hi', n: `hi_${l}`, i: ROW[l][no()] * 3, x, y, s, t: 0, T, rot: (Math.random() - 0.5) * 0.9 }); return true; },
    wave(x, y, r) { const l = own('wv'); if (!l || !ok(img(`evo/wv_${l}`))) return false; push({ lf: 'wv', n: `wv_${l}`, i: WAVE[no()] * 3, x, y, s: r * 2.25, t: 0, T: 420, low: 1 }); return true; },
    land(x, y, r, big) { if (own('gb') !== 'pea' || !ok(img('evo/gb_pea'))) return false; push({ lf: 'land', n: 'gb_pea', x, y, s: r * 2.5, t: 0, T: big ? 620 : 460 }); return true; },
    draw(f, u) { const g = G();
      if (f.lf === 'mz') { cell(f.n, 8, 1, f.i, f.x, f.y, f.s * (0.75 + 0.35 * u), { rot: f.a, a: u > 0.6 ? (1 - u) / 0.4 : 1, ax: 0.12 }); return; }
      if (f.lf === 'tb') { cell(f.n, 4, 3, f.i + min(3, floor(u * 4)), f.x, f.y, f.s, { a: u > 0.8 ? (1 - u) / 0.2 : 1, ay: 0.93 }); return; }
      if (f.lf === 'gr') { cell(f.n, 6, 1, min(5, floor(u * 6.2)), f.x, f.y, f.s, { a: u > 0.8 ? (1 - u) / 0.2 : 1 }); return; }
      if (f.lf === 'land') { const i = u < 0.12 ? 1 : 2 + min(3, floor(((u - 0.12) / 0.88) * 4)); cell(f.n, 6, 1, i, f.x, f.y, f.s, { a: u > 0.8 ? (1 - u) / 0.2 : 1, ay: 0.78 }); return; }
      const i = u < 0.18 ? 0 : u < 0.6 ? 1 : 2; cell(f.n, 3, f.lf === 'wv' ? 3 : 4, f.i + i, f.x, f.y, f.s * (0.85 + 0.22 * u), { rot: f.rot || 0, a: u > 0.72 ? (1 - u) / 0.28 : 1 }); },
  }; return out;
}
