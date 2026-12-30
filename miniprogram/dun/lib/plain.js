// ⚠️ 自动生成：从 public/js 复制过来，不要在这里改。改 public/js 里的原文件，再运行 scripts/sync-core.sh
// 素样子公用的几样：最右一列按钮、贺喜的光、深色小牌。铺子（shops.js）的 ops 也是这个画法，做进游戏时可以换成引这一份
import { cl, CREAM } from './ui.js'; const { max, min, sin, cos, PI } = Math;
export const DARK = '20,23,31'; export const GO = '#dcab4c'; export const LINE = 'rgba(255,255,255,.16)'; export const LIT = '#e9e6dc'; export const DIM = '#a4acbe';
export const rgba = (h, a) => `rgba(${parseInt(h.slice(1, 3), 16)},${parseInt(h.slice(3, 5), 16)},${parseInt(h.slice(5, 7), 16)},${a})`;
export function makePlain(K, ui) {
  const { c } = K; const { fit, box, hit } = ui;
  // 贴最右、从微信按钮下面开始；没有微信按钮的地方从顶上开始
  const col = () => { const cw = max(88, ui.TR > 40 ? ui.TR - ui.R : 0); return { cw, ax: ui.W - ui.R - cw, ay: ui.TR > 40 ? 90 : 8 }; };
  // l：[字, 做什么, { main 金的，一页只有一个 }]
  const ops = (l) => { const { ax, ay, cw } = col(); l.forEach(([t, fn, o = {}], i) => { const y = ay + i * 50; const dn = hit(ax, y, cw, 44, () => { K.snd?.('tap'); fn(); }, `op${t}`); const p = dn ? 1.5 : 0; box(ax, y + p, cw, 44, 7, o.main ? (dn ? '#c8973c' : GO) : dn ? '#3a4050' : '#2c313e', o.main ? null : LINE); fit(t, ax + cw / 2, y + 22.5 + p, cw - 12, 16, o.main ? '#4a2206' : CREAM, 'center', 900); }); };
  const glow = (x, y, r, h, a = 1, sq = 1) => { c.save(); c.translate(x, y); c.scale(1, sq); const g = c.createRadialGradient(0, 0, r * 0.04, 0, 0, r); g.addColorStop(0, rgba(h, 0.62 * a)); g.addColorStop(0.42, rgba(h, 0.24 * a)); g.addColorStop(1, rgba(h, 0)); c.fillStyle = g; c.fillRect(-r, -r, r * 2, r * 2); c.restore(); };
  // 身后散开的一圈光：宽窄不一，慢慢转，外面淡掉
  const fan = (x, y, R, h, a, T) => { if (a <= 0) return; const g = c.createRadialGradient(x, y, R * 0.12, x, y, R); g.addColorStop(0, rgba(h, 0.5)); g.addColorStop(0.55, rgba(h, 0.16)); g.addColorStop(1, rgba(h, 0)); c.fillStyle = g; const g0 = c.globalAlpha; for (let i = 0; i < 40; i++) { /* 一道光分两层：外面宽的淡，里面窄的亮，边就软了 */ const j = i >> 1; const q = j * 0.314 + ((j * 13) % 7) * 0.03 + T * 0.09; const w = (0.03 + ((j * 7) % 5) * 0.014) * (i % 2 ? 0.5 : 1.15); c.globalAlpha = g0 * a * (0.2 + ((j * 3) % 4) * 0.1); c.beginPath(); c.moveTo(x, y); c.lineTo(x + cos(q - w) * R, y + sin(q - w) * R); c.lineTo(x + cos(q + w) * R, y + sin(q + w) * R); c.closePath(); c.fill(); } c.globalAlpha = g0; };
  // 往上飘的碎光
  const motes = (x, y, w, h, hue, a, T) => { const g0 = c.globalAlpha; for (let i = 0; i < 22; i++) { const v = (T * (0.16 + (i % 4) * 0.05) + i * 0.137) % 1; const s = 1.6 + ((i * 7) % 5) * 0.75; const X = x + (((i * 53) % 100) / 50 - 1) * w + sin(T * 0.8 + i) * 7; const Y = y - v * h; c.globalAlpha = g0 * a * sin(v * PI) * 0.85; c.fillStyle = i % 3 ? hue : '#ffffff'; c.beginPath(); c.moveTo(X, Y - s * 1.7); c.lineTo(X + s, Y); c.lineTo(X, Y + s * 1.7); c.lineTo(X - s, Y); c.closePath(); c.fill(); } c.globalAlpha = g0; };
  // 深色小牌，字在正中
  const tag = (t, x, y, o = {}) => { const z = o.z || 13; const w = max(o.w || 0, ui.wide(t, z, 900) + 16); const h = o.h || 19; ui.rr(x - w / 2, y - h / 2, w, h, h / 2); c.fillStyle = o.fill || `rgba(${DARK},.86)`; c.fill(); if (o.line) { c.strokeStyle = o.line; c.lineWidth = 1; c.stroke(); } ui.tx(t, x, y + 0.5, z, o.col || CREAM, 'center', 900); return w; };
  return { col, ops, glow, fan, motes, tag, cl, min };
}
