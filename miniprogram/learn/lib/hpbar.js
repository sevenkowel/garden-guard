// ⚠️ 自动生成：从 public/js 复制过来，不要在这里改。改 public/js 里的原文件，再运行 scripts/sync-core.sh
import { Image } from '../../dom/globals.js';
// 怪物血条（冒险、每日对战共用）：木框槽（ui/bar_l/m/r 三段，和页面上的进度条同一套）+ 里面圆头的红条（Boss 紫色）；图没加载好先画深色底
import { watchImg } from '../../web/loading.js';
const HP_BAR = [];
export function drawHpBar(ctx, cx, y0, bw, bh, k, boss) {
  if (!HP_BAR.length) for (const s of ['l', 'm', 'r']) HP_BAR.push(watchImg(Object.assign(new Image(), { src: `/sprites/ui/bar_${s}.webp?v=1` })));
  const x0 = cx - bw / 2; const cap = bh * 0.8;
  if (HP_BAR.every((im) => im.complete && im.width > 0)) {
    ctx.drawImage(HP_BAR[0], x0, y0, cap, bh);
    ctx.drawImage(HP_BAR[1], x0 + cap - 1, y0, bw - cap * 2 + 2, bh);
    ctx.drawImage(HP_BAR[2], x0 + bw - cap, y0, cap, bh);
  } else { ctx.fillStyle = 'rgba(60,35,15,.8)'; ctx.fillRect(x0, y0, bw, bh); }
  const px = bh * 0.42; const py = bh * 0.26; const ih = bh - py * 2; const iw = (bw - px * 2) * Math.max(0, Math.min(1, k));
  if (iw <= 0) return;
  const r = Math.min(ih / 2, iw / 2); const ix = x0 + px; const iy = y0 + py;
  ctx.fillStyle = boss ? '#a24ae0' : '#ef4b3b';
  ctx.beginPath(); ctx.moveTo(ix + r, iy); ctx.arcTo(ix + iw, iy, ix + iw, iy + ih, r); ctx.arcTo(ix + iw, iy + ih, ix, iy + ih, r);
  ctx.arcTo(ix, iy + ih, ix, iy, r); ctx.arcTo(ix, iy, ix + iw, iy, r); ctx.closePath(); ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,.35)'; ctx.fillRect(ix + r * 0.6, iy + ih * 0.18, Math.max(0, iw - r * 1.2), ih * 0.22);
}
