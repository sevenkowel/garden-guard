// ⚠️ 自动生成：从 public/js 复制过来，不要在这里改。改 public/js 里的原文件，再运行 scripts/sync-core.sh
// 手炮、步枪、弩普攻时人怎么动（2027-01-01，和左轮同一套规矩：人站直、头不低于 92%，等着打两脚 28%～34%，迈步不过 45%）。只算姿势，画面在 big-view.js，规则在 wk.js
//   一眼分得开：步枪枪托抵肩，身子侧着，肩膀被顶得小幅抖，枪口一枪一枪慢慢往上飘再压回，前手推一下护木；手炮端在腰边，一炮把人推退半步、炮口高高翘起来，不坐下去；弩端平了放，弦弹回来颤一下，前手把弦拉回来搭箭，手一直没停
//   出火那一格枪都是平的，下一格才跳起来。时间（毫秒）对着 wk.js 里这种枪的 acts
const { exp, max, min, sin, tanh, PI } = Math; const mix = (a, b, u) => a + (b - a) * u; const ss = (u) => { const v = max(0, min(1, u)); return v * v * (3 - 2 * v); };
// 等着打时怎么站（acts2.js 的 STAND2 也用它，技能的头尾才接得上）
export const IDLE = {
  rfl: { lean: 4, head: -3, hx: 0, hy: 0.025, hipr: 2, tw: 4, a: [-0.26, 0, 6], b: [0.2, 0, 0], w: 16, w2: 16, n: [114, 24] },
  can: { lean: -2, head: 0, hx: -0.01, hy: 0.032, hipr: 0, tw: 0, a: [-0.28, 0, 4], b: [0.22, 0, 0], w: 9, w2: 9, n: [107, 17] },
  xbo: { lean: 4, head: -3, hx: 0, hy: 0.025, hipr: 2, tw: 2, a: [-0.25, 0, 6], b: [0.2, 0, 0], w: -12, w2: -12, n: [86, -4] },
};
export const HB0 = { rfl: 150, can: 185, xbo: 120 }; // 前手托在哪儿
export const BG = { k: '', t: 0, ta: -1, shots: [], aim: 0, au: 0, up: 0, el: 0, hb: 0, hl: 0 }; // ta 这一下打到第几毫秒（-1 没在打）；au 端起来了多少；up 要抬几度、el 已经抬了几度；hb 前手现在在哪儿，hl 抬到枪上面多高（弩：去够弦）
const R1 = { rfl: [0.008, 0.062, 1], can: [0.014, 0.15, 1.15], xbo: [0.007, 0.05, 0.6] }; // 顶上来多快、压回来多快、多重
const rec = (lag, slow = 1) => { const [a, d, k] = R1[BG.k] || R1.rfl; let v = 0; for (const s of BG.shots) { const t = BG.t - s.t - lag; if (t > 0) v += s.k * k * (1 - exp(-t / (a * slow))) * exp(-t / (d * slow)) * 1.2; } return 1.9 * tanh(v / 1.9); };
const last = () => (BG.shots.length ? BG.t - BG.shots[BG.shots.length - 1].t : 9);
const climb = () => { let v = 0; for (const s of BG.shots) { const t = BG.t - s.t; v += ss((t - 0.02) / 0.08) * exp(-max(0, t - 0.1) / 0.28); } return v; }; // 步枪：一枪一枪慢慢往上飘
const bump = (t, a, b, c, d) => (t < 0 ? 0 : ss((t - a) / (b - a)) * (1 - ss((t - c) / (d - c))));
export const bigFire = (k = 1) => { BG.shots.push({ t: BG.t, k }); BG.aim = 0.45; };
export const bigReset = () => { Object.assign(BG, { ta: -1, shots: [], aim: 0, au: 0, up: 0, el: 0, hb: 0 }); };
export function bigStep(dt, k, ta) { if (k !== BG.k) { bigReset(); BG.k = k; } BG.t += dt; BG.ta = ta; if (ta >= 0) BG.aim = max(BG.aim, 0.4); BG.aim = max(0, BG.aim - dt); BG.shots = BG.shots.filter((s) => BG.t - s.t < 1.4); BG.au += ((BG.aim > 0.16 ? 1 : 0) - BG.au) * min(1, dt * (BG.aim > 0.16 ? 34 : 13)); if (BG.aim <= 0) BG.up = 0; BG.el += (BG.up - BG.el) * min(1, dt * 46);
  BG.hb = HB0[k] - (k === 'rfl' ? 48 * bump(ta, 250, 330, 350, 440) : k === 'can' ? 34 * bump(ta, 520, 600, 620, 720) : 0); BG.hl = 0; if (k === 'xbo' && ta >= 0) { const g = bump(ta, 186, 226, 312, 360); const p = ss((ta - 232) / 78); BG.hb = mix(HB0.xbo, 116 - 74 * p, g); BG.hl = 26 * g; /* 前手伸到弦上，抓着它一路拉到底，再回去托住 */ } }
