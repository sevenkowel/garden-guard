// ⚠️ 自动生成：从 public/js 复制过来，不要在这里改。改 public/js 里的原文件，再运行 scripts/sync-core.sh
// 地狱摇篮碰到大王（12-31 主人改的）：抱不动，就自己抱成一团朝大王滚，撞五下，最后弹起来一脚踢出去。以前蹲在旁边两手砸地的不要了
//   这里只算数。还是 cradle 这一招：h.ball 在就是正滚着，h.t 停在 195；滚完接回原来的「跳 → 踢 → 落地」。画面在 fist3-view.js，姿势在 fist-pose.js
//   伤害和以前连砸五下加最后一脚一样；滚的时候照旧不挨打。整招比以前短了约半秒，所以收招以后再多 safe 秒不挨打，补回来（不分等级）。大王走开了，滚的方向慢慢转过去；摇杆能带一带，带不走
import { YM, HY } from './deep.js'; export const ROLL = { in: 150, v: 470, acc: 2700, turn: 5, lean: 0.55, r: 31, back: 205, bv: 285, hop: 30, max: 2.6, see: 130, stop: 0.07, safe: 0.5 };
const { min, max, abs, sin, cos, PI, hypot, atan2, sign } = Math; const cl = (v, a = 0, b = 1) => max(a, min(b, v));
export function makeRoll({ g, h, C1, live, bump, inB, f3, snd }) {
  const near = (f) => abs(f.x - h.x) < f.w * 0.5 + ROLL.r && abs(f.y - h.y) / HY < 30 && f.z < 90;
  const start = (f) => { const d = sign(f.x - h.x) || h.face; h.face = d; h.ball = { ph: 'in', t: 0, T: 0, n: 0, v: 60, a: d > 0 ? 0 : PI, dir: d, spin: 24, z: 0, hit: 9, gx: 0 }; f3('ball', { dir: d }); snd('whoosh', 0.9); };
  const done = () => { h.ball = null; h.bk = 1; h.t = C1.jump - 1; };
  const step = (dt, f) => { const b = h.ball; b.t += dt * 1000; b.T += dt; b.hit += dt; h.t = min(h.t, 195); if (!f || f.dead) { done(); return; }
    const dx = f.x - h.x; const dy = f.y - h.y; const x0 = h.x;
    if (b.ph === 'in') { const u = cl(b.t / ROLL.in); b.z = 16 * sin(PI * u); h.x += (abs(dx) < f.w * 0.5 + 90 ? -b.dir * 70 : b.dir * 190 * u) * dt; b.spin += 420 * u * dt; if (u >= 1) { b.ph = 'go'; b.v = 230; b.a = atan2(dy, dx); } }
    else if (b.ph === 'back') { const u = cl(b.t / ROLL.back); b.z = ROLL.hop * sin(PI * u); h.x -= b.dir * ROLL.bv * (1 - u * 0.75) * dt; h.y += cl(dy, -60, 60) * dt * 1.5; b.spin += 520 * dt; /* 弹起来还在转 */ if (u >= 1) { if (b.n >= C1.n) { done(); return; } b.ph = 'go'; b.v = 200; b.a = atan2(dy, dx); f3('ballLand'); } }
    else { b.z = 0; const { mx, my } = g.input; const l = hypot(dx, dy * 1.6) || 1; const want = atan2(dy * 1.6 / l + my * ROLL.lean, dx / l + mx * ROLL.lean); let da = want - b.a; while (da > PI) da -= 2 * PI; while (da < -PI) da += 2 * PI; b.a += cl(da, -ROLL.turn * dt, ROLL.turn * dt); b.v = min(ROLL.v, b.v + ROLL.acc * dt) * (abs(da) > 1.2 ? 0.94 : 1); /* 要掉头时先慢下来 */ h.x += cos(b.a) * b.v * dt; h.y += sin(b.a) * b.v * 0.62 * dt; if (abs(cos(b.a)) > 0.25) b.dir = sign(cos(b.a)); b.spin += ((b.v * dt) / ROLL.r) * (180 / PI); }
    h.x = inB(h.x); h.y = cl(h.y, 6, YM); h.face = b.dir; b.gx = (h.x - x0) / max(dt, 0.001);
    if (b.ph === 'go' && near(f)) { const d = sign(f.x - h.x) || b.dir; b.dir = h.face = d; const ok = live(f) && !(f.inv > 0); h.x = inB(f.x - d * (f.w * 0.5 + ROLL.r - 6)); b.ph = 'back'; b.t = 0; b.hit = 0; if (ok) { bump(b.n, d); b.n++; } else { b.n++; /* 大王正换阶段，打不动：也算撞过一次，不一直空撞 */ f3('bump', { i: 0, dud: 1, x: h.x + d * ROLL.r, dir: d }); snd('land'); } }
    if (b.T > ROLL.max && b.ph !== 'back') done(); };
  return { start, step };
}
