// 枪手五处（12-31）的规矩：node scripts/test-dun-gun5.mjs（约 2 秒，在 check.sh 里）
//   喷火喷冰打得到的地方 = 画面上的火头；大王不会一直冻着；机枪边走边打也打得中；光柱先追大王再追精英、比怪慢、没有怪就停；破防一层一层来、到点就没、最多多少倍
import { HY } from '../public/js/dun/deep.js';
import { makeRun, FOE } from '../public/js/dun/core.js'; import { useCls } from '../public/js/dun/cls.js'; import { GAT, THR, SKY, CHASE, CRK, frontOf } from '../public/js/dun/gun3.js'; import { ownSkills } from '../public/js/dun/data.js';
useCls('gun'); let bad = 0; const ok = (v, t) => { if (!v) bad++; console.log(`${v ? '✓' : '✗'} ${t}`); }; const { abs, hypot, max } = Math; const DT = 1 / 60;
const S = ['s2', 's8', 'fg', 'ig', 's6', 's4', 's3'];
// 一间空屋子，怪自己摆；o.pick 每招选哪样，o.up 每招几级，o.crit 暴击
const room = (foes, o = {}) => { const own = ownSkills(60); const g = makeRun({ seed: o.seed || 7, dun: 'f1', diff: 0, cls: 'gun', easy: 0, room: foes.some((q) => q[0] === 'boss') ? 5 : 0, stat: { lv: 60, aw: 1, atk: 1000, hp: 99999, crit: o.crit ?? 0, critD: 60, sk: Object.fromEntries([...own, 'ult'].map((k) => [k, { lv: o.up || 10, pick: o.pick || 'a' }])), slots: S, pas: {} } });
  g.foes.length = 0; g.boss = null; g.props = []; g.lock = [60, 1500]; g.wave = 9; g.st = 'fight'; const h = g.h; h.x = 300; h.y = 55; h.face = 1; g.held = {}; g.input = { mx: 0, my: 0 }; const fs = foes.map(([k, x, y, el]) => { const f = g.spawn(k, 0, 1); Object.assign(f, { x, y, z: 0, st: 'move', act: '', hp: 1e9, max: 1e9, cd: 99 }); if (el) f.elite = 1; return f; }); g.st = 'fight'; g.ev.length = 0; return { g, h, fs }; };
