// ⚠️ 自动生成：从 public/js 复制过来，不要在这里改。改 public/js 里的原文件，再运行 scripts/sync-core.sh
// 横着跑的两个游戏（蘑菇跑跑、花园突击队）共用：踩地、撞墙、顶砖，和铺地面、远处的风景
//   人和怪的 x 是中间、y 是脚底；地面顶上 y = 0，往上是负的。砖：{ x, y, w, h, one 只能从上面踩 }
import { W } from './kit.js';
const { min, max, floor } = Math;
export function walk(o, dt, solids) {
  const s = dt / 1000; const hw = o.w / 2; o.wall = 0; o.head = null; let x = o.x + o.vx * s; for (const b of solids) if (!b.one && !b.off && x + hw > b.x && x - hw < b.x + b.w && o.y > b.y + 5 && o.y - o.h < b.y + b.h - 2) { if (o.x <= b.x + b.w / 2) { x = min(x, b.x - hw); o.wall = 1; } else { x = max(x, b.x + b.w + hw); o.wall = -1; } } o.x = x;
  let y = o.y + o.vy * s; o.on = null; if (o.vy >= 0) { for (const b of solids) if (!b.off && x + hw - 3 > b.x && x - hw + 3 < b.x + b.w && o.y <= b.y + 6 && y >= b.y && !(b.one && o.thru > 0)) { if (!o.on || b.y < o.on.y) o.on = b; } if (o.on) { y = o.on.y; o.vy = 0; } } else for (const b of solids) if (!b.one && !b.off && x + hw - 4 > b.x && x - hw + 4 < b.x + b.w && o.y - o.h >= b.y + b.h - 6 && y - o.h < b.y + b.h) { y = b.y + b.h + o.h; o.vy = 30; if (!o.head || Math.abs(b.x + b.w / 2 - x) < Math.abs(o.head.x + o.head.w / 2 - x)) o.head = b; } o.y = y;
}
export const hitBox = (a, b, k = 0) => Math.abs(a.x - b.x) < (a.w + b.w) / 2 - k && a.y > b.y - b.h + k && b.y > a.y - a.h + k;
// 远处：一张能左右接起来的宽图，走得慢一点
//   mir：图的左右接不上时，隔一张翻过来铺
export function far(K, src, cam, gy, mir) { const { ctx } = K; const i = K.img(src); const h = gy - K.y0 + 70; ctx.fillStyle = '#7cc6ee'; ctx.fillRect(0, 0, W, K.H); const gr = ctx.createLinearGradient(0, gy + 50, 0, K.H); gr.addColorStop(0, '#4f8a35'); gr.addColorStop(0.5, '#2f4a20'); gr.addColorStop(1, '#22301a'); ctx.fillStyle = gr; ctx.fillRect(0, gy + 50, W, K.H - gy); if (!K.ok(src)) return; const w = (h * i.width) / i.height; let n = Math.floor((cam * 0.35) / w); for (let x = n * w - cam * 0.35; x < W; x += w, n++) { if (mir && n % 2) { ctx.save(); ctx.translate(x + w + 0.8, 0); ctx.scale(-1, 1); ctx.drawImage(i, 0, K.y0 - 4, w + 0.8, h); ctx.restore(); } else ctx.drawImage(i, x, K.y0 - 4, w + 0.8, h); } }
// 一段地：上面草皮，底下泥一直铺到屏幕底（隔一层倒过来铺，深浅接得上，看不出横缝）
export function soil(K, x, y, w, name, r, e, h, bottom) { const { ctx } = K; if (x > W + 5 || x + w < -5) return; ctx.fillStyle = '#7a4622'; ctx.fillRect(x + 2, y + 8, w - 4, bottom - y); for (let yy = y + h - 12, n = 0; yy < bottom; yy += 38, n++) { ctx.save(); if (n % 2) { ctx.translate(0, yy * 2 + 38.6); ctx.scale(1, -1); } K.bar('mush_tile', [196, 104, 86, 40], 2, x + 2, yy, w - 4, 38.6); ctx.restore(); } ctx.fillStyle = '#4a2810'; ctx.fillRect(x, y + 14, 2.5, bottom); ctx.fillRect(x + w - 2.5, y + 14, 2.5, bottom); K.bar(name, r, e, x - 2, y - 9, w + 4, h); void floor; }
