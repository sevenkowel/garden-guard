// ⚠️ 自动生成：从 public/js 复制过来，不要在这里改。改 public/js 里的原文件，再运行 scripts/sync-core.sh
// 剑客「怒气爆发」的姿势和画面（12-29）。规则、时间在 nu.js；图由 scripts/ship-nu.py 切，带了这一招才下
import { NU } from './nu.js';
const { sin, cos, PI, min, max, random, floor } = Math; const cl = (v, a = 0, b = 1) => max(a, min(b, v)); const eo = (u) => 1 - (1 - cl(u)) ** 3; const io = (u) => { u = cl(u); return u * u * (3 - 2 * u); }; const mix = (a, b, u) => a + (b - a) * u;
export const NU_IMG = ['shards', 'burst', 'ring', 'swirl', 'crack'].map((n) => `fx_nu_${n}`);
// ---- 姿势（写法见 acts.js） ----
const LOW = { two: 0, lean: 24, head: -12, hx: 0.02, hy: 0.34, tw: 6, n: [104, 16], f: [128, 62], w: 84, a: [-0.6, 0, 6], b: [0.56, 0, 0], face: 'head2' };
const LOW2 = { ...LOW, lean: 29, head: -15, hy: 0.4, n: [106, 20], f: [132, 70], w: 86, face: 'head3' };
const PULLUP = { two: 0, lean: 2, head: -4, hx: 0, hy: 0.1, tw: 0, n: [112, 22], f: [40, -70], w: 84, a: [-0.42, 0, 0], b: [0.4, 0, 0], face: 'head2' };
const TENSE = { two: 0, lean: 13, head: -4, hx: -0.02, hy: 0.21, tw: 8, n: [116, 28], f: [30, -104], w: 88, a: [-0.46, 0, 0], b: [0.44, 0, 0], face: 'head2', blow: -120 };
const ROAR = { two: 0, lean: -11, head: -10, hx: 0.02, hy: 0.03, tw: -8, n: [120, 40], f: [-52, -98], w: 100, a: [-0.5, 0, 6], b: [0.48, 0, 0], face: 'head3', blow: 300 };
const ROAR2 = { ...ROAR, lean: -9, head: -9, hy: 0.045, n: [118, 38], f: [-50, -94], w: 98, blow: 200 };
export const NU_ACT = [[0, {}], [84, LOW, 'out'], [NU.disc, LOW2, 'in'], [230, { ...LOW2, hy: 0.38 }], [330, { ...LOW, lean: 21, hy: 0.31 }], [480, PULLUP], [590, TENSE, 'out'], [650, { ...TENSE, lean: 15, hy: 0.23, f: [32, -108] }], [NU.burst + 14, ROAR, 'in'], [820, ROAR2], [NU.pulse, { ...ROAR2, lean: -10, head: -10 }], [NU.down, { ...ROAR2, lean: -7, head: -7, face: 'head2', blow: 90 }], [1400, { two: 0, lean: 6, head: -6, hx: 0, hy: 0.08, tw: 0, n: [114, 34], f: [58, -34], w: 62, a: [-0.38, 0, 0], b: [0.36, 0, 0], face: 'head2' }], [NU.end, {}]];
// ---- 画面 ----
export function makeNuView(V) {
  const { c } = V; const SQ = 0.37; let L = []; let S = []; let G0 = null; let dimV = 0; const h = () => V.g.h;
  // 贴地的圆：图是从正上方画的，转好角度再压扁；half 1 只画人后面那半圈，2 只画前面
  const flat = (n, N, i, x, y, w, rot, al, half = 0, z = 0) => { const im = V.img(n); if (!V.ok(im) || al <= 0.01) return; const cw = im.width / N; c.save(); c.translate(V.sx(x), V.sy(y, z)); if (half) { c.beginPath(); c.rect(-w, half === 1 ? -w : 0, w * 2, w); c.clip(); } c.scale(1, SQ); c.rotate(rot); c.globalAlpha = cl(al); c.drawImage(im, floor(i) * cw, 0, cw, im.height, -w / 2, -w / 2, w, w); c.restore(); };
  const add = (k, o) => L.push({ k, t: 0, rot: random() * 7, ...o }); const F = (q) => q.t / q.d;
  const spawn = (x, y, R, n) => { for (let i = 0; i < n; i++) { const big = i % 3 === 1; const a = ((i + random() * 0.8) / n - 0.5) * 2; /* 扇形，中间冲得最高 */ const an = a * (0.98 + random() * 0.16); const v = (big ? 860 : 980) * (0.62 + random() * 0.62) * (1 - 0.25 * Math.abs(a)); const back = Math.abs(a) < 0.42 || random() < 0.6; S.push({ i: floor(random() * 8), x: x + sin(an) * 26 + (random() - 0.5) * 24, y: y + (back ? -2 - random() * 22 : 6 + random() * 16), z: 14 + random() * 50, vx: sin(an) * v, vz: cos(an) * v, s: big ? 40 + random() * 22 : 13 + random() * 19, back, t: -random() * 0.05, d: big ? 0.8 + random() * 0.45 : 1.05 + random() * 0.8, sp: random() * 7, w: (random() - 0.5) * 9, tilt: (random() - 0.5) * 0.5, wt: (random() - 0.5) * 2.4 }); } };
  const shard = (p) => { if (p.t < 0) return; const im = V.img('fx_nu_shards'); if (!V.ok(im)) return; const u = p.t / p.d; const cw = im.width / 8; const k = p.s / im.height * (0.55 + 0.45 * eo(p.t / 0.08)) * (1 - 0.5 * io((u - 0.3) / 0.7)); const slow = io(p.t / 0.5); const rot = Math.atan2(p.vx0 ?? p.vx, p.vz0 ?? p.vz) * (1 - slow * 0.45) + p.tilt + p.wt * p.t * slow; const turn = 0.42 + 0.58 * Math.abs(cos(p.sp * slow + p.w * p.t * 0.5)); c.save(); c.translate(V.sx(p.x), V.sy(p.y, p.z)); c.rotate(rot); const long = 1 + 0.5 * (1 - eo(p.t / 0.22)); c.scale(k * turn, k * long); c.globalAlpha = 1 - io((u - 0.6) / 0.4); c.drawImage(im, p.i * cw, 0, cw, im.height, -cw / 2, -im.height / 2, cw, im.height); c.restore(); };
  const EV = {
    on: ({ x, y }) => { V.dust(x, y, 70, 3); V.snd('charge', { rate: 1.6 }); },
    disc({ x, y, R }) { add('disc', { x, y, R, d: 0.62 }); add('crack', { x, y, R, d: 2.5, s: 0.62 }); V.kick(0, 0.7, 0.7); V.rumble(4); V.punch(0.03); V.snd('swing2', { rate: 0.8 }); },
    swirl: ({ x, y }) => add('swirl', { x, y, d: (NU.burst - NU.swirl) / 1000 + 0.05, rot: 2.4 }),
    burst({ x, y, R }) { L = L.filter((q) => q.k !== 'swirl'); add('burst', { x, y: y - 3, R, d: 0.62 }); add('boom', { x, y, R, d: 0.7 }); add('stay', { x, y, R, d: 1.75 }); for (const q of L) if (q.k === 'crack') { q.s = 1; q.t = min(q.t, 0.6); } spawn(x, y, R, 46); for (let i = 0; i < 16; i++) V.bit('rock', x + (random() - 0.5) * 90, y, 6, (random() - 0.5) * 460, 200 + random() * 380, 0.9, 3 + random() * 6, i % 2 ? '#3a2a2c' : '#5c4a48', 1000); V.dust(x, y, 96, 2); V.flash(0.08); V.punch(0.1); V.rumble(12); V.kick(0, -1, 1.4); V.quakes([[0.16, 7], [0.34, 5]]); V.snd('rage'); V.snd('crash'); },
    again({ x, y, R }) { add('burst', { x, y: y - 3, R: R * 0.8, d: 0.55 }); add('boom', { x, y, R: R * 0.94, d: 0.62 }); spawn(x, y, R * 0.8, 22); V.dust(x, y, 80, 2); V.rumble(8); V.kick(0, -1, 0.9); V.punch(0.05); V.snd('crash', { rate: 1.15, vol: 0.8 }); },
    pulse: ({ x, y, R }) => { add('pulse', { x, y, R, d: 0.75 }); V.rumble(2.5); V.snd('swing2', { rate: 0.62, vol: 0.6 }); },
  };
  const rings = () => { for (const q of L) { const u = F(q); const w = q.R * 2;
    if (q.k === 'crack') { const im = V.img('fx_nu_crack'); if (V.ok(im)) flat('fx_nu_crack', 1, 0, q.x, q.y, w * 0.92 * q.s * (0.6 + 0.4 * eo(q.t / 0.1)), 0.4, (1 - io((u - 0.66) / 0.34)) * (q.s < 1 ? 0.6 : 0.85)); }
    if (q.k === 'disc') { const g = eo(q.t / 0.2); if (u < 0.55) flat('fx_nu_ring', 4, 0, q.x, q.y, w * 0.74 * (0.3 + 0.7 * g), q.rot, 0.88 * (1 - io((u - 0.2) / 0.35))); flat('fx_nu_ring', 4, 1, q.x, q.y, w * (0.5 + 0.42 * eo(u * 1.1)), q.rot, io((u - 0.16) / 0.16) * (1 - io((u - 0.5) / 0.5))); }
    if (q.k === 'boom') { flat('fx_nu_ring', 4, 0, q.x, q.y, w * 1.06 * (0.35 + 0.65 * eo(q.t / 0.18)), q.rot, 0.86 * (1 - io((u - 0.24) / 0.4))); flat('fx_nu_ring', 4, 1, q.x, q.y, w * (0.7 + 0.5 * eo(u)), q.rot + 1, io((u - 0.14) / 0.14) * (1 - io((u - 0.45) / 0.55)) * 0.9); }
    if (q.k === 'pulse') flat('fx_nu_ring', 4, 2, q.x, q.y, w * (0.55 + 0.5 * eo(u)), q.rot, io(u / 0.12) * (1 - io((u - 0.4) / 0.6)));
    if (q.k === 'stay') { const a = io((u - 0.08) / 0.2) * (1 - io((u - 0.6) / 0.4)); flat('fx_nu_ring', 4, 3, q.x, q.y, w * (1.02 + 0.05 * u), q.rot + q.t * 0.25, a); flat('fx_nu_ring', 4, 2, q.x, q.y, w * 0.5, q.rot - q.t * 0.4, a * (0.5 + 0.12 * sin(q.t * 9))); } } };
  const swirl = (half) => { for (const q of L) if (q.k === 'swirl') { const u = cl(F(q)); const w = mix(236, 104, io(u)); const f = u < 0.24 ? 0 : u < 0.55 ? 1 : u < 0.8 ? 2 : 3; flat('fx_nu_swirl', 4, f, q.x, q.y, w, q.rot + u * 8.5, io(u / 0.12), half, 4 + 10 * sin(u * PI)); } };
  const burst = () => { for (const q of L) if (q.k === 'burst') { const im = V.img('fx_nu_burst'); if (!V.ok(im)) continue; const u = F(q); const i = q.t < 0.028 ? 0 : q.t < 0.066 ? 1 : q.t < 0.2 ? 2 : q.t < 0.32 ? 3 : q.t < 0.46 ? 4 : 5; const cw = im.width / 6; const hh = 262 * (q.R / 190) * (0.86 + 0.24 * eo(u)); const w = hh * cw / im.height; c.save(); c.translate(V.sx(q.x), V.sy(q.y) + 6 - 26 * io((u - 0.3) / 0.7)); c.globalAlpha = 0.96 * (1 - io((u - 0.62) / 0.38)); c.drawImage(im, i * cw, 0, cw, im.height, -w / 2, -hh, w, hh); c.restore(); } };
  return {
    ev: (e) => EV[e.k]?.(e), zt: () => { const t = h().t; return t < NU.swirl ? 1.14 : t < NU.burst ? 1.2 : 1.03; },
    step(d, dt) { if (G0 !== V.g) { G0 = V.g; L = []; S = []; dimV = 0; } const hd = V.g.hold > 0 ? dt * 0.55 : max(d, dt * 0.5); for (const q of L) q.t += hd; L = L.filter((q) => q.t < q.d); const on = h().act === 'nu'; const t = h().t; if (!on) L = L.filter((q) => q.k !== 'swirl');
      if (on && t > NU.swirl && t < NU.burst && random() < dt * 34) { const a = random() * 7; const R = 70 + random() * 60; V.bit('dot', h().x + cos(a) * R, h().y + sin(a) * R * SQ, 3, -cos(a) * R * 2.2, 30 + random() * 80, 0.4, 1.5 + random() * 2, random() < 0.5 ? '#c4182a' : '#e8483a', 0); }
      for (const p of S) { p.t += hd; if (p.t < 0) continue; p.vx0 ??= p.vx; p.vz0 ??= p.vz; const k = Math.exp(-hd * 3.7); p.vx *= k; p.vz = 46 + (p.vz - 46) * k; /* 冲上去以后还慢慢往上飘，不停在半空 */ p.x += p.vx * hd; p.z += p.vz * hd; } S = S.filter((p) => p.t < p.d);
      dimV += ((on && t > 260 && t < NU.pulse ? 0.2 : 0) - dimV) * min(1, dt * 8); },
    ground() { if (dimV > 0.01) { c.fillStyle = `rgba(20,6,12,${dimV})`; c.fillRect(-80, -80, V.VW + 160, V.VH + 160); } rings(); }, back() { swirl(1); burst(); for (const p of S) if (p.back) shard(p); }, over() { swirl(2); for (const p of S) if (!p.back) shard(p); },
  };
}
