// ⚠️ 自动生成：从 public/js 复制过来，不要在这里改。改 public/js 里的原文件，再运行 scripts/sync-core.sh
// 冰火双角兽自己的打法（12-31 样片）。只算数，Node 里能跑；画面在 boss-twin-view.js，姿势时间表在 boss-twin-pose.js（毫秒从那边的 HIT / RAM 来）
//   只属于它的玩法「看它哪只角亮」：它跳到一头，地上一半雪花一半火苗；它低下头，亮哪只角，孩子就站到另一样上（亮冰角站火苗，亮火角站雪花），等它冲过来
//   站对了：冰碰火「嘭」一大团白汽，它晕了（破绽，伤害两倍）；普通一次就晕，勇士要连着对两次，王者冲到半路停下来换一只角
//   站错了：被顶飞，它接着打。算哪边看撞上那一刻；普通、勇士踩着中间那条线也算对。低着头、冲着的时候打它照样掉血。血和伤害的表都没动
import { YM, HY } from './deep.js';
import { HIT, RAM } from './boss-twin-pose.js';
export const WB = { dash: { ...HIT.dash, far: 1 }, beam: { ...HIT.beam, far: 1 }, roots: { ...HIT.roots, hit: HIT.roots.hit[0], beats: HIT.roots.hit, near: 1, far: 1 }, waves: { ...HIT.waves, hit: HIT.waves.hit[0], beats: HIT.waves.hit, far: 1 }, rain: { ...HIT.rain, hit: HIT.rain.hit[0], beats: HIT.rain.hit, far: 1 }, leap: { ...HIT.leap, far: 1 }, spin: { ...HIT.spin, near: 1 } };
export const WR = { off: 270, hit: 104, v: 640, line: 34, stand: 90, weak: [6.4, 6, 5.6], getup: 1800, cd: 14, late: 22, run: 225, slow: 750, pre: 100, rest: [1, 0.3, 0.3] }; // 跳到离中间那条线多远（再远，手机上就看不全亮着的角和要站的地方）、离多近算撞上、冲多快、中间那条线两边多宽都算对、站到过了线多远最稳、晕几秒、爬起来多久、隔几秒来一回、没站对的隔久一点、按孩子一秒跑多远留时间、另外多留多少毫秒、王者换角前先冲多远、两样平常招之间歇多久（几倍）
export const other = (k) => (k === 'ice' ? 'fire' : 'ice');
export function makeTwin({ g, h, R, ev, cl, setF, hurtMe, pickOf, slow, stop }) {
  const { min, max, abs, sign, hypot } = Math; const lim = () => { const [a, b] = g.lock || [0, g.D.w]; return [a + 66, b - 66]; }; const hard = () => g.diff > 1; const RM = 'ram';
  const busy = () => !!h.act && !/^(a\d|r\d|w\d|k\d|hurt|dodge|back|jump|land|float|down|getup|roll)/.test(h.act); const land = () => g.zones.find((z) => z.k === 'land' && !z.gone);
  const kit = (f) => ['dash', 'beam', 'roots', ...(f.phase > 1 || g.diff > 0 ? ['waves'] : []), ...(f.phase > 1 ? ['rain'] : []), ...(f.phase > 2 ? ['leap', 'spin'] : [])];
  const fade = (z = land()) => { if (z) { z.gone = 1; z.t = 0; z.tell = ''; } };
  // ---------- 亮角、冲 ----------
  const nx = (f, jp) => { f.jp = jp; f.t = 0; };
  const sideX = (z, k) => (z.left === k ? -1 : 1); // 雪花（或者火苗）在中间那条线的左边还是右边
  const need = (z) => z.x + sideX(z, z.tell) * WR.stand; const right = (z) => (h.x - z.x) * sideX(z, z.tell) > (hard() ? -8 : -WR.line);
  const walk = () => { const z = land(); if (!z?.tell) return 0; return (max(0, (need(z) - h.x) * sideX(z, z.tell)) / WR.run) * 1000 + WR.slow; }; // 从现在站的地方跑过去要多久
  const ends = () => { const [a, b] = g.lock || [0, g.D.w]; const m = (a + b) / 2; return [max(a + 126, m - WR.off), min(b - 126, m + WR.off)]; };
  const ram = (f) => { fade(); setF(f, RM, 'charge'); f.trn = 0; f.z = 0; f.horn = ''; f.ok2 = 0; f.w0 = null; f.wb = false; f.bz = 0; f.sw = 0; f.hitR = 0; const [a, b] = ends(); hopTo(f, f.x < (a + b) / 2 ? a : b, 0); };
  const hopTo = (f, x, again) => { if (abs(x - f.x) < 30) { f.face = x < (ends()[0] + ends()[1]) / 2 ? 1 : -1; mark(f); return; } nx(f, 'hop'); f.x0 = f.x; f.y0 = f.y; f.x1 = x; f.agn = again; if (x !== f.x) f.face = x > f.x ? 1 : -1; ev('kit', { k: 'crouch', x: f.x, y: f.y }); };
  const mark = (f) => { nx(f, 'mark'); f.y = cl(f.y, 40, YM - 36); };
  const light = (f, k) => { const z = land(); if (!z) return; f.horn = k; z.tell = other(k); f.hitR = 0; f.w0 = null; f.wb = false; f.bz = 0; };
  const lit = (f, k) => { light(f, k); nx(f, `lit${k}`); f.litT = max(RAM.lit, walk()); ev('kit', { k: 'lit', x: f.x, y: f.y, horn: k, to: other(k) }); };
  /* 孩子正放着走不开的招：先等着（一招最多 4 秒，端着狙击枪 9 秒），放完把倒计时拨回去，留够跑过去的时间。
     一次亮角只等头 4 秒里开始放的招，按真的时间算（大招定格、慢动作也算进去）；后面再放的不等了，不然一招接一招，它会站着等半分钟（12-31） */
  const wait = (f, dt, T) => { const b = busy(); if (b && !f.wb) { f.hang = 0; if (f.w0 == null) f.w0 = g.T0; f.wk = g.T0 - f.w0 < 4; } f.wb = b; if (b && f.wk && (f.hang += dt) < (h.act === 'sn' ? 9 : 4)) { f.t = min(f.t, T * 0.45); f.bz = 1; } else if (f.bz && !b) { f.bz = 0; f.t = min(f.t, max(0, T - walk())); } };
  const dizzy = (f) => { f.jp = ''; f.horn = ''; f.z = 0; setF(f, 'weak', 'weak'); f.weakT = WR.weak[g.diff]; f.flop = 1; g.s.breaks++; slow(0.5); fade(); ev('bossBreak', { x: f.x, y: f.y }); };
  const stepRam = (f, dt, ms, t0) => { f.t += ms; const jp = f.jp; const z = land(); const [la, lb] = lim(); const past = (t) => t0 < t && f.t >= t;
    if (jp === 'hop') { const H = HIT.leap; const u = cl((f.t - H.up) / (H.hit - H.up), 0, 1); f.x = f.x0 + (f.x1 - f.x0) * u; f.y = f.y0 + (50 * HY - f.y0) * u; f.z = 4 * 66 * u * (1 - u); if (past(H.up)) ev('kit', { k: 'jump', x: f.x, y: f.y }); if (past(H.hit)) { f.z = 0; ev('kit', { k: 'touch', x: f.x, y: f.y }); } if (f.t > H.hit + 420) { f.face = f.x < (ends()[0] + ends()[1]) / 2 ? 1 : -1; if (f.agn && z) lit(f, other(f.last9)); else mark(f); } return; }
    if (jp === 'mark') { if (past(300)) { const [a, b] = lim(); g.zones.push({ k: 'land', own: 1, good: 1, x: (a + b) / 2, y: 58 * HY, r: 0, t: 0, a: a - 40, b: b + 40, left: R() < 0.5 ? 'ice' : 'fire', tell: '' }); ev('kit', { k: 'land', x: f.x, y: f.y }); } if (f.t > RAM.mark) lit(f, R() < 0.5 ? 'ice' : 'fire'); return; }
    if (jp[0] === 'l') { wait(f, dt, f.litT); if (f.t > f.litT) { f.run0 = f.x; nx(f, `run${f.horn}`); f.last9 = f.horn; f.sw = hard() && !f.sw ? 1 : f.sw; ev('kit', { k: 'go', x: f.x, y: f.y, face: f.face }); } return; }
    if (jp[0] === 'r') { const a9 = f.gal || 0; const q = f.t % 300; f.gal = q > 130 ? 1 : 0; f.z = f.gal ? 20 * Math.sin((Math.PI * (q - 130)) / 170) : 0; if (a9 && !f.gal) ev('kit', { k: 'gallop', x: f.x - f.face * 30, y: f.y });
      if (f.sw === 1) { const stopAt = max(0, min(WR.pre, (h.x - f.run0) * f.face - WR.hit - 24)); const x = f.run0 + f.face * stopAt; f.x += f.face * WR.v * dt; if ((f.x - x) * f.face >= 0) { f.x = x; f.z = 0; f.sw = 2; f.gal = 0; nx(f, 'swap'); f.swT = RAM.swap; ev('kit', { k: 'brake', x: f.x + f.face * 50, y: f.y }); } return; }
      f.x += f.face * WR.v * dt; if (!f.hitR && h.hp > 0 && (h.x - f.x) * f.face < WR.hit) { f.hitR = 1; if (z && right(z)) { f.ok2++; f.z = 0; f.gal = 0; stop(0.09); ev('kit', { k: 'poof', x: f.x, y: f.y, face: f.face }); if (g.diff === 1 && f.ok2 < 2) { f.horn = ''; z.tell = ''; nx(f, 'cough'); ev('kit', { k: 'again' }); } else dizzy(f); return; } if (hurtMe(hard() ? 16 : 14, f.face, 1, 'ram')) ev('kit', { k: 'wrong', x: h.x, y: h.y }); else ev('kit', { k: 'wrong', x: h.x, y: h.y, soft: 1 }); f.miss = 1; }
      if (f.x < la + 60 || f.x > lb - 60) { f.x = cl(f.x, la + 60, lb - 60); f.horn = ''; f.z = 0; f.gal = 0; if (z) z.tell = ''; nx(f, 'skid'); ev('kit', { k: 'skid', x: f.x + f.face * 40, y: f.y }); } return; }
    if (jp === 'swap') { if (past(560)) { light(f, other(f.horn)); f.swT = max(RAM.swap, 560 + walk()); ev('kit', { k: 'swap', x: f.x, y: f.y, horn: f.horn, to: other(f.horn) }); } if (f.t > 560) wait(f, dt, f.swT); if (f.t > f.swT) { nx(f, `run${f.horn}`); ev('kit', { k: 'go', x: f.x, y: f.y, face: f.face }); } return; }
    if (jp === 'cough') { if (f.t > RAM.cough) { const [a, b] = ends(); hopTo(f, abs(f.x - a) > abs(f.x - b) ? a : b, 1); if (f.jp === 'mark') lit(f, other(f.last9)); } return; }
    if (jp === 'skid') { if (f.t > RAM.skid) { f.jp = ''; f.jcd = WR.late; f.lost = 1; fade(); if (f.madN) { rage(f); return; } setF(f, 'move', ''); f.cd = 0.5; } } };
  const clear = () => { const z = land(); g.zones = z ? [z] : []; fade(z); };
  const phase = (f) => { if (f.dead) return; const r = f.hp / f.max; if (f.phase === 1 && r < 0.6) mad(f, 2); else if (f.phase === 2 && r < 0.3) mad(f, 3); else if (f.phase === 1 && r < 0.84 && !f.ult) { f.ult = 1; f.want = RM; } };
  const mad = (f, n) => { f.phase = n; if (f.st === RM) { f.madN = n; return; } if (f.st === 'weak') { f.madN = n; if (g.diff > 1) f.weakT = min(f.weakT, max(0.12, 1.1 - f.t / 1000)); return; /* 露着破绽：先记着，爬起来再生气；只有王者会把破绽收短（看 boss-mist.js） */ } rage(f); }; // 正亮着角、冲着：冲完再生气
  const rage = (f) => { setF(f, 'trans', 'mad'); f.want = ''; f.jcd = f.lost ? 14 : 5; f.lost = 0; f.madN = 0; f.broke = 0; f.z = 0; f.tough = 0; f.flop = 0; f.jp = ''; f.horn = ''; f.x0 = null; clear(); slow(0.3, 0.4); };
  // ---------- 平常的七招 ----------
  const fall = (x, y, r, t, at, dmg, fx, n = 0) => { const [la, lb] = g.lock; g.zones.push({ art: 1, k: 'root', x: cl(x, la + 26, lb - 26), y: cl(y, 8, YM - 2), r, t: -t, at, dmg, fx, n }); };
  const tell = (f, k) => { const [la, lb] = g.lock; const T = ((HIT[k].hit[0] || HIT[k].hit) - HIT[k].warn) / 1000;
    if (k === 'leap') { f.x0 = f.x; f.y0 = f.y; f.ax = cl(f.x + cl(h.x - f.x, -430, 430), la + 60, lb - 60); f.ay = cl(h.y, 22, YM - 12); g.zones.push({ k: 'mark', x: f.ax, y: f.ay, r: 124, t: 0, at: T }); }
    if (k === 'dash') { f.x0 = f.x; f.y = cl(f.y + cl(h.y - f.y, -30, 30), 20, YM - 12); f.ax = cl(f.x + f.face * 480, la + 60, lb - 60); f.hitD = 0; g.zones.push({ k: 'lane', x: f.x, y: f.y, dir: f.face, len: abs(f.ax - f.x) + 60, r: 30, t: 0, at: T }); }
    if (k === 'roots') HIT.roots.hit.forEach((b, i) => { const x = f.x + f.face * (150 + i * 128); if (x > la + 10 && x < lb - 10) fall(x, f.y + (h.y - f.y) * min(1, (i + 1) / 2) + (i % 2 ? 9 : -7), 56, 0, (b - HIT.roots.warn) / 1000, 12, 'pillar', i); });
    if (k === 'beam') { const n = f.phase > 2 ? 2 : 1; for (let i = 0; i < n; i++) g.zones.push({ art: 1, k: 'beam', x: f.x + f.face * 80, y: cl(i ? h.y + (h.y > 50 * HY ? -44 : 44) : h.y, 10, YM - 6), dir: f.face, len: 900, r: 19, t: 0, at: T + i * 0.12, life: 0.66, dmg: hard() ? 15 : 14, c: f.B.c, n: i, fo: f.id }); }
    if (k === 'waves') f.wy = [cl(h.y, 12, YM - 8), 0]; if (k === 'spin') g.zones.push({ k: 'mark', x: f.x, y: f.y, r: 140, t: 0, at: T }); };
  const beat = (f, k, i) => { const [la, lb] = g.lock; const p = f.phase;
    if (k === 'roots') { if (!i) ev('kit', { k: 'punch', x: f.x + f.face * 80, y: f.y }); }
    else if (k === 'waves') { const y = i ? cl(h.y, 12, YM - 8) : f.wy[0]; ev('kit', { k: 'claw', x: f.x + f.face * 80, y: f.y }); g.zones.push({ k: 'wave', own: 1, x: f.x + f.face * 120, y, vx: f.face * 430, r: 0, t: 0, n: i }); }
    else if (k === 'rain') { ev('kit', { k: 'howl', x: f.x + f.face * 30, y: f.y }); const n = p > 2 ? 5 : 4; for (let j = 0; j < n; j++) fall(j ? la + 60 + R() * (lb - la - 120) : h.x + (R() - 0.5) * 40, j ? 12 + R() * (YM - 18) : h.y, 46, j * 0.1, 0.95, 11, (i + j) % 2 ? 'fire2' : 'ice2', j); }
    else if (k === 'leap') { ev('kit', { k: 'slam', x: f.ax, y: f.ay }); if (hypot(h.x - f.ax, (h.y - f.ay) * 1.8) < 130 && h.z < 40) hurtMe(hard() ? 16 : 14, sign(h.x - f.x) || 1, 1, k); g.zones.push({ k: 'ring', x: f.ax, y: f.ay, r: 40, vr: 330, t: 0, at: 0, life: 1.1, dmg: hard() ? 9 : 7 }); }
    else if (k === 'beam') ev('kit', { k: 'beam', x: f.x, y: f.y }); else if (k === 'spin') ev('kit', { k: 'spin', x: f.x, y: f.y }); };
  const stepWaves = (dt) => { for (const z of g.zones) if (z.k === 'wave' && !z.gone) { z.x += z.vx * dt; if (!z.did && h.hp > 0 && abs(h.x - z.x) < 34 && abs(h.y - z.y) < 22 && h.z < 46) { if (h.inv <= 0) z.did = 1; hurtMe(12, sign(z.vx), 0, 'wave'); } if (z.t > 1.7) { z.gone = 1; z.t = 0; } } };
  const step = (f, dt, ms, t0) => { const fast = (f.phase === 3 ? 1.22 : f.phase === 2 ? 1.1 : 1) * (g.lvl < 3 ? 0.92 : 1); f.jcd = max(0, (f.jcd ?? 8) - dt); f.mv = 0; const [la, lb] = g.lock || [0, g.D.w]; const dx = h.x - f.x; stepWaves(dt);
    if (f.st === RM) return stepRam(f, dt, ms, t0); if (f.jp) { f.jp = ''; f.horn = ''; f.z = 0; f.gal = 0; fade(); } f.t += ms * (f.st === 'atk' ? fast : 1); const past = (t) => t0 < t && f.t >= t;
    if (f.st === 'intro') { if (past(1100)) ev('kit', { k: 'wake', x: f.x, y: f.y }); if (past(2900)) ev('kit', { k: 'mad', x: f.x, y: f.y }); if (f.t > 3740) { setF(f, 'move', ''); f.cd = 0.8; g.st = 'fight'; ev('bossGo'); } return; } if (f.st === 'dying') return;
    if (f.st === 'trans') { if (f.act === 'mad') { if (past(1000)) { ev('kit', { k: 'mad', x: f.x, y: f.y }); ev('phase', { n: f.phase, x: f.x, y: f.y }); if (abs(dx) < 230 && h.act !== 'ult' && h.act !== 'cradle') { h.vx = sign(dx || -1) * 300; h.act = 'hurt'; h.t = 0; h.inv = 0.8; h.st = ''; h.z = 0; h.vz = 0; } } if (f.t > 2140) { setF(f, 'move', ''); f.cd = 0.3; } } else { if (past(120)) ev('kit', { k: 'pat', x: f.x, y: f.y }); if (past(1200)) ev('kit', { k: 'clear', x: f.x, y: f.y }); if (f.t > WR.getup) { f.flop = 0; if (f.madN) { rage(f); return; } f.jcd = WR.cd; setF(f, 'move', ''); f.cd = 0.5; } } return; }
    if (f.st === 'hurt') { if (f.t > 880) setF(f, 'move', ''); return; } if (f.st === 'weak') { f.weakT -= dt; if (f.weakT <= 0) setF(f, 'trans', 'getup'); return; }
    if (f.st === 'atk') { const A = f.atk; const k = f.act; const seg = (a, b) => cl((f.t - a) / (b - a), 0, 1) - cl((t0 - a) / (b - a), 0, 1); if (past(HIT[k].warn)) { if (k !== 'rain') ev('warn', { x: f.x, y: f.y, z: 210, f, big: 1 }); tell(f, k); }
      if (k === 'leap' && f.x0 != null) { const { up, hit } = HIT.leap; const s = seg(up, hit); f.x += (f.ax - f.x0) * s; f.y += (f.ay - f.y0) * s; const u = cl((f.t - up) / (hit - up), 0, 1); f.z = u < 1 ? 4 * 66 * u * (1 - u) : 0; if (past(up)) ev('kit', { k: 'jump', x: f.x, y: f.y }); }
      if (k === 'dash' && f.x0 != null) { const [ra, rb] = HIT.dash.run; f.x += (f.ax - f.x0) * seg(ra, rb); const q = (f.t - ra) % 300; f.z = f.t > ra && f.t < rb && q > 130 ? 20 * Math.sin((Math.PI * (q - 130)) / 170) : 0; if (f.t > ra && f.t < rb && !f.hitD && abs(h.x - f.x) < 78 && abs(h.y - f.y) < 30 && h.z < 60) { if (h.inv <= 0) f.hitD = 1; hurtMe(hard() ? 15 : 13, f.face, 1, 'dash'); } if (past(ra)) ev('kit', { k: 'go', x: f.x, y: f.y, face: f.face }); if (past(rb)) { f.z = 0; ev('kit', { k: 'skid', x: f.x + f.face * 60, y: f.y }); } }
      if (k === 'spin' && f.t > HIT.spin.hit && f.t < HIT.spin.stop) { f.x = cl(f.x + (sign(dx) || 1) * 95 * dt * fast, la + 60, lb - 60); f.y = cl(f.y + cl(h.y - f.y, -1, 1) * 38 * dt, 20, YM - 12); f.spT = (f.spT || 0) - dt; if (f.spT <= 0) { f.spT = 0.3; ev('kit', { k: 'whirl', x: f.x, y: f.y }); if (hypot(dx, (h.y - f.y) * 1.8) < 148 && h.z < 100) hurtMe(9, sign(dx) || 1, 0, 'spin'); } }
      if (k === 'beam' && f.t > HIT.beam.hit && f.t < HIT.beam.end) f.x = cl(f.x - f.face * 14 * dt, la + 60, lb - 60);
      if (A.beats) A.beats.forEach((b, i) => { if (past(b)) beat(f, k, i); }); else if (past(A.hit) && k !== 'dash') beat(f, k, 0);
      if (f.t >= A.d) { f.x0 = null; f.z = 0; f.hitD = 0; f.spT = 0; setF(f, 'move', ''); f.wkT = 0; f.fid = f.phase < 3 && !f.want && R() < 0.3 * WR.rest[g.diff] ? 1 : 0; f.fidT = 2.3; f.cd = ({ 1: 1.3, 2: 0.95, 3: 0.65 })[f.phase] * (g.lvl < 6 ? 1.25 : g.diff ? 0.85 : 1) * WR.rest[g.diff] + R() * 0.5 * WR.rest[g.diff] + (f.fid ? 0.8 : 0); } return; }
    // 走动：孩子绕到身后，它要先转身
    f.cd -= dt; if (h.hp <= 0) return; const to = dx > 0 ? 1 : -1; if (f.trn > 0) { f.trn -= dt; if (f.trn <= 0) f.trn = 0; return; } if (abs(dx) > 24 && to !== f.face) { f.face = to; f.trn = 0.26; return; }
    if (f.want === RM && f.cd < 0.6) { f.want = ''; ram(f); return; }
    if (f.nextK || f.cd <= 0) { if (f.jcd <= 0 && !f.nextK && (f.phase > 1 || f.ult)) { ram(f); return; } const l = kit(f); const far = abs(dx); const fit = l.filter((k) => (far < 210 ? WB[k].near || R() < 0.4 : WB[k].far)); let k = pickOf(fit.length ? fit : l); if (k === f.lastK) k = pickOf(l); if (f.nextK) { k = f.nextK; f.nextK = ''; if (k === RM) { ram(f); return; } } f.lastK = k; setF(f, 'atk', k); f.atk = WB[k]; f.broke = 0; f.x0 = null; f.ax = f.x; return; }
    const ty = h.y - f.y; if (f.fid) { f.fidT -= dt; if (f.fidT <= 0) f.fid = 0; return; } f.wkT = max(0, (f.wkT || 0) - dt); if (f.wkT <= 0 && (abs(dx) > 170 || abs(ty) > 26)) f.wkT = 0.8; if (f.wkT > 0) { const v = 116 * min(1.15, fast) * dt; const gx = abs(dx) > 112 ? to * v : 0; const gy = abs(ty) > 4 ? sign(ty) * min(abs(ty), (gx ? 38 : 50) * dt) : 0; if (!gx && !gy) f.wkT = 0; f.x = cl(f.x + gx, la + 60, lb - 60); f.y = cl(f.y + gy, min(f.y, 34), YM - 12); f.mv = hypot(gx, gy); } };
  // 给假人用：站到对的那一半；已经站对了就朝它打
  g.lure = () => { const f = g.boss; const z = land(); if (f?.st !== RM || !z?.tell || !/^lit|^run|swap/.test(f.jp) || f.hitR) return null; const x = need(z); return { x, y: 58 * HY, hit: abs(h.x - x) < 30 ? sign(f.x - h.x) : 0 }; };
  return { step, phase };
}
