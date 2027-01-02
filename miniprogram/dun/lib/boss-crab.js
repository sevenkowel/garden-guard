// ⚠️ 自动生成：从 public/js 复制过来，不要在这里改。改 public/js 里的原文件，再运行 scripts/sync-core.sh
// 铁钳船长自己的打法（12-31 样片）。只算数，Node 里能跑；画面在 boss-crab-view.js，姿势时间表在 boss-crab-pose.js（毫秒从那边的 HIT / SNAP 来）
//   只属于他的玩法「躲第三声」：他举起大钳子咔、咔、咔夹三下，孩子头上三个圆点一个一个亮；第三个一亮，钳子发亮、脚下的圈定住，这时往旁边闪，他就一钳子夹进木板里拔不出来（破绽，伤害两倍；从哪边打都算）
//   普通三声很慢；勇士快一点；王者有时先假夹一下（钳子不亮、圈也不定住），再来真的
//   没闪开：被夹起来甩出去，掉一次血，他接着打。血和伤害的表都没动
import { YM, WN, waveY } from './deep.js';
import { HIT, SNAP } from './boss-crab-pose.js'; import { ART } from './boss-crab-art.js';
export const CB = { dash: { ...HIT.dash, far: 1 }, sweep: { ...HIT.sweep, box: [196, 52, 190], near: 1 }, waves: { ...HIT.waves, far: 1 }, summon: { ...HIT.summon, warn: 9999, far: 1 }, spin: { ...HIT.spin, near: 1 } };
export const REACH = Math.round(ART.P.j4[8] * (216 / ART.H) * 1.05); // 钳子夹在他前面多远
export const CR = { lead: 420, r: 62, weak: [6.4, 5.9, 5.4], getup: 2250, cd: 13, near: 330, fake: 0.6, rest: [1, 0.3, 0.3] }; // 举起来到第一声、圈多大、卡住几秒、隔几秒来一回、离孩子多近才开始、王者第一回一定假夹一下、以后几成会、两样平常招之间歇多久（几倍；勇士和王者紧一点，预告不变）
export function makeCrab({ g, h, R, ev, cl, setF, strike, hurtMe, pickOf, spawnAdd, slow, stop }) {
  const { min, max, abs, sign, hypot } = Math; const hard = () => g.diff > 1; const lock = () => g.lock || [0, g.D.w];
  const busy = () => (!!h.act && !/^(a\d|r\d|w\d|k\d|hurt|dodge|back|jump|land|roll)/.test(h.act)) || h.st === 'fly' || h.st === 'ko'; // 放着走不开的招、刚被打飞躺着：第三声等一等
  const kit = (f) => ['dash', 'sweep', 'waves', ...(f.phase > 1 || g.diff > 0 ? ['summon'] : []), ...(f.phase > 2 ? ['spin'] : [])];
  const phase = (f) => { if (f.dead) return; const r = f.hp / f.max; if (f.phase === 1 && r < 0.6) mad(f, 2); else if (f.phase === 2 && r < 0.3) mad(f, 3); else if (f.phase === 1 && r < 0.86 && !f.ult) { f.ult = 1; f.want = 'snap'; } };
  const mad = (f, n) => { f.phase = n; if (f.st === 'snap') { f.madN = n; return; } if (f.st === 'weak') { f.madN = n; if (g.diff > 1) f.weakT = min(f.weakT, 0.12); return; /* 露着破绽：先记着，爬起来再生气；只有王者会把破绽收短（看 boss-mist.js） */ } rage(f); }; // 正夹着就夹完再生气
  const clear = (f) => { if (f.ring) { f.ring.dead = 1; f.ring = null; } f.lit = 0; f.pips = null; };
  const rage = (f) => { setF(f, 'trans', 'mad'); f.want = ''; f.jcd = 5; f.madN = 0; f.broke = 0; f.z = 0; f.jp = ''; f.flop = 0; clear(f); g.zones.length = 0; slow(0.3, 0.4); };
  // ---------- 夹三下 ----------
  const nx = (f, jp) => { f.jp = jp; f.t = 0; };
  const snap = (f) => { setF(f, 'snap', 'charge'); f.trn = 0; f.apT = 0; f.hang = 0; f.fk = hard() && (!f.sn || R() < CR.fake) ? 1 : 0; f.sn = (f.sn || 0) + 1; ev('kit', { k: 'snap', x: f.x, y: f.y }); round(f); };
  const round = (f) => { clear(f); nx(f, 'up'); f.cn = 0; f.pips = 0; f.u = -CR.lead; f.ring = { k: 'grab', own: 1, good: 1, x: h.x, y: h.y, r: CR.r, t: 0 }; g.zones.push(f.ring); };
  // 夹哪儿：定住的那一刻孩子脚下。他自己站的地方要在场子里，站不下就跳到孩子另一边夹回来
  const aim = (f) => { const [a, b] = lock(); f.tx = cl(h.x, a + 24, b - 24); f.ty = cl(h.y, 12, YM - 8); let d = f.tx >= f.x ? 1 : -1; const ok = (s) => f.tx - s * REACH >= a + 56 && f.tx - s * REACH <= b - 56; if (!ok(d) && ok(-d)) d = -d; f.sd = d; f.ring.x = f.tx; f.ring.y = f.ty; };
  const stepSnap = (f, dt, ms) => { f.t += ms; const jp = f.jp; const gap = SNAP.gap[g.diff]; const z = f.ring;
    if (jp === 'up' || jp === 'open' || jp === 'snap') { if (abs(h.x - f.x) > 26) f.face = h.x > f.x ? 1 : -1; if (!z.lock) { z.x = h.x; z.y = h.y; }
      if (f.cn === 2 && f.u < gap * 0.45 && busy() && h.hp > 0 && (f.hang += dt) < (h.act === 'sn' ? 9 : 4)) { f.u = min(f.u, gap * 0.2); return; } // 第三声等孩子把招放完，最多等 4 秒，端着狙击枪的等 9 秒
      f.u += ms; if (f.u >= gap * 0.5 && f.u < gap && jp !== 'snap') { nx(f, 'snap'); f.cn++; f.pips = f.cn; const real = f.cn === 3 && !f.fk; if (real) { aim(f); f.lit = 1; z.lock = 1; z.good = 0; } ev('kit', { k: 'clack', x: f.x, y: f.y, n: f.cn, real, fake: f.cn === 3 && !!f.fk }); }
      if (f.u >= gap) { f.u -= gap; nx(f, f.cn >= 3 ? 'full' : 'open'); } return; }
    if (jp === 'full') { const D = SNAP.pull[g.diff]; if (f.fk) { if (!z.lock) { z.x = h.x; z.y = h.y; } if (f.t > D * 0.55) { nx(f, 'fake'); f.pips = null; z.dead = 1; f.ring = null; ev('kit', { k: 'fake', x: f.x, y: f.y, face: f.face }); } return; }
      f.face = f.sd; if (f.t > D) { f.x0 = f.x; f.y0 = f.y; f.x1 = f.tx - REACH * f.face; f.flT = cl(abs(f.x1 - f.x) / 1.5, SNAP.fly, 380); nx(f, 'fly'); f.pips = null; ev('kit', { k: 'fly', x: f.x, y: f.y, face: f.face }); } return; }
    if (jp === 'fake') { if (f.t > SNAP.fake + 420) { f.fk = 0; round(f); ev('kit', { k: 'again', x: f.x, y: f.y }); } return; }
    if (jp === 'fly') { const u = min(1, f.t / f.flT); f.x = f.x0 + (f.x1 - f.x0) * u; f.y = f.y0 + (f.ty - f.y0) * u; f.z = 4 * (26 + (f.flT - SNAP.fly) * 0.25) * u * (1 - u); if (u < 1) return; f.z = 0; f.lit = 0; const [cx, cy] = [f.tx, f.ty]; clear(f);
      if (hypot(h.x - cx, (h.y - cy) * 1.9) < CR.r + 4 && h.z < 60 && hurtMe(12, f.face, 1, 'snap') && h.hp > 0 && h.act === 'float') { nx(f, 'hold'); f.hz = h.z; stop(0.08); ev('kit', { k: 'hold', x: h.x, y: h.y }); return; } // 无敌着、放着打不断的招：夹不住，照样夹进木板
      nx(f, 'bite'); stop(0.09); g.s.breaks++; ev('kit', { k: 'bite', x: f.x + REACH * f.face, y: f.y, face: f.face }); return; }
    if (jp === 'bite') { if (f.t > SNAP.bite) { f.jp = ''; setF(f, 'weak', 'weak'); f.weakT = CR.weak[g.diff]; f.flop = 1; slow(0.4); ev('bossBreak', { x: f.x, y: f.y }); } return; }
    if (jp === 'hold') { if (h.hp > 0 && h.st === 'fly') { const up = f.t > 560; const k = 1 - Math.exp(-dt * 16); const [px, pz] = up ? [-14, 150] : [112, 52]; h.act = 'float'; h.t = 420; h.x += (f.x + px * f.face - h.x) * k; h.y += (f.y + 1 - h.y) * k; h.z = max(0.2, h.z + (pz - h.z) * k); h.vx = h.vz = 0; h.inv = max(h.inv, 0.3); }
      if (f.t > SNAP.hold) { nx(f, 'toss'); if (h.hp > 0 && h.st === 'fly') { const [a, b] = lock(); const d = (f.face > 0 ? b - f.x : f.x - a) > 260 ? f.face : -f.face; h.vx = d * 330; h.vz = 190; h.face = -d; } ev('kit', { k: 'toss', x: f.x, y: f.y, face: f.face }); } return; }
    if (jp === 'toss' && f.t > SNAP.toss) { f.jp = ''; f.jcd = CR.cd; if (f.madN) { rage(f); return; } setF(f, 'move', ''); f.cd = 0.8; } };
  // ---------- 平常的五招 ----------
  const tell = (f, k) => { const [la, lb] = lock(); const T = (HIT[k].hit - HIT[k].warn) / 1000; if (k === 'sweep') g.zones.push({ k: 'mark', x: cl(f.x + f.face * 118, la + 20, lb - 20), y: f.y, r: 118, t: 0, at: T }); if (k === 'waves') g.zones.push({ k: 'mark', x: f.x + f.face * 96, y: f.y, r: 100, t: 0, at: T }); if (k === 'spin') g.zones.push({ k: 'mark', x: f.x, y: f.y, r: 150, t: 0, at: T });
    if (k === 'dash') { f.x0 = f.x; f.y = f.y + cl(h.y - f.y, -30, 30); f.ax = cl(f.x + f.face * 480, la + 60, lb - 60); f.hitD = 0; g.zones.push({ k: 'lane', x: f.x, y: f.y, dir: f.face, len: abs(f.ax - f.x) + 60, r: 30, t: 0, at: T }); } };
  const beat = (f, k) => { const dx = h.x - f.x; const p3 = f.phase === 3;
    if (k === 'sweep') { ev('kit', { k: 'sweep', x: f.x, y: f.y, face: f.face }); strike(f, CB.sweep.box, 13, 1); }
    else if (k === 'waves') { const no = Math.floor(R() * 4); const d = sign(dx) || 1; f.face = d; ev('kit', { k: 'pound', x: f.x + d * 96, y: f.y, face: d }); for (let w = 0; w < (p3 ? 2 : 1); w++) for (let i = 0; i < WN; i++) if (i % 4 !== (no + w * 2) % 4) g.shots.push({ k: 'wave', fx: 'sea', x: f.x + d * (76 - w * 190), y: waveY(i), z: 0, r: 13, vx: d * 270, vy: 0, dir: d, t: 0, life: 4, dmg: 12 }); }
    else if (k === 'summon') { const n = g.foes.filter((q) => q.add && !q.dead).length; ev('kit', { k: 'call', x: f.x + f.face * 56, y: f.y }); if (n < 3) spawnAdd(min(p3 ? 3 : 2, 3 - n)); } };
  const step = (f, dt, ms, t0) => { const fast = (f.phase === 3 ? 1.22 : f.phase === 2 ? 1.1 : 1) * (g.lvl < 3 ? 0.92 : 1); f.jcd = max(0, (f.jcd ?? 8) - dt); f.mv = 0; const [la, lb] = lock(); const dx = h.x - f.x;
    if (f.st === 'snap') return stepSnap(f, dt, ms); if (f.jp) { f.jp = ''; f.z = 0; clear(f); } f.t += ms * (f.st === 'atk' ? fast : f.st === 'intro' ? 1.2 : 1); const past = (t) => t0 < t && f.t >= t;
    if (f.st === 'intro') { if (past(700)) ev('kit', { k: 'stir', x: f.x, y: f.y }); if (past(2200)) ev('kit', { k: 'land', x: f.x, y: f.y, big: 1 }); if (f.t > 3700) { setF(f, 'move', ''); f.cd = 0.8; g.st = 'fight'; ev('bossGo'); } return; } if (f.st === 'dying') return;
    if (f.st === 'trans') { if (f.act === 'mad') { if (past(980)) { ev('phase', { n: f.phase, x: f.x, y: f.y }); if (abs(h.x - f.x) < 230 && h.act !== 'ult' && h.act !== 'cradle') { h.vx = sign(h.x - f.x || -1) * 300; h.act = 'hurt'; h.t = 0; h.inv = 0.8; h.st = ''; h.z = 0; h.vz = 0; } } if (f.t > 1950) { setF(f, 'move', ''); f.cd = 0.3; } }
      else { if (t0 < 1) { f.x0 = f.x; ev('kit', { k: 'free', x: f.x + REACH * f.face, y: f.y, face: f.face }); } const u = min(1, f.t / 420); f.x = cl(f.x0 - 90 * f.face * u, min(f.x0, la + 60), max(f.x0, lb - 60)); f.z = u < 1 ? 240 * u * (1 - u) : 0; if (past(420)) ev('kit', { k: 'land', x: f.x, y: f.y }); if (f.t > CR.getup) { f.flop = 0; f.x0 = null; if (f.madN) { rage(f); return; } f.jcd = CR.cd; setF(f, 'move', ''); f.cd = 0.5; } } return; }
    if (f.st === 'hurt') { if (t0 < 1) for (const z of g.zones) if (z.k === 'mark' || z.k === 'lane') z.dead = 1; /* 招被打断了：地上的红圈一起收掉 */ if (f.t > 1000) setF(f, 'move', ''); return; } if (f.st === 'weak') { f.weakT -= dt; if (f.weakT <= 0) setF(f, 'trans', 'getup'); return; }
    if (f.st === 'atk') { const A = f.atk; const k = f.act; const seg = (a, b) => cl((f.t - a) / (b - a), 0, 1) - cl((t0 - a) / (b - a), 0, 1); if (past(A.warn)) { ev('warn', { x: f.x, y: f.y, z: 190, f, big: 1 }); tell(f, k); }
      if (k === 'dash' && f.x0 != null) { f.x += (f.ax - f.x0) * seg(640, 1060); if (f.t > 640 && f.t < 1060 && !f.hitD && abs(h.x - f.x) < 78 && abs(h.y - f.y) < 32 && h.z < 60) { if (h.inv <= 0) f.hitD = 1; hurtMe(15, f.face, 1, 'dash'); } if (past(620)) ev('kit', { k: 'charge', x: f.x, y: f.y, face: f.face }); if (past(1060)) ev('kit', { k: 'skid', x: f.x + f.face * 40, y: f.y }); if (f.t > 640 && f.t < 1060 && R() < 0.35) ev('dustAt', { x: f.x - f.face * 50, y: f.y }); }
      if (k === 'spin') { if (f.t > A.hit && f.t < 1730) { f.x = cl(f.x + (abs(dx) > 8 ? sign(dx) : 0) * 95 * dt * fast, la + 60, lb - 60); f.y += cl(h.y - f.y, -1, 1) * 40 * dt; f.spT = (f.spT || 0) - dt; if (f.spT <= 0) { f.spT = 0.3; ev('kit', { k: 'whirl', x: f.x, y: f.y }); if (hypot(dx, (h.y - f.y) * 1.8) < 158 && h.z < 100) hurtMe(9, sign(dx) || 1, 0, 'spin'); } } } else if (past(A.hit)) beat(f, k);
      if (f.t >= A.d) { f.x0 = null; f.hitD = 0; f.spT = 0; setF(f, 'move', ''); f.wkT = 0; f.fid = f.phase < 3 && !f.want && R() < 0.3 * CR.rest[g.diff] ? (R() < 0.5 ? 1 : 2) : 0; f.fidT = f.fid === 1 ? 2.2 : 1.45; f.cd = ({ 1: 1.3, 2: 0.95, 3: 0.65 })[f.phase] * (g.lvl < 6 ? 1.25 : g.diff ? 0.85 : 1) * CR.rest[g.diff] + R() * 0.5 * CR.rest[g.diff] + (f.fid ? 0.8 : 0); } return; }
    // 走动：性子急，步子快；孩子绕到身后，他要先转身
    f.cd -= dt; if (h.hp <= 0) return; const to = dx > 0 ? 1 : -1; if (f.trn > 0) { f.trn -= dt; if (f.trn <= 0) f.trn = 0; return; } if (abs(dx) > 24 && to !== f.face) { f.face = to; f.trn = 0.26; return; }
    const go = (f.want === 'snap' && f.cd < 0.6) || f.nextK === 'snap' || (f.cd <= 0 && f.jcd <= 0 && !f.nextK && (f.phase > 1 || f.ult)); if (go) { if (abs(dx) > CR.near && (f.apT = (f.apT || 0) + dt) < 2) { f.fid = 0; f.wkT = 0.2; } else { f.want = ''; f.nextK = ''; snap(f); return; } } // 离得远：先走近一点再举钳子，最多走 2 秒
    else if (f.nextK || f.cd <= 0) { const l = kit(f); const far = abs(dx); const fit = l.filter((k) => (far < 210 ? CB[k].near || R() < 0.45 : CB[k].far)); let k = pickOf(fit.length ? fit : l); if (k === f.lastK) k = pickOf(l); if (f.nextK) { k = f.nextK; f.nextK = ''; } f.lastK = k; setF(f, 'atk', k); f.atk = CB[k]; f.broke = 0; f.x0 = null; f.spT = 0; return; }
    const ty = h.y - f.y; if (f.fid) { f.fidT -= dt; if (f.fidT <= 0) f.fid = 0; return; } f.wkT = max(0, (f.wkT || 0) - dt); if (f.wkT <= 0 && (abs(dx) > 160 || abs(ty) > 26)) f.wkT = 0.6; if (f.wkT > 0) { const v = (go ? 190 : 132) * min(1.15, fast) * dt; const gx = abs(dx) > 112 ? to * v : 0; const gy = abs(ty) > 4 ? sign(ty) * min(abs(ty), (gx ? 38 : 52) * dt) : 0; if (!gx && !gy) f.wkT = 0; f.x = cl(f.x + gx, la + 60, lb - 60); f.y = cl(f.y + gy, min(f.y, 34), YM - 12); f.mv = hypot(gx, gy); } };
  // 给假人用：圈定住了就闪出去；还没定住照常打
  g.lure = () => { const f = g.boss; const z = f?.ring; if (f?.st !== 'snap' || !z?.lock) return null; const d = hypot(h.x - z.x, (h.y - z.y) * 1.9); return d < z.r + 12 ? { x: h.x + (h.x > (lock()[0] + lock()[1]) / 2 ? -160 : 160), y: h.y, go: 'dodge' } : { x: h.x, y: h.y }; };
  return { step, phase };
}