// 弩的弦：1 拉满（箭搭着）、0 松着；第二个数是还在颤多少
export const string = () => { const a = last(); const t = BG.ta; if (a > 1.2 || (t < 0 && a > 0.3)) return [1, 0]; if (BG.shots.length > 1 && t >= 0 && t < 150 && a > 0.042) return [1, 0]; /* 头一箭放出去，机括马上把第二箭送上来 */ if (t >= 0 && t < 88) return [1, 0]; const p = t < 0 ? ss(a / 0.25) : ss((t - 232) / 78); return [p, exp(-a / 0.07) * sin(a * 150) * (1 - p)]; };
export function bigPose(T, legs, run) {
  const k = BG.k || 'rfl'; const I = IDLE[k]; const b = sin(T * 3.4); const u = BG.au; const t = BG.ta; const m = rec(k === 'xbo' ? 0.016 : 0.022); const r = rec(0.03); const w = rec(0.05, 1.3); const hd = rec(0.08, 1.4); const J = exp(-max(0, last() - 0.02) / 0.09) * sin(max(0, last() - 0.02) * 118);
  let o;
  if (k === 'rfl') { const wd = bump(t, 0, 80, 118, 150); const pm = bump(t, 250, 330, 350, 450); const cb = climb();
    o = { lean: 7 + 3 * wd - 8 * w - 2 * pm, head: 2 + 5 * w - 6 * hd + 2 * wd, hx: 0.02 + 0.02 * wd - 0.05 * w - 0.01 * pm, hy: 0.032 + 0.018 * wd + 0.018 * w + 0.008 * pm, hipr: 3 - 3 * w, tw: 15 - 9 * r + 3 * J + 6 * pm, a: [-0.26 - 0.03 * wd, 0, 10 + 4 * wd], b: [0.22 + 0.13 * wd + 0.03 * w, 0.012 * w, -7 * w], n: [99 + 15 * r, -34 - 13 * r - 2 * J], w: -9 * m - 3.2 * cb + 1.6 * J + 4 * pm }; }
  else if (k === 'can') { const wd = bump(t, 0, 170, 236, 300); const pm = bump(t, 500, 600, 630, 740); const bk = bump(t, 285, 350, 400, 560);
    o = { lean: 1 + 13 * wd - 18 * w + 3 * pm, head: -1 - 5 * wd + 12 * w - 9 * hd - 3 * pm, hx: 0.01 + 0.05 * wd - 0.09 * w - 0.02 * bk, hy: 0.036 + 0.045 * wd + 0.03 * w + 0.014 * pm, hipr: 1 + 5 * wd - 7 * w, tw: 2 - 8 * wd + 9 * r + 4 * pm, a: [-0.28 - 0.06 * bk, 0.05 * bump(t, 285, 320, 330, 385), 6 + 12 * wd], b: [0.21 + 0.27 * wd + 0.05 * bk, 0.055 * bump(t, 340, 400, 420, 500), -12 * w], n: [99 + 24 * r - 5 * wd, 7 - 16 * r + 2 * wd], w: 4 * bump(t, 0, 120, 160, 246) - 25 * m + 2 * J + 6 * pm }; }
  else { const wd = bump(t, 0, 50, 80, 120); const pl = bump(t, 190, 250, 300, 370); const set = bump(t, 320, 350, 356, 390);
    o = { lean: 6 + 3 * wd - 5 * w - 6 * pl, head: 0 + 3 * w - 3 * hd + 5 * pl, hx: 0.02 + 0.02 * wd - 0.03 * w - 0.03 * pl, hy: 0.03 + 0.014 * wd + 0.026 * pl, hipr: 3 - 3 * pl, tw: 8 - 6 * r - 15 * pl + 5 * set, a: [-0.25 - 0.05 * pl, 0, 8 + 4 * wd], b: [0.21 + 0.1 * wd - 0.02 * pl, 0.01 * pl, -5 * pl], n: [86 + 8 * r + 9 * pl, -36 - 5 * r + 8 * pl], w: -6 * m + 2.6 * J + 11 * pl - 3 * set }; }
  const i = { ...I, n: [I.w + 98 + b, I.w + 8 + b] }; o.w2 = o.w; for (const q in o) o[q] = Array.isArray(o[q]) ? o[q].map((v, z) => mix(i[q][z], v, u)) : mix(i[q], o[q], u);
  o.lean += b * 0.8; o.head -= b * 0.6; o.hy += b * 0.008; o.br = b * 0.008; o.w += b * 0.6; o.w2 = o.w; o.two = 1; o.bk = 0; o.f = [70, -10]; o.face = m > 0.7 && k === 'can' ? 'head3' : 'head2';
  if (BG.el > 0.5 || BG.el < -0.5) { const e = BG.el; o.n = o.n.map((v) => v - e * 0.8); o.w -= e; o.w2 -= e; o.lean -= e * 0.22; o.head -= e * 0.2; }
  if (run > 0.01) { for (const q of ['a', 'b']) o[q] = o[q].map((v, z) => mix(v, legs[q][z], run)); o.hy = mix(o.hy, legs.hy + 0.018 * w, run); o.hipr = mix(o.hipr, legs.hipr, run); o.hw = (legs.hw || 0) * run; o.lean += 3 * run; }
  void PI; return o;
}
