// ⚠️ 自动生成：从 public/js 复制过来，不要在这里改。改 public/js 里的原文件，再运行 scripts/sync-core.sh
// 圆角框（2027-01-02，TAI-114）：手机微信的画布没有 roundRect，一用画面就停住（打敲钟的大王时）。凡是要画圆角框的都用这一个，网页和手机画出来一样
//   roundRect(c, x, y, 宽, 高, 圆角)：c 是画布的 2d。和画布自带的一样，只添一段路径，beginPath、fill、stroke、clip 自己写
//   圆角大过一半就按一半算；宽或高是 0、是负数（往左、往上画）也不报错；不是数字就什么都不画
const { min, max, abs } = Math;
export function roundRect(c, x, y, w, h, r = 0) {
  if (!Number.isFinite(x + y + w + h)) return; if (w < 0) { x += w; w = -w; } if (h < 0) { y += h; h = -h; } r = max(0, min(abs(r) < Infinity ? r : 0, w / 2, h / 2)); if (!r) { c.rect(x, y, w, h); return; }
  const R = x + w; const B = y + h; c.moveTo(x + r, y); // 每个角前面先 lineTo：有的安卓机单用 arcTo 会少画一条直边
  c.lineTo(R - r, y); c.arcTo(R, y, R, y + r, r); c.lineTo(R, B - r); c.arcTo(R, B, R - r, B, r); c.lineTo(x + r, B); c.arcTo(x, B, x, B - r, r); c.lineTo(x, y + r); c.arcTo(x, y, x + r, y, r); c.closePath();
}
