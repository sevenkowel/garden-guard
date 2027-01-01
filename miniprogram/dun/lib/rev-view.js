// ⚠️ 自动生成：从 public/js 复制过来，不要在这里改。改 public/js 里的原文件，再运行 scripts/sync-core.sh
// 左轮普攻的画面（2027-01-01，主人：「打枪太软」）：人是零件小人（姿势在 rev-pose.js），这里管枪口的火、弹壳、烟、子弹、打中
//   每枪三拍：开火那格枪口一大口火、枪往上弹 → 弹壳蹦出来、枪口冒一缕烟 → 枪压回来。连着打时后坐力叠着
//   火一直贴着枪口、顺着枪管（问这一帧的枪在哪儿），两帧就没。颜色只有一条规矩：平常的是金黄，重的（跳开后的大子弹、打中几发轮到的那记）更大、偏红；没有紫色
import { RV, revFire, revStep, revReset } from './rev-pose.js'; import { isWk } from './wk.js'; import { makeBits, mark, D } from './gun-bits.js';
const { sin, cos, abs, min, max } = Math; const H0 = 96; /* 枪端平时离地多高 */ const GOLD = ['#fff6d6', '#ffc545', '#ffc545']; const RED = ['#fff6d6', '#ff7a35', '#ff7a35'];
export function makeRevView(V) {
  const { c } = V; let q0 = []; let fl = []; let bl = []; const B = makeBits(V); let alt = false; let was = ''; let pa = ''; let pt = 0; let hold = 0;
  const h = () => V.g.h; const rig = () => V.rigOf(h());
  const gun = (s) => { const r = rig(); const J = r.J(); const P = r.P; const t = s === 'f' ? J.tip2 || J.tip : J.tip; return t && { x: t[0], y: t[1], a: (s === 'f' ? P.w2 || 0 : P.w || 0) * D, g: s === 'f' ? J.far : J.grip }; };
  const hand = (e) => (e.big ? 'b' : e.i === 4 ? ((alt = !alt) ? 'n' : 'f') : e.i === 2 ? 'f' : 'n');
  const W = {
    get aim() { const q = h(); return RV.aim > 0 && !q.act && q.st === '' && !(q.runT > 0.2) && q.z <= 0; }, get t() { return RV.t * 1000; },
    reset() { revReset(); q0 = []; fl = []; bl = []; B.clear(); },
    ev(e) { if (e.ev === 'wkshot') { RV.el = RV.up = e.f ? B.aim(e.f, H0) : 0; const s = e.up ? 'n' : e.big ? 'b' : hand(e); if (!(e.big && e.q)) { V.snd('gun', { rate: (e.big ? 0.8 : 1) * (1 + (e.i === 4 ? 0.05 : 0)), vol: 1.25 }); V.snd('gunb', { rate: e.big ? 0.95 : 1.7, vol: e.big ? 0.9 : 0.4 }); } q0.push([e, s]); }
      if (e.ev === 'wkback') { hold = 0.22; V.snd('thud', { rate: 1.3, vol: 0.8 }); V.dust(h().x + h().face * 10, h().y, 54, 3); }
      if (e.ev === 'hit' && e.f && !e.sk && isWk(h().act || was)) { const dir = e.dir; const big = e.heavy; const f = e.f; B.nud(f, dir, big ? 16 : 7); B.star(e.x, e.y + 6, e.z, dir, big ? 92 : 56, big ? 0.12 : 0.075, big); B.spark(e.x, e.y + 6, e.z, dir, big ? 12 : 6, big ? 1.25 : 1, big ? RED : GOLD); } },
    // 开火以前先问好这一枪从哪只手、枪口在哪儿
    step(d, dt) { const q = h(); const on = isWk(q.act); hold = max(0, hold - d); const k = d > 0 ? d : dt * 0.3; /* 打中停那一下：人不定死，慢慢接着动 */ const next = on ? (RV.shots.length && RV.shots[RV.shots.length - 1].h === 'b' && RV.t - RV.shots[RV.shots.length - 1].t < 0.25 ? 'b' : q.act === 'a2' ? 'f' : q.act === 'a4' ? '' : 'n') : ''; if (on) { const t = V.g.wk?.seek?.(430)[0]; RV.up = t ? B.aim(t, H0) : 0; /* 出手前就先瞄过去 */ was = q.act; RV.aim = max(RV.aim, 0.34); } else if (q.act) { was = ''; RV.aim = 0; }
      for (const [e, s] of q0) { const hv = e.big || e.hv; if (!(e.big && e.q)) { revFire(s, e.big ? 1.75 : e.up ? 0.3 : hv ? 1.5 : 1); V.kick(-q.face * (hv ? 0.9 : 0.24), hv ? -0.1 : -0.03, hv ? 0.9 : 0.55); } const one = s === 'b' ? (e.q ? 'f' : 'n') : s; const m = gun(one); if (!m) continue; const x = q.x + m.x; const z = q.z - m.y; const L = B.line(x, q.y + 6, z, e.f ? { m: mark(e.f, q.face), T: e.d / 1000 } : { flat: max(14, e.d - abs(m.x) - 8) }); /* 子弹到的那一刻正好是掉血的那一刻 */
        fl.push({ s: one, t: 0, x0: m.x, y0: m.y, a: L.a, w: hv ? (s === 'b' ? 86 : 98) : e.up ? 44 : 66, d: hv ? 0.08 : 0.06, red: hv }); if (L.s1 > 18) bl.push({ L, dir: q.face, t: 0, d: L.T, w: hv ? 78 : 62, red: hv }); if (!e.up) { B.shell(q.x + (m.g?.[0] || 0) + q.face * 10, q.y + 8, q.z - (m.g?.[1] || -60) + 6, q.face); B.smoke(() => gun(one), hv ? 0.5 : 0.36, hv ? 1.5 : 1); } }
      q0 = []; const new1 = on && (q.act !== pa || q.t < pt); const kick = next === 'b' ? 1 : q.act === 'a4' ? 0.85 : on ? 0.45 : 0; revStep(k, on ? next : null, kick, new1 ? (q.act === 'a4' || pa === '' ? 0.9 : 0.4) : 0); pa = on ? q.act : ''; pt = q.t;
      for (const f of fl) f.t += max(d, dt * 0.5); fl = fl.filter((f) => f.t < f.d); for (const b of bl) b.t += d; bl = bl.filter((b) => b.t < b.d); B.step(k, dt); },
    get stepBack() { return hold; },
    // 枪和枪口的火占着哪一块（世界里的位置）：伤害数字让开它，数字就从怪头顶往上冒，不挡枪
    keep() { if (RV.aim <= 0 && !fl.length) return null; const x = V.sx(h().x); const y = V.sy(h().y, h().z); const F = h().face; const up = RV.el * 1.5; const a = x + F * 10; const b = x + F * 150; return [min(a, b), y - 122 - up, max(a, b), y - 58]; },
    over() { const X = V.sx; const Y = V.sy; const F = h().face; const im = V.img('fx_muzzle'); const br = V.img('fx_brass'); c.save();
      B.shells(); B.smokes();
      // 子弹：黄铜弹头带一道金色的尾巴，尾巴外面有深色边，雪地、亮地上都看得清
      if (V.ok(br)) for (const b of bl) { const p = b.L.at(b.t); const L = min(b.red ? 120 : 84, p.s + 12); c.save(); c.globalAlpha = 1; c.translate(X(p.x), Y(b.L.y, b.L.z) - p.up); c.scale(b.dir, 1); c.rotate(p.a); for (const [w, a, col] of [[b.red ? 9 : 6, 0.55, b.red ? '96,22,6' : '104,58,8'], [b.red ? 6 : 3.8, 0.95, b.red ? '255,96,34' : '255,190,60'], [b.red ? 2.6 : 1.6, 1, '255,250,225']]) { const G = c.createLinearGradient(-L, 0, 0, 0); G.addColorStop(0, `rgba(${col},0)`); G.addColorStop(1, `rgba(${col},${a})`); c.fillStyle = G; c.beginPath(); c.moveTo(-L, 0); c.lineTo(0, -w / 2); c.lineTo(0, w / 2); c.fill(); } const hh = (b.w * br.height) / br.width; c.drawImage(br, br.width * 0.44, 0, br.width * 0.56, br.height, -b.w * 0.1, -hh / 2, b.w * 0.56, hh); c.restore(); }
      if (V.ok(im)) {
        for (const f of fl) { const m = gun(f.s); if (!m) continue; const u = f.t / f.d; const i = u < 0.6 ? 1 : 2; const a = f.a + (m.a - f.a) * 0.12; /* 火朝开火那一刻枪指的方向喷，跟子弹同一条线；火留在出火那一刻的高度喷完，枪跳上去只带走一点点，才和子弹在一条线上 */ const x = X(h().x) + f.x0 + (m.x - f.x0) * 0.5 + F * cos(a) * 7; const y = Y(h().y, h().z) + f.y0 + (m.y - f.y0) * 0.25 + sin(a) * 7; const w = f.w * (u < 0.25 ? 0.92 : u < 0.6 ? 1.06 : 1); if (f.red || u < 0.6) { const R = w * 0.5; const G = c.createRadialGradient(x, y, 0, x, y, R); const rg = f.red ? '255,92,30' : '255,186,70'; G.addColorStop(0, `rgba(${rg},.4)`); G.addColorStop(1, `rgba(${rg},0)`); c.globalCompositeOperation = 'lighter'; c.globalAlpha = 1; c.fillStyle = G; c.beginPath(); c.arc(x, y, R, 0, 7); c.fill(); c.globalCompositeOperation = 'source-over'; } B.cell(i, w, x, y, a, F, 1); }
      } B.stars(); B.sparks(); c.restore(); },
  }; return W;
}
