// ⚠️ 自动生成：从 public/js 复制过来，不要在这里改。改 public/js 里的原文件，再运行 scripts/sync-core.sh
import { document } from '../../dom/globals.js';
// 雾海传说：头顶称号的牌子（12-31）。牌子是画好的空牌子（scripts/ship-title.py 切的，坐标在 title-art.js），字由程序写，所以放大不糊、往左走字也不翻
//   makeTitles({ c, img, ok }).draw('k_15', x, y, { cls, px 一个单位几个像素, s 大小, a 透明, t 一直走的秒数, beat 亮起来几秒了, k 特效多强 0～1, lite 简单版 })
//   x 是牌子正中，y 是牌子最底下。什么时候亮、挂在哪儿、怎么让开都在 wear.js，这里只管画
import { ART } from './title-art.js'; import { TITLE } from './items.js'; import { makeFx, SWAY } from './title-fx.js';
const { max, min, ceil } = Math; const FONT = 'kuaile, "PingFang SC", "Microsoft YaHei", sans-serif';
export const cvs = (w, h) => { const c = document.createElement('canvas'); c.width = max(1, ceil(w)); c.height = max(1, ceil(h)); return [c, c.getContext('2d')]; };
// p 哪块牌子，z 字多大（写不下自己缩），gap 字距，col 字的颜色（上、下），line 描边，fx 会动的那一套（没有就是不动的）
const GOLDY = ['#fff8d0', '#ffc845']; const PALE = ['#ffffff', '#c9d2e0'];
export const T = {
  a_f: { p: 'oak', z: 20, gap: 1.5, col: ['#fff6d6', '#f2d79a'], line: '#2a1409' }, a_s: { p: 'sky', z: 18.5, gap: 1, col: ['#ffffff', '#d5e6f7'], line: '#1b2c48' }, a_w: { p: 'whale', z: 18.5, gap: 0.8, col: ['#fff6dc', '#ecd2a0'], line: '#1c1712' }, a_i: { p: 'icefire', z: 18.5, gap: 0.8, col: ['#ffffff', '#ffdfb8'], line: '#1a0f1e' },
  u_10: { p: 'iron', z: 18, gap: 0.4, col: PALE, line: '#0d1119' }, u_15: { p: 'plus15', z: 18.5, gap: 1, col: ['#fff6d0', '#ffb45c'], line: '#240b04', pt: 'king', fx: 'ember' }, u_20: { p: 'plus20', z: 21, gap: 2.4, col: ['#ffffff', '#a9ecf2'], line: '#040d2a', pt: 'saint', fx: 'dragon' }, /* pt 借哪一套零件图 */ d_20: { p: 'card', z: 18.5, gap: 0.8, col: ['#fff4e2', '#f3c9d8'], line: '#260f28' }, v_10: { p: 'map', z: 18.5, gap: 0.8, col: ['#fff6d6', '#f0cf8e'], line: '#2a170a' }, i_40: { p: 'case', z: 19.5, gap: 1.5, col: ['#fffbe6', '#e8dca6'], line: '#0c2118' },
  p_100: { p: 'wind', z: 18.5, gap: 1.5, col: ['#ffffff', '#c2f5e6'], line: '#04302f', fx: 'wind' }, r_200: { p: 'break', z: 18.5, gap: 0.8, col: ['#ffffff', '#c4dcea'], line: '#0a1d28', fx: 'shard' }, a_z: { p: 'fog', z: 19.5, gap: 1.8, col: ['#ffffff', '#ffe2a8'], line: '#161d29', fx: 'fog' }, g_sss: { p: 'star', z: 18.5, gap: 0.8, col: ['#fffbe0', '#ffe08a'], line: '#0c1636', fx: 'star' },
  c_200: { p: 'combo', z: 19, gap: 0.6, col: ['#fffbe0', '#ffd861'], line: '#130b36', fx: 'combo' }, l_50: { p: 'master', z: 18.5, gap: 0.8, col: ['#ffffff', '#ece2cc'], line: '#0e0c0c', fx: 'ink' }, b_z: { p: 'brave', z: 20, gap: 1.8, col: GOLDY, line: '#0d1838', fx: 'cape' }, k_15: { p: 'king', z: 21, gap: 2, col: GOLDY, line: '#3a0508', fx: 'king' },
  o_50: { p: 'slayer', z: 18.5, gap: 0.8, col: ['#fff3dc', '#e8b98a'], line: '#120c16', fx: 'chain' }, n_5000: { p: 'war', z: 18.5, gap: 0.6, col: ['#fff2d4', '#ffc98a'], line: '#2b0d08', fx: 'scar' }, i_75: { p: 'vault', z: 18.5, gap: 0.8, col: ['#fffbe0', '#f4cf6a'], line: '#0b1f18', fx: 'gold' },
  awk: { p: 'saint', z: 27, gap: 6, col: ['#ffffff', '#b9dcff'], line: '#0a1a45', fx: 'saint' }, awk_fist: { p: 'fist', z: 26, gap: 6, col: ['#fffaf0', '#ffc77a'], line: '#33140a', fx: 'fist' }, awk_gun: { p: 'gun', z: 26, gap: 6, col: ['#ffffff', '#ffc4bd'], line: '#2c0a12', fx: 'gun' },
};
const of = (id, cls) => { const k = `awk_${cls}`; return T[id === 'awk' && T[k] && ART.plate[T[k].p] ? k : id]; };
export const has = (id) => !!T[id] && !!ART.plate[T[id].p]; export const words = (id) => TITLE[id]?.n || '';
export const titleImgs = (id, cls, lite) => { const t = of(id, cls); return t ? [`tt_${t.p}`, ...(t.fx && !lite ? [`tp_${t.pt || t.fx}`] : [])] : []; }; // 只下身上这一块
export function makeTitles({ c, img, ok }) {
  let stills = new Map(); let sw = null;
  // 牌子和字先合成一张小图存着，一帧只贴一次。Z：一个画面单位几个像素
  const still = (id, cls, Z) => {
    const t = of(id, cls); const im = t && img(`tt_${t.p}`); if (!im || !ok(im)) return null; const say = words(id); const key = `${id}|${cls}|${say}|${Z.toFixed(2)}`; const old = stills.get(key); if (old) return old; for (const [k, o] of stills) if (stills.size > 2) { o.cv.width = o.tv.width = 1; stills.delete(k); }
    const A = ART.plate[t.p]; const q = A.w / A.iw; const w = A.w; const h = A.ih * q; const [cv, g] = cvs(w * Z, h * Z); g.imageSmoothingQuality = 'high'; let src = im; let W = im.width; let H = im.height; while (W > cv.width * 2) { const [a, b] = cvs(W / 2, H / 2); b.imageSmoothingQuality = 'high'; b.drawImage(src, 0, 0, W, H, 0, 0, a.width, a.height); src = a; W = a.width; H = a.height; } g.drawImage(src, 0, 0, W, H, 0, 0, cv.width, cv.height); // 一半一半地缩，边才干净
    const [tv, f] = cvs(cv.width, cv.height); f.setTransform(Z, 0, 0, Z, 0, 0); const [bx, by, bw, bh] = A.box.map((v) => v * q); f.textAlign = 'left'; f.textBaseline = 'alphabetic'; f.lineJoin = 'round'; const L = [...say]; let z = t.z; let gap = t.gap; const wide = () => { f.font = `900 ${z}px ${FONT}`; return L.reduce((s, v) => s + f.measureText(v).width, 0) + gap * (L.length - 1); }; if (L.length > 4) gap = min(gap, 0.3); while (wide() > bw && z > 10) z -= 0.25;
    let x = bx + bw / 2 - wide() / 2; const y = by + bh / 2 + z * 0.355; const at = L.map((v) => { const p = x; x += f.measureText(v).width + gap; return [v, p]; }); f.lineWidth = max(2.6, z * 0.2); f.strokeStyle = t.line; for (const [v, p] of at) f.strokeText(v, p, y + 0.5); const gd = f.createLinearGradient(0, y - z * 0.8, 0, y + z * 0.1); gd.addColorStop(0.15, t.col[0]); gd.addColorStop(0.95, t.col[1]); f.fillStyle = gd; for (const [v, p] of at) f.fillText(v, p, y);
    g.drawImage(tv, 0, 0); const o = { cv, tv, w, h, q, A, top: A.body[0] * q - h, low: A.body[1] * q - h }; stills.set(key, o); return o; // top、low：板子本身的上沿、下沿（底边是 0，往上是负）
  };
  // 一道亮光从左扫到右，只亮在牌子上，字压在光上面，一直看得清
  const sweep = (S, u, col, v) => { if (u <= 0 || u >= 1 || v < 0.02) return; const W = S.cv.width; const H = S.cv.height; if (!sw || sw[0].width !== W || sw[0].height !== H) sw = cvs(W, H); const [cv, g] = sw; g.globalCompositeOperation = 'source-over'; g.clearRect(0, 0, W, H); const x = W * (1.4 * u - 0.25); const d = W * 0.11; const gd = g.createLinearGradient(x - d, 0, x + d, d * 0.8); gd.addColorStop(0, `rgba(${col},0)`); gd.addColorStop(0.5, `rgba(${col},${v})`); gd.addColorStop(1, `rgba(${col},0)`); g.fillStyle = gd; g.fillRect(0, 0, W, H); g.globalCompositeOperation = 'destination-in'; g.drawImage(S.cv, 0, 0); const o = c.globalCompositeOperation; c.globalCompositeOperation = 'lighter'; c.drawImage(cv, -S.w / 2, -S.h, S.w, S.h); c.globalCompositeOperation = o; };
  const word = (S, a = 1) => { if (a < 0.02) return; const g0 = c.globalAlpha; c.globalAlpha = g0 * a; c.drawImage(S.tv, -S.w / 2, -S.h, S.w, S.h); c.globalAlpha = g0; }; // 特效盖住了牌子以后，把字再写一遍
  const FX = makeFx({ c, img, ok, ART, sweep, word });
  return { still,
    size: (id, cls, s = 1) => { const A = ART.plate[of(id, cls).p]; const q = A.w / A.iw; return { w: A.w * s, h: A.ih * q * s, up: (A.body[0] * q + ({ p_100: 6, k_15: -15 }[id] || 0) /* 一阵风：板子两头高、中间低；王中王：自带一顶金冠，坐到金冠上面 */) * s /* 板子本身的上沿离图顶多远 */ }; },
    draw(id, x, y, o = {}) {
      const t = of(id, o.cls); const a = o.a ?? 1; const s = o.s || 1; const S = t && a > 0.01 && still(id, o.cls, (o.px || 2) * s * (o.zoom || 1)); if (!S) return false; const k = o.k ?? 0; const live = t.fx && !o.lite && k > 0.01 && ok(img(`tp_${t.pt || t.fx}`)); const g0 = c.globalAlpha; c.save(); c.translate(x, y); c.scale(s, s); c.globalAlpha = g0 * a; const v = { t: o.t || 0, b: o.beat || 0, k, cls: o.cls };
      if (live) { const w = SWAY[t.fx]?.(v); if (w) { c.translate(w[0] * k, w[1] * k); if (w[2]) c.transform(1, 0, w[2] * k, 1, 0, 0); } FX[t.fx].bk?.(S, v); } c.drawImage(S.cv, -S.w / 2, -S.h, S.w, S.h); if (live) FX[t.fx].fr?.(S, v); else if (o.lite && t.fx && k > 0.01) { sweep(S, (v.b - 0.5) / 0.9, '255,250,225', 0.6 * k); word(S, k); }
      c.restore(); c.globalAlpha = g0; return true; },
    bytes: () => { let n = sw ? sw[0].width * sw[0].height * 4 : 0; for (const q of stills.values()) n += q.cv.width * q.cv.height * 8; return n; },
    drop() { for (const q of stills.values()) q.cv.width = q.cv.height = q.tv.width = q.tv.height = 1; stills = new Map(); if (sw) sw[0].width = sw[0].height = 1; sw = null; } };
}
