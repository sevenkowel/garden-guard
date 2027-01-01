// ⚠️ 自动生成：从 public/js 复制过来，不要在这里改。改 public/js 里的原文件，再运行 scripts/sync-core.sh
// 万象进化主角的第二种画法（12-31，主人：「左右转身跟个纸片人一样在翻转」）：整张画的姿势，按时间和走过的路换，不再把零件压扁翻面
//   一个样子一张图集 evo/ps_<名字>.webp，坐标在 pose-art.js（scripts/ship-evopose.py 切的，别手改）
//   姿势的名字：r0…r7 跑一整圈（两步），a0 a1 a2 第一刀（蓄、劈、收），b0 b1 b2 第二刀（换步、撩、收），t1 t2 t3 从右转到左（头先、正面换手、到位），
//   i0 i1 站着，h0 h1 挨打，u0 绝招攒劲 s0…s3 转一圈的四个方向 u1 收招，d0 d1 冲刺和刹住，e0 e1 进化，v0 赢了
//   只画了朝右的，朝左整张翻过来；中间三张是真的转过正面、把剑从一只手换到另一只手，所以翻过去看不出来
//   端炮的（豆豆）：r 是炮端平着跑，x0…x7 朝斜上打着跑，y0…y7 朝斜下；站着打 g0 g1 平、g2 g3 上、g4 g5 下（后一张是后坐力）。举盾的（坚果）：a 是盾撞、b 是跺地
//   绝招不转圈的（豆豆、火焰、蘑菇、太阳、冰霜、家人）：q0…q5 按先后。举阳伞的（太阳）光柱一直在扫，a0…b2 六张连成一圈舞步
//   用法和 rig.js 的 makeRig 一样：step(秒, { mx, my, face, aim, size, id, near, spin })、go('shoot|hurt|dash|evolve|ult|win|round')、draw(...)
import { PS } from './pose-art.js'; import { MASK } from './boss-mask.js'; export const hasPose = (id) => !!PS[id]; /* 跑着挨打另有一张的（武器和跑步时在同一侧）：图叫什么，没有就回空 */ export const runHurt = (id) => (PS[`ph_${id}`] ? `evo/ph_${id}` : '');
const { min, max, abs, sin, cos, hypot, PI, floor, sign } = Math; const cl = (u, a = 0, b = 1) => max(a, min(b, u)); const io = (u) => { u = cl(u); return u * u * (3 - 2 * u); };
export const TURN = 0.15; // 转一次身几秒；转身时照样能跑、能砍，不等它
const STEP = 0.92; // 跑一整圈（两步）走多少个身高：照画里两只脚跨多开定的，踩着的脚才不滑
const HIT = 0.075; // 砍中那一张停多久
// 节奏（2027-01-01，主人：「一直抖啊抖啊抖」）：[打人动作几秒放完, 放完至少歇几秒]。放着的时候、歇着的时候再叫「打」都不理，规则照样一下一下地打，人不用跟着每一下都挥手
//   刀剑一刀接一刀，歇得短；坚果、太阳、家人是身边的东西自己在打，歇得长。端炮的一直在射，只隔一会儿往后坐一下
const BEAT = { blade: [0.3, 0.16], nut: [0.36, 1.1], fam: [0.36, 1], pea: [0.09, 0.4], seed: [0.09, 0.4] }; const BEAT0 = [0.34, 0.45]; const DANCE = [1.3, 1.5]; /* 太阳：一圈舞步跳几秒、站着歇几秒 */
// 朝哪边：走路就朝走的方向；站着时稳住，怪在另一边待够 0.5 秒、离上次转身也有 1.4 秒才转。端炮的要看着打的方向（不然豆子从背后飞出去），也一样稳住才转。返回 1 右、-1 左
export function makeFacing() {
  let ft = 1; let wt = 0; let tt = 9;
  return { get face() { return ft; }, step(dt, { mx = 0, my = 0, face = 1, aim = null, size = 80, gun = false, dash = false, busy = false, now = false }) {
    tt += dt; const walk = abs(mx) > abs(my) * 0.35 && abs(mx) / size / dt > 0.14; const side = aim != null && abs(cos(aim)) > 0.3 ? (cos(aim) > 0 ? 1 : -1) : 0; let want = ft; let hold = 0.5; let gap = 1.4;
    if (dash) { want = face > 0 ? 1 : -1; hold = 0; gap = 0; } else if (gun && side) { want = side; hold = 0.3; gap = 0.9; } else if (walk) { want = mx > 0 ? 1 : -1; hold = 0.04; gap = 0.2; } else if (side) { want = side; if (now) hold = 0; }
    if (want === ft) { wt = 0; return ft; } if (busy && !dash && !walk) return ft; wt += dt; if (wt >= hold && tt >= gap) { ft = want; wt = 0; tt = 0; } return ft;
  } };
}
// 一段一段的动作：[到第几毫秒, 哪张]；y 离地多高（身高的几成）、sq 压扁还是拉长
const ACT = {
  hurt: { T: 250, l: [[80, 'h0'], [185, 'h1'], [250, 'h0']] },
  dash: { T: 330, l: [[235, 'd0'], [330, 'd1']] },
  evolve: { T: 900, l: [[270, 'e0'], [640, 'e1'], [760, 'e0'], [900, 'i1']], y: (t) => (t > 270 && t < 640 ? sin(((t - 270) / 370) * PI) * 0.34 : 0) },
  ult: { T: 900, l: [[170, 'u0'], [690, 'spin'], [900, 'u1']] },
  round: { T: 210, l: [[210, 'spin']] },
  stomp: { T: 420, l: [[120, 'b0'], [290, 'b1'], [420, 'b2']] },
  beans: { T: 1500, l: [[170, 'q0'], [300, 'q1'], [430, 'q2'], [760, 'q3'], [1080, 'q4'], [1500, 'q5']] },
  bird: { T: 1150, l: [[180, 'q0'], [330, 'q1'], [520, 'q2'], [640, 'q3'], [860, 'q4'], [1150, 'q5']] },
  thunder: { T: 1500, l: [[170, 'q0'], [330, 'q1'], [760, 'q2'], [960, 'q3'], [1240, 'q4'], [1500, 'q5']] },
  rise: { T: 1300, l: [[190, 'q0'], [350, 'q1'], [540, 'q2'], [780, 'q3'], [1050, 'q4'], [1300, 'q5']] },
  frost: { T: 1200, l: [[150, 'q0'], [270, 'q1'], [440, 'q2'], [740, 'q3'], [960, 'q4'], [1200, 'q5']], y: (t) => (t > 150 && t < 440 ? sin(((t - 150) / 290) * PI) * 0.42 : 0) },
  rally: { T: 1400, l: [[140, 'q0'], [420, 'q1'], [680, 'q2'], [880, 'q3'], [1100, 'q4'], [1400, 'q5']], y: (t) => (t > 680 && t < 880 ? sin(((t - 680) / 200) * PI) * 0.24 : 0) },
  win: { T: 1500, l: [[150, 'e0'], [480, 'e1'], [560, 'e0'], [1500, 'v0']], y: (t) => (t > 150 && t < 480 ? sin(((t - 150) / 330) * PI) * 0.26 : 0) },
};
const WAY = { pea: 'gun', seed: 'gun', nut: 'shield', sun: 'dance' }; const ULT = { pea: 'beans', fire: 'bird', mush: 'thunder', sun: 'rise', ice: 'frost', fam: 'rally' }; const lineOf = (id) => String(id || '').replace(/\d+$/, '');
export function makePose() {
  const turn = makeFacing(); let swing = false; /* 这一下刚要打：先转过去 */ let next = ''; let beat = BEAT0; let lt = 0; let way = ''; let line = ''; let lvl = 'r'; /* 端炮的：炮口朝上 x、朝下 y、平 r */
  let T = 0; let ft = 1; let th = 0; /* 转到哪了：0 朝右、1 朝左 */ let to = 0; let ph = 0; let v = 0; let run = 0; let act = null; let close = false; /* 快砍到谁了 */ let fire = 9; let side = 1; let lean = 0; let lv = 0; let sq = 0; let sv = 0; let px = 0; let pv = 0; let spinT = -1; let spinA = 0; let still = 0; let vx0 = 0; let rear = 0; let last = 'i0'; let near2 = -9; let roundT = -9;
  const kick = (a) => { sv += a; };
  const go = (k) => {
    if (k === 'ult' && ULT[line]) k = ULT[line];
    if (k === 'shoot') { if (way === 'dance') { if (fire > DANCE[0] + DANCE[1] && run < 0.5) fire = 0; near2 = T; return; } if ((act && act.k !== 'hurt') || next || spinT >= 0 || fire < beat[0] + beat[1]) return; fire = 0; if (way === 'gun') { pv -= 0.9; kick(0.5); return; } swing = true; side ^= 1; pv += 2.2; kick(1.5); return; }
    if (k === 'stomp') { if (act) return; if (fire < beat[0]) { next = k; return; } act = { k, t: 0 }; kick(-1.5); return; } /* 正在打：打完接着跺 */
    if (k === 'round') { if (!act && T - roundT > 3) { act = { k, t: 0 }; roundT = T; fire = 0; } return; } /* 转圈斩：最多 3 秒转一次，顶替这一刀（硬插在两刀中间，人一秒要换八九次样子） */
    if (k === 'hurt' && ((act && act.k !== 'hurt') || spinT >= 0)) return; act = { k, t: 0, r: k === 'hurt' && run > 0.4 }; /* r：跑着挨的打 */ if (k === 'hurt') { pv -= 3.4; kick(-2); } if (k === 'evolve') kick(-2.4); if (k === 'dash') kick(2);
  };
  const step = (dt, { mx = 0, my = 0, face = 1, aim = null, id = '', size = 80, near = false, spin = false } = {}) => {
    dt = min(dt, 0.1); if (dt <= 0) return; T += dt; if (id) { line = lineOf(id); way = WAY[line] || ''; beat = BEAT[line] || BEAT0; } const d = hypot(mx, my) / size; if (way === 'gun') { const e = aim == null ? 0 : sin(aim); const q = lvl === 'r' ? 0.45 : 0.36; const n = e < -q ? 'x' : e > q ? 'y' : 'r'; lt = n === lvl ? 0 : lt + dt; if (lt > 0.25) { lvl = n; lt = 0; } } /* 炮口抬高压低也等稳住再换 */ const sp = act?.k === 'dash' ? 0 : d / dt;
    ft = turn.step(dt, { mx, my, face, aim, size, gun: way === 'gun', dash: act?.k === 'dash', busy: (way !== 'gun' && way !== 'dance' && fire < beat[0] && !swing) || !!(act && act.k !== 'hurt') || spinT >= 0, now: swing }); swing = false; to = ft > 0 ? 0 : 1; const fast = fire < 0.1 || act ? 2.1 : 1; th += cl(to - th, (-dt / TURN) * fast, (dt / TURN) * fast); if (abs(to - th) < 0.001) th = to;
    v += (sp - v) * min(1, dt * 16); run += ((v > 0.14 ? 1 : 0) - run) * min(1, dt * 14); rear = abs(mx) > abs(my) * 0.35 && sign(mx) !== ft ? 1 : 0; ph += ((rear ? -1 : 1) * d) / STEP; still = v > 0.14 ? 0 : still + dt;
    // 砍：身子还没转到正面以前先等一下（最多 0.05 秒），转过来那一下正好劈出去
    const turning = abs(to - th) > 0.35; if (!(turning && fire < 0.01)) fire += dt; close = near; if (next && !act && fire >= beat[0]) { act = { k: next, t: 0 }; next = ''; kick(-1.5); }
    if (act) { act.t += dt * 1000; if (act.t >= ACT[act.k].T) act = null; }
    // 大招：攒一下 → 一直转 → 收
    if (spin && spinT < 0) { spinT = 0; act = null; spinA = ft > 0 ? 0 : 2; } if (spinT >= 0) { spinT += dt; const w = 3 + 15 * io((spinT - 0.1) / 0.25); if (spinT > 0.14) spinA += w * dt; if (!spin) { spinT = -1; act = { k: 'ult', t: 690 }; kick(-3); } } else if (act?.k === 'ult' && act.t > 170 && act.t < 690) spinA += 17 * dt; else if (act?.k === 'round') spinA += 19 * dt; else spinA = ft > 0 ? 0 : 2;
    // 起步往前倾、刹住往后仰；砍下去整个人往前送一下再弹回来
    const vx = mx / size / dt; const ax = (vx - vx0) / max(dt, 0.008); vx0 += (vx - vx0) * min(1, dt * 20); const want = cl(ax * 0.012, -0.11, 0.11); for (let n = Math.ceil(dt / 0.012), i = 0; i < n; i++) { const h = dt / n; lv += (300 * (want - lean) - 22 * lv) * h; lean += lv * h; sv += (-420 * sq - 24 * sv) * h; sq += sv * h; pv += (-300 * px - 26 * pv) * h; px += pv * h; }
  };
  // 现在该画哪一张：[名字, 翻不翻, 离地多高]
  const now = () => {
    const f = ft < 0; const R = `r${((floor(ph * 8) % 8) + 8) % 8}`;
    if (spinT >= 0) return spinT < 0.14 ? ['u0', f, 0] : [`s${floor(spinA) & 3}`, false, 0];
    if (act) { const A = ACT[act.k]; const k = A.l.find((q) => act.t < q[0])?.[1] || 'i0'; return k === 'spin' ? [`s${floor(spinA) & 3}`, false, 0] : [k, f, A.y ? A.y(act.t) : 0]; }
    // 转身：头先转过去（t1）→ 正面、两只手一起握着剑（t2）→ 身子到位、剑到了另一边（t3）
    if (th !== to) { const u = to ? th : 1 - th; return [u < 0.3 ? 't1' : u < 0.68 ? 't2' : 't3', !to, 0]; }
    if (way === 'gun') { const g = { r: 0, x: 2, y: 4 }[lvl]; if (run > 0.4) return [lvl + R[1], f, 0]; if (close || fire < 0.5) return [`g${g + (fire < beat[0] ? 1 : 0)}`, f, 0]; return [still % 5.2 > 4.3 ? 'i1' : 'i0', f, 0]; }
    if (way === 'dance') return run > 0.4 ? [R, f, 0] : fire < DANCE[0] && T - near2 < 1.5 ? [['a0', 'a1', 'a2', 'b0', 'b1', 'b2'][min(5, floor((fire / DANCE[0]) * 6))], f, 0] : [still % 5.2 > 4.3 ? 'i1' : 'i0', f, 0];
    if (way === 'shield') side = 0; /* 只有盾撞这一手，跺地单独放 */
    const l = side ? ['b0', 'b1', 'b2', 'a0'] : ['a0', 'a1', 'a2', 'b0']; const mv = run > 0.5; if (fire < HIT) return [l[1], f, 0]; if (fire < (mv ? 0.2 : beat[0])) return [l[2], f, 0]; /* 边跑边打：腿早点接着跑，不然像站在冰上滑 */
    if (line === 'blade' && close && !mv && fire < 1.6) return [l[3], f, 0]; /* 刀剑：怪还在跟前就举着剑等下一刀 */
    return run > 0.4 ? [R, f, 0] : [still % 5.2 > 4.3 ? 'i1' : 'i0', f, 0];
  };
  const draw = (c, im, id, x, y, h, im2 = null) => {
    const P = PS[id]; if (!P || !(im.width || im.naturalWidth)) return null; let [n, flip, up] = now(); if (!P.f[n]) n = 'i0'; let q = P.f[n]; if (!q) return null; if (act?.r) { const e = im2 && (im2.width || im2.naturalWidth) ? PS[`ph_${id}`]?.f.h2 : null; if (P.f.h2) { n = 'h2'; q = P.f.h2; } else if (e) { n = 'h2'; q = e; im = im2; } } /* 跑着挨打：换成武器和跑步同一侧的那张，还没下到就用站着那两张 */ last = n; const k = h / P.H; const calm = n[0] === 'i' || n === 'v0'; const bre = sin(T * 2.6);
    // 站着时胸口一起一伏、身子轻轻晃，脚一直钉在地上；跑和打的时候只有起步、出刀那一下的压扁拉长
    const sy = 1 + cl(sq * 0.55, -0.09, 0.09) + (calm ? bre * 0.014 : 0); const sx = 2 - sy; const sk = lean * -1 + (calm ? sin(T * 1.3) * 0.012 : 0) - px * 0.25 * ft; const s = flip ? -1 : 1;
    c.save(); c.translate(x + px * h * 0.55 * ft, y - up * h); c.transform(1, 0, sk, 1, 0, 0); c.scale(s * k * sx, k * sy); c.drawImage(im, q[0], q[1], q[2], q[3], -q[4], -q[5], q[2], q[3]); c.restore(); const m = P.m?.[n]; return { x: x + ft * h * 0.4, y: y - h * 0.45, a: 0, gun: m ? { x: x + px * h * 0.55 * ft + s * m[0] * k, y: y + m[1] * k } : null }; /* gun：炮口在哪 */
  };
  return { step, go, draw, get act() { return act?.k; }, get face() { return ft; }, get turning() { return th !== to; }, get frame() { return last; } };
}
// ---------- 怪和大王：一样的办法，姿势少一点。g 是一只怪自己的小本子（挂在怪身上，只有画面用）----------
// 怪该朝哪边看（1 右、-1 左）：平时看着主角；出招从起手到收住不转头（busy），冲和挥都看着红圈那一边；晕着也不转。old 是刚才朝哪边
// m.f 是怪在主角的哪边（1 右边），m.da 往哪冲，m.look 挥的那下打哪边。图本来朝哪边画是 D.face（data.js 的 LEFT / RIGHT），该看的和画的不一样才翻
export const lookOf = (m, old = 0, busy = false) => { const to = (a) => (abs(cos(a)) < 0.12 ? old || -m.f : cos(a) > 0 ? 1 : -1); if (m.st === 'aim' || m.st === 'dash') return to(m.da); if (old && (busy || m.diz > 0)) return old; return m.st === 'swing' ? to(m.look) : -m.f; }; export const flipOf = (D, look) => look !== (D.face || -1);
// 小怪一排几格：走 6（或 4）格、头先转过来、正面、挨打，10 格和 8 格的最后还有一张倒下。返回 [第几格, 翻不翻]
export const foeWalk = (cells) => (cells > 8 ? 6 : 4); export const foeDown = (cells) => (cells === 9 ? -1 : cells - 1);
export const foeFrame = (m, dt, seed = 0, cells = 9) => { const N = foeWalk(cells); const z = m.vz || (m.vz = { f: m.f, t: 9 }); if (m.f !== z.f) { z.f = m.f; z.t = z.t < 0.16 ? 0.16 - z.t : 0; } z.t += dt; const flip = flipOf(m.D, lookOf(m)); if (z.t < 0.075) return [N, !flip]; if (z.t < 0.16) return [N + 1, flip]; if (m.hit > 0.03) return [N + 2, flip]; const n = floor(m.wob * 1.3 * (N / 6) + seed) % N; return [n < 0 ? n + N : n, flip]; };
// 大王和强力怪：走路按走过的路换格；出招 = 蹲下攒劲 → 举到最高 → 打出去（打出去那张正好对上规则里伤人的那一刻）；转身的姿势都是真画的。
// 强力怪没有 bolt1、t3、站着那几张，就用前一张顶
const STRIKE = { bolt: [0.42, 0.79, 1.25], ring: [0.4, 0.88, 1.25], goo: [0.45, 0.94, 1.3], pull: [0.35, 0.72, 1.15], split: [0.18, 0.28, 0.6] }; const CALL = { call: 0.95, pack: 0.9, dark: 0.9, coil: 2.2 };
// 灯笼鱼王的灯笼在每一格的哪儿（从这一格左上角量，图集里的像素）：灯灭了的时候光画在这里
const LAMP = { angler: { w0: [41, 71], w1: [44, 88], w2: [34, 78], w3: [34, 68], w4: [50, 88], w5: [38, 85], bolt0: [35, 128], bolt1: [80, 70], bolt2: [38, 119], call: [79, 175], hurt: [69, 75], dizzy: [40, 136], i0: [37, 86], dash: [37, 81], t1: [49, 84], t2: [145, 60], t3: [236, 76] } };
export function makeBoss(id, art = -1) { /* art：图朝哪边画的 */
  const P = PS[id]; const has = (n) => !!P?.f[n]; const od = has('rec'); /* 和旧地下城共用的五个：走 4 格、有收招那张、转身只有一张正脸 */ let T = 0; let f = 0; let tt = 9; let st = 'walk'; let at = 9; let kind = ''; let ph = 0; let hurt = 9; let hp = 1e9; let lx = 0; let ly = 0; let hold = 0;
  const busy = () => (kind === 'swing' ? st === 'swing' : kind === 'up' ? at < 0.3 : STRIKE[kind] ? at < STRIKE[kind][2] : CALL[kind] ? at < (od ? 1.3 : kind === 'coil' ? 2.65 : CALL[kind]) : false);
  const step = (dt, m) => { T += dt; if (!f) { lx = m.x; ly = m.y; hp = m.hp; } tt += dt; at += dt; hurt += dt; const s0 = st;
    if (m.st !== st) { const l = m.D.mv; if (m.st === 'cast') { kind = l[(m.i - 1 + l.length) % l.length]; at = 0; } else if (m.st === 'swing') { kind = 'swing'; at = 0; hold = m.D.boss ? 1 : 0.8; } else if (m.st === 'walk' && st === 'under') { kind = 'up'; at = 0; } else if (m.st === 'aim' || m.st === 'under') { kind = ''; at = 0; } st = m.st; } const go = st !== s0 && at === 0 && st !== 'under'; /* 刚起手 */ const F = dt > 0 || !f ? lookOf(m, go ? 0 : f, !go && busy()) : f; if (F !== f && (go || !f || tt > 0.3)) { tt = f ? 0 : 9; f = F; } if (hp - m.hp > m.m * 0.035) { hurt = 0; hp = m.hp; } else if (m.hp > hp) hp = m.hp; const d = hypot(m.x - lx, m.y - ly); lx = m.x; ly = m.y; if (d < 40) ph += d; z.m = m; };
  // 攒劲往下沉，举起来往上拉，打出去砸扁一下再弹回来
  const hit3 = (a, b) => (at < a ? ['bolt0', 1 - 0.05 * io(at / a), 0] : at < b ? [has('bolt1') ? 'bolt1' : 'bolt0', has('bolt1') ? 1 + 0.05 * io((at - a) / 0.14) : 0.95 - 0.03 * io((at - a) / (b - a)), sin(T * 60) * 0.012] : od && at > b + 0.26 ? ['rec', 1 - 0.03 * (1 - io((at - b - 0.26) / 0.14)), 0] : ['bolt2', 1 - 0.07 * (1 - io((at - b) / 0.2)), 0]);
  const now = (h) => { const m = z.m; const w = `w${floor(ph / (h * 0.13)) % (od ? 4 : 6)}`; const go = STRIKE[kind]; const L = f !== art; /* 要不要翻 */ if (tt < 0.1 && at < 0.1 && has('t2')) return ['t2', 1, 0, has('t3') ? !L : L]; /* 起手时正好要转身：从正面过一下 */ if (m?.diz > 0) return ['dizzy', 1 + sin(T * 5) * 0.015, 0];
    if (m?.st === 'aim') return [od && at > 0.2 ? 'bolt1' : 'bolt0', 0.95 + 0.012 * sin(T * 9), sin(T * 70) * 0.016]; if (m?.st === 'dash' && od) return [`w${floor(ph / (h * 0.3)) % 4}`, 1 + 0.03 * sin(T * 22), -0.2 * f]; /* 没画冲刺的：身子往前压着大步跑，不站着滑 */ if (m?.st === 'dash') return [has('dash') ? 'dash' : 'bolt2', 1 + 0.03 * sin(T * 22), 0];
    if (kind === 'swing' && at < hold + 0.45) return hit3(hold * 0.45, hold - 0.04); if (kind === 'up' && at < 0.3) return ['bolt2', 1.08 - 0.08 * io(at / 0.3), 0]; if (go && at < go[2]) return hit3(go[0], go[1]);
    if (CALL[kind] && od && at < 1.3) return at < 0.2 ? ['bolt0', 1 - 0.05 * io(at / 0.2), 0] : at < 0.95 ? ['call', 1 + 0.05 * sin(cl((at - 0.2) / 0.75) * PI), sin(T * 50) * 0.008] : ['mad', 1 - 0.03 * (1 - io((at - 0.95) / 0.2)), 0]; if (CALL[kind] && at < CALL[kind]) return has('call') ? ['call', 1 + 0.05 * sin(cl(at / CALL[kind]) * PI), 0] : at < 0.35 ? ['bolt0', 1 - 0.05 * io(at / 0.35), 0] : ['bolt2', 1 + 0.05 * sin(cl((at - 0.35) / 0.6) * PI), 0]; if (kind === 'coil' && at < 2.65) return ['bolt2', 1 - 0.07 * (1 - io((at - 2.2) / 0.2)), 0];
    if (od && tt < 0.3) return tt < 0.15 ? ['t2', 1, 0, L] : [w, 1, 0]; if (tt < 0.3) return has('t3') ? [tt < 0.1 ? 't1' : tt < 0.2 ? 't2' : 't3', 1, 0, !L] : [tt < 0.12 ? 't1' : tt < 0.24 ? 't2' : w, 1, 0, tt < 0.12 ? !L : L]; if (hurt < 0.16) return ['hurt', 1, 0]; return [m?.st === 'swing' && has('i0') ? 'i0' : w, 1, 0]; };
  const z = { step, m: null, get face() { return f; }, lamp: null, at: null, hides(px, py) { /* 这个点是不是被身子盖住：按刚才画的那一格算 */ const a = z.at; if (!a?.[5]) return false; const q = a[4]; const u = floor((((px - a[0]) / a[2] + q[4]) / q[2]) * 12); const v = floor((((py - a[1]) / a[3] + q[5]) / q[3]) * 12); return u >= 0 && u < 12 && v >= 0 && v < 12 && !!((parseInt(a[5].substr(v * 3, 3), 16) >> u) & 1); }, draw(c, im, x, y, h, hot = 1, one = '') { const [n, sy, sk, fl] = one ? [one, 1, 0] : now(h); const flip = fl ?? f !== art; const q = P.f[n] || P.f.w0; const k = h / P.H; z.at = [x, y, (flip ? -k : k) * (2 - sy), k * sy, q, MASK[id]?.[n]]; const lp = LAMP[id]?.[n]; if (lp) { const ly = (lp[1] - q[5]) * k * sy; z.lamp = [x + (lp[0] - q[4]) * (flip ? -k : k) * (2 - sy) + sk * ly, y + ly]; } c.save(); c.translate(x, y); c.transform(1, 0, sk, 1, 0, 0); c.scale((flip ? -k : k) * (2 - sy), k * sy * hot); c.drawImage(im, q[0], q[1], q[2], q[3], -q[4], -q[5], q[2], q[3]); c.restore(); } }; return z;
}
// 小帮手（家人线）：四个小孩，每人 12 张整张画（朝右）：跑 6、出手 2、站着、弹弓 2、正面。转身从正面过一下，出手那一下整个人扑出去再弹回来
export const PALS = ['pal0', 'pal1', 'pal2', 'pal3'].every((k) => PS[k]); export const PAL_PS = ['pal0', 'pal1', 'pal2', 'pal3'].map((k) => `evo/ps_${k}`);
export function drawPalPose(c, im, p, dt, T, h, gun) {
  const P = PS[`pal${p.i % 4}`]; const z = p.z || (p.z = { x: p.x, y: p.y, ph: p.i * 0.37, f: p.f, t: 9, v: 0, le: 0 }); const dx = p.x - z.x; const dy = p.y - z.y; z.x = p.x; z.y = p.y; const d = hypot(dx, dy) > 60 ? 0 : hypot(dx, dy); if (p.f !== z.f) { z.f = p.f; z.t = 0; } z.t += dt; if (dt > 0) { z.v += (d / dt / h - z.v) * min(1, dt * 14); z.le += (cl((dx * p.f) / dt / h / 6, -0.12, 0.14) * p.f - z.le) * min(1, dt * 9); }
  const back = dx * p.f < 0 && abs(dx) > abs(dy) * 0.4; z.ph += ((back ? -1 : 1) * d) / (h * 0.95); const run = z.v > 0.25; const cd = p.cdT || 0.5; const m = p.m; const near = m && m.hp > 0 && (gun || hypot(m.x - p.x, m.y - p.y) < m.r + 40); const A = gun ? ['g0', 'g1'] : ['a0', 'a1']; const w = min(0.14, cd * 0.35); let n = run ? `w${((floor(z.ph * 6) % 6) + 6) % 6}` : 'i0'; let push = 0; let sq = run ? 0 : sin(T / 380 + p.i * 1.7) * 0.014; let flip = p.f < 0;
  if (p.hit < min(0.17, cd * 0.45)) { n = A[1]; const u = p.hit / 0.17; push = (gun ? -0.07 : 0.2) * (1 - u) * p.f; sq = -0.07 * (1 - u); } else if (near && p.cd < w) { n = A[0]; push = (gun ? 0 : -0.06) * p.f; sq = -0.04; } else if (z.t < 0.09) { n = 't2'; flip = p.f > 0; }
  const q = P.f[n] || P.f.i0; const k = h / P.H; c.save(); c.translate(p.x + push * h, p.y + 2); c.transform(1, 0, -z.le, 1, 0, 0); c.scale((flip ? -k : k) * (1 - sq), k * (1 + sq)); c.drawImage(im, q[0], q[1], q[2], q[3], -q[4], -q[5], q[2], q[3]); c.restore();
}
