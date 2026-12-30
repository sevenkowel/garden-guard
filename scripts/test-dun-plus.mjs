// 雾海传说：强化到 +20 的规则自测（12-31）。node scripts/test-dun-plus.mjs [敲几遍，默认 20000]    约 2 秒，在 check.sh 里
//   十二格都敲得到 +20、钱和石头不够、已经满了、铁匠铺写的几个数是不是真的、退回上一版再回来丢不丢、连点两下只算一下；最后真的敲两万遍对平均天数（sim-dun-plus.mjs）
import * as M from '../public/js/dun/meta.js'; import * as P from '../public/js/dun/plus.js'; import * as I from '../public/js/dun/items.js';
let bad = 0; let n = 0; const ok = (v, s) => { n++; if (!v) { bad++; console.log(`✗ ${s}`); } };
let c = 0; const ev = (e) => ({ id: `p${++c}`, ts: 1e12 + c, day: '2026-12-31', type: 'rdup', ...e }); const O = { free: true }; const base = () => [ev(M.cheat(60)), ev({ key: 'dn:book' })];
const rich = (m) => { m.mats.stone = 1e6; m.gold = 1e8; };
// ---------- 表 ----------
ok(P.PLUS_MAX === 20 && P.PLUS.length === 21 && P.RATE.length === 20 && P.STONE.length === 20, '表要有 20 级'); for (let i = 1; i < 21; i++) ok(P.PLUS[i] > P.PLUS[i - 1], `+${i} 要比前一级厉害`);
ok(JSON.stringify(P.PLUS.slice(0, 11)) === '[0,3,6,9,12,15,19,24,30,37,45]' && JSON.stringify(P.RATE.slice(0, 10)) === '[100,100,100,100,100,100,80,65,50,35]' && JSON.stringify(P.STONE.slice(0, 10)) === '[1,1,2,2,3,4,5,6,8,10]', '+1～+10 的数一个都不能动');
for (let p = 0; p < 10; p++) for (const lv of [1, 30, 60]) { ok(P.costAt(p, lv).gold === Math.round(15 * (p + 1) * (1 + lv / 12)), `+${p} 的金币变了`); for (let f = 0; f < 9; f++) ok(P.rateOf(p, f) === Math.min(100, P.RATE[p] + f * 15), `+${p} 的把握变了`); }
// ---------- 每一格真的敲到 +20，写的数字和真的对 ----------
for (const s of I.SLOT12) {
  const m = M.metaOf(base(), O); if (!m.on[s]) { ok(false, `${s} 没穿东西`); continue; } let left = 0; let last = m.slot[s].plus;
  for (let i = 0; i < 900 && m.slot[s].plus < 20; i++) {
    rich(m); const q = { ...m.slot[s] }; const t = M.can(m, { k: 'plus', slot: s }); const sure = M.sureIn(q.plus, q.fail); if (q.plus !== last) { last = q.plus; left = 0; } ok(!left || sure === left - 1, `${s} +${q.plus} 没成一次，「最多再敲」要正好少一下`); left = sure; ok(t.ok && t.rate === M.plusRate(q) && (sure > 1 ? t.rate < 100 : t.rate === 100), `${s} +${q.plus} 写的把握不对`);
    const g0 = m.gold; const s0 = m.mats.stone; const e = M.eventOf(m, { k: 'plus', slot: s }); M.stepOf(m, ev(e)); const w = m.slot[s]; const won = w.plus === q.plus + 1; ok(won ? w.fail === 0 : w.plus === q.plus && w.fail === q.fail + 1, `${s} 不掉级、不多升`); ok(g0 - m.gold === t.cost.gold && s0 - m.mats.stone === t.cost.stone - (won ? 0 : Math.floor(t.cost.stone / 2)), `${s} +${q.plus} 扣得不对`); ok(sure > 1 || won, '写着一定成，却没成');
    if (i % 7 === 0) { const b = JSON.stringify([m.slot, m.gold, m.mats]); M.stepOf(m, ev(e)); ok(JSON.stringify([m.slot, m.gold, m.mats]) === b, '连点两下只能算一下'); }
  }
  ok(m.slot[s].plus === 20, `${s} 敲不到 +20`); rich(m); const no = M.can(m, { k: 'plus', slot: s }); ok(!no.ok && /\+20/.test(no.why) && !M.eventOf(m, { k: 'plus', slot: s }) && M.plusRate(m.slot[s]) === 0 && M.sureIn(20) === 0 && M.nextLook(20) === 0, '到 +20 就不能再敲'); const b = JSON.stringify(m.slot); M.stepOf(m, ev({ key: 'dn:plus', slot: s, p: 20, f: 0, lv: 60 })); ok(JSON.stringify(m.slot) === b, '到 +20 以后来的记录不算'); ok(m.achSet.has('u_15') && m.achSet.has('u_20'), '+15、+20 的成就要拿到');
}
ok(!M.can(M.metaOf(base(), O), { k: 'plus', slot: 'title' }).ok, '称号那一格不能敲');
// ---------- 不够 ----------
{ const m = M.metaOf(base(), O); m.slot.weapon.plus = 14; m.maxPlus = 14; const { stone, gold } = P.costAt(14, 60); m.mats.stone = stone - 1; m.gold = 1e6; ok(/还差 1 个/.test(M.can(m, { k: 'plus', slot: 'weapon' }).why) && !M.eventOf(m, { k: 'plus', slot: 'weapon' }), '石头差 1 个也不行'); m.mats.stone = stone; m.gold = gold - 1; ok(/还差 1 金币/.test(M.can(m, { k: 'plus', slot: 'weapon' }).why), '金币差 1 也不行'); m.gold = gold; ok(M.can(m, { k: 'plus', slot: 'weapon' }).ok, '正好够就行'); const b = JSON.stringify(m.slot); m.gold = 0; M.stepOf(m, ev({ key: 'dn:plus', slot: 'weapon', p: 14, f: 0, lv: 60, pv: 1 })); ok(JSON.stringify(m.slot) === b && m.gold === 0, '钱不够的记录不算'); }
// ---------- 上一版只认到 +10：在那边花掉的（没带 pv）回来都算，级一格不丢，钱不会变成负的 ----------
{
  const l = base(); for (let i = 0; i < 60; i++) l.push(ev({ key: 'dn:end', dun: 'z3', diff: 2, win: true, seed: i + 1, rooms: 5, grade: 'S', mats: { stone: 60, gold: 2500 } })); let m = M.metaOf(l, O); const go = (op) => { const e = M.eventOf(m, op); if (!e) return false; const x = ev(e); l.push(x); m = M.stepOf(m, x); return true; }; while (m.slot.weapon.plus < 13 && go({ k: 'plus', slot: 'weapon' })); ok(m.slot.weapon.plus === 13, '先敲到 +13'); ok(l.at(-1).pv === 1, '新版的记录要带记号'); while (go({ k: 'plus', slot: 'weapon' })); const at = { ...m.slot.weapon }; const g = Object.keys(m.mats).length;
  for (let i = 0; i < 30; i++) l.push(ev({ key: 'dn:buy', g: 'stone', n: 1 })); const r = M.metaOf(l, O); ok(r.slot.weapon.plus === at.plus && r.slot.weapon.fail === at.fail, '从上一版回来，级和攒的把握都在'); ok(r.gold >= 0 && Object.values(r.mats).every((v) => v >= 0) && Object.keys(r.mats).length === g, '钱和石头不能是负的'); ok(JSON.stringify(M.metaOf(l, O).slot) === JSON.stringify(r.slot), '重算一遍要一样');
  const old = [ev(M.cheat(52)), ev({ key: 'dn:book' })]; const q = M.metaOf(old, O); q.slot.weapon.plus = 9; q.maxPlus = 9; rich(q); ok(!('pv' in M.eventOf(q, { k: 'plus', slot: 'weapon' })), '没到 +10 以上的存档，记录和以前一个样');
}
// ---------- 表和画面对得上：铁匠铺写的「下一个新样子」就是光的八档；用到的图都在；每张卡都有样子 ----------
{ const { TIERS, CARD, cardOf } = await import('../public/js/dun/glow-map.js'); const { LOOKS, BIG } = await import('../public/js/dun/plus.js'); const { FOE_IDS, BOSS } = await import('../public/js/dun/data.js'); const fs = await import('node:fs'); const has = (f) => fs.existsSync(new URL(`../public/sprites/dun/${f}.webp`, import.meta.url));
  ok(`${TIERS.map((t) => t.at).reverse()}` === `${LOOKS}`, '换样子的几级和光的档要一样'); ok(BIG.every((v) => LOOKS.includes(v)), '隆重的几级都换样子'); for (const f of ['gw_flame', 'gw_arc', 'gw_shard', 'gw_trail', 'gw_dg_sword', 'gw_dg_gun', 'gw_dg_fist', ...Object.keys(CARD).map((k) => `gc_${k}`)]) ok(has(f), `少图 ${f}`); for (const k of [...FOE_IDS, ...Object.keys(BOSS)]) ok(cardOf(k), `没有样子的卡 ${k}`); }
console.log(bad ? `✗ 强化规则：${bad} 处不对` : `✓ 强化规则：${n} 处都对`); if (bad) process.exit(1); await import('./sim-dun-plus.mjs');
