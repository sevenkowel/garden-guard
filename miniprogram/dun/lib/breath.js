// ⚠️ 自动生成：从 public/js 复制过来，不要在这里改。改 public/js 里的原文件，再运行 scripts/sync-core.sh
// 雾海传说：头顶称号的呼吸（12-31，主人定：一直百分百显示很抢视野，要一会儿 20%、一会儿 50%、一会儿 100% 地淡入淡出）。只算数，Node 里能跑
//   平常一轮 6 秒：大半时间是淡的，全亮不到 1 秒；lit() 是「先完整亮一次」，亮 2.3 秒再慢慢淡下去接着呼吸。要改快慢只改这两张表
const { max, min } = Math; const cl = (u) => max(0, min(1, u)); export const io = (u) => { u = cl(u); return u * u * (3 - 2 * u); };
// [第几秒, 多亮, 这一点变得多快]，两点之间用平滑曲线连，没有一处会跳
const CYC = [[0, 0.2, 0], [1.1, 0.2, 0], [2.35, 0.5, 0.2], [3.15, 1, 0], [4.1, 1, 0], [4.9, 0.5, -0.2], [6, 0.2, 0]]; const RISE = 2.3; // 从哪一刻起算「亮起来」
const LIT = [[0, 1, 0], [2.3, 1, 0], [3.1, 0.5, -0.3], [4.3, 0.2, 0]]; // 先完整亮一次
export const PERIOD = 6; const curve = (l, t) => { let i = 0; while (i < l.length - 2 && t >= l[i + 1][0]) i++; const [t0, a, m] = l[i]; const [t1, b, n] = l[i + 1]; const d = t1 - t0; const u = cl((t - t0) / d); const u2 = u * u; const u3 = u2 * u; return cl((2 * u3 - 3 * u2 + 1) * a + (u3 - 2 * u2 + u) * d * m + (3 * u2 - 2 * u3) * b + (u3 - u2) * d * n); };
export function makeBreath() { let t = 0; let on = 0; let up = 0; let from = 0; let a = 0; // on：正在「先完整亮一次」；up：多快亮上来
  return { get a() { return a; }, get beat() { return on ? t : max(0, t - RISE); }, get k() { return io((a - 0.5) / 0.4); }, /* 特效多强：半透明以下就不动了 */
    lit() { if (on && t < 1) return; on = 1; t = 0; from = a; up = 0; }, wait() { on = 0; up = 1; t = CYC[1][0]; a = CYC[1][1]; }, /* 旁边有人：淡着等，走开了马上开始亮 */ step(dt) { t += dt; if (on && t >= LIT[3][0]) { on = 0; t -= LIT[3][0]; } if (!on) t %= PERIOD; if (up < 1) up = min(1, up + dt / 0.35); const v = curve(on ? LIT : CYC, t); a = on && up < 1 ? from + (v - from) * io(up) : v; return a; } }; }
