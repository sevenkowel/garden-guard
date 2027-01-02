// ⚠️ 自动生成：从 public/js 复制过来，不要在这里改。改 public/js 里的原文件，再运行 scripts/sync-core.sh
// 枪手的激光炮 s6、格林机枪 s8、喷火枪 fg、喷冰枪 ig 和大招「天空光炮」的规则（12-29，照主人的录像）。只算数，Node 里能跑；画面在 gun3-view.js
//   激光炮站着不动；机枪、喷火、喷冰能慢慢走；大招按住选地方，松手落光柱，光柱自己慢慢追最厉害的怪，人去干别的
//   12-31 照主人的意见调过：喷火喷冰更细更长、机枪边走边打而且一颗一颗看得清、光柱会追、三连重射打出「破防」
import { YM, HY } from './deep.js'; import { gun2 } from './gun2.js';
const { min, max, abs, sign, round, hypot } = Math; const cl = (v, a, b) => max(a, min(b, v)); const mix = (a, b, u) => a + (b - a) * u;
// 改手感只改这几行。激光炮：in 端起来几毫秒、full 按几秒蓄满、tap / on 点一下和蓄满的光停几秒；one 点一下多疼，lo / hi 蓄一点点和蓄满时每下多疼（打 3～6 下）
export const LZ = { in: 210, full: 1.2, tap: 0.42, on: 1.15, one: 3.6, lo: 1.1, hi: 2.8 };
export const GAT = { in: 300, T: 2.1, gap: 0.11, v: 640, least: 0.4, reach: 560, far: 760, dmg: 0.483, r: 34 }; // 架枪几毫秒、最多扫几秒、几秒一颗、子弹一秒飞多远（一帧十来个像素，眼睛跟得上）、点一下至少扫多久、多远、一颗多疼、上下差多少还算碰到
export const THR = { in: 260, T: 3.5, least: 0.45, vx: 74, vy: 44, reach: 565, v: 1180, wide: 24, open: 10, fire: 0.58, frost: 0.45, chill: 0.35, cold: 0.9, quick: 0.5, ice: 2.2, bossCold: 1.6, bossIce: 1.2, bossFree: 7 }; // 喷射：最多几秒、走多快、喷多远、火头一秒冲多远（画面也照这个，火到哪儿就打到哪儿）、刚喷和喷开以后上下多宽；喷冰：几秒冻住小怪、冻几秒；大王几秒冻住、冻几秒、多久内不再被冻（1.2 和 7 是主人定的）
export const SKY = { rx: 330, wait: 5, land: 0.62, on: 3.7, out: 0.75, r: 130, hit: 6, tick: 0.7 }; // 光柱：能选多远、最多选几秒、松手几秒落下、持续几秒、几秒散完、多大、砸下来多疼、之后每 0.3 秒多疼
export const CHASE = { vx: 38, vy: 22, soft: 2.4, near: 460 }; // 光柱追怪：左右、上下一秒最多走多远（比最慢的怪走路还慢）、起步和转弯多柔、「附近」是多远
export const CRK = { up: [0, 5, 10, 20], t: [0, 2.5, 2.5, 5], long: 7, r: 120 }; // 破防：三连重射第 1、2、3 枪打中以后，这只怪挨打多疼百分之几、撑几秒；5 级起第 4 枪撑几秒；10 级「炸裂」多大一圈一起破防
export const frontOf = (e) => min(THR.reach, 62 + max(0, e) * THR.v); // 喷了 e 秒，火头到多远
export const STAND = { take: 0.5 }; // 端着的时候挨打只掉一半的血
export function gun3(K) {
  const { g, h, ev, hitFoe, area, stop, tryBack, tryDodge, trySkill, setF, addSh, burn, freeze, bust, pk, up5, WT, PR } = K; const old = gun2(K);
  const lane = (len, wide, d = h.face) => g.foes.filter((f) => !f.dead && (f.x - h.x) * d > -10 && abs(f.x - h.x) < len + f.w * 0.5 && abs(f.y - h.y) / HY < wide + f.w * 0.2 && f.z < 190);
  const near1 = (len) => lane(len, 40).sort((a, b) => abs(a.x - h.x) - abs(b.x - h.x))[0]; const out = () => tryBack() || tryDodge(); const next = () => out() || trySkill();
  // 一下接一下打的：只轻轻推一点，也不整个闪白，不然怪一下就被推出屏幕了
  const soft = (f, o) => { const v = f.vx || 0; hitFoe(f, { kind: 'light', skill: 1, any: 1, ground: 1, dir: h.face, ...o }); f.vx = v + ((f.vx || 0) - v) * 0.18; if (f.flash) f.flash = min(f.flash, 0.03); };
  // 路上的罐子打烂，飞过来的弹丸打掉
  const sweep = (len, wide, d = h.face) => { for (let x = 50; x < len; x += 90) bust(h.x + d * x, h.y, 46, 1); for (const s of g.shots) if (!s.me && !s.dead && s.k === 'orb' && (s.x - h.x) * d > -10 && abs(s.x - h.x) < len && abs(s.y - h.y) / HY < wide) { s.dead = 1; ev('pop', { x: s.x, y: s.y, z: s.z }); } };
  const end = () => { h.act = ''; return true; };
  // ---------- 激光炮：点一下细细一道；按住越来越粗，蓄满了等松手 ----------
  const fire = (z) => { const q = z.q; const more = pk('s6', 'b') ? 3 : 0; z.st = 'fire'; h.t = 1000; z.i = 0; z.base = q ? round(mix(3, 6, q)) : 1; z.n = z.base + more; z.d = (q ? mix(0.6, LZ.on, q) : LZ.tap) + (more ? 0.3 : 0); z.at = 0; z.k = up5('s6') ? 1.25 : 1; for (const d of pk('s6', 'a') ? [h.face, -h.face] : [h.face]) { ev('lzFire', { q, x: h.x, y: h.y, face: d, back: d !== h.face, d: z.d, k: z.k }); sweep(900, 40, d); } };
  const s6 = (dt, ms, t0, mx) => { const z = g.lz; h.gx = 0;
    if (z.st === 'in') { if (h.t >= LZ.in) { if (g.held?.s6) { z.st = 'chg'; ev('lzChg'); } else fire(z); } }
    else if (z.st === 'chg') { z.ct += dt; const q0 = z.q; z.q = cl(z.ct / LZ.full, 0, 1); h.t = 300 + ((z.ct * 1000) % 600); if (abs(mx) > 0.6) h.face = sign(mx); if (q0 < 0.5 && z.q >= 0.5) ev('lzStep'); if (q0 < 1 && z.q >= 1) ev('lzFull'); if (out()) return true; if (!g.held?.s6) fire(z); }
    else { z.at -= dt; if (z.at <= 0 && z.i < z.n) { const q = z.q; const big = z.i < z.base; const last = z.i === z.n - 1; z.i++; z.at = 0.13; const w = (q ? mix(34, 62, q) : 30) * z.k; for (const d of pk('s6', 'a') ? [h.face, -h.face] : [h.face]) for (const f of lane(900, w, d)) hitFoe(f, { sk: 's6', dmg: !big ? 0.8 : q ? mix(LZ.lo, LZ.hi, q) : LZ.one, kind: last ? 'push' : 'light', heavy: (!q && big) || q >= 1 || last, skill: 1, any: 1, ground: 1, dir: d, ang: 0 }); if (q) stop(0.02); }
      if (h.t > 1000 + z.d * 620 && out()) return true; if (h.t > 1000 + z.d * 1000 + 180) return end(); } return false; };
  // 端着枪慢慢走（机枪、喷火、喷冰共用）：脸不转；走 52.5 像素正好踩满一圈，脚不打滑
  const walk = (z, k, dt, mx, my) => { if (hypot(mx, my) <= 0.2) return false; const dx = mx * THR.vx * dt; const dy = my * THR.vy * dt; h.x += dx; h.y += dy; const s = (abs(dx) > abs(dy) * 0.7 ? dx * h.face : abs(dy)) / 52.5; z.ph = (z.ph + s + 10) % 1; h.act = `${k}w`; h.t = 1000 + z.ph * 1000; return true; };
  // ---------- 格林机枪：按住一直扫，能前后上下慢慢走；松手或者时间到就收枪。子弹是真的一颗一颗飞过去，碰到谁打谁 ----------
  const s8 = (dt, ms, t0, mx, my) => { const z = g.gt; h.gx = 0; if (z.st === 'in') { if (h.t >= GAT.in) { z.st = 'on'; ev('gatOn'); } }
    else if (z.st === 'on') { const e = ms / 1000; /* 攻速快，扫得也快，颗数一样 */ z.e += e; z.nx -= e; if (!walk(z, 's8', dt, mx, my)) { h.act = 's8'; h.t = 400 + ((z.e * 1000) % 320); } while (z.nx <= 0) { z.nx += GAT.gap; const i = z.i++; const f = near1(z.R); const x = h.x + h.face * 60; const dx = f ? max(80, abs(f.x - x)) : 1; const b = { i, x, x0: x, y: h.y, f: h.face, vy: f ? cl((f.y - h.y) / (dx / GAT.v), -46, 46) : 0, R: z.R - 60, bx: 0, dz: ((i * 7) % 5) - 2 }; shells.push(b); ev('gatShot', { b }); } if (out()) return true; if (z.e > z.T || (z.e > GAT.least && !g.held?.s8)) { z.st = 'out'; h.act = 's8'; h.t = 1000; ev('gatOff'); } }
    else { if (h.t > 1240 && next()) return true; if (h.t > 1480) return end(); } return false; };
  // 飞着的机枪子弹。从枪身后面一点开始算，贴着脸的怪也打得到；碰到罐子、弹丸也算打中
  let shells = []; const shellStep = (dt) => { if (!shells.length) return; for (const b of shells) { if (b.room == null) b.room = g.room; if (b.room !== g.room) { b.dead = 1; continue; } const x0 = b.go ? b.x : b.x - b.f * 70; b.go = 1; b.x += b.f * GAT.v * dt; b.y += b.vy * dt; const lo = min(x0, b.x); const hi = max(x0, b.x); let q = null; for (const f of g.foes) if (!f.dead && f.z < 190 && f.x + f.w * 0.5 > lo && f.x - f.w * 0.5 < hi && abs(f.y - b.y) / HY < GAT.r + f.w * 0.2 && (!q || (f.x - q.x) * b.f < 0)) q = f;
    if (q) { b.dead = 1; ev('gatHit', { b, x: q.x - b.f * q.w * 0.3, y: q.y }); soft(q, { sk: 's8', dmg: GAT.dmg, quiet: b.i % 2, crit: up5('s8') ? 25 : 0, ang: (b.i % 3) * 20 - 20 }); continue; }
    for (const s of g.shots) if (!s.me && !s.dead && s.k === 'orb' && s.x > lo - 14 && s.x < hi + 14 && abs(s.y - b.y) / HY < 26) { s.dead = b.dead = 1; ev('pop', { x: s.x, y: s.y, z: s.z }); break; } if (!b.dead && (b.bx += abs(b.x - x0)) > 40) { b.bx = 0; if (bust(b.x, b.y, 20, 1)) { b.dead = 1; ev('gatHit', { b, x: b.x, y: b.y }); } } if ((b.x - b.x0) * b.f > b.R) b.dead = 1; } shells = shells.filter((b) => !b.dead); };
  // ---------- 喷火、喷冰：按住一直喷，能前后上下慢慢走，脸不转 ----------
  const thr = (dt, ms, t0, mx, my) => { const z = g.th; const k = z.k; h.gx = 0; if (z.st === 'in') { if (h.t >= THR.in) { z.st = 'on'; ev('thrOn', { k }); } }
    else if (z.st === 'on') { z.e += dt; if (!walk(z, k, dt, mx, my)) { h.act = k; h.t = 400 + ((z.e * 1000) % 360); }
      const R = frontOf(z.e); z.tk -= dt; if (z.tk <= 0) { z.tk += 0.12; z.n++; const quiet = z.n % 3 ? 1 : 0; if (!quiet) sweep(R, 34); for (const f of lane(R, THR.wide + THR.open * min(1, z.e))) { soft(f, { sk: k, dmg: k === 'fg' ? THR.fire : THR.frost, quiet, ang: 0 }); if (k === 'fg') { f.hot = (f.hot || 0) + 0.12; if (f.hot > 0.7) burn(f, 3); } else { f.cold = (f.cold || 0) + 0.12; f.coldT = 1.6; } } }
      if (out()) return true; if (z.e > z.T || (z.e > THR.least && !g.held?.[k])) { z.st = 'out'; h.act = k; h.t = 1000; ev('thrOff', { k });
        if (k === 'fg' && pk('fg', 'a')) { ev('thrBlast', { x: h.x, y: h.y, face: h.face }); const p = 1 + 1.4 * min(1, z.e / THR.T); let n = 0; for (const f of lane(330, 56)) { n++; hitFoe(f, { sk: 'fg', dmg: p, kind: 'blow', heavy: 1, skill: 1, any: 1, ground: 1, dir: h.face, ang: -10 }); burn(f, 3); } if (n) stop(0.06); } } }
    else { if (h.t > 1260 && next()) return true; if (h.t > 1500) return end(); } return false; };
  // ---------- 大招：选地方 → 举手 → 地上红光 → 光柱落下，之后人想干什么干什么 ----------
  const sky = (dt, ms, t0, mx, my) => { const z = g.sky; z.t += dt; h.gx = 0;
    if (z.st === 'aim') { const v = g.aimV || { x: mx, y: my }; if (abs(v.x) + abs(v.y) > 0.12) z.me = 1; const f = z.me ? null : near1(SKY.rx); /* 没选过地方：自己找前面最近的怪 */ const tx = z.me ? h.x + v.x * SKY.rx : f ? f.x : h.x + h.face * 190; const ty = cl(z.me ? h.y + v.y * 80 * HY : f ? f.y : h.y, 14, YM - 6); z.x += (tx - z.x) * min(1, dt * 13); z.y += (ty - z.y) * min(1, dt * 13); if (abs(z.x - h.x) > 24) h.face = sign(z.x - h.x); h.t = min(240, h.t);
      if (z.t > 0.3 && (!g.held?.ult || z.t > SKY.wait)) { z.st = 'up'; h.t = 300; h.inv = max(h.inv, 1.4); g.col = { x: z.x, y: z.y, t: -SKY.land, tk: 0, n: 0, room: g.room, vx: 0, vy: 0, to: null }; ev('skyGo', { x: z.x, y: z.y }); if (pk('ult', 'b')) addSh(25); } }
    else if (h.t > 800) { g.sky = null; return end(); } return false; };
  const light = (q, o) => { const up = PR.ultTime || 0; const a = pk('ult', 'a') ? 35 : 0; for (const b of [0, 1]) area(q.x, q.y, SKY.r, { sk: 'ult', skill: 1, ang: -80, up: up + b * a, ...o }, (f) => (f.k === 'boss') === !!b); };
  // 光柱追谁：先大王，再精英，再附近血最多的。盯住一只就不换，除非来了更厉害的；没有怪就停住
  const rank = (f) => (f.k === 'boss' ? 3 : f.elite ? 2 : 1); const prey = (q) => { const ok = (f) => f && !f.dead && !f.thing && f.hp > 0 && f.st !== 'intro' && f.st !== 'dying' && g.foes.includes(f); let best = ok(q.to) ? q.to : null; for (const f of g.foes) if (ok(f) && f !== best && (rank(f) > 1 || hypot(f.x - q.x, (f.y - q.y) * 2) < CHASE.near) && (!best || rank(f) > rank(best) || (best !== q.to && rank(f) === rank(best) && f.hp > best.hp))) best = f; q.to = best; return best; };
  const chase = (q, dt) => { const f = q.t < SKY.on ? prey(q) : null; const wish = (d, v) => (f && abs(d) > 5 ? sign(d) * v * min(1, abs(d) / 50) : 0); const k = min(1, dt * CHASE.soft); q.vx += (wish(f ? f.x - q.x : 0, CHASE.vx) - q.vx) * k; q.vy += (wish(f ? f.y - q.y : 0, CHASE.vy) - q.vy) * k; q.x += q.vx * dt; q.y = cl(q.y + q.vy * dt, 14, YM - 6); };
  const column = (dt) => { const q = g.col; if (q.room !== g.room) { g.col = null; return; } const t0 = q.t; q.t += dt; if (q.t > 0.35) chase(q, dt); const { x, y } = q; if (t0 < 0 && q.t >= 0) { ev('skyHit', { x, y }); light(q, { dmg: SKY.hit, kind: 'launch', vz: 300, heavy: 1 }); bust(x, y, SKY.r, 1); stop(0.1); q.tk = 0.42; } if (q.t > 0.2 && q.t < SKY.on) { q.tk -= dt; if (q.tk <= 0) { q.tk = 0.3; q.n++; light(q, { dmg: SKY.tick, kind: 'light', quiet: 1 }); bust(x, y, SKY.r, 1); /* 光柱追到哪儿，哪儿的罐子就碎 */ } } if (t0 < SKY.on && q.t >= SKY.on) ev('skyEnd', { x, y }); if (q.t > SKY.on + 1.4) g.col = null; };
  // 沾了寒气的怪走得慢、出手慢，冷够了冻住；大王只冻一小会儿，之后好几秒不再被冻
  const cold = (f, dt) => { if (f.noIce > 0) f.noIce -= dt; if (f.hot) f.hot = max(0, f.hot - dt * 0.3); if (!(f.coldT > 0) || f.dead) { if (f.cold) f.cold = max(0, f.cold - dt); f.px = null; return; } f.coldT -= dt; const boss = f.k === 'boss'; if (f.px != null) { if (f.st === 'move') f.x = mix(f.x, f.px, 1 - THR.chill); if (f.st === 'atk' && f.t > f.pt) f.t = mix(f.t, f.pt, 0.4); } f.px = f.x; f.pt = f.t; if (f.st === 'ice' || f.noIce > 0) return;
    if (!boss && f.cold > (pk('ig', 'a') ? THR.quick : THR.cold)) { f.cold = f.coldT = 0; freeze(f, THR.ice + (up5('ig') ? 1 : 0) + (PR.iceLong || 0)); } else if (boss && f.cold > THR.bossCold && ['move', 'hurt', 'atk'].includes(f.st)) { f.cold = f.coldT = 0; setF(f, 'ice', 'hurt', 60); f.iceT = THR.bossIce; f.noIce = THR.bossIce + THR.bossFree; f.vx = 0; f.broke = 0; if (g.trial) { f.ax = null; g.zones = g.zones.filter((z) => !(z.t < z.at)); } /* 影子抬手抬到一半被冻住：这一下不算了 */ ev('freeze', { x: f.x, y: f.y }); } };
  // ---------- 破防：三连重射打中以后，这只怪挨什么都更疼（core.js 的 hitFoe 乘 f.crkUp）。n 第几枪：1、2 是淡淡的骷髅，3 才完整；完整的时候前两枪不会把它变弱 ----------
  const crack = (f, n, long) => { if (!f || f.dead || f.thing || f.hp <= 0) return; const full = n >= 3; const was = f.crkT > 0 ? f.crk : 0; if (was >= 3 && !full) return; f.crk = max(was, min(3, n)); f.crkM = f.crkT = max(f.crkT || 0, full && long ? CRK.long : CRK.t[f.crk]); f.crkUp = 1 + CRK.up[f.crk] / 100; ev('crk', { f, n: f.crk, was }); };
  const crackAll = (x, y, n, long, no) => { for (const f of g.foes) if (f !== no && abs(f.x - x) < CRK.r + f.w * 0.5 && abs(f.y - y) / HY < CRK.r * 0.62 && f.z < 200) crack(f, n, long); };
  const crkStep = (f, dt) => { if (!(f.crkT > 0)) return; f.crkT -= dt; if (f.crkT <= 0 || f.dead) { f.crk = f.crkT = 0; f.crkUp = 1; } };
  const T = (tick) => ({ inv: 0, tick }); const one = T(thr);
  const FIRM = new Set(['s6', 's8', 's8w', 'fg', 'ig', 'fgw', 'igw', 'sky']); // 端着重家伙站着不动，躲不开：和剑客蓄力一样打不断，也少疼一点
  return { ...old, firm: (a) => (FIRM.has(a) ? STAND.take : 0), s6: T(s6), s8: T(s8), s8w: T(s8), crack, crackAll, fg: one, ig: one, fgw: one, igw: one, sky: T(sky),
    start(k) { if (k === 'sky') { g.sky = { st: 'aim', t: 0, x: h.x + h.face * 40, y: h.y }; g.aimV = null; h.act = 'sky'; h.t = 0; h.gx = 0; h.inv = max(h.inv, 1); ev('skyAim'); return; } if (k === 's6') g.lz = { st: 'in', q: 0, ct: 0 }; else if (k === 's8') g.gt = { st: 'in', e: 0, nx: 0, i: 0, ph: 0.1, T: GAT.T + (pk(k, 'a') ? 0.5 : 0), R: (pk(k, 'b') ? GAT.far : GAT.reach) * WT.reach }; else if (k === 'fg' || k === 'ig') { const mx = g.input.mx; if (abs(mx) > 0.25) h.face = sign(mx); else if (!near1(THR.reach) && lane(THR.reach, 40, -h.face).length) h.face = -h.face; /* 前面没有、身后有：转过去喷 */ g.th = { k, st: 'in', e: 0, tk: 0.1, n: 0, ph: 0.1, T: THR.T + (k === 'fg' && up5(k) ? 0.8 : 0) }; } else return old.start(k); h.gx = 0; ev('draw3', { a: k }); },
    // 每一帧都走一下。还没放出去就被打断的：技能 2 秒后能再用，大招的气还给孩子
    tidy() { old.tidy(); const a = h.act; const dt = g.dt || 0; if (g.lz && a !== 's6') { if (g.lz.st !== 'fire') g.cd.s6 = min(g.cd.s6, 2); g.lz = null; } if (g.gt && a !== 's8' && a !== 's8w') { if (g.gt.st === 'on') ev('gatOff'); g.gt = null; } if (g.th && !/^[fi]gw?$/.test(a)) { if (g.th.st === 'on') ev('thrOff', { k: g.th.k }); g.th = null; } if (g.sky && a !== 'sky') { if (g.sky.st === 'aim') g.gauge = 100; g.sky = null; } if (g.col) column(dt); shellStep(dt); for (const f of g.foes) { cold(f, dt); crkStep(f, dt); } },
  };
}
