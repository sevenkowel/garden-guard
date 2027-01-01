// ⚠️ 自动生成：从 public/js 复制过来，不要在这里改。改 public/js 里的原文件，再运行 scripts/sync-core.sh
// 巨剑普攻的画面（12-31 第二版，主人：「势大力沉」）：横抡扫出一大片，砸下去地裂到前面、石块往上崩、尘浪往两边推
//   图一款一张 gt_<地方>.webp（颜色跟着剑走），位置 great-art.js，都由 scripts/ship-dungreat.py 出，别手改
//   规矩：剑光两三帧就过去；裂缝、石块、尘土都在怪身后，地上有危险圈时一起淡下去，怪、数字、圈一直看得见
import { GREAT as G } from './great-art.js'; import { lowMem } from '../../web/platform.js';
const Z0 = lowMem ? 0.5 : 1; const { min, max } = Math; const has = (r) => (G.rgb[r] ? r : 'b');
export const greatImg = (reg) => `gt_${has(reg)}${lowMem ? '_s' : ''}`; export const greatRgb = (reg) => G.rgb[has(reg)];
// 一样东西一串：[到第几毫秒, 哪张, 多浓, 画多大]。最后一格慢慢淡掉
const T = {
  a: [[52, 'a0', 0.96, 1], [150, 'a1', 0.85, 1.03]], b: [[56, 'b0', 0.96, 1], [160, 'b1', 0.88, 1.02]],
  crack: [[70, 'c0', 1, 1.3], [560, 'c1', 1, 1.45]], cool: [[1300, 'c2', 0.95, 1.45]], rock: [[55, 'r0', 1, 1], [170, 'r1', 1, 1.1], [320, 'r2', 1, 1.14], [470, 'r3', 0.9, 1.14]],
  wave: [[90, 'd0', 0.9, 0.95], [280, 'd1', 0.86, 1], [560, 'd2', 0.7, 1.1]], puff: [[80, 'd0', 0.9, 0.9], [270, 'd1', 0.88, 0.82], [520, 'd2', 0.7, 0.92]], step: [[120, 'd1', 0.6, 0.3], [340, 'd2', 0.5, 0.34]], hit: [[130, 'h0', 1, 1]],
};
const HOLD = { crack: 0.5, cool: 0.45, rock: 0.4, wave: 0.2, puff: 0.2, step: 0.2, hit: 0.5, a: 0.3, b: 0.3 };
export function makeGreat(V) {
  const { c } = V; let l = []; const push = (k, x, y, z, f, o = {}) => { l.push({ k, x, y, z, f, t: 0, under: 1, ...o }); };
  return {
    get n() { return l.length; }, clear() { l = []; },
    // 剑光：横抡贴着剑尖，下砸落在砸的那一点；人往前冲时跟着走
    swing(i, q, up) { l = l.filter((v) => v.k !== 'a' && v.k !== 'b'); if (i) push('b', q.x + q.face * 148, q.y, 2, q.face, { under: 0, h: q, x0: q.x }); else push('a', q.x + q.face * 226, q.y, q.z + up + 92, q.face, { under: 0, h: q, x0: q.x }); },
    dust(x, y, f) { push('puff', x, y, 0, f); }, foot(x, y, f) { push('step', x, y, 0, f); }, hit(x, y, z, f) { push('hit', x, y, z, f, { under: 0 }); },
    crash(x, y, f) { push('cool', x, y - 4, 0, f, { t: -260 }); push('crack', x, y - 4, 0, f); push('wave', x, y - 12, 0, f); push('rock', x, y - 6, 0, f); },
    step(dt) { for (const q of l) q.t += dt * 1000; l = l.filter((q) => q.t < T[q.k][T[q.k].length - 1][0]); },
    paint(under) {
      if (!l.length) return; const im = V.img(greatImg(V.look())); if (!V.ok(im)) return; const dim = V.zones?.().length ? 0.4 : 1; c.save(); const g0 = c.globalAlpha;
      for (const q of l) {
        if (q.t < 0 || (q.k !== 'a' && !!q.under !== !!under)) continue; const R = T[q.k]; const i = R.findIndex((v) => q.t < v[0]); if (i < 0) continue; const [t1, n, al, k] = R[i]; const t0 = i ? R[i - 1][0] : 0; const u = (q.t - t0) / (t1 - t0); const s = G.p[n]; const last = i === R.length - 1; const h = HOLD[q.k];
        const a = al * (last && u > h ? 1 - (u - h) / (1 - h) : 1) * (q.under ? dim : 1); const w = k * (q.k === 'crack' && !i ? 0.75 + 0.25 * u : q.k === 'wave' || q.k === 'puff' || q.k === 'step' ? 0.92 + 0.12 * u : 1);
        c.save(); c.translate(V.sx(q.x + (q.h ? q.h.x - q.x0 : 0)), V.sy(q.y, q.z)); c.scale(q.f * w, w); c.globalAlpha = g0 * max(0, min(1, a)); const cut = q.k === 'a' && !under ? 0.6 : 0; /* 横抡：怪和人站在弧里面，只有最前面那道亮刃从脚前扫过去，不盖住怪 */ c.drawImage(im, s[0] * Z0, (s[1] + s[3] * cut) * Z0, s[2] * Z0, s[3] * (1 - cut) * Z0, s[4], s[5] + s[7] * cut, s[6], s[7] * (1 - cut)); c.restore();
      } c.restore();
    },
  };
}
