// ⚠️ 自动生成：从 public/js 复制过来，不要在这里改。改 public/js 里的原文件，再运行 scripts/sync-core.sh
// 新地下城的大王（12-27）：三段血 + 蓄力可以打断；会哪些招写在 data.js 的 BOSS，这里是每一招怎么打。只算数
//   姿势只有几套（acts.js 的 boss），别的招借用同一套，所以下面的 d / hit 要和借的那套对得上：冲撞借横扫，跳压借砸地，落雨、光线借放弹，浪、圈借插地
import { YM, HY, WN, waveY } from './deep.js';
import { KITS, kitOf } from './boss-kits.js';
export const BM = {
  sweep: { d: 1250, warn: 300, hit: 740, box: [196, 52, 190], near: 1 }, slam: { d: 1500, warn: 300, hit: 850, near: 1 }, orbs: { d: 1400, warn: 260, hit: 670, far: 1 }, roots: { d: 1600, warn: 260, hit: 650, far: 1 }, dash: { d: 1500, warn: 260, hit: 740, far: 1 }, leap: { d: 1500, warn: 300, hit: 850, far: 1 }, rain: { d: 1400, warn: 260, hit: 670, far: 1 },
  spin: { d: 2500, warn: 300, hit: 600, near: 1 }, beam: { d: 1700, warn: 260, hit: 670, far: 1 }, waves: { d: 1600, warn: 260, hit: 650, far: 1 }, pools: { d: 1600, warn: 260, hit: 650, near: 1 }, pull: { d: 1900, warn: 300, hit: 1250, far: 1 }, summon: { d: 1300, warn: 9999, hit: 600, far: 1 },
};
export function makeBoss({ g, h, R, ev, cl, slow, stop, setF, near, strike, hurtMe, pickOf, spawnAdd, HOLD }) {
  const { min, abs, sign, hypot, sin, cos, atan2, round } = Math; void near;
  const kit = (f) => [...f.B.mv, ...(f.phase > 1 ? f.B.p2 : []), ...(f.phase > 2 ? f.B.p3 : []), ...(g.diff > 0 && f.phase === 1 ? f.B.p2.slice(0, 1) : [])]; // 勇士、王者一上来就多会一招
  const phase = (f) => { if (f.dead) return; /* 一下打死的：不再「生气」站起来 */ const r = f.hp / f.max; if (f.phase === 1 && r < 0.6) { f.phase = 2; f.want = 'charge'; change(f); } else if (f.phase === 2 && r < 0.3) { f.phase = 3; f.want = 'charge'; change(f); } else if (f.phase === 1 && r < 0.82 && !f.ult) { f.ult = 1; f.want = 'charge'; } };
  const change = (f) => { setF(f, 'trans', 'rise'); f.broke = 0; f.z = 0; ev('phase', { n: f.phase, x: f.x, y: f.y }); slow(0.4, 0.3); g.zones.length = 0; if (abs(h.x - f.x) < 230 && h.act !== 'ult' && h.act !== 'cradle') { h.vx = sign(h.x - f.x || -1) * 300; h.act = 'hurt'; h.t = 0; h.inv = 0.8; h.st = ''; h.z = 0; h.vz = 0; } };
  const killBoss = (f) => { f.hp = 0; f.dead = 0.001; f.dying = 1; f.fell = f.z; f.z = 0; setF(f, 'dying', 'dead'); g.s.kills++; g.shots.length = 0; g.zones.length = 0; g.foes = g.foes.filter((q) => !q.thing); for (const q of g.foes) if (q !== f && !q.dead) { q.hp = 0; q.again = 0; q.dead = 0.001; setF(q, 'air', 'float'); q.vz = 260; q.vx = 60; } stop(HOLD.last); slow(1.4, 0.22); ev('bossDead', { x: f.x, y: f.y }); g.st = 'win'; g.stT = 0; h.inv = 99; };
  const fxOf = (f, i = 0) => (f.B.fx2 && i % 2 ? f.B.fx2 : f.B.fx);
  // 预备动作结束那一刻：把要打哪儿画出来
  const tell = (f, k, la, lb, fast) => {
    const T = (BM[k].hit - BM[k].warn) / 1000 / fast; if (k === 'slam' || k === 'leap') { f.ax = k === 'leap' ? cl(h.x, la + 50, lb - 50) : cl(f.x + f.face * 120, la + 40, lb - 40); f.ay = k === 'leap' ? cl(h.y, 14, YM - 10) : f.y; f.x0 = f.x; f.y0 = f.y; g.zones.push({ k: 'mark', x: f.ax, y: f.ay, r: 130, t: 0, at: T }); }
    if (k === 'dash') { f.x0 = f.x; f.y = f.y + cl(h.y - f.y, -30, 30); f.ax = cl(f.x + f.face * 480, la + 60, lb - 60); g.zones.push({ k: 'lane', x: f.x, y: f.y, dir: f.face, len: abs(f.ax - f.x) + 60, r: 30, t: 0, at: T }); }
    if (k === 'beam') { const n = f.phase > 2 ? 2 : 1; for (let i = 0; i < n; i++) g.zones.push({ k: 'beam', x: f.x + f.face * 40, y: cl(i ? h.y + (h.y > 50 * HY ? -44 : 44) : h.y, 10, YM - 6), dir: f.face, len: 900, r: 19, t: 0, at: T + 0.1 + i * 0.35, life: 0.45, dmg: 14, c: f.B.c }); }
    if (k === 'spin') g.zones.push({ k: 'mark', x: f.x, y: f.y, r: 150, t: 0, at: T, fo: f.id });
  };
  const land = (f, k, la, lb) => {
    const dx = h.x - f.x; const p3 = f.phase === 3; const root = (x, y, t, at, dmg = 12, i = 0, r = 48) => g.zones.push({ k: 'root', fx: fxOf(f, i), x: cl(x, la + 26, lb - 26), y: cl(y, 8, YM - 2), r, t: -t, at, dmg });
    if (k === 'sweep') { ev('foeSwing', { k: 'boss', f }); strike(f, BM.sweep.box, 13, 1); }
    else if (k === 'slam' || k === 'leap') { ev('quake', { x: f.ax, y: f.ay, k: 'boss' }); if (hypot(h.x - f.ax, (h.y - f.ay) * 1.8) < 138 && h.z < 40) hurtMe(16, sign(h.x - f.x) || 1, 1, 'slam'); g.zones.push({ k: 'ring', x: f.ax, y: f.ay, r: 40, vr: 330, t: 0, at: 0, life: 1.1, dmg: 9 }); if (p3) for (let i = 0; i < 3; i++) root(h.x + (R() - 0.5) * 260, 14 + R() * (YM - 20), i * 0.12, 0.75, 11, i, 46); }
    else if (k === 'orbs') { const n = p3 ? 9 : f.phase === 2 ? 7 : 5; const a0 = atan2((h.y - f.y) * 1.2, dx); for (let i = 0; i < n; i++) { const a = a0 + (i - (n - 1) / 2) * 0.26; g.shots.push({ k: 'orb', x: f.x + f.face * 90, y: f.y, z: 74, vx: cos(a) * 190, vy: sin(a) * 120, t: 0, life: 5, dmg: 9, big: 1, chill: f.el === 'i' }); } ev('shoot', { x: f.x + f.face * 96, y: f.y, z: 80, big: 1 }); }
    else if (k === 'roots') { const n = p3 ? 9 : 6; const d = sign(dx) || 1; ev('quake', { x: f.x + f.face * 80, y: f.y, k: 'root' }); for (let i = 0; i < n; i++) root(f.x + d * (110 + i * 82), f.y + (h.y - f.y) * min(1, (i + 1) / 3) + (i % 2 ? 9 : -9), i * 0.1, 0.6, 12, i); if (f.phase > 1) root(h.x, h.y, 0.25, 0.8, 12, 1, 50); }
    else if (k === 'rain') { const n = p3 ? 10 : 7; ev('shoot', { x: f.x, y: f.y, z: 200, big: 1 }); for (let i = 0; i < n; i++) { const me = i % 3 === 0; root(me ? h.x + (R() - 0.5) * 40 : la + 60 + R() * (lb - la - 120), me ? h.y : 12 + R() * (YM - 18), i * 0.17, 0.8, 11, i, 46); } }
    else if (k === 'waves') { const gap = Math.floor(R() * 4); const d = sign(dx) || 1; ev('quake', { x: f.x + d * 70, y: f.y, k: 'root' }); for (let w = 0; w < (p3 ? 2 : 1); w++) for (let i = 0; i < WN; i++) if (i % 4 !== (gap + w * 2) % 4) g.shots.push({ k: 'wave', fx: fxOf(f, i), x: f.x + d * (70 - w * 190), y: waveY(i), z: 0, r: 13, vx: d * 270, vy: 0, dir: d, t: 0, life: 4, dmg: 12 }); }
    else if (k === 'pools') { ev('quake', { x: f.x + f.face * 60, y: f.y, k: 'root' }); const n = p3 ? 5 : 3; for (let i = 0; i < n; i++) g.zones.push({ k: 'pool', fx: fxOf(f, i), x: cl(i ? h.x + (R() - 0.5) * 420 : h.x, la + 50, lb - 50), y: i ? 14 + R() * (YM - 24) : h.y, r: 58, t: -i * 0.12, at: 0.85, life: 3.6, dmg: 8, c: f.B.c }); }
    else if (k === 'pull') { ev('burst2', { x: f.x, y: f.y }); if (hypot(dx, (h.y - f.y) * 1.8) < 190 && h.z < 60) hurtMe(16, sign(dx) || 1, 1, 'pull'); }
    else if (k === 'summon') { const n = g.foes.filter((q) => q.add && !q.dead).length; ev('summon', { x: f.x, y: f.y }); if (n < 3) spawnAdd(min(f.phase > 2 ? 3 : 2, 3 - n)); }
  };
  const stepBoss = (f, dt, ms, t0) => {
    const [la, lb] = g.lock; const fast = (f.phase === 3 ? 1.28 : f.phase === 2 ? 1.12 : 1) * (g.lvl < 3 ? 0.9 : 1); f.t += ms * (f.st === 'atk' ? fast : 1); const dx = h.x - f.x; const turn = () => { if (abs(dx) > 20) f.face = dx > 0 ? 1 : -1; };
    if (f.st === 'intro') { if (f.t > 2400) { setF(f, 'move', ''); f.cd = 0.8; g.st = 'fight'; ev('bossGo'); } return; } if (f.st === 'dying') return; if (f.st === 'trans') { if (f.t > 1050) { setF(f, 'move', ''); f.cd = 0.3; } return; }
    if (f.st === 'hurt') { if (f.t > 420) setF(f, 'move', ''); return; } if (f.st === 'weak') { f.weakT -= dt; if (f.weakT <= 0) setF(f, 'trans', 'rise'); return; }
    if (f.st === 'charge') { if (t0 < 60) turn(); if (f.t >= 3400) { setF(f, 'atk', 'burst'); f.atk = { d: 1000, warn: 9999, hit: 0 }; ev('burst', { x: f.x, y: f.y }); g.zones.push({ k: 'ring', x: f.x, y: f.y, r: 0, vr: 620, t: 0, at: 0, life: 1.3, dmg: 26, big: 1 }); } return; }
    if (f.st === 'atk') { const A = f.atk; const k = f.act; if (t0 < A.warn && f.t >= A.warn) { ev('warn', { x: f.x, y: f.y, z: f.h, f, big: 1 }); tell(f, k, la, lb, fast); } const seg = (a, b) => cl((f.t - a) / (b - a), 0, 1) - cl((t0 - a) / (b - a), 0, 1);
      if (k === 'sweep') f.x += f.face * 56 * seg(650, 740); if (k === 'dash' && f.x0 != null) { const u = seg(680, 980); f.x += (f.ax - f.x0) * u; if (u > 0 && !f.hitD && abs(h.x - f.x) < 78 && abs(h.y - f.y) < 32 && h.z < 60) { if (h.inv <= 0) f.hitD = 1; hurtMe(15, f.face, 1, 'dash'); } if (u > 0 && R() < 0.3) ev('dustAt', { x: f.x - f.face * 40, y: f.y }); }
      if (k === 'leap' && f.ax != null) { const u = cl((f.t - 480) / 370, 0, 1); f.z = u < 1 ? 190 * 4 * u * (1 - u) : 0; if (f.t >= 480 && f.t < 860) { f.x += (f.ax - f.x) * min(1, dt * 9); f.y += (f.ay - f.y) * min(1, dt * 9); } if (t0 < 480 && f.t >= 480) ev('leap', { x: f.x, y: f.y }); }
      if (k === 'spin' && f.t > 600 && f.t < 2100) { f.x = cl(f.x + (sign(dx) || 1) * 95 * dt * fast, la + 60, lb - 60); f.y += cl(h.y - f.y, -1, 1) * 40 * dt; f.spT = (f.spT || 0) - dt; if (f.spT <= 0) { f.spT = 0.3; ev('foeSpin', { x: f.x, y: f.y, dir: f.face }); if (hypot(dx, (h.y - f.y) * 1.8) < 158 && h.z < 100) hurtMe(9, sign(dx) || 1, 0, 'spin'); } }
      if (k === 'pull' && f.t > 420 && f.t < 1200) { if (R() < 0.4) ev('pullAt', { x: f.x, y: f.y }); if (h.act !== 'dodge' && h.act !== 'back' && h.act !== 'ult' && h.act !== 'cradle' && abs(dx) > 40) { h.x -= sign(dx) * 165 * dt; h.y += cl(f.y - h.y, -1, 1) * 40 * dt; } }
      if (k !== 'spin' && A.hit && t0 < A.hit && f.t >= A.hit) land(f, k, la, lb);
      if (f.t >= A.d) { f.z = 0; f.ax = f.x0 = null; f.hitD = 0; setF(f, 'move', ''); f.cd = ({ 1: 1.25, 2: 0.85, 3: 0.5 })[f.phase] * (g.lvl < 6 ? 1.25 : g.diff ? 0.85 : 1) + R() * 0.6; } return; }
    f.cd -= dt; turn(); if (h.hp <= 0) return; if (f.want === 'charge') { f.want = ''; setF(f, 'charge', 'charge'); f.brMax = f.br = round(f.max * 0.062); ev('charge', { x: f.x, y: f.y }); return; }
    const far = abs(dx); if (f.cd <= 0) { const l = kit(f); const fit = l.filter((k) => (far < 210 ? BM[k].near || R() < 0.45 : BM[k].far)); let k = pickOf(fit.length ? fit : l); if (k === f.lastK) k = pickOf(l); f.lastK = k; setF(f, 'atk', k); f.atk = BM[k]; f.broke = 0; return; }
    const v = 58 * f.B.sp * fast; if (far > 130) { f.x += sign(dx) * v * dt; f.mv = v * dt; } const ty = h.y - f.y; if (abs(ty) > 6) { f.y += sign(ty) * 32 * f.B.sp * dt; f.mv = f.mv || 32 * dt; } f.x = cl(f.x, la + 60, lb - 60); f.y = cl(f.y, 20, YM - 12); void sin;
  };
  // 有自己打法的大王（boss-kits.js 里登记的）：规则写在自己的文件里
  const ctx = { g, h, R, ev, cl, setF, strike, hurtMe, pickOf, spawnAdd, slow, stop }; const made = {}; const own = (f) => (kitOf(f) ? (made[f.pic] ||= KITS[f.pic].make(ctx)) : null);
  return { stepBoss: (f, ...a) => (own(f)?.step || stepBoss)(f, ...a), phase: (f) => (own(f)?.phase || phase)(f), killBoss };
}
