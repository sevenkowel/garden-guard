// ⚠️ 自动生成：从 public/js 复制过来，不要在这里改。改 public/js 里的原文件，再运行 scripts/sync-core.sh
// 格斗家出三招时的人（12-30）：极武霸皇踢、地狱摇篮、闪电连环踢用整张画的姿势，按时间一张接一张；站着、跑、别的招还是零件小人（rig.js）
//   以前是零件硬摆出来的，僵。图和关节是 scripts/ship-fistpose.py 切的（pose-art.js），规则、时间都不在这里：fist3.js、flash.js
//   每个姿势进来时先差十几度，几十毫秒转到位、冲过一点再收住，停着也慢慢往前送，不会定成一张贴纸；拳套单独套上去，孩子换了哪副就是哪副
//   踢的时候让脚底正好碰到怪（aim）；抱着的怪夹在身子和前面那条胳膊中间（carry）
import { POSE } from './pose-art.js'; import { C1, C3, WALK1 } from './fist3.js'; import { T4, isFlash } from './flash.js'; import { drawList, cvs } from './rig.js';
const { sin, cos, PI, min, max, abs, floor, sign } = Math; const cl = (v, a = 0, b = 1) => max(a, min(b, v)); const mix = (a, b, u) => a + (b - a) * u; const eo = (u) => 1 - (1 - cl(u)) ** 3; const ei = (u) => cl(u) ** 2.2; const io = (u) => { u = cl(u); return u * u * (3 - 2 * u); };
const Q = 118 / 452; // 图上一个像素是画面里多大（站直 118）
export const POSE_IMG = { ult: ['pose_king', 'pose_low'], cradle: ['pose_crad', 'pose_ball'], flash: ['pose_flash', 'pose_low'] };
// 霸皇踢六脚：[姿势, 踢怪身上多高（几成）, 踢出去之前收腿用哪张]
export const KICK6 = [['k_side', 0.55, 'k_cham'], ['k_round', 0.8, 'k_turn'], ['k_spin', 0.5, 'k_turn'], ['k_axe', 0.7, 'k_cham'], ['k_high', 0.95, 'k_turn'], ['k_last', 0.75, 'k_turn']];
const FK = ['f_flat', 'f_back', 'f_fly']; // 闪电连环踢轮着来：平踢、回身踢、飞踢；最后一脚 f_last
// 进来的那一下：u 毫秒，先差 r0 度、几十毫秒到位，再冲过一点收住，然后慢慢往前送
const into = (u, r0, d = 46) => { const k = cl(u / d); return u < d ? r0 * (1 - eo(k)) : -r0 * 0.16 * sin(PI * cl((u - d) / 110)); };
const hit = (u) => ({ sx: 1 + 0.07 * (1 - cl(u / 80)), sy: 1 - 0.05 * (1 - cl(u / 80)) });
export function makeFistPose(V) {
  const { c } = V; let S = null; let last = false; let kN = 0; let G0 = null; let bump = { t: 9, i: 0 }; const flyer = new Map(); const tints = new Map(); let used = 0; const h = () => V.g.h; const pre = (t, a, b) => cl((t - a) / (b - a));
  const has = (n) => V.ok(V.img(`pose_${POSE[n].s}`));
  // 踢哪儿：离得最近的那只（定住的、或大王），脚底要碰到它身上的哪一点
  const foe = () => { const q = h(); const l = V.g.foes.filter((f) => !f.dead && f.st !== 'intro'); const hug = l.filter((f) => f.hug); return (hug.length ? hug : l.filter((f) => (f.x - q.x) * q.face > -30 && abs(f.x - q.x) < 300)).sort((a, b) => abs(a.x - q.x) - abs(b.x - q.x))[0]; };
  const spot = (f, up) => { const q = h(); return { x: (f.x - q.x) * q.face - f.w * (f.k === 'boss' ? 0.42 : 0.3), z: f.z + min(f.h, f.k === 'boss' ? 150 : 96) * up }; };
  const turn = (s, x, y) => { const r = (s.rot || 0) * PI / 180; const [a, b] = s.pv || [0, 0]; const X = (x - a) * (s.sx || 1); const Y = (y - b) * (s.sy || 1); return [a + X * cos(r) - Y * sin(r), b + X * sin(r) + Y * cos(r)]; };
  const tipOf = (s) => { const t = POSE[s.n].t; if (!t) return null; const [x, y] = turn(s, t[0], t[1]); return { x: x * Q, z: -y * Q }; };
  const aim = (s, up, z0 = 0, lim = 90) => { const f = foe(); const t = tipOf({ ...s, rot: 0, sx: 1, sy: 1 }); if (!f || !t) return { ...s, dx: (s.dx || 0) + 30, dz: (s.dz || 0) + z0 }; const p = spot(f, up); return { ...s, dx: (s.dx || 0) + cl(p.x - t.x, -40, lim), dz: (s.dz || 0) + max(z0, p.z - t.z - h().z) }; };
  // ---------- 极武霸皇踢 ----------
  const king = (t) => {
    const fly = (a, b) => { const u = pre(t, a, b); return { n: 'k_fly', rot: into(t - a, 16) + 5 * u, dz: 46 + 16 * sin(PI * u ** 0.8), dx: -14 * (1 - eo(u * 3)), ...hit(t - a) }; }; const low = (a, k = 1) => ({ n: 'k_crouch', rot: 0, sy: 1 - 0.07 * k * cl((t - a) / 90), sx: 1 + 0.03 * k * cl((t - a) / 90), dx: -6 * k * cl((t - a) / 90) });
    if (t < 44) return null; if (t < C3.go1 - 12) return low(44); if (t < 400) return fly(C3.go1 - 12, 400); if (t < C3.go2 - 12) return { ...low(400, 1), sy: 0.93 + 0.05 * sin(PI * pre(t, 400, 628)) }; if (t < 872) return fly(C3.go2 - 12, 872); if (t < 968) return { ...low(872, 0.6), sy: 0.92 + 0.08 * pre(t, 872, 968) }; if (t < C3.lift) return null; // 站直收势还是零件小人
    const in1 = 46 * io(pre(t, C3.lift, C3.up)); if (t < C3.up - 8) { const u = pre(t, C3.lift, C3.up); return { n: 'k_cham', rot: mix(6, -9, io(u)), dx: in1, dz: 5 * sin(PI * u), sy: 1 - 0.05 * sin(PI * u * 0.9) }; }
    if (t < C3.hit[0] - 74) { const u = t - C3.up + 8; return { n: 'k_high', rot: into(u, 24, 50) - 2.5 * cl(u / 140), dx: in1, dz: 8 * eo(u / 60) * (1 - cl((u - 90) / 80) * 0.4), ...hit(u) }; }
    for (let i = 0; i < 6; i++) { const a = C3.hit[i]; const b = i < 5 ? C3.hit[i + 1] : C3.still + 40; const gap = i ? a - C3.hit[i - 1] : 110; const [n, up, ch] = KICK6[i]; const s0 = a - (gap > 95 ? 40 : 30); const e = i < 5 ? b - (b - a > 95 ? 72 : 52) : b; if (t < s0) return aim({ n: ch, rot: mix(4, -8, pre(t, a - 74, s0)) }, 0, 6 + i * 1.5, 34); if (t < max(e, a + 26)) { const u = t - s0; return aim({ n, rot: into(u, [18, -16, 20, -26, 22, 20][i], a - s0) + (i === 5 ? -4 * cl(u / 140) : 0), dx: 3 * cl((t - a) / 60), ...hit(t - a) }, up, POSE[n].r[5] > POSE[n].r[3] * 0.8 ? 0 : 40); } }
    if (t < C3.boom - 26) { const u = pre(t, C3.still + 40, C3.boom - 26); return aim({ n: 'k_cham', rot: -6 - 8 * eo(u), sy: 1 + 0.03 * u }, 0, 10 + 16 * eo(u), 34); } // 最后一脚之前：腿高高收起来，人往后仰、腾起来一点
    if (t < C3.boom + 390) { const u = t - C3.boom + 26; const k = cl(u / 26); return { n: 'k_stomp', rot: mix(-10, 0, eo(k)) + 1.2 * sin(u / 34) * Math.exp(-u / 120), dx: 40 * (1 - io(pre(t, C3.boom + 250, C3.boom + 390)) * 0.75), dz: 22 * (1 - ei(k)), sy: 1 - 0.1 * Math.exp(-max(0, u - 26) / 60) * cl(k), sx: 1 + 0.06 * Math.exp(-max(0, u - 26) / 60) * k }; } return null; };
  // ---------- 地狱摇篮：抱住、转身、蹲着抱紧、举起来、往后倒、头朝下砸，再翻过去接下一圈 ----------
  const SW = 236; // 抱住以后到哪一毫秒抡到另一边
  const HM = [-20, -140]; // c_roll 绕着哪儿翻（从脚底量，图上的像素）
  // 抱成团朝大王滚（12-31）：六张画好的，挑离现在转到的角度最近的那张，差的几度再转一点补上；身子一直贴着地滚（pose-art.js 的 z 记着每个角度最低点多低）
  const BALL = ['b_0', 'b_1', 'b_2', 'b_3', 'b_4', 'b_5']; let bz = 26; let spin0 = 0; const wrap = (a) => ((((a + 180) % 360) + 360) % 360) - 180;
  const ballAt = (sp) => { let n = BALL[0]; let e = 999; for (const k of BALL) { const q = wrap(sp - POSE[k].z[0]); if (abs(q) < abs(e)) { e = q; n = k; } } const l = POSE[n].z; const v = cl((e + 60) / 15, 0, 7.999); const i = floor(v); return { n, rot: e, lo: mix(l[1 + i], l[2 + i], v - i) * Q }; };
  const ball = (b) => { if (b.ph === 'in' && b.t < 95) { const u = b.t / 95; return { n: 'b_in', rot: mix(-10, 20, u), dz: 33, dx: 6 * u, qx: 1 + 0.06 * u }; } const k = Math.exp(-b.hit / 0.05) * (b.n ? 1 : 0); return { ...ballAt(b.spin), dz: bz, qx: 1 - 0.16 * k + (b.ph === 'go' ? 0.05 : 0), qy: 1 + 0.1 * k - (b.ph === 'go' ? 0.03 : 0) }; };
  // 滚完：团着落地，猛地弹开，收着膝盖升上去，一脚踢平，再借力往后翻
  const spring = (t) => { const v = t - C1.jump; if (v < 62) { const a = wrap(spin0); const u = eo(v / 62); return { ...ballAt(a * (1 - u)), dz: bz, qx: 1 + 0.12 * sin(PI * v / 62), qy: 1 - 0.14 * sin(PI * v / 62) }; } if (t < C1.kick - 74) { const u = pre(t, C1.jump + 62, C1.kick - 74); return { n: 'b_up', rot: into(v - 62, 26, 60) + mix(4, -9, u), dz: 30 + 8 * eo(u), dx: -4 * u, ...hit(v - 62) }; }
    if (t < C1.kick + 150) { const u = t - C1.kick + 74; const w = t - C1.kick; const e = w > 0 ? Math.exp(-w / 60) : 0; return aim({ n: 'b_kick', rot: into(u, -24, 66) + (w > 0 ? -3 * cl(w / 150) : 0), dx: 8 * e, sx: 1 + 0.05 * e, sy: 1 - 0.03 * e }, 0.6, 34, 84); } return null; };
  const cradle = (t, miss) => {
    if (t < 40) return null; if (miss) return t < 230 ? { n: 'c_grab', rot: into(t - 40, -9), dx: 12 * eo((t - 40) / 90), sy: 1 - 0.03 * pre(t, 90, 200) } : null; if (h().ball) return ball(h().ball); if (h().bk && t >= C1.jump - 2 && t < C1.kick + 150) return spring(t); const B = 1;
    if (h().crT != null && t >= h().crT && t - h().crT < WALK1.turn) { const w = io((t - h().crT) / WALK1.turn); return { n: 'c_lift', F: w < 0.5 ? -1 : 1, rot: w < 0.5 ? mix(6, -12, w * 2) : mix(-14, -6, w * 2 - 1), sx: 0.7 + 0.3 * abs(cos(PI * w)), sy: 1 + 0.05 * sin(PI * w), a: mix(0, -40, w), sw: w }; } // 边走边翻时换方向：把怪抡过头顶
    if (t < 130) return { n: 'c_grab', rot: into(t - 40, -9), dx: 14 * eo((t - 40) / 60), ...hit(t - C1.grab) };
    if (t < C1.end) {
      if (t < SW) { const u = pre(t, 130, SW); const w = io(u); /* 抡过去：先朝原来那边举起来，怪过了头顶人才转身（12-30 以前怪一下子从右边跳到左边） */ return { n: 'c_lift', F: w < 0.5 ? -1 : 1, rot: w < 0.5 ? mix(10, -12, w * 2) : mix(-14, 4, w * 2 - 1), sx: 0.7 + 0.3 * abs(cos(PI * w)), sy: 1 + 0.05 * sin(PI * w), a: mix(0, 6, u), sw: w }; } if (t < C1.roll - 66) { const u = pre(t, SW, C1.roll - 66); const go = min(1, (h().vx1 || 0) / 30); /* 蹲着挪：一颠一颠地跳着走，脚不拖地 */ return { n: 'c_roll', dz: 7 * go * abs(sin(t / 52)), rot: 3 + 3 * sin(t / 46) * (1 - u) + 5 * u, sy: 1.04 - 0.08 * eo(u * 2) , sx: 0.98 + 0.03 * eo(u * 2), a: 6 + 4 * sin(t / 38) }; } // 怪在挣，人越蹲越低
      const v = (t - C1.roll) / C1.each; const u = v < 0 ? t - C1.roll : (v - floor(v)) * C1.each;
      if (u < 62) { const k = pre(u, v < 1 ? -66 : 0, 62); return { n: 'c_lift', rot: mix(v < 1 ? 7 : 3, -19, k ** 1.4), pv: [-98, 0], dx: 8, sy: 0.95 + 0.08 * eo(k * 1.6), a: mix(0, -36, k ** 1.5) }; }
      if (u < 130) { const k = pre(u, 62, 130); return { n: 'c_arch', rot: mix(20, -14, k ** 1.2), dx: 15, a: mix(-62, -140, k) }; }
      if (u < 228) { const w = u - 130; const e = Math.exp(-max(0, w - 38) / 34) * (w > 34 ? 1 : 0); return { n: 'c_slam', rot: into(w, 12, 38), dx: 22, sy: 1 - 0.09 * e, sx: 1 + 0.05 * e, a: mix(-158, -184, cl(w / 38)) }; }
      const k = pre(u, 228, C1.each); const e = k ** 0.86; return { n: 'c_roll', rot: mix(-196, -360, e), pv: HM, dx: mix(-26, 8, io(k)), dz: mix(6, 0, k) + 16 * sin(PI * k), a: mix(-200, -360, e) };
    }
    if (t < C1.jump + 14) { const u = pre(t, C1.end, C1.jump); return { n: 'c_land', F: B, rot: 0, sy: 1 - 0.07 * sin(PI * u), sx: 1 + 0.03 * sin(PI * u) }; }
    if (t < C1.kick - 96) { const u = pre(t, C1.jump, C1.kick - 96); return { n: 'c_tuck', F: B, rot: mix(-16, 14, u), dz: 40 + 6 * eo(u), sy: 1.04 - 0.04 * u, sx: 0.96 + 0.04 * u }; }
    if (t < C1.kick + 96) { const u = t - C1.kick + 96; const w = t - C1.kick; const e = w > 0 ? Math.exp(-w / 50) : 0; return { n: 'c_stamp', F: B, rot: into(u, 14, 50), dz: 40 - 7 * e, sy: 1 - 0.08 * e + (w < 0 ? 0.05 * u / 96 : 0), sx: 1 + 0.04 * e }; }
    if (t < C1.land - 30) { const u = pre(t, C1.kick + 96, C1.land - 30); return { n: 'c_tuck', F: u < 0.45 ? B : 1, rot: mix(-30, -352, u), dz: mix(54, 34, u) }; }
    if (t < C1.land + 96) { const u = t - C1.land; const e = u > 0 ? Math.exp(-u / 60) : 0; return { n: 'c_land', rot: mix(-10, 0, cl((u + 30) / 40)), sy: 1 - 0.08 * e, sx: 1 + 0.05 * e, dz: 3 * cl(-u / 30) }; } return null; };
  // ---------- 闪电连环踢 ----------
  const flash = (act, t) => { const n = last ? 'f_last' : FK[kN % 3];
    if (act === 'flash') return t < 34 ? null : { n: 'k_crouch', rot: 0, dx: -8 * eo((t - 34) / 80), sy: 1 - 0.07 * eo((t - 34) / 90), sx: 1 + 0.03 * eo((t - 34) / 90) };
    if (act[2] >= '1' && act[2] <= '4') { if (t < 26) return { n: 'f_tuck', rot: mix(6, -10, t / 26), dz: 54, sx: 1.05, sy: 0.96 }; const u = t - 26; return aim({ n, rot: into(u, [14, -16, 18][kN % 3] * (last ? 1.3 : 1), 26) + (u > 40 ? 3 * cl((u - 40) / 80) : 0), dx: 4 * cl((u - 30) / 80), ...hit(t - T4.go) }, [0.55, 0.7, 0.42][kN % 3], n === 'f_back' ? 0 : 30); }
    if (act === 'fkb') return t < T4.back + 6 ? { n: 'f_land', rot: mix(-7, 0, t / 50), dx: 0, dz: 7 * sin(PI * cl(t / 50)) } : { n: 'k_crouch', rot: 0, sy: 1 - 0.07 * pre(t, 56, 95), dx: -5 * pre(t, 56, 95) };
    if (act === 'fkz') { if (t < 74 && kN >= 0) return aim({ n: last ? 'f_last' : n, rot: 5 * (t / 74), dx: 4 + 5 * (t / 74) }, [0.55, 0.7, 0.42][kN % 3], 0); if (t < 236) { const u = t - 74; const e = Math.exp(-u / 60); return { n: 'f_land', rot: mix(-8, 0, eo(u / 60)), dx: 16 * (1 - io(u / 162)), sy: 1 - 0.09 * e, sx: 1 + 0.05 * e }; } return null; }
    if (t < 30) return { n: 'f_tuck', rot: 0, dz: 50 }; if (t < 318) { const u = t - 30; return { n: 'f_flat', rot: into(u, 14) + 6 * cl(u / 288), dz: 58 - 16 * ei(u / 288), ...hit(u - 60) }; } if (t < 440) { const e = Math.exp(-(t - 318) / 60); return { n: 'f_land', rot: 0, sy: 1 - 0.09 * e, sx: 1 + 0.05 * e, dx: 10 * (1 - pre(t, 330, 440)) }; } return null; };
  const at = (q) => (q.act === 'ult' ? king(q.t) : q.act === 'cradle' ? cradle(q.t) : q.act === 'crmiss' ? cradle(q.t, 1) : isFlash(q.act) ? flash(q.act, q.t) : null);
  const mat = (s) => { const F = h().face * (s.F || 1); c.scale(F * (s.qx || 1), s.qy || 1); const [a, b] = s.pv || [0, 0]; c.translate(a * Q, b * Q); c.rotate((s.rot || 0) * PI / 180); c.scale(s.sx || 1, s.sy || 1); c.translate(-a * Q, -b * Q); };
  // 残影：把这一格染成蓝的，存着反复用；不放招一会儿就放掉
  const tint = (n, col) => { const k = n + col; let e = tints.get(k); used = 0; if (e) return e; const r = POSE[n].r; const [cv, g] = cvs(r[2] / 2, r[3] / 2); g.drawImage(V.img(`pose_${POSE[n].s}`), r[0], r[1], r[2], r[3], 0, 0, cv.width, cv.height); g.globalCompositeOperation = 'source-atop'; g.fillStyle = col; g.fillRect(0, 0, cv.width, cv.height); tints.set(k, cv); return cv; };
  const layer = (s, r) => c.drawImage(V.img(`pose_${POSE[s.n].s}`), r[0], r[1], r[2], r[3], -r[4] * Q, -r[5] * Q, r[2] * Q, r[3] * Q);
  const TON = { k_last: [-105] }; // 旋棍横着长：举在头顶的那只手往上斜一点，别横在脸上
  // 整张画的招里拳套缩小一点（12-31 主人要求：每一格都要认得出头和脸、看得清踢出去的腿）：普攻、站着的大小不动。手原来举在脸前面的那几格重画过，放低了（pose_low）
  const SMALL = { arm: 0.66, glove: 0.8, tonfa: 0.88, claw: 0.8 }; const smallOf = (wp) => { for (const k in SMALL) if (wp?.n.endsWith(`_${k}`)) return SMALL[k]; return 1; };
  const gloves = (s) => { const wp = V.wp(); const k = V.rigOf(h()).k * smallOf(wp); const im = V.img('fist'); const turn = wp?.n.endsWith('_tonfa') ? TON[s.n] : null; for (const [i, [x, y, a0]] of POSE[s.n].g.entries()) { const a = turn?.[i] ?? a0; const r = a * PI / 180; const f = abs(a) > 90 ? -1 : 1; drawList(c, 'fist', [['blade', [k * cos(r), k * sin(r), -k * f * sin(r), k * f * cos(r), x * Q, y * Q], 0, 0, 0, 0]], im, k, 0, 0, V.px, 'n', wp); } };
  // 抱着的怪在画面哪儿、歪几度：跟着人两条胳膊圈起来的那一点
  const carry = (s, f, i) => { const q = h(); const F = q.face * (s.sw != null ? 1 : s.F || 1); const p = POSE[s.n].h; if (!p) return null; const [x, y] = turn(s, p[0], p[1]); const a = (s.a ?? s.rot ?? 0) + i * 9; const half = f.h * 0.42; const up = s.n === 'c_roll' ? max(0, cos(a * PI / 180)) : s.n === 'c_lift' ? 0.45 : 0; /* 蹲着时怪往前、往下一点，露出人的脸 */ const z = max(-y * Q - up * 15 + (s.dz || 0) + q.z + i * 5, half * (0.44 + 0.3 * abs(cos(a * PI / 180)))); if (s.sw != null) { /* 从身前贴着地，过头顶，到另一边：一条弧线 */ const w = s.sw; const x1 = (s.dx || 0) + x * Q + up * 17 + i * 11 * (1 - 2 * (up === 0)); return { x: V.sx(q.x + F * mix(-(40 + i * 16), x1, w)), y: V.sy(q.y, mix(half, z, w) + 58 * sin(PI * w)), a: F * PI / 180 * (a * w - (1 - 2 * w) * 46 * sin(PI * w) * -1), h: half }; } return { x: V.sx(q.x + F * ((s.dx || 0) + x * Q + up * 17 + i * 11 * (1 - 2 * (up === 0)))), y: V.sy(q.y, z), a: a * F * PI / 180, h: half }; };
  const holds = (f) => !!(S && f.hug && h().act === 'cradle' && h().t < C1.end && POSE[S.n].h && (S.n !== 'c_grab'));
  // 霸皇踢最后一脚：几只怪真的位置几乎在一起，画的时候让它们有先有后、有高有低、朝不同方向翻，看着才不像一张图；真的位置、伤害不动
  const FLY = [[-46, 1, -34, 0], [46, 0.74, 40, 0.05], [4, 0.52, 96, 0.1], [78, 0.88, -72, 0.03]]; // 往旁边错多少、飞到真高度的几成、歪几度、晚几秒
  const soar = (d) => { const q = h(); if (q.act === 'ult' && q.t > C3.boom - 80 && q.t < C3.boom + 60) for (const f of V.g.foes) if (f.hug) { const w = P.foeFx(f); if (w) flyer.set(f, { w0: w, z0: f.z, t: 0, k: 0, j: V.g.foes.filter((e) => e.hug).indexOf(f), F: q.face, dx: w.dx, dz: w.dz, a: w.a }); }
    for (const [f, y] of flyer) { if (f.hug) continue; const [x, kz, a, late] = FLY[y.j % 4]; y.t += d; const u = io((y.t - late) / 0.2); const air = f.z > 0 || f.st === 'air' || y.t < 0.1; if (!V.g.foes.includes(f)) { flyer.delete(f); f.tilt = 0; continue; } const aim = air ? (f.vz < -120 ? 0.45 : 1) : f.st === 'down' ? 0.45 : 0; y.k += (aim - y.k) * min(1, d * (aim === 1 ? 7 : 3)); const w = 1 - u; const up = cl(f.z / 60); y.dx = y.w0.dx * w * (air ? 1 : 0) + y.F * x * y.k; y.dz = air ? mix(y.z0 + y.w0.dz, f.z * kz, u) - f.z : y.dz * max(0, 1 - d * 14); y.up = max(0, f.z - y.z0); y.a = y.w0.a * w + y.F * a * PI / 180 * u * up; f.tilt = abs(y.a) > 0.04 ? 1 : 0; if (!air && f.st !== 'down' && abs(y.dx) < 1) { flyer.delete(f); f.tilt = 0; } } };
  const P = {
    get on() { return !!S; }, get pose() { return S; }, holds,
    go(e) { last = !!e.last; kN = e.n ?? 0; }, kick(i) { bump = { t: 0, i }; }, // 霸皇踢第几脚踢中了
    target: (up) => { const f = foe(); if (!f) return null; const p = spot(f, up); return { x: h().x + h().face * p.x, z: p.z }; },
    step(d, dt) { if (G0 !== V.g) { G0 = V.g; tints.clear(); flyer.clear(); S = null; } bump.t += V.g.hold > 0 ? dt * 0.4 : d; { const b = h().ball; if (b) { spin0 = b.spin; bz += (ballAt(b.spin).lo - bz) * min(1, d * 34); } } soar(d); const s = at(h()); S = s && has(s.n) ? s : null; if (!S && tints.size && (used += dt) > 2) tints.clear(); },
    hip() { if (!S) return null; const q = POSE[S.n]; const F = h().face * (S.F || 1); return [F * (S.dx || 0), -(S.dz || 0) - (q.r[5] > q.r[3] * 0.8 ? 54 : 0)]; }, // 火顺着小腿往胯那边烧
    // 着火时两只脚在哪（和 rig 的 J 一样从脚底中间量）
    feet() { if (!S) return null; const F = h().face * (S.F || 1); const l = POSE[S.n].f.map(([x, y]) => { const [a, b] = turn(S, x, y); return [F * (a * Q + (S.dx || 0)), b * Q - (S.dz || 0)]; }); return { footA: l[0], footB: l[1] }; },
    draw(e, one, al = 1, lit = 0) { /* lit：挨打提亮的那一遍，只提亮自己，怀里的怪不跟着再画 */ const s = S; const X = V.sx(e.x) + e.face * (s.F || 1) * (s.dx || 0); const Y = V.sy(e.y, e.z) - (s.dz || 0); const put = (fn) => { c.save(); c.globalAlpha = al; c.translate(X, Y); mat(s); fn(); c.restore(); }; put(() => layer(s, POSE[s.n].r)); const l = lit ? [] : V.g.foes.filter(holds).reverse(); l.forEach((f, j) => { const i = l.length - 1 - j; const p = carry(s, f, i); c.save(); c.translate(p.x, p.y); c.rotate(p.a); c.translate(-V.sx(f.x), -(V.sy(f.y, f.z) - p.h)); one(f); c.restore(); }); if (!lit && l.length && POSE[s.n].arm) put(() => layer(s, POSE[s.n].arm)); put(() => gloves(s)); c.globalAlpha = 1; },
    ghost: () => (S ? { s: S, F: h().face * (S.F || 1) } : null), ghostDraw(q, x, y, a) { const { s, F } = q; const r = POSE[s.n].r; const cv = tint(s.n, '#4aa8ff'); c.save(); c.globalAlpha = a; c.translate(x + F * (s.dx || 0), y - (s.dz || 0)); c.scale(F * h().face, 1); mat({ ...s, F: 1 }); c.drawImage(cv, 0, 0, cv.width, cv.height, -r[4] * Q, -r[5] * Q, r[2] * Q, r[3] * Q); c.restore(); },
    // 定住的怪各有各的样：挨一脚才猛地一震，三只先后差一点、歪的方向也不一样
    foeAct: (f) => { const q = h(); if (!f.hug) return null; if (holds(f) && q.t > 120) return ['hug', 100]; if (q.act !== 'ult' || q.t < C3.up) return null; const j = V.g.foes.filter((e) => e.hug).indexOf(f); const b = bump.t * 1000 - j * 22; const m = (bump.i + j) % 3; return [['hurt', 'push', 'floathit'][m], b < 0 ? 150 : 40 + min(110, b * 0.8)]; },
    fly: (f) => flyer.get(f),
    foeFx(f) { const q = h(); const y = flyer.get(f); if (y && !f.hug) return y; if (!f.hug || q.act !== 'ult' || q.t < C3.stand) return null; const j = V.g.foes.filter((e) => e.hug).indexOf(f); const b = bump.t * 1000 - j * 22; const k = b < 0 ? 0 : Math.exp(-b / 55) * cl(b / 14 + 0.3); const in1 = io(pre(q.t, C3.stand, C3.up + 60)); const up = q.t > C3.up ? 1 : 0; const w = [0.55, 0.8, 0.5, 0.7, 0.95, 0.75][bump.i]; return { dx: q.face * (in1 * [0, 30, 14, 44][j % 4] + k * [15, 11, 9, 7][j % 4]), dz: in1 * [0, 13, -7, 6][j % 4] + up * 3 * sin(V.RT * 7 + j * 2) + k * (w - 0.5) * 22, a: q.face * PI / 180 * (up * [6, -13, 17, -7][j % 4] + k * ([14, 24, 12, -20, -26, 18][bump.i]) * [1, 0.8, 0.9, 0.7][j % 4]) }; },
  };
  return P;
}
