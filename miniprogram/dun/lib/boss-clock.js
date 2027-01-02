// ⚠️ 自动生成：从 public/js 复制过来，不要在这里改。改 public/js 里的原文件，再运行 scripts/sync-core.sh
// 停摆钟匠自己的打法（12-31）。只算数，Node 里能跑；画面在 boss-clock-view.js，姿势时间表在 boss-clock-pose.js（毫秒从那边的 HIT / DIAL 来）
//   只属于它的玩法「跟着指针走」：它拍地亮出一个大钟面，指针慢慢扫；走在指针后面跟满一圈（钟面边上的金点一颗颗亮），发条就嘣地断掉，它停住不动（破绽，伤害两倍）
//   普通：慢慢转；勇士：半路停一下再走；王者：停一下，指针发抖，倒着转。被指针扫到：掉一点血、退一步，亮了的金点不丢。身子一直能打；到时间没跟满，钟面自己淡掉，亮过的留一半给下一回。血和伤害的表都没动
import { YM, HY } from './deep.js';
import { HIT, DIAL } from './boss-clock-pose.js'; import { makeSky } from './boss-sky.js';
export const CB = { slam: { ...HIT.slam, near: 1 }, orbs: { ...HIT.orbs, beats: [900, 1130, 1400], far: 1, near: 1 }, beam: { ...HIT.beam, far: 1 }, pools: { ...HIT.pools, far: 1, near: 1 }, spin: { ...HIT.spin, near: 1 } };
export const CR = { R: 214, walk: 138, sq: 0.317 * HY, v: [58, 68, 76], need: [350, 350, 410], half: 185, stop: [0, 900, 1300], win: [165, 130, 110], ready: 800, max: [17, 16, 16], hit: 12, edge: [252, 172], cy: YM / 2, rest: [1, 0.3, 0.3], weak: [8.5, 8, 7.5] }; // 钟面半径、人绕着走的半径、压扁多少、一秒转几度、要跟几度、跟到几度停一下、停多久、离指针多少度以内算跟着、亮了钟面多久指针才动、最多几秒、扫到掉多少、离左墙、右墙至少多远（左边多留一截：绕到左前方时脚下别被摇杆挡住）、钟面正中在哪一排；weak 是露破绽几秒（普通、勇士、王者，想调难度改这一处）
export function makeClock(ctx) {
  const { g, h, R, ev, cl, hurtMe, stop } = ctx; const { abs, sign, hypot, atan2, cos, sin, min, max, PI } = Math; const RAD = PI / 180; const mod = (a) => ((a % 360) + 360) % 360;
  const at = (q, a, r = CR.walk) => [q.x + cos(a * RAD) * r, q.y + sin(a * RAD) * r * CR.sq]; const polar = (q) => { const dy = (h.y - q.y) / CR.sq; return [atan2(dy, h.x - q.x) / RAD, hypot(h.x - q.x, dy)]; };
  const off = () => { const q = g.dial; if (q && !q.gone) { q.gone = 1; q.gt = 0; } };
  const S = makeSky(ctx, { key: 'dial', B: CB, cd: 15, late: 20, rest: CR.rest, weak: CR.weak, v: 84, hurt: 960, fid: [2.5, 2.15], intro: { ms: 4150, beats: [[800, 'tick'], [1350, 'tick'], [1900, 'steam'], [3200, 'mad']] }, mad: { at: 980, ms: 2020 }, getup: { at: 1400, ms: 1980 }, clean: off,
    kit: (f) => ['slam', 'orbs', 'beam', ...(f.phase > 1 || g.diff > 0 ? ['pools'] : []), ...(f.phase > 2 ? ['spin'] : [])],
    spot: (f) => { const [a, b] = g.lock || [0, g.D.w]; return [cl(f.x, a + CR.edge[0], b - CR.edge[1]), CR.cy]; }, // 大钟面要绕得过一整圈：先走到离墙够远的地方
    start: (f) => { nx(f, 'call'); f.sk = 0; f.stp = 0; f.lit = f.keep || 0; f.keep = 0; S.kitEv('call', f); }, own: (f, dt, ms, t0) => dial(f, dt, t0), tick: (f, dt) => { const q = g.dial; if (q?.gone && (q.gt += dt) > 0.6) g.dial = null; if (q) q.t += dt; },
    tell: (f, k, la, lb) => { const T = (at) => (at - CB[k].warn) / 1000; if (k === 'slam') { f.ax = cl(f.x + f.face * 128, la + 40, lb - 40); g.zones.push({ k: 'mark', x: f.ax, y: f.y, r: 122, t: 0, at: T(HIT.slam.hit) }); } if (k === 'spin') g.zones.push({ k: 'mark', x: f.x, y: f.y, r: 148, t: 0, at: T(HIT.spin.hit), fo: f.id });
      if (k === 'beam') { f.y += cl(h.y - f.y, -24, 24); g.zones.push({ k: 'beam', art: 1, x: f.x + f.face * 40, y: f.y, dir: f.face, len: 900, r: 19, t: 0, at: T(HIT.beam.hit), life: 0.5, dmg: S.hard() ? 14 : 13, c: f.B.c }); } },
    during: (f, k, q) => { if (k === 'spin' && f.t > HIT.spin.hit && f.t < HIT.spin.stop) { f.x = cl(f.x + (sign(q.dx) || 1) * 95 * q.dt * q.fast, q.la + 60, q.lb - 60); f.y += cl(h.y - f.y, -1, 1) * 36 * q.dt; f.spT = (f.spT || 0) - q.dt; if (f.spT <= 0) { f.spT = 0.3; S.kitEv('whirl', f); if (hypot(q.dx, (h.y - f.y) * 1.8) < 150 && h.z < 100) hurtMe(S.hard() ? 9 : 7, sign(q.dx) || 1, 0, 'spin'); } } if (k === 'spin' && q.past(HIT.spin.stop)) S.kitEv('dizzy', f); },
    beat: (f, k, i, la, lb) => { const hard = S.hard(); const p = f.phase;
      if (k === 'slam') { const [x, y] = [f.ax, f.y]; ev('kit', { k: 'slam', x, y }); if (hypot(h.x - x, (h.y - y) * 1.8) < 128 && h.z < 40) hurtMe(hard ? 16 : 14, sign(h.x - x) || 1, 1, 'slam'); g.zones.push({ k: 'ring', x, y, r: 40, vr: 330, t: 0, at: 0, life: 1.1, dmg: hard ? 9 : 7 }); }
      else if (k === 'orbs') { const n = (p > 2 ? [3, 3, 3] : p === 2 ? [2, 3, 2] : [2, 1, 2])[i]; const a0 = atan2((h.y - f.y) * 1.2, h.x - f.x); const d = cos(a0) * f.face > 0 ? a0 : f.face > 0 ? 0 : PI; for (let j = 0; j < n; j++) { const a = d + (j - (n - 1) / 2) * 0.42; g.shots.push({ k: 'orb', art: 1, n: j, x: f.x + f.face * 80, y: f.y, z: 104, drop: 78, vx: cos(a) * 215, vy: sin(a) * 125, t: 0, life: 5, dmg: 9, big: 1 }); } S.kitEv('cog', f, { i }); }
      else if (k === 'beam') S.kitEv('fire', f); else if (k === 'spin') S.kitEv('spin', f);
      else if (k === 'pools') { S.kitEv('stamp', f); const n = p > 2 ? 5 : 3; for (let j = 0; j < n; j++) g.zones.push({ k: 'pool', art: 1, n: j, x: cl(j ? h.x + (R() - 0.5) * 420 : h.x, la + 50, lb - 50), y: j ? 14 + R() * (YM - 24) : h.y, r: 58, t: -j * 0.12, at: 0.85, life: hard ? 3.6 : 3, dmg: 8, c: ['#ffb648', '#d9782a'] }); } },
  }); const { nx } = S;
  // ---------- 大钟面 ----------
  const dial = (f, dt, t0) => { const jp = f.jp; const past = (t) => t0 < t && f.t >= t; const q = g.dial;
    if (jp === 'call') { if (past(DIAL.slap)) { const [ha] = polar(f); g.dial = { x: f.x, y: f.y, a: Math.round(ha + 40), dir: 1, on: 0, sh: 0, t: 0, lit: f.lit, need: CR.need[g.diff], v: CR.v[g.diff] }; S.kitEv('dial', f); } /* 指针亮在孩子前面一点：站着没动就已经在它后面 */ if (f.t > DIAL.call) { nx(f, 'lead'); f.waitT = CR.ready; f.hang = 0; if (q) q.on = 1; } return; }
    if (jp === 'snap') { if (past(DIAL.jolt)) { S.kitEv('snap', f); stop(0.12); off(); } if (f.t > DIAL.jolt + DIAL.sprang + 60) S.open(f, 0.4); return; }
    if (!q) return; const [ha, r] = polar(q); const inside = r > 34 && r < CR.R * 1.04;
    if (jp === 'lead') { f.sk += dt; if (f.waitT > 0) { if (!S.wait(f, dt)) f.waitT -= dt * 1000; return; } const da = q.v * dt; const k0 = Math.floor(q.a / 30); q.a += q.dir * da; if (Math.floor(q.a / 30) !== k0) ev('kit', { k: 'tock', x: q.x, y: q.y }); const bh = mod(q.dir * (q.a - ha)); /* 孩子在指针后面多少度 */ q.bh = bh; q.hot = max(0, (q.hot || 0) - dt); q.ok = inside && bh > 5 && bh < CR.win[g.diff];
      if (inside && h.z < 30 && h.hp > 0 && (bh < da + 7 || bh > 356) && q.hot <= 0 && !S.busy()) { if (h.inv <= 0) { q.hot = 1.4; const [bx] = at(q, q.a - q.dir * 26, r); hurtMe(CR.hit, sign(bx - h.x) || 1, 0, 'hand'); ev('kit', { k: 'swept', x: h.x, y: h.y }); } }
      if (q.ok) { const n0 = Math.floor((f.lit / q.need) * 12); f.lit = min(q.need, f.lit + da); q.lit = f.lit; const n = Math.floor((f.lit / q.need) * 12); if (n > n0) ev('kit', { k: 'lit', x: h.x, y: h.y, n }); if (f.lit >= q.need) { nx(f, 'snap'); q.sh = 2; stop(0.06); return; } }
      if (g.diff && !f.stp && f.lit > CR.half) { f.stp = 1; nx(f, g.diff > 1 ? 'shake' : 'pause'); q.sh = g.diff > 1 ? 1 : 0.35; q.on = g.diff > 1 ? 0 : 1; q.ok = false; S.kitEv(g.diff > 1 ? 'shake' : 'pause', f); return; }
      if (f.sk > CR.max[g.diff]) { f.keep = min(f.lit * 0.5, 170); S.kitEv('fade', f); off(); S.end(f); } return; }
    if (jp === 'pause' || jp === 'shake') { if (f.t < CR.stop[g.diff]) return; q.sh = 0; q.on = 1; if (jp === 'shake') { q.dir = -q.dir; S.kitEv('turn', f); } q.hot = 0.25; nx(f, 'lead'); f.waitT = 0; return; }
  };
  // 给假人、自测用：下一步往钟面上哪儿走（一直走在指针后面五十来度，绕着圈走，不从大王身上穿过去）
  g.lure = () => { const f = g.boss; const q = g.dial; if (f?.st !== 'dial' || !q || q.gone || f.jp === 'snap') return null; const d = f.jp === 'shake' ? -q.dir : q.dir; const [ha, r] = polar(q); if (r > CR.R || r < 60) { const [x, y] = at(q, ha); return { x, y: cl(y, 6, YM) }; } const bh = mod(d * (q.a - ha)); /* 该往回走（指针快扫到了、还在它前面）还是往前跟 */ if (f.jp !== 'shake' && bh > 325 && q.on) return { x: at(q, ha)[0], y: h.y, go: 'dodge' }; const want = 52; const e = bh > 270 ? bh - 360 - want : bh - want; const [x, y] = at(q, ha + d * cl(e, -34, 34)); return { x, y: cl(y, 6, YM) }; };
  return { step: S.step, phase: S.phase };
}
