// 雾海传说 · 枪手的子弹打碎远处的罐子和矿石（TAI-139，约 2 秒）：node scripts/test-dun-jars.mjs
//   查：四种枪、每一招都打得碎；碰到罐子和碰到怪一个规矩（打一只的停下、能穿的接着穿）；只挡正好在中间的，一只罐子最多挡一颗；锁着的宝箱不算；藏着暗门的罐子一样碎；另外两个职业够不着
import { makeRun } from '../public/js/dun/core.js'; import { useCls } from '../public/js/dun/cls.js'; import { statAt } from './sim-dun.mjs'; import { HY } from '../public/js/dun/deep.js';
let bad = 0; const ok = (q, n, more = '') => { if (!q) bad++; console.log(`${q ? '✓' : '✗'} ${n}${q ? '' : '  ' + more}`); };
const GUNS = { sword: '左轮', great: '步枪', mace: '手炮', ext: '弩' };
// 一间空屋子，摆几样东西、几只怪；人站在 x = 300、上下 y
const room = (w, props, { cls = 'gun', y = 28, lock = 0, slots = ['s1'], pas = {} } = {}) => { useCls(cls); const g = makeRun({ seed: 3, dun: 'z3', diff: 2, cls, easy: 1, stat: { ...statAt(60), wtype: w, pas, slots, crit: 0 }, lab: { rooms: [{ bg: 'z1', w: 1400, n: 1, waves: lock ? [{ at: 9999, foes: ['grunt'] }] : [], props }] } });
  g.input = { mx: 0, my: 0 }; for (let i = 0; i < 90; i++) g.step(1 / 60); const h = g.h; h.x = 300; h.y = y; h.face = 1; h.inv = 99; return g; };
const run = (g, n, each) => { for (let i = 0; i < n; i++) { each?.(i); g.h.inv = 9; g.step(1 / 60); } return g; };
const atk = (g, n = 300, gap = 12) => run(g, n, (i) => { g.h.face = 1; if (i % gap === 0 && !g.props.every((p) => p.broken)) g.press('atk'); });
// ---------- 四种枪，远近都打得碎 ----------
for (const [w, n] of Object.entries(GUNS)) { const miss = []; for (const k of ['barrel', 'jar', 'ore', 'chest']) for (const dx of [40, 80, 120, 200, 280, 340]) { const q = room(w, [[300 + dx, 14, k]]); if (k === 'chest') q.open = true; /* 打完一间，宝箱才开得了 */ const g = atk(q); if (!g.props[0].broken) miss.push(`${k} ${dx}`); } ok(!miss.length, `${n}：40～340 远的罐子、桶、矿石、宝箱都打得碎`, miss.join('，'));
  const far = atk(room(w, [[300 + 280, 14, 'secret']])); ok(far.props[0].broken && far.hid > 0, `${n}：藏着暗门的罐子也打得碎，暗门露出来`);
  const shut = atk(room(w, [[300 + 200, 14, 'chest']], { lock: 1 }), 120); ok(shut.open || !shut.props[0].broken, `${n}：锁着的宝箱打不开`);
  const low = atk(room(w, [[300 + 200, 14, 'jar']], { y: 28 + 60 * HY }), 120); ok(!low.props[0].broken, `${n}：站得太靠下，打不到最里面的罐子`); }
// ---------- 每一招（空中支援 s9 要先挨一下才放得出，怒气 s7 不打东西，不查） ----------
{ const miss = []; for (const a of ['s1', 's2', 's3', 's4', 's5', 's6', 's8', 's0', 'sn', 'nk', 'fg', 'ig', 'ult']) for (const k of ['barrel', 'ore']) { const dx = { s1: 110, s3: 160 }[a] || 250; const g = room('sword', [[300 + dx, 14, k]], { slots: [a] }); const p = g.props[0]; if (a === 'ult') g.gauge = 100; run(g, 400, (i) => { g.held = { [a]: i < 100 }; if (i === 2) g.press(a); if (g.sn) { const d = p.x - g.sn.x; g.input = { mx: Math.abs(d) > 10 ? Math.sign(d) : 0, my: 0 }; if (i % 12 === 0 && Math.abs(d) < 20) g.press('atk'); } else if (a === 'nk' || a === 'ult') g.aimV = { x: dx / 330, y: 0 }; }); if (!p.broken) miss.push(`${a} ${k}`); } ok(!miss.length, '每一招的子弹、火、炮、光都打得碎罐子和矿石', miss.join('，')); }
// ---------- 碰到罐子和碰到怪一个规矩：只出一枪，怪钉在 300 远，中间摆几只罐子 ----------
const shot = (w, props, { mv = 'atk', more = 0, n = 1, fy = 28 } = {}) => { const g = room(w, props); g.lock = [60, 1300]; g.wave = 9; const l = []; for (let i = 0; i <= more; i++) { const f = g.spawn('grunt', 0, 1); Object.assign(f, { hp: 1e9, max: 1e9 }); l.push(f); } const hp = l.map(() => 0); run(g, 70 * n + 40, (i) => { l.forEach((f, k) => Object.assign(f, { x: 600 + k * 50, y: fy, z: 0, vx: 0, vz: 0, cd: 99, st: 'move', act: '', t: 0, lag: 0 })); g.h.x = 300; g.h.face = 1; if (i % 70 === 2 && i < 70 * n) g.press(mv); }); l.forEach((f, k) => { hp[k] = Math.round(1e9 - f.hp); }); return { hp, broke: g.props.filter((p) => p.broken).length }; };
for (const [w, n] of Object.entries(GUNS)) { const none = shot(w, []); const one = shot(w, [[450, 14, 'jar']]); const aside = shot(w, [[450, 14 + 30 * HY, 'jar']]); const two = shot(w, [[450, 14, 'jar']], { n: 2 }); const pierce = w === 'ext';
  ok(none.hp[0] > 0, `${n}：中间没有罐子，打得到怪`); ok(one.broke === 1 && (pierce ? one.hp[0] > none.hp[0] * 0.3 : one.hp[0] === 0), pierce ? `${n}：一箭能穿三只，穿过罐子还打得到后面的怪` : `${n}：第一枪打碎中间的罐子，停在那里`, JSON.stringify(one));
  ok(two.hp[0] > one.hp[0], `${n}：罐子只挡一枪，第二枪就打到怪`, JSON.stringify(two)); ok(aside.broke === 0 && aside.hp[0] > none.hp[0] * 0.8, `${n}：罐子在旁边、不在这条线上，不挡`, JSON.stringify([aside, none])); }
{ const g = shot('mace', [[560, 14, 'barrel']]); ok(g.broke === 1 && g.hp[0] > 0, '手炮：在怪跟前的桶上炸开，旁边的怪照样挨到', JSON.stringify(g)); }
{ const big = room('sword', [[450, 14, 'jar']]); let x = 0; run(big, 200, (i) => { if (i === 2) big.press('atk'); if (i > 2 && big.props[0].broken) x = x || i; }); ok(x > 2 + 3, '左轮：子弹飞到了罐子才碎，不是一按就碎', String(x)); }
// ---------- 另外两个职业够不着远处的 ----------
for (const c of ['sword', 'fist']) { const g = atk(room('sword', [[300 + 330, 14, 'jar']], { cls: c }), 50, 60); ok(!g.props[0].broken, `${c === 'sword' ? '剑客' : '格斗家'}：远处的罐子和以前一样，要走过去`); }
console.log(bad ? `✗ ${bad} 条没过` : '都过了'); process.exit(bad ? 1 : 0);
