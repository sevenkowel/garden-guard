// ⚠️ 自动生成：从 public/js 复制过来，不要在这里改。改 public/js 里的原文件，再运行 scripts/sync-core.sh
// 左轮普攻时人怎么动（2027-01-01，主人：「两腿分太开、蹲太狠」「拿枪不自然」「打枪太软」）。只算姿势，画面在 rev-view.js，规则还在 wk.js
//   人基本站直，头不低于站直的 92%；站直不等于腿不动（01-01 补）：等着打两脚 28%；开打前脚往前迈一点、身子压低一点（一枪一枪点射 35% 上下），快打那一轮和大子弹迈到 40%～45%、腰和肩一起送出去，打完收回来站直。不劈腿、不下蹲。scripts/mini-test/rev-look.mjs 会量
//   后坐力一节一节传：枪先往上弹 → 手腕、手肘往回收 → 肩膀被顶一下 → 腰和头最后跟上；连着打时上一枪没压回来，下一枪接着往上叠
//   走着打：腿照走路的步子走，只有上半身在开枪
const { exp, max, min, sin, tanh } = Math; const mix = (a, b, u) => a + (b - a) * u;
export const RV = { t: 0, shots: [], n: 0.4, f: 0.4, lead: 'n', aim: 0, el: 0, up: 0, st: 0, wd: 0 }; // st：步子迈开多少（0 站着、1 最大），wd：出手前往后收的那一下； // el：枪抬高几度（打飞在半空的怪），up：要抬到几度
// 一枪的力道随时间：猛地顶上去（10 毫秒级），再压回来，压过头一点点；留一小截慢慢散，连打时就会叠
const E = (t) => (t <= 0 ? 0 : (1 - exp(-t / 0.009)) * (0.9 * exp(-t / 0.056) + 0.14 * exp(-t / 0.3)) - 0.1 * exp(-(((t - 0.21) / 0.06) ** 2)));
const rec = (h, lag, top = 1.7) => { let v = 0; for (const s of RV.shots) if (!h || s.h === h || s.h === 'b') v += s.k * E(RV.t - s.t - lag); return v > 0 ? top * tanh(v / top) : v; };
// 枪和小臂单独一条线：出火那一帧枪是平的，下一两帧猛地跳上去，再压回来；同一只手又开火时，上一枪剩下的马上压平，所以连打时每一枪都看得到「平、跳、压回」
const K = (t, k) => (t <= 0 ? 0 : (1 - exp(-t / 0.007)) * exp(-t / (k > 1.3 ? 0.07 : 0.043)) * 1.25);
const jump = (h, lag) => { let v = 0; let last = 9; for (const s of RV.shots) if (s.h === h || s.h === 'b') { v += s.k * K(RV.t - s.t - lag, s.k); last = s.t; } if (last < 9) { const t = RV.t - last; if (t < lag) v *= exp(-t / 0.006); } return min(1.7, v); };
export const revFire = (h, k = 1) => { RV.shots.push({ h, k, t: RV.t }); RV.aim = 0.42; if (h !== 'f') RV.n = 1; if (h !== 'n') RV.f = 1; };
export const revReset = () => { RV.shots = []; RV.aim = RV.el = RV.up = RV.st = RV.wd = 0; RV.n = RV.f = 0.4; };
// wind：刚开始新的一下，先往后收多少；step：这一下步子迈多大。lead：这一下轮到哪只手（n 近、f 远、b 两只一起）；先把它送出去，另一只收回来一点
export function revStep(dt, lead, step = 0, wind = 0) { RV.wd = max(wind, RV.wd * exp(-dt / 0.045)); RV.st += (step - RV.st) * min(1, dt * (step > RV.st ? 30 : 9));  RV.t += dt; RV.aim = max(0, RV.aim - dt); if (lead) RV.lead = lead; RV.shots = RV.shots.filter((s) => RV.t - s.t < 1.2); const k = min(1, dt * 26); if (RV.aim <= 0) RV.up = 0; RV.el += (RV.up - RV.el) * min(1, dt * 46); const on = RV.aim > 0 || lead; RV.n += ((on && RV.lead !== 'f' ? 1 : 0.35) - RV.n) * k; RV.f += ((on && RV.lead !== 'n' ? 1 : 0.35) - RV.f) * k; }
export function revPose(T, base, legs, run) {
  const b = sin(T * 3.4); const gN = jump('n', 0.024); const gF = jump('f', 0.024); const eN = jump('n', 0.032); const eF = jump('f', 0.032); const sN = rec('n', 0.04); const sF = rec('f', 0.04); const w = rec('', 0.058); const hd = rec('', 0.076); /* 开火那一格枪还是平的，火和子弹朝前；下一格枪才弹起来 */ const n = RV.n; const f = RV.f; const heavy = max(0, ...RV.shots.filter((s) => RV.t - s.t < 0.22).map((s) => s.k));
  const st = RV.st; const wd = RV.wd; const dip = st * (0.05 + 0.03 * max(0, w));
  const o = { ...base, two: 0, bk: 0, lean: 6 + b * 0.8 - 11 * w + 10 * st - 12 * wd, head: -3.5 - b * 0.6 + 7 * w - 7 * hd - 6 * st + 6 * wd, hx: 0.015 - 0.07 * w + 0.09 * st - 0.07 * wd, hy: 0.018 + b * 0.008 + 0.018 * w + dip + 0.02 * wd, hipr: 2 - 3 * w + 5 * st - 4 * wd, tw: 9 * (n - f) - 10 * sN + 10 * sF + 6 * st - 12 * wd, br: b * 0.008,
    n: [mix(66, 22, n) + 20 * eN + b, mix(-16, -3, n) - 40 * eN - b], w: mix(-10, -1, n) - 40 * gN, f: [mix(58, 14, f) + 18 * eF - b, mix(-20, -2, f) - 38 * eF + b], w2: mix(-12, 0, f) - 38 * gF,
    a: [-0.27 - 0.03 * st, 0, 14 * st], b: [0.2 + 0.25 * st + 0.02 * w * st, 0.02 * wd, -6 * wd], face: heavy > 1.3 ? 'head3' : 'head2' };
  if (RV.el > 0.5 || RV.el < -0.5) { /* 往上抬，或者往下压着瞄矮个子的胸口 */ const e = RV.el; o.n = o.n.map((v) => v - e); o.f = o.f.map((v) => v - e); o.w -= e; o.w2 -= e; o.lean -= e * 0.22; o.head -= e * 0.2; }
  if (run > 0.01) { for (const k of ['a', 'b']) o[k] = o[k].map((v, i) => mix(v, legs[k][i], run)); o.hy = mix(o.hy, legs.hy + 0.018 * w, run); o.hipr = mix(o.hipr, legs.hipr, run); o.hw = (legs.hw || 0) * run; o.lean += 3 * run; }
  return o;
}
