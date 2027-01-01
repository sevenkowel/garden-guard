// 素材盘点用：在自测假人玩游戏时，记下画布上每张图画了多大、有没有左右翻过来、有没有被压扁
//   AUDIT=组名 node --import ./scripts/art-audit/draw-rec.mjs scripts/mini-test/bg-play.mjs tank
//   → scripts/mini-test/out/audit/draw/<组名>.json：{ 图: { n, w, h（手机像素，中位数）, wx（最大）, l, r（朝左朝右各几次）, sq（最扁时宽高比是原来的几倍） } }
import fs from 'node:fs'; import path from 'node:path'; import { createRequire } from 'node:module'; import { fileURLToPath } from 'node:url';
const TAG = process.env.AUDIT;
if (TAG) {
  const OUT = fileURLToPath(new URL('../mini-test/out/audit/draw/', import.meta.url)); fs.mkdirSync(OUT, { recursive: true });
  const { createCanvas, Image } = createRequire(new URL('../mini-test/bg-lib.mjs', import.meta.url))('@napi-rs/canvas');
  const P = Object.getPrototypeOf(createCanvas(1, 1).getContext('2d')); const getT = P.getTransform; const rec = {}; const real = new Map(); const inner = new WeakMap(); let k = 0;
  const pathOf = (im) => { let s = im.src; if (typeof s !== 'string' || !s) return ''; s = decodeURIComponent(s.replace(/^https?:\/\/[^/]+/, '').split('?')[0]); if (!s.includes('/sprites/') || !s.startsWith('/sprites')) { if (!real.has(s)) { let r = s; try { r = fs.realpathSync(s); } catch { /* 已经删了 */ } real.set(s, r); } s = real.get(s); } const i = s.indexOf('/sprites/'); return i < 0 ? '' : s.slice(i + 9); };
  const add = (p, w, h, flip, sq) => { const o = rec[p] ||= { n: 0, l: 0, r: 0, sq: 9, ws: [], hs: [] }; o.n++; o[flip ? 'l' : 'r']++; o.sq = Math.min(o.sq, sq); if (o.ws.length < 400) { o.ws.push(w); o.hs.push(h); } else { const i = o.n % 400; o.ws[i] = w; o.hs[i] = h; } };
  const note = (ctx, im, a) => {
    if (!im || !(im.width > 0)) return; const isC = !(im instanceof Image); const src = isC ? inner.get(im) : pathOf(im); if (!src || (isC && !src.size)) return;
    const [sw, sh, dw, dh] = a.length >= 8 ? [a[2], a[3], a[6], a[7]] : a.length >= 4 ? [im.width, im.height, a[2], a[3]] : [im.width, im.height, im.width, im.height];
    const t = getT.call(ctx); const sx = Math.hypot(t.a, t.b); const sy = Math.hypot(t.c, t.d); const flip = (t.a * t.d - t.b * t.c) * Math.sign(dw || 1) * Math.sign(dh || 1) < 0; const cv = ctx.canvas; const W = Math.abs(dw) * sx; const H = Math.abs(dh) * sy;
    if (!W || !H) return; const sq = (W / Math.abs(sw || 1)) / (H / Math.abs(sh || 1));
    const main = cv.requestAnimationFrame && cv.width >= 300; // 屏幕上的那张；别的是先缩好的小图
    if (!main) { let m = inner.get(cv); if (!m) inner.set(cv, m = new Map()); if (!isC) { if (m.size < 60) m.set(src, [W, H, flip, sq]); } else for (const [p, v] of src) if (m.size < 60) m.set(p, [v[0] * W / Math.abs(sw), v[1] * H / Math.abs(sh), v[2] !== flip, v[3] * sq]); return; }
    const land = cv.width > cv.height; const css = cv.width / (land ? 844 : 390);
    if (!isC) add(src, W / css, H / css, flip, sq); else for (const [p, v] of src) add(p, v[0] * W / Math.abs(sw) / css, v[1] * H / Math.abs(sh) / css, v[2] !== flip, v[3] * sq);
  };
  let base = P.drawImage; const own = new WeakMap(); const deep = { on: 0 };
  const wrap = (f) => function (im, ...a) { if (!deep.on) { k++; if (k < 4000 || k % 3 === 0) { try { note(this, im, a); } catch { /* 记不上就算了 */ } } } deep.on++; try { return f.call(this, im, ...a); } finally { deep.on--; } };
  Object.defineProperty(P, 'drawImage', { configurable: true, get() { return own.get(this) || base; }, set(f) { if (this === P) base = f; else own.set(this, wrap(f)); } }); base = wrap(base);
  const mid = (l) => { const s = [...l].sort((a, b) => a - b); return Math.round(s[s.length >> 1] * 10) / 10; };
  const dump = () => { const o = {}; for (const [p, r] of Object.entries(rec)) o[p] = { n: r.n, w: mid(r.ws), h: mid(r.hs), wx: Math.round(Math.max(...r.ws)), l: r.l, r: r.r, sq: Math.round(r.sq * 100) / 100 }; fs.writeFileSync(path.join(OUT, `${TAG}.json`), JSON.stringify(o)); };
  process.on('exit', dump);
}