// 走一步。still：怪钉在原地（只看打不打得到）
const step = (r, still = 1) => { const at = r.fs.map((f) => [f.x, f.y]); r.g.step(DT); const e = r.g.ev.splice(0); if (still) r.fs.forEach((f, i) => { if (!f.dead) { [f.x, f.y] = at[i]; f.cd = 99; } }); return e; };
const lost = (f) => f.max - f.hp;
{ // ---------- 喷火、喷冰 ----------
  ok(THR.reach >= 470 * 1.2 - 1 && THR.T === 3.5, `喷火喷冰：打 ${THR.reach} 远（原来 470），喷 ${THR.T} 秒（原来 2.8）`); ok(THR.wide + THR.open <= 36, `上下只宽 ${THR.wide + THR.open}（原来 44）`);
  for (const k of ['fg', 'ig']) { const far = []; for (const x of [THR.reach - 30, THR.reach + 40]) { const r = room([['grunt', 300 + x, 55]], { up: 1 }); r.g.held[k] = 1; r.g.press(k); let t0 = 0; let front = 0; for (let i = 0; i < 260; i++) { step(r); if (r.g.th?.st === 'on') front = frontOf(r.g.th.e); if (!t0 && lost(r.fs[0]) > 0) { t0 = front; } } far.push([lost(r.fs[0]) > 0, t0]); } ok(far[0][0] && !far[1][0], `${k === 'fg' ? '喷火' : '喷冰'}：最远处以内打得到，再远 40 打不到`); ok(far[0][1] + FOE.grunt.w >= THR.reach - 30, `火头冲到了才掉血，不会隔空（火头 ${Math.round(far[0][1])}）`); }
  const r = room([['grunt', 600, 55 + 34 * HY + 14]], { up: 1 }); r.g.held.fg = 1; r.g.press('fg'); for (let i = 0; i < 230; i++) step(r); ok(lost(r.fs[0]) === 0, '站在火旁边一排的怪烧不到（火细了，范围也细了）');
}
{ // ---------- 大王不会一直冻着 ----------
  const r = room([['boss', 560, 55]], {}); const b = r.fs[0]; r.g.boss = b; let ice = 0; let longest = 0; let run = 0; const n = 60 * 30; for (let i = 0; i < n; i++) { r.g.cd.ig = 0; r.g.held.ig = 1; if (!r.h.act) r.g.press('ig'); r.h.hp = r.h.max; r.h.x = 300; r.h.face = 1; step(r); if (b.st === 'ice') { ice++; run++; longest = max(longest, run); } else run = 0; }
  ok(ice > 0 && longest <= 1.35 * 60 && ice / n < 0.2, `一直对着大王喷冰 30 秒：一次最多冻 ${(longest / 60).toFixed(1)} 秒，一共只冻住 ${Math.round((ice / n) * 100)}%`);
}
{ // ---------- 机枪 ----------
  const fire = (mv, still, o) => { const r = room([['grunt', 620, 40], ['stump', 700, 60], ['grunt', 760, 74]], { up: 4, pick: 'b', ...o }); r.g.held.s8 = 1; r.g.press('s8'); let shot = 0; let hit = 0; let most = 0; let fly = []; let walk = 0; for (let i = 0; i < 260; i++) { if (mv) r.g.input = mv(i); if (r.h.act === 's8w') walk++; for (const e of step(r, still)) { if (e.ev === 'gatShot') { shot++; fly.push(e.b); } if (e.ev === 'gatHit') hit++; } fly = fly.filter((b) => !b.dead); most = max(most, fly.length); } return { shot, hit, most, walk, left: fly.length, dmg: r.fs.reduce((a, f) => a + lost(f), 0), h: r.h }; };
  const a = fire(null, 1); ok(a.shot >= 17 && a.shot <= 22 && a.hit === a.shot, `站着扫：一秒 ${(1 / GAT.gap).toFixed(0)} 颗，${a.shot} 颗全中`); ok(a.most <= 9 && a.left === 0, `天上同时最多 ${a.most} 颗，打完不剩`);
  const b = fire((i) => ({ mx: i % 120 < 60 ? 1 : -1, my: i % 80 < 40 ? 1 : -1 }), 1); ok(b.walk > 60 && b.hit >= b.shot * 0.9, `前后上下走着扫：${b.shot} 颗中 ${b.hit} 颗`); ok(b.dmg > a.dmg * 0.88, '走着打不比站着少');
  const c = fire(null, 0); ok(c.hit >= c.shot * 0.85, `怪自己在走：${c.shot} 颗中 ${c.hit} 颗`);
  const r = room([]); r.g.held.s8 = 1; r.g.press('s8'); r.g.input = { mx: 1, my: 0 }; const x0 = r.h.x; for (let i = 0; i < 120; i++) step(r); const v = (r.h.x - x0) / (120 / 60 - 0.3); ok(v > 40 && v <= THR.vx + 2 && r.h.face === 1, `端着机枪一秒走 ${Math.round(v)}（和喷火一样慢）`);
}
{ // ---------- 光柱 ----------
  const go = (foes, n = 260, each) => { const r = room(foes); r.g.gauge = 100; r.g.held.ult = 1; r.g.press('ult'); for (let i = 0; i < 20; i++) step(r); r.g.held = {}; let first = null; let fast = 0; let last = null; const tos = []; let jerk = 0; let v0 = 0; for (let i = 0; i < n; i++) { step(r); const q = r.g.col; if (!q) { if (first) break; continue; } if (q.t >= 0 && !first) first = [q.x, q.y]; if (q.t > 0) { fast = max(fast, abs(q.vx)); jerk = max(jerk, abs(q.vx - v0)); v0 = q.vx; if (q.to && tos[tos.length - 1] !== q.to) tos.push(q.to); last = [q.x, q.y]; } each?.(r, q, i); } return { r, first, last, fast, tos, jerk }; };
  const slow = Math.min(...Object.values(FOE).map((f) => f.sp || 99)); ok(CHASE.vx < slow * 0.7, `光柱一秒最多走 ${CHASE.vx}，最慢的怪走 ${slow}`);
  const a = go([['grunt', 480, 40], ['stump', 760, 60, 1], ['boss', 900, 55]]); ok(a.tos[0] === a.r.fs[2] && a.last[0] > a.first[0] + 60, '大王在，先追大王'); ok(a.fast <= CHASE.vx + 0.1 && a.jerk < 3, '速度是慢慢加上去的，不会一顿一顿');
  const b = go([['grunt', 480, 40], ['stump', 760, 60, 1]], 400, (r, q) => { if (q.t > 1.5 && !r.fs[1].dead) { r.fs[1].hp = 0; r.fs[1].dead = 1; } }); ok(b.tos[0] === b.r.fs[1] && b.tos[1] === b.r.fs[0], '没有大王先追精英；精英倒了，换下一只');
  const c = go([['grunt', 640, 40], ['grunt', 560, 60]], 400, (r) => { r.fs[0].hp = 5e8; }); ok(c.tos[0] === c.r.fs[1] && c.tos.length === 1, '都是小怪：追血多的，不来回换');
  const d = go([]); ok(d.first && hypot(d.last[0] - d.first[0], d.last[1] - d.first[1]) < 0.01, '没有怪，停在落下的地方');
}
{ // ---------- 破防 ----------
  const shots = (o, foes = [['grunt', 520, 55]]) => { const r = room(foes, o); const seen = []; for (let i = 0; i < 150; i++) { if (i % 6 === 0 && seen.length < 9) r.g.press('s2'); for (const e of step(r)) if (e.ev === 'crk' && e.f === r.fs[0]) seen.push([e.n, +r.fs[0].crkUp.toFixed(2), r.fs[0].crkT]); } return { r, seen }; };
  const a = shots({ up: 4, pick: 'b' }); ok(a.seen.slice(0, 3).map((q) => q[1]).join() === '1.05,1.1,1.2', `三枪一层一层：多疼 ${a.seen.slice(0, 3).map((q) => Math.round((q[1] - 1) * 100) + '%').join('、')}`);
  const f = a.r.fs[0]; { f.crkT = 5; for (let i = 0; i < 290; i++) step(a.r); const mid = f.crkUp; for (let i = 0; i < 20; i++) step(a.r); ok(mid === 1.2 && f.crkUp === 1 && f.crk === 0, '完整的撑 5 秒，到点就没了'); }
  const one = room([['grunt', 520, 55]], { up: 1 }); one.g.press('s2'); for (let i = 0; i < 40; i++) step(one); ok(one.fs[0].crk === 1, '只打一枪，只有淡淡的骷髅'); for (let i = 0; i < 160; i++) step(one); ok(one.fs[0].crkUp === 1, '没接着打，两秒半就没了');
  const b = shots({ up: 5 }); ok(max(...b.seen.map((q) => q[2])) > CRK.t[3] + 1, `5 级多打的那枪，破防撑到 ${CRK.long} 秒`);
  const c = shots({ up: 10, pick: 'a' }, [['grunt', 520, 55], ['grunt', 600, 55 + 33 * HY]]); ok(c.r.fs[1].crk === 3, '10 级炸裂：旁边炸到的怪也破防'); const d = shots({ up: 10, pick: 'b' }, [['grunt', 520, 55], ['grunt', 600, 55 + 33 * HY]]); ok(!d.r.fs[1].crk, '没选炸裂，旁边的没有');
  { const r = room([['boss', 560, 55]], { up: 4 }); r.g.boss = r.fs[0]; for (let i = 0; i < 150; i++) { if (i % 6 === 0) r.g.press('s2'); step(r); } ok(r.fs[0].crkUp === 1.2, '大王也有'); }
  { const dmg = (up) => { const r = room([['grunt', 520, 55]], { up: 1, seed: 5 }); r.fs[0].crkUp = up; r.g.press('s3'); for (let i = 0; i < 120; i++) step(r); return lost(r.fs[0]); }; const k = dmg(1.2) / dmg(1); ok(abs(k - 1.2) < 0.01, `别的招也多疼 ${Math.round((k - 1) * 100)}%`); }
}
console.log(bad ? `✗ ${bad} 样不对` : '✓ 枪手五处都对'); process.exit(bad ? 1 : 0);
