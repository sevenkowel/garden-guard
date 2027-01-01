// ⚠️ 自动生成：从 public/js 复制过来，不要在这里改。改 public/js 里的原文件，再运行 scripts/sync-core.sh
import { document } from '../../dom/globals.js';
// 万象进化的画图小工具（12-27）：字、按钮、纸卡、弹框、缩好的小图。局里（view.js）和局外的几页（pages.js）共用
//   弹框只有这一种画法 dlg：四边一样宽、高度按内容自己算、按钮只有 48 和 54 两种高。别再单独画一个框
import { capsule } from '../../web/platform.js';
import { sfx } from '../../web/sound.js';

const { min, max, round, floor, sin } = Math; export const SP = (n) => `/sprites/${n}.webp`; export const INK = '#4a2c10'; export const SUB = '#74553a'; export const HEAD = '#7a4416'; export const GOLD = '#9a5f00';
export const UI_IMGS = ['icons/ui_back', 'evo/ui_board2', 'evo/ui_lock2', 'icons/ui_star_gold', ...['l', 'm', 'r'].flatMap((p) => [`ui/btn_yellow_${p}`, `ui/btn_cream_${p}`])];

export function makeUi(st) {
  const { ctx: c, rr } = st; const k = () => min(st.w / 400, st.h / 620); const VW = () => st.w / k(); const VH = () => st.h / k();
  const top = () => { const q = capsule(); return q ? { mid: (q.top + q.bottom) / 2 / k(), R: q.left / k() - 8, b: q.bottom / k() + 10 } : { mid: 30, R: VW() - 12, b: 56 }; };
  const img = (s) => st.img(SP(s)); const ok = (i) => st.ok(i);
  const pic = (s, x, y, w, q = {}) => { const i = img(s); if (!ok(i)) return 0; const h = q.h ?? (w * i.height) / i.width; c.save(); c.translate(x, y); if (q.rot) c.rotate(q.rot); c.scale((q.flip ? -1 : 1) * (q.sx || 1), q.sy || 1); if (q.a != null) c.globalAlpha *= max(0, q.a); c.drawImage(i, -w / 2, q.foot ? -h * q.foot : -h / 2, w, h); c.restore(); return h; };
  const cell = (s, n, cols, rows, x, y, w) => { const i = img(s); if (!ok(i)) return; const a = i.width / cols; const b = i.height / rows; c.drawImage(i, (n % cols) * a, floor(n / cols) * b, a, b, x - w / 2, y - (w * b) / a / 2, w, (w * b) / a); };
  const cover = (s, x, y, w, h, py = 0.5) => { const i = img(s); if (!ok(i)) return; const q = max(w / i.width, h / i.height); const a = w / q; const b = h / q; c.drawImage(i, (i.width - a) / 2, (i.height - b) * py, a, b, x, y, w, h); };
  const font = (s, b) => `${b ? 700 : 400} ${s}px ${b ? '"PingFang SC","Microsoft YaHei",sans-serif' : '"GG Kuaile","PingFang SC","Microsoft YaHei",sans-serif'}`;
  const tx = (t, x, y, s = 16, col = INK, al = 'center', q = {}) => { c.font = font(s, q.b); c.textAlign = al; c.textBaseline = 'middle'; if (q.line) { c.lineWidth = q.lw || 4; c.lineJoin = 'round'; c.strokeStyle = q.line; c.strokeText(t, x, y); } c.fillStyle = col; c.fillText(t, x, y); };
  const wide = (t, s, b) => { c.font = font(s, b); return c.measureText(t).width; };
  const wrap = (t, w, s, b = true) => { c.font = font(s, b); let l = ''; const out = []; for (const ch of String(t)) { if (c.measureText(l + ch).width > w && !/[，。！？、：]/.test(ch)) { const d = /[\d%+]/.test(ch) && l.match(/^(.*[^\d+%])([\d+%]+)$/); /* 数字不拆成两行 */ out.push(d ? d[1].trim() : l); l = d ? d[2] + ch : ch.trim(); } else l += ch; } if (l) out.push(l); return out; };
  const para = (t, x, y, w, s, col = INK, al = 'center') => { const l = wrap(t, w, s); l.forEach((q, i) => tx(q, x, y + i * s * 1.4, s, col, al, { b: true })); return l.length; };
  const fit = (t, x, y, w, s, col = INK, al = 'center', q = {}) => { const n = wide(t, s, q.b); tx(t, x, y, n > w ? max(11, floor((s * w) / n)) : s, col, al, q); };
  const hit = (x, y, w, h, fn) => { const q = k(); st.hit(x * q, y * q, w * q, h * q, fn); };
  const btn = (x, y, w, h, t, fn, kind = 'yellow', s = h > 50 ? 20 : 17) => { const e = h * 0.6; const p = ['l', 'm', 'r'].map((n) => img(`ui/btn_${kind}_${n}`)); if (p.every(ok)) { c.drawImage(p[1], x + e - 1, y, w - e * 2 + 2, h); c.drawImage(p[0], x, y, e, h); c.drawImage(p[2], x + w - e, y, e, h); } else { rr(x, y, w, h, h / 2); c.fillStyle = kind === 'yellow' ? '#ffc83a' : '#fff3d6'; c.fill(); } fit(t, x + w / 2, y + h * 0.44 - s * 0.02, w - h * 0.6, s, kind === 'yellow' ? '#5a3d00' : '#6d4320'); hit(x, y, w, h, () => { sfx.tap(); fn(); }); };
  const pill = (x, y, w, h, col = 'rgba(40,24,10,.78)') => { rr(x, y, w, h, h / 2); c.fillStyle = col; c.fill(); }; // 九宫格：四个角不变形，边拉长。C 原图上角有多大，B 画出来多大
  const nine = (s, C, B, x, y, w, h) => { const i = img(s); if (!ok(i)) return false; const X = [0, C, i.width - C, i.width]; const Y = [0, C, i.height - C, i.height]; const x2 = [x, x + B, x + w - B, x + w]; const y2 = [y, y + B, y + h - B, y + h]; for (let a = 0; a < 3; a++) for (let e = 0; e < 3; e++) c.drawImage(i, X[a], Y[e], X[a + 1] - X[a], Y[e + 1] - Y[e], x2[a] - 0.3, y2[e] - 0.3, x2[a + 1] - x2[a] + 0.6, y2[e + 1] - y2[e] + 0.6); return true; };
  const board9 = (x, y, w, h) => { if (!nine('evo/ui_board2', 140, 56, x, y, w, h)) { rr(x, y, w, h, 12); c.fillStyle = '#f3dfb4'; c.fill(); } }; // 羊皮纸板：局外几页放字的地方
  const paper = (x, y, w, h, r = 16, col = '#fffaf0', line = '#d9b77a', lw = 1.5) => { rr(x, y, w, h, r); c.fillStyle = col; c.fill(); if (lw) { c.lineWidth = lw; c.strokeStyle = line; c.stroke(); } };
  const bar = (x, y, w, h, u, col, back = '#e6d3ae') => { pill(x, y, w, h, back); if (u > 0) pill(x, y, max(h, w * min(1, u)), h, col); };
  const panel = (x, y, w, h) => board9(x - 4, y - 4, w + 8, h + 8);
  const shadow = (x, y, w) => { c.fillStyle = 'rgba(30,40,10,.26)'; c.beginPath(); c.ellipse(x, y, w, w * 0.36, 0, 0, 6.29); c.fill(); };
  const lock = (x, y, s = 26) => pic('evo/ui_lock2', x, y, s * 0.92);

  // ---------- 弹框：title 标题；rows 从上往下 [高, 画(x, y, 宽)]；btns [字, 点了做什么, 颜色]，一排排开。块和块之间都隔 12，左右 30、上下 34（木框自己占 16） ----------
  const PAD = 30; const PY = 34; const GAP = 12;
  const dlg = ({ title, sub = '', rows = [], btns = [], w = 384, tall = 48, keep = 0 }) => {
    const W = VW(); const H = VH(); const pw = min(W - 16, w); const iw = pw - PAD * 2; const bh = btns.length ? tall : 0; const subs = sub ? wrap(sub, iw, 14) : []; const hh = 30 + (subs.length ? 4 + subs.length * 20 : 0); const h = PY * 2 + hh + rows.reduce((a, r) => a + GAP + r[0], 0) + (bh ? GAP + bh : 0); const x = (W - pw) / 2; const lo = max(keep, top().b); const y = max(min(lo, H - h - 6), lo + (H - lo - h) / 2);
    hit(-9, -9, W + 18, H + 18, () => {}); panel(x, y, pw, h); fit(title, W / 2, y + PY + 13, iw, 23, HEAD); subs.forEach((t, i) => tx(t, W / 2, y + PY + 43 + i * 20, 14, SUB, 'center', { b: true })); let q = y + PY + hh; for (const [rh, draw] of rows) { q += GAP; draw(x + PAD, q, iw); q += rh; } if (bh) { q += GAP; const n = btns.length; const g = 10; const one = n === 1 ? min(220, iw) : (iw - g * (n - 1)) / n; const x0 = W / 2 - (one * n + g * (n - 1)) / 2; btns.forEach(([t, fn, kind], i) => btn(x0 + i * (one + g), q, one, bh, t, fn, kind || 'yellow')); } return { x, y, w: pw, h };
  };

  // ---------- 缩好的小图：一种怪一格一个方向存一张，画一百多只也只是贴小图。dark：没见过的样子只露一个影子（填颜色）；填 'fade' 是整张褪色，还没拿到的都用它，和没激活的卡牌一个样 ----------
  const small = new Map(); const board = (w, h) => { const cv = document.createElement('canvas'); cv.width = max(1, round(w)); cv.height = max(1, round(h)); return [cv, cv.getContext('2d')]; }; const dens = () => (k() * c.canvas.width) / st.w;
  const tiny = (s, n, cols, flip, h, dark = '') => { const i = img(s); if (!ok(i)) return null; const key = `${s}|${n}|${flip}|${h}|${dark}`; let v = small.get(key); if (v) return v; const q = dens(); const cw = i.width / cols; const w = (h * cw) / i.height; v = { w, h, i, sx: n * cw, cw, flip }; try { const [cv, d] = board(w * q, h * q); if (flip) { d.translate(cv.width, 0); d.scale(-1, 1); } d.drawImage(i, n * cw, 0, cw, i.height, 0, 0, cv.width, cv.height); if (dark === 'fade') { d.globalCompositeOperation = 'source-atop'; d.globalAlpha = 0.6; d.fillStyle = '#efe6d0'; d.fillRect(0, 0, cv.width, cv.height); } else if (dark) { d.globalCompositeOperation = 'source-in'; d.fillStyle = dark; d.fillRect(0, 0, cv.width, cv.height); } v.cv = cv; } catch { v.cv = null; } small.set(key, v); return v; };
  const stamp = (v, x, y, sy = 1) => { if (!v) return; if (v.cv) c.drawImage(v.cv, x - v.w / 2, y - v.h * sy, v.w, v.h * sy); else { c.save(); c.translate(x, y); if (v.flip) c.scale(-1, 1); c.drawImage(v.i, v.sx, 0, v.cw, v.i.height, -v.w / 2, -v.h * sy, v.w, v.h * sy); c.restore(); } };
  return { c, st, k, VW, VH, top, img, ok, pic, cell, cover, tx, wide, wrap, para, fit, hit, btn, pill, paper, bar, panel, nine, board9, shadow, lock, dlg, tiny, stamp, board, dens, small, rr, sin };
}
