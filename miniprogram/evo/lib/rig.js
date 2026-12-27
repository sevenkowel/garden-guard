// ⚠️ 自动生成：从 public/js 复制过来，不要在这里改。改 public/js 里的原文件，再运行 scripts/sync-core.sh
// 万象进化主角的动作（12-27，用户定：每个动作都要跟真人一样流畅，不许机械）：零件 + 关节，每一帧现算。零件表 rig-parts.js 由 scripts/ship-evoline.py 出
//   分三层叠：① 腿按「走了多少路」迈步，踩地的脚钉在地上不打滑，倒着走就倒着迈 ② 上半身端枪跟着目标转，开一枪整个人往后顿一下 ③ 冲刺、挨打、放绝招、进化是一段一段的姿势
//   身子、头、胳膊、披风、翅膀都挂在弹簧上（sp），所以起步会往前倾、停下会往后仰、手会晚半拍跟上来，不用另外写
//   用法：const r = makeRig(board); r.go('shoot'); r.step(秒, { mx, my 这一帧走了多少（画面上的像素）, face, aim 目标的方向或 null }); r.draw(c, 图, 'pea2', x, y, 多高)
//   角度都是度：0 朝前、90 朝下、-90 朝上；人一律按朝右算，朝左整个翻过来
import { RIG } from './rig-parts.js'; export const hasRig = (id) => !!RIG[raw(id)];
const { min, max, abs, sin, cos, atan2, hypot, acos, PI, floor, sign, round } = Math; const D = PI / 180;
const cl = (u, a = 0, b = 1) => max(a, min(b, u)); const mix = (a, b, u) => a + (b - a) * u; const io = (u) => { u = cl(u); return u * u * (3 - 2 * u); }; const out = (u) => 1 - (1 - cl(u)) ** 3;
// gun：枪管在图里歪几度；hold：握枪的手离肩膀多远（胳膊长的几成）、低多少；two 另一只手也扶着；arm 炮长在胳膊上
// way：拿在一只手里的（SWING 里写怎么挥）——sword 剑、staff 杖、throw 飞镖、shield 盾
const PEA = { 1: { gun: 0, hold: [0.84, 0.5] }, 2: { gun: 0, hold: [0.84, 0.5] }, 3: { gun: -4, hold: [0.3, 1.1], two: 1 }, 4: { gun: 0, arm: 1 } };
const GUN = { gun: 0, hold: [0.84, 0.5] }; const WAY = { seed: { ...GUN }, fire: { way: 'throw' }, ice: { ...GUN }, mush: { way: 'staff' }, sun: { way: 'staff' }, fam: { way: 'staff' }, star: { way: 'throw' }, pal: { way: 'pal' }, blade: { way: 'sword' }, nut: { way: 'shield' } };
const raw = (id) => id.replace(/[ab]$/, ''); /* 变异的两套只换了颜色，零件位置一样 */ const kindOf = (i0, id = raw(i0)) => (id.startsWith('pea') ? PEA[id.slice(-1)] : WAY[id.slice(0, -1)]);
// 一只手拿的东西怎么挥。每个姿势 [大臂, 小臂, 手里东西的方向, 身子前倾]：rest 平时，set 盯着目标、已经举好了（所以一出手就能打中），hit 打出去那一下，after 顺势带过去；剑两刀一来一回，第二刀从第一刀停的地方起
const SWING = {
  sword: { ms: [0.07, 0.17, 0.34], rest: [112, 62, 34, 0], set: [[232, 292, 216, -7], [66, 40, 74, 4]], hit: [[38, 24, 18, 11], [8, -34, -46, 5]], after: [[74, 46, 82, 13], [-52, -96, -128, -6]] },
  staff: { ms: [0.1, 0.2, 0.34], rest: [70, 14, -66, 0], set: [[146, -84, -118, -9]], hit: [[14, 2, -14, 15]], after: [[26, 8, -26, 11]] },
  throw: { ms: [0.06, 0.14, 0.25], rest: [104, 50, 0, 0], set: [[196, 262, 200, -8]], hit: [[6, -6, 0, 13]], after: [[66, 82, 60, 15]] },
  shield: { ms: [0.1, 0.2, 0.34], rest: [74, 18, 0, 0], set: [[126, 24, 8, -9]], hit: [[36, 14, -6, 19]], after: [[44, 18, -4, 14]] },
};
const MS = { shoot: 0, hurt: 360, dash: 300, evolve: 900, ult: 720, win: 1500 };
// 一段动作：几个关键姿势之间慢进慢出。lean 身子前倾、hy 蹲多低（负的是跳起来）、n / f 近远两条胳膊 [上臂, 小臂]、a / b 近远两只脚 [前后, 抬多高]、arm 胳膊听不听它的（0 还端着枪）
const ACT = {
  hurt: [[0, {}], [70, { lean: -24, head: 14, hx: -0.1, hy: 0.06, n: [150, 95], f: [20, -40], a: [-0.5, 0], b: [0.3, 0.16], arm: 0.8 }], [190, { lean: -14, head: 10, hx: -0.14, hy: 0.1, n: [130, 80], f: [40, -20], a: [-0.52, 0], b: [0.16, 0], arm: 0.6 }], [360, {}]],
  dash: [[0, { lean: 16, hy: 0.14 }], [60, { lean: 44, head: -26, hy: 0.16, n: [175, 160], f: [150, 120], a: [-0.95, 0.12], b: [0.62, 0.2], arm: 1 }], [215, { lean: 40, head: -24, hy: 0.18, n: [185, 170], f: [158, 130], a: [-0.98, 0.16], b: [0.7, 0.1], arm: 1 }], [300, { lean: -6, hy: 0.16, b: [0.55, 0], a: [-0.4, 0] }]],
  evolve: [[0, {}], [230, { lean: 24, head: 18, hy: 0.3, n: [70, -20], f: [60, -30], a: [-0.3, 0], b: [0.3, 0], arm: 1 }], [400, { lean: -14, head: -20, hy: -0.42, n: [215, 250], f: [-35, -70], a: [-0.3, 0.3], b: [0.16, 0.52], arm: 1 }], [600, { lean: -10, head: -14, hy: -0.36, n: [208, 240], f: [-28, -62], a: [-0.34, 0.26], b: [0.18, 0.46], arm: 1 }], [730, { lean: 14, head: 4, hy: 0.24, n: [130, 100], f: [40, 0], a: [-0.42, 0], b: [0.42, 0], arm: 0.8 }], [900, {}]],
  ult: [[0, {}], [240, { lean: -20, head: -16, hy: 0.1, n: [235, 275], f: [-60, -95], a: [-0.42, 0], b: [0.26, 0.2], arm: 1 }], [330, { lean: 24, head: -8, hy: 0.2, n: [40, 8], f: [30, 0], a: [-0.62, 0], b: [0.58, 0] }], [540, { lean: 20, head: -6, hy: 0.18, n: [36, 4], f: [26, -4], a: [-0.62, 0], b: [0.58, 0] }], [720, {}]],
  win: [[0, {}], [200, { hy: 0.18, lean: 10, n: [80, -10], f: [90, 20], arm: 1 }], [420, { hy: -0.3, lean: -8, head: -12, n: [255, 280], f: [120, 60], a: [-0.2, 0.28], b: [0.2, 0.36], arm: 1 }], [640, { hy: 0.14, lean: 4, n: [240, 275], f: [110, 60], arm: 1 }], [1200, { hy: 0, lean: -5, head: -8, n: [250, 282], f: [118, 150], arm: 1 }], [1500, {}]],
};
const size = (R) => { if (R.H) return; const l = R.thigh; const q = R.calf; R.L1 = hypot(l[6] - l[4], l[7] - l[5]); R.L2 = hypot(q[6] - q[4], q[7] - q[5]); R.sole = R.foot[7] - R.foot[5] - 2; R.toe = R.foot[6] - R.foot[4]; R.U = hypot(R.uarm[6] - R.uarm[4], R.uarm[7] - R.uarm[5]); R.F = hypot(R.farm[6] - R.farm[4], R.farm[7] - R.farm[5]); R.H = R.L1 + R.L2 + R.sole + (R.torso[5] - R.torso[7]) + (R.hip ? R.hip[9] - R.hip[5] : 0) + R.head[5]; }; // 骨头多长、站直多高
const bakes = new Map();
export function makeRig(board) {
  const s = {}; let T = 0; let ph = 0; let v = 0; let run = 0; let back = 0; let ft = 1; const yaw = [0, 0, 0]; let turnT = 9; let turnT0 = 0; let K = PEA[1]; /* 头、身子、腿各转到哪了：0 朝右、π 朝左 */ let up = 0; let pitch = 0; let act = null; let kick = 0; let kv = 0; let fire = 9; let side = 0; let puff = 0; let gone = 0; let P = null; let vy = 0;
  const sp = (k, to, w = 20, z = 0.72, dt = 0) => { const q = s[k] || (s[k] = { x: to, v: 0 }); for (let n = Math.ceil(dt / 0.012), i = 0; i < n; i++) { const h = dt / n; q.v += (w * w * (to - q.x) - 2 * z * w * q.v) * h; q.x += q.v * h; } return q.x; };
  const pose = () => { const o = { lean: 0, head: 0, hx: 0, hy: 0, arm: 0 }; if (!act) return o; const l = ACT[act.k]; let i = 0; while (i < l.length - 1 && act.t >= l[i + 1][0]) i++; const a = l[i]; const b = l[min(i + 1, l.length - 1)]; const u = a === b ? 1 : io((act.t - a[0]) / (b[0] - a[0])); const A = a[1]; const B = b[1];
    for (const k of ['lean', 'head', 'hx', 'hy', 'arm']) o[k] = mix(A[k] || 0, B[k] || 0, u); for (const k of ['n', 'f', 'a', 'b']) { const x = A[k] || B[k]; const y = B[k] || A[k]; if (x) o[k] = [mix(x[0], y[0], u), mix(x[1], y[1], u)]; o[`w${k}`] = mix(A[k] ? 1 : 0, B[k] ? 1 : 0, u); } return o; };
  const step = (dt, { mx = 0, my = 0, face = 1, aim = null, size = 80, id = 'pea1' } = {}) => { K = kindOf(id) || PEA[1];
    dt = min(dt, 0.1); if (dt <= 0) return; T += dt; const d = hypot(mx, my) / size; const sv = d / dt; const real = act?.k === 'dash' ? 0 : sv; // 每秒走几个身高
    // 朝哪边：有目标就看着目标，跑的方向相反就倒着迈；换边有一点「粘」，不会左右乱抖
    if (aim != null) { if (abs(cos(aim)) > 0.16) ft = cos(aim) > 0 ? 1 : -1; } else ft = face > 0 ? 1 : -1; { const to = ft > 0 ? 0 : PI; if (to !== turnT0) { turnT0 = to; turnT = 0; } turnT += dt; yaw.forEach((y, i) => { if (turnT > [0, 0.035, 0.07][i]) yaw[i] += cl(to - y, (-PI * dt) / [0.17, 0.2, 0.2][i], (PI * dt) / [0.17, 0.2, 0.2][i]); }); }
    const dir = abs(mx) > abs(my) * 0.25 ? sign(mx) * ft : 1; const goal = dir < 0 ? 1 : 0; back += (goal - back) * min(1, dt * 10); const acc = (real - v) / max(dt, 0.001); v += (real - v) * min(1, dt * 14); run += ((v > 0.12 ? min(1, v / 0.9 + 0.35) : 0) - run) * min(1, dt * 11); ph += (dir * d) / 1.06; vy += (my / size / dt - vy) * min(1, dt * 10);
    const rise = aim != null || act?.k === 'ult'; up += ((rise ? 1 : 0) - up) * min(1, dt * (rise ? 12 : 3)); const to = aim == null ? 0 : cl(atan2(sin(aim), abs(cos(aim))) / D, -70, 62); pitch = sp('pitch', to, 24, 0.85, dt);
    fire += dt; puff = max(0, puff - dt); kv += (-420 * kick - 26 * kv) * dt; kick += kv * dt; if (act) { act.t += dt * 1000; if (act.t >= MS[act.k]) act = null; } gone = max(0, gone - dt);
    // 弹簧：给每个关节一个目标，剩下的让它自己跟
    const p = pose(); const bre = sin(T * 2.1); const sway = sin(T * 0.83); const idle = 1 - run; const st = sin(ph * PI * 2); const L = run * (back > 0.5 ? -6 : 19) + cl(acc * 0.5, -9, 9) * (back > 0.5 ? -1 : 1);
    P = { p, st, idle, bre, sway, lean: sp('lean', L + p.lean + idle * (bre * 0.9 + sway * 1.4) + pitch * up * 0.12 - up * idle * 4 - kick * 7, 17, 0.62, dt), hx: sp('hx', (p.hx || 0) + idle * sway * 0.028 - kick * 0.03, 16, 0.8, dt), hy: sp('hy', p.hy || 0, act ? 30 : 20, 0.75, dt), head: sp('head', (p.head || 0) - L * 0.55 + pitch * up * 0.42 + idle * (sin(T * 0.61) * 3 + bre * 1.2) + sin(ph * PI * 4 + 0.8) * run * 2.4, 15, 0.5, dt),
      cape: sp('cape', cl(v * (dir < 0 ? -10 : 21) + (act?.k === 'dash' ? 52 : 0) + (p.hy || 0) * -30, -16, 66), 8, 0.42, dt), flap: sp('flap', sin(T * (run > 0.4 ? 9 : 3.4)) * (run > 0.4 ? 13 : 8) + (act?.k === 'dash' ? -34 : 0) + (p.hy < -0.1 ? 22 : 0), 26, 0.6, dt), skirt: sp('skirt', run * (5 + st * 5) + (act?.k === 'dash' ? 20 : 0), 11, 0.4, dt), arm: sp('arm', p.arm || 0, 26, 0.9, dt) };
    const sw = (dir < 0 ? 26 : 40) * run; const nU = 104 + idle * (bre * 2.4 + 2) - st * sw; const fU = 84 - idle * bre * 2.4 + st * sw; const mixA = (a, b, w) => mix(a, b, w);
    if (K.way) { const S = SWING[K.way]; const m = side % S.set.length; const set = S.set[(m + 1) % S.set.length]; const [t1, t2, t3] = S.ms; const pt = K.way === 'shield' ? max(-14, pitch) : pitch; /* 盾在胸前，往上打也别举到脸上 */ const tilt = (q) => [q[0] + pt * 0.8, q[1] + pt * 0.9, q[2] + pt * 0.9, q[3]]; const ready = S.rest.map((v, i) => mix(v, set[i], up)); const q = fire < t1 ? tilt(S.hit[m]) : fire < t2 ? tilt(S.after[m]) : fire < t3 ? tilt(S.after[m]).map((v, i) => mix(v, ready[i], io((fire - t2) / (t3 - t2)))) : ready; const fast = fire < t2; const sw2 = st * run * (1 - up) * 14; P.wp = [0, 1, 2].map((i) => { const a = sp(`w${i}`, q[i] + (i < 2 ? sw2 : 0) + idle * bre * 1.5, fast ? 46 : K.way === 'throw' ? 27 : 21, fast ? 0.9 : 0.7, dt); return a; }); P.lean += sp('wl', q[3], fast ? 34 : 14, 0.7, dt); } const za = act ? 0.82 : 0.6; const wn = p.wn || 0; const wf = p.wf || 0;
    P.nu = sp('nu', mixA(nU, (p.n || [0])[0], wn), 21, za, dt); P.nf = sp('nf', mixA(nU - 22 - run * 62 + idle * bre * 3, (p.n || [0, 0])[1], wn), 17, za - 0.08, dt); P.fu = sp('fu', mixA(fU, (p.f || [0])[0], wf), 21, za, dt); P.ff = sp('ff', mixA(fU - 34 - run * 52 - idle * bre * 3, (p.f || [0, 0])[1], wf), 17, za - 0.08, dt); P.arms = [wn, wf];
  };
  // 小跟班（下面的 makePals）：不走上面那套弹簧，姿势由外面直接摆好，这里只管画。p 就是 P 那些关节，外加 t 披风飘到哪了、run 跑没跑、yaw 三处转身、feet 两只脚 [前后, 离地, 脚板]、gun 拿哪件
  const set = (id, o) => { K = kindOf(id); T = o.t; run = 0; ph = 0; act = null; kick = 0; puff = 0; gone = 0; fire = 9; up = 0; pitch = 0; back = 0; for (let i = 0; i < 3; i++) yaw[i] = o.yaw[i]; P = { st: 0, idle: 1, bre: 0, sway: 0, skirt: 0, flap: 0, arm: 0, arms: [0, 0], nu: 0, nf: 0, ...o, p: { wa: 1, wb: 1, a: o.feet[0], b: o.feet[1] } }; };
  const go = (k) => { if (k === 'shoot') { if (fire > (K.way ? 0.16 : 0.07)) { kv += K.way ? -4 : 15; side ^= 1; puff = 0.16; fire = 0; } return; } if (k === 'hurt' && act && act.k !== 'hurt') return; act = { k, t: 0 }; };
  // 两节骨头够一个点：返回两节各自的方向，bend 1 / -1 往哪边弯
  const ik = (ax, ay, bx, by, l1, l2, bend) => { const dx = bx - ax; const dy = by - ay; const q = cl(hypot(dx, dy), abs(l1 - l2) + 1, (l1 + l2) * 0.998); const a = atan2(dy, dx); const k = acos(cl((l1 * l1 + q * q - l2 * l2) / (2 * l1 * q), -1, 1)); const t1 = a + bend * k; const kx = ax + cos(t1) * l1; const ky = ay + sin(t1) * l1; return [t1 / D, atan2(ay + sin(a) * q - ky, ax + cos(a) * q - kx) / D]; };
  const skin = (im, id, z) => { const zz = z > 0.72 ? 1 : max(0.18, Math.ceil(z * 12) / 12); const key = `${id}|${zz}`; let e = bakes.get(key); if (e) return e; const w = im.width || im.naturalWidth; const h = im.height || im.naturalHeight; if (!w) return null; const mk = (dark) => { let src = im; let q = 1; while (q * 0.5 > zz) { q *= 0.5; const [cv, g] = board(w * q, h * q); g.drawImage(src, 0, 0, w * q, h * q); src = cv; } const [cv, g] = board(w * zz, h * zz); g.drawImage(src, 0, 0, w * zz, h * zz); if (dark) { g.globalCompositeOperation = 'source-atop'; g.fillStyle = 'rgba(12,16,50,.3)'; g.fillRect(0, 0, w * zz, h * zz); } return cv; }; e = { a: mk(0), b: mk(1), z: zz }; bakes.set(key, e); return e; };
  // px 一份等于几个真像素（大屏要用清楚的那份小图）
  const draw = (c, im, id, x, y, h, px = 2, o = {}) => {
    const R = RIG[raw(id)]; if (!R || !P) return null; const K = kindOf(id); size(R);
    const k = h / R.H; const B = skin(im, id, k * px); if (!B) return null; const LL = R.L1 + R.L2; const { p, st, idle, bre } = P;
    c.save(); c.translate(x, y); c.scale(k, k);
    // 转身：不是整个人翻面。头先转、身子跟上、腿最后换步；转到正面那一下，凡是歪向一边的（前倾、肩宽、两脚、胳膊、枪）都收到中间，所以翻过去不跳
    const [FH, FT, FL] = yaw.map((y) => cos(y)); const [AH, AT, AF] = [FH, FT, FL].map((q) => io(abs(q) * 1.15)); const wide = (q, m) => (q < 0 ? -1 : 1) * max(m, min(1, abs(q) * 1.1)); const SH = wide(FH, R.headF ? 0.9 : 0.72); const ST = wide(FT, R.torsoF ? 0.92 : 0.8); const SL = wide(FL, 0.88); const side3 = (S, fn) => { c.save(); c.scale(S, 1); fn(); c.restore(); }; const down = (a) => mix(90, a, AT);
    const rot = (q, i, px0, py0, a) => { const C = cos(a * D); const S = sin(a * D); const ux = q[4 + i * 2] - q[4]; const uy = q[5 + i * 2] - q[5]; return [px0 + ux * C - uy * S, py0 + ux * S + uy * C]; };
    const put = (name, X, Y, a, dark, sx = 1, sy = 1) => { const q = R[name]; const z = B.z; c.save(); c.translate(X, Y); c.rotate(a * D); if (sx !== 1 || sy !== 1) c.scale(sx, sy); c.drawImage(dark ? B.b : B.a, q[0] * z, q[1] * z, q[2] * z, q[3] * z, -q[4], -q[5], q[2], q[3]); c.restore(); };
    const bone = (name, X, Y, a, dark) => { const q = R[name]; const r0 = atan2(q[7] - q[5], q[6] - q[4]) / D; put(name, X, Y, a - r0, dark); const l = hypot(q[6] - q[4], q[7] - q[5]); return [X + cos(a * D) * l, Y + sin(a * D) * l]; };
    // ---- 腿：先定脚，再让膝盖自己弯 ----
    const foot = (q0) => { const u0 = ((q0 % 1) + 1) % 1; const S = 0.98; const du = 0.4; if (u0 < du) { const u = u0 / du; const e = io((u - 0.62) / 0.38); return [S * (0.46 - u), e * 0.1, u < 0.18 ? -14 * (1 - u / 0.18) : e * 34]; } const u = (u0 - du) / (1 - du); return [S * (-0.54 + io(u)), 0.1 * (1 - u) + sin(PI * u ** 0.75) * (0.36 - 0.1 * u), mix(mix(34, 58, io(u * 3)), -14, io((u - 0.25) / 0.6))]; };
    const A = foot(ph); const F = foot(ph + 0.5); const rest = [[-0.2, 0, 0], [0.24, 0.03, 0]]; const plan = (q, r, w, ov) => { let X = mix(r[0], q[0], run); let Y = mix(r[1], q[1], run); if (w) { X = mix(X, ov[0], w); Y = mix(Y, ov[1], w); } const an = mix(mix(0, q[2], run), ov?.[2] ?? cl(ov ? ov[1] * 130 : 0, 0, 40), w || 0); const lift = (1 - AF) * (r === rest[0] ? 0.1 : 0.05); return [X * LL * AF, -R.sole - (Y + lift) * LL, an * AF]; }; const fa = plan(A, rest[0], p.wa || 0, p.a); const fb = plan(F, rest[1], p.wb || 0, p.b);
    const air0 = cl(-P.hy * 3); const air = max(0, -P.hy) * LL; const bob = run * (0.07 + 0.04 * cos(ph * PI * 4 - 0.6)) + 0.025 + idle * (0.008 - bre * 0.006); const pel = R.hip || R.torso; const li = R.hip ? 2 : 4; const pr = P.lean * 0.3 * AF; const up0 = pel[5 + li * 2] - pel[5];
    const X0 = P.hx * LL * min(AT, AF); const Y0 = -R.sole - LL * (1 - bob - max(0, P.hy)) - up0 - air; fa[1] -= air; fb[1] -= air; const hipA = rot(pel, li, X0, Y0, pr); const hipB = rot(pel, li + 1, X0, Y0, pr); const mid = (hipA[0] + hipB[0]) / 2; const sq = (1 - run * 0.45) * mix(0.35, 1, AF); hipA[0] = mid + (hipA[0] - mid) * sq; hipB[0] = mid + (hipB[0] - mid) * sq; fa[0] += (hipA[0] - X0) * 0.55; fb[0] += (hipB[0] - X0) * 0.55;
    const leg = (H, Q, dark) => { const [t1, t2] = ik(H[0], H[1], Q[0], Q[1], R.L1, R.L2, -1); const kn = bone('thigh', H[0], H[1], t1, dark); const w = bone('calf', kn[0], kn[1], t2, dark); put('foot', w[0], w[1], Q[2] + air0 * 26, dark); };
    // ---- 身子、头、肩 ----
    const sy = 1 + bre * 0.012 * idle; const lean = P.lean * AT; const neck = rot(R.torso, 1, X0, Y0, lean); const shN = rot(R.torso, 2, X0, Y0, lean); const shF = rot(R.torso, 3, X0, Y0, lean); shN[1] += R.torso[3] * 0.07; shF[1] += R.torso[3] * 0.05; neck[0] = mix(X0, neck[0], AT); { const m = (shN[0] + shF[0]) / 2; const q = mix(X0, m, AT); shN[0] = q + (shN[0] - m) * mix(0.9, 1, AT); shF[0] = q + (shF[0] - m) * mix(0.9, 1, AT); }
    const armFK = (S, a0, b0, dark) => { const e = bone('uarm', S[0], S[1], down(a0), dark); return bone('farm', e[0], e[1], down(b0), dark); }; const fist = (W, a, dark) => { if (!R.fist) return; put('fist', W[0], W[1], a - 8, dark); };
    const AL = R.U + R.F; let muz = null; const rel = K.mouth || K.way ? 0 : 1 - cl(P.arm); let G = null;
    if (K.gun !== undefined && !K.arm) { const ga = mix(82, mix(26 + bre * 1.5 + st * run * 5, pitch, up) + lean * 0.12 * (1 - up) - kick * 15, AT); const [hr, hd] = K.hold; const far = hr * AL * (1 - kick * 0.24); let gx = shN[0] + cos(ga * (ga < 0 ? 0.45 : 1) * D) * far; let gy = shN[1] + sin(ga * D) * far * (ga < 0 ? 0.3 : 0.8) + hd * AL * mix(1.05, 0.72, up); if (rel < 1) { const W = [shN[0] + cos(P.nu * D) * R.U + cos(P.nf * D) * R.F, shN[1] + sin(P.nu * D) * R.U + sin(P.nf * D) * R.F]; gx = mix(W[0], gx, rel); gy = mix(W[1], gy, rel); } const a = mix(P.nf - (act?.k === 'ult' ? 0 : 20), ga, rel); G = { x: gx, y: gy, a: a - K.gun }; }
    // ---- 从远到近画 ----
    const quick = run > 0.3 || P.go; const cape = (name = 'cape', N = 12, amp = 1, at = [neck[0] + 6, neck[1] + 10]) => { const q = R[name]; const z = B.z; const hh = q[3] / N; let [X, Y] = at; let a = lean * 0.4 + P.cape * 0.25; const bx = P.cape * amp * 0.42; const bc = cos(bx * D); const bs = sin(bx * D); c.save(); for (let i = 0; i < N; i++) { const u = i / N; const y0 = i * hh; a = lean * 0.4 * (1 - u) + P.cape * amp * (0.25 + u * 0.95) + sin(T * (quick ? 11 : 2.6) - i * 0.62) * (quick ? 6.5 : 2.2) * u; const C = cos(a * D); const S = sin(a * D); c.save(); c.transform(bc, bs, -S, C, X, Y); const o1 = 0; const th = min(hh + 1.2, q[3] - y0); c.drawImage(B.a, q[0] * z, (q[1] + y0 - o1) * z, q[2] * z, th * z, -q[4], i ? -o1 : -q[5], q[2], th); c.restore(); const L = i ? hh : hh - q[5]; X -= S * L; Y += C * L; } c.restore(); };
    // 发带、围巾：本来就往后飘着画的，竖着切成几条，越远甩得越开
    const tail = () => { const q = R.tail; const z = B.z; const N = 9; const w = q[2] / N; c.save(); c.translate(neck[0] + (q[8] || 0), neck[1] + (q[9] || 0)); c.rotate((cl(P.cape * 0.42 - 9, -16, 24) + sin(T * 1.7) * 2) * D); for (let i = 0; i < N; i++) { const x0 = i * w; const wv = (v) => { const far = 1 - v / q[2]; return sin(T * (run > 0.3 ? 12 : 3.2) - far * 5) * far * far * (run > 0.3 ? 15 : 7); }; const dy = wv(x0); const ex = min(1.2, q[2] - x0 - w); c.save(); c.transform(1, (wv(x0 + w) - dy) / w, 0, 1, x0 - q[4], dy - q[5]); c.drawImage(B.a, (q[0] + x0) * z, q[1] * z, (w + ex) * z, q[3] * z, 0, 0, w + ex, q[3]); c.restore(); } c.restore(); };
    side3(ST, () => {
    if (R.wing) { const W = [mix(shN[0], shF[0], 0.45), shN[1] + 16]; put('wing', W[0] + 14, W[1], lean * 0.5 - P.flap * 0.8 + 6, 1, -0.86, 0.9); put('wing', W[0] - 8, W[1], lean * 0.5 + P.flap - 6, 0); }
    if (R.wings) { const u = 1 + P.flap * 0.011; put('wings', (shN[0] + shF[0]) / 2 - 6, shN[1] + 34, lean * 0.6 + P.cape * 0.12, 0, u, 1 + (1 - u) * 0.35); }
    if (R.cape) cape(); if (R.tail) tail();
    });
    const cannon = (S, a, b, i, dark) => { const w = rel; const ga = down(mix(30 + (i ? -8 : 6) + bre * 2 + (i ? -1 : 1) * st * run * 14, pitch + (i ? -3 : 3), up)); const kk = side === i ? kick : kick * 0.25; const ua = down(mix(a, ga * (ga < 0 ? 0.35 : 0.8) + 58 - kk * 30, w)); const e = bone('uarm', S[0], S[1], ua, dark); const fa2 = mix(b, ga - kk * 13, w); const ex = e[0] - cos(fa2 * D) * kk * 22; const ey = e[1] - sin(fa2 * D) * kk * 22; const m = bone('gun', ex, ey, fa2, dark); if (side === i) muz = [m[0], m[1], fa2]; };
    const held = () => { const w = rel === 0 && P.arms[0] > 0 ? cl(P.arms[0]) : 0; const [a, b, wa] = P.wp || [100, 60, 0]; const A1 = mix(a, P.nu, w); const B1 = mix(b, P.nf, w); const q = R.gun; const bare = K.way === 'pal' && (P.sling || !q); if (bare) { fist(armFK(shN, A1, B1, 0), down(B1), 0); return; } const W1 = down(mix(wa, K.way === 'shield' ? 0 : P.nf + (K.way === 'staff' ? -60 : 0), w)); const base = K.way === 'shield' || K.way === 'throw' ? 0 : atan2(q[7] - q[5], q[6] - q[4]) / D; const S1 = K.way === 'shield' ? 1 - (1 - AT) * 0.3 : 1; const e = [shN[0] + cos(down(A1) * D) * R.U, shN[1] + sin(down(A1) * D) * R.U]; const h1 = [e[0] + cos(down(B1) * D) * R.F, e[1] + sin(down(B1) * D) * R.F]; const g1 = [h1[0] + cos(down(B1) * D) * 12, h1[1] + sin(down(B1) * D) * 12]; if (K.way === 'throw') { g1[0] += cos(down(B1) * D) * 16; g1[1] += sin(down(B1) * D) * 16; } const away = K.way === 'throw' && fire < 0.24; const wpn = () => { if (!away) put('gun', g1[0], g1[1], K.way === 'throw' ? W1 : W1 - base, 0, S1, 1); };
      if (K.way !== 'shield' && K.way !== 'throw') wpn(); const W = armFK(shN, A1, B1, 0); fist(W, down(B1), 0); if (K.way === 'shield' || K.way === 'throw') wpn(); const tip = K.way === 'throw' || K.way === 'shield' ? g1 : rot(q, 1, g1[0], g1[1], W1 - base); muz = [tip[0], tip[1], pitch]; };
    // 弹弓：叉子握在前面那只手里，皮筋从两个叉头拉到后面那只手（没拉的时候垂着晃）
    const sling = (w, b) => { const q = R.sling; const a = P.sling.a + 90; const g1 = [w[0] + cos(b * D) * 14, w[1] + sin(b * D) * 14]; const L = rot(q, 2, g1[0], g1[1], a); const Z = rot(q, 3, g1[0], g1[1], a); const u = P.sling.pull; const e = [shN[0] + cos(down(P.wp[0]) * D) * R.U, shN[1] + sin(down(P.wp[0]) * D) * R.U]; const h = [e[0] + cos(down(P.wp[1]) * D) * (R.F + 16), e[1] + sin(down(P.wp[1]) * D) * (R.F + 16)]; const m = [mix((L[0] + Z[0]) / 2 - 30, h[0], u) + P.sling.fly * 60, mix((L[1] + Z[1]) / 2 + 44, h[1], u) - P.sling.fly * 40];
      const band = (o) => { c.lineCap = 'round'; for (const [wd, col] of [[15, '#1c0a08'], [8, '#d8262c']]) { c.lineWidth = wd; c.strokeStyle = col; c.beginPath(); c.moveTo(o[0], o[1]); c.lineTo(m[0], m[1]); c.stroke(); } }; band(Z); put('sling', g1[0], g1[1], a, 0); band(L); c.fillStyle = '#4a2a1c'; c.strokeStyle = '#1c0a08'; c.lineWidth = 5; c.beginPath(); c.ellipse(m[0], m[1], 15, 19, 0, 0, 7); c.fill(); c.stroke(); };
    // 远的那只手
    let hand = null; if (G && K.two && rel > 0.35) { const q = R.gun; const C = cos(G.a * D); const S = sin(G.a * D); const ux = q[8] - q[4]; const uy = q[9] - q[5] + 10; hand = [G.x + ux * C - uy * S, G.y + ux * S + uy * C]; }
    side3(ST, () => {
    if (K.arm) cannon(shF, P.fu, P.ff, 1, 1); else if (hand) { const [a, b] = ik(shF[0], shF[1], hand[0], hand[1], R.U, R.F, 1); const w = armFK(shF, a, b, 1); fist(w, b, 1); } else { const w = armFK(shF, P.fu, P.ff, 1); const b = down(P.ff); if (P.sling) { sling(w, b); fist(w, b, 0); } else fist(w, b, 1); }
    });
    side3(SL, () => { leg(hipB, fb, 1); leg(hipA, fa, 0); }); const tor = R.torsoF && abs(FT) < 0.5 ? 'torsoF' : 'torso'; side3(ST, () => put(tor, X0, Y0, lean, 0, 1, sy)); if (R.hip) side3(SL, () => put('hip', X0, Y0 - 4, pr + P.skirt * 0.55 * AF, 0));
    // 头：第一个样子用嘴喷，先鼓起来往后缩，再往前一顶
    const mouth = K.mouth ? kick : 0; const face = P.face || (act?.k === 'hurt' || gone > 0 || (T % 3.7 < 0.1) || (T % 9.1 > 4 && T % 9.1 < 4.1) ? 'head3' : puff > 0 || ['dash', 'ult', 'evolve', 'win'].includes(act?.k) ? 'head2' : 'head'); const ha = (lean * 0.35 + P.head + mouth * -9) * AH; const hx = (neck[0] * ST) / SH - mouth * 16 * AH; const hy = neck[1] + (K.mouth ? 8 : R.torso[3] * -0.05) + mouth * 3; const pf = K.mouth && fire < 0.12 ? sin((fire / 0.12) * PI) * 0.07 : 0; side3(SH, () => put(R.headF && abs(FH) < 0.5 ? 'headF' : face, hx, hy, ha, 0, 1 + pf, 1 - pf * 0.6));
    side3(ST, () => {
    if (K.mouth) { const m = rot(R[face], 1, hx, hy, ha); muz = [(m[0] * SH) / ST, m[1], ha]; fist(armFK(shN, P.nu, P.nf, 0), down(P.nf), 0); }
    else if (K.way) held(); else if (K.arm) cannon(shN, P.nu, P.nf, 0, 0);
    else { put('gun', G.x, G.y, G.a, 0); muz = [...rot(R.gun, 1, G.x, G.y, G.a), G.a + K.gun]; const [a, b] = ik(shN[0], shN[1], G.x, G.y, R.U, R.F, 1); fist(armFK(shN, a, b, 0), G.a + K.gun, 0); }
    if (fire < 0.07 && muz && !o.quiet && !K.way) { const u = 1 - fire / 0.07; c.save(); c.translate(muz[0], muz[1]); c.rotate(muz[2] * D); c.globalAlpha *= 0.9; for (const [r, col] of [[46, '#ffd84a'], [27, '#fffbe0']]) { c.fillStyle = col; c.beginPath(); for (let i = 0; i < 10; i++) { const a = (i * PI) / 5; const q = (i % 2 ? 0.4 : i === 0 ? 1.7 : 0.9) * r * (0.5 + u * 0.6); c.lineTo(8 + cos(a) * q, sin(a) * q); } c.closePath(); c.fill(); } c.restore(); }
    });
    c.restore(); return muz && { x: x + muz[0] * ST * k, y: y + muz[1] * k, a: muz[2] };
  };
  return { step, set, draw, go, get act() { return act?.k; }, get face() { return ft; }, hurtFace: (t) => { gone = t; } };
}

