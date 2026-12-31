// ⚠️ 自动生成：从 public/js 复制过来，不要在这里改。改 public/js 里的原文件，再运行 scripts/sync-core.sh
import { document } from '../../dom/globals.js';
// 鲸背码头三个大王画面里共用的小东西（12-31）：水花、水珠、发亮的一团光、按高度画道具、主角被大王挡住时头上那个小箭头。别处的大王不用它
const { min, max, random, abs, PI, sin, cos } = Math; const cl = (v, a = 0, b = 1) => max(a, min(b, v));
export const SEA = ['#bfeaf2', '#7cc8dc', '#e8fbff']; export const STONE = ['#8d8672', '#6f7a80', '#a79b80']; export const WOOD = ['#8a6a48', '#6b4f34', '#a98a60'];
export function pierKit(V, P, K, id) {
  const { c, sx, sy, bit, dust, add, crack, quakes, snd, tx, now } = V; const A = P.ART;
  const tall = (n, x, y, h, o = {}) => { const M = A[o.base || n]; if (M) K.prop(n, x, y, (h * M[3]) / M[4], o); }; // 同一样的几张用 base 那张定大小，换图时不会忽大忽小
  const sun = {}; const glow = (x, y, r, a, col = '255,214,110') => { let s = sun[col]; if (!s) { s = sun[col] = document.createElement('canvas'); s.width = s.height = 64; const q = s.getContext('2d'); const d = q.createRadialGradient(32, 32, 1, 32, 32, 32); d.addColorStop(0, `rgba(${col},1)`); d.addColorStop(1, `rgba(${col},0)`); q.fillStyle = d; q.fillRect(0, 0, 64, 64); } c.globalCompositeOperation = 'lighter'; c.globalAlpha = cl(a); c.drawImage(s, x - r, y - r, r * 2, r * 2); c.globalAlpha = 1; c.globalCompositeOperation = 'source-over'; };
  const shade = (x, y, r, a = 0.3) => { c.fillStyle = `rgba(12,16,24,${a})`; c.beginPath(); c.ellipse(x, y, r, r * 0.34, 0, 0, 7); c.fill(); };
  const drops = (x, y, z, n, v = 1, col = SEA) => { for (let i = 0; i < n; i++) bit('dot', x + (random() - 0.5) * 60, y, z, (random() - 0.5) * 340 * v, (80 + random() * 220) * v, 0.8, 2.5 + random() * 3.5, col[i % col.length], 620); };
  const slam = (x, y, w = 260, col = STONE) => { crack(x, y + 4, w, 1.9, 1); dust(x, y, w * 0.8, 14); add('shock', x, y, 0, w * 1.1, 0.36, { b: 1 }); K.rocks(x, y, 14, col); quakes([[0, 14], [0.14, 8], [0.3, 4]]); snd('slam'); };
  const stars = (e, s, up = 12) => { const M = A[s.n]; const k = P.K(e); const hx = sx(s.wx) + M[9] * k * s.face; const hy = sy(s.wy) - M[4] * k; for (let i = 0; i < 4; i++) { const a = now() * 4 + (i * PI) / 2; tx('★', hx + cos(a) * 38, hy - up + sin(a) * 8, 15 + 4 * sin(a), '#ffe07a', 'center'); } };
  // 主角站在大王身后：身子被挡住了，头上点一个往下指的箭头，脚下画一圈，看得出自己在哪儿
  const where = () => { const g = V.g; const h = g?.h; const b = g?.boss; if (!b || b.pic !== id || b.dead || h.hp <= 0 || h.y >= b.y || g.st !== 'fight') return; const s = P.get(b); const M = A[s.n]; if (!M) return; const k = P.K(b); const mid = s.wx + (M[3] / 2 - M[5]) * k * s.face; if (abs(h.x - mid) > M[3] * k * 0.42 || M[4] * k < 90) return; const x = sx(h.x); K.ring(x, sy(h.y), 30, '#fff6c0', 3, 0.85); K.arrow(x, sy(h.y, h.z) - 136 - abs(sin(now() * 5)) * 7, '#fff0a0'); };
  return { tall, glow, shade, drops, slam, stars, where };
}
