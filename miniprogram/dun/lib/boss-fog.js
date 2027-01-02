// ⚠️ 自动生成：从 public/js 复制过来，不要在这里改。改 public/js 里的原文件，再运行 scripts/sync-core.sh
// 大雾之王自己的打法（12-31 样片）。只算数，Node 里能跑；画面在 boss-fog-view.js，姿势时间表在 boss-fog-pose.js（毫秒从那边的 HIT / FOG 来）
//   只属于它的玩法「点亮雾灯」：它用披风一裹，大雾盖住整个地方，只看得见它的脸；点亮三盏灯，雾就散了，它睁不开眼（破绽，伤害两倍）
//   普通：走过去碰一下、或者随便打一下就亮；勇士：点到第二盏时它会吹灭一盏；王者：三段血各考一样——长针扫过来要跳、它睁眼时别动、把雾球打回去
//   一段血最多来一轮；一盏也不点，约 8 秒雾就自己散。远处开枪、大招打到灯也算。血和伤害的表都没动
import { YM, HY } from './deep.js';
import { makeMist, movedBy } from './boss-mist.js'; import { HIT, FOG } from './boss-fog-pose.js';
export const FB = { sweep: { ...HIT.sweep, box: [196, 52, 190], near: 1 }, slam: { ...HIT.slam, near: 1 }, roots: { ...HIT.roots, far: 1 }, orbs: { ...HIT.orbs, far: 1 }, dash: { ...HIT.dash, far: 1 }, summon: { ...HIT.summon, far: 1 }, beam: { ...HIT.beam, far: 1 }, rain: { ...HIT.rain, far: 1, near: 1 }, spin: { ...HIT.spin, near: 1 }, pull: { ...HIT.pull, far: 1, near: 1 } };
export const FR = { idle: [8, 8, 8], cap: [26, 26, 30], weak: [7, 6.5, 6], hard: [0.8, 0.6, 0.65], touch: 46, cd: 15, late: 20, rest: [1, 0.3, 0.3], hand: 1.29, ready: [500, 500, 1500], sweep: [650, 1900], shut: 1900, open: 1150, slack: 200, push: 0.16, ball: 215, back: 470, dmg: 12 };
// 几秒一盏也没点就散、一轮最多几秒、破绽几秒、雾里打它只疼几成、普通难度走到多近就点亮、隔几秒来一回、没做成的隔多久、两招之间歇几倍、雾变红到拍下来几秒、雾涌满以后先停多久（王者长一点，看清这一段要做什么）、长针先亮多久 / 扫多久、闭眼几毫秒、睁眼几毫秒、刚睁眼按的不算、推摇杆多久才算动、雾球滚多快 / 打回去多快、玩法里挨一下多疼
export const needle = (t) => { const [a, b] = FR.sweep; const u = Math.max(0, Math.min(1, (t - a) / b)); return -0.55 + (Math.PI + 1.1) * u * u * (3 - 2 * u); }; export const LONG = 400; const FLAT = 0.4; // 长针现在指到哪（从它右手边扫到左手边）、多长、看上去压扁几成：画面和规则用同一份
export function makeFog(ctx) {
  const { g, h, R, ev, cl, strike, hurtMe, spawnAdd, stop } = ctx; const { min, max, abs, sign, hypot, sin, cos, atan2 } = Math;
  const lamps = () => g.lamps || []; const dark = () => lamps().filter((q) => !q.lit); let ex0 = 0; const exam = () => (g.diff > 1 ? ex0 : 0); /* 王者这一轮考哪样：第几段血就考第几样 */
  const near = () => dark().sort((p, q) => abs(p.gx - h.x) - abs(q.gx - h.x))[0]; const root = (o) => g.zones.push({ k: 'root', art: 1, t: 0, ...o });
  const angOf = (f) => { const a = atan2(((h.y - f.y) * 1.04) / FLAT, h.x - f.x); return a < -1.6 ? a + Math.PI * 2 : a; }; // 孩子在长针的哪个方向
  // ---------- 灯 ----------
  const mk = (f) => { const [a, b] = S.lim(); const s = b - f.x > f.x - a ? 1 : -1; g.lamps = [[f.x - 205, 26], [f.x + 205, 22], [f.x + s * 388, 32]].map(([x, y]) => { const q = S.thing(f, { gx: cl(x, a + 60, b - 70), gy: y, lit: 0 }); q.take = (o) => { if (o.kind !== 'burn') light(f, q); return o.kind === 'burn' ? false : { dmg: 0, crit: 0 }; }; return q; }); S.say('lamps', f, { l: g.lamps }); };
  const light = (f, q) => { if (f.dead || q.lit || f.st !== 'fog' || /^(lift|over|out)$/.test(f.jp)) return; q.lit = 1; f.idT = f.balls = 0; f.nLit++; if (f.nLit === 1) f.lt = 0; const left = dark().length; S.say('lit', f, { x: q.gx, y: q.gy, left }); g.foes = g.foes.filter((p) => p !== q);
    if (!left && f.jp === 'blow' && !f.out) { stop(0.07); return; } if (!left && g.diff === 1 && !f.blew && f.lt > 0.5) { f.blew = 1; stop(0.07); S.nx(f, 'blow'); S.say('blow', f); return; } // 勇士：总要吹灭一盏给他看；一招同时打亮三盏的不算
    if (!left) { stop(0.14); g.zones = g.zones.filter((z) => z.fx !== 'hand'); if (g.ball) g.ball = null; g.foes = g.foes.filter((p) => !p.thing); f.hard = 0; S.nx(f, 'over'); S.say('over', f); return; } stop(0.07); f.n = left; g.ball = null; g.foes = g.foes.filter((p) => !p.isBall); S.nx(f, left === 2 ? 'f1' : 'f2'); };
  const blowOut = (f) => { const l = lamps().filter((q) => q.lit); const q = l.sort((p, r) => abs(r.gx - h.x) - abs(p.gx - h.x))[0]; f.out = 1; if (!q) return; q.lit = 0; q.out = 1; g.foes.push(q); S.say('blown', f, { x: q.gx, y: q.gy }); };
  const hand = (f) => { const [a, b] = S.lim(); const x = cl(h.x + (h.vx || 0) * 0.12, a, b); root({ fx: 'hand', x, y: cl(h.y, 14, YM - 8), r: 88, at: FR.hand, dmg: FR.dmg }); f.hands = (f.hands || 0) + 1; S.say('red', f, { x, n: f.hands }); };
  const next = (f) => { S.nx(f, ['seek', 'point', 'shut', 'wait'][exam()]); if (exam() === 2) f.shT = f.idT ? FR.shut : 1300; /* 刚开始、刚点亮一盏：先走一小段它就睁眼 */ if (exam() === 2) S.say('shut', f, { n: f.eyes = (f.eyes || 0) + 1 }); };
  const claw = (x, y, t, at, dmg, r, fx, n) => { const [a, b] = g.lock; root({ fx, n, x: cl(x, a + 26, b - 26), y: cl(y, 8, YM - 2), r, t: -t, at, dmg }); };
  // ---------- 雾球 ----------
  const roll = (f) => { const d = f.face; const q = S.thing(f, { isBall: 1, gx: f.x + d * 84, gy: cl(h.y, 40, YM - 20), w: 40, h: 96, d, v: FR.ball, a: 0 }); q.take = (o) => { if (o.kind === 'burn' || q.back) return false; q.back = 1; stop(0.09); S.say('smack', f, { x: q.gx, y: q.gy }); g.foes = g.foes.filter((p) => p !== q); return { dmg: 0, crit: 0 }; }; g.ball = q; f.balls = (f.balls || 0) + 1; S.say('roll', f); };
  const ballStep = (f, dt) => { const q = g.ball; if (!q) return; const [a, b] = S.lim(); if (q.back) { q.gx -= q.d * FR.back * dt; q.gy += cl(f.y - q.gy, -1, 1) * 80 * dt; q.a -= q.d * 12 * dt; if ((q.gx - f.x) * q.d < 46) { g.ball = null; S.say('bonk', f, { dir: -q.d }); const l = near(); if (l) light(f, l); } return; }
    q.gx += q.d * q.v * dt; q.a += q.d * 5 * dt; if (abs(h.x - q.gx) > 60) q.gy += cl(h.y - q.gy, -1, 1) * 34 * dt; q.gy = cl(q.gy, 24, YM - 12); S.still(q); const bye = (k) => { g.ball = null; g.foes = g.foes.filter((p) => p !== q); S.say(k, f, { x: q.gx, y: q.gy }); };
    // 枪已经在开了、子弹还没飞出去（手炮要四分之一秒多）：雾球先顶在枪口前面等这一下，不把人撞倒。以前手炮按得不晚也打不回去
    const tch = abs(h.x - q.gx) < 34 && abs(h.y - q.gy) < 22 && h.z < 60; if (tch && g.cls === 'gun' && h.face === -q.d && g.wk?.has(h.act) && h.t < g.wk.T.acts[h.act[1] - 1][3][0][0] + 120) { q.gx = h.x - q.d * 33; S.still(q); return; }
    if (tch && h.inv <= 0) { hurtMe(FR.dmg, q.d, 1, 'ball'); bye('popped'); } else if (q.gx < a || q.gx > b) bye('popped'); };
  const D = { key: 'fog', B: FB, cd: FR.cd, late: FR.late, rest: FR.rest, weak: FR.weak, v: 78, back: 44, hurt: 1080, fid: [2.4],
    intro: { ms: 3500, beats: [[1000, 'stir'], [1940, 'hello']] }, mad: { ms: 1950, at: 960 }, getup: { ms: 1760, at: 700 },
    kit: (f) => ['sweep', 'slam', 'roots', 'orbs', ...(f.phase > 1 ? ['dash', 'summon', 'beam'] : g.diff > 0 ? ['dash'] : []), ...(f.phase > 2 ? ['rain', 'spin', 'pull'] : [])],
    can: (f) => f.fogAt !== f.phase, // 一段血最多一轮
    spot: (f) => { const [a, b] = S.lim(); return [cl(f.x, a + 275, b - 285), cl(f.y, 62 * HY, 66 * HY)]; },
    clean: (f) => { f.z = 0; S.drop(); g.lamps = null; g.ball = null; g.zones = g.zones.filter((z) => z.fx !== 'hand'); },
    start: (f) => { g.zones.length = 0; g.shots = g.shots.filter((q) => q.k !== 'orb'); f.fogAt = f.phase; f.ex = ex0 = f.exam || f.phase; f.idT = f.all = f.balls = 0; f.blew = f.out = f.hands = f.eyes = f.nLit = 0; f.hard = 0; S.nx(f, 'lift'); S.say('lift', f); },
    tick: (f) => { if (f.dead) { if (g.lamps || g.ball) { S.drop(); g.lamps = null; g.ball = null; } return; } for (const q of lamps()) S.still(q); if (f.st === 'fog') for (const q of g.foes) if (q.add && !q.dead && q.st === 'move') q.cd = max(q.cd || 0, 0.7); }, // 雾里看不清：它喊来的小怪也不动手
    own: (f, dt, ms, t0) => { const jp = f.jp; const past = (t) => t0 < t && f.t >= t; const ex = exam(); f.lt = (f.lt || 0) + dt; f.hard = /^(lift|over|out)$/.test(jp) ? 0 : FR.hard[g.diff]; ballStep(f, dt); if (f.jp !== jp || f.st !== 'fog') return;
      if (jp === 'lift') { if (f.t > FOG.lift) { S.nx(f, 'wrap'); mk(f); S.say('wrap', f, { ex }); } return; }
      if (jp === 'over') { if (f.t > FOG.over) S.open(f, 0.7); return; }
      if (jp === 'out') { if (f.t > FOG.out + 200) S.end(f); return; }
      if (jp === 'wrap') { if (f.t > FOG.in + FR.ready[g.diff]) next(f); return; }
      if (g.diff === 0) for (const q of dark()) if (abs(h.x - q.gx) < FR.touch && abs(h.y - q.gy) < 26 && h.z < 60) { light(f, q); return; }
      if (jp === 'f1' || jp === 'f2') { if (f.t > FOG.flinch) { if (g.diff === 1 && jp === 'f2' && !f.blew) { f.blew = 1; S.nx(f, 'blow'); S.say('blow', f); } else { next(f); if (g.diff < 2) hand(f); } } return; }
      if (jp === 'blow') { if (past(FOG.blowAt)) { const l = lamps().filter((q) => q.lit).sort((p, r) => abs(r.gx - h.x) - abs(p.gx - h.x))[0]; if (l) S.say('puff', f, { tx: l.gx, ty: l.gy }); } if (past(FOG.blowAt + 420)) blowOut(f); if (f.t > FOG.blow + 260) next(f); return; }
      // 从这里起是孩子自己找灯：一直没点亮就散雾。正放着走不开的招时先等等
      const held = S.wait(f, dt); if (!held) { f.idT += dt; f.all += dt; } const calm = jp === 'seek' || jp === 'shut' || (jp === 'wait' && !g.ball); if (calm && (f.idT > FR.idle[g.diff] * (ex === 2 ? 1.25 : ex ? 1.1 : 1) || f.all > FR.cap[g.diff] || (jp === 'wait' && f.balls > 3))) { S.say('late', f, { none: !f.nLit }); f.hard = 0; S.drop(); g.zones = g.zones.filter((z) => z.fx !== 'hand'); S.nx(f, 'out'); return; }
      if (jp === 'seek') { if (past(3600) && !f.nLit) S.say('hint', f); return; }
      // 王者第一段：它一指，地上一根长针扫过来，跳过去；扫完再去点灯
      if (jp === 'point') { if (held && f.t < 60) { f.t = 0; return; } if (t0 <= 0) { f.nd = 0; S.say('point', f); } const [T0, T1] = FR.sweep; if (f.t > T0 && f.t < T0 + T1) { const a = angOf(f); const n0 = needle(t0); const n1 = needle(f.t); const r = hypot(h.x - f.x, ((h.y - f.y) * 1.04) / FLAT); if (a > n0 - 0.05 && a <= n1 + 0.05 && r > 40 && r < LONG + 12 && h.z < 24 && h.inv <= 0 && !f.nd) { f.nd = 1; hurtMe(FR.dmg, h.x < f.x ? -1 : 1, 1, 'needle'); } } if (f.t > T0 + T1 + 350) { S.nx(f, 'seek2'); } return; }
      if (jp === 'seek2') { if (f.idT > 10 || f.all > FR.cap[2]) { S.nx(f, 'seek'); f.idT = 99; } return; }
      // 王者第二段：闭着眼睛能走，睁开就别动
      if (jp === 'shut') { if (past(f.shT - 420)) S.say('soon', f); if (f.t > f.shT) { S.nx(f, 'open'); f.a0 = h.act; f.mvT = 0; f.got = 0; S.say('open', f, { n: f.eyes }); } return; }
      if (jp === 'open') { if (!f.got && !held && moved(f, dt) && h.hp > 0) { f.got = 1; f.t = min(f.t, 500); hurtMe(FR.dmg, sign(h.x - f.x) || 1, 1, 'eye'); S.say('seen', f, { hx: h.x, hy: h.y }); } if (f.t > FR.open) next(f); return; }
      // 王者第三段：等孩子离它不远不近了，推一个雾球过去；打回去撞在它身上，灯就亮一盏
      if (jp === 'wait') { const d = abs(h.x - f.x); if (abs(h.x - f.x) > 20) f.face = h.x > f.x ? 1 : -1; if (!g.ball && !held && ((f.t > 500 && d > 170 && d < 430) || f.t > 2400)) S.nx(f, 'push'); return; }
      if (jp === 'push') { if (past(470)) roll(f); if (f.t > 900 && !g.ball) { S.nx(f, 'wait'); f.t = 200; } return; } },
    tell: (f, k, la, lb, fast) => { const T = (HIT[k].hit - HIT[k].warn) / 1000 / fast; const mark = (x, y, r, at = T, o = {}) => g.zones.push({ k: 'mark', x, y, r, t: 0, at, ...o }); if (k === 'sweep') mark(cl(f.x + f.face * 122, la + 20, lb - 20), f.y, 118); if (k === 'slam') { f.ax = cl(f.x + f.face * 112, la + 40, lb - 40); mark(f.ax, f.y, 126); } if (k === 'dash') { f.x0 = f.x; f.ax = cl(f.x + f.face * 470, la + 60, lb - 60); g.zones.push({ k: 'lane', x: f.x, y: f.y, dir: f.face, len: abs(f.ax - f.x) + 60, r: 30, t: 0, at: T }); }
      if (k === 'beam') { const n = f.phase > 2 ? 2 : 1; for (let i = 0; i < n; i++) g.zones.push({ k: 'beam', art: 1, x: f.x + f.face * 60, y: cl(i ? h.y + (h.y > 50 * HY ? -44 : 44) : h.y, 10, YM - 6), dir: f.face, len: 900, r: 19, t: 0, at: T + 0.05 + i * 0.35, life: 0.6, dmg: 14 }); } if (k === 'spin') mark(f.x, f.y, 150, T, { fo: f.id }); if (k === 'pull') mark(f.x, f.y, 190, (HIT.pull.end - HIT.pull.warn) / 1000 / fast, { fo: f.id }); },
    during: (f, k, { dt, seg, past, fast, dx, A }) => { if (k === 'dash' && f.x0 != null) { const [p, q] = A.run; f.x += (f.ax - f.x0) * seg(p, q); if (past(p)) S.say('go', f); if (past(q)) S.say('brake', f); if (f.t > p && f.t < q) { if (R() < 0.6) S.say('trail', f); if (!f.hitD && abs(h.x - f.x) < 78 && abs(h.y - f.y) < 32 && h.z < 60) { if (h.inv <= 0) f.hitD = 1; hurtMe(15, f.face, 1, 'dash'); } } }
      if (k === 'spin' && f.t > A.hit && f.t < A.end) { const [a, b] = S.lim(); f.x = cl(f.x + (sign(dx) || 1) * 95 * dt * fast, a, b); f.y = cl(f.y + cl(h.y - f.y, -1, 1) * 40 * dt, 38, YM - 12); f.spT = (f.spT || 0) - dt; if (f.spT <= 0) { f.spT = 0.3; S.say('whirl', f); if (hypot(dx, (h.y - f.y) * 1.8) < 158 && h.z < 100) hurtMe(9, sign(dx) || 1, 0, 'spin'); } }
      if (k === 'pull') { if (f.t > 420 && f.t < A.end) { if (R() < 0.45) S.say('suck', f); if (h.hp > 0 && !/^(dodge|back|ult|cradle|flash|nu)/.test(h.act || '') && abs(dx) > 60) { h.x -= sign(dx) * 150 * dt; h.y += cl(f.y - h.y, -1, 1) * 40 * dt; } } if (past(A.end)) { S.say('burst', f); if (hypot(h.x - f.x, (h.y - f.y) * 1.8) < 190 && h.z < 60) hurtMe(16, sign(h.x - f.x) || 1, 1, 'pull'); } } },
    beat: (f, k) => { const dx = h.x - f.x; const [la, lb] = g.lock; if (k === 'sweep') { S.say('sweep', f); strike(f, FB.sweep.box, 13, 1); }
      else if (k === 'slam') { S.say('slam', f, { x: f.ax }); if (hypot(h.x - f.ax, (h.y - f.y) * 1.8) < 134 && h.z < 40) hurtMe(16, sign(dx) || 1, 1, 'slam'); g.zones.push({ k: 'ring', x: f.ax, y: f.y, r: 40, vr: 330, t: 0, at: 0, life: 1.1, dmg: 9 }); if (f.phase > 2) for (let j = 0; j < 3; j++) claw(h.x + (R() - 0.5) * 260, 14 + R() * (YM - 20), j * 0.12, 0.75, 11, 46, 'claw', j); }
      else if (k === 'roots') { const n = f.phase > 1 ? 9 : 6; const d = sign(dx) || f.face; S.say('claw', f); for (let j = 0; j < n; j++) claw(f.x + d * (112 + j * 78), f.y + (h.y - f.y) * min(1, (j + 1) / 3) + (j % 2 ? 11 : -11), j * 0.1, 0.62, 12, 46, 'claw', j); if (f.phase > 1) claw(h.x, h.y, 0, 0.85, 12, 48, 'claw', 1); }
      else if (k === 'orbs') { const n = f.phase === 3 ? 9 : f.phase === 2 ? 7 : 5; const a0 = atan2((h.y - f.y) * 1.2, dx); S.say('toss', f); for (let j = 0; j < n; j++) { const a = a0 + (j - (n - 1) / 2) * 0.26; g.shots.push({ k: 'orb', art: 1, n: j, x: f.x + f.face * 96, y: f.y, z: 74, vx: cos(a) * 190, vy: sin(a) * 120, t: 0, life: 5, dmg: 9, big: 1 }); } }
      else if (k === 'beam') S.say('beam', f); else if (k === 'summon') { S.say('snap', f); const n = g.foes.filter((q) => q.add && !q.dead).length; if (n < 3) spawnAdd(min(f.phase > 2 ? 3 : 2, 3 - n)); } else if (k === 'pull') S.say('inhale', f);
      else if (k === 'rain') { const n = f.phase === 3 ? 10 : 7; S.say('call', f); for (let j = 0; j < n; j++) { const me = j % 3 === 0; claw(me ? h.x + (R() - 0.5) * 40 : la + 60 + R() * (lb - la - 120), me ? h.y : 12 + R() * (YM - 18), j * 0.17, 0.85, 11, 46, 'star', j); } } } };
  const S = makeMist(ctx, D); const moved = movedBy(g, h, FR);
  // 给假人用：雾变红就走开，长针扫到跟前就跳，睁眼就停，雾球滚到面前就打，别的时候去最近那盏没亮的灯
  g.lure = () => { const f = g.boss; if (f?.st !== 'fog' || /^(lift|over|out)$/.test(f.jp)) return null; const l = near(); if (!l) return null; const z = g.zones.find((q) => q.fx === 'hand' && q.t < q.at && hypot(h.x - q.x, (h.y - q.y) * 1.8) < q.r + 26); if (z) return { x: h.x + ((h.x >= z.x && h.x < g.lock[1] - 160) || h.x < g.lock[0] + 160 ? 160 : -160), y: h.y };
    if (f.jp === 'open') return { x: h.x, y: h.y, go: 'still' }; if (f.jp === 'point') { const a = angOf(f); let w = 0; while (w < 900 && needle(f.t + w) < a) w += 20; return { x: h.x, y: h.y, go: a > needle(f.t) && w < 200 && f.t + w > FR.sweep[0] ? 'jump' : 'still' }; }
    if (exam() === 3) { const q = g.ball; const s = f.face; if (q && !q.back) return abs(q.gx - h.x) < 100 ? { x: h.x, y: q.gy, hit: -s } : { x: max(g.lock[0] + 70, min(g.lock[1] - 70, f.x + s * 250)), y: q.gy }; const x = f.x + (h.x > f.x ? 1 : -1) * 250; return { x: abs(h.x - f.x) > 200 && abs(h.x - f.x) < 330 ? h.x : x, y: 62 * HY }; }
    const s = h.x < l.gx ? -1 : 1; const x = l.gx + s * 60; const ok = abs(h.x - x) < 26 && abs(h.y - l.gy) < 22; return { x, y: l.gy + 6, hit: ok ? -s : 0 }; };
  return { step: S.step, phase: S.phase };
}
