// 从 +10 敲到 +20 要多久：真的走存档那条路（记录 → meta.js），假人敲到满为止，看平均几下、花多少、几天
//   node scripts/sim-dun-plus.mjs [敲几遍，默认 20000]    约 1 分钟，同时开几份算；和 plus.js 的表算出来的平均数比，差 3% 以上算错
import { Worker, isMainThread, parentPort, workerData } from 'node:worker_threads'; import { fileURLToPath } from 'node:url';
import * as M from '../public/js/dun/meta.js'; import * as P from '../public/js/dun/plus.js';
// 一天能拿多少：假人打了 9 趟王城（王者），一天 5 趟 + 每日三件事 + 掉的装备分解；石头不够，用多的金币去杂货铺买（一天最多 20 颗，260 金币 5 颗）
const DAY = { stone: 279.2, gold: 5323, buy: 20 }; const days = (s, g) => { let d = s / (DAY.stone + DAY.buy); for (let i = 0; i < 40; i++) { const buy = Math.min(d * DAY.buy, (Math.max(0, DAY.gold * d - g) / 260) * 5); d = Math.max(g / DAY.gold, (s - buy) / DAY.stone); } return d; };
const ev = (id, e) => ({ id, ts: 1e12, day: '2026-12-31', type: 'rdup', ...e });
if (!isMainThread) {
  const { from, to } = workerData; const out = []; const m0 = M.metaOf([ev('a', M.cheat(60)), ev('b', { key: 'dn:book' })], { free: true });
  for (let r = from; r < to; r++) { const q = m0.slot.weapon; q.plus = 10; q.fail = 0; m0.maxPlus = 10; let n = 0; let s = 0; let g = 0; const at = []; while (q.plus < 20) { m0.mats.stone = 1e5; m0.gold = 1e6; const p0 = q.plus; const sure = P.sureIn(p0, q.fail); M.applyOnly(m0, ev(`r${r}_${n}`, { key: 'dn:plus', slot: 'weapon', p: q.plus, f: q.fail, lv: 60, pv: 1 })); n++; s += 1e5 - m0.mats.stone; g += 1e6 - m0.gold; if (sure === 1 && q.plus === p0) throw new Error('写着一定成，却没成'); if (q.plus > p0) at[q.plus] = n; } m0.ids.clear(); out.push([n, s, g, days(s, g)]); }
  parentPort.postMessage(out);
} else {
  const N = +process.argv[2] || 20000; const W = 2; const l = (await Promise.all(Array.from({ length: W }, (_, i) => new Promise((ok, no) => { const w = new Worker(fileURLToPath(import.meta.url), { workerData: { from: Math.floor((N * i) / W), to: Math.floor((N * (i + 1)) / W) } }); w.on('message', ok); w.on('error', no); })))).flat();
  let S = 0; let G = 0; let T = 0; for (let p = 10; p < 20; p++) { const { stone, gold } = P.costAt(p, 60); let q = 1; for (let f = 0; q > 1e-12; f++) { const k = P.rateOf(p, f) / 100; T += q; G += q * gold; S += q * (stone - (1 - k) * Math.floor(stone / 2)); q *= 1 - k; } }
  const avg = (i) => l.reduce((a, v) => a + v[i], 0) / l.length; const d = l.map((v) => v[3]).sort((a, b) => a - b); const at = (u) => d[Math.floor(d.length * u)].toFixed(0); const off = Math.max(...[[0, T], [1, S], [2, G]].map(([i, v]) => Math.abs(avg(i) / v - 1)));
  console.log(`从 +10 敲到 +20，敲了 ${N} 遍：平均 ${avg(0).toFixed(1)} 下、${avg(1).toFixed(0)} 石头、${avg(2).toFixed(0)} 金币（照表算：${T.toFixed(1)}、${S.toFixed(0)}、${G.toFixed(0)}）`); console.log(`一天 5 趟：平均 ${avg(3).toFixed(1)} 天；十个人里手气最好的那个 ${at(0.1)} 天，一般 ${at(0.5)} 天，手气最差的 ${at(0.9)} 天`);
  console.log(off < 0.03 ? `✓ 和表对得上（最多差 ${(off * 100).toFixed(1)}%）` : `✗ 和表差了 ${(off * 100).toFixed(1)}%`); process.exit(off < 0.03 ? 0 : 1);
}
