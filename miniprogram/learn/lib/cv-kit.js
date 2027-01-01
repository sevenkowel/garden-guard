// ⚠️ 自动生成：从 public/js 复制过来，不要在这里改。改 public/js 里的原文件，再运行 scripts/sync-core.sh
// 画布小工具：地下城（dgrun-ui.js）和棋局战斗（chess-view.js）共用。st 是 raid-ui.js 的 makeStage
const { min, max } = Math;
import { FXF, fxFrame } from '../../web/art.js';
import { FX4, FX4_DG, FX4_ONE } from '../../web/redraw.js';
const re4 = (n) => FX4_DG.has(n) && FX4.has(n); // 12-31 重画的四格里，只有这两个游戏在用的那几样
export const BT = (n) => `/sprites/battle/${n}${FX4_ONE.has(n) ? '_v2' : ''}.webp`; // 只重画了一张的（光环、光箭），从这里拿新图
export function cvKit(st) {
  const { ctx, rr } = st;
  // 分几格的特效：给路径和进度，返回该画的那一格（没下好就还是原来那张）
  const fxName = /\/battle\/(fx_[a-z_]+)\.webp$/;
  const fxf = (src, u) => { const nm = fxName.exec(src)?.[1]; if (re4(nm)) { const l = ['_f0', '_v2', '_f2', '_f3'].map((q) => src.replace('.webp', `${q}.webp`)); l.forEach((q) => st.img(q)); const f = l[fxFrame(4, u)]; return st.ok(st.img(f)) ? f : src; } const n = FXF[nm]; if (!n) return src; for (let i = 0; i < n; i++) st.img(src.replace('.webp', `_f${i}.webp`)); const f = src.replace('.webp', `_f${fxFrame(n, u)}.webp`); return st.ok(st.img(f)) ? f : src; };
  // 这几个特效要用到的所有图（分格的每一格），给「先下好」用
  const fxAll = (names) => names.flatMap((n) => { const u = BT(n); if (re4(n)) return ['_f0', '_v2', '_f2', '_f3'].map((q) => u.replace('.webp', `${q}.webp`)); return [u, ...Array.from({ length: FXF[n] || 0 }, (_, i) => u.replace('.webp', `_f${i}.webp`))]; });
  const pic = (src, x, y, w, h = null, { flip = false, rot = 0, a = 1, lit = 0, add: ad = 0, sx = 1, sy = 1 } = {}) => { const i = typeof src === 'string' ? st.img(src) : src; if (!st.ok(i)) return; const hh = h ?? (w * i.height) / i.width; ctx.save(); ctx.translate(x, y); if (rot) ctx.rotate(rot); ctx.scale((flip ? -1 : 1) * sx, sy); ctx.globalAlpha *= a; if (ad) ctx.globalCompositeOperation = 'lighter'; ctx.drawImage(i, -w / 2, -hh / 2, w, hh); if (lit > 0) { ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = lit; ctx.drawImage(i, -w / 2, -hh / 2, w, hh); } ctx.restore(); };
  // 站在地上的：y 是脚；图按身高摆，底边落在脚下
  // o.b：出招图（没下好就还用原来那张）；画布大一圈，按同样的比例放，脚（85% 高）对齐
  const stand = (src, x, y, s, o = {}) => { const a = typeof src === 'string' ? st.img(src) : src; if (!st.ok(a)) return; const b = o.b && (typeof o.b === 'string' ? st.img(o.b) : o.b); const i = b && st.ok(b) ? b : a; const q = s / max(a.width, a.height); const w = i.width * q; const h = i.height * q; ctx.save(); ctx.translate(x, y + s * 0.06 + 0.15 * (h - a.height * q)); if (o.rot) ctx.rotate(o.rot); ctx.scale((o.flip ? -1 : 1) * (o.sx || 1), o.sy || 1); ctx.globalAlpha *= o.a ?? 1; ctx.drawImage(i, -w / 2, -h, w, h); if (o.lit > 0) { ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = o.lit; ctx.drawImage(i, -w / 2, -h, w, h); } ctx.restore(); };
  const shadow = (x, y, w, a = 0.28) => { ctx.fillStyle = `rgba(30,14,6,${a})`; ctx.beginPath(); ctx.ellipse(x, y, w, w * 0.36, 0, 0, 6.29); ctx.fill(); };
  const pill = (x, y, w, h, c = 'rgba(28,16,8,.72)') => { rr(x, y, w, h, h / 2); ctx.fillStyle = c; ctx.fill(); };
  const bar = (x, y, w, h, v, c, lag = v, sd = 0) => { rr(x - 2, y - 2, w + 4, h + 4, (h + 4) / 2); ctx.fillStyle = 'rgba(24,12,6,.82)'; ctx.fill(); const f = (r, col) => { if (r <= 0.005) return; rr(x, y, max(h, w * min(1, r)), h, h / 2); ctx.fillStyle = col; ctx.fill(); }; f(lag, '#ffe6b0'); f(v, c); if (sd > 0) { ctx.globalAlpha = 0.85; rr(x, y, max(h, w * min(1, sd)), h * 0.42, h * 0.2); ctx.fillStyle = '#8fd3ff'; ctx.fill(); ctx.globalAlpha = 1; } };
  return { pic, stand, shadow, pill, bar, fxf, fxAll };
}