// ==================== 小跟班 ====================
// 小跟班的动作（12-27，用户嫌「飘来飘去、走路完全是晃来晃去的」，重做）：花生（木剑）、石榴（拳套）、草莓（平底锅）、蓝莓（弹弓）
//   人还是 rig.js 的零件骨架，姿势在这里一格一格摆：两只脚按走了多少路迈步，踩着的那只脚往后退多少、身子就往前走多少，不打滑
//   一共四层，随便搭：① 腿：站着 / 走 / 跑（从走到跑中间有七档）② 上半身：摆臂，或者出手（收力 → 打中 → 带过去 → 收回）③ 转身：头先转、身子跟上、脚最后换 ④ 整个人往前倾、往后仰（起步、刹住），这层画的时候才转，不用另存
//   省：每一格第一次用到才画成小图存着，以后只贴一张；最多存 MAX 张，久没用的那张腾出来重画。一帧最多现画 8 张（每人一张）
//   规则那边（core.js 的 pals）只给：在哪 x y、多快 vx vy、朝哪边 f、几时出过手 hit、多久出一次 cdT、还差多久 cd、盯着谁 m
const TAU = PI * 2; export const PAL_IMGS = [0, 1, 2, 3].map((i) => `evo/rig_pal${i}`); const MAX = 180; const PH = 16; const IDLE = 24; const FID = 30;
// ---------- 腿 ----------
// 每一档：踩地占一步的几成、踩着时脚往后走多远、抬多高、身子一颠一颠多少、前倾、摆臂（长度都是腿长的几倍）。一整步走多远 = 踩着走的 ÷ 踩地的几成
const GAIT = [[0.64, 0.42, 0.1, 0.012, 1, 8], [0.6, 0.8, 0.15, 0.03, 3, 20], [0.52, 1.02, 0.21, 0.04, 6, 30], [0.38, 1.06, 0.33, 0.06, 11, 42], [0.3, 1.14, 0.44, 0.08, 15, 54]]; const SPD = [0, 22, 62, 125, 215]; // 54 高的人，一秒走这么多像素用哪一档
const gait = (v) => { const i = min(3, floor(v)); const u = v - i; return GAIT[i].map((a, k) => mix(a, GAIT[i + 1][k], u)); }; const cyc = (v) => { const q = gait(v); return q[1] / q[0]; };
const lvOf = (s) => { let i = 0; while (i < 3 && s > SPD[i + 1]) i++; return cl(i + (s - SPD[i]) / (SPD[i + 1] - SPD[i]), 0, 4); };
const foot = (u, [du, tr, up]) => { u = ((u % 1) + 1) % 1; const F = tr * 0.47; if (u < du) { const k = u / du; const e = io((k - 0.6) / 0.4); return [F - tr * k, e * up * 0.22, k < 0.2 ? -16 * (1 - k / 0.2) * (up * 2.4) : e * 40 * (0.4 + up)]; } const k = (u - du) / (1 - du); return [F - tr + tr * io(k), up * 0.22 * (1 - k) + sin(PI * k ** 0.8) * up, mix(mix(40 * (0.4 + up), 62 * (0.4 + up), io(k * 3)), -16 * up * 2.4, io((k - 0.3) / 0.6))]; };
const REST = [[-0.2, 0, 0], [0.25, 0.03, 0]];
// ---------- 上半身 ----------
// 每个姿势：n 近的胳膊 [大臂, 小臂]，w 手里东西朝哪，f 远的胳膊，le 身子前倾，he 头，hx 往前送、hy 蹲多低，a b 两只脚 [前后, 离地]；角度 0 朝前 90 朝下 -90 朝上
const S = (n, w, f, le = 0, he = 0, hx = 0, hy = 0, a = [-0.2, 0], b = [0.25, 0], pull = 0) => [...n, w, ...f, le, he, hx, hy, ...a, ...b, pull];
const HOLD = [S([112, 48], -38, [84, 48]), S([98, -24], 0, [52, -48], 4), S([112, 44], -34, [86, 50]), S([112, 66], 0, [58, 22], 0)]; const HOLD_S = HOLD[3];
// 出手：每人两招轮着来。[什么时候, 姿势]：-1 刚开始收，0 正好打中，1 收回来
const HIT = [
  [ // 木剑：抡圆了劈下来；从下往上挑
    [[-0.3, S([238, 292], 236, [40, 10], -13, 8, -0.1, 0.04, [-0.34, 0], [0.3, 0.12])], [0, S([28, 14], 10, [120, 100], 17, -8, 0.16, 0.1, [-0.42, 0.04], [0.56, 0])], [0.3, S([72, 52], 84, [128, 108], 19, -4, 0.17, 0.12, [-0.42, 0.05], [0.56, 0])]],
    [[-0.3, S([142, 118], 122, [30, 0], -6, 6, -0.08, 0.12, [-0.32, 0], [0.26, 0.05])], [0, S([34, -6], -22, [124, 96], 13, -8, 0.15, 0.04, [-0.4, 0.05], [0.52, 0])], [0.3, S([-34, -70], -98, [126, 104], 4, -10, 0.12, 0, [-0.38, 0.05], [0.52, 0])]]],
  [ // 拳套：近手直拳；远手摆拳
    [[-0.3, S([146, 6], 0, [44, -58], -9, 6, -0.1, 0.08, [-0.32, 0], [0.26, 0.03])], [0, S([4, -4], 0, [84, -40], 17, -8, 0.18, 0.08, [-0.44, 0.08], [0.5, 0])], [0.28, S([12, 0], 0, [84, -44], 14, -7, 0.16, 0.08, [-0.44, 0.07], [0.5, 0])]],
    [[-0.3, S([74, -46], 0, [138, 40], -4, 4, -0.08, 0.13, [-0.3, 0], [0.24, 0])], [0, S([104, -34], 0, [2, -8], 15, -9, 0.17, 0.05, [-0.42, 0.09], [0.48, 0])], [0.28, S([108, -34], 0, [-14, -44], 9, -10, 0.15, 0.03, [-0.42, 0.07], [0.48, 0])]]],
  [ // 平底锅：举过头顶往下拍；横着抡一圈
    [[-0.3, S([252, 286], 262, [-30, -62], -15, 10, -0.1, -0.02, [-0.32, 0], [0.26, 0.16])], [0, S([24, 8], 2, [112, 84], 21, -10, 0.17, 0.13, [-0.42, 0.06], [0.54, 0])], [0.3, S([54, 40], 46, [120, 90], 23, -8, 0.17, 0.17, [-0.42, 0.07], [0.54, 0])]],
    [[-0.3, S([172, 152], 176, [24, -6], -9, 8, -0.1, 0.08, [-0.34, 0], [0.26, 0.04])], [0, S([36, 2], -10, [136, 110], 13, -6, 0.15, 0.08, [-0.4, 0.05], [0.5, 0])], [0.3, S([-6, -48], -76, [140, 118], 6, -8, 0.13, 0.02, [-0.38, 0.05], [0.5, 0])]]],
]; const SHOT = [[[-0.3, S([168, -6], 0, [2, -6], -7, 3, -0.06, 0.04, [-0.32, 0], [0.32, 0], 1)], [0, S([176, 14], 0, [-2, -12], -2, 0, -0.02, 0.03, [-0.32, 0], [0.32, 0], 0.12)], [0.3, S([190, 60], 0, [6, -16], 3, -3, 0.02, 0.02, [-0.3, 0], [0.32, 0], 0)]]]; HIT.push(SHOT);
const pick = (l, home, a) => { const k = [[-1, home], ...l, [1, home]]; let i = 0; while (i < k.length - 2 && a > k[i + 1][0]) i++; const [t0, A] = k[i]; const [t1, B] = k[i + 1]; const u = cl((a - t0) / (t1 - t0)); const e = t1 === 0 ? u * u : t0 === 0 ? 1 - (1 - u) ** 2 : io(u); return A.map((v, j) => mix(v, B[j], e)); };
// 站久了的小动作，各人各的：花生竖起剑看两眼；石榴跳两下、空打一拳；草莓把锅转一圈；蓝莓拉拉皮筋瞄一瞄
const FIDGET = [
  (u, h) => { const w = io(u * 5) * io((1 - u) * 5); return [mix(h[0], 58, w), mix(h[1], 2, w), mix(h[2], -88, w) + sin(u * TAU * 3) * 14 * w, h[3], h[4], -4 * w, -11 * w + sin(u * TAU) * 4 * w, 0.03 * w, 0, ...h.slice(9)]; },
  (u, h) => { const j = max(0, sin(u * TAU * 2)) * (u < 0.55 ? 1 : 0); const k = io((u - 0.58) * 9) * io((0.86 - u) * 9); return [mix(h[0], 6, k), mix(h[1], -4, k), h[2], h[3] - j * 8, h[4] - j * 10, 4 + k * 10, -k * 5, k * 0.08, u < 0.55 ? 0.05 - j * 0.24 : 0.04 * k, ...h.slice(9)]; },
  (u, h) => { const w = io(u * 4) * io((1 - u) * 4); return [mix(h[0], 70, w), mix(h[1], -28, w), h[2] - io((u - 0.15) / 0.65) * 360, h[3], h[4], -3 * w, -9 * w, 0, 0, ...h.slice(9)]; },
  (u, h) => { const w = io(u * 4) * io((1 - u) * 5); const s = HIT[3][0][0][1]; return h.map((v, i) => mix(v, s[i], w * (i < 9 ? 0.9 : i > 12 ? 0.7 * io((u - 0.2) * 4) : 1))); },
];
// 手里拿着弹弓的，姿势都用蓝莓那套
export function makePals(U) {
  const { c, img, ok, board, dens, shadow } = U; const rig = makeRig(board); const pool = new Map(); let live = 0; const N = { bake: 0, draw: 0 };
  // 一格：谁、是不是弹弓、腿（lv 0 站着，不然是半档半档的）、第几格、收步几成、出手第几招第几格、转身第几格
  const pose = (i, sl, lv, ph, am, k, a, tn, fi) => {
    const W = sl ? 3 : i; const home = sl ? HOLD_S : HOLD[i]; const q = lv ? gait(lv) : GAIT[0]; const u = ph / (lv ? PH : fi ? FID : IDLE); let s = home; const go = lv ? am : 0; const w1 = sin(u * TAU); let bre = 0; let head = 0; let wing = 0;
    if (a !== null) s = pick(HIT[W][k % HIT[W].length], home, a); else if (!lv && fi) s = FIDGET[W](u, home); else if (!lv) { bre = w1; s = s.slice(); s[0] += w1 * 2.6; s[1] += sin(u * TAU - 0.7) * 3.4; s[2] += sin(u * TAU - 1.1) * 3; s[3] -= w1 * 2.4; s[4] += sin(u * TAU - 0.6) * 3.4; s[6] = sin(u * TAU - 0.9) * 1.8; s[5] += w1 * 0.9; s[7] += sin(u * TAU + 1.2) * 0.012; s[8] = 0.02 - w1 * 0.012; }
    s = s.slice(); if (lv) { // 摆臂：和腿反着来；拿着东西的那只摆得小一点。前脚着地那一下身子最低
      const free = a === null ? go : 0; const sw = q[5] * free; const bent = cl((lv - 1.4) / 2) * free; const c1 = cos(u * TAU - q[0] * PI * 0.5); const arm = W === 1 ? 0.5 : 0.62; s[0] += -c1 * -sw * arm; s[1] += c1 * sw * arm * 0.9 - bent * [30, 4, 10, 30][W]; s[2] += c1 * sw * 0.3 - bent * [14, 0, -16, 0][W]; if (W !== 3) { s[3] -= c1 * sw; s[4] -= c1 * sw + bent * 46; } else { s[3] -= c1 * sw * 0.4; s[4] -= c1 * sw * 0.4 + bent * 14; }
      s[5] += q[4] * go * (a === null ? 1 : 0.4); head = -q[4] * 0.6 * go + cos(u * TAU * 2 + 0.5) * q[3] * 26 * go; s[8] += go * (0.03 + q[3] * 0.6 + q[3] * cos((u - q[0] * 0.22) * TAU * 2)); wing = q[4] * 2.3 * go; }
    const ft = (n) => { const r = a !== null || fi ? [s[9 + n * 2], s[10 + n * 2], undefined] : REST[n]; if (!go) return r; const g = foot(u + n * 0.5, q); const hop = go < 1 ? sin(go * PI) * 0.05 * n : 0; return [mix(r[0], g[0], go), mix(r[1], g[1], go) + hop, mix(cl(r[1] * 130, 0, 40), g[2], go)]; }; const t = tn / 6;
    if (tn) { s[8] += 0.03 * sin(t * PI); } const blink = !lv && !fi && a === null && ph === IDLE - 3;
    rig.set(`pal${i}`, { t: lv ? (u * TAU) / 11 : (u * TAU) / 2.6, go: lv > 1.6, yaw: tn ? [PI * io(t * 1.5), PI * io(t * 1.35 - 0.16), PI * io(t * 1.3 - 0.3)] : [0, 0, 0], feet: [ft(0), ft(1)], bre, lean: s[5], hx: s[7], hy: s[8], head: s[6] + head, cape: wing + (a !== null ? -s[5] * 0.8 : bre * 2), skirt: lv ? go * (3 + w1 * 5) : 0, wp: [s[0], s[1], s[2]], fu: s[3], ff: s[4], sling: W === 3 ? { a: s[4] - 84 + (a === null ? 6 : 0), pull: s[13], fly: a !== null && a >= 0 && a < 0.22 ? sin((a / 0.22) * PI) : 0 } : null, face: blink ? 'head3' : a !== null && a > -0.35 && a < 0.45 ? 'head2' : 'head' });
  };
  const CW = 2; const CH = 1.5; const get = (key, h, args) => { let e = pool.get(key); if (e) { pool.delete(key); pool.set(key, e); return e; } const im = img(`evo/rig_pal${args[0]}`); if (!ok(im)) return null; N.bake++; const q = min(dens(), (h > 90 ? 200 : 140) / h); const w = round(h * CW * q); const hh = round(h * CH * q); if (live >= MAX) { const [k0, v] = pool.entries().next().value; pool.delete(k0); e = v; if (e.cv.width !== w || e.cv.height !== hh) { e.cv.width = w; e.cv.height = hh; } else { e.g.setTransform(1, 0, 0, 1, 0, 0); e.g.clearRect(0, 0, w, hh); } } else { const [cv, g] = board(w, hh); e = { cv, g }; live++; } pose(...args); e.g.setTransform(q, 0, 0, q, 0, 0); rig.draw(e.g, im, `pal${args[0]}`, (h * CW) / 2, h * CH * 0.86, h, q); pool.set(key, e); return e; };
  // ---------- 每个人现在是什么姿势 ----------
  const leg = (i, h) => { const R = RIG[`pal${i % 4}`]; size(R); return (h * (R.L1 + R.L2)) / R.H; }; const step = (p, dt, h, T, gun) => {
    const z = p.z || (p.z = { x: p.x, y: p.y, s: 0, ph: p.i * 0.37, am: 0, f: p.f, tn: 0, from: p.f, le: 0, lv: 0, lean: 0, vx: 0, idle: 0, w: 0 }); let dx = p.x - z.x; let dy = p.y - z.y; z.x = p.x; z.y = p.y; if (dt <= 0) return z; if (abs(dx) + abs(dy) > 60) dx = dy = 0; const d = hypot(dx, dy); const k = h / 54; const s = d / dt / k; z.s += (s - z.s) * min(1, dt * 16);
    // 转身：不到 0.2 秒，头先过去
    if (p.f !== z.f && !z.tn) { z.from = z.f; z.f = p.f; z.tn = 0.001; } if (z.tn) { z.tn += dt / 0.21; if (z.tn >= 1) z.tn = 0; } const face = z.tn && z.tn < 0.62 ? z.from : z.f;
    // 迈步：走一整步的路，腿正好转一圈；倒着走就倒着转
    const mov = z.s > 9; const want = mov ? cl(lvOf(z.s), 0.5, 4) : 0.5; z.lv += cl(want - z.lv, -dt * 13, dt * 13); z.q = max(0.5, round(z.lv * 2) / 2); z.am = cl(z.am + (mov ? dt / 0.1 : -dt / 0.16)); const dir = abs(dx) > abs(dy) * 0.3 && dx * face < 0 ? -1 : 1; if (d) z.ph += (dir * d) / (cyc(z.show || z.q) * leg(p.i, h)); else if (z.am > 0 && z.am < 1) z.ph += dt * 0.6; z.idle = z.am > 0 || p.hit < 0.5 ? 0 : z.idle + dt;
    // 起步往前倾、刹住往后仰：整个人绕着脚转一点点
    const ax = (p.vx - z.vx) / max(dt, 0.008); z.vx = p.vx; z.le += (cl(ax * 0.011, -10, 10) - z.le) * min(1, dt * 9); { const a = 260 * (z.le - z.lean) - 24 * (z.lv2 || 0); z.lv2 = (z.lv2 || 0) + (a || 0) * min(dt, 0.033); z.lean += z.lv2 * min(dt, 0.033); }
    // 出手前先收力：快到出手的时候、而且够得着了
    const cd = p.cdT || 0.5; z.W = min(0.17, cd * 0.4); z.R = min(0.36, max(0.1, cd - z.W)); const m = p.m; const near = m && m.hp > 0 && (gun || hypot(m.x - p.x, m.y - p.y) < m.r + 40); z.w = near && p.cd < z.W ? min(1, z.w + dt / z.W) : max(0, z.w - dt / 0.12); return z; };
  const draw = (p, dt, T, h, gun) => {
    const i = p.i % 4; const sl = gun || i === 3 ? 1 : 0; const z = step(p, dt, h, T, gun); N.draw++; let a = null; let k = p.n || 0; if (p.hit < z.R) { a = p.hit / z.R; k--; } else if (z.w > 0) a = -1 + z.w * 0.7; const A = a === null ? null : a < 0 ? round(a * 6.67) / 6.67 : round(a * 8) / 8; const mix2 = A !== null; /* 几层叠在一起时每层分粗一点，不然搭出来的格子太多、存不下 */ const am = mix2 ? (z.am > 0.45 ? 1 : 0) : round(z.am * 3) / 3; const tn = z.tn ? (mix2 ? cl(round(z.tn * 3) * 2, 2, 4) : cl(round(z.tn * 6), 1, 5)) : 0;
    const lv = am ? (mix2 || tn ? (z.q < 2.3 ? 1.5 : 3) : am < 1 ? max(1, round(z.q)) : z.q) : 0; z.show = lv; /* 画的是哪一档，就按哪一档算步子 */ let ph; let fi = 0; if (lv) { const n = A !== null || tn || am < 1 ? 8 : PH; ph = ((floor((((z.ph % 1) + 1) % 1) * n) % n) * PH) / n; } else { const t = (T / 1000 + i * 1.31 + p.i * 0.77) % (5.5 + i * 0.8); if (z.idle > 1.2 && A === null && !tn && t < 1.7) { if (z.fi || t < 0.12) { fi = 1; z.fi = 1; } } else z.fi = 0; ph = fi ? min(FID - 1, floor((t / 1.7) * FID)) : A !== null || tn ? 0 : floor(((T / 3000 + p.i * 0.37) % 1) * IDLE); }
    k = A === null ? 0 : (k + p.i) & 1; if (sl) k = 0; const f = tn ? z.from : z.f; const e = get(`${i}${sl}|${lv}|${ph}|${am}|${k}|${A}|${tn}|${fi}|${h}`, h, [i, sl, lv, ph, am, k, A, tn, fi]); shadow(p.x, p.y, h * 0.23); if (!e) return; const w = h * CW; const hh = h * CH; c.save(); c.translate(p.x, p.y + 2); c.rotate((z.lean * PI) / 180); c.scale(f, 1); c.drawImage(e.cv, -w / 2, -hh * 0.86, w, hh); c.restore();
  };
  return { draw, N, clear: () => { pool.clear(); live = 0; }, get size() { return pool.size; } };
}
