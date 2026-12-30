// ⚠️ 自动生成：从 public/js 复制过来，不要在这里改。改 public/js 里的原文件，再运行 scripts/sync-core.sh
// 雾海传说：按下「强化」「锻造」「打造」以后、结果出来以前，中间那一小段演出（12-30）
//   成没成、扣多少、得到哪件，在按下那一刻就算好、存好了（shops.js 的 perform）。这里只管演：半路关掉、切走，不会多扣，也不会丢
//   现在先放一小下敲打顶着；以后换成炉子动画，只改这个文件：
//   showMs(p) 演多久（毫秒）；drawShow({ ui, c, K }, B, p) 每帧画一次，B = { x, y, w, h } 是空出来的那一块，别画到外面
//   p = { k: 'plus' 强化 | 'forge' 锻造 | 'craft' 打造, ok 成没成, ic 图标, q 品质, from, to 从 +几 到 +几, t 演了几毫秒, ms 一共多少毫秒 }；手指点一下就跳过
const { sin, abs, PI, min } = Math;
export const showMs = () => 620;
export function drawShow({ ui, c }, B, p) {
  const u = min(1, p.t / p.ms); const z = min(84, B.w * 0.42, B.h * 0.4); const x = B.x + B.w / 2; const y = B.y + B.h / 2; const hit = abs(sin(u * PI * 3)); // 敲三下
  c.save(); c.globalAlpha = 0.16 + 0.2 * hit; const g = c.createRadialGradient(x, y, z * 0.2, x, y, z * 1.25); g.addColorStop(0, '#ffb45a'); g.addColorStop(1, 'rgba(255,180,90,0)'); c.fillStyle = g; c.fillRect(x - z * 1.25, y - z * 1.25, z * 2.5, z * 2.5); c.restore();
  ui.slot(x - z / 2, y - z / 2 + hit * 3, z, { q: p.q, ic: p.ic, ghost: p.ghost, id: null });
}
