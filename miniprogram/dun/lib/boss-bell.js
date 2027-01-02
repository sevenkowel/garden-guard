// ⚠️ 自动生成：从 public/js 复制过来，不要在这里改。改 public/js 里的原文件，再运行 scripts/sync-core.sh
// 丧钟修女自己的打法（12-31 样片）。只算数，Node 里能跑；画面在 boss-bell-view.js，姿势时间表在 boss-bell-pose.js（毫秒从那边的 HIT / TOLL 来）
//   只属于它的玩法「一二三，木头人」：她背过身拉三下钟绳，这时随便打；第三声响过就别动。她回头谁也没抓到，气得吊在绳子上，大钟掉下来把自己扣住（破绽，伤害两倍）
//   普通：回头一次；勇士：回头两次；王者：回头一次，三声快慢不一样（头巾先飘起来再回头）
//   只有她转过来以后才算「动」：摇杆推着走、又跳又闪、新出的一招。已经挥出去的那一下、飞着的子弹、烧着冻着、被撞开、收招那一小段都不算。血和伤害的表都没动
import { YM, HY } from './deep.js';
import { makeMist, movedBy } from './boss-mist.js'; import { HIT, TOLL } from './boss-bell-pose.js';
export const BB = { orbs: { ...HIT.orbs, far: 1, near: 1 }, beam: { ...HIT.beam, far: 1 }, summon: { ...HIT.summon, far: 1 }, pull: { ...HIT.pull, far: 1 }, rain: { ...HIT.rain, far: 1, near: 1 }, spin: { ...HIT.spin, near: 1 } };
export const BR = { gap: [[1000, 1000, 1000], [860, 860, 860], [760, 1350, 520]], round: [1, 2, 1], tail: [820, 620, 520], look: [1700, 1600, 1600], slack: 160, push: 0.14, weak: [7, 6.5, 6], cd: 15, late: 24, rest: [1, 0.3, 0.3] }; // 三声各隔几毫秒、回头几次、第三声以后头巾飘多久才回头（普通最宽）、盯着找多久、转过来头几毫秒按的不算、推摇杆推了几秒才算动
export function makeBell(ctx) {
  const { g, h, R, ev, cl, hurtMe, spawnAdd, stop } = ctx; const { min, max, abs, sign, hypot, sin, cos, atan2 } = Math;
  const bell = (x, y, t, at, i) => g.zones.push({ k: 'root', art: 1, fx: 'bell', n: i % 5, x, y, r: 46, t: -t, at, dmg: 11 });
  const D = { key: 'toll', B: BB, cd: BR.cd, late: BR.late, rest: BR.rest, weak: BR.weak, v: 74, back: 38, hurt: 980, fid: [2.4],
    intro: { ms: 3500, beats: [[820, 'stir'], [1780, 'stir'], [2080, 'hello']] }, mad: { ms: 1950, at: 900 }, getup: { ms: 2000, at: 1010 },
    kit: (f) => ['orbs', 'beam', 'summon', ...(f.phase > 1 ? ['pull', 'rain'] : g.diff > 0 ? ['pull'] : []), ...(f.phase > 2 ? ['spin'] : [])],
    spot: (f) => { const [a, b] = S.lim(); return [cl(f.x, a + 210, b - 210), cl(f.y, 42, YM - 42)]; },
    clean: (f) => { f.z = 0; f.n = 0; }, start: (f) => { g.zones.length = 0; g.shots = g.shots.filter((q) => q.k !== 'orb'); f.n = 0; f.rd = 0; S.nx(f, 'away'); S.say('away', f, { first: 1 }); },
    own: (f, dt, ms, t0) => { const jp = f.jp; const past = (t) => t0 < t && f.t >= t; const T = BR.gap[g.diff]; if (f.n > 2 && /^(down|tail|snap|look)$/.test(jp)) for (const q of g.foes) if (q.add && !q.dead && q.st === 'move') q.cd = max(q.cd || 0, 0.7); // 别动的时候，她喊来的小怪也不动手
      if (jp === 'away') { if (f.t > TOLL.away + (f.rd ? 0 : 700)) S.nx(f, 'up'); return; }
      if (jp === 'up') { const up = T[f.n] * TOLL.up; if (f.t > up) { f.n++; S.nx(f, 'down'); S.say('ding', f, { n: f.n }); } return; }
      if (jp === 'down') { if (f.t > T[f.n - 1] * (1 - TOLL.up)) S.nx(f, f.n > 2 ? 'tail' : 'up'); return; }
      if (jp === 'tail') { if (f.t > BR.tail[g.diff]) { if (abs(h.x - f.x) > 16) f.face = h.x > f.x ? 1 : -1; stop(0.05); S.nx(f, 'snap'); S.say('snap', f); } return; }
      if (jp === 'snap') { if (f.t > TOLL.snap) { S.nx(f, 'look'); f.a0 = h.act; f.mvT = 0; } return; }
      if (jp === 'look') { if (moved(f, dt) && h.hp > 0) { S.nx(f, 'caught'); S.say('caught', f); return; } if (f.t > BR.look[g.diff]) { f.rd++; if (f.rd < BR.round[g.diff]) { f.n = 0; S.nx(f, 'away'); S.say('again', f); } else { S.nx(f, 'sulk'); S.say('sulk', f); } } return; }
      if (jp === 'caught') { if (f.t > TOLL.caught) S.nx(f, 'knock'); return; }
      if (jp === 'knock') { if (past(250)) S.say('knock', f); if (past(420)) hurtMe(12, sign(h.x - f.x) || 1, 1, 'toll'); if (f.t > 1000) S.end(f); return; }
      if (jp === 'sulk') { for (const k of [420, 760]) if (past(k)) S.say('foot', f); if (f.t > TOLL.sulk) S.nx(f, 'rage'); return; }
      if (jp === 'rage') { f.z = f.t > 80 ? 15 * abs(sin((f.t - 80) * 0.0075)) : 0; for (const k of [300, 840]) if (past(k)) S.say('yank', f); if (f.t > TOLL.rage) { f.z = 0; stop(0.08); S.nx(f, 'oops'); S.say('snapped', f); } return; }
      if (jp === 'oops' && f.t > 740) { stop(0.1); S.open(f, 0.7); S.say('clap', f); } },
    tell: (f, k, la, lb, fast) => { const T = (HIT[k].hit - HIT[k].warn) / 1000 / fast; if (k === 'beam') { const n = f.phase > 2 ? 2 : 1; for (let i = 0; i < n; i++) g.zones.push({ k: 'beam', art: 1, x: f.x + f.face * 60, y: cl(i ? h.y + (h.y > 50 * HY ? -44 : 44) : h.y, 10, YM - 6), dir: f.face, len: 900, r: 19, t: 0, at: T + 0.1 + i * 0.35, life: 0.6, dmg: 14 }); } if (k === 'spin') g.zones.push({ k: 'mark', x: f.x, y: f.y, r: 150, t: 0, at: T, fo: f.id }); if (k === 'pull') { f.gx = cl(h.x, f.x - 470, f.x + 470); f.gy = h.y; f.got = 0; g.zones.push({ k: 'mark', x: f.gx, y: f.gy, r: 58, t: 0, at: T }); } },
    during: (f, k, { dt, t0, fast, A }) => { if (k === 'spin' && f.t > A.hit && f.t < A.end) { const dx = h.x - f.x; const [a, b] = S.lim(); f.x = cl(f.x + (sign(dx) || 1) * 95 * dt * fast, a, b); f.y = cl(f.y + cl(h.y - f.y, -1, 1) * 40 * dt, 38, YM - 12); f.spT = (f.spT || 0) - dt; if (f.spT <= 0) { f.spT = 0.3; S.say('whirl', f); if (hypot(dx, (h.y - f.y) * 1.8) < 158 && h.z < 100) hurtMe(9, sign(dx) || 1, 0, 'spin'); } }
      if (k === 'pull' && f.got && f.t > A.back && f.t < A.back + 520 && h.hp > 0 && /^(hurt|float|down)$/.test(h.act)) { h.vx = 0; h.x += (f.x + f.face * 116 - h.x) * min(1, dt * 7); } void t0; },
    beat: (f, k, i) => { const dx = h.x - f.x; if (k === 'orbs') { const n = f.phase === 3 ? 9 : f.phase === 2 ? 7 : 5; const a0 = atan2((h.y - f.y) * 1.2, dx); S.say('toss', f); for (let j = 0; j < n; j++) { const a = a0 + (j - (n - 1) / 2) * 0.26; g.shots.push({ k: 'orb', art: 1, n: j % 5, x: f.x + f.face * 90, y: f.y, z: 84, vx: cos(a) * 190, vy: sin(a) * 120, t: 0, life: 5, dmg: 9, big: 1 }); } }
      else if (k === 'beam') S.say('sing', f, { l: g.zones.filter((z) => z.k === 'beam').map((z) => [z.y, z.at - z.t, z.life]) });
      else if (k === 'summon') { S.say('ring', f, { n: i }); if (i === 2) { const n = g.foes.filter((q) => q.add && !q.dead).length; if (n < 3) spawnAdd(min(f.phase > 2 ? 3 : 2, 3 - n)); } }
      else if (k === 'pull') { const hit = hypot(h.x - f.gx, (h.y - f.gy) * 1.8) < 66 && h.z < 60; f.got = hit && h.inv <= 0 ? 1 : 0; S.say('lash', f, { tx: f.gx, ty: f.gy, got: f.got }); if (hit) hurtMe(16, -sign(dx) || 1, 1, 'pull'); }
      else if (k === 'rain') { const n = f.phase === 3 ? 10 : 7; const [a, b] = g.lock; S.say('clapUp', f); for (let j = 0; j < n; j++) { const me = j % 3 === 0; bell(cl(me ? h.x + (R() - 0.5) * 40 : a + 60 + R() * (b - a - 120), a + 26, b - 26), cl(me ? h.y : 12 + R() * (YM - 18), 8, YM - 2), j * 0.17, 0.85, j); } } } };
  const moved = movedBy(g, h, BR);
  const S = makeMist(ctx, D);
  // 给假人用：她背过身时上去打；第三声响过站着别动
  g.lure = () => { const f = g.boss; if (f?.st !== 'toll') return null; if (f.n > 2 && /^(down|tail|snap|look)$/.test(f.jp)) return { x: h.x, y: h.y, hit: 0, go: 'still' }; if (/^(caught|knock)$/.test(f.jp)) return null; const d = h.x > f.x ? 1 : -1; const ok = abs(h.x - f.x) < 118 && abs(h.y - f.y) < 26; return { x: f.x + d * 100, y: f.y + 8, hit: ok ? -d : 0 }; };
  return { step: S.step, phase: S.phase };
}
